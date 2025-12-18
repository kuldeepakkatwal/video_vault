import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';

export default function UrlInput({ onSubmit, isLoading }) {
    const [url, setUrl] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (url.trim()) onSubmit(url.trim());
    };

    return (
        <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: '600px', margin: '0 auto', padding: '0 24px', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', gap: '12px' }}>
                <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste video URL here..."
                    disabled={isLoading}
                    style={{
                        flex: 1,
                        padding: '12px 16px',
                        fontSize: '15px',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        outline: 'none',
                        backgroundColor: '#fff',
                        minWidth: 0,
                    }}
                />
                <button
                    type="submit"
                    disabled={!url.trim() || isLoading}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '12px 20px',
                        backgroundColor: '#6366f1',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 500,
                        cursor: !url.trim() || isLoading ? 'not-allowed' : 'pointer',
                        opacity: !url.trim() || isLoading ? 0.6 : 1,
                        flexShrink: 0,
                    }}
                >
                    {isLoading ? (
                        <>
                            <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} />
                            Fetching...
                        </>
                    ) : (
                        <>
                            <Search style={{ width: 16, height: 16 }} />
                            Fetch
                        </>
                    )}
                </button>
            </div>
            <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '13px', marginTop: '12px', width: '100%' }}>
                YouTube, Instagram, TikTok, Twitter & 1000+ sites
            </p>
        </form>
    );
}
