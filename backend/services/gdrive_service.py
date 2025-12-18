"""
Google Drive download service.
"""
import asyncio
import re
import os
from pathlib import Path
from typing import Optional, Callable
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
        # Handle various Google Drive URL formats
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
                # Use gdown to get file info
                # gdown.download returns the filename
                download_url = f"https://drive.google.com/uc?id={file_id}"
                
                # Try to get file name from URL metadata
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
        progress_callback: Optional[Callable[[dict], None]] = None,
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
        
        def _download():
            try:
                download_url = f"https://drive.google.com/uc?id={file_id}"
                
                # gdown handles large file confirmation automatically
                output = gdown.download(
                    download_url,
                    output=str(output_path) + "/",
                    quiet=False,
                    fuzzy=True,
                )
                return output
            except Exception as e:
                raise Exception(f"Google Drive download failed: {str(e)}")
        
        # Send initial progress
        if progress_callback:
            await loop.run_in_executor(None, lambda: progress_callback({
                'status': 'downloading',
                'progress': 0,
                'speed': 'Starting...',
            }))
        
        # Run download in thread pool
        result = await loop.run_in_executor(None, _download)
        
        # Send completion progress
        if progress_callback:
            await loop.run_in_executor(None, lambda: progress_callback({
                'status': 'completed',
                'progress': 100,
            }))
        
        return Path(result) if result else output_path


# Singleton instance
gdrive_service = GDriveService()
