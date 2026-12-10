import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { getMeta, setMeta } from '../../db/localDB';
import { cacheCompanySnapshot } from '../../utils/offlineMedia';
import { useTheme } from '../../providers/themeContext';

function detectLocalDevice() {
  if (typeof navigator === 'undefined') {
    return { deviceName: 'Current Device', os: 'Unknown', browser: 'Browser' };
  }
  const ua = navigator.userAgent || '';
  const browser = ua.includes('Edg')
    ? 'Edge'
    : ua.includes('Chrome')
      ? 'Chrome'
      : ua.includes('Firefox')
        ? 'Firefox'
        : ua.includes('Safari')
          ? 'Safari'
          : 'Browser';
  const os = ua.includes('Android')
    ? 'Android'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : ua.includes('Windows')
        ? 'Windows'
        : ua.includes('Mac')
          ? 'macOS'
          : ua.includes('Linux')
            ? 'Linux'
            : 'Unknown';
  return { deviceName: `${browser} on ${os}`, os, browser };
}

function formatLastActive(iso, isOnline) {
  if (!iso) return isOnline ? 'Active now' : 'Offline';
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return `${Math.floor(mins / 1440)}d ago`;
}

/**
 * Dedicated Phone Profile Page (`/profile` on `< 768px`).
 * Desktop continues rendering `Profile.jsx` + `ProfileMenu.jsx` unchanged.
 */
