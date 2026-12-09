// src/components/employees/DeleteConfirmModal.jsx
import { ConfirmModal } from '../ui';

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, employee, loading }) => (
  <ConfirmModal
    open={isOpen}
    onClose={onClose}
    onConfirm={onConfirm}
    title="Delete Employee"
    subtitle={employee?.email}
    message={`Are you sure you want to delete "${employee?.name || 'this employee'}"? This action cannot be undone.`}
    confirmLabel="Delete"
    variant="danger"
    loading={loading}
  />
);

export default DeleteConfirmModal;
