import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { Car, MessageSquare, Calculator, BookOpen, AlertCircle, WifiOff } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import LocationBar from './components/location/LocationBar';
import Chatbot from './components/chat/Chatbot';
import CalcComponent from './components/calculator/Calculator';
import RulesBrowser from './components/ui/RulesBrowser';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 5 * 60 * 1000 } }
});

// ── Tab config ──────────────────────────────────────────────────
const TABS = [
  { id: 'chat', label: 'Ask AI', icon: MessageSquare, shortLabel: 'AI' },
  { id: 'calculator', label: 'Calculator', icon: Calculator, shortLabel: 'Calc' },
  { id: 'rules', label: 'Laws', icon: BookOpen, shortLabel: 'Laws' },
];

// ── Connection status banner ────────────────────────────────────
function OfflineBanner() {
  const { isOnline } = useApp();
  if (isOnline) return null;
  return (
    <div className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-glow/10 border-b border-amber-glow/20 text-xs text-amber-glow font-mono">
      <WifiOff size={12} /> Offline — using cached data
    </div>
  );
}

// ── Loading skeleton ────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div className="min-h-screen bg-ink flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 rounded-2xl bg-lime/10 border border-lime/20 flex items-center justify-center">
        <Car size={24} className="text-lime" />
      </div>
      <div className="space-y-1 text-center">
        <p className="font-display font-bold text-white text-lg">DriveLegal</p>
        <p className="text-xs text-white/30 font-mono">Loading traffic data…</p>
      </div>
      <div className="flex gap-1.5">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}

// ── Main dashboard ──────────────────────────────────────────────
function Dashboard() {
  const { activeTab, setActiveTab, dataLoaded } = useApp();

  if (!dataLoaded) return <LoadingScreen />;

  return (
    <div className="h-screen bg-ink flex flex-col noise overflow-hidden">
      {/* Background grid */}
      <div className="fixed inset-0 grid-bg opacity-100 pointer-events-none" />

      {/* Gradient orbs */}
      <div className="fixed top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-lime/[0.03] blur-[100px] pointer-events-none" />
      <div className="fixed bottom-[-20%] left-[-10%] w-[400px] h-[400px] rounded-full bg-signal/[0.04] blur-[120px] pointer-events-none" />

      <div className="relative z-10 flex flex-col h-full">
        {/* ── Top nav ── */}
        <header className="flex items-center justify-between px-4 md:px-6 py-3.5 border-b border-white/[0.06] bg-ink/80 backdrop-blur-xl shrink-0 z-20">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-lime/15 border border-lime/25 flex items-center justify-center">
              <Car size={16} className="text-lime" />
            </div>
            <div>
              <span className="font-display font-bold text-white text-base leading-none">DriveLegal</span>
              <p className="text-[10px] text-white/30 font-mono leading-none mt-0.5">India Traffic Laws AI</p>
            </div>
          </div>

          {/* Location + status */}
          <div className="flex items-center gap-2">
            <LocationBar />
          </div>
        </header>

        <OfflineBanner />

        {/* ── Desktop: 3-panel | Mobile: tabs ── */}
        <main className="flex-1 flex flex-col md:flex-row overflow-hidden">

          {/* ── Desktop sidebar tabs ── */}
          <aside className="hidden md:flex flex-col w-[220px] border-r border-white/[0.06] bg-ink/50 backdrop-blur shrink-0 p-3 gap-1 overflow-hidden">
            {TABS.map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-150
                              ${active
                                ? 'bg-lime/10 border border-lime/20 text-lime'
                                : 'text-white/50 hover:text-white/80 hover:bg-white/5 border border-transparent'}`}
                >
                  <Icon size={17} className={active ? 'text-lime' : ''} />
                  <span className="font-display font-semibold text-sm">{tab.label}</span>
                </button>
              );
            })}

            {/* Info box */}
            <div className="mt-auto p-3 rounded-xl bg-white/3 border border-white/8">
              <p className="text-xs font-display font-semibold text-white/40 mb-1">About</p>
              <p className="text-xs text-white/30 font-body leading-relaxed">
                Powered by Motor Vehicles Act 2019. State-specific rules where available.
              </p>
              <div className="mt-2 flex items-center gap-1.5 text-[10px] text-white/20 font-mono">
                <AlertCircle size={10} />
                Not legal advice
              </div>
            </div>
          </aside>

          {/* ── Content panel ── */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Panel content */}
            <div className="flex-1 overflow-hidden">
              {activeTab === 'chat' && <Chatbot />}
              {activeTab === 'calculator' && <CalcComponent />}
              {activeTab === 'rules' && <RulesBrowser />}
            </div>

            {/* ── Mobile bottom tabs ── */}
            <nav className="md:hidden flex border-t border-white/[0.06] bg-ink/90 backdrop-blur-xl">
              {TABS.map(tab => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex flex-col items-center gap-1 py-3 transition-all duration-150
                                ${active ? 'text-lime' : 'text-white/35 hover:text-white/60'}`}
                  >
                    <Icon size={20} />
                    <span className="text-[10px] font-mono font-medium">{tab.shortLabel}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </main>

        {/* ── Footer ── */}
        <footer className="hidden md:flex items-center justify-between px-6 py-2.5 border-t border-white/[0.04] bg-ink/50">
          <p className="text-[11px] text-white/20 font-mono">
            Data: Motor Vehicles Act 2019 + State RTO rules · For informational purposes only
          </p>
          <p className="text-[11px] text-white/20 font-mono">DriveLegal v1.0 · IIT Madras Road Safety Hackathon 2026</p>
        </footer>
      </div>
    </div>
  );
}

// ── Root ────────────────────────────────────────────────────────
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1C1C27', color: '#E8E8F0', border: '1px solid rgba(255,255,255,0.08)', fontSize: '13px', fontFamily: 'DM Sans, sans-serif' },
            success: { iconTheme: { primary: '#C8F135', secondary: '#0A0A12' } },
            error: { iconTheme: { primary: '#FF4438', secondary: '#0A0A12' } },
          }}
        />
        <Dashboard />
      </AppProvider>
    </QueryClientProvider>
  );
}