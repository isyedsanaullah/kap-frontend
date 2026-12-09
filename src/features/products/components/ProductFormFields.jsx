import {
  File02Icon,
  Layers01Icon,
  PackageIcon,
  Tag01Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import { Field } from '../../../components/ui';
import { AlertBox } from '../../../components/shared/AlertBox';

/**
 * Pure JSX product form fields shared across ProductNew and ProductEdit.
 */
export default function ProductFormFields({
  form,
  onChange,
  disabled = false,
  showStock = false,
  showStockHint = false,
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="space-y-4">
        <Field
          label="Product Name"
          required
          name="name"
          icon={PackageIcon}
          value={form.name}
          onChange={onChange}
          placeholder="e.g., Excavator Bucket"
          disabled={disabled}
        />

        <Field
          label="Category"
          name="category"
          icon={Tag01Icon}
          value={form.category}
          onChange={onChange}
          placeholder="e.g., China, Japan, USA"
          disabled={disabled}
        />

        <Field
          label="Buy Price (PKR)"
          required
          name="buyPrice"
          inputMode="decimal"
          icon={Wallet01Icon}
          value={form.buyPrice}
          onChange={onChange}
          placeholder="e.g., 1500"
          disabled={disabled}
        />
      </div>

      <div className="space-y-4">
        {showStock && (
          <Field
            label="Initial Stock"
            required
            name="stock"
            inputMode="numeric"
            icon={Layers01Icon}
            value={form.stock}
            onChange={onChange}
            placeholder="Stock Quantity"
            disabled={disabled}
          />
        )}

        <Field
          label="Dimensions (Optional)"
          name="dimensions"
          icon={File02Icon}
          value={form.dimensions}
          onChange={onChange}
          placeholder="e.g., 10x20x15, 101102"
          disabled={disabled}
        />

        <Field
          textarea
          label="Description (Optional)"
          name="description"
          rows={4}
          value={form.description}
          onChange={onChange}
          placeholder="Product description..."
          disabled={disabled}
        />

        {showStockHint && (
          <AlertBox
            variant="info"
            title="Stock adjustments"
            description='To change stock quantity, use the "Add Stock" button on the product detail page.'
          />
        )}
      </div>
    </div>
  );
}
