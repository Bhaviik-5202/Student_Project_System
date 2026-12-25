import { memo } from 'react';
import PropTypes from 'prop-types';
import { motion, useReducedMotion } from 'motion/react';
import appLogo from '../../assets/images/logo.png';

const AUTH_LOGO_3D_STYLE = `
  @keyframes sps-auth-logo-float {
    0%, 100% {
      transform: translate3d(0, 0, 0) rotateX(6deg) rotateY(-8deg);
    }
    25% {
      transform: translate3d(0, -4px, 4px) rotateX(-3deg) rotateY(4deg);
    }
    50% {
      transform: translate3d(0, -7px, 6px) rotateX(-5deg) rotateY(9deg);
    }
    75% {
      transform: translate3d(0, -3px, 2px) rotateX(4deg) rotateY(-3deg);
    }
  }

  @keyframes sps-auth-logo-shadow {
    0%, 100% {
      transform: scaleX(1) scaleY(1);
      opacity: 0.42;
    }
    50% {
      transform: scaleX(0.78) scaleY(0.85);
      opacity: 0.22;
    }
  }

  @keyframes sps-auth-orbit-a {
    0% {
      transform: rotateX(70deg) rotateY(18deg) rotateZ(0deg);
    }
    100% {
      transform: rotateX(70deg) rotateY(18deg) rotateZ(360deg);
    }
  }

  @keyframes sps-auth-orbit-b {
    0% {
      transform: rotateX(66deg) rotateY(-24deg) rotateZ(360deg);
    }
    100% {
      transform: rotateX(66deg) rotateY(-24deg) rotateZ(0deg);
    }
  }

  @keyframes sps-auth-sheen {
    0%, 62% {
      transform: translate3d(-140%, -20%, 0) rotate(22deg);
      opacity: 0;
    }
    72% {
      opacity: 0.34;
    }
    88%, 100% {
      transform: translate3d(160%, 20%, 0) rotate(22deg);
      opacity: 0;
    }
  }

  @keyframes sps-auth-halo {
    0%, 100% {
      transform: scale(0.95);
      opacity: 0.55;
    }
    50% {
      transform: scale(1.06);
      opacity: 0.85;
    }
  }

  .sps-auth-logo-stage {
    perspective: 900px;
  }

  .sps-auth-logo-3d {
    transform-style: preserve-3d;
    animation: sps-auth-logo-float 6.4s ease-in-out infinite;
    will-change: transform;
  }

  .sps-auth-logo-depth {
    transform: translateZ(-12px) translateY(5px);
  }

  .sps-auth-logo-front {
    transform: translateZ(10px);
  }

  .sps-auth-logo-orbit-a {
    animation: sps-auth-orbit-a 11s linear infinite;
    will-change: transform;
  }

  .sps-auth-logo-orbit-b {
    animation: sps-auth-orbit-b 15s linear infinite;
    will-change: transform;
  }

  .sps-auth-logo-sheen {
    animation: sps-auth-sheen 5.2s ease-in-out infinite;
    will-change: transform, opacity;
  }

  .sps-auth-logo-halo {
    animation: sps-auth-halo 4.8s ease-in-out infinite;
    will-change: transform, opacity;
  }

  .sps-auth-logo-shadow {
    animation: sps-auth-logo-shadow 6.4s ease-in-out infinite;
    will-change: transform, opacity;
  }

  @media (prefers-reduced-motion: reduce) {
    .sps-auth-logo-3d,
    .sps-auth-logo-orbit-a,
    .sps-auth-logo-orbit-b,
    .sps-auth-logo-sheen,
    .sps-auth-logo-halo,
    .sps-auth-logo-shadow {
      animation: none !important;
    }
  }
`;

