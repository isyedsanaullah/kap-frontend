/**
 * Pure CSS 3D artwork layers for Phone Home cards (zero icons/SVGs/text inside).
 */
function CardArtwork({ kind }) {
  if (kind === 'payment') {
    return (
      <div className="kap-art-bills" aria-hidden="true">
        <span className="bill bill-1" />
        <span className="bill bill-2" />
        <span className="bill bill-3" />
      </div>
    );
  }
  if (kind === 'stock') {
    return (
      <div className="kap-art-boxes" aria-hidden="true">
        <div className="iso-cube cube-base-l">
          <span className="face-top" />
          <span className="face-left" />
          <span className="face-right" />
        </div>
        <div className="iso-cube cube-base-r">
          <span className="face-top" />
          <span className="face-left" />
          <span className="face-right" />
        </div>
        <div className="iso-cube cube-top">
          <span className="face-top" />
          <span className="face-left" />
          <span className="face-right" />
        </div>
      </div>
    );
  }
  if (kind === 'customer') {
    return (
      <div className="kap-art-profiles" aria-hidden="true">
        <span className="prof-layer prof-1" />
        <span className="prof-layer prof-2" />
        <span className="prof-layer prof-3">
          <span className="prof-avatar" />
          <span className="prof-lines">
            <span />
            <span />
          </span>
        </span>
      </div>
    );
  }
  if (kind === 'product') {
    return (
      <div className="kap-art-parcel" aria-hidden="true">
        <span className="parcel-shadow" />
        <div className="parcel-body">
          <span className="parcel-lid" />
          <span className="parcel-left" />
          <span className="parcel-right" />
        </div>
      </div>
    );
  }
  return (
    <div className="kap-art-export" aria-hidden="true">
      <span className="sheet sheet-1" />
      <span className="sheet sheet-2" />
      <span className="sheet sheet-3">
        <span />
        <span />
        <span />
      </span>
    </div>
  );
}

/**
 * 3D Phone Home Action Cards
 * - Row 1: Horizontal swipe-snap carousel (Receive Payment, Add Stock, Add Customer, Add Product)
 * - Row 2: Full-width shorter 3D Export card (admin only)
 * Paired CSS lives in client/src/index.css (Section 8: .kap-3d-card & .kap-art-*)
 */
export default function MobileActionCards({
  isAdmin = false,
  onReceivePayment,
  onAddStock,
  onAddCustomer,
  onAddProduct,
  onExport,
}) {
  const carouselCards = [
    {
      id: 'receive-payment',
      title: 'Receive Payment',
      themeCls: 'kap-3d-payment',
      artwork: 'payment',
      onClick: onReceivePayment,
    },
    {
      id: 'add-stock',
      title: 'Add Stock',
      themeCls: 'kap-3d-stock',
      artwork: 'stock',
      onClick: onAddStock,
    },
    {
      id: 'add-customer',
      title: 'Add Customer',
      themeCls: 'kap-3d-customer',
      artwork: 'customer',
      onClick: onAddCustomer,
    },
    {
      id: 'add-product',
      title: 'Add Product',
      themeCls: 'kap-3d-product',
      artwork: 'product',
      onClick: onAddProduct,
    },
  ];

  return (
    <section aria-label="Quick actions" className="space-y-2">
      <div
        role="region"
        aria-label="Action cards carousel"
        className="-mx-3 px-3 flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-pl-3 scroll-pr-3 pt-0.5 pb-4"
      >
        {carouselCards.map((card, index) => {
          const isLast = index === carouselCards.length - 1;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
                card.onClick?.();
              }}
              className={`kap-3d-card ${card.themeCls} relative w-[78vw] h-[160px] shrink-0 snap-always ${
                isLast ? 'snap-end' : 'snap-start'
              } flex items-end p-5 text-left cursor-pointer`}
            >
              <div className="pointer-events-none absolute top-3.5 right-3.5">
                <CardArtwork kind={card.artwork} />
              </div>
              <span className="relative z-10 text-[22px] font-extrabold tracking-tight text-white leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]">
                {card.title}
              </span>
            </button>
          );
        })}
      </div>

      {isAdmin && (
        <button
          type="button"
          onClick={() => {
            if (typeof navigator !== 'undefined') navigator.vibrate?.(8);
            onExport?.();
          }}
          className="kap-3d-card kap-3d-export w-full h-[84px] flex items-end px-5 py-4 text-left cursor-pointer"
        >
          <div className="pointer-events-none absolute top-1/2 -translate-y-1/2 right-4">
            <CardArtwork kind="export" />
          </div>
          <span className="relative z-10 text-[20px] font-extrabold tracking-tight text-white leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]">
            Export
          </span>
        </button>
      )}
    </section>
  );
}
