import { useRef, useState } from 'react';
import { UserAdd01Icon } from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { cacheCustomer } from '../../db/localDB';
import { BottomSheet, Button } from '../ui';
import { AlertBox } from '../shared/AlertBox';
import { useToast } from '../shared/toastContext';
import CustomerFormFields from '../../features/customers/components/CustomerFormFields';

/**
 * 1-Tap Mobile Add Customer Bottom Sheet
 * Reuses CustomerFormFields with online submit and offline draft support.
 */
export default function MobileAddCustomerSheet({ open = true, manageHistory = true, onClose }) {
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();
  const { toast } = useToast();

  const [form, setForm] = useState({ name: '', phone: '', address: '', companyName: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inFlightRef = useRef(false);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (inFlightRef.current || submitting) return;

    if (!form.name.trim()) {
      setError('Customer name is required.');
      return;
    }

    setError('');
    inFlightRef.current = true;
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      companyName: form.companyName.trim(),
      address: form.address.trim(),
    };

    try {
      if (!isOnline) {
        const localId = `draft_cust_${Date.now()}`;
        await cacheCustomer({
          ...payload,
          _id: localId,
          _isDraft: true,
          createdAt: new Date().toISOString(),
          dueRemainings: 0,
        });
        await addDraft(
          DRAFT_TYPES.CREATE_CUSTOMER,
          payload,
          `New Customer: ${payload.name}`
        );
        toast.info('Customer saved as offline draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        onClose?.();
        return;
      }

      const created = await service.createCustomer(payload);
      await cacheCustomer(created);
      toast.success('Customer added successfully');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      onClose?.();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to add customer. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      manageHistory={manageHistory}
      onClose={submitting ? undefined : onClose}
      title="Add Customer"
      subtitle="Register a new customer account"
      maxHeightClass="max-h-[90dvh]"
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
          <Button type="button" variant="stroke" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="mobile-add-customer-form"
            variant="primary"
            icon={UserAdd01Icon}
            loading={submitting}
            disabled={submitting || !form.name.trim()}
          >
            {submitting ? 'Saving...' : isOnline ? 'Add Customer' : 'Save Draft'}
          </Button>
        </div>
      }
    >
      <form id="mobile-add-customer-form" onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBox variant="danger" title="Validation Error" description={error} />}
        {!isOnline && (
          <AlertBox
            variant="info"
            title="Offline Mode"
            description="Customer will be saved locally and synced once online."
          />
        )}
        <CustomerFormFields
          form={form}
          onChange={setForm}
          formId="mobile-customer-fields"
          disabled={submitting}
        />
      </form>
    </BottomSheet>
  );
}
