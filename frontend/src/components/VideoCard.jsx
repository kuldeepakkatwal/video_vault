import { useState } from 'react';
import { Play, Download, ExternalLink, Clock } from 'lucide-react';

export default function VideoCard({ video, onDownload, isDownloading }) {
    const [imgError, setImgError] = useState(false);

    const formatDuration = (s) => {
        if (!s) return null;
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${sec.toString().padStart(2, '0')}`;
    };

    return (
        <div style={{
            display: 'flex',
            gap: '16px',
            padding: '16px',
            backgroundColor: '#fff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
        }}>
            {/* Thumbnail - FIXED SIZE */}
            <div style={{
                width: '160px',
                height: '90px',
                minWidth: '160px',
                backgroundColor: '#f1f5f9',
                borderRadius: '8px',
                overflow: 'hidden',
                position: 'relative',
                flexShrink: 0,
            }}>
                {!imgError && video.thumbnail ? (
                    <img
                        src={video.thumbnail}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={() => setImgError(true)}
                        referrerPolicy="no-referrer"
                    />
                ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Play style={{ width: 32, height: 32, color: '#cbd5e1' }} />
                    </div>
                )}
                {video.duration && (
                    <span style={{
                        position: 'absolute',
                        bottom: '4px',
                        right: '4px',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        color: '#fff',
                        fontSize: '11px',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                    }}>
                        <Clock style={{ width: 12, height: 12 }} />
                        {formatDuration(video.duration)}
                    </span>
                )}
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{
                    fontWeight: 600,
                    color: '#0f172a',
                    marginBottom: '4px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                }}>
                    {video.title}
                </h3>
                {(video.uploader || video.channel) && (
                    <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '12px' }}>
                        {video.uploader || video.channel}
                    </p>
                )}

                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={onDownload}
                        disabled={isDownloading}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 16px',
                            backgroundColor: '#6366f1',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '14px',
                            fontWeight: 500,
                            cursor: isDownloading ? 'not-allowed' : 'pointer',
                            opacity: isDownloading ? 0.7 : 1,
                        }}
                    >
                        {isDownloading ? 'Starting...' : <><Download style={{ width: 16, height: 16 }} /> Download</>}
                    </button>
                    {video.url && (
                        <a
                            href={video.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '8px 16px',
                                backgroundColor: '#fff',
                                color: '#475569',
                                border: '1px solid #e2e8f0',
                                borderRadius: '8px',
                                fontSize: '14px',
                                fontWeight: 500,
                                textDecoration: 'none',
                            }}
                        >
                            <ExternalLink style={{ width: 16, height: 16 }} /> Open
                        </a>
                    )}
                </div>
            </div>
        </div>
    );
}
