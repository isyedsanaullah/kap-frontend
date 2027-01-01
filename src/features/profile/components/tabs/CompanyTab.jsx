import { useMemo } from 'react';
import { Building03Icon, Call02Icon, Location01Icon, Mail01Icon, UserIcon } from '@hugeicons/core-free-icons';
import { Button, Card, Field } from '../../../../components/ui';
import { SegmentedControl } from '../../../../components/shared/SegmentedControl';

const SALE_MODE_DESCRIPTIONS = {
  fixed: 'Registered customers required on every sale (supports dues & later payments).',
  walkin: 'Quick counter sales without customer records (paid in full with instant invoice).',
  both: 'Cashiers can choose a registered customer or a quick walk-in sale on each invoice.',
};

/**
 * Pure JSX Company Details & Logo upload tab for Profile.
 */
export default function CompanyTab({
  form,
  onChange,
  logoFile,
  logoUrl,
  onSelectLogo,
  saving,
  onSubmit,
}) {
  const previewSrc = useMemo(
    () => (logoFile ? URL.createObjectURL(logoFile) : logoUrl || ''),
    [logoFile, logoUrl]
  );

  return (
    <Card
      title="Company Details"
      subtitle="Displayed on invoices, customer statements, public landing page, and sidebar branding"
      icon={Building03Icon}
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Company Name"
            icon={Building03Icon}
            value={form.shopName || ''}
            onChange={(e) => onChange((p) => ({ ...p, shopName: e.target.value }))}
            disabled={saving}
          />

          <Field
            label="Short Code (Shortcut)"
            value={form.shortcut || ''}
            onChange={(e) => onChange((p) => ({ ...p, shortcut: e.target.value }))}
            placeholder="e.g. ABC"
            disabled={saving}
          />

          <Field
            label="Owner / Proprietor Name"
            icon={UserIcon}
            value={form.ownerName || ''}
            onChange={(e) => onChange((p) => ({ ...p, ownerName: e.target.value }))}
            disabled={saving}
          />

          <Field
            label="Phone"
            type="tel"
            icon={Call02Icon}
            value={form.phone || ''}
            onChange={(e) => onChange((p) => ({ ...p, phone: e.target.value }))}
            disabled={saving}
          />

          <Field
            label="Email"
            type="email"
            icon={Mail01Icon}
            value={form.email || ''}
            onChange={(e) => onChange((p) => ({ ...p, email: e.target.value }))}
            disabled={saving}
          />

          <Field
            label="Address"
            icon={Location01Icon}
            value={form.address || ''}
            onChange={(e) => onChange((p) => ({ ...p, address: e.target.value }))}
            disabled={saving}
          />
        </div>

        <Field
          label="Business Description"
          textarea
          value={form.businessDescription || ''}
          onChange={(e) => onChange((p) => ({ ...p, businessDescription: e.target.value }))}
          placeholder="Short summary of your products and services..."
          disabled={saving}
        />

        <div className="space-y-2">
          <label className="flex items-center text-button text-t-primary">
            Sale Customer Mode
          </label>
          <SegmentedControl
            value={form.saleCustomerMode || 'fixed'}
            onChange={(val) => onChange((p) => ({ ...p, saleCustomerMode: val }))}
            items={[
              { id: 'fixed', label: 'Fixed Customers Only' },
              { id: 'walkin', label: 'Walk-in Only' },
              { id: 'both', label: 'Both' },
            ]}
          />
          <p className="text-[11px] text-t-tertiary">
            {SALE_MODE_DESCRIPTIONS[form.saleCustomerMode || 'fixed']}
          </p>
        </div>

        <div>
          <label className="flex items-center mb-2 text-button text-t-primary">Company Logo</label>
          <div className="flex flex-wrap items-center gap-4">
            <div className="size-16 rounded-2xl overflow-hidden bg-b-surface1 border border-s-subtle flex items-center justify-center shrink-0">
              {previewSrc ? (
                <img src={previewSrc} alt="Company logo preview" className="w-full h-full object-contain" />
              ) : (
                <span className="text-caption text-t-tertiary">No Logo</span>
              )}
            </div>
            <div className="flex-1 min-w-[220px]">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files?.[0]) onSelectLogo(e.target.files[0]);
                }}
                disabled={saving}
                className="w-full text-caption text-t-secondary file:mr-3 file:py-2 file:px-4 file:rounded-full file:border file:border-s-subtle file:text-caption file:font-semibold file:bg-b-surface1 file:text-t-primary hover:file:bg-b-highlight cursor-pointer"
              />
              <p className="text-[11px] text-t-tertiary mt-1">
                PNG, JPG, or SVG. Uploaded to Cloudinary on save.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={saving} disabled={saving}>
            {saving ? 'Saving...' : 'Save Company Details'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
