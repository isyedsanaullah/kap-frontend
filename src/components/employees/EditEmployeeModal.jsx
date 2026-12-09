// src/components/employees/EditEmployeeModal.jsx
import { useEffect, useState } from 'react';
import { Call02Icon, Mail01Icon, PencilEdit02Icon, UserIcon } from '@hugeicons/core-free-icons';
import { Button, Field, Select, SlideOverModal } from '../ui';

const EditEmployeeModal = ({ isOpen, onClose, onSubmit, employee, loading }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'employee',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!employee) return;
    const timer = setTimeout(() => {
      setFormData({
        name: employee.name || '',
        email: employee.email || '',
        phone: employee.phone || '',
        role: employee.role || 'employee',
      });
      setErrors({});
    }, 0);
    return () => clearTimeout(timer);
  }, [employee]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) onSubmit(formData);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  return (
    <SlideOverModal
      open={isOpen}
      onClose={loading ? undefined : onClose}
      title="Edit Employee"
      subtitle={employee?.name}
      icon={PencilEdit02Icon}
      width="w-full sm:max-w-md"
      footer={
        <>
          <Button type="button" variant="stroke" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="edit-employee-modal-form" variant="primary" loading={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </>
      }
    >
      <form id="edit-employee-modal-form" onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Full Name"
          required
          name="name"
          icon={UserIcon}
          value={formData.name}
          onChange={handleChange}
          error={errors.name}
          disabled={loading}
        />

        <Field
          label="Email"
          required
          type="email"
          name="email"
          icon={Mail01Icon}
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          disabled={loading}
        />

        <Field
          label="Phone Number"
          type="tel"
          name="phone"
          icon={Call02Icon}
          value={formData.phone}
          onChange={handleChange}
          disabled={loading}
        />

        <Select
          label="Role"
          value={formData.role}
          onChange={(val) => setFormData((prev) => ({ ...prev, role: val }))}
          options={[
            { value: 'employee', label: 'Employee' },
            { value: 'admin', label: 'Admin' },
          ]}
          disabled={loading}
        />
      </form>
    </SlideOverModal>
  );
};

export default EditEmployeeModal;
