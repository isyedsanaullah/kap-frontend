import { useState } from 'react';
import GlassSheet from './GlassSheet';
import { pop } from './pop';

// id is passed to onDownload. Add one line here for each PDF export in the app.
const REPORTS = [
  { id: 'sales', title: 'Sales Report', color: '#3649a8' },
  { id: 'payments', title: 'Payments Report', color: '#0f6b4f' },
  { id: 'stock', title: 'Stock Inventory', color: '#a9581a' },
];

// Local-time dates: toISOString() would shift the day in Pakistan (UTC+5).
const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const pretty = (k) =>
  fromKey(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Calendar({ value, min, max, onPick }) {
  const [view, setView] = useState(() => {
    const d = fromKey(value);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const year = view.getFullYear();
  const month = view.getMonth();
  const blanks = view.getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const nav = (months, symbol, label) => (
    <button
      type="button"
      aria-label={label}
      className="kcal-nav"
      onClick={() => setView(new Date(year, month + months, 1))}
    >
      {symbol}
    </button>
  );

  return (
    <div className="kcal bg-b-surface2">
      <div className="flex items-center gap-1">
        {nav(-12, '«', 'Previous year')}
        {nav(-1, '‹', 'Previous month')}
        <strong className="flex-1 text-center">
          {view.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
        </strong>
        {nav(1, '›', 'Next month')}
        {nav(12, '»', 'Next year')}
      </div>
      <div className="grid grid-cols-7 gap-1 mt-2 text-center">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <span key={d} className="text-caption text-t-tertiary">
            {d}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const key = toKey(new Date(year, month, i + 1));
          return (
            <button
              key={key}
              type="button"
              disabled={(min && key < min) || key > max}
              aria-pressed={key === value}
              aria-label={pretty(key)}
              onClick={() => onPick(key)}
              className="kcal-day"
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PdfIcon() {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      <path d="M16 4h24l14 14v38a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#fff" />
      <path d="M40 4v14h14z" fill="#cbd5e1" />
      <text x="32" y="31" textAnchor="middle" fontSize="12" fontWeight="900" fill="#dc2626">
        PDF
      </text>
      <path
        className="kx-arrow"
        d="M32 35v13m-6-6 6 6 6-6"
        fill="none"
        stroke="var(--c)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M22 54h20" stroke="var(--c)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export default function MobileExportModal({ onClose, onDownload }) {
  const today = toKey(new Date());
  const [range, setRange] = useState({ from: `${today.slice(0, 8)}01`, to: today });
  const [picking, setPicking] = useState(null);
  const [busy, setBusy] = useState(null);
  const [failed, setFailed] = useState(false);

  const pick = (key) => {
    if (picking === 'from') {
      setRange({ from: key, to: key > range.to ? key : range.to });
      setPicking('to');
    } else {
      setRange({ ...range, to: key });
      setPicking(null);
    }
  };

  const download = async (id) => {
    navigator.vibrate?.(8);
    setBusy(id);
    setFailed(false);
    try {
      await onDownload?.(id, range);
      pop.downloaded('PDF downloaded');
    } catch {
      setFailed(true);
      pop.error('Couldn’t create the PDF. Try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <GlassSheet title="Export" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        {['from', 'to'].map((field) => (
          <button
            key={field}
            type="button"
            aria-expanded={picking === field}
            onClick={() => setPicking(picking === field ? null : field)}
            className="kx-date bg-b-surface2"
          >
            <span className="block text-caption text-t-secondary">
              {field === 'from' ? 'From' : 'To'}
            </span>
            <span className="block mt-1 text-[16px] font-bold">{pretty(range[field])}</span>
          </button>
        ))}
      </div>

      {picking && (
        <Calendar
          key={picking}
          value={range[picking]}
          min={picking === 'to' ? range.from : undefined}
          max={today}
          onPick={pick}
        />
      )}

      {failed && (
        <p role="alert" className="mt-4 font-semibold text-[#dc2626]">
          Couldn’t create the PDF. Try again.
        </p>
      )}

      <div className="mt-6 space-y-5">
        {REPORTS.map((r, i) => (
          <button
            key={r.id}
            type="button"
            disabled={busy !== null}
            aria-busy={busy === r.id}
            aria-label={`${r.title} PDF`}
            onClick={() => download(r.id)}
            style={{ '--c': r.color, '--i': i }}
            className="kx-report"
          >
            <span className="text-[22px] font-extrabold tracking-tight">{r.title}</span>
            <PdfIcon />
          </button>
        ))}
      </div>
    </GlassSheet>
  );
}
