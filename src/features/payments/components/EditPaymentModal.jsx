import { Calendar03Icon, File02Icon, MoneyReceive01Icon, PencilEdit02Icon } from '@hugeicons/core-free-icons';
import { Button, Field, SlideOverModal } from '../../../components/ui';
import { AlertBox } from '../../../components/shared/AlertBox';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';

/**
 * Pure JSX Edit Payment batch slide-over modal for PaymentDetail.
 */
export default function EditPaymentModal({
  open,
  form,
  onChangeForm,
  saving,
  onClose,
  onSubmit,
}) {
  return (
    <SlideOverModal
      open={open}
      onClose={saving ? undefined : onClose}
      title="Edit Payment"
      subtitle="Update payment details or re-allocate amount"
      icon={PencilEdit02Icon}
      width="w-full sm:max-w-md"
      footer={
        <>
          <Button type="button" variant="stroke" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-payment-detail-form"
            variant="primary"
            loading={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </>
      }
    >
      <form id="edit-payment-detail-form" onSubmit={onSubmit} className="space-y-4">
        <AlertBox
          variant="warning"
          title="Recalculation Notice"
          description="Changing the payment amount reverts existing deductions on previous sales first, then re-allocates the updated amount chronologically."
        />

        <Field
          label="Amount Received (PKR)"
          type="number"
          min="1"
          step="any"
          required
          icon={MoneyReceive01Icon}
          placeholder="e.g. 197600"
          value={form.amount}
          onChange={(e) => onChangeForm((p) => ({ ...p, amount: e.target.value }))}
          disabled={saving}
        />

        <div>
          <p className="text-button text-t-primary mb-2">
            Payment Method <span className="text-[#DC2626]">*</span>
          </p>
          <SegmentedControl
            value={form.paymentMethod}
            onChange={(val) => onChangeForm((p) => ({ ...p, paymentMethod: val }))}
            items={[
              { id: 'Cash', label: 'Cash' },
              { id: 'Online', label: 'Online' },
            ]}
            className="w-full"
          />
        </div>

        <Field
          label="Payment Date & Time"
          type="datetime-local"
          icon={Calendar03Icon}
          value={form.paymentDate}
          onChange={(e) => onChangeForm((p) => ({ ...p, paymentDate: e.target.value }))}
          disabled={saving}
        />

        <Field
          label="Note / Reference"
          type="text"
          icon={File02Icon}
          placeholder="e.g. Receipt # or check reference"
          value={form.note}
          onChange={(e) => onChangeForm((p) => ({ ...p, note: e.target.value }))}
          disabled={saving}
        />
      </form>
    </SlideOverModal>
  );
}
