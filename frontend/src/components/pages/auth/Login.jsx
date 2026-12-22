import { useState, useEffect, useCallback, memo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  GraduationCap,
  Shield,
  ArrowRight,
  Check,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { VALIDATION_RULES } from '../../../utils/constants';
import AuthLogo3D from '../../common/AuthLogo3D';

const AnimatedCheck = () => (
  <svg viewBox='0 0 24 24' className='h-5 w-5' fill='none' aria-hidden='true'>
    <motion.path
      d='M5 12.5L9.8 17.3L19.5 7.5'
      stroke='#FFFFFF'
      strokeWidth='2.7'
      strokeLinecap='round'
      strokeLinejoin='round'
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    />
  </svg>
);

/**
 * Login Component
 * Centered minimal SaaS authentication screen aligned with the project's
 * signature slate / white / blue-indigo theme (with full dark mode support).
 * Uses flex-row input wrappers and scoped checkbox/label overrides to prevent
 * icon/placeholder overlap and keep "Remember me" cleanly on one line on mobile.
 */
const Login = memo(({ forceAdminMode = false }) => {
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem('sps_remembered_email') || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem('sps_remembered_email'));
    } catch {
      return false;
    }
  });
  const [submitState, setSubmitState] = useState('idle'); // 'idle' | 'loading' | 'success'
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isAdminLoginMode, setIsAdminLoginMode] = useState(
    forceAdminMode ||
      location.pathname === '/super-admin/login' ||
      location.pathname === '/admin/login' ||
      location.search.includes('admin=true')
  );

  // Secret shortcut Ctrl + Shift + A to toggle Super Admin portal mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        (e.key === 'A' || e.key === 'a')
      ) {
        e.preventDefault();
        setIsAdminLoginMode((prev) => {
          const next = !prev;
          if (next) toast.success('Super Admin Login Entry Activated');
          else toast('Standard Portal Login View');
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (submitState !== 'idle') return;
      setError('');

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        setError('Please enter both your email and password.');
        toast.error('Please fill in all fields');
        return;
      }
      if (!VALIDATION_RULES.EMAIL.test(trimmedEmail)) {
        setError('Please enter a valid email address.');
        toast.error('Please enter a valid email address');
        return;
      }

      setSubmitState('loading');
      try {
        const result = await login(trimmedEmail, password);
        if (result.success) {
          if (rememberMe) {
            localStorage.setItem('sps_remembered_email', trimmedEmail);
          } else {
            localStorage.removeItem('sps_remembered_email');
          }
          setSubmitState('success');
          toast.success('Signed in successfully! Redirecting...');
          setTimeout(() => navigate('/dashboard'), 600);
        } else if (result.isUnverified) {
          setSubmitState('idle');
          toast.error(result.message || 'Please verify your email OTP first.');
          navigate('/verify-otp', { state: { email: trimmedEmail } });
        } else {
          setSubmitState('idle');
          setError(result.message || 'Invalid credentials. Please try again.');
          toast.error(result.message || 'Login failed. Please try again.');
        }
      } catch (err) {
        console.error('Login submit error:', err);
        setSubmitState('idle');
        setError('An unexpected error occurred. Please try again.');
        toast.error('An unexpected error occurred. Please try again.');
      }
    },
    [email, password, rememberMe, submitState, login, navigate]
  );

  return (
    <div className='sps-login-page relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100'>
      <style>{`
        .sps-login-page {
          font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
          color-scheme: light;
        }
        .dark .sps-login-page {
          color-scheme: dark;
        }
        .sps-login-grid {
          background-image:
            linear-gradient(to right, rgba(79, 70, 229, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(79, 70, 229, 0.055) 1px, transparent 1px);
          background-size: 46px 46px;
        }
        .dark .sps-login-grid {
          background-image:
            linear-gradient(to right, rgba(129, 140, 248, 0.07) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(129, 140, 248, 0.07) 1px, transparent 1px);
        }
        /* Flex container prevents leading/trailing icons from overlapping text */
        .sps-login-page .sps-login-field {
          display: flex;
          align-items: center;
          gap: 11px;
          height: 48px;
          width: 100%;
          padding: 0 14px;
          border-radius: 12px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
        }
        .dark .sps-login-page .sps-login-field {
          background: #0f172a;
          border-color: #334155;
        }
        .sps-login-page .sps-login-field:hover {
          border-color: #cbd5e1;
        }
        .dark .sps-login-page .sps-login-field:hover {
          border-color: #475569;
        }
        .sps-login-page .sps-login-field:focus-within {
          background: #ffffff;
          border-color: #4f46e5;
          box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.14);
        }
        .dark .sps-login-page .sps-login-field:focus-within {
          background: #0f172a;
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.22);
        }
        /* High-specificity reset defeats mobile.css global input padding rules */
        .sps-login-page input.sps-login-field-input {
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
          font-size: 14.5px !important;
          font-weight: 500 !important;
          color: #0f172a !important;
          caret-color: #4f46e5 !important;
        }
        .dark .sps-login-page input.sps-login-field-input {
          color: #f8fafc !important;
          caret-color: #818cf8 !important;
        }
        .sps-login-page input.sps-login-field-input::placeholder {
          color: #94a3b8 !important;
          font-weight: 400 !important;
        }
        .sps-login-page input.sps-login-field-input:-webkit-autofill,
        .sps-login-page input.sps-login-field-input:-webkit-autofill:hover,
        .sps-login-page input.sps-login-field-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #0f172a !important;
          -webkit-box-shadow: 0 0 0 1000px #f8fafc inset !important;
          box-shadow: 0 0 0 1000px #f8fafc inset !important;
          transition: background-color 5000s ease-in-out 0s !important;
        }
        .dark .sps-login-page input.sps-login-field-input:-webkit-autofill,
        .dark .sps-login-page input.sps-login-field-input:-webkit-autofill:hover,
        .dark .sps-login-page input.sps-login-field-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #f8fafc !important;
          -webkit-box-shadow: 0 0 0 1000px #0f172a inset !important;
          box-shadow: 0 0 0 1000px #0f172a inset !important;
        }
        /* Defeat mobile.css label { display: block } & input { min-height: 44px } */
        .sps-login-page label.sps-login-remember {
          display: inline-flex !important;
          flex-direction: row !important;
          flex-wrap: nowrap !important;
          align-items: center !important;
          gap: 8px !important;
          margin: 0 !important;
          padding: 0 !important;
          font-size: 13px !important;
          line-height: 1.25 !important;
          white-space: nowrap !important;
          cursor: pointer;
          user-select: none;
        }
        .sps-login-page input.sps-login-check {
          appearance: none;
          -webkit-appearance: none;
          display: block !important;
          width: 18px !important;
          height: 18px !important;
          min-width: 18px !important;
          min-height: 18px !important;
          max-width: 18px !important;
          max-height: 18px !important;
          flex-shrink: 0 !important;
          padding: 0 !important;
          margin: 0 !important;
          border-radius: 5px !important;
          border: 1.5px solid #cbd5e1 !important;
          background: #ffffff !important;
          cursor: pointer;
          transition: all 0.16s ease;
        }
        .dark .sps-login-page input.sps-login-check {
          border-color: #475569 !important;
          background: #0f172a !important;
        }
        .sps-login-page input.sps-login-check:checked {
          background: #4f46e5 !important;
          border-color: #4f46e5 !important;
        }
        .sps-login-page h1.sps-login-title {
          font-size: 1.625rem !important;
          line-height: 1.22 !important;
          letter-spacing: -0.025em !important;
        }
      `}</style>

      {/* Project Blueprint Grid & Soft Indigo/Blue Ambient Glows */}
      <div className='sps-login-grid pointer-events-none fixed inset-0' />
      <div className='pointer-events-none fixed -top-36 left-1/2 h-[380px] w-[760px] -translate-x-1/2 rounded-full bg-indigo-500/[0.10] blur-[110px] dark:bg-indigo-500/[0.14]' />
      <div className='pointer-events-none fixed -bottom-32 -right-24 h-[340px] w-[340px] rounded-full bg-blue-500/[0.10] blur-[100px] dark:bg-blue-500/[0.12]' />

      {/* Minimal Top Bar */}
      <header className='sps-login-topbar relative z-10 flex h-16 w-full items-center justify-between px-5 sm:px-8'>
        <Link
          to='/'
          className='inline-flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-85 dark:text-white'
        >
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md ${
              isAdminLoginMode
                ? 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/25'
                : 'bg-gradient-to-br from-blue-600 to-indigo-600 shadow-indigo-500/25'
            }`}
          >
            {isAdminLoginMode ? (
              <Shield className='h-4.5 w-4.5' />
            ) : (
              <GraduationCap className='h-4.5 w-4.5' />
            )}
          </span>
          <span className='text-[15px] font-bold tracking-tight'>
            Student Project System
          </span>
        </Link>

        {!isAdminLoginMode && (
          <Link
            to='/register'
            className='hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-semibold text-slate-700 shadow-xs transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300'
          >
            Create account
            <ArrowRight className='h-3.5 w-3.5' />
          </Link>
        )}
      </header>

      {/* Centered Clean Project Card */}
      <main className='relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:py-12'>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className='w-full max-w-[432px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-24px_rgba(15,23,42,0.18)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)]'
        >
          {/* Signature Blue-Indigo top accent bar */}
          <div
            className={`h-1 w-full ${
              isAdminLoginMode
                ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500'
                : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500'
            }`}
          />

          <div className='px-6 pb-8 pt-6 sm:px-9 sm:pt-7'>
            {/* 3D Animated Application Logo */}
            <div className='mb-4 flex justify-center'>
              <AuthLogo3D
                size='md'
                variant={isAdminLoginMode ? 'admin' : 'default'}
              />
            </div>

            {/* Eyebrow & Heading */}
            <div className='mb-7 text-center'>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] ${
                  isAdminLoginMode
                    ? 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25'
                    : 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isAdminLoginMode ? 'bg-amber-500' : 'bg-indigo-600 dark:bg-indigo-400'
                  }`}
                />
                {isAdminLoginMode ? 'Restricted Console' : 'Academic Workspace'}
              </span>

              <h1 className='sps-login-title mt-3 font-bold text-slate-900 dark:text-white'>
                {isAdminLoginMode ? 'Administrator sign in' : 'Sign in to SPS'}
              </h1>
              <p className='mt-1.5 text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400'>
                {isAdminLoginMode
                  ? 'Authorized personnel credentials required.'
                  : 'Access your projects, schedules, and faculty reviews.'}
              </p>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  key='login-error-banner'
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  role='alert'
                  className='mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                >
                  <AlertCircle className='mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400' />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} noValidate className='space-y-4'>
              {/* Email Field (Flex row — zero overlap) */}
              <div className='space-y-1.5'>
                <label
                  htmlFor='login-email'
                  className='block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300'
                >
                  Email address
                </label>
                <div className='sps-login-field'>
                  <Mail
                    className='h-[18px] w-[18px] shrink-0 text-slate-400 dark:text-slate-500'
                    aria-hidden='true'
                  />
                  <input
                    id='login-email'
                    type='email'
                    required
                    autoComplete='email'
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder='you@university.edu'
                    className='sps-login-field-input'
                  />
                </div>
              </div>

              {/* Password Field (Flex row — zero overlap) */}
              <div className='space-y-1.5'>
                <label
                  htmlFor='login-password'
                  className='block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300'
                >
                  Password
                </label>
                <div className='sps-login-field'>
                  <Lock
                    className='h-[18px] w-[18px] shrink-0 text-slate-400 dark:text-slate-500'
                    aria-hidden='true'
                  />
                  <input
                    id='login-password'
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete='current-password'
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder='Enter your password'
                    className='sps-login-field-input'
                  />
                  <button
                    type='button'
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className='no-touch-target -mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  >
                    {showPassword ? (
                      <EyeOff className='h-[18px] w-[18px]' />
                    ) : (
                      <Eye className='h-[18px] w-[18px]' />
                    )}
                  </button>
                </div>
              </div>

              {/* Single-line Remember me + Forgot password row */}
              <div className='flex flex-nowrap items-center justify-between gap-3 pt-1'>
                <label
                  htmlFor='remember-me'
                  className='sps-login-remember font-medium text-slate-600 dark:text-slate-300'
                >
                  <span className='relative inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center'>
                    <input
                      id='remember-me'
                      name='remember-me'
                      type='checkbox'
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className='sps-login-check'
                    />
                    {rememberMe && (
                      <Check
                        className='pointer-events-none absolute h-3 w-3 stroke-[3] text-white'
                        aria-hidden='true'
                      />
                    )}
                  </span>
                  <span>Remember me</span>
                </label>

                <Link
                  to='/forgot-password'
                  className='shrink-0 whitespace-nowrap text-[12.5px] font-semibold text-indigo-600 transition-colors hover:text-indigo-700 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300'
                >
                  Forgot password?
                </Link>
              </div>

              {/* Primary Project CTA */}
              <motion.button
                type='submit'
                disabled={submitState !== 'idle'}
                whileTap={submitState === 'idle' ? { scale: 0.985 } : undefined}
                className={`no-touch-target mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[14.5px] font-semibold text-white shadow-md transition-all disabled:opacity-85 ${
                  isAdminLoginMode
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/25 hover:from-amber-600 hover:to-orange-700'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-indigo-500/25 hover:from-blue-700 hover:to-indigo-700'
                }`}
              >
                <AnimatePresence mode='wait'>
                  {submitState === 'loading' ? (
                    <motion.span
                      key='loading'
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className='inline-flex items-center gap-2.5'
                    >
                      <span className='h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white' />
                      Signing in...
                    </motion.span>
                  ) : submitState === 'success' ? (
                    <motion.span
                      key='success'
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className='inline-flex items-center gap-1.5'
                    >
                      <AnimatedCheck />
                      Verified
                    </motion.span>
                  ) : (
                    <motion.span
                      key='idle'
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className='inline-flex items-center gap-2'
                    >
                      Continue to portal
                      <ArrowRight className='h-4 w-4' />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </form>

            {/* Footer Link */}
            {!isAdminLoginMode && (
              <div className='mt-7 border-t border-slate-100 pt-5 text-center dark:border-slate-800'>
                <p className='text-[13px] text-slate-500 dark:text-slate-400'>
                  New to SPS?{' '}
                  <Link
                    to='/register'
                    className='font-semibold text-indigo-600 transition-colors hover:text-indigo-700 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300'
                  >
                    Create a student account
                  </Link>
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </main>

      <footer className='relative z-10 pb-6 text-center text-[12px] text-slate-400 dark:text-slate-500'>
        &copy; {new Date().getFullYear()} Student Project System
      </footer>
    </div>
  );
});

Login.displayName = 'Login';

export default Login;
