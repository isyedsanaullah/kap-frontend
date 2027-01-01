import { Spinner } from '../ui/Spinner';

/**
 * Animated Brand Wordmark Pulse Loader
 */
export function BrandPulseLoader({ label = 'POS', text = 'Loading workspace...' }) {
  const letters = String(label || 'POS').split('');
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center py-14 px-4">
      <div className="flex items-center gap-1.5">
        {letters.map((ch, idx) => (
          <span
            key={idx}
            style={{ animationDelay: `${idx * 75}ms` }}
            className="text-2xl font-extrabold tracking-tight text-[var(--accent-text,var(--primary-01))] animate-pulse"
          >
            {ch}
          </span>
        ))}
      </div>
      {text && <p className="mt-3 text-caption font-medium text-t-secondary">{text}</p>}
    </div>
  );
}

/**
 * Full-Screen Blurred Loading Overlay
 */
export function FullPageLoader({ text, label }) {
  const displayText = text || label || 'Loading workspace...';
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[999] flex flex-col items-center justify-center bg-b-surface1/85 backdrop-blur-md p-6"
    >
      <Spinner size="lg" />
      <p className="mt-4 text-sub-title-2 font-semibold text-t-primary">{displayText}</p>
    </div>
  );
}
