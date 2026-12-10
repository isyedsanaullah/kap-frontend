import { Add01Icon, MoneyReceive01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Phone Search Results Cards for Sales (by invoice/customer), Customers, and Products.
 */
export default function MobileSearchResults({
  query,
  loading,
  sales = [],
  customers = [],
  products = [],
  onOpenSale,
  onOpenCustomer,
  onOpenProduct,
  onReceivePayment,
  onAddStock,
}) {
  if (loading) {
    return (
      <div className="space-y-2.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[68px] rounded-2xl bg-b-surface2/75 animate-pulse" />
        ))}
      </div>
    );
  }

  const hasResults = sales.length > 0 || customers.length > 0 || products.length > 0;

  if (!hasResults) {
    return (
      <p className="py-10 text-center text-[15px] font-semibold text-t-secondary">
        {query.trim() ? `No results for "${query.trim()}".` : 'No items to show yet.'}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {sales.length > 0 ? (
        <section className="space-y-2" aria-label="Matched sales">
          <h3 className="px-1 text-caption font-bold uppercase tracking-wider text-t-secondary">
            Sales ({sales.length})
          </h3>
          {sales.map((s) => {
            const inv = s.invoiceNumber || `INV-${String(s._id || '').slice(-6).toUpperCase()}`;
            const total = Number(s.totalAmount) || 0;
            const paid = Number(s.paidAmount) || 0;
            const due = Math.max(0, total - paid);
            return (
              <button
                key={s._id}
                type="button"
                onClick={() => onOpenSale?.(s)}
                className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-b-surface2 border border-s-subtle text-left shadow-widget active:scale-[0.99] transition-transform cursor-pointer"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-extrabold text-t-primary truncate">
                    {inv}
                  </span>
                  <span className="block text-[13px] text-t-secondary truncate mt-0.5">
                    {s.customer?.name || 'Walk-in'}
                  </span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className="block text-[14px] font-extrabold text-t-primary">
                    PKR {fmt(total)}
                  </span>
                  <span
                    className={`block text-[12px] font-bold ${
                      due > 0 ? 'text-[#a9581a] dark:text-[#fbbf24]' : 'text-[#0f6b4f] dark:text-[#34d399]'
                    }`}
                  >
                    {due > 0 ? `Due ${fmt(due)}` : 'Paid'}
                  </span>
                </span>
              </button>
            );
          })}
        </section>
      ) : null}

      {customers.length > 0 ? (
        <section className="space-y-2" aria-label="Matched customers">
          <h3 className="px-1 text-caption font-bold uppercase tracking-wider text-t-secondary">
            Customers ({customers.length})
          </h3>
          {customers.map((c) => {
            const due = Number(c.dueRemainings) || 0;
            const secondary = c.companyName || c.phone || '';
            return (
              <div
                key={c._id}
                className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-b-surface2 border border-s-subtle shadow-widget"
              >
                <button
                  type="button"
                  onClick={() => onOpenCustomer?.(c)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span className="block text-[15px] font-bold text-t-primary truncate">
                    {c.name}
                  </span>
                  {secondary ? (
                    <span className="block text-[13px] text-t-secondary truncate mt-0.5">
                      {secondary}
                    </span>
                  ) : null}
                </button>
                <span className="shrink-0 text-right tabular-nums mr-1">
                  {due > 0 ? (
                    <span className="text-[13px] font-extrabold text-[#a9581a] dark:text-[#fbbf24]">
                      PKR {fmt(due)}
                    </span>
                  ) : (
                    <span className="text-[12px] font-semibold text-t-secondary">Clear</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => onReceivePayment?.(c)}
                  aria-label={`Receive payment from ${c.name}`}
                  className="w-10 h-10 shrink-0 grid place-items-center rounded-xl bg-b-surface1 border border-s-stroke2 text-[#0f6b4f] dark:text-[#34d399] active:scale-95 cursor-pointer"
                >
                  <HugeIcon icon={MoneyReceive01Icon} size={18} tone="inherit" />
                </button>
              </div>
            );
          })}
        </section>
      ) : null}

      {products.length > 0 ? (
        <section className="space-y-2" aria-label="Matched products">
          <h3 className="px-1 text-caption font-bold uppercase tracking-wider text-t-secondary">
            Products ({products.length})
          </h3>
          {products.map((p) => {
            const stock = Number(p.stock) || 0;
            const secondary = [p.category, p.dimensions].filter(Boolean).join(' · ');
            return (
              <div
                key={p._id}
                className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-b-surface2 border border-s-subtle shadow-widget"
              >
                <button
                  type="button"
                  onClick={() => onOpenProduct?.(p)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span className="block text-[15px] font-bold text-t-primary truncate">
                    {p.name}
                  </span>
                  <span className="block text-[13px] text-t-secondary truncate mt-0.5">
                    {secondary ? `${secondary} · ` : ''}PKR {fmt(p.buyPrice)}
                  </span>
                </button>
                <span
                  className={`shrink-0 text-[13px] font-bold tabular-nums mr-1 ${
                    stock <= 0
                      ? 'text-[#dc2626] dark:text-[#f87171]'
                      : stock < 5
                        ? 'text-[#a9581a] dark:text-[#fbbf24]'
                        : 'text-[#0f6b4f] dark:text-[#34d399]'
                  }`}
                >
                  {stock <= 0 ? 'Out' : `${fmt(stock)} qty`}
                </span>
                <button
                  type="button"
                  onClick={() => onAddStock?.(p)}
                  aria-label={`Add stock to ${p.name}`}
                  className="w-10 h-10 shrink-0 grid place-items-center rounded-xl bg-b-surface1 border border-s-stroke2 text-[#3649a8] dark:text-[#93c5fd] active:scale-95 cursor-pointer"
                >
                  <HugeIcon icon={Add01Icon} size={18} tone="inherit" />
                </button>
              </div>
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
