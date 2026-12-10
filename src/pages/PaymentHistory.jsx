// src/pages/PaymentHistory.jsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  Add01Icon,
  CreditCardIcon,
  File02Icon,
  FileSpreadsheetIcon,
  MoneyReceive01Icon,
  Pdf01Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import service from '../api/service';
import { getCachedCustomers, getCachedPayments, getMeta } from '../db/localDB';
import ContentArea from '../components/layout/ContentArea';
import { usePageHeader } from '../context/headerContext';
import { Button, Card, Label } from '../components/ui';
import { AlertBox } from '../components/shared/AlertBox';
import { EmptyState } from '../components/shared/EmptyState';
import { FullPageLoader } from '../components/shared/Loaders';
import { Pagination } from '../components/shared/Pagination';
import { StatStrip } from '../components/shared/StatStrip';
import { useToast } from '../components/shared/toastContext';
import PaymentFiltersCard from '../features/payments/components/PaymentFiltersCard';
import PaymentEventRow from '../features/payments/components/PaymentEventRow';
import ReceivePaymentModal from '../features/payments/components/ReceivePaymentModal';
import { generatePaymentsPDFClient } from '../utils/paymentPdfExport';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

const toYMD = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const calculateLastNMonthsRange = (nMonths) => {
  const num = Math.max(1, parseInt(nMonths, 10) || 1);
  const now = new Date();
  const end = now;

  const targetDate = new Date(now.getFullYear(), now.getMonth() - num, 1);
  const maxDaysInTargetMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(now.getDate(), maxDaysInTargetMonth);
  const start = new Date(targetDate.getFullYear(), targetDate.getMonth(), safeDay);

  return { startDate: toYMD(start), endDate: toYMD(end) };
};

