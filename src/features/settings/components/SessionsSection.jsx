import {
  ComputerIcon,
  Logout03Icon,
  RefreshIcon,
  SmartPhone01Icon,
  Tablet01Icon,
} from '@hugeicons/core-free-icons';
import { Button, Card, Label, SkeletonCard } from '../../../components/ui';
import { EmptyState } from '../../../components/shared/EmptyState';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const getDeviceIcon = (deviceType) => {
  const type = (deviceType || '').toLowerCase();
  if (type === 'mobile' || type === 'phone') return SmartPhone01Icon;
  if (type === 'tablet') return Tablet01Icon;
  return ComputerIcon;
};

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return 'Unknown';
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

/**
 * Pure JSX Active Device Sessions section for Setting.
 */
export default function SessionsSection({
  sessions = [],
  currentSession,
  otherSessions = [],
  loading,
  revokingId,
  revokingAll,
  onRefresh,
  onAskRevokeSingle,
  onAskRevokeAll,
}) {
  return (
    <Card
      title="Logged-in Devices"
      subtitle="Monitor active sessions and revoke remote browser access"
      icon={ComputerIcon}
      headContent={
        <div className="flex flex-wrap items-center gap-2">
          <Label variant="blue">{sessions.length} Active</Label>
          <Button
            type="button"
            variant="stroke"
            size="xs"
            icon={RefreshIcon}
            loading={loading}
            onClick={onRefresh}
          >
            Refresh
          </Button>
          {otherSessions.length > 0 && (
            <Button
              type="button"
              variant="danger"
              size="xs"
              icon={Logout03Icon}
              disabled={revokingAll}
              onClick={onAskRevokeAll}
            >
              Log Out Others
            </Button>
          )}
        </div>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={ComputerIcon}
          title="No active session records found"
          description="Sign out and sign back in to establish a tracked device session."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentSession && (
            <div className="p-5 rounded-3xl bg-primary-01/[0.04] border-2 border-primary-01/30 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center justify-center size-11 rounded-2xl bg-[#289A48]/12 border border-[#289A48]/25 text-[#1E7B3A] dark:text-[#3DBE63] shrink-0">
                    <HugeIcon icon={getDeviceIcon(currentSession.deviceType)} size={20} tone="inherit" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sub-title-2 font-bold text-t-primary truncate">
                        {currentSession.deviceName || 'Current Device'}
                      </h3>
                      <Label variant="green">This Device</Label>
                    </div>
                    <p className="text-caption text-t-secondary capitalize mt-0.5 truncate">
                      {currentSession.deviceType || 'Desktop'} • {currentSession.os || 'OS'} • {currentSession.browser || 'Browser'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-s-subtle grid grid-cols-2 gap-2 text-caption">
                <div>
                  <span className="text-t-tertiary">IP Address</span>
                  <p className="font-mono text-t-primary font-medium truncate">
                    {currentSession.ip || 'Local / Network'}
                  </p>
                </div>
                <div>
                  <span className="text-t-tertiary">Last Active</span>
                  <p className="font-semibold text-[#1E7B3A] dark:text-[#3DBE63]">Active Now</p>
                </div>
              </div>
            </div>
          )}

          {otherSessions.map((sess) => (
            <div
              key={sess.id}
              className="p-5 rounded-3xl bg-b-surface1 border border-s-subtle space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center justify-center size-11 rounded-2xl bg-b-surface2 border border-s-subtle shrink-0">
                    <HugeIcon icon={getDeviceIcon(sess.deviceType)} size={20} tone="muted" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sub-title-2 font-bold text-t-primary truncate">
                        {sess.deviceName || 'Other Device'}
                      </h3>
                      <Label variant="gray">{sess.deviceType || 'Web'}</Label>
                    </div>
                    <p className="text-caption text-t-secondary capitalize mt-0.5 truncate">
                      {sess.os || 'OS'} • {sess.browser || 'Browser'}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="danger"
                  size="xs"
                  icon={Logout03Icon}
                  loading={revokingId === sess.id}
                  disabled={revokingId === sess.id}
                  aria-label="Log out from this device"
                  onClick={() => onAskRevokeSingle(sess)}
                />
              </div>

              <div className="pt-3 border-t border-s-subtle grid grid-cols-2 gap-2 text-caption">
                <div>
                  <span className="text-t-tertiary">IP Address</span>
                  <p className="font-mono text-t-primary font-medium truncate">{sess.ip || 'Unknown'}</p>
                </div>
                <div>
                  <span className="text-t-tertiary">Last Active</span>
                  <p className="text-t-primary font-medium">
                    {formatTimeAgo(sess.lastActive || sess.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
