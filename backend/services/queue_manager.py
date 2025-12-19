import asyncio
from datetime import datetime
from typing import Dict, Set, Optional, Callable
from collections import deque

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from models import Download, DownloadStatus
from services.ytdlp_service import ytdlp_service
from services.mega_service import mega_service
from services.gdrive_service import gdrive_service


class QueueManager:
    """Manages the download queue with concurrent execution."""
    
    def __init__(self):
        self.max_concurrent = settings.max_concurrent_downloads
        self.active_downloads: Dict[int, asyncio.Task] = {}
        self.pending_queue: deque[int] = deque()
        self._ws_broadcast: Optional[Callable] = None
        self._lock = asyncio.Lock()
        self._running = False
        self._db_session_factory = None
    
    def set_ws_broadcast(self, broadcast_fn: Callable):
        """Set WebSocket broadcast function."""
        self._ws_broadcast = broadcast_fn
    
    def set_db_session_factory(self, factory):
        """Set database session factory."""
        self._db_session_factory = factory
    
    async def start(self):
        """Start the queue processor."""
        self._running = True
        asyncio.create_task(self._process_queue())
    
    async def stop(self):
        """Stop the queue processor."""
        self._running = False
        # Cancel all active downloads
        for task in self.active_downloads.values():
            task.cancel()
    
    async def add_to_queue(self, download_id: int):
        """Add a download to the queue."""
        async with self._lock:
            self.pending_queue.append(download_id)
    
    async def remove_from_queue(self, download_id: int):
        """Remove a download from the queue."""
        async with self._lock:
            # Remove from pending
            if download_id in self.pending_queue:
                self.pending_queue.remove(download_id)
            
            # Cancel if active
            if download_id in self.active_downloads:
                self.active_downloads[download_id].cancel()
                del self.active_downloads[download_id]
    
    async def pause_download(self, download_id: int):
        """Pause an active download."""
        async with self._lock:
            if download_id in self.active_downloads:
                self.active_downloads[download_id].cancel()
                del self.active_downloads[download_id]
                
                # Update status in DB
                await self._update_status(download_id, DownloadStatus.PAUSED)
    
    async def resume_download(self, download_id: int):
        """Resume a paused download."""
        await self._update_status(download_id, DownloadStatus.PENDING)
        await self.add_to_queue(download_id)
    
    async def _process_queue(self):
        """Main queue processing loop."""
        while self._running:
            try:
                async with self._lock:
                    # Check if we can start more downloads
                    while (
                        len(self.active_downloads) < self.max_concurrent
                        and self.pending_queue
                    ):
                        download_id = self.pending_queue.popleft()
                        task = asyncio.create_task(self._execute_download(download_id))
                        self.active_downloads[download_id] = task
                
                await asyncio.sleep(0.5)  # Check every 500ms
            except Exception as e:
                print(f"Queue processing error: {e}")
                await asyncio.sleep(1)
    
    async def _execute_download(self, download_id: int):
        """Execute a single download."""
        if not self._db_session_factory:
            return
        
        async with self._db_session_factory() as session:
            try:
                # Get download info
                result = await session.execute(
                    select(Download).where(Download.id == download_id)
                )
                download = result.scalar_one_or_none()
                
                if not download:
                    return
                
                # Update status to downloading
                download.status = DownloadStatus.DOWNLOADING
                download.started_at = datetime.utcnow()
                await session.commit()
                
                await self._broadcast({
                    "type": "status",
                    "download_id": download_id,
                    "data": {"status": DownloadStatus.DOWNLOADING.value}
                })
                
                # Define progress callback
                async def progress_callback(progress_data: dict):
                    download.progress = progress_data.get("progress", 0)
                    download.speed = progress_data.get("speed")
                    download.eta = progress_data.get("eta")
                    await session.commit()
                    
                    await self._broadcast({
                        "type": "progress",
                        "download_id": download_id,
                        "data": progress_data
                    })
                
                # Start download based on source
                source = getattr(download, 'source', 'youtube') or 'youtube'
                print(f"[QueueManager] Starting download #{download_id}, source: {source}, url: {download.url[:50]}...")
                
                if source == 'mega':
                    print(f"[QueueManager] Calling mega_service.download...")
                    file_path = await mega_service.download(
                        url=download.url,
                        progress_callback=progress_callback,
                    )
                    print(f"[QueueManager] Mega download returned: {file_path}")
                elif source == 'gdrive':
                    print(f"[QueueManager] Calling gdrive_service.download...")
                    file_path = await gdrive_service.download(
                        url=download.url,
                        progress_callback=progress_callback,
                    )
                    print(f"[QueueManager] GDrive download returned: {file_path}")
                else:
                    # Default: YouTube/yt-dlp
                    file_path = await ytdlp_service.download(
                        url=download.url,
                        format_id=download.format_id,
                        quality_preset=download.quality_preset,
                        output_format=download.output_format or "mp4",
                        progress_callback=progress_callback,
                    )
                
                # Update as completed
                download.status = DownloadStatus.COMPLETED
                download.progress = 100
                download.file_path = str(file_path) if file_path else None
                download.completed_at = datetime.utcnow()
                await session.commit()
                
                await self._broadcast({
                    "type": "status",
                    "download_id": download_id,
                    "data": {
                        "status": DownloadStatus.COMPLETED.value,
                        "file_path": str(file_path) if file_path else None
                    }
                })
                
            except asyncio.CancelledError:
                # Download was cancelled
                download.status = DownloadStatus.CANCELLED
                await session.commit()
                
                await self._broadcast({
                    "type": "status",
                    "download_id": download_id,
                    "data": {"status": DownloadStatus.CANCELLED.value}
                })
                
            except Exception as e:
                # Download failed
                # Re-fetch to avoid session issues
                result = await session.execute(
                    select(Download).where(Download.id == download_id)
                )
                download = result.scalar_one_or_none()
                if download:
                    download.status = DownloadStatus.FAILED
                    download.error_message = str(e)
                    await session.commit()
                
                await self._broadcast({
                    "type": "error",
                    "download_id": download_id,
                    "data": {"error": str(e)}
                })
            
            finally:
                # Remove from active downloads
                async with self._lock:
                    if download_id in self.active_downloads:
                        del self.active_downloads[download_id]
    
    async def _update_status(self, download_id: int, status: DownloadStatus):
        """Update download status in database."""
        if not self._db_session_factory:
            return
        
        async with self._db_session_factory() as session:
            await session.execute(
                update(Download)
                .where(Download.id == download_id)
                .values(status=status)
            )
            await session.commit()
    
    async def _broadcast(self, message: dict):
        """Broadcast message to WebSocket clients."""
        if self._ws_broadcast:
            await self._ws_broadcast(message)
    
    def get_queue_status(self) -> dict:
        """Get current queue status."""
        return {
            "active": list(self.active_downloads.keys()),
            "pending": list(self.pending_queue),
            "max_concurrent": self.max_concurrent,
        }


# Singleton instance
queue_manager = QueueManager()
