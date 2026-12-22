import { memo } from 'react';
import Mobile3DLoader from './Mobile3DLoader';

/**
 * SplashScreen Component
 * Minimal, theme-aware startup screen built directly on the shared
 * `Mobile3DLoader` (3D orbiting brand logo animation) for a seamless,
 * consistent visual handoff into every page of the application.
 */
const SplashScreen = memo(() => {
  return (
    <div
      className='relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#F6F8FC] px-6 text-slate-900 transition-colors select-none dark:bg-slate-950 dark:text-slate-100'
      role='status'
      aria-live='polite'
      aria-label='Loading Student Project System'
    >
      {/* Subtle Ambient Corner Glows (lightweight, calm backdrop) */}
      <div
        className='pointer-events-none absolute inset-0 overflow-hidden'
        aria-hidden='true'
      >
        <div className='absolute -top-28 left-1/2 h-80 w-[560px] -translate-x-1/2 rounded-full bg-indigo-500/[0.08] blur-[110px] dark:bg-indigo-500/[0.14]' />
        <div className='absolute -bottom-28 right-1/4 h-72 w-72 rounded-full bg-blue-500/[0.08] blur-[100px] dark:bg-blue-500/[0.12]' />
      </div>

      {/* Center Branded 3D Orbiting Logo Loader + Minimal Title */}
      <div className='relative z-10 flex w-full max-w-sm flex-col items-center text-center'>
        <Mobile3DLoader message='Setting up your workspace…' />

        <div className='mt-2 space-y-1'>
          <h1 className='text-lg font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-xl'>
            Student Project System
          </h1>
          <p className='text-xs font-medium text-slate-500 dark:text-slate-400'>
            Academic Project Management
          </p>
        </div>
      </div>
    </div>
  );
});

SplashScreen.displayName = 'SplashScreen';

export default SplashScreen;
