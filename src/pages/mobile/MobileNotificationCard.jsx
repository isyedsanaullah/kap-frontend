import Icon from './MobileNotificationIcons';
import {
  cleanMessage,
  extractAccountName,
  formatAlertDateTime,
  formatLoginDevice,
  getNotificationTitle,
} from './notificationFormat';

/**
 * Calm neutral frosted-glass alert box:
 * - No distracting colors, no unread dots, no icons inside alert content.
 * - Icons are strictly for action buttons (Take action / Delete).
 * - No "Mark read" button (alerts auto-read on visit).
 * - Login alerts display Windows/Phone device type + date & time + "Take action".
 */
export default function MobileNotificationCard({
  item,
  hasLink = false,
  confirmed = false,
  revoked = false,
  onOpen,
  onTakeAction,
  onDelete,
}) {
  const isLogin = item.type === 'LOGIN_ALERT';
  const title = getNotificationTitle(item.type);
  const dateTime = formatAlertDateTime(item.createdAt);
  const device = isLogin ? formatLoginDevice(item) : '';
  const account = isLogin ? extractAccountName(item) : '';
  const message = isLogin ? '' : cleanMessage(item.message);
  const statusTag = isLogin ? (revoked ? 'Revoked' : confirmed ? 'Confirmed' : '') : '';

  const infoContent = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14.5px] font-bold text-t-primary leading-snug">
          {title}
        </span>
        {statusTag && <span className="knc-tag">{statusTag}</span>}
      </div>

      {isLogin ? (
        <p className="text-[13px] text-t-secondary mt-1 leading-snug">
          {device}
          {account ? ` · ${account}` : ''}
        </p>
      ) : (
        <p className="text-[13px] text-t-secondary mt-1 leading-snug line-clamp-2">
          {message}
        </p>
      )}

      {dateTime && (
        <p className="text-[11.5px] font-medium text-t-tertiary mt-1.5 tabular-nums">
          {dateTime}
        </p>
      )}
    </>
  );

  return (
    <article className="knc">
      <div className="flex items-start gap-3">
        {!isLogin && hasLink ? (
          <button
            type="button"
            onClick={onOpen}
            className="min-w-0 flex-1 text-left cursor-pointer"
          >
            {infoContent}
          </button>
        ) : (
          <div className="min-w-0 flex-1">{infoContent}</div>
        )}

        {!isLogin && (
          <button
            type="button"
            aria-label="Delete alert"
            onClick={onDelete}
            className="knc-icon-btn shrink-0"
          >
            <Icon name="trash" size={16} />
          </button>
        )}
      </div>

      {isLogin && (
        <div className="mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onTakeAction}
            className="knc-action-btn"
          >
            <Icon name="action" size={15} />
            <span>Take action</span>
          </button>
          <button
            type="button"
            aria-label="Delete alert"
            onClick={onDelete}
            className="knc-icon-btn shrink-0"
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      )}
    </article>
  );
}
