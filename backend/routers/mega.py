"""
Mega.nz download router.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from database import get_db
from models import Download, DownloadStatus
from schemas import DownloadResponse
from services.mega_service import mega_service
from services import queue_manager


router = APIRouter(prefix="/api/mega", tags=["mega"])


class MegaInfoRequest(BaseModel):
    url: str


class MegaInfoResponse(BaseModel):
    name: str
    size: int
    url: str


class MegaDownloadRequest(BaseModel):
    url: str


@router.post("/info", response_model=MegaInfoResponse)
async def get_mega_info(request: MegaInfoRequest):
    """Fetch file information from Mega URL."""
    try:
        info = await mega_service.get_file_info(request.url)
        return MegaInfoResponse(
            name=info.name,
            size=info.size,
            url=info.url
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/download", response_model=DownloadResponse)
async def start_mega_download(
    request: MegaDownloadRequest,
    db: AsyncSession = Depends(get_db)
):
    """Start a Mega download."""
    try:
        # Get file info
        info = await mega_service.get_file_info(request.url)
        
        # Create download record
        download = Download(
            url=request.url,
            title=info.name,
            thumbnail=None,  # Mega doesn't provide thumbnails
            duration=None,
            channel="Mega.nz",
            quality_preset="original",
            output_format=None,
            status=DownloadStatus.PENDING,
            source="mega",
        )
        
        db.add(download)
        await db.commit()
        await db.refresh(download)
        
        # Add to queue
        await queue_manager.add_to_queue(download.id)
        
        return DownloadResponse.model_validate(download)
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
