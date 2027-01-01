// src/pages/Setting.jsx
import { useCallback, useEffect, useState } from 'react';
import { Store01Icon } from '@hugeicons/core-free-icons';
import { useAuth } from '../context/AuthContext';
import service from '../api/service';
import { getMeta, setMeta } from '../db/localDB';
import { useTheme } from '../providers/themeContext';
import ContentArea from '../components/layout/ContentArea';
import { usePageHeader } from '../context/headerContext';
import { Card, ConfirmModal } from '../components/ui';
import { SegmentedControl } from '../components/shared/SegmentedControl';
import { useToast } from '../components/shared/toastContext';
import SessionsSection from '../features/settings/components/SessionsSection';
import OfflineStorageSection from '../features/settings/components/OfflineStorageSection';
import AppearanceSection from '../features/settings/components/AppearanceSection';
import AccountSection from '../features/settings/components/AccountSection';

const SALE_MODE_DESCRIPTIONS = {
  fixed: 'Registered customers required on every sale (supports dues & later payments).',
  walkin: 'Quick counter sales without customer records (paid in full with instant invoice).',
  both: 'Cashiers can choose a registered customer or a quick walk-in sale on each invoice.',
};

export default function Setting() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [revokingId, setRevokingId] = useState(null);
  const [revokingAll, setRevokingAll] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null); // { type: 'single' | 'all', session }
  const [saleCustomerMode, setSaleCustomerMode] = useState('fixed');
  const [savingSaleMode, setSavingSaleMode] = useState(false);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    const loadCompany = async () => {
      const cached = await getMeta('company_profile').catch(() => null);
      if (active && cached?.settings?.saleCustomerMode) {
        setSaleCustomerMode(cached.settings.saleCustomerMode);
      }
      if (!navigator.onLine) return;
      try {
        const res = await service.getCompany();
        if (active && res) {
          setSaleCustomerMode(res.settings?.saleCustomerMode || 'fixed');
        }
      } catch {
        // ignore offline errors
      }
    };
    loadCompany();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleSaleModeChange = async (nextMode) => {
    if (savingSaleMode || nextMode === saleCustomerMode) return;
    const prev = saleCustomerMode;
    setSaleCustomerMode(nextMode);
    setSavingSaleMode(true);
    try {
      const updated = await service.updateCompany({ saleCustomerMode: nextMode });
      const existing = await getMeta('company_profile').catch(() => null);
      await setMeta('company_profile', {
        ...(existing || {}),
        ...(updated || {}),
      }).catch(() => {});
      window.dispatchEvent(new Event('company-updated'));
      toast.success('Shop sale customer setting updated');
    } catch (err) {
      setSaleCustomerMode(prev);
      toast.error(err.response?.data?.message || 'Failed to update shop sale setting');
    } finally {
      setSavingSaleMode(false);
    }
  };

  const fetchSessions = useCallback(async () => {
    try {
      setLoadingSessions(true);
      const res = await service.getSessions();
      if (res?.success && Array.isArray(res.sessions)) {
        setSessions(res.sessions);
      }
    } catch (err) {
      console.error('Failed to load sessions:', err);
      toast.error('Could not fetch active device sessions');
    } finally {
      setLoadingSessions(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleRevokeSingle = async (sessionId) => {
    try {
      setRevokingId(sessionId);
      const res = await service.revokeSession(sessionId);
      if (res?.success) {
        toast.success('Device session logged out successfully');
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      } else {
        toast.error(res?.message || 'Failed to logout device');
      }
    } catch (err) {
      console.error('Failed to revoke session:', err);
      toast.error(err.response?.data?.message || 'Failed to revoke session');
    } finally {
      setRevokingId(null);
      setConfirmModal(null);
    }
  };

  const handleRevokeAllOther = async () => {
    try {
      setRevokingAll(true);
      const res = await service.revokeAllOtherSessions();
      if (res?.success) {
        toast.success('All other devices have been logged out');
        setSessions((prev) => prev.filter((s) => s.isCurrent));
      } else {
        toast.error(res?.message || 'Failed to logout other devices');
      }
    } catch (err) {
      console.error('Failed to revoke all other sessions:', err);
      toast.error(err.response?.data?.message || 'Failed to revoke sessions');
    } finally {
      setRevokingAll(false);
      setConfirmModal(null);
    }
  };

  usePageHeader({
    title: 'Settings & Devices',
    onRefresh: fetchSessions,
    refreshing: loadingSessions,
  });

  const currentSession = sessions.find((s) => s.isCurrent);
  const otherSessions = sessions.filter((s) => !s.isCurrent);

  return (
    <ContentArea>
      <SessionsSection
        sessions={sessions}
        currentSession={currentSession}
        otherSessions={otherSessions}
        loading={loadingSessions}
        revokingId={revokingId}
        revokingAll={revokingAll}
        onRefresh={fetchSessions}
        onAskRevokeSingle={(sess) => setConfirmModal({ type: 'single', session: sess })}
        onAskRevokeAll={() => setConfirmModal({ type: 'all' })}
      />

      <OfflineStorageSection />

      {isAdmin && (
        <Card
          title="Shop Sale Settings"
          subtitle="Choose whether sales require registered customers, allow walk-in counter sales, or support both"
          icon={Store01Icon}
        >
          <div className="space-y-3">
            <SegmentedControl
              value={saleCustomerMode}
              onChange={handleSaleModeChange}
              items={[
                { id: 'fixed', label: 'Fixed Customers Only' },
                { id: 'walkin', label: 'Walk-in Only' },
                { id: 'both', label: 'Both' },
              ]}
            />
            <p className="text-caption text-t-secondary">
              {SALE_MODE_DESCRIPTIONS[saleCustomerMode] || SALE_MODE_DESCRIPTIONS.fixed}
            </p>
          </div>
        </Card>
      )}

      <AppearanceSection theme={theme} onSelectTheme={setTheme} />

      <AccountSection user={user} />

      <ConfirmModal
        open={Boolean(confirmModal)}
        onClose={() => setConfirmModal(null)}
        onConfirm={() => {
          if (confirmModal?.type === 'all') handleRevokeAllOther();
          else if (confirmModal?.session?.id) handleRevokeSingle(confirmModal.session.id);
        }}
        title={
          confirmModal?.type === 'all'
            ? 'Log out all other devices?'
            : `Log out from ${confirmModal?.session?.deviceName || 'this device'}?`
        }
        message={
          confirmModal?.type === 'all'
            ? 'This will immediately terminate all active sessions except your current browser.'
            : 'This device will be logged out immediately until signed back in.'
        }
        confirmLabel="Yes, Log Out"
        variant="danger"
        loading={revokingAll || Boolean(revokingId)}
      />
    </ContentArea>
  );
}
