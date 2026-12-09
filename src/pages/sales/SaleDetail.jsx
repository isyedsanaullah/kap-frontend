// src/pages/sales/SaleDetail.jsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight01Icon,
  CreditCardIcon,
  Delete02Icon,
  Invoice01Icon,
  PackageIcon,
  Pdf01Icon,
  PencilEdit02Icon,
  ShoppingCart01Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import api from '../../api/api';
import ContentArea, { PageHeader } from '../../components/layout/ContentArea';
import { Button, Card, ConfirmModal, Label } from '../../components/ui';
import { DataTable } from '../../components/shared/DataTable';
import { EmptyState } from '../../components/shared/EmptyState';
import { FullPageLoader } from '../../components/shared/Loaders';
import { useToast } from '../../components/shared/toastContext';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

export default function SaleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await service.getSaleById(id);
        setSale(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load sale');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await service.deleteSale(id);
      toast.success('Sale deleted and stock restored.');
      navigate('/sales');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete sale');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleDownloadInvoice = async () => {
    try {
      setDownloading(true);
      const response = await api.get(`/invoices/sale/${id}`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${id.slice(-6)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download invoice. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <FullPageLoader label="Loading sale invoice..." />;

  if (error || !sale) {
    return (
      <ContentArea maxWidthClass="max-w-5xl mx-auto">
        <PageHeader breadcrumbs={[{ label: 'Sales', href: '/sales' }, { label: 'Not Found' }]} onNavigate={navigate} />
        <Card>
          <EmptyState
            icon={Invoice01Icon}
            title="Sale unavailable"
            description={error || 'This invoice could not be found.'}
            actionLabel="Back to Sales"
            onAction={() => navigate('/sales')}
          />
        </Card>
      </ContentArea>
    );
  }

  const totalAmount = Number(sale.totalAmount || 0);
  const paidAmount = Number(sale.paidAmount || 0);
  const dueAmount = Math.max(totalAmount - paidAmount, 0);
  const isPaid = dueAmount === 0;
  const invoiceNo = `INV-${sale._id?.toString().slice(-6).toUpperCase()}`;
  const statusLabel = isPaid ? 'Fully Paid' : dueAmount < totalAmount ? 'Partial' : 'Unpaid';
  const statusVariant = isPaid ? 'green' : dueAmount < totalAmount ? 'yellow' : 'red';

  const makeLineColumns = (nameGetter) => [
    {
      key: 'name',
      header: 'Item',
      render: (item) => <span className="font-semibold text-t-primary">{nameGetter(item)}</span>,
    },
    {
      key: 'qty',
      header: 'Qty',
      align: 'right',
      render: (item) => <span className="font-mono text-t-secondary tabular-nums">{item.quantitySold}</span>,
    },
    {
      key: 'price',
      header: 'Sale Price',
      align: 'right',
      render: (item) => <span className="font-mono text-t-secondary tabular-nums">PKR {fmt(item.salePrice)}</span>,
    },
    {
      key: 'total',
      header: 'Line Total',
      align: 'right',
      render: (item) => (
        <span className="font-mono font-bold text-t-primary tabular-nums">
          PKR {fmt((Number(item.salePrice) || 0) * (Number(item.quantitySold) || 0))}
        </span>
      ),
    },
  ];

  return (
    <>
      <ContentArea maxWidthClass="max-w-6xl mx-auto">
        <PageHeader
          breadcrumbs={[{ label: 'Sales', href: '/sales' }, { label: invoiceNo }]}
          title="Sale Detail"
          subtitle={`${invoiceNo} • ${fmtDate(sale.createdAt)}`}
          onNavigate={navigate}
          actions={
            <>
              <Button
                variant="stroke"
                size="sm"
                icon={Pdf01Icon}
                loading={downloading}
                onClick={handleDownloadInvoice}
              >
                {downloading ? 'Generating...' : 'Download Invoice'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={PencilEdit02Icon}
                onClick={() => navigate(`/sales/${id}/edit`)}
              >
                Update Sale
              </Button>
              <Button
                variant="danger"
                size="sm"
                icon={Delete02Icon}
                loading={deleting}
                onClick={() => setConfirmDelete(true)}
              >
                Delete Sale
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Customer + Products */}
          <div className="lg:col-span-2 space-y-5">
            <Card
              title="Customer"
              subtitle="Buyer & account contact details"
              icon={UserIcon}
              headContent={
                sale.customer?._id && (
                  <Button
                    variant="stroke"
                    size="xs"
                    iconRight={ArrowRight01Icon}
                    onClick={() => navigate(`/customers/${sale.customer._id}`)}
                  >
                    View Profile
                  </Button>
                )
              }
            >
              <dl className="divide-y divide-s-subtle">
                {[
                  ['Name', sale.customer?.name || 'Cash Customer'],
                  ['Phone', sale.customer?.phone],
                  ['Address', sale.customer?.address],
                  ['Company', sale.customer?.companyName],
                ]
                  .filter(([, v]) => v)
                  .map(([label, value]) => (
                    <div key={label} className="py-2.5 first:pt-0 last:pb-0 flex justify-between gap-4 text-body-2">
                      <dt className="text-t-secondary">{label}</dt>
                      <dd className="font-semibold text-t-primary text-right">{value}</dd>
                    </div>
                  ))}
              </dl>
            </Card>

            {sale.myProducts?.length > 0 && (
              <Card title="Inventory Products" icon={PackageIcon} noPadding>
                <DataTable
                  columns={makeLineColumns((i) => i.product?.name || 'Unknown')}
                  rows={sale.myProducts}
                  rowKey={(item, idx) => item._id || idx}
                  renderMobileCard={(item) => (
                    <div className="space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-t-primary">{item.product?.name || 'Unknown'}</span>
                        <span className="font-mono font-bold text-t-primary tabular-nums">
                          PKR {fmt((Number(item.salePrice) || 0) * (Number(item.quantitySold) || 0))}
                        </span>
                      </div>
                      <p className="text-caption text-t-secondary font-mono">
                        {item.quantitySold} × PKR {fmt(item.salePrice)}
                      </p>
                    </div>
                  )}
                />
              </Card>
            )}

            {sale.customProducts?.length > 0 && (
              <Card title="Custom Products" icon={ShoppingCart01Icon} noPadding>
                <DataTable
                  columns={makeLineColumns((i) => i.name)}
                  rows={sale.customProducts}
                  rowKey={(item, idx) => item._id || idx}
                  renderMobileCard={(item) => (
                    <div className="space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-t-primary">{item.name}</span>
                        <span className="font-mono font-bold text-t-primary tabular-nums">
                          PKR {fmt((Number(item.salePrice) || 0) * (Number(item.quantitySold) || 0))}
                        </span>
                      </div>
                      <p className="text-caption text-t-secondary font-mono">
                        {item.quantitySold} × PKR {fmt(item.salePrice)}
                      </p>
                    </div>
                  )}
                />
              </Card>
            )}
          </div>

          {/* Right: Payment Summary + Quick Actions */}
          <div className="space-y-5">
            <Card title="Payment Summary" icon={CreditCardIcon}>
              <div className="space-y-3 text-body-2">
                {[
                  ['Method', sale.paymentMethod],
                  ['Created By', sale.createdBy?.name],
                  ['Sale Date', fmtDate(sale.createdAt)],
                  ['Due Date', fmtDate(sale.lastDueDate)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-2">
                    <span className="text-t-secondary">{label}</span>
                    <span className="font-medium text-t-primary">{value || '—'}</span>
                  </div>
                ))}

                <div className="border-t border-s-subtle pt-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-t-secondary">Total</span>
                    <span className="font-mono font-bold text-t-primary tabular-nums">PKR {fmt(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-t-secondary">Paid</span>
                    <span className="font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
                      PKR {fmt(paidAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-t-secondary">Due</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        dueAmount > 0 ? 'text-[#B91C1C] dark:text-[#F87171]' : 'text-[#1E7B3A] dark:text-[#3DBE63]'
                      }`}
                    >
                      PKR {fmt(dueAmount)}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <Label variant={statusVariant}>{statusLabel}</Label>
                </div>
              </div>
            </Card>

            {sale.customer?._id && (
              <Card title="Quick Actions">
                <Button
                  variant="stroke"
                  fullWidth
                  icon={UserIcon}
                  iconRight={ArrowRight01Icon}
                  onClick={() => navigate(`/customers/${sale.customer._id}`)}
                >
                  View Customer Profile
                </Button>
              </Card>
            )}
          </div>
        </div>
      </ContentArea>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete Sale"
        subtitle={invoiceNo}
        message="Delete this sale? Stock deducted for inventory items will be restored."
        confirmLabel="Delete Sale"
        variant="danger"
        loading={deleting}
      />
    </>
  );
}
