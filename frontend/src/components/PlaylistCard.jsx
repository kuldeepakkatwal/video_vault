import { useState } from 'react';
import { Play, Download, List, Clock, Loader2 } from 'lucide-react';

export default function PlaylistCard({ playlist, onDownloadAll, isDownloading }) {
    const [showAll, setShowAll] = useState(false);

    const formatDuration = (s) => {
        if (!s) return null;
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${sec.toString().padStart(2, '0')}`;
    };

    const displayEntries = showAll ? playlist.entries : playlist.entries.slice(0, 5);
    const hasMore = playlist.entries.length > 5;

    return (
        <div className="card p-4">
            {/* Header */}
            <div className="flex items-start gap-4 mb-4">
                {/* Playlist thumbnail */}
                <div className="w-24 h-24 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 relative">
                    {playlist.thumbnail ? (
                        <img src={playlist.thumbnail} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-indigo-50">
                            <List className="w-8 h-8 text-indigo-300" />
                        </div>
                    )}
                    <div className="absolute bottom-1 right-1 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-1">
                        <List className="w-3 h-3" />
                        {playlist.playlist_count}
                    </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 mb-1">{playlist.title}</h3>
                    {playlist.uploader && <p className="text-sm text-slate-500 mb-3">{playlist.uploader}</p>}
                    <p className="text-sm text-slate-400">{playlist.playlist_count} videos</p>
                </div>

                {/* Download All button */}
                <button
                    onClick={onDownloadAll}
                    disabled={isDownloading}
                    className="btn btn-primary flex-shrink-0"
                >
                    {isDownloading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Queueing...
                        </>
                    ) : (
                        <>
                            <Download className="w-4 h-4" />
                            Download All
                        </>
                    )}
                </button>
            </div>

            {/* Video list */}
            <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-3">Videos in playlist</p>
                <div className="space-y-2">
                    {displayEntries.map((entry, i) => (
                        <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50">
                            <span className="text-xs text-slate-400 w-6 text-right">{i + 1}</span>
                            <div className="w-16 h-10 bg-slate-100 rounded overflow-hidden flex-shrink-0">
                                {entry.thumbnail ? (
                                    <img src={entry.thumbnail} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Play className="w-4 h-4 text-slate-300" />
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm text-slate-700 truncate">{entry.title}</p>
                            </div>
                            {entry.duration && (
                                <span className="text-xs text-slate-400 flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {formatDuration(entry.duration)}
                                </span>
                            )}
                        </div>
                    ))}
                </div>

                {hasMore && (
                    <button
                        onClick={() => setShowAll(!showAll)}
                        className="mt-3 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                        {showAll ? 'Show less' : `Show all ${playlist.playlist_count} videos`}
                    </button>
                )}
            </div>
        </div>
    );
}
