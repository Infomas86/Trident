import React from 'react';
import logoPagarNusa from '../assets/logo-pagarnusa.png';
import { useApp, ROLES } from '../context/AppContext';
import { isTabEnabled } from '../config';
import NotificationBell from './NotificationBell';

import {
  Home,
  Newspaper,
  Trophy,
  Calendar,
  CalendarCheck,
  HeartHandshake,
  GraduationCap,
  KeyRound,
  LogOut,
  BadgeCheck,
  Users,
  WifiOff,
} from 'lucide-react';

export default function Navbar() {
  const {
    role,
    isAdmin,
    isSuper,
    pendingDonations,
    currentUser,
    authLoading,
    activeTab,
    navigateToTab,
    setIsLoginModalOpen,
    signOut,
    isOnline,
    offlineQueue,
  } = useApp();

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

  const navItems = [
    { id: 'visi', label: 'Beranda', icon: Home },
    { id: 'berita', label: 'Kabar Batam', icon: Newspaper },
    { id: 'prestasi', label: 'Prestasi', icon: Trophy },
    ...(isLoggedIn
      ? [
          { id: 'agenda', label: 'Agenda', icon: Calendar },
          { id: 'absensi', label: 'Absensi', icon: CalendarCheck },
          { id: 'donasi', label: 'Donasi', icon: HeartHandshake },
          { id: 'ukt', label: 'UKT', icon: GraduationCap },
        ]
      : []),
    ...(isSuper ? [{ id: 'verifikasi', label: 'Verifikasi', icon: BadgeCheck, badge: pendingDonations.length }] : []),
    ...(isAdmin ? [{ id: 'akun', label: 'Akun', icon: Users }] : []),
  ].filter((item) => isTabEnabled(item.id));

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#053B2F]/6 safe-top no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 lg:h-18">

          {/* Brand */}
          <button
            type="button"
            onClick={() => navigateToTab('visi')}
            className="flex items-center gap-2.5 text-left group min-w-0"
          >
            <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-white shadow-[0_4px_14px_rgba(5,59,47,0.12)] p-1 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <img src={logoPagarNusa} alt="Pagar Nusa" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <span className="block font-extrabold text-lg lg:text-xl tracking-tight text-[#053B2F] leading-none truncate">
                Pagar Nusa
              </span>
              <span className="hidden lg:block text-[11px] text-[#053B2F]/55 font-medium mt-0.5">
                Kota Batam
              </span>
            </div>
          </button>

          {/* Desktop Pill Nav */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateToTab(item.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all duration-200 ${
                    isActive
                      ? 'bg-[#053B2F] text-[#FAF9F6] shadow-sm'
                      : 'text-[#053B2F]/70 hover:text-[#053B2F] hover:bg-[#EDF5F2]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#E0A12E]' : 'text-[#053B2F]/55'}`} strokeWidth={2} />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop User Profile & Auth */}
          <div className="hidden lg:flex items-center gap-2.5">
            {currentUser ? (
              <>
                <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#EDF5F2]">
                  {currentUser.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-[#053B2F] text-[#FAF9F6] font-extrabold text-xs flex items-center justify-center">
                      {(currentUser.name || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="hidden xl:flex items-center gap-2">
                    <span className="text-xs font-bold text-[#053B2F] truncate max-w-[120px]">{currentUser.name}</span>
                    {roleBadge && <span className={`text-[10px] px-2 py-0.5 rounded-full ${roleBadge.cls}`}>{roleBadge.label}</span>}
                  </div>
                </div>
                <NotificationBell />
                <button
                  onClick={signOut}
                  aria-label="Keluar"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-rose-50 text-rose-600 shadow-xs text-xs font-bold transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              !authLoading && (
                <button
                  onClick={() => setIsLoginModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#053B2F] hover:bg-[#074E3E] text-[#FAF9F6] font-bold text-xs shadow-sm transition-all"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#E0A12E]" />
                  <span>Masuk</span>
                </button>
              )
            )}
          </div>

          {/* Mobile Airy Right Cluster (uncluttered like Athletic Editorial mockup) */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            {(!isOnline || offlineQueue.length > 0) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F6EFE0] text-[#053B2F] text-[11px] font-bold">
                <WifiOff className="w-3 h-3 text-[#C28317]" />
                <span>{isOnline ? `${offlineQueue.length} antre` : `Offline${offlineQueue.length ? ` • ${offlineQueue.length}` : ''}`}</span>
              </span>
            )}

            {currentUser ? (
              <>
              <NotificationBell />
              <button
                type="button"
                onClick={() => navigateToTab(isAdmin ? 'akun' : 'ukt')}
                aria-label={currentUser.name}
                className="w-9 h-9 rounded-full bg-[#053B2F] text-[#FAF9F6] font-extrabold text-xs flex items-center justify-center overflow-hidden shadow-sm ring-2 ring-white"
              >
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                ) : (
                  (currentUser.name || 'U')[0].toUpperCase()
                )}
              </button>
              </>
            ) : (
              !authLoading && (
                <button
                  onClick={() => setIsLoginModalOpen(true)}
                  className="px-4 py-1.5 rounded-full bg-[#053B2F] text-[#FAF9F6] font-bold text-xs shadow-xs"
                >
                  Masuk
                </button>
              )
            )}
          </div>

        </div>
      </div>
    </header>
  );
}
