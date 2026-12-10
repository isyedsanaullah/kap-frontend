import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOffline } from '../../context/OfflineContext';
import { usePageHeader } from '../../context/headerContext';
import { SpinnerIcon } from './ActionIcons';
import { pop } from './pop';

function agoShort(iso) {
  if (!iso) return 'Now';
  const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return 'Now';
  if (m < 60) return `${m}m ago`;
  return m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
}

function DraftTypeSvg({ type = '' }) {
  const upper = String(type).toUpperCase();
  if (upper.includes('SALE')) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (upper.includes('PAYMENT')) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
        <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="2.1" />
      </svg>
    );
  }
  if (upper.includes('CUSTOMER')) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
        <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="2.1" />
        <path d="M5 19.5c1.3-3 3.9-4.5 7-4.5s5.7 1.5 7 4.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (upper.includes('STOCK')) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
        <rect x="4" y="8" width="16" height="12" rx="3" stroke="currentColor" strokeWidth="2.1" />
        <path d="M12 4v6M9 7h6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
      <path d="M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
    </svg>
  );
}

function toneColor(type = '', status = 'pending') {
  if (status === 'failed') return '#dc2626';
  const upper = String(type).toUpperCase();
  if (upper.includes('PAYMENT')) return '#0f6b4f';
  if (upper.includes('STOCK') || upper.includes('SALE')) return '#a9581a';
  return '#3649a8';
}

