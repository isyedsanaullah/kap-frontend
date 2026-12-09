// src/components/employees/EmployeeCard.jsx
import {
  Calendar03Icon,
  Call02Icon,
  CheckmarkCircle02Icon,
  Delete02Icon,
  Mail01Icon,
  PencilEdit02Icon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons';
import { Button, Card, Label } from '../ui';
import { HugeIcon } from '../icons/HugeIcon';

const EmployeeCard = ({ employee, onEdit, onToggleStatus, onDelete }) => {
  const getInitials = (name) => (name ? name.charAt(0).toUpperCase() : '?');

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const isActive = employee.status === 'active';

  return (
    <Card className="flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center justify-center size-12 rounded-2xl bg-primary-01/12 border border-primary-01/25 text-primary-01 font-bold text-lg shrink-0">
              {getInitials(employee.name)}
            </div>
            <div className="min-w-0">
              <h3 className="text-sub-title-1 font-bold text-t-primary truncate">{employee.name}</h3>
              <p className="text-caption text-t-secondary capitalize mt-0.5">
                {employee.role || 'Employee'}
              </p>
            </div>
          </div>
          <Label variant={isActive ? 'green' : 'red'}>{isActive ? 'Active' : 'Inactive'}</Label>
        </div>

        <div className="space-y-2.5 text-body-2 text-t-secondary">
          <div className="flex items-center gap-2.5 min-w-0">
            <HugeIcon icon={Mail01Icon} size={16} tone="muted" className="shrink-0" />
            <span className="truncate">{employee.email}</span>
          </div>
          {employee.phone && (
            <div className="flex items-center gap-2.5 min-w-0">
              <HugeIcon icon={Call02Icon} size={16} tone="muted" className="shrink-0" />
              <span className="truncate">{employee.phone}</span>
            </div>
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            <HugeIcon icon={Calendar03Icon} size={16} tone="muted" className="shrink-0" />
            <span>Joined {formatDate(employee.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-s-subtle">
        <Button type="button" variant="stroke" size="xs" icon={PencilEdit02Icon} onClick={() => onEdit(employee)}>
          Edit
        </Button>
        <Button
          type="button"
          variant={isActive ? 'stroke' : 'success'}
          size="xs"
          icon={isActive ? Cancel01Icon : CheckmarkCircle02Icon}
          onClick={() => onToggleStatus(employee)}
        >
          {isActive ? 'Deactivate' : 'Activate'}
        </Button>
        <Button type="button" variant="danger" size="xs" icon={Delete02Icon} onClick={() => onDelete(employee)}>
          Delete
        </Button>
      </div>
    </Card>
  );
};

export default EmployeeCard;
