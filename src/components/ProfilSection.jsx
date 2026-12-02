import React from 'react';
import { KeyRound, LogOut, ShieldCheck, Users, ChevronRight } from 'lucide-react';
import { useApp, ROLES } from '../context/AppContext';

const ROLE_LABEL = { [ROLES.ADMIN]: 'Admin', [ROLES.EXAMINER]: 'Penguji', [ROLES.MEMBER]: 'Anggota' };

// Halaman "Akun" untuk HP (tab terakhir di menu bawah): profil, ganti sandi, jalan masuk admin, keluar.
export default function ProfilSection() {
  const { currentUser, role, isAdmin, pendingDonations, navigateToTab, setShowChangePassword, signOut } = useApp();
  if (!currentUser) return null;
  const row = 'w-full flex items-center gap-3 py-3.5 text-left text-sm font-semibold text-slate-800 border-b border-slate-100 last:border-0';
  return (
    <div className="py-6 space-y-5 max-w-xl mx-auto">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-teal-700 text-white flex items-center justify-center text-xl font-extrabold">
          {(currentUser.name || '?').trim().charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="text-lg font-extrabold text-slate-900 truncate">{currentUser.name}</p>
          <p className="text-xs text-slate-500">
            {currentUser.isSuper ? 'Super Admin' : ROLE_LABEL[role] ?? 'Anggota'}
            {currentUser.pac ? ` · ${currentUser.pac}` : ''}
          </p>
          {currentUser.regNumber && <p className="text-[11px] font-mono text-slate-500 mt-0.5">N.I.A {currentUser.regNumber}</p>}
        </div>
      </div>

      {isAdmin && (
        <div className="trident-card rounded-2xl px-4 border border-slate-200">
          <p className="pt-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Khusus admin</p>
          <button onClick={() => navigateToTab('verifikasi')} className={row}>
            <ShieldCheck className="w-5 h-5 text-teal-700" />
            <span className="flex-1">Verifikasi donasi</span>
            {pendingDonations.length > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center">{pendingDonations.length}</span>}
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <button onClick={() => navigateToTab('akun')} className={row}>
            <Users className="w-5 h-5 text-teal-700" />
            <span className="flex-1">Kelola akun dan kode pendaftaran</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      )}

      <div className="trident-card rounded-2xl px-4 border border-slate-200">
        <button onClick={() => setShowChangePassword(true)} className={row}>
          <KeyRound className="w-5 h-5 text-teal-700" />
          <span className="flex-1">Ganti sandi</span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
        <button onClick={signOut} className={`${row} text-rose-600`}>
          <LogOut className="w-5 h-5" />
          <span className="flex-1">Keluar</span>
        </button>
      </div>
    </div>
  );
}
