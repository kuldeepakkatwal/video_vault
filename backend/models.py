from sqlalchemy import Column, Integer, String, DateTime, Float, Text, Enum as SQLEnum
from sqlalchemy.sql import func
from datetime import datetime
import enum

from database import Base


class DownloadStatus(str, enum.Enum):
    """Status of a download."""
    PENDING = "pending"
    FETCHING = "fetching"
    DOWNLOADING = "downloading"
    PAUSED = "paused"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class Download(Base):
    """Download queue and history model."""
    __tablename__ = "downloads"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    url = Column(String(2048), nullable=False)
    title = Column(String(500), nullable=True)
    thumbnail = Column(String(2048), nullable=True)
    duration = Column(Float, nullable=True)  # in seconds
    channel = Column(String(255), nullable=True)
    
    # Download settings
    format_id = Column(String(50), nullable=True)
    quality_preset = Column(String(50), default="best")
    output_format = Column(String(20), default="mp4")  # mp4, webm, mkv, mp3, m4a, wav, flac
    source = Column(String(20), default="youtube")  # youtube, mega, gdrive
    output_path = Column(String(2048), nullable=True)
    
    # Status tracking
    status = Column(SQLEnum(DownloadStatus), default=DownloadStatus.PENDING)
    progress = Column(Float, default=0.0)  # 0-100
    speed = Column(String(50), nullable=True)  # e.g., "5.2 MiB/s"
    eta = Column(String(50), nullable=True)  # e.g., "00:05:23"
    error_message = Column(Text, nullable=True)
    
    # File info
    file_size = Column(Integer, nullable=True)  # in bytes
    file_path = Column(String(2048), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=func.now())
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    
    def to_dict(self):
        """Convert model to dictionary."""
        return {
            "id": self.id,
            "url": self.url,
            "title": self.title,
            "thumbnail": self.thumbnail,
            "duration": self.duration,
            "channel": self.channel,
            "format_id": self.format_id,
            "quality_preset": self.quality_preset,
            "output_path": self.output_path,
            "status": self.status.value if self.status else None,
            "progress": self.progress,
            "speed": self.speed,
            "eta": self.eta,
            "error_message": self.error_message,
            "file_size": self.file_size,
            "file_path": self.file_path,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }


class AppSettings(Base):
    """Application settings stored in database."""
    __tablename__ = "settings"
    
    id = Column(Integer, primary_key=True)
    key = Column(String(100), unique=True, nullable=False)
    value = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
