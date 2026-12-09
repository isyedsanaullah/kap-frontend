/**
 * Shimmer Skeleton Primitives
 */
export function SkeletonLine({ className = 'h-4 w-full' }) {
  return <div className={`skeleton ${className}`.trim()} />;
}

export function SkeletonCard() {
  return (
    <div className="card p-6 max-md:p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="skeleton h-5 w-36" />
        <div className="skeleton h-8 w-20 rounded-full" />
      </div>
      <div className="skeleton h-9 w-28" />
      <div className="skeleton h-2 w-full rounded-full" />
    </div>
  );
}

export function SkeletonTable({ rows = 4 }) {
  return (
    <div className="card p-6 max-md:p-4 space-y-3">
      <div className="skeleton h-6 w-48 mb-4" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-2">
          <div className="skeleton size-10 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-1/3" />
            <div className="skeleton h-3 w-1/4" />
          </div>
          <div className="skeleton h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}
