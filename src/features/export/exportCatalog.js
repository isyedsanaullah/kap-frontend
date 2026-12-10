const pad = (n) => String(n).padStart(2, '0');

export const toDateKey = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayKey = () => toDateKey(new Date());

export const monthStartKey = () => {
  const now = new Date();
  return toDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
};

export const prettyDate = (key) => {
  if (!key) return 'Select';
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const EXPORT_GROUPS = [
  { id: 'all', label: 'All' },
  { id: 'sales', label: 'Sales & Cash' },
  { id: 'customers', label: 'Customers' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'admin', label: 'Admin' },
];

export const MASTER_PDF_REPORTS = [
  {
    id: 'sales',
    title: 'Sales Report',
    shortTitle: 'Sales',
    group: 'sales',
    color: '#3649a8',
    phone: true,
    excelType: 'sales',
    filters: [
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'month' },
      { key: 'customer', type: 'customer', label: 'Customer', layout: 'full', optional: true },
      {
        key: 'paymentMethod',
        type: 'segmented',
        label: 'Method',
        layout: 'full',
        options: [
          { value: 'all', label: 'All' },
          { value: 'Cash', label: 'Cash' },
          { value: 'Online', label: 'Online' },
        ],
      },
      {
        key: 'status',
        type: 'segmented',
        label: 'Status',
        layout: 'full',
        options: [
          { value: 'all', label: 'All' },
          { value: 'paid', label: 'Paid' },
          { value: 'partial', label: 'Partial' },
          { value: 'unpaid', label: 'Unpaid' },
        ],
      },
    ],
  },
  {
    id: 'payments',
    title: 'Payments Report',
    shortTitle: 'Payments',
    group: 'sales',
    color: '#0f6b4f',
    phone: true,
    excelType: 'payments',
    filters: [
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'month' },
      { key: 'customer', type: 'customer', label: 'Customer', layout: 'full', optional: true },
      {
        key: 'paymentMethod',
        type: 'segmented',
        label: 'Method',
        layout: 'full',
        options: [
          { value: 'all', label: 'All' },
          { value: 'Cash', label: 'Cash' },
          { value: 'Online', label: 'Online' },
        ],
      },
    ],
  },
  {
    id: 'daily-cashbook',
    title: 'Daily Cashbook',
    shortTitle: 'Cashbook',
    group: 'sales',
    color: '#0f6b4f',
    phone: true,
    filters: [
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'today' },
      {
        key: 'paymentMethod',
        type: 'segmented',
        label: 'Method',
        layout: 'full',
        options: [
          { value: 'all', label: 'All' },
          { value: 'Cash', label: 'Cash' },
          { value: 'Online', label: 'Online' },
        ],
      },
    ],
  },
  {
    id: 'customer-sales',
    title: 'Customer Sales',
    shortTitle: 'Cust. Sales',
    group: 'customers',
    color: '#3649a8',
    phone: true,
    filters: [
      { key: 'customer', type: 'customer', label: 'Customer', layout: 'full', required: true },
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'all' },
      { key: 'unpaidOnly', type: 'toggle', label: 'Unpaid only', layout: 'half' },
      { key: 'includeItems', type: 'toggle', label: 'With items', layout: 'half' },
    ],
  },
  {
    id: 'customer-payments',
    title: 'Customer Payments',
    shortTitle: 'Cust. Paid',
    group: 'customers',
    color: '#0f6b4f',
    phone: true,
    filters: [
      { key: 'customer', type: 'customer', label: 'Customer', layout: 'full', required: true },
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'all' },
      {
        key: 'paymentMethod',
        type: 'segmented',
        label: 'Method',
        layout: 'full',
        options: [
          { value: 'all', label: 'All' },
          { value: 'Cash', label: 'Cash' },
          { value: 'Online', label: 'Online' },
        ],
      },
    ],
  },
  {
    id: 'customer-ledger',
    title: 'Customer Ledger',
    shortTitle: 'Ledger',
    group: 'customers',
    color: '#3649a8',
    phone: true,
    filters: [
      { key: 'customer', type: 'customer', label: 'Customer', layout: 'full', required: true },
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'all' },
      { key: 'includeOpening', type: 'toggle', label: 'Opening bal.', layout: 'full', defaultValue: true },
    ],
  },
  {
    id: 'due-balances',
    title: 'Due Balances',
    shortTitle: 'Dues',
    group: 'customers',
    color: '#a9581a',
    phone: true,
    filters: [
      { key: 'minDue', type: 'number', label: 'Min due (PKR)', layout: 'full', placeholder: '1' },
      {
        key: 'overdueDays',
        type: 'segmented',
        label: 'Age',
        layout: 'full',
        options: [
          { value: 'all', label: 'All' },
          { value: '7', label: '7d+' },
          { value: '30', label: '30d+' },
          { value: '60', label: '60d+' },
        ],
      },
      {
        key: 'sortBy',
        type: 'segmented',
        label: 'Sort',
        layout: 'full',
        options: [
          { value: 'due', label: 'High Due' },
          { value: 'oldest', label: 'Oldest' },
          { value: 'name', label: 'Name' },
        ],
      },
    ],
  },
  {
    id: 'reorder-stock',
    title: 'Low Stock / Reorder',
    shortTitle: 'Reorder',
    group: 'inventory',
    color: '#dc2626',
    phone: true,
    filters: [
      { key: 'threshold', type: 'number', label: 'Below stock', layout: 'half', placeholder: '5' },
      { key: 'outOnly', type: 'toggle', label: 'Out only', layout: 'half' },
      { key: 'category', type: 'category', label: 'Category', layout: 'full', optional: true },
    ],
  },
  {
    id: 'stock-movement',
    title: 'Stock Movement',
    shortTitle: 'Stock Log',
    group: 'inventory',
    color: '#3649a8',
    phone: true,
    filters: [
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'month' },
      { key: 'product', type: 'product', label: 'Product', layout: 'full', optional: true },
      {
        key: 'type',
        type: 'segmented',
        label: 'Type',
        layout: 'full',
        options: [
          { value: 'all', label: 'All' },
          { value: 'in', label: 'Added' },
          { value: 'out', label: 'Sold' },
        ],
      },
    ],
  },
  {
    id: 'price-catalog',
    title: 'Product Catalog',
    shortTitle: 'Catalog',
    group: 'inventory',
    color: '#3649a8',
    phone: true,
    filters: [
      { key: 'pageRange', type: 'pageRange', layout: 'full' },
      { key: 'category', type: 'category', label: 'Category', layout: 'full', optional: true },
      { key: 'inStockOnly', type: 'toggle', label: 'In stock', layout: 'full' },
    ],
  },
  {
    id: 'stock-inventory',
    title: 'Stock Inventory',
    shortTitle: 'Inventory',
    group: 'inventory',
    color: '#a9581a',
    phone: false,
    excelType: 'products',
    filters: [
      { key: 'pageRange', type: 'pageRange', layout: 'full' },
      { key: 'category', type: 'category', label: 'Category', layout: 'full', optional: true },
      {
        key: 'stockStatus',
        type: 'segmented',
        label: 'Stock',
        layout: 'full',
        options: [
          { value: 'all', label: 'All' },
          { value: 'in', label: 'In Stock' },
          { value: 'low', label: 'Low' },
          { value: 'out', label: 'Out' },
        ],
      },
      {
        key: 'sortBy',
        type: 'segmented',
        label: 'Sort',
        layout: 'full',
        options: [
          { value: 'newest', label: 'Newest' },
          { value: 'name', label: 'Name' },
          { value: 'stock_asc', label: 'Low First' },
          { value: 'value_desc', label: 'Value' },
        ],
      },
      { key: 'hideBuyPrice', type: 'toggle', label: 'Hide buy price', layout: 'full' },
    ],
  },
  {
    id: 'profit',
    title: 'Profit Report',
    shortTitle: 'Profit',
    group: 'admin',
    color: '#0f6b4f',
    phone: false,
    filters: [
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'month' },
      { key: 'category', type: 'category', label: 'Category', layout: 'full', optional: true },
      {
        key: 'groupBy',
        type: 'segmented',
        label: 'Group by',
        layout: 'full',
        options: [
          { value: 'product', label: 'Product' },
          { value: 'day', label: 'Day' },
          { value: 'customer', label: 'Customer' },
        ],
      },
    ],
  },
  {
    id: 'employee-summary',
    title: 'Employee Summary',
    shortTitle: 'Staff',
    group: 'admin',
    color: '#3649a8',
    phone: false,
    filters: [
      { key: 'dateRange', type: 'dateRange', layout: 'full', defaultRange: 'month' },
      { key: 'employee', type: 'employee', label: 'Employee', layout: 'full', optional: true },
    ],
  },
];

