import { UserIcon } from '@hugeicons/core-free-icons';
import { Button, Card, Field, Label } from '../../../components/ui';
import { SearchBar } from '../../../components/shared/SearchBar';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';

/**
 * Pure JSX customer picker / walk-in input banner for SaleEdit.
 */
export default function SaleCustomerCard({
  saleCustomerMode = 'fixed',
  isWalkIn = false,
  isEdit = false,
  walkInName = '',
  onToggleWalkIn,
  onChangeWalkInName,
  selectedCustomer,
  customerSearch,
  filteredCustomers = [],
  onChangeSearch,
  onSelectCustomer,
  onClearCustomer,
}) {
  return (
    <Card
      title={isWalkIn ? 'Walk-in Customer' : 'Select Customer'}
      subtitle={
        isWalkIn
          ? 'Quick counter sale — no customer record saved, paid in full'
          : 'Choose account or cash buyer for this invoice'
      }
      icon={UserIcon}
    >
      <div className="space-y-4">
        {!isEdit && saleCustomerMode === 'both' && (
          <SegmentedControl
            value={isWalkIn ? 'walkin' : 'fixed'}
            onChange={(val) => onToggleWalkIn?.(val === 'walkin')}
            items={[
              { id: 'fixed', label: 'Fixed Customer' },
              { id: 'walkin', label: 'Walk-in Sale' },
            ]}
          />
        )}

        {isWalkIn ? (
          <div className="space-y-2">
            <Field
              label="Customer Name (Optional)"
              icon={UserIcon}
              value={walkInName}
              onChange={(e) => onChangeWalkInName?.(e.target.value)}
              placeholder="Walk-in Customer — leave blank for quick sale"
              helperText="Direct invoice generation with full on-the-spot payment. No customer record is created."
            />
          </div>
        ) : selectedCustomer ? (
          <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-primary-01/8 border border-primary-01/25">
            <div className="min-w-0">
              <p className="text-sub-title-1 font-bold text-t-primary truncate">{selectedCustomer.name}</p>
              <p className="text-caption text-t-secondary truncate mt-0.5">
                {[selectedCustomer.phone, selectedCustomer.companyName].filter(Boolean).join(' • ') || 'Registered Customer'}
              </p>
            </div>
            <Button type="button" variant="stroke" size="xs" onClick={onClearCustomer}>
              Change
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <SearchBar
              value={customerSearch}
              onChange={onChangeSearch}
              placeholder="Search by name, phone, company..."
            />

            <div className="max-h-56 overflow-y-auto custom-scroll rounded-2xl border border-s-subtle bg-b-surface1 divide-y divide-s-subtle">
              {filteredCustomers.length === 0 ? (
                <p className="text-body-2 text-t-tertiary px-4 py-6 text-center">No customers found.</p>
              ) : (
                filteredCustomers.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => onSelectCustomer(c)}
                    className="w-full text-left px-4 py-3 hover:bg-b-highlight/70 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sub-title-2 font-semibold text-t-primary truncate">{c.name}</p>
                      <p className="text-caption text-t-secondary truncate">
                        {[c.phone, c.companyName].filter(Boolean).join(' • ') || 'No contact info'}
                      </p>
                    </div>
                    {(c.dueRemainings || 0) > 0 && <Label variant="red">Due</Label>}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
