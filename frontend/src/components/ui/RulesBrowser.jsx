import { useState, useEffect } from 'react';
import { BookOpen, Search, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { rulesApi } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { formatINR, categoryEmoji, categoryLabel, getSeverity } from '../../utils/helpers';

function ViolationCard({ violation, rules }) {
  const [expanded, setExpanded] = useState(false);
  const rule = rules.find(r => r.violationCode === violation.code);
  const severity = rule ? getSeverity(rule.baseFine) : { label: 'Unknown', color: 'slate' };

  const badgeStyle = {
    signal: 'badge-signal',
    amber: 'badge-amber',
    lime: 'badge-lime',
    slate: 'badge-slate',
  };

  return (
    <div className="card card-hover overflow-hidden">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-3 p-4 text-left"
      >
        <span className="text-xl shrink-0">{categoryEmoji[violation.category] || '⚠️'}</span>
        <div className="flex-1 min-w-0">
          <p className="font-display font-semibold text-white text-sm truncate">{violation.name}</p>
          <p className="text-xs text-white/40 font-mono">{violation.section}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {rule && (
            <p className="font-mono font-semibold text-sm text-lime">{formatINR(rule.baseFine)}</p>
          )}
          <span className={badgeStyle[severity.color]}>{severity.label}</span>
          {violation.isCriminal && (
            <span className="badge badge-signal">Criminal</span>
          )}
          {expanded ? <ChevronUp size={14} className="text-white/30" /> : <ChevronDown size={14} className="text-white/30" />}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 animate-slide-up border-t border-white/[0.06] pt-3 space-y-3">
          <p className="text-sm text-white/60 font-body leading-relaxed">{violation.description}</p>
          {rule && (
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white/3 rounded-xl p-3">
                <p className="text-[10px] font-mono text-white/30 uppercase tracking-wider mb-1">Base Fine</p>
                <p className="text-sm text-lime font-mono font-semibold">{formatINR(rule.baseFine)}</p>
              </div>
              {rule.maxFine && (
                <div className="bg-white/3 rounded-xl p-3">
                  <p className="text-[10px] font-mono text-white/30 uppercase tracking-wider mb-1">Max Fine</p>
                  <p className="text-sm text-white/70 font-mono">{formatINR(rule.maxFine)}</p>
                </div>
              )}
              {rule.imprisonmentDays > 0 && (
                <div className="bg-signal/5 rounded-xl p-3 border border-signal/15 col-span-2">
                  <p className="text-[10px] font-mono text-signal/60 uppercase tracking-wider mb-1">Imprisonment</p>
                  <p className="text-sm text-signal font-mono">Up to {rule.imprisonmentDays} days</p>
                </div>
              )}
            </div>
          )}
          {!rule && (
            <div className="flex items-center gap-2 p-3 bg-white/3 rounded-xl border border-white/8">
              <AlertCircle size={13} className="text-white/30" />
              <p className="text-xs text-white/40 font-body">No specific fine data available for current location.</p>
            </div>
          )}
          {rule?.notes && (
            <p className="text-xs text-white/40 font-body italic">{rule.notes}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function RulesBrowser() {
  const { location, violations } = useApp();
  const [rules, setRules] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await rulesApi.getRules({
          stateCode: location.stateCode,
          countryCode: location.countryCode,
        });
        setRules(data.data || []);
        setStats(data.stats || null);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [location.stateCode, location.countryCode]);

  const categories = ['all', ...new Set(violations.map(v => v.category))];

  const filtered = violations.filter(v => {
    const matchCat = activeCategory === 'all' || v.category === activeCategory;
    const matchSearch = !search ||
      v.name.toLowerCase().includes(search.toLowerCase()) ||
      v.code.toLowerCase().includes(search.toLowerCase()) ||
      v.description?.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06]">
        <div className="w-9 h-9 rounded-xl bg-lime/10 border border-lime/20 flex items-center justify-center">
          <BookOpen size={17} className="text-lime" />
        </div>
        <div>
          <p className="font-display font-semibold text-white text-sm">Traffic Laws</p>
          <p className="text-xs text-white/40 font-mono">
            {location.stateName || 'National'} · {violations.length} violations
          </p>
        </div>
      </div>

      {/* Stats bar */}
      {stats && !loading && (
        <div className="grid grid-cols-3 gap-px bg-white/[0.04] border-b border-white/[0.06]">
          {[
            { label: 'Avg Fine', value: formatINR(stats.averageFine) },
            { label: 'Highest', value: formatINR(stats.highestFine) },
            { label: 'Criminal', value: stats.criminalViolations },
          ].map(s => (
            <div key={s.label} className="bg-ink px-4 py-3 text-center">
              <p className="text-xs font-mono text-white/30 uppercase tracking-widest">{s.label}</p>
              <p className="text-sm font-display font-bold text-white mt-0.5">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="px-4 pt-4 pb-2">
        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search violations…"
            className="field pl-9 py-2.5 text-sm"
          />
        </div>
      </div>

      {/* Category filter */}
      <div className="px-4 pb-3 flex gap-2 overflow-x-auto scrollbar-hide">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-mono transition-all duration-150
                        ${activeCategory === cat
                          ? 'bg-lime text-ink font-semibold'
                          : 'bg-white/5 text-white/50 border border-white/10 hover:text-white/80 hover:border-white/20'}`}
          >
            {cat === 'all' ? '🗂 All' : `${categoryEmoji[cat] || ''} ${categoryLabel[cat] || cat}`}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2 scrollbar-hide">
        {loading && (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton h-14 w-full" />
            ))}
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-3xl mb-2">🔍</p>
            <p className="text-sm text-white/40 font-body">No violations match your search.</p>
          </div>
        )}
        {!loading && filtered.map(v => (
          <ViolationCard key={v.code} violation={v} rules={rules} />
        ))}
      </div>
    </div>
  );
}
