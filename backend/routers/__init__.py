# Routers package
from routers.downloads import router as downloads_router
from routers.settings import router as settings_router

__all__ = ["downloads_router", "settings_router"]
