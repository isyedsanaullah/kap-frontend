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
  Notification03Icon,
  PackageIcon,
  Settings01Icon,
  UserGroupIcon,
  UserIcon,
  UserMultipleIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';

export const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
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
  if (pathname.includes('/sales/new')) return 'New Sale';
  if (pathname.includes('/sales/')) return 'Sale Detail';
  if (pathname.includes('/products/new')) return 'Add Product';
  if (pathname.includes('/products/') && pathname.includes('/edit')) return 'Edit Product';
  if (pathname.includes('/products/')) return 'Product Detail';
  if (pathname.includes('/customers/') && pathname.includes('/edit')) return 'Edit Customer';
  if (pathname.includes('/customers/')) return 'Customer Detail';
  if (pathname.includes('/payment-history/') || pathname.includes('/payments/')) return 'Payment Detail';
  return PAGE_TITLES[pathname] || 'KAP';
}

export function shouldHideBottomBar(pathname = '') {
  return (
    pathname === '/sales/new' ||
    pathname === '/products/new' ||
    /^\/sales\/[^/]+\/edit$/.test(pathname) ||
    /^\/products\/[^/]+\/edit$/.test(pathname)
  );
}

export function getNavItems(role = 'employee', pendingCount = 0, unreadCount = 0) {
  const isAdmin = role === 'admin';
  const draftBadge = pendingCount > 0 ? pendingCount : undefined;
  const notifBadge = unreadCount > 0 ? unreadCount : undefined;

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
          { to: '/sales/new', label: 'New Sale' },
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
      {
        id: 'team-account',
        label: 'Team & Account',
        icon: Settings01Icon,
        children: [
          { to: '/employees', label: 'Employees' },
          { to: '/notifications', label: 'Notifications', badge: notifBadge },
          { to: '/profile', label: 'Profile' },
          { to: '/settings', label: 'Settings & Devices' },
        ],
      },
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
    {
      id: 'account',
      label: 'Account',
      icon: Settings01Icon,
      children: [
        { to: '/notifications', label: 'Notifications', badge: notifBadge },
        { to: '/settings', label: 'Settings & Devices' },
      ],
    },
    { id: 'drafts', to: '/drafts', icon: CloudUploadIcon, label: 'Offline Drafts', badge: draftBadge },
  ];
}

export function getMobileTabs(role = 'employee') {
  if (role === 'admin') {
    return [
      { to: '/dashboard', label: 'Home', icon: DashboardSquare01Icon },
      { to: '/products', label: 'Products', icon: PackageIcon },
      { to: '/sales', label: 'Sales', icon: Invoice01Icon },
    ];
  }
  return [
    { to: '/products', label: 'Products', icon: PackageIcon },
    { to: '/customers', label: 'Customers', icon: UserGroupIcon },
    { to: '/sales', label: 'Sales', icon: Invoice01Icon },
  ];
}

export function getQuickActions(role = 'employee', pendingCount = 0) {
  const isAdmin = role === 'admin';
  const actions = [
    { to: '/sales/new', label: 'New Sale', icon: Invoice01Icon, variant: 'accent' },
    { to: '/products/new', label: 'Add Product', icon: Add01Icon, variant: 'surface' },
    { to: '/payment-history?receive=1', label: 'Receive Payment', icon: MoneyReceive01Icon, variant: 'success' },
    { to: '/customers?add=1', label: 'Add Customer', icon: UserGroupIcon, variant: 'surface' },
    { to: '/stock', label: 'Add Stock', icon: AlertDiamondIcon, variant: 'warning' },
    { to: '/due-reminders', label: 'Due Reminders', icon: Clock01Icon, variant: 'warning' },
    ...(isAdmin ? [{ to: '/export-reports', label: 'Export Reports', icon: Download04Icon, variant: 'surface' }] : []),
    { to: '/drafts', label: 'Offline Drafts', icon: CloudUploadIcon, variant: 'surface', badge: pendingCount > 0 ? pendingCount : 0 },
  ];
  return actions;
}

export function getMoreRoutes(role = 'employee', pendingCount = 0, unreadCount = 0) {
  const isAdmin = role === 'admin';
  if (isAdmin) {
    return [
      { to: '/customers', label: 'Customers', icon: UserGroupIcon },
      { to: '/payment-history', label: 'Payments', icon: Wallet01Icon },
      { to: '/stock', label: 'Stock Alerts', icon: AlertDiamondIcon },
      { to: '/due-reminders', label: 'Due Reminders', icon: Clock01Icon },
      { to: '/analytics', label: 'Analytics', icon: ChartHistogramIcon },
      { to: '/analytics/profit', label: 'Profit', icon: ChartLineData01Icon },
      { to: '/export-reports', label: 'Reports', icon: Download04Icon },
      { to: '/employees', label: 'Employees', icon: UserMultipleIcon },
      { to: '/notifications', label: 'Alerts', icon: Notification03Icon, badge: unreadCount },
      { to: '/profile', label: 'Profile', icon: UserIcon },
      { to: '/drafts', label: 'Drafts', icon: CloudUploadIcon, badge: pendingCount },
      { to: '/settings', label: 'Settings', icon: Settings01Icon },
    ];
  }
  return [
    { to: '/payment-history', label: 'Payments', icon: Wallet01Icon },
    { to: '/stock', label: 'Stock Alerts', icon: AlertDiamondIcon },
    { to: '/due-reminders', label: 'Due Reminders', icon: Clock01Icon },
    { to: '/notifications', label: 'Alerts', icon: Notification03Icon, badge: unreadCount },
    { to: '/drafts', label: 'Drafts', icon: CloudUploadIcon, badge: pendingCount },
    { to: '/settings', label: 'Settings', icon: Settings01Icon },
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
