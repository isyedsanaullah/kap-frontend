import { UserIcon } from '@hugeicons/core-free-icons';
import { Button, Card, Label } from '../../../components/ui';
import { SearchBar } from '../../../components/shared/SearchBar';

/**
 * Pure JSX customer picker / selected banner for SaleEdit.
 */
export default function SaleCustomerCard({
  selectedCustomer,
  customerSearch,
  filteredCustomers = [],
  onChangeSearch,
  onSelectCustomer,
  onClearCustomer,
}) {
  return (
    <Card title="Select Customer" subtitle="Choose account or cash buyer for this invoice" icon={UserIcon}>
      {selectedCustomer ? (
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
    </Card>
  );
}
