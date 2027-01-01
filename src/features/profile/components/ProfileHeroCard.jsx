import { useState } from 'react';
import {
  Building03Icon,
  Calendar03Icon,
  Call02Icon,
  Camera01Icon,
  CropIcon,
  Delete02Icon,
  ImageUploadIcon,
  Location01Icon,
  Mail01Icon,
  SecurityCheckIcon,
  ViewIcon,
} from '@hugeicons/core-free-icons';
import { Button, Card, Label } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const getInitials = (name) =>
  name
    ? name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : '?';

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

/**
 * Full-View Profile Hero Card with Owner Picture, Identity Badges, and Photo Actions (Set / Crop / View / Delete)
 */
export default function ProfileHeroCard({
  user,
  company,
  avatarUrl = '',
  isAdmin = false,
  savingAvatar = false,
  onUploadClick,
  onCropClick,
  onViewPhotoClick,
  onDeletePhotoClick,
}) {
  const [failedUrl, setFailedUrl] = useState(null);
  const hasPhoto = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  const displayName = user?.name || company?.ownerName || 'User';
  const roleLabel = user?.role === 'admin' ? 'Administrator' : 'Staff Member';
  const isActive = user?.isActive !== false;

  return (
    <Card noPadding className="overflow-hidden">
      {/* Brand Blue Gradient Cover */}
      <div className="relative h-32 sm:h-36 bg-gradient-to-r from-[#0B4D94] via-[#135EAD] to-[#083B74] overflow-hidden">
        <div className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute left-1/3 -bottom-16 size-48 rounded-full bg-[#289A48]/20 blur-2xl" />

        <div className="relative h-full flex items-start justify-between p-5 max-md:p-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-caption font-semibold backdrop-blur-xs">
            <HugeIcon icon={SecurityCheckIcon} size={14} tone="inherit" />
            <span>{company?.shortcut || company?.shopName || 'Shop'} Workspace</span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-caption font-semibold border backdrop-blur-xs ${
                isActive
                  ? 'bg-[#289A48]/25 border-[#3DBE63]/50 text-white'
                  : 'bg-[#DC2626]/30 border-[#F87171]/50 text-white'
              }`}
            >
              <span className={`size-2 rounded-full ${isActive ? 'bg-[#3DBE63]' : 'bg-[#F87171]'}`} />
              {isActive ? 'Active' : 'Inactive'}
            </span>
            <Label variant="blue" className="!bg-white/15 !border-white/25 !text-white">
              {roleLabel}
            </Label>
          </div>
        </div>
      </div>

      {/* Main Identity & Photo Actions Bar */}
      <div className="px-6 pb-6 max-md:px-4 max-md:pb-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 -mt-14 sm:-mt-16">
          {/* Avatar + Identity Meta */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5 min-w-0">
            <div className="relative shrink-0 self-start">
              <button
                type="button"
                onClick={hasPhoto ? onViewPhotoClick : isAdmin ? onUploadClick : undefined}
                aria-label={hasPhoto ? 'View full profile picture' : 'Set profile picture'}
                className="group relative flex items-center justify-center size-28 sm:size-32 rounded-3xl bg-b-surface2 p-1.5 border border-s-subtle shadow-dropdown overflow-hidden cursor-pointer"
              >
                <div className="size-full rounded-[1.25rem] overflow-hidden bg-[var(--accent-soft)] flex items-center justify-center">
                  {hasPhoto ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={() => setFailedUrl(avatarUrl)}
                    />
                  ) : (
                    <span className="text-h3 font-bold text-[var(--accent-text)]">
                      {getInitials(displayName)}
                    </span>
                  )}
                </div>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={onUploadClick}
                  disabled={savingAvatar}
                  aria-label={hasPhoto ? 'Change profile picture' : 'Upload profile picture'}
                  title={hasPhoto ? 'Change profile picture' : 'Set profile picture'}
                  className="absolute -bottom-1.5 -right-1.5 flex items-center justify-center size-10 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] ring-4 ring-b-surface2 shadow-widget hover:scale-105 transition-transform cursor-pointer disabled:opacity-50"
                >
                  <HugeIcon icon={Camera01Icon} size={17} tone="inherit" />
                </button>
              )}
            </div>

            <div className="min-w-0 pt-1 sm:pb-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-h4 max-md:text-h5 font-bold text-t-primary truncate">
                  {displayName}
                </h2>
                {company?.ownerName && company.ownerName !== displayName && (
                  <Label variant="gray">Owner: {company.ownerName}</Label>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption text-t-secondary">
                {user?.email && (
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <HugeIcon icon={Mail01Icon} size={14} />
                    {user.email}
                  </span>
                )}
                {company?.shopName && (
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <HugeIcon icon={Building03Icon} size={14} />
                    {company.shopName}
                  </span>
                )}
                {company?.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <HugeIcon icon={Call02Icon} size={14} />
                    {company.phone}
                  </span>
                )}
                {company?.address && (
                  <span className="inline-flex items-center gap-1.5 truncate max-w-xs">
                    <HugeIcon icon={Location01Icon} size={14} />
                    {company.address}
                  </span>
                )}
                {user?.createdAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <HugeIcon icon={Calendar03Icon} size={14} />
                    Joined {fmtDate(user.createdAt)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Explicit Set / Crop / View / Delete Profile Pic Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasPhoto && (
              <Button type="button" variant="stroke" size="sm" icon={ViewIcon} onClick={onViewPhotoClick}>
                View Photo
              </Button>
            )}
            {isAdmin && (
              <>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  icon={ImageUploadIcon}
                  loading={savingAvatar}
                  disabled={savingAvatar}
                  onClick={onUploadClick}
                >
                  {hasPhoto ? 'Change Photo' : 'Set Photo'}
                </Button>
                {hasPhoto && (
                  <>
                    <Button
                      type="button"
                      variant="stroke"
                      size="sm"
                      icon={CropIcon}
                      disabled={savingAvatar}
                      onClick={onCropClick}
                    >
                      Crop
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      icon={Delete02Icon}
                      disabled={savingAvatar}
                      onClick={onDeletePhotoClick}
                    >
                      Delete Pic
                    </Button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
