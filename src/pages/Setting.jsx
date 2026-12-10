// src/pages/Setting.jsx
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import service from '../api/service';
import { useTheme } from '../providers/themeContext';
import ContentArea from '../components/layout/ContentArea';
import { usePageHeader } from '../context/headerContext';
import { ConfirmModal } from '../components/ui';
import { useToast } from '../components/shared/toastContext';
import SessionsSection from '../features/settings/components/SessionsSection';
import OfflineStorageSection from '../features/settings/components/OfflineStorageSection';
import AppearanceSection from '../features/settings/components/AppearanceSection';
import AccountSection from '../features/settings/components/AccountSection';

export default function Setting() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [revokingId, setRevokingId] = useState(null);
  const [revokingAll, setRevokingAll] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null); // { type: 'single' | 'all', session }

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
