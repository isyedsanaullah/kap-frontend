import Icon from './MobileNotificationIcons';

/**
 * Simple transparent bar for phone Alerts.
 * No All/Unread tabs and no Mark all read button (alerts auto-read on visit).
 * Icons are strictly for actions: Refresh & Clear.
 */
export default function MobileNotificationsBar({
  total = 0,
  busy,
  onRefresh,
  onClear,
}) {
  return (
    <div className="knb-bar">
      <span className="knb-count tabular-nums">
        {total === 0 ? 'No alerts' : `${total} ${total === 1 ? 'alert' : 'alerts'}`}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Refresh alerts"
          disabled={Boolean(busy)}
          onClick={onRefresh}
          className="knc-icon-btn"
        >
          <Icon name="refresh" size={17} className={busy === 'refresh' ? 'kai-spin' : ''} />
        </button>
        {total > 0 && (
          <button
            type="button"
            aria-label="Clear alerts"
            disabled={Boolean(busy)}
            onClick={onClear}
            className="knc-icon-btn"
          >
            <Icon name="trash" size={17} />
          </button>
        )}
      </div>
    </div>
  );
}
