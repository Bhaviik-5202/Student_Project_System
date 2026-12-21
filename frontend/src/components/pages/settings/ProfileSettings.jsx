import { useCallback, useEffect, useState, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCog, Eye, EyeOff } from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import { useAuth } from '../../../hooks/useAuth';
import authService from '../../../services/authService';
import { isAdminOrSuperAdmin } from '../../../config/roles';
import { toast } from 'react-hot-toast';

const ProfileSettings = memo(() => {
  const { user, updateProfile, changePassword, fetchProfile } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    bio: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);

  // Password visibility toggles
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (fetchProfile) {
      fetchProfile();
    }
  }, [fetchProfile]);

  const isStudent = user?.role?.toLowerCase() === 'student';
  const isPrivilegedAdmin = isAdminOrSuperAdmin(user);

  const buildFormData = useCallback((currentUser) => {
    if (!currentUser) {
      return {
        name: '',
        email: '',
        phone: '',
        department: '',
        academicYear: '',
        bio: '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      };
    }

    return {
      name: currentUser.name || '',
      email: currentUser.email || '',
      phone: currentUser.phone || '',
      department: currentUser.department || '',
      academicYear: currentUser.academicYear || currentUser.year || '2025-2026',
      bio: currentUser.bio || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    };
  }, []);

  useEffect(() => {
    if (user) {
      setFormData(buildFormData(user));
    }
  }, [user, buildFormData]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      const { currentPassword, newPassword, confirmPassword, ...profileData } =
        formData;

      if (newPassword && newPassword !== confirmPassword) {
        toast.error('New passwords do not match');
        return;
      }

      setLoading(true);
      try {
        // Update profile
        const profileRes = await updateProfile(profileData);

        // Handle password change if requested (disabled for Admin & Super Admin)
        if (!isPrivilegedAdmin && newPassword) {
          if (!currentPassword) {
            toast.error('Current password is required to change password');
            setLoading(false);
            return;
          }
          const passwordRes = await changePassword(
            currentPassword,
            newPassword
          );
          if (!passwordRes.success) {
            // Error already handled by toast in AuthContext potentially,
            // but we'll check just in case.
          }
        }

        if (profileRes.success) {
          toast.success('Profile updated successfully');
        }
      } catch (error) {
        toast.error('Failed to update profile');
      } finally {
        setLoading(false);
      }
    },
    [formData, updateProfile, changePassword, isPrivilegedAdmin]
  );

  const inputClass =
    'w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500';

  const eyeBtnClass =
    'absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors';

  return (
    <div className='space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='Edit Profile'
        subtitle={
          isPrivilegedAdmin
            ? 'Update your personal details and contact info'
            : 'Update your personal details, contact info, and authentication credentials'
        }
        icon={UserCog}
      />

      <div className='max-w-3xl rounded-lg border border-slate-200 bg-white dark:bg-slate-900 p-6 dark:border-slate-700 dark:bg-slate-800'>
        <form onSubmit={handleSubmit} className='space-y-8'>
          {/* Personal Information */}
          <div>
            <h2 className='mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100'>
              Personal Information
            </h2>
            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
              <div>
                <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                  Full Name
                </label>
                <input
                  type='text'
                  name='name'
                  required
                  className={inputClass}
                  value={formData.name}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                  Email Address
                </label>
                <input
                  type='email'
                  name='email'
                  required
                  className={inputClass}
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                  Phone Number
                </label>
                <input
                  type='tel'
                  name='phone'
                  className={inputClass}
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                  Department{' '}
                  {isStudent && (
                    <span className='text-xs font-normal text-slate-400'>
                      (Locked)
                    </span>
                  )}
                </label>
                <input
                  type='text'
                  name='department'
                  disabled={isStudent}
                  className={`${inputClass} ${
                    isStudent
                      ? 'bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 cursor-not-allowed border-slate-200 dark:border-slate-700'
                      : ''
                  }`}
                  value={formData.department}
                  onChange={handleChange}
                />
                {isStudent && (
                  <p className='mt-1 text-[11px] text-slate-400 dark:text-slate-500'>
                    Department is institutionally assigned and cannot be edited.
                  </p>
                )}
              </div>
              <div>
                <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                  Academic Year{' '}
                  {isStudent && (
                    <span className='text-xs font-normal text-slate-400'>
                      (Locked)
                    </span>
                  )}
                </label>
                <input
                  type='text'
                  name='academicYear'
                  disabled={isStudent}
                  className={`${inputClass} ${
                    isStudent
                      ? 'bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 cursor-not-allowed border-slate-200 dark:border-slate-700'
                      : ''
                  }`}
                  value={formData.academicYear}
                  onChange={handleChange}
                />
                {isStudent && (
                  <p className='mt-1 text-[11px] text-slate-400 dark:text-slate-500'>
                    Academic year is institutionally assigned and cannot be
                    edited.
                  </p>
                )}
              </div>
            </div>

            <div className='mt-6'>
              <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                Bio
              </label>
              <textarea
                rows='3'
                name='bio'
                className={inputClass}
                value={formData.bio}
                onChange={handleChange}
                placeholder='Tell us about yourself'
              />
            </div>
          </div>

          {/* Change Password (disabled for Admin & Super Admin) */}
          {!isPrivilegedAdmin && (
            <div>
              <h2 className='mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100'>
                Change Password
              </h2>
              <div className='space-y-4'>
                <div>
                  <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                    Current Password
                  </label>
                  <div className='relative'>
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      name='currentPassword'
                      className={inputClass + ' pr-10'}
                      value={formData.currentPassword}
                      onChange={handleChange}
                    />
                    <button
                      type='button'
                      onClick={() => setShowCurrentPassword((v) => !v)}
                      className={eyeBtnClass}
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
                </div>
                <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                  <div>
                    <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                      New Password
                    </label>
                    <div className='relative'>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        name='newPassword'
                        className={inputClass + ' pr-10'}
                        value={formData.newPassword}
                        onChange={handleChange}
                      />
                      <button
                        type='button'
                        onClick={() => setShowNewPassword((v) => !v)}
                        className={eyeBtnClass}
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
                  </div>
                  <div>
                    <label className='mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300'>
                      Confirm New Password
                    </label>
                    <div className='relative'>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name='confirmPassword'
                        className={inputClass + ' pr-10'}
                        value={formData.confirmPassword}
                        onChange={handleChange}
                      />
                      <button
                        type='button'
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className={eyeBtnClass}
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
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className='flex gap-3'>
            <button
              type='submit'
              disabled={loading}
              className='rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50'
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type='button'
              onClick={() => navigate('/profile')}
              className='rounded-lg border border-slate-300 px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 dark:bg-slate-800 dark:border-slate-600  '
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});

ProfileSettings.displayName = 'ProfileSettings';

export default ProfileSettings;
