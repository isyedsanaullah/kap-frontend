// src/components/employees/AddEmployeeModal.jsx
import { useState } from 'react';
import { Add01Icon, Call02Icon, LockPasswordIcon, Mail01Icon, UserIcon } from '@hugeicons/core-free-icons';
import { Button, Field, Select, SlideOverModal } from '../ui';

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  role: 'employee',
};

const AddEmployeeModal = ({ isOpen, onClose, onSubmit, loading }) => {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSubmit({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
      role: formData.role,
    });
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
      title="Add New Employee"
      subtitle="Create staff credentials and assign role permissions"
      icon={Add01Icon}
      width="w-full sm:max-w-md"
      footer={
        <>
          <Button type="button" variant="stroke" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="add-employee-modal-form" variant="primary" loading={loading}>
            {loading ? 'Adding...' : 'Add Employee'}
          </Button>
        </>
      }
    >
      <form id="add-employee-modal-form" onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Full Name"
          required
          name="name"
          icon={UserIcon}
          value={formData.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="Enter full name"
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
          placeholder="Enter email address"
          disabled={loading}
        />

        <Field
          label="Phone Number"
          type="tel"
          name="phone"
          icon={Call02Icon}
          value={formData.phone}
          onChange={handleChange}
          placeholder="Enter phone number"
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

        <Field
          label="Password"
          required
          type="password"
          name="password"
          icon={LockPasswordIcon}
          value={formData.password}
          onChange={handleChange}
          error={errors.password}
          placeholder="At least 6 characters"
          disabled={loading}
        />

        <Field
          label="Confirm Password"
          required
          type="password"
          name="confirmPassword"
          icon={LockPasswordIcon}
          value={formData.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          placeholder="Re-enter password"
          disabled={loading}
        />
      </form>
    </SlideOverModal>
  );
};

export default AddEmployeeModal;
