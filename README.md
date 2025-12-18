# VideoVault - Self-Hosted yt-dlp Web Downloader

A modern, self-hosted web application that provides a clean and intuitive GUI for **yt-dlp**, enabling users to download videos and audio from YouTube and thousands of supported sites.

![VideoVault](https://img.shields.io/badge/Status-Working-brightgreen) ![Python](https://img.shields.io/badge/Python-3.9+-blue) ![React](https://img.shields.io/badge/React-19-blue)

## Features

### ✅ Implemented (v1.0)

- **URL Input & Video Detection**: Paste URLs to auto-fetch video info (title, thumbnail, duration)
- **Playlist Support**: Detect and display all videos in a playlist with selection UI
- **Format & Quality Selection**: Choose from Best Video, Best Audio, 1080p, 720p, 480p, or MP3
- **Download Queue**: Add multiple downloads with real-time progress via WebSocket
- **Queue Management**: Pause, resume, and cancel downloads
- **Download History**: View completed downloads with thumbnails
- **Settings Panel**: Configure output directory and concurrent download limits
- **Multi-platform Detection**: Recognizes YouTube, Instagram, and other sites with appropriate icons

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **yt-dlp** - YouTube-DL fork with additional features
- **SQLite** + **SQLAlchemy** - Lightweight database for queue/history
- **WebSockets** - Real-time progress updates
- **FFmpeg** - Required for video/audio merging

### Frontend
- **React 19** + **Vite** - Fast modern frontend
- **TailwindCSS** - Utility-first styling
- **Lucide React** - Beautiful icons

## Project Structure

```
yt_downloader/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── config.py            # Settings configuration
│   ├── database.py          # SQLite/SQLAlchemy setup
│   ├── models.py            # Database models
│   ├── schemas.py           # Pydantic schemas
│   ├── routers/
│   │   ├── downloads.py     # Download API endpoints
│   │   └── settings.py      # Settings API endpoints
│   ├── services/
│   │   ├── queue_manager.py # Download queue logic
│   │   └── ytdlp_service.py # yt-dlp wrapper
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main application
│   │   ├── components/      # React components
│   │   │   ├── Header.jsx
│   │   │   ├── UrlInput.jsx
│   │   │   ├── VideoCard.jsx
│   │   │   ├── PlaylistCard.jsx
│   │   │   ├── FormatSelector.jsx
│   │   │   ├── DownloadQueue.jsx
│   │   │   ├── QueueItem.jsx
│   │   │   └── HistoryList.jsx
│   │   └── services/
│   │       └── api.js       # API client
│   └── package.json
├── PRD.md                   # Product Requirements Document
└── UI_DESIGN_SYSTEM.md      # UI Design Guidelines
```

## Getting Started

### Prerequisites

- Python 3.9+
- Node.js 18+
- FFmpeg (for video/audio merging)

### Installation

1. **Clone the repository**
   ```bash
   cd yt_downloader
   ```

2. **Setup Backend**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. **Setup Frontend**
   ```bash
   cd frontend
   npm install
   ```

### Running the Application

1. **Start Backend** (Terminal 1)
   ```bash
   cd backend
   source venv/bin/activate
   python main.py
   ```
   Backend runs at: http://localhost:8000

2. **Start Frontend** (Terminal 2)
   ```bash
   cd frontend
   npm run dev
   ```
   Frontend runs at: http://localhost:5173

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| POST | `/api/downloads/info` | Fetch video/playlist info |
| POST | `/api/downloads/start` | Start download |
| GET | `/api/downloads/queue` | Get download queue |
| GET | `/api/downloads/history` | Get download history |
| POST | `/api/downloads/{id}/pause` | Pause download |
| POST | `/api/downloads/{id}/resume` | Resume download |
| DELETE | `/api/downloads/{id}` | Cancel/delete download |
| GET | `/api/settings` | Get settings |
| PUT | `/api/settings` | Update settings |
| WS | `/ws` | WebSocket for real-time updates |

## Configuration

Settings are stored in the database and can be modified via the UI:

- **Download Directory**: Where files are saved (default: `~/Downloads`)
- **Max Concurrent Downloads**: Number of parallel downloads (default: 2)

## Roadmap

See [PRD.md](PRD.md) for the full product roadmap.

### Post-MVP Features
- [ ] Custom yt-dlp arguments
- [ ] Cookie import for restricted content
- [ ] SponsorBlock integration
- [ ] Dark/Light mode toggle
- [ ] Browser notifications
- [ ] Docker deployment

## License

This project is for personal use. Please respect copyright laws and platform terms of service when downloading content.

---

**Disclaimer**: Downloading copyrighted content without permission may violate laws or platform terms. Use responsibly for personal backups or public domain material.
