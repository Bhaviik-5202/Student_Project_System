import { useCallback, useEffect, useState, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../../../hooks/useAuth';
import authService from '../../../services/authService';
import { isAdminOrSuperAdmin } from '../../../config/roles';
import PageHeader from '../../common/PageHeader';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import toast from 'react-hot-toast';
import {
  Check,
  Loader2,
  User,
  Mail,
  Phone,
  Building2,
  GraduationCap,
  Hash,
  Save,
  Shield,
  Eye,
  EyeOff,
  Edit3,
  X,
  CalendarDays,
  FileText,
  Trash2,
} from 'lucide-react';

/**
 * Profile Component (Profile Settings)
 * Native mobile-app styled profile management page with frosted glass cards,
 * subtle architectural grid backdrop on mobile, and clean grouped form rows.
 * Account Actions section has been removed per request, and Security/Update Password
 * remains hidden for Admin & Super Admin accounts.
 */
const Profile = memo(() => {
  const navigate = useNavigate();
  const { user, updateProfile, changePassword, fetchProfile } = useAuth();
  const isPrivilegedAdmin = isAdminOrSuperAdmin(user);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [securityLoading, setSecurityLoading] = useState(false);
  const [deletionStatus, setDeletionStatus] = useState(null);

  useEffect(() => {
    if (fetchProfile) {
      fetchProfile();
    }
  }, [fetchProfile]);

  useEffect(() => {
    if (isPrivilegedAdmin) return undefined;
    let active = true;
    authService.getDeletionRequestStatus().then((res) => {
      if (active && res?.success && res?.data) {
        setDeletionStatus(res.data);
      }
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, [isPrivilegedAdmin]);

  const buildFormData = useCallback((currentUser) => {
    if (!currentUser) {
      return {
        name: '',
        email: '',
        phone: '',
        department: '',
        semester: '',
        academicYear: '',
        year: '',
        bio: '',
        avatar: null,
      };
    }

    return {
      name: currentUser.name || '',
      email: currentUser.email || '',
      phone: currentUser.phone || '',
      department: currentUser.department || '',
      semester: currentUser.semester || '',
      academicYear: currentUser.academicYear || '',
      year: currentUser.year || '',
      bio: currentUser.bio || '',
      avatar: currentUser.avatar || null,
    };
  }, []);

  const [formData, setFormData] = useState(() => buildFormData(user));
  const [avatarError, setAvatarError] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);

  const [securityData, setSecurityData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [currentPwStatus, setCurrentPwStatus] = useState('idle'); // 'idle' | 'checking' | 'valid' | 'invalid'
  const [currentPwError, setCurrentPwError] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Debounced backend verification for Current Password
  useEffect(() => {
    if (isPrivilegedAdmin) return undefined;
    if (!securityData.currentPassword) {
      setCurrentPwStatus('idle');
      setCurrentPwError('');
      return undefined;
    }
    setCurrentPwStatus('checking');
    setCurrentPwError('');
    const timer = setTimeout(async () => {
      const res = await authService.verifyPassword(securityData.currentPassword);
      if (res.success && res.data?.valid) {
        setCurrentPwStatus('valid');
        setCurrentPwError('');
      } else {
        setCurrentPwStatus('invalid');
        setCurrentPwError(res.message || 'Current password is incorrect.');
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [isPrivilegedAdmin, securityData.currentPassword]);

  const newPasswordError =
    securityData.newPassword && securityData.newPassword.length < 6
      ? 'New password must be at least 6 characters.'
      : securityData.newPassword &&
          securityData.currentPassword &&
          securityData.newPassword === securityData.currentPassword
        ? 'New password must be different from your current password.'
        : '';

  const confirmPasswordError =
    securityData.confirmPassword &&
    securityData.confirmPassword !== securityData.newPassword
      ? 'Passwords do not match.'
      : '';

  const canChangePassword =
    currentPwStatus === 'valid' &&
    Boolean(securityData.newPassword) &&
    Boolean(securityData.confirmPassword) &&
    !newPasswordError &&
    !confirmPasswordError &&
    !securityLoading;

  // Keep form synced when user profile loads or refreshes
  useEffect(() => {
    if (user && !isEditing) {
      setFormData(buildFormData(user));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, buildFormData]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleSecurityChange = useCallback((e) => {
    const { name, value } = e.target;
    setSecurityData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleRemoveAvatar = useCallback(async () => {
    if (!formData.avatar) return;

    setRemovingAvatar(true);
    try {
      const data = new FormData();
      data.append('avatar', '');
      const res = await updateProfile(data);
      if (res?.success) {
        setAvatarError(false);
        setFormData((prev) => ({ ...prev, avatar: null }));
        toast.success('Profile photo removed');
      } else {
        toast.error(res?.message || 'Failed to remove profile photo');
      }
    } catch (error) {
      console.error('Remove avatar failed:', error);
      toast.error('Failed to remove profile photo');
    } finally {
      setRemovingAvatar(false);
    }
  }, [formData.avatar, updateProfile]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      if (
        user?.role === 'student' &&
        ['department', 'semester', 'academicYear', 'year'].includes(key)
      ) {
        return;
      }
      if (key === 'avatar') {
        if (formData.avatar === null) {
          data.append('avatar', '');
        }
      } else {
        data.append(key, formData[key]);
      }
    });

    try {
      const res = await updateProfile(data);
      if (res.success) {
        setIsEditing(false);
        toast.success('Profile updated successfully!');
      }
    } catch (error) {
      console.error('Profile update failed:', error);
      toast.error('Failed to update profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSecuritySubmit = async (e) => {
    e.preventDefault();
    if (isPrivilegedAdmin || !canChangePassword) return;

    try {
      setSecurityLoading(true);
      const res = await changePassword(
        securityData.currentPassword,
        securityData.newPassword
      );
      if (res.success) {
        setSecurityData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        setCurrentPwStatus('idle');
        setCurrentPwError('');
        toast.success('Password updated successfully!');
      } else {
        toast.error(res.message || 'Failed to change password.');
      }
    } catch (error) {
      console.error('Security update failed:', error);
      toast.error('Failed to change password. Please try again.');
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleCancel = useCallback(() => {
    if (user) {
      setFormData(buildFormData(user));
    }
    setAvatarError(false);
    setIsEditing(false);
  }, [user, buildFormData]);

  const roleLabels = {
    admin: 'Administrator',
    faculty: 'Faculty Member',
    student: 'Student',
  };

  const roleBadgeClasses = {
    admin:
      'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
    faculty:
      'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30',
    student:
      'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  };

  const inputBase =
    'w-full rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none transition-all duration-200';
  const inputEnabled =
    'border border-slate-200 bg-white text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:focus:border-indigo-400';
  const inputDisabled =
    'border border-slate-100 bg-slate-50/80 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300 cursor-not-allowed';

  if (!user) {
    return (
      <Mobile3DLoader
        variant='profile'
        message='Loading your profile...'
        fullScreen
      />
    );
  }

  return (
    <div className='sps-profile-page relative space-y-4 sm:space-y-6 animate-fade-in pt-0 pb-6'>
      {/* Force icon + label text on one crisp line (overrides mobile.css label block rule) */}
      <style>{`
        .sps-profile-page label.sps-inline-label {
          display: flex !important;
          flex-direction: row !important;
          flex-wrap: nowrap !important;
          align-items: center !important;
          gap: 6px !important;
          white-space: nowrap !important;
          margin-bottom: 6px !important;
        }
        .sps-profile-page label.sps-inline-label svg {
          flex-shrink: 0 !important;
        }
      `}</style>

      {/* Soft Aurora Mesh Background (mobile only — zero grid lines) */}
      <div
        aria-hidden='true'
        className='pointer-events-none fixed inset-0 z-0 overflow-hidden md:hidden'
      >
        <div className='absolute -left-24 -top-20 h-72 w-72 rounded-full bg-blue-400/18 blur-[90px] dark:bg-blue-600/18' />
        <div className='absolute -right-24 top-32 h-80 w-80 rounded-full bg-indigo-400/18 blur-[100px] dark:bg-indigo-600/18' />
        <div className='absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-violet-300/16 blur-[95px] dark:bg-violet-600/14' />
      </div>

      <div className='relative z-10'>
        <PageHeader
          title='Profile Settings'
          subtitle={
            isPrivilegedAdmin
              ? 'Manage your account information and preferences'
              : 'Manage your account information, security credentials, and preferences'
          }
          icon={User}
          badge={user?.role?.toUpperCase()}
        />
      </div>

      <div className='relative z-10 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6'>
        {/* Profile Identity Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className='lg:col-span-1'
        >
          <div className='overflow-hidden rounded-2xl border border-white/80 bg-white/85 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80'>
            <div className='relative h-20 bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 sm:h-24'>
              <div className='absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-2xl' />
            </div>

            <div className='px-4 pb-5 sm:px-6'>
              <div className='relative -mt-10 mb-3 flex items-end justify-between gap-3 sm:-mt-12'>
                <div className='relative'>
                  <div className='h-20 w-20 overflow-hidden rounded-2xl border-4 border-white bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg dark:border-slate-900 sm:h-24 sm:w-24'>
                    {formData.avatar && !avatarError ? (
                      <img
                        src={formData.avatar}
                        alt={formData.name || user.name}
                        onError={() => setAvatarError(true)}
                        className='h-full w-full object-cover'
                      />
                    ) : (
                      <div className='flex h-full w-full items-center justify-center text-white/95'>
                        <User
                          className='h-10 w-10 sm:h-12 sm:w-12'
                          strokeWidth={1.75}
                          aria-hidden='true'
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className='flex items-center gap-2'>
                  {formData.avatar && !avatarError && (
                    <button
                      type='button'
                      onClick={handleRemoveAvatar}
                      disabled={removingAvatar}
                      aria-label='Remove profile photo'
                      className='no-touch-target inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-600 transition-colors active:bg-rose-100 disabled:opacity-60 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400'
                    >
                      {removingAvatar ? (
                        <Loader2 className='h-3.5 w-3.5 animate-spin' aria-hidden='true' />
                      ) : (
                        <Trash2 className='h-3.5 w-3.5' aria-hidden='true' />
                      )}
                      Remove
                    </button>
                  )}
                  {!isEditing ? (
                    <button
                      type='button'
                      onClick={() => setIsEditing(true)}
                      className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition-all active:scale-95 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25'
                    >
                      <Edit3 className='h-3.5 w-3.5' aria-hidden='true' />
                      Edit
                    </button>
                  ) : (
                    <button
                      type='button'
                      onClick={handleCancel}
                      className='no-touch-target inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition-all active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    >
                      <X className='h-3.5 w-3.5' aria-hidden='true' />
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              <h2 className='break-words text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl'>
                {user.name}
              </h2>
              <p className='mt-0.5 break-all text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm'>
                {user.email}
              </p>

              <div className='mt-3 flex flex-wrap items-center gap-2'>
                <span
                  className={`inline-flex max-w-full items-center break-words rounded-full px-2.5 py-0.5 text-[11px] font-bold leading-snug ${
                    roleBadgeClasses[user.role] || roleBadgeClasses.admin
                  }`}
                >
                  {roleLabels[user.role] || 'Administrator'}
                </span>
                {user.role === 'student' && user.enrollmentNumber && (
                  <span className='inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'>
                    <Hash className='h-3 w-3 shrink-0' aria-hidden='true' />
                    {user.enrollmentNumber}
                  </span>
                )}
                {!isPrivilegedAdmin && user.department && (
                  <span className='inline-flex max-w-full items-start gap-1.5 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-semibold leading-snug text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                    <Building2 className='mt-0.5 h-3 w-3 shrink-0' aria-hidden='true' />
                    <span className='min-w-0 break-words'>{user.department}</span>
                  </span>
                )}
              </div>

              {/* Compact info summary tiles inside hero card */}
              <div className='mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-2'>
                <div className='min-w-0 rounded-xl bg-slate-50/80 p-2.5 dark:bg-slate-800/50'>
                  <p className='text-[10px] font-bold uppercase tracking-[0.06em] text-slate-400'>
                    Phone
                  </p>
                  <p className='mt-0.5 break-words text-xs font-semibold leading-snug text-slate-800 dark:text-slate-200'>
                    {user.phone || 'Not added'}
                  </p>
                </div>
                <div className='min-w-0 rounded-xl bg-slate-50/80 p-2.5 dark:bg-slate-800/50'>
                  <p className='text-[10px] font-bold uppercase tracking-[0.06em] text-slate-400'>
                    {user.role === 'student' ? 'Semester' : user.role === 'faculty' ? 'Role / Designation' : 'Access Level'}
                  </p>
                  <p className='mt-0.5 break-words text-xs font-semibold leading-snug text-slate-800 dark:text-slate-200'>
                    {user.role === 'student'
                      ? user.semester || 'Active'
                      : isPrivilegedAdmin
                        ? 'Full Access'
                        : user.designation || 'Faculty Member'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Details & Form Column */}
        <div className='space-y-4 lg:col-span-2 lg:space-y-6'>
          <form onSubmit={handleProfileSubmit} className='space-y-4 lg:space-y-6'>
            {/* Personal Information Card */}
            <div className='rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-6'>
              <div className='mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800'>
                <div className='flex items-center gap-2.5'>
                  <span className='flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'>
                    <User className='h-4 w-4' aria-hidden='true' />
                  </span>
                  <div>
                    <h3 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                      Personal Information
                    </h3>
                    <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                      {isEditing
                        ? 'Editing enabled — save when done'
                        : 'Tap Edit to update your details'}
                    </p>
                  </div>
                </div>
              </div>

              <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4'>
                <div>
                  <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                    <User className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
                    <span>Full Name</span>
                  </label>
                  <input
                    type='text'
                    name='name'
                    value={formData.name}
                    onChange={handleChange}
                    disabled={!isEditing || isLoading}
                    className={`${inputBase} ${isEditing ? inputEnabled : inputDisabled}`}
                    required
                  />
                </div>
                <div>
                  <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                    <Mail className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
                    <span>Email Address</span>
                  </label>
                  <input
                    type='email'
                    name='email'
                    value={formData.email}
                    onChange={handleChange}
                    disabled={!isEditing || isLoading}
                    className={`${inputBase} ${isEditing ? inputEnabled : inputDisabled}`}
                    required
                  />
                </div>
                <div>
                  <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                    <Phone className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
                    <span>Phone Number</span>
                  </label>
                  <input
                    type='tel'
                    name='phone'
                    placeholder='Add phone number'
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={!isEditing || isLoading}
                    className={`${inputBase} ${isEditing ? inputEnabled : inputDisabled}`}
                  />
                </div>
                <div>
                  <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                    <Building2 className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
                    <span>Department</span>
                  </label>
                  <input
                    type='text'
                    name='department'
                    placeholder='Department'
                    value={formData.department}
                    onChange={handleChange}
                    disabled={!isEditing || isLoading || user.role === 'student'}
                    className={`${inputBase} ${isEditing && user.role !== 'student' ? inputEnabled : inputDisabled}`}
                  />
                </div>

                {user.role === 'student' && (
                  <>
                    <div>
                      <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                        <Hash
                          className='h-3.5 w-3.5 shrink-0 text-slate-400'
                          aria-hidden='true'
                        />
                        <span>Enrollment Number</span>
                      </label>
                      <input
                        type='text'
                        value={user.enrollmentNumber || 'Pending Assignment'}
                        disabled
                        className={`${inputBase} ${inputDisabled} font-mono`}
                      />
                    </div>
                    <div>
                      <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                        <GraduationCap
                          className='h-3.5 w-3.5 shrink-0 text-slate-400'
                          aria-hidden='true'
                        />
                        <span>Semester</span>
                      </label>
                      <input
                        type='text'
                        name='semester'
                        value={formData.semester}
                        readOnly
                        disabled
                        className={`${inputBase} ${inputDisabled}`}
                      />
                    </div>
                    <div>
                      <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                        <CalendarDays
                          className='h-3.5 w-3.5 shrink-0 text-slate-400'
                          aria-hidden='true'
                        />
                        <span>Academic Year</span>
                      </label>
                      <input
                        type='text'
                        name='academicYear'
                        value={formData.academicYear}
                        readOnly
                        disabled
                        className={`${inputBase} ${inputDisabled}`}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className='mt-3.5 sm:mt-4'>
                <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                  <FileText
                    className='h-3.5 w-3.5 shrink-0 text-slate-400'
                    aria-hidden='true'
                  />
                  <span>Bio</span>
                </label>
                <textarea
                  name='bio'
                  placeholder='Write a short bio about yourself...'
                  value={formData.bio}
                  onChange={handleChange}
                  disabled={!isEditing || isLoading}
                  rows={3}
                  className={`${inputBase} ${isEditing ? inputEnabled : inputDisabled}`}
                />
              </div>

              {isEditing && (
                <div className='mt-4 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:justify-end sm:gap-3'>
                  <button
                    type='button'
                    onClick={handleCancel}
                    disabled={isLoading}
                    className='no-touch-target w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto'
                  >
                    Cancel
                  </button>
                  <button
                    type='submit'
                    disabled={isLoading}
                    className='no-touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-transform active:scale-[0.98] disabled:opacity-60 sm:w-auto'
                  >
                    {isLoading ? (
                      <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                      <Save className='h-4 w-4' />
                    )}
                    Save Changes
                  </button>
                </div>
              )}
            </div>
          </form>

          {/* Security Card (Strictly Hidden for Admin & Super Admin) */}
          {!isPrivilegedAdmin && (
            <div className='rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-6'>
              <div className='mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800'>
                <span className='flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'>
                  <Shield className='h-4 w-4' aria-hidden='true' />
                </span>
                <div>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                    Security
                  </h3>
                  <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                    Keep your account protected with a strong password
                  </p>
                </div>
              </div>

              <form onSubmit={handleSecuritySubmit} className='space-y-4'>
                <div className='grid grid-cols-1 gap-3.5 md:grid-cols-2 md:gap-4'>
                  <div className='md:col-span-2 md:max-w-[calc(50%-0.5rem)]'>
                    <label className='mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      Current Password
                    </label>
                    <div className='relative'>
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        name='currentPassword'
                        value={securityData.currentPassword}
                        onChange={handleSecurityChange}
                        disabled={securityLoading}
                        className={`${inputBase} ${inputEnabled} pr-10 ${
                          currentPwStatus === 'valid'
                            ? '!border-emerald-500'
                            : currentPwStatus === 'invalid'
                              ? '!border-rose-500'
                              : ''
                        }`}
                        required
                      />
                      <button
                        type='button'
                        onClick={() => setShowCurrentPassword((v) => !v)}
                        className='no-touch-target absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                        aria-label={
                          showCurrentPassword
                            ? 'Hide current password'
                            : 'Show current password'
                        }
                      >
                        {showCurrentPassword ? (
                          <EyeOff className='h-4 w-4' />
                        ) : (
                          <Eye className='h-4 w-4' />
                        )}
                      </button>
                    </div>
                    {currentPwStatus === 'checking' && (
                      <p className='mt-1 flex items-center gap-1 text-[11px] text-slate-500'>
                        <Loader2 className='h-3 w-3 animate-spin' /> Verifying password...
                      </p>
                    )}
                    {currentPwStatus === 'valid' && (
                      <p className='mt-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400'>
                        <Check className='h-3 w-3' /> Current password verified
                      </p>
                    )}
                    {currentPwStatus === 'invalid' && (
                      <p className='mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400'>
                        {currentPwError}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className='mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      New Password
                    </label>
                    <div className='relative'>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        name='newPassword'
                        value={securityData.newPassword}
                        onChange={handleSecurityChange}
                        disabled={securityLoading}
                        className={`${inputBase} ${inputEnabled} pr-10 ${
                          newPasswordError ? '!border-rose-500' : ''
                        }`}
                        required
                      />
                      <button
                        type='button'
                        onClick={() => setShowNewPassword((v) => !v)}
                        className='no-touch-target absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                        aria-label={
                          showNewPassword
                            ? 'Hide new password'
                            : 'Show new password'
                        }
                      >
                        {showNewPassword ? (
                          <EyeOff className='h-4 w-4' />
                        ) : (
                          <Eye className='h-4 w-4' />
                        )}
                      </button>
                    </div>
                    {newPasswordError && (
                      <p className='mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400'>
                        {newPasswordError}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className='mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      Confirm New Password
                    </label>
                    <div className='relative'>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name='confirmPassword'
                        value={securityData.confirmPassword}
                        onChange={handleSecurityChange}
                        disabled={securityLoading}
                        className={`${inputBase} ${inputEnabled} pr-10 ${
                          confirmPasswordError ? '!border-rose-500' : ''
                        }`}
                        required
                      />
                      <button
                        type='button'
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className='no-touch-target absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                        aria-label={
                          showConfirmPassword
                            ? 'Hide confirm password'
                            : 'Show confirm password'
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff className='h-4 w-4' />
                        ) : (
                          <Eye className='h-4 w-4' />
                        )}
                      </button>
                    </div>
                    {confirmPasswordError && (
                      <p className='mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400'>
                        {confirmPasswordError}
                      </p>
                    )}
                  </div>
                </div>
                <div className='flex justify-end pt-1'>
                  <button
                    type='submit'
                    disabled={!canChangePassword}
                    className='no-touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 sm:w-auto'
                  >
                    {securityLoading ? (
                      <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                      <Shield className='h-4 w-4' />
                    )}
                    Change Password
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Account Deletion Status & Quick Link (Strictly Hidden for Admin & Super Admin) */}
          {!isPrivilegedAdmin && (
            <div className='rounded-2xl border border-rose-200/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-rose-500/30 dark:bg-slate-900/80 sm:p-6'>
              <div className='flex flex-col justify-between gap-3 sm:flex-row sm:items-center'>
                <div className='flex items-start gap-2.5'>
                  <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'>
                    <Trash2 className='h-4 w-4' aria-hidden='true' />
                  </span>
                  <div className='space-y-1'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <h3 className='text-sm font-bold text-slate-900 dark:text-white'>
                        Account Deletion
                      </h3>
                      {deletionStatus?.pendingRequest && (
                        <span className='rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'>
                          Pending
                        </span>
                      )}
                      {!deletionStatus?.pendingRequest &&
                        deletionStatus?.latestRequest?.status === 'rejected' && (
                          <span className='rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'>
                            Rejected
                          </span>
                        )}
                      {!deletionStatus?.pendingRequest &&
                        deletionStatus?.latestRequest?.status === 'completed' && (
                          <span className='rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'>
                            Approved
                          </span>
                        )}
                      {!deletionStatus?.pendingRequest &&
                        deletionStatus?.latestRequest?.status === 'cancelled' && (
                          <span className='rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                            Cancelled
                          </span>
                        )}
                    </div>
                    <p className='text-[11.5px] text-slate-500 dark:text-slate-400'>
                      {deletionStatus?.pendingRequest
                        ? `Pending admin review — scheduled for ${new Date(deletionStatus.pendingRequest.scheduledDeletionAt).toLocaleString()}.`
                        : 'Submit or review a permanent account deletion request in Account settings.'}
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  onClick={() => navigate('/settings?tab=account')}
                  className='no-touch-target shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300'
                >
                  {deletionStatus?.pendingRequest ? 'Manage Request' : 'Request Deletion'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

Profile.displayName = 'Profile';

export default Profile;
