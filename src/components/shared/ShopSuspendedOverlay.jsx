import { useState, useEffect, useCallback } from 'react';
import { AlertCircleIcon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { Button } from '../ui/Button';

/**
 * Full-screen overlay shown when the API returns 403 SHOP_SUSPENDED
 * (directly or during Workbox background sync). Never clears kap_offline.
 */
export default function ShopSuspendedOverlay() {
  const [reason, setReason] = useState(null);

  const handleSuspended = useCallback((e) => {
    const detail = e.detail || {};
    setReason(detail.statusReason || 'This shop account is currently suspended.');
  }, []);

  useEffect(() => {
    window.addEventListener('kap-shop-suspended', handleSuspended);
    return () => window.removeEventListener('kap-shop-suspended', handleSuspended);
  }, [handleSuspended]);

  if (!reason) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Shop Suspended"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-[#16181d] p-6 text-white shadow-2xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
            <HugeIcon icon={AlertCircleIcon} size={24} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Shop Account Suspended</h2>
            <p className="text-xs text-slate-400">Service temporarily restricted</p>
          </div>
        </div>

        <p className="mb-3 rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-slate-200">
          {reason}
        </p>

        <p className="mb-5 text-xs leading-relaxed text-slate-400">
          Any offline sales or pending updates queued on this device remain safely preserved. Please contact your software administrator to restore access.
        </p>

        <Button
          variant="primary"
          fullWidth
          onClick={() => window.location.reload()}
        >
          Retry Connection
        </Button>
      </div>
    </div>
  );
}
