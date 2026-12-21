import { useState, useEffect, useCallback, useRef, memo } from 'react';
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
  Check,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { VALIDATION_RULES } from '../../../utils/constants';

/**
 * Animated dual-layer flowing dark wave header canvas (#0A1512 + subtle emerald ribbons).
 * Subtly morphs wave amplitude on initial load (splash-to-login reveal).
 */
const WaveHeaderCanvas = memo(() => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId;
    let width = 0;
    let height = 0;
    const startTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now) => {
      const elapsed = (now - startTime) / 1000;
      const phase = prefersReducedMotion ? 0.6 : elapsed * ((2 * Math.PI) / 7);

      // EaseOutCubic morph from 1.45 -> 1.0 over 0.9s on initial load
      const revealT = Math.min(1, elapsed / 0.9);
      const easedReveal = 1 - Math.pow(1 - revealT, 3);
      const morphScale = prefersReducedMotion ? 1 : 1.45 - 0.45 * easedReveal;

      // Base dark #0A1512 background
      ctx.fillStyle = '#0A1512';
      ctx.fillRect(0, 0, width, height);

      // Soft emerald radial glow in upper-right corner
      const glow = ctx.createRadialGradient(
        width * 0.88,
        height * 0.08,
        0,
        width * 0.88,
        height * 0.08,
        Math.max(width, height) * 0.78
      );
      glow.addColorStop(0, 'rgba(0, 220, 130, 0.16)');
      glow.addColorStop(0.55, 'rgba(0, 220, 130, 0.04)');
      glow.addColorStop(1, 'rgba(0, 220, 130, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const step = Math.max(6, Math.floor(width / 90));

      // Back flowing wave layer
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + step; x += step) {
        const nx = x / Math.max(1, width);
        const y =
          height * 0.7 +
          Math.sin(nx * 2 * Math.PI + phase) * 14 * morphScale +
          Math.cos(nx * 3 * Math.PI - phase * 0.6) * 6 * morphScale;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0, 220, 130, 0.085)';
      ctx.fill();

      // Mid flowing wave layer
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + step; x += step) {
        const nx = x / Math.max(1, width);
        const y =
          height * 0.8 +
          Math.sin(nx * 2 * Math.PI - phase * 1.15 + 1.4) * 12 * morphScale +
          Math.sin(nx * 4 * Math.PI + phase * 0.5) * 4 * morphScale;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = 'rgba(20, 48, 40, 0.78)';
      ctx.fill();

      // Subtle foreground crest ribbon
      ctx.beginPath();
      for (let x = 0; x <= width + step; x += step) {
        const nx = x / Math.max(1, width);
        const y =
          height * 0.88 +
          Math.sin(nx * 2 * Math.PI + phase * 0.9 + 2.6) * 8 * morphScale;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(0, 220, 130, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    resize();
    drawFrame(performance.now());
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 h-full w-full'
    />
  );
});

WaveHeaderCanvas.displayName = 'WaveHeaderCanvas';

/**
 * Animated SVG checkmark drawn when login succeeds.
 */
const AnimatedCheckMark = () => (
  <svg
    viewBox='0 0 28 28'
    className='h-6.5 w-6.5'
    fill='none'
    aria-hidden='true'
  >
    <motion.path
      d='M5.5 14.5L11.5 20.5L22.5 8'
      stroke='#0A1512'
      strokeWidth='3'
      strokeLinecap='round'
      strokeLinejoin='round'
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    />
  </svg>
);

/**
 * Minimalist underline input with floating label and center-expanding focus bar.
 */
