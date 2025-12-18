"""
Google Drive download router.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from database import get_db
from models import Download, DownloadStatus
from schemas import DownloadResponse
from services.gdrive_service import gdrive_service
from services import queue_manager


router = APIRouter(prefix="/api/gdrive", tags=["gdrive"])


class GDriveInfoRequest(BaseModel):
    url: str


class GDriveInfoResponse(BaseModel):
    name: str
    size: int
    file_id: str
    url: str


class GDriveDownloadRequest(BaseModel):
    url: str


@router.post("/info", response_model=GDriveInfoResponse)
async def get_gdrive_info(request: GDriveInfoRequest):
    """Fetch file information from Google Drive URL."""
    try:
        info = await gdrive_service.get_file_info(request.url)
        return GDriveInfoResponse(
            name=info.name,
            size=info.size,
            file_id=info.file_id,
            url=info.url
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/download", response_model=DownloadResponse)
async def start_gdrive_download(
    request: GDriveDownloadRequest,
    db: AsyncSession = Depends(get_db)
):
    """Start a Google Drive download."""
    try:
        # Get file info
        info = await gdrive_service.get_file_info(request.url)
        
        # Create download record
        download = Download(
            url=request.url,
            title=info.name,
            thumbnail=None,  # GDrive doesn't provide thumbnails for files
            duration=None,
            channel="Google Drive",
            quality_preset="original",
            output_format=None,
            status=DownloadStatus.PENDING,
            source="gdrive",
        )
        
        db.add(download)
        await db.commit()
        await db.refresh(download)
        
        # Add to queue
        await queue_manager.add_to_queue(download.id)
        
        return DownloadResponse.model_validate(download)
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
