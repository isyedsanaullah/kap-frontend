// src/pages/payments/PaymentDetail.jsx
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Delete02Icon, MoneyReceive01Icon, Pdf01Icon, PencilEdit02Icon } from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useAuth } from '../../context/AuthContext';
import ContentArea, { PageHeader } from '../../components/layout/ContentArea';
import { Button, Card, ConfirmModal } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { EmptyState } from '../../components/shared/EmptyState';
import { FullPageLoader } from '../../components/shared/Loaders';
import { useToast } from '../../components/shared/toastContext';
import PaymentBatchInfoGrid from '../../features/payments/components/PaymentBatchInfoGrid';
import PaymentAllocationsCard from '../../features/payments/components/PaymentAllocationsCard';
import EditPaymentModal from '../../features/payments/components/EditPaymentModal';
import { generateSinglePaymentPDF } from '../../utils/paymentPdfExport';

const fmt = (v) => (Number(v) || 0).toLocaleString();

export default function PaymentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [company, setCompany] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editForm, setEditForm] = useState({
    amount: '',
    paymentMethod: 'Cash',
    note: '',
    paymentDate: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const fetchPaymentDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await service.getPaymentBatch(id);
      setBatch(res);
      setEditForm({
        amount: res.totalAmount || '',
        paymentMethod: res.paymentMethod || 'Cash',
        note: res.note || '',
        paymentDate: res.date ? new Date(res.date).toISOString().slice(0, 16) : '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payment detail');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchCompany = async () => {
    try {
      const res = await service.getCompany();
      setCompany(res?.company || res);
    } catch {
      // non-critical
    }
  };

  useEffect(() => {
    fetchPaymentDetail();
    fetchCompany();
  }, [fetchPaymentDetail]);

  const handleUpdatePayment = async (e) => {
    e.preventDefault();
    const amt = Number(editForm.amount);
    if (isNaN(amt) || amt <= 0) {
      setError('Please enter a valid payment amount greater than 0');
      return;
    }

    try {
      setSavingEdit(true);
      setError(null);
      await service.updatePaymentBatch(id, {
        amount: amt,
        paymentMethod: editForm.paymentMethod,
        note: editForm.note,
        paymentDate: editForm.paymentDate ? new Date(editForm.paymentDate) : undefined,
      });

      setShowEditModal(false);
      toast.success('Payment updated successfully! Sales deductions were re-calculated.');
      await fetchPaymentDetail();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update payment';
      setError(msg);
      toast.error(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePayment = async () => {
    try {
      setDeleting(true);
      setError(null);
      await service.deletePaymentBatch(id);
      setShowDeleteModal(false);
      navigate('/payment-history', {
        state: { message: 'Payment deleted and deductions from sales were reverted successfully.' },
      });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete payment';
      setError(msg);
      toast.error(msg);
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportPDF = () => {
    try {
      setExportingPdf(true);
      const custName = batch?.customer?.name?.replace(/[^a-zA-Z0-9]/g, '_') || 'customer';
      const filename = `payment_receipt_${custName}_${(batch?.batchId || id).slice(-6)}.pdf`;
      generateSinglePaymentPDF({
        batch,
        company,
        filename,
      });
      toast.success('Payment receipt PDF downloaded.');
    } catch (err) {
      const msg = err.message || 'Failed to generate PDF';
      setError(msg);
      toast.error(msg);
    } finally {
      setExportingPdf(false);
    }
  };

  if (loading) return <FullPageLoader label="Loading payment details..." />;

  if (error && !batch) {
    return (
      <ContentArea maxWidthClass="max-w-5xl mx-auto">
        <PageHeader
          breadcrumbs={[{ label: 'Payment History', href: '/payment-history' }, { label: 'Error' }]}
          onNavigate={navigate}
        />
        <Card>
          <EmptyState
            icon={MoneyReceive01Icon}
            title="Error Loading Payment"
            description={error}
            actionLabel="Back to Payment History"
            onAction={() => navigate('/payment-history')}
          />
        </Card>
      </ContentArea>
    );
  }

  const allocations = batch?.allocations || [];
  const clearedSalesCount = allocations.filter((a) => (a.saleDueAfter || 0) <= 0).length;
  const partialSalesCount = allocations.length - clearedSalesCount;

  return (
    <ContentArea maxWidthClass="max-w-6xl mx-auto">
      <PageHeader
        breadcrumbs={[
          { label: 'Payment History', href: '/payment-history' },
          { label: `Batch ${String(batch?.batchId || id).slice(-6).toUpperCase()}` },
        ]}
        title="Payment Details"
        subtitle={`Batch ID: ${batch?.batchId || id}`}
        onNavigate={navigate}
        actions={
          <>
            <Button
              variant="stroke"
              size="sm"
              icon={Pdf01Icon}
              loading={exportingPdf}
              disabled={exportingPdf}
              onClick={handleExportPDF}
            >
              Export Receipt (PDF)
            </Button>

            {isAdmin && (
              <Button variant="primary" size="sm" icon={PencilEdit02Icon} onClick={() => setShowEditModal(true)}>
                Edit Payment
              </Button>
            )}

            {isAdmin && (
              <Button variant="danger" size="sm" icon={Delete02Icon} onClick={() => setShowDeleteModal(true)}>
                Delete Payment
              </Button>
            )}
          </>
        }
      />

      {error && (
        <AlertBox
          variant="danger"
          title="Payment Action Failed"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      <PaymentBatchInfoGrid batch={batch} clearedSalesCount={clearedSalesCount} />

      <PaymentAllocationsCard
        batch={batch}
        allocations={allocations}
        clearedSalesCount={clearedSalesCount}
        partialSalesCount={partialSalesCount}
        onNavigateSale={(saleId) => navigate(`/sales/${saleId}`)}
      />

      <EditPaymentModal
        open={showEditModal}
        form={editForm}
        onChangeForm={setEditForm}
        saving={savingEdit}
        onClose={() => setShowEditModal(false)}
        onSubmit={handleUpdatePayment}
      />

      <ConfirmModal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeletePayment}
        title="Delete Payment?"
        subtitle={batch?.customer?.name}
        message={`Are you sure you want to delete this payment of PKR ${fmt(batch?.totalAmount)} from "${batch?.customer?.name || 'Customer'}"?`}
        confirmLabel="Yes, Delete & Revert"
        variant="danger"
        loading={deleting}
      >
        <AlertBox
          className="mt-3"
          variant="danger"
          title="Critical Effect"
          description={`All deductions applied across ${allocations.length} invoice(s) will be reverted and become due again.`}
        />
      </ConfirmModal>
    </ContentArea>
  );
}
