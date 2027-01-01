import {
  Add01Icon,
  AlertDiamondIcon,
  ChartHistogramIcon,
  ChartLineData01Icon,
  Clock01Icon,
  CloudUploadIcon,
  DashboardSquare01Icon,
  Download04Icon,
  Invoice01Icon,
  MoneyReceive01Icon,
  PackageIcon,
  UserGroupIcon,
  UserMultipleIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';

export const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/search': 'Search',
  '/products': 'Products',
  '/customers': 'Customers',
  '/sales': 'Sales',
  '/analytics': 'Analytics',
  '/analytics/profit': 'Profit Analytics',
  '/employees': 'Employees',
  '/payment-history': 'Payment History',
  '/due-reminders': 'Due Reminders',
  '/export-reports': 'Export Reports',
  '/notifications': 'Notifications',
  '/profile': 'Profile',
  '/stock': 'Stock Alerts',
  '/drafts': 'Offline Drafts',
  '/settings': 'Settings & Devices',
  '/setting': 'Settings & Devices',
};

export function getPageTitle(pathname = '') {
  if (pathname.includes('/sales/') && pathname.includes('/edit')) return 'Edit Sale';
  if (pathname.includes('/sales/new')) return 'Create Sale';
  if (pathname.includes('/sales/')) return 'Sale Detail';
  if (pathname.includes('/products/new')) return 'Add Product';
  if (pathname.includes('/products/') && pathname.includes('/edit')) return 'Edit Product';
  if (pathname.includes('/products/')) return 'Product Detail';
  if (pathname.includes('/customers/') && pathname.includes('/edit')) return 'Edit Customer';
  if (pathname.includes('/customers/')) return 'Customer Detail';
  if (pathname.includes('/payment-history/') || pathname.includes('/payments/')) return 'Payment Detail';
  return PAGE_TITLES[pathname] || 'Dashboard';
}

export function shouldHideBottomBar(pathname = '') {
  return (
    pathname === '/sales/new' ||
    pathname === '/products/new' ||
    /^\/sales\/[^/]+\/edit$/.test(pathname) ||
    /^\/products\/[^/]+\/edit$/.test(pathname)
  );
}

/**
 * Sidebar navigation items.
 * Profile, Settings, and Notifications live exclusively in the Header / MobileBottomBar.
 */
export function getNavItems(role = 'employee', pendingCount = 0) {
  const isAdmin = role === 'admin';
  const draftBadge = pendingCount > 0 ? pendingCount : undefined;

  if (isAdmin) {
    return [
      { id: 'dashboard', to: '/dashboard', icon: DashboardSquare01Icon, label: 'Dashboard' },
      {
        id: 'inventory',
        label: 'Inventory',
        icon: PackageIcon,
        children: [
          { to: '/products', label: 'Products' },
          { to: '/stock', label: 'Stock Alerts' },
          { to: '/products/new', label: 'Add Product' },
        ],
      },
      {
        id: 'sales',
        label: 'Sales',
        icon: Invoice01Icon,
        children: [
          { to: '/sales', label: 'All Sales' },
          { to: '/sales/new', label: 'Create Sale' },
          { to: '/due-reminders', label: 'Due Reminders' },
        ],
      },
      { id: 'customers', to: '/customers', icon: UserGroupIcon, label: 'Customers' },
      { id: 'payments', to: '/payment-history', icon: Wallet01Icon, label: 'Payments' },
      {
        id: 'insights',
        label: 'Insights',
        icon: ChartHistogramIcon,
        children: [
          { to: '/analytics', label: 'Analytics' },
          { to: '/analytics/profit', label: 'Profit Analytics' },
          { to: '/export-reports', label: 'Export Reports' },
        ],
      },
      { id: 'employees', to: '/employees', icon: UserMultipleIcon, label: 'Employees' },
      { id: 'drafts', to: '/drafts', icon: CloudUploadIcon, label: 'Offline Drafts', badge: draftBadge },
    ];
  }

  return [
    {
      id: 'inventory',
      label: 'Inventory',
      icon: PackageIcon,
      children: [
        { to: '/products', label: 'Products' },
        { to: '/stock', label: 'Stock Alerts' },
      ],
    },
    {
      id: 'sales',
      label: 'Sales',
      icon: Invoice01Icon,
      children: [
        { to: '/sales', label: 'All Sales' },
        { to: '/due-reminders', label: 'Due Reminders' },
      ],
    },
    { id: 'customers', to: '/customers', icon: UserGroupIcon, label: 'Customers' },
    { id: 'payments', to: '/payment-history', icon: Wallet01Icon, label: 'Payments' },
    { id: 'drafts', to: '/drafts', icon: CloudUploadIcon, label: 'Offline Drafts', badge: draftBadge },
  ];
}

