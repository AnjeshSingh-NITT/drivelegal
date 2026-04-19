import { useState } from 'react';
import { Calculator as CalculatorIcon, AlertTriangle, Shield, ChevronRight, RotateCcw, Info } from 'lucide-react';
import { fineApi } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { formatINR, getSeverity, formatImprisonment, categoryEmoji } from '../../utils/helpers';

function ResultCard({ result }) {
  const severity = getSeverity(result.finalFine);

  const severityStyles = {
    signal: 'border-signal/30 bg-signal/5',
    amber: 'border-amber-glow/30 bg-amber-glow/5',
    lime: 'border-lime/20 bg-lime/5',
    slate: 'border-white/10 bg-white/3',
  };
  const severityText = {
    signal: 'text-signal',
    amber: 'text-amber-glow',
    lime: 'text-lime',
    slate: 'text-white/50',
  };

  return (
    <div className={`rounded-2xl border p-5 animate-slide-up ${severityStyles[severity.color]}`}>
      {/* Fine amount */}
      <div className="text-center mb-5">
        <p className="text-xs font-mono text-white/40 uppercase tracking-widest mb-1">Fine Amount</p>
        <p className={`font-display font-bold text-5xl tabular-nums ${severityText[severity.color]}`}>
          {formatINR(result.finalFine)}
        </p>
        {result.isRepeatOffender && result.multiplier > 1 && (
          <p className="text-xs text-white/40 font-mono mt-1">
            {formatINR(result.baseFine)} × {result.multiplier} (repeat)
          </p>
        )}
        <div className={`inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full text-xs font-mono
                        border ${severityStyles[severity.color]} ${severityText[severity.color]}`}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'currentColor' }} />
          {severity.label} Violation
        </div>
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <Detail label="Violation" value={result.violationName} />
        <Detail label="Vehicle Type" value={result.vehicleTypeName} />
        <Detail label="Rule Scope" value={result.ruleScope === 'state' ? `State (${result.stateCode})` : 'National'} />
        <Detail label="Legal Ref" value={result.legalRef || result.section || '—'} />
        {result.maxFine && result.maxFine !== result.finalFine && (
          <Detail label="Maximum Fine" value={formatINR(result.maxFine)} />
        )}
        {result.licensePoints > 0 && (
          <Detail label="License Points" value={`-${result.licensePoints}`} highlight />
        )}
      </div>

      {/* Imprisonment warning */}
      {result.imprisonmentDays > 0 && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-signal/10 border border-signal/20 mb-3">
          <AlertTriangle size={15} className="text-signal shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-display font-semibold text-signal">Imprisonment Risk</p>
            <p className="text-xs text-white/60 font-body mt-0.5">
              Up to {formatImprisonment(result.imprisonmentDays)} imprisonment possible
            </p>
          </div>
        </div>
      )}

      {/* Criminal offence flag */}
      {result.isCriminal && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-signal/5 border border-signal/15 mb-3">
          <Shield size={15} className="text-signal/80 shrink-0 mt-0.5" />
          <p className="text-xs text-white/60 font-body">
            This is a <strong className="text-signal/80">criminal offence</strong>. Police may arrest without a warrant.
          </p>
        </div>
      )}

      {/* Notes */}
      {result.notes && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white/3 border border-white/8">
          <Info size={13} className="text-white/30 shrink-0 mt-0.5" />
          <p className="text-xs text-white/50 font-body leading-relaxed">{result.notes}</p>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value, highlight }) {
  return (
    <div className="bg-white/3 rounded-xl p-3">
      <p className="text-[10px] font-mono text-white/30 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-sm font-body ${highlight ? 'text-signal font-semibold' : 'text-white/80'}`}>{value}</p>
    </div>
  );
}

