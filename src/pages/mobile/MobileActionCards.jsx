import { useEffect, useRef, useState } from 'react';

/**
 * Quick action cards (phone Home).
 *
 * Each card has two zones:
 *   1. Header  - section name + small animated illustration. Taps through to the
 *                full list ("View all") when an onView* handler is passed.
 *   2. Footer  - the primary action button (plus icon + label, centred).
 * A hairline divider separates them. Export (admin) is a separate slim bar.
 *
 * Paired CSS: Section 8 in client/src/index.css (.qa-*).
 */

const haptic = () => {
  if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
};

/* ------------------------------------------------------------------ icons */

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
      <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ----------------------------------------------------------- illustrations
   Drawn on a 48x48 grid. Colours come from CSS variables (see .qa-card).
   Each loop only plays while its card is the active one (data-active). */

function PaymentArt() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g className="anim a-coin">
        <circle className="tint stroke" cx="20" cy="8" r="5.5" />
        <circle className="stroke" fill="none" cx="20" cy="8" r="2.3" />
      </g>
      <g className="anim a-wallet">
        <rect className="paper stroke" x="6" y="16" width="36" height="25" rx="6" />
        <rect className="tint stroke" x="28" y="24" width="16" height="10" rx="5" />
        <circle className="dot" cx="34.5" cy="29" r="1.6" />
      </g>
    </svg>
  );
}

function StockArt() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path className="stroke" fill="none" d="M4 41h40" />
      <rect className="paper stroke" x="7" y="27" width="15" height="14" rx="2.5" />
      <path className="stroke" fill="none" d="M14.5 27v5" />
      <rect className="paper stroke" x="26" y="27" width="15" height="14" rx="2.5" />
      <path className="stroke" fill="none" d="M33.5 27v5" />
      <g className="anim a-drop">
        <rect className="tint stroke" x="16.5" y="13" width="15" height="14" rx="2.5" />
        <path className="stroke" fill="none" d="M24 13v5" />
      </g>
    </svg>
  );
}

function CustomerArt() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle className="anim a-ripple" cx="24" cy="22" r="11" fill="none" />
      <g className="anim a-sway">
        <circle className="tint stroke" cx="9.5" cy="23" r="4.5" />
        <path className="tint stroke" d="M2.5 42c0-6.2 3.2-9.6 7-9.6s7 3.4 7 9.6z" />
      </g>
      <g className="anim a-sway b">
        <circle className="tint stroke" cx="38.5" cy="23" r="4.5" />
        <path className="tint stroke" d="M31.5 42c0-6.2 3.2-9.6 7-9.6s7 3.4 7 9.6z" />
      </g>
      <g className="anim a-bob">
        <path className="solid stroke" d="M12 42c0-8.6 5-13 12-13s12 4.4 12 13z" />
        <circle className="paper stroke" cx="24" cy="18" r="6.5" />
      </g>
    </svg>
  );
}

function ProductArt() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <ellipse className="anim a-shadow" cx="24" cy="46.5" rx="11" ry="1.8" />
      <g className="anim a-float">
        <path className="tint stroke" d="M8 17 24 26v18L8 35z" />
        <path className="solid stroke" d="M24 26 40 17v18L24 44z" />
        <path className="paper stroke" d="M24 8 40 17 24 26 8 17z" />
        <path className="stroke" fill="none" d="M16 12.5 32 21.5" />
      </g>
      <g transform="translate(42 8)">
        <path className="anim a-twinkle sparkle" d="M0-4 1.1-1.1 4 0 1.1 1.1 0 4-1.1 1.1-4 0-1.1-1.1z" />
      </g>
      <g transform="translate(5.5 10) scale(.7)">
        <path className="anim a-twinkle sparkle d2" d="M0-4 1.1-1.1 4 0 1.1 1.1 0 4-1.1 1.1-4 0-1.1-1.1z" />
      </g>
    </svg>
  );
}

function DownloadArt() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <g className="anim a-arrow">
        <path className="stroke" fill="none" d="M12 4v9M8.5 9.5 12 13l3.5-3.5" />
      </g>
      <path className="stroke" fill="none" d="M5 16v1.5A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5V16" />
    </svg>
  );
}

const ART = {
  payment: PaymentArt,
  stock: StockArt,
  customer: CustomerArt,
  product: ProductArt,
};

/* ------------------------------------------------------------------ cards */

