import { Wifi01Icon, WifiDisconnected01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Sidebar Footer — Live online/offline state, pending offline drafts count, and release version badge.
 */
export function SidebarFooter({ compact = false, isOnline = true, pendingCount = 0, version = null, brandLabel = 'Shop' }) {
  if (compact) {
    return (
      <div className="pt-3 mt-3 border-t border-s-subtle flex flex-col items-center gap-2 shrink-0">
        <span
          title={isOnline ? 'Online' : `Offline${pendingCount > 0 ? ` (${pendingCount} pending)` : ''}`}
          className={`relative flex items-center justify-center size-10 rounded-2xl border ${
            isOnline
              ? 'bg-[#289A48]/10 border-[#289A48]/25 text-[#1E7B3A] dark:text-[#3DBE63]'
              : 'bg-[#DC2626]/10 border-[#DC2626]/25 text-[#B91C1C] dark:text-[#F87171]'
          }`}
        >
          <HugeIcon icon={isOnline ? Wifi01Icon : WifiDisconnected01Icon} size={17} tone="inherit" />
          {pendingCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center">
              {pendingCount > 9 ? '9+' : pendingCount}
            </span>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="pt-4 mt-4 border-t border-s-subtle space-y-2.5 shrink-0">
      <div className="flex items-center justify-between gap-2 text-caption">
        <span className="text-t-tertiary font-medium">© {new Date().getFullYear()} {brandLabel}</span>
        {isOnline ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E7B3A] dark:text-[#3DBE63]">
            <span className="size-2 rounded-full bg-[#289A48] dark:bg-[#3DBE63] animate-pulse" />
            Online
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DC2626]/10 border border-[#DC2626]/25 text-[#B91C1C] dark:text-[#F87171] font-semibold">
            <span className="size-1.5 rounded-full bg-current" />
            Offline
            {pendingCount > 0 && <span className="font-mono font-bold">({pendingCount})</span>}
          </span>
        )}
      </div>

      {version && (
        <div
          title={`Release v${version.version || '2.9.0'} (${version.date || 'Latest'})\n${version.subject || ''}`}
          className="flex items-center justify-between gap-2 text-[11px] cursor-default select-none"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg font-mono font-semibold bg-b-surface2 border border-s-subtle text-t-primary whitespace-nowrap shrink-0">
              <span className="size-1.5 rounded-full bg-[#289A48]" />
              v{version.version || '2.9.0'}
            </span>
            {version.subject && <span className="text-t-tertiary truncate">{version.subject}</span>}
          </div>
          {version.date && <span className="text-t-tertiary shrink-0 font-mono">{version.date}</span>}
        </div>
      )}
    </div>
  );
}

export default SidebarFooter;