export default function Calculator() {
  const { violations, vehicles, location } = useApp();
  const [form, setForm] = useState({
    violationCode: '',
    vehicleTypeCode: '',
    isRepeatOffender: false,
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Group violations by category
  const grouped = violations.reduce((acc, v) => {
    if (!acc[v.category]) acc[v.category] = [];
    acc[v.category].push(v);
    return acc;
  }, {});

  async function calculate() {
    if (!form.violationCode || !form.vehicleTypeCode) {
      setError('Please select both a violation and vehicle type.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await fineApi.calculate({
        violationCode: form.violationCode,
        vehicleTypeCode: form.vehicleTypeCode,
        stateCode: location.stateCode,
        countryCode: location.countryCode,
        isRepeatOffender: form.isRepeatOffender,
      });
      if (!data.found) {
        setError(data.message || 'No fine rule found for this combination.');
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setForm({ violationCode: '', vehicleTypeCode: '', isRepeatOffender: false });
    setResult(null);
    setError(null);
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-hide">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06]">
        <div className="w-9 h-9 rounded-xl bg-lime/10 border border-lime/20 flex items-center justify-center">
          <CalculatorIcon size={17} className="text-lime" />
        </div>
        <div>
          <p className="font-display font-semibold text-white text-sm">Challan Calculator</p>
          <p className="text-xs text-white/40 font-mono">
            {location.stateName ? `${location.stateName} rules` : 'National rules'}
          </p>
        </div>
        {result && (
          <button onClick={reset} className="ml-auto p-2 rounded-lg hover:bg-white/5 transition-colors text-white/30 hover:text-white/60">
            <RotateCcw size={14} />
          </button>
        )}
      </div>

      <div className="p-5 space-y-4">
        {/* Violation selector */}
        <div>
          <label className="field-label">Violation Type</label>
          <select
            value={form.violationCode}
            onChange={e => setForm(f => ({ ...f, violationCode: e.target.value }))}
            className="field appearance-none cursor-pointer"
          >
            <option value="">Select a violation…</option>
            {Object.entries(grouped).map(([cat, vs]) => (
              <optgroup key={cat} label={`${categoryEmoji[cat] || '⚠️'} ${cat.charAt(0).toUpperCase() + cat.slice(1)}`}>
                {vs.map(v => (
                  <option key={v.code} value={v.code}>{v.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Vehicle type */}
        <div>
          <label className="field-label">Vehicle Type</label>
          <select
            value={form.vehicleTypeCode}
            onChange={e => setForm(f => ({ ...f, vehicleTypeCode: e.target.value }))}
            className="field appearance-none cursor-pointer"
          >
            <option value="">Select vehicle type…</option>
            {vehicles.map(v => (
              <option key={v.code} value={v.code}>
                {v.name} {v.examples?.length ? `(${v.examples[0]}, …)` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Repeat offender */}
        <label className="flex items-center gap-3 p-3.5 rounded-xl bg-white/3 border border-white/8 cursor-pointer
                          hover:border-white/15 transition-colors group">
          <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all
                          ${form.isRepeatOffender ? 'bg-signal border-signal' : 'border-white/20 group-hover:border-white/40'}`}>
            {form.isRepeatOffender && <span className="text-white text-xs font-bold">✓</span>}
          </div>
          <input
            type="checkbox"
            className="sr-only"
            checked={form.isRepeatOffender}
            onChange={e => setForm(f => ({ ...f, isRepeatOffender: e.target.checked }))}
          />
          <div>
            <p className="text-sm text-white/80 font-body">Repeat offender</p>
            <p className="text-xs text-white/40 font-mono">Increases fine by 2× or more</p>
          </div>
        </label>

        {/* Location context note */}
        {location.stateCode && (
          <div className="flex items-center gap-2 text-xs text-white/40 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-lime/60" />
            Showing {location.stateName} rules where available
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-signal/10 border border-signal/20 animate-fade-in">
            <AlertTriangle size={14} className="text-signal shrink-0 mt-0.5" />
            <p className="text-xs text-signal font-body">{error}</p>
          </div>
        )}

        {/* Calculate button */}
        {!result && (
          <button
            onClick={calculate}
            disabled={loading || !form.violationCode || !form.vehicleTypeCode}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading
              ? <><span className="w-4 h-4 border-2 border-ink/30 border-t-ink rounded-full animate-spin" /> Calculating…</>
              : <><CalculatorIcon size={15} /> Calculate Fine <ChevronRight size={14} /></>
            }
          </button>
        )}

        {/* Result */}
        {result && <ResultCard result={result} />}

        {/* Recalculate */}
        {result && (
          <button onClick={reset} className="btn-ghost w-full flex items-center justify-center gap-2">
            <RotateCcw size={14} /> Calculate Another
          </button>
        )}
      </div>
    </div>
  );
}
