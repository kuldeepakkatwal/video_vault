"""
Mega.nz download service.
"""
import asyncio
import re
from pathlib import Path
from typing import Optional, Callable
from dataclasses import dataclass

from mega import Mega

from config import settings


@dataclass
class MegaFileInfo:
    """Information about a Mega file."""
    name: str
    size: int
    url: str


class MegaService:
    """Service for downloading files from Mega.nz."""
    
    def __init__(self):
        self.mega = Mega()
        # Anonymous login (for public links)
        self.m = self.mega.login()
    
    def _extract_file_id(self, url: str) -> Optional[str]:
        """Extract file ID from Mega URL."""
        # Handle various Mega URL formats
        # https://mega.nz/file/XXXX#KEY
        # https://mega.nz/#!XXXX!KEY
        patterns = [
            r'mega\.nz/file/([^#]+)#(.+)',
            r'mega\.nz/#!([^!]+)!(.+)',
            r'mega\.nz/folder/([^#]+)#(.+)',
        ]
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return url
        return None
    
    async def get_file_info(self, url: str) -> MegaFileInfo:
        """Get file information from Mega URL."""
        try:
            # Run in thread pool since mega.py is synchronous
            loop = asyncio.get_event_loop()
            
            def _get_info():
                # Get file info from public link
                file_info = self.m.get_public_url_info(url)
                return file_info
            
            file_info = await loop.run_in_executor(None, _get_info)
            
            return MegaFileInfo(
                name=file_info.get('name', 'Unknown'),
                size=file_info.get('size', 0),
                url=url
            )
        except Exception as e:
            raise Exception(f"Failed to get Mega file info: {str(e)}")
    
    async def download(
        self,
        url: str,
        output_path: Optional[Path] = None,
        progress_callback: Optional[Callable[[dict], None]] = None,
    ) -> Path:
        """
        Download a file from Mega.
        Returns the path to the downloaded file.
        """
        if output_path is None:
            output_path = settings.downloads_dir
        
        output_path = Path(output_path)
        output_path.mkdir(parents=True, exist_ok=True)
        
        loop = asyncio.get_event_loop()
        downloaded_file = None
        
        def _download():
            nonlocal downloaded_file
            try:
                # Download from public URL
                downloaded_file = self.m.download_url(
                    url,
                    dest_path=str(output_path),
                )
                return downloaded_file
            except Exception as e:
                raise Exception(f"Mega download failed: {str(e)}")
        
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
mega_service = MegaService()
