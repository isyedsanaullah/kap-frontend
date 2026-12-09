import { RefreshIcon } from '@hugeicons/core-free-icons';
import { Button } from '../../../components/ui';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';

/**
 * Pure JSX dashboard top header & time-range picker.
 */
export default function DashboardRangePicker({ ranges, range, onChangeRange, onRefresh, refreshing = false }) {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
      <div>
        <h2 className="text-h4 max-md:text-h5 font-bold text-t-primary">Operations Overview</h2>
        <p className="text-body-2 text-t-secondary mt-0.5">
          Live revenue, stock health, customer receivables, and system activity
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <SegmentedControl
          items={ranges}
          value={range}
          onChange={onChangeRange}
          className="max-w-full"
        />
        <Button
          variant="stroke"
          size="sm"
          icon={RefreshIcon}
          loading={refreshing}
          onClick={onRefresh}
          aria-label="Refresh dashboard"
        >
          <span className="max-sm:hidden">Refresh</span>
        </Button>
      </div>
    </div>
  );
}
