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
import AuthLogo3D from '../../common/AuthLogo3D';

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
 * Split editorial onboarding page styled with the project's signature
 * blue-indigo gradient left panel and clean slate/white right form card
 * (with full dark mode support). Distinct from the centered Login layout.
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
  const [academicOptions, setAcademicOptions] = useState(
    DEFAULT_ACADEMIC_OPTIONS
  );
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
    if (passwordStrength === 2) return 'bg-amber-400';
    if (passwordStrength === 3) return 'bg-indigo-600 dark:bg-indigo-400';
    return 'bg-slate-200 dark:bg-slate-700';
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
    <div className='sps-register-page grid min-h-[100dvh] w-full grid-cols-1 bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 lg:grid-cols-12'>
      <style>{`
        .sps-register-page {
          font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
          color-scheme: light;
        }
        .dark .sps-register-page {
          color-scheme: dark;
        }
        .sps-reg-panel-grid {
          background-image:
            linear-gradient(to right, rgba(255, 255, 255, 0.08) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.08) 1px, transparent 1px);
          background-size: 40px 40px;
        }
        /* High-specificity light/dark project inputs override mobile.css cleanly */
        .sps-register-page input.sps-reg-input,
        .sps-register-page select.sps-reg-select {
          width: 100% !important;
          height: 46px !important;
          min-height: 46px !important;
          background: #f8fafc !important;
          border: 1px solid #e2e8f0 !important;
          border-radius: 12px !important;
          padding: 0 14px !important;
          font-size: 14px !important;
          font-weight: 500 !important;
          color: #0f172a !important;
          outline: none !important;
          box-shadow: none !important;
          transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease !important;
        }
        .dark .sps-register-page input.sps-reg-input,
        .dark .sps-register-page select.sps-reg-select {
          background: #0f172a !important;
          border-color: #334155 !important;
          color: #f8fafc !important;
        }
        .sps-register-page select.sps-reg-select {
          appearance: none !important;
          -webkit-appearance: none !important;
          padding-right: 38px !important;
          cursor: pointer;
        }
        .sps-register-page select.sps-reg-select option {
          background: #ffffff;
          color: #0f172a;
        }
        .dark .sps-register-page select.sps-reg-select option {
          background: #0f172a;
          color: #f8fafc;
        }
        .sps-register-page input.sps-reg-input::placeholder {
          color: #94a3b8 !important;
          font-weight: 400 !important;
        }
        .sps-register-page input.sps-reg-input:hover,
        .sps-register-page select.sps-reg-select:hover {
          border-color: #cbd5e1 !important;
        }
        .dark .sps-register-page input.sps-reg-input:hover,
        .dark .sps-register-page select.sps-reg-select:hover {
          border-color: #475569 !important;
        }
        .sps-register-page input.sps-reg-input:focus,
        .sps-register-page select.sps-reg-select:focus {
          background: #ffffff !important;
          border-color: #4f46e5 !important;
          box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.14) !important;
        }
        .dark .sps-register-page input.sps-reg-input:focus,
        .dark .sps-register-page select.sps-reg-select:focus {
          background: #0f172a !important;
          border-color: #6366f1 !important;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.22) !important;
        }
        /* Flex wrapper for password fields avoids any icon/text collision */
        .sps-register-page .sps-reg-pw-box {
          display: flex;
          align-items: center;
          gap: 8px;
          height: 46px;
          width: 100%;
          padding: 0 8px 0 14px;
          border-radius: 12px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
        }
        .dark .sps-register-page .sps-reg-pw-box {
          background: #0f172a;
          border-color: #334155;
        }
        .sps-register-page .sps-reg-pw-box:hover {
          border-color: #cbd5e1;
        }
        .dark .sps-register-page .sps-reg-pw-box:hover {
          border-color: #475569;
        }
        .sps-register-page .sps-reg-pw-box:focus-within {
          background: #ffffff;
          border-color: #4f46e5;
          box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.14);
        }
        .dark .sps-register-page .sps-reg-pw-box:focus-within {
          background: #0f172a;
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.22);
        }
        .sps-register-page input.sps-reg-pw-input {
          flex: 1 1 0% !important;
          min-width: 0 !important;
          width: auto !important;
          height: 100% !important;
          min-height: 0 !important;
          padding: 0 !important;
          margin: 0 !important;
          border: none !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          outline: none !important;
          font-size: 14px !important;
          font-weight: 500 !important;
          color: #0f172a !important;
        }
        .dark .sps-register-page input.sps-reg-pw-input {
          color: #f8fafc !important;
        }
        .sps-register-page input.sps-reg-pw-input::placeholder {
          color: #94a3b8 !important;
          font-weight: 400 !important;
        }
        .sps-register-page input.sps-reg-input:-webkit-autofill,
        .sps-register-page input.sps-reg-pw-input:-webkit-autofill {
          -webkit-text-fill-color: #0f172a !important;
          -webkit-box-shadow: 0 0 0 1000px #f8fafc inset !important;
          box-shadow: 0 0 0 1000px #f8fafc inset !important;
        }
        .dark .sps-register-page input.sps-reg-input:-webkit-autofill,
        .dark .sps-register-page input.sps-reg-pw-input:-webkit-autofill {
          -webkit-text-fill-color: #f8fafc !important;
          -webkit-box-shadow: 0 0 0 1000px #0f172a inset !important;
          box-shadow: 0 0 0 1000px #0f172a inset !important;
        }
        .sps-register-page h1.sps-reg-heading {
          font-size: 1.52rem !important;
          line-height: 1.24 !important;
          letter-spacing: -0.025em !important;
        }
      `}</style>

      {/* LEFT EDITORIAL ONBOARDING PANEL (Signature Blue → Indigo Gradient) */}
      <aside className='relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-800 px-6 py-7 text-white lg:col-span-5 lg:px-12 lg:py-12 xl:px-14'>
        <div className='sps-reg-panel-grid pointer-events-none absolute inset-0 opacity-60' />
        <div className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/15 blur-[90px]' />
        <div className='pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-300/20 blur-[90px]' />

        {/* Brand */}
        <div className='relative z-10 flex items-center justify-between'>
          <Link
            to='/'
            className='inline-flex items-center gap-2.5 transition-opacity hover:opacity-90'
          >
            <span className='flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-sm'>
              <GraduationCap className='h-5 w-5' />
            </span>
            <span className='text-[15px] font-bold tracking-tight text-white'>
              SPS Onboarding
            </span>
          </Link>

          <Link
            to='/login'
            className='rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-[12px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25 lg:hidden'
          >
            Sign in
          </Link>
        </div>

        {/* Hero Copy */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className='relative z-10 mt-6 lg:my-auto lg:py-8'
        >
          {/* 3D Animated Application Logo */}
          <div className='mb-5 flex justify-center lg:justify-start'>
            <AuthLogo3D size='lg' variant='onDark' />
          </div>

          <span className='inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-blue-50 ring-1 ring-inset ring-white/25'>
            Student Registration
          </span>
          <h2 className='mt-4 text-[24px] font-bold leading-[1.2] tracking-[-0.025em] text-white lg:text-[34px]'>
            Start building your academic journey.
          </h2>
          <p className='mt-3 max-w-sm text-[13.5px] leading-relaxed text-blue-100 lg:text-[14.5px]'>
            One structured workspace for project teams, milestone tracking,
            faculty reviews, and final submissions.
          </p>

          {/* 3-Step Onboarding Rail (Desktop) */}
          <div className='mt-9 hidden space-y-5 lg:block'>
            {ONBOARDING_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className='flex items-start gap-4'>
                  <div className='relative flex flex-col items-center'>
                    <div className='flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-sm'>
                      <Icon className='h-4.5 w-4.5' />
                    </div>
                    {idx < ONBOARDING_STEPS.length - 1 && (
                      <div className='mt-2 h-6 w-px bg-white/25' />
                    )}
                  </div>
                  <div className='pt-0.5'>
                    <p className='text-[13.5px] font-semibold text-white'>
                      {step.title}
                    </p>
                    <p className='mt-0.5 text-[12.5px] leading-relaxed text-blue-100/90'>
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Bottom Switch Hint (Desktop) */}
        <div className='relative z-10 hidden items-center justify-between border-t border-white/20 pt-6 lg:flex'>
          <span className='inline-flex items-center gap-2 text-[12px] text-blue-100'>
            <ShieldCheck className='h-4 w-4 text-white' />
            Verified email onboarding
          </span>
          <Link
            to='/login'
            className='text-[13px] font-semibold text-white transition-opacity hover:opacity-85'
          >
            Sign in instead →
          </Link>
        </div>
      </aside>

      {/* RIGHT CLEAN SLATE / WHITE REGISTRATION FORM PANEL */}
      <main className='flex flex-1 items-center justify-center bg-slate-50 px-4 py-8 dark:bg-slate-950 sm:px-8 lg:col-span-7 lg:px-14 lg:py-12'>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className='w-full max-w-[540px] rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)] sm:p-9'
        >
          <div className='mb-7'>
            <h1 className='sps-reg-heading font-bold text-slate-900 dark:text-white'>
              Create your student account
            </h1>
            <p className='mt-1.5 text-[13.5px] text-slate-500 dark:text-slate-400'>
              Complete your profile details below. We will email a 6-digit OTP
              to verify your address.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className='space-y-6'>
            {/* Section 01: Personal Identity */}
            <div className='space-y-4'>
              <div className='flex items-center gap-2.5'>
                <span className='flex h-5 w-5 items-center justify-center rounded-md bg-indigo-50 text-[10.5px] font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'>
                  1
                </span>
                <span className='text-[11.5px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400'>
                  Personal Details
                </span>
                <div className='h-px flex-1 bg-slate-200/80 dark:bg-slate-800' />
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <label
                    htmlFor='reg-name'
                    className='block text-[12px] font-semibold text-slate-700 dark:text-slate-300'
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
                    className='block text-[12px] font-semibold text-slate-700 dark:text-slate-300'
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
                  <span className='flex h-5 w-5 items-center justify-center rounded-md bg-indigo-50 text-[10.5px] font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'>
                    2
                  </span>
                  <span className='text-[11.5px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400'>
                    Academic Profile
                  </span>
                  {optionsLoading && (
                    <span className='text-[11px] font-medium text-indigo-600 dark:text-indigo-300'>
                      Syncing...
                    </span>
                  )}
                  <div className='h-px flex-1 bg-slate-200/80 dark:bg-slate-800' />
                </div>

                <div className='space-y-1.5'>
                  <label
                    htmlFor='reg-department'
                    className='block text-[12px] font-semibold text-slate-700 dark:text-slate-300'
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
                      className='block text-[12px] font-semibold text-slate-700 dark:text-slate-300'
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
                      className='block text-[12px] font-semibold text-slate-700 dark:text-slate-300'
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
                <span className='flex h-5 w-5 items-center justify-center rounded-md bg-indigo-50 text-[10.5px] font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'>
                  3
                </span>
                <span className='text-[11.5px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400'>
                  Account Security
                </span>
                <div className='h-px flex-1 bg-slate-200/80 dark:bg-slate-800' />
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <label
                    htmlFor='reg-password'
                    className='block text-[12px] font-semibold text-slate-700 dark:text-slate-300'
                  >
                    Password <span className='text-rose-500'>*</span>
                  </label>
                  <div className='sps-reg-pw-box'>
                    <input
                      id='reg-password'
                      name='password'
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formData.password}
                      onChange={handleChange}
                      placeholder='Create password'
                      className='sps-reg-pw-input'
                    />
                    <button
                      type='button'
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      className='no-touch-target flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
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
                    className='block text-[12px] font-semibold text-slate-700 dark:text-slate-300'
                  >
                    Confirm Password <span className='text-rose-500'>*</span>
                  </label>
                  <div className='sps-reg-pw-box'>
                    <input
                      id='reg-confirm-password'
                      name='confirmPassword'
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder='Repeat password'
                      className='sps-reg-pw-input'
                    />
                    <button
                      type='button'
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? 'Hide password' : 'Show password'
                      }
                      className='no-touch-target flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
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

              {/* Password Strength Meter (Indigo / Amber / Rose) */}
              <AnimatePresence>
                {formData.password && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className='overflow-hidden'
                  >
                    <div className='space-y-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60'>
                      <div className='flex items-center justify-between text-[11px] font-semibold'>
                        <span className='text-slate-500 dark:text-slate-400'>
                          Password strength
                        </span>
                        <span
                          className={
                            passwordStrength === 3
                              ? 'text-indigo-600 dark:text-indigo-300'
                              : passwordStrength === 2
                                ? 'text-amber-600 dark:text-amber-300'
                                : 'text-rose-600 dark:text-rose-300'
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
                                : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                      <div className='flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500 dark:text-slate-400'>
                        <span
                          className={
                            passwordChecks.length
                              ? 'font-semibold text-indigo-600 dark:text-indigo-300'
                              : ''
                          }
                        >
                          • 8+ characters
                        </span>
                        <span
                          className={
                            passwordChecks.uppercase && passwordChecks.lowercase
                              ? 'font-semibold text-indigo-600 dark:text-indigo-300'
                              : ''
                          }
                        >
                          • Upper &amp; lowercase
                        </span>
                        <span
                          className={
                            passwordChecks.number && passwordChecks.special
                              ? 'font-semibold text-indigo-600 dark:text-indigo-300'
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
              className='no-touch-target flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-[14.5px] font-semibold text-white shadow-md shadow-indigo-500/25 transition-all hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60'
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

          <p className='mt-6 text-center text-[13px] text-slate-500 dark:text-slate-400'>
            Already have an account?{' '}
            <Link
              to='/login'
              className='font-semibold text-indigo-600 transition-colors hover:text-indigo-700 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300'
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
