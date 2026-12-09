import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  MoneyReceive01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { getCachedCustomers } from '../../db/localDB';
import { BottomSheet, Button, Label } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { EmptyState } from '../../components/shared/EmptyState';
import { HugeIcon } from '../../components/icons/HugeIcon';
import { useToast } from '../../components/shared/toastContext';
import ReceivePaymentForm from '../../features/customers/components/ReceivePaymentForm';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * 1-Tap Mobile Receive Payment Modal
 * - Step 1: Search & pick customer (customers with due balance prioritized, works offline via cache)
 * - Step 2: Reuses ReceivePaymentForm + supports online submit & offline draft queuing
 */
export default function MobileReceivePaymentModal({
  open = true,
  initialCustomer = null,
  manageHistory = true,
  onClose,
}) {
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();
  const { toast } = useToast();

  const [selectedCustomer, setSelectedCustomer] = useState(initialCustomer);
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(!initialCustomer);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ amount: '', paymentMethod: 'Cash', note: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inFlightRef = useRef(false);
  const searchInputRef = useRef(null);

  const loadCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    try {
      let list = [];
      if (navigator.onLine) {
        try {
          const res = await service.getCustomersForSale();
          list = Array.isArray(res?.customers) ? res.customers : Array.isArray(res) ? res : [];
        } catch {
          list = await getCachedCustomers();
        }
      } else {
        list = await getCachedCustomers();
      }
      setCustomers(Array.isArray(list) ? list : []);
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  useEffect(() => {
    if (!open || selectedCustomer) return undefined;
    loadCustomers();
    const timer = setTimeout(() => searchInputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, [open, selectedCustomer, loadCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...customers].sort(
      (a, b) => (Number(b.dueRemainings) || 0) - (Number(a.dueRemainings) || 0)
    );
    if (!q) return sorted.slice(0, 30);
    return sorted
      .filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.phone?.toLowerCase().includes(q) ||
          c.companyName?.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [customers, search]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (inFlightRef.current || submitting || !selectedCustomer) return;

    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      setError('Please enter a valid positive payment amount.');
      return;
    }

    setError('');
    inFlightRef.current = true;
    setSubmitting(true);

    const payload = {
      customerId: selectedCustomer._id,
      amount: amt,
      paymentMethod: form.paymentMethod,
      note: form.note.trim(),
    };

    try {
      if (!isOnline) {
        await addDraft(
          DRAFT_TYPES.RECEIVE_PAYMENT,
          payload,
          `Receive PKR ${fmt(amt)} from ${selectedCustomer.name}`
        );
        toast.info('Payment saved as offline draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        onClose?.();
        return;
      }

      await service.receivePayment(payload);
      toast.success('Payment recorded and allocated.');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      onClose?.();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to record payment. Please try again.';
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
      title="Receive Payment"
      subtitle={
        selectedCustomer
          ? `Collecting from ${selectedCustomer.name}`
          : 'Select a customer to record collection'
      }
      maxHeightClass="max-h-[90dvh]"
      footer={
        selectedCustomer ? (
          <div className="flex items-center justify-between gap-2.5 w-full">
            <Button
              type="button"
              variant="stroke"
              icon={ArrowLeft01Icon}
              disabled={submitting}
              onClick={() => {
                setSelectedCustomer(null);
                setError('');
              }}
            >
              Change
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="stroke" disabled={submitting} onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="mobile-receive-payment-form"
                variant="primary"
                icon={MoneyReceive01Icon}
                loading={submitting}
                disabled={submitting || !(Number(form.amount) > 0)}
              >
                {submitting ? 'Saving...' : isOnline ? 'Confirm' : 'Save Draft'}
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {!selectedCustomer ? (
        <div className="space-y-3.5">
          <div className="relative flex items-center h-12 px-4 rounded-3xl bg-b-surface1 border border-s-stroke2 text-body-2 text-t-primary focus-within:border-s-focus">
            <HugeIcon icon={Search01Icon} size={18} className="mr-2.5 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name, phone, company..."
              aria-label="Search customer"
              className="w-full min-w-0 bg-transparent outline-none placeholder:text-t-tertiary"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear customer search"
                className="p-1 rounded-full text-t-secondary hover:text-t-primary cursor-pointer"
              >
                <HugeIcon icon={Cancel01Icon} size={15} tone="inherit" />
              </button>
            )}
          </div>

          {!isOnline && (
            <AlertBox
              variant="info"
              title="Offline Mode"
              description="Payments recorded offline will queue in Offline Drafts and sync when online."
            />
          )}

          {loadingCustomers ? (
            <div className="space-y-2 py-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-2xl bg-b-surface1 animate-pulse border border-s-subtle"
                />
              ))}
            </div>
          ) : filteredCustomers.length === 0 ? (
            <EmptyState
              icon={MoneyReceive01Icon}
              title="No matching customers"
              description="Try another name or phone number."
            />
          ) : (
            <div className="space-y-2">
              {filteredCustomers.map((c) => {
                const due = Number(c.dueRemainings) || 0;
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => {
                      setSelectedCustomer(c);
                      setForm({ amount: '', paymentMethod: 'Cash', note: '' });
                      setError('');
                    }}
                    className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle hover:border-s-highlight text-left active:scale-[0.99] transition-transform cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sub-title-2 font-bold text-t-primary truncate">
                        {c.name}
                      </p>
                      <p className="text-caption text-t-secondary truncate mt-0.5">
                        {c.companyName || c.phone || 'No contact info'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Label variant={due > 0 ? 'yellow' : 'green'}>
                        {due > 0 ? `Due PKR ${fmt(due)}` : 'Clear'}
                      </Label>
                      <HugeIcon icon={ArrowRight01Icon} size={16} tone="muted" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <form id="mobile-receive-payment-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <AlertBox variant="danger" title="Payment Error" description={error} />}
          {!isOnline && (
            <AlertBox
              variant="info"
              title="Offline Mode"
              description="Will be saved to Offline Drafts and synced when connected."
            />
          )}
          <ReceivePaymentForm
            customer={selectedCustomer}
            form={form}
            onChange={setForm}
            disabled={submitting}
          />
        </form>
      )}
    </BottomSheet>
  );
}
