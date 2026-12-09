// src/pages/ExportReports.jsx
import { useState } from 'react';
import {
  Download04Icon,
  Invoice01Icon,
  MoneyReceive01Icon,
  PackageIcon,
  Pdf01Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons';
import service from '../api/service';
import ContentArea, { PageHeader } from '../components/layout/ContentArea';
import { Button, Card, Field, Label } from '../components/ui';
import { AlertBox } from '../components/shared/AlertBox';
import { useToast } from '../components/shared/toastContext';

const today = new Date().toISOString().split('T')[0];
const thirtyAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const REPORTS = [
  {
    id: 'sales-excel',
    title: 'Sales Report (Excel)',
    desc: 'All sales with invoice, customer, amounts and payment status in spreadsheet format.',
    icon: Invoice01Icon,
    formats: ['xlsx'],
    dateRange: true,
  },
  {
    id: 'sales-pdf',
    title: 'Sales Report (PDF)',
    desc: 'Formatted PDF sales report with invoice-style headers and summaries.',
    icon: Pdf01Icon,
    formats: ['pdf'],
    dateRange: true,
  },
  {
    id: 'payments',
    title: 'Payments Report',
    desc: 'Payment history — applied amounts, methods, and customer balances.',
    icon: MoneyReceive01Icon,
    formats: ['xlsx'],
    dateRange: true,
  },
  {
    id: 'products-excel',
    title: 'Product Inventory (Excel)',
    desc: 'Full product list with stock, prices and categories.',
    icon: PackageIcon,
    formats: ['xlsx'],
    dateRange: false,
  },
  {
    id: 'products-pdf',
    title: 'Product Inventory (PDF)',
    desc: 'Formatted PDF inventory report with colour-coded stock levels.',
    icon: Pdf01Icon,
    formats: ['pdf'],
    dateRange: false,
  },
];

export default function ExportReports() {
  const { toast } = useToast();
  const [dates, setDates] = useState({
    sales: { from: thirtyAgo, to: today },
    payments: { from: thirtyAgo, to: today },
    'sales-excel': { from: thirtyAgo, to: today },
    'sales-pdf': { from: thirtyAgo, to: today },
  });
  const [status, setStatus] = useState({});

  const setRpt = (id, key, val) => setDates((p) => ({ ...p, [id]: { ...p[id], [key]: val } }));
  const setLoading = (id, v) => setStatus((p) => ({ ...p, [id]: v }));

  const doExport = async (report) => {
    setLoading(report.id, 'loading');
    try {
      let blob;
      let filename;
      const d = dates[report.id] || { from: thirtyAgo, to: today };

      if (report.id === 'sales-excel') {
        blob = await service.exportSales({ fromDate: d.from, toDate: d.to });
        filename = `sales-report-${d.from}-to-${d.to}.xlsx`;
      } else if (report.id === 'sales-pdf') {
        blob = await service.exportSalesPDF({ fromDate: d.from, toDate: d.to });
        filename = `sales-report-${d.from}-to-${d.to}.pdf`;
      } else if (report.id === 'payments') {
        blob = await service.exportPayments({ fromDate: d.from, toDate: d.to });
        filename = `payments-report-${d.from}-to-${d.to}.xlsx`;
      } else if (report.id === 'products-excel') {
        blob = await service.exportProductsExcel();
        filename = 'products-inventory.xlsx';
      } else if (report.id === 'products-pdf') {
        blob = await service.exportProductsPDF();
        filename = 'products-inventory.pdf';
      }

      downloadBlob(blob, filename);
      setLoading(report.id, 'done');
      toast.success(`${report.title} downloaded!`);
      setTimeout(() => setLoading(report.id, null), 3000);
    } catch (e) {
      setLoading(report.id, 'error');
      toast.error(`Failed to export: ${e.response?.data?.message || e.message}`);
      setTimeout(() => setLoading(report.id, null), 3000);
    }
  };

  return (
    <ContentArea maxWidthClass="max-w-5xl mx-auto">
      <PageHeader
        title="Export Reports"
        subtitle="Download accounting, sales, payments, and inventory reports as Excel or PDF"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {REPORTS.map((report) => {
          const st = status[report.id];
          return (
            <Card
              key={report.id}
              title={report.title}
              subtitle={report.desc}
              icon={report.icon}
              className="flex flex-col justify-between"
            >
              <div className="space-y-4">
                {report.dateRange && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field
                      label="From"
                      type="date"
                      value={dates[report.id]?.from || thirtyAgo}
                      onChange={(e) => setRpt(report.id, 'from', e.target.value)}
                      max={dates[report.id]?.to || today}
                    />
                    <Field
                      label="To"
                      type="date"
                      value={dates[report.id]?.to || today}
                      onChange={(e) => setRpt(report.id, 'to', e.target.value)}
                      min={dates[report.id]?.from}
                      max={today}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-s-subtle">
                  <div className="flex items-center gap-1.5">
                    {report.formats.map((f) => (
                      <Label key={f} variant={f === 'pdf' ? 'red' : 'blue'}>
                        .{f}
                      </Label>
                    ))}
                  </div>

                  <Button
                    type="button"
                    variant={st === 'done' ? 'success' : 'primary'}
                    size="sm"
                    icon={st === 'done' ? Tick02Icon : Download04Icon}
                    loading={st === 'loading'}
                    disabled={st === 'loading'}
                    onClick={() => doExport(report)}
                  >
                    {st === 'loading' ? 'Generating...' : st === 'done' ? 'Downloaded!' : 'Download'}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <AlertBox
        variant="info"
        title="Export Tips"
        description="Sales & Payments exports include a summary totals row at the bottom. Product PDF reports highlight out-of-stock, low-stock, and healthy SKUs."
      />
    </ContentArea>
  );
}
