// src/pages/Profile.jsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building03Icon,
  Camera01Icon,
  CropIcon,
  Delete02Icon,
  LockPasswordIcon,
  UserIcon,
  UserMultipleIcon,
} from '@hugeicons/core-free-icons';
import { useAuth } from '../context/AuthContext';
import service from '../api/service';
import { getMeta, setMeta } from '../db/localDB';
import { cacheCompanySnapshot } from '../utils/offlineMedia';
import ContentArea from '../components/layout/ContentArea';
import { usePageHeader } from '../context/headerContext';
import { Button, CenteredModal, ConfirmModal } from '../components/ui';
import { ResponsiveTabs } from '../components/shared/ResponsiveTabs';
import { FullPageLoader } from '../components/shared/Loaders';
import { useToast } from '../components/shared/toastContext';
import AvatarCropModal from '../features/profile/components/AvatarCropModal';
import ProfileHeroCard from '../features/profile/components/ProfileHeroCard';
import ProfileOverviewSection from '../features/profile/components/ProfileOverviewSection';
import SecurityTab from '../features/profile/components/tabs/SecurityTab';
import EmployeesTab from '../features/profile/components/tabs/EmployeesTab';
import CompanyTab from '../features/profile/components/tabs/CompanyTab';

const TABS = [
  { id: 'Overview', label: 'Overview', icon: UserIcon },
  { id: 'Security', label: 'Security', icon: LockPasswordIcon },
  { id: 'Company', label: 'Company', icon: Building03Icon },
  { id: 'Employees', label: 'Employees', icon: UserMultipleIcon },
];

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);

  const [tab, setTab] = useState('Overview');
  const [profileUser, setProfileUser] = useState(user || null);
  const [company, setCompany] = useState(null);
  const [loadingPage, setLoadingPage] = useState(true);

  /* Forms state */
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [companyForm, setCompanyForm] = useState({
    shopName: '',
    shortcut: '',
    ownerName: '',
    address: '',
    phone: '',
    email: '',
    businessDescription: '',
    saleCustomerMode: 'fixed',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoUrl, setLogoUrl] = useState('');

  /* Avatar management states */
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState('');
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [viewPhotoOpen, setViewPhotoOpen] = useState(false);
  const [confirmDeletePic, setConfirmDeletePic] = useState(false);

  /* Employees state */
  const [employees, setEmployees] = useState([]);
  const [loadingEmp, setLoadingEmp] = useState(false);
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [empForm, setEmpForm] = useState({ name: '', email: '', password: '', role: 'employee' });
  const [savingEmp, setSavingEmp] = useState(false);
  const [saving, setSaving] = useState(false);

  const isAdmin = (profileUser?.role || user?.role) === 'admin';
  const avatarUrl =
    (!navigator.onLine
      ? company?.ownerImageDataUrl || company?.ownerImage
      : company?.ownerImage || company?.ownerImageDataUrl) || '';

  const revokeObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => () => revokeObjectUrl(), [revokeObjectUrl]);

  const applyCompanyState = useCallback((res) => {
    if (!res) return;
    setCompany(res);
    setCompanyForm({
      shopName: res.shopName || '',
      shortcut: res.shortcut || '',
      ownerName: res.ownerName || '',
      address: res.address || '',
      phone: res.phone || '',
      email: res.email || '',
      businessDescription: res.businessDescription || '',
      saleCustomerMode: res.settings?.saleCustomerMode || 'fixed',
    });
    setLogoUrl(res.logo || res.logoDataUrl || '');
  }, []);

  const loadAll = useCallback(async () => {
    setLoadingPage(true);
    try {
      const [cachedComp, cachedProf] = await Promise.all([
        getMeta('company_profile').catch(() => null),
        getMeta('user_profile').catch(() => null),
      ]);
      if (cachedComp) applyCompanyState(cachedComp);
      if (cachedProf) {
        setProfileUser(cachedProf);
        setProfileForm({ name: cachedProf.name || '', email: cachedProf.email || '' });
      }
      if (!navigator.onLine) return;

      const [profRes, compRes] = await Promise.allSettled([
        service.getProfile?.(),
        service.getCompany?.(),
      ]);

      if (profRes.status === 'fulfilled' && profRes.value) {
        const u = profRes.value;
        setProfileUser(u);
        setProfileForm({ name: u.name || '', email: u.email || '' });
        setMeta('user_profile', u).catch(() => {});
      }
      if (compRes.status === 'fulfilled' && compRes.value) {
        const enriched = await cacheCompanySnapshot(compRes.value, cachedComp);
        applyCompanyState(enriched || compRes.value);
      }
    } finally {
      setLoadingPage(false);
    }
  }, [applyCompanyState]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  useEffect(() => {
    if (tab === 'Employees') loadEmployees();
  }, [tab, loadEmployees]);

  const triggerFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChosen = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Image must be 8 MB or smaller.');
      return;
    }
    revokeObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setCropSrc(url);
    setCropOpen(true);
  };

  const handleOpenCropExisting = () => {
    if (!avatarUrl) return;
    revokeObjectUrl();
    setCropSrc(avatarUrl);
    setCropOpen(true);
  };

  const handleCloseCrop = () => {
    setCropOpen(false);
    setCropSrc('');
    revokeObjectUrl();
  };

  const handleConfirmCrop = async (croppedFile) => {
    try {
      setSavingAvatar(true);
      const fd = new FormData();
      fd.append('ownerImage', croppedFile);
      const updated = await service.updateCompany(fd);
      const existing = await getMeta('company_profile').catch(() => null);
      const enriched = await cacheCompanySnapshot(updated, existing);
      applyCompanyState(enriched || updated);
      window.dispatchEvent(new Event('company-updated'));
      handleCloseCrop();
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload profile picture');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleDeletePhoto = async () => {
    try {
      setSavingAvatar(true);
      const fd = new FormData();
      fd.append('removeOwnerImage', 'true');
      const updated = await service.updateCompany(fd);
      const existing = await getMeta('company_profile').catch(() => null);
      const enriched = await cacheCompanySnapshot(updated, existing);
      applyCompanyState(enriched || updated);
      window.dispatchEvent(new Event('company-updated'));
      setConfirmDeletePic(false);
      setViewPhotoOpen(false);
      toast.success('Profile picture removed.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete profile picture');
    } finally {
      setSavingAvatar(false);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updated = await service.updateProfile?.(profileForm);
      if (updated) {
        setProfileUser(updated);
        try {
          const cached = JSON.parse(localStorage.getItem('kap_user') || 'null');
          if (cached) {
            localStorage.setItem(
              'kap_user',
              JSON.stringify({ ...cached, name: updated.name, email: updated.email })
            );
          }
        } catch {
          // ignore storage errors
        }
      }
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
      fd.append('shortcut', companyForm.shortcut);
      fd.append('ownerName', companyForm.ownerName);
      fd.append('phone', companyForm.phone);
      fd.append('email', companyForm.email);
      fd.append('address', companyForm.address);
      fd.append('businessDescription', companyForm.businessDescription);
      fd.append('saleCustomerMode', companyForm.saleCustomerMode || 'fixed');
      if (logoFile) fd.append('logo', logoFile);
      const updated = await service.updateCompany?.(fd);
      const existing = await getMeta('company_profile').catch(() => null);
      const enriched = await cacheCompanySnapshot(updated, existing);
      applyCompanyState(enriched || updated);
      toast.success('Company details updated!');
      window.dispatchEvent(new Event('company-updated'));
      setLogoFile(null);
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

  usePageHeader({
    title: 'Profile',
    onRefresh: loadAll,
    refreshing: loadingPage,
    primaryAction: isAdmin
      ? {
          label: avatarUrl ? 'Change Photo' : 'Set Photo',
          shortLabel: 'Photo',
          icon: Camera01Icon,
          onClick: triggerFilePicker,
        }
      : null,
  });

  const visibleTabs = TABS.filter((t) => isAdmin || (t.id !== 'Employees' && t.id !== 'Company'));
  const displayUser = profileUser || user;

  if (loadingPage && !company && !profileUser) {
    return (
      <ContentArea>
        <FullPageLoader label="Loading profile..." />
      </ContentArea>
    );
  }

  return (
    <ContentArea>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChosen}
        className="hidden"
        aria-label="Choose profile picture file"
      />

      {/* Full-View Identity Hero + Photo Controls */}
      <ProfileHeroCard
        user={displayUser}
        company={company}
        avatarUrl={avatarUrl}
        isAdmin={isAdmin}
        savingAvatar={savingAvatar}
        onUploadClick={triggerFilePicker}
        onCropClick={handleOpenCropExisting}
        onViewPhotoClick={() => setViewPhotoOpen(true)}
        onDeletePhotoClick={() => setConfirmDeletePic(true)}
      />

      <ResponsiveTabs items={visibleTabs} value={tab} onChange={setTab} />

      {tab === 'Overview' && (
        <ProfileOverviewSection
          user={displayUser}
          company={company}
          avatarUrl={avatarUrl}
          isAdmin={isAdmin}
          profileForm={profileForm}
          onChangeProfileForm={setProfileForm}
          savingProfile={saving}
          savingAvatar={savingAvatar}
          onSaveProfile={saveProfile}
          onUploadPhoto={triggerFilePicker}
          onCropPhoto={handleOpenCropExisting}
          onDeletePhoto={() => setConfirmDeletePic(true)}
          onViewPhoto={() => setViewPhotoOpen(true)}
          onSwitchTab={setTab}
          onOpenSettings={() => navigate('/settings')}
        />
      )}

      {tab === 'Security' && (
        <SecurityTab pwForm={pwForm} onChangePw={setPwForm} saving={saving} onSubmit={changePassword} />
      )}

      {tab === 'Company' && isAdmin && (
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

      {tab === 'Employees' && isAdmin && (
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

      {/* Interactive Crop Modal */}
      <AvatarCropModal
        open={cropOpen}
        imageSrc={cropSrc}
        onClose={handleCloseCrop}
        onConfirm={handleConfirmCrop}
        saving={savingAvatar}
      />

      {/* Full-Resolution Photo Lightbox */}
      <CenteredModal
        open={viewPhotoOpen && Boolean(avatarUrl)}
        onClose={() => setViewPhotoOpen(false)}
        title={displayUser?.name || company?.ownerName || 'Profile Picture'}
        subtitle="Full resolution portrait"
        maxWidth="max-w-lg"
        footer={
          isAdmin ? (
            <>
              <Button variant="stroke" size="sm" icon={CropIcon} onClick={() => {
                setViewPhotoOpen(false);
                handleOpenCropExisting();
              }}>
                Crop Photo
              </Button>
              <Button variant="primary" size="sm" icon={Camera01Icon} onClick={() => {
                setViewPhotoOpen(false);
                triggerFilePicker();
              }}>
                Change Photo
              </Button>
              <Button variant="danger" size="sm" icon={Delete02Icon} onClick={() => {
                setViewPhotoOpen(false);
                setConfirmDeletePic(true);
              }}>
                Delete
              </Button>
            </>
          ) : (
            <Button variant="stroke" onClick={() => setViewPhotoOpen(false)}>
              Close
            </Button>
          )
        }
      >
        <div className="flex items-center justify-center rounded-3xl overflow-hidden bg-b-surface1 border border-s-subtle">
          <img
            src={avatarUrl}
            alt="Full profile picture"
            className="max-h-[60dvh] w-full object-contain"
          />
        </div>
      </CenteredModal>

      {/* Delete Profile Picture Confirmation */}
      <ConfirmModal
        open={confirmDeletePic}
        onClose={() => setConfirmDeletePic(false)}
        onConfirm={handleDeletePhoto}
        title="Delete Profile Picture?"
        subtitle={displayUser?.name || company?.ownerName}
        message="This will remove the profile photo from your header, mobile bar, profile page, and public company page."
        confirmLabel="Delete Picture"
        variant="danger"
        loading={savingAvatar}
      />
    </ContentArea>
  );
}
