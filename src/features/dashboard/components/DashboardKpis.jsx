import {
  AlertDiamondIcon,
  ChartHistogramIcon,
  Invoice01Icon,
  MoneyReceive01Icon,
  PackageIcon,
  ShoppingCart01Icon,
  UserGroupIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import { StatStrip } from '../../../components/shared/StatStrip';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Pure JSX KPI strips replacing the legacy StatCardsCarousel.
 */
export default function DashboardKpis({ stats = {}, profitMargin = 0, onNavigate }) {
  const financialItems = [
    {
      label: 'Total Sales Value',
      value: `PKR ${fmt(stats.totalSalesValue)}`,
      subtitle: 'Accumulated volume in period',
      icon: MoneyReceive01Icon,
      tone: 'brand',
      onClick: () => onNavigate('/sales'),
    },
    {
      label: 'Net Profit',
      value: `PKR ${fmt(stats.netProfit)}`,
      subtitle: 'Operating margin after cost',
      icon: Wallet01Icon,
      tone: 'success',
      onClick: () => onNavigate('/analytics/profit'),
    },
    {
      label: 'Total Due',
      value: `PKR ${fmt(stats.totalDue)}`,
      subtitle: 'Receivables awaiting collection',
      icon: AlertDiamondIcon,
      tone: (stats.totalDue || 0) > 0 ? 'warning' : 'success',
      onClick: () => onNavigate('/due-reminders'),
    },
    {
      label: 'Profit Margin',
      value: `${profitMargin}%`,
      subtitle: 'Net profit over gross sales',
      icon: ChartHistogramIcon,
      tone: 'brand',
      onClick: () => onNavigate('/analytics/profit'),
    },
  ];

  const operationalItems = [
    {
      label: 'Total Sales Count',
      value: fmt(stats.totalSalesCount || 0),
      subtitle: 'Invoices in selected range',
      icon: Invoice01Icon,
      tone: 'brand',
      onClick: () => onNavigate('/sales'),
    },
    {
      label: 'Inventory Value',
      value: `PKR ${fmt(stats.inventoryValue)}`,
      subtitle: 'Stock on-hand asset worth',
      icon: ShoppingCart01Icon,
      tone: 'success',
      onClick: () => onNavigate('/stock'),
    },
    {
      label: 'Catalog Products',
      value: fmt(stats.totalProducts || 0),
      subtitle: 'Active SKUs in inventory',
      icon: PackageIcon,
      tone: 'default',
      onClick: () => onNavigate('/products'),
    },
    {
      label: 'Registered Customers',
      value: fmt(stats.totalCustomers || 0),
      subtitle: 'Active client accounts',
      icon: UserGroupIcon,
      tone: 'brand',
      onClick: () => onNavigate('/customers'),
    },
  ];

  return (
    <div className="space-y-4">
      <StatStrip items={financialItems} />
      <StatStrip items={operationalItems} />
    </div>
  );
}
