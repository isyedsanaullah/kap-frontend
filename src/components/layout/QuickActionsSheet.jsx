import { BottomSheet } from '../ui/BottomSheet';
import { IconBadge } from '../icons/HugeIcon';

/**
 * QuickActionsSheet — Android-style 3-column shortcut launcher opened by center FAB
 */
export function QuickActionsSheet({ open = false, onClose, actions = [], onNavigate }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Quick Shortcuts" subtitle="Jump straight to common tasks">
      <div className="grid grid-cols-3 gap-3 pb-2">
        {actions.map((item) => (
          <button
            key={item.to}
            type="button"
            onClick={() => {
              onClose?.();
              onNavigate?.(item.to);
            }}
            className="relative flex flex-col items-center justify-center gap-2.5 p-3.5 min-h-24 rounded-3xl bg-b-surface1 border border-s-subtle hover:border-s-highlight active:scale-95 transition-all cursor-pointer text-center"
          >
            <IconBadge icon={item.icon} variant={item.variant || 'surface'} size={20} />
            <span className="text-caption font-semibold text-t-primary leading-tight">{item.label}</span>
            {item.badge > 0 && (
              <span className="absolute top-2.5 right-2.5 min-w-5 h-5 px-1.5 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {item.badge > 99 ? '99+' : item.badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

export default QuickActionsSheet;
