// pages/Dashboard.jsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../api/service';
import ContentArea from '../components/layout/ContentArea';
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton';
import DashboardRangePicker from '../features/dashboard/components/DashboardRangePicker';
import DashboardKpis from '../features/dashboard/components/DashboardKpis';
import InventoryStatusCard from '../features/dashboard/components/InventoryStatusCard';
import OverdueCustomersCard from '../features/dashboard/components/OverdueCustomersCard';
import RecentSalesCard from '../features/dashboard/components/RecentSalesCard';
import SalesTrendChart from '../features/dashboard/components/SalesTrendChart';
import RecentActivityCard from '../features/dashboard/components/RecentActivityCard';

const RANGES = [
  { value: 'hour', label: 'Last Hour' },
  { value: 'day', label: 'Last 24 Hrs' },
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
  { value: 'quarter', label: 'Last 90 Days' },
];

const ACTIVITY_CATEGORIES = [
  { key: 'ALL', label: 'All Activity' },
  { key: 'SALE', label: 'Sales' },
  { key: 'PAYMENT', label: 'Payments' },
  { key: 'STOCK', label: 'Stock Additions' },
  { key: 'PRODUCT', label: 'Products' },
  { key: 'CUSTOMER', label: 'Customers' },
  { key: 'EMPLOYEE', label: 'Employees' },
  { key: 'LOGIN', label: 'User Logins' },
];

const ALLOWED_ACTIVITY_CATEGORIES = [
  'LOGIN',
  'SALE',
  'PAYMENT',
  'STOCK',
  'PRODUCT',
  'CUSTOMER',
  'EMPLOYEE',
  'PROFILE',
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [range, setRange] = useState('week');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stats, setStats] = useState({});
  const [customers, setCustomers] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [activity, setActivity] = useState([]);
  const [stockData, setStockData] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, custsRes, analyticsRes, activityRes, stockRes] = await Promise.all([
        service.getDashboardStats({ period: range }).catch((err) => {
          console.error('Stats error:', err);
          return {};
        }),
        service.getCustomers().catch((err) => {
          console.error('Customers error:', err);
          return { customers: [] };
        }),
        service.getSalesAnalytics({ period: range }).catch((err) => {
          console.error('Analytics error:', err);
          return [];
        }),
        service.getRecentActivity().catch((err) => {
          console.warn('Activity error:', err);
          return { activities: [] };
        }),
        service.getStockSummary().catch((err) => {
          console.warn('Stock summary error:', err);
          return {};
        }),
      ]);
      setStats(statsRes || {});
      setCustomers(Array.isArray(custsRes?.customers) ? custsRes.customers : []);
      setAnalytics(Array.isArray(analyticsRes) ? analyticsRes : []);
      setActivity(activityRes?.activities || []);
      setStockData(stockRes || {});
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const profitMargin = stats.profitMargin ?? 0;
  const recentSales = Array.isArray(stats.recentSales) ? stats.recentSales : [];
  const chartData = useMemo(
    () =>
      analytics.map((row) => ({
        period: row._id,
        Sales: row.totalSales || 0,
        Paid: row.totalPaid || 0,
        Due: row.totalDue || 0,
      })),
    [analytics]
  );

  const topOverdue = useMemo(() => {
    if (Array.isArray(stats.topOverdueCustomers) && stats.topOverdueCustomers.length > 0) {
      return stats.topOverdueCustomers.slice(0, 10);
    }
    return customers
      .filter((c) => (c.dueRemainings || 0) > 0)
      .sort((a, b) => (b.dueRemainings || 0) - (a.dueRemainings || 0))
      .slice(0, 10);
  }, [stats.topOverdueCustomers, customers]);

  const totalOverdueAmount = stats.allTimeTotalDue ?? stats.totalDue ?? 0;
  const overdueCount =
    stats.totalOverdueCustomersCount ?? customers.filter((c) => (c.dueRemainings || 0) > 0).length;

  const maxDue = useMemo(() => {
    if (!topOverdue.length) return 1;
    return Math.max(...topOverdue.map((c) => Number(c.dueRemainings) || 0), 1);
  }, [topOverdue]);

  const filteredActivity = useMemo(() => {
    const allowed = activity.filter((item) =>
      ALLOWED_ACTIVITY_CATEGORIES.includes((item.category || '').toUpperCase())
    );
    if (selectedCategory === 'ALL') return allowed;
    return allowed.filter((item) => (item.category || '').toUpperCase() === selectedCategory);
  }, [activity, selectedCategory]);

  if (loading) return <DashboardSkeleton />;

  const activeRangeLabel = RANGES.find((r) => r.value === range)?.label || '';

  return (
    <ContentArea maxWidthClass="max-w-7xl mx-auto">
      <DashboardRangePicker
        ranges={RANGES}
        range={range}
        onChangeRange={setRange}
        onRefresh={fetchAll}
        refreshing={loading}
      />

      <DashboardKpis stats={stats} profitMargin={profitMargin} onNavigate={navigate} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <InventoryStatusCard data={stockData} onNavigate={navigate} />
        <OverdueCustomersCard
          topOverdue={topOverdue}
          totalOverdueAmount={totalOverdueAmount}
          overdueCount={overdueCount}
          maxDue={maxDue}
          onNavigate={navigate}
        />
      </div>

      <RecentSalesCard recentSales={recentSales} onNavigate={navigate} />

      <SalesTrendChart chartData={chartData} rangeLabel={activeRangeLabel} />

      <RecentActivityCard
        categories={ACTIVITY_CATEGORIES}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        filteredActivity={filteredActivity}
        onNavigate={navigate}
      />
    </ContentArea>
  );
}
