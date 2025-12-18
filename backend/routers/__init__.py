# Routers package
from routers.downloads import router as downloads_router
from routers.settings import router as settings_router
from routers.mega import router as mega_router
from routers.gdrive import router as gdrive_router

__all__ = ["downloads_router", "settings_router", "mega_router", "gdrive_router"]
