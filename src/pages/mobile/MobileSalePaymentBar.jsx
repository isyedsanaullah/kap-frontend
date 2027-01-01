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
  subtotalAmount = 0,
  discountEnabled = false,
  onToggleDiscount,
  discountType = 'percent',
  onChangeDiscountType,
  discountValue = '',
  onChangeDiscountValue,
  discountAmount = 0,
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

      {/* Optional Discount Toggle + Input */}
      <div className="kf-field bg-b-surface2 space-y-3">
        <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
          <span className="text-[14px] font-extrabold text-t-primary">Add Discount</span>
          <span className="relative inline-flex items-center">
            <input
              type="checkbox"
              checked={discountEnabled}
              onChange={(e) => {
                navigator.vibrate?.(5);
                onToggleDiscount?.(e.target.checked);
              }}
              className="size-5 rounded accent-[#0B4D94] cursor-pointer"
            />
          </span>
        </label>

        {discountEnabled ? (
          <div className="space-y-2.5 pt-2 border-t border-s-subtle">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Discount type">
              <button
                type="button"
                aria-pressed={discountType === 'percent'}
                onClick={() => {
                  navigator.vibrate?.(5);
                  onChangeDiscountType?.('percent');
                }}
                className={`kf-key !min-h-[42px] text-[13px] font-extrabold cursor-pointer ${
                  discountType === 'percent' ? 'kf-on' : 'bg-b-surface1 text-t-primary'
                }`}
              >
                % Percent
              </button>
              <button
                type="button"
                aria-pressed={discountType === 'amount'}
                onClick={() => {
                  navigator.vibrate?.(5);
                  onChangeDiscountType?.('amount');
                }}
                className={`kf-key !min-h-[42px] text-[13px] font-extrabold cursor-pointer ${
                  discountType === 'amount' ? 'kf-on' : 'bg-b-surface1 text-t-primary'
                }`}
              >
                PKR Rupees
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[14px] bg-b-surface1 px-3 py-2 border border-s-subtle">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                max={discountType === 'percent' ? 100 : subtotalAmount || undefined}
                value={discountValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    onChangeDiscountValue?.('');
                    return;
                  }
                  const n = Number(val);
                  if (!Number.isFinite(n) || n < 0) return;
                  if (discountType === 'percent' && n > 100) {
                    onChangeDiscountValue?.('100');
                    return;
                  }
                  if (discountType === 'amount' && subtotalAmount > 0 && n > subtotalAmount) {
                    onChangeDiscountValue?.(String(subtotalAmount));
                    return;
                  }
                  onChangeDiscountValue?.(val);
                }}
                placeholder={discountType === 'percent' ? 'e.g. 10' : 'e.g. 500'}
                aria-label={discountType === 'percent' ? 'Discount percentage' : 'Discount amount in PKR'}
                className="w-full min-w-0 bg-transparent text-[18px] font-extrabold tabular-nums text-t-primary placeholder:text-t-tertiary outline-none"
              />
              <span className="shrink-0 text-[13px] font-extrabold text-[#0f6b4f] dark:text-[#6ee7b7] tabular-nums">
                {discountAmount > 0 ? `− PKR ${fmt(discountAmount)}` : discountType === 'percent' ? '%' : 'PKR'}
              </span>
            </div>
          </div>
        ) : null}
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
            {discountAmount > 0 ? (
              <span className="block text-[11px] font-bold text-[#0f6b4f] dark:text-[#6ee7b7] tabular-nums truncate">
                Subtotal PKR {fmt(subtotalAmount)} · −PKR {fmt(discountAmount)}
              </span>
            ) : null}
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
