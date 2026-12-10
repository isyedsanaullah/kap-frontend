// src/pages/products/Products.jsx
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Add01Icon,
  ArrowRight01Icon,
  DashboardSquare01Icon,
  FileSpreadsheetIcon,
  Menu01Icon,
  PackageIcon,
  Pdf01Icon,
} from '@hugeicons/core-free-icons';
import ProductCard from './ProductCard';
import service from '../../api/service.js';
import { getCachedProducts } from '../../db/localDB';
import ContentArea from '../../components/layout/ContentArea';
import { usePageHeader } from '../../context/headerContext';
import { Button, Card, Label, SkeletonCard } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { DataTable } from '../../components/shared/DataTable';
import { EmptyState } from '../../components/shared/EmptyState';
import { FilterToolbar } from '../../components/shared/FilterToolbar';
import { Pagination } from '../../components/shared/Pagination';
import { SearchBar } from '../../components/shared/SearchBar';
import { SegmentedControl } from '../../components/shared/SegmentedControl';
import { useToast } from '../../components/shared/toastContext';
import { HugeIcon } from '../../components/icons/HugeIcon';

const PAGE_SIZE = 24;
const VIEW_KEY = 'kap-products-view';

const readInitialView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};

const Products = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [allProducts, setAllProducts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // all | low | out
  const [viewMode, setViewMode] = useState(readInitialView);

  const handleChangeView = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  /* Fetch ALL products once */
  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!navigator.onLine) {
        const cached = await getCachedProducts();
        setAllProducts(Array.isArray(cached) ? cached : []);
        return;
      }
      const res = await service.getProducts({ page: 1, limit: 5000 });
      const list = Array.isArray(res?.products) ? res.products : Array.isArray(res) ? res : [];
      setAllProducts(list);
    } catch (err) {
      const cached = await getCachedProducts().catch(() => []);
      if (Array.isArray(cached) && cached.length > 0) {
        setAllProducts(cached);
      } else {
        console.error('Failed to fetch products:', err);
        setError(err.response?.data?.message || 'Failed to fetch products');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    let list = allProducts;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.dimensions?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }
    if (stockFilter === 'low') {
      list = list.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) < 5);
    }
    if (stockFilter === 'out') {
      list = list.filter((p) => (p.stock || 0) <= 0);
    }
    return list;
  }, [allProducts, search, stockFilter]);

  const totalProducts = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const products = useMemo(
    () => filteredProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredProducts, safePage]
  );

  /* Export products */
  const handleExport = async () => {
    try {
      setExporting(true);
      const blob = await service.exportProductsExcel();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `products_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Products Excel downloaded.');
    } catch (err) {
      console.error('Export error:', err);
      const msg = 'Failed to export products';
      setError(msg);
      toast.error(msg);
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      setExportingPdf(true);
      const blob = await service.exportProductsPDF();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `products_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Products PDF downloaded.');
    } catch (err) {
      console.error('Export PDF error:', err);
      toast.error('Failed to export products PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  usePageHeader({
    title: 'Products',
    onRefresh: fetchProducts,
    refreshing: loading,
    exportOptions: [
      { label: 'Export as PDF', icon: Pdf01Icon, onClick: handleExportPdf, loading: exportingPdf },
      { label: 'Export as Excel', icon: FileSpreadsheetIcon, onClick: handleExport, loading: exporting },
    ],
    primaryAction: {
      label: 'Add Product',
      shortLabel: 'Add',
      icon: Add01Icon,
      onClick: () => navigate('/products/new'),
    },
  });

  const stockLabel = (stockVal) => {
    const s = Number(stockVal) || 0;
    if (s <= 0) return <Label variant="red">{s} out</Label>;
    if (s < 5) return <Label variant="yellow">{s} low</Label>;
    return <Label variant="green">{s} in stock</Label>;
  };

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (p) => (
        <div className="min-w-0">
          <p className="font-semibold text-t-primary truncate">{p.name}</p>
          {p.description && <p className="text-caption text-t-tertiary truncate max-w-xs">{p.description}</p>}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => <span className="text-caption text-t-secondary">{p.category || '—'}</span>,
    },
    {
      key: 'dimensions',
      header: 'Dimensions',
      hideBelow: 'md',
      render: (p) => <span className="font-mono text-caption text-t-secondary">{p.dimensions || '—'}</span>,
    },
    {
      key: 'buyPrice',
      header: 'Buy Price',
      align: 'right',
      render: (p) => (
        <span className="font-mono font-bold text-t-primary tabular-nums">
          PKR {(Number(p.buyPrice) || 0).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      render: (p) => stockLabel(p.stock),
    },
    {
      key: 'arrow',
      header: '',
      align: 'right',
      render: () => <HugeIcon icon={ArrowRight01Icon} size={15} tone="muted" />,
    },
  ];

  return (
    <ContentArea>
      <FilterToolbar>
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          placeholder="Search name, category, dimensions, description..."
          className="flex-1 min-w-[220px]"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            value={stockFilter}
            onChange={(val) => {
              setStockFilter(val);
              setCurrentPage(1);
            }}
            items={[
              { id: 'all', label: 'All' },
              { id: 'low', label: 'Low' },
              { id: 'out', label: 'Out' },
            ]}
          />

          <SegmentedControl
            value={viewMode}
            onChange={handleChangeView}
            items={[
              { id: 'grid', label: 'Grid', icon: DashboardSquare01Icon },
              { id: 'list', label: 'List', icon: Menu01Icon },
            ]}
          />
        </div>
      </FilterToolbar>

      {error && (
        <AlertBox
          variant="danger"
          title="Inventory Notice"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Card>
          <EmptyState
            icon={PackageIcon}
            title="No products found"
            description="Try adjusting your search query or add your first product."
            actionLabel="Add Product"
            onAction={() => navigate('/products/new')}
          />
        </Card>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <Card noPadding>
              <DataTable
                columns={columns}
                rows={products}
                rowKey="_id"
                onRowClick={(p) => navigate(`/products/${p._id}`)}
                renderMobileCard={(p) => (
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sub-title-2 font-bold text-t-primary truncate">{p.name}</p>
                        {p.category && <p className="text-caption text-t-secondary">{p.category}</p>}
                      </div>
                      {stockLabel(p.stock)}
                    </div>
                    <div className="flex items-center justify-between text-caption text-t-secondary">
                      <span>{p.dimensions || 'No dimensions'}</span>
                      <span className="font-mono font-bold text-t-primary tabular-nums">
                        PKR {(Number(p.buyPrice) || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              />
            </Card>
          )}

          {totalPages > 1 && (
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={totalProducts}
              pageSize={PAGE_SIZE}
              onPageChange={(p) => setCurrentPage(p)}
            />
          )}
        </>
      )}
    </ContentArea>
  );
};

export default Products;
