// src/components/dashboard/DashboardSkeleton.jsx
import ContentArea from '../layout/ContentArea';
import { Card, SkeletonCard, SkeletonLine, SkeletonTable } from '../ui';

const DashboardSkeleton = () => {
  return (
    <ContentArea maxWidthClass="max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <SkeletonLine width="w-48" height="h-7" />
          <SkeletonLine width="w-64" height="h-4" />
        </div>
        <SkeletonLine width="w-80 max-w-full" height="h-11 rounded-full" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-4">
          <SkeletonLine width="w-40" height="h-5" />
          <SkeletonLine width="w-full" height="h-48 rounded-2xl" />
        </Card>
        <Card className="space-y-4">
          <SkeletonLine width="w-44" height="h-5" />
          <div className="grid grid-cols-2 gap-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <SkeletonTable rows={4} />
        </Card>
      </div>

      <Card className="space-y-4">
        <SkeletonLine width="w-36" height="h-5" />
        <SkeletonTable rows={5} />
      </Card>
    </ContentArea>
  );
};

export default DashboardSkeleton;
