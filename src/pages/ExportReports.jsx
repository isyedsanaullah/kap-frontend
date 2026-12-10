import { useEffect, useMemo, useRef, useState } from 'react';
import { FileSpreadsheetIcon } from '@hugeicons/core-free-icons';
import service from '../api/service';
import ContentArea from '../components/layout/ContentArea';
import { Button, Card, Field, Label } from '../components/ui';
import { AlertBox } from '../components/shared/AlertBox';
import { SegmentedControl } from '../components/shared/SegmentedControl';
import { useToast } from '../components/shared/toastContext';
import { usePageHeader } from '../context/headerContext';
import { DownloadStatusIcon, ReportIcon } from '../features/export/ExportIcons';
import {
  EXPORT_GROUPS,
  MASTER_PDF_REPORTS,
  buildExportFilename,
  buildExportQuery,
  createDefaultFilters,
  validateExportFilters,
} from '../features/export/exportCatalog';

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export default function ExportReports() {
  const { toast } = useToast();

  const [group, setGroup] = useState('all');
  const [selectedId, setSelectedId] = useState(MASTER_PDF_REPORTS[0].id);
  const [filterMap, setFilterMap] = useState(() => {
    const initial = {};
    MASTER_PDF_REPORTS.forEach((r) => {
      initial[r.id] = createDefaultFilters(r);
    });
    return initial;
  });
  const [dlStates, setDlStates] = useState({});
  const [excelBusy, setExcelBusy] = useState(null);
  const [validationError, setValidationError] = useState('');

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [entitySearch, setEntitySearch] = useState({ customer: '', product: '' });

  const timersRef = useRef({});
  const panelRef = useRef(null);

  usePageHeader({ title: 'Export Reports' });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [custRes, prodRes, empRes] = await Promise.allSettled([
          service.getCustomersForSale(),
          service.getProducts({ limit: 5000 }),
          service.getEmployees(),
        ]);
        if (!active) return;

        if (custRes.status === 'fulfilled') {
          const list = Array.isArray(custRes.value?.customers)
            ? custRes.value.customers
            : Array.isArray(custRes.value)
              ? custRes.value
              : [];
          setCustomers(list);
        }
        if (prodRes.status === 'fulfilled') {
          const list = Array.isArray(prodRes.value?.products)
            ? prodRes.value.products
            : Array.isArray(prodRes.value)
              ? prodRes.value
              : [];
          setProducts(list);
        }
        if (empRes.status === 'fulfilled') {
          const list = Array.isArray(empRes.value?.employees)
            ? empRes.value.employees
            : Array.isArray(empRes.value)
              ? empRes.value
              : [];
          setEmployees(list);
        }
      } catch {
        // non-blocking metadata load
      }
    })();

    const savedTimers = timersRef.current;
    return () => {
      active = false;
      Object.values(savedTimers).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const categories = useMemo(
    () =>
      Array.from(new Set(products.map((p) => (p.category || '').trim()).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b)
      ),
    [products]
  );

  const visibleReports = useMemo(
    () => (group === 'all' ? MASTER_PDF_REPORTS : MASTER_PDF_REPORTS.filter((r) => r.group === group)),
    [group]
  );

  const selectedReport = useMemo(
    () => MASTER_PDF_REPORTS.find((r) => r.id === selectedId) || MASTER_PDF_REPORTS[0],
    [selectedId]
  );

  const activeFilters = filterMap[selectedReport.id] || {};
  const activeState = dlStates[selectedReport.id] || 'download';

  const setFilterValue = (reportId, key, value) => {
    setValidationError('');
    setDlStates((prev) => ({
      ...prev,
      [reportId]: prev[reportId] === 'downloaded' ? 'download' : prev[reportId],
    }));
    setFilterMap((prev) => ({
      ...prev,
      [reportId]: {
        ...(prev[reportId] || {}),
        [key]: value,
      },
    }));
  };

  const handleSelectReport = (report) => {
    setSelectedId(report.id);
    setValidationError('');
    setEntitySearch({ customer: '', product: '' });
    window.requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  };

  const handleDownloadPdf = async (report) => {
    const values = filterMap[report.id] || {};
    const issue = validateExportFilters(report, values);
    if (issue) {
      setValidationError(issue.message);
      return;
    }

    setValidationError('');
    setDlStates((prev) => ({ ...prev, [report.id]: 'downloading' }));

    try {
      const params = buildExportQuery(report, values);
      const filename = buildExportFilename(report, values);
      const blob = await service.exportMasterPDF(report.id, params);
      downloadBlob(blob, filename);

      setDlStates((prev) => ({ ...prev, [report.id]: 'downloaded' }));
      toast.success(`${report.title} downloaded`);

      if (timersRef.current[report.id]) window.clearTimeout(timersRef.current[report.id]);
      timersRef.current[report.id] = window.setTimeout(() => {
        setDlStates((prev) => ({ ...prev, [report.id]: 'download' }));
      }, 2200);
    } catch (e) {
      setDlStates((prev) => ({ ...prev, [report.id]: 'download' }));
      toast.error(e.response?.data?.message || 'Failed to generate PDF');
    }
  };

  const handleDownloadExcel = async (report) => {
    if (!report.excelType || excelBusy) return;
    const values = filterMap[report.id] || {};
    setExcelBusy(report.id);
    try {
      let blob;
      let filename;
      if (report.excelType === 'sales') {
        blob = await service.exportSales({
          fromDate: values.fromDate,
          toDate: values.toDate,
        });
        filename = `sales-${values.fromDate || 'all'}.xlsx`;
      } else if (report.excelType === 'payments') {
        blob = await service.exportPayments({
          fromDate: values.fromDate,
          toDate: values.toDate,
          paymentMethod: values.paymentMethod !== 'all' ? values.paymentMethod : undefined,
        });
        filename = `payments-${values.fromDate || 'all'}.xlsx`;
      } else {
        blob = await service.exportProductsExcel({
          category: values.category || undefined,
        });
        filename = 'products-inventory.xlsx';
      }
      downloadBlob(blob, filename);
      toast.success(`${report.title} Excel downloaded`);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to export Excel');
    } finally {
      setExcelBusy(null);
    }
  };

  const renderPcFilter = (f) => {
    const val = activeFilters[f.key];

    if (f.type === 'dateRange') {
      return (
        <div key={f.key} className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:col-span-2">
          <Field
            label="From Date"
            type="date"
            value={activeFilters.fromDate || ''}
            onChange={(e) => setFilterValue(selectedReport.id, 'fromDate', e.target.value)}
          />
          <Field
            label="To Date"
            type="date"
            value={activeFilters.toDate || ''}
            min={activeFilters.fromDate || undefined}
            onChange={(e) => setFilterValue(selectedReport.id, 'toDate', e.target.value)}
          />
        </div>
      );
    }

    if (f.type === 'pageRange') {
      return (
        <div key={f.key} className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:col-span-2">
          <Field
            label="From Page"
            type="number"
            min="1"
            placeholder="All"
            value={activeFilters.pageFrom || ''}
            onChange={(e) => setFilterValue(selectedReport.id, 'pageFrom', e.target.value)}
          />
          <Field
            label="To Page"
            type="number"
            min={activeFilters.pageFrom || '1'}
            placeholder="All"
            value={activeFilters.pageTo || ''}
            onChange={(e) => setFilterValue(selectedReport.id, 'pageTo', e.target.value)}
          />
        </div>
      );
    }

    if (f.type === 'customer' || f.type === 'product') {
      const source = f.type === 'customer' ? customers : products;
      const q = (entitySearch[f.type] || '').trim().toLowerCase();
      const filtered = q
        ? source.filter(
            (item) =>
              item.name?.toLowerCase().includes(q) ||
              item.phone?.toLowerCase().includes(q) ||
              item.category?.toLowerCase().includes(q)
          )
        : source;
      const pickedId = typeof val === 'object' && val ? val._id : val || '';

      return (
        <div key={f.key} className="space-y-2 md:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-button font-semibold text-t-primary">
              {f.label} {f.required ? <span className="text-[#dc2626]">*</span> : null}
            </span>
            {pickedId ? (
              <button
                type="button"
                onClick={() => setFilterValue(selectedReport.id, f.key, '')}
                className="text-caption font-semibold text-[#3649a8] hover:underline cursor-pointer"
              >
                Clear
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={entitySearch[f.type] || ''}
              onChange={(e) => setEntitySearch((prev) => ({ ...prev, [f.type]: e.target.value }))}
              placeholder={`Search ${f.label.toLowerCase()}...`}
              className="h-11 px-4 rounded-xl bg-b-surface1 border border-s-stroke2 text-body-2 text-t-primary outline-none focus:border-s-focus"
            />
            <select
              aria-label={f.label}
              value={pickedId}
              onChange={(e) => {
                const match = source.find((x) => x._id === e.target.value);
                setFilterValue(selectedReport.id, f.key, match || '');
              }}
              className="h-11 px-3.5 rounded-xl bg-b-surface1 border border-s-stroke2 text-body-2 text-t-primary outline-none focus:border-s-focus"
            >
              <option value="">{f.required ? `Select ${f.label}...` : `All ${f.label}s`}</option>
              {filtered.slice(0, 200).map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                  {item.phone ? ` (${item.phone})` : item.category ? ` · ${item.category}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      );
    }

    if (f.type === 'employee') {
      return (
        <div key={f.key} className="space-y-1.5">
          <label htmlFor="pc-emp-select" className="block text-button font-semibold text-t-primary">
            {f.label}
          </label>
          <select
            id="pc-emp-select"
            value={val || ''}
            onChange={(e) => setFilterValue(selectedReport.id, f.key, e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-b-surface1 border border-s-stroke2 text-body-2 text-t-primary outline-none focus:border-s-focus"
          >
            <option value="">All staff</option>
            {employees.map((emp) => (
              <option key={emp._id} value={emp._id}>
                {emp.name} ({emp.role})
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (f.type === 'category') {
      return (
        <div key={f.key} className="space-y-1.5">
          <label htmlFor="pc-cat-select" className="block text-button font-semibold text-t-primary">
            {f.label}
          </label>
          <select
            id="pc-cat-select"
            value={val || ''}
            onChange={(e) => setFilterValue(selectedReport.id, f.key, e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-b-surface1 border border-s-stroke2 text-body-2 text-t-primary outline-none focus:border-s-focus"
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (f.type === 'number') {
      return (
        <Field
          key={f.key}
          label={f.label}
          type="number"
          min="0"
          placeholder={f.placeholder || '0'}
          value={val || ''}
          onChange={(e) => setFilterValue(selectedReport.id, f.key, e.target.value)}
        />
      );
    }

    if (f.type === 'segmented') {
      return (
        <div key={f.key} className="space-y-1.5 md:col-span-2">
          <span className="block text-button font-semibold text-t-primary">{f.label}</span>
          <div className="flex flex-wrap gap-2">
            {f.options.map((opt) => {
              const active = val === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterValue(selectedReport.id, f.key, opt.value)}
                  className={`px-4 h-10 rounded-xl text-button font-semibold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0f6b4f] text-white border-[#0f6b4f] shadow-sm'
                      : 'bg-b-surface1 text-t-primary border-s-stroke2 hover:border-s-highlight'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (f.type === 'toggle') {
      const checked = Boolean(val);
      return (
        <div key={f.key} className="flex items-end">
          <button
            type="button"
            aria-pressed={checked}
            onClick={() => setFilterValue(selectedReport.id, f.key, !checked)}
            className={`w-full h-11 px-4 rounded-xl text-button font-semibold border transition-all cursor-pointer ${
              checked
                ? 'bg-[#0f6b4f] text-white border-[#0f6b4f]'
                : 'bg-b-surface1 text-t-primary border-s-stroke2 hover:border-s-highlight'
            }`}
          >
            {f.label}
          </button>
        </div>
      );
    }

    return null;
  };

  return (
    <ContentArea>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          value={group}
          onChange={setGroup}
          options={EXPORT_GROUPS.map((g) => ({ value: g.id, label: g.label }))}
        />
        <Label variant="blue">{MASTER_PDF_REPORTS.length} PDF Reports</Label>
      </div>

      {/* Report Tile Picker Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
        {visibleReports.map((report) => {
          const selected = report.id === selectedReport.id;
          return (
            <button
              key={report.id}
              type="button"
              onClick={() => handleSelectReport(report)}
              aria-pressed={selected}
              style={{ '--c': report.color }}
              className={`group flex flex-col justify-between gap-3 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                selected
                  ? 'bg-b-surface2 border-[#3649a8] ring-2 ring-[#3649a8]/35 -translate-y-0.5 shadow-widget'
                  : 'bg-b-surface2 border-s-subtle hover:border-s-highlight shadow-widget'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className="grid place-items-center w-10 h-10 rounded-xl text-white shadow-sm"
                  style={{ background: report.color }}
                >
                  <ReportIcon id={report.id} size={20} />
                </span>
                {!report.phone ? <Label variant="yellow">PC</Label> : null}
              </div>
              <span className="text-sub-title-2 font-bold text-t-primary leading-snug">
                {report.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Report Filters & Animated Download */}
      <div ref={panelRef}>
        <Card title={selectedReport.title} className="border-s-stroke2">
          <div className="space-y-5">
            {validationError ? (
              <AlertBox variant="danger" title="Check Filter" description={validationError} />
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedReport.filters.map((f) => renderPcFilter(f))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-s-subtle">
              <div className="flex items-center gap-2">
                <Label variant="red">.pdf</Label>
                {selectedReport.excelType ? (
                  <Button
                    type="button"
                    variant="stroke"
                    size="sm"
                    icon={FileSpreadsheetIcon}
                    loading={excelBusy === selectedReport.id}
                    disabled={Boolean(excelBusy)}
                    onClick={() => handleDownloadExcel(selectedReport)}
                  >
                    Excel (.xlsx)
                  </Button>
                ) : null}
              </div>

              <button
                type="button"
                aria-label={`Download ${selectedReport.title} PDF`}
                aria-busy={activeState === 'downloading'}
                data-dl-state={activeState}
                disabled={activeState === 'downloading'}
                onClick={() => handleDownloadPdf(selectedReport)}
                className="kx-dl-btn px-6 min-w-[164px] !flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <DownloadStatusIcon state={activeState} size={22} />
                <span className="text-[14px] font-bold">
                  {activeState === 'downloading'
                    ? 'Downloading...'
                    : activeState === 'downloaded'
                      ? 'Downloaded'
                      : 'Download PDF'}
                </span>
              </button>
            </div>
          </div>
        </Card>
      </div>
    </ContentArea>
  );
}
