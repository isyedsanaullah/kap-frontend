const fmt = (v) => (Number(v) || 0).toLocaleString();
const KEY = 'kmini size-11 grid place-items-center bg-b-surface1 text-[20px] font-extrabold';

function ItemRow({ name, badge, unitPrice, qty, onQty, onRemove }) {
  return (
    <div className="kcalm-row ksale-line bg-b-surface2">
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate text-[15px] font-bold text-t-primary">
          {name}
          {badge ? <span className="ml-2 text-[11px] text-t-secondary">{badge}</span> : null}
        </span>
        <span className="text-[15px] font-extrabold tabular-nums text-t-primary">
          PKR {fmt((Number(unitPrice) || 0) * (Number(qty) || 0))}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="min-w-0 flex-1 text-[13px] font-semibold tabular-nums text-t-secondary">
          {fmt(unitPrice)} × {qty}
        </span>
        <button type="button" aria-label={`Decrease quantity for ${name}`} onClick={() => (qty > 1 ? onQty(qty - 1) : onRemove())} className={`${KEY} text-t-primary`}>−</button>
        <span className="w-8 text-center text-[16px] font-extrabold tabular-nums text-t-primary">{qty}</span>
        <button type="button" aria-label={`Increase quantity for ${name}`} onClick={() => onQty(qty + 1)} className={`${KEY} text-t-primary`}>+</button>
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className={`${KEY} ml-2 text-[#dc2626]`}>×</button>
      </div>
    </div>
  );
}

/**
 * "+ Product" button and selected line items for Phone Create Sale.
 */
export default function MobileSaleItemsList({
  myProducts = [],
  customProducts = [],
  productsById = {},
  error = '',
  onOpenAdd,
  onChangeMyQty,
  onChangeCustomQty,
  onRemoveMy,
  onRemoveCustom,
}) {
  return (
    <div className="space-y-3">
      <button
        type="button"
        aria-label="Add product"
        onClick={() => {
          navigator.vibrate?.(6);
          onOpenAdd?.();
        }}
        className={`kf-key ksale-add w-full flex items-center justify-center gap-2 ${error ? 'kf-err' : ''}`}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="ksale-plus">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <span className="text-[17px] font-extrabold">Product</span>
      </button>

      {error ? (
        <p role="alert" className="px-1 text-[13px] font-bold text-[#dc2626]">{error}</p>
      ) : null}

      {myProducts.map((item, idx) => (
        <ItemRow
          key={`${item.product}-${idx}`}
          name={productsById[item.product]?.name || 'Product'}
          unitPrice={item.salePrice}
          qty={item.quantitySold}
          onQty={(q) => onChangeMyQty?.(idx, q)}
          onRemove={() => onRemoveMy?.(idx)}
        />
      ))}
      {customProducts.map((item, idx) => (
        <ItemRow
          key={`custom-${idx}`}
          name={item.name}
          badge="Custom"
          unitPrice={item.salePrice}
          qty={item.quantitySold}
          onQty={(q) => onChangeCustomQty?.(idx, q)}
          onRemove={() => onRemoveCustom?.(idx)}
        />
      ))}
    </div>
  );
}
