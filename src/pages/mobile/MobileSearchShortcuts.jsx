import { Invoice01Icon, PackageIcon, UserGroupIcon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';

/**
 * 3-button quick directory bar on Phone Search page:
 * Customers (left), Sales (middle), Products (right).
 */
export default function MobileSearchShortcuts({ onCustomers, onSales, onProducts }) {
  const items = [
    { key: 'customers', label: 'Customers', icon: UserGroupIcon, onClick: onCustomers },
    { key: 'sales', label: 'Sales', icon: Invoice01Icon, onClick: onSales },
    { key: 'products', label: 'Products', icon: PackageIcon, onClick: onProducts },
  ];

  return (
    <div className="grid grid-cols-3 gap-2.5" aria-label="Quick browse sections">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            item.onClick?.();
          }}
          className="flex flex-col items-center justify-center gap-1.5 min-h-[68px] px-2 py-2.5 rounded-2xl bg-b-surface2 border border-s-subtle text-t-primary shadow-widget active:scale-[0.98] transition-transform cursor-pointer"
        >
          <HugeIcon icon={item.icon} size={20} />
          <span className="text-[13px] font-bold leading-none truncate max-w-full">
            {item.label}
          </span>
        </button>
      ))}
    </div>
  );
}
