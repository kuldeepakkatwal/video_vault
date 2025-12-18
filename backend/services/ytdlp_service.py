import asyncio
import json
import re
import subprocess
from typing import Optional, List, Callable
from pathlib import Path

from config import settings
from schemas import VideoInfo, VideoFormat, PlaylistInfo, PlaylistEntry


class YtdlpService:
    """Service for interacting with yt-dlp."""
    
    QUALITY_PRESETS = {
        "best": "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "best_audio": "bestaudio[ext=m4a]/bestaudio",
        "audio": "bestaudio[ext=m4a]/bestaudio",  # Audio-only (same as best_audio)
        "4k": "bestvideo[height<=2160][ext=mp4]+bestaudio[ext=m4a]/best[height<=2160]",
        "1440p": "bestvideo[height<=1440][ext=mp4]+bestaudio[ext=m4a]/best[height<=1440]",
        "1080p": "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080]",
        "720p": "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720]",
        "480p": "bestvideo[height<=480][ext=mp4]+bestaudio[ext=m4a]/best[height<=480]",
        "360p": "bestvideo[height<=360][ext=mp4]+bestaudio[ext=m4a]/best[height<=360]",
        "mp3": "bestaudio/best",
    }
    
    def __init__(self):
        self.ytdlp_path = settings.ytdlp_path
        self.downloads_dir = settings.downloads_dir
    
    async def get_video_info(self, url: str) -> VideoInfo:
        """Fetch video information without downloading."""
        # First check if it's a playlist
        is_playlist_url = "playlist" in url.lower() or "&list=" in url
        
        cmd = [
            self.ytdlp_path,
            "--dump-single-json",
            "--no-download",
            "--no-warnings",
        ]
        
        # Only use flat-playlist for actual playlist URLs to get format info for single videos
        if is_playlist_url:
            cmd.append("--flat-playlist")
        
        cmd.append(url)
        
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        stdout, stderr = await process.communicate()
        
        if process.returncode != 0:
            error_msg = stderr.decode() if stderr else "Unknown error"
            raise Exception(f"Failed to fetch video info: {error_msg}")
        
        data = json.loads(stdout.decode())
        
        # Check if playlist
        is_playlist = data.get("_type") == "playlist"
        playlist_count = len(data.get("entries", [])) if is_playlist else None
        
        # If playlist, get first entry for preview
        if is_playlist and data.get("entries"):
            # For playlists, we need to extract info differently
            first_entry = data["entries"][0] if data["entries"] else {}
            data = {**data, **first_entry}
        
        # Parse formats and extract available qualities
        formats = []
        available_qualities = set()
        
        for fmt in data.get("formats", []):
            height = fmt.get("height")
            vcodec = fmt.get("vcodec")
            
            # Track available video qualities
            if height and vcodec and vcodec != "none":
                if height >= 2160:
                    available_qualities.add("4k")
                if height >= 1440:
                    available_qualities.add("1440p")
                if height >= 1080:
                    available_qualities.add("1080p")
                if height >= 720:
                    available_qualities.add("720p")
                if height >= 480:
                    available_qualities.add("480p")
                if height >= 360:
                    available_qualities.add("360p")
            
            formats.append(VideoFormat(
                format_id=fmt.get("format_id", ""),
                ext=fmt.get("ext", ""),
                resolution=fmt.get("resolution"),
                fps=fmt.get("fps"),
                vcodec=vcodec,
                acodec=fmt.get("acodec"),
                filesize=fmt.get("filesize") or fmt.get("filesize_approx"),
                format_note=fmt.get("format_note"),
                quality=fmt.get("quality"),
            ))
        # Sort qualities in descending order
        quality_order = ["4k", "1440p", "1080p", "720p", "480p", "360p"]
        sorted_qualities = [q for q in quality_order if q in available_qualities]
        
        return VideoInfo(
            url=url,
            title=data.get("title", "Unknown"),
            thumbnail=data.get("thumbnail"),
            duration=data.get("duration"),
            channel=data.get("channel") or data.get("uploader"),
            uploader=data.get("uploader"),
            view_count=data.get("view_count"),
            upload_date=data.get("upload_date"),
            description=data.get("description"),
            formats=formats,
            available_qualities=sorted_qualities,
            is_playlist=is_playlist,
            playlist_count=playlist_count,
        )
    
    async def get_playlist_info(self, url: str) -> PlaylistInfo:
        """Fetch playlist information with all entries."""
        cmd = [
            self.ytdlp_path,
            "--dump-single-json",  # Returns all entries in a single JSON object
            "--flat-playlist",     # Don't extract each video, just list them
            "--no-download",
            "--no-warnings",
            url
        ]
        
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        stdout, stderr = await process.communicate()
        
        if process.returncode != 0:
            error_msg = stderr.decode() if stderr else "Unknown error"
            raise Exception(f"Failed to fetch playlist info: {error_msg}")
        
        data = json.loads(stdout.decode())
        
        # Parse entries
        entries = []
        for entry in data.get("entries", []):
            if entry is None:
                continue
            video_id = entry.get("id")
            video_url = entry.get("url") or f"https://www.youtube.com/watch?v={video_id}"
            # Construct YouTube thumbnail URL if not provided
            thumbnail = entry.get("thumbnail")
            if not thumbnail and video_id:
                thumbnail = f"https://i.ytimg.com/vi/{video_id}/mqdefault.jpg"
            entries.append(PlaylistEntry(
                url=video_url,
                title=entry.get("title", "Unknown"),
                thumbnail=thumbnail,
                duration=entry.get("duration"),
                uploader=entry.get("uploader"),
            ))
        
        return PlaylistInfo(
            url=url,
            title=data.get("title", "Unknown Playlist"),
            playlist_count=len(entries),
            thumbnail=data.get("thumbnail") or (entries[0].thumbnail if entries else None),
            uploader=data.get("uploader") or data.get("channel"),
            entries=entries,
        )
    
    async def download(
        self,
        url: str,
        output_path: Optional[Path] = None,
        format_id: Optional[str] = None,
        quality_preset: str = "best",
        output_format: str = "mp4",
        progress_callback: Optional[Callable[[dict], None]] = None,
    ) -> str:
        """
        Download a video with progress tracking.
        Returns the path to the downloaded file.
        """
        output_path = output_path or self.downloads_dir
        
        # Check if audio-only download
        is_audio = quality_preset == "audio" or output_format in ["mp3", "m4a", "wav", "flac"]
        
        # Build format selector
        if is_audio:
            format_selector = "bestaudio/best"
        else:
            format_selector = format_id or self.QUALITY_PRESETS.get(quality_preset, "best")
        
        # Output template
        output_template = str(output_path / "%(title)s.%(ext)s")
        
        cmd = [
            self.ytdlp_path,
            "-f", format_selector,
            "-o", output_template,
            "--newline",  # Progress on each line
            "--no-warnings",
            "--progress",
        ]
        
        # Handle format conversion
        if is_audio:
            # Audio extraction and conversion
            cmd.extend(["--extract-audio", "--audio-format", output_format])
        else:
            # Video format - merge to specified format
            cmd.extend(["--merge-output-format", output_format])
            if output_format == "mkv":
                cmd.extend(["--remux-video", "mkv"])
            elif output_format == "webm":
                cmd.extend(["--remux-video", "webm"])
        
        cmd.append(url)
        
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT
        )
        
        downloaded_file = None
        
        async for line in process.stdout:
            line_text = line.decode().strip()
            
            # Parse progress
            progress_data = self._parse_progress(line_text)
            if progress_data and progress_callback:
                await progress_callback(progress_data)
            
            # Capture downloaded file path
            if "[download] Destination:" in line_text:
                downloaded_file = line_text.replace("[download] Destination:", "").strip()
            elif "has already been downloaded" in line_text:
                match = re.search(r'\[download\] (.+) has already been downloaded', line_text)
                if match:
                    downloaded_file = match.group(1)
            elif "[Merger]" in line_text:
                # Extract merged file path
                match = re.search(r'Merging formats into "(.+)"', line_text)
                if match:
                    downloaded_file = match.group(1)
        
        await process.wait()
        
        if process.returncode != 0:
            raise Exception(f"Download failed with code {process.returncode}")
        
        return downloaded_file or str(output_path)
    
    def _parse_progress(self, line: str) -> Optional[dict]:
        """Parse yt-dlp progress output."""
        # Pattern: [download]  45.2% of 150.00MiB at 5.23MiB/s ETA 00:15
        progress_pattern = r'\[download\]\s+(\d+\.?\d*)%\s+of\s+~?(\S+)\s+at\s+(\S+)\s+ETA\s+(\S+)'
        match = re.search(progress_pattern, line)
        
        if match:
            return {
                "progress": float(match.group(1)),
                "total_size": match.group(2),
                "speed": match.group(3),
                "eta": match.group(4),
            }
        
        # Already downloaded
        if "100%" in line:
            return {
                "progress": 100.0,
                "speed": None,
                "eta": "00:00",
            }
        
        return None
    
    async def get_available_formats(self, url: str) -> List[VideoFormat]:
        """Get list of available formats for a URL."""
        info = await self.get_video_info(url)
        return info.formats


# Singleton instance
ytdlp_service = YtdlpService()