const MinimalUnderlineField = memo(
  ({
    id,
    type = 'text',
    label,
    value,
    onChange,
    icon: Icon,
    autoComplete,
    trailing,
    hasError = false,
  }) => {
    const [focused, setFocused] = useState(false);
    const floated = focused || value.length > 0;

    return (
      <div className='relative h-[58px] w-full'>
        {/* Floating Label */}
        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-[34px] origin-left transition-all duration-200 ease-out ${
            floated
              ? 'top-[2px] text-[11.5px] font-semibold'
              : 'top-[22px] text-[15px] font-normal'
          } ${
            hasError
              ? 'text-rose-600'
              : focused
                ? 'text-[#0A1512]'
                : 'text-[#8A8A8A]'
          }`}
        >
          {label}
        </label>

        {/* Input Row */}
        <div className='absolute inset-x-0 bottom-[4px] flex items-center'>
          <Icon
            className={`h-[19px] w-[19px] shrink-0 transition-colors duration-200 ${
              hasError
                ? 'text-rose-500'
                : focused
                  ? 'text-[#0A1512]'
                  : 'text-[#8A8A8A]'
            }`}
            aria-hidden='true'
          />
          <input
            id={id}
            type={type}
            value={value}
            onChange={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoComplete={autoComplete}
            required
            className='wave-login-input flex-1 bg-transparent pl-[14px] pr-10 pt-[14px] pb-[8px] text-[15.5px] font-medium text-[#0A1512] outline-none'
          />
          {trailing && (
            <div className='absolute right-0 flex items-center'>{trailing}</div>
          )}
        </div>

        {/* Base Underline */}
        <div
          className={`absolute inset-x-0 bottom-0 h-px ${
            hasError ? 'bg-rose-500' : 'bg-[#E0E0E0]'
          }`}
        />

        {/* Center-Expanding Active Underline */}
        <div
          className={`absolute inset-x-0 bottom-0 h-[2px] origin-center transition-transform duration-300 ease-out ${
            hasError ? 'bg-rose-500' : 'bg-[#00DC82]'
          } ${focused || hasError ? 'scale-x-100' : 'scale-x-0'}`}
        />
      </div>
    );
  }
);

MinimalUnderlineField.displayName = 'MinimalUnderlineField';

/**
 * Login Component
 * Full-screen animated dark-wave (#0A1512) header with curved white (#FFFFFF) form sheet.
 * Preserves full auth flows, validation, Remember Me, OTP fallback, and hidden
 * Super Admin entry via Ctrl + Shift + A or /super-admin/login.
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
  const [btnState, setBtnState] = useState('idle'); // 'idle' | 'loading' | 'success'
  const [error, setError] = useState('');
  const [keyboardCompact, setKeyboardCompact] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isAdminLoginMode, setIsAdminLoginMode] = useState(
    forceAdminMode ||
      location.pathname === '/super-admin/login' ||
      location.pathname === '/admin/login' ||
      location.search.includes('admin=true')
  );

  // Secret keyboard shortcut Ctrl + Shift + A to reveal Super Admin login mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        (e.key === 'A' || e.key === 'a')
      ) {
        e.preventDefault();
        setIsAdminLoginMode((prev) => {
          const nextState = !prev;
          if (nextState) {
            toast.success('Super Admin Login Entry Activated');
          } else {
            toast('Standard Portal Login View');
          }
          return nextState;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Slightly compress wave header when soft keyboard shrinks mobile visual viewport
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const baseHeight = window.innerHeight;
    const onResize = () => {
      setKeyboardCompact(baseHeight - vv.height > 120);
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (btnState !== 'idle') return;
      setError('');

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        setError('Please fill in all fields');
        toast.error('Please fill in all fields');
        return;
      }

      if (!VALIDATION_RULES.EMAIL.test(trimmedEmail)) {
        setError('Please enter a valid email address');
        toast.error('Please enter a valid email address');
        return;
      }

      setBtnState('loading');

      try {
        const result = await login(trimmedEmail, password);
        if (result.success) {
          if (rememberMe) {
            localStorage.setItem('sps_remembered_email', trimmedEmail);
          } else {
            localStorage.removeItem('sps_remembered_email');
          }
          setBtnState('success');
          toast.success('Signed in successfully! Redirecting...');
          setTimeout(() => navigate('/dashboard'), 680);
        } else if (result.isUnverified) {
          setBtnState('idle');
          toast.error(result.message || 'Please verify your email OTP first.');
          navigate('/verify-otp', { state: { email: trimmedEmail } });
        } else {
          setBtnState('idle');
          setError(result.message || 'Login failed. Please try again.');
          toast.error(result.message || 'Login failed. Please try again.');
        }
      } catch (err) {
        console.error('Login submit error:', err);
        setBtnState('idle');
        setError('An unexpected error occurred. Please try again.');
        toast.error('An unexpected error occurred. Please try again.');
      }
    },
    [btnState, email, password, rememberMe, login, navigate]
  );

  // Staggered item motion (100ms delay each)
  const staggerTransition = (idx) => ({
    duration: 0.42,
    delay: 0.22 + idx * 0.1,
    ease: [0.22, 1, 0.36, 1],
  });

  const isCompactBtn = btnState !== 'idle';

  return (
    <div className='wave-login-root relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#0A1512]'>
      {/* Scoped overrides so mobile.css global input/button rules cannot break underline inputs */}
      <style>{`
        .wave-login-root {
          font-family: 'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        }
        .wave-login-input {
          background: transparent !important;
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          min-height: 40px !important;
          padding-top: 14px !important;
          padding-bottom: 8px !important;
          padding-left: 14px !important;
          padding-right: 40px !important;
          font-size: 15.5px !important;
          color: #0A1512 !important;
          caret-color: #0A1512 !important;
          width: 100% !important;
        }
        .wave-login-input:focus {
          outline: none !important;
          box-shadow: none !important;
          border: none !important;
          background: transparent !important;
        }
        .wave-login-input:-webkit-autofill,
        .wave-login-input:-webkit-autofill:hover,
        .wave-login-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #0A1512 !important;
          -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
          box-shadow: 0 0 0 1000px #FFFFFF inset !important;
          transition: background-color 5000s ease-in-out 0s !important;
        }
        .wave-login-checkbox {
          appearance: none;
          -webkit-appearance: none;
          width: 20px !important;
          height: 20px !important;
          min-width: 20px !important;
          min-height: 20px !important;
          padding: 0 !important;
          border-radius: 6px !important;
          border: 1.5px solid #8A8A8A !important;
          background: #FFFFFF !important;
          cursor: pointer;
          transition: all 0.18s ease;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .wave-login-checkbox:checked {
          background: #00DC82 !important;
          border-color: #00DC82 !important;
        }
        .wave-login-heading {
          font-size: 2rem !important;
          line-height: 1.15 !important;
          letter-spacing: -0.025em !important;
        }
        @media (max-width: 767px) {
          .wave-login-heading {
            font-size: ${keyboardCompact ? '1.625rem' : '2rem'} !important;
          }
        }
      `}</style>

      {/* Top Dark Wave Header */}
      <div
        className={`relative w-full shrink-0 overflow-hidden transition-[height] duration-300 ease-out md:min-h-[260px] ${
          keyboardCompact
            ? 'h-[190px]'
            : 'h-[36dvh] min-h-[250px] max-h-[340px]'
        }`}
      >
        <WaveHeaderCanvas />

        <div
          className='relative z-10 mx-auto flex h-full w-full max-w-[480px] flex-col px-6 md:max-w-[540px]'
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 18px)' }}
        >
          {/* White App Logo Top-Left */}
          <Link
            to='/'
            className='inline-flex w-fit items-center gap-2.5 transition-opacity hover:opacity-90 active:scale-[0.98]'
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                isAdminLoginMode
                  ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                  : 'border-white/25 bg-white/12 text-white'
              }`}
            >
              {isAdminLoginMode ? (
                <Shield className='h-5 w-5' />
              ) : (
                <GraduationCap className='h-5 w-5' />
              )}
            </div>
            <span className='text-[16px] font-bold tracking-tight text-white'>
              SPS Portal
            </span>
          </Link>

          <div className='flex-1' />

          {/* Heading & Subtitle INSIDE Dark Wave Header Above the Curve */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={keyboardCompact ? 'pb-5' : 'pb-9'}
          >
            <h1 className='wave-login-heading font-bold text-white'>
              {isAdminLoginMode ? 'Super Admin' : 'Welcome Back'}
            </h1>
            <p className='mt-1.5 text-[15px] font-normal text-white/60'>
              {isAdminLoginMode
                ? 'Authorized administrator authentication'
                : 'Login to continue'}
            </p>
          </motion.div>
        </div>
      </div>

      {/* Curved White Form Sheet (#FFFFFF, top radius 32px) sliding up with easeOutCubic */}
      <motion.div
        initial={{ opacity: 0, y: 56 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className='relative z-20 mx-auto flex w-full flex-1 flex-col rounded-t-[32px] bg-white px-6 pt-9 shadow-[0_-10px_40px_rgba(0,0,0,0.22)] md:mb-10 md:max-w-[460px] md:flex-initial md:rounded-[32px] md:px-9 md:pb-9 md:pt-10 md:shadow-2xl'
        style={{
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 28px)',
        }}
      >
        <AnimatePresence>
          {error && (
            <motion.div
              key='login-error'
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              role='alert'
              className='mb-6 flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-semibold text-rose-600'
            >
              <AlertCircle className='h-4.5 w-4.5 shrink-0' />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className='flex flex-col'>
          {/* Email Field */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={staggerTransition(0)}
          >
            <MinimalUnderlineField
              id='login-email'
              type='email'
              label='Email'
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              icon={Mail}
              autoComplete='email'
              hasError={Boolean(error && !email.trim())}
            />
          </motion.div>

          {/* Password Field */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={staggerTransition(1)}
            className='mt-5'
          >
            <MinimalUnderlineField
              id='login-password'
              type={showPassword ? 'text' : 'password'}
              label='Password'
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              icon={Lock}
              autoComplete='current-password'
              hasError={Boolean(error && !password)}
              trailing={
                <button
                  type='button'
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className='no-touch-target flex h-9 w-9 items-center justify-center rounded-full text-[#8A8A8A] transition-colors hover:text-[#0A1512]'
                >
                  {showPassword ? (
                    <EyeOff className='h-[19px] w-[19px]' />
                  ) : (
                    <Eye className='h-[19px] w-[19px]' />
                  )}
                </button>
              }
            />
          </motion.div>

          {/* Remember me + Forgot Password */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={staggerTransition(2)}
            className='mt-5 flex items-center justify-between gap-3'
          >
            <label
              htmlFor='remember-me'
              className='inline-flex cursor-pointer select-none items-center gap-2.5 text-[13.5px] font-medium text-[#0A1512]'
            >
              <span className='relative inline-flex h-5 w-5 items-center justify-center'>
                <input
                  id='remember-me'
                  name='remember-me'
                  type='checkbox'
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className='wave-login-checkbox'
                />
                {rememberMe && (
                  <Check
                    className='pointer-events-none absolute h-3.5 w-3.5 stroke-[3] text-[#0A1512]'
                    aria-hidden='true'
                  />
                )}
              </span>
              <span>Remember me</span>
            </label>

            <Link
              to='/forgot-password'
              className='text-[13.5px] font-semibold text-[#0A1512] transition-opacity hover:opacity-70'
            >
              Forgot Password?
            </Link>
          </motion.div>

          {/* Full-width Pill CTA -> Shrinks to Circle Spinner -> Success Check */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={staggerTransition(3)}
            className='mt-8 flex justify-center'
          >
            <motion.button
              type='submit'
              disabled={btnState !== 'idle'}
              whileTap={btnState === 'idle' ? { scale: 0.97 } : undefined}
              animate={{
                width: isCompactBtn ? 56 : '100%',
              }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              aria-label='Log In'
              className='no-touch-target relative flex h-[56px] items-center justify-center overflow-hidden rounded-full bg-[#00DC82] text-[16px] font-bold text-[#0A1512] shadow-[0_8px_24px_rgba(0,220,130,0.3)] transition-shadow hover:shadow-[0_10px_28px_rgba(0,220,130,0.42)] disabled:cursor-default'
            >
              <AnimatePresence mode='wait'>
                {btnState === 'loading' ? (
                  <motion.span
                    key='spinner'
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                    className='h-6 w-6 animate-spin rounded-full border-[2.6px] border-[#0A1512]/25 border-t-[#0A1512]'
                    aria-label='Signing in'
                  />
                ) : btnState === 'success' ? (
                  <motion.span
                    key='check'
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className='flex items-center justify-center'
                  >
                    <AnimatedCheckMark />
                  </motion.span>
                ) : (
                  <motion.span
                    key='label'
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className='whitespace-nowrap tracking-[0.01em]'
                  >
                    Log In
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </motion.div>

          {/* Subtle Project Footer Divider & Registration Link */}
          {!isAdminLoginMode && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={staggerTransition(4)}
              className='mt-8 space-y-5'
            >
              <div className='flex items-center gap-3.5'>
                <div className='h-px flex-1 bg-[#E5E7EB]' />
                <span className='text-[12.5px] font-medium text-[#8A8A8A]'>
                  New to SPS?
                </span>
                <div className='h-px flex-1 bg-[#E5E7EB]' />
              </div>

              <p className='text-center text-[13.5px] font-medium text-[#8A8A8A]'>
                Don&apos;t have an account?{' '}
                <Link
                  to='/register'
                  className='font-bold text-[#0A1512] underline decoration-[#00DC82] decoration-2 underline-offset-4 transition-opacity hover:opacity-75'
                >
                  Create Account
                </Link>
              </p>
            </motion.div>
          )}
        </form>
      </motion.div>

      {/* Subtle Copyright on Desktop */}
      <p className='relative z-10 hidden pb-6 text-center text-[11.5px] font-medium text-white/40 md:block'>
        &copy; {new Date().getFullYear()} Student Project System. All rights
        reserved.
      </p>
    </div>
  );
});

Login.displayName = 'Login';

export default Login;
