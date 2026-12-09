import { Calendar03Icon, Clock01Icon } from '@hugeicons/core-free-icons';
import { Button, Card, Label, Select } from '../../../components/ui';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';
import { HugeIcon } from '../../../components/icons/HugeIcon';

/**
 * Pure JSX Date, Period, and Method Filter Panel for PaymentHistory.
 */
export default function PaymentFiltersCard({
  filterMode,
  onChangeMode,
  nMonths,
  customNInput,
  onChangeCustomN,
  onQuickN,
  onSubmitCustomN,
  selectedMonth,
  selectedYear,
  currentMonthIdx,
  currentYear,
  monthNames,
  yearOptions,
  onChangeMonthYear,
  paymentMethod,
  onChangeMethod,
  filterDescription,
}) {
  const isCurrentSelected = currentYear === selectedYear && currentMonthIdx === selectedMonth;
  const prevDate = new Date(currentYear, currentMonthIdx - 1, 1);
  const isPrevSelected =
    selectedYear === prevDate.getFullYear() && selectedMonth === prevDate.getMonth();

  return (
    <Card>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            value={filterMode}
            onChange={onChangeMode}
            items={[
              { id: 'lastN', label: 'Last N Months', icon: Clock01Icon },
              { id: 'specificMonth', label: 'Specific Month', icon: Calendar03Icon },
            ]}
          />
          <span className="text-caption text-t-tertiary">
            Calculated from today back to selected month
          </span>
        </div>
        {filterMode === 'lastN' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-caption font-semibold uppercase tracking-wider text-t-secondary">
                Quick Periods & Custom Duration
              </span>
              <span className="text-caption text-t-tertiary">
                Calculated from today back to selected month
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { n: 1, label: 'Last 1 Month' },
                { n: 2, label: 'Last 2 Months' },
                { n: 3, label: 'Last 3 Months' },
                { n: 6, label: 'Last 6 Months' },
                { n: 12, label: 'Last 12 Months (1 Year)' },
              ].map((preset) => (
                <Button
                  key={preset.n}
                  type="button"
                  size="xs"
                  variant={nMonths === preset.n ? 'primary' : 'stroke'}
                  onClick={() => onQuickN(preset.n)}
                >
                  {preset.label}
                </Button>
              ))}

              <form onSubmit={onSubmitCustomN} className="flex items-center gap-2 ml-auto">
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={customNInput}
                  onChange={(e) => onChangeCustomN(e.target.value)}
                  aria-label="Custom number of months"
                  className="w-20 h-9 px-2.5 text-center text-caption font-mono font-semibold rounded-full border border-s-stroke2 bg-b-surface2 text-t-primary outline-none focus:border-s-focus"
                />
                <span className="text-caption text-t-secondary font-medium">months</span>
                <Button type="submit" variant="stroke" size="xs">
                  Set
                </Button>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-caption font-semibold uppercase tracking-wider text-t-secondary">
                Select Calendar Month & Year
              </span>
              {isCurrentSelected && (
                <Label variant="yellow">Current month (in progress)</Label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <Select
                label="Calendar Month"
                value={String(selectedMonth)}
                onChange={(val) => onChangeMonthYear(selectedYear, parseInt(val, 10))}
                options={monthNames.map((name, idx) => ({
                  value: String(idx),
                  label: `${name}${currentYear === selectedYear && currentMonthIdx === idx ? ' • Current' : ''}`,
                }))}
              />

              <Select
                label="Year"
                value={String(selectedYear)}
                onChange={(val) => onChangeMonthYear(parseInt(val, 10), selectedMonth)}
                options={yearOptions.map((y) => ({ value: String(y), label: String(y) }))}
              />

              <Button
                type="button"
                variant={isCurrentSelected ? 'primary' : 'stroke'}
                size="sm"
                onClick={() => onChangeMonthYear(currentYear, currentMonthIdx)}
              >
                This Month ({monthNames[currentMonthIdx]})
              </Button>

              <Button
                type="button"
                variant={isPrevSelected ? 'primary' : 'stroke'}
                size="sm"
                onClick={() => onChangeMonthYear(prevDate.getFullYear(), prevDate.getMonth())}
              >
                Last Month ({monthNames[(currentMonthIdx + 11) % 12]})
              </Button>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-s-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-caption font-semibold text-t-secondary">Method:</span>
            <SegmentedControl
              value={paymentMethod}
              onChange={onChangeMethod}
              items={[
                { id: '', label: 'All Methods' },
                { id: 'Cash', label: 'Cash Only' },
                { id: 'Online', label: 'Online Only' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-2xl bg-b-surface1 border border-s-subtle text-caption">
            <HugeIcon icon={Calendar03Icon} size={15} tone="brand" />
            <span className="font-semibold text-t-primary">Active:</span>
            <span className="text-t-secondary truncate max-w-xs sm:max-w-md">{filterDescription}</span>
            {paymentMethod && <Label variant="blue">{paymentMethod}</Label>}
          </div>
        </div>
      </div>
    </Card>
  );
}
