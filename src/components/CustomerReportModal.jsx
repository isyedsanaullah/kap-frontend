// src/components/CustomerReportModal.jsx
import { useEffect, useState } from 'react';
import { Pdf01Icon, WhatsappIcon } from '@hugeicons/core-free-icons';
import service from '../api/service';
import { Button, SlideOverModal } from './ui';
import { AlertBox } from './shared/AlertBox';
import ReportFilters from '../features/customers/components/ReportFilters';
import ReportSummary from '../features/customers/components/ReportSummary';
import WhatsAppMessageModal from '../features/customers/components/WhatsAppMessageModal';
import {
  generateCustomerReportPdf,
  buildWhatsAppMessage,
  shareCustomerReportOnWhatsApp,
  FILTER_LABELS,
} from '../utils/customerReportPdf';

const FILTERS = [
  { key: '1week', label: 'Last 7 Days' },
  { key: '1month', label: 'Last Month' },
  { key: '3months', label: '3 Months' },
  { key: '6months', label: '6 Months' },
  { key: '1year', label: '1 Year' },
  { key: 'all', label: 'All Time' },
  { key: 'lastN', label: 'Last N Sales' },
  { key: 'custom', label: 'Custom' },
];

export default function CustomerReportModal({ customer, onClose }) {
  const [filter, setFilter] = useState('1month');
  const [lastN, setLastN] = useState(10);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sharingWa, setSharingWa] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [waMsg, setWaMsg] = useState('');
  const [showWa, setShowWa] = useState(false);
  const [company, setCompany] = useState(null);

  /* Fetch company profile for logo and details */
  useEffect(() => {
    service
      .getCompany()
      .then((res) => setCompany(res?.company || res))
      .catch(() => {});
  }, []);

  /* Fetch report preview when requested */
  const fetchReport = async (f = filter) => {
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const params = { filter: f };
      if (f === 'lastN') params.lastN = lastN;
      if (f === 'custom') {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const data = await service.getCustomerReport(customer._id, params);
      setReport(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const params = { filter };
      if (filter === 'lastN') params.lastN = lastN;
      if (filter === 'custom') {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const data = await service.getCustomerReport(customer._id, params);
      setReport(data);
      await generateCustomerReportPdf(data, {
        lastN,
        startDate,
        endDate,
        company: data.company || company,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate PDF');
    } finally {
      setGenerating(false);
    }
  };

  const handlePreview = () => fetchReport(filter);

  const handleWhatsApp = async () => {
    let r = report;
    if (!r) {
      setLoading(true);
      try {
        const params = { filter };
        if (filter === 'lastN') params.lastN = lastN;
        if (filter === 'custom') {
          params.startDate = startDate;
          params.endDate = endDate;
        }
        r = await service.getCustomerReport(customer._id, params);
        setReport(r);
      } catch {
        setError('Failed to load data for WhatsApp message');
        setLoading(false);
        return;
      } finally {
        setLoading(false);
      }
    }
    const msg = buildWhatsAppMessage(r, { lastN, startDate, endDate });
    setWaMsg(msg);
    setShowWa(true);
  };

  const sendWhatsApp = async () => {
    if (!report) return;
    setSharingWa(true);
    setError(null);
    try {
      await shareCustomerReportOnWhatsApp({
        reportData: report,
        opts: {
          lastN,
          startDate,
          endDate,
          company: report.company || company,
        },
        message: waMsg,
      });
      setShowWa(false);
    } catch (err) {
      setError(err.message || 'Failed to share report on WhatsApp');
    } finally {
      setSharingWa(false);
    }
  };

  const filterLabel = FILTER_LABELS[filter] || 'Report';
  const customIncomplete = filter === 'custom' && (!startDate || !endDate);

  return (
    <>
      <SlideOverModal
        open
        onClose={showWa ? undefined : onClose}
        title="Customer Sales Report"
        subtitle={customer.name}
        icon={Pdf01Icon}
        width="w-full sm:max-w-2xl"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2.5 w-full">
            <Button
              variant="primary"
              icon={Pdf01Icon}
              loading={generating}
              disabled={generating || loading || customIncomplete}
              onClick={handleGenerate}
              className="flex-1 sm:flex-initial"
            >
              {generating ? 'Generating...' : 'Export PDF'}
            </Button>

            {customer.phone && (
              <Button
                variant="success"
                icon={WhatsappIcon}
                disabled={loading || customIncomplete}
                onClick={handleWhatsApp}
                className="flex-1 sm:flex-initial"
              >
                Share on WhatsApp
              </Button>
            )}
          </div>
        }
      >
        <div className="space-y-6">
          <ReportFilters
            filters={FILTERS}
            filter={filter}
            onSelectFilter={(next) => {
              setFilter(next);
              setReport(null);
            }}
            lastN={lastN}
            onChangeLastN={(val) => {
              setLastN(val);
              setReport(null);
            }}
            startDate={startDate}
            onChangeStartDate={(val) => {
              setStartDate(val);
              setReport(null);
            }}
            endDate={endDate}
            onChangeEndDate={(val) => {
              setEndDate(val);
              setReport(null);
            }}
            loading={loading}
            onPreview={handlePreview}
          />

          {error && <AlertBox variant="danger" title="Report Error" description={error} />}

          {!loading && <ReportSummary report={report} filterLabel={filterLabel} />}
        </div>
      </SlideOverModal>

      <WhatsAppMessageModal
        open={showWa}
        phone={customer.phone}
        message={waMsg}
        onChangeMessage={setWaMsg}
        sharing={sharingWa}
        onClose={() => setShowWa(false)}
        onSend={sendWhatsApp}
      />
    </>
  );
}