const SIZE_CLASSES = {
  md: {
    stage: 'h-[116px] w-[132px]',
    orbitA: 'h-[108px] w-[108px]',
    orbitB: 'h-[120px] w-[120px]',
    tile: 'h-[74px] w-[74px] rounded-[20px]',
    depth: 'h-[74px] w-[74px] rounded-[20px]',
    halo: 'h-[98px] w-[98px]',
    shadow: 'h-2.5 w-16',
    node: 'h-2 w-2',
    nodeB: 'h-1.5 w-1.5',
  },
  lg: {
    stage: 'h-[132px] w-[150px] lg:h-[148px] lg:w-[168px]',
    orbitA: 'h-[122px] w-[122px] lg:h-[138px] lg:w-[138px]',
    orbitB: 'h-[138px] w-[138px] lg:h-[156px] lg:w-[156px]',
    tile: 'h-[86px] w-[86px] rounded-[24px] lg:h-[98px] lg:w-[98px] lg:rounded-[26px]',
    depth: 'h-[86px] w-[86px] rounded-[24px] lg:h-[98px] lg:w-[98px] lg:rounded-[26px]',
    halo: 'h-[112px] w-[112px] lg:h-[128px] lg:w-[128px]',
    shadow: 'h-3 w-20 lg:w-24',
    node: 'h-2.5 w-2.5',
    nodeB: 'h-2 w-2',
  },
};

const VARIANT_CLASSES = {
  default: {
    halo: 'bg-gradient-to-tr from-blue-500/25 via-indigo-500/22 to-cyan-400/22 dark:from-blue-500/32 dark:via-indigo-500/28 dark:to-cyan-400/25',
    orbitA: 'border-blue-500/40 dark:border-blue-400/45',
    orbitB: 'border-indigo-500/30 dark:border-indigo-300/35',
    nodeA: 'bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.75)] dark:bg-sky-300',
    nodeB: 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.75)] dark:bg-indigo-300',
    depth:
      'bg-gradient-to-br from-[#0b152a] via-[#172554] to-[#312e81] ring-1 ring-indigo-500/30 shadow-[0_14px_26px_-10px_rgba(37,99,235,0.42)]',
    frame:
      'bg-[#133163] ring-1 ring-blue-300/50 shadow-[0_16px_32px_-12px_rgba(29,78,216,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] dark:ring-sky-300/35 dark:shadow-[0_18px_36px_-12px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.2)]',
    shadow: 'bg-indigo-950/30 dark:bg-black/60',
  },
  onDark: {
    halo: 'bg-gradient-to-tr from-sky-300/35 via-blue-400/28 to-indigo-200/30',
    orbitA: 'border-white/45',
    orbitB: 'border-sky-200/35',
    nodeA: 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]',
    nodeB: 'bg-sky-200 shadow-[0_0_8px_rgba(186,230,253,0.9)]',
    depth:
      'bg-gradient-to-br from-[#091224] via-[#172554] to-[#1e3a8a] ring-1 ring-white/25 shadow-[0_18px_34px_-12px_rgba(15,23,42,0.6)]',
    frame:
      'bg-[#133163] ring-1 ring-white/40 shadow-[0_20px_38px_-14px_rgba(15,23,42,0.58),inset_0_1px_0_rgba(255,255,255,0.34)]',
    shadow: 'bg-slate-950/40',
  },
  admin: {
    halo: 'bg-gradient-to-tr from-amber-400/28 via-orange-400/20 to-indigo-400/18 dark:from-amber-400/28 dark:via-orange-500/22 dark:to-indigo-500/20',
    orbitA: 'border-amber-500/45 dark:border-amber-400/50',
    orbitB: 'border-indigo-400/30 dark:border-indigo-300/35',
    nodeA: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)] dark:bg-amber-300',
    nodeB: 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.75)]',
    depth:
      'bg-gradient-to-br from-[#0b152a] via-[#1e293b] to-[#78350f] ring-1 ring-amber-400/35 shadow-[0_14px_26px_-10px_rgba(217,119,6,0.38)]',
    frame:
      'bg-[#133163] ring-1 ring-amber-300/50 shadow-[0_16px_32px_-12px_rgba(217,119,6,0.36),inset_0_1px_0_rgba(255,255,255,0.28)] dark:ring-amber-300/40',
    shadow: 'bg-slate-950/32 dark:bg-black/60',
  },
};

