import { useRef, useState } from 'react';
import service from '../../api/service';
import { useOffline } from '../../context/OfflineContext';
import { cacheCustomer } from '../../db/localDB';
import { ConfirmIcon, IconActionButton, SaveDraftIcon } from '../../pages/mobile/ActionIcons';
import GlassSheet from '../../pages/mobile/GlassSheet';
import { pop } from '../../pages/mobile/pop';
import { scrollFieldIntoView } from '../../pages/mobile/useVisibleViewport';

/**
 * Phone Add Customer modal (GlassSheet, 3D fields, native tel input, icon save).
 * Desktop continues using CustomerFormFields untouched.
 */
export default function MobileAddCustomerSheet({
  open = true,
  manageHistory = false,
  onClose,
}) {
  const { isOnline, addDraft, DRAFT_TYPES } = useOffline();

  const [form, setForm] = useState({ name: '', phone: '', companyName: '', address: '' });
  const [nameError, setNameError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inFlightRef = useRef(false);
  const nameFieldRef = useRef(null);
  const phoneFieldRef = useRef(null);
  const companyFieldRef = useRef(null);
  const addressFieldRef = useRef(null);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (inFlightRef.current || submitting) return;

    if (!form.name.trim()) {
      setNameError('Customer name is required.');
      scrollFieldIntoView(nameFieldRef.current);
      return;
    }

    setNameError('');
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
          { ...payload, _tempId: localId },
          `New Customer: ${payload.name}`
        );
        pop.draft('Saved as draft');
        window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
        onClose?.();
        return;
      }

      const created = await service.createCustomer(payload);
      await cacheCustomer(created);
      pop.added('Customer added');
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

  const footer = (
    <IconActionButton
      type="submit"
      form="mobile-add-customer-form"
      label={isOnline ? 'Save' : 'Save draft'}
      variant={isOnline ? 'primary' : 'draft'}
      icon={isOnline ? <ConfirmIcon /> : <SaveDraftIcon />}
      loading={submitting}
      className="flex-1"
    />
  );

  return (
    <GlassSheet
      title="Add Customer"
      manageHistory={manageHistory}
      onClose={submitting ? undefined : onClose}
      footer={footer}
    >
      <form id="mobile-add-customer-form" onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <p role="alert" className="text-[14px] font-bold text-[#dc2626]">
            {error}
          </p>
        ) : null}

        <div
          ref={nameFieldRef}
          className={`kf-field bg-b-surface2 min-h-[64px] ${nameError ? 'kf-err' : ''}`}
        >
          <label htmlFor="ac-name-input" className="block text-caption text-t-secondary">
            Customer name
          </label>
          <input
            id="ac-name-input"
            type="text"
            autoFocus
            value={form.name}
            disabled={submitting}
            aria-invalid={Boolean(nameError)}
            onFocus={() => scrollFieldIntoView(nameFieldRef.current)}
            onChange={(e) => {
              setForm((f) => ({ ...f, name: e.target.value }));
              setNameError('');
            }}
            placeholder="e.g. Alpha Transport"
            className="mt-1 w-full bg-transparent text-[17px] font-bold text-t-primary placeholder:text-t-tertiary focus:outline-none"
          />
        </div>
        {nameError ? (
          <p role="alert" className="-mt-2 px-1 text-[13px] font-bold text-[#dc2626]">
            {nameError}
          </p>
        ) : null}

        <div ref={phoneFieldRef} className="kf-field bg-b-surface2">
          <label htmlFor="ac-phone-input" className="block text-caption text-t-secondary">
            Phone number
          </label>
          <input
            id="ac-phone-input"
            type="tel"
            inputMode="tel"
            value={form.phone}
            disabled={submitting}
            onFocus={() => scrollFieldIntoView(phoneFieldRef.current)}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            placeholder="0300-0000000"
            className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary focus:outline-none"
          />
        </div>

        <div ref={companyFieldRef} className="kf-field bg-b-surface2">
          <label htmlFor="ac-company-input" className="block text-caption text-t-secondary">
            Company name (optional)
          </label>
          <input
            id="ac-company-input"
            type="text"
            value={form.companyName}
            disabled={submitting}
            onFocus={() => scrollFieldIntoView(companyFieldRef.current)}
            onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
            placeholder="Optional company"
            className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary focus:outline-none"
          />
        </div>

        <div ref={addressFieldRef} className="kf-field bg-b-surface2">
          <label htmlFor="ac-address-input" className="block text-caption text-t-secondary">
            Address (optional)
          </label>
          <input
            id="ac-address-input"
            type="text"
            value={form.address}
            disabled={submitting}
            onFocus={() => scrollFieldIntoView(addressFieldRef.current)}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            placeholder="Street, market, city"
            className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary focus:outline-none"
          />
        </div>
      </form>
    </GlassSheet>
  );
}
