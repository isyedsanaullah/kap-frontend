import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import service from '../../api/service';
import { pop } from './pop';
import MobileNotificationCard from './MobileNotificationCard';
import MobileNotificationsBar from './MobileNotificationsBar';
import MobilePagination from './MobilePagination';

const PAGE_SIZE = 15;
const changed = () => window.dispatchEvent(new Event('kap-notifs-changed'));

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
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(null);
  const [revoking, setRevoking] = useState(null);
  const [revoked, setRevoked] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      const res = await service.getNotifications();
      setList(Array.isArray(res) ? res : res?.notifications || []);
      setNowMs(Date.now());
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

  const markRead = async (n) => {
    if (n.isRead) return;
    try {
      await service.markNotificationRead(n._id);
      setList((l) => l.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      changed();
    } catch {
      pop.error('Could not mark read');
    }
  };

  const revoke = async (n) => {
    const sessionId = n.data?.sessionId;
    if (!sessionId) {
      navigate('/settings');
      return;
    }
    setRevoking(n._id);
    try {
      await service.revokeSession(sessionId);
      pop.deleted('Session revoked');
    } catch (err) {
      if (err?.response?.status !== 404) {
        pop.error('Could not revoke');
        setRevoking(null);
        return;
      }
      pop.info('Already revoked');
    }
    setRevoked((r) => [...r, n._id]);
    setRevoking(null);
    markRead(n);
  };

  const shown = filter === 'unread' ? list.filter((n) => !n.isRead) : list;
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);

  return (
    <div className="space-y-4">
      <MobileNotificationsBar
        filter={filter}
        onFilter={(f) => {
          setFilter(f);
          setPage(1);
        }}
        busy={busy}
        unread={list.filter((n) => !n.isRead).length}
        hasRead={list.some((n) => n.isRead)}
        onRefresh={() =>
          run('refresh', async () => {
            const res = await service.generateSystemNotifications();
            await load();
            if (res?.created > 0) pop.added(`${res.created} new alerts`);
            else pop.info('Up to date');
          })
        }
        onReadAll={() =>
          run('read', async () => {
            await service.markAllNotificationsRead();
            setList((l) => l.map((n) => ({ ...n, isRead: true })));
          })
        }
        onClear={() =>
          run('clear', async () => {
            await service.deleteReadNotifications();
            setList((l) => l.filter((n) => !n.isRead));
            pop.deleted('Read alerts cleared');
          })
        }
      />

      {loading ? (
        [1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-b-surface2 animate-pulse" />)
      ) : shown.length === 0 ? (
        <p className="py-10 text-center font-semibold text-t-secondary">No alerts</p>
      ) : (
        shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((n) => (
          <MobileNotificationCard
            key={n._id}
            item={n}
            nowMs={nowMs}
            revoked={revoked.includes(n._id)}
            revoking={revoking === n._id}
            onOpen={() => {
              markRead(n);
              const link = linkFor(n);
              if (link) navigate(link);
            }}
            onRevoke={() => revoke(n)}
            onRead={() => markRead(n)}
            onDelete={() =>
              run('delete', async () => {
                await service.deleteNotification(n._id);
                setList((l) => l.filter((x) => x._id !== n._id));
                pop.deleted('Alert removed');
              })
            }
          />
        ))
      )}

      {shown.length > PAGE_SIZE && (
        <MobilePagination
          currentPage={current}
          totalPages={totalPages}
          totalItems={shown.length}
          pageSize={PAGE_SIZE}
          onPageChange={(p) => {
            setPage(p);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </div>
  );
}
