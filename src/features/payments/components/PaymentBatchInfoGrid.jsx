import { Link } from 'react-router-dom';
import {
  ArrowRight01Icon,
  Calendar03Icon,
  Call02Icon,
  CreditCardIcon,
  File02Icon,
  MoneyReceive01Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { Card, Label } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
const fmtTime = (d) =>
  d ? new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';

/**
 * Pure JSX 6-card payment batch metadata grid for PaymentDetail.
 */
export default function PaymentBatchInfoGrid({ batch, clearedSalesCount = 0 }) {
  const allocations = batch?.allocations || [];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card>
        <div className="flex items-center justify-between mb-2">
          <span className="text-caption font-semibold uppercase tracking-wider text-t-tertiary">
            Customer
          </span>
          {batch?.customer?._id && (
            <Link
              to={`/customers/${batch.customer._id}`}
              className="inline-flex items-center gap-1 text-caption font-semibold text-primary-01 hover:underline"
            >
              <span>View Profile</span>
              <HugeIcon icon={ArrowRight01Icon} size={13} tone="inherit" />
            </Link>
          )}
        </div>
        <p className="text-h6 font-bold text-t-primary truncate">
          {batch?.customer?.name || 'Walk-in Customer'}
        </p>
        <p className="text-body-2 text-t-secondary mt-1 flex items-center gap-1.5">
          <HugeIcon icon={Call02Icon} size={15} tone="muted" />
          <span>{batch?.customer?.phone || 'No phone number'}</span>
        </p>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-1">
          <span className="text-caption font-semibold uppercase tracking-wider text-t-tertiary">
            Amount Received
          </span>
          <HugeIcon icon={MoneyReceive01Icon} size={18} tone="success" />
        </div>
        <p className="text-h4 font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums mt-1">
          PKR {fmt(batch?.totalAmount)}
        </p>
        <p className="text-caption text-t-secondary mt-1">
          Applied across {allocations.length} sales ({clearedSalesCount} fully cleared)
        </p>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-2">
          <span className="text-caption font-semibold uppercase tracking-wider text-t-tertiary">
            Method
          </span>
          <HugeIcon icon={CreditCardIcon} size={18} tone="brand" />
        </div>
        <Label variant={batch?.paymentMethod === 'Cash' ? 'yellow' : 'blue'}>
          {batch?.paymentMethod || 'Cash'}
        </Label>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-1">
          <span className="text-caption font-semibold uppercase tracking-wider text-t-tertiary">
            Date & Time
          </span>
          <HugeIcon icon={Calendar03Icon} size={18} tone="muted" />
        </div>
        <p className="text-h6 font-bold text-t-primary mt-1">{fmtDate(batch?.date)}</p>
        <p className="text-caption text-t-secondary">{fmtTime(batch?.date)}</p>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-1">
          <span className="text-caption font-semibold uppercase tracking-wider text-t-tertiary">
            Received By
          </span>
          <HugeIcon icon={UserIcon} size={18} tone="muted" />
        </div>
        <p className="text-h6 font-bold text-t-primary mt-1 truncate">
          {batch?.receivedBy?.name || 'Administrator'}
        </p>
        <div className="mt-1.5">
          <Label variant="gray">{batch?.receivedBy?.role || 'Staff'}</Label>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-1">
          <span className="text-caption font-semibold uppercase tracking-wider text-t-tertiary">
            Note / Reference
          </span>
          <HugeIcon icon={File02Icon} size={18} tone="muted" />
        </div>
        <p className="text-body-2 font-medium text-t-primary mt-1 break-words">
          {batch?.note ? `"${batch.note}"` : '—'}
        </p>
        <p className="text-caption text-t-tertiary mt-1">
          Total Sales Fulfilled: <span className="font-semibold text-t-primary">{allocations.length}</span>
        </p>
      </Card>
    </div>
  );
}
