import { Building03Icon, Call02Icon, Location01Icon, UserIcon } from '@hugeicons/core-free-icons';
import { Field } from '../../../components/ui';

/**
 * Pure JSX form fields for creating / editing a customer inside SlideOverModal.
 */
export default function CustomerFormFields({ form, onChange, formId, disabled = false }) {
  const setField = (key) => (e) => onChange((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div id={formId} className="space-y-4">
      <Field
        label="Customer Name"
        required
        icon={UserIcon}
        placeholder="e.g. Alpha Transport Co."
        value={form.name}
        onChange={setField('name')}
        disabled={disabled}
      />
      <Field
        label="Phone Number"
        icon={Call02Icon}
        placeholder="0300-0000000"
        value={form.phone}
        onChange={setField('phone')}
        disabled={disabled}
      />
      <Field
        label="Company Name"
        icon={Building03Icon}
        placeholder="Optional business / fleet name"
        value={form.companyName}
        onChange={setField('companyName')}
        disabled={disabled}
      />
      <Field
        label="Address"
        icon={Location01Icon}
        placeholder="Street, market, city..."
        value={form.address}
        onChange={setField('address')}
        disabled={disabled}
      />
    </div>
  );
}
