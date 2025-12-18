from pydantic_settings import BaseSettings
from pathlib import Path
import os


class Settings(BaseSettings):
    """Application configuration settings."""
    
    # App settings
    app_name: str = "VideoVault"
    debug: bool = True
    
    # Paths
    base_dir: Path = Path(__file__).parent
    downloads_dir: Path = Path.home() / "Downloads" / "VideoVault"
    database_url: str = "sqlite+aiosqlite:///./videovault.db"
    
    # Download settings
    max_concurrent_downloads: int = 2
    default_quality: str = "best"
    
    # yt-dlp settings
    ytdlp_path: str = "yt-dlp"
    ffmpeg_path: str = "ffmpeg"
    
    class Config:
        env_prefix = "VIDEOVAULT_"
        env_file = ".env"


settings = Settings()

# Ensure downloads directory exists
settings.downloads_dir.mkdir(parents=True, exist_ok=True)
