import { Pause, Play, X, Loader2 } from 'lucide-react';

export default function QueueItem({ item, onPause, onResume, onCancel }) {
    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px',
            backgroundColor: '#fff',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
        }}>
            {/* Thumbnail - FIXED SMALL SIZE */}
            <div style={{
                width: '64px',
                height: '40px',
                minWidth: '64px',
                backgroundColor: '#f1f5f9',
                borderRadius: '6px',
                overflow: 'hidden',
                flexShrink: 0,
            }}>
                {item.thumbnail ? (
                    <img
                        src={item.thumbnail}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        referrerPolicy="no-referrer"
                    />
                ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Loader2 style={{ width: 12, height: 12, color: '#cbd5e1', animation: 'spin 1s linear infinite' }} />
                    </div>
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
                    marginBottom: '6px',
                }}>
                    {item.title || 'Fetching...'}
                </h4>

                {item.status === 'downloading' && (
                    <div style={{
                        height: '6px',
                        backgroundColor: '#e2e8f0',
                        borderRadius: '3px',
                        overflow: 'hidden',
                    }}>
                        <div style={{
                            height: '100%',
                            backgroundColor: '#6366f1',
                            borderRadius: '3px',
                            width: `${item.progress || 0}%`,
                            transition: 'width 0.3s',
                        }} />
                    </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', fontSize: '12px', color: '#64748b' }}>
                    <span style={{ textTransform: 'capitalize' }}>{item.status}</span>
                    {item.progress > 0 && <span>{Math.round(item.progress)}%</span>}
                    {item.speed && <span>{item.speed}</span>}
                </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '4px' }}>
                {item.status === 'downloading' && (
                    <button
                        onClick={() => onPause(item.id)}
                        style={{
                            padding: '8px',
                            color: '#94a3b8',
                            backgroundColor: 'transparent',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                        }}
                    >
                        <Pause style={{ width: 16, height: 16 }} />
                    </button>
                )}
                {item.status === 'paused' && (
                    <button
                        onClick={() => onResume(item.id)}
                        style={{
                            padding: '8px',
                            color: '#94a3b8',
                            backgroundColor: 'transparent',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                        }}
                    >
                        <Play style={{ width: 16, height: 16 }} />
                    </button>
                )}
                <button
                    onClick={() => onCancel(item.id)}
                    style={{
                        padding: '8px',
                        color: '#94a3b8',
                        backgroundColor: 'transparent',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                    }}
                >
                    <X style={{ width: 16, height: 16 }} />
                </button>
            </div>
        </div>
    );
}
