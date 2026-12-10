import Icon from './MobileNotificationIcons';

export default function MobileNotificationsBar({
  filter,
  onFilter,
  busy,
  unread,
  hasRead,
  onRefresh,
  onReadAll,
  onClear,
}) {
  const action = (id, label, icon, onClick) => (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={Boolean(busy)}
      className="kmini size-11 grid place-items-center bg-b-surface2 text-t-primary disabled:opacity-40 cursor-pointer"
    >
      <Icon name={icon} className={busy === id && id === 'refresh' ? 'kai-spin' : ''} />
    </button>
  );

  return (
    <div className="sticky top-0 z-20 -mx-3 px-3 pt-2 pb-3 flex items-center gap-2 bg-b-surface1/95 backdrop-blur-md">
      {['all', 'unread'].map((f) => (
        <button
          key={f}
          type="button"
          aria-pressed={filter === f}
          onClick={() => onFilter(f)}
          className={`kf-key knb-pill capitalize cursor-pointer ${
            filter === f ? 'kf-on' : 'bg-b-surface2 text-t-primary'
          }`}
        >
          {f}
        </button>
      ))}
      <span className="flex-1" />
      {action('refresh', 'Refresh alerts', 'refresh', onRefresh)}
      {unread > 0 && action('read', 'Mark all read', 'checks', onReadAll)}
      {hasRead && action('clear', 'Clear read alerts', 'trash', onClear)}
    </div>
  );
}