function ActionCard({ kind, heading, actionLabel, onAction, onViewAll, active, index, total, className = '' }) {
  const Art = ART[kind];
  const Head = onViewAll ? 'button' : 'div';
  const headProps = onViewAll
    ? {
        type: 'button',
        'aria-label': `View all ${heading.toLowerCase()}`,
        onClick: () => {
          haptic();
          onViewAll();
        },
      }
    : {};

  return (
    <article
      role="group"
      aria-label={`${heading}, ${index + 1} of ${total}`}
      data-active={active}
      className={`qa-card qa-${kind} ${className}`}
    >
      <Head className="qa-head" {...headProps}>
        <span className="qa-head-text">
          <span className="qa-title">{heading}</span>
          {onViewAll && (
            <span className="qa-viewall">
              View all
              <ChevronIcon />
            </span>
          )}
        </span>
        <span className="qa-art" aria-hidden="true">
          <Art />
        </span>
      </Head>

      <div className="qa-divider" role="presentation" />

      <div className="qa-foot">
        <button
          type="button"
          className="qa-btn"
          onClick={() => {
            haptic();
            onAction?.();
          }}
        >
          <PlusIcon />
          <span>{actionLabel}</span>
        </button>
      </div>
    </article>
  );
}

export default function MobileActionCards({
  isAdmin = false,
  onReceivePayment,
  onAddStock,
  onAddCustomer,
  onAddProduct,
  onViewPayments, // optional: header tap -> all payments
  onViewStock, // optional: header tap -> all stock
  onViewCustomers, // optional: header tap -> all customers
  onViewProducts, // optional: header tap -> all products
  onExport,
}) {
  const trackRef = useRef(null);
  const [active, setActive] = useState(0);

  // Track which card is snapped in place: drives the dots and which illustration animates.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    let frame = 0;

    const update = () => {
      frame = 0;
      const cards = Array.from(track.children);
      if (!cards.length) return;
      const max = track.scrollWidth - track.clientWidth;
      const origin = cards[0].offsetLeft;
      let best = 0;
      let bestDist = Infinity;
      cards.forEach((card, i) => {
        const target = Math.min(card.offsetLeft - origin, max);
        const dist = Math.abs(target - track.scrollLeft);
        if (dist < bestDist) {
          best = i;
          bestDist = dist;
        }
      });
      setActive(best);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    track.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const goTo = (i) => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(track.children);
    const max = track.scrollWidth - track.clientWidth;
    const left = Math.min(cards[i].offsetLeft - cards[0].offsetLeft, max);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
  };

  const cards = [
    { kind: 'payment', heading: 'Payments', actionLabel: 'Receive Payment', onAction: onReceivePayment, onViewAll: onViewPayments },
    { kind: 'stock', heading: 'Stock', actionLabel: 'Add Stock', onAction: onAddStock, onViewAll: onViewStock },
    { kind: 'customer', heading: 'Customers', actionLabel: 'Add Customer', onAction: onAddCustomer, onViewAll: onViewCustomers },
    { kind: 'product', heading: 'Products', actionLabel: 'Add Product', onAction: onAddProduct, onViewAll: onViewProducts },
  ];

  return (
    <section aria-label="Quick actions" className="qa-root">
      <div
        ref={trackRef}
        role="region"
        aria-label="Action cards carousel"
        className="-mx-3 px-3 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-pl-3 scroll-pr-3 pt-1 pb-5"
      >
        {cards.map((card, i) => (
          <ActionCard
            key={card.kind}
            {...card}
            index={i}
            total={cards.length}
            active={i === active}
            className={`shrink-0 snap-always ${i === cards.length - 1 ? 'snap-end' : 'snap-start'}`}
          />
        ))}
      </div>

      <div className="qa-dots" role="group" aria-label="Choose action card">
        {cards.map((card, i) => (
          <button
            key={card.kind}
            type="button"
            className="qa-dot"
            aria-label={`Show ${card.heading}`}
            aria-current={i === active}
            onClick={() => goTo(i)}
          />
        ))}
      </div>

      {isAdmin && (
        <button
          type="button"
          className="qa-export"
          onClick={() => {
            haptic();
            onExport?.();
          }}
        >
          <span className="qa-export-icon" aria-hidden="true">
            <DownloadArt />
          </span>
          <span className="qa-export-title">Export</span>
          <ChevronIcon className="qa-export-chev" />
        </button>
      )}
    </section>
  );
}
