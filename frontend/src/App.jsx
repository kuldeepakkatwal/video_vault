import { useState, useEffect } from 'react';
import { Download, Clock, Settings, Folder, Play, Trash2, ExternalLink, Search, Loader2, Check, Youtube, Instagram, Globe, Pause, X, Cloud, HardDrive } from 'lucide-react';
import {
  getVideoInfo,
  startDownload,
  getPlaylistInfo,
  downloadPlaylist,
  getQueue,
  getHistory,
  getSettings,
  updateSettings,
  updateQueueItem,
  removeFromQueue,
  createWebSocket,
  getMegaInfo,
  startMegaDownload,
  getGDriveInfo,
  startGDriveDownload,
} from './services/api';

// Dark theme colors
const colors = {
  bg: '#0f0f1a',
  card: '#1a1a2e',
  cardBorder: '#2a2a4a',
  accent: '#6366f1',
  accentHover: '#5855eb',
  text: '#e2e8f0',
  textMuted: '#94a3b8',
  textDark: '#64748b',
  success: '#22c55e',
  error: '#ef4444',
};

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [downloadSource, setDownloadSource] = useState('youtube'); // youtube, mega, gdrive
  const [isLoading, setIsLoading] = useState(false);
  const [videoInfo, setVideoInfo] = useState(null);
  const [playlistInfo, setPlaylistInfo] = useState(null);
  const [cloudFileInfo, setCloudFileInfo] = useState(null); // For Mega/GDrive file info
  const [selectedVideos, setSelectedVideos] = useState(new Set()); // Track selected playlist videos
  const [selectedQuality, setSelectedQuality] = useState('best');
  const [outputFormat, setOutputFormat] = useState('mp4');
  const [queue, setQueue] = useState([]);
  const [history, setHistory] = useState([]);
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => { loadQueue(); loadHistory(); loadSettings(); }, []);

  useEffect(() => {
    const ws = createWebSocket(
      (msg) => {
        if (msg.type === 'progress' || msg.type === 'status') {
          setQueue(prev => prev.map(item => item.id === msg.download_id ? { ...item, ...msg.data } : item));
          if (msg.data?.status === 'completed') loadHistory();
        }
      },
      (err) => console.error(err),
      () => console.log('WS closed')
    );
    return () => ws.close();
  }, []);

  const loadQueue = async () => { try { setQueue(await getQueue()); } catch (e) { console.error(e); } };
  const loadHistory = async () => { try { setHistory(await getHistory()); } catch (e) { console.error(e); } };
  const loadSettings = async () => { try { setSettings(await getSettings()); } catch (e) { console.error(e); } };

  const handleFetchUrl = async (url) => {
    setIsLoading(true); setError(null); setVideoInfo(null); setPlaylistInfo(null); setSelectedVideos(new Set());
    try {
      const info = await getVideoInfo(url);
      if (info.is_playlist) {
        const playlist = await getPlaylistInfo(url);
        setPlaylistInfo(playlist);
        // Videos start unselected - user can select what they want
      } else {
        setVideoInfo(info);
      }
    } catch (e) { setError(e.message || 'Failed to fetch'); }
    finally { setIsLoading(false); }
  };

  const handleDownloadPlaylist = async () => {
    if (!playlistInfo) return;
    setIsDownloading(true);
    try {
      await downloadPlaylist(playlistInfo.url, selectedQuality, outputFormat);
      setPlaylistInfo(null);
      setSelectedVideos(new Set());
      await loadQueue();
    } catch (e) { setError(e.message || 'Failed to start playlist download'); }
    finally { setIsDownloading(false); }
  };

  const handleDownloadSelected = async () => {
    if (!playlistInfo || selectedVideos.size === 0) return;
    setIsDownloading(true);
    try {
      // Download each selected video individually
      const selectedEntries = playlistInfo.entries.filter((_, i) => selectedVideos.has(i));
      for (const entry of selectedEntries) {
        await startDownload(entry.url, null, selectedQuality, outputFormat);
      }
      setPlaylistInfo(null);
      setSelectedVideos(new Set());
      await loadQueue();
    } catch (e) { setError(e.message || 'Failed to start downloads'); }
    finally { setIsDownloading(false); }
  };

  const toggleVideoSelection = (index) => {
    setSelectedVideos(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) newSet.delete(index);
      else newSet.add(index);
      return newSet;
    });
  };

  const selectAllVideos = () => {
    if (playlistInfo?.entries) {
      setSelectedVideos(new Set(playlistInfo.entries.map((_, i) => i)));
    }
  };

  const deselectAllVideos = () => {
    setSelectedVideos(new Set());
  };

  const handleDownload = async () => {
    if (!videoInfo) return;
    setIsDownloading(true);
    try {
      await startDownload(videoInfo.url, null, selectedQuality, outputFormat);
      setVideoInfo(null);
      await loadQueue();
    } catch (e) { setError(e.message || 'Failed to start download'); }
    finally { setIsDownloading(false); }
  };

  // Handle fetching for Mega/GDrive
  const handleFetchCloudUrl = async (url) => {
    setIsLoading(true); setError(null); setCloudFileInfo(null);
    try {
      let info;
      if (downloadSource === 'mega') {
        info = await getMegaInfo(url);
      } else if (downloadSource === 'gdrive') {
        info = await getGDriveInfo(url);
      }
      setCloudFileInfo(info);
    } catch (e) { setError(e.message || 'Failed to fetch file info'); }
    finally { setIsLoading(false); }
  };

  // Handle download for Mega/GDrive
  const handleCloudDownload = async () => {
    if (!cloudFileInfo) return;
    setIsDownloading(true);
    try {
      if (downloadSource === 'mega') {
        await startMegaDownload(cloudFileInfo.url);
      } else if (downloadSource === 'gdrive') {
        await startGDriveDownload(cloudFileInfo.url);
      }
      setCloudFileInfo(null);
      await loadQueue();
    } catch (e) { setError(e.message || 'Failed to start download'); }
    finally { setIsDownloading(false); }
  };

  // Switch download source and reset state
  const switchSource = (source) => {
    setDownloadSource(source);
    setVideoInfo(null);
    setPlaylistInfo(null);
    setCloudFileInfo(null);
    setError(null);
  };

  const handleUpdateSettings = async (s) => {
    try { setSettings(await updateSettings(s)); }
    catch (e) { setError(e.message || 'Failed to update settings'); }
  };

  const handleBrowseFolder = async () => {
    try {
      const res = await fetch('/api/settings/browse-folder', { method: 'POST' });
      const data = await res.json();
      if (data.path) handleUpdateSettings({ downloads_dir: data.path });
    } catch (e) { console.error(e); }
  };

  const handleDeleteHistory = async (id) => {
    try { await fetch(`/api/downloads/${id}`, { method: 'DELETE' }); loadHistory(); }
    catch (e) { console.error(e); }
  };

  const handleOpenFolder = async (path) => {
    try { await fetch(`/api/open-folder?file_path=${encodeURIComponent(path || '')}`, { method: 'POST' }); }
    catch (e) { console.error(e); }
  };

  const handlePauseQueue = async (id) => {
    try { await updateQueueItem(id, 'paused'); loadQueue(); } catch (e) { console.error(e); }
  };

  const handleResumeQueue = async (id) => {
    try { await updateQueueItem(id, 'pending'); loadQueue(); } catch (e) { console.error(e); }
  };

  const handleCancelQueue = async (id) => {
    try { await removeFromQueue(id); loadQueue(); } catch (e) { console.error(e); }
  };

  const formatDuration = (s) => s ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '';
  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const activeQueue = queue.filter(i => ['pending', 'fetching', 'downloading', 'paused'].includes(i.status));

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.bg, color: colors.text, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      {/* Header with Navigation */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '32px', padding: '16px 24px', borderBottom: `1px solid ${colors.cardBorder}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: colors.accent }}>
          <Download size={20} />
          <span style={{ fontWeight: 600 }}>VideoVault</span>
        </div>
        <nav style={{ display: 'flex', gap: '8px' }}>
          <NavButton icon={<Download size={16} />} label="Download" active={currentPage === 'home'} onClick={() => setCurrentPage('home')} />
          <NavButton icon={<Clock size={16} />} label="History" active={currentPage === 'history'} onClick={() => setCurrentPage('history')} />
          <NavButton icon={<Settings size={16} />} label="Settings" active={currentPage === 'settings'} onClick={() => setCurrentPage('settings')} />
        </nav>
      </header>

      {/* Error Banner */}
      {error && (
        <div style={{ maxWidth: '700px', margin: '16px auto', padding: '12px 16px', backgroundColor: 'rgba(239,68,68,0.1)', border: `1px solid ${colors.error}`, borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: colors.error }}>{error}</span>
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: colors.error, cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* Main Content */}
      <main style={{ maxWidth: '700px', margin: '0 auto', padding: '32px 24px' }}>

        {/* DOWNLOAD PAGE */}
        {currentPage === 'home' && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>Download Files</h1>
              <p style={{ color: colors.textMuted, fontSize: '15px' }}>Paste a link to download from any platform</p>
            </div>

            {/* Source Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
              <button
                onClick={() => switchSource('youtube')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px 16px',
                  backgroundColor: downloadSource === 'youtube' ? colors.accent : colors.card,
                  color: downloadSource === 'youtube' ? '#fff' : colors.textMuted,
                  border: `1px solid ${downloadSource === 'youtube' ? colors.accent : colors.cardBorder}`,
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                <Youtube size={18} /> YouTube
              </button>
              <button
                onClick={() => switchSource('mega')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px 16px',
                  backgroundColor: downloadSource === 'mega' ? '#D9272E' : colors.card,
                  color: downloadSource === 'mega' ? '#fff' : colors.textMuted,
                  border: `1px solid ${downloadSource === 'mega' ? '#D9272E' : colors.cardBorder}`,
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                <Cloud size={18} /> Mega
              </button>
              <button
                onClick={() => switchSource('gdrive')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px 16px',
                  backgroundColor: downloadSource === 'gdrive' ? '#4285F4' : colors.card,
                  color: downloadSource === 'gdrive' ? '#fff' : colors.textMuted,
                  border: `1px solid ${downloadSource === 'gdrive' ? '#4285F4' : colors.cardBorder}`,
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                <HardDrive size={18} /> Google Drive
              </button>
            </div>

            {/* YouTube Section */}
            {downloadSource === 'youtube' && (
              <>
                <UrlInputComponent onSubmit={handleFetchUrl} isLoading={isLoading} placeholder="Paste YouTube, Instagram, or any video URL..." />
                <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '16px' }}>
                  <Youtube size={20} style={{ color: colors.textMuted }} />
                  <Instagram size={20} style={{ color: colors.textMuted }} />
                  <Globe size={20} style={{ color: colors.textMuted }} />
                </div>
              </>
            )}

            {/* Mega Section */}
            {downloadSource === 'mega' && (
              <>
                <UrlInputComponent onSubmit={handleFetchCloudUrl} isLoading={isLoading} placeholder="Paste Mega.nz link (e.g., mega.nz/file/...)..." />
                <p style={{ textAlign: 'center', fontSize: '12px', color: colors.textDark, marginTop: '12px' }}>
                  ⚠️ Note: Mega has a ~5GB/day download limit for free accounts
                </p>
              </>
            )}

            {/* Google Drive Section */}
            {downloadSource === 'gdrive' && (
              <>
                <UrlInputComponent onSubmit={handleFetchCloudUrl} isLoading={isLoading} placeholder="Paste Google Drive link (e.g., drive.google.com/file/d/...)..." />
                <p style={{ textAlign: 'center', fontSize: '12px', color: colors.textDark, marginTop: '12px' }}>
                  Works with public links ("Anyone with the link" access)
                </p>
              </>
            )}

            {/* Cloud File Preview (Mega/GDrive) */}
            {cloudFileInfo && (downloadSource === 'mega' || downloadSource === 'gdrive') && (
              <div style={{ marginTop: '32px', backgroundColor: colors.card, borderRadius: '12px', border: `1px solid ${colors.cardBorder}`, padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '64px', height: '64px', backgroundColor: downloadSource === 'mega' ? '#D9272E' : '#4285F4', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {downloadSource === 'mega' ? <Cloud size={32} color="#fff" /> : <HardDrive size={32} color="#fff" />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px' }}>{cloudFileInfo.name}</h3>
                    <p style={{ fontSize: '13px', color: colors.textMuted }}>
                      {cloudFileInfo.size > 0 ? `${(cloudFileInfo.size / (1024 * 1024)).toFixed(2)} MB` : 'Size unknown'}
                      {' • '}{downloadSource === 'mega' ? 'Mega.nz' : 'Google Drive'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleCloudDownload}
                  disabled={isDownloading}
                  style={{
                    width: '100%',
                    marginTop: '16px',
                    padding: '12px',
                    backgroundColor: downloadSource === 'mega' ? '#D9272E' : '#4285F4',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: 500,
                    cursor: isDownloading ? 'not-allowed' : 'pointer',
                    opacity: isDownloading ? 0.7 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <Download size={18} />
                  {isDownloading ? 'Starting Download...' : 'Download File'}
                </button>
              </div>
            )}

            {/* Video Preview */}
            {videoInfo && !playlistInfo && (
              <div style={{ marginTop: '32px' }}>
                <VideoCardComponent video={videoInfo} onDownload={handleDownload} isDownloading={isDownloading} />
                <div style={{ marginTop: '16px', backgroundColor: colors.card, borderRadius: '12px', border: `1px solid ${colors.cardBorder}`, padding: '20px' }}>
                  <p style={{ fontSize: '13px', color: colors.textMuted, marginBottom: '12px' }}>Quality</p>
                  <FormatSelectorComponent
                    selected={selectedQuality}
                    onChange={setSelectedQuality}
                    outputFormat={outputFormat}
                    onOutputFormatChange={setOutputFormat}
                    availableQualities={videoInfo.available_qualities || []}
                  />
                </div>
              </div>
            )}

            {/* Playlist Preview */}
            {playlistInfo && (
              <div style={{ marginTop: '32px' }}>
                {/* Playlist Header */}
                <div style={{ backgroundColor: colors.card, borderRadius: '12px', border: `1px solid ${colors.cardBorder}`, padding: '20px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '4px' }}>{playlistInfo.title}</h3>
                  <p style={{ fontSize: '13px', color: colors.textMuted, marginBottom: '16px' }}>
                    {playlistInfo.entries?.length || 0} videos • {selectedVideos.size} selected
                  </p>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                    <button
                      onClick={handleDownloadPlaylist}
                      disabled={isDownloading}
                      style={{ flex: 1, padding: '12px', backgroundColor: colors.accent, color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 500, cursor: 'pointer' }}
                    >
                      {isDownloading ? 'Starting...' : 'Download All'}
                    </button>
                    <button
                      onClick={handleDownloadSelected}
                      disabled={isDownloading || selectedVideos.size === 0}
                      style={{ flex: 1, padding: '12px', backgroundColor: selectedVideos.size > 0 ? colors.success : colors.cardBorder, color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 500, cursor: selectedVideos.size === 0 ? 'not-allowed' : 'pointer', opacity: selectedVideos.size === 0 ? 0.5 : 1 }}
                    >
                      Download Selected ({selectedVideos.size})
                    </button>
                  </div>

                  {/* Select All / None */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={selectAllVideos} style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: 'transparent', color: colors.textMuted, border: `1px solid ${colors.cardBorder}`, borderRadius: '6px', cursor: 'pointer' }}>
                      Select All
                    </button>
                    <button onClick={deselectAllVideos} style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: 'transparent', color: colors.textMuted, border: `1px solid ${colors.cardBorder}`, borderRadius: '6px', cursor: 'pointer' }}>
                      Select None
                    </button>
                  </div>
                </div>

                {/* Video List with Checkboxes */}
                <div style={{ marginTop: '12px', backgroundColor: colors.card, borderRadius: '12px', border: `1px solid ${colors.cardBorder}`, maxHeight: '400px', overflowY: 'auto' }}>
                  {playlistInfo.entries?.map((entry, index) => (
                    <div
                      key={index}
                      onClick={() => toggleVideoSelection(index)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 16px',
                        borderBottom: index < playlistInfo.entries.length - 1 ? `1px solid ${colors.cardBorder}` : 'none',
                        cursor: 'pointer',
                        backgroundColor: selectedVideos.has(index) ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                      }}
                    >
                      {/* Checkbox */}
                      <div style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '4px',
                        border: selectedVideos.has(index) ? 'none' : `2px solid ${colors.cardBorder}`,
                        backgroundColor: selectedVideos.has(index) ? colors.accent : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        {selectedVideos.has(index) && <Check size={14} color="#fff" />}
                      </div>

                      {/* Thumbnail */}
                      <div style={{ width: '64px', height: '36px', backgroundColor: colors.cardBorder, borderRadius: '4px', overflow: 'hidden', flexShrink: 0 }}>
                        {entry.thumbnail && <img src={entry.thumbnail} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} referrerPolicy="no-referrer" />}
                      </div>

                      {/* Title */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {entry.title || `Video ${index + 1}`}
                        </p>
                        {entry.duration && (
                          <p style={{ fontSize: '11px', color: colors.textDark }}>{Math.floor(entry.duration / 60)}:{String(Math.floor(entry.duration % 60)).padStart(2, '0')}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quality Selector */}
                <div style={{ marginTop: '16px', backgroundColor: colors.card, borderRadius: '12px', border: `1px solid ${colors.cardBorder}`, padding: '20px' }}>
                  <p style={{ fontSize: '13px', color: colors.textMuted, marginBottom: '12px' }}>Quality for selected videos</p>
                  <FormatSelectorComponent selected={selectedQuality} onChange={setSelectedQuality} outputFormat={outputFormat} onOutputFormatChange={setOutputFormat} availableQualities={[]} />
                </div>
              </div>
            )}

            {/* Active Downloads Queue */}
            {activeQueue.length > 0 && (
              <div style={{ marginTop: '32px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Download size={18} /> Downloads ({activeQueue.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activeQueue.map(item => (
                    <QueueItemComponent key={item.id} item={item} onPause={handlePauseQueue} onResume={handleResumeQueue} onCancel={handleCancelQueue} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* HISTORY PAGE */}
        {currentPage === 'history' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h1 style={{ fontSize: '24px', fontWeight: 700 }}>History</h1>
              {history.length > 0 && <span style={{ fontSize: '14px', color: colors.textMuted }}>{history.length} items</span>}
            </div>

            {history.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: colors.textMuted }}>
                <Clock size={40} style={{ marginBottom: '16px', opacity: 0.5 }} />
                <p>No downloads yet</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {history.map(item => (
                  <HistoryItemComponent key={item.id} item={item} onOpenFolder={handleOpenFolder} onDelete={handleDeleteHistory} formatDuration={formatDuration} formatDate={formatDate} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS PAGE */}
        {currentPage === 'settings' && settings && (
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>Settings</h1>

            <div style={{ backgroundColor: colors.card, borderRadius: '12px', border: `1px solid ${colors.cardBorder}`, padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Downloads Folder */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '8px' }}>
                  Downloads Folder
                </label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', backgroundColor: colors.bg, borderRadius: '8px', border: `1px solid ${colors.cardBorder}` }}>
                    <Folder size={16} style={{ color: colors.textMuted, flexShrink: 0 }} />
                    <span style={{ fontSize: '13px', color: colors.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {settings.downloads_dir}
                    </span>
                  </div>
                  <button onClick={handleBrowseFolder} style={{ padding: '10px 16px', backgroundColor: colors.accent, color: '#fff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}>
                    Browse
                  </button>
                </div>
              </div>

              {/* Max Concurrent Downloads */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '8px' }}>Max Concurrent Downloads</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={settings.max_concurrent_downloads}
                    onChange={(e) => handleUpdateSettings({ max_concurrent_downloads: parseInt(e.target.value) })}
                    style={{ flex: 1 }}
                  />
                  <span style={{ fontSize: '14px', fontWeight: 500, minWidth: '20px' }}>{settings.max_concurrent_downloads}</span>
                </div>
              </div>

              {/* Default Quality */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '8px' }}>Default Quality</label>
                <select
                  value={settings.default_quality}
                  onChange={(e) => handleUpdateSettings({ default_quality: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: colors.bg,
                    color: colors.text,
                    border: `1px solid ${colors.cardBorder}`,
                    borderRadius: '8px',
                    fontSize: '14px',
                  }}
                >
                  {settings.available_presets?.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Navigation Button Component
function NavButton({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '8px 12px',
        backgroundColor: active ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
        color: active ? '#6366f1' : '#94a3b8',
        border: 'none',
        borderRadius: '8px',
        fontSize: '14px',
        cursor: 'pointer',
      }}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

// URL Input Component
function UrlInputComponent({ onSubmit, isLoading, placeholder = "Paste video URL here..." }) {
  const [url, setUrl] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (url.trim()) onSubmit(url.trim());
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
      <input
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder={placeholder}
        disabled={isLoading}
        style={{
          flex: 1,
          padding: '14px 16px',
          backgroundColor: '#1a1a2e',
          color: '#e2e8f0',
          border: '1px solid #2a2a4a',
          borderRadius: '10px',
          fontSize: '15px',
          outline: 'none',
        }}
      />
      <button
        type="submit"
        disabled={!url.trim() || isLoading}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '14px 24px',
          backgroundColor: '#6366f1',
          color: '#fff',
          border: 'none',
          borderRadius: '10px',
          fontSize: '15px',
          fontWeight: 500,
          cursor: !url.trim() || isLoading ? 'not-allowed' : 'pointer',
          opacity: !url.trim() || isLoading ? 0.6 : 1,
        }}
      >
        {isLoading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Search size={18} />}
        {isLoading ? 'Fetching...' : 'Fetch'}
      </button>
    </form>
  );
}

// Video Card Component
function VideoCardComponent({ video, onDownload, isDownloading }) {
  return (
    <div style={{ backgroundColor: '#1a1a2e', borderRadius: '12px', border: '1px solid #2a2a4a', padding: '16px', display: 'flex', gap: '16px' }}>
      <div style={{ width: '160px', height: '90px', backgroundColor: '#2a2a4a', borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
        {video.thumbnail && <img src={video.thumbnail} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} referrerPolicy="no-referrer" />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{video.title}</h3>
        <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '12px' }}>{video.channel || video.uploader}</p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={onDownload} disabled={isDownloading} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', backgroundColor: '#6366f1', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 500, cursor: 'pointer' }}>
            <Download size={16} /> {isDownloading ? 'Starting...' : 'Download'}
          </button>
          {video.url && (
            <a href={video.url} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', backgroundColor: '#2a2a4a', color: '#e2e8f0', borderRadius: '8px', fontSize: '14px', textDecoration: 'none' }}>
              <ExternalLink size={16} /> Open
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// Format Selector Component
function FormatSelectorComponent({ selected, onChange, outputFormat, onOutputFormatChange, availableQualities = [] }) {
  const [mode, setMode] = useState(selected === 'audio' ? 'audio' : 'video');

  const allVideoPresets = [
    { id: 'best', label: 'Best' },
    { id: '4k', label: '4K' },
    { id: '1440p', label: '1440p' },
    { id: '1080p', label: '1080p' },
    { id: '720p', label: '720p' },
    { id: '480p', label: '480p' },
  ];

  const videoPresets = allVideoPresets.filter(p => p.id === 'best' || availableQualities.length === 0 || availableQualities.includes(p.id));
  const audioFormats = [{ id: 'mp3', label: 'MP3' }, { id: 'm4a', label: 'M4A' }, { id: 'wav', label: 'WAV' }, { id: 'flac', label: 'FLAC' }];
  const videoFormats = [{ id: 'mp4', label: 'MP4' }, { id: 'webm', label: 'WebM' }, { id: 'mkv', label: 'MKV' }];

  const handleModeChange = (newMode) => {
    setMode(newMode);
    if (newMode === 'audio') { onChange('audio'); onOutputFormatChange('mp3'); }
    else { onChange('best'); onOutputFormatChange('mp4'); }
  };

  const btnStyle = (active) => ({
    padding: '6px 12px',
    fontSize: '13px',
    fontWeight: 500,
    borderRadius: '6px',
    border: active ? '1px solid #6366f1' : '1px solid #2a2a4a',
    backgroundColor: active ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
    color: active ? '#818cf8' : '#94a3b8',
    cursor: 'pointer',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Mode Toggle */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button type="button" onClick={() => handleModeChange('video')} style={{ flex: 1, padding: '10px', fontSize: '14px', fontWeight: 500, borderRadius: '8px', border: mode === 'video' ? '1px solid #6366f1' : '1px solid #2a2a4a', backgroundColor: mode === 'video' ? '#6366f1' : 'transparent', color: mode === 'video' ? '#fff' : '#94a3b8', cursor: 'pointer' }}>
          {mode === 'video' && <Check size={14} style={{ marginRight: 4 }} />}Video
        </button>
        <button type="button" onClick={() => handleModeChange('audio')} style={{ flex: 1, padding: '10px', fontSize: '14px', fontWeight: 500, borderRadius: '8px', border: mode === 'audio' ? '1px solid #6366f1' : '1px solid #2a2a4a', backgroundColor: mode === 'audio' ? '#6366f1' : 'transparent', color: mode === 'audio' ? '#fff' : '#94a3b8', cursor: 'pointer' }}>
          {mode === 'audio' && <Check size={14} style={{ marginRight: 4 }} />}Audio Only
        </button>
      </div>

      {mode === 'video' && (
        <>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>Quality</label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {videoPresets.map(p => <button key={p.id} type="button" onClick={() => onChange(p.id)} style={btnStyle(selected === p.id)}>{p.label}</button>)}
            </div>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>Format</label>
            <div style={{ display: 'flex', gap: '6px' }}>
              {videoFormats.map(f => <button key={f.id} type="button" onClick={() => onOutputFormatChange(f.id)} style={btnStyle(outputFormat === f.id)}>{f.label}</button>)}
            </div>
          </div>
        </>
      )}

      {mode === 'audio' && (
        <div>
          <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>Audio Format</label>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {audioFormats.map(f => <button key={f.id} type="button" onClick={() => onOutputFormatChange(f.id)} style={btnStyle(outputFormat === f.id)}>{f.label}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}

// Queue Item Component
function QueueItemComponent({ item, onPause, onResume, onCancel }) {
  return (
    <div style={{ backgroundColor: '#1a1a2e', borderRadius: '8px', border: '1px solid #2a2a4a', padding: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div style={{ width: '64px', height: '40px', backgroundColor: '#2a2a4a', borderRadius: '6px', overflow: 'hidden', flexShrink: 0 }}>
        {item.thumbnail && <img src={item.thumbnail} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} referrerPolicy="no-referrer" />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '6px' }}>{item.title || 'Fetching...'}</p>
        <div style={{ height: '4px', backgroundColor: '#2a2a4a', borderRadius: '2px' }}>
          <div style={{ height: '100%', width: `${item.progress || 0}%`, backgroundColor: '#6366f1', borderRadius: '2px' }} />
        </div>
        <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontSize: '11px', color: '#64748b' }}>
          <span style={{ textTransform: 'capitalize' }}>{item.status}</span>
          {item.progress > 0 && <span>{Math.round(item.progress)}%</span>}
        </div>
      </div>
      <div style={{ display: 'flex', gap: '4px' }}>
        {item.status === 'downloading' && <button onClick={() => onPause(item.id)} style={{ padding: '6px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><Pause size={16} /></button>}
        {item.status === 'paused' && <button onClick={() => onResume(item.id)} style={{ padding: '6px', background: 'none', border: 'none', color: '#22c55e', cursor: 'pointer' }}><Play size={16} /></button>}
        <button onClick={() => onCancel(item.id)} style={{ padding: '6px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={16} /></button>
      </div>
    </div>
  );
}

// History Item Component
function HistoryItemComponent({ item, onOpenFolder, onDelete, formatDuration, formatDate }) {
  return (
    <div style={{ backgroundColor: '#1a1a2e', borderRadius: '10px', border: '1px solid #2a2a4a', padding: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div style={{ width: '80px', height: '48px', backgroundColor: '#2a2a4a', borderRadius: '6px', overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
        {item.thumbnail && <img src={item.thumbnail} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} referrerPolicy="no-referrer" />}
        {item.duration && <span style={{ position: 'absolute', bottom: '2px', right: '2px', padding: '1px 4px', backgroundColor: 'rgba(0,0,0,0.8)', borderRadius: '3px', fontSize: '10px' }}>{formatDuration(item.duration)}</span>}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '13px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '4px' }}>{item.title || 'Unknown'}</p>
        <p style={{ fontSize: '11px', color: '#64748b' }}>{item.completed_at ? formatDate(item.completed_at) : ''}</p>
      </div>
      <div style={{ display: 'flex', gap: '4px' }}>
        {item.file_path && <button onClick={() => onOpenFolder(item.file_path)} style={{ padding: '6px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><Folder size={16} /></button>}
        {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ padding: '6px', color: '#94a3b8' }}><ExternalLink size={16} /></a>}
        <button onClick={() => onDelete(item.id)} style={{ padding: '6px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><Trash2 size={16} /></button>
      </div>
    </div>
  );
}

export default App;
