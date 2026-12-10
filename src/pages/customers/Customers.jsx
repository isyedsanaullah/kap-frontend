import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Add01Icon,
  Copy01Icon,
  MoneyReceive01Icon,
  PencilEdit02Icon,
  Tick02Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { cacheCustomer, getCachedCustomers } from '../../db/localDB';
import { usePageHeader } from '../../context/headerContext';
import { Button, Card, Label, SlideOverModal, Switch } from '../../components/ui';
import FilterToolbar from '../../components/shared/FilterToolbar';
import TableHeader from '../../components/shared/TableHeader';
import DataTable from '../../components/shared/DataTable';
import Pagination from '../../components/shared/Pagination';
import AlertBox from '../../components/shared/AlertBox';
import { HugeIcon } from '../../components/icons/HugeIcon';
import { useToast } from '../../components/shared/toastContext';
import CustomerFormFields from '../../features/customers/components/CustomerFormFields';
import ReceivePaymentForm from '../../features/customers/components/ReceivePaymentForm';

const PAGE_SIZE = 12;
const fmt = (v) => (Number(v) || 0).toLocaleString();
const getInitials = (name) =>
  name
    ? name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : '?';

export default function Customers() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();
  const { toast } = useToast();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dueOnly, setDueOnly] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState(null);

  /* ── modal states ── */
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  /* ── form states ── */
  const [addForm, setAddForm] = useState({ name: '', phone: '', address: '', companyName: '' });
  const [editForm, setEditForm] = useState({ name: '', phone: '', address: '', companyName: '' });
  const [receiveForm, setReceiveForm] = useState({ amount: '', paymentMethod: 'Cash', note: '' });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [receiving, setReceiving] = useState(false);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (!navigator.onLine) {
        const cached = await getCachedCustomers();
        setCustomers(Array.isArray(cached) ? cached : []);
        return;
      }
      const res = await service.getCustomersForSale();
      const list = Array.isArray(res?.customers) ? res.customers : Array.isArray(res) ? res : [];
      setCustomers(list);
    } catch (err) {
      const cached = await getCachedCustomers().catch(() => []);
      if (Array.isArray(cached) && cached.length > 0) {
        setCustomers(cached);
      } else {
        setError(err.response?.data?.message || 'Failed to fetch customers');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Open Add Customer drawer if launched from Quick Actions (?add=1), stripping only `add`
  useEffect(() => {
    if (searchParams.get('add') !== '1') return undefined;
    const t = setTimeout(() => {
      setShowAddModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }, 0);
    return () => clearTimeout(t);
  }, [searchParams, setSearchParams]);

  const filteredCustomers = useMemo(() => {
    let list = customers;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.phone?.toLowerCase().includes(q) ||
          c.companyName?.toLowerCase().includes(q) ||
          c.address?.toLowerCase().includes(q)
      );
    }
    if (dueOnly) list = list.filter((c) => (c.dueRemainings || 0) > 0);
    return list;
  }, [search, dueOnly, customers]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedCustomers = filteredCustomers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCopyPhone = (e, phone, id) => {
    e.stopPropagation();
    if (!phone) return;
    navigator.clipboard?.writeText(phone);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  /* ── add customer ── */
  const handleAdd = async (e) => {
    e.preventDefault();
    if (!addForm.name.trim()) return setError('Name is required');

    if (!isOnline) {
      const localId = `draft_cust_${Date.now()}`;
      await cacheCustomer({
        ...addForm,
        _id: localId,
        _isDraft: true,
        createdAt: new Date().toISOString(),
        dueRemainings: 0,
      });
      await addDraft(
        DRAFT_TYPES.CREATE_CUSTOMER,
        { ...addForm, _tempId: localId },
        `New Customer: ${addForm.name}`
      );
      setShowAddModal(false);
      setAddForm({ name: '', phone: '', address: '', companyName: '' });
      toast.info('Saved customer as offline draft');
      return;
    }

    try {
      setAdding(true);
      const created = await service.createCustomer(addForm);
      await cacheCustomer(created);
      await fetchCustomers();
      setShowAddModal(false);
      setAddForm({ name: '', phone: '', address: '', companyName: '' });
      toast.success('Customer added successfully');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add customer');
    } finally {
      setAdding(false);
    }
  };

  /* ── edit customer ── */
  const openEdit = (c) => {
    setSelectedCustomer(c);
    setEditForm({ name: c.name || '', phone: c.phone || '', address: c.address || '', companyName: c.companyName || '' });
    setShowEditModal(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) return setError('Name is required');
    try {
      setEditing(true);
      await service.updateCustomer(selectedCustomer._id, editForm);
      await fetchCustomers();
      setShowEditModal(false);
      toast.success('Customer updated');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update customer');
    } finally {
      setEditing(false);
    }
  };

  /* ── receive payment ── */
  const openReceive = (c) => {
    setSelectedCustomer(c);
    setReceiveForm({ amount: '', paymentMethod: 'Cash', note: '' });
    setShowReceiveModal(true);
  };

  const handleReceive = async (e) => {
    e.preventDefault();
    if (!receiveForm.amount || Number(receiveForm.amount) <= 0) return setError('Enter a valid amount');

    const paymentData = {
      customerId: selectedCustomer._id,
      amount: Number(receiveForm.amount),
      paymentMethod: receiveForm.paymentMethod,
      note: receiveForm.note,
    };

    if (!isOnline) {
      await addDraft(
        DRAFT_TYPES.RECEIVE_PAYMENT,
        paymentData,
        `Receive PKR ${Number(receiveForm.amount).toLocaleString()} from ${selectedCustomer.name}`
      );
      setShowReceiveModal(false);
      toast.info('Payment saved as offline draft');
      return;
    }

    try {
      setReceiving(true);
      await service.receivePayment(paymentData);
      await fetchCustomers();
      setShowReceiveModal(false);
      toast.success('Payment recorded');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to receive payment');
    } finally {
      setReceiving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Customer',
      render: (c) => {
        const hasDue = (c.dueRemainings || 0) > 0;
        return (
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`size-10 rounded-2xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                hasDue
                  ? 'bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#F87171] border-[#DC2626]/25'
                  : 'bg-[#289A48]/10 text-[#1E7B3A] dark:text-[#3DBE63] border-[#289A48]/25'
              }`}
            >
              {getInitials(c.name)}
            </div>
            <div className="min-w-0 max-w-xs">
              <p className="font-semibold text-t-primary truncate group-hover:text-[var(--accent-text)] transition-colors">
                {c.name || 'Unnamed'}
              </p>
              <p className="text-caption text-t-tertiary truncate">{c.companyName || c.address || '—'}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'phone',
      header: 'Phone',
      hideBelow: 'md',
      render: (c) => (
        <div className="group/phone inline-flex items-center gap-1.5 text-caption font-mono text-t-secondary">
          <span>{c.phone || '—'}</span>
          {c.phone && (
            <button
              type="button"
              onClick={(e) => handleCopyPhone(e, c.phone, c._id)}
              aria-label={`Copy ${c.name} phone`}
              className="opacity-0 group-hover/phone:opacity-100 p-1 rounded-md hover:bg-b-surface1 transition-all cursor-pointer"
            >
              <HugeIcon
                icon={copiedId === c._id ? Tick02Icon : Copy01Icon}
                size={14}
                tone={copiedId === c._id ? 'success' : 'default'}
              />
            </button>
          )}
        </div>
      ),
    },
    {
      key: 'due',
      header: 'Due Balance',
      align: 'right',
      render: (c) => {
        const due = Number(c.dueRemainings) || 0;
        return (
          <Label variant={due > 0 ? 'red' : 'green'} className="font-mono tabular-nums">
            PKR {fmt(due)}
          </Label>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="inline-flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          {(c.dueRemainings || 0) > 0 && (
            <Button size="xs" variant="success" icon={MoneyReceive01Icon} onClick={() => openReceive(c)}>
              Receive
            </Button>
          )}
          <Button size="sm" isCircle variant="white" aria-label={`Edit ${c.name}`} onClick={() => openEdit(c)}>
            <HugeIcon icon={PencilEdit02Icon} size={15} tone="inherit" />
          </Button>
        </div>
      ),
    },
  ];

  usePageHeader({
    title: 'Customers',
    onRefresh: fetchCustomers,
    refreshing: loading,
    primaryAction: {
      label: 'Add Customer',
      shortLabel: 'Add',
      icon: Add01Icon,
      onClick: () => setShowAddModal(true),
    },
  });

  return (
    <div className="space-y-5">
      <FilterToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search name, phone, company, address..."
        hasActiveFilters={Boolean(search || dueOnly)}
        onReset={() => {
          setSearch('');
          setDueOnly(false);
          setCurrentPage(1);
        }}
      >
        <div className="h-12 px-4 rounded-3xl bg-b-surface2 border border-s-subtle shadow-widget flex items-center">
          <Switch
            checked={dueOnly}
            onChange={(val) => {
              setDueOnly(val);
              setCurrentPage(1);
            }}
            label="Due only"
          />
        </div>
      </FilterToolbar>

      {error && (
        <AlertBox
          variant="danger"
          title="Customer Error"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      <Card noPadding>
        <TableHeader title="Customer Directory" totalCount={filteredCustomers.length} />
        <DataTable
          rows={pagedCustomers}
          columns={columns}
          loading={loading}
          onRowClick={(c) => navigate(`/customers/${c._id}`)}
          emptyState={{
            icon: UserGroupIcon,
            title: 'No customers found',
            description: search || dueOnly ? 'Try clearing your filters.' : 'Add your first customer to begin tracking sales.',
            actionLabel: search || dueOnly ? 'Clear filters' : 'Add Customer',
            onAction:
              search || dueOnly
                ? () => {
                    setSearch('');
                    setDueOnly(false);
                  }
                : () => setShowAddModal(true),
          }}
          renderMobileCard={(c) => {
            const due = Number(c.dueRemainings) || 0;
            return (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`size-10 rounded-2xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                        due > 0
                          ? 'bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#F87171] border-[#DC2626]/25'
                          : 'bg-[#289A48]/10 text-[#1E7B3A] dark:text-[#3DBE63] border-[#289A48]/25'
                      }`}
                    >
                      {getInitials(c.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-t-primary truncate">{c.name || 'Unnamed'}</p>
                      <p className="text-caption font-mono text-t-secondary truncate">{c.phone || 'No phone'}</p>
                    </div>
                  </div>
                  <Label variant={due > 0 ? 'red' : 'green'} className="font-mono tabular-nums shrink-0">
                    PKR {fmt(due)}
                  </Label>
                </div>

                {(c.companyName || c.address) && (
                  <p className="text-caption text-t-tertiary truncate">{c.companyName || c.address}</p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                  <Button size="xs" variant="stroke" icon={PencilEdit02Icon} onClick={() => openEdit(c)}>
                    Edit
                  </Button>
                  {due > 0 && (
                    <Button size="xs" variant="success" icon={MoneyReceive01Icon} onClick={() => openReceive(c)}>
                      Receive ₨
                    </Button>
                  )}
                </div>
              </div>
            );
          }}
        />
      </Card>

      {!loading && filteredCustomers.length > PAGE_SIZE && (
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredCustomers.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Add Customer Drawer */}
      <SlideOverModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Customer"
        subtitle="Create a customer account"
        icon={UserGroupIcon}
        footer={
          <>
            <Button variant="stroke" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-customer-form" variant="primary" loading={adding}>
              Add Customer
            </Button>
          </>
        }
      >
        <form id="add-customer-form" onSubmit={handleAdd}>
          <CustomerFormFields form={addForm} onChange={setAddForm} disabled={adding} />
        </form>
      </SlideOverModal>

      {/* Edit Customer Drawer */}
      <SlideOverModal
        open={showEditModal && Boolean(selectedCustomer)}
        onClose={() => setShowEditModal(false)}
        title="Edit Customer"
        subtitle={selectedCustomer?.name}
        icon={PencilEdit02Icon}
        footer={
          <>
            <Button variant="stroke" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-customer-form" variant="primary" loading={editing}>
              Save Changes
            </Button>
          </>
        }
      >
        <form id="edit-customer-form" onSubmit={handleEdit}>
          <CustomerFormFields form={editForm} onChange={setEditForm} disabled={editing} />
        </form>
      </SlideOverModal>

      {/* Receive Payment Drawer */}
      <SlideOverModal
        open={showReceiveModal && Boolean(selectedCustomer)}
        onClose={() => setShowReceiveModal(false)}
        title="Receive Payment"
        subtitle={selectedCustomer?.name}
        icon={MoneyReceive01Icon}
        footer={
          <>
            <Button variant="stroke" onClick={() => setShowReceiveModal(false)}>
              Cancel
            </Button>
            <Button type="submit" form="receive-payment-form" variant="success" loading={receiving}>
              Confirm Payment
            </Button>
          </>
        }
      >
        <form id="receive-payment-form" onSubmit={handleReceive}>
          <ReceivePaymentForm customer={selectedCustomer} form={receiveForm} onChange={setReceiveForm} disabled={receiving} />
        </form>
      </SlideOverModal>
    </div>
  );
}
