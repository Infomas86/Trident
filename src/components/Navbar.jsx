import React from 'react';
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
} from 'lucide-react';

const ROLE_BADGE = {
  [ROLES.ADMIN]: { label: 'Admin PAC', cls: 'bg-amber-500 text-slate-950 font-black' },
  [ROLES.EXAMINER]: { label: 'Penguji', cls: 'bg-amber-500/20 text-amber-500 border border-amber-500/30' },
  [ROLES.MEMBER]: { label: 'Anggota', cls: 'bg-teal-500/20 text-teal-700 border border-teal-500/30' },
};

export default function Navbar() {
  const { role, isAdmin, pendingDonations, currentUser, authLoading, activeTab, navigateToTab, setIsLoginModalOpen, openLogin, signOut, setShowChangePassword } = useApp();
  // Titik ganti HP -> layar lebar: admin punya enam menu, jadi baru lega mulai xl. (Kelas ditulis utuh agar terbaca Tailwind.)
  const D = isAdmin
    ? { show: 'hidden xl:flex', hide: 'xl:hidden', h: 'xl:h-20', logo: 'xl:w-11 xl:h-11', text: 'xl:text-2xl' }
    : { show: 'hidden lg:flex', hide: 'lg:hidden', h: 'lg:h-20', logo: 'lg:w-11 lg:h-11', text: 'lg:text-2xl' };
  const bottomItems = currentUser
    ? [
        { id: 'visi', label: 'Beranda', icon: Home },
        { id: 'berita', label: 'Berita', icon: Newspaper },
        { id: 'donasi', label: 'Donasi', icon: HeartHandshake },
        { id: 'ukt', label: 'UKT', icon: GraduationCap },
        { id: 'profil', label: 'Akun', icon: User, badge: isAdmin ? pendingDonations.length : 0 },
      ]
    : [
        { id: 'visi', label: 'Beranda', icon: Home },
        { id: 'berita', label: 'Berita', icon: Newspaper },
        { id: 'masuk', label: 'Masuk', icon: KeyRound },
      ];
  const bottomActive = (id) => (id === 'profil' ? ['profil', 'verifikasi', 'akun'].includes(activeTab) : id !== 'masuk' && activeTab === id);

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

          {/* HP: kanan atas = Masuk (pengunjung) atau notifikasi + avatar (menuju halaman Akun) */}
          <div className={`flex ${D.hide} items-center gap-2`}>
            {currentUser ? (
              <>
              <NotificationBell />
              <button
                onClick={() => navigateToTab('profil')}
                aria-label="Akun"
                className="w-9 h-9 rounded-full bg-teal-700 text-white text-sm font-extrabold"
              >
                {(currentUser.name || '?').trim().charAt(0).toUpperCase()}
              </button>
              </>
            ) : (
              !authLoading && (
                <button onClick={() => openLogin('login')} className="px-2 py-1 text-sm font-extrabold text-teal-700">
                  Masuk
                </button>
              )
            )}
          </div>

        </div>
      </div>
    </header>

      {/* HP: menu bawah (3-5 tujuan utama, dalam jangkauan jempol). Di luar <header>: backdrop-blur-nya membuat 'fixed' ikut header */}
      <nav
        aria-label="Menu utama"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        className={`fixed bottom-0 inset-x-0 z-40 ${D.hide} bg-white/95 backdrop-blur-md border-t border-slate-200 no-print`}
      >
        <div className="h-16 flex items-center justify-around px-1">
          {bottomItems.map((item) => {
            const Icon = item.icon;
            const active = bottomActive(item.id);
            return (
              <button
                key={item.id}
                onClick={() => (item.id === 'masuk' ? openLogin('login') : navigateToTab(item.id))}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center gap-0.5 w-16 text-[10.5px] font-bold ${active ? 'text-teal-700' : 'text-slate-500'}`}
              >
                <span className={`relative w-14 h-7 rounded-full flex items-center justify-center transition-colors ${active ? 'bg-teal-100' : ''}`}>
                  <Icon className="w-5 h-5" />
                  {item.badge > 0 && (
                    <span className="absolute -top-1 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">{item.badge}</span>
                  )}
                </span>
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
