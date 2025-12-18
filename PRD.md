# Product Requirements Document (PRD): VideoVault - Self-Hosted yt-dlp Web Downloader

## 1. Overview

**Product Name**: VideoVault  
**Description**: A modern, self-hosted web application that provides a clean and intuitive graphical user interface for **yt-dlp**, enabling users to download videos and audio from YouTube and thousands of supported sites. Inspired by desktop tools like Stacher and popular web UIs such as MeTube and YouTubeDL-Material, VideoVault focuses on ease of use, performance, and extensibility while remaining fully local (no cloud processing).

**Goal**: Deliver a beautiful, responsive web frontend that makes yt-dlp accessible to non-technical users, with advanced options for power users. Prioritize privacy, speed, and reliability in a self-hosted environment.

**Target Audience**:
- Home users archiving personal media
- Tech enthusiasts managing large collections
- Families/NAS owners wanting a shared downloader
- Developers seeking a customizable base

**Key Differentiators**:
- Modern dark-themed UI (similar to Stacher's sleek design)
- Real-time progress with WebSockets
- Quality presets and full format selection
- Download queue management
- Cookie support for restricted content

## 2. Core Features

### MVP (Minimum Viable Product)

1. **URL Input & Download Initiation**
   - Large input field for pasting single video, playlist, or channel URLs
   - Auto-detect and fetch video info (title, thumbnail, duration)

2. **Format & Quality Selection**
   - List all available formats (via yt-dlp -F)
   - Presets: Best Video, Best Audio, 1080p, 4K, MP3, etc.
   - Options for subtitles, thumbnails, metadata

3. **Download Queue**
   - Add multiple URLs to a queue
   - Concurrent downloads (configurable, default 2-4)
   - Real-time progress bars, speed, ETA
   - Pause/resume/cancel/reorder

4. **Download History**
   - List completed downloads with thumbnails
   - Re-download or delete options

5. **Basic Settings**
   - Output directory configuration
   - Default quality preset
   - Auto-update yt-dlp

### Post-MVP Features (Phased)

1. **Advanced Options**
   - Custom yt-dlp arguments field
   - Cookie import (browser export or file) for age-restricted/private videos
   - SponsorBlock integration

2. **File Management**
   - Built-in file browser for downloads folder
   - Search/filter downloads
   - Bulk delete

3. **User Experience Enhancements**
   - Dark/light mode toggle
   - Responsive mobile design
   - Notifications (browser or email on completion)

4. **Nice-to-Have**
   - Playlist/channel subscriptions (periodic checks)
   - API for integrations/bookmarklets
   - Multi-user support with authentication

## 3. User Flows

1. **Basic Download**
   - User pastes URL → App fetches info → Select quality → Add to queue → Download starts → View progress → Completion notification

2. **Playlist Download**
   - Paste playlist URL → Show estimated items → Choose format → Queue entire playlist

3. **Restricted Video**
   - Import cookies → Paste private URL → Successful download

## 4. Technical Requirements

- **Backend**: Node.js (Express) or Python (FastAPI/Flask) – Run yt-dlp via subprocess
- **Frontend**: React/Vue/Svelte with modern UI library (e.g., Tailwind + DaisyUI or Shadcn)
- **Real-time**: WebSockets (Socket.io or similar) for progress updates
- **Dependencies**: yt-dlp, FFmpeg (required for merging)
- **Deployment**: Docker Compose (primary), with volumes for downloads/config
- **Database**: SQLite for queue/history (lightweight)
- **Security**: Optional basic auth; rate limiting to prevent abuse

## 5. Non-Functional Requirements

- **Performance**: Handle concurrent downloads without high CPU/memory spikes
- **Reliability**: Auto-retry failed segments; graceful error handling for yt-dlp changes
- **Accessibility**: Keyboard navigation, screen reader support
- **Legal Note**: Include disclaimer about respecting platform ToS and copyright

## 6. Success Metrics

- Active deployments (via optional anonymous telemetry)
- User feedback on ease of use vs. command-line
- Low crash reports

**Important Reminder**: Downloading copyrighted content without permission may violate laws or platform terms. Use responsibly for personal backups or public domain material.