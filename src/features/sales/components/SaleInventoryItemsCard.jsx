import { useEffect, useRef, useState } from 'react';
import { Add01Icon, Cancel01Icon, Delete02Icon, PackageIcon, Search01Icon } from '@hugeicons/core-free-icons';
import { Button, Card, Label } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const ProductPicker = ({ value, allProducts = [], onChange }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const selected = allProducts.find((p) => p._id === value);

  const filtered = allProducts.filter((p) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.dimensions?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    const h = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const pick = (prod) => {
    onChange('product', prod._id);
    onChange('originalPrice', prod.buyPrice || 0);
    onChange('salePrice', prod.salePrice || prod.buyPrice || 0);
    setQuery('');
    setOpen(false);
  };

  const stockVariant = (s) => (Number(s) <= 0 ? 'red' : Number(s) <= 10 ? 'yellow' : 'green');

  if (selected) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border border-primary-01/40 bg-primary-01/8">
        <div className="min-w-0 flex-1">
          <p className="text-caption font-bold text-t-primary truncate">{selected.name}</p>
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            {selected.category && <Label variant="gray">{selected.category}</Label>}
            <Label variant={stockVariant(selected.stock)}>stock: {selected.stock}</Label>
          </div>
        </div>
        <button
          type="button"
          aria-label="Clear product"
          onClick={() => {
            onChange('product', '');
            setOpen(true);
          }}
          className="flex items-center justify-center size-7 rounded-full text-t-secondary hover:text-[#DC2626] hover:bg-b-surface2 transition-colors shrink-0 cursor-pointer"
        >
          <HugeIcon icon={Cancel01Icon} size={14} tone="inherit" />
        </button>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
          <HugeIcon icon={Search01Icon} size={16} tone="muted" />
        </span>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search product name, category..."
          className="w-full h-11 pl-9 pr-3 rounded-2xl border border-s-stroke2 bg-b-surface2 text-caption text-t-primary placeholder:text-t-tertiary outline-none focus:border-s-focus"
        />
      </div>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-b-surface2 border border-s-subtle rounded-2xl shadow-dropdown max-h-64 overflow-y-auto custom-scroll">
          {filtered.length === 0 ? (
            <p className="text-caption text-t-tertiary px-4 py-4 text-center">No products found</p>
          ) : (
            filtered.map((p) => (
              <button
                key={p._id}
                type="button"
                onMouseDown={() => pick(p)}
                className="w-full text-left px-4 py-3 hover:bg-b-highlight/70 transition-colors border-b border-s-subtle last:border-0 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-caption font-semibold text-t-primary truncate">{p.name}</p>
                    <div className="flex gap-1.5 mt-1 flex-wrap">
                      {p.category && <Label variant="gray">{p.category}</Label>}
                      {p.dimensions && <Label variant="gray">{p.dimensions}</Label>}
                    </div>
                  </div>
                  <Label variant={stockVariant(p.stock)}>{p.stock} left</Label>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Pure JSX inventory line-items editor card for SaleEdit.
 */
export default function SaleInventoryItemsCard({
  rows = [],
  allProducts = [],
  onAddRow,
  onChangeRow,
  onRemoveRow,
}) {
  return (
    <Card
      title="Products from Inventory"
      subtitle="Select stocked SKUs and adjust sale price or quantity"
      icon={PackageIcon}
      headContent={
        <Button type="button" variant="primary" size="xs" icon={Add01Icon} onClick={onAddRow}>
          Add Product
        </Button>
      }
    >
      {rows.length === 0 ? (
        <p className="text-center text-body-2 text-t-tertiary py-6">No inventory products added yet.</p>
      ) : (
        <div className="space-y-3">
          <div className="hidden md:grid md:grid-cols-12 gap-2 text-caption font-semibold text-t-tertiary uppercase tracking-wider px-1">
            <div className="col-span-5">Product</div>
            <div className="col-span-3">Qty</div>
            <div className="col-span-3">Sale Price</div>
            <div className="col-span-1" />
          </div>

          {rows.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start p-3 md:p-0 rounded-2xl bg-b-surface1 md:bg-transparent border border-s-subtle md:border-0"
            >
              <div className="md:col-span-5">
                <ProductPicker
                  value={row.product}
                  allProducts={allProducts}
                  onChange={(k, v) => onChangeRow(idx, k, v)}
                />
              </div>
              <div className="grid grid-cols-2 md:contents gap-2">
                <div className="md:col-span-3">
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
              </div>
              <div className="md:col-span-1 flex justify-end md:justify-center md:pt-1.5">
                <button
                  type="button"
                  aria-label="Remove product row"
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
