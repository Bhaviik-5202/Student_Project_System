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
 * Minimal centered SaaS authentication screen in a refined light-black / charcoal theme
 * with subtle cobalt-blue accents and flex-aligned inputs (zero icon/placeholder overlap).
 * Preserves all auth flows, validation, Remember Me, OTP redirect, and hidden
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
    <div className='sps-login-page relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#111214] text-[#F5F6F8]'>
      <style>{`
        .sps-login-page {
          font-family: 'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
          color-scheme: dark;
        }
        .sps-login-grid {
          background-image:
            linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
          background-size: 44px 44px;
        }
        /* Flex container prevents leading/trailing icons from EVER overlapping text */
        .sps-login-page .sps-login-field {
          display: flex;
          align-items: center;
          gap: 12px;
          height: 48px;
          width: 100%;
          padding: 0 14px;
          border-radius: 12px;
          background: #1E2026;
          border: 1px solid #2E323B;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
        }
        .sps-login-page .sps-login-field:hover {
          border-color: #3E4452;
        }
        .sps-login-page .sps-login-field:focus-within {
          background: #22252C;
          border-color: #3B82F6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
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
          color: #F5F6F8 !important;
          caret-color: #60A5FA !important;
        }
        .sps-login-page input.sps-login-field-input::placeholder {
          color: #7C828E !important;
          font-weight: 400 !important;
        }
        .sps-login-page input.sps-login-field-input:-webkit-autofill,
        .sps-login-page input.sps-login-field-input:-webkit-autofill:hover,
        .sps-login-page input.sps-login-field-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #F5F6F8 !important;
          -webkit-box-shadow: 0 0 0 1000px #1E2026 inset !important;
          box-shadow: 0 0 0 1000px #1E2026 inset !important;
          transition: background-color 5000s ease-in-out 0s !important;
        }
        .sps-login-page input.sps-login-check {
          appearance: none;
          -webkit-appearance: none;
          width: 18px !important;
          height: 18px !important;
          min-width: 18px !important;
          min-height: 18px !important;
          padding: 0 !important;
          margin: 0 !important;
          border-radius: 5px !important;
          border: 1.5px solid #4B5160 !important;
          background: #1E2026 !important;
          cursor: pointer;
          transition: all 0.16s ease;
        }
        .sps-login-page input.sps-login-check:checked {
          background: #3B82F6 !important;
          border-color: #3B82F6 !important;
        }
        .sps-login-page h1.sps-login-title {
          font-size: 1.625rem !important;
          line-height: 1.22 !important;
          letter-spacing: -0.025em !important;
        }
      `}</style>

      {/* Subtle grid & cool blue charcoal aura */}
      <div className='sps-login-grid pointer-events-none fixed inset-0' />
      <div className='pointer-events-none fixed -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-blue-500/[0.09] blur-[120px]' />

      {/* Minimal Top Bar */}
      <header className='relative z-10 flex h-16 w-full items-center justify-between px-5 sm:px-8'>
        <Link
          to='/'
          className='inline-flex items-center gap-2.5 text-[#F5F6F8] transition-opacity hover:opacity-85'
        >
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#1C1F26] shadow-sm ${
              isAdminLoginMode ? 'text-amber-400' : 'text-blue-400'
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
            className='hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#2E323B] bg-[#181A1F] px-4 py-1.5 text-[13px] font-semibold text-[#D6DAE2] transition-colors hover:border-blue-400/50 hover:text-white'
          >
            Create account
            <ArrowRight className='h-3.5 w-3.5' />
          </Link>
        )}
      </header>

      {/* Centered Charcoal Card */}
      <main className='relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:py-12'>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className='w-full max-w-[428px] overflow-hidden rounded-3xl border border-[#272A32] bg-[#181A1F] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)]'
        >
          {/* Thin top accent bar */}
          <div
            className={`h-[3px] w-full ${
              isAdminLoginMode
                ? 'bg-gradient-to-r from-[#272A32] via-amber-400/90 to-[#272A32]'
                : 'bg-gradient-to-r from-[#272A32] via-[#3B82F6] to-[#6366F1]'
            }`}
          />

          <div className='px-6 pb-8 pt-8 sm:px-9 sm:pt-9'>
            {/* Eyebrow & Minimal Heading */}
            <div className='mb-7'>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] ${
                  isAdminLoginMode
                    ? 'bg-amber-500/12 text-amber-300 ring-1 ring-inset ring-amber-400/25'
                    : 'bg-blue-500/12 text-blue-300 ring-1 ring-inset ring-blue-400/25'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isAdminLoginMode ? 'bg-amber-400' : 'bg-blue-400'
                  }`}
                />
                {isAdminLoginMode ? 'Restricted Console' : 'Academic Workspace'}
              </span>

              <h1 className='sps-login-title mt-3.5 font-bold text-[#F5F6F8]'>
                {isAdminLoginMode ? 'Administrator sign in' : 'Sign in to SPS'}
              </h1>
              <p className='mt-1.5 text-[13.5px] leading-relaxed text-[#9CA3AF]'>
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
                  className='mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] font-medium text-rose-300'
                >
                  <AlertCircle className='mt-0.5 h-4 w-4 shrink-0 text-rose-400' />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} noValidate className='space-y-4'>
              {/* Email Field (Flex row — zero overlap) */}
              <div className='space-y-1.5'>
                <label
                  htmlFor='login-email'
                  className='block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#A1A6B0]'
                >
                  Email address
                </label>
                <div className='sps-login-field'>
                  <Mail
                    className='h-[18px] w-[18px] shrink-0 text-[#7C828E]'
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
                <div className='flex items-center justify-between gap-2'>
                  <label
                    htmlFor='login-password'
                    className='block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#A1A6B0]'
                  >
                    Password
                  </label>
                  <Link
                    to='/forgot-password'
                    className='text-[12.5px] font-semibold text-blue-400 transition-colors hover:text-blue-300 hover:underline'
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className='sps-login-field'>
                  <Lock
                    className='h-[18px] w-[18px] shrink-0 text-[#7C828E]'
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
                    className='no-touch-target -mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#7C828E] transition-colors hover:bg-white/5 hover:text-[#F5F6F8]'
                  >
                    {showPassword ? (
                      <EyeOff className='h-[18px] w-[18px]' />
                    ) : (
                      <Eye className='h-[18px] w-[18px]' />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <div className='pt-1'>
                <label
                  htmlFor='remember-me'
                  className='inline-flex cursor-pointer select-none items-center gap-2.5 text-[13px] font-medium text-[#A1A6B0]'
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
                className='no-touch-target mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] text-[14.5px] font-semibold text-white shadow-[0_6px_20px_-6px_rgba(59,130,246,0.55)] transition-all hover:bg-[#2563EB] disabled:opacity-85'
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
              <div className='mt-7 border-t border-[#272A32] pt-5 text-center'>
                <p className='text-[13px] text-[#8E94A0]'>
                  New to SPS?{' '}
                  <Link
                    to='/register'
                    className='font-semibold text-blue-400 transition-colors hover:text-blue-300 hover:underline'
                  >
                    Create a student account
                  </Link>
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </main>

      <footer className='relative z-10 pb-6 text-center text-[12px] text-[#606672]'>
        &copy; {new Date().getFullYear()} Student Project System
      </footer>
    </div>
  );
});

Login.displayName = 'Login';

export default Login;
