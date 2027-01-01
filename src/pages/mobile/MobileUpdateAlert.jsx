import { useAppUpdate } from '../../context/appUpdateContext';
import { SpinnerIcon } from './ActionIcons';

/**
 * Dismissible phone-only Update Available frosted-glass alert banner.
 * Renders nothing when already on the latest version or dismissed for the session.
 */
export default function MobileUpdateAlert() {
  const {
    updateAvailable,
    alertDismissed,
    currentVersion,
    latestVersion,
    updating,
    applyUpdate,
    dismissAlert,
  } = useAppUpdate();

  if (!updateAvailable || alertDismissed) return null;

  const showVersionDiff = Boolean(latestVersion && latestVersion !== currentVersion);

  return (
    <div className="center-with-sidebar pt-1 pb-2 relative z-[15]" role="status" aria-live="polite">
      <div className="kupd-alert">
        <span className="kupd-alert-icon" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 20h14" />
          </svg>
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[13.5px] font-extrabold text-t-primary leading-tight truncate">
              Update Available
            </span>
            {showVersionDiff && (
              <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-[#0B4D94]/12 dark:bg-[#60a5fa]/20 text-[#0B4D94] dark:text-[#93c5fd] text-[10px] font-extrabold tabular-nums">
                v{latestVersion}
              </span>
            )}
          </div>
          <p className="text-[11.5px] font-semibold text-t-secondary leading-snug mt-0.5 truncate">
            A newer version of the app is ready.
          </p>
        </div>

        <button
          type="button"
          disabled={updating}
          onClick={() => {
            navigator.vibrate?.(8);
            applyUpdate();
          }}
          className="kupd-alert-btn cursor-pointer disabled:opacity-65"
        >
          {updating ? (
            <>
              <SpinnerIcon />
              <span>Updating</span>
            </>
          ) : (
            <span>Update Now</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(4);
            dismissAlert();
          }}
          aria-label="Dismiss update alert"
          className="size-8 shrink-0 rounded-full grid place-items-center text-t-secondary hover:text-t-primary cursor-pointer"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
