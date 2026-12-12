import React, { useEffect, useState } from 'react';
import { Bell, X, Send, Trash2, Megaphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import * as api from '../lib/api';

const READ_KEY = 'trisula_notif_last_read_v1';

const formatTime = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

export default function NotificationBell() {
  const { currentUser, isAdmin, isSuper: ctxSuper, showToast } = useApp();
  const isSuper = Boolean(ctxSuper || currentUser?.isSuper);

  const [open, setOpen] = useState(false);
  const [compose, setCompose] = useState(false);
  const [items, setItems] = useState([]);
  const [lastRead, setLastRead] = useState(() => localStorage.getItem(READ_KEY) || '');

  // Broadcast form (Admin PAC / Super Admin)
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [targetPac, setTargetPac] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [sending, setSending] = useState(false);

  const userId = currentUser?.id ?? null;

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    api.listNotifications()
      .then((rows) => { if (active) setItems(rows); })
      .catch((e) => console.error(e));

    let ch = null;
    try {
      const chName = `notif-live-${userId}-${Math.random().toString(36).slice(2, 8)}`;
      ch = supabase
        .channel(chName)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => {
          api.listNotifications()
            .then((rows) => {
              if (!active) return;
              setItems(rows);
              if (rows[0]) showToast(`Pengumuman baru: ${rows[0].title}`, 'info');
            })
            .catch(() => {});
        })
        .subscribe();
    } catch (e) {
      console.error('notif realtime error:', e);
    }

    return () => {
      active = false;
      if (ch) supabase.removeChannel(ch);
    };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!currentUser) return null;

  const unread = items.filter((n) => !lastRead || n.created_at > lastRead).length;

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const now = new Date().toISOString();
      setLastRead(now);
      try { localStorage.setItem(READ_KEY, now); } catch {}
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const pacToSend = isSuper ? (targetPac.trim() || null) : (currentUser?.pac || null);
      await api.sendNotification({
        title,
        body,
        targetPac: pacToSend,
        targetRole: targetRole || null,
        authorName: currentUser?.name || 'Pengurus',
      });
      setTitle('');
      setBody('');
      setCompose(false);
      const rows = await api.listNotifications();
      setItems(rows);
      showToast('Notifikasi berhasil disiarkan');
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal mengirim notifikasi', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus pengumuman notifikasi ini?')) return;
    try {
      await api.deleteNotification(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
      showToast('Notifikasi dihapus');
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal menghapus', 'error');
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggleOpen}
        aria-label="Buka Notifikasi"
        title="Notifikasi Pengurus"
        className="relative p-2 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-12 w-[calc(100vw-1.5rem)] sm:w-[360px] max-h-[75vh] flex flex-col rounded-3xl bg-white shadow-[0_20px_50px_rgba(5,59,47,0.22)] border border-[#053B2F]/12 overflow-hidden z-50">
          <div className="bg-[#053B2F] text-[#FAF9F6] px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#E0A12E]" />
              <span className="text-sm font-extrabold">Notifikasi Pengurus</span>
            </div>
            <div className="flex items-center gap-1.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setCompose((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E0A12E] text-[#053B2F] text-[11px] font-extrabold"
                >
                  <Megaphone className="w-3 h-3" />
                  <span>{compose ? 'Tutup Form' : 'Siarkan'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup"
                className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3.5 overflow-y-auto space-y-3 bg-[#FAF9F6]">
            {isAdmin && compose && (
              <form onSubmit={handleSend} className="rounded-2xl bg-white border border-[#E0A12E]/40 p-3.5 space-y-2.5">
                <div className="text-xs font-extrabold text-[#053B2F]">Kirim Siaran Notifikasi</div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Judul pengumuman (min. 3 karakter)"
                  maxLength={140}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-slate-200 text-xs text-[#053B2F] outline-none focus:border-[#E0A12E]"
                />
                <textarea
                  rows={3}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Isi pesan untuk anggota/penguji..."
                  maxLength={1000}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-slate-200 text-xs text-[#053B2F] outline-none focus:border-[#E0A12E] resize-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  {isSuper ? (
                    <input
                      type="text"
                      value={targetPac}
                      onChange={(e) => setTargetPac(e.target.value.toUpperCase())}
                      placeholder="PAC (kosong = semua)"
                      className="px-2.5 py-1.5 rounded-xl bg-[#FAF9F6] border border-slate-200 text-[11px] text-[#053B2F] outline-none"
                    />
                  ) : (
                    <div className="px-2.5 py-1.5 rounded-xl bg-[#EDF5F2] text-[11px] font-bold text-[#053B2F] truncate">
                      PAC: {currentUser?.pac || '-'}
                    </div>
                  )}
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-[#FAF9F6] border border-slate-200 text-[11px] text-[#053B2F] outline-none"
                  >
                    <option value="">Semua Peran</option>
                    <option value="anggota">Khusus Anggota</option>
                    <option value="penguji">Khusus Penguji</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-[#053B2F] hover:bg-[#074d3e] disabled:opacity-50 text-[#FAF9F6] text-xs font-extrabold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? 'Mengirim...' : 'Kirim Sekarang'}</span>
                </button>
              </form>
            )}

            {items.length === 0 ? (
              <div className="rounded-2xl bg-white p-5 text-xs text-slate-500 text-center border border-slate-100">
                Belum ada notifikasi dari pengurus.
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((n) => (
                  <div key={n.id} className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-extrabold text-[#053B2F] leading-snug">{n.title}</div>
                      <span className="text-[10px] text-slate-400 shrink-0">{formatTime(n.created_at)}</span>
                    </div>
                    <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">{n.body}</p>
                    <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
                      <span>
                        {n.author_name || 'Pengurus'}
                        {n.target_pac ? ` · PAC ${n.target_pac}` : ' · Semua PAC'}
                        {n.target_role ? ` · ${n.target_role}` : ''}
                      </span>
                      {isSuper && (
                        <button
                          type="button"
                          onClick={() => handleDelete(n.id)}
                          className="text-rose-500 hover:text-rose-700 inline-flex items-center gap-0.5 font-bold"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
