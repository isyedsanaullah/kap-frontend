// pages/sales/Sales.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Add01Icon,
  AlertDiamondIcon,
  ArrowRight01Icon,
  FileSpreadsheetIcon,
  FilterHorizontalIcon,
  Invoice01Icon,
  MoneyReceive01Icon,
  Pdf01Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { getCachedSales } from '../../db/localDB';
import ContentArea from '../../components/layout/ContentArea';
import { usePageHeader } from '../../context/headerContext';
import { BottomSheet, Button, Card, Field, Label, Switch } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { DataTable } from '../../components/shared/DataTable';
import { Pagination } from '../../components/shared/Pagination';
import { StatStrip } from '../../components/shared/StatStrip';
import { useToast } from '../../components/shared/toastContext';
import { HugeIcon } from '../../components/icons/HugeIcon';

const PAGE_SIZE = 25;

const INITIAL_FILTERS = {
  fromDate: '',
  toDate: '',
  customer: '',
  soldBy: '',
  showOnlyDues: false,
};

const Sales = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [sales, setSales] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState(null);

  const handleDownloadInvoice = async (saleId) => {
    try {
      setDownloadingId(saleId);
      const data = await service.generateInvoice(saleId);
      const blob = new Blob([data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${saleId.slice(-6)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download invoice. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  /* Fetch all data */
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!navigator.onLine) {
        const cachedSales = await getCachedSales();
        const sorted = [...(cachedSales || [])].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        setSales(sorted);
        setEmployees([]);
        return;
      }

      const [salesRes, , employeesRes] = await Promise.all([
        service.getSales({ getAll: 'true' }),
        service.getCustomersForSale(),
        service.getEmployees(),
      ]);

      const salesList = Array.isArray(salesRes)
        ? salesRes
        : Array.isArray(salesRes?.sales)
          ? salesRes.sales
          : Array.isArray(salesRes?.data)
            ? salesRes.data
            : [];

      const employeeList = Array.isArray(employeesRes?.data)
        ? employeesRes.data
        : Array.isArray(employeesRes)
          ? employeesRes
          : [];

      setSales(salesList);
      setEmployees(employeeList);
    } catch (err) {
      const cachedSales = await getCachedSales().catch(() => []);
      if (Array.isArray(cachedSales) && cachedSales.length > 0) {
        const sorted = [...cachedSales].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        setSales(sorted);
        setEmployees([]);
      } else {
        console.error('Error fetching sales data:', err);
        setError(err.response?.data?.message || 'Failed to fetch sales data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  /* Helpers */
  const formatCurrency = (val) => (Number(val) || 0).toLocaleString();

  const formatShortDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  };

  const getCustomerName = (sale) => sale.customer?.name || sale.walkInCustomerName || 'Walk-in Customer';
  const getSoldBy = (sale) => sale.createdBy?.name || sale.soldBy || '—';
  const getDue = (sale) => Math.max((Number(sale.totalAmount) || 0) - (Number(sale.paidAmount) || 0), 0);

  /* Filtering */
  const filteredSales = sales.filter((sale) => {
    if (filters.showOnlyDues && getDue(sale) <= 0) return false;
    if (filters.customer) {
      const name = getCustomerName(sale).toLowerCase();
      if (!name.includes(filters.customer.toLowerCase())) return false;
    }
    if (filters.soldBy) {
      const by = getSoldBy(sale).toLowerCase();
      if (!by.includes(filters.soldBy.toLowerCase())) return false;
    }
    if (filters.fromDate && new Date(sale.createdAt) < new Date(filters.fromDate)) return false;
    if (filters.toDate) {
      const toEnd = new Date(filters.toDate);
      toEnd.setHours(23, 59, 59, 999);
      if (new Date(sale.createdAt) > toEnd) return false;
    }
    return true;
  });

  /* Summary stats */
  const totalSales = filteredSales.reduce((s, sale) => s + (Number(sale.totalAmount) || 0), 0);
  const totalReceived = filteredSales.reduce((s, sale) => s + (Number(sale.paidAmount) || 0), 0);
  const totalDues = filteredSales.reduce((s, sale) => s + getDue(sale), 0);

  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFilters((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setCurrentPage(1);
  };

  const activeFilterCount = [
    filters.fromDate,
    filters.toDate,
    filters.customer,
    filters.soldBy,
    filters.showOnlyDues,
  ].filter(Boolean).length;

  /* Pagination */
  const totalPages = Math.max(1, Math.ceil(filteredSales.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedSales = filteredSales.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  /* Export */
  const handleExportPage = async (format) => {
    try {
      const saleIds = pagedSales.map((s) => s._id).join(',');
      if (!saleIds) {
        toast.warning('No sales on this page to export.');
        return;
      }

      let blob;
      let filename;
      if (format === 'xlsx') {
        blob = await service.exportSales({ saleIds });
        filename = `sales-page-${safePage}-${new Date().toISOString().split('T')[0]}.xlsx`;
      } else {
        blob = await service.exportSalesPDF({ saleIds });
        filename = `sales-page-${safePage}-${new Date().toISOString().split('T')[0]}.pdf`;
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Sales exported (${format === 'xlsx' ? 'Excel' : 'PDF'}).`);
    } catch (err) {
      console.error('Export error:', err);
      const msg = 'Failed to export page sales';
      setError(msg);
      toast.error(msg);
    }
  };

  const customerNames = [...new Set(sales.map(getCustomerName))];
  const employeeNames = [...new Set(employees.map((e) => e.name).filter(Boolean))];

  const filterFieldsJsx = (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Field label="From Date" type="date" name="fromDate" value={filters.fromDate} onChange={handleFilterChange} />
        <Field label="To Date" type="date" name="toDate" value={filters.toDate} onChange={handleFilterChange} />
        <Field
          label="Customer"
          type="text"
          name="customer"
          value={filters.customer}
          onChange={handleFilterChange}
          placeholder="Search customer..."
          list="customers-list"
        />
        <Field
          label="Sold By"
          type="text"
          name="soldBy"
          value={filters.soldBy}
          onChange={handleFilterChange}
          placeholder="Salesperson..."
          list="soldby-list"
        />
      </div>

      <datalist id="customers-list">
        {customerNames.map((c, i) => (
          <option key={i} value={c} />
        ))}
      </datalist>
      <datalist id="soldby-list">
        {employeeNames.map((e, i) => (
          <option key={i} value={e} />
        ))}
      </datalist>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-s-subtle">
        <Switch
          checked={filters.showOnlyDues}
          onChange={(checked) => {
            setFilters((prev) => ({ ...prev, showOnlyDues: checked }));
            setCurrentPage(1);
          }}
          label="Show only sales with pending dues"
        />
        {activeFilterCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => {
              setFilters(INITIAL_FILTERS);
              setCurrentPage(1);
            }}
          >
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );

  const statItems = [
    {
      label: 'Total Sales',
      value: `PKR ${formatCurrency(totalSales)}`,
      subtitle: `${filteredSales.length} matching invoice(s)`,
      icon: Wallet01Icon,
      tone: 'brand',
    },
    {
      label: 'Received',
      value: `PKR ${formatCurrency(totalReceived)}`,
      subtitle: 'Collected across filtered results',
      icon: MoneyReceive01Icon,
      tone: 'success',
    },
    {
      label: 'Pending Dues',
      value: `PKR ${formatCurrency(totalDues)}`,
      subtitle: 'Remaining receivable balance',
      icon: AlertDiamondIcon,
      tone: totalDues > 0 ? 'warning' : 'success',
    },
  ];

  const columns = [
    {
      key: 'customer',
      header: 'Customer',
      render: (sale) => (
        <div className="min-w-0">
          <p className="font-semibold text-t-primary truncate max-w-[180px]">{getCustomerName(sale)}</p>
          <p className="text-caption text-t-tertiary truncate">{getSoldBy(sale)}</p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (sale) => (
        <span className="font-mono font-bold text-t-primary tabular-nums">
          PKR {formatCurrency(sale.totalAmount)}
        </span>
      ),
    },
    {
      key: 'due',
      header: 'Due',
      align: 'right',
      render: (sale) => {
        const due = getDue(sale);
        return due > 0 ? (
          <Label variant="red">PKR {formatCurrency(due)}</Label>
        ) : (
          <Label variant="green">Paid</Label>
        );
      },
    },
    {
      key: 'date',
      header: 'Date',
      render: (sale) => <span className="text-caption text-t-secondary">{formatShortDate(sale.createdAt)}</span>,
    },
    {
      key: 'invoice',
      header: '',
      align: 'right',
      render: (sale) => (
        <div className="inline-flex items-center gap-2">
          <Button
            type="button"
            variant="stroke"
            size="xs"
            icon={Pdf01Icon}
            loading={downloadingId === sale._id}
            onClick={(e) => {
              e.stopPropagation();
              handleDownloadInvoice(sale._id);
            }}
          >
            Invoice
          </Button>
          <HugeIcon icon={ArrowRight01Icon} size={15} tone="muted" />
        </div>
      ),
    },
  ];

  usePageHeader({
    title: 'Sales',
    onRefresh: fetchData,
    refreshing: loading,
    exportOptions: [
      { label: 'Export as PDF', icon: Pdf01Icon, onClick: () => handleExportPage('pdf') },
      { label: 'Export as Excel', icon: FileSpreadsheetIcon, onClick: () => handleExportPage('xlsx') },
    ],
    primaryAction: {
      label: 'Create Sale',
      shortLabel: 'New Sale',
      icon: Add01Icon,
      onClick: () => navigate('/sales/new'),
    },
  });

  return (
    <ContentArea>
      {error && (
        <AlertBox
          variant="danger"
          title="Sales Error"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      {/* Desktop Filters */}
      <Card className="hidden md:block">
        {filterFieldsJsx}
      </Card>

      {/* Mobile Filter Trigger */}
      <div className="md:hidden flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface2 border border-s-subtle">
        <div className="min-w-0">
          <p className="text-sub-title-2 font-bold text-t-primary">
            {filteredSales.length} sale(s)
          </p>
          <p className="text-caption text-t-secondary">
            {activeFilterCount > 0 ? `${activeFilterCount} filter(s) active` : 'All transactions shown'}
          </p>
        </div>
        <Button
          type="button"
          variant="stroke"
          size="sm"
          icon={FilterHorizontalIcon}
          onClick={() => setFilterSheetOpen(true)}
        >
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </Button>
      </div>

      {/* KPI Summary */}
      <StatStrip items={statItems} />

      {/* Sales Table */}
      <Card
        title={`Sales Results (${filteredSales.length})`}
        subtitle={`Showing ${filteredSales.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, filteredSales.length)} of ${filteredSales.length}`}
        icon={Invoice01Icon}
        noPadding
      >
        <DataTable
          columns={columns}
          rows={pagedSales}
          rowKey="_id"
          loading={loading}
          onRowClick={(sale) => navigate(`/sales/${sale._id}`)}
          emptyState={{
            icon: Invoice01Icon,
            title: 'No sales found',
            description: 'Try clearing active filters or create a new sale.',
            actionLabel: 'Create New Sale',
            onAction: () => navigate('/sales/new'),
          }}
          renderMobileCard={(sale) => {
            const due = getDue(sale);
            return (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sub-title-2 font-bold text-t-primary truncate">
                      {getCustomerName(sale)}
                    </p>
                    <p className="text-caption text-t-tertiary">
                      {formatShortDate(sale.createdAt)} • {getSoldBy(sale)}
                    </p>
                  </div>
                  {due > 0 ? <Label variant="red">Due PKR {formatCurrency(due)}</Label> : <Label variant="green">Paid</Label>}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-sub-title-2 font-mono font-bold text-t-primary tabular-nums">
                    PKR {formatCurrency(sale.totalAmount)}
                  </span>
                  <Button
                    type="button"
                    variant="stroke"
                    size="xs"
                    icon={Pdf01Icon}
                    loading={downloadingId === sale._id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadInvoice(sale._id);
                    }}
                  >
                    Invoice
                  </Button>
                </div>
              </div>
            );
          }}
        />

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-s-subtle">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredSales.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </Card>

      {/* Mobile Filter BottomSheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter Sales"
        subtitle="Refine invoice history by date, buyer, or due status"
        footer={
          <Button type="button" variant="primary" fullWidth onClick={() => setFilterSheetOpen(false)}>
            Show {filteredSales.length} Results
          </Button>
        }
      >
        {filterFieldsJsx}
      </BottomSheet>
    </ContentArea>
  );
};

export default Sales;
