import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { useAppUpdate } from '../../context/appUpdateContext';
import { usePageHeader } from '../../context/headerContext';
import { formatBytes } from '../../utils/formatBytes';
import AvatarCropModal from '../../features/profile/components/AvatarCropModal';
import {
  MobileChangePasswordSheet,
  MobileEditProfileSheet,
  MobileEditShopSheet,
} from './MobileSettingsSheets';
import { SpinnerIcon } from './ActionIcons';
import GlassSheet from './GlassSheet';
import { pop } from './pop';

function shortAgo(iso) {
  if (!iso) return 'Active';
  const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return 'Now';
  if (m < 60) return `${m}m ago`;
  return m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
}

function TileSvg({ name }) {
  if (name === 'profile') {
    return (
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true" className="kset-svg">
        <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="2.2" />
        <path d="M5 19.5c1.3-3 3.9-4.5 7-4.5s5.7 1.5 7 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === 'password') {
    return (
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true" className="kset-svg">
        <rect x="5" y="11" width="14" height="9" rx="3" stroke="currentColor" strokeWidth="2.2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="12" cy="15.5" r="1.2" fill="currentColor" />
      </svg>
    );
  }
  if (name === 'photo') {
    return (
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true" className="kset-svg">
        <path
          d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.2-2h4.6l1.2 2h2A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="2.1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true" className="kset-svg">
      <path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9Z" stroke="currentColor" strokeWidth="2.1" />
      <path d="M3 10l1.5-5h15L21 10" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M9.5 20v-5h5v5" stroke="currentColor" strokeWidth="2.1" />
    </svg>
  );
}

function DeviceSvg({ type }) {
  if (type === 'desktop') {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="18" height="12" rx="2.5" stroke="currentColor" strokeWidth="2.1" />
        <path d="M8 20h8M12 16v4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
      <rect x="6.5" y="2.5" width="11" height="19" rx="3" stroke="currentColor" strokeWidth="2.1" />
      <path d="M10.5 18h3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

function RevokeSvg() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M15 8l4 4-4 4M9 12h10" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Dedicated Phone Settings & Devices Page (`/settings` & `/setting` on `< 768px`).
 * Desktop continues rendering `Setting.jsx` unchanged.
 */
export default function MobileSettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    isOnline,
    downloadRange,
    setDownloadRange,
    availableRanges = ['1y', '2y', 'all'],
    isAllDownloaded = false,
    syncEstimate,
    estimateLoading,
    localStats,
    downloading,
    cacheSyncing,
    syncPercent,
    syncStageLabel,
    downloadProgress,
    downloadAll,
    fetchSyncEstimate,
  } = useOffline();
  const {
    updateAvailable,
    checking: checkingUpdate,
    updating: applyingUpdate,
    currentVersion,
    currentCommit,
    latestVersion,
    checkForUpdate,
    applyUpdate,
  } = useAppUpdate();
  const fileRef = useRef(null);
  const objectUrlRef = useRef(null);

  const [profileUser, setProfileUser] = useState(user || null);
  const [company, setCompany] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [sheet, setSheet] = useState(null); // null | 'profile' | 'password' | 'shop' | 'photo'
  const [cropSrc, setCropSrc] = useState('');
  const [cropOpen, setCropOpen] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [revokingId, setRevokingId] = useState(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const loadAll = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const [profRes, compRes, sessRes] = await Promise.allSettled([
        service.getProfile?.(),
        service.getCompany?.(),
        service.getSessions?.(),
        fetchSyncEstimate?.(downloadRange),
      ]);
      if (
        profRes.status === 'fulfilled' &&
        profRes.value &&
        (profRes.value._id || profRes.value.name || profRes.value.email)
      ) {
        setProfileUser((prev) => ({ ...(prev || {}), ...profRes.value }));
      }
      if (compRes.status === 'fulfilled' && compRes.value) {
        setCompany(compRes.value);
      }
      if (sessRes.status === 'fulfilled' && Array.isArray(sessRes.value?.sessions)) {
        setSessions(sessRes.value.sessions);
      }
    } catch {
      pop.error('Failed to load settings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchSyncEstimate, downloadRange]);

  useEffect(() => {
    loadAll(false);
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, [loadAll]);

  usePageHeader({
    title: 'Settings',
    backTo: () => (window.history.length > 1 ? navigate(-1) : navigate('/profile')),
    onRefresh: () => loadAll(true),
    refreshing: refreshing || loading,
  });

  const displayUser = profileUser || user;
  const isAdmin = (displayUser?.role || user?.role) === 'admin';
  const avatarUrl = company?.ownerImage || '';

  const revokeObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const handleFileChosen = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pop.error('Select a PNG, JPG, or WebP image');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      pop.error('Max image size is 8 MB');
      return;
    }
    revokeObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setSheet(null);
    setCropSrc(url);
    setCropOpen(true);
  };

  const handleConfirmCrop = async (croppedFile) => {
    setSavingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('ownerImage', croppedFile);
      const updated = await service.updateCompany(fd);
      setCompany(updated);
      window.dispatchEvent(new Event('company-updated'));
      setCropOpen(false);
      setCropSrc('');
      revokeObjectUrl();
      pop.added('Photo updated');
    } catch (err) {
      pop.error(err?.response?.data?.message || 'Failed to update photo');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleDeletePhoto = async () => {
    setSavingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('removeOwnerImage', 'true');
      const updated = await service.updateCompany(fd);
      setCompany(updated);
      window.dispatchEvent(new Event('company-updated'));
      setSheet(null);
      pop.deleted('Photo removed');
    } catch (err) {
      pop.error(err?.response?.data?.message || 'Failed to remove photo');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleRevoke = async (sessionId) => {
    if (revokingId) return;
    navigator.vibrate?.(8);
    setRevokingId(sessionId);
    try {
      await service.revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      pop.deleted('Device logged out');
    } catch (err) {
      if (err?.response?.status === 404) {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      } else {
        pop.error('Could not revoke device');
      }
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAll = async () => {
    if (revokingAll) return;
    navigator.vibrate?.(8);
    setRevokingAll(true);
    try {
      await service.revokeAllOtherSessions();
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      pop.deleted('Other devices logged out');
    } catch {
      pop.error('Could not log out devices');
    } finally {
      setRevokingAll(false);
    }
  };

  const tiles = [
    { id: 'profile', label: 'Profile', color: '#3649a8', onClick: () => setSheet('profile') },
    { id: 'password', label: 'Password', color: '#a9581a', onClick: () => setSheet('password') },
    ...(isAdmin
      ? [
          {
            id: 'photo',
            label: 'Photo',
            color: '#0f6b4f',
            onClick: () => (avatarUrl ? setSheet('photo') : fileRef.current?.click()),
          },
          { id: 'shop', label: 'Shop', color: '#713478', onClick: () => setSheet('shop') },
        ]
      : []),
  ];

  const sortedSessions = [...sessions].sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));
  const otherCount = sortedSessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="space-y-5 pb-4">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={handleFileChosen}
        className="hidden"
        aria-label="Choose profile photo"
      />

      {/* SVG-First 3D Account & Info Tiles */}
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Account settings">
        {tiles.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              navigator.vibrate?.(6);
              t.onClick();
            }}
            style={{ '--c': t.color, '--i': i }}
            className="kset-tile min-h-[104px] text-left cursor-pointer"
          >
            <span className="kset-tile-icon">
              <TileSvg name={t.id} />
            </span>
            <span className="mt-2.5 block text-[17px] font-extrabold text-white leading-none">
              {t.label}
            </span>
          </button>
        ))}
      </div>

      {/* Offline Device Data Range & Download */}
      <section className="space-y-2.5" aria-label="Offline device data">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-caption font-bold uppercase tracking-wider text-t-secondary">
            Offline Data
          </h2>
          <span className="text-[11px] font-bold text-t-secondary tabular-nums">
            Stored {formatBytes(localStats?.estimatedBytes || 0)}
          </span>
        </div>

        {(() => {
          const rangeItems = [
            { id: '1y', label: '1 Year' },
            { id: '2y', label: '2 Years' },
            { id: 'all', label: 'All' },
          ].filter((opt) => availableRanges.includes(opt.id));
          if (rangeItems.length <= 1) return null;
          return (
            <div
              className={`grid ${rangeItems.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-2`}
              role="group"
              aria-label="Sales and payment history range"
            >
              {rangeItems.map((opt) => {
                const active = downloadRange === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    disabled={downloading || cacheSyncing}
                    onClick={() => {
                      navigator.vibrate?.(6);
                      setDownloadRange(opt.id);
                    }}
                    className={`kf-key !min-h-[44px] !py-2 text-[13px] font-extrabold cursor-pointer ${
                      active ? 'kf-on' : 'bg-b-surface2 text-t-primary'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          );
        })()}

        <div className="kset-dev bg-b-surface2 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-t-tertiary">
                {isAllDownloaded && !downloading && !cacheSyncing ? 'Status' : 'Able to download'}
              </p>
              <p
                className={`text-[20px] font-extrabold tabular-nums leading-tight mt-0.5 ${
                  isAllDownloaded && !downloading && !cacheSyncing
                    ? 'text-[#0f6b4f] dark:text-[#6ee7b7]'
                    : 'text-t-primary'
                }`}
              >
                {isAllDownloaded && !downloading && !cacheSyncing
                  ? 'All Downloaded'
                  : estimateLoading && !syncEstimate
                    ? '...'
                    : syncEstimate
                      ? formatBytes(syncEstimate.estimatedBytes)
                      : isOnline
                        ? '—'
                        : 'Offline'}
              </p>
              {syncEstimate?.counts ? (
                <p className="text-[11px] font-semibold text-t-secondary tabular-nums mt-0.5 truncate">
                  {syncEstimate.counts.products || 0} prod · {syncEstimate.counts.customers || 0} cust · {syncEstimate.counts.sales || 0} sales
                  {syncEstimate.counts.payments > 0 ? ` · ${syncEstimate.counts.payments} pay` : ''}
                </p>
              ) : null}
            </div>
          </div>

          {downloading || cacheSyncing || downloadProgress ? (
            <div className="space-y-1.5">
              {(() => {
                const pct =
                  typeof downloadProgress?.percent === 'number'
                    ? downloadProgress.percent
                    : typeof syncPercent === 'number'
                      ? syncPercent
                      : 0;
                return (
                  <>
                    <div className="flex items-center justify-between text-[12px] font-bold">
                      <span className="text-t-secondary truncate">
                        {downloadProgress?.label || syncStageLabel || 'Syncing...'}
                      </span>
                      <span className="text-[#3649a8] dark:text-[#93c5fd] tabular-nums">{pct}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-b-surface1 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#3649a8] transition-all duration-300"
                        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                      />
                    </div>
                  </>
                );
              })()}
            </div>
          ) : null}

          <button
            type="button"
            disabled={!isOnline || downloading || cacheSyncing || isAllDownloaded}
            onClick={async () => {
              navigator.vibrate?.(8);
              if (!isOnline) {
                pop.error('Offline');
                return;
              }
              const res = await downloadAll(downloadRange);
              if (res?.success) pop.downloaded('Offline data saved');
              else if (res?.error) pop.error('Download failed');
            }}
            style={{ '--c': isAllDownloaded && !downloading ? '#0f6b4f' : '#3649a8', '--i': 0 }}
            className="kset-tile !min-h-[52px] !py-2.5 w-full flex items-center justify-center gap-2.5 text-white cursor-pointer disabled:opacity-75"
          >
            {downloading ? (
              <SpinnerIcon />
            ) : isAllDownloaded ? (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path
                  d="M4.5 12.5 9.5 17.5 19.5 6.5"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path
                  d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
                <path
                  d="M12 4v11m0 0-4-4m4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            <span className="text-[15px] font-extrabold tabular-nums">
              {downloading
                ? `Downloading ${
                    typeof downloadProgress?.percent === 'number'
                      ? downloadProgress.percent
                      : syncPercent || 0
                  }%`
                : isAllDownloaded
                  ? 'All Downloaded'
                  : 'Download Now'}
            </span>
          </button>
        </div>
      </section>

      {/* App Update Status & Manual Check */}
      <section className="space-y-2.5" aria-label="App update">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-caption font-bold uppercase tracking-wider text-t-secondary">
            App Update
          </h2>
          <span className="text-[11px] font-bold text-t-secondary tabular-nums">
            v{currentVersion}
          </span>
        </div>

        <div className="kset-dev bg-b-surface2 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-t-tertiary">
                {updateAvailable ? 'New Version Ready' : 'Status'}
              </p>
              <p
                className={`text-[19px] font-extrabold leading-tight mt-0.5 flex items-center gap-1.5 ${
                  updateAvailable
                    ? 'text-[#3649a8] dark:text-[#93c5fd]'
                    : 'text-[#0f6b4f] dark:text-[#6ee7b7]'
                }`}
              >
                {!updateAvailable && (
                  <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
                    <path
                      d="M4.5 12.5 9.5 17.5 19.5 6.5"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                <span>{updateAvailable ? 'Update Available' : 'Updated Version'}</span>
              </p>
              <p className="text-[11px] font-semibold text-t-secondary tabular-nums mt-0.5 truncate">
                {updateAvailable
                  ? `Current v${currentVersion}${
                      latestVersion && latestVersion !== currentVersion
                        ? ` → v${latestVersion}`
                        : ''
                    }`
                  : `Version v${currentVersion} · ${currentCommit}`}
              </p>
            </div>
          </div>

          {updateAvailable ? (
            <button
              type="button"
              disabled={applyingUpdate}
              onClick={() => {
                navigator.vibrate?.(8);
                applyUpdate();
              }}
              style={{ '--c': '#3649a8', '--i': 0 }}
              className="kset-tile !min-h-[52px] !py-2.5 w-full flex items-center justify-center gap-2.5 text-white cursor-pointer disabled:opacity-75"
            >
              {applyingUpdate ? (
                <SpinnerIcon />
              ) : (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                  <path
                    d="M12 3v12m0 0-5-5m5 5 5-5M5 20h14"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              <span className="text-[15px] font-extrabold">
                {applyingUpdate ? 'Updating...' : 'Update Now'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={checkingUpdate || !isOnline}
              onClick={async () => {
                navigator.vibrate?.(6);
                const res = await checkForUpdate({ manual: true });
                if (!res?.online) {
                  pop.error('Offline');
                } else if (res?.updateAvailable) {
                  pop.added('Update available');
                } else {
                  pop.added('Updated version');
                }
              }}
              className="kf-key !min-h-[48px] !py-2 w-full flex items-center justify-center gap-2 bg-b-surface1 text-t-primary text-[14px] font-extrabold cursor-pointer disabled:opacity-60"
            >
              {checkingUpdate ? (
                <SpinnerIcon />
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                  <path
                    d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              <span>{checkingUpdate ? 'Checking...' : 'Check for Update'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Flat Devices List (no nested sub-boxes, no IP address) */}
      <section className="space-y-2.5" aria-label="Active devices">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-caption font-bold uppercase tracking-wider text-t-secondary">
            Devices ({sortedSessions.length})
          </h2>
          {otherCount > 1 ? (
            <button
              type="button"
              onClick={handleRevokeAll}
              disabled={revokingAll}
              aria-label="Log out all other devices"
              className="kset-revoke size-10 grid place-items-center text-white cursor-pointer disabled:opacity-50"
            >
              {revokingAll ? <SpinnerIcon /> : <RevokeSvg />}
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2].map((i) => (
              <div key={i} className="h-[68px] rounded-[18px] bg-b-surface2/75 animate-pulse" />
            ))}
          </div>
        ) : sortedSessions.length === 0 ? (
          <p className="py-6 text-center text-[14px] font-semibold text-t-secondary">
            No active devices found.
          </p>
        ) : (
          <div className="space-y-2.5">
            {sortedSessions.map((s) => {
              const kind =
                s.deviceType === 'desktop'
                  ? 'Desktop'
                  : s.deviceType === 'tablet'
                    ? 'Tablet'
                    : 'Mobile';
              const busy = revokingId === s.id;
              return (
                <div key={s.id} className="kset-dev bg-b-surface2 flex items-center gap-3">
                  <span
                    className="kset-dev-icon size-11 shrink-0 rounded-[14px] grid place-items-center text-white"
                    style={{ background: s.isCurrent ? '#0f6b4f' : '#3649a8' }}
                  >
                    <DeviceSvg type={s.deviceType} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-extrabold text-t-primary">{kind}</span>
                      {s.isCurrent ? (
                        <span
                          className="kprof-live-dot size-2 rounded-full bg-[#0f6b4f] dark:bg-[#34d399]"
                          aria-label="Current device"
                        />
                      ) : null}
                    </div>
                    <p className="text-[12px] font-semibold text-t-secondary tabular-nums">
                      {shortAgo(s.lastActive)}
                    </p>
                  </div>

                  {s.isCurrent ? (
                    <span
                      className="size-11 shrink-0 grid place-items-center text-[#0f6b4f] dark:text-[#34d399]"
                      aria-label="This device"
                    >
                      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
                        <path
                          d="M5 12.5l4.5 4.5L19 7"
                          stroke="currentColor"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRevoke(s.id)}
                      disabled={busy}
                      aria-label={`Log out ${kind} device`}
                      className="kset-revoke size-11 shrink-0 grid place-items-center text-white cursor-pointer disabled:opacity-55"
                    >
                      {busy ? <SpinnerIcon /> : <RevokeSvg />}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Focused 3D Sheets */}
      {sheet === 'profile' ? (
        <MobileEditProfileSheet
          user={displayUser}
          onSaved={(u) => setProfileUser(u)}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {sheet === 'password' ? (
        <MobileChangePasswordSheet onClose={() => setSheet(null)} />
      ) : null}

      {sheet === 'shop' ? (
        <MobileEditShopSheet
          company={company}
          onSaved={(c) => setCompany(c)}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {sheet === 'photo' ? (
        <GlassSheet title="Profile Photo" manageHistory={false} onClose={() => setSheet(null)}>
          <div className="space-y-4">
            {avatarUrl ? (
              <div className="kf-field bg-b-surface2 flex justify-center">
                <img src={avatarUrl} alt="Owner portrait" className="size-40 rounded-full object-cover" />
              </div>
            ) : null}
            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="kset-tile !min-h-[60px] !flex !flex-row !items-center !justify-center !gap-2.5 text-white cursor-pointer"
                style={{ '--c': '#3649a8', '--i': 0 }}
              >
                <TileSvg name="photo" />
                <span className="text-[16px] font-extrabold">Change Photo</span>
              </button>
              {avatarUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    setSheet(null);
                    revokeObjectUrl();
                    setCropSrc(avatarUrl);
                    setCropOpen(true);
                  }}
                  className="kf-key bg-b-surface2 text-t-primary cursor-pointer"
                >
                  Crop Current Photo
                </button>
              ) : null}
              {avatarUrl ? (
                <button
                  type="button"
                  disabled={savingAvatar}
                  onClick={handleDeletePhoto}
                  className="kprof-signout min-h-[52px] text-white font-extrabold cursor-pointer disabled:opacity-55"
                >
                  {savingAvatar ? 'Removing...' : 'Remove Photo'}
                </button>
              ) : null}
            </div>
          </div>
        </GlassSheet>
      ) : null}

      <AvatarCropModal
        open={cropOpen}
        imageSrc={cropSrc}
        onClose={() => {
          setCropOpen(false);
          setCropSrc('');
          revokeObjectUrl();
        }}
        onConfirm={handleConfirmCrop}
        saving={savingAvatar}
      />
    </div>
  );
}
