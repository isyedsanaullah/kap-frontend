import { useState } from 'react';
import {
  ArrowRight01Icon,
  Building03Icon,
  Camera01Icon,
  ComputerIcon,
  CropIcon,
  Delete02Icon,
  ImageUploadIcon,
  LockPasswordIcon,
  Mail01Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { Button, Card, Field, Label } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '—';

/**
 * Full-View Profile Overview + Direct Update Controls
 */
export default function ProfileOverviewSection({
  user,
  company,
  avatarUrl = '',
  isAdmin = false,
  profileForm,
  onChangeProfileForm,
  savingProfile = false,
  savingAvatar = false,
  onSaveProfile,
  onUploadPhoto,
  onCropPhoto,
  onDeletePhoto,
  onViewPhoto,
  onSwitchTab,
  onOpenSettings,
}) {
  const [failedUrl, setFailedUrl] = useState(null);
  const hasPhoto = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  const summaryRows = [
    { label: 'Account Name', value: user?.name || '—' },
    { label: 'Login Email', value: user?.email || '—' },
    { label: 'Account Role', value: user?.role ? user.role.toUpperCase() : '—' },
    { label: 'Account Status', value: user?.isActive !== false ? 'Active' : 'Inactive' },
    { label: 'Member Since', value: fmtDate(user?.createdAt) },
    { label: 'Company Name', value: company?.shopName ? (company.shortcut ? `${company.shopName} (${company.shortcut})` : company.shopName) : '—' },
    { label: 'Owner Name', value: company?.ownerName || '—' },
    { label: 'Business Phone', value: company?.phone || '—' },
    { label: 'Business Email', value: company?.email || '—' },
    { label: 'Business Address', value: company?.address || '—' },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left: Full Profile Snapshot */}
      <Card
        className="xl:col-span-5"
        title="Full Profile Details"
        subtitle="Complete account & workspace information"
        icon={UserIcon}
      >
        <div className="space-y-4">
          <dl className="divide-y divide-s-subtle">
            {summaryRows.map((row) => (
              <div key={row.label} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4 text-body-2">
                <dt className="text-t-secondary shrink-0">{row.label}</dt>
                <dd className="text-right font-semibold text-t-primary break-words">{row.value}</dd>
              </div>
            ))}
          </dl>

          {company?.businessDescription && (
            <div className="pt-3 border-t border-s-subtle space-y-1.5">
              <p className="text-caption font-semibold uppercase tracking-wider text-t-tertiary">
                About Business
              </p>
              <p className="text-caption text-t-secondary leading-relaxed">
                {company.businessDescription}
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Right: Update Options Stack */}
      <div className="xl:col-span-7 space-y-5">
        {/* 1. Update Personal Info */}
        <Card
          title="Personal Information"
          subtitle="Update your display name and login email address"
          icon={UserIcon}
        >
          <form onSubmit={onSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field
                label="Full Name"
                required
                icon={UserIcon}
                value={profileForm.name}
                onChange={(e) => onChangeProfileForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your name"
                disabled={savingProfile}
              />

              <Field
                label="Email Address"
                type="email"
                required
                icon={Mail01Icon}
                value={profileForm.email}
                onChange={(e) => onChangeProfileForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@example.com"
                disabled={savingProfile}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={savingProfile} disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Personal Info'}
              </Button>
            </div>
          </form>
        </Card>

        {/* 2. Profile Picture Manager (Set / Crop / Delete) */}
        {isAdmin && (
          <Card
            title="Profile Picture"
            subtitle="Shown in the top-right header, mobile bar, and public company profile"
            icon={Camera01Icon}
            headContent={<Label variant={hasPhoto ? 'green' : 'gray'}>{hasPhoto ? 'Photo Set' : 'Not Set'}</Label>}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={hasPhoto ? onViewPhoto : onUploadPhoto}
                  className="size-18 rounded-2xl overflow-hidden bg-b-surface1 border border-s-stroke2 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {hasPhoto ? (
                    <img
                      src={avatarUrl}
                      alt="Profile thumbnail"
                      className="size-full object-cover"
                      onError={() => setFailedUrl(avatarUrl)}
                    />
                  ) : (
                    <HugeIcon icon={UserIcon} size={26} tone="muted" />
                  )}
                </button>
                <div className="min-w-0 space-y-1">
                  <p className="text-sub-title-2 font-semibold text-t-primary">
                    {hasPhoto ? 'Owner profile portrait is active' : 'No profile picture set'}
                  </p>
                  <p className="text-caption text-t-secondary">
                    Upload JPG, PNG, or WebP up to 8 MB, crop 1:1, or remove anytime.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  icon={ImageUploadIcon}
                  loading={savingAvatar}
                  disabled={savingAvatar}
                  onClick={onUploadPhoto}
                >
                  {hasPhoto ? 'Set / Replace' : 'Set Picture'}
                </Button>
                {hasPhoto && (
                  <>
                    <Button
                      type="button"
                      variant="stroke"
                      size="sm"
                      icon={CropIcon}
                      disabled={savingAvatar}
                      onClick={onCropPhoto}
                    >
                      Crop
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      icon={Delete02Icon}
                      disabled={savingAvatar}
                      onClick={onDeletePhoto}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* 3. Quick Account & Security Shortcuts */}
        <Card title="Account & Workspace Controls" subtitle="Jump straight to password, branding, or device settings" icon={LockPasswordIcon}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onSwitchTab?.('Security')}
              className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle hover:border-s-highlight text-left transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-sub-title-2 font-semibold text-t-primary">Security</p>
                <p className="text-caption text-t-secondary truncate">Change password</p>
              </div>
              <HugeIcon icon={ArrowRight01Icon} size={16} />
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onSwitchTab?.('Company')}
                className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle hover:border-s-highlight text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sub-title-2 font-semibold text-t-primary">Company Info</p>
                  <p className="text-caption text-t-secondary truncate">Shop name &amp; logo</p>
                </div>
                <HugeIcon icon={Building03Icon} size={16} />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle hover:border-s-highlight text-left transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-sub-title-2 font-semibold text-t-primary">Devices</p>
                <p className="text-caption text-t-secondary truncate">Active sessions</p>
              </div>
              <HugeIcon icon={ComputerIcon} size={16} />
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
