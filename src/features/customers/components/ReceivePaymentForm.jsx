import { MoneyReceive01Icon } from '@hugeicons/core-free-icons';
import { Field, Select } from '../../../components/ui';
import AlertBox from '../../../components/shared/AlertBox';

const METHOD_OPTIONS = [
  { id: 'Cash', name: 'Cash' },
  { id: 'Online', name: 'Online' },
];

/**
 * Pure JSX form fields for receiving a customer payment inside SlideOverModal.
 */
export default function ReceivePaymentForm({ customer, form, onChange, disabled = false }) {
  const due = Number(customer?.dueRemainings) || 0;

  return (
    <div className="space-y-4">
      <AlertBox
        variant="info"
        icon={MoneyReceive01Icon}
        title={customer?.name || 'Customer'}
        description={`Current outstanding balance: PKR ${due.toLocaleString()}`}
      />

      <Field
        label="Amount (PKR)"
        type="number"
        min="1"
        max={due > 0 ? due : undefined}
        required
        placeholder="0"
        value={form.amount}
        onChange={(e) => onChange((prev) => ({ ...prev, amount: e.target.value }))}
        helperText={due > 0 ? `Maximum collectible: PKR ${due.toLocaleString()}` : undefined}
        disabled={disabled}
      />

      <Select
        label="Payment Method"
        value={form.paymentMethod}
        onChange={(val) => onChange((prev) => ({ ...prev, paymentMethod: val }))}
        options={METHOD_OPTIONS}
        disabled={disabled}
      />

      <Field
        label="Note (optional)"
        textarea
        placeholder="Reference number, slip details, or remarks..."
        value={form.note}
        onChange={(e) => onChange((prev) => ({ ...prev, note: e.target.value }))}
        disabled={disabled}
      />
    </div>
  );
}
