// src/App.jsx
import { useState, useEffect, Suspense } from 'react';
import AppRoutes from './routes/AppRoutes';
import SplashScreen from './components/common/SplashScreen';
import Mobile3DLoader from './components/common/Mobile3DLoader';
import ScrollToTop from './components/common/ScrollToTop';
import RouteProgressBar from './components/common/RouteProgressBar';
import AllMenusModal from './components/common/AllMenusModal';
import MobileProfileDrawer from './components/common/MobileProfileDrawer';
import { MobileMenuProvider } from './context/MobileMenuContext';

const SPLASH_SCREEN_DELAY = 1200; // ms

/**
 * App - Main application entry point
 * @returns {React.ReactNode} Application component
 */
function App() {
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setInitialLoading(false);
    }, SPLASH_SCREEN_DELAY);
    return () => clearTimeout(timer);
  }, []);

  if (initialLoading) {
    return <SplashScreen />;
  }

  return (
    <MobileMenuProvider>
      <ScrollToTop />
      <RouteProgressBar />
      <Suspense fallback={<Mobile3DLoader message='Loading page...' fullScreen />}>
        <AppRoutes />
      </Suspense>
      <AllMenusModal />
      <MobileProfileDrawer />
    </MobileMenuProvider>
  );
}

export default App;
