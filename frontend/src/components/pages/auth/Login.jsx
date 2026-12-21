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
 * Minimal SaaS centered authentication screen in slate-navy, crisp white, and cobalt blue.
 * Preserves full auth flows, validation, Remember Me, OTP redirect, and hidden
 * Super Admin access (Ctrl + Shift + A or /super-admin/login).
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
    <div className='sps-login-page relative flex min-h-[100dvh] w-full flex-col bg-[#F8FAFC] text-[#0F172A] overflow-x-clip'>
      <style>{`
        .sps-login-page {
          font-family: 'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        }
        .sps-login-grid {
          background-image:
            linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px);
          background-size: 44px 44px;
        }
        .sps-login-input {
          width: 100% !important;
          height: 48px !important;
          min-height: 48px !important;
          background: #F8FAFC !important;
          border: 1px solid #E2E8F0 !important;
          border-radius: 12px !important;
          padding-top: 0 !important;
          padding-bottom: 0 !important;
          padding-left: 44px !important;
          padding-right: 44px !important;
          font-size: 14.5px !important;
          font-weight: 500 !important;
          color: #0F172A !important;
          transition: all 0.2s ease !important;
          outline: none !important;
          box-shadow: none !important;
        }
        .sps-login-input::placeholder {
          color: #94A3B8 !important;
          font-weight: 400 !important;
        }
        .sps-login-input:hover {
          border-color: #CBD5E1 !important;
          background: #FFFFFF !important;
        }
        .sps-login-input:focus {
          background: #FFFFFF !important;
          border-color: #2563EB !important;
          box-shadow: 0 0 0 3.5px rgba(37, 99, 235, 0.14) !important;
        }
        .sps-login-input:-webkit-autofill,
        .sps-login-input:-webkit-autofill:hover,
        .sps-login-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #0F172A !important;
          -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
          box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        }
        .sps-login-check {
          appearance: none;
          -webkit-appearance: none;
          width: 18px !important;
          height: 18px !important;
          min-width: 18px !important;
          min-height: 18px !important;
          padding: 0 !important;
          border-radius: 5px !important;
          border: 1.5px solid #CBD5E1 !important;
          background: #FFFFFF !important;
          cursor: pointer;
          transition: all 0.16s ease;
        }
        .sps-login-check:checked {
          background: #2563EB !important;
          border-color: #2563EB !important;
        }
        .sps-login-title {
          font-size: 1.65rem !important;
          line-height: 1.2 !important;
          letter-spacing: -0.025em !important;
        }
      `}</style>

      {/* Subtle architectural grid & single cool blue glow */}
      <div className='sps-login-grid pointer-events-none fixed inset-0' />
      <div className='pointer-events-none fixed -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-blue-600/[0.07] blur-[110px]' />

      {/* Minimal Top Brand Bar */}
      <header className='relative z-10 flex h-16 w-full items-center justify-between px-5 sm:px-8'>
        <Link
          to='/'
          className='inline-flex items-center gap-2.5 text-[#0F172A] transition-opacity hover:opacity-80'
        >
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm ${
              isAdminLoginMode ? 'bg-[#1E293B]' : 'bg-[#0F172A]'
            }`}
          >
            {isAdminLoginMode ? (
              <Shield className='h-4.5 w-4.5 text-amber-400' />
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
            className='hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-semibold text-slate-700 shadow-xs transition-all hover:border-blue-300 hover:text-blue-600'
          >
            Create account
            <ArrowRight className='h-3.5 w-3.5' />
          </Link>
        )}
      </header>

      {/* Centered Minimal SaaS Card */}
      <main className='relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:py-12'>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className='w-full max-w-[424px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)]'
        >
          {/* Thin top brand accent line */}
          <div
            className={`h-[3px] w-full ${
              isAdminLoginMode
                ? 'bg-gradient-to-r from-slate-800 via-amber-500 to-slate-800'
                : 'bg-gradient-to-r from-[#0F172A] via-[#2563EB] to-[#4F46E5]'
            }`}
          />

          <div className='px-6 pb-8 pt-8 sm:px-9 sm:pt-9'>
            {/* Eyebrow & Minimal Creative Heading */}
            <div className='mb-7'>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] ${
                  isAdminLoginMode
                    ? 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200'
                    : 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isAdminLoginMode ? 'bg-amber-500' : 'bg-blue-600'
                  }`}
                />
                {isAdminLoginMode ? 'Restricted Console' : 'Academic Workspace'}
              </span>

              <h1 className='sps-login-title mt-3.5 font-bold text-[#0F172A]'>
                {isAdminLoginMode ? 'Administrator sign in' : 'Sign in to SPS'}
              </h1>
              <p className='mt-1.5 text-[14px] text-slate-500 leading-relaxed'>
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
                  className='mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700'
                >
                  <AlertCircle className='mt-0.5 h-4 w-4 shrink-0 text-rose-500' />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} noValidate className='space-y-4'>
              {/* Email */}
              <div className='space-y-1.5'>
                <label
                  htmlFor='login-email'
                  className='block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-slate-600'
                >
                  Email address
                </label>
                <div className='relative flex items-center'>
                  <Mail
                    className='pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-slate-400'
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
                    className='sps-login-input'
                  />
                </div>
              </div>

              {/* Password */}
              <div className='space-y-1.5'>
                <div className='flex items-center justify-between'>
                  <label
                    htmlFor='login-password'
                    className='block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-slate-600'
                  >
                    Password
                  </label>
                  <Link
                    to='/forgot-password'
                    className='text-[12.5px] font-semibold text-blue-600 transition-colors hover:text-blue-700 hover:underline'
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className='relative flex items-center'>
                  <Lock
                    className='pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-slate-400'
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
                    className='sps-login-input'
                  />
                  <button
                    type='button'
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className='no-touch-target absolute right-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700'
                  >
                    {showPassword ? (
                      <EyeOff className='h-4.5 w-4.5' />
                    ) : (
                      <Eye className='h-4.5 w-4.5' />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <div className='pt-1'>
                <label
                  htmlFor='remember-me'
                  className='inline-flex cursor-pointer select-none items-center gap-2.5 text-[13px] font-medium text-slate-600'
                >
                  <span className='relative inline-flex h-[18px] w-[18px] items-center justify-center'>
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
                  <span>Keep email remembered on this device</span>
                </label>
              </div>

              {/* Primary CTA */}
              <motion.button
                type='submit'
                disabled={submitState !== 'idle'}
                whileTap={submitState === 'idle' ? { scale: 0.985 } : undefined}
                className={`no-touch-target mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[14.5px] font-semibold text-white shadow-sm transition-all disabled:opacity-90 ${
                  isAdminLoginMode
                    ? 'bg-[#0F172A] hover:bg-[#1E293B]'
                    : 'bg-[#0F172A] hover:bg-[#2563EB]'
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
              <div className='mt-7 border-t border-slate-100 pt-5 text-center'>
                <p className='text-[13px] text-slate-500'>
                  New to SPS?{' '}
                  <Link
                    to='/register'
                    className='font-semibold text-[#2563EB] transition-colors hover:text-[#1D4ED8] hover:underline'
                  >
                    Create a student account
                  </Link>
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </main>

      <footer className='relative z-10 pb-6 text-center text-[12px] text-slate-400'>
        &copy; {new Date().getFullYear()} Student Project System
      </footer>
    </div>
  );
});

Login.displayName = 'Login';

export default Login;
