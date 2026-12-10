import Icon from './MobileNotificationIcons';

const BLUE = '#3649a8';
const GREEN = '#0f6b4f';
const AMBER = '#a9581a';
const RED = '#dc2626';
const TITLES = {
  LOGIN_ALERT: 'New login',
  SALE_UPDATE_RESTORE: 'Stock restored',
  SALE_UPDATE_DEDUCT: 'Stock deducted',
};

function look(type = '') {
  const deleted = type.endsWith('DELETED');
  if (type === 'LOGIN_ALERT') return ['login', 'lock', RED];
  if (type.startsWith('SALE')) return ['sale', 'receipt', deleted ? RED : BLUE];
  if (type.startsWith('PRODUCT') || type.includes('STOCK')) {
    const color =
      deleted || type === 'OUT_OF_STOCK'
        ? RED
        : type === 'STOCK_ADDED' || type === 'PRODUCT_CREATED'
          ? GREEN
          : AMBER;
    return ['stock', type === 'LOW_STOCK' || type === 'OUT_OF_STOCK' ? 'alert' : 'box', color];
  }
  if (type.startsWith('CUSTOMER')) return ['people', 'user', deleted ? RED : GREEN];
  if (type === 'PAYMENT_RECEIVED') return ['people', 'cash', GREEN];
  if (type === 'DUE_REMINDER') return ['people', 'clock', AMBER];
  return ['system', 'gear', BLUE];
}

function ago(date, nowMs) {
  const m = Math.max(0, Math.floor((nowMs - new Date(date).getTime()) / 60000));
  if (Number.isNaN(m) || m < 1) return 'now';
  if (m < 60) return `${m}m`;
  return m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
}

function Action({ label, icon, onClick, disabled, spin, color }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      style={{ color }}
      className="kmini size-11 grid place-items-center bg-b-surface1 text-t-secondary disabled:opacity-40 cursor-pointer"
    >
      <Icon name={spin ? 'refresh' : icon} className={spin ? 'kai-spin' : ''} />
    </button>
  );
}

export default function MobileNotificationCard({
  item,
  nowMs,
  revoked,
  revoking,
  onOpen,
  onRevoke,
  onRead,
  onDelete,
}) {
  const [group, icon, color] = look(item.type);
  const label = (item.type || 'SYSTEM_ALERT').replace(/_/g, ' ').toLowerCase();
  const title = TITLES[item.type] || label.charAt(0).toUpperCase() + label.slice(1);
  const message = (item.message || '').replace(/^[^\p{L}\p{N}"]+/u, '');
  const isLogin = item.type === 'LOGIN_ALERT';
  const device = [
    message.match(/"(.+?)"/)?.[1],
    item.data?.deviceName,
    item.data?.browser,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <article
      className={`knc knc-${group} bg-b-surface2 ${item.isRead ? '' : 'is-unread'}`}
      style={{ '--c': color }}
    >
      <button type="button" onClick={onOpen} className="w-full min-h-11 flex items-start gap-3 text-left cursor-pointer">
        <span className="knc-badge">
          <Icon name={icon} size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold text-t-primary">{title}</span>
          <span className="block text-[13px] text-t-secondary line-clamp-2">
            {isLogin && device ? device : message}
          </span>
        </span>
        <span className="flex items-center gap-1.5 text-[12px] font-semibold text-t-secondary tabular-nums">
          {!item.isRead && <span className="knc-dot" aria-label="Unread" />}
          {ago(item.createdAt, nowMs)}
        </span>
      </button>
      <div className="mt-2 flex justify-end gap-2.5">
        {isLogin && (
          <Action
            label={item.data?.sessionId ? 'Revoke session' : 'View sessions'}
            icon={item.data?.sessionId ? 'revoke' : 'link'}
            onClick={onRevoke}
            disabled={revoked || revoking}
            spin={revoking}
            color={RED}
          />
        )}
        {!item.isRead && <Action label="Mark read" icon="check" onClick={onRead} />}
        <Action label="Delete alert" icon="trash" onClick={onDelete} />
      </div>
    </article>
  );
}
