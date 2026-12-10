import { ConfirmIcon, IconActionButton, SaveDraftIcon } from './ActionIcons';
import { formatDisplayNumber } from './numberPadUtils';

const METHODS = ['Cash', 'Online'];
const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Payment controls + Grand Total + Animated Tick submit button for Phone Create Sale.
 * No Order Summary box is shown on phone.
 */
export default function MobileSalePaymentBar({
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
}) {
  return (
    <div className="space-y-4">
      <div>
        <span className="block px-1 mb-2 text-caption font-semibold text-t-secondary">
          Method
        </span>
        <div className="grid grid-cols-2 gap-3">
          {METHODS.map((m) => {
            const active = paymentMethod === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  navigator.vibrate?.(6);
                  onChangeMethod?.(m);
                }}
                className={`kf-key ${active ? 'kf-on' : 'bg-b-surface2 text-t-primary'} cursor-pointer`}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      <div
        ref={paidFieldRef}
        data-numpad-field="true"
        onClick={onOpenPaidPad}
        className={`kf-field bg-b-surface2 cursor-pointer ${paidPadOpen ? 'kf-active' : ''}`}
      >
        <label htmlFor="cs-paid-input" className="block text-caption text-t-secondary">
          Paid amount (PKR)
        </label>
        <input
          id="cs-paid-input"
          type="text"
          inputMode="none"
          readOnly
          value={formatDisplayNumber(paidAmount || '0')}
          onFocus={onOpenPaidPad}
          className="mt-1 w-full bg-transparent text-[22px] font-extrabold tabular-nums text-t-primary outline-none cursor-pointer"
        />
      </div>

      <div
        data-sale-submit="true"
        className="kf-field bg-b-surface2 flex items-center justify-between gap-3"
      >
        <div className="min-w-0">
          <span className="block text-caption text-t-secondary">Grand Total</span>
          <span className="block text-[22px] font-extrabold tabular-nums text-t-primary truncate">
            PKR {fmt(totalAmount)}
          </span>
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
    </div>
  );
}
