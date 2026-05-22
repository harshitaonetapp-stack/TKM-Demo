import { notifications } from '../../data/mockData';

const ALERT_COLORS = {
  error: 'text-red-600 bg-red-50',
  warn:  'text-amber-600 bg-amber-50',
  info:  'text-blue-600 bg-blue-50',
};

const ALERT_ICONS = {
  error: (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  warn: (
    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.07 16.5C2.3 17.333 3.262 19 4.8 19z" />
    </svg>
  ),
};

export default function TopNav({ notifOpen, setNotifOpen, sidebarOpen, setSidebarOpen }) {
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center px-4 gap-4 flex-shrink-0 z-20">
      {/* Sidebar toggle */}
      <button
        onClick={() => setSidebarOpen(o => !o)}
        className="text-slate-500 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Platform title */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-navy-600 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div className="hidden sm:block">
            <span className="font-bold text-navy-600 text-sm">TKM</span>
            <span className="text-slate-400 text-sm mx-1">|</span>
            <span className="text-slate-600 text-sm font-medium">
              Unified Sales, Dispatch &amp; GST Compliance Platform
            </span>
          </div>
        </div>
      </div>

      {/* Date */}
      <div className="hidden md:flex items-center gap-1.5 text-sm text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 flex-shrink-0">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="font-medium">{today}</span>
      </div>

      {/* Notification Bell */}
      <div className="relative flex-shrink-0">
        <button
          onClick={e => { e.stopPropagation(); setNotifOpen(o => !o); }}
          className="relative w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {notifications.length}
          </span>
        </button>

        {/* Dropdown */}
        {notifOpen && (
          <div
            className="absolute right-0 top-full mt-2 w-96 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <span className="font-semibold text-slate-800 text-sm">Active Alerts</span>
              <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">
                {notifications.length} new
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-80 overflow-auto">
              {notifications.map(n => (
                <div key={n.id} className={`p-4 ${ALERT_COLORS[n.type]} bg-opacity-30`}>
                  <div className="flex items-start gap-2">
                    <span className={`mt-0.5 ${ALERT_COLORS[n.type]}`}>
                      {ALERT_ICONS[n.type] || ALERT_ICONS.warn}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.detail}</p>
                      <p className="text-xs text-slate-400 mt-1">{n.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50">
              <button className="text-xs text-teal-600 font-medium hover:text-teal-700">
                View all alerts →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Avatar */}
      <div className="flex-shrink-0 w-8 h-8 bg-navy-600 rounded-full flex items-center justify-center">
        <span className="text-white text-xs font-bold">KP</span>
      </div>
    </header>
  );
}
