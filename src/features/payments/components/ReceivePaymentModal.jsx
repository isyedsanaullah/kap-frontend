import { MoneyReceive01Icon } from '@hugeicons/core-free-icons';
import { Button, Field, Select, SlideOverModal } from '../../../components/ui';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Pure JSX Receive Payment drawer modal for PaymentHistory.
 */
export default function ReceivePaymentModal({
  open,
  customers = [],
  form,
  onChangeForm,
  submitting,
  onClose,
  onSubmit,
}) {
  return (
    <SlideOverModal
      open={open}
      onClose={submitting ? undefined : onClose}
      title="Receive Payment"
      subtitle="Apply collection automatically across oldest unpaid sales"
      icon={MoneyReceive01Icon}
      width="w-full sm:max-w-md"
      footer={
        <>
          <Button type="button" variant="stroke" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="receive-payment-history-form"
            variant="primary"
            loading={submitting}
          >
            Confirm
          </Button>
        </>
      }
    >
      <form id="receive-payment-history-form" onSubmit={onSubmit} className="space-y-4">
        <Select
          label="Customer"
          required
          placeholder="Select customer with due balance..."
          value={form.customerId}
          onChange={(val) => onChangeForm((p) => ({ ...p, customerId: val }))}
          options={customers.map((c) => ({
            value: c._id,
            label: `${c.name} — Due: PKR ${fmt(c.dueRemainings)}`,
          }))}
          disabled={submitting}
        />

        <Field
          label="Amount (PKR)"
          type="number"
          min="1"
          required
          placeholder="0"
          value={form.amount}
          onChange={(e) => onChangeForm((p) => ({ ...p, amount: e.target.value }))}
          disabled={submitting}
        />

        <div>
          <p className="text-button text-t-primary mb-2">
            Method <span className="text-[#DC2626]">*</span>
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
          label="Note (optional)"
          type="text"
          placeholder="Optional note..."
          value={form.note}
          onChange={(e) => onChangeForm((p) => ({ ...p, note: e.target.value }))}
          disabled={submitting}
        />
      </form>
    </SlideOverModal>
  );
}
