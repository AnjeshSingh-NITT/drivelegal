import { useState } from 'react';
import { MapPin, ChevronDown, Wifi, WifiOff, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function LocationBar() {
  const { location, updateLocation, states, isOnline } = useApp();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = states.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.stateCode.toLowerCase().includes(search.toLowerCase())
  );

  function select(state) {
    updateLocation({ stateCode: state.stateCode, stateName: state.name, detected: false });
    setOpen(false);
    setSearch('');
  }

  function clearState() {
    updateLocation({ stateCode: null, stateName: null });
    setOpen(false);
  }

  const displayText = location.stateName
    ? `${location.stateName}, India`
    : location.city
      ? `${location.city}, India`
      : 'India (National)';

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10
                   hover:bg-white/8 hover:border-white/15 transition-all duration-150 group"
      >
        <MapPin size={13} className="text-lime shrink-0" />
        <span className="text-sm font-body text-white/70 group-hover:text-white/90 transition-colors max-w-[160px] truncate">
          {displayText}
        </span>
        {location.detected && (
          <span className="w-1.5 h-1.5 rounded-full bg-lime animate-pulse" title="Auto-detected" />
        )}
        <ChevronDown size={12} className={`text-white/40 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Offline indicator */}
      {!isOnline && (
        <div className="absolute top-full mt-1 right-0 flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-glow/10 border border-amber-glow/20 rounded-lg text-xs text-amber-glow font-mono">
          <WifiOff size={11} /> Offline — cached data
        </div>
      )}

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full mt-2 left-0 z-50 w-72 card shadow-xl animate-slide-up">
          <div className="p-3 border-b border-white/[0.06]">
            <p className="text-xs font-display font-semibold text-white/40 uppercase tracking-widest mb-2">Select State</p>
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search states…"
              className="field text-sm py-2"
            />
          </div>
          <div className="max-h-64 overflow-y-auto scrollbar-hide p-2">
            {/* National option */}
            <button
              onClick={clearState}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl
                         hover:bg-white/5 transition-colors text-left group"
            >
              <div>
                <p className="text-sm text-white/80 font-body">All India (National)</p>
                <p className="text-xs text-white/30 font-mono">IN</p>
              </div>
              {!location.stateCode && <Check size={14} className="text-lime" />}
            </button>

            <div className="w-full h-px bg-white/[0.06] my-1" />

            {filtered.length === 0 && (
              <p className="text-center text-xs text-white/30 py-4 font-body">No states found</p>
            )}

            {filtered.map(s => (
              <button
                key={s.stateCode}
                onClick={() => select(s)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl
                           hover:bg-white/5 transition-colors text-left group"
              >
                <div>
                  <p className="text-sm text-white/80 font-body group-hover:text-white transition-colors">{s.name}</p>
                  <p className="text-xs text-white/30 font-mono">{s.stateCode} · {s.capital}</p>
                </div>
                {location.stateCode === s.stateCode && <Check size={14} className="text-lime" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Overlay to close */}
      {open && <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />}
    </div>
  );
}
