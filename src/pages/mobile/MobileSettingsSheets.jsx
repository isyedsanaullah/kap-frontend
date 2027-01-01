import { useEffect, useRef, useState } from 'react';
import service from '../../api/service';
import { getMeta } from '../../db/localDB';
import { cacheCompanySnapshot } from '../../utils/offlineMedia';
import { ConfirmIcon, IconActionButton } from './ActionIcons';
import GlassSheet from './GlassSheet';
import { pop } from './pop';
import { scrollFieldIntoView } from './useVisibleViewport';

const SALE_MODE_OPTIONS = [
  { id: 'fixed', label: 'Fixed Only' },
  { id: 'walkin', label: 'Walk-in Only' },
  { id: 'both', label: 'Both' },
];

const SALE_MODE_HELP = {
  fixed: 'Registered customers required (supports dues & later payments).',
  walkin: 'Quick counter sales without customer records (paid in full).',
  both: 'Choose registered customer or quick walk-in on each sale.',
};

function EyeIcon({ shown }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      {shown ? (
        <>
          <path
            d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10 10 0 0 1 21 12c-.9 1.6-2.1 3-3.5 4M6.6 6.6C4.7 7.9 3.3 9.8 3 12c1.8 3.6 5.1 6 9 6 1.5 0 2.9-.3 4.2-.9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <path
            d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

export function MobileEditProfileSheet({
  user,
  isAdmin = false,
  avatarUrl = '',
  savingAvatar = false,
  onChoosePhoto,
  onCropPhoto,
  onRemovePhoto,
  onSaved,
  onClose,
}) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [err, setErr] = useState({});
  const [saving, setSaving] = useState(false);

  const nameRef = useRef(null);
  const emailRef = useRef(null);

  const initials = (name || user?.name || user?.email || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const showAvatarImg = Boolean(avatarUrl) && failedAvatarUrl !== avatarUrl;

  const handleSave = async () => {
    const nextErr = {};
    if (!name.trim()) nextErr.name = 'Name required.';
    if (!email.trim() || !email.includes('@')) nextErr.email = 'Valid email required.';
    if (Object.keys(nextErr).length > 0) {
      setErr(nextErr);
      scrollFieldIntoView((nextErr.name ? nameRef : emailRef).current);
      return;
    }

    setSaving(true);
    try {
      const updated = await service.updateProfile({ name: name.trim(), email: email.trim() });
      window.dispatchEvent(
        new CustomEvent('profile-updated', {
          detail: { name: updated?.name || name.trim(), email: updated?.email || email.trim() },
        })
      );
      pop.added('Profile updated');
      onSaved?.(updated);
      onClose?.();
    } catch (e) {
      pop.error(e?.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassSheet
      title="Edit Profile"
      manageHistory={false}
      onClose={saving ? undefined : onClose}
      footer={
        <IconActionButton
          label="Save profile"
          variant="primary"
          icon={<ConfirmIcon />}
          loading={saving}
          onClick={handleSave}
          className="flex-1"
        />
      }
    >
      <div className="space-y-4">
        {isAdmin ? (
          <div className="kf-field bg-b-surface2 flex items-center gap-3.5">
            <div className="size-16 shrink-0 rounded-full overflow-hidden bg-b-surface1 border border-s-subtle flex items-center justify-center">
              {showAvatarImg ? (
                <img
                  src={avatarUrl}
                  alt={name || 'Profile photo'}
                  className="size-full object-cover"
                  onError={() => setFailedAvatarUrl(avatarUrl)}
                />
              ) : (
                <span className="text-[18px] font-extrabold text-t-primary">{initials}</span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-caption font-bold uppercase tracking-wider text-t-secondary">
                Profile Photo
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingAvatar || saving}
                  onClick={() => {
                    navigator.vibrate?.(6);
                    onChoosePhoto?.();
                  }}
                  className="px-3 py-1.5 rounded-full text-[12px] font-extrabold text-white bg-[#3649a8] cursor-pointer disabled:opacity-55"
                >
                  {avatarUrl ? 'Change Photo' : 'Upload Photo'}
                </button>
                {avatarUrl ? (
                  <>
                    <button
                      type="button"
                      disabled={savingAvatar || saving}
                      onClick={() => {
                        navigator.vibrate?.(6);
                        onCropPhoto?.();
                      }}
                      className="px-3 py-1.5 rounded-full text-[12px] font-extrabold text-t-primary bg-b-surface1 border border-s-subtle cursor-pointer disabled:opacity-55"
                    >
                      Crop
                    </button>
                    <button
                      type="button"
                      disabled={savingAvatar || saving}
                      onClick={() => {
                        navigator.vibrate?.(6);
                        onRemovePhoto?.();
                      }}
                      className="px-3 py-1.5 rounded-full text-[12px] font-extrabold text-[#dc2626] bg-[#dc2626]/10 border border-[#dc2626]/25 cursor-pointer disabled:opacity-55"
                    >
                      {savingAvatar ? 'Removing...' : 'Remove'}
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        <div ref={nameRef} className={`kf-field bg-b-surface2 ${err.name ? 'kf-err' : ''}`}>
          <label htmlFor="ms-prof-name" className="block text-caption text-t-secondary">
            Full name
          </label>
          <input
            id="ms-prof-name"
            type="text"
            value={name}
            onFocus={() => scrollFieldIntoView(nameRef.current)}
            onChange={(e) => {
              setName(e.target.value);
              setErr((p) => ({ ...p, name: '' }));
            }}
            placeholder="Your name"
            className="mt-1 w-full bg-transparent text-[17px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
        {err.name ? (
          <p role="alert" className="-mt-2 px-1 text-[12px] font-bold text-[#dc2626]">
            {err.name}
          </p>
        ) : null}

        <div ref={emailRef} className={`kf-field bg-b-surface2 ${err.email ? 'kf-err' : ''}`}>
          <label htmlFor="ms-prof-email" className="block text-caption text-t-secondary">
            Email address
          </label>
          <input
            id="ms-prof-email"
            type="email"
            value={email}
            onFocus={() => scrollFieldIntoView(emailRef.current)}
            onChange={(e) => {
              setEmail(e.target.value);
              setErr((p) => ({ ...p, email: '' }));
            }}
            placeholder="name@example.com"
            className="mt-1 w-full bg-transparent text-[16px] font-semibold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
        {err.email ? (
          <p role="alert" className="-mt-2 px-1 text-[12px] font-bold text-[#dc2626]">
            {err.email}
          </p>
        ) : null}
      </div>
    </GlassSheet>
  );
}

export function MobileChangePasswordSheet({ onClose }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCur, setShowCur] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [err, setErr] = useState({});
  const [saving, setSaving] = useState(false);

  const curRef = useRef(null);
  const newRef = useRef(null);
  const confRef = useRef(null);

  const handleSave = async () => {
    const nextErr = {};
    if (!currentPassword) nextErr.currentPassword = 'Current password required.';
    if (newPassword.length < 6) nextErr.newPassword = 'Min 6 characters.';
    if (newPassword !== confirmPassword) nextErr.confirmPassword = 'Passwords do not match.';
    if (Object.keys(nextErr).length > 0) {
      setErr(nextErr);
      const firstRef = nextErr.currentPassword ? curRef : nextErr.newPassword ? newRef : confRef;
      scrollFieldIntoView(firstRef.current);
      return;
    }

    setSaving(true);
    try {
      await service.changePassword({ currentPassword, newPassword });
      pop.added('Password updated');
      onClose?.();
    } catch (e) {
      pop.error(e?.response?.data?.message || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassSheet
      title="Password"
      manageHistory={false}
      onClose={saving ? undefined : onClose}
      footer={
        <IconActionButton
          label="Save password"
          variant="primary"
          icon={<ConfirmIcon />}
          loading={saving}
          onClick={handleSave}
          className="flex-1"
        />
      }
    >
      <div className="space-y-4">
        <div
          ref={curRef}
          className={`kf-field kf-row bg-b-surface2 ${err.currentPassword ? 'kf-err' : ''}`}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor="ms-pw-cur" className="block text-caption text-t-secondary">
              Current password
            </label>
            <input
              id="ms-pw-cur"
              type={showCur ? 'text' : 'password'}
              value={currentPassword}
              onFocus={() => scrollFieldIntoView(curRef.current)}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setErr((p) => ({ ...p, currentPassword: '' }));
              }}
              placeholder="••••••"
              className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowCur((s) => !s)}
            aria-label={showCur ? 'Hide current password' : 'Show current password'}
            className="size-11 shrink-0 grid place-items-center text-t-secondary cursor-pointer"
          >
            <EyeIcon shown={showCur} />
          </button>
        </div>
        {err.currentPassword ? (
          <p role="alert" className="-mt-2 px-1 text-[12px] font-bold text-[#dc2626]">
            {err.currentPassword}
          </p>
        ) : null}

        <div
          ref={newRef}
          className={`kf-field kf-row bg-b-surface2 ${err.newPassword ? 'kf-err' : ''}`}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor="ms-pw-new" className="block text-caption text-t-secondary">
              New password
            </label>
            <input
              id="ms-pw-new"
              type={showNew ? 'text' : 'password'}
              value={newPassword}
              onFocus={() => scrollFieldIntoView(newRef.current)}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setErr((p) => ({ ...p, newPassword: '' }));
              }}
              placeholder="Min 6 characters"
              className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowNew((s) => !s)}
            aria-label={showNew ? 'Hide new password' : 'Show new password'}
            className="size-11 shrink-0 grid place-items-center text-t-secondary cursor-pointer"
          >
            <EyeIcon shown={showNew} />
          </button>
        </div>
        {err.newPassword ? (
          <p role="alert" className="-mt-2 px-1 text-[12px] font-bold text-[#dc2626]">
            {err.newPassword}
          </p>
        ) : null}

        <div
          ref={confRef}
          className={`kf-field bg-b-surface2 ${err.confirmPassword ? 'kf-err' : ''}`}
        >
          <label htmlFor="ms-pw-conf" className="block text-caption text-t-secondary">
            Confirm password
          </label>
          <input
            id="ms-pw-conf"
            type={showNew ? 'text' : 'password'}
            value={confirmPassword}
            onFocus={() => scrollFieldIntoView(confRef.current)}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setErr((p) => ({ ...p, confirmPassword: '' }));
            }}
            placeholder="Repeat new password"
            className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
        {err.confirmPassword ? (
          <p role="alert" className="-mt-2 px-1 text-[12px] font-bold text-[#dc2626]">
            {err.confirmPassword}
          </p>
        ) : null}
      </div>
    </GlassSheet>
  );
}

export function MobileEditShopSheet({ company, onSaved, onClose }) {
  const [form, setForm] = useState({
    shopName: company?.shopName || '',
    shortcut: company?.shortcut || '',
    ownerName: company?.ownerName || '',
    phone: company?.phone || '',
    email: company?.email || '',
    address: company?.address || '',
    saleCustomerMode: company?.settings?.saleCustomerMode || 'fixed',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [removeLogo, setRemoveLogo] = useState(false);
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);
  const logoInputRef = useRef(null);
  const logoObjectUrlRef = useRef(null);

  const revokeLogoUrl = () => {
    if (logoObjectUrlRef.current) {
      URL.revokeObjectURL(logoObjectUrlRef.current);
      logoObjectUrlRef.current = null;
    }
  };

  useEffect(() => () => revokeLogoUrl(), []);

  const displayedLogo =
    logoPreview || (!removeLogo ? company?.logo || company?.logoDataUrl || '' : '');
  const showLogoImg = Boolean(displayedLogo) && failedLogoUrl !== displayedLogo;
  const logoFallbackText = (form.shortcut || form.shopName || 'SH')
    .trim()
    .slice(0, 3)
    .toUpperCase();

  const handleLogoSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pop.error('Select a PNG, JPG, or WebP image');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      pop.error('Max logo size is 8 MB');
      return;
    }
    revokeLogoUrl();
    const url = URL.createObjectURL(file);
    logoObjectUrlRef.current = url;
    setLogoFile(file);
    setLogoPreview(url);
    setRemoveLogo(false);
    setFailedLogoUrl(null);
  };

  const handleRemoveLogo = () => {
    navigator.vibrate?.(6);
    revokeLogoUrl();
    setLogoFile(null);
    setLogoPreview('');
    setRemoveLogo(true);
    setFailedLogoUrl(null);
  };

  const setKey = (k) => (e) => {
    setForm((p) => ({ ...p, [k]: e.target.value }));
    if (k === 'shopName') setErr('');
  };

  const handleSave = async () => {
    if (!form.shopName.trim()) {
      setErr('Shop name required.');
      scrollFieldIntoView(nameRef.current);
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('shopName', form.shopName.trim());
      fd.append('shortcut', form.shortcut.trim());
      fd.append('ownerName', form.ownerName.trim());
      fd.append('phone', form.phone || '');
      fd.append('email', form.email || '');
      fd.append('address', form.address || '');
      fd.append('saleCustomerMode', form.saleCustomerMode || 'fixed');
      if (logoFile) {
        fd.append('logo', logoFile);
      } else if (removeLogo) {
        fd.append('removeLogo', 'true');
      }
      const updated = await service.updateCompany(fd);
      const existing = await getMeta('company_profile').catch(() => null);
      const enriched = await cacheCompanySnapshot(updated, existing);
      window.dispatchEvent(new Event('company-updated'));
      revokeLogoUrl();
      pop.added('Company updated');
      onSaved?.(enriched || updated);
      onClose?.();
    } catch (e) {
      pop.error(e?.response?.data?.message || 'Failed to update company');
    } finally {
      setSaving(false);
    }
  };

  const field = (id, label, key, type = 'text', placeholder = '') => (
    <div key={id} className="kf-field bg-b-surface2">
      <label htmlFor={id} className="block text-caption text-t-secondary">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={form[key]}
        onChange={setKey(key)}
        placeholder={placeholder}
        className="mt-1 w-full bg-transparent text-[16px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
      />
    </div>
  );

  return (
    <GlassSheet
      title="Company Info"
      manageHistory={false}
      onClose={saving ? undefined : onClose}
      footer={
        <IconActionButton
          label="Save company info"
          variant="primary"
          icon={<ConfirmIcon />}
          loading={saving}
          onClick={handleSave}
          className="flex-1"
        />
      }
    >
      <div className="space-y-4">
        <div className="kf-field bg-b-surface2 flex items-center gap-3.5">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoSelect}
            className="hidden"
            aria-label="Choose company logo"
          />
          <div className="size-16 shrink-0 rounded-2xl overflow-hidden bg-b-surface1 border border-s-subtle flex items-center justify-center p-1.5">
            {showLogoImg ? (
              <img
                src={displayedLogo}
                alt={form.shortcut || form.shopName || 'Company logo'}
                className="size-full object-contain"
                onError={() => setFailedLogoUrl(displayedLogo)}
              />
            ) : (
              <span className="text-[15px] font-extrabold text-t-primary">{logoFallbackText}</span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-caption font-bold uppercase tracking-wider text-t-secondary">
              Company Logo
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  navigator.vibrate?.(6);
                  logoInputRef.current?.click();
                }}
                className="px-3 py-1.5 rounded-full text-[12px] font-extrabold text-white bg-[#713478] cursor-pointer disabled:opacity-55"
              >
                {displayedLogo ? 'Change Logo' : 'Upload Logo'}
              </button>
              {displayedLogo ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRemoveLogo}
                  className="px-3 py-1.5 rounded-full text-[12px] font-extrabold text-[#dc2626] bg-[#dc2626]/10 border border-[#dc2626]/25 cursor-pointer disabled:opacity-55"
                >
                  Remove
                </button>
              ) : null}
            </div>
            <p className="text-[11px] font-semibold text-t-tertiary">
              Used on invoices, PDF exports &amp; header
            </p>
          </div>
        </div>

        <div ref={nameRef} className={`kf-field bg-b-surface2 ${err ? 'kf-err' : ''}`}>
          <label htmlFor="ms-shop-name" className="block text-caption text-t-secondary">
            Shop name
          </label>
          <input
            id="ms-shop-name"
            type="text"
            value={form.shopName}
            onFocus={() => scrollFieldIntoView(nameRef.current)}
            onChange={setKey('shopName')}
            placeholder="Shop name"
            className="mt-1 w-full bg-transparent text-[17px] font-bold text-t-primary placeholder:text-t-tertiary outline-none"
          />
        </div>
        {err ? (
          <p role="alert" className="-mt-2 px-1 text-[12px] font-bold text-[#dc2626]">
            {err}
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          {field('ms-shop-short', 'Shortcut', 'shortcut', 'text', 'e.g. ABC')}
          {field('ms-shop-phone', 'Phone', 'phone', 'tel', '0300...')}
        </div>

        {field('ms-shop-owner', 'Owner name', 'ownerName', 'text', 'Owner name')}
        {field('ms-shop-email', 'Shop email', 'email', 'email', 'shop@example.com')}
        {field('ms-shop-addr', 'Address', 'address', 'text', 'Market address')}

        <div className="space-y-2 pt-1">
          <p className="text-caption font-bold uppercase tracking-wider text-t-secondary px-1">
            Sale Customers
          </p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Sale customer mode">
            {SALE_MODE_OPTIONS.map((opt) => {
              const active = form.saleCustomerMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    navigator.vibrate?.(6);
                    setForm((p) => ({ ...p, saleCustomerMode: opt.id }));
                  }}
                  className={`kf-key !min-h-[46px] !px-1.5 text-[12px] font-extrabold cursor-pointer ${
                    active ? 'kf-on' : 'bg-b-surface2 text-t-primary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="px-1 text-[12px] font-semibold text-t-secondary">
            {SALE_MODE_HELP[form.saleCustomerMode] || SALE_MODE_HELP.fixed}
          </p>
        </div>
      </div>
    </GlassSheet>
  );
}