/**
 * AuthLogo3D
 * Lightweight pure-CSS 3D showcase animating the existing application logo
 * (`src/assets/images/logo.png`) without modifying or replacing it.
 * Used on Login and Sign-up screens for a crisp, GPU-accelerated first impression.
 */
const AuthLogo3D = memo(({ size = 'md', variant = 'default', className = '' }) => {
  const prefersReducedMotion = useReducedMotion();
  const s = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const v = VARIANT_CLASSES[variant] || VARIANT_CLASSES.default;

  return (
    <motion.div
      initial={
        prefersReducedMotion
          ? { opacity: 1 }
          : { opacity: 0, scale: 0.78, rotateY: -22, rotateX: 12 }
      }
      animate={{ opacity: 1, scale: 1, rotateY: 0, rotateX: 0 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.7, ease: [0.22, 1, 0.36, 1] }
      }
      className={`sps-auth-logo-stage relative flex flex-col items-center justify-center select-none ${className}`}
      style={{ perspective: 900 }}
    >
      <style>{AUTH_LOGO_3D_STYLE}</style>

      <div className={`relative flex items-center justify-center ${s.stage}`}>
        {/* Soft Ambient Palette Halo */}
        <div
          aria-hidden='true'
          className={`sps-auth-logo-halo pointer-events-none absolute rounded-full blur-2xl ${s.halo} ${v.halo}`}
        />

        {/* Orbital Ring A with Circuit Node */}
        <div
          aria-hidden='true'
          className={`sps-auth-logo-orbit-a pointer-events-none absolute rounded-full border ${s.orbitA} ${v.orbitA}`}
        >
          <span
            className={`absolute -top-1 left-1/2 -translate-x-1/2 rounded-full ${s.node} ${v.nodeA}`}
          />
        </div>

        {/* Orbital Ring B with Secondary Circuit Node */}
        <div
          aria-hidden='true'
          className={`sps-auth-logo-orbit-b pointer-events-none absolute rounded-full border border-dashed ${s.orbitB} ${v.orbitB}`}
        >
          <span
            className={`absolute -bottom-1 right-[24%] rounded-full ${s.nodeB} ${v.nodeB}`}
          />
        </div>

        {/* Floating Layered 3D Logo Emblem */}
        <div className='sps-auth-logo-3d relative flex items-center justify-center'>
          {/* Back Depth Plate */}
          <div
            aria-hidden='true'
            className={`sps-auth-logo-depth absolute ${s.depth} ${v.depth}`}
          />

          {/* Official Application Logo (Unmodified, Preserved Aspect Ratio) */}
          <div
            className={`sps-auth-logo-front relative overflow-hidden ${s.tile} ${v.frame}`}
          >
            <img
              src={appLogo}
              alt='Student Project System Logo'
              className='h-full w-full object-cover scale-[1.04]'
              draggable={false}
            />
            {/* Subtle Glass Specular Sheen */}
            <div
              aria-hidden='true'
              className='sps-auth-logo-sheen pointer-events-none absolute inset-y-[-30%] left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent'
            />
          </div>
        </div>
      </div>

      {/* Synced Grounding Shadow */}
      <span
        aria-hidden='true'
        className={`sps-auth-logo-shadow -mt-1.5 block rounded-full blur-[5px] ${s.shadow} ${v.shadow}`}
      />
    </motion.div>
  );
});

AuthLogo3D.propTypes = {
  size: PropTypes.oneOf(['md', 'lg']),
  variant: PropTypes.oneOf(['default', 'onDark', 'admin']),
  className: PropTypes.string,
};

AuthLogo3D.displayName = 'AuthLogo3D';

export default AuthLogo3D;
