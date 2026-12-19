import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { FloatingControls } from './components/FloatingControls';
import { HomePage } from './pages/HomePage';
import { BrandsPage } from './pages/BrandsPage';
import { BrandDetailPage } from './pages/BrandDetailPage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { BookAppointmentPage } from './pages/BookAppointmentPage';
import { GalleryPage } from './pages/GalleryPage';
import { BlogPage } from './pages/BlogPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { FaqPage, LegalPage, LocationsPage, TestimonialsPage } from './pages/ExtraPages';

const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#030712] pb-16 text-slate-100 sm:pb-0">
        <Navbar onOpenSearch={() => setSearchOpen(true)} />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/brands" element={<BrandsPage />} />
            <Route path="/brands/" element={<BrandsPage />} />
            <Route path="/brands/:slug" element={<BrandDetailPage />} />
            <Route path="/brands/:slug/" element={<BrandDetailPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/" element={<ServicesPage />} />
            <Route path="/services/:slug" element={<ServiceDetailPage />} />
            <Route path="/services/:slug/" element={<ServiceDetailPage />} />
            <Route path="/book-appointment" element={<BookAppointmentPage />} />
            <Route path="/book-appointment/" element={<BookAppointmentPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/gallery/" element={<GalleryPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/" element={<BlogPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/about/" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/contact/" element={<ContactPage />} />
            <Route path="/locations" element={<LocationsPage />} />
            <Route path="/locations/" element={<LocationsPage />} />
            <Route path="/testimonials" element={<TestimonialsPage />} />
            <Route path="/testimonials/" element={<TestimonialsPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/faq/" element={<FaqPage />} />
            <Route path="/sitemap" element={<LegalPage type="sitemap" />} />
            <Route path="/sitemap/" element={<LegalPage type="sitemap" />} />
            <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
            <Route path="/privacy-policy/" element={<LegalPage type="privacy" />} />
            <Route path="/terms" element={<LegalPage type="terms" />} />
            <Route path="/terms/" element={<LegalPage type="terms" />} />
            <Route path="/warranty" element={<LegalPage type="warranty" />} />
            <Route path="/warranty/" element={<LegalPage type="warranty" />} />
            <Route
              path="/admin"
              element={
                <Suspense fallback={<div className="py-20 text-center text-sm text-slate-400">Loading ERP Portal...</div>}>
                  <AdminPage />
                </Suspense>
              }
            />
            <Route
              path="/admin/"
              element={
                <Suspense fallback={<div className="py-20 text-center text-sm text-slate-400">Loading ERP Portal...</div>}>
                  <AdminPage />
                </Suspense>
              }
            />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </main>
        <Footer />
        <FloatingControls />
        <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </BrowserRouter>
  );
}

export default App;
