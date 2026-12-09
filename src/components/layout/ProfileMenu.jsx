import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  CloudUploadIcon,
  Logout03Icon,
  Moon02Icon,
  Settings01Icon,
  Sun03Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { getAppPortalRoot, useTheme } from '../../providers/themeContext';

/**
 * Portaled User Profile Popover Menu (Desktop top-right or Mobile above bottom bar)
 */
export function ProfileMenu({
  open = false,
  onClose,
  user,
  avatarUrl = '',
  isAdmin,
  anchor = 'top',
  pendingCount = 0,
  showDraftsLink = false,
  onNavigate,
  onSignOut,
}) {
  const { theme, setTheme } = useTheme();
  const sheetId = useId();
  const onCloseRef = useRef(onClose);
  const closedByPopRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    closedByPopRef.current = false;
    window.history.pushState({ ...(window.history.state || {}), __kapSheet: sheetId }, '');

    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    const onPopState = () => {
      if (window.history.state?.__kapSheet !== sheetId) {
        closedByPopRef.current = true;
        onCloseRef.current?.();
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPopState);
      if (!closedByPopRef.current && window.history.state?.__kapSheet === sheetId) {
        window.history.back();
      }
    };
  }, [open, sheetId]);

  if (!open) return null;
  const portalRoot = getAppPortalRoot();

  const initials = user?.name
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'U';

  const positionClass =
    anchor === 'bottom'
      ? 'fixed bottom-22 right-3 z-[106]'
      : 'fixed top-20 right-6 max-md:right-3 z-[106]';

  const content = (
    <div className="fixed inset-0 z-[105]" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        role="menu"
        className={`${positionClass} w-72 max-w-[calc(100vw-1.5rem)] p-3 rounded-4xl bg-b-surface2 border border-s-subtle shadow-dropdown animate-slide-up`}
      >
        <div className="flex items-center gap-3 p-3 mb-2 rounded-3xl bg-b-surface1 border border-s-subtle">
          <div className="size-11 rounded-full overflow-hidden shrink-0 border border-s-stroke2 bg-[var(--accent-soft)] flex items-center justify-center">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user?.name || 'Owner'}
                className="size-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <span className="text-sub-title-2 font-bold text-[var(--accent-text)]">{initials}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sub-title-1 text-t-primary">{user?.name || 'User'}</p>
            <p className="truncate text-caption text-t-secondary">{user?.email || ''}</p>
            <span className="mt-1 inline-flex label label-blue !h-5 !text-[10px] capitalize">
              {user?.role || 'staff'}
            </span>
          </div>
        </div>

        <div className="space-y-1">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                onNavigate?.('/profile');
                onClose?.();
              }}
              className="group flex w-full items-center gap-3 h-11 px-3.5 rounded-2xl text-button text-t-secondary hover:bg-b-highlight hover:text-t-primary cursor-pointer"
            >
              <HugeIcon icon={UserIcon} size={18} />
              <span>My Profile</span>
            </button>
          )}
          {showDraftsLink && (
            <button
              type="button"
              onClick={() => {
                onNavigate?.('/drafts');
                onClose?.();
              }}
              className="group flex w-full items-center justify-between gap-3 h-11 px-3.5 rounded-2xl text-button text-t-secondary hover:bg-b-highlight hover:text-t-primary cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <HugeIcon icon={CloudUploadIcon} size={18} />
                <span>Offline Drafts</span>
              </span>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#F97316]/15 text-[#B45309] dark:text-[#FB923C] tabular-nums">
                  {pendingCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onNavigate?.('/settings');
              onClose?.();
            }}
            className="group flex w-full items-center gap-3 h-11 px-3.5 rounded-2xl text-button text-t-secondary hover:bg-b-highlight hover:text-t-primary cursor-pointer"
          >
            <HugeIcon icon={Settings01Icon} size={18} />
            <span>Settings &amp; Devices</span>
          </button>

          <div className="flex items-center justify-between h-11 px-3.5 rounded-2xl text-button text-t-secondary">
            <div className="flex items-center gap-3">
              <HugeIcon icon={theme === 'dark' ? Moon02Icon : Sun03Icon} size={18} />
              <span>Appearance</span>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-b-surface1 border border-s-subtle">
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-label="Light mode"
                className={`flex items-center justify-center size-7 rounded-full cursor-pointer ${
                  theme === 'light' ? 'bg-b-pop text-t-primary shadow-widget' : 'text-t-secondary'
                }`}
              >
                <HugeIcon icon={Sun03Icon} size={14} tone="inherit" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-label="Dark mode"
                className={`flex items-center justify-center size-7 rounded-full cursor-pointer ${
                  theme === 'dark' ? 'bg-b-pop text-t-primary shadow-widget' : 'text-t-secondary'
                }`}
              >
                <HugeIcon icon={Moon02Icon} size={14} tone="inherit" />
              </button>
            </div>
          </div>
        </div>

        <div className="my-2 h-px bg-s-subtle" />
        <button
          type="button"
          onClick={() => {
            onClose?.();
            onSignOut?.();
          }}
          className="group flex w-full items-center gap-3 h-11 px-3.5 rounded-2xl text-button text-t-secondary hover:bg-[#DC2626]/10 hover:text-[#DC2626] cursor-pointer"
        >
          <HugeIcon icon={Logout03Icon} size={18} tone="inherit" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return portalRoot ? createPortal(content, portalRoot) : content;
}

export default ProfileMenu;
