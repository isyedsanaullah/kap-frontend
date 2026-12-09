import { useRef, useState } from 'react';
import {
  Download04Icon,
  FileSpreadsheetIcon,
  MoneyReceive01Icon,
  Pdf01Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { BottomSheet, Button, Field, Label } from '../ui';
import { AlertBox } from '../shared/AlertBox';
import { HugeIcon } from '../icons/HugeIcon';
import { useToast } from '../shared/toastContext';

const today = new Date().toISOString().split('T')[0];
const thirtyAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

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

const EXPORT_ITEMS = [
  {
    id: 'sales-pdf',
    title: 'Sales Report',
    desc: 'Invoices, totals & dues summary',
    ext: 'PDF',
    badge: 'red',
    icon: Pdf01Icon,
    needsDates: true,
  },
  {
    id: 'sales-excel',
    title: 'Sales Spreadsheet',
    desc: 'All invoices & amounts in Excel',
    ext: 'XLSX',
    badge: 'blue',
    icon: FileSpreadsheetIcon,
    needsDates: true,
  },
  {
    id: 'payments-excel',
    title: 'Payments Report',
    desc: 'Collected amounts & methods',
    ext: 'XLSX',
    badge: 'green',
    icon: MoneyReceive01Icon,
    needsDates: true,
  },
  {
    id: 'products-pdf',
    title: 'Inventory & Stock Report',
    desc: 'Color-coded stock status PDF',
    ext: 'PDF',
    badge: 'red',
    icon: Pdf01Icon,
    needsDates: false,
  },
  {
    id: 'products-excel',
    title: 'Inventory Spreadsheet',
    desc: 'Full catalog with prices & stock',
    ext: 'XLSX',
    badge: 'blue',
    icon: FileSpreadsheetIcon,
    needsDates: false,
  },
];

/**
 * 1-Tap Mobile Quick Export Bottom Sheet (Admin Only)
 */
export default function MobileExportSheet({ open = true, manageHistory = true, onClose }) {
  const { isOnline } = useOffline();
  const { toast } = useToast();

  const [fromDate, setFromDate] = useState(thirtyAgo);
  const [toDate, setToDate] = useState(today);
  const [loadingId, setLoadingId] = useState(null);
  const [doneId, setDoneId] = useState(null);
  const inFlightRef = useRef(false);

  const handleExport = async (item) => {
    if (!isOnline || inFlightRef.current || loadingId) return;
    inFlightRef.current = true;
    setLoadingId(item.id);
    setDoneId(null);

    try {
      let blob;
      let filename;

      if (item.id === 'sales-pdf') {
        blob = await service.exportSalesPDF({ fromDate, toDate });
        filename = `sales-report-${fromDate}-to-${toDate}.pdf`;
      } else if (item.id === 'sales-excel') {
        blob = await service.exportSales({ fromDate, toDate });
        filename = `sales-report-${fromDate}-to-${toDate}.xlsx`;
      } else if (item.id === 'payments-excel') {
        blob = await service.exportPayments({ fromDate, toDate });
        filename = `payments-report-${fromDate}-to-${toDate}.xlsx`;
      } else if (item.id === 'products-pdf') {
        blob = await service.exportProductsPDF();
        filename = `products-inventory-${today}.pdf`;
      } else if (item.id === 'products-excel') {
        blob = await service.exportProductsExcel();
        filename = `products-inventory-${today}.xlsx`;
      }

      downloadBlob(blob, filename);
      setDoneId(item.id);
      toast.success(`${item.title} (${item.ext}) downloaded`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to export report');
    } finally {
      inFlightRef.current = false;
      setLoadingId(null);
    }
  };

  return (
    <BottomSheet
      open={open}
      manageHistory={manageHistory}
      onClose={loadingId ? undefined : onClose}
      title="Quick Export"
      subtitle="Download PDF & Excel reports"
      maxHeightClass="max-h-[90dvh]"
    >
      <div className="space-y-4">
        {!isOnline && (
          <AlertBox
            variant="warning"
            title="Internet Required for Exports"
            description="Reconnect to the internet to generate and download PDF or Excel reports."
          />
        )}

        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-3xl bg-b-surface1 border border-s-subtle">
          <Field
            label="From"
            type="date"
            value={fromDate}
            max={toDate}
            disabled={Boolean(loadingId)}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Field
            label="To"
            type="date"
            value={toDate}
            min={fromDate}
            max={today}
            disabled={Boolean(loadingId)}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>

        <div className="space-y-2.5">
          {EXPORT_ITEMS.map((item) => {
            const isBusy = loadingId === item.id;
            const isDone = doneId === item.id;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="flex items-center justify-center size-10 rounded-2xl bg-b-surface2 border border-s-subtle text-t-primary shrink-0">
                    <HugeIcon icon={item.icon} size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sub-title-2 font-bold text-t-primary truncate">
                        {item.title}
                      </p>
                      <Label variant={item.badge} className="!h-5 !text-[10px]">
                        {item.ext}
                      </Label>
                    </div>
                    <p className="text-caption text-t-secondary truncate mt-0.5">{item.desc}</p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={isDone ? 'success' : 'primary'}
                  icon={isDone ? Tick02Icon : Download04Icon}
                  loading={isBusy}
                  disabled={!isOnline || Boolean(loadingId)}
                  onClick={() => handleExport(item)}
                >
                  {isBusy ? '...' : isDone ? 'Done' : 'Get'}
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
}
