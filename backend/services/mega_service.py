"""
Mega.nz download service with proxy rotation support.
Uses requests with proxy rotation to bypass download limits.
"""
import asyncio
import re
import os
import requests
from pathlib import Path
from typing import Optional, Callable, Awaitable
from dataclasses import dataclass

from mega import Mega

from config import settings
from services.proxy_service import proxy_service


@dataclass
class MegaFileInfo:
    """Information about a Mega file."""
    name: str
    size: int
    url: str


class MegaService:
    """
    Service for downloading files from Mega.nz.
    Supports proxy rotation to bypass rate limits.
    """
    
    MAX_RETRIES = 10  # Max different proxies to try
    
    def __init__(self):
        self.mega = Mega()
        # Anonymous login (for public links)
        self.m = self.mega.login()
    
    def _extract_file_id(self, url: str) -> Optional[str]:
        """Extract file ID from Mega URL."""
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
            loop = asyncio.get_event_loop()
            
            def _get_info():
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
        progress_callback: Optional[Callable[[dict], Awaitable[None]]] = None,
    ) -> Path:
        """
        Download a file from Mega with proxy rotation.
        If rate limited, automatically rotates to next proxy.
        """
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
                    'speed': 'Fetching proxies...',
                })
            except Exception as e:
                print(f"[MegaService] Progress callback error: {e}")
        
        # Try to download with proxy rotation
        for attempt in range(self.MAX_RETRIES):
            proxy = await proxy_service.get_proxy()
            proxy_info = f"Proxy {attempt + 1}/{self.MAX_RETRIES}"
            
            if proxy:
                proxy_info += f" ({proxy.ip}:{proxy.port})"
                print(f"[MegaService] Attempting download with {proxy_info}")
            else:
                print(f"[MegaService] Attempting download without proxy (attempt {attempt + 1})")
            
            if progress_callback:
                try:
                    await progress_callback({
                        'status': 'downloading',
                        'progress': 0,
                        'speed': proxy_info,
                    })
                except Exception as e:
                    print(f"[MegaService] Progress callback error: {e}")
            
            try:
                result = await self._download_with_proxy(url, output_path, proxy)
                if result:
                    # Send completion progress
                    if progress_callback:
                        try:
                            await progress_callback({
                                'status': 'completed',
                                'progress': 100,
                            })
                        except Exception as e:
                            print(f"[MegaService] Progress callback error: {e}")
                    return result
                    
            except Exception as e:
                error_msg = str(e).lower()
                print(f"[MegaService] Download failed: {e}")
                
                if any(keyword in error_msg for keyword in ['quota', 'limit', 'bandwidth', 'transfer']):
                    print(f"[MegaService] Rate limit detected, rotating proxy...")
                    if proxy:
                        await proxy_service.mark_failed(proxy)
                    continue
                
                if proxy:
                    await proxy_service.mark_failed(proxy)
                continue
        
        # If all proxies failed, try one more time without proxy
        print("[MegaService] All proxies exhausted, trying direct download...")
        result = await self._download_direct(url, output_path)
        
        if progress_callback:
            try:
                await progress_callback({
                    'status': 'completed',
                    'progress': 100,
                })
            except Exception as e:
                print(f"[MegaService] Progress callback error: {e}")
        
        return result
    
    async def _download_with_proxy(
        self,
        url: str,
        output_path: Path,
        proxy,
    ) -> Optional[Path]:
        """Attempt download using a specific proxy."""
        loop = asyncio.get_event_loop()
        
        def _download():
            old_http = os.environ.get('HTTP_PROXY')
            old_https = os.environ.get('HTTPS_PROXY')
            
            try:
                if proxy:
                    os.environ['HTTP_PROXY'] = proxy.url
                    os.environ['HTTPS_PROXY'] = proxy.url
                
                m = Mega().login()
                print(f"[MegaService] Starting download to: {output_path}")
                downloaded_file = m.download_url(url, dest_path=str(output_path))
                print(f"[MegaService] Download complete: {downloaded_file}")
                return downloaded_file
            finally:
                if old_http:
                    os.environ['HTTP_PROXY'] = old_http
                elif 'HTTP_PROXY' in os.environ:
                    del os.environ['HTTP_PROXY']
                    
                if old_https:
                    os.environ['HTTPS_PROXY'] = old_https
                elif 'HTTPS_PROXY' in os.environ:
                    del os.environ['HTTPS_PROXY']
        
        result = await loop.run_in_executor(None, _download)
        return Path(result) if result else None
    
    async def _download_direct(
        self,
        url: str,
        output_path: Path,
    ) -> Path:
        """Direct download without proxy (fallback)."""
        loop = asyncio.get_event_loop()
        
        def _download():
            print(f"[MegaService] Direct download to: {output_path}")
            downloaded_file = self.m.download_url(url, dest_path=str(output_path))
            print(f"[MegaService] Download complete: {downloaded_file}")
            return downloaded_file
        
        result = await loop.run_in_executor(None, _download)
        return Path(result) if result else output_path


# Singleton instance
mega_service = MegaService()
