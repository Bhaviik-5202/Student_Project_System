/**
 * Mobile3DLoader (Global Branded 3D Logo Loader)
 *
 * Reusable across mobile and desktop on every page of the Student Project
 * Management System. Uses the existing unmodified application logo
 * (`src/assets/images/logo.png`) surrounded by smooth 3D orbiting circular
 * rings matching the Login/Sign-up logo animation (`AuthLogo3D.jsx`).
 */
import { memo } from 'react';
import PropTypes from 'prop-types';
import appLogo from '../../assets/images/logo.png';

const GLOBAL_LOADER_STYLE = `
  @keyframes sps-gloader-float {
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

  @keyframes sps-gloader-shadow {
    0%, 100% {
      transform: scaleX(1) scaleY(1);
      opacity: 0.4;
    }
    50% {
      transform: scaleX(0.76) scaleY(0.84);
      opacity: 0.2;
    }
  }

  @keyframes sps-gloader-orbit-a {
    0% {
      transform: rotateX(70deg) rotateY(18deg) rotateZ(0deg);
    }
    100% {
      transform: rotateX(70deg) rotateY(18deg) rotateZ(360deg);
    }
  }

  @keyframes sps-gloader-orbit-b {
    0% {
      transform: rotateX(66deg) rotateY(-24deg) rotateZ(360deg);
    }
    100% {
      transform: rotateX(66deg) rotateY(-24deg) rotateZ(0deg);
    }
  }

  @keyframes sps-gloader-sheen {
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

  @keyframes sps-gloader-halo {
    0%, 100% {
      transform: scale(0.95);
      opacity: 0.55;
    }
    50% {
      transform: scale(1.06);
      opacity: 0.85;
    }
  }

  @keyframes sps-gloader-bar {
    0% {
      transform: translate3d(-100%, 0, 0);
    }
    100% {
      transform: translate3d(260%, 0, 0);
    }
  }

  @keyframes sps-gloader-enter {
    from {
      opacity: 0;
      transform: translate3d(0, 6px, 0);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }
  }

  .sps-gloader-root {
    animation: sps-gloader-enter 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .sps-gloader-stage {
    perspective: 900px;
  }

  .sps-gloader-3d {
    transform-style: preserve-3d;
    animation: sps-gloader-float 5.6s ease-in-out infinite;
    will-change: transform;
  }

  .sps-gloader-depth {
    transform: translateZ(-11px) translateY(4px);
  }

  .sps-gloader-front {
    transform: translateZ(9px);
  }

  .sps-gloader-orbit-a {
    animation: sps-gloader-orbit-a 2.8s linear infinite;
    will-change: transform;
  }

  .sps-gloader-orbit-b {
    animation: sps-gloader-orbit-b 4.2s linear infinite;
    will-change: transform;
  }

  .sps-gloader-sheen {
    animation: sps-gloader-sheen 4.4s ease-in-out infinite;
    will-change: transform, opacity;
  }

  .sps-gloader-halo {
    animation: sps-gloader-halo 4s ease-in-out infinite;
    will-change: transform, opacity;
  }

  .sps-gloader-shadow {
    animation: sps-gloader-shadow 5.6s ease-in-out infinite;
    will-change: transform, opacity;
  }

  .sps-gloader-track {
    position: relative;
    overflow: hidden;
    height: 3px;
    border-radius: 9999px;
    background-color: rgba(203, 213, 225, 0.65);
  }

  .dark .sps-gloader-track {
    background-color: rgba(51, 65, 85, 0.78);
  }

  .sps-gloader-bar {
    position: absolute;
    inset-block: 0;
    left: 0;
    width: 40%;
    border-radius: 9999px;
    background: linear-gradient(90deg, #2563eb 0%, #4f46e5 55%, #0ea5e9 100%);
    animation: sps-gloader-bar 1.3s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    will-change: transform;
  }

  .dark .sps-gloader-bar {
    background: linear-gradient(90deg, #60a5fa 0%, #818cf8 55%, #38bdf8 100%);
  }

  @media (prefers-reduced-motion: reduce) {
    .sps-gloader-root,
    .sps-gloader-3d,
    .sps-gloader-orbit-a,
    .sps-gloader-orbit-b,
    .sps-gloader-sheen,
    .sps-gloader-halo,
    .sps-gloader-shadow,
    .sps-gloader-bar {
      animation: none !important;
    }
  }
`;

const SIZE_CLASSES = {
  default: {
    stage: 'h-[114px] w-[132px] sm:h-[128px] sm:w-[148px]',
    orbitA: 'h-[106px] w-[106px] sm:h-[118px] sm:w-[118px]',
    orbitB: 'h-[122px] w-[122px] sm:h-[136px] sm:w-[136px]',
    tile: 'h-[68px] w-[68px] rounded-[18px] sm:h-[78px] sm:w-[78px] sm:rounded-[21px]',
    depth: 'h-[68px] w-[68px] rounded-[18px] sm:h-[78px] sm:w-[78px] sm:rounded-[21px]',
    halo: 'h-[92px] w-[92px] sm:h-[108px] sm:w-[108px]',
    shadow: 'h-2.5 w-16 sm:w-20',
    nodeA: 'h-2.5 w-2.5',
    nodeB: 'h-2 w-2',
    track: 'w-28 sm:w-32',
    text: 'text-[13px] sm:text-sm',
  },
  compact: {
    stage: 'h-[92px] w-[108px] sm:h-[104px] sm:w-[120px]',
    orbitA: 'h-[84px] w-[84px] sm:h-[94px] sm:w-[94px]',
    orbitB: 'h-[96px] w-[96px] sm:h-[108px] sm:w-[108px]',
    tile: 'h-[54px] w-[54px] rounded-[15px] sm:h-[62px] sm:w-[62px] sm:rounded-[17px]',
    depth: 'h-[54px] w-[54px] rounded-[15px] sm:h-[62px] sm:w-[62px] sm:rounded-[17px]',
    halo: 'h-[74px] w-[74px] sm:h-[84px] sm:w-[84px]',
    shadow: 'h-2 w-12 sm:w-14',
    nodeA: 'h-2 w-2',
    nodeB: 'h-1.5 w-1.5',
    track: 'w-24 sm:w-28',
    text: 'text-[12.5px] sm:text-[13px]',
  },
};

