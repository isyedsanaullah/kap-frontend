import { RefreshIcon } from '@hugeicons/core-free-icons';
import { Button } from '../../../components/ui';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';

/**
 * Pure JSX dashboard time-range picker bar.
 */
export default function DashboardRangePicker({ ranges, range, onChangeRange, onRefresh, refreshing = false }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2.5">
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
  );
}
