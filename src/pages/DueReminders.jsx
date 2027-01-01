// src/pages/DueReminders.jsx
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertDiamondIcon,
  ArrowRight01Icon,
  Call02Icon,
  CheckmarkCircle02Icon,
  Invoice01Icon,
  MoneyReceive01Icon,
  Wallet01Icon,
  WhatsappIcon,
} from '@hugeicons/core-free-icons';
import service from '../api/service';
import { getMeta } from '../db/localDB';
import ContentArea from '../components/layout/ContentArea';
import { usePageHeader } from '../context/headerContext';
import { Button, Card, Label, Select } from '../components/ui';
import { AlertBox } from '../components/shared/AlertBox';
import { DataTable } from '../components/shared/DataTable';
import { FilterToolbar } from '../components/shared/FilterToolbar';
import { Pagination } from '../components/shared/Pagination';
import { SearchBar } from '../components/shared/SearchBar';
import { StatStrip } from '../components/shared/StatStrip';
import { HugeIcon } from '../components/icons/HugeIcon';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const PAGE_SIZE = 12;

const urgency = (lastDueDate) => {
  if (!lastDueDate) return { label: 'No Date', variant: 'gray', days: null, group: 'no-date' };
  const diff = Math.ceil((new Date(lastDueDate) - new Date()) / 86400000);
  if (diff < 0) return { label: `Overdue (${Math.abs(diff)}d)`, variant: 'red', days: diff, group: 'overdue' };
  if (diff <= 2) return { label: 'Coming Due', variant: 'yellow', days: diff, group: 'coming' };
  return { label: `Due in ${diff}d`, variant: 'blue', days: diff, group: 'upcoming' };
};

const toWhatsAppUrl = (phone, name, dueAmt, shopLabel = 'our shop') => {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `92${digits.slice(1)}` : digits;
  const msg = encodeURIComponent(
    `Assalam-o-Alaikum ${name || ''}, a friendly reminder that PKR ${fmt(dueAmt)} is due on your ${shopLabel} account. Thank you.`
  );
  return `https://wa.me/${intl}?text=${msg}`;
};

