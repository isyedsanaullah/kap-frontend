import { createPortal } from 'react-dom';
import {
  Logout03Icon,
  Moon02Icon,
  Settings01Icon,
  Sun03Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { getAppPortalRoot, useTheme } from '../../providers/themeContext';

/**
 * Portaled User Profile Popover Menu
 */
export function ProfileMenu({ open = false, onClose, user, isAdmin, onNavigate, onSignOut }) {
  const { theme, setTheme } = useTheme();
  if (!open) return null;
  const portalRoot = getAppPortalRoot();

  const content = (
    <div className="fixed inset-0 z-[105]" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        role="menu"
        className="fixed top-20 right-6 max-md:right-3 z-[106] w-72 max-w-[calc(100vw-1.5rem)] p-3 rounded-4xl bg-b-surface2 border border-s-subtle shadow-dropdown animate-slide-up"
      >
        <div className="p-3 mb-2 rounded-3xl bg-b-surface1 border border-s-subtle">
          <p className="truncate text-sub-title-1 text-t-primary">{user?.name || 'User'}</p>
          <p className="truncate text-caption text-t-secondary">{user?.email || ''}</p>
          <span className="mt-2 inline-flex label label-blue !h-6 !text-[11px] capitalize">{user?.role || 'staff'}</span>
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
