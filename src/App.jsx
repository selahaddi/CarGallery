import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import GalleryCursor from './components/GalleryCursor';
import Home from './pages/Home';
import Services from './pages/Services';
import ContentDetail from './pages/ContentDetail';
import Impressum from './pages/Impressum';
import NotFound from './pages/NotFound';
import Datenschutz from './pages/Datenschutz';
import { LanguageProvider } from './LanguageContext';
import { SidebarProvider } from './SidebarContext';
import { AtelierProvider } from './AtelierContext';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function PageFrame({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <GalleryCursor />
      <Navbar />
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<PageFrame><Home /></PageFrame>} />
            <Route path="/services" element={<PageFrame><Services /></PageFrame>} />
            <Route path="/icerik/:slug" element={<PageFrame><ContentDetail /></PageFrame>} />
            <Route path="/impressum" element={<PageFrame><Impressum /></PageFrame>} />
            <Route path="/datenschutz" element={<PageFrame><Datenschutz /></PageFrame>} />
            <Route path="*" element={<PageFrame><NotFound /></PageFrame>} />
          </Routes>
        </AnimatePresence>
      </div>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AtelierProvider>
        <SidebarProvider>
          <Router>
            <Layout />
          </Router>
        </SidebarProvider>
      </AtelierProvider>
    </LanguageProvider>
  );
}

export default App;
