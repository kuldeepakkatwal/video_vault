"""
Google Drive download service.
"""
import asyncio
import re
import os
from pathlib import Path
from typing import Optional, Callable, Awaitable
from dataclasses import dataclass

import gdown

from config import settings


@dataclass
class GDriveFileInfo:
    """Information about a Google Drive file."""
    name: str
    size: int
    file_id: str
    url: str


class GDriveService:
    """Service for downloading files from Google Drive."""
    
    def _extract_file_id(self, url: str) -> Optional[str]:
        """Extract file ID from Google Drive URL."""
        patterns = [
            r'drive\.google\.com/file/d/([^/]+)',
            r'drive\.google\.com/open\?id=([^&]+)',
            r'drive\.google\.com/uc\?id=([^&]+)',
            r'docs\.google\.com/[^/]+/d/([^/]+)',
        ]
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return None
    
    async def get_file_info(self, url: str) -> GDriveFileInfo:
        """Get file information from Google Drive URL."""
        file_id = self._extract_file_id(url)
        if not file_id:
            raise Exception("Invalid Google Drive URL")
        
        try:
            loop = asyncio.get_event_loop()
            
            def _get_info():
                download_url = f"https://drive.google.com/uc?id={file_id}"
                try:
                    import requests
                    response = requests.head(
                        f"https://drive.google.com/uc?export=download&id={file_id}",
                        allow_redirects=True
                    )
                    content_disposition = response.headers.get('content-disposition', '')
                    if 'filename=' in content_disposition:
                        name = re.search(r'filename="?([^";]+)"?', content_disposition)
                        if name:
                            return name.group(1), 0
                except:
                    pass
                
                return f"gdrive_{file_id}", 0
            
            name, size = await loop.run_in_executor(None, _get_info)
            
            return GDriveFileInfo(
                name=name,
                size=size,
                file_id=file_id,
                url=url
            )
        except Exception as e:
            raise Exception(f"Failed to get Google Drive file info: {str(e)}")
    
    async def download(
        self,
        url: str,
        output_path: Optional[Path] = None,
        progress_callback: Optional[Callable[[dict], Awaitable[None]]] = None,
    ) -> Path:
        """
        Download a file from Google Drive.
        Returns the path to the downloaded file.
        """
        file_id = self._extract_file_id(url)
        if not file_id:
            raise Exception("Invalid Google Drive URL")
        
        if output_path is None:
            output_path = settings.downloads_dir
        
        output_path = Path(output_path)
        output_path.mkdir(parents=True, exist_ok=True)
        
        loop = asyncio.get_event_loop()
        
        # Send initial progress (callback is async, call directly)
        if progress_callback:
            try:
                await progress_callback({
                    'status': 'downloading',
                    'progress': 0,
                    'speed': 'Starting Google Drive download...',
                })
            except Exception as e:
                print(f"[GDriveService] Progress callback error: {e}")
        
        def _download():
            try:
                download_url = f"https://drive.google.com/uc?id={file_id}"
                print(f"[GDriveService] Downloading from: {download_url}")
                print(f"[GDriveService] Output path: {output_path}")
                
                # gdown handles large file confirmation automatically
                output = gdown.download(
                    download_url,
                    output=str(output_path) + "/",
                    quiet=False,
                    fuzzy=True,
                )
                print(f"[GDriveService] Download complete: {output}")
                return output
            except Exception as e:
                print(f"[GDriveService] Download error: {e}")
                raise Exception(f"Google Drive download failed: {str(e)}")
        
        # Run download in thread pool
        result = await loop.run_in_executor(None, _download)
        
        # Send completion progress
        if progress_callback:
            try:
                await progress_callback({
                    'status': 'completed',
                    'progress': 100,
                })
            except Exception as e:
                print(f"[GDriveService] Progress callback error: {e}")
        
        return Path(result) if result else output_path


# Singleton instance
gdrive_service = GDriveService()
