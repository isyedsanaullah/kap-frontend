import { useMemo } from 'react';
import { Building03Icon, Call02Icon, Location01Icon, Mail01Icon } from '@hugeicons/core-free-icons';
import { Button, Card, Field } from '../../../../components/ui';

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
      subtitle="Displayed on invoices, customer statements, and sidebar branding"
      icon={Building03Icon}
    >
      <form onSubmit={onSubmit} className="space-y-4 max-w-md">
        <Field
          label="Company Name"
          icon={Building03Icon}
          value={form.shopName || ''}
          onChange={(e) => onChange((p) => ({ ...p, shopName: e.target.value }))}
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

        <div>
          <label className="flex items-center mb-2 text-button text-t-primary">Company Logo</label>
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-2xl overflow-hidden bg-b-surface1 border border-s-subtle flex items-center justify-center shrink-0">
              {previewSrc ? (
                <img src={previewSrc} alt="Company logo preview" className="w-full h-full object-contain" />
              ) : (
                <span className="text-caption text-t-tertiary">No Logo</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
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

        <Button type="submit" variant="primary" loading={saving} disabled={saving}>
          {saving ? 'Saving...' : 'Save Company Details'}
        </Button>
      </form>
    </Card>
  );
}
