import React, { useState } from 'react';
import TridentIcon from './TridentIcon';
import { useApp, ROLES } from '../context/AppContext';
import { isTabEnabled } from '../config';
import NotificationBell from './NotificationBell';

import {
  Shield,
  Newspaper,
  Trophy,
  Calendar,
  CalendarCheck,
  HeartHandshake,
  GraduationCap,
  Lock,
  Home,
  User,
  KeyRound,
  LogOut,
  BadgeCheck,
  Users,
  LayoutGrid,
  LogIn,
  X,
  ChevronRight,
} from 'lucide-react';

const ROLE_BADGE = {
  [ROLES.ADMIN]: { label: 'Admin PAC', cls: 'bg-amber-500 text-slate-950 font-black' },
  [ROLES.EXAMINER]: { label: 'Penguji', cls: 'bg-amber-500/20 text-amber-500 border border-amber-500/30' },
  [ROLES.MEMBER]: { label: 'Anggota', cls: 'bg-teal-500/20 text-teal-700 border border-teal-500/30' },
};

export default function Navbar() {
  const { role, isAdmin, pendingDonations, currentUser, authLoading, activeTab, navigateToTab, setIsLoginModalOpen, openLogin, signOut, setShowChangePassword } = useApp();
  const [sheetOpen, setSheetOpen] = useState(false);
  const isSuper = Boolean(currentUser?.isSuper);
  const goMobile = (tab) => {
    setSheetOpen(false);
    navigateToTab(tab);
  };
  // Titik ganti HP -> layar lebar: admin punya enam menu, jadi baru lega mulai xl. (Kelas ditulis utuh agar terbaca Tailwind.)
  const D = isAdmin
    ? { show: 'hidden xl:flex', hide: 'xl:hidden', h: 'xl:h-20', logo: 'xl:w-11 xl:h-11', text: 'xl:text-2xl' }
    : { show: 'hidden lg:flex', hide: 'lg:hidden', h: 'lg:h-20', logo: 'lg:w-11 lg:h-11', text: 'lg:text-2xl' };
  const menuActive = sheetOpen || ['berita', 'donasi', 'verifikasi', 'akun', 'profil'].includes(activeTab);

  const navItems = [
    { id: 'visi', label: 'Beranda', icon: Shield, locked: false },
    { id: 'berita', label: 'Berita', icon: Newspaper, locked: false },
    { id: 'prestasi', label: 'Prestasi', icon: Trophy, locked: false },
    { id: 'agenda', label: 'Agenda', icon: Calendar, locked: role === ROLES.PUBLIC },
    { id: 'absensi', label: 'Absensi', icon: CalendarCheck, locked: role === ROLES.PUBLIC },
    { id: 'donasi', label: 'Donasi', icon: HeartHandshake, locked: role === ROLES.PUBLIC },
    { id: 'ukt', label: 'UKT', icon: GraduationCap, locked: role === ROLES.PUBLIC },
    ...(isAdmin ? [{ id: 'verifikasi', label: 'Verifikasi', icon: BadgeCheck, locked: false, badge: pendingDonations.length }, { id: 'akun', label: 'Akun', icon: Users, locked: false }] : []),
  ].filter((item) => isTabEnabled(item.id) && !item.locked); // belum masuk: menu khusus anggota tidak ditampilkan

  return (
    <>
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-teal-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex items-center justify-between h-14 ${D.h}`}>
          
          {/* Logo & Brand */}
          <div 
            onClick={() => navigateToTab('visi')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className={`w-9 h-9 ${D.logo} rounded-xl bg-gradient-to-br from-teal-700 via-teal-900 to-amber-600 p-[2px] shadow-lg shadow-teal-950/50 group-hover:scale-105 transition-transform`}>
              <div className="w-full h-full bg-white rounded-[10px] flex items-center justify-center">
                <TridentIcon className="w-7 h-7 text-amber-500" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className={`font-extrabold text-xl ${D.text} tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-green-500 to-green-600 font-['Cinzel']`}>
                  PAGAR NUSA
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium tracking-tight">
                Kota Batam
              </p>
            </div>
          </div>

          {/* Desktop Nav Items */}
          <nav className={`${D.show} items-center gap-1 p-1.5 rounded-full bg-teal-50/60 border border-teal-200/70 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateToTab(item.id)}
                  className={`flex items-center gap-2 ${navItems.length > 4 ? 'px-2.5 text-[13px]' : 'px-3.5 text-sm'} py-2 rounded-full whitespace-nowrap font-semibold transition-colors duration-200 relative ${
                    isActive
                      ? 'bg-white/90 text-amber-600 shadow-md'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-amber-500' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">{item.badge}</span>
                  )}
                  {item.locked && (
                    <span className="flex items-center justify-center w-4 h-4 rounded-full bg-slate-100 text-amber-500/80 border border-amber-500/20 ml-0.5" title="Khusus Anggota & Penguji">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* User Profile & Auth */}
          <div className={`${D.show} items-center gap-3`}>
            {currentUser ? (
              <>
                <div className="flex items-center gap-3 pl-3 pr-3 py-1.5 rounded-xl bg-slate-50/90 border border-slate-200 shadow-inner">
                  {currentUser.avatar && (
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-8 h-8 rounded-full object-cover ring-2 ring-amber-500/40"
                    />
                  )}
                  <div className="hidden xl:block">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
                      <span className="truncate max-w-[110px]">{currentUser.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap ${ROLE_BADGE[role].cls}`}>
                        {currentUser.isSuper ? 'Super Admin' : ROLE_BADGE[role].label}
                      </span>
                    </div>
                    {currentUser.belt && (
                      <div className="text-[10px] text-slate-500 truncate max-w-[130px]">{currentUser.belt}</div>
                    )}
                  </div>
                </div>
                <NotificationBell />
                <button
                  onClick={() => setShowChangePassword(true)}
                  title="Ganti Sandi"
                  aria-label="Ganti Sandi"
                  className="flex items-center gap-1.5 px-2.5 2xl:px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-500/60 text-slate-700 font-bold text-xs transition-all shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span className="hidden 2xl:inline whitespace-nowrap">Ganti Sandi</span>
                </button>
                <button
                  onClick={signOut}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-rose-600/60 text-rose-600 font-bold text-xs transition-all shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Keluar</span>
                </button>
              </>
            ) : (
              !authLoading && (
                <button
                  onClick={() => setIsLoginModalOpen(true)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs shadow-md shadow-amber-950/40 transition-all hover:scale-105"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Masuk Akun</span>
                </button>
              )
            )}
          </div>

          {/* HP: kanan atas = Masuk (pengunjung) atau notifikasi + avatar (buka laci Menu) */}
          <div className={`flex ${D.hide} items-center gap-2`}>
            {currentUser ? (
              <>
              <NotificationBell />
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label="Menu & Akun"
                className="w-9 h-9 rounded-full bg-[#053B2F] text-white text-sm font-extrabold shadow-xs"
              >
                {(currentUser.name || '?').trim().charAt(0).toUpperCase()}
              </button>
              </>
            ) : (
              !authLoading && (
                <button
                  type="button"
                  onClick={() => openLogin('login')}
                  className="px-3.5 py-1.5 rounded-full bg-[#053B2F] text-white text-xs font-bold shadow-xs"
                >
                  Masuk
                </button>
              )
            )}
          </div>

        </div>
      </div>
    </header>

      {/* HP: Opsi #1 — Floating Pill Bottom Bar */}
      <nav
        aria-label="Menu utama"
        className={`fixed bottom-0 inset-x-0 z-40 ${D.hide} px-4 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] pointer-events-none no-print`}
      >
        {currentUser ? (
          <div className="pointer-events-auto max-w-[368px] mx-auto bg-[#053B2F]/95 backdrop-blur-xl rounded-full p-1.5 flex items-center gap-1 shadow-[0_12px_30px_rgba(5,59,47,0.34)]">
            {[
              { id: 'visi', label: 'Beranda', icon: Home, onClick: () => goMobile('visi'), active: activeTab === 'visi' && !sheetOpen },
              { id: 'absensi', label: 'Absensi', icon: CalendarCheck, onClick: () => goMobile('absensi'), active: activeTab === 'absensi' && !sheetOpen },
              { id: 'ukt', label: 'UKT', icon: GraduationCap, onClick: () => goMobile('ukt'), active: activeTab === 'ukt' && !sheetOpen },
              { id: 'menu', label: 'Menu', icon: LayoutGrid, onClick: () => setSheetOpen(true), active: menuActive, dot: isSuper && pendingDonations.length > 0 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  aria-current={item.active ? 'page' : undefined}
                  className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-full text-[10px] transition-all duration-150 ${
                    item.active
                      ? 'bg-white text-[#053B2F] font-extrabold shadow-xs'
                      : 'text-[#A7CFC3] hover:text-white font-semibold'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={item.active ? 2.2 : 1.85} />
                  <span className="leading-none">{item.label}</span>
                  {item.dot && (
                    <span className={`absolute top-1.5 right-3.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ${item.active ? 'ring-white' : 'ring-[#053B2F]'}`} />
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="pointer-events-auto max-w-[310px] mx-auto bg-[#053B2F]/95 backdrop-blur-xl rounded-full p-1.5 flex items-center gap-1 shadow-[0_12px_30px_rgba(5,59,47,0.34)]">
            {[
              { id: 'visi', label: 'Beranda', icon: Home, onClick: () => goMobile('visi'), active: activeTab === 'visi' },
              { id: 'berita', label: 'Berita', icon: Newspaper, onClick: () => goMobile('berita'), active: activeTab === 'berita' },
              ...(!authLoading ? [{ id: 'masuk', label: 'Masuk', icon: LogIn, onClick: () => openLogin('login'), active: false }] : []),
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  aria-current={item.active ? 'page' : undefined}
                  className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-full text-[10px] transition-all duration-150 ${
                    item.active
                      ? 'bg-white text-[#053B2F] font-extrabold shadow-xs'
                      : 'text-[#A7CFC3] hover:text-white font-semibold'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={item.active ? 2.2 : 1.85} />
                  <span className="leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </nav>

      {/* HP: Bottom Sheet Menu (Anggota, Admin PAC, Super Admin) */}
      {sheetOpen && currentUser && (
        <div
          className={`${D.hide} fixed inset-0 z-50 bg-[#053B2F]/35 backdrop-blur-xs flex items-end no-print`}
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full max-w-md mx-auto bg-[#FAF9F6] rounded-t-[28px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#053B2F]/15 mx-auto" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-[#053B2F] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                  {(currentUser.name || '?').trim().charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#053B2F] truncate">{currentUser.name}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span className={`text-[10.5px] px-2 py-0.5 rounded-full ${ROLE_BADGE[role]?.cls || 'bg-[#EDF5F2] text-[#053B2F] font-bold'}`}>
                      {isSuper ? 'Super Admin' : (ROLE_BADGE[role]?.label || 'Anggota')}
                    </span>
                    {currentUser.pac && <span className="text-[11px] text-[#053B2F]/65 font-medium truncate">{currentUser.pac}</span>}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup menu"
                className="p-2 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(isSuper || isAdmin) && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#053B2F]/50 px-1">
                  {isSuper ? 'Administrasi PC' : 'Administrasi PAC'}
                </p>
                {isSuper && (
                  <button
                    type="button"
                    onClick={() => goMobile('verifikasi')}
                    className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                      activeTab === 'verifikasi' ? 'bg-[#EDF5F2] text-[#053B2F]' : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-xs'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center"><BadgeCheck className="w-4 h-4 text-rose-600" /></span>
                      Verifikasi Donasi
                    </span>
                    <span className="flex items-center gap-2">
                      {pendingDonations.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10.5px] font-bold">{pendingDonations.length}</span>
                      )}
                      <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                    </span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => goMobile('akun')}
                    className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                      activeTab === 'akun' ? 'bg-[#EDF5F2] text-[#053B2F]' : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-xs'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center"><Users className="w-4 h-4 text-[#053B2F]" /></span>
                      {isSuper ? 'Kelola Akun & Log Aktivitas' : 'Kelola Akun PAC'}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
                  </button>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#053B2F]/50 px-1">Menu Lainnya</p>
              <button
                type="button"
                onClick={() => goMobile('berita')}
                className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                  activeTab === 'berita' ? 'bg-[#EDF5F2] text-[#053B2F]' : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-xs'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center"><Newspaper className="w-4 h-4 text-[#053B2F]" /></span>
                  Kabar Batam / Berita
                </span>
                <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
              </button>
              <button
                type="button"
                onClick={() => goMobile('donasi')}
                className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                  activeTab === 'donasi' ? 'bg-[#EDF5F2] text-[#053B2F]' : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-xs'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#F6EFE0] flex items-center justify-center"><HeartHandshake className="w-4 h-4 text-[#C28317]" /></span>
                  Donasi Perguruan
                </span>
                <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
              </button>
              <button
                type="button"
                onClick={() => goMobile('profil')}
                className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-colors ${
                  activeTab === 'profil' ? 'bg-[#EDF5F2] text-[#053B2F]' : 'bg-white hover:bg-[#EDF5F2] text-[#053B2F] shadow-xs'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#EDF5F2] flex items-center justify-center"><User className="w-4 h-4 text-[#053B2F]" /></span>
                  Profil Saya
                </span>
                <ChevronRight className="w-4 h-4 text-[#053B2F]/40" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  setShowChangePassword(true);
                }}
                className="py-3 rounded-full bg-white border border-slate-200 hover:border-amber-500/60 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Ganti Sandi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  signOut();
                }}
                className="py-3 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
