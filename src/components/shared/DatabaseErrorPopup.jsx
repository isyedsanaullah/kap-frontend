import { useState, useEffect, useRef, useCallback } from 'react';
import { AlertCircleIcon } from '@hugeicons/core-free-icons';
import { CenteredModal } from '../ui/Modal';
import { Button } from '../ui/Button';

/**
 * Global database error popup.
 * Listens for 'kap-db-error' custom events dispatched by the API interceptor.
 * Deduplicates simultaneous errors with a 5s cooldown and NEVER alters auth state.
 */
export default function DatabaseErrorPopup() {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const cooldownRef = useRef(false);

  const handleDbError = useCallback((e) => {
    if (cooldownRef.current) return;

    const detail = e.detail || {};
    setMessage(
      detail.message || 'We are temporarily unable to connect to the database. Please try again in a moment.'
    );
    setVisible(true);

    cooldownRef.current = true;
    setTimeout(() => {
      cooldownRef.current = false;
    }, 5000);
  }, []);

  useEffect(() => {
    window.addEventListener('kap-db-error', handleDbError);
    return () => window.removeEventListener('kap-db-error', handleDbError);
  }, [handleDbError]);

  return (
    <CenteredModal
      open={visible}
      onClose={() => setVisible(false)}
      title="Database Connection Failed"
      subtitle="Temporary service interruption"
      icon={AlertCircleIcon}
      tone="danger"
      maxWidth="max-w-md"
      footer={
        <Button variant="primary" fullWidth onClick={() => setVisible(false)}>
          Dismiss
        </Button>
      }
    >
      <p className="text-body-2 text-t-secondary leading-relaxed">{message}</p>
    </CenteredModal>
  );
}
