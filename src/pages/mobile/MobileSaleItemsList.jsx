const fmt = (v) => (Number(v) || 0).toLocaleString();

function ItemRow({
  name,
  badge,
  unitPrice,
  qty,
  onDec,
  onInc,
  onRemove,
}) {
  const lineTotal = (Number(unitPrice) || 0) * (Number(qty) || 0);

  return (
    <div className="kcalm-row bg-b-surface2 flex items-center justify-between gap-2.5">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[15px] font-bold text-t-primary truncate">{name}</span>
          {badge ? (
            <span className="shrink-0 text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-b-surface1 text-t-secondary">
              {badge}
            </span>
          ) : null}
        </div>
        <span className="block text-[12px] font-semibold tabular-nums text-t-secondary mt-0.5">
          PKR {fmt(unitPrice)} × {qty} ={' '}
          <span className="text-t-primary font-bold">PKR {fmt(lineTotal)}</span>
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onDec}
          aria-label={`Decrease quantity for ${name}`}
          className="kmini size-11 grid place-items-center bg-b-surface1 text-[18px] font-extrabold text-t-primary cursor-pointer"
        >
          −
        </button>
        <span className="w-7 text-center text-[15px] font-extrabold tabular-nums text-t-primary">
          {qty}
        </span>
        <button
          type="button"
          onClick={onInc}
          aria-label={`Increase quantity for ${name}`}
          className="kmini size-11 grid place-items-center bg-b-surface1 text-[18px] font-extrabold text-t-primary cursor-pointer"
        >
          +
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          className="kmini size-11 grid place-items-center bg-b-surface1 text-[#dc2626] cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

/**
 * "+ Product" SVG button and selected catalog/custom line items list for Phone Create Sale.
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
  const count = myProducts.length + customProducts.length;

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => {
          navigator.vibrate?.(6);
          onOpenAdd?.();
        }}
        aria-label="Add product"
        className={`kf-key w-full flex items-center justify-center gap-2.5 bg-b-surface2 text-t-primary cursor-pointer ${
          error ? 'kf-err' : ''
        }`}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
          <rect
            x="3.5"
            y="3.5"
            width="17"
            height="17"
            rx="5"
            stroke="#3649a8"
            strokeWidth="2.1"
          />
          <path
            d="M12 8v8M8 12h8"
            stroke="#3649a8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
        <span className="text-[15px] font-extrabold">Add Product</span>
        {count > 0 ? (
          <span className="px-2 py-0.5 rounded-full text-[12px] font-bold bg-[#3649a8] text-white tabular-nums">
            {count}
          </span>
        ) : null}
      </button>

      {error ? (
        <p role="alert" className="px-1 text-[13px] font-bold text-[#dc2626]">
          {error}
        </p>
      ) : null}

      {count > 0 ? (
        <div className="space-y-2">
          {myProducts.map((item, idx) => {
            const p = productsById[item.product];
            return (
              <ItemRow
                key={`${item.product}-${idx}`}
                name={p?.name || 'Product'}
                unitPrice={item.salePrice}
                qty={item.quantitySold}
                onDec={() =>
                  item.quantitySold > 1
                    ? onChangeMyQty?.(idx, item.quantitySold - 1)
                    : onRemoveMy?.(idx)
                }
                onInc={() => onChangeMyQty?.(idx, item.quantitySold + 1)}
                onRemove={() => onRemoveMy?.(idx)}
              />
            );
          })}

          {customProducts.map((item, idx) => (
            <ItemRow
              key={`custom-${idx}`}
              name={item.name}
              badge="Custom"
              unitPrice={item.salePrice}
              qty={item.quantitySold}
              onDec={() =>
                item.quantitySold > 1
                  ? onChangeCustomQty?.(idx, item.quantitySold - 1)
                  : onRemoveCustom?.(idx)
              }
              onInc={() => onChangeCustomQty?.(idx, item.quantitySold + 1)}
              onRemove={() => onRemoveCustom?.(idx)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
