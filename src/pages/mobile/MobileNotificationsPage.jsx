import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { pop } from './pop';
import MobileNotificationCard from './MobileNotificationCard';
import MobileNotificationsBar from './MobileNotificationsBar';
import MobileLoginActionModal from './MobileLoginActionModal';
import MobilePagination from './MobilePagination';
import {
  extractAccountName,
  formatAlertDateTime,
  formatLoginDevice,
} from './notificationFormat';

const PAGE_SIZE = 15;
const CONFIRMED_KEY = 'kap_confirmed_logins_v1';
const REVOKED_KEY = 'kap_revoked_logins_v1';
const changed = () => window.dispatchEvent(new Event('kap-notifs-changed'));

function readIdList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeIdList(key, ids) {
  try {
    localStorage.setItem(key, JSON.stringify(ids.slice(-100)));
  } catch {
    // ignore storage errors
  }
}

function linkFor({ type = '', referenceId: id, referenceType }) {
  const deleted = type.endsWith('DELETED');
  const to = (base) => (id && !deleted ? `${base}/${id}` : base);
  if (type === 'LOGIN_ALERT' || type === 'SYSTEM_ALERT') return null;
  if (type.startsWith('SALE')) return to('/sales');
  if (type.startsWith('PRODUCT') || type.includes('STOCK')) {
    return id && !deleted ? `/products/${id}` : type.includes('STOCK') ? '/stock' : '/products';
  }
  if (referenceType === 'Payment') return to('/payment-history');
  if (type === 'DUE_REMINDER' && !id) return '/due-reminders';
  if (type.startsWith('EMPLOYEE')) return '/employees';
  if (type === 'PROFILE_UPDATED') return '/profile';
  return to('/customers');
}

export default function MobileNotificationsPage() {
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(null);
  const [activeLogin, setActiveLogin] = useState(null);
  const [revoking, setRevoking] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);
  const [confirmedIds, setConfirmedIds] = useState(() => readIdList(CONFIRMED_KEY));
  const [revokedIds, setRevokedIds] = useState(() => readIdList(REVOKED_KEY));

  const load = useCallback(async () => {
    try {
      const res = await service.getNotifications();
      const items = Array.isArray(res) ? res : res?.notifications || [];
      const hasUnread = items.some((n) => !n.isRead);

      setList(hasUnread ? items.map((n) => ({ ...n, isRead: true })) : items);

      // Automatically mark all unread alerts as read when visiting Alerts
      if (hasUnread) {
        service
          .markAllNotificationsRead()
          .then(() => changed())
          .catch(() => {});
      }
    } catch {
      pop.error('Could not load alerts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('kap-mobile-refresh', load);
    return () => window.removeEventListener('kap-mobile-refresh', load);
  }, [load]);

  const run = async (id, task) => {
    setBusy(id);
    try {
      await task();
      changed();
    } catch {
      pop.error('Something went wrong');
    } finally {
      setBusy(null);
    }
  };

  const handleConfirmLogin = (n) => {
    if (!n?._id) return;
    setConfirmedIds((prev) => {
      if (prev.includes(n._id)) return prev;
      const next = [...prev, n._id];
      writeIdList(CONFIRMED_KEY, next);
      return next;
    });
    pop.info('Login confirmed');
    setActiveLogin(null);
  };

  const handleRevokeLogin = async (n) => {
    const sessionId = n?.data?.sessionId;
    if (!sessionId) {
      setActiveLogin(null);
      navigate('/settings');
      return;
    }
    setRevoking(true);
    try {
      await service.revokeSession(sessionId);
      pop.deleted('Session revoked');
    } catch (err) {
      if (err?.response?.status !== 404) {
        pop.error('Could not revoke');
        setRevoking(false);
        return;
      }
      pop.info('Already revoked');
    }
    setRevokedIds((prev) => {
      if (prev.includes(n._id)) return prev;
      const next = [...prev, n._id];
      writeIdList(REVOKED_KEY, next);
      return next;
    });
    setRevoking(false);
    setActiveLogin(null);
  };

  const handleRevokeAllOther = async () => {
    setRevokingAll(true);
    try {
      await service.revokeAllOtherSessions();
      pop.deleted('Other devices logged out');
      setActiveLogin(null);
    } catch {
      pop.error('Could not log out other devices');
    } finally {
      setRevokingAll(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);

  return (
    <div className="space-y-3">
      <MobileNotificationsBar
        total={list.length}
        busy={busy}
        onRefresh={() =>
          run('refresh', async () => {
            const res = await service.generateSystemNotifications();
            await load();
            if (res?.created > 0) pop.added(`${res.created} new alerts`);
            else pop.info('Up to date');
          })
        }
        onClear={() =>
          run('clear', async () => {
            await service.deleteReadNotifications();
            setList((l) => l.filter((n) => !n.isRead));
            setPage(1);
            pop.deleted('Alerts cleared');
          })
        }
      />

      {loading ? (
        [1, 2, 3].map((i) => <div key={i} className="knc knc-skel" />)
      ) : list.length === 0 ? (
        <div className="knc py-10 text-center">
          <p className="text-[14px] font-semibold text-t-secondary">No alerts</p>
        </div>
      ) : (
        list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((n) => {
          const link = linkFor(n);
          return (
            <MobileNotificationCard
              key={n._id}
              item={n}
              hasLink={Boolean(link)}
              confirmed={confirmedIds.includes(n._id)}
              revoked={revokedIds.includes(n._id)}
              onOpen={() => {
                if (link) navigate(link);
              }}
              onTakeAction={() => setActiveLogin(n)}
              onDelete={() =>
                run('delete', async () => {
                  await service.deleteNotification(n._id);
                  setList((l) => l.filter((x) => x._id !== n._id));
                  pop.deleted('Alert removed');
                })
              }
            />
          );
        })
      )}

      {list.length > PAGE_SIZE && (
        <MobilePagination
          currentPage={current}
          totalPages={totalPages}
          totalItems={list.length}
          pageSize={PAGE_SIZE}
          onPageChange={(p) => {
            setPage(p);
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      {activeLogin && (
        <MobileLoginActionModal
          item={activeLogin}
          deviceLabel={formatLoginDevice(activeLogin)}
          dateTimeLabel={formatAlertDateTime(activeLogin.createdAt)}
          accountName={extractAccountName(activeLogin)}
          confirmed={confirmedIds.includes(activeLogin._id)}
          revoked={revokedIds.includes(activeLogin._id)}
          revoking={revoking}
          revokingAll={revokingAll}
          onConfirm={() => handleConfirmLogin(activeLogin)}
          onRevoke={() => handleRevokeLogin(activeLogin)}
          onRevokeAll={handleRevokeAllOther}
          onOpenSettings={() => {
            setActiveLogin(null);
            navigate('/settings');
          }}
          onClose={() => setActiveLogin(null)}
        />
      )}
    </div>
  );
}
