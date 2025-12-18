import { Download } from 'lucide-react';
import QueueItem from './QueueItem';
import { updateQueueItem, removeFromQueue } from '../services/api';

export default function DownloadQueue({ items, onUpdate }) {
    const active = items.filter(i => ['pending', 'fetching', 'downloading', 'paused'].includes(i.status));

    const handlePause = async (id) => { try { await updateQueueItem(id, 'pause'); onUpdate(); } catch (e) { console.error(e); } };
    const handleResume = async (id) => { try { await updateQueueItem(id, 'resume'); onUpdate(); } catch (e) { console.error(e); } };
    const handleCancel = async (id) => { try { await removeFromQueue(id); onUpdate(); } catch (e) { console.error(e); } };

    if (active.length === 0) return null;

    return (
        <div>
            <div className="flex items-center gap-2 mb-4">
                <Download className="w-4 h-4 text-slate-400" />
                <h2 className="text-sm font-semibold text-slate-700">Downloads</h2>
                <span className="text-xs text-slate-400">({active.length})</span>
            </div>
            <div className="space-y-2">
                {active.map(item => (
                    <QueueItem key={item.id} item={item} onPause={handlePause} onResume={handleResume} onCancel={handleCancel} />
                ))}
            </div>
        </div>
    );
}