function HeroCloudArt({ isOnline, hasUnsynced, busy }) {
  return (
    <svg viewBox="0 0 92 78" width="88" height="74" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="10" y="20" width="50" height="44" rx="11" fill="rgb(255 255 255 / 0.18)" />
      <rect x="19" y="12" width="50" height="44" rx="11" fill="rgb(255 255 255 / 0.32)" />
      <path
        d="M61 58H34a12 12 0 0 1-1.7-23.8A14 14 0 0 1 60.5 29a10.8 10.8 0 0 1 .5 29Z"
        fill="#fff"
        fillOpacity="0.95"
      />
      {!isOnline ? (
        <path d="M26 24 66 64" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
      ) : busy ? (
        <g className="kdraft-spin-center">
          <path d="M39 42a8 8 0 0 1 13.5-5.6" stroke="var(--c)" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M53.5 34v4.5H49" stroke="var(--c)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M55 44a8 8 0 0 1-13.5 5.6" stroke="var(--c)" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M40.5 52v-4.5H45" stroke="var(--c)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : hasUnsynced ? (
        <g className="kprof-drafts-arrow">
          <path
            d="M47 51V33m0 0-6.5 6.5M47 33l6.5 6.5"
            stroke="var(--c)"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ) : (
        <path
          d="M38 43l5.5 5.5L56 36"
          stroke="var(--c)"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/**
 * Dedicated Phone Offline Drafts Page (`/drafts` on `< 768px`).
 * Auto-imports happen on reload; export/draft sync runs manually from Hero Card or Dashboard Header Sync.
 */
export default function MobileDraftsPage() {
  const navigate = useNavigate();
  const {
    isOnline,
    drafts,
    pendingCount,
    failedCount,
    syncing,
    syncDraft,
    syncAll,
    removeDraft,
    loadDrafts,
    downloadProgress,
    syncPercent,
    lastSyncedAtFmt,
  } = useOffline();

  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [syncingId, setSyncingId] = useState(null);

  useEffect(() => {
    loadDrafts();
  }, [loadDrafts]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadDrafts();
    } finally {
      setRefreshing(false);
    }
  }, [loadDrafts]);

  usePageHeader({
    title: 'Drafts',
    backTo: () => (window.history.length > 1 ? navigate(-1) : navigate('/profile')),
    onRefresh: handleRefresh,
    refreshing,
  });

  const unsyncedCount = pendingCount + failedCount;
  const heroColor = !isOnline ? '#dc2626' : unsyncedCount > 0 ? '#a9581a' : '#0f6b4f';

  const handleHeroSync = async () => {
    navigator.vibrate?.(8);
    if (!isOnline) {
      pop.error('Offline');
      return;
    }
    if (unsyncedCount === 0) {
      pop.info('All synced');
      return;
    }
    const res = await syncAll();
    if (res?.okCount > 0 && res?.failCount === 0) {
      pop.added(`${res.okCount} synced`);
    } else if (res?.failCount > 0) {
      pop.error(`${res.failCount} failed`);
    }
    window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
  };

  const handleSyncOne = async (localId) => {
    if (!isOnline) {
      pop.error('Offline');
      return;
    }
    if (syncingId) return;
    navigator.vibrate?.(8);
    setSyncingId(localId);
    const res = await syncDraft(localId);
    setSyncingId(null);
    if (res?.success) {
      pop.added('Synced');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
    } else {
      pop.error(res?.error || 'Sync failed');
    }
  };

  const handleDelete = async (localId) => {
    navigator.vibrate?.(8);
    await removeDraft(localId);
    pop.deleted('Draft deleted');
  };

  const filtered = drafts.filter((d) => {
    if (filter === 'pending') return d.status === 'pending';
    if (filter === 'failed') return d.status === 'failed';
    return true;
  });

  const pct =
    typeof downloadProgress?.percent === 'number'
      ? downloadProgress.percent
      : downloadProgress && downloadProgress.total
        ? Math.round((downloadProgress.step / downloadProgress.total) * 100)
        : typeof syncPercent === 'number'
          ? syncPercent
          : 0;

  return (
    <div className="space-y-4 pb-4">
      {/* Big 3D Sync Hero Card */}
      <button
        type="button"
        onClick={handleHeroSync}
        disabled={Boolean(syncing)}
        style={{ '--c': heroColor }}
        className="kdraft-hero w-full min-h-[158px] text-left cursor-pointer disabled:opacity-80"
        aria-label={unsyncedCount > 0 ? 'Sync pending drafts' : 'Draft sync status'}
      >
        <div className="relative z-10 w-full flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wider text-white">
            <span className={`size-2 rounded-full bg-white ${isOnline ? 'kprof-live-dot' : ''}`} />
            {isOnline ? 'Online' : 'Offline'}
          </span>
          {lastSyncedAtFmt ? (
            <span className="text-[11px] font-bold text-white/85 tabular-nums">{lastSyncedAtFmt}</span>
          ) : null}
        </div>

        <div className="relative z-10 mt-3 w-full flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-[36px] font-extrabold text-white leading-none tabular-nums">
                {unsyncedCount}
              </span>
              <span className="text-[12px] font-bold text-white/85">
                {unsyncedCount === 1 ? 'draft' : 'drafts'}
              </span>
            </div>
            <h2 className="mt-1.5 text-[22px] font-extrabold text-white tracking-tight leading-none">
              {syncing
                ? 'Syncing...'
                : !isOnline
                  ? 'Offline Mode'
                  : unsyncedCount > 0
                    ? 'Tap to Sync'
                    : 'All Synced'}
            </h2>
          </div>

          <HeroCloudArt
            isOnline={isOnline}
            hasUnsynced={unsyncedCount > 0}
            busy={Boolean(syncing)}
          />
        </div>

        {downloadProgress && !downloadProgress.error ? (
          <div className="relative z-10 mt-3 w-full space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-white/90 tabular-nums">
              <span className="truncate">{downloadProgress.label}</span>
              <span>{downloadProgress.done ? 100 : pct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: `${downloadProgress.done ? 100 : pct}%` }}
              />
            </div>
          </div>
        ) : null}
      </button>

      {/* 3-Column Filter + Count 3D Tiles */}
      <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Filter drafts">
        {[
          { id: 'all', label: 'All', count: drafts.length, color: '#3649a8' },
          { id: 'pending', label: 'Pending', count: pendingCount, color: '#a9581a' },
          { id: 'failed', label: 'Failed', count: failedCount, color: '#dc2626' },
        ].map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                navigator.vibrate?.(6);
                setFilter(f.id);
              }}
              style={{ '--c': f.color }}
              className={`kdraft-filter-tile py-3 px-2.5 text-center cursor-pointer ${
                active ? 'is-on text-white' : 'bg-b-surface2 text-t-primary'
              }`}
            >
              <span className="block text-[20px] font-extrabold leading-none tabular-nums">
                {f.count}
              </span>
              <span className="mt-1 block text-[11px] font-bold uppercase tracking-wider opacity-85">
                {f.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Flat 3D Draft Queue Cards */}
      {filtered.length === 0 ? (
        <div className="kdraft-empty rounded-[24px] bg-b-surface2 py-10 px-4 flex flex-col items-center text-center">
          <span
            className="size-14 rounded-2xl grid place-items-center text-white"
            style={{ background: '#0f6b4f' }}
          >
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" aria-hidden="true">
              <path
                d="M5 12.5l4.5 4.5L19 7"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <p className="mt-3 text-[16px] font-extrabold text-t-primary">All Clear</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((draft, i) => {
            const c = toneColor(draft.type, draft.status);
            const isSelf = syncingId === draft.localId;
            return (
              <div
                key={draft.localId}
                style={{ '--i': Math.min(i, 6) }}
                className="kdraft-row bg-b-surface2 flex items-center gap-3"
              >
                <span
                  className="kset-dev-icon size-11 shrink-0 rounded-[14px] grid place-items-center text-white"
                  style={{ background: c }}
                >
                  <DraftTypeSvg type={draft.type} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-extrabold text-t-primary truncate">
                    {draft.label}
                  </p>
                  <p className="text-[12px] font-semibold text-t-secondary tabular-nums">
                    {agoShort(draft.createdAt)}
                  </p>
                  {draft.status === 'failed' && draft.error ? (
                    <p className="mt-0.5 text-[11px] font-bold text-[#dc2626] truncate">
                      {draft.error}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {(draft.status === 'pending' || draft.status === 'failed') && (
                    <button
                      type="button"
                      onClick={() => handleSyncOne(draft.localId)}
                      disabled={Boolean(syncing) || Boolean(syncingId) || !isOnline}
                      aria-label="Sync draft"
                      className="kdraft-btn-sync size-11 grid place-items-center text-white cursor-pointer disabled:opacity-45"
                    >
                      {isSelf ? (
                        <SpinnerIcon />
                      ) : (
                        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
                          <path
                            d="M6.5 18h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.7 7.6 4.5 4.5 0 0 0 6.5 18Z"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M12 15V10.5m0 0-2 2m2-2 2 2"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(draft.localId)}
                    disabled={Boolean(syncing) || Boolean(syncingId)}
                    aria-label="Delete draft"
                    className="kdraft-btn-del size-11 grid place-items-center text-white cursor-pointer disabled:opacity-45"
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                      <path
                        d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
