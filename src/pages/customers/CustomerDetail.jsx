// src/pages/customers/CustomerDetail.jsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertDiamondIcon,
  ArrowRight01Icon,
  Building03Icon,
  Calendar03Icon,
  Call02Icon,
  CheckmarkCircle02Icon,
  CreditCardIcon,
  Delete02Icon,
  Invoice01Icon,
  Location01Icon,
  MoneyReceive01Icon,
  Pdf01Icon,
  PencilEdit02Icon,
  UserIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { getCachedCustomer, getCachedSales } from '../../db/localDB';
import ContentArea from '../../components/layout/ContentArea';
import { usePageHeader } from '../../context/headerContext';
import { Button, Card, ConfirmModal, Label, SlideOverModal } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { DataTable } from '../../components/shared/DataTable';
import { EmptyState } from '../../components/shared/EmptyState';
import { FullPageLoader } from '../../components/shared/Loaders';
import { Pagination } from '../../components/shared/Pagination';
import { StatStrip } from '../../components/shared/StatStrip';
import { useToast } from '../../components/shared/toastContext';
import { HugeIcon } from '../../components/icons/HugeIcon';
import CustomerFormFields from '../../features/customers/components/CustomerFormFields';
import CustomerReportModal from '../../components/CustomerReportModal';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';
const PAGE_SIZE = 10;