export default function MobileProfilePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isOnline, pendingCount } = useOffline();
  const { theme, setTheme } = useTheme();

  const [profileUser, setProfileUser] = useState(user || null);
  const [company, setCompany] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [cachedComp, cachedProf] = await Promise.all([
        getMeta('company_profile').catch(() => null),
        getMeta('user_profile').catch(() => null),
      ]);
      if (!active) return;
      if (cachedComp) setCompany((prev) => prev || cachedComp);
      if (cachedProf) setProfileUser((prev) => ({ ...(prev || {}), ...cachedProf }));
      if (!navigator.onLine) return;

      const [profRes, compRes, sessRes] = await Promise.allSettled([
        service.getProfile?.(),
        service.getCompany?.(),
        service.getSessions?.(),
      ]);
      if (!active) return;
      if (
        profRes.status === 'fulfilled' &&
        profRes.value &&
        (profRes.value._id || profRes.value.name || profRes.value.email)
      ) {
        setProfileUser((prev) => ({ ...(prev || {}), ...profRes.value }));
        setMeta('user_profile', profRes.value).catch(() => {});
      }
      if (compRes.status === 'fulfilled' && compRes.value) {
        const enriched = await cacheCompanySnapshot(compRes.value, cachedComp);
        if (active) setCompany(enriched || compRes.value);
      }
      if (sessRes.status === 'fulfilled' && Array.isArray(sessRes.value?.sessions)) {
        setSessions(sessRes.value.sessions);
      }
    };
    load();
    window.addEventListener('company-updated', load);
    return () => {
      active = false;
      window.removeEventListener('company-updated', load);
    };
  }, []);

  const currentUser = profileUser || user;
  const name = currentUser?.name || 'User';
  const email = currentUser?.email || '';
  const role = currentUser?.role || 'employee';
  const isAdmin = role === 'admin';
  const avatarUrl =
    (!isOnline
      ? company?.ownerImageDataUrl || company?.ownerImage
      : company?.ownerImage || company?.ownerImageDataUrl) ||
    currentUser?.avatarUrl ||
    '';
  const showAvatarImg = Boolean(avatarUrl) && failedAvatarUrl !== avatarUrl;

  const initials = name
    ? name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : email.slice(0, 2).toUpperCase() || 'U';

  const fallback = detectLocalDevice();
  const currentSession = sessions.find((s) => s.isCurrent) || sessions[0] || null;
  const otherCount = Math.max(0, sessions.length - (currentSession ? 1 : 0));

  const deviceTiles = [
    { label: 'OS', value: currentSession?.os || fallback.os },
    { label: 'Browser', value: currentSession?.browser || fallback.browser },
    { label: 'IP Address', value: currentSession?.ip || (isOnline ? '—' : 'Offline') },
    { label: 'Last Active', value: formatLastActive(currentSession?.lastActive, isOnline) },
  ];

  const handleSignOut = async () => {
    if (signingOut) return;
    navigator.vibrate?.(8);
    setSigningOut(true);
    try {
      await logout();
      navigate('/', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const draftsStatus =
    pendingCount > 0 ? `${pendingCount} Pending` : isOnline ? 'All Synced' : 'Offline Mode';

  return (
    <div className="min-h-[calc(100dvh-10.5rem)] flex flex-col gap-4 pb-2">
      {/* Big Horizontal 3D Profile Card (big circle avatar left, Name / Email / Role right) */}
      <section className="kprof-hero rounded-[24px] bg-b-surface2 p-5" aria-label="Profile overview">
        <div className="flex items-center gap-4">
          <div className="kprof-avatar-ring size-[88px] shrink-0 rounded-full overflow-hidden bg-b-surface1 flex items-center justify-center">
            {showAvatarImg ? (
              <img
                src={avatarUrl}
                alt={name}
                className="size-full object-cover"
                onError={() => setFailedAvatarUrl(avatarUrl)}
              />
            ) : (
              <span className="text-[26px] font-extrabold text-t-primary">{initials}</span>
            )}
          </div>

          <div className="min-w-0 flex-1 text-left">
            <h2 className="text-[21px] font-extrabold text-t-primary tracking-tight leading-tight truncate">
              {name}
            </h2>
            {email ? (
              <p className="mt-0.5 text-[13px] font-semibold text-t-secondary truncate">{email}</p>
            ) : null}
            <span
              className="mt-2.5 inline-flex items-center px-3 py-0.5 rounded-full text-[12px] font-extrabold capitalize text-white shadow-sm"
              style={{ background: isAdmin ? '#3649a8' : '#0f6b4f' }}
            >
              {role}
            </span>
          </div>
        </div>
      </section>

      {/* 3D Current Device Card */}
      <section className="kprof-device rounded-[22px] bg-b-surface2 p-4" aria-label="Current device">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <span className="kprof-device-icon size-11 shrink-0 rounded-[14px] grid place-items-center text-white">
              <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
                <rect
                  x="6"
                  y="2.5"
                  width="12"
                  height="19"
                  rx="3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                />
                <path d="M10.5 18h3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
              </svg>
            </span>
            <div className="min-w-0">
              <h3 className="text-[15px] font-extrabold text-t-primary truncate leading-tight">
                {currentSession?.deviceName || fallback.deviceName || 'Current Device'}
              </h3>
              <p className="text-[12px] font-semibold text-t-secondary">This device</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0f6b4f]/15 text-[#0f6b4f] dark:text-[#34d399] text-[11px] font-extrabold">
              <span className="kprof-live-dot size-2 rounded-full bg-[#0f6b4f] dark:bg-[#34d399]" />
              Current
            </span>
            {otherCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  navigator.vibrate?.(6);
                  navigate('/settings');
                }}
                aria-label={`View ${otherCount} other signed-in devices`}
                className="min-h-8 px-2.5 rounded-full bg-b-surface1 text-[11px] font-extrabold text-t-secondary hover:text-t-primary cursor-pointer"
              >
                +{otherCount}
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          {deviceTiles.map((tile) => (
            <div key={tile.label} className="kprof-device-tile bg-b-surface1 rounded-[14px] px-3 py-2 min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-t-tertiary">
                {tile.label}
              </span>
              <span className="block mt-0.5 text-[13px] font-bold text-t-primary truncate tabular-nums">
                {tile.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Full-width Horizontal Appearance Card */}
      <section
        className="kprof-theme w-full flex items-center justify-between gap-3 rounded-[20px] bg-b-surface2 px-4 py-3.5"
        aria-label="Appearance settings"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="kprof-theme-icon size-10 shrink-0 rounded-[13px] grid place-items-center text-white"
            style={{ background: theme === 'dark' ? '#3649a8' : '#a9581a' }}
          >
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.8 6.8 0 0 0 9.8 9.8Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
                <path
                  d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </span>
          <div className="min-w-0">
            <p className="text-[16px] font-extrabold text-t-primary leading-tight">Appearance</p>
            <p className="text-[12px] font-bold text-t-secondary capitalize">{theme} theme</p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Theme appearance"
          className="kprof-seg bg-b-surface1 p-1 grid grid-cols-2 gap-1 shrink-0"
        >
          {[
            { id: 'light', label: 'Light' },
            { id: 'dark', label: 'Dark' },
          ].map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  navigator.vibrate?.(6);
                  setTheme(opt.id);
                }}
                className={`min-h-11 px-3.5 rounded-[12px] text-[13px] font-extrabold cursor-pointer transition-all ${
                  active ? 'kprof-seg-on text-white' : 'text-t-secondary hover:text-t-primary'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Redesigned & Enlarged 3D Offline Drafts Card */}
      <button
        type="button"
        onClick={() => {
          navigator.vibrate?.(8);
          navigate('/drafts');
        }}
        style={{ '--c': pendingCount > 0 ? '#a9581a' : '#3649a8' }}
        className="kprof-drafts flex-1 w-full min-h-[154px] text-left cursor-pointer"
      >
        <div className="relative z-10 w-full flex items-center justify-between gap-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wider text-white">
            {draftsStatus}
          </span>
          <span
            aria-hidden="true"
            className="size-8 rounded-full bg-white/20 grid place-items-center text-white text-[15px] font-extrabold"
          >
            →
          </span>
        </div>

        <div className="relative z-10 mt-4 w-full flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-[34px] font-extrabold text-white leading-none tabular-nums">
                {pendingCount}
              </span>
              <span className="text-[12px] font-bold text-white/85">saved locally</span>
            </div>
            <h3 className="mt-1.5 text-[23px] font-extrabold text-white tracking-tight leading-none">
              Offline Drafts
            </h3>
          </div>

          <svg viewBox="0 0 82 72" width="82" height="72" aria-hidden="true" className="shrink-0">
            <rect x="10" y="20" width="44" height="40" rx="9" fill="rgb(255 255 255 / 0.2)" />
            <rect x="18" y="13" width="44" height="40" rx="9" fill="rgb(255 255 255 / 0.34)" />
            <path
              d="M52 54H31a10.5 10.5 0 0 1-1.5-20.8A12.5 12.5 0 0 1 55 29a9.5 9.5 0 0 1-3 18.5Z"
              fill="#fff"
              fillOpacity="0.95"
            />
            <g className="kprof-drafts-arrow">
              <path
                d="M42 47V32M36.5 37.5 42 32l5.5 5.5"
                fill="none"
                stroke="var(--c)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>
      </button>

      {/* Bottom: Sign Out button */}
      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        className="kprof-signout mt-auto min-h-[52px] w-full flex items-center justify-center gap-2.5 px-4 text-white cursor-pointer disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="kprof-logout-svg">
          <path
            d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="kprof-logout-arrow"
            d="M15 8l4 4-4 4M9 12h10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-[15px] font-extrabold tracking-tight">
          {signingOut ? 'Signing Out...' : 'Sign Out'}
        </span>
      </button>
    </div>
  );
}
