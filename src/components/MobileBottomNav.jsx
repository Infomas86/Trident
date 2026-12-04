import React, { useState } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { isTabEnabled } from '../config';
import {
  Shield,
  Newspaper,
  GraduationCap,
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
  Lock,
  X,
  ChevronRight,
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
    ? { label: 'Super Admin', cls: 'bg-amber-500 text-slate-950 font-black' }
    : isAdmin
    ? { label: 'Admin PAC', cls: 'bg-amber-500 text-slate-950 font-black' }
    : role === ROLES.EXAMINER
    ? { label: 'Penguji', cls: 'bg-teal-100 text-teal-800 border border-teal-200 font-bold' }
    : { label: 'Anggota', cls: 'bg-teal-50 text-teal-700 border border-teal-200 font-bold' };

  const sideTab = (id, label, Icon, badge = 0, locked = false) => {
    const isActive = activeTab === id && !sheetOpen;
    return (
      <button
        key={id}
        type="button"
        onClick={() => go(id)}
        className={`relative flex flex-col items-center justify-center px-2 py-1 rounded-xl transition-colors min-w-[54px] ${
          isActive ? 'text-amber-300 font-bold' : 'text-emerald-200/75 hover:text-white'
        }`}
      >
        <Icon className="w-5 h-5" />
        <span className="text-[11px] leading-tight mt-0.5">{label}</span>
        {badge > 0 && (
          <span className="absolute top-0 right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
            {badge}
          </span>
        )}
        {locked && !badge && (
          <Lock className="w-2.5 h-2.5 text-amber-300/90 absolute top-0.5 right-1.5" />
        )}
      </button>
    );
  };

  const uktActive = activeTab === 'ukt' && !sheetOpen;
  const accountActive = sheetOpen || activeTab === 'akun' || activeTab === 'verifikasi';
  const AccountIcon = isAdmin ? ShieldCheck : User;

  return (
    <>
      {/* Floating Emerald & Gold Pill Dock (Mobile & Tablet) */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none no-print"
      >
        <div className="pointer-events-auto max-w-md mx-auto bg-emerald-950/95 backdrop-blur-md text-emerald-100 rounded-2xl px-2 py-1.5 flex items-center justify-around shadow-xl shadow-emerald-950/30 border border-emerald-800/70">
          {sideTab('visi', 'Beranda', Shield)}
          {sideTab('berita', 'Berita', Newspaper)}

          {/* Raised Center UKT Button (Option B) */}
          <button
            type="button"
            onClick={() => go('ukt')}
            className={`relative -mt-6 w-14 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 ring-4 ring-[#f6f8f8] shadow-lg flex flex-col items-center justify-center transition-transform active:scale-95 ${
              uktActive ? 'scale-105' : ''
            }`}
          >
            <GraduationCap className="w-5 h-5" />
            <span className="text-[11px] font-black leading-none mt-0.5">UKT</span>
            {role === ROLES.PUBLIC && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-950 text-amber-300 border border-amber-400 flex items-center justify-center">
                <Lock className="w-2.5 h-2.5" />
              </span>
            )}
            {offlineQueue.length > 0 && (
              <span
                title={`${offlineQueue.length} predikat menunggu sinkron`}
                className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center"
              >
                {offlineQueue.length}
              </span>
            )}
          </button>

          {sideTab(
            'donasi',
            'Donasi',
            HeartHandshake,
            isSuper ? pendingDonations.length : 0,
            role === ROLES.PUBLIC,
          )}

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className={`relative flex flex-col items-center justify-center px-2 py-1 rounded-xl transition-colors min-w-[54px] ${
              accountActive ? 'text-amber-300 font-bold' : 'text-emerald-200/75 hover:text-white'
            }`}
          >
            <AccountIcon className="w-5 h-5" />
            <span className="text-[11px] leading-tight mt-0.5">{isAdmin ? 'Admin' : 'Akun'}</span>
            {isSuper && pendingDonations.length > 0 && (
              <span className="absolute top-0 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </button>
        </div>
      </nav>

      {/* Account & Admin Bottom Sheet */}
      {sheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end no-print"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full max-w-md mx-auto bg-white rounded-t-3xl p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl border-t border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto" />

            <div className="flex items-start justify-between gap-3">
              {currentUser ? (
                <div className="flex items-center gap-3 min-w-0">
                  {currentUser.avatar ? (
                    <img src={currentUser.avatar} alt={currentUser.name} className="w-11 h-11 rounded-full object-cover ring-2 ring-teal-600/30 shrink-0" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-teal-700 text-white font-black text-sm flex items-center justify-center shrink-0">
                      {(currentUser.name || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 truncate">{currentUser.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      {roleBadge && <span className={`text-[10px] px-1.5 py-0.5 rounded ${roleBadge.cls}`}>{roleBadge.label}</span>}
                      {currentUser.pac && <span className="text-xs text-slate-500 truncate">{currentUser.pac}</span>}
                    </div>
                    {currentUser.belt && <p className="text-xs text-slate-500 mt-0.5 truncate">{currentUser.belt}</p>}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-extrabold text-slate-900">Portal Anggota Pagar Nusa</p>
                  <p className="text-xs text-slate-500">Masuk untuk membuka UKT, Donasi, dan fitur anggota.</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup menu akun"
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Connection & Offline Queue Status */}
            <div
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs ${
                isOnline ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <span className="flex items-center gap-2 font-semibold">
                {isOnline ? <Wifi className="w-4 h-4 text-emerald-600" /> : <WifiOff className="w-4 h-4 text-amber-600" />}
                <span>
                  {isOnline
                    ? offlineQueue.length > 0
                      ? `Online • ${offlineQueue.length} predikat menunggu kirim`
                      : 'Online • Sinkronisasi siap'
                    : `Offline • ${offlineQueue.length} predikat tersimpan lokal`}
                </span>
              </span>
              {isOnline && offlineQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    syncNow();
                    setSheetOpen(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-teal-700 text-white font-bold"
                >
                  Kirim
                </button>
              )}
            </div>

            {/* Menu Shortcuts */}
            <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {isTabEnabled('agenda') && (
                <button
                  type="button"
                  onClick={() => go('agenda')}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2.5"><Calendar className="w-4 h-4 text-teal-700" />Agenda Kegiatan</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}
              {isTabEnabled('prestasi') && (
                <button
                  type="button"
                  onClick={() => go('prestasi')}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2.5"><Trophy className="w-4 h-4 text-amber-600" />Prestasi Atlet</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => go('akun')}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-teal-700" />
                    Kelola Akun &amp; Kode Pendaftaran
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}
              {isSuper && (
                <button
                  type="button"
                  onClick={() => go('verifikasi')}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2.5">
                    <BadgeCheck className="w-4 h-4 text-rose-600" />
                    Verifikasi Donasi &amp; QRIS
                  </span>
                  <span className="flex items-center gap-2">
                    {pendingDonations.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                        {pendingDonations.length}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => go('ukt')}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <span className="flex items-center gap-2.5"><GraduationCap className="w-4 h-4 text-amber-600" />Ujian Kenaikan Tingkat (UKT)</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            {currentUser ? (
              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  signOut();
                }}
                className="w-full py-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-center gap-2"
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
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black flex items-center justify-center gap-2 shadow-md"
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
