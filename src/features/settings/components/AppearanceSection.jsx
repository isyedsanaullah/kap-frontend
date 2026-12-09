import { Moon02Icon, Settings01Icon, Sun03Icon } from '@hugeicons/core-free-icons';
import { Card, Label } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

/**
 * Pure JSX Light/Dark Theme selector section (KAP Brand Blue locked).
 */
export default function AppearanceSection({ theme, onSelectTheme }) {
  const options = [
    {
      id: 'light',
      label: 'Light Mode',
      desc: 'Crisp high-contrast daytime canvas',
      icon: Sun03Icon,
      tone: 'warning',
    },
    {
      id: 'dark',
      label: 'Dark Mode',
      desc: 'Low-glare nighttime surface palette',
      icon: Moon02Icon,
      tone: 'brand',
    },
  ];

  return (
    <Card
      title="Appearance & Interface"
      subtitle="Choose Light or Dark mode for this browser (KAP Brand Blue accent active)"
      icon={Settings01Icon}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
        {options.map((opt) => {
          const active = theme === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectTheme(opt.id)}
              className={`p-4 rounded-3xl border text-left transition-all flex items-center gap-3.5 cursor-pointer ${
                active
                  ? 'border-primary-01 bg-primary-01/8 shadow-widget'
                  : 'border-s-subtle bg-b-surface1 hover:border-s-highlight'
              }`}
            >
              <div className="flex items-center justify-center size-11 rounded-2xl bg-b-surface2 border border-s-subtle shrink-0">
                <HugeIcon icon={opt.icon} size={20} tone={opt.tone} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sub-title-2 font-bold text-t-primary">{opt.label}</p>
                <p className="text-caption text-t-secondary mt-0.5">{opt.desc}</p>
              </div>
              {active && <Label variant="blue">Active</Label>}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
