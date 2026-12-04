import React from 'react';
import TridentIcon from './TridentIcon';
import { useApp, ROLES } from '../context/AppContext';
import { isTabEnabled } from '../config';

import {
  Shield,
  Newspaper,
  Trophy,
  Calendar,
  HeartHandshake,
  GraduationCap,
  Lock,
  KeyRound,
  LogOut,
  BadgeCheck,
  Users,
  Wifi,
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
    ? { label: 'Super Admin', cls: 'bg-amber-500 text-slate-950 font-black' }
    : isAdmin
    ? { label: 'Admin PAC', cls: 'bg-amber-500 text-slate-950 font-black' }
    : role === ROLES.EXAMINER
    ? { label: 'Penguji', cls: 'bg-amber-500/20 text-amber-600 border border-amber-500/30' }
    : { label: 'Anggota', cls: 'bg-teal-500/20 text-teal-700 border border-teal-500/30' };

  const navItems = [
    { id: 'visi', label: 'Visi & Sejarah', icon: Shield, locked: false },
    { id: 'berita', label: 'Berita', icon: Newspaper, locked: false },
    { id: 'prestasi', label: 'Prestasi', icon: Trophy, locked: false },
    { id: 'agenda', label: 'Agenda Kegiatan', icon: Calendar, locked: role === ROLES.PUBLIC },
    { id: 'donasi', label: 'Donasi', icon: HeartHandshake, locked: role === ROLES.PUBLIC },
    { id: 'ukt', label: 'Ujian Kenaikan Tingkat', icon: GraduationCap, locked: role === ROLES.PUBLIC },
    ...(isSuper ? [{ id: 'verifikasi', label: 'Verifikasi', icon: BadgeCheck, locked: false, badge: pendingDonations.length }] : []),
    ...(isAdmin ? [{ id: 'akun', label: 'Kelola Akun', icon: Users, locked: false }] : []),
  ].filter((item) => isTabEnabled(item.id));

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-teal-200/80 safe-top no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 lg:h-20">

          {/* Logo & Brand (Compact Mobile App Bar on < lg) */}
          <div
            onClick={() => navigateToTab('visi')}
            className="flex items-center gap-2.5 lg:gap-3 cursor-pointer group min-w-0"
          >
            <div className="w-9 h-9 lg:w-11 lg:h-11 rounded-xl bg-gradient-to-br from-teal-700 via-teal-900 to-amber-600 p-[2px] shadow-md shadow-teal-950/20 group-hover:scale-105 transition-transform shrink-0">
              <div className="w-full h-full bg-white rounded-[9px] flex items-center justify-center">
                <TridentIcon className="w-5 h-5 lg:w-7 lg:h-7 text-amber-500" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg lg:text-2xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 via-green-600 to-teal-700 font-['Cinzel'] truncate">
                  PAGAR NUSA
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium tracking-tight leading-none">
                Kota Batam
              </p>
            </div>
          </div>

          {/* Desktop Nav Items */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateToTab(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 relative ${
                    isActive
                      ? 'bg-teal-600/15 text-teal-800 border border-teal-600/30 font-semibold'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-amber-600' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">{item.badge}</span>
                  )}
                  {item.locked && (
                    <span className="flex items-center justify-center w-4 h-4 rounded-full bg-slate-100 text-amber-500/80 border border-amber-500/20 ml-0.5" title="Khusus Anggota & Penguji">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-gradient-to-r from-transparent via-amber-500 to-transparent rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop User Profile & Auth */}
          <div className="hidden lg:flex items-center gap-3">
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
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      {currentUser.name}
                      {roleBadge && <span className={`text-[10px] px-1.5 py-0.5 rounded ${roleBadge.cls}`}>{roleBadge.label}</span>}
                    </div>
                    {currentUser.belt && (
                      <div className="text-[10px] text-slate-500 truncate max-w-[130px]">{currentUser.belt}</div>
                    )}
                  </div>
                </div>
                <button
                  onClick={signOut}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-rose-600/60 text-rose-600 font-bold text-xs transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              !authLoading && (
                <button
                  onClick={() => setIsLoginModalOpen(true)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs shadow-md transition-all hover:scale-105"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Masuk Akun</span>
                </button>
              )
            )}
          </div>

          {/* Mobile & Tablet Right Status Cluster (Navigation uses Floating Pill Dock) */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold border ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              <span>{isOnline ? 'Online' : `Offline${offlineQueue.length ? ` (${offlineQueue.length})` : ''}`}</span>
            </span>

            {currentUser ? (
              roleBadge && <span className={`text-[10px] px-2 py-1 rounded-lg ${roleBadge.cls}`}>{roleBadge.label}</span>
            ) : (
              !authLoading && (
                <button
                  onClick={() => setIsLoginModalOpen(true)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-extrabold text-xs"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Masuk</span>
                </button>
              )
            )}
          </div>

        </div>
      </div>
    </header>
  );
}
