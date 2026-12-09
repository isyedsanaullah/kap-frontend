import { UserIcon } from '@hugeicons/core-free-icons';
import { Card } from '../../../components/ui';

/**
 * Pure JSX Account & Role summary section for Setting.
 */
export default function AccountSection({ user }) {
  const fields = [
    { label: 'Name', value: user?.name || 'User' },
    { label: 'Email', value: user?.email || 'N/A' },
    { label: 'Assigned Role', value: user?.role || 'User', capitalize: true },
  ];

  return (
    <Card
      title="Account & Role"
      subtitle="Current authenticated session identity"
      icon={UserIcon}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {fields.map((f) => (
          <div key={f.label} className="p-4 rounded-2xl bg-b-surface1 border border-s-subtle">
            <span className="text-caption text-t-tertiary">{f.label}</span>
            <p className={`text-sub-title-2 font-bold text-t-primary mt-0.5 truncate ${f.capitalize ? 'capitalize text-primary-01' : ''}`}>
              {f.value}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