const calculateSpecificMonthRange = (year, monthIndex) => {
  const y = parseInt(year, 10);
  const m = parseInt(monthIndex, 10);
  const start = new Date(y, m, 1);
  const lastDay = new Date(y, m + 1, 0).getDate();
  const end = new Date(y, m, lastDay);

  const now = new Date();
  const isCurrentMonth = now.getFullYear() === y && now.getMonth() === m;

  return { startDate: toYMD(start), endDate: toYMD(end), isCurrentMonth, lastDay };
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/* Group raw PaymentHistory records by paymentBatchId */
function groupPayments(list) {
  const map = new Map();
  list.forEach((p) => {
    const minute = new Date(p.createdAt).toISOString().slice(0, 16);
    const key = p.paymentBatchId || (p._id ? p._id.toString() : `${p.customer?._id}-${minute}`);
    if (!map.has(key)) {
      map.set(key, {
        batchId: key,
        id: p._id,
        customer: p.customer,
        paymentMethod: p.paymentMethod,
        receivedBy: p.receivedBy,
        note: p.note,
        date: p.paymentDate || p.createdAt,
        totalAmount: 0,
        allocations: [],
      });
    }
    const g = map.get(key);
    g.totalAmount += p.appliedAmount || 0;
    g.allocations.push(p);
  });
  return Array.from(map.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
}

export default function PaymentHistory() {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonthIdx = currentDate.getMonth();

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  // Filter Mode: 'lastN' | 'specificMonth'
  const [filterMode, setFilterMode] = useState('lastN');
  const [nMonths, setNMonths] = useState(1);
  const [customNInput, setCustomNInput] = useState('1');
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthIdx);
  const [paymentMethod, setPaymentMethod] = useState('');

  // Pagination (25 payments per page)
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 25;

  // Data State
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [expandedBatch, setExpandedBatch] = useState(null);
  const [error, setError] = useState(null);

  const [receiveForm, setReceiveForm] = useState({
    customerId: '',
    amount: '',
    paymentMethod: 'Cash',
    note: '',
  });

  // Consume ?receive=1 and strip ONLY the `receive` key via setSearchParams
  useEffect(() => {
    if (searchParams.get('receive') !== '1') return;
    const timer = setTimeout(() => {
      setShowReceiveModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete('receive');
      setSearchParams(next, { replace: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [searchParams, setSearchParams]);

  // Surface route flash messages via ToastProvider
  useEffect(() => {
    if (!location.state?.message) return;
    const msg = location.state.message;
    const timer = setTimeout(() => {
      toast.success(msg);
      window.history.replaceState({}, document.title);
    }, 0);
    return () => clearTimeout(timer);
  }, [location.state, toast]);

  const activeDateRange = useMemo(() => {
    if (filterMode === 'lastN') return calculateLastNMonthsRange(nMonths);
    return calculateSpecificMonthRange(selectedYear, selectedMonth);
  }, [filterMode, nMonths, selectedYear, selectedMonth]);

  const fetchCustomers = async () => {
    if (!navigator.onLine) {
      const cached = await getCachedCustomers().catch(() => []);
      setCustomers((cached || []).filter((c) => (c.dueRemainings || 0) > 0));
      return;
    }
    const res = await service.getCustomers().catch(async () => getCachedCustomers().catch(() => null));
    if (!res) return;
    const list = Array.isArray(res?.customers) ? res.customers : Array.isArray(res) ? res : [];
    setCustomers(list.filter((c) => (c.dueRemainings || 0) > 0));
  };

  const fetchCompany = async () => {
    try {
      if (!navigator.onLine) {
        const cached = await getMeta('company_profile').catch(() => null);
        if (cached) setCompany(cached);
        return;
      }
      const res = await service.getCompany();
      setCompany(res?.company || res);
    } catch {
      const cached = await getMeta('company_profile').catch(() => null);
      if (cached) setCompany(cached);
    }
  };

  const loadOfflinePayments = useCallback(async () => {
    const cached = await getCachedPayments().catch(() => []);
    const startMs = activeDateRange.startDate
      ? new Date(`${activeDateRange.startDate}T00:00:00.000Z`).getTime()
      : null;
    const endMs = activeDateRange.endDate
      ? new Date(`${activeDateRange.endDate}T23:59:59.999Z`).getTime()
      : null;

    return (cached || []).filter((p) => {
      if (paymentMethod && p.paymentMethod !== paymentMethod) return false;
      const t = new Date(p.paymentDate || p.createdAt).getTime();
      if (startMs && t < startMs) return false;
      if (endMs && t > endMs) return false;
      return true;
    });
  }, [activeDateRange.startDate, activeDateRange.endDate, paymentMethod]);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (!navigator.onLine) {
        setPayments(await loadOfflinePayments());
        return;
      }
      const params = {
        startDate: activeDateRange.startDate,
        endDate: activeDateRange.endDate,
        limit: 10000,
        getAll: 'true',
      };
      if (paymentMethod) params.paymentMethod = paymentMethod;

      const res = await service.getAllPayments(params);
      const list = Array.isArray(res?.payments) ? res.payments : Array.isArray(res) ? res : [];
      setPayments(list);
    } catch (err) {
      const offlineList = await loadOfflinePayments().catch(() => []);
      if (offlineList.length > 0) {
        setPayments(offlineList);
      } else {
        setError(err.response?.data?.message || 'Failed to fetch payments');
      }
    } finally {
      setLoading(false);
    }
  }, [activeDateRange.startDate, activeDateRange.endDate, paymentMethod, loadOfflinePayments]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    fetchCustomers();
    fetchCompany();
  }, []);

  const handleFilterModeChange = (mode) => {
    setFilterMode(mode);
    setCurrentPage(1);
  };

  const handleQuickNChange = (n) => {
    setNMonths(n);
    setCustomNInput(String(n));
    setCurrentPage(1);
  };

  const handleCustomNSubmit = (e) => {
    e.preventDefault();
    const parsed = parseInt(customNInput, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setNMonths(parsed);
      setCurrentPage(1);
    }
  };

  const handleMonthYearChange = (year, monthIdx) => {
    setSelectedYear(year);
    setSelectedMonth(monthIdx);
    setCurrentPage(1);
  };

  const handleMethodChange = (method) => {
    setPaymentMethod(method);
    setCurrentPage(1);
  };

  const handleReceivePayment = async (e) => {
    e.preventDefault();
    try {
      setReceiving(true);
      await service.receivePayment({
        customerId: receiveForm.customerId,
        amount: Number(receiveForm.amount),
        paymentMethod: receiveForm.paymentMethod,
        note: receiveForm.note,
      });
      await fetchPayments();
      await fetchCustomers();
      setShowReceiveModal(false);
      setReceiveForm({ customerId: '', amount: '', paymentMethod: 'Cash', note: '' });
      toast.success('Payment recorded and allocated.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to receive payment';
      setError(msg);
      toast.error(msg);
    } finally {
      setReceiving(false);
    }
  };

  const groups = useMemo(() => groupPayments(payments), [payments]);

  const totalAmt = useMemo(() => groups.reduce((s, g) => s + g.totalAmount, 0), [groups]);
  const cashAmt = useMemo(
    () => groups.filter((g) => g.paymentMethod === 'Cash').reduce((s, g) => s + g.totalAmount, 0),
    [groups]
  );
  const onlineAmt = useMemo(
    () => groups.filter((g) => g.paymentMethod === 'Online').reduce((s, g) => s + g.totalAmount, 0),
    [groups]
  );

  const totalItems = groups.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedGroups = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
    return groups.slice(startIndex, startIndex + PAGE_SIZE);
  }, [groups, safeCurrentPage]);

  const yearOptions = useMemo(() => {
    const list = [];
    for (let y = currentYear; y >= currentYear - 4; y--) list.push(y);
    return list;
  }, [currentYear]);

  const filterDescription = useMemo(() => {
    if (filterMode === 'lastN') {
      const label = nMonths === 1 ? 'Last 1 Month' : nMonths === 2 ? 'Last 2 Months' : `Last ${nMonths} Months`;
      return `${label} (${fmtDate(activeDateRange.startDate)} – ${fmtDate(activeDateRange.endDate)})`;
    }
    const monthName = MONTH_NAMES[selectedMonth];
    const isCur = currentYear === selectedYear && currentMonthIdx === selectedMonth;
    return `${monthName} ${selectedYear}${isCur ? ' (In Progress)' : ''} (${fmtDate(activeDateRange.startDate)} – ${fmtDate(activeDateRange.endDate)})`;
  }, [filterMode, nMonths, selectedMonth, selectedYear, activeDateRange, currentYear, currentMonthIdx]);

  const handleExportPDF = async (exportMode = 'page') => {
    try {
      setExportingPdf(true);
      const isPageMode = exportMode === 'page' && totalPages > 1;
      const targetEvents = isPageMode ? paginatedGroups : groups;

      const periodLabel =
        filterMode === 'lastN'
          ? `last_${nMonths}_months`
          : `${MONTH_NAMES[selectedMonth]}_${selectedYear}`.toLowerCase();
      const pageTag = isPageMode ? `_page_${safeCurrentPage}_of_${totalPages}` : `_all_${groups.length}`;
      const filename = `payments_${periodLabel}${pageTag}_${activeDateRange.startDate}_to_${activeDateRange.endDate}.pdf`;

      generatePaymentsPDFClient({
        paymentEvents: targetEvents,
        startDate: activeDateRange.startDate,
        endDate: activeDateRange.endDate,
        filterDescription,
        company,
        filename,
        currentPage: safeCurrentPage,
        totalPages,
        isCurrentPageOnly: isPageMode,
      });
      toast.success('Payments PDF generated.');
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to export PDF';
      setError(msg);
      toast.error(msg);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      const params = {
        startDate: activeDateRange.startDate,
        endDate: activeDateRange.endDate,
        limit: 10000,
      };
      if (paymentMethod) params.paymentMethod = paymentMethod;

      const blob = await service.exportPayments(params);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `payments_${activeDateRange.startDate}_to_${activeDateRange.endDate}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Payments Excel downloaded.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to export Excel';
      setError(msg);
      toast.error(msg);
    } finally {
      setExportingExcel(false);
    }
  };

  const statItems = [
    {
      label: 'Matching Payments',
      value: totalItems,
      subtitle: `25 per page • ${totalPages} page${totalPages !== 1 ? 's' : ''}`,
      icon: File02Icon,
      tone: 'brand',
    },
    {
      label: 'Total Received',
      value: `PKR ${fmt(totalAmt)}`,
      subtitle: 'Across matching period',
      icon: MoneyReceive01Icon,
      tone: 'success',
    },
    {
      label: 'Cash Received',
      value: `PKR ${fmt(cashAmt)}`,
      subtitle: `${groups.filter((g) => g.paymentMethod === 'Cash').length} payments`,
      icon: Wallet01Icon,
      tone: 'warning',
    },
    {
      label: 'Online Received',
      value: `PKR ${fmt(onlineAmt)}`,
      subtitle: `${groups.filter((g) => g.paymentMethod === 'Online').length} payments`,
      icon: CreditCardIcon,
      tone: 'brand',
    },
  ];

  const exportDisabled = loading || groups.length === 0;
  const exportOptions =
    totalPages > 1
      ? [
          {
            label: `Export Page ${safeCurrentPage} (PDF)`,
            icon: Pdf01Icon,
            onClick: () => handleExportPDF('page'),
            loading: exportingPdf,
            disabled: exportDisabled,
          },
          {
            label: `Export All ${totalItems} (PDF)`,
            icon: Pdf01Icon,
            onClick: () => handleExportPDF('all'),
            loading: exportingPdf,
            disabled: exportDisabled,
          },
          {
            label: 'Export as Excel',
            icon: FileSpreadsheetIcon,
            onClick: handleExportExcel,
            loading: exportingExcel,
            disabled: exportDisabled,
          },
        ]
      : [
          {
            label: 'Export as PDF',
            icon: Pdf01Icon,
            onClick: () => handleExportPDF('all'),
            loading: exportingPdf,
            disabled: exportDisabled,
          },
          {
            label: 'Export as Excel',
            icon: FileSpreadsheetIcon,
            onClick: handleExportExcel,
            loading: exportingExcel,
            disabled: exportDisabled,
          },
        ];

  usePageHeader({
    title: 'Payment History',
    onRefresh: fetchPayments,
    refreshing: loading,
    exportOptions,
    primaryAction: {
      label: 'Receive Payment',
      shortLabel: 'Receive',
      icon: Add01Icon,
      onClick: () => setShowReceiveModal(true),
    },
  });

  return (
    <ContentArea>
      {error && (
        <AlertBox
          variant="danger"
          title="Payment Error"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      <PaymentFiltersCard
        filterMode={filterMode}
        onChangeMode={handleFilterModeChange}
        nMonths={nMonths}
        customNInput={customNInput}
        onChangeCustomN={setCustomNInput}
        onQuickN={handleQuickNChange}
        onSubmitCustomN={handleCustomNSubmit}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        currentMonthIdx={currentMonthIdx}
        currentYear={currentYear}
        monthNames={MONTH_NAMES}
        yearOptions={yearOptions}
        onChangeMonthYear={handleMonthYearChange}
        paymentMethod={paymentMethod}
        onChangeMethod={handleMethodChange}
        filterDescription={filterDescription}
      />

      <StatStrip items={statItems} />

      <Card
        title="Payment Events"
        subtitle={`Page ${safeCurrentPage} of ${totalPages}`}
        icon={MoneyReceive01Icon}
        noPadding
        headContent={
          <div className="flex items-center gap-2">
            <Label variant="blue">{totalItems} total</Label>
          </div>
        }
      >
        {loading ? (
          <div className="py-12">
            <FullPageLoader label={`Loading payments for ${filterDescription}...`} />
          </div>
        ) : totalItems === 0 ? (
          <EmptyState
            icon={File02Icon}
            title="No payments found"
            description={`No payments were recorded in ${filterDescription}. Try another month or wider range.`}
          />
        ) : (
          <div className="divide-y divide-s-subtle">
            {paginatedGroups.map((g) => (
              <PaymentEventRow
                key={g.batchId}
                group={g}
                expanded={expandedBatch === g.batchId}
                onToggle={() => setExpandedBatch(expandedBatch === g.batchId ? null : g.batchId)}
              />
            ))}
          </div>
        )}

        {totalItems > 0 && (
          <div className="px-6 max-md:px-4 py-4 border-t border-s-subtle bg-b-surface1 flex flex-wrap items-center justify-between gap-3">
            <div>
              {totalPages > 1 && (
                <Button
                  type="button"
                  variant="stroke"
                  size="xs"
                  icon={Pdf01Icon}
                  disabled={exportingPdf}
                  onClick={() => handleExportPDF('page')}
                >
                  Export Page {safeCurrentPage} PDF
                </Button>
              )}
            </div>
            <Pagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={PAGE_SIZE}
              onPageChange={(p) => setCurrentPage(p)}
            />
          </div>
        )}
      </Card>

      <ReceivePaymentModal
        open={showReceiveModal}
        customers={customers}
        form={receiveForm}
        onChangeForm={setReceiveForm}
        submitting={receiving}
        onClose={() => setShowReceiveModal(false)}
        onSubmit={handleReceivePayment}
      />
    </ContentArea>
  );
}
