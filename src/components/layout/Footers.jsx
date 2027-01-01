import { Call02Icon, Mail01Icon, Location01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * DashboardFooter — Lightweight internal portal footer
 */
export function DashboardFooter({
  appName = 'Shop',
  version = 'v2.9.0',
  isOnline = true,
}) {
  return (
    <footer className="mt-8 pt-5 pb-4 border-t border-s-subtle flex flex-col sm:flex-row items-center justify-between gap-3 text-caption text-t-tertiary">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 font-medium text-t-secondary">
          <span className={`size-2 rounded-full ${isOnline ? 'bg-[#289A48]' : 'bg-[#DC2626]'}`} />
          {isOnline ? 'All systems operational' : 'Offline mode active'}
        </span>
        <span>•</span>
        <span>
          © {new Date().getFullYear()} {appName}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="px-2.5 py-0.5 rounded-lg bg-b-surface2 border border-s-subtle font-mono text-[11px] text-t-secondary">
          {version}
        </span>
      </div>
    </footer>
  );
}

/**
 * PublicFooter — Core 2.0 Light Public Landing Footer wired to company profile
 */
export function PublicFooter({
  brandName = 'Shop',
  shortcut = '',
  logo = '',
  description = 'Inventory, sales and customer management.',
  email = '',
  phone = '',
  location = '',
}) {
  const year = new Date().getFullYear();
  const badgeText = (shortcut || brandName || 'SH').trim().slice(0, 3).toUpperCase();

  return (
    <footer className="relative overflow-hidden bg-b-surface2 text-t-secondary border-t border-s-subtle">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B4D94] via-[#289A48] to-[#0B4D94]" />
      <div className="pointer-events-none absolute -right-24 top-10 size-72 rounded-full bg-[#289A48]/[0.06] blur-[100px]" />
      <div className="pointer-events-none absolute -left-24 bottom-0 size-72 rounded-full bg-[#0B4D94]/[0.05] blur-[100px]" />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-s-subtle pb-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-3">
              {logo ? (
                <span className="flex items-center justify-center size-11 rounded-2xl bg-b-depth2 border border-s-subtle p-1.5 shadow-widget overflow-hidden">
                  <img src={logo} alt={`${brandName} logo`} className="size-full object-contain" />
                </span>
              ) : (
                <span className="flex items-center justify-center size-11 rounded-2xl bg-[#0B4D94] text-white font-bold shadow-widget">
                  {badgeText}
                </span>
              )}
              <span className="text-xl font-extrabold text-t-primary tracking-tight">{brandName}</span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-t-secondary">{description}</p>
          </div>

          <div className="space-y-4 lg:col-span-5 lg:col-start-8">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-t-primary">Contact Details</h4>
            <ul className="space-y-3 text-sm">
              {phone && (
                <li className="flex items-start gap-3 rounded-2xl bg-b-depth2 border border-s-subtle p-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0B4D94]/[0.09] text-[#0B4D94]">
                    <HugeIcon icon={Call02Icon} size={17} tone="inherit" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-t-tertiary">Phone</p>
                    <a href={`tel:${phone}`} className="font-semibold text-t-primary hover:text-[#0B4D94] transition-colors">
                      {phone}
                    </a>
                  </div>
                </li>
              )}
              {email && (
                <li className="flex items-start gap-3 rounded-2xl bg-b-depth2 border border-s-subtle p-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#289A48]/[0.10] text-[#1E7B3A]">
                    <HugeIcon icon={Mail01Icon} size={17} tone="inherit" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-t-tertiary">Email</p>
                    <a href={`mailto:${email}`} className="font-semibold text-t-primary hover:text-[#0B4D94] transition-colors">
                      {email}
                    </a>
                  </div>
                </li>
              )}
              {location && (
                <li className="flex items-start gap-3 rounded-2xl bg-b-depth2 border border-s-subtle p-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0B4D94]/[0.09] text-[#0B4D94]">
                    <HugeIcon icon={Location01Icon} size={17} tone="inherit" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-t-tertiary">Address</p>
                    <span className="font-medium text-t-primary">{location}</span>
                  </div>
                </li>
              )}
              {!phone && !email && !location && (
                <li className="rounded-2xl bg-b-depth2 border border-s-subtle p-3.5 text-xs text-t-tertiary">
                  {brandName} — Inventory, Sales &amp; Customer Portal
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-6 text-xs text-t-tertiary sm:flex-row">
          <p>
            © {year} {brandName}. All rights reserved.
          </p>
          <span>Inventory, Sales &amp; Customer Portal</span>
        </div>
      </div>
    </footer>
  );
}

export default DashboardFooter;
