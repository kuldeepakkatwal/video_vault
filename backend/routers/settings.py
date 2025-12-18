from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from pathlib import Path

from config import settings
from services import queue_manager


router = APIRouter(prefix="/api/settings", tags=["settings"])


class SettingsResponse(BaseModel):
    downloads_dir: str
    max_concurrent_downloads: int
    default_quality: str
    available_presets: list[str]


class SettingsUpdateRequest(BaseModel):
    downloads_dir: Optional[str] = None
    max_concurrent_downloads: Optional[int] = None
    default_quality: Optional[str] = None


@router.get("", response_model=SettingsResponse)
async def get_settings():
    """Get current application settings."""
    return SettingsResponse(
        downloads_dir=str(settings.downloads_dir),
        max_concurrent_downloads=settings.max_concurrent_downloads,
        default_quality=settings.default_quality,
        available_presets=["best", "best_audio", "1080p", "720p", "480p", "360p", "mp3", "4k"],
    )


@router.put("", response_model=SettingsResponse)
async def update_settings(request: SettingsUpdateRequest):
    """Update application settings."""
    if request.downloads_dir:
        new_dir = Path(request.downloads_dir)
        new_dir.mkdir(parents=True, exist_ok=True)
        settings.downloads_dir = new_dir
    
    if request.max_concurrent_downloads:
        settings.max_concurrent_downloads = request.max_concurrent_downloads
        queue_manager.max_concurrent = request.max_concurrent_downloads
    
    if request.default_quality:
        settings.default_quality = request.default_quality
    
    return await get_settings()


@router.post("/browse-folder")
async def browse_folder():
    """Open a native folder picker dialog."""
    import subprocess
    import sys
    
    try:
        if sys.platform == "darwin":  # macOS
            # Use AppleScript for native folder picker
            script = '''
            tell application "System Events"
                activate
                set selectedFolder to choose folder with prompt "Select Downloads Folder"
                return POSIX path of selectedFolder
            end tell
            '''
            result = subprocess.run(
                ["osascript", "-e", script],
                capture_output=True,
                text=True,
                timeout=60
            )
            if result.returncode == 0 and result.stdout.strip():
                folder_path = result.stdout.strip()
                return {"path": folder_path}
            else:
                return {"path": None, "error": "No folder selected"}
        else:
            # For other platforms, just return current path
            return {"path": str(settings.downloads_dir)}
    except Exception as e:
        return {"path": None, "error": str(e)}