const getInitial = (n) => (n ? n.charAt(0).toUpperCase() : '?');

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showReport, setShowReport] = useState(false);

  /* edit modal */
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', address: '', companyName: '' });
  const [saving, setSaving] = useState(false);
  const [editErr, setEditErr] = useState(null);

  const load = useCallback(async () => {
    const buildOfflineCustomer = async () => {
      const [cust, allSales] = await Promise.all([
        getCachedCustomer(id),
        getCachedSales(),
      ]);
      if (!cust) return null;
      const custSales = (allSales || [])
        .filter((s) => (s.customer?._id || s.customer) === id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map((s) => ({
          ...s,
          dueAmount: Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.paidAmount) || 0)),
        }));
      const totalSales = custSales.reduce((acc, s) => acc + (Number(s.totalAmount) || 0), 0);
      const totalPaid = custSales.reduce((acc, s) => acc + (Number(s.paidAmount) || 0), 0);
      const totalDue = Math.max(0, totalSales - totalPaid);
      return {
        ...cust,
        sales: custSales,
        totalSales,
        totalPaid,
        totalDue,
        saleCount: custSales.length,
      };
    };

    try {
      setLoading(true);
      setError(null);
      if (!navigator.onLine) {
        const offlineData = await buildOfflineCustomer();
        if (offlineData) {
          setCustomer(offlineData);
          setEditForm({
            name: offlineData.name || '',
            phone: offlineData.phone || '',
            address: offlineData.address || '',
            companyName: offlineData.companyName || '',
          });
        } else {
          setError('Customer unavailable offline');
        }
        return;
      }

      const data = await service.getCustomerById(id);
      setCustomer(data);
      setEditForm({
        name: data.name || '',
        phone: data.phone || '',
        address: data.address || '',
        companyName: data.companyName || '',
      });
    } catch (err) {
      const offlineData = await buildOfflineCustomer().catch(() => null);
      if (offlineData) {
        setCustomer(offlineData);
        setEditForm({
          name: offlineData.name || '',
          phone: offlineData.phone || '',
          address: offlineData.address || '',
          companyName: offlineData.companyName || '',
        });
      } else {
        setError(err.response?.data?.message || 'Failed to load customer');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Consume ?edit=1 and strip ONLY the `edit` query key so back button won't re-open the drawer.
  useEffect(() => {
    if (searchParams.get('edit') !== '1' || !customer) return;
    const timer = setTimeout(() => {
      setEditErr(null);
      setEditForm({
        name: customer.name || '',
        phone: customer.phone || '',
        address: customer.address || '',
        companyName: customer.companyName || '',
      });
      setShowEdit(true);
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      setSearchParams(next, { replace: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [searchParams, setSearchParams, customer]);

  const handleOpenEdit = () => {
    if (!customer) return;
    setEditErr(null);
    setEditForm({
      name: customer.name || '',
      phone: customer.phone || '',
      address: customer.address || '',
      companyName: customer.companyName || '',
    });
    setShowEdit(true);
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await service.deleteCustomer(id);
      toast.success(`"${customer?.name || 'Customer'}" deleted.`);
      navigate('/customers');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete customer');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) {
      setEditErr('Customer name is required');
      return;
    }
    try {
      setSaving(true);
      setEditErr(null);
      await service.updateCustomer(id, editForm);
      await load();
      setShowEdit(false);
      toast.success('Customer details updated.');
    } catch (err) {
      setEditErr(err.response?.data?.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const sales = useMemo(() => customer?.sales || [], [customer]);
  const totalPages = Math.max(1, Math.ceil(sales.length / PAGE_SIZE));
  const pagedSales = useMemo(
    () => sales.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sales, page]
  );

  const extraHeaderActions = useMemo(() => {
    if (!customer) return null;
    return (
      <Button
        variant="danger"
        size="sm"
        icon={Delete02Icon}
        loading={deleting}
        onClick={() => setConfirmDelete(true)}
      >
        <span className="max-sm:hidden">Delete</span>
      </Button>
    );
  }, [customer, deleting]);

  usePageHeader({
    title: customer?.name || 'Customer Detail',
    backTo: '/customers',
    onRefresh: load,
    refreshing: loading,
    exportOptions: customer
      ? [{ label: 'Export as PDF', icon: Pdf01Icon, onClick: () => setShowReport(true) }]
      : [],
    primaryAction: customer
      ? {
          label: 'Edit Customer',
          shortLabel: 'Edit',
          icon: PencilEdit02Icon,
          onClick: handleOpenEdit,
        }
      : null,
    extraActions: extraHeaderActions,
  });

  if (loading) {
    return <FullPageLoader label="Loading customer profile..." />;
  }

  if (error || !customer) {
    return (
      <ContentArea>
        <Card>
          <EmptyState
            icon={UserIcon}
            title="Customer unavailable"
            description={error || 'Customer not found or may have been removed.'}
            actionLabel="Back to Customers"
            onAction={() => navigate('/customers')}
          />
        </Card>
      </ContentArea>
    );
  }

  const totalDue = customer.totalDue ?? customer.dueRemainings ?? 0;
  const hasDue = totalDue > 0;
  const pendingSalesCount = sales.filter((s) => (s.dueAmount || 0) > 0).length;

  const infoRows = [
    { icon: Call02Icon, label: 'Phone', val: customer.phone },
    { icon: Building03Icon, label: 'Company', val: customer.companyName },
    { icon: Location01Icon, label: 'Address', val: customer.address },
    { icon: Calendar03Icon, label: 'Customer Since', val: fmtDate(customer.createdAt) },
  ].filter((r) => r.val);

  const statItems = [
    {
      label: 'Total Sales',
      value: `PKR ${fmt(customer.totalSales)}`,
      icon: Wallet01Icon,
      tone: 'brand',
    },
    {
      label: 'Total Paid',
      value: `PKR ${fmt(customer.totalPaid)}`,
      icon: MoneyReceive01Icon,
      tone: 'success',
    },
    {
      label: 'Total Due',
      value: `PKR ${fmt(totalDue)}`,
      icon: CreditCardIcon,
      tone: hasDue ? 'danger' : 'success',
    },
    {
      label: 'Invoices',
      value: `${customer.saleCount ?? sales.length}`,
      icon: Invoice01Icon,
      tone: 'default',
    },
  ];

  const columns = [
    {
      key: 'invoice',
      header: 'Invoice',
      render: (sale) => (
        <span className="font-mono text-caption font-semibold text-t-primary">
          {sale.invoiceNumber || `INV-${sale._id?.slice(-5).toUpperCase()}`}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (sale) => <span className="text-body-2 text-t-secondary">{fmtDate(sale.createdAt)}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (sale) => (
        <span className="font-semibold text-t-primary tabular-nums">PKR {fmt(sale.totalAmount)}</span>
      ),
    },
    {
      key: 'paid',
      header: 'Paid',
      align: 'right',
      render: (sale) => (
        <span className="text-[#1E7B3A] dark:text-[#3DBE63] font-medium tabular-nums">
          PKR {fmt(sale.paidAmount)}
        </span>
      ),
    },
    {
      key: 'due',
      header: 'Due',
      align: 'right',
      render: (sale) => {
        const due = sale.dueAmount || 0;
        return due > 0 ? (
          <Label variant="red">PKR {fmt(due)}</Label>
        ) : (
          <span className="text-caption text-t-tertiary">Settled</span>
        );
      },
    },
    {
      key: 'arrow',
      header: '',
      align: 'right',
      render: () => <HugeIcon icon={ArrowRight01Icon} size={16} tone="muted" />,
    },
  ];

  return (
    <>
      <ContentArea>
        {/* Entity Banner */}
        <Card noPadding className="overflow-hidden">
          <div className="bg-gradient-to-r from-[#0B4D94] to-[#083B74] px-6 py-6 max-md:px-4 max-md:py-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="flex items-center justify-center size-16 sm:size-18 rounded-3xl bg-white/15 border border-white/25 text-white font-bold text-2xl shrink-0">
                  {getInitial(customer.name)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-h5 sm:text-h4 font-bold text-white truncate">{customer.name}</h2>
                  {customer.companyName && (
                    <p className="text-body-2 text-white/85 truncate mt-0.5">{customer.companyName}</p>
                  )}
                  {customer.phone && (
                    <p className="text-caption text-white/75 mt-0.5">{customer.phone}</p>
                  )}
                </div>
              </div>
              <Label variant={hasDue ? 'red' : 'green'}>
                {hasDue ? 'Outstanding Due' : 'All Clear'}
              </Label>
            </div>
          </div>
        </Card>

        {/* KPI Strip */}
        <StatStrip items={statItems} />

        {/* Contact Details & Payment Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card title="Contact Details" subtitle="Registered business & delivery info" icon={UserIcon}>
            {infoRows.length > 0 ? (
              <div className="space-y-3.5">
                {infoRows.map(({ icon, label, val }) => (
                  <div key={label} className="flex items-start gap-3">
                    <div className="flex items-center justify-center size-9 rounded-xl bg-b-surface1 border border-s-subtle shrink-0 mt-0.5">
                      <HugeIcon icon={icon} size={16} tone="brand" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-caption font-semibold text-t-tertiary uppercase tracking-wider">
                        {label}
                      </p>
                      <p className="text-body-2 font-medium text-t-primary mt-0.5 break-words">{val}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-body-2 text-t-tertiary">No additional contact information recorded.</p>
            )}
          </Card>

          <Card title="Payment Status" subtitle="Account receivable summary" icon={CreditCardIcon}>
            {hasDue ? (
              <AlertBox
                variant="danger"
                icon={AlertDiamondIcon}
                title={`Outstanding Balance: PKR ${fmt(totalDue)}`}
                description={`Pending across ${pendingSalesCount} invoice(s).`}
                action={
                  <Button
                    size="sm"
                    variant="primary"
                    icon={MoneyReceive01Icon}
                    onClick={() => navigate('/payments?receive=1')}
                  >
                    Receive
                  </Button>
                }
              />
            ) : (
              <AlertBox
                variant="success"
                icon={CheckmarkCircle02Icon}
                title="All Clear"
                description="This customer has no outstanding dues."
              />
            )}
          </Card>
        </div>

        {/* Sales History */}
        <Card
          title="Sales History"
          subtitle={`${sales.length} invoice(s) recorded`}
          icon={Invoice01Icon}
          noPadding
        >
          <DataTable
            columns={columns}
            rows={pagedSales}
            rowKey="_id"
            onRowClick={(sale) => navigate(`/sales/${sale._id}`)}
            emptyState={{
              icon: Invoice01Icon,
              title: 'No sales recorded yet',
              description: 'Invoices created for this customer will appear here.',
            }}
            renderMobileCard={(sale) => {
              const due = sale.dueAmount || 0;
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-caption font-bold text-t-primary">
                      {sale.invoiceNumber || `INV-${sale._id?.slice(-5).toUpperCase()}`}
                    </span>
                    {due > 0 ? (
                      <Label variant="red">Due PKR {fmt(due)}</Label>
                    ) : (
                      <Label variant="green">Settled</Label>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-caption text-t-secondary">
                    <span>{fmtDate(sale.createdAt)}</span>
                    <span className="font-semibold text-t-primary tabular-nums">
                      Total PKR {fmt(sale.totalAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-caption">
                    <span className="text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
                      Paid PKR {fmt(sale.paidAmount)}
                    </span>
                    <HugeIcon icon={ArrowRight01Icon} size={15} tone="muted" />
                  </div>
                </div>
              );
            }}
          />

          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-s-subtle">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={sales.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </Card>
      </ContentArea>

      {/* Edit SlideOver */}
      <SlideOverModal
        open={showEdit}
        onClose={() => {
          setShowEdit(false);
          setEditErr(null);
        }}
        title="Edit Customer"
        subtitle={customer.name}
        icon={PencilEdit02Icon}
        footer={
          <>
            <Button
              variant="stroke"
              onClick={() => {
                setShowEdit(false);
                setEditErr(null);
              }}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" form="customer-detail-edit-form" variant="primary" loading={saving}>
              Save Changes
            </Button>
          </>
        }
      >
        <form id="customer-detail-edit-form" onSubmit={handleEdit} className="space-y-4">
          {editErr && <AlertBox variant="danger" title="Save Failed" description={editErr} />}
          <CustomerFormFields form={editForm} onChange={setEditForm} disabled={saving} />
        </form>
      </SlideOverModal>

      {/* Delete Confirmation */}
      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete Customer"
        subtitle={customer.name}
        message={`Are you sure you want to delete "${customer.name}"? This action cannot be undone.`}
        confirmLabel="Delete Customer"
        variant="danger"
        loading={deleting}
      />

      {showReport && <CustomerReportModal customer={customer} onClose={() => setShowReport(false)} />}
    </>
  );
}
