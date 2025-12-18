from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import subprocess
import os
from pathlib import Path

from database import get_db
from models import Download, DownloadStatus
from schemas import (
    DownloadRequest, DownloadResponse, VideoInfoRequest, VideoInfo,
    PlaylistInfo, PlaylistDownloadRequest
)
from services import ytdlp_service, queue_manager
from config import settings


router = APIRouter(prefix="/api", tags=["downloads"])


@router.post("/info", response_model=VideoInfo)
async def get_video_info(request: VideoInfoRequest):
    """Fetch video information from URL."""
    try:
        info = await ytdlp_service.get_video_info(request.url)
        return info
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/playlist-info", response_model=PlaylistInfo)
async def get_playlist_info(request: VideoInfoRequest):
    """Fetch playlist information with all video entries."""
    try:
        info = await ytdlp_service.get_playlist_info(request.url)
        return info
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/download-playlist")
async def download_playlist(
    request: PlaylistDownloadRequest,
    db: AsyncSession = Depends(get_db)
):
    """Download all videos in a playlist."""
    try:
        # Get playlist info
        playlist = await ytdlp_service.get_playlist_info(request.url)
        
        downloads = []
        for entry in playlist.entries:
            # Create download record for each video
            download = Download(
                url=entry.url,
                title=entry.title,
                thumbnail=entry.thumbnail,
                duration=entry.duration,
                channel=entry.uploader,
                quality_preset=request.quality_preset,
                output_format=request.output_format,
                status=DownloadStatus.PENDING,
            )
            db.add(download)
            await db.commit()
            await db.refresh(download)
            
            # Add to queue
            await queue_manager.add_to_queue(download.id)
            downloads.append(DownloadResponse.model_validate(download))
        
        return {
            "status": "queued",
            "count": len(downloads),
            "playlist_title": playlist.title,
            "downloads": downloads
        }
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/download", response_model=DownloadResponse)
async def start_download(
    request: DownloadRequest,
    db: AsyncSession = Depends(get_db)
):
    """Start a new download."""
    try:
        # Fetch video info first
        info = await ytdlp_service.get_video_info(request.url)
        
        # Create download record
        download = Download(
            url=request.url,
            title=info.title,
            thumbnail=info.thumbnail,
            duration=info.duration,
            channel=info.channel,
            format_id=request.format_id,
            quality_preset=request.quality_preset,
            output_format=request.output_format,
            status=DownloadStatus.PENDING,
        )
        
        db.add(download)
        await db.commit()
        await db.refresh(download)
        
        # Add to queue
        await queue_manager.add_to_queue(download.id)
        
        return DownloadResponse.model_validate(download)
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/queue", response_model=list[DownloadResponse])
async def get_queue(db: AsyncSession = Depends(get_db)):
    """Get current download queue."""
    result = await db.execute(
        select(Download)
        .where(Download.status.in_([
            DownloadStatus.PENDING,
            DownloadStatus.FETCHING,
            DownloadStatus.DOWNLOADING,
            DownloadStatus.PAUSED,
        ]))
        .order_by(Download.created_at.asc())
    )
    downloads = result.scalars().all()
    return [DownloadResponse.model_validate(d) for d in downloads]


@router.delete("/queue/{download_id}")
async def remove_from_queue(
    download_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Remove a download from the queue."""
    result = await db.execute(
        select(Download).where(Download.id == download_id)
    )
    download = result.scalar_one_or_none()
    
    if not download:
        raise HTTPException(status_code=404, detail="Download not found")
    
    await queue_manager.remove_from_queue(download_id)
    download.status = DownloadStatus.CANCELLED
    await db.commit()
    
    return {"status": "cancelled"}


@router.patch("/queue/{download_id}")
async def update_queue_item(
    download_id: int,
    action: str,
    db: AsyncSession = Depends(get_db)
):
    """Pause or resume a download."""
    result = await db.execute(
        select(Download).where(Download.id == download_id)
    )
    download = result.scalar_one_or_none()
    
    if not download:
        raise HTTPException(status_code=404, detail="Download not found")
    
    if action == "pause":
        await queue_manager.pause_download(download_id)
        return {"status": "paused"}
    elif action == "resume":
        await queue_manager.resume_download(download_id)
        return {"status": "resumed"}
    else:
        raise HTTPException(status_code=400, detail="Invalid action")


@router.get("/history", response_model=list[DownloadResponse])
async def get_history(
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_db)
):
    """Get download history."""
    result = await db.execute(
        select(Download)
        .where(Download.status.in_([
            DownloadStatus.COMPLETED,
            DownloadStatus.FAILED,
            DownloadStatus.CANCELLED,
        ]))
        .order_by(Download.completed_at.desc())
        .limit(limit)
        .offset(offset)
    )
    downloads = result.scalars().all()
    return [DownloadResponse.model_validate(d) for d in downloads]


@router.delete("/history/{download_id}")
async def delete_history_item(
    download_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Delete a history item."""
    result = await db.execute(
        select(Download).where(Download.id == download_id)
    )
    download = result.scalar_one_or_none()
    
    if not download:
        raise HTTPException(status_code=404, detail="Download not found")
    
    await db.delete(download)
    await db.commit()
    
    return {"status": "deleted"}


@router.delete("/history")
async def clear_history(db: AsyncSession = Depends(get_db)):
    """Clear all download history."""
    result = await db.execute(
        select(Download).where(Download.status.in_([
            DownloadStatus.COMPLETED,
            DownloadStatus.FAILED,
            DownloadStatus.CANCELLED,
        ]))
    )
    downloads = result.scalars().all()
    
    for download in downloads:
        await db.delete(download)
    
    await db.commit()
    
    return {"status": "cleared", "count": len(downloads)}


@router.post("/open-folder")
async def open_folder(file_path: str = None):
    """Open the downloads folder or a specific file's folder in Finder."""
    try:
        if file_path and os.path.exists(file_path):
            # Open folder containing the file and select it
            subprocess.run(["open", "-R", file_path], check=True)
        else:
            # Open the default downloads directory
            folder = str(settings.downloads_dir)
            if os.path.exists(folder):
                subprocess.run(["open", folder], check=True)
            else:
                raise HTTPException(status_code=404, detail="Folder not found")
        return {"status": "opened"}
    except subprocess.CalledProcessError:
        raise HTTPException(status_code=500, detail="Failed to open folder")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