export const PHONE_PDF_REPORTS = MASTER_PDF_REPORTS.filter((r) => r.phone);

export function createDefaultFilters(report) {
  const t = todayKey();
  const m = monthStartKey();
  const out = {};

  for (const f of report?.filters || []) {
    if (f.type === 'dateRange') {
      if (f.defaultRange === 'today') {
        out.fromDate = t;
        out.toDate = t;
      } else if (f.defaultRange === 'month') {
        out.fromDate = m;
        out.toDate = t;
      } else {
        out.fromDate = '';
        out.toDate = '';
      }
    } else if (f.type === 'pageRange') {
      out.pageFrom = '';
      out.pageTo = '';
    } else if (f.type === 'segmented') {
      out[f.key] = f.options[0]?.value || 'all';
    } else if (f.type === 'toggle') {
      out[f.key] = Boolean(f.defaultValue);
    } else if (f.type === 'number') {
      out[f.key] = f.key === 'threshold' ? '5' : '';
    } else {
      out[f.key] = '';
    }
  }

  return out;
}

export function validateExportFilters(report, values) {
  for (const f of report?.filters || []) {
    if (f.required && !values?.[f.key]) {
      return { field: f.key, message: `Select ${f.label.toLowerCase()}.` };
    }
  }
  if (values?.fromDate && values?.toDate && values.fromDate > values.toDate) {
    return { field: 'dateRange', message: 'From date cannot be after To date.' };
  }
  if (values?.pageFrom && values?.pageTo && Number(values.pageFrom) > Number(values.pageTo)) {
    return { field: 'pageRange', message: 'From page cannot exceed To page.' };
  }
  return null;
}

export function buildExportQuery(report, values) {
  const params = {};
  if (!report) return params;

  for (const f of report.filters || []) {
    if (f.type === 'dateRange') {
      if (values.fromDate) params.fromDate = values.fromDate;
      if (values.toDate) params.toDate = values.toDate;
    } else if (f.type === 'pageRange') {
      if (values.pageFrom) params.pageFrom = values.pageFrom;
      if (values.pageTo) params.pageTo = values.pageTo;
    } else if (f.type === 'toggle') {
      params[f.key] = values[f.key] ? 'true' : 'false';
    } else if (f.type === 'customer' || f.type === 'product' || f.type === 'employee') {
      const v = values[f.key];
      const id = typeof v === 'object' && v ? v._id : v;
      if (id) params[f.key] = id;
    } else {
      const val = values[f.key];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        params[f.key] = String(val).trim();
      }
    }
  }

  return params;
}

export function buildExportFilename(report, values) {
  const base = report?.id || 'report';
  if (values?.fromDate && values?.toDate) {
    return `${base}-${values.fromDate}-to-${values.toDate}.pdf`;
  }
  return `${base}-${todayKey()}.pdf`;
}
