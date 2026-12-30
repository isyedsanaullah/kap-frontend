import { formatBytes } from '../../utils/formatBytes';

const DEFAULT_MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCompact(value) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  if (abs >= 1_000_000) {
    const m = num / 1_000_000;
    return `${m >= 10 ? m.toFixed(0) : m.toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    const k = num / 1_000;
    return `${k >= 10 ? k.toFixed(0) : k.toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(Math.round(num));
}

function truncateName(name, max = 13) {
  const str = String(name || 'Customer').trim();
  if (str.length <= max) return str;
  return `${str.slice(0, max - 1).trim()}…`;
}

function buildSmoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function buildAreaPath(points, baseY) {
  if (!points.length) return '';
  const line = buildSmoothPath(points);
  const last = points[points.length - 1];
  const first = points[0];
  return `${line} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
}

/**
 * 1. Payments Card — Smooth Dual Area + Comparison Spline
 *    Compares past months' on-the-place / due-within-week payments (filled area)
 *    against out-of-date overdue dues (contrasting trend line + nodes).
 */
export function PaymentsBgGraph({ data }) {
  const rawMonths =
    Array.isArray(data?.months) && data.months.length
      ? data.months
      : DEFAULT_MONTHS.map((label) => ({ label, timely: 0, onSpot: 0, withinWeek: 0, overdue: 0 }));

  const xStart = 20;
  const xEnd = 300;
  const yTop = 64;
  const yBase = 152;
  const spanX = Math.max(1, rawMonths.length - 1);

  const timelyVals = rawMonths.map((m) =>
    Number(m.timely != null ? m.timely : (Number(m.onSpot) || 0) + (Number(m.withinWeek) || 0)) || 0
  );
  const overdueVals = rawMonths.map((m) => Number(m.overdue) || 0);
  const maxVal = Math.max(...timelyVals, ...overdueVals, 1);
  const hasAnyData = timelyVals.some((v) => v > 0) || overdueVals.some((v) => v > 0);

  const toY = (val) => {
    if (!hasAnyData) return yBase - 8;
    return yBase - (val / maxVal) * (yBase - yTop);
  };

  const timelyPts = rawMonths.map((m, i) => ({
    x: rawMonths.length === 1 ? 160 : xStart + (i / spanX) * (xEnd - xStart),
    y: toY(timelyVals[i]),
    label: m.label,
    val: timelyVals[i],
  }));

  const overduePts = rawMonths.map((m, i) => ({
    x: rawMonths.length === 1 ? 160 : xStart + (i / spanX) * (xEnd - xStart),
    y: toY(overdueVals[i]),
    val: overdueVals[i],
  }));

  const timelyArea = buildAreaPath(timelyPts, yBase);
  const timelyLine = buildSmoothPath(timelyPts);
  const overdueLine = buildSmoothPath(overduePts);

  return (
    <svg
      viewBox="0 0 320 178"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="qa-grad-pay-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.65 }} />
          <stop offset="100%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.08 }} />
        </linearGradient>
      </defs>

      {/* Subtle horizontal grid */}
      {[yTop, (yTop + yBase) / 2, yBase].map((gy, idx) => (
        <line
          key={idx}
          x1={xStart - 6}
          x2={xEnd + 6}
          y1={gy}
          y2={gy}
          style={{ stroke: 'var(--qa-chart-grid)' }}
          strokeWidth="1"
          strokeDasharray={idx === 2 ? undefined : '3 4'}
        />
      ))}

      {/* Micro legend */}
      <g transform="translate(16, 48)">
        <circle cx="4" cy="0" r="3" style={{ fill: 'var(--qa-chart-1)' }} />
        <text x="11" y="3" fontSize="8.5" fontWeight="600" style={{ fill: 'var(--qa-chart-label)' }}>
          Spot / 7d
        </text>
        <circle cx="62" cy="0" r="3" style={{ fill: 'var(--qa-chart-2)' }} />
        <text x="69" y="3" fontSize="8.5" fontWeight="600" style={{ fill: 'var(--qa-chart-label)' }}>
          Overdue
        </text>
      </g>

      {/* Spot / due-within-week area */}
      <path d={timelyArea} fill="url(#qa-grad-pay-area)" />
      <path
        d={timelyLine}
        fill="none"
        style={{ stroke: 'var(--qa-chart-1)' }}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Out-of-date overdue comparison line */}
      <path
        d={overdueLine}
        fill="none"
        style={{ stroke: 'var(--qa-chart-2)' }}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="4 3"
      />

      {timelyPts.map((pt, i) => (
        <circle
          key={`t-${i}`}
          cx={pt.x}
          cy={pt.y}
          r={i === timelyPts.length - 1 ? 3.5 : 2.2}
          style={{ fill: 'var(--qa-chart-peak)' }}
        />
      ))}

      {overduePts.map((pt, i) => (
        <circle
          key={`o-${i}`}
          cx={pt.x}
          cy={pt.y}
          r="2.6"
          style={{ fill: 'var(--qa-chart-node-bg)', stroke: 'var(--qa-chart-2)' }}
          strokeWidth="1.6"
        />
      ))}

      {/* Month labels */}
      {timelyPts.map((pt, i) => (
        <text
          key={`l-${i}`}
          x={pt.x}
          y="168"
          textAnchor="middle"
          fontSize="9"
          fontWeight="600"
          style={{ fill: 'var(--qa-chart-label)' }}
        >
          {pt.label}
        </text>
      ))}
    </svg>
  );
}

/**
 * 2. Stock Card — Combo Columns (monthly stock, peak highlighted)
 *    + Overlaid Out-of-Stock Count Trend Polyline.
 */
export function StockBgGraph({ data }) {
  const rawMonths =
    Array.isArray(data?.months) && data.months.length
      ? data.months
      : DEFAULT_MONTHS.map((label) => ({ label, totalStock: 0, outOfStockCount: 0 }));

  const highestStockIndex = typeof data?.highestStockIndex === 'number' ? data.highestStockIndex : -1;

  const yTop = 66;
  const yBase = 152;
  const usableH = yBase - yTop;
  const count = rawMonths.length;
  const leftPad = 18;
  const rightPad = 18;
  const slotW = (320 - leftPad - rightPad) / Math.max(1, count);
  const barW = Math.min(28, slotW * 0.56);

  const maxStock = Math.max(...rawMonths.map((m) => Number(m.totalStock) || 0), 1);
  const maxOut = Math.max(...rawMonths.map((m) => Number(m.outOfStockCount) || 0), 1);
  const hasStock = rawMonths.some((m) => (Number(m.totalStock) || 0) > 0);
  const hasOut = rawMonths.some((m) => (Number(m.outOfStockCount) || 0) > 0);

  const centers = rawMonths.map((_, i) => leftPad + slotW * i + slotW / 2);

  const outPts = rawMonths.map((m, i) => {
    const val = Number(m.outOfStockCount) || 0;
    const y = hasOut ? yBase - 8 - (val / maxOut) * (usableH - 16) : yBase - 10;
    return { x: centers[i], y, val };
  });

  const outLine = buildSmoothPath(outPts);

  return (
    <svg
      viewBox="0 0 320 178"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="qa-grad-stock-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.72 }} />
          <stop offset="100%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.25 }} />
        </linearGradient>
        <linearGradient id="qa-grad-stock-peak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--qa-chart-peak)', stopOpacity: 0.95 }} />
          <stop offset="100%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.45 }} />
        </linearGradient>
      </defs>

      {/* Baseline */}
      <line
        x1={leftPad - 4}
        x2={320 - rightPad + 4}
        y1={yBase}
        y2={yBase}
        style={{ stroke: 'var(--qa-chart-grid)' }}
        strokeWidth="1"
      />

      {/* Micro legend */}
      <g transform="translate(16, 48)">
        <rect x="0" y="-4" width="7" height="7" rx="2" style={{ fill: 'var(--qa-chart-peak)' }} />
        <text x="11" y="3" fontSize="8.5" fontWeight="600" style={{ fill: 'var(--qa-chart-label)' }}>
          Peak Stock
        </text>
        <circle cx="72" cy="-0.5" r="3" style={{ fill: 'var(--qa-chart-2)' }} />
        <text x="79" y="3" fontSize="8.5" fontWeight="600" style={{ fill: 'var(--qa-chart-label)' }}>
          Out of Stock
        </text>
      </g>

      {/* Monthly stock columns */}
      {rawMonths.map((m, i) => {
        const val = Number(m.totalStock) || 0;
        const rawH = hasStock ? (val / maxStock) * usableH : 6;
        const h = Math.max(6, rawH);
        const x = centers[i] - barW / 2;
        const y = yBase - h;
        const isPeak = i === highestStockIndex && val > 0;

        return (
          <g key={`bar-${i}`}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={h}
              rx="6"
              fill={isPeak ? 'url(#qa-grad-stock-peak)' : 'url(#qa-grad-stock-bar)'}
            />
            {isPeak && (
              <text
                x={centers[i]}
                y={Math.max(58, y - 5)}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="800"
                style={{ fill: 'var(--qa-chart-peak-text)' }}
              >
                {formatCompact(val)}
              </text>
            )}
            <text
              x={centers[i]}
              y="168"
              textAnchor="middle"
              fontSize="9"
              fontWeight={isPeak ? '800' : '600'}
              style={{ fill: 'var(--qa-chart-label)' }}
            >
              {m.label}
            </text>
          </g>
        );
      })}

      {/* Out-of-stock trend overlay */}
      <path
        d={outLine}
        fill="none"
        style={{ stroke: 'var(--qa-chart-2)' }}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {outPts.map((pt, i) => (
        <g key={`out-${i}`}>
          <circle
            cx={pt.x}
            cy={pt.y}
            r="3"
            style={{ fill: 'var(--qa-chart-node-bg)', stroke: 'var(--qa-chart-2)' }}
            strokeWidth="1.8"
          />
          {pt.val > 0 && (
            <text
              x={pt.x}
              y={pt.y - 6}
              textAnchor="middle"
              fontSize="8"
              fontWeight="700"
              style={{ fill: 'var(--qa-chart-2)' }}
            >
              {pt.val}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/**
 * 3. Customers Card — Horizontal Ranked Comparison Bars
 *    Top customer highlighted against other top customers by sales volume.
 */
export function CustomersBgGraph({ data }) {
  const list = Array.isArray(data?.topCustomers) ? data.topCustomers.slice(0, 5) : [];

  if (!list.length) {
    return (
      <svg
        viewBox="0 0 320 178"
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
        focusable="false"
      >
        {[0, 1, 2, 3].map((idx) => (
          <rect
            key={idx}
            x="92"
            y={72 + idx * 23}
            width={165 - idx * 32}
            height="12"
            rx="6"
            style={{ fill: 'var(--qa-chart-1)', opacity: 0.25 - idx * 0.04 }}
          />
        ))}
        <text
          x="160"
          y="168"
          textAnchor="middle"
          fontSize="9"
          fontWeight="600"
          style={{ fill: 'var(--qa-chart-label)' }}
        >
          Sales ranking will appear here
        </text>
      </svg>
    );
  }

  const maxSales = Math.max(...list.map((c) => Number(c.totalSales) || 0), 1);
  const startY = list.length <= 4 ? 72 : 63;
  const rowStep = list.length <= 4 ? 24 : 21;
  const barX = 96;
  const maxBarW = 166;
  const barH = list.length <= 4 ? 13 : 11;

  return (
    <svg
      viewBox="0 0 320 178"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="qa-grad-cust-top" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" style={{ stopColor: 'var(--qa-chart-peak)', stopOpacity: 0.95 }} />
          <stop offset="100%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.78 }} />
        </linearGradient>
      </defs>

      {list.map((cust, idx) => {
        const val = Number(cust.totalSales) || 0;
        const y = startY + idx * rowStep;
        const ratio = val > 0 ? val / maxSales : 0.05;
        const w = Math.max(10, ratio * maxBarW);
        const isTop = idx === 0;

        return (
          <g key={cust.id || idx}>
            {/* Customer name */}
            <text
              x={barX - 8}
              y={y + barH - 2}
              textAnchor="end"
              fontSize="9.5"
              fontWeight={isTop ? '800' : '600'}
              style={{ fill: isTop ? 'var(--qa-chart-peak-text)' : 'var(--qa-chart-label)' }}
            >
              {truncateName(cust.name, 12)}
            </text>

            {/* Track */}
            <rect
              x={barX}
              y={y}
              width={maxBarW}
              height={barH}
              rx={barH / 2}
              style={{ fill: 'var(--qa-chart-grid)' }}
            />

            {/* Value bar */}
            <rect
              x={barX}
              y={y}
              width={w}
              height={barH}
              rx={barH / 2}
              fill={isTop ? 'url(#qa-grad-cust-top)' : undefined}
              style={
                isTop
                  ? undefined
                  : { fill: 'var(--qa-chart-1)', opacity: Math.max(0.32, 0.74 - idx * 0.1) }
              }
            />

            {/* Value label */}
            <text
              x={barX + maxBarW + 8}
              y={y + barH - 2}
              fontSize="9"
              fontWeight={isTop ? '800' : '600'}
              style={{ fill: isTop ? 'var(--qa-chart-peak-text)' : 'var(--qa-chart-label)' }}
            >
              {formatCompact(val)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * 4. Products Card — Non-Stocked Aging Stacked Capsule Bars
 *    Shows product quantities by time since last restock, with inner dark
 *    segment marking zero-stock items in each bucket.
 */
export function ProductsBgGraph({ data }) {
  const defaultBuckets = [
    { label: '<7d', count: 0, zeroStockCount: 0 },
    { label: '7-30d', count: 0, zeroStockCount: 0 },
    { label: '1-3m', count: 0, zeroStockCount: 0 },
    { label: '3-6m', count: 0, zeroStockCount: 0 },
    { label: '6m+', count: 0, zeroStockCount: 0 },
  ];
  const buckets = Array.isArray(data?.buckets) && data.buckets.length ? data.buckets : defaultBuckets;

  const yTop = 72;
  const yBase = 152;
  const usableH = yBase - yTop;
  const leftPad = 24;
  const rightPad = 24;
  const slotW = (320 - leftPad - rightPad) / Math.max(1, buckets.length);
  const barW = Math.min(34, slotW * 0.62);
  const maxCount = Math.max(...buckets.map((b) => Number(b.count) || 0), 1);
  const hasAny = buckets.some((b) => (Number(b.count) || 0) > 0);

  return (
    <svg
      viewBox="0 0 320 178"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="qa-grad-prod-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.78 }} />
          <stop offset="100%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.3 }} />
        </linearGradient>
      </defs>

      {/* Baseline */}
      <line
        x1={leftPad - 8}
        x2={320 - rightPad + 8}
        y1={yBase}
        y2={yBase}
        style={{ stroke: 'var(--qa-chart-grid)' }}
        strokeWidth="1"
      />

      {/* Micro legend */}
      <g transform="translate(16, 48)">
        <rect x="0" y="-4" width="7" height="7" rx="2" style={{ fill: 'var(--qa-chart-1)' }} />
        <text x="11" y="3" fontSize="8.5" fontWeight="600" style={{ fill: 'var(--qa-chart-label)' }}>
          Unstocked age
        </text>
        <rect x="86" y="-4" width="7" height="7" rx="2" style={{ fill: 'var(--qa-chart-2)' }} />
        <text x="97" y="3" fontSize="8.5" fontWeight="600" style={{ fill: 'var(--qa-chart-label)' }}>
          0 stock
        </text>
      </g>

      {buckets.map((b, i) => {
        const count = Number(b.count) || 0;
        const zero = Math.min(count, Number(b.zeroStockCount) || 0);
        const cx = leftPad + slotW * i + slotW / 2;
        const x = cx - barW / 2;
        const totalH = hasAny && count > 0 ? Math.max(8, (count / maxCount) * usableH) : 6;
        const zeroH = hasAny && zero > 0 ? Math.max(5, (zero / maxCount) * usableH) : 0;
        const y = yBase - totalH;
        const isAged = i >= 2;

        return (
          <g key={`pb-${i}`}>
            {/* Full capsule */}
            <rect
              x={x}
              y={y}
              width={barW}
              height={totalH}
              rx="8"
              fill={count > 0 ? 'url(#qa-grad-prod-bar)' : undefined}
              style={
                count > 0
                  ? isAged
                    ? { opacity: 1 }
                    : { opacity: 0.72 }
                  : { fill: 'var(--qa-chart-grid)' }
              }
            />

            {/* Zero-stock overlay segment */}
            {zeroH > 0 && (
              <rect
                x={x}
                y={yBase - zeroH}
                width={barW}
                height={zeroH}
                rx="6"
                style={{ fill: 'var(--qa-chart-2)', opacity: 0.85 }}
              />
            )}

            {/* Count label above bar */}
            <text
              x={cx}
              y={Math.max(58, y - 5)}
              textAnchor="middle"
              fontSize="9"
              fontWeight={isAged && count > 0 ? '800' : '600'}
              style={{ fill: isAged && count > 0 ? 'var(--qa-chart-peak-text)' : 'var(--qa-chart-label)' }}
            >
              {count}
            </text>

            {/* Aging bucket label */}
            <text
              x={cx}
              y="168"
              textAnchor="middle"
              fontSize="9"
              fontWeight="600"
              style={{ fill: 'var(--qa-chart-label)' }}
            >
              {b.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * 5. Sync Card — Cumulative Data Size Growth Area Chart
 *    Shows stored/server data size increasing month by month, paired with
 *    live synced device size and pending drafts status.
 */
export function SyncBgGraph({ data, localStats = null, pendingCount = 0 }) {
  const rawMonths =
    Array.isArray(data?.months) && data.months.length
      ? data.months
      : DEFAULT_MONTHS.map((label) => ({ label, cumulativeBytes: 0, addedBytes: 0, records: 0 }));

  const xStart = 20;
  const xEnd = 300;
  const yTop = 68;
  const yBase = 152;
  const spanX = Math.max(1, rawMonths.length - 1);

  const vals = rawMonths.map((m) => Math.max(0, Number(m.cumulativeBytes) || 0));
  const maxVal = Math.max(...vals, 1);
  const minVal = vals.length ? Math.min(...vals) : 0;
  const hasAny = vals.some((v) => v > 0);
  // Slight floor offset when all values are close so the upward climb stays expressive
  const effectiveMin = hasAny && minVal < maxVal ? Math.max(0, minVal * 0.72) : 0;
  const range = Math.max(1, maxVal - effectiveMin);

  const pts = rawMonths.map((m, i) => {
    const x = rawMonths.length === 1 ? 160 : xStart + (i / spanX) * (xEnd - xStart);
    const y = hasAny
      ? yBase - ((vals[i] - effectiveMin) / range) * (yBase - yTop)
      : yBase - 8;
    return { x, y, val: vals[i], label: m.label };
  });

  const areaPath = buildAreaPath(pts, yBase);
  const linePath = buildSmoothPath(pts);

  const storedBytes = Number(localStats?.estimatedBytes) || Number(data?.totalBytes) || 0;
  const growthBytes = Number(data?.growthBytes) || 0;
  const firstPt = pts[0];
  const lastPt = pts[pts.length - 1];

  return (
    <svg
      viewBox="0 0 320 178"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="qa-grad-sync-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.72 }} />
          <stop offset="100%" style={{ stopColor: 'var(--qa-chart-1)', stopOpacity: 0.08 }} />
        </linearGradient>
      </defs>

      {/* Baseline */}
      <line
        x1={xStart - 6}
        x2={xEnd + 6}
        y1={yBase}
        y2={yBase}
        style={{ stroke: 'var(--qa-chart-grid)' }}
        strokeWidth="1"
      />

      {/* Micro status strip */}
      <g transform="translate(16, 48)">
        <circle cx="4" cy="0" r="3" style={{ fill: 'var(--qa-chart-peak)' }} />
        <text x="11" y="3" fontSize="8.5" fontWeight="700" style={{ fill: 'var(--qa-chart-label)' }}>
          {`Stored ${formatBytes(storedBytes)}`}
        </text>
        {pendingCount > 0 ? (
          <text x="118" y="3" fontSize="8.5" fontWeight="700" style={{ fill: 'var(--qa-chart-peak-text)' }}>
            {`· ${pendingCount} pending`}
          </text>
        ) : growthBytes > 0 ? (
          <text x="118" y="3" fontSize="8.5" fontWeight="700" style={{ fill: 'var(--qa-chart-peak-text)' }}>
            {`· +${formatBytes(growthBytes)}`}
          </text>
        ) : null}
      </g>

      {/* Vertical stem guides */}
      {pts.map((pt, i) => (
        <line
          key={`sg-${i}`}
          x1={pt.x}
          x2={pt.x}
          y1={pt.y}
          y2={yBase}
          style={{ stroke: 'var(--qa-chart-grid)' }}
          strokeWidth="1"
          strokeDasharray="2 3"
        />
      ))}

      {/* Growth area & curve */}
      <path d={areaPath} fill="url(#qa-grad-sync-area)" />
      <path
        d={linePath}
        fill="none"
        style={{ stroke: 'var(--qa-chart-1)' }}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Data nodes */}
      {pts.map((pt, i) => {
        const isLast = i === pts.length - 1;
        return (
          <circle
            key={`sn-${i}`}
            cx={pt.x}
            cy={pt.y}
            r={isLast ? 4 : 2.5}
            style={
              isLast
                ? { fill: 'var(--qa-chart-peak)', stroke: 'var(--qa-chart-node-bg)' }
                : { fill: 'var(--qa-chart-node-bg)', stroke: 'var(--qa-chart-1)' }
            }
            strokeWidth={isLast ? '1.8' : '1.5'}
          />
        );
      })}

      {/* Start & latest size labels */}
      {hasAny && firstPt && (
        <text
          x={Math.max(24, firstPt.x)}
          y={Math.max(60, firstPt.y - 7)}
          textAnchor="start"
          fontSize="8.2"
          fontWeight="600"
          style={{ fill: 'var(--qa-chart-label)' }}
        >
          {formatBytes(firstPt.val)}
        </text>
      )}
      {hasAny && lastPt && pts.length > 1 && (
        <text
          x={Math.min(298, lastPt.x)}
          y={Math.max(60, lastPt.y - 8)}
          textAnchor="end"
          fontSize="8.8"
          fontWeight="800"
          style={{ fill: 'var(--qa-chart-peak-text)' }}
        >
          {formatBytes(lastPt.val)}
        </text>
      )}

      {/* Month labels */}
      {pts.map((pt, i) => (
        <text
          key={`sl-${i}`}
          x={pt.x}
          y="168"
          textAnchor="middle"
          fontSize="9"
          fontWeight={i === pts.length - 1 ? '800' : '600'}
          style={{ fill: 'var(--qa-chart-label)' }}
        >
          {pt.label}
        </text>
      ))}
    </svg>
  );
}
