import {
  Add01Icon,
  ArrowRight01Icon,
  DashboardSquare01Icon,
  Logout03Icon,
  MoneyReceive01Icon,
  Notification03Icon,
  PackageIcon,
  Settings01Icon,
  ShoppingCart01Icon,
  UserGroupIcon,
  UserMultipleIcon,
} from '@hugeicons/core-free-icons';
import { Button, Card, Label, Select } from '../../../components/ui';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';
import { EmptyState } from '../../../components/shared/EmptyState';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

const getCategoryMeta = (category) => {
  switch (category) {
    case 'LOGIN':
      return { label: 'Login', variant: 'blue', icon: Logout03Icon, tone: 'brand' };
    case 'SALE':
      return { label: 'Sale', variant: 'green', icon: ShoppingCart01Icon, tone: 'success' };
    case 'PAYMENT':
      return { label: 'Payment', variant: 'green', icon: MoneyReceive01Icon, tone: 'success' };
    case 'STOCK':
      return { label: 'Stock Addition', variant: 'blue', icon: Add01Icon, tone: 'brand' };
    case 'PRODUCT':
      return { label: 'Product', variant: 'blue', icon: PackageIcon, tone: 'brand' };
    case 'CUSTOMER':
      return { label: 'Customer', variant: 'yellow', icon: UserGroupIcon, tone: 'warning' };
    case 'EMPLOYEE':
      return { label: 'Employee', variant: 'gray', icon: UserMultipleIcon, tone: 'default' };
    case 'PROFILE':
      return { label: 'Profile', variant: 'gray', icon: Settings01Icon, tone: 'default' };
    default:
      return { label: 'General', variant: 'gray', icon: Add01Icon, tone: 'muted' };
  }
};

/**
 * Pure JSX Recent System Activity audit feed.
 */
export default function RecentActivityCard({
  categories = [],
  selectedCategory,
  onSelectCategory,
  filteredActivity = [],
  onNavigate,
}) {
  return (
    <Card
      title="Recent System Activity"
      subtitle="Audit log of logins, transactions, payments, and stock updates"
      icon={DashboardSquare01Icon}
      headContent={
        <div className="flex items-center gap-2">
          <Label variant="blue">{filteredActivity.length} Events</Label>
          <Button
            variant="stroke"
            size="xs"
            iconRight={ArrowRight01Icon}
            onClick={() => onNavigate('/notifications')}
          >
            All Notifications
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="sm:hidden">
          <Select
            aria-label="Filter activity category"
            value={selectedCategory}
            onChange={(val) => onSelectCategory(val)}
            options={categories.map((cat) => ({ value: cat.key, label: cat.label }))}
          />
        </div>

        <div className="hidden sm:block">
          <SegmentedControl
            value={selectedCategory}
            onChange={onSelectCategory}
            items={categories.map((cat) => ({ id: cat.key, label: cat.label }))}
            className="w-full"
          />
        </div>

        {filteredActivity.length === 0 ? (
          <EmptyState
            icon={Notification03Icon}
            title="No activity recorded for this filter"
            description="Actions taken across sales, products, logins, and inventory will appear here."
          />
        ) : (
          <div className="max-h-[460px] overflow-y-auto custom-scroll pr-1 divide-y divide-s-subtle border border-s-subtle rounded-2xl bg-b-surface1">
            {filteredActivity.map((item, idx) => {
              const meta = getCategoryMeta((item.category || '').toUpperCase());
              const userInitial = item.user?.name ? item.user.name[0].toUpperCase() : 'U';

              return (
                <div
                  key={item.id || item._id || idx}
                  onClick={() => item.link && onNavigate(item.link)}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-b-highlight/60 transition-colors ${
                    item.link ? 'cursor-pointer group' : ''
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex items-center justify-center size-10 rounded-2xl bg-b-surface2 border border-s-subtle shrink-0">
                      <HugeIcon icon={meta.icon} size={18} tone={meta.tone} />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Label variant={meta.variant}>{meta.label}</Label>
                        <h4 className="text-sub-title-2 font-bold text-t-primary group-hover:text-primary-01 transition-colors truncate">
                          {item.title}
                        </h4>
                      </div>

                      <p className="text-caption text-t-secondary line-clamp-2">{item.description}</p>

                      {item.user && (
                        <div className="inline-flex items-center gap-1.5 text-caption text-t-tertiary">
                          <span className="size-4 rounded-full bg-b-depth2 text-[10px] font-bold text-t-primary flex items-center justify-center">
                            {userInitial}
                          </span>
                          <span>{item.user.name}</span>
                          {item.user.role && (
                            <span className="text-[10px] uppercase font-semibold">({item.user.role})</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-s-subtle">
                    <span className="text-caption font-semibold text-t-primary" title={fmtDateTime(item.createdAt)}>
                      {fmtDateTime(item.createdAt)}
                    </span>
                    <span className="text-[11px] text-t-tertiary">{fmtDate(item.createdAt)}</span>
                    {item.link && (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-primary-01 mt-0.5">
                        View
                        <HugeIcon icon={ArrowRight01Icon} size={12} tone="inherit" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
