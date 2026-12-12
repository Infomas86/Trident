import React, { useState } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { isTabEnabled } from '../config';
import {
  Home,
  Newspaper,
  HeartHandshake,
  User,
  ShieldCheck,
  Users,
  BadgeCheck,
  Calendar,
  Trophy,
  KeyRound,
  LogOut,
  Wifi,
  WifiOff,
  X,
  ChevronRight,
  GraduationCap,
} from 'lucide-react';

export default function MobileBottomNav() {
  const {
    role,
    isAdmin,
    isSuper,
    currentUser,
    activeTab,
    navigateToTab,
    pendingDonations,
    offlineQueue,
    isOnline,
    syncNow,
    setIsLoginModalOpen,
    signOut,
    authLoading,
  } = useApp();
  const [sheetOpen, setSheetOpen] = useState(false);

  const go = (tab) => {
    setSheetOpen(false);
    navigateToTab(tab);
  };

  const roleBadge = !currentUser
    ? null
    : isSuper
    ? { label: 'Super Admin', cls: 'bg-[#E0A12E] text-[#053B2F] font-extrabold' }
    : isAdmin
    ? { label: 'Admin PAC', cls: 'bg-[#E0A12E] text-[#053B2F] font-extrabold' }
    : role === ROLES.EXAMINER
    ? { label: 'Penguji', cls: 'bg-[#EDF5F2] text-[#053B2F] font-bold' }
    : { label: 'Anggota', cls: 'bg-[#EDF5F2] text-[#053B2F] font-semibold' };

  const isLoggedIn = role !== ROLES.PUBLIC;

  const sideIcon = (id, label, Icon, badge = 0) => {
    const isActive = activeTab === id && !sheetOpen;
    return (
      <button
        key={id}
        type="button"
        onClick={() => go(id)}
        aria-label={label}
        className={`relative flex flex-col items-center justify-center w-11 h-10 rounded-full transition-colors ${
          isActive ? 'text-[#E0A12E]' : 'text-[#EDF5F2]/70 hover:text-white'
        }`}
      >
        <Icon className="w-5 h-5" strokeWidth={isActive ? 2.2 : 1.8} />
        <span
          className={`w-1.5 h-1.5 rounded-full mt-0.5 transition-opacity ${
            isActive ? 'bg-[#E0A12E] opacity-100' : 'opacity-0'
          }`}
        />
        {badge > 0 && (
          <span className="absolute top-0.5 right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
            {badge}
          </span>
        )}
      </button>
    );
  };

  const uktActive = activeTab === 'ukt' && !sheetOpen;
  const accountActive = sheetOpen || activeTab === 'akun' || activeTab === 'verifikasi';
  const AccountIcon = isAdmin ? ShieldCheck : User;

  return (
    <>
      {/* Curved Deep-Jade Floating Capsule Dock with Circular Gold UKT Orb */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-4 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] pointer-events-none no-print"
      >
        {isLoggedIn ? (
          <div className="pointer-events-auto max-w-[360px] mx-auto bg-[#053B2F]/95 backdrop-blur-xl text-[#EDF5F2] rounded-full px-4 py-1.5 flex items-center justify-between shadow-[0_14px_34px_rgba(5,59,47,0.28)]">
            {sideIcon('visi', 'Beranda', Home)}
            {sideIcon('berita', 'Kabar Batam', Newspaper)}

            {/* Circular Metallic Gold UKT Center Orb */}
            <button
              type="button"
              onClick={() => go('ukt')}
              aria-label="Ujian Kenaikan Tingkat"
              className={`relative -my-4 w-14 h-14 rounded-full bg-gradient-to-b from-[#E8B143] to-[#D49524] hover:from-[#F0BE55] hover:to-[#E0A12E] text-[#053B2F] ring-[5px] ring-[#FAF9F6] shadow-lg flex items-center justify-center font-extrabold text-xs tracking-wide transition-transform active:scale-95 ${
                uktActive ? 'scale-105' : ''
              }`}
            >
              <span>UKT</span>
              {offlineQueue.length > 0 && (
                <span
                  title={`${offlineQueue.length} predikat menunggu sinkron`}
                  className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center"
                >
                  {offlineQueue.length}
                </span>
              )}
            </button>

            {sideIcon(
              'donasi',
              'Donasi',
              HeartHandshake,
              isSuper ? pendingDonations.length : 0,
            )}

            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-label={isAdmin ? 'Menu Admin' : 'Akun'}
              className={`relative flex flex-col items-center justify-center w-11 h-10 rounded-full transition-colors ${
                accountActive ? 'text-[#E0A12E]' : 'text-[#EDF5F2]/70 hover:text-white'
              }`}
            >
              <AccountIcon className="w-5 h-5" strokeWidth={accountActive ? 2.2 : 1.8} />
              <span
                className={`w-1.5 h-1.5 rounded-full mt-0.5 transition-opacity ${
                  accountActive ? 'bg-[#E0A12E] opacity-100' : 'opacity-0'
                }`}
              />
              {isSuper && pendingDonations.length > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto max-w-[250px] mx-auto bg-[#053B2F]/95 backdrop-blur-xl text-[#EDF5F2] rounded-full p-1.5 flex items-center gap-1 shadow-[0_14px_34px_rgba(5,59,47,0.28)]">
            <button
              type="button"
              onClick={() => go('visi')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs transition-all ${
                activeTab === 'visi'
                  ? 'bg-[#E0A12E] text-[#053B2F] font-extrabold shadow-xs'
                  : 'text-[#EDF5F2]/80 hover:text-white font-semibold'
              }`}
            >
              <Home className="w-4 h-4" strokeWidth={activeTab === 'visi' ? 2.2 : 1.8} />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={() => go('berita')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs transition-all ${
                activeTab === 'berita'
                  ? 'bg-[#E0A12E] text-[#053B2F] font-extrabold shadow-xs'
                  : 'text-[#EDF5F2]/80 hover:text-white font-semibold'
              }`}
            >
              <Newspaper className="w-4 h-4" strokeWidth={activeTab === 'berita' ? 2.2 : 1.8} />
              <span>Berita</span>
            </button>
          </div>
        )}
      </nav>

      {/* Borderless Tonal Account & Admin Bottom Sheet */}
      {sheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#053B2F]/35 backdrop-blur-xs flex items-end no-print"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full max-w-md mx-auto bg-[#FAF9F6] rounded-t-[32px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#053B2F]/15 mx-auto" />

            <div className="flex items-start justify-between gap-3">
              {currentUser ? (
                <div className="flex items-center gap-3 min-w-0">
                  {currentUser.avatar ? (
                    <img src={currentUser.avatar} alt={currentUser.name} className="w-12 h-12 rounded-full object-cover shrink-0 shadow-sm" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#053B2F] text-[#FAF9F6] font-extrabold text-base flex items-center justify-center shrink-0">
                      {(currentUser.name || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-base font-extrabold text-[#053B2F] truncate">{currentUser.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {roleBadge && <span className={`text-[11px] px-2.5 py-0.5 rounded-full ${roleBadge.cls}`}>{roleBadge.label}</span>}
                      {currentUser.pac && <span className="text-xs text-[#053B2F]/65 font-medium truncate">{currentUser.pac}</span>}
                    </div>
                    {currentUser.belt && <p className="text-xs text-[#053B2F]/60 mt-1 truncate">{currentUser.belt}</p>}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-base font-extrabold text-[#053B2F]">Portal Pagar Nusa Batam</p>
                  <p className="text-xs text-[#053B2F]/65 mt-0.5">Masuk untuk membuka UKT, Donasi, dan fitur anggota.</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup menu akun"
                className="p-2 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Connection & Offline Queue Tonal Pill */}
            <div
              className={`flex items-center justify-between gap-2 px-4 py-3 rounded-2xl text-xs ${
                isOnline ? 'bg-[#EDF5F2] text-[#053B2F]' : 'bg-[#F6EFE0] text-[#053B2F]'
              }`}
            >
              <span className="flex items-center gap-2 font-bold">
                {isOnline ? <Wifi className="w-4 h-4 text-emerald-700" /> : <WifiOff className="w-4 h-4 text-[#C28317]" />}
                <span>
                  {isOnline
                    ? offlineQueue.length > 0
                      ? `Online • ${offlineQueue.length} predikat menunggu kirim`
                      : 'Tersinkronisasi • Online'
                    : `Offline • ${offlineQueue.length} predikat tersimpan di HP`}
                </span>
              </span>
              {isOnline && offlineQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    syncNow();
                    setSheetOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#053B2F] text-[#FAF9F6] font-bold"
                >
                  Kirim
                </button>
              )}
            </div>

            {/* Borderless Soft Tonal Menu Items */}
            <div className="space-y-2">
              {isLoggedIn && (
                <button
                  type="button"
                  onClick={() => go('absensi')}
                  className="w-full px-4 py-3.5 rounded-2xl bg-white hover:bg-[#EDF5F2] flex items-center justify-between text-xs font-bold text-[#053B2F] shadow-[0_2px_12px_rgba(5,59,47,0.04)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center"><Calendar className="w-4 h-4 text-[#053B2F]" /></span>
                    Absensi Latihan
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                </button>
              )}
              {isLoggedIn && isTabEnabled('agenda') && (
                <button
                  type="button"
                  onClick={() => go('agenda')}
                  className="w-full px-4 py-3.5 rounded-2xl bg-white hover:bg-[#EDF5F2] flex items-center justify-between text-xs font-bold text-[#053B2F] shadow-[0_2px_12px_rgba(5,59,47,0.04)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center"><Calendar className="w-4 h-4 text-[#053B2F]" /></span>
                    Agenda Kegiatan
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                </button>
              )}
              {isTabEnabled('prestasi') && (
                <button
                  type="button"
                  onClick={() => go('prestasi')}
                  className="w-full px-4 py-3.5 rounded-2xl bg-white hover:bg-[#EDF5F2] flex items-center justify-between text-xs font-bold text-[#053B2F] shadow-[0_2px_12px_rgba(5,59,47,0.04)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#F6EFE0] flex items-center justify-center"><Trophy className="w-4 h-4 text-[#C28317]" /></span>
                    Prestasi Atlet
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => go('akun')}
                  className="w-full px-4 py-3.5 rounded-2xl bg-white hover:bg-[#EDF5F2] flex items-center justify-between text-xs font-bold text-[#053B2F] shadow-[0_2px_12px_rgba(5,59,47,0.04)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center"><Users className="w-4 h-4 text-[#053B2F]" /></span>
                    Kelola Akun &amp; Kode Pendaftaran
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                </button>
              )}
              {isSuper && (
                <button
                  type="button"
                  onClick={() => go('verifikasi')}
                  className="w-full px-4 py-3.5 rounded-2xl bg-white hover:bg-[#EDF5F2] flex items-center justify-between text-xs font-bold text-[#053B2F] shadow-[0_2px_12px_rgba(5,59,47,0.04)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center"><BadgeCheck className="w-4 h-4 text-rose-600" /></span>
                    Verifikasi Donasi &amp; QRIS
                  </span>
                  <span className="flex items-center gap-2">
                    {pendingDonations.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                        {pendingDonations.length}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                  </span>
                </button>
              )}
              {isLoggedIn && (
                <button
                  type="button"
                  onClick={() => go('ukt')}
                  className="w-full px-4 py-3.5 rounded-2xl bg-white hover:bg-[#EDF5F2] flex items-center justify-between text-xs font-bold text-[#053B2F] shadow-[0_2px_12px_rgba(5,59,47,0.04)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#F6EFE0] flex items-center justify-center"><GraduationCap className="w-4 h-4 text-[#C28317]" /></span>
                    Ujian Kenaikan Tingkat (UKT)
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                </button>
              )}
            </div>

            {currentUser ? (
              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  signOut();
                }}
                className="w-full py-3.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            ) : (
              !authLoading && (
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    setIsLoginModalOpen(true);
                  }}
                  className="w-full py-3.5 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] text-xs font-extrabold flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Masuk / Daftar Akun</span>
                </button>
              )
            )}
          </div>
        </div>
      )}
    </>
  );
}
