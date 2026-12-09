import { Link } from 'react-router-dom';
import { ArrowRight01Icon, ComputerIcon, LockPasswordIcon } from '@hugeicons/core-free-icons';
import { Button, Card, Field } from '../../../../components/ui';
import { HugeIcon } from '../../../../components/icons/HugeIcon';

/**
 * Pure JSX Security & Password tab for Profile.
 */
export default function SecurityTab({ pwForm, onChangePw, saving, onSubmit }) {
  return (
    <Card
      title="Change Password"
      subtitle="Ensure your account uses a strong, unique password"
      icon={LockPasswordIcon}
    >
      <div className="space-y-6">
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { key: 'currentPassword', label: 'Current Password' },
              { key: 'newPassword', label: 'New Password' },
              { key: 'confirmPassword', label: 'Confirm New Password' },
            ].map((f) => (
              <Field
                key={f.key}
                label={f.label}
                type="password"
                icon={LockPasswordIcon}
                value={pwForm[f.key]}
                onChange={(e) => onChangePw((p) => ({ ...p, [f.key]: e.target.value }))}
                placeholder="••••••••"
                disabled={saving}
              />
            ))}
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={saving} disabled={saving}>
              {saving ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </form>

        <div className="pt-5 border-t border-s-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sub-title-2 font-bold text-t-primary flex items-center gap-2">
              <HugeIcon icon={ComputerIcon} size={18} tone="brand" />
              <span>Logged-in Devices & Active Sessions</span>
            </h3>
            <p className="text-caption text-t-secondary">
              View and terminate active sessions across phones, tablets, and desktops.
            </p>
          </div>
          <Link to="/settings">
            <Button type="button" variant="stroke" size="sm" iconRight={ArrowRight01Icon}>
              Manage Devices
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
