import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { usePageHeader } from '../../context/headerContext';
import { getCachedCustomers, getCachedProducts } from '../../db/localDB';
import {
  CalendarSmallIcon,
  DownloadStatusIcon,
  ReportIcon,
} from '../../features/export/ExportIcons';
import {
  PHONE_PDF_REPORTS,
  buildExportFilename,
  buildExportQuery,
  createDefaultFilters,
  prettyDate,
  todayKey,
  validateExportFilters,
} from '../../features/export/exportCatalog';
import { ChangeIcon, IconActionButton } from './ActionIcons';
import NumberPad from './NumberPad';
import { formatDisplayNumber } from './numberPadUtils';
import { pop } from './pop';
import { scrollFieldIntoView } from './useVisibleViewport';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

function Calendar({ value, min, max, allowClear, onPick, onClear }) {
  const [view, setView] = useState(() => {
    const d = value ? fromKey(value) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const year = view.getFullYear();
  const month = view.getMonth();
  const blanks = view.getDay();
  const count = new Date(year, month + 1, 0).getDate();

  return (
    <div className="kcal">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setView(new Date(year, month - 1, 1))}
          aria-label="Previous month"
          className="kcal-nav bg-b-surface1/70"
        >
          ‹
        </button>
        <span className="font-bold text-[15px] text-t-primary">
          {view.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
        </span>
        <div className="flex items-center gap-1.5">
          {allowClear && value ? (
            <button
              type="button"
              onClick={onClear}
              className="px-2.5 h-9 rounded-[10px] text-[12px] font-bold bg-b-surface1/70 text-t-secondary"
            >
              All
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setView(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="kcal-nav bg-b-surface1/70"
          >
            ›
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-t-secondary mb-1">
        {DAYS.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const key = toKey(new Date(year, month, i + 1));
          const blocked = (min && key < min) || (max && key > max);
          return (
            <button
              key={key}
              type="button"
              disabled={blocked}
              aria-pressed={key === value}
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

/**
 * Standalone Phone Export Reports Page (`/export-reports` on `< 768px`).
 * Uses the standard transparent mobile header, universal sweeping lines background,
 * and bottom nav bar — with frosted-glass cards showing small icons and full names.
 */
export default function MobileExportPage() {
  const navigate = useNavigate();
  const { isOnline } = useOffline();
  const today = todayKey();

  const [selectedReport, setSelectedReport] = useState(null);
  const [filters, setFilters] = useState({});
  const [pickingDate, setPickingDate] = useState(null);
  const [activePad, setActivePad] = useState(null);
  const [pickerType, setPickerType] = useState(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerItems, setPickerItems] = useState([]);
  const [loadingPicker, setLoadingPicker] = useState(false);
  const [categories, setCategories] = useState([]);
  const [catOpen, setCatOpen] = useState(false);
  const [errorField, setErrorField] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [dlState, setDlState] = useState('download'); // 'download' | 'downloading' | 'downloaded'

  const resetTimerRef = useRef(null);
  const blurTimerRef = useRef(null);
  const customerBoxRef = useRef(null);
  const dateBoxRef = useRef(null);
  const pageBoxRef = useRef(null);
  const numberBoxRef = useRef(null);

  const activePickerDef = selectedReport?.filters?.find((f) => f.key === pickerType);

  const handleBack = useCallback(() => {
    if (pickerType) {
      setPickerType(null);
      return;
    }
    if (selectedReport) {
      if (dlState === 'downloading') return;
      setSelectedReport(null);
      setActivePad(null);
      setPickingDate(null);
      setCatOpen(false);
      setErrorField('');
      setErrorMsg('');
      setDlState('download');
      return;
    }
    if (window.history.length > 1) navigate(-1);
    else navigate('/dashboard');
  }, [pickerType, selectedReport, dlState, navigate]);

  const headerTitle = pickerType
    ? activePickerDef?.label || 'Select'
    : selectedReport
      ? selectedReport.title
      : 'Export Reports';

  usePageHeader({
    title: headerTitle,
    backTo: handleBack,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        let list = await getCachedProducts();
        if ((!Array.isArray(list) || list.length === 0) && navigator.onLine) {
          const res = await service.getProducts({ limit: 5000 });
          list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
        }
        if (!active || !Array.isArray(list)) return;
        const distinct = Array.from(
          new Set(list.map((p) => (p.category || '').trim()).filter(Boolean))
        ).sort((a, b) => a.localeCompare(b));
        setCategories(distinct);
      } catch {
        // optional categories
      }
    })();

    return () => {
      active = false;
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
    };
  }, []);

  const loadEntityList = useCallback(async (type) => {
    setLoadingPicker(true);
    try {
      let list = [];
      if (type === 'customer') {
        if (navigator.onLine) {
          try {
            const res = await service.getCustomersForSale();
            list = Array.isArray(res?.customers) ? res.customers : Array.isArray(res) ? res : [];
          } catch {
            list = await getCachedCustomers();
          }
        } else {
          list = await getCachedCustomers();
        }
      } else if (type === 'product') {
        if (navigator.onLine) {
          try {
            const res = await service.getProducts({ limit: 5000 });
            list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
          } catch {
            list = await getCachedProducts();
          }
        } else {
          list = await getCachedProducts();
        }
      }
      setPickerItems(Array.isArray(list) ? list : []);
    } finally {
      setLoadingPicker(false);
    }
  }, []);

  const openEntityPicker = (type) => {
    setActivePad(null);
    setPickingDate(null);
    setCatOpen(false);
    setPickerSearch('');
    setPickerType(type);
    loadEntityList(type);
  };

  const filteredPickerItems = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return pickerItems.slice(0, 40);
    return pickerItems
      .filter(
        (it) =>
          it.name?.toLowerCase().includes(q) ||
          it.phone?.toLowerCase().includes(q) ||
          it.companyName?.toLowerCase().includes(q) ||
          it.category?.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [pickerItems, pickerSearch]);

  const filteredCategories = useMemo(() => {
    const q = String(filters.category || '').trim().toLowerCase();
    if (!q) return categories.slice(0, 10);
    return categories.filter((c) => c.toLowerCase().includes(q)).slice(0, 10);
  }, [categories, filters.category]);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setErrorField('');
    setErrorMsg('');
    setDlState((prev) => (prev === 'downloaded' ? 'download' : prev));
  }, []);

  const openReport = (report) => {
    navigator.vibrate?.(8);
    setSelectedReport(report);
    setFilters(createDefaultFilters(report));
    setPickingDate(null);
    setActivePad(null);
    setPickerType(null);
    setCatOpen(false);
    setErrorField('');
    setErrorMsg('');
    setDlState('download');
    window.scrollTo({ top: 0 });
  };

  const handlePadChange = useCallback(
    (nextRaw) => {
      if (!activePad) return;
      updateFilter(activePad, nextRaw);
    },
    [activePad, updateFilter]
  );

  const pickDate = (key) => {
    if (pickingDate === 'fromDate') {
      const nextTo = filters.toDate && key > filters.toDate ? key : filters.toDate || today;
      setFilters((prev) => ({ ...prev, fromDate: key, toDate: nextTo }));
      setPickingDate('toDate');
    } else {
      setFilters((prev) => ({ ...prev, toDate: key }));
      setPickingDate(null);
    }
    setErrorField('');
    setErrorMsg('');
    setDlState((prev) => (prev === 'downloaded' ? 'download' : prev));
  };

  const triggerDownload = async () => {
    if (!selectedReport || dlState === 'downloading') return;
    if (!isOnline) {
      pop.error('Offline');
      return;
    }

    const issue = validateExportFilters(selectedReport, filters);
    if (issue) {
      setErrorField(issue.field);
      setErrorMsg(issue.message);
      setActivePad(null);
      if (issue.field === 'customer') scrollFieldIntoView(customerBoxRef.current);
      else if (issue.field === 'dateRange') scrollFieldIntoView(dateBoxRef.current);
      else if (issue.field === 'pageRange') scrollFieldIntoView(pageBoxRef.current);
      return;
    }

    navigator.vibrate?.(8);
    setErrorField('');
    setErrorMsg('');
    setActivePad(null);
    setPickingDate(null);
    setCatOpen(false);
    setDlState('downloading');

    try {
      const query = buildExportQuery(selectedReport, filters);
      const filename = buildExportFilename(selectedReport, filters);
      const blob = await service.exportMasterPDF(selectedReport.id, query);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || `${selectedReport.id}-report.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setDlState('downloaded');
      pop.downloaded('PDF downloaded');
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => setDlState('download'), 1800);
    } catch (err) {
      setDlState('download');
      pop.error(err?.response?.data?.message || 'Could not create PDF');
    }
  };

  const renderFilters = () => {
    const defs = selectedReport?.filters || [];
    const nodes = [];

    for (let i = 0; i < defs.length; i += 1) {
      const f = defs[i];

      if (
        f.type === 'toggle' &&
        f.layout === 'half' &&
        defs[i + 1]?.type === 'toggle' &&
        defs[i + 1]?.layout === 'half'
      ) {
        const nextF = defs[i + 1];
        nodes.push(
          <div key={`${f.key}-${nextF.key}`} className="grid grid-cols-2 gap-3">
            {[f, nextF].map((item) => {
              const on = Boolean(filters[item.key]);
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    navigator.vibrate?.(6);
                    setActivePad(null);
                    updateFilter(item.key, !on);
                  }}
                  className={`kf-key text-[14px] ${on ? 'kf-on' : 'text-t-primary'}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        );
        i += 1;
        continue;
      }

      if (f.type === 'dateRange') {
        const allowClear = f.defaultRange === 'all';
        nodes.push(
          <div key={f.key} ref={dateBoxRef} className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'fromDate', label: 'From' },
                { key: 'toDate', label: 'To' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-expanded={pickingDate === key}
                  onClick={() => {
                    setActivePad(null);
                    setCatOpen(false);
                    setPickingDate(pickingDate === key ? null : key);
                  }}
                  className={`kx-date ${errorField === 'dateRange' ? 'kf-err' : ''}`}
                >
                  <span className="flex items-center justify-between text-caption text-t-secondary">
                    <span>{label}</span>
                    <CalendarSmallIcon />
                  </span>
                  <span className="block mt-1 text-[15px] font-bold text-t-primary tabular-nums">
                    {prettyDate(filters[key])}
                  </span>
                </button>
              ))}
            </div>
            {pickingDate ? (
              <Calendar
                key={pickingDate}
                value={filters[pickingDate]}
                min={pickingDate === 'toDate' ? filters.fromDate || undefined : undefined}
                max={today}
                allowClear={allowClear}
                onPick={pickDate}
                onClear={() => {
                  setFilters((prev) => ({ ...prev, fromDate: '', toDate: '' }));
                  setPickingDate(null);
                }}
              />
            ) : null}
          </div>
        );
        continue;
      }

      if (f.type === 'pageRange') {
        nodes.push(
          <div key={f.key} ref={pageBoxRef} className="grid grid-cols-2 gap-3">
            {[
              { key: 'pageFrom', label: 'From page' },
              { key: 'pageTo', label: 'To page' },
            ].map(({ key, label }) => (
              <div
                key={key}
                data-numpad-field="true"
                onClick={() => {
                  setPickingDate(null);
                  setCatOpen(false);
                  setActivePad(key);
                }}
                className={`kf-field cursor-pointer ${
                  errorField === 'pageRange' ? 'kf-err' : activePad === key ? 'kf-active' : ''
                }`}
              >
                <span className="block text-caption text-t-secondary">{label}</span>
                <input
                  type="text"
                  inputMode="none"
                  readOnly
                  aria-label={label}
                  value={formatDisplayNumber(filters[key])}
                  onFocus={() => setActivePad(key)}
                  placeholder="All"
                  className="mt-1 w-full bg-transparent text-[19px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary focus:outline-none cursor-pointer"
                />
              </div>
            ))}
          </div>
        );
        continue;
      }

      if (f.type === 'customer' || f.type === 'product') {
        const picked = filters[f.key];
        const displayName = picked?.name || (f.required ? 'Tap to pick' : 'All');
        const isErr = errorField === f.key;
        nodes.push(
          <button
            key={f.key}
            ref={f.key === 'customer' ? customerBoxRef : undefined}
            type="button"
            onClick={() => openEntityPicker(f.type)}
            className={`kf-field w-full text-left flex items-center justify-between gap-3 ${
              isErr ? 'kf-err' : ''
            }`}
          >
            <span className="min-w-0">
              <span className="block text-caption text-t-secondary">{f.label}</span>
              <span
                className={`block mt-1 text-[16px] font-bold truncate ${
                  picked ? 'text-t-primary' : 'text-t-tertiary'
                }`}
              >
                {displayName}
              </span>
            </span>
            <span className="text-[13px] font-bold text-[#3649a8] dark:text-[#93c5fd] shrink-0">
              {picked ? 'Change' : 'Pick'}
            </span>
          </button>
        );
        continue;
      }

      if (f.type === 'category') {
        nodes.push(
          <div key={f.key} className="relative">
            <div className="kf-field">
              <label htmlFor="exp-page-cat" className="block text-caption text-t-secondary">
                {f.label}
              </label>
              <input
                id="exp-page-cat"
                type="text"
                value={filters[f.key] || ''}
                onFocus={() => {
                  setActivePad(null);
                  setPickingDate(null);
                  if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
                  setCatOpen(true);
                }}
                onBlur={() => {
                  blurTimerRef.current = window.setTimeout(() => setCatOpen(false), 150);
                }}
                onChange={(e) => {
                  updateFilter(f.key, e.target.value);
                  setCatOpen(true);
                }}
                placeholder="All categories"
                className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary focus:outline-none"
              />
            </div>
            {catOpen && filteredCategories.length > 0 ? (
              <div role="listbox" className="kcat-list">
                {filteredCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      updateFilter(f.key, cat);
                      setCatOpen(false);
                    }}
                    className="kcat-item w-full text-left text-[15px] font-semibold text-t-primary"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        );
        continue;
      }

      if (f.type === 'number') {
        const isHalf = f.layout === 'half' && defs[i + 1]?.type === 'toggle';
        if (isHalf) {
          const toggleDef = defs[i + 1];
          const on = Boolean(filters[toggleDef.key]);
          nodes.push(
            <div key={`${f.key}-${toggleDef.key}`} className="grid grid-cols-2 gap-3 items-stretch">
              <div
                ref={numberBoxRef}
                data-numpad-field="true"
                onClick={() => {
                  setPickingDate(null);
                  setActivePad(f.key);
                }}
                className={`kf-field cursor-pointer ${activePad === f.key ? 'kf-active' : ''}`}
              >
                <span className="block text-caption text-t-secondary">{f.label}</span>
                <input
                  type="text"
                  inputMode="none"
                  readOnly
                  aria-label={f.label}
                  value={formatDisplayNumber(filters[f.key])}
                  onFocus={() => setActivePad(f.key)}
                  placeholder={f.placeholder || '0'}
                  className="mt-1 w-full bg-transparent text-[19px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary focus:outline-none cursor-pointer"
                />
              </div>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => {
                  navigator.vibrate?.(6);
                  setActivePad(null);
                  updateFilter(toggleDef.key, !on);
                }}
                className={`kf-key text-[15px] ${on ? 'kf-on' : 'text-t-primary'}`}
              >
                {toggleDef.label}
              </button>
            </div>
          );
          i += 1;
          continue;
        }

        nodes.push(
          <div
            key={f.key}
            ref={numberBoxRef}
            data-numpad-field="true"
            onClick={() => {
              setPickingDate(null);
              setActivePad(f.key);
            }}
            className={`kf-field cursor-pointer ${activePad === f.key ? 'kf-active' : ''}`}
          >
            <span className="block text-caption text-t-secondary">{f.label}</span>
            <input
              type="text"
              inputMode="none"
              readOnly
              aria-label={f.label}
              value={formatDisplayNumber(filters[f.key])}
              onFocus={() => setActivePad(f.key)}
              placeholder={f.placeholder || '0'}
              className="mt-1 w-full bg-transparent text-[20px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary focus:outline-none cursor-pointer"
            />
          </div>
        );
        continue;
      }

      if (f.type === 'segmented') {
        const cols = f.options.length === 4 ? 'grid-cols-4' : 'grid-cols-3';
        nodes.push(
          <div key={f.key}>
            <span className="block px-1 mb-2 text-caption font-semibold text-t-secondary">
              {f.label}
            </span>
            <div className={`grid ${cols} gap-2.5`}>
              {f.options.map((opt) => {
                const active = filters[f.key] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      navigator.vibrate?.(6);
                      setActivePad(null);
                      updateFilter(f.key, opt.value);
                    }}
                    className={`kf-key !px-2 text-[14px] ${active ? 'kf-on' : 'text-t-primary'}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
        continue;
      }

      if (f.type === 'toggle') {
        const on = Boolean(filters[f.key]);
        nodes.push(
          <button
            key={f.key}
            type="button"
            aria-pressed={on}
            onClick={() => {
              navigator.vibrate?.(6);
              setActivePad(null);
              updateFilter(f.key, !on);
            }}
            className={`kf-key w-full text-[15px] ${on ? 'kf-on' : 'text-t-primary'}`}
          >
            {f.label}
          </button>
        );
      }
    }

    return nodes;
  };

  if (pickerType) {
    return (
      <div className="space-y-3">
        <div className="kf-field flex items-center gap-2">
          <input
            type="text"
            autoFocus
            value={pickerSearch}
            onChange={(e) => setPickerSearch(e.target.value)}
            placeholder={`Search ${pickerType}`}
            className="w-full bg-transparent text-[15px] font-bold text-t-primary placeholder:text-t-tertiary focus:outline-none"
          />
          {pickerSearch ? (
            <button
              type="button"
              onClick={() => setPickerSearch('')}
              aria-label="Clear search"
              className="w-9 h-9 shrink-0 grid place-items-center text-t-secondary"
            >
              ×
            </button>
          ) : null}
        </div>

        {loadingPicker ? (
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="mlist-skel" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {!activePickerDef?.required ? (
              <button
                type="button"
                onClick={() => {
                  updateFilter(pickerType, '');
                  setPickerType(null);
                }}
                className="mlist-card is-tap"
              >
                <span className="text-[14.5px] font-bold text-t-secondary">
                  All {pickerType}s
                </span>
              </button>
            ) : null}

            {filteredPickerItems.length === 0 ? (
              <div className="mlist-empty">
                <p className="text-[14px] font-semibold text-t-secondary">No matches found.</p>
              </div>
            ) : (
              filteredPickerItems.map((it) => (
                <button
                  key={it._id}
                  type="button"
                  onClick={() => {
                    navigator.vibrate?.(6);
                    updateFilter(pickerType, it);
                    setPickerType(null);
                  }}
                  className="mlist-card is-tap"
                >
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-[14.5px] font-bold text-t-primary truncate">
                      {it.name}
                    </span>
                    <span className="block text-[12px] text-t-secondary truncate mt-0.5">
                      {pickerType === 'customer'
                        ? it.companyName || it.phone || ''
                        : [it.category, it.dimensions].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  if (selectedReport) {
    return (
      <div className="space-y-4">
        {errorMsg ? (
          <p role="alert" className="px-1 text-[13px] font-bold text-[#dc2626]">
            {errorMsg}
          </p>
        ) : null}

        {renderFilters()}

        <div className="flex items-center gap-3 pt-2">
          <IconActionButton
            label="Back to exports"
            variant="neutral"
            icon={<ChangeIcon />}
            disabled={dlState === 'downloading'}
            onClick={handleBack}
          />
          <button
            type="button"
            aria-label="Download PDF"
            aria-busy={dlState === 'downloading'}
            data-dl-state={dlState}
            disabled={dlState === 'downloading'}
            onClick={triggerDownload}
            className="kx-dl-btn flex-1"
          >
            <DownloadStatusIcon state={dlState} size={24} />
          </button>
        </div>

        {activePad && (
          <div className="fixed left-0 right-0 bottom-0 z-50">
            <NumberPad
              open
              value={filters[activePad] || ''}
              decimals={0}
              onChange={handlePadChange}
              onDone={() => setActivePad(null)}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {PHONE_PDF_REPORTS.map((r) => (
        <button
          key={r.id}
          type="button"
          style={{ '--c': r.color }}
          onClick={() => openReport(r)}
          className="kx-glass-card"
        >
          <span className="kx-glass-icon">
            <ReportIcon id={r.id} size={18} />
          </span>
          <span className="kx-glass-title">{r.title}</span>
        </button>
      ))}
    </div>
  );
}
