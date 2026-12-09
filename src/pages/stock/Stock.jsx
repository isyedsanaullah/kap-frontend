import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Add01Icon,
  AlertCircleIcon,
  AlertDiamondIcon,
  Cancel01Icon,
  FileSpreadsheetIcon,
  PackageIcon,
  Pdf01Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import AddStockModal from '../products/AddStockModal';
import { usePageHeader } from '../../context/headerContext';
import { Button, Card, Label } from '../../components/ui';
import StatStrip from '../../components/shared/StatStrip';
import SegmentedControl from '../../components/shared/SegmentedControl';
import SearchBar from '../../components/shared/SearchBar';
import TableHeader from '../../components/shared/TableHeader';
import DataTable from '../../components/shared/DataTable';
import Pagination from '../../components/shared/Pagination';
import AlertBox from '../../components/shared/AlertBox';
import { HugeIcon } from '../../components/icons/HugeIcon';

const PAGE_SIZE = 20;
const LOW_THRESHOLD = 5;

const fmt = (v) => (Number(v) || 0).toLocaleString();

const stockBadge = (stock) => {
  const s = Number(stock) || 0;
  if (s <= 0) return { label: 'Out of Stock', variant: 'red' };
  if (s < LOW_THRESHOLD) return { label: 'Low Stock', variant: 'yellow' };
  return { label: 'In Stock', variant: 'green' };
};

export default function Stock() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState(searchParams.get('filter') === 'low' ? 'low' : 'out');
  const [currentPage, setCurrentPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await service.getProducts({ limit: 5000 });
      const list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
      setProducts(list);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleExportStock = async (type) => {
    const setBusy = type === 'pdf' ? setExportingPdf : setExportingExcel;
    try {
      setBusy(true);
      const blob = type === 'pdf' ? await service.exportProductsPDF() : await service.exportProductsExcel();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `stock_${new Date().toISOString().split('T')[0]}.${type === 'pdf' ? 'pdf' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to export ${type.toUpperCase()}`);
    } finally {
      setBusy(false);
    }
  };

  usePageHeader({
    title: 'Stock Alerts',
    onRefresh: load,
    refreshing: loading,
    exportOptions: [
      { label: 'Export as PDF', icon: Pdf01Icon, onClick: () => handleExportStock('pdf'), loading: exportingPdf },
      { label: 'Export as Excel', icon: FileSpreadsheetIcon, onClick: () => handleExportStock('xlsx'), loading: exportingExcel },
    ],
    primaryAction: {
      label: 'Add Product',
      shortLabel: 'Add',
      icon: Add01Icon,
      onClick: () => navigate('/products/new'),
    },
  });

  const filtered = products.filter((p) => {
    const s = Number(p.stock) || 0;
    if (tab === 'out' && s > 0) return false;
    if (tab === 'low' && (s <= 0 || s >= LOW_THRESHOLD)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!(p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q))) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const outCount = products.filter((p) => (Number(p.stock) || 0) <= 0).length;
  const lowCount = products.filter((p) => {
    const s = Number(p.stock) || 0;
    return s > 0 && s < LOW_THRESHOLD;
  }).length;
  const totalValue = products.reduce((s, p) => s + Math.max(0, Number(p.stock) || 0) * (Number(p.buyPrice) || 0), 0);

  const changeTab = (t) => {
    setTab(t);
    setCurrentPage(1);
  };

  const tabItems = [
    { id: 'out', label: 'Out of Stock', icon: Cancel01Icon, count: outCount },
    { id: 'low', label: 'Low Stock', icon: AlertDiamondIcon, count: lowCount },
    { id: 'all', label: 'All Stock', icon: PackageIcon, count: products.length },
  ];

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (p) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/products/${p._id}`);
          }}
          className="font-semibold text-t-primary hover:text-[var(--accent-text)] text-left max-w-xs truncate block cursor-pointer"
        >
          {p.name}
        </button>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      hideBelow: 'md',
      render: (p) => <span className="text-caption text-t-secondary">{p.category || '—'}</span>,
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      render: (p) => (
        <span
          className={`font-mono font-bold tabular-nums ${
            (Number(p.stock) || 0) <= 0
              ? 'text-[#B91C1C] dark:text-[#F87171]'
              : Number(p.stock) < LOW_THRESHOLD
                ? 'text-[#B45309] dark:text-[#FB923C]'
                : 'text-t-primary'
          }`}
        >
          {p.stock ?? 0}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => {
        const badge = stockBadge(p.stock);
        return <Label variant={badge.variant}>{badge.label}</Label>;
      },
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (p) => (
        <Button
          size="xs"
          variant="primary"
          icon={Add01Icon}
          onClick={(e) => {
            e.stopPropagation();
            setSelected(p);
            setShowModal(true);
          }}
        >
          Restock
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <StatStrip
        items={[
          { label: 'Total Products', value: products.length, icon: PackageIcon, tone: 'brand' },
          { label: 'Out of Stock', value: outCount, icon: AlertCircleIcon, tone: 'danger' },
          { label: 'Low Stock (< 5)', value: lowCount, icon: AlertCircleIcon, tone: 'warning' },
          { label: 'Inventory Value', value: `PKR ${fmt(totalValue)}`, icon: Wallet01Icon, tone: 'success' },
        ]}
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedControl items={tabItems} value={tab} onChange={changeTab} />
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          placeholder="Search by product name or category..."
          className="lg:max-w-sm"
        />
      </div>

      {error && (
        <AlertBox
          variant="danger"
          title="Could not load stock"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      <Card noPadding>
        <TableHeader
          title={tab === 'out' ? 'Out of Stock Items' : tab === 'low' ? 'Low Stock Items' : 'All Stock Items'}
          totalCount={filtered.length}
        />
        <DataTable
          rows={paged}
          columns={columns}
          loading={loading}
          onRowClick={(p) => navigate(`/products/${p._id}`)}
          emptyState={{
            icon: PackageIcon,
            title: 'No products in this category',
            description: search ? 'Try clearing your search query.' : 'All items in this threshold look healthy.',
            actionLabel: search ? 'Clear search' : undefined,
            onAction: search ? () => setSearch('') : undefined,
          }}
          renderMobileCard={(p) => {
            const badge = stockBadge(p.stock);
            return (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sub-title-2 font-semibold text-t-primary truncate">{p.name}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-caption text-t-tertiary">{p.category || 'Uncategorized'}</span>
                    <Label variant={badge.variant}>{badge.label}</Label>
                    <span className="text-caption font-mono font-bold text-t-primary tabular-nums">
                      Qty: {p.stock ?? 0}
                    </span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  isCircle
                  aria-label={`Restock ${p.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(p);
                    setShowModal(true);
                  }}
                >
                  <HugeIcon icon={Add01Icon} size={18} tone="inherit" />
                </Button>
              </div>
            );
          }}
        />
      </Card>

      {!loading && filtered.length > PAGE_SIZE && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
        />
      )}

      {showModal && selected && (
        <AddStockModal
          product={selected}
          onClose={() => {
            setShowModal(false);
            setSelected(null);
          }}
          onStockAdded={async () => {
            setShowModal(false);
            setSelected(null);
            await load();
          }}
        />
      )}
    </div>
  );
}
