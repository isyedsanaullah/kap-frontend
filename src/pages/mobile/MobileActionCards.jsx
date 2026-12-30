import { useEffect, useRef, useState } from 'react';
import {
  CustomersBgGraph,
  PaymentsBgGraph,
  ProductsBgGraph,
  StockBgGraph,
  SyncBgGraph,
} from './MobileCardGraphs';

/**
 * Quick action cards (phone Home).
 *
 * Each card stacks 3 layers:
 *   0. Background data graph (.qa-bg-graph) matched to the card's color family.
 *   1. Translucent card-color gradient overlay (.qa-overlay) above the graph.
 *   2. Minimal foreground header (.qa-fg): section name only + icon-only SVG add button.
 *
 * No "View all" label, no button text. Tapping the card surface opens the full section
 * when an onView* handler is provided; tapping the add button opens the quick-add action.
 * Export (admin) stays as a separate slim bar below the dots.
 *
 * Paired CSS: Section 8 in client/src/index.css (.qa-*).
 */

const haptic = () => {
  if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
};

/* ----------------------------------------------------- icon-only add SVGs */

function ReceivePaymentSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect
        x="2.5"
        y="6"
        width="16"
        height="13"
        rx="3.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M12.5 11h6v4h-6a2 2 0 0 1 0-4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="14.6" cy="13" r="0.9" fill="currentColor" />
      <circle cx="19" cy="5.5" r="4" fill="currentColor" fillOpacity="0.16" />
      <path
        d="M19 3.2v4.6M16.7 5.5h4.6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AddStockSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect
        x="3.5"
        y="10"
        width="17"
        height="10.5"
        rx="2.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M3.5 14h17"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeOpacity="0.55"
      />
      <path
        d="M12 2.8v5.4M9.3 5.5h5.4"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AddCustomerSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle
        cx="9.5"
        cy="8"
        r="3.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M3 19.5c0-3.4 2.9-5.8 6.5-5.8s6.5 2.4 6.5 5.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M19 8v5.6M16.2 10.8h5.6"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AddProductSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M11 3.2 18.5 7.4v5.2M11 3.2 3.5 7.4v8.8L11 20.4l3-1.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m3.5 7.4 7.5 4.2 7.5-4.2M11 11.6v8.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.6"
      />
      <path
        d="M18.6 14.5v5.6M15.8 17.3h5.6"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SyncCloudSvg({ spinning = false }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M6.5 18h11a4 4 0 0 0 .88-7.9A5.5 5.5 0 0 0 7.7 7.6 4.5 4.5 0 0 0 6.5 18Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className={spinning ? 'kap-cloud-spin' : undefined}>
        <path
          d="M9.6 13.5a2.4 2.4 0 0 1 4.1-1.7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        <path
          d="M14.1 10.6v1.4h-1.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.4 13.5a2.4 2.4 0 0 1-4.1 1.7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        <path
          d="M9.9 16.4V15h1.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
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

const GRAPHS = {
  payment: PaymentsBgGraph,
  stock: StockBgGraph,
  customer: CustomersBgGraph,
  product: ProductsBgGraph,
  sync: SyncBgGraph,
};

const ADD_ICONS = {
  payment: ReceivePaymentSvg,
  stock: AddStockSvg,
  customer: AddCustomerSvg,
  product: AddProductSvg,
  sync: SyncCloudSvg,
};

/* ------------------------------------------------------------------ cards */

function ActionCard({
  kind,
  heading,
  actionLabel,
  cardGraphData,
  syncMeta,
  onAction,
  onViewAll,
  active,
  index,
  total,
  className = '',
}) {
  const Graph = GRAPHS[kind];
  const AddIcon = ADD_ICONS[kind];
  const isClickable = Boolean(onViewAll);
  const graphProps =
    kind === 'sync'
      ? {
          data: cardGraphData,
          localStats: syncMeta?.localStats || null,
          pendingCount: Number(syncMeta?.pendingCount) || 0,
        }
      : { data: cardGraphData };
  const iconProps = kind === 'sync' ? { spinning: Boolean(syncMeta?.isSyncing) } : {};

  const handleCardClick = () => {
    if (!onViewAll) return;
    haptic();
    onViewAll();
  };

  const handleCardKeyDown = (e) => {
    if (!onViewAll) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      haptic();
      onViewAll();
    }
  };

  return (
    <article
      role={isClickable ? 'button' : 'group'}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={`${heading}, ${index + 1} of ${total}`}
      data-active={active}
      onClick={isClickable ? handleCardClick : undefined}
      onKeyDown={isClickable ? handleCardKeyDown : undefined}
      className={`qa-card qa-${kind} ${isClickable ? 'qa-clickable' : ''} ${className}`}
    >
      {/* Layer 0: Data-driven background graph */}
      <div className="qa-bg-graph" aria-hidden="true">
        <Graph {...graphProps} />
      </div>

      {/* Layer 1: Card-color translucent overlay above graph */}
      <div className="qa-overlay" aria-hidden="true" />

      {/* Layer 2: Title + icon-only SVG add button */}
      <div className="qa-fg">
        <span className="qa-title">{heading}</span>
        <button
          type="button"
          className="qa-add-btn"
          aria-label={actionLabel}
          onClick={(e) => {
            e.stopPropagation();
            haptic();
            onAction?.();
          }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <AddIcon {...iconProps} />
        </button>
      </div>
    </article>
  );
}

export default function MobileActionCards({
  isAdmin = false,
  graphData = null,
  syncMeta = null,
  onReceivePayment,
  onAddStock,
  onAddCustomer,
  onAddProduct,
  onSyncNow,
  onViewPayments,
  onViewStock,
  onViewCustomers,
  onViewProducts,
  onOpenSyncOptions,
  onExport,
}) {
  const trackRef = useRef(null);
  const [active, setActive] = useState(0);

  // Track which card is snapped in place to drive pagination dots & active highlight.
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
    {
      kind: 'payment',
      heading: 'Payments',
      actionLabel: 'Receive Payment',
      cardGraphData: graphData?.payments || null,
      onAction: onReceivePayment,
      onViewAll: onViewPayments,
    },
    {
      kind: 'stock',
      heading: 'Stock',
      actionLabel: 'Add Stock',
      cardGraphData: graphData?.stock || null,
      onAction: onAddStock,
      onViewAll: onViewStock,
    },
    {
      kind: 'customer',
      heading: 'Customers',
      actionLabel: 'Add Customer',
      cardGraphData: graphData?.customers || null,
      onAction: onAddCustomer,
      onViewAll: onViewCustomers,
    },
    {
      kind: 'product',
      heading: 'Products',
      actionLabel: 'Add Product',
      cardGraphData: graphData?.products || null,
      onAction: onAddProduct,
      onViewAll: onViewProducts,
    },
    {
      kind: 'sync',
      heading: 'Sync',
      actionLabel: 'Sync Now',
      cardGraphData: graphData?.sync || null,
      onAction: onSyncNow,
      onViewAll: onOpenSyncOptions,
    },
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
            syncMeta={syncMeta}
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