export default function DueReminders() {
  const navigate = useNavigate();
  const [sales, setSales] = useState([]);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('overdue'); // overdue | amount | date
  const [currentPage, setCurrentPage] = useState(1);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const cachedComp = await getMeta('company_profile').catch(() => null);
      if (cachedComp) setCompany((prev) => prev || cachedComp);
      const [salesRes, compRes] = await Promise.allSettled([
        service.getSales(),
        navigator.onLine ? service.getCompany?.() : Promise.resolve(null),
      ]);
      if (salesRes.status === 'fulfilled') {
        const res = salesRes.value;
        const list = Array.isArray(res) ? res : Array.isArray(res?.sales) ? res.sales : [];
        setSales(list.filter((s) => Number(s.totalAmount) - Number(s.paidAmount) > 0));
      } else {
        throw salesRes.reason;
      }
      if (compRes.status === 'fulfilled' && compRes.value) {
        setCompany(compRes.value);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load due reminders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  usePageHeader({
    title: 'Due Reminders',
    onRefresh: load,
    refreshing: loading,
    primaryAction: {
      label: 'Receive Payment',
      shortLabel: 'Receive',
      icon: MoneyReceive01Icon,
      onClick: () => navigate('/payment-history?receive=1'),
    },
  });

  const filtered = sales.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.customer?.name?.toLowerCase().includes(q) ||
      s.customer?.phone?.includes(q) ||
      s.invoiceNumber?.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    const dueA = Number(a.totalAmount) - Number(a.paidAmount);
    const dueB = Number(b.totalAmount) - Number(b.paidAmount);
    if (sortBy === 'amount') return dueB - dueA;
    if (sortBy === 'date') return new Date(a.lastDueDate || 0) - new Date(b.lastDueDate || 0);
    const daysA = a.lastDueDate ? Math.ceil((new Date(a.lastDueDate) - new Date()) / 86400000) : 999;
    const daysB = b.lastDueDate ? Math.ceil((new Date(b.lastDueDate) - new Date()) / 86400000) : 999;
    return daysA - daysB;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paged = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totalDue = filtered.reduce((s, sale) => s + (Number(sale.totalAmount) - Number(sale.paidAmount)), 0);
  const overdueCount = filtered.filter((s) => s.lastDueDate && new Date(s.lastDueDate) < new Date()).length;

  const statItems = [
    {
      label: 'Pending Sales',
      value: filtered.length,
      icon: Invoice01Icon,
      tone: 'brand',
    },
    {
      label: 'Overdue',
      value: overdueCount,
      icon: AlertDiamondIcon,
      tone: overdueCount > 0 ? 'danger' : 'success',
    },
    {
      label: 'Total Due',
      value: `PKR ${fmt(totalDue)}`,
      icon: Wallet01Icon,
      tone: totalDue > 0 ? 'warning' : 'success',
    },
  ];

  const columns = [
    {
      key: 'customer',
      header: 'Customer',
      render: (sale) => (
        <div className="min-w-0">
          <p className="font-semibold text-t-primary truncate">{sale.customer?.name || 'Cash Sale'}</p>
          {sale.customer?.phone && <p className="text-caption text-t-secondary">{sale.customer.phone}</p>}
        </div>
      ),
    },
    {
      key: 'urgency',
      header: 'Urgency',
      render: (sale) => {
        const u = urgency(sale.lastDueDate);
        return <Label variant={u.variant}>{u.label}</Label>;
      },
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      hideBelow: 'md',
      render: (sale) => <span className="font-mono text-t-secondary tabular-nums">PKR {fmt(sale.totalAmount)}</span>,
    },
    {
      key: 'paid',
      header: 'Paid',
      align: 'right',
      hideBelow: 'lg',
      render: (sale) => (
        <span className="font-mono text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">PKR {fmt(sale.paidAmount)}</span>
      ),
    },
    {
      key: 'due',
      header: 'Due Balance',
      align: 'right',
      render: (sale) => {
        const due = Number(sale.totalAmount) - Number(sale.paidAmount);
        return (
          <span className="font-mono font-bold text-[#B91C1C] dark:text-[#F87171] tabular-nums">
            PKR {fmt(due)}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (sale) => {
        const due = Number(sale.totalAmount) - Number(sale.paidAmount);
        const phone = sale.customer?.phone;
        const shopLabel = company?.shortcut?.trim() || company?.shopName?.trim() || 'our shop';
        const waUrl = toWhatsAppUrl(phone, sale.customer?.name, due, shopLabel);
        return (
          <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            {phone && (
              <a
                href={`tel:${phone}`}
                aria-label={`Call ${sale.customer?.name || 'customer'}`}
                className="flex items-center justify-center size-8 rounded-full bg-b-surface1 border border-s-subtle text-t-secondary hover:text-primary-01 transition-colors"
              >
                <HugeIcon icon={Call02Icon} size={15} tone="inherit" />
              </a>
            )}
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp ${sale.customer?.name || 'customer'}`}
                className="flex items-center justify-center size-8 rounded-full bg-[#289A48]/12 border border-[#289A48]/25 text-[#1E7B3A] dark:text-[#3DBE63] hover:bg-[#289A48]/20 transition-colors"
              >
                <HugeIcon icon={WhatsappIcon} size={15} tone="inherit" />
              </a>
            )}
            <Button
              type="button"
              variant="stroke"
              size="xs"
              iconRight={ArrowRight01Icon}
              onClick={() => navigate(`/sales/${sale._id}`)}
            >
              View Sale
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <ContentArea>
      <StatStrip items={statItems} />

      <FilterToolbar>
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          placeholder="Search customer name, phone, invoice..."
          className="flex-1 min-w-[220px]"
        />

        <div className="w-full sm:w-56">
          <Select
            aria-label="Sort due reminders"
            value={sortBy}
            onChange={(val) => setSortBy(val)}
            options={[
              { value: 'overdue', label: 'Most Overdue First' },
              { value: 'amount', label: 'Highest Amount First' },
              { value: 'date', label: 'Due Date (Ascending)' },
            ]}
          />
        </div>
      </FilterToolbar>

      {error && <AlertBox variant="danger" title="Error Loading Dues" description={error} />}

      <Card noPadding>
        <DataTable
          columns={columns}
          rows={paged}
          rowKey="_id"
          loading={loading}
          onRowClick={(sale) => navigate(`/sales/${sale._id}`)}
          emptyState={{
            icon: CheckmarkCircle02Icon,
            title: 'All clear!',
            description: 'No pending dues match your filter.',
          }}
          renderMobileCard={(sale) => {
            const due = Number(sale.totalAmount) - Number(sale.paidAmount);
            const u = urgency(sale.lastDueDate);
            const phone = sale.customer?.phone;
            const waUrl = toWhatsAppUrl(phone, sale.customer?.name, due);

            return (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sub-title-2 font-bold text-t-primary truncate">
                      {sale.customer?.name || 'Cash Sale'}
                    </p>
                    {phone && <p className="text-caption text-t-secondary">{phone}</p>}
                  </div>
                  <Label variant={u.variant}>{u.label}</Label>
                </div>

                <div className="grid grid-cols-3 gap-2 text-caption bg-b-surface1 p-2.5 rounded-2xl border border-s-subtle">
                  <div>
                    <span className="text-t-tertiary block">Total</span>
                    <span className="font-mono font-semibold text-t-primary tabular-nums">PKR {fmt(sale.totalAmount)}</span>
                  </div>
                  <div>
                    <span className="text-t-tertiary block">Paid</span>
                    <span className="font-mono font-semibold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
                      PKR {fmt(sale.paidAmount)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-t-tertiary block">Due</span>
                    <span className="font-mono font-bold text-[#B91C1C] dark:text-[#F87171] tabular-nums">
                      PKR {fmt(due)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2">
                    {phone && (
                      <a
                        href={`tel:${phone}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-b-surface1 border border-s-subtle text-caption font-semibold text-t-primary"
                      >
                        <HugeIcon icon={Call02Icon} size={14} tone="brand" />
                        Call
                      </a>
                    )}
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#289A48]/12 border border-[#289A48]/25 text-caption font-semibold text-[#1E7B3A] dark:text-[#3DBE63]"
                      >
                        <HugeIcon icon={WhatsappIcon} size={14} tone="inherit" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="stroke"
                    size="xs"
                    iconRight={ArrowRight01Icon}
                    onClick={() => navigate(`/sales/${sale._id}`)}
                  >
                    View Sale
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
              totalItems={sorted.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </Card>
    </ContentArea>
  );
}
