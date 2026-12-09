import { Mail01Icon, UserIcon } from '@hugeicons/core-free-icons';
import { Button, Card, Field } from '../../../../components/ui';

/**
 * Pure JSX Personal Information tab for Profile.
 */
export default function ProfileDetailsTab({ form, onChange, saving, onSubmit }) {
  return (
    <Card
      title="Personal Information"
      subtitle="Update your display name and login email address"
      icon={UserIcon}
    >
      <form onSubmit={onSubmit} className="space-y-4 max-w-md">
        <Field
          label="Full Name"
          icon={UserIcon}
          value={form.name}
          onChange={(e) => onChange((p) => ({ ...p, name: e.target.value }))}
          placeholder="Your name"
          disabled={saving}
        />

        <Field
          label="Email Address"
          type="email"
          icon={Mail01Icon}
          value={form.email}
          onChange={(e) => onChange((p) => ({ ...p, email: e.target.value }))}
          placeholder="you@example.com"
          disabled={saving}
        />

        <Button type="submit" variant="primary" loading={saving} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </form>
    </Card>
  );
}
