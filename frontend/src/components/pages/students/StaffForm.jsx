import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  UserPlus,
  ArrowLeft,
  Save,
  Loader2,
  Mail,
  Phone,
  Shield,
  Building,
  UserCheck,
  Hash,
  CheckCircle2,
  User as UserIcon,
  ChevronDown,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import staffService from '../../../services/staffService';

const FieldShell = ({ icon: Icon, children, trailing }) => (
  <div className='flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3 transition-all focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900'>
    <Icon className='h-4 w-4 shrink-0 text-slate-400' aria-hidden='true' />
    <div className='relative flex-1 min-w-0'>{children}</div>
    {trailing}
  </div>
);

const innerInputStyle = {
  border: 'none',
  padding: '0.625rem 0',
  minHeight: '42px',
  background: 'transparent',
  width: '100%',
  outline: 'none',
};

const StaffForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Faculty',
    department: 'Computer Engineering',
    staffId: '',
    status: 'Active',
  });

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);

  const fetchStaff = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      let staffData = null;
      const res = await staffService.getStaffById(id);
      if (res && res.success !== false) {
        staffData = res.data || res.staff || res;
      }

      if (!staffData) {
        const listRes = await staffService.getAllStaff();
        if (listRes?.success && Array.isArray(listRes.data)) {
          staffData = listRes.data.find(
            (s) => s._id === id || s.id === id || s.staffId === id
          );
        }
      }

      if (staffData) {
        setFormData({
          name: staffData.name || '',
          email: staffData.email || '',
          phone: staffData.phone || '',
          role: staffData.role || 'Faculty',
          department: staffData.department || 'Computer Engineering',
          staffId:
            staffData.staffId || staffData.facultyId || staffData.id || '',
          status: staffData.status || 'Active',
        });
      } else {
        toast.error('Staff member not found');
        navigate('/staff');
      }
    } catch (err) {
      console.error('Error fetching staff member:', err);
      toast.error('Failed to load staff member details');
      navigate('/staff');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (!isEditMode) return;
    const timer = setTimeout(() => {
      fetchStaff();
    }, 0);
    return () => clearTimeout(timer);
  }, [isEditMode, fetchStaff]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Please provide both name and email');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        role: formData.role,
        department: formData.department,
        status: formData.status,
      };

      if (formData.staffId.trim()) {
        payload.staffId = formData.staffId.trim();
        payload.facultyId = formData.staffId.trim();
      }

      const res = isEditMode
        ? await staffService.updateStaff(id, payload)
        : await staffService.createStaff(payload);

      if (res && res.success !== false) {
        toast.success(
          isEditMode
            ? 'Staff profile updated successfully!'
            : 'Staff member enrolled successfully!'
        );
        navigate('/staff', { state: { refresh: true } });
      } else {
        toast.error(res?.message || 'Operation failed. Please try again.');
      }
    } catch (err) {
      console.error('Failed to save staff member:', err);
      toast.error('An unexpected error occurred while saving staff details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className='animate-fade-in space-y-4 md:space-y-6 pt-0 pb-6 max-w-4xl mx-auto'>
      <PageHeader
        title={isEditMode ? 'Edit Staff Profile' : 'Enroll Staff Member'}
        subtitle={
          isEditMode
            ? 'Update university faculty or staff information'
            : 'Register a new faculty or administrative staff member'
        }
        icon={isEditMode ? UserCheck : UserPlus}
        actions={
          <button
            type='button'
            onClick={() => navigate('/staff')}
            className='no-touch-target flex items-center gap-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:border-slate-700 transition-all'
          >
            <ArrowLeft size={15} />
            <span>Back to Staff</span>
          </button>
        }
      />

      {loading ? (
        <>
          <Mobile3DLoader
            variant='users'
            message='Loading staff profile details...'
          />
          <div className='hidden md:flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-12 shadow-xs dark:border-slate-800'>
            <Loader2 className='h-8 w-8 animate-spin text-indigo-600' />
            <p className='mt-3 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400'>
              Loading staff profile details...
            </p>
          </div>
        </>
      ) : (
        <div className='rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-4 sm:p-6 md:p-8 shadow-xs md:shadow-sm dark:border-slate-800'>
          <form onSubmit={handleSubmit} className='space-y-5 md:space-y-6'>
            <div className='border-b border-slate-100 pb-2 dark:border-slate-800'>
              <h3 className='text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'>
                Staff Identity
              </h3>
            </div>

            {/* Name & Staff ID */}
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Full Name <span className='text-rose-500'>*</span>
                </label>
                <FieldShell icon={UserIcon}>
                  <input
                    name='name'
                    type='text'
                    placeholder='e.g. Dr. Sarah Connor'
                    value={formData.name}
                    onChange={handleChange}
                    required
                    style={innerInputStyle}
                    className='text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
                  />
                </FieldShell>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Staff / Faculty ID
                </label>
                <FieldShell icon={Hash}>
                  <input
                    name='staffId'
                    type='text'
                    placeholder='e.g. FAC-2026-001'
                    value={formData.staffId}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
                  />
                </FieldShell>
                <p className='mt-1 text-[11px] text-slate-500 dark:text-slate-400'>
                  Leave blank to auto-generate a unique ID
                </p>
              </div>
            </div>

            {/* Email & Phone */}
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Email Address <span className='text-rose-500'>*</span>
                </label>
                <FieldShell icon={Mail}>
                  <input
                    name='email'
                    type='email'
                    placeholder='e.g. sarah@university.edu'
                    value={formData.email}
                    onChange={handleChange}
                    required
                    style={innerInputStyle}
                    className='text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
                  />
                </FieldShell>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Phone Number
                </label>
                <FieldShell icon={Phone}>
                  <input
                    name='phone'
                    type='tel'
                    placeholder='e.g. +91 98765 43210'
                    value={formData.phone}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
                  />
                </FieldShell>
              </div>
            </div>

            <div className='border-b border-slate-100 pb-2 pt-1 dark:border-slate-800'>
              <h3 className='text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'>
                Role & Department
              </h3>
            </div>

            {/* Role, Department, Status */}
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Designation / Role <span className='text-rose-500'>*</span>
                </label>
                <FieldShell
                  icon={Shield}
                  trailing={
                    <ChevronDown className='h-4 w-4 shrink-0 text-slate-400 pointer-events-none' />
                  }
                >
                  <select
                    name='role'
                    value={formData.role}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='appearance-none text-sm text-slate-900 dark:text-white dark:bg-slate-900'
                  >
                    <option value='Faculty'>Faculty</option>
                    <option value='Assistant Professor'>
                      Assistant Professor
                    </option>
                    <option value='Associate Professor'>
                      Associate Professor
                    </option>
                    <option value='HOD'>HOD</option>
                    <option value='Admin Staff'>Admin Staff</option>
                  </select>
                </FieldShell>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Department
                </label>
                <FieldShell
                  icon={Building}
                  trailing={
                    <ChevronDown className='h-4 w-4 shrink-0 text-slate-400 pointer-events-none' />
                  }
                >
                  <select
                    name='department'
                    value={formData.department}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='appearance-none text-sm text-slate-900 dark:text-white dark:bg-slate-900'
                  >
                    <option value='Computer Engineering'>
                      Computer Engineering
                    </option>
                    <option value='Information Technology'>
                      Information Technology
                    </option>
                    <option value='Electronics & Communication'>
                      Electronics & Communication
                    </option>
                    <option value='Mechanical Engineering'>
                      Mechanical Engineering
                    </option>
                    <option value='Civil Engineering'>Civil Engineering</option>
                  </select>
                </FieldShell>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Account Status
                </label>
                <FieldShell
                  icon={CheckCircle2}
                  trailing={
                    <ChevronDown className='h-4 w-4 shrink-0 text-slate-400 pointer-events-none' />
                  }
                >
                  <select
                    name='status'
                    value={formData.status}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='appearance-none text-sm text-slate-900 dark:text-white dark:bg-slate-900'
                  >
                    <option value='Active'>Active</option>
                    <option value='Inactive'>Inactive</option>
                  </select>
                </FieldShell>
              </div>
            </div>

            {/* Actions */}
            <div className='flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 border-t border-slate-100 pt-5 dark:border-slate-800'>
              <button
                type='button'
                onClick={() => navigate('/staff')}
                className='no-touch-target w-full sm:w-auto justify-center rounded-xl border border-slate-200 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:border-slate-700 transition-colors'
              >
                Cancel
              </button>
              <button
                type='submit'
                disabled={submitting}
                className='no-touch-target w-full sm:w-auto justify-center flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-xs disabled:opacity-50'
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className='animate-spin' />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    <span>
                      {isEditMode ? 'Update Profile' : 'Enroll Staff'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default StaffForm;
