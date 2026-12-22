import { useState, useEffect, Suspense, memo, lazy } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../common/Header';
import TopNav from '../common/TopNav';
import BottomNav from '../common/BottomNav';
import Footer from '../common/Footer';
import BackToTop from '../common/BackToTop';
import PageTransition from '../common/PageTransition';
import ErrorBoundary from '../common/ErrorBoundary';
import Mobile3DLoader from '../common/Mobile3DLoader';

// Lazy-load Three.js animated background — defers the 888 kB vendor-three chunk
// until after the main UI is interactive, improving initial load time.
const AnimatedBackground = lazy(() => import('./AnimatedBackground'));

const BOTTOM_NAV_PAGES = [
  '/',
  '/dashboard',
  '/projects',
  '/meetings',
  '/resources',
];

const MainLayout = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const isDashboardPage =
    normalizedPath === '/dashboard' || normalizedPath === '/';
  const showBottomNav = BOTTOM_NAV_PAGES.includes(normalizedPath);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      data-mobile-nav={isDashboardPage ? 'full' : 'minimal'}
      data-bottom-nav={showBottomNav ? 'visible' : 'hidden'}
      className='flex min-h-screen flex-col bg-[#F6F8FC] md:bg-gray-50 font-sans transition-colors duration-200 dark:bg-slate-950 md:dark:bg-slate-900'
    >
        <Header isScrolled={isScrolled} />

        {/* Desktop Secondary Navigation Bar (hidden on mobile < 768px) */}
        <TopNav isScrolled={isScrolled} />

        <div
          className={`flex flex-1 ${isDashboardPage ? 'mt-2' : 'mt-0'} md:mt-6`}
        >
          <div className='relative flex w-full min-w-0 flex-1 flex-col'>
            {/* AnimatedBackground is lazy — Three.js loads after main UI is ready */}
            <Suspense fallback={null}>
              <AnimatedBackground />
            </Suspense>
            <main
              id='main-content'
              className={`relative z-10 flex-1 px-3.5 ${
                showBottomNav ? 'pb-24' : 'pb-6'
              } md:pb-6 md:px-6`}
            >
              <ErrorBoundary>
                <Suspense
                  fallback={
                    <Mobile3DLoader
                      message='Loading page...'
                      fullScreen
                    />
                  }
                >
                  <PageTransition pathname={location.pathname}>
                    <Outlet />
                  </PageTransition>
                </Suspense>
              </ErrorBoundary>
              <BackToTop />
            </main>

            <Footer
              variant={location.pathname === '/dashboard' ? 'full' : 'minimal'}
            />
          </div>
        </div>

        <BottomNav />
      </div>
  );
};

export default memo(MainLayout);
