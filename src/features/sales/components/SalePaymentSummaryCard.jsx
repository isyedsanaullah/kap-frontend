import { Calendar03Icon, CreditCardIcon, Invoice01Icon, MoneyReceive01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { Button, Card, Field, Label } from '../../../components/ui';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Pure JSX payment inputs + Order Summary + sticky mobile submit bar for SaleEdit.
 */
export default function SalePaymentSummaryCard({
  isEdit,
  isWalkIn = false,
  paymentMethod,
  onChangePaymentMethod,
  paidAmount,
  onChangePaidAmount,
  lastDueDate,
  onChangeLastDueDate,
  subtotalAmount = 0,
  discountEnabled = false,
  onToggleDiscount,
  discountType = 'percent',
  onChangeDiscountType,
  discountValue = '',
  onChangeDiscountValue,
  discountAmount = 0,
  totalAmount,
  dueAmount,
  paymentStatus,
  itemCount,
  selectedCustomerName,
  canSubmit,
  loading,
  onSubmit,
}) {
  const statusVariant =
    paymentStatus === 'Fully Paid' ? 'green' : paymentStatus === 'Partial' ? 'yellow' : 'red';

  return (
    <div className="space-y-5">
      <Card title="Payment Details" subtitle="Collection method & due schedule" icon={CreditCardIcon}>
        <div className="space-y-4">
          <div>
            <p className="text-button text-t-primary mb-2">Payment Method</p>
            <SegmentedControl
              value={paymentMethod}
              onChange={onChangePaymentMethod}
              items={[
                { id: 'Cash', label: 'Cash' },
                { id: 'Online', label: 'Online' },
              ]}
              className="w-full"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-b-surface1 border border-s-subtle space-y-3">
            <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
              <span className="text-button text-t-primary">Add Discount</span>
              <input
                type="checkbox"
                checked={discountEnabled}
                onChange={(e) => onToggleDiscount?.(e.target.checked)}
                className="size-4 rounded accent-[#0B4D94] cursor-pointer"
              />
            </label>

            {discountEnabled && (
              <div className="space-y-3 pt-2 border-t border-s-subtle">
                <SegmentedControl
                  value={discountType}
                  onChange={onChangeDiscountType}
                  items={[
                    { id: 'percent', label: 'Percentage (%)' },
                    { id: 'amount', label: 'Rupees (PKR)' },
                  ]}
                  className="w-full"
                />
                <Field
                  label={discountType === 'percent' ? 'Discount (%)' : 'Discount (PKR)'}
                  type="number"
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
                  helperText={
                    discountAmount > 0
                      ? `Discount subtracted: − PKR ${fmt(discountAmount)}`
                      : 'Enter discount to subtract from grand total'
                  }
                />
              </div>
            )}
          </div>

          <Field
            label="Paid Amount (PKR)"
            type="number"
            min="0"
            max={totalAmount}
            icon={MoneyReceive01Icon}
            value={paidAmount}
            disabled={isWalkIn}
            readOnly={isWalkIn}
            onChange={(e) => onChangePaidAmount(e.target.value)}
            helperText={
              isWalkIn
                ? 'Full payment on counter / walk-in sale'
                : `Maximum: PKR ${fmt(totalAmount)}`
            }
          />

          {!isWalkIn && (
            <Field
              label="Due Date (optional)"
              type="date"
              icon={Calendar03Icon}
              value={lastDueDate}
              onChange={(e) => onChangeLastDueDate(e.target.value)}
            />
          )}

          <div className="pt-3 border-t border-s-subtle space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-body-2 text-t-secondary">Due Amount</span>
              <span
                className={`text-sub-title-1 font-mono font-bold tabular-nums ${
                  dueAmount > 0 ? 'text-[#B91C1C] dark:text-[#F87171]' : 'text-[#1E7B3A] dark:text-[#3DBE63]'
                }`}
              >
                PKR {fmt(dueAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-body-2 text-t-secondary">Status</span>
              <Label variant={statusVariant}>{paymentStatus}</Label>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Order Summary" subtitle="Live invoice totals" icon={Invoice01Icon}>
        <div className="space-y-4">
          <div className="space-y-2.5 text-body-2">
            {[
              ['Products', `${itemCount} items`],
              ['Customer', selectedCustomerName || 'Not selected'],
              ['Payment Method', paymentMethod],
              ...(discountAmount > 0
                ? [
                    ['Subtotal', `PKR ${fmt(subtotalAmount)}`],
                    [
                      discountType === 'percent' ? `Discount (${discountValue}%)` : 'Discount',
                      `− PKR ${fmt(discountAmount)}`,
                    ],
                  ]
                : []),
              ['Paid Amount', `PKR ${fmt(paidAmount)}`],
            ].map(([label, val]) => (
              <div key={label} className="flex items-center justify-between gap-2">
                <span className="text-t-secondary">{label}</span>
                <span className="font-semibold text-t-primary truncate max-w-[170px]">{val}</span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-s-subtle flex items-center justify-between">
            <span className="text-sub-title-1 font-bold text-t-primary">Total Amount</span>
            <span className="text-h5 font-mono font-bold text-primary-01 tabular-nums">
              PKR {fmt(totalAmount)}
            </span>
          </div>

          <div className="hidden lg:block pt-2">
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              icon={Tick02Icon}
              loading={loading}
              disabled={!canSubmit}
              onClick={onSubmit}
            >
              {loading ? 'Saving...' : isEdit ? 'Update Sale' : 'Create Sale'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Sticky mobile bottom summary + CTA bar */}
      <div className="lg:hidden sticky bottom-3 z-20 flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface2/95 backdrop-blur-xs border border-s-subtle shadow-dropdown">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-t-tertiary">Grand Total</p>
          <p className="text-sub-title-1 font-mono font-bold text-primary-01 tabular-nums truncate">
            PKR {fmt(totalAmount)}
          </p>
        </div>
        <Button
          type="button"
          variant="primary"
          size="sm"
          icon={Tick02Icon}
          loading={loading}
          disabled={!canSubmit}
          onClick={onSubmit}
          className="shrink-0"
        >
          {loading ? 'Saving...' : isEdit ? 'Update Sale' : 'Create Sale'}
        </Button>
      </div>
    </div>
  );
}
