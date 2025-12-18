import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';

// All possible quality presets
const allVideoPresets = [
    { id: 'best', label: 'Best' },
    { id: '4k', label: '4K' },
    { id: '1440p', label: '1440p' },
    { id: '1080p', label: '1080p' },
    { id: '720p', label: '720p' },
    { id: '480p', label: '480p' },
    { id: '360p', label: '360p' },
];

const audioFormats = [
    { id: 'mp3', label: 'MP3' },
    { id: 'm4a', label: 'M4A' },
    { id: 'wav', label: 'WAV' },
    { id: 'flac', label: 'FLAC' },
];

const videoFormats = [
    { id: 'mp4', label: 'MP4' },
    { id: 'webm', label: 'WebM' },
    { id: 'mkv', label: 'MKV' },
];

const btnStyle = {
    padding: '6px 12px',
    fontSize: '14px',
    fontWeight: '500',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    cursor: 'pointer',
    transition: 'all 0.15s',
};

const btnActiveStyle = {
    ...btnStyle,
    backgroundColor: '#eef2ff',
    color: '#4f46e5',
    borderColor: '#a5b4fc',
};

const btnInactiveStyle = {
    ...btnStyle,
    backgroundColor: '#fff',
    color: '#475569',
};

const btnDisabledStyle = {
    ...btnStyle,
    backgroundColor: '#f8fafc',
    color: '#cbd5e1',
    cursor: 'not-allowed',
    opacity: 0.6,
};

export default function FormatSelector({
    selected,
    onChange,
    outputFormat,
    onOutputFormatChange,
    availableQualities = [] // from video info
}) {
    const [mode, setMode] = useState('video');

    // Sync mode with selected quality
    useEffect(() => {
        if (selected === 'audio') {
            setMode('audio');
        }
    }, [selected]);

    const handleModeChange = (newMode) => {
        setMode(newMode);
        if (newMode === 'audio') {
            onChange('audio');
            onOutputFormatChange?.('mp3');
        } else {
            onChange('best');
            onOutputFormatChange?.('mp4');
        }
    };

    // Filter video presets based on available qualities
    // Always show "Best", then only qualities that exist
    const videoPresets = allVideoPresets.filter(preset => {
        if (preset.id === 'best') return true;
        return availableQualities.length === 0 || availableQualities.includes(preset.id);
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Mode Toggle */}
            <div style={{ display: 'flex', gap: '8px' }}>
                <button
                    type="button"
                    onClick={() => handleModeChange('video')}
                    style={{
                        flex: 1,
                        padding: '10px 16px',
                        fontSize: '14px',
                        fontWeight: '500',
                        borderRadius: '8px',
                        border: mode === 'video' ? '1px solid #6366f1' : '1px solid #e2e8f0',
                        backgroundColor: mode === 'video' ? '#6366f1' : '#fff',
                        color: mode === 'video' ? '#fff' : '#475569',
                        cursor: 'pointer',
                    }}
                >
                    {mode === 'video' && <Check style={{ width: 14, height: 14, display: 'inline', marginRight: 4 }} />}
                    Video
                </button>
                <button
                    type="button"
                    onClick={() => handleModeChange('audio')}
                    style={{
                        flex: 1,
                        padding: '10px 16px',
                        fontSize: '14px',
                        fontWeight: '500',
                        borderRadius: '8px',
                        border: mode === 'audio' ? '1px solid #6366f1' : '1px solid #e2e8f0',
                        backgroundColor: mode === 'audio' ? '#6366f1' : '#fff',
                        color: mode === 'audio' ? '#fff' : '#475569',
                        cursor: 'pointer',
                    }}
                >
                    {mode === 'audio' && <Check style={{ width: 14, height: 14, display: 'inline', marginRight: 4 }} />}
                    Audio Only
                </button>
            </div>

            {/* Video Options */}
            {mode === 'video' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#64748b', marginBottom: '8px' }}>
                            Quality {availableQualities.length > 0 && <span style={{ color: '#22c55e' }}>({availableQualities.length} available)</span>}
                        </label>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {videoPresets.map(({ id, label }) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => onChange(id)}
                                    style={selected === id ? btnActiveStyle : btnInactiveStyle}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#64748b', marginBottom: '8px' }}>
                            Format
                        </label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            {videoFormats.map(({ id, label }) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => onOutputFormatChange?.(id)}
                                    style={outputFormat === id ? btnActiveStyle : btnInactiveStyle}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Audio Options */}
            {mode === 'audio' && (
                <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#64748b', marginBottom: '8px' }}>
                        Audio Format
                    </label>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {audioFormats.map(({ id, label }) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => onOutputFormatChange?.(id)}
                                style={outputFormat === id ? btnActiveStyle : btnInactiveStyle}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
