import { Download, Clock, Settings } from 'lucide-react';

export default function Header({ currentPage, onNavigate }) {
    return (
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
                    <Download className="w-4 h-4 text-white" />
                </div>
                <span className="text-base font-semibold text-slate-900">VideoVault</span>
            </div>

            {/* Nav */}
            <nav className="flex items-center gap-1">
                {[
                    { id: 'home', label: 'Download', icon: Download },
                    { id: 'history', label: 'History', icon: Clock },
                    { id: 'settings', label: 'Settings', icon: Settings },
                ].map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        onClick={() => onNavigate(id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors
              ${currentPage === id
                                ? 'bg-indigo-50 text-indigo-600'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        <Icon className="w-4 h-4" />
                        {label}
                    </button>
                ))}
            </nav>
        </header>
    );
}
