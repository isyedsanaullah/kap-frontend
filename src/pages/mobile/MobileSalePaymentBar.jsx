import { ConfirmIcon, IconActionButton, SaveDraftIcon } from './ActionIcons';
import { formatDisplayNumber } from './numberPadUtils';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Method, paid amount, and the docked Grand Total + Tick bar. No Order Summary on phone.
 */
export default function MobileSalePaymentBar({
  isWalkIn = false,
  paymentMethod = 'Cash',
  onChangeMethod,
  paidAmount = '0',
  paidPadOpen = false,
  paidFieldRef,
  onOpenPaidPad,
  totalAmount = 0,
  submitting = false,
  isOnline = true,
  onSubmit,
  pad = null,
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Payment method">
        {['Cash', 'Online'].map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={paymentMethod === m}
            onClick={() => {
              navigator.vibrate?.(6);
              onChangeMethod?.(m);
            }}
            className={`kf-key ${paymentMethod === m ? 'kf-on' : 'bg-b-surface2 text-t-primary'}`}
          >
            {m}
          </button>
        ))}
      </div>

      {isWalkIn ? (
        <div className="kf-field kf-row bg-b-surface2">
          <span className="text-caption font-bold text-t-secondary">Direct Payment</span>
          <span className="text-[16px] font-extrabold tabular-nums text-[#0f6b4f] dark:text-[#6ee7b7]">
            Full · PKR {fmt(totalAmount)}
          </span>
        </div>
      ) : (
        <div ref={paidFieldRef} data-numpad-field="true" onClick={onOpenPaidPad} className={`kf-field bg-b-surface2 ${paidPadOpen ? 'kf-active' : ''}`}>
          <label htmlFor="cs-paid-input" className="block text-caption text-t-secondary">Paid amount (PKR)</label>
          <input
            id="cs-paid-input"
            type="text"
            inputMode="none"
            readOnly
            value={formatDisplayNumber(paidAmount || '0')}
            onFocus={onOpenPaidPad}
            className="mt-1 w-full bg-transparent text-[24px] font-extrabold tabular-nums text-t-primary outline-none"
          />
        </div>
      )}

      <div data-sale-submit="true" className={`ksale-dock ${paidPadOpen ? 'is-pad' : ''}`}>
        <div className="kf-field kf-row bg-b-surface2">
          <div className="min-w-0">
            <span className="block text-caption text-t-secondary">Grand Total</span>
            <span className="block text-[24px] font-extrabold tabular-nums text-t-primary truncate">PKR {fmt(totalAmount)}</span>
          </div>
          <IconActionButton
            label={isOnline ? 'Create sale' : 'Save draft'}
            variant={isOnline ? 'primary' : 'draft'}
            icon={isOnline ? <ConfirmIcon /> : <SaveDraftIcon />}
            loading={submitting}
            onClick={onSubmit}
            className="!min-w-[84px]"
          />
        </div>
        {pad}
      </div>
    </>
  );
}
