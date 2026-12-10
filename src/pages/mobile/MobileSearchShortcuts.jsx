import { Invoice01Icon, PackageIcon, UserGroupIcon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';

/**
 * 3-button quick directory bar on Phone Search page:
 * Customers (left), Sales (middle), Products (right).
 */
export default function MobileSearchShortcuts({ onCustomers, onSales, onProducts }) {
  const items = [
    { label: 'Customers', icon: UserGroupIcon, color: '#3649a8', onClick: onCustomers },
    { label: 'Sales', icon: Invoice01Icon, color: '#0f6b4f', onClick: onSales },
    { label: 'Products', icon: PackageIcon, color: '#a9581a', onClick: onProducts },
  ];

  return (
    <nav className="grid grid-cols-3 gap-3 pb-1" aria-label="Quick browse sections">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            item.onClick?.();
          }}
          style={{ '--c': item.color }}
          className="kshort bg-b-surface2 text-t-primary cursor-pointer"
        >
          <span className="kshort-icon">
            <HugeIcon icon={item.icon} size={21} tone="inherit" />
          </span>
          <span className="text-[13px] font-bold leading-none truncate max-w-full">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