export function getMoreRoutes(role = 'employee', pendingCount = 0) {
  const isAdmin = role === 'admin';
  if (isAdmin) {
    return [
      { to: '/products', label: 'Products', icon: PackageIcon },
      { to: '/sales', label: 'All Sales', icon: Invoice01Icon },
      { to: '/customers', label: 'Customers', icon: UserGroupIcon },
      { to: '/payment-history', label: 'Payments', icon: Wallet01Icon },
      { to: '/stock', label: 'Stock Alerts', icon: AlertDiamondIcon },
      { to: '/due-reminders', label: 'Due Reminders', icon: Clock01Icon },
      { to: '/products/new', label: 'Add Product', icon: Add01Icon },
      { to: '/payment-history?receive=1', label: 'Receive Payment', icon: MoneyReceive01Icon },
      { to: '/analytics', label: 'Analytics', icon: ChartHistogramIcon },
      { to: '/analytics/profit', label: 'Profit', icon: ChartLineData01Icon },
      { to: '/export-reports', label: 'Reports', icon: Download04Icon },
      { to: '/employees', label: 'Employees', icon: UserMultipleIcon },
      { to: '/drafts', label: 'Drafts', icon: CloudUploadIcon, badge: pendingCount },
    ];
  }
  return [
    { to: '/sales', label: 'All Sales', icon: Invoice01Icon },
    { to: '/customers', label: 'Customers', icon: UserGroupIcon },
    { to: '/payment-history', label: 'Payments', icon: Wallet01Icon },
    { to: '/stock', label: 'Stock Alerts', icon: AlertDiamondIcon },
    { to: '/due-reminders', label: 'Due Reminders', icon: Clock01Icon },
    { to: '/products/new', label: 'Add Product', icon: Add01Icon },
    { to: '/payment-history?receive=1', label: 'Receive Payment', icon: MoneyReceive01Icon },
    { to: '/drafts', label: 'Drafts', icon: CloudUploadIcon, badge: pendingCount },
  ];
}

export function getSearchRoutes(role = 'employee') {
  const isAdmin = role === 'admin';
  const list = [
    ...(isAdmin ? [{ to: '/dashboard', label: 'Dashboard' }] : []),
    { to: '/products', label: 'Products Catalog' },
    { to: '/products/new', label: 'Add New Product' },
    { to: '/stock', label: 'Stock Alerts' },
    { to: '/customers', label: 'Customers Directory' },
    { to: '/customers?add=1', label: 'Add New Customer' },
    { to: '/sales', label: 'All Sales' },
    { to: '/sales/new', label: 'Create New Sale' },
    { to: '/payment-history', label: 'Payment History' },
    { to: '/payment-history?receive=1', label: 'Receive Payment' },
    { to: '/due-reminders', label: 'Due Reminders' },
    ...(isAdmin
      ? [
          { to: '/analytics', label: 'Analytics' },
          { to: '/analytics/profit', label: 'Profit Analytics' },
          { to: '/export-reports', label: 'Export Reports' },
          { to: '/employees', label: 'Employees' },
          { to: '/profile', label: 'Profile & Company' },
        ]
      : []),
    { to: '/notifications', label: 'Notifications' },
    { to: '/drafts', label: 'Offline Drafts' },
    { to: '/settings', label: 'Settings & Devices' },
  ];
  return list;
}
