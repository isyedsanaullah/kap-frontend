// src/pages/products/ProductDetail.jsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Add01Icon,
  AlertDiamondIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Delete02Icon,
  PackageIcon,
  PencilEdit02Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { getCachedProduct } from '../../db/localDB';
import ContentArea from '../../components/layout/ContentArea';
import { usePageHeader } from '../../context/headerContext';
import { Button, Card, ConfirmModal, Label } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { DataTable } from '../../components/shared/DataTable';
import { EmptyState } from '../../components/shared/EmptyState';
import { FullPageLoader } from '../../components/shared/Loaders';
import { StatCardWithoutChart } from '../../components/shared/StatCardWithoutChart';
import { useToast } from '../../components/shared/toastContext';
import AddStockModal from './AddStockModal';

const fmt = (v) => (Number(v) || 0).toLocaleString();

const ACTION_LABELS = {
  STOCK_ADD: 'Stock Added',
  SALE_CREATE: 'Sale',
  SALE_DELETE: 'Sale Deleted',
  SALE_UPDATE_RESTORE: 'Sale Updated (restored)',
  SALE_UPDATE_DEDUCT: 'Sale Updated (deducted)',
};

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();

  const [product, setProduct] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showStock, setShowStock] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (!navigator.onLine) {
        const cached = await getCachedProduct(id);
        if (cached) setProduct(cached);
        else setError('Product unavailable offline');
        setLogs([]);
        return;
      }
      const [prod, stockLogs] = await Promise.all([
        service.getProductById(id),
        service.getStockLogs(id).catch(() => []),
      ]);
      setProduct(prod?.product || prod);
      const logList = Array.isArray(stockLogs?.logs)
        ? stockLogs.logs
        : Array.isArray(stockLogs)
          ? stockLogs
          : [];
      setLogs(logList);
    } catch (err) {
      const cached = await getCachedProduct(id).catch(() => null);
      if (cached) {
        setProduct(cached);
        setLogs([]);
      } else {
        setError(err.response?.data?.message || 'Product not found');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await service.deleteProduct(id);
      toast.success(`"${product?.name || 'Product'}" deleted.`);
      navigate('/products');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete product.';
      setError(msg);
      toast.error(msg);
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const extraHeaderActions = useMemo(() => {
    if (!product) return null;
    return (
      <>
        <Button
          variant="stroke"
          size="sm"
          icon={PencilEdit02Icon}
          onClick={() => navigate(`/products/${id}/edit`)}
        >
          <span className="max-sm:hidden">Edit</span>
        </Button>
        <Button
          variant="danger"
          size="sm"
          icon={Delete02Icon}
          loading={deleting}
          onClick={() => setConfirmDelete(true)}
        >
          <span className="max-sm:hidden">Delete</span>
        </Button>
      </>
    );
  }, [product, id, deleting, navigate]);

  usePageHeader({
    title: product?.name || 'Product Detail',
    backTo: '/products',
    onRefresh: load,
    refreshing: loading,
    primaryAction: product
      ? {
          label: 'Add Stock',
          shortLabel: 'Stock',
          icon: Add01Icon,
          onClick: () => setShowStock(true),
        }
      : null,
    extraActions: extraHeaderActions,
  });

  if (loading) {
    return <FullPageLoader label="Loading product details..." />;
  }

  if (error || !product) {
    return (
      <ContentArea>
        <Card>
          <EmptyState
            icon={PackageIcon}
            title="Product unavailable"
            description={error || 'Product not found or may have been deleted.'}
            actionLabel="Back to Products"
            onAction={() => navigate('/products')}
          />
        </Card>
      </ContentArea>
    );
  }

  const stock = Number(product.stock) || 0;
  const status =
    stock <= 0
      ? { label: 'Out of Stock', variant: 'red', color: 'red' }
      : stock < 5
        ? { label: 'Low Stock', variant: 'yellow', color: 'amber' }
        : { label: 'In Stock', variant: 'green', color: 'emerald' };

  const salePrice = Number(product.salePrice) || 0;
  const buyPrice = Number(product.buyPrice) || 0;
  const inventoryValue = stock * buyPrice;
  const margin =
    salePrice > 0 && buyPrice > 0
      ? `${(((salePrice - buyPrice) / buyPrice) * 100).toFixed(1)}%`
      : '—';

  const stockProgress = stock <= 0 ? 4 : Math.min(100, (stock / 25) * 100);
  const logColumns = [
    {
      key: 'change',
      header: 'Change',
      render: (log) => {
        const qty = log.quantity ?? 0;
        const isPos = qty > 0;
        return (
          <Label variant={isPos ? 'green' : 'red'}>
            {isPos ? '+' : ''}
            {qty} units
          </Label>
        );
      },
    },
    {
      key: 'action',
      header: 'Event',
      render: (log) => (
        <div>
          <p className="font-semibold text-t-primary">{ACTION_LABELS[log.action] || log.action}</p>
          {log.note && <p className="text-caption text-t-secondary mt-0.5">{log.note}</p>}
        </div>
      ),
    },
    {
      key: 'level',
      header: 'Stock Shift',
      render: (log) => (
        <span className="font-mono text-caption text-t-secondary tabular-nums">
          {log.previousStock} → {log.newStock}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      align: 'right',
      render: (log) => (
        <span className="text-caption text-t-tertiary">
          {log.createdAt ? new Date(log.createdAt).toLocaleDateString() : '—'}
        </span>
      ),
    },
  ];

  return (
    <>
      <ContentArea>
        {/* Entity Banner */}
        <Card noPadding className="overflow-hidden">
          <div className="bg-gradient-to-r from-[#0B4D94] to-[#083B74] px-6 py-6 max-md:px-4 max-md:py-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <Label variant={status.variant}>{status.label}</Label>
                <h2 className="text-h4 font-bold text-white truncate">{product.name}</h2>
                <p className="text-caption text-white/80">
                  {[product.category, product.dimensions].filter(Boolean).join(' • ') || 'Standard SKU'}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-caption text-white/75 uppercase tracking-wider">Available Stock</p>
                <p className="text-h3 font-mono font-bold text-white tabular-nums">{fmt(stock)} units</p>
              </div>
            </div>
          </div>
        </Card>

        {/* 4 KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCardWithoutChart label="Current Stock" value={stock} unit="units" color={status.color} />
          <StatCardWithoutChart label="Buy Price" value={`PKR ${fmt(buyPrice)}`} color="blue" />
          <StatCardWithoutChart label="Inventory Value" value={`PKR ${fmt(inventoryValue)}`} color="emerald" />
          <StatCardWithoutChart label="Profit Margin" value={margin} color="purple" />
        </div>

        {/* Product Details & Stock Alert */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card title="Product Details" subtitle="Specifications & valuation" icon={PackageIcon}>
            <dl className="divide-y divide-s-subtle">
              {[
                ['Category', product.category || '—'],
                ['Dimensions', product.dimensions || '—'],
                ['Description', product.description || '—'],
                ['Inventory Value', `PKR ${fmt(inventoryValue)}`],
              ].map(([k, v]) => (
                <div key={k} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 text-body-2">
                  <dt className="text-t-secondary shrink-0">{k}</dt>
                  <dd className="font-medium text-t-primary text-right break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card title="Stock Health" subtitle="Threshold indicator & replenishment status" icon={AlertDiamondIcon}>
            <div className="space-y-4">
              {stock <= 0 ? (
                <AlertBox
                  variant="danger"
                  icon={AlertDiamondIcon}
                  title="Out of Stock — Restock Immediately"
                  description="This product has 0 units remaining and cannot be sold."
                  action={
                    <Button size="sm" variant="primary" icon={Add01Icon} onClick={() => setShowStock(true)}>
                      Restock
                    </Button>
                  }
                />
              ) : stock < 5 ? (
                <AlertBox
                  variant="warning"
                  icon={AlertDiamondIcon}
                  title="Low Stock — Consider Restocking"
                  description={`Only ${stock} unit${stock !== 1 ? 's' : ''} remaining. Running low.`}
                  action={
                    <Button size="sm" variant="primary" icon={Add01Icon} onClick={() => setShowStock(true)}>
                      Add Stock
                    </Button>
                  }
                />
              ) : (
                <AlertBox
                  variant="success"
                  icon={CheckmarkCircle02Icon}
                  title="Healthy Stock Level"
                  description={`${stock} units available and ready to sell.`}
                />
              )}

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-caption">
                  <span className="text-t-secondary">Benchmark target (25 units)</span>
                  <span className="font-mono font-bold text-t-primary tabular-nums">{stock} units</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-b-depth2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      stock <= 0 ? 'bg-[#DC2626]' : stock < 5 ? 'bg-[#D97706]' : 'bg-[#289A48]'
                    }`}
                    style={{ width: `${stockProgress}%` }}
                  />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Stock History */}
        {logs.length > 0 && (
          <Card title="Stock History" subtitle="Recent stock additions & sale deductions" icon={Clock01Icon} noPadding>
            <DataTable
              columns={logColumns}
              rows={logs.slice(0, 20)}
              rowKey={(log, idx) => log._id || idx}
              renderMobileCard={(log) => {
                const qty = log.quantity ?? 0;
                const isPos = qty > 0;
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label variant={isPos ? 'green' : 'red'}>
                        {isPos ? '+' : ''}
                        {qty} units
                      </Label>
                      <span className="text-caption text-t-tertiary">
                        {log.createdAt ? new Date(log.createdAt).toLocaleDateString() : '—'}
                      </span>
                    </div>
                    <p className="text-sub-title-2 font-semibold text-t-primary">
                      {ACTION_LABELS[log.action] || log.action}
                    </p>
                    <p className="text-caption text-t-secondary font-mono">
                      {log.previousStock} → {log.newStock}
                      {log.note ? ` • ${log.note}` : ''}
                    </p>
                  </div>
                );
              }}
            />
          </Card>
        )}
      </ContentArea>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete Product"
        subtitle={product.name}
        message={`Are you sure you want to delete "${product.name}"? This cannot be undone.`}
        confirmLabel="Delete Product"
        variant="danger"
        loading={deleting}
      />

      {showStock && (
        <AddStockModal
          product={product}
          onClose={() => setShowStock(false)}
          onStockAdded={async (productId, data) => {
            if (!isOnline) {
              await addDraft(
                DRAFT_TYPES.ADD_STOCK,
                { productId, quantity: data.quantity, note: data.note },
                `Add Stock: +${data.quantity} to ${product.name}`
              );
              setShowStock(false);
              toast.info('Stock update queued as offline draft.');
            } else {
              await service.addStock(productId, data);
              setShowStock(false);
              toast.success(`Added +${data.quantity} units to ${product.name}.`);
              await load();
            }
          }}
        />
      )}
    </>
  );
}
