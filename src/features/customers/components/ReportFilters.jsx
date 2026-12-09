import { ViewIcon } from '@hugeicons/core-free-icons';
import { Button, Field } from '../../../components/ui';

/**
 * Pure JSX period filter selector + conditional inputs + Preview CTA for CustomerReportModal.
 */
export default function ReportFilters({
  filters,
  filter,
  onSelectFilter,
  lastN,
  onChangeLastN,
  startDate,
  onChangeStartDate,
  endDate,
  onChangeEndDate,
  loading,
  onPreview,
}) {
  const customIncomplete = filter === 'custom' && (!startDate || !endDate);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-caption font-semibold text-t-tertiary uppercase tracking-wider mb-3">
          Select Period
        </p>
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => {
            const active = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectFilter(item.key)}
                className={`px-3.5 py-1.5 rounded-full text-caption font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-01 text-white shadow-widget'
                    : 'bg-b-surface1 text-t-secondary border border-s-subtle hover:text-t-primary hover:border-s-highlight'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {filter === 'lastN' && (
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-b-surface1 border border-s-subtle">
          <label htmlFor="report-last-n" className="text-body-2 font-medium text-t-secondary whitespace-nowrap">
            Show last
          </label>
          <input
            id="report-last-n"
            type="number"
            min="1"
            max="500"
            value={lastN}
            onChange={(e) => onChangeLastN(e.target.value)}
            className="w-24 h-10 px-3 text-body-2 rounded-xl border border-s-subtle bg-b-surface2 text-t-primary focus:outline-none focus:border-primary-01"
          />
          <span className="text-body-2 font-medium text-t-secondary">sales</span>
        </div>
      )}

      {filter === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-b-surface1 border border-s-subtle">
          <Field
            label="From"
            type="date"
            value={startDate}
            onChange={(e) => onChangeStartDate(e.target.value)}
          />
          <Field
            label="To"
            type="date"
            value={endDate}
            onChange={(e) => onChangeEndDate(e.target.value)}
          />
        </div>
      )}

      <Button
        variant="stroke"
        fullWidth
        icon={ViewIcon}
        loading={loading}
        disabled={loading || customIncomplete}
        onClick={onPreview}
      >
        {loading ? 'Loading preview...' : 'Preview Summary'}
      </Button>
    </div>
  );
}
