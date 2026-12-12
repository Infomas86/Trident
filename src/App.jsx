import { isTabEnabled } from './config';
import React, { lazy, Suspense } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import LockedFeatureModal from './components/LockedFeatureModal';
import LoginPage from './components/LoginPage';
import VisiMisiSection from './components/VisiMisiSection';
const BeritaSection = lazy(() => import('./components/BeritaSection'));
const PrestasiSection = lazy(() => import('./components/PrestasiSection'));
const AgendaSection = lazy(() => import('./components/AgendaSection'));
const DonasiSection = lazy(() => import('./components/DonasiSection'));
const DonasiVerifikasi = lazy(() => import('./components/DonasiVerifikasi'));
const AkunSection = lazy(() => import('./components/AkunSection'));
const UktSection = lazy(() => import('./components/UktSection'));
const AbsensiSection = lazy(() => import('./components/AbsensiSection'));
import Footer from './components/Footer';
import FeedbackWidget from './components/FeedbackWidget';
import { CheckCircle, Info, AlertCircle } from 'lucide-react';

function MainContent() {
  const { activeTab, toast, isAdmin, isSuper } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#053B2F] selection:bg-[#E0A12E] selection:text-[#053B2F]">

      {/* Navbar / Compact Mobile App Bar */}
      <Navbar />

      {/* Access Denied Modal for Locked Features */}
      <LockedFeatureModal />

      {/* User Login Portal Modal */}
      <LoginPage />

      {/* Toast Notification (sleek floating pill cleared above capsule dock) */}
      {toast && (
        <div className="fixed bottom-24 lg:bottom-6 right-4 lg:right-6 z-50 no-print max-w-[calc(100vw-2rem)]">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#053B2F] text-[#FAF9F6] text-xs shadow-xl shadow-[#053B2F]/25">
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : toast.type === 'info' ? (
              <Info className="w-4 h-4 text-[#E0A12E] shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="font-semibold">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Active Section Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        <ErrorBoundary key={activeTab}>
        <Suspense fallback={<div className="py-16 text-center text-sm text-slate-500">Memuat…</div>}>
        {activeTab === 'visi' && <VisiMisiSection />}
        {activeTab === 'berita' && <BeritaSection />}
        {activeTab === 'prestasi' && isTabEnabled('prestasi') && <PrestasiSection />}
        {activeTab === 'agenda' && isTabEnabled('agenda') && <AgendaSection />}
        {activeTab === 'donasi' && <DonasiSection />}
        {activeTab === 'absensi' && <div className="py-6"><AbsensiSection /></div>}
        {activeTab === 'ukt' && <UktSection />}
        {activeTab === 'verifikasi' && isSuper && <DonasiVerifikasi />}
        {activeTab === 'akun' && isAdmin && <AkunSection />}
        </Suspense>
        </ErrorBoundary>
      </main>

      {/* Martial Arts Academy Footer */}
      <Footer />

      {/* Floating Kotak Saran & Kritik Widget */}
      <FeedbackWidget />

      {/* Floating Emerald & Gold Mobile Bottom Dock */}
      <MobileBottomNav />

    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
