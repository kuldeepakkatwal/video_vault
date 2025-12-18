from pydantic import BaseModel, HttpUrl
from typing import Optional, List
from datetime import datetime
from models import DownloadStatus


# === Video Info Schemas ===

class VideoFormat(BaseModel):
    """Available video/audio format."""
    format_id: str
    ext: str
    resolution: Optional[str] = None
    fps: Optional[float] = None
    vcodec: Optional[str] = None
    acodec: Optional[str] = None
    filesize: Optional[int] = None
    format_note: Optional[str] = None
    quality: Optional[float] = None


class VideoInfo(BaseModel):
    """Video information from yt-dlp."""
    url: str
    title: str
    thumbnail: Optional[str] = None
    duration: Optional[float] = None
    channel: Optional[str] = None
    uploader: Optional[str] = None
    view_count: Optional[int] = None
    upload_date: Optional[str] = None
    description: Optional[str] = None
    formats: List[VideoFormat] = []
    available_qualities: List[str] = []  # e.g. ["4k", "1080p", "720p"]
    is_playlist: bool = False
    playlist_count: Optional[int] = None


class PlaylistEntry(BaseModel):
    """Single video in a playlist."""
    url: str
    title: str
    thumbnail: Optional[str] = None
    duration: Optional[float] = None
    uploader: Optional[str] = None


class PlaylistInfo(BaseModel):
    """Playlist information with all entries."""
    url: str
    title: str
    playlist_count: int
    thumbnail: Optional[str] = None
    uploader: Optional[str] = None
    entries: List[PlaylistEntry] = []


class PlaylistDownloadRequest(BaseModel):
    """Request to download entire playlist."""
    url: str
    quality_preset: str = "best"
    output_format: str = "mp4"  # mp4, webm, mkv, mp3, m4a, wav, flac


class VideoInfoRequest(BaseModel):
    """Request to fetch video info."""
    url: str


# === Download Schemas ===

class DownloadRequest(BaseModel):
    """Request to start a download."""
    url: str
    format_id: Optional[str] = None
    quality_preset: str = "best"
    output_format: str = "mp4"  # mp4, webm, mkv, mp3, m4a, wav, flac


class DownloadResponse(BaseModel):
    """Download item response."""
    id: int
    url: str
    title: Optional[str] = None
    thumbnail: Optional[str] = None
    duration: Optional[float] = None
    channel: Optional[str] = None
    format_id: Optional[str] = None
    quality_preset: str
    status: DownloadStatus
    progress: float
    speed: Optional[str] = None
    eta: Optional[str] = None
    error_message: Optional[str] = None
    file_size: Optional[int] = None
    file_path: Optional[str] = None
    created_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class QueueUpdateRequest(BaseModel):
    """Request to update queue item."""
    action: str  # "pause", "resume", "cancel"


# === Settings Schemas ===

class SettingsResponse(BaseModel):
    """Application settings response."""
    downloads_dir: str
    max_concurrent_downloads: int
    default_quality: str


class SettingsUpdateRequest(BaseModel):
    """Request to update settings."""
    downloads_dir: Optional[str] = None
    max_concurrent_downloads: Optional[int] = None
    default_quality: Optional[str] = None


# === WebSocket Schemas ===

class WSMessage(BaseModel):
    """WebSocket message structure."""
    type: str  # "progress", "status", "error", "info"
    download_id: Optional[int] = None
    data: dict = {}
