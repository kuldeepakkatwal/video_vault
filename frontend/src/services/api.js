const API_BASE = '/api';
const WS_BASE = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`;

/**
 * Fetch video information from URL
 */
export async function getVideoInfo(url) {
    const response = await fetch(`${API_BASE}/info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to fetch video info');
    }

    return response.json();
}

/**
 * Start a download
 */
export async function startDownload(url, formatId = null, qualityPreset = 'best', outputFormat = 'mp4') {
    const response = await fetch(`${API_BASE}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            url,
            format_id: formatId,
            quality_preset: qualityPreset,
            output_format: outputFormat,
        }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to start download');
    }

    return response.json();
}

/**
 * Get playlist information with all entries
 */
export async function getPlaylistInfo(url) {
    const response = await fetch(`${API_BASE}/playlist-info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to fetch playlist info');
    }

    return response.json();
}

/**
 * Download entire playlist
 */
export async function downloadPlaylist(url, qualityPreset = 'best', outputFormat = 'mp4') {
    const response = await fetch(`${API_BASE}/download-playlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            url,
            quality_preset: qualityPreset,
            output_format: outputFormat,
        }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to start playlist download');
    }

    return response.json();
}

/**
 * Get current download queue
 */
export async function getQueue() {
    const response = await fetch(`${API_BASE}/queue`);

    if (!response.ok) {
        throw new Error('Failed to fetch queue');
    }

    return response.json();
}

/**
 * Remove item from queue
 */
export async function removeFromQueue(downloadId) {
    const response = await fetch(`${API_BASE}/queue/${downloadId}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        throw new Error('Failed to remove from queue');
    }

    return response.json();
}

/**
 * Pause or resume a download
 */
export async function updateQueueItem(downloadId, action) {
    const response = await fetch(`${API_BASE}/queue/${downloadId}?action=${action}`, {
        method: 'PATCH',
    });

    if (!response.ok) {
        throw new Error(`Failed to ${action} download`);
    }

    return response.json();
}

/**
 * Get download history
 */
export async function getHistory(limit = 50, offset = 0) {
    const response = await fetch(`${API_BASE}/history?limit=${limit}&offset=${offset}`);

    if (!response.ok) {
        throw new Error('Failed to fetch history');
    }

    return response.json();
}

/**
 * Delete history item
 */
export async function deleteHistoryItem(downloadId) {
    const response = await fetch(`${API_BASE}/history/${downloadId}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        throw new Error('Failed to delete history item');
    }

    return response.json();
}

/**
 * Clear all history
 */
export async function clearHistory() {
    const response = await fetch(`${API_BASE}/history`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        throw new Error('Failed to clear history');
    }

    return response.json();
}

/**
 * Get settings
 */
export async function getSettings() {
    const response = await fetch(`${API_BASE}/settings`);

    if (!response.ok) {
        throw new Error('Failed to fetch settings');
    }

    return response.json();
}

/**
 * Update settings
 */
export async function updateSettings(settings) {
    const response = await fetch(`${API_BASE}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
    });

    if (!response.ok) {
        throw new Error('Failed to update settings');
    }

    return response.json();
}

/**
 * WebSocket connection manager
 */
export function createWebSocket(onMessage, onError, onClose) {
    let ws = null;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;

    function connect() {
        ws = new WebSocket(WS_BASE);

        ws.onopen = () => {
            console.log('WebSocket connected');
            reconnectAttempts = 0;
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                onMessage(data);
            } catch (e) {
                console.error('Failed to parse WebSocket message:', e);
            }
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            if (onError) onError(error);
        };

        ws.onclose = () => {
            console.log('WebSocket disconnected');
            if (onClose) onClose();

            // Reconnect logic
            if (reconnectAttempts < maxReconnectAttempts) {
                reconnectAttempts++;
                setTimeout(connect, 1000 * Math.pow(2, reconnectAttempts));
            }
        };
    }

    connect();

    return {
        send: (message) => {
            if (ws && ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify(message));
            }
        },
        close: () => {
            if (ws) {
                ws.close();
            }
        },
    };
}

/**
 * Get Mega file info
 */
export async function getMegaInfo(url) {
    const response = await fetch(`${API_BASE}/mega/info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to fetch Mega file info');
    }

    return response.json();
}

/**
 * Start Mega download
 */
export async function startMegaDownload(url) {
    const response = await fetch(`${API_BASE}/mega/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to start Mega download');
    }

    return response.json();
}

/**
 * Get Google Drive file info
 */
export async function getGDriveInfo(url) {
    const response = await fetch(`${API_BASE}/gdrive/info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to fetch Google Drive file info');
    }

    return response.json();
}

/**
 * Start Google Drive download
 */
export async function startGDriveDownload(url) {
    const response = await fetch(`${API_BASE}/gdrive/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to start Google Drive download');
    }

    return response.json();
}
