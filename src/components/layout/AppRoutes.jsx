import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { BrandPulseLoader } from '../shared/Loaders';
import { EmptyState } from '../shared/EmptyState';
import { Card } from '../ui/Card';

const Dashboard = lazy(() => import('../../pages/Dashboard'));
const MobileHome = lazy(() => import('../../pages/mobile/MobileHome'));
const MobileSearchPage = lazy(() => import('../../pages/mobile/MobileSearchPage'));
const MobileNotificationsPage = lazy(() => import('../../pages/mobile/MobileNotificationsPage'));
const MobileCreateSalePage = lazy(() => import('../../pages/mobile/MobileCreateSalePage'));
const MobileProfilePage = lazy(() => import('../../pages/mobile/MobileProfilePage'));
const MobileSettingsPage = lazy(() => import('../../pages/mobile/MobileSettingsPage'));
const MobileDraftsPage = lazy(() => import('../../pages/mobile/MobileDraftsPage'));
const MobileSaleDetailPage = lazy(() => import('../../pages/mobile/MobileSaleDetailPage'));
const MobileProductDetailPage = lazy(() => import('../../pages/mobile/MobileProductDetailPage'));
const MobileCustomerDetailPage = lazy(() => import('../../pages/mobile/MobileCustomerDetailPage'));
const MobileSalesPage = lazy(() => import('../../pages/mobile/MobileSalesPage'));
const MobileCustomersPage = lazy(() => import('../../pages/mobile/MobileCustomersPage'));
const MobileProductsPage = lazy(() => import('../../pages/mobile/MobileProductsPage'));
const MobileStockPage = lazy(() => import('../../pages/mobile/MobileStockPage'));
const MobilePaymentsPage = lazy(() => import('../../pages/mobile/MobilePaymentsPage'));
const MobileExportPage = lazy(() => import('../../pages/mobile/MobileExportPage'));
const Products = lazy(() => import('../../pages/products/Products'));
const ProductNew = lazy(() => import('../../pages/products/ProductNew'));
const ProductDetail = lazy(() => import('../../pages/products/ProductDetail'));
const ProductEdit = lazy(() => import('../../pages/products/ProductEdit'));
const Customers = lazy(() => import('../../pages/customers/Customers'));
const CustomerDetail = lazy(() => import('../../pages/customers/CustomerDetail'));
const CustomerEdit = lazy(() => import('../../pages/customers/CustomerEdit'));
const Sales = lazy(() => import('../../pages/sales/Sales'));
const SaleDetail = lazy(() => import('../../pages/sales/SaleDetail'));
const SaleEdit = lazy(() => import('../../pages/sales/SaleEdit'));
const Analytics = lazy(() => import('../../pages/analytics/Analytics'));
const ProfitAnalytics = lazy(() => import('../../pages/analytics/ProfitAnalytics'));
const Employees = lazy(() => import('../../pages/Employees'));
const PaymentHistory = lazy(() => import('../../pages/payments/PaymentHistory'));
const PaymentDetail = lazy(() => import('../../pages/payments/PaymentDetail'));
const DueReminders = lazy(() => import('../../pages/DueReminders'));
const ExportReports = lazy(() => import('../../pages/ExportReports'));
const Profile = lazy(() => import('../../pages/Profile'));
const Notifications = lazy(() => import('../../pages/Notifications'));
const Stock = lazy(() => import('../../pages/stock/Stock'));
const Drafts = lazy(() => import('../../pages/Drafts'));
const Setting = lazy(() => import('../../pages/Setting'));

function NotFoundView({ homePath = '/dashboard' }) {
  const navigate = useNavigate();
  return (
    <Card>
      <EmptyState
        title="Page not found"
        description="The page you are looking for does not exist or has been moved."
        actionLabel="Go to Home"
        onAction={() => navigate(homePath, { replace: true })}
      />
    </Card>
  );
}

export default function AppRoutes({ homePath = '/dashboard', isMobile = false, company = null }) {
  const brandLabel =
    company?.shortcut?.trim() ||
    (company?.shopName?.trim()
      ? company.shopName
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 3)
          .toUpperCase()
      : 'POS');

  return (
    <Suspense fallback={<BrandPulseLoader label={brandLabel} />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={isMobile ? <MobileHome /> : <Dashboard />} />
        <Route path="/search" element={<MobileSearchPage />} />

        {/* Products */}
        <Route path="/products" element={isMobile ? <MobileProductsPage /> : <Products />} />
        <Route path="/products/new" element={<ProductNew />} />
        <Route path="/products/:id" element={isMobile ? <MobileProductDetailPage /> : <ProductDetail />} />
        <Route path="/products/:id/edit" element={<ProductEdit />} />

        {/* Customers */}
        <Route path="/customers" element={isMobile ? <MobileCustomersPage /> : <Customers />} />
        <Route path="/customers/:id" element={isMobile ? <MobileCustomerDetailPage /> : <CustomerDetail />} />
        <Route path="/customers/:id/edit" element={<CustomerEdit />} />

        {/* Sales */}
        <Route path="/sales" element={isMobile ? <MobileSalesPage /> : <Sales />} />
        <Route path="/sales/new" element={isMobile ? <MobileCreateSalePage /> : <SaleEdit />} />
        <Route path="/sales/:id" element={isMobile ? <MobileSaleDetailPage /> : <SaleDetail />} />
        <Route path="/sales/:id/edit" element={<SaleEdit />} />

        {/* Analytics */}
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/analytics/profit" element={<ProfitAnalytics />} />

        {/* Others */}
        <Route path="/employees" element={<Employees />} />
        <Route path="/payment-history" element={isMobile ? <MobilePaymentsPage /> : <PaymentHistory />} />
        <Route path="/payment-history/:id" element={<PaymentDetail />} />
        <Route path="/payments/:id" element={<PaymentDetail />} />
        <Route path="/due-reminders" element={<DueReminders />} />
        <Route path="/export-reports" element={isMobile ? <MobileExportPage /> : <ExportReports />} />
        <Route path="/profile" element={isMobile ? <MobileProfilePage /> : <Profile />} />
        <Route path="/notifications" element={isMobile ? <MobileNotificationsPage /> : <Notifications />} />
        <Route path="/stock" element={isMobile ? <MobileStockPage /> : <Stock />} />
        <Route path="/drafts" element={isMobile ? <MobileDraftsPage /> : <Drafts />} />
        <Route path="/settings" element={isMobile ? <MobileSettingsPage /> : <Setting />} />
        <Route path="/setting" element={isMobile ? <MobileSettingsPage /> : <Setting />} />

        <Route path="*" element={<NotFoundView homePath={homePath} />} />
      </Routes>
    </Suspense>
  );
}
