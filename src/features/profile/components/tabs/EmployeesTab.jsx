import { Add01Icon, LockPasswordIcon, Mail01Icon, UserIcon, UserMultipleIcon } from '@hugeicons/core-free-icons';
import { Button, Card, Field, Label, Select, SlideOverModal } from '../../../../components/ui';
import { EmptyState } from '../../../../components/shared/EmptyState';
import { FullPageLoader } from '../../../../components/shared/Loaders';

const initials = (name) =>
  name
    ? name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : '?';

/**
 * Pure JSX Admin Employees quick-management tab & modal for Profile.
 */
export default function EmployeesTab({
  employees = [],
  loading,
  onToggleEmployee,
  showAddEmp,
  onOpenAddEmp,
  onCloseAddEmp,
  empForm,
  onChangeEmpForm,
  savingEmp,
  onSubmitAddEmp,
}) {
  return (
    <>
      <Card
        title="Manage Employees"
        subtitle={`${employees.length} team member${employees.length !== 1 ? 's' : ''}`}
        icon={UserMultipleIcon}
        noPadding
        headContent={
          <Button type="button" variant="primary" size="xs" icon={Add01Icon} onClick={onOpenAddEmp}>
            Add Employee
          </Button>
        }
      >
        {loading ? (
          <div className="py-10">
            <FullPageLoader label="Loading team members..." />
          </div>
        ) : employees.length === 0 ? (
          <EmptyState
            icon={UserMultipleIcon}
            title="No employees found"
            description="Create a staff login account to get started."
            actionLabel="Add Employee"
            onAction={onOpenAddEmp}
          />
        ) : (
          <div className="divide-y divide-s-subtle">
            {employees.map((emp) => {
              const active = emp.isActive !== false;
              return (
                <div
                  key={emp._id}
                  className="flex flex-wrap items-center justify-between px-6 max-md:px-4 py-4 gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center justify-center size-10 rounded-2xl bg-primary-01/12 border border-primary-01/25 text-primary-01 font-bold text-caption shrink-0">
                      {initials(emp.name || emp.email)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sub-title-2 font-bold text-t-primary truncate">
                        {emp.name || '—'}
                      </p>
                      <p className="text-caption text-t-secondary truncate">{emp.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Label variant={emp.role === 'admin' ? 'blue' : 'gray'}>{emp.role}</Label>
                    <Button
                      type="button"
                      size="xs"
                      variant={active ? 'danger' : 'success'}
                      onClick={() => onToggleEmployee(emp)}
                    >
                      {active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <SlideOverModal
        open={showAddEmp}
        onClose={savingEmp ? undefined : onCloseAddEmp}
        title="Add New Employee"
        subtitle="Create a staff account"
        icon={Add01Icon}
        width="w-full sm:max-w-md"
        footer={
          <>
            <Button type="button" variant="stroke" onClick={onCloseAddEmp} disabled={savingEmp}>
              Cancel
            </Button>
            <Button type="submit" form="profile-add-employee-form" variant="primary" loading={savingEmp}>
              {savingEmp ? 'Adding...' : 'Add Employee'}
            </Button>
          </>
        }
      >
        <form id="profile-add-employee-form" onSubmit={onSubmitAddEmp} className="space-y-4">
          <Field
            label="Full Name"
            required
            icon={UserIcon}
            value={empForm.name}
            onChange={(e) => onChangeEmpForm((p) => ({ ...p, name: e.target.value }))}
            disabled={savingEmp}
          />
          <Field
            label="Email"
            required
            type="email"
            icon={Mail01Icon}
            value={empForm.email}
            onChange={(e) => onChangeEmpForm((p) => ({ ...p, email: e.target.value }))}
            disabled={savingEmp}
          />
          <Field
            label="Password"
            required
            type="password"
            icon={LockPasswordIcon}
            value={empForm.password}
            onChange={(e) => onChangeEmpForm((p) => ({ ...p, password: e.target.value }))}
            disabled={savingEmp}
          />
          <Select
            label="Role"
            value={empForm.role}
            onChange={(val) => onChangeEmpForm((p) => ({ ...p, role: val }))}
            options={[
              { value: 'employee', label: 'Employee' },
              { value: 'admin', label: 'Admin' },
            ]}
            disabled={savingEmp}
          />
        </form>
      </SlideOverModal>
    </>
  );
}
