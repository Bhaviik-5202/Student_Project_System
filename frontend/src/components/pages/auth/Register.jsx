import { useState, memo, useCallback, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';
import {
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  UserRound,
  MailCheck,
  BookOpenCheck,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { VALIDATION_RULES } from '../../../utils/constants';
import api from '../../../utils/api';

const DEFAULT_ACADEMIC_OPTIONS = {
  departments: [
    'Computer Engineering',
    'Information Technology',
    'Electronics & Communication',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'AI & Data Science',
  ],
  semesters: [
    'Semester 1',
    'Semester 2',
    'Semester 3',
    'Semester 4',
    'Semester 5',
    'Semester 6',
    'Semester 7',
    'Semester 8',
  ],
  academicYears: ['2024-25', '2025-26', '2026-27', '2027-28'],
};

const ONBOARDING_STEPS = [
  {
    icon: UserRound,
    title: 'Identity & email',
    desc: 'Enter your full name and valid university email address.',
  },
  {
    icon: BookOpenCheck,
    title: 'Academic cohort',
    desc: 'Choose your department, active semester, and academic year.',
  },
  {
    icon: MailCheck,
    title: 'Quick OTP verification',
    desc: 'Confirm your 6-digit code to activate your student workspace.',
  },
];

/**
 * Register Component
 * Editorial split-panel onboarding page in midnight-navy, crisp white, and indigo-violet accents.
 * Visually distinct from the centered minimal Login screen while preserving every field,
 * live academic-options API fetch, password strength checker, validation, and OTP redirect.
 */
const Register = memo(() => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    department: '',
    semester: '',
    academicYear: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [academicOptions, setAcademicOptions] = useState(DEFAULT_ACADEMIC_OPTIONS);
  const [optionsLoading, setOptionsLoading] = useState(false);

  const { register, isLoading: loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const fetchOptions = async () => {
      try {
        setOptionsLoading(true);
        const res = await api.get('/auth/academic-options');
        if (isMounted && res && res.data) {
          setAcademicOptions({
            departments:
              res.data.departments || DEFAULT_ACADEMIC_OPTIONS.departments,
            semesters: res.data.semesters || DEFAULT_ACADEMIC_OPTIONS.semesters,
            academicYears:
              res.data.academicYears || DEFAULT_ACADEMIC_OPTIONS.academicYears,
          });
        }
      } catch (err) {
        console.warn('Academic options fallback in use:', err.message);
      } finally {
        if (isMounted) setOptionsLoading(false);
      }
    };
    fetchOptions();
    return () => {
      isMounted = false;
    };
  }, []);

  const passwordChecks = useMemo(() => {
    const pass = formData.password;
    return {
      length: pass.length >= 8,
      uppercase: /[A-Z]/.test(pass),
      lowercase: /[a-z]/.test(pass),
      number: /\d/.test(pass),
      special: /[@$!%*?&]/.test(pass),
    };
  }, [formData.password]);

  const isPasswordValid = useMemo(
    () => Object.values(passwordChecks).every(Boolean),
    [passwordChecks]
  );

  const passwordStrength = useMemo(() => {
    let score = 0;
    if (passwordChecks.length) score++;
    if (passwordChecks.uppercase && passwordChecks.lowercase) score++;
    if (passwordChecks.number && passwordChecks.special) score++;
    return score;
  }, [passwordChecks]);

  const strengthColor = useMemo(() => {
    if (passwordStrength === 1) return 'bg-rose-500';
    if (passwordStrength === 2) return 'bg-amber-500';
    if (passwordStrength === 3) return 'bg-[#4F46E5]';
    return 'bg-slate-200';
  }, [passwordStrength]);

  const strengthText = useMemo(() => {
    if (passwordStrength === 1) return 'Weak';
    if (passwordStrength === 2) return 'Fair';
    if (passwordStrength === 3) return 'Strong';
    return 'Very weak';
  }, [passwordStrength]);

  const handleChange = useCallback((e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      if (formData.name.trim().length < 2) {
        toast.error('Full Name must be at least 2 characters long');
        return;
      }
      if (!VALIDATION_RULES.EMAIL.test(formData.email.trim())) {
        toast.error('Please enter a valid email address');
        return;
      }
      if (formData.role === 'student') {
        if (!formData.department) {
          toast.error('Please select your Department');
          return;
        }
        if (!formData.semester) {
          toast.error('Please select your Semester');
          return;
        }
        if (!formData.academicYear) {
          toast.error('Please select your Academic Year');
          return;
        }
      }
      if (!isPasswordValid) {
        toast.error('Password does not meet all security requirements');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }

      try {
        const payload = {
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
          role: 'student',
          department: formData.department,
          semester: formData.semester,
          academicYear: formData.academicYear,
        };

        const res = await register(payload);
        if (res && res.success) {
          toast.success(
            res.message || 'Registration successful! Verification code sent.'
          );
          navigate(
            `/verify-otp?email=${encodeURIComponent(formData.email.trim())}`
          );
        } else {
          toast.error(res?.message || 'Registration failed. Please try again.');
        }
      } catch (error) {
        console.error('Registration error:', error);
        toast.error('An unexpected error occurred. Please try again.');
      }
    },
    [formData, register, navigate, isPasswordValid]
  );

  return (
    <div className='sps-register-page grid min-h-[100dvh] w-full grid-cols-1 bg-white text-[#0F172A] lg:grid-cols-12'>
      <style>{`
        .sps-register-page {
          font-family: 'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        }
        .sps-reg-panel-grid {
          background-image:
            linear-gradient(to right, rgba(255, 255, 255, 0.045) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
          background-size: 40px 40px;
        }
        .sps-reg-input,
        .sps-reg-select {
          width: 100% !important;
          height: 46px !important;
          min-height: 46px !important;
          background: #FFFFFF !important;
          border: 1px solid #E2E8F0 !important;
          border-radius: 12px !important;
          padding-top: 0 !important;
          padding-bottom: 0 !important;
          padding-left: 14px !important;
          padding-right: 14px !important;
          font-size: 14px !important;
          font-weight: 500 !important;
          color: #0F172A !important;
          outline: none !important;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
          transition: all 0.18s ease !important;
        }
        .sps-reg-select {
          appearance: none !important;
          -webkit-appearance: none !important;
          padding-right: 38px !important;
          cursor: pointer;
        }
        .sps-reg-pw {
          padding-right: 42px !important;
        }
        .sps-reg-input::placeholder {
          color: #94A3B8 !important;
          font-weight: 400 !important;
        }
        .sps-reg-input:hover,
        .sps-reg-select:hover {
          border-color: #CBD5E1 !important;
        }
        .sps-reg-input:focus,
        .sps-reg-select:focus {
          border-color: #4F46E5 !important;
          box-shadow: 0 0 0 3.5px rgba(79, 70, 229, 0.14) !important;
        }
        .sps-reg-input:-webkit-autofill,
        .sps-reg-input:-webkit-autofill:hover,
        .sps-reg-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #0F172A !important;
          -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
          box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        }
        .sps-reg-heading {
          font-size: 1.55rem !important;
          line-height: 1.22 !important;
          letter-spacing: -0.025em !important;
        }
      `}</style>

      {/* LEFT EDITORIAL ONBOARDING PANEL (Midnight Navy + Subtle Indigo/Violet Aura) */}
      <aside className='relative flex flex-col justify-between overflow-hidden bg-[#0B1221] px-6 py-7 text-white lg:col-span-5 lg:px-12 lg:py-12 xl:px-14'>
        <div className='sps-reg-panel-grid pointer-events-none absolute inset-0 opacity-70' />
        <div className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-[95px]' />
        <div className='pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet-500/15 blur-[95px]' />

        {/* Brand */}
        <div className='relative z-10 flex items-center justify-between'>
          <Link
            to='/'
            className='inline-flex items-center gap-2.5 transition-opacity hover:opacity-90'
          >
            <span className='flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 ring-1 ring-inset ring-indigo-400/30'>
              <GraduationCap className='h-5 w-5' />
            </span>
            <span className='text-[15px] font-bold tracking-tight text-white'>
              SPS Onboarding
            </span>
          </Link>

          <Link
            to='/login'
            className='rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[12px] font-semibold text-slate-200 transition-colors hover:bg-white/10 lg:hidden'
          >
            Sign in
          </Link>
        </div>

        {/* Hero Copy */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className='relative z-10 mt-6 lg:my-auto lg:py-10'
        >
          <span className='inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-indigo-300 ring-1 ring-inset ring-indigo-400/25'>
            Student Registration
          </span>
          <h2 className='mt-4 text-[24px] font-bold leading-[1.2] tracking-[-0.025em] text-white lg:text-[34px]'>
            Start building your academic journey.
          </h2>
          <p className='mt-3 max-w-sm text-[13.5px] leading-relaxed text-slate-400 lg:text-[14.5px]'>
            One structured workspace for project teams, milestone tracking,
            faculty reviews, and final submissions.
          </p>

          {/* 3-Step Onboarding Rail (Desktop & Tablet) */}
          <div className='mt-9 hidden space-y-5 lg:block'>
            {ONBOARDING_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className='flex items-start gap-4'>
                  <div className='relative flex flex-col items-center'>
                    <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-indigo-300 ring-1 ring-inset ring-white/10'>
                      <Icon className='h-4.5 w-4.5' />
                    </div>
                    {idx < ONBOARDING_STEPS.length - 1 && (
                      <div className='mt-2 h-6 w-px bg-white/12' />
                    )}
                  </div>
                  <div className='pt-0.5'>
                    <p className='text-[13.5px] font-semibold text-white'>
                      {step.title}
                    </p>
                    <p className='mt-0.5 text-[12.5px] leading-relaxed text-slate-400'>
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Bottom Switch Hint (Desktop) */}
        <div className='relative z-10 hidden items-center justify-between border-t border-white/10 pt-6 lg:flex'>
          <span className='inline-flex items-center gap-2 text-[12px] text-slate-400'>
            <ShieldCheck className='h-4 w-4 text-indigo-400' />
            Verified email onboarding
          </span>
          <Link
            to='/login'
            className='text-[13px] font-semibold text-indigo-300 transition-colors hover:text-white'
          >
            Sign in instead →
          </Link>
        </div>
      </aside>

      {/* RIGHT SPACIOUS REGISTRATION FORM PANEL */}
      <main className='flex flex-1 items-center justify-center bg-[#F8FAFC] px-4 py-8 sm:px-8 lg:col-span-7 lg:px-14 lg:py-12'>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className='w-full max-w-[540px] rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_14px_40px_-20px_rgba(15,23,42,0.08)] sm:p-9'
        >
          <div className='mb-7'>
            <h1 className='sps-reg-heading font-bold text-[#0F172A]'>
              Create your student account
            </h1>
            <p className='mt-1.5 text-[13.5px] text-slate-500'>
              Complete your profile details below. We will email a 6-digit OTP
              to verify your address.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className='space-y-6'>
            {/* Section 01: Personal Identity */}
            <div className='space-y-4'>
              <div className='flex items-center gap-2.5'>
                <span className='flex h-5 w-5 items-center justify-center rounded-md bg-indigo-50 text-[10.5px] font-bold text-indigo-600'>
                  1
                </span>
                <span className='text-[11.5px] font-bold uppercase tracking-[0.08em] text-slate-500'>
                  Personal Details
                </span>
                <div className='h-px flex-1 bg-slate-100' />
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <label
                    htmlFor='reg-name'
                    className='block text-[12px] font-semibold text-slate-700'
                  >
                    Full Name <span className='text-rose-500'>*</span>
                  </label>
                  <input
                    id='reg-name'
                    name='name'
                    type='text'
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder='e.g. Aarav Patel'
                    className='sps-reg-input'
                  />
                </div>

                <div className='space-y-1.5'>
                  <label
                    htmlFor='reg-email'
                    className='block text-[12px] font-semibold text-slate-700'
                  >
                    Email Address <span className='text-rose-500'>*</span>
                  </label>
                  <input
                    id='reg-email'
                    name='email'
                    type='email'
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder='student@university.edu'
                    className='sps-reg-input'
                  />
                </div>
              </div>
            </div>

            {/* Section 02: Academic Profile */}
            {formData.role === 'student' && (
              <div className='space-y-4'>
                <div className='flex items-center gap-2.5'>
                  <span className='flex h-5 w-5 items-center justify-center rounded-md bg-indigo-50 text-[10.5px] font-bold text-indigo-600'>
                    2
                  </span>
                  <span className='text-[11.5px] font-bold uppercase tracking-[0.08em] text-slate-500'>
                    Academic Profile
                  </span>
                  {optionsLoading && (
                    <span className='text-[11px] font-medium text-indigo-500'>
                      Syncing...
                    </span>
                  )}
                  <div className='h-px flex-1 bg-slate-100' />
                </div>

                <div className='space-y-1.5'>
                  <label
                    htmlFor='reg-department'
                    className='block text-[12px] font-semibold text-slate-700'
                  >
                    Department <span className='text-rose-500'>*</span>
                  </label>
                  <div className='relative'>
                    <select
                      id='reg-department'
                      name='department'
                      required
                      value={formData.department}
                      onChange={handleChange}
                      className='sps-reg-select'
                    >
                      <option value=''>Select Department</option>
                      {academicOptions.departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className='pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                  </div>
                </div>

                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <label
                      htmlFor='reg-semester'
                      className='block text-[12px] font-semibold text-slate-700'
                    >
                      Semester <span className='text-rose-500'>*</span>
                    </label>
                    <div className='relative'>
                      <select
                        id='reg-semester'
                        name='semester'
                        required
                        value={formData.semester}
                        onChange={handleChange}
                        className='sps-reg-select'
                      >
                        <option value=''>Select Semester</option>
                        {academicOptions.semesters.map((sem) => (
                          <option key={sem} value={sem}>
                            {sem}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className='pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                    </div>
                  </div>

                  <div className='space-y-1.5'>
                    <label
                      htmlFor='reg-academicYear'
                      className='block text-[12px] font-semibold text-slate-700'
                    >
                      Academic Year <span className='text-rose-500'>*</span>
                    </label>
                    <div className='relative'>
                      <select
                        id='reg-academicYear'
                        name='academicYear'
                        required
                        value={formData.academicYear}
                        onChange={handleChange}
                        className='sps-reg-select'
                      >
                        <option value=''>Select Year</option>
                        {academicOptions.academicYears.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className='pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Section 03: Security */}
            <div className='space-y-4'>
              <div className='flex items-center gap-2.5'>
                <span className='flex h-5 w-5 items-center justify-center rounded-md bg-indigo-50 text-[10.5px] font-bold text-indigo-600'>
                  3
                </span>
                <span className='text-[11.5px] font-bold uppercase tracking-[0.08em] text-slate-500'>
                  Account Security
                </span>
                <div className='h-px flex-1 bg-slate-100' />
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <label
                    htmlFor='reg-password'
                    className='block text-[12px] font-semibold text-slate-700'
                  >
                    Password <span className='text-rose-500'>*</span>
                  </label>
                  <div className='relative flex items-center'>
                    <input
                      id='reg-password'
                      name='password'
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formData.password}
                      onChange={handleChange}
                      placeholder='Create password'
                      className='sps-reg-input sps-reg-pw'
                    />
                    <button
                      type='button'
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      className='no-touch-target absolute right-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700'
                    >
                      {showPassword ? (
                        <EyeOff className='h-4 w-4' />
                      ) : (
                        <Eye className='h-4 w-4' />
                      )}
                    </button>
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <label
                    htmlFor='reg-confirm-password'
                    className='block text-[12px] font-semibold text-slate-700'
                  >
                    Confirm Password <span className='text-rose-500'>*</span>
                  </label>
                  <div className='relative flex items-center'>
                    <input
                      id='reg-confirm-password'
                      name='confirmPassword'
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder='Repeat password'
                      className='sps-reg-input sps-reg-pw'
                    />
                    <button
                      type='button'
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? 'Hide password' : 'Show password'
                      }
                      className='no-touch-target absolute right-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700'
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

              {/* Password Strength Meter (Indigo/Amber/Rose — no green primary) */}
              <AnimatePresence>
                {formData.password && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className='overflow-hidden'
                  >
                    <div className='rounded-xl border border-slate-100 bg-slate-50/80 p-3 space-y-2'>
                      <div className='flex items-center justify-between text-[11px] font-semibold'>
                        <span className='text-slate-500'>Password strength</span>
                        <span
                          className={
                            passwordStrength === 3
                              ? 'text-[#4F46E5]'
                              : passwordStrength === 2
                                ? 'text-amber-600'
                                : 'text-rose-600'
                          }
                        >
                          {strengthText}
                        </span>
                      </div>
                      <div className='flex h-1.5 gap-1.5'>
                        {[1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className={`h-full flex-1 rounded-full transition-colors duration-300 ${
                              passwordStrength >= i
                                ? strengthColor
                                : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <div className='flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium text-slate-400'>
                        <span
                          className={
                            passwordChecks.length ? 'text-indigo-600 font-semibold' : ''
                          }
                        >
                          • 8+ characters
                        </span>
                        <span
                          className={
                            passwordChecks.uppercase && passwordChecks.lowercase
                              ? 'text-indigo-600 font-semibold'
                              : ''
                          }
                        >
                          • Upper &amp; lowercase
                        </span>
                        <span
                          className={
                            passwordChecks.number && passwordChecks.special
                              ? 'text-indigo-600 font-semibold'
                              : ''
                          }
                        >
                          • Number &amp; symbol
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Submit Button */}
            <motion.button
              type='submit'
              disabled={loading}
              whileTap={!loading ? { scale: 0.985 } : undefined}
              className='no-touch-target flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] text-[14.5px] font-semibold text-white shadow-sm shadow-indigo-500/20 transition-all hover:bg-[#4338CA] disabled:opacity-60'
            >
              {loading ? (
                <>
                  <span className='h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white' />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className='h-4 w-4' />
                </>
              )}
            </motion.button>
          </form>

          <p className='mt-6 text-center text-[13px] text-slate-500'>
            Already have an account?{' '}
            <Link
              to='/login'
              className='font-semibold text-[#4F46E5] transition-colors hover:text-[#3730A3] hover:underline'
            >
              Sign in
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
});

Register.displayName = 'Register';

export default Register;
