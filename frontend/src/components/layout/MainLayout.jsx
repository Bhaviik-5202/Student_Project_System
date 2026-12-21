import { useState, useEffect, Suspense, memo, lazy } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../common/Header';
import TopNav from '../common/TopNav';
import BottomNav from '../common/BottomNav';
import AllMenusModal from '../common/AllMenusModal';
import MobileProfileDrawer from '../common/MobileProfileDrawer';
import Footer from '../common/Footer';
import BackToTop from '../common/BackToTop';
import PageTransition from '../common/PageTransition';
import ErrorBoundary from '../common/ErrorBoundary';
import Skeleton, { DashboardSkeleton, TableSkeleton } from '../common/Skeleton';
import { MobileMenuProvider } from '../../context/MobileMenuContext';

// Lazy-load Three.js animated background — defers the 888 kB vendor-three chunk
// until after the main UI is interactive, improving initial load time.
const AnimatedBackground = lazy(() => import('./AnimatedBackground'));

const MainLayout = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const isDashboardPage =
    location.pathname === '/dashboard' || location.pathname === '/';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <MobileMenuProvider>
      <div
        data-mobile-nav={isDashboardPage ? 'full' : 'minimal'}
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
                isDashboardPage ? 'pb-24' : 'pb-6'
              } md:pb-6 md:px-6`}
            >
              <ErrorBoundary>
                <Suspense
                  fallback={
                    <div className='animate-fade-in p-4 md:p-6'>
                      {location.pathname.includes('dashboard') ? (
                        <DashboardSkeleton />
                      ) : location.pathname.includes('list') ||
                        location.pathname.includes('audit') ||
                        location.pathname.includes('projects') ? (
                        <TableSkeleton />
                      ) : (
                        <div className='space-y-6'>
                          <Skeleton
                            height='40px'
                            width='300px'
                            className='mb-8'
                          />
                          <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
                            <Skeleton height='200px' />
                            <Skeleton height='200px' />
                            <Skeleton height='200px' />
                          </div>
                          <Skeleton height='400px' />
                        </div>
                      )}
                    </div>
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
        <AllMenusModal />
        <MobileProfileDrawer />
      </div>
    </MobileMenuProvider>
  );
};

export default memo(MainLayout);