const Mobile3DLoader = ({
  message = 'Loading…',
  compact = false,
  fullScreen = false,
  className = '',
}) => {
  const s = compact ? SIZE_CLASSES.compact : SIZE_CLASSES.default;

  return (
    <div
      className={`sps-gloader-root flex w-full flex-col items-center justify-center gap-3 text-center select-none ${
        fullScreen
          ? 'min-h-[60dvh] px-6 py-12'
          : compact
            ? 'px-4 py-8'
            : 'min-h-[38dvh] px-6 py-10'
      } ${className}`}
      role='status'
      aria-live='polite'
      aria-busy='true'
      aria-label={message}
    >
      <style>{GLOBAL_LOADER_STYLE}</style>

      <div className='sps-gloader-stage flex flex-col items-center'>
        <div className={`relative flex items-center justify-center ${s.stage}`}>
          {/* Soft Ambient Palette Halo */}
          <div
            aria-hidden='true'
            className={`sps-gloader-halo pointer-events-none absolute rounded-full bg-gradient-to-tr from-blue-500/22 via-indigo-500/20 to-cyan-400/20 blur-2xl dark:from-blue-500/30 dark:via-indigo-500/26 dark:to-cyan-400/22 ${s.halo}`}
          />

          {/* Primary Circular 3D Orbiting Ring with Glowing Node */}
          <div
            aria-hidden='true'
            className={`sps-gloader-orbit-a pointer-events-none absolute rounded-full border-[1.75px] border-blue-500/45 border-t-sky-400 border-r-indigo-500 dark:border-blue-400/40 dark:border-t-sky-300 dark:border-r-indigo-400 ${s.orbitA}`}
          >
            <span
              className={`absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.75)] dark:bg-sky-300 ${s.nodeA}`}
            />
          </div>

          {/* Secondary Counter-Orbiting Dashed Ring */}
          <div
            aria-hidden='true'
            className={`sps-gloader-orbit-b pointer-events-none absolute rounded-full border border-dashed border-indigo-500/32 dark:border-indigo-300/35 ${s.orbitB}`}
          >
            <span
              className={`absolute -bottom-1 right-[24%] rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.75)] dark:bg-indigo-300 ${s.nodeB}`}
            />
          </div>

          {/* Floating Layered 3D Brand Logo (Unmodified Official Asset) */}
          <div className='sps-gloader-3d relative flex items-center justify-center'>
            <div
              aria-hidden='true'
              className={`sps-gloader-depth absolute bg-gradient-to-br from-[#0b152a] via-[#172554] to-[#312e81] ring-1 ring-indigo-500/30 shadow-[0_14px_26px_-10px_rgba(37,99,235,0.42)] ${s.depth}`}
            />

            <div
              className={`sps-gloader-front relative overflow-hidden bg-white/95 ring-1 ring-blue-200/80 shadow-[0_16px_30px_-12px_rgba(29,78,216,0.34),inset_0_1px_0_rgba(255,255,255,0.85)] dark:bg-slate-900/90 dark:ring-sky-300/35 dark:shadow-[0_18px_34px_-12px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.16)] ${s.tile}`}
            >
              <img
                src={appLogo}
                alt='Student Project System Logo'
                className='h-full w-full object-contain p-1.5'
                draggable={false}
              />
              <div
                aria-hidden='true'
                className='sps-gloader-sheen pointer-events-none absolute inset-y-[-30%] left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent'
              />
            </div>
          </div>
        </div>

        {/* Synced Grounding Shadow */}
        <span
          aria-hidden='true'
          className={`sps-gloader-shadow -mt-1 block rounded-full bg-indigo-950/28 blur-[5px] dark:bg-black/55 ${s.shadow}`}
        />
      </div>

      {/* Status Label + Thin Gradient Progress Line */}
      <div className='mt-1 flex flex-col items-center gap-2'>
        {message && (
          <p
            className={`font-semibold tracking-[-0.01em] text-slate-600 dark:text-slate-300 ${s.text}`}
          >
            {message}
          </p>
        )}
        <div className={`sps-gloader-track ${s.track}`}>
          <div className='sps-gloader-bar' />
        </div>
      </div>

      <span className='sr-only'>{message}</span>
    </div>
  );
};

Mobile3DLoader.propTypes = {
  variant: PropTypes.string,
  message: PropTypes.string,
  icon: PropTypes.elementType,
  compact: PropTypes.bool,
  fullScreen: PropTypes.bool,
  className: PropTypes.string,
};

Mobile3DLoader.displayName = 'Mobile3DLoader';

export default memo(Mobile3DLoader);
