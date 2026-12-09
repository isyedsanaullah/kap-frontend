import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { getCachedCustomers } from '../../db/localDB';
import GlassSheet from './GlassSheet';
import { pop } from './pop';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const METHODS = ['Cash', 'Online'];

/**
 * Phone Receive Payment modal (GlassSheet).
 * - Desktop (`>= 768px`) continues using ReceivePaymentForm untouched.
 */
export default function MobileReceivePaymentModal({
  open = true,
  initialCustomer = null,
  manageHistory = false,
  onClose,
}) {
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();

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
        pop.draft('Payment saved as offline draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        onClose?.();
        return;
      }

      await service.receivePayment(payload);
      pop.added(`Received PKR ${fmt(amt)}`);
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      onClose?.();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to record payment. Please try again.';
      setError(msg);
      pop.error(msg);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const footer = selectedCustomer ? (
    <>
      <button
        type="button"
        disabled={submitting}
        onClick={() => {
          setSelectedCustomer(null);
          setError('');
        }}
        className="kf-key bg-b-surface2 text-t-primary shrink-0"
      >
        Change
      </button>
      <button
        type="submit"
        form="mobile-receive-payment-form"
        disabled={submitting || !(Number(form.amount) > 0)}
        className="kf-key kf-on flex-1"
      >
        {submitting ? 'Saving...' : isOnline ? 'Confirm' : 'Save Draft'}
      </button>
    </>
  ) : null;

  return (
    <GlassSheet
      title="Receive Payment"
      manageHistory={manageHistory}
      onClose={submitting ? undefined : onClose}
      footer={footer}
    >
      {!selectedCustomer ? (
        <div className="space-y-4">
          <label className="kf-field bg-b-surface2">
            <span className="block text-caption text-t-secondary">Customer</span>
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone or company"
              className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary focus:outline-none"
            />
          </label>

          {loadingCustomers ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 rounded-[18px] bg-b-surface2/70 animate-pulse" />
              ))}
            </div>
          ) : filteredCustomers.length === 0 ? (
            <p className="py-8 text-center text-[15px] font-semibold text-t-secondary">
              {search.trim() ? 'No matching customers.' : 'No customers found.'}
            </p>
          ) : (
            <div className="space-y-3">
              {filteredCustomers.map((customer) => {
                const due = Number(customer.dueRemainings) || 0;
                const subtitle = [customer.companyName, customer.phone].filter(Boolean).join(' · ');
                return (
                  <button
                    key={customer._id}
                    type="button"
                    onClick={() => {
                      navigator.vibrate?.(6);
                      setSelectedCustomer(customer);
                      setError('');
                    }}
                    className={`kact-slip w-full text-left flex items-center justify-between gap-3 ${
                      due > 0 ? 'kact-partial' : 'bg-b-surface2'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] font-extrabold text-t-primary truncate">
                        {customer.name}
                      </span>
                      {subtitle ? (
                        <span className="block text-caption text-t-secondary truncate mt-0.5">
                          {subtitle}
                        </span>
                      ) : null}
                    </span>
                    {due > 0 ? (
                      <span className="shrink-0 text-right">
                        <span className="block text-[14px] font-extrabold text-[#a9581a] dark:text-[#fbbf24]">
                          PKR {fmt(due)}
                        </span>
                        <span className="block text-[11px] font-semibold text-t-secondary">Due</span>
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <form id="mobile-receive-payment-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="kf-field bg-b-surface2 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-caption text-t-secondary">Customer</span>
              <span className="block mt-1 text-[17px] font-extrabold text-t-primary truncate">
                {selectedCustomer.name}
              </span>
            </div>
            {(Number(selectedCustomer.dueRemainings) || 0) > 0 ? (
              <div className="shrink-0 text-right">
                <span className="block text-caption text-t-secondary">Due</span>
                <span className="block mt-1 text-[15px] font-extrabold text-[#a9581a] dark:text-[#fbbf24]">
                  PKR {fmt(selectedCustomer.dueRemainings)}
                </span>
              </div>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="text-[14px] font-bold text-[#dc2626]">
              {error}
            </p>
          ) : null}

          <label className="kf-field bg-b-surface2">
            <span className="block text-caption text-t-secondary">Amount (PKR)</span>
            <input
              type="number"
              inputMode="decimal"
              min="1"
              step="any"
              required
              autoFocus
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="0"
              className="mt-1 w-full bg-transparent text-[24px] font-extrabold text-t-primary placeholder:text-t-tertiary focus:outline-none"
            />
          </label>

          <div>
            <span className="block px-1 mb-2 text-caption font-semibold text-t-secondary">
              Method
            </span>
            <div className="grid grid-cols-2 gap-3">
              {METHODS.map((method) => {
                const active = form.paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setForm((f) => ({ ...f, paymentMethod: method }))}
                    className={`kf-key ${active ? 'kf-on' : 'bg-b-surface2 text-t-primary'}`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="kf-field bg-b-surface2">
            <span className="block text-caption text-t-secondary">Note</span>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Optional note"
              className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary focus:outline-none"
            />
          </label>
        </form>
      )}
    </GlassSheet>
  );
}
