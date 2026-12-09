// src/pages/Profile.jsx
import { useCallback, useEffect, useState } from 'react';
import { Building03Icon, LockPasswordIcon, UserIcon, UserMultipleIcon } from '@hugeicons/core-free-icons';
import { useAuth } from '../context/AuthContext';
import service from '../api/service';
import ContentArea, { PageHeader } from '../components/layout/ContentArea';
import { Card, Label } from '../components/ui';
import { ResponsiveTabs } from '../components/shared/ResponsiveTabs';
import { useToast } from '../components/shared/toastContext';
import ProfileDetailsTab from '../features/profile/components/tabs/ProfileDetailsTab';
import SecurityTab from '../features/profile/components/tabs/SecurityTab';
import EmployeesTab from '../features/profile/components/tabs/EmployeesTab';
import CompanyTab from '../features/profile/components/tabs/CompanyTab';

const TABS = [
  { id: 'My Profile', label: 'My Profile', icon: UserIcon },
  { id: 'Security', label: 'Security', icon: LockPasswordIcon },
  { id: 'Employees', label: 'Employees', icon: UserMultipleIcon },
  { id: 'Company', label: 'Company', icon: Building03Icon },
];

const initials = (name) =>
  name
    ? name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : '?';

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState('My Profile');

  /* Profile state */
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [companyForm, setCompanyForm] = useState({ shopName: '', address: '', phone: '', email: '' });
  const [logoFile, setLogoFile] = useState(null);
  const [logoUrl, setLogoUrl] = useState('');

  /* Employee state */
  const [employees, setEmployees] = useState([]);
  const [loadingEmp, setLoadingEmp] = useState(false);
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [empForm, setEmpForm] = useState({ name: '', email: '', password: '', role: 'employee' });
  const [savingEmp, setSavingEmp] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      setProfileForm({ name: user.name || '', email: user.email || '' });
    }, 0);
    return () => clearTimeout(timer);
  }, [user]);

  const loadEmployees = useCallback(async () => {
    try {
      setLoadingEmp(true);
      const res = await service.getEmployees();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setEmployees(list);
    } catch {
      setEmployees([]);
    } finally {
      setLoadingEmp(false);
    }
  }, []);

  const loadCompany = useCallback(async () => {
    try {
      const res = await service.getCompany?.();
      if (res) {
        setCompanyForm({
          shopName: res.shopName || '',
          address: res.address || '',
          phone: res.phone || '',
          email: res.email || '',
        });
        setLogoUrl(res.logo || '');
      }
    } catch {
      // company endpoint optional
    }
  }, []);

  useEffect(() => {
    if (tab === 'Employees') loadEmployees();
    if (tab === 'Company') loadCompany();
  }, [tab, loadEmployees, loadCompany]);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await service.updateProfile?.(profileForm);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    try {
      setSaving(true);
      await service.changePassword?.(pwForm);
      toast.success('Password changed successfully!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const saveCompany = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const fd = new FormData();
      fd.append('shopName', companyForm.shopName);
      fd.append('phone', companyForm.phone);
      fd.append('email', companyForm.email);
      fd.append('address', companyForm.address);
      if (logoFile) fd.append('logo', logoFile);
      await service.updateCompany?.(fd);
      toast.success('Company details updated!');
      window.dispatchEvent(new Event('company-updated'));
      setLogoFile(null);
      await loadCompany();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const addEmployee = async (e) => {
    e.preventDefault();
    try {
      setSavingEmp(true);
      await service.createEmployee(empForm);
      setShowAddEmp(false);
      setEmpForm({ name: '', email: '', password: '', role: 'employee' });
      await loadEmployees();
      toast.success('Employee added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add employee');
    } finally {
      setSavingEmp(false);
    }
  };

  const toggleEmployee = async (emp) => {
    try {
      await service.updateEmployee(emp._id, { isActive: !emp.isActive });
      await loadEmployees();
      toast.success(`Employee ${emp.isActive ? 'deactivated' : 'activated'}`);
    } catch {
      toast.error('Failed to update employee');
    }
  };

  const visibleTabs = TABS.filter((t) => user?.role === 'admin' || t.id !== 'Employees');

  return (
    <ContentArea maxWidthClass="max-w-5xl mx-auto">
      <PageHeader title="Profile & Workspace" subtitle="Manage your credentials, security, team, and company details" />

      {/* Identity Banner */}
      <Card noPadding className="overflow-hidden">
        <div className="bg-gradient-to-r from-[#0B4D94] to-[#083B74] px-6 py-6 max-md:px-4 max-md:py-5 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex items-center justify-center size-16 rounded-3xl bg-white/15 border border-white/25 text-xl font-bold shrink-0">
                {initials(user?.name || '')}
              </div>
              <div className="min-w-0">
                <h2 className="text-h5 font-bold text-white truncate">{user?.name || 'User'}</h2>
                <p className="text-caption text-white/80 truncate mt-0.5">{user?.email}</p>
              </div>
            </div>
            <Label variant="blue">{user?.role || 'user'}</Label>
          </div>
        </div>
      </Card>

      <ResponsiveTabs items={visibleTabs} value={tab} onChange={setTab} />

      {tab === 'My Profile' && (
        <ProfileDetailsTab form={profileForm} onChange={setProfileForm} saving={saving} onSubmit={saveProfile} />
      )}

      {tab === 'Security' && (
        <SecurityTab pwForm={pwForm} onChangePw={setPwForm} saving={saving} onSubmit={changePassword} />
      )}

      {tab === 'Employees' && (
        <EmployeesTab
          employees={employees}
          loading={loadingEmp}
          onToggleEmployee={toggleEmployee}
          showAddEmp={showAddEmp}
          onOpenAddEmp={() => setShowAddEmp(true)}
          onCloseAddEmp={() => setShowAddEmp(false)}
          empForm={empForm}
          onChangeEmpForm={setEmpForm}
          savingEmp={savingEmp}
          onSubmitAddEmp={addEmployee}
        />
      )}

      {tab === 'Company' && (
        <CompanyTab
          form={companyForm}
          onChange={setCompanyForm}
          logoFile={logoFile}
          logoUrl={logoUrl}
          onSelectLogo={setLogoFile}
          saving={saving}
          onSubmit={saveCompany}
        />
      )}
    </ContentArea>
  );
}
