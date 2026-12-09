// src/pages/Employees.jsx
import { useEffect, useState } from 'react';
import { Add01Icon, RefreshIcon, UserMultipleIcon } from '@hugeicons/core-free-icons';
import EmployeeCard from '../components/employees/EmployeeCard.jsx';
import AddEmployeeModal from '../components/employees/AddEmployeeModal.jsx';
import EditEmployeeModal from '../components/employees/EditEmployeeModal.jsx';
import DeleteConfirmModal from '../components/employees/DeleteConfirmModal.jsx';
import service from '../api/service';
import ContentArea, { PageHeader } from '../components/layout/ContentArea';
import { Button, Card, Label, SkeletonCard } from '../components/ui';
import { AlertBox } from '../components/shared/AlertBox';
import { EmptyState } from '../components/shared/EmptyState';
import { useToast } from '../components/shared/toastContext';

const Employees = () => {
  const { toast } = useToast();
  const [employees, setEmployees] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchEmployees = async () => {
    try {
      setRefreshing(true);
      const response = await service.getEmployees();
      const list = Array.isArray(response) ? response : [];
      setEmployees(list);
    } catch (err) {
      console.error('Error fetching employees:', err);
      setError(err.response?.data?.message || 'Failed to fetch employees');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleAddEmployee = async (employeeData) => {
    try {
      setActionLoading(true);
      await service.createEmployee(employeeData);
      await fetchEmployees();
      setShowAddModal(false);
      toast.success('Employee account added.');
    } catch (err) {
      console.error('Error adding employee:', err);
      const msg = err.response?.data?.message || 'Failed to add employee';
      setError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateEmployee = async (employeeData) => {
    try {
      setActionLoading(true);
      await service.updateEmployee(selectedEmployee._id, employeeData);
      await fetchEmployees();
      setShowEditModal(false);
      setSelectedEmployee(null);
      toast.success('Employee updated.');
    } catch (err) {
      console.error('Error updating employee:', err);
      const msg = err.response?.data?.message || 'Failed to update employee';
      setError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (employee) => {
    try {
      setActionLoading(true);
      await service.toggleEmployeeStatus(employee._id);
      await fetchEmployees();
      toast.success(`Updated status for ${employee.name}.`);
    } catch (err) {
      console.error('Error toggling status:', err);
      const msg = err.response?.data?.message || 'Failed to toggle employee status';
      setError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteEmployee = async () => {
    try {
      setActionLoading(true);
      await service.deleteEmployee(selectedEmployee._id);
      await fetchEmployees();
      setShowDeleteModal(false);
      setSelectedEmployee(null);
      toast.success('Employee deleted.');
    } catch (err) {
      console.error('Error deleting employee:', err);
      const msg = err.response?.data?.message || 'Failed to delete employee';
      setError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = (employee) => {
    setSelectedEmployee(employee);
    setShowEditModal(true);
  };

  const openDeleteModal = (employee) => {
    setSelectedEmployee(employee);
    setShowDeleteModal(true);
  };

  return (
    <ContentArea maxWidthClass="max-w-7xl mx-auto">
      <PageHeader
        title="Employee Management"
        subtitle="Manage your team members and their account access"
        actions={
          <>
            <Label variant="blue">{employees.length} team</Label>
            <Button
              type="button"
              variant="stroke"
              size="sm"
              icon={RefreshIcon}
              loading={refreshing}
              onClick={fetchEmployees}
            >
              Refresh
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Add01Icon}
              onClick={() => setShowAddModal(true)}
            >
              Add Employee
            </Button>
          </>
        }
      />

      {error && (
        <AlertBox
          variant="danger"
          title="Team Action Error"
          description={error}
          action={
            <Button size="xs" variant="stroke" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        />
      )}

      {refreshing && employees.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : employees.length === 0 ? (
        <Card>
          <EmptyState
            icon={UserMultipleIcon}
            title="No employees yet"
            description="Get started by adding your first team member."
            actionLabel="Add Employee"
            onAction={() => setShowAddModal(true)}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {employees.map((employee) => (
            <EmployeeCard
              key={employee._id}
              employee={employee}
              onEdit={openEditModal}
              onToggleStatus={handleToggleStatus}
              onDelete={openDeleteModal}
            />
          ))}
        </div>
      )}

      <AddEmployeeModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddEmployee}
        loading={actionLoading}
      />

      <EditEmployeeModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedEmployee(null);
        }}
        onSubmit={handleUpdateEmployee}
        employee={selectedEmployee}
        loading={actionLoading}
      />

      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedEmployee(null);
        }}
        onConfirm={handleDeleteEmployee}
        employee={selectedEmployee}
        loading={actionLoading}
      />
    </ContentArea>
  );
};

export default Employees;
