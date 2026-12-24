import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  ArrowLeft,
  Award,
  Building,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  Hash,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  Shield,
  Sparkles,
  User as UserIcon,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import staffService from '../../../services/staffService';

const DEPARTMENTS = [
  'Computer Engineering',
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Data Science',
];

const DESIGNATIONS = [
  'Assistant Professor',
  'Associate Professor',
  'Professor',
  'Head of Department (HOD)',
  'Lecturer',
  'Lab Assistant',
  'Project Coordinator',
];

const QUALIFICATIONS = [
  'Ph.D.',
  'M.Tech / M.E.',
  'M.Sc.',
  'MCA',
  'B.Tech / B.E.',
  'Other',
];

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const PHONE_RE = /^[+\d\s()-]{7,20}$/;

const FieldShell = ({ icon: Icon, children, trailing, hasError }) => (
  <div
    className={`flex items-center gap-2.5 rounded-xl border bg-white px-3 transition-all dark:bg-slate-900 ${
      hasError
        ? 'border-rose-500 focus-within:ring-2 focus-within:ring-rose-500/20'
        : 'border-slate-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-slate-700'
    }`}
  >
    <Icon className='h-4 w-4 shrink-0 text-slate-400' aria-hidden='true' />
    <div className='relative min-w-0 flex-1'>{children}</div>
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
    department: 'Computer Engineering',
    designation: 'Assistant Professor',
    qualification: 'M.Tech / M.E.',
    specialization: '',
    joiningDate: new Date().toISOString().slice(0, 10),
    facultyId: '',
    status: 'Active',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [createdCreds, setCreatedCreds] = useState(null);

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
            (s) => s._id === id || s.id === id || s.facultyId === id
          );
        }
      }

      if (staffData) {
        setFormData((prev) => ({
          ...prev,
          name: staffData.name || '',
          email: staffData.email || '',
          phone: staffData.phone || '',
          department: staffData.department || 'Computer Engineering',
          designation: staffData.designation || 'Assistant Professor',
          qualification: staffData.qualification || '',
          specialization: staffData.specialization || '',
          joiningDate: staffData.joiningDate
            ? new Date(staffData.joiningDate).toISOString().slice(0, 10)
            : prev.joiningDate,
          facultyId: staffData.facultyId || staffData.staffId || '',
          status: staffData.status || 'Active',
        }));
      } else {
        toast.error('Faculty member not found');
        navigate('/staff');
      }
    } catch {
      toast.error('Failed to load faculty details');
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
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const validateAll = () => {
    const next = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      next.name = 'Full name is required (min 2 characters).';
    }
    if (!formData.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!EMAIL_RE.test(formData.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!formData.phone.trim()) {
      next.phone = 'Mobile number is required.';
    } else if (!PHONE_RE.test(formData.phone.trim())) {
      next.phone = 'Enter a valid mobile number (7–20 digits).';
    }
    if (!formData.department) next.department = 'Please select a department.';
    if (!formData.designation) next.designation = 'Please select a designation.';

    if (!isEditMode) {
      if (!formData.password) {
        next.password = 'Initial password is required.';
      } else if (formData.password.length < 6) {
        next.password = 'Password must be at least 6 characters.';
      }
      if (!formData.confirmPassword) {
        next.confirmPassword = 'Please confirm the password.';
      } else if (formData.confirmPassword !== formData.password) {
        next.confirmPassword = 'Passwords do not match.';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!validateAll()) {
      toast.error('Please fix the highlighted fields.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        department: formData.department,
        designation: formData.designation,
        qualification: formData.qualification.trim(),
        specialization: formData.specialization.trim(),
        joiningDate: formData.joiningDate || undefined,
        status: formData.status,
      };
      if (!isEditMode) {
        payload.password = formData.password;
      }

      const res = isEditMode
        ? await staffService.updateStaff(id, payload)
        : await staffService.createStaff(payload);

      if (res && res.success !== false) {
        if (isEditMode) {
          toast.success('Faculty profile updated successfully!');
          navigate('/staff', { state: { refresh: true } });
        } else {
          toast.success('Faculty member registered successfully!');
          setCreatedCreds({
            name: payload.name,
            email: payload.email,
            facultyId: res.data?.facultyId || res.data?.staffId || 'Assigned',
            password: formData.password,
          });
        }
      } else {
        toast.error(res?.message || 'Operation failed. Please try again.');
      }
    } catch {
      toast.error('An unexpected error occurred while saving faculty details.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyCredentials = () => {
    if (!createdCreds) return;
    const text = `SPS Faculty Account\nName: ${createdCreds.name}\nFaculty ID: ${createdCreds.facultyId}\nEmail: ${createdCreds.email}\nInitial Password: ${createdCreds.password}`;
    navigator.clipboard?.writeText(text);
    toast.success('Credentials copied to clipboard');
  };

  if (createdCreds) {
    return (
      <div className='mx-auto max-w-xl animate-fade-in space-y-5 pt-2 pb-10'>
        <div className='rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm dark:border-emerald-500/30 dark:bg-slate-900'>
          <div className='flex items-center gap-3'>
            <span className='flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'>
              <CheckCircle2 size={24} />
            </span>
            <div>
              <h2 className='text-lg font-extrabold text-slate-900 dark:text-white'>
                Faculty Member Registered
              </h2>
              <p className='text-xs text-slate-500 dark:text-slate-400'>
                Share these login credentials securely with {createdCreds.name}.
              </p>
            </div>
          </div>

          <div className='mt-5 space-y-2.5 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-800/60'>
            <div className='flex justify-between gap-2'>
              <span className='text-slate-500 dark:text-slate-400'>Faculty ID</span>
              <span className='font-mono font-bold text-indigo-600 dark:text-indigo-400'>
                {createdCreds.facultyId}
              </span>
            </div>
            <div className='flex justify-between gap-2'>
              <span className='text-slate-500 dark:text-slate-400'>Email</span>
              <span className='font-semibold text-slate-900 dark:text-white'>
                {createdCreds.email}
              </span>
            </div>
            <div className='flex justify-between gap-2'>
              <span className='text-slate-500 dark:text-slate-400'>Initial Password</span>
              <span className='font-mono font-semibold text-slate-900 dark:text-white'>
                {createdCreds.password}
              </span>
            </div>
          </div>

          <div className='mt-5 flex flex-col gap-2.5 sm:flex-row'>
            <button
              type='button'
              onClick={copyCredentials}
              className='no-touch-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <Copy size={16} />
              Copy Credentials
            </button>
            <button
              type='button'
              onClick={() => navigate('/staff', { state: { refresh: true } })}
              className='no-touch-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700'
            >
              Done — Back to Staff
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='mx-auto max-w-4xl animate-fade-in space-y-4 pt-0 pb-6 md:space-y-6'>
      <PageHeader
        title={isEditMode ? 'Edit Faculty Member' : 'Add Faculty Member'}
        subtitle={
          isEditMode
            ? 'Update faculty member profile and departmental details'
            : 'Admin-only onboarding — generates a unique Faculty ID and login account'
        }
        icon={isEditMode ? UserCheck : UserPlus}
        actions={
          <button
            type='button'
            onClick={() => navigate('/staff')}
            className='no-touch-target flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition-all hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          >
            <ArrowLeft size={15} />
            <span>Back to Staff</span>
          </button>
        }
      />

      {loading ? (
        <Mobile3DLoader variant='users' message='Loading faculty details...' />
      ) : (
        <div className='rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 md:p-8'>
          <form onSubmit={handleSubmit} noValidate className='space-y-6'>
            <div className='border-b border-slate-100 pb-2 dark:border-slate-800'>
              <h3 className='text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'>
                Faculty Identity & Contact
              </h3>
            </div>

            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Full Name <span className='text-rose-500'>*</span>
                </label>
                <FieldShell icon={UserIcon} hasError={errors.name}>
                  <input
                    name='name'
                    type='text'
                    placeholder='e.g. Dr. Sarah Connor'
                    value={formData.name}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
                  />
                </FieldShell>
                {errors.name && <p className='mt-1 text-xs font-medium text-rose-600'>{errors.name}</p>}
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Faculty ID
                </label>
                <FieldShell icon={Hash}>
                  <input
                    type='text'
                    value={formData.facultyId || 'Auto-generated securely by backend'}
                    readOnly
                    disabled
                    style={innerInputStyle}
                    className='cursor-not-allowed font-mono text-sm text-slate-500 dark:text-slate-400'
                  />
                </FieldShell>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Email Address <span className='text-rose-500'>*</span>
                </label>
                <FieldShell icon={Mail} hasError={errors.email}>
                  <input
                    name='email'
                    type='email'
                    placeholder='e.g. faculty@university.edu'
                    value={formData.email}
                    onChange={handleChange}
                    disabled={isEditMode}
                    style={innerInputStyle}
                    className='text-sm text-slate-900 placeholder-slate-400 disabled:opacity-60 dark:text-white dark:placeholder-slate-500'
                  />
                </FieldShell>
                {errors.email && <p className='mt-1 text-xs font-medium text-rose-600'>{errors.email}</p>}
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Mobile Number <span className='text-rose-500'>*</span>
                </label>
                <FieldShell icon={Phone} hasError={errors.phone}>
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
                {errors.phone && <p className='mt-1 text-xs font-medium text-rose-600'>{errors.phone}</p>}
              </div>
            </div>

            <div className='border-b border-slate-100 pb-2 pt-1 dark:border-slate-800'>
              <h3 className='text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'>
                Academic & Departmental Profile
              </h3>
            </div>

            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Department <span className='text-rose-500'>*</span>
                </label>
                <FieldShell
                  icon={Building}
                  hasError={errors.department}
                  trailing={<ChevronDown className='pointer-events-none h-4 w-4 text-slate-400' />}
                >
                  <select
                    name='department'
                    value={formData.department}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='appearance-none text-sm text-slate-900 dark:bg-slate-900 dark:text-white'
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </FieldShell>
                {errors.department && <p className='mt-1 text-xs font-medium text-rose-600'>{errors.department}</p>}
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Designation <span className='text-rose-500'>*</span>
                </label>
                <FieldShell
                  icon={Shield}
                  hasError={errors.designation}
                  trailing={<ChevronDown className='pointer-events-none h-4 w-4 text-slate-400' />}
                >
                  <select
                    name='designation'
                    value={formData.designation}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='appearance-none text-sm text-slate-900 dark:bg-slate-900 dark:text-white'
                  >
                    {DESIGNATIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </FieldShell>
                {errors.designation && <p className='mt-1 text-xs font-medium text-rose-600'>{errors.designation}</p>}
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Qualification
                </label>
                <FieldShell
                  icon={Award}
                  trailing={<ChevronDown className='pointer-events-none h-4 w-4 text-slate-400' />}
                >
                  <select
                    name='qualification'
                    value={formData.qualification}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='appearance-none text-sm text-slate-900 dark:bg-slate-900 dark:text-white'
                  >
                    <option value=''>Select Qualification</option>
                    {QUALIFICATIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </FieldShell>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Specialization (Optional)
                </label>
                <FieldShell icon={Sparkles}>
                  <input
                    name='specialization'
                    type='text'
                    placeholder='e.g. Machine Learning, Cloud Computing'
                    value={formData.specialization}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
                  />
                </FieldShell>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Joining Date
                </label>
                <FieldShell icon={Calendar}>
                  <input
                    name='joiningDate'
                    type='date'
                    value={formData.joiningDate}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='text-sm text-slate-900 dark:text-white'
                  />
                </FieldShell>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                  Account Status
                </label>
                <FieldShell
                  icon={CheckCircle2}
                  trailing={<ChevronDown className='pointer-events-none h-4 w-4 text-slate-400' />}
                >
                  <select
                    name='status'
                    value={formData.status}
                    onChange={handleChange}
                    style={innerInputStyle}
                    className='appearance-none text-sm text-slate-900 dark:bg-slate-900 dark:text-white'
                  >
                    <option value='Active'>Active</option>
                    <option value='Inactive'>Inactive</option>
                  </select>
                </FieldShell>
              </div>
            </div>

            {!isEditMode && (
              <>
                <div className='border-b border-slate-100 pb-2 pt-1 dark:border-slate-800'>
                  <h3 className='text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'>
                    Initial Login Credentials
                  </h3>
                </div>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5'>
                  <div>
                    <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                      Initial Password <span className='text-rose-500'>*</span>
                    </label>
                    <FieldShell
                      icon={Lock}
                      hasError={errors.password}
                      trailing={
                        <button
                          type='button'
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className='no-touch-target text-slate-400 hover:text-slate-600'
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      }
                    >
                      <input
                        name='password'
                        type={showPassword ? 'text' : 'password'}
                        placeholder='Minimum 6 characters'
                        value={formData.password}
                        onChange={handleChange}
                        style={innerInputStyle}
                        className='text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
                      />
                    </FieldShell>
                    {errors.password && <p className='mt-1 text-xs font-medium text-rose-600'>{errors.password}</p>}
                  </div>

                  <div>
                    <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                      Confirm Password <span className='text-rose-500'>*</span>
                    </label>
                    <FieldShell
                      icon={Lock}
                      hasError={errors.confirmPassword}
                      trailing={
                        <button
                          type='button'
                          onClick={() => setShowConfirm((v) => !v)}
                          aria-label={showConfirm ? 'Hide password' : 'Show password'}
                          className='no-touch-target text-slate-400 hover:text-slate-600'
                        >
                          {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      }
                    >
                      <input
                        name='confirmPassword'
                        type={showConfirm ? 'text' : 'password'}
                        placeholder='Re-enter initial password'
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        style={innerInputStyle}
                        className='text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
                      />
                    </FieldShell>
                    {errors.confirmPassword && (
                      <p className='mt-1 text-xs font-medium text-rose-600'>{errors.confirmPassword}</p>
                    )}
                  </div>
                </div>
              </>
            )}

            <div className='flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-end'>
              <button
                type='button'
                onClick={() => navigate('/staff')}
                className='no-touch-target w-full justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto'
              >
                Cancel
              </button>
              <button
                type='submit'
                disabled={submitting}
                className='no-touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-50 sm:w-auto'
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className='animate-spin' />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    <span>{isEditMode ? 'Update Faculty' : 'Register Faculty Member'}</span>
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
