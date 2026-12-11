import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserError } from '../lib/api';
import { validatePassword } from '../lib/password';

// Layar buat sandi baru. Wajib (tidak bisa ditutup) setelah admin mereset sandi atau setelah membuka
// tautan reset dari email; opsional (ada tombol Batal) bila dibuka dari tombol "Ganti Sandi".
export default function ForcePasswordModal() {
  const { currentUser, recovery, showChangePassword, setShowChangePassword, changeOwnPassword, showToast } = useApp();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const forced = !!currentUser?.mustChangePassword || recovery;
  if (!forced && !showChangePassword) return null;

  const submit = async (e) => {
    e.preventDefault();
    const pwErr = validatePassword(pw);
    if (pwErr) return showToast(pwErr, 'error');
    if (pw !== pw2) return showToast('Konfirmasi sandi tidak sama', 'error');
    setBusy(true);
    try {
      await changeOwnPassword(pw);
      setPw('');
      setPw2('');
    } catch (err) {
      console.error(err);
      showToast(err instanceof UserError ? err.message : 'Gagal mengganti sandi', 'error');
    } finally { setBusy(false); }
  };

  const cls = 'w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-sm focus:border-amber-500 outline-none';
  const sub = recovery ? 'Buat sandi baru untuk akun Anda.' : currentUser?.mustChangePassword ? 'Sandi Anda baru direset admin. Buat sandi sendiri untuk melanjutkan.' : 'Masukkan sandi baru untuk akun Anda.';
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-white/90 backdrop-blur-md">
      <form onSubmit={submit} className="w-full max-w-sm bg-slate-50 border border-amber-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">{forced ? 'Buat Sandi Baru' : 'Ganti Sandi'}</h2>
          <p className="text-xs text-slate-500 mt-1">{sub}</p>
        </div>
        <input className={cls} type="password" autoComplete="new-password" minLength={8} required placeholder="Sandi baru (min. 8: huruf, angka, simbol)" value={pw} onChange={(e) => setPw(e.target.value)} />
        <p className="text-[11px] text-slate-500 -mt-2">Minimal 8 karakter, wajib huruf, angka, dan simbol (misal !@#$%).</p>
        <input className={cls} type="password" autoComplete="new-password" minLength={8} required placeholder="Ulangi sandi baru" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        <div className="flex gap-2">
          {!forced && (
            <button type="button" onClick={() => setShowChangePassword(false)} className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold">Batal</button>
          )}
          <button type="submit" disabled={busy} className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-xs uppercase tracking-wider">
            {busy ? 'Menyimpan...' : 'Simpan Sandi'}
          </button>
        </div>
      </form>
    </div>
  );
}
