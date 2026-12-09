import { Add01Icon, Delete02Icon, ShoppingCart01Icon } from '@hugeicons/core-free-icons';
import { Button, Card } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

/**
 * Pure JSX custom / ad-hoc line-items card for SaleEdit.
 */
export default function SaleCustomItemsCard({
  rows = [],
  onAddRow,
  onChangeRow,
  onRemoveRow,
}) {
  return (
    <Card
      title="Custom Products"
      subtitle="Add bespoke or non-catalog items to the sale"
      icon={ShoppingCart01Icon}
      headContent={
        <Button type="button" variant="stroke" size="xs" icon={Add01Icon} onClick={onAddRow}>
          Add Custom
        </Button>
      }
    >
      {rows.length === 0 ? (
        <p className="text-center text-body-2 text-t-tertiary py-6">No custom products added.</p>
      ) : (
        <div className="space-y-3">
          <div className="hidden md:grid md:grid-cols-12 gap-2 text-caption font-semibold text-t-tertiary uppercase tracking-wider px-1">
            <div className="col-span-3">Name</div>
            <div className="col-span-2">Qty</div>
            <div className="col-span-3">Sale Price</div>
            <div className="col-span-3">Cost Price</div>
            <div className="col-span-1" />
          </div>

          {rows.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center p-3 md:p-0 rounded-2xl bg-b-surface1 md:bg-transparent border border-s-subtle md:border-0"
            >
              <div className="md:col-span-3">
                <input
                  type="text"
                  placeholder="Name"
                  aria-label="Custom item name"
                  value={row.name}
                  onChange={(e) => onChangeRow(idx, 'name', e.target.value)}
                  className="w-full h-11 px-3 rounded-2xl border border-s-stroke2 bg-b-surface2 text-caption text-t-primary outline-none focus:border-s-focus"
                />
              </div>
              <div className="grid grid-cols-3 md:contents gap-2">
                <div className="md:col-span-2">
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    aria-label="Quantity"
                    value={row.quantitySold}
                    onChange={(e) => onChangeRow(idx, 'quantitySold', e.target.value)}
                    className="w-full h-11 px-3 rounded-2xl border border-s-stroke2 bg-b-surface2 text-caption font-mono text-t-primary outline-none focus:border-s-focus"
                  />
                </div>
                <div className="md:col-span-3">
                  <input
                    type="number"
                    min="0"
                    placeholder="Sale Price"
                    aria-label="Sale Price"
                    value={row.salePrice}
                    onChange={(e) => onChangeRow(idx, 'salePrice', e.target.value)}
                    className="w-full h-11 px-3 rounded-2xl border border-s-stroke2 bg-b-surface2 text-caption font-mono text-t-primary outline-none focus:border-s-focus"
                  />
                </div>
                <div className="md:col-span-3">
                  <input
                    type="number"
                    min="0"
                    placeholder="Cost Price"
                    aria-label="Cost Price"
                    value={row.originalPrice}
                    onChange={(e) => onChangeRow(idx, 'originalPrice', e.target.value)}
                    className="w-full h-11 px-3 rounded-2xl border border-s-stroke2 bg-b-surface2 text-caption font-mono text-t-primary outline-none focus:border-s-focus"
                  />
                </div>
              </div>
              <div className="md:col-span-1 flex justify-end md:justify-center">
                <button
                  type="button"
                  aria-label="Remove custom row"
                  onClick={() => onRemoveRow(idx)}
                  className="flex items-center justify-center size-8 rounded-full text-t-secondary hover:text-[#DC2626] hover:bg-[#DC2626]/10 transition-colors cursor-pointer"
                >
                  <HugeIcon icon={Delete02Icon} size={16} tone="inherit" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
