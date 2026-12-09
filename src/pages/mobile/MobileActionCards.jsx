import { useEffect, useRef } from 'react';

/**
 * Pop-up book action cards (phone Home).
 * Paper pieces stand up as a card is swiped into place and fold flat as it leaves.
 * Paired CSS: Section 8 in client/src/index.css (.kpop-* and .pc*).
 */
function PopCard({ kind, title, onClick, className = '', titleCls = 'text-[22px]' }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
        onClick?.();
      }}
      className={`kpop-card kpop-${kind} ${className}`}
    >
      <span className="kpop-leaf">
        <span className="kpop-stage" aria-hidden="true">
          <span className="pc pc-a" />
          <span className="pc pc-b" />
          <span className="pc pc-c" />
        </span>
        <span className={`kpop-title font-extrabold tracking-tight ${titleCls}`}>{title}</span>
      </span>
    </button>
  );
}

export default function MobileActionCards({
  isAdmin = false,
  onReceivePayment,
  onAddStock,
  onAddCustomer,
  onAddProduct,
  onExport,
}) {
  const trackRef = useRef(null);
  const exportRef = useRef(null);

  // --o: how open a card is (0 to 1). --d: signed distance from its snap point (-1 to 1).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    let frame = 0;

    const update = () => {
      frame = 0;
      const cards = Array.from(track.children);
      const max = track.scrollWidth - track.clientWidth;
      cards.forEach((card) => {
        const target = Math.min(card.offsetLeft - cards[0].offsetLeft, max);
        const d = Math.max(-1, Math.min(1, (target - track.scrollLeft) / card.offsetWidth));
        card.style.setProperty('--d', d.toFixed(3));
        card.style.setProperty('--o', (1 - Math.abs(d)).toFixed(3));
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // Short delay so the first card visibly unfolds when Home opens.
    const intro = setTimeout(() => {
      update();
      exportRef.current?.firstElementChild?.style.setProperty('--o', '1');
    }, 180);

    track.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      clearTimeout(intro);
      cancelAnimationFrame(frame);
      track.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [isAdmin]);

  const cards = [
    { kind: 'payment', title: 'Receive Payment', onClick: onReceivePayment },
    { kind: 'stock', title: 'Add Stock', onClick: onAddStock },
    { kind: 'customer', title: 'Add Customer', onClick: onAddCustomer },
    { kind: 'product', title: 'Add Product', onClick: onAddProduct },
  ];

  return (
    <section aria-label="Quick actions" className="space-y-1">
      <div
        ref={trackRef}
        role="region"
        aria-label="Action cards carousel"
        className="-mx-3 px-3 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-pl-3 scroll-pr-3 pt-7 pb-5"
      >
        {cards.map((card, i) => (
          <PopCard
            key={card.kind}
            {...card}
            className={`w-[78vw] h-[160px] shrink-0 snap-always ${
              i === cards.length - 1 ? 'snap-end' : 'snap-start'
            }`}
          />
        ))}
      </div>

      {isAdmin && (
        <div ref={exportRef} className="pt-3 pb-2">
          <PopCard
            kind="export"
            title="Export"
            onClick={onExport}
            className="w-full h-[84px]"
            titleCls="text-[20px]"
          />
        </div>
      )}
    </section>
  );
}
