// src/App.jsx
import { Suspense } from 'react';
import AppRoutes from './routes/AppRoutes';
import Mobile3DLoader from './components/common/Mobile3DLoader';
import ScrollToTop from './components/common/ScrollToTop';
import RouteProgressBar from './components/common/RouteProgressBar';
import AllMenusModal from './components/common/AllMenusModal';
import MobileProfileDrawer from './components/common/MobileProfileDrawer';
import SeoManager from './components/common/SeoManager';
import { MobileMenuProvider } from './context/MobileMenuContext';

/**
 * App - Main application entry point
 * @returns {React.ReactNode} Application component
 */
function App() {
  return (
    <MobileMenuProvider>
      <SeoManager />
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
