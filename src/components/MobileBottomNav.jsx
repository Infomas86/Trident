import React, { useState } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { isTabEnabled } from '../config';
import {
  Home,
  Newspaper,
  HeartHandshake,
  LayoutGrid,
  Users,
  BadgeCheck,
  Calendar,
  CalendarCheck,
  Trophy,
  KeyRound,
  LogIn,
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
  const menuActive =
    sheetOpen || ['berita', 'donasi', 'verifikasi', 'akun', 'agenda', 'prestasi'].includes(activeTab);

  const pillBtn = (id, label, Icon, { onClick, isActive, badge = 0, showDot = false } = {}) => (
    <button
      key={id}
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={isActive ? 'page' : undefined}
      className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-full text-[10px] transition-all duration-150 ${
        isActive
          ? 'bg-white text-[#053B2F] font-extrabold shadow-xs'
          : 'text-[#A7CFC3] hover:text-white font-semibold'
      }`}
    >
      <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.2 : 1.85} />
      <span className="leading-none">{label}</span>
      {badge > 0 && (
        <span className="absolute top-1 right-2.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-bold flex items-center justify-center">
          {badge}
        </span>
      )}
      {!badge && showDot && (
        <span
          className={`absolute top-1.5 right-3.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ${
            isActive ? 'ring-white' : 'ring-[#053B2F]'
          }`}
        />
      )}
    </button>
  );

  return (
    <>
      {/* Opsi #1: Floating Pill Bottom Bar */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-4 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] pointer-events-none no-print"
      >
        {isLoggedIn ? (
          <div className="pointer-events-auto max-w-[368px] mx-auto bg-[#053B2F]/95 backdrop-blur-xl rounded-full p-1.5 flex items-center gap-1 shadow-[0_12px_30px_rgba(5,59,47,0.34)]">
            {pillBtn('visi', 'Beranda', Home, {
              onClick: () => go('visi'),
              isActive: activeTab === 'visi' && !sheetOpen,
            })}
            {pillBtn('absensi', 'Absensi', CalendarCheck, {
              onClick: () => go('absensi'),
              isActive: activeTab === 'absensi' && !sheetOpen,
            })}
            {pillBtn('ukt', 'UKT', GraduationCap, {
              onClick: () => go('ukt'),
              isActive: activeTab === 'ukt' && !sheetOpen,
              badge: offlineQueue.length,
            })}
            {pillBtn('menu', 'Menu', LayoutGrid, {
              onClick: () => setSheetOpen(true),
              isActive: menuActive,
              showDot: isSuper && pendingDonations.length > 0,
            })}
          </div>
        ) : (
          <div className="pointer-events-auto max-w-[310px] mx-auto bg-[#053B2F]/95 backdrop-blur-xl rounded-full p-1.5 flex items-center gap-1 shadow-[0_12px_30px_rgba(5,59,47,0.34)]">
            {pillBtn('visi', 'Beranda', Home, {
              onClick: () => go('visi'),
              isActive: activeTab === 'visi',
            })}
            {pillBtn('berita', 'Berita', Newspaper, {
              onClick: () => go('berita'),
              isActive: activeTab === 'berita',
            })}
            {!authLoading &&
              pillBtn('masuk', 'Masuk', LogIn, {
                onClick: () => setIsLoginModalOpen(true),
                isActive: false,
              })}
          </div>
        )}
      </nav>

      {/* Bottom Sheet Menu (Anggota, Admin PAC, Super Admin) */}
      {sheetOpen && isLoggedIn && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#053B2F]/35 backdrop-blur-xs flex items-end no-print"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full max-w-md mx-auto bg-[#FAF9F6] rounded-t-[28px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#053B2F]/15 mx-auto" />

            {/* User Header */}
            <div className="flex items-start justify-between gap-3">
              {currentUser && (
                <div className="flex items-center gap-3 min-w-0">
                  {currentUser.avatar ? (
                    <img src={currentUser.avatar} alt={currentUser.name} className="w-11 h-11 rounded-full object-cover shrink-0 shadow-sm" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-[#053B2F] text-[#FAF9F6] font-extrabold text-sm flex items-center justify-center shrink-0">
                      {(currentUser.name || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#053B2F] truncate">{currentUser.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      {roleBadge && <span className={`text-[10.5px] px-2 py-0.5 rounded-full ${roleBadge.cls}`}>{roleBadge.label}</span>}
                      {currentUser.pac && <span className="text-[11px] text-[#053B2F]/65 font-medium truncate">{currentUser.pac}</span>}
                    </div>
                    {currentUser.belt && <p className="text-[11px] text-[#053B2F]/60 mt-0.5 truncate">{currentUser.belt}</p>}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup menu"
                className="p-2 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Connection & Offline Queue Pill */}
            <div
              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs ${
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
                  className="px-3 py-1 rounded-full bg-[#053B2F] text-[#FAF9F6] font-bold"
                >
                  Kirim
                </button>
              )}
            </div>

            {/* Administrasi Section (Admin PAC & Super Admin only) */}
            {(isSuper || isAdmin) && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#053B2F]/50 px-1">
                  {isSuper ? 'Administrasi PC' : 'Administrasi PAC'}
                </p>
                {isSuper && (
                  <button
                    type="button"
                    onClick={() => go('verifikasi')}
                    className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                      activeTab === 'verifikasi'
                        ? 'bg-[#EDF5F2] text-[#053B2F]'
                        : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-[0_2px_10px_rgba(5,59,47,0.04)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center">
                        <BadgeCheck className="w-4 h-4 text-rose-600" />
                      </span>
                      Verifikasi Donasi
                    </span>
                    <span className="flex items-center gap-2">
                      {pendingDonations.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10.5px] font-bold">
                          {pendingDonations.length}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                    </span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => go('akun')}
                    className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                      activeTab === 'akun'
                        ? 'bg-[#EDF5F2] text-[#053B2F]'
                        : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-[0_2px_10px_rgba(5,59,47,0.04)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center">
                        <Users className="w-4 h-4 text-[#053B2F]" />
                      </span>
                      {isSuper ? 'Kelola Akun & Log Aktivitas' : 'Kelola Akun PAC'}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                  </button>
                )}
              </div>
            )}

            {/* Menu Lainnya Section */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#053B2F]/50 px-1">
                Menu Lainnya
              </p>
              <button
                type="button"
                onClick={() => go('berita')}
                className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                  activeTab === 'berita'
                    ? 'bg-[#EDF5F2] text-[#053B2F]'
                    : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-[0_2px_10px_rgba(5,59,47,0.04)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center">
                    <Newspaper className="w-4 h-4 text-[#053B2F]" />
                  </span>
                  Kabar Batam / Berita
                </span>
                <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
              </button>
              <button
                type="button"
                onClick={() => go('donasi')}
                className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                  activeTab === 'donasi'
                    ? 'bg-[#EDF5F2] text-[#053B2F]'
                    : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-[0_2px_10px_rgba(5,59,47,0.04)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#F6EFE0] flex items-center justify-center">
                    <HeartHandshake className="w-4 h-4 text-[#C28317]" />
                  </span>
                  Donasi Perguruan
                </span>
                <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
              </button>
              {isTabEnabled('agenda') && (
                <button
                  type="button"
                  onClick={() => go('agenda')}
                  className="w-full px-3.5 py-3 rounded-2xl bg-white hover:bg-[#EDF5F2] flex items-center justify-between text-xs font-bold text-[#053B2F] shadow-[0_2px_10px_rgba(5,59,47,0.04)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center">
                      <Calendar className="w-4 h-4 text-[#053B2F]" />
                    </span>
                    Agenda Kegiatan
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                </button>
              )}
              {isTabEnabled('prestasi') && (
                <button
                  type="button"
                  onClick={() => go('prestasi')}
                  className="w-full px-3.5 py-3 rounded-2xl bg-white hover:bg-[#EDF5F2] flex items-center justify-between text-xs font-bold text-[#053B2F] shadow-[0_2px_10px_rgba(5,59,47,0.04)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#F6EFE0] flex items-center justify-center">
                      <Trophy className="w-4 h-4 text-[#C28317]" />
                    </span>
                    Prestasi Atlet
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                </button>
              )}
            </div>

            {/* Akun Saya */}
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                signOut();
              }}
              className="w-full py-3 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
