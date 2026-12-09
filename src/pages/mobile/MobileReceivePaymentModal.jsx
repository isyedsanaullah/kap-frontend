import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { getCachedCustomers } from '../../db/localDB';
import { ChangeIcon, ConfirmIcon, IconActionButton, SaveDraftIcon } from './ActionIcons';
import GlassSheet from './GlassSheet';
import NumberPad from './NumberPad';
import { formatDisplayNumber } from './numberPadUtils';
import { pop } from './pop';
import { scrollFieldIntoView } from './useVisibleViewport';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const METHODS = ['Cash', 'Online'];

/**
 * Phone Receive Payment modal (Parts A-E).
 * Desktop (`>= 768px`) continues using ReceivePaymentForm untouched.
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
  const [padOpen, setPadOpen] = useState(false);
  const [amountError, setAmountError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inFlightRef = useRef(false);
  const searchInputRef = useRef(null);
  const amountFieldRef = useRef(null);
  const noteFieldRef = useRef(null);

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

  const handleAmountChange = useCallback((nextRaw) => {
    setForm((f) => ({ ...f, amount: nextRaw }));
    setAmountError('');
    setError('');
  }, []);

  const openAmountPad = () => {
    setPadOpen(true);
    scrollFieldIntoView(amountFieldRef.current);
  };

  const handleNoteFocus = () => {
    setPadOpen(false);
    scrollFieldIntoView(noteFieldRef.current);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (inFlightRef.current || submitting || !selectedCustomer) return;

    const amt = Number(form.amount);
    const due = Number(selectedCustomer.dueRemainings) || 0;

    if (!form.amount || !Number.isFinite(amt) || amt <= 0) {
      setAmountError('Enter an amount above 0.');
      setPadOpen(true);
      scrollFieldIntoView(amountFieldRef.current);
      return;
    }

    if (due > 0 && amt > due) {
      setAmountError(`Amount cannot exceed PKR ${fmt(due)}.`);
      setPadOpen(true);
      scrollFieldIntoView(amountFieldRef.current);
      return;
    }

    setAmountError('');
    setError('');
    setPadOpen(false);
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
        pop.draft('Saved as draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        onClose?.();
        return;
      }

      await service.receivePayment(payload);
      pop.added('Payment recorded');
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      onClose?.();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Something went wrong';
      setError(msg);
      pop.error(msg);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const subheader = !selectedCustomer ? (
    <div className="kf-field bg-b-surface2 flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <label htmlFor="rp-customer-search" className="block text-caption text-t-secondary">
          Customer
        </label>
        <input
          id="rp-customer-search"
          ref={searchInputRef}
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone or company"
          className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary focus:outline-none"
        />
      </div>
      {search ? (
        <button
          type="button"
          onClick={() => {
            setSearch('');
            searchInputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="w-11 h-11 shrink-0 grid place-items-center rounded-xl text-t-secondary active:scale-95"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      ) : null}
    </div>
  ) : null;

  const footer = selectedCustomer ? (
    <>
      <IconActionButton
        label="Change"
        variant="neutral"
        icon={<ChangeIcon />}
        disabled={submitting}
        onClick={() => {
          setSelectedCustomer(null);
          setPadOpen(false);
          setAmountError('');
          setError('');
        }}
      />
      <IconActionButton
        type="submit"
        form="mobile-receive-payment-form"
        label={isOnline ? 'Confirm' : 'Save draft'}
        variant={isOnline ? 'primary' : 'draft'}
        icon={isOnline ? <ConfirmIcon /> : <SaveDraftIcon />}
        loading={submitting}
        className="flex-1"
      />
    </>
  ) : null;

  const dock = selectedCustomer ? (
    <NumberPad
      open={padOpen}
      value={form.amount}
      decimals={2}
      onChange={handleAmountChange}
      onDone={() => setPadOpen(false)}
    />
  ) : null;

  return (
    <GlassSheet
      title="Receive Payment"
      manageHistory={manageHistory}
      onClose={submitting ? undefined : onClose}
      subheader={subheader}
      footer={footer}
      dock={dock}
      onDismissPad={padOpen ? () => setPadOpen(false) : null}
    >
      {!selectedCustomer ? (
        loadingCustomers ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-[60px] rounded-[14px] bg-b-surface2/70 animate-pulse" />
            ))}
          </div>
        ) : filteredCustomers.length === 0 ? (
          <p className="py-8 text-center text-[15px] font-semibold text-t-secondary">
            {search.trim() ? 'No matching customers.' : 'No customers found.'}
          </p>
        ) : (
          <div className="space-y-2">
            {filteredCustomers.map((customer) => {
              const due = Number(customer.dueRemainings) || 0;
              const secondary = customer.companyName || customer.phone || '';
              return (
                <button
                  key={customer._id}
                  type="button"
                  onClick={() => {
                    navigator.vibrate?.(6);
                    setSelectedCustomer(customer);
                    setAmountError('');
                    setError('');
                    setPadOpen(false);
                  }}
                  className="kcalm-row bg-b-surface2 w-full text-left flex items-center justify-between gap-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-t-primary truncate">
                      {customer.name}
                    </span>
                    {secondary ? (
                      <span className="block text-[13px] text-t-secondary truncate mt-0.5">
                        {secondary}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    {due > 0 ? (
                      <span className="text-[14px] font-bold text-[#a9581a] dark:text-[#fbbf24]">
                        PKR {fmt(due)}
                      </span>
                    ) : (
                      <span className="text-[13px] font-medium text-t-secondary">Clear</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )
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
              <div className="shrink-0 text-right tabular-nums">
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

          <div
            ref={amountFieldRef}
            data-numpad-field="true"
            onClick={openAmountPad}
            className={`kf-field bg-b-surface2 cursor-pointer ${
              amountError ? 'kf-err' : padOpen ? 'kf-active' : ''
            }`}
          >
            <label htmlFor="rp-amount-input" className="block text-caption text-t-secondary">
              Amount (PKR)
            </label>
            <input
              id="rp-amount-input"
              type="text"
              inputMode="none"
              readOnly
              value={formatDisplayNumber(form.amount)}
              onFocus={openAmountPad}
              placeholder="0"
              aria-invalid={Boolean(amountError)}
              className="mt-1 w-full bg-transparent text-[24px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary focus:outline-none cursor-pointer"
            />
          </div>
          {amountError ? (
            <p role="alert" className="-mt-2 px-1 text-[13px] font-bold text-[#dc2626]">
              {amountError}
            </p>
          ) : null}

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
                    onClick={() => {
                      navigator.vibrate?.(6);
                      setForm((f) => ({ ...f, paymentMethod: method }));
                    }}
                    className={`kf-key ${active ? 'kf-on' : 'bg-b-surface2 text-t-primary'}`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>

          <div ref={noteFieldRef} className="kf-field bg-b-surface2">
            <label htmlFor="rp-note-input" className="block text-caption text-t-secondary">
              Note
            </label>
            <input
              id="rp-note-input"
              type="text"
              value={form.note}
              onFocus={handleNoteFocus}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Optional note"
              className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary focus:outline-none"
            />
          </div>
        </form>
      )}
    </GlassSheet>
  );
}
