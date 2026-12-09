import { Logout03Icon, Moon02Icon, Settings01Icon, Sun03Icon } from '@hugeicons/core-free-icons';
import { BottomSheet } from '../ui/BottomSheet';
import { HugeIcon, IconBadge } from '../icons/HugeIcon';
import { Label } from '../ui/Label';
import { useTheme } from '../../providers/themeContext';

/**
 * MobileMoreSheet — Android App Drawer Sheet with profile strip, full route grid, theme switch, and Sign Out
 */
export function MobileMoreSheet({
  open = false,
  onClose,
  user,
  routes = [],
  isOnline = true,
  pendingCount = 0,
  onNavigate,
  onSignOut,
}) {
  const { theme, setTheme } = useTheme();

  const initials = user?.name
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'U';

  return (
    <BottomSheet open={open} onClose={onClose} title="All Menu">
      <div className="space-y-5 pb-2">
        {/* Account Strip */}
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-3xl bg-b-surface1 border border-s-subtle">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex items-center justify-center size-11 rounded-full font-bold text-sub-title-2 shrink-0"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sub-title-2 font-bold text-t-primary truncate">{user?.name || 'User'}</p>
              <p className="text-caption text-t-secondary capitalize truncate">{user?.role || 'staff'}</p>
            </div>
          </div>
          <Label variant={isOnline ? 'green' : 'red'}>
            {isOnline ? 'Online' : `Offline${pendingCount > 0 ? ` (${pendingCount})` : ''}`}
          </Label>
        </div>

        {/* Remaining Routes Grid */}
        <div className="grid grid-cols-4 max-sm:grid-cols-3 gap-2.5">
          {routes.map((item) => (
            <button
              key={item.to}
              type="button"
              onClick={() => {
                onClose?.();
                onNavigate?.(item.to);
              }}
              className="relative flex flex-col items-center justify-center gap-2 p-3 min-h-22 rounded-3xl bg-b-surface1 border border-s-subtle active:scale-95 transition-all cursor-pointer text-center"
            >
              <IconBadge icon={item.icon} size={18} />
              <span className="text-[11px] font-semibold text-t-primary leading-tight line-clamp-2">{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-2 right-2 min-w-4 h-4 px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Appearance + Settings + Sign Out */}
        <div className="space-y-2 pt-2 border-t border-s-subtle">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-b-surface1 border border-s-subtle">
            <span className="text-button text-t-primary">Theme</span>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-b-surface2 border border-s-subtle">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-caption font-semibold cursor-pointer ${
                  theme === 'light' ? 'bg-b-pop text-t-primary shadow-widget' : 'text-t-secondary'
                }`}
              >
                <HugeIcon icon={Sun03Icon} size={14} tone="inherit" /> Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-caption font-semibold cursor-pointer ${
                  theme === 'dark' ? 'bg-b-pop text-t-primary shadow-widget' : 'text-t-secondary'
                }`}
              >
                <HugeIcon icon={Moon02Icon} size={14} tone="inherit" /> Dark
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onNavigate?.('/settings');
              }}
              className="flex items-center justify-center gap-2 h-12 rounded-3xl bg-b-surface1 border border-s-subtle text-button text-t-primary cursor-pointer"
            >
              <HugeIcon icon={Settings01Icon} size={18} />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onSignOut?.();
              }}
              className="flex items-center justify-center gap-2 h-12 rounded-3xl bg-[#DC2626]/10 border border-[#DC2626]/25 text-button text-[#B91C1C] dark:text-[#F87171] cursor-pointer"
            >
              <HugeIcon icon={Logout03Icon} size={18} tone="inherit" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}

export default MobileMoreSheet;
