import { Add01Icon, MoneyReceive01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../../components/icons/HugeIcon';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const GREEN = 'text-[#0f6b4f] dark:text-[#34d399]';
const AMBER = 'text-[#a9581a] dark:text-[#fbbf24]';
const RED = 'text-[#dc2626] dark:text-[#f87171]';
const ROW = 'kcalm-row kres w-full flex items-center justify-between gap-2.5 bg-b-surface2';
const delay = (i) => ({ '--i': Math.min(i, 5) });

function Section({ title, count, children }) {
  if (!count) return null;
  return (
    <section className="space-y-2" aria-label={`Matched ${title.toLowerCase()}`}>
      <h3 className="px-1 text-caption font-bold uppercase tracking-wider text-t-secondary">
        {title} ({count})
      </h3>
      {children}
    </section>
  );
}

function ItemRow({ index, name, detail, status, statusCls, onOpen, onAction, actionLabel, icon, iconCls }) {
  return (
    <div className={ROW} style={delay(index)}>
      <button type="button" onClick={onOpen} className="min-h-11 min-w-0 flex-1 text-left cursor-pointer">
        <span className="block text-[15px] font-bold text-t-primary truncate">{name}</span>
        {detail ? <span className="block text-[13px] text-t-secondary truncate">{detail}</span> : null}
      </button>
      <span className={`shrink-0 text-[13px] font-bold tabular-nums ${statusCls}`}>{status}</span>
      <button
        type="button"
        onClick={() => {
          navigator.vibrate?.(6);
          onAction();
        }}
        aria-label={actionLabel}
        className={`kmini size-11 shrink-0 grid place-items-center bg-b-surface1 cursor-pointer ${iconCls}`}
      >
        <HugeIcon icon={icon} size={19} tone="inherit" />
      </button>
    </div>
  );
}

/**
 * Phone Search Results for Sales (by invoice/customer), Customers, and Products.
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
          <div key={i} className="h-[60px] rounded-[14px] bg-b-surface2/75 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!sales.length && !customers.length && !products.length) {
    return (
      <p className="py-10 text-center text-[15px] font-semibold text-t-secondary">
        {query.trim() ? `No results for "${query.trim()}".` : 'No items to show yet.'}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <Section title="Sales" count={sales.length}>
        {sales.map((s, i) => {
          const total = Number(s.totalAmount) || 0;
          const due = Math.max(0, total - (Number(s.paidAmount) || 0));
          return (
            <button
              key={s._id}
              type="button"
              onClick={() => onOpenSale?.(s)}
              style={delay(i)}
              className={`${ROW} text-left cursor-pointer`}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-extrabold text-t-primary truncate">
                  {s.invoiceNumber || `INV-${String(s._id || '').slice(-6).toUpperCase()}`}
                </span>
                <span className="block text-[13px] text-t-secondary truncate">
                  {s.customer?.name || s.walkInCustomerName || 'Walk-in Customer'}
                </span>
              </span>
              <span className="shrink-0 text-right tabular-nums">
                <span className="block text-[14px] font-extrabold text-t-primary">PKR {fmt(total)}</span>
                <span className={`block text-[12px] font-bold ${due > 0 ? AMBER : GREEN}`}>
                  {due > 0 ? `Due ${fmt(due)}` : 'Paid'}
                </span>
              </span>
            </button>
          );
        })}
      </Section>

      <Section title="Customers" count={customers.length}>
        {customers.map((c, i) => {
          const due = Number(c.dueRemainings) || 0;
          return (
            <ItemRow
              key={c._id}
              index={i}
              name={c.name}
              detail={c.companyName || c.phone}
              status={due > 0 ? `PKR ${fmt(due)}` : 'Clear'}
              statusCls={due > 0 ? AMBER : 'text-t-secondary'}
              onOpen={() => onOpenCustomer?.(c)}
              onAction={() => onReceivePayment?.(c)}
              actionLabel={`Receive payment from ${c.name}`}
              icon={MoneyReceive01Icon}
              iconCls={GREEN}
            />
          );
        })}
      </Section>

      <Section title="Products" count={products.length}>
        {products.map((p, i) => {
          const stock = Number(p.stock) || 0;
          return (
            <ItemRow
              key={p._id}
              index={i}
              name={p.name}
              detail={[p.category, p.dimensions, `PKR ${fmt(p.buyPrice)}`].filter(Boolean).join(' · ')}
              status={stock <= 0 ? 'Out' : `${fmt(stock)} qty`}
              statusCls={stock <= 0 ? RED : stock < 5 ? AMBER : GREEN}
              onOpen={() => onOpenProduct?.(p)}
              onAction={() => onAddStock?.(p)}
              actionLabel={`Add stock to ${p.name}`}
              icon={Add01Icon}
              iconCls="text-[#3649a8] dark:text-[#93c5fd]"
            />
          );
        })}
      </Section>
    </div>
  );
}
