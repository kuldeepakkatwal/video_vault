import { useState } from 'react';
import { Play, Folder, Trash2, ExternalLink, Loader2, Clock } from 'lucide-react';

export default function HistoryList({ items, onUpdate }) {
    const [loading, setLoading] = useState(null);

    const handleOpenFolder = async (path) => {
        setLoading(path);
        try { await fetch(`/api/open-folder?file_path=${encodeURIComponent(path || '')}`, { method: 'POST' }); }
        catch (e) { console.error(e); }
        finally { setLoading(null); }
    };

    const handleDelete = async (id) => {
        setLoading(id);
        try { await fetch(`/api/downloads/${id}`, { method: 'DELETE' }); onUpdate(); }
        catch (e) { console.error(e); }
        finally { setLoading(null); }
    };

    const formatDuration = (s) => s ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : null;
    const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    if (items.length === 0) {
        return (
            <div style={{ padding: '48px', textAlign: 'center', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <Clock style={{ width: 40, height: 40, color: '#e2e8f0', margin: '0 auto 12px' }} />
                <p style={{ color: '#94a3b8' }}>No downloads yet</p>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {items.map(item => (
                <div
                    key={item.id}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px',
                        backgroundColor: '#fff',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                    }}
                >
                    {/* Thumbnail - FIXED SMALL SIZE */}
                    <div style={{
                        width: '80px',
                        height: '48px',
                        minWidth: '80px',
                        backgroundColor: '#f1f5f9',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        position: 'relative',
                        flexShrink: 0,
                    }}>
                        {item.thumbnail ? (
                            <img
                                src={item.thumbnail}
                                alt=""
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                referrerPolicy="no-referrer"
                                onError={e => e.target.style.display = 'none'}
                            />
                        ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Play style={{ width: 20, height: 20, color: '#cbd5e1' }} />
                            </div>
                        )}
                        {item.duration && (
                            <span style={{
                                position: 'absolute',
                                bottom: '2px',
                                right: '2px',
                                backgroundColor: 'rgba(0,0,0,0.7)',
                                color: '#fff',
                                fontSize: '10px',
                                padding: '1px 4px',
                                borderRadius: '3px',
                            }}>
                                {formatDuration(item.duration)}
                            </span>
                        )}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <h4 style={{
                            fontSize: '14px',
                            fontWeight: 500,
                            color: '#0f172a',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            marginBottom: '2px',
                        }}>
                            {item.title || 'Unknown'}
                        </h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#94a3b8' }}>
                            {item.completed_at && <span>{formatDate(item.completed_at)}</span>}
                            {item.status === 'completed' && <span style={{ color: '#22c55e' }}>✓</span>}
                            {item.status === 'failed' && <span style={{ color: '#ef4444' }}>✗</span>}
                        </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '4px' }}>
                        {item.file_path && (
                            <button
                                onClick={() => handleOpenFolder(item.file_path)}
                                disabled={loading === item.file_path}
                                style={{
                                    padding: '8px',
                                    color: '#94a3b8',
                                    backgroundColor: 'transparent',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                }}
                            >
                                {loading === item.file_path ? <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} /> : <Folder style={{ width: 16, height: 16 }} />}
                            </button>
                        )}
                        {item.url && (
                            <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    padding: '8px',
                                    color: '#94a3b8',
                                    display: 'flex',
                                    alignItems: 'center',
                                }}
                            >
                                <ExternalLink style={{ width: 16, height: 16 }} />
                            </a>
                        )}
                        <button
                            onClick={() => handleDelete(item.id)}
                            disabled={loading === item.id}
                            style={{
                                padding: '8px',
                                color: '#94a3b8',
                                backgroundColor: 'transparent',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                            }}
                        >
                            {loading === item.id ? <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} /> : <Trash2 style={{ width: 16, height: 16 }} />}
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
}
