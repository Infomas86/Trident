import React, { useEffect, useState } from 'react';
import { MessageSquarePlus, Send, CheckCircle2, Inbox, Trash2, Check, Eye } from 'lucide-react';
import { useApp } from '../context/AppContext';
import * as api from '../lib/api';

const CATEGORIES = [
  { id: 'saran', label: 'Saran' },
  { id: 'kritik', label: 'Kritik' },
  { id: 'apresiasi', label: 'Apresiasi' },
  { id: 'lainnya', label: 'Lainnya' },
];

const STATUS_BADGE = {
  baru: { label: 'Baru', cls: 'bg-[#E0A12E]/25 text-[#5C3D00]' },
  dibaca: { label: 'Dibaca', cls: 'bg-[#EDF5F2] text-[#053B2F]' },
  selesai: { label: 'Selesai', cls: 'bg-[#053B2F] text-[#FAF9F6]' },
};

const CAT_BADGE = {
  saran: 'bg-emerald-50 text-emerald-800',
  kritik: 'bg-amber-50 text-amber-800',
  apresiasi: 'bg-sky-50 text-sky-800',
  lainnya: 'bg-slate-100 text-slate-700',
};

const formatDate = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
};

export default function FeedbackSection() {
  const { currentUser, isAdmin, isSuper: ctxSuper, showToast } = useApp(); const isSuper = Boolean(ctxSuper || currentUser?.isSuper);
  const [category, setCategory] = useState('saran');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  // Kotak masuk khusus Admin PAC & Super Admin
  const [inbox, setInbox] = useState([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const loadInbox = async () => {
    if (!isAdmin) return;
    setLoadingInbox(true);
    try {
      const rows = await api.listFeedbacks();
      setInbox(rows);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingInbox(false);
    }
  };

  useEffect(() => {
    if (isAdmin) loadInbox();
  }, [isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = message.trim();
    if (clean.length < 5) {
      showToast('Pesan saran/kritik minimal 5 karakter', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.submitFeedback({
        category,
        message: clean,
        senderName: isAnonymous ? 'Anonim' : (senderName.trim() || currentUser?.name || 'Anonim'),
        senderContact: isAnonymous ? '' : senderContact.trim(),
        isAnonymous,
      });
      setMessage('');
      setSent(true);
      showToast('Terima kasih! Saran & kritik Anda telah diterima.');
      if (isAdmin) loadInbox();
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal mengirim saran & kritik', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatus = async (id, nextStatus) => {
    setBusyId(id);
    try {
      await api.updateFeedbackStatus(id, nextStatus);
      setInbox((prev) => prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item)));
      showToast(`Status diubah menjadi ${STATUS_BADGE[nextStatus]?.label ?? nextStatus}`);
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal memperbarui status', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus saran/kritik ini secara permanen?')) return;
    setBusyId(id);
    try {
      await api.deleteFeedback(id);
      setInbox((prev) => prev.filter((item) => item.id !== id));
      showToast('Saran & kritik dihapus');
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal menghapus', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const newCount = inbox.filter((x) => x.status === 'baru').length;
  const filteredInbox = statusFilter === 'all' ? inbox : inbox.filter((x) => x.status === statusFilter);

  return (
    <section id="kotak-saran" className="space-y-5">
      <div className="space-y-1">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B67C13]">
          Suara Anggota &amp; Masyarakat
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#053B2F] tracking-tight">
          Kotak Saran &amp; Kritik
        </h2>
        <p className="text-xs sm:text-sm text-[#053B2F]/70 max-w-2xl">
          Sampaikan masukan, kritik membangun, atau apresiasi untuk kemajuan Pagar Nusa Kota Batam. Pesan Anda hanya dibaca oleh pengurus.
        </p>
      </div>

      {/* Form Kirim Saran & Kritik */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[26px] bg-white p-5 sm:p-6 shadow-[0_8px_30px_rgba(5,59,47,0.06)] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategory(c.id);
                  setSent(false);
                }}
                aria-pressed={category === c.id}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-colors ${
                  category === c.id
                    ? 'bg-[#053B2F] text-[#FAF9F6]'
                    : 'bg-[#EDF5F2] text-[#053B2F]/75 hover:bg-[#dfeCE7]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#053B2F]/80 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="rounded border-slate-300 text-[#053B2F] focus:ring-[#053B2F]"
            />
            <span>Kirim sebagai Anonim</span>
          </label>
        </div>

        {!isAnonymous && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#053B2F]/70 mb-1">
                Nama Pengirim (opsional)
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder={currentUser?.name || 'Nama Anda'}
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#053B2F]/12 text-xs sm:text-sm text-[#053B2F] placeholder-[#053B2F]/40 focus:border-[#E0A12E] outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#053B2F]/70 mb-1">
                Kontak WhatsApp / Email (opsional)
              </label>
              <input
                type="text"
                value={senderContact}
                onChange={(e) => setSenderContact(e.target.value)}
                placeholder="Contoh: 0812-xxxx-xxxx"
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#053B2F]/12 text-xs sm:text-sm text-[#053B2F] placeholder-[#053B2F]/40 focus:border-[#E0A12E] outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-[#053B2F]/70">
              Isi Saran / Kritik
            </label>
            <span className="text-[11px] text-[#053B2F]/45 tabular-nums">
              {message.length}/2000
            </span>
          </div>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (sent) setSent(false);
            }}
            maxLength={2000}
            required
            placeholder="Tuliskan saran, kritik, atau masukan Anda untuk kegiatan latihan, UKT, maupun aplikasi Trisula..."
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF9F6] border border-[#053B2F]/12 text-xs sm:text-sm text-[#053B2F] placeholder-[#053B2F]/40 focus:border-[#E0A12E] outline-none resize-y"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {sent ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              Masukan Anda sudah tersimpan. Terima kasih!
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#053B2F]/55">
              <MessageSquarePlus className="w-3.5 h-3.5" />
              Bersifat privat â€” hanya pengurus yang dapat membaca.
            </span>
          )}

          <button
            type="submit"
            disabled={submitting || message.trim().length < 5}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#053B2F] hover:bg-[#074d3e] disabled:opacity-50 text-[#FAF9F6] text-xs sm:text-sm font-extrabold shadow-sm transition active:scale-95"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Mengirim...' : 'Kirim Masukan'}</span>
          </button>
        </div>
      </form>

      {/* Kotak Masuk Khusus Admin PAC & Super Admin */}
      {isAdmin && (
        <div className="rounded-[26px] bg-[#EDF5F2] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-[#053B2F]" />
              <h3 className="text-sm sm:text-base font-extrabold text-[#053B2F]">
                Kotak Masuk Pengurus
              </h3>
              {newCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#E0A12E] text-[#053B2F] text-[11px] font-extrabold">
                  {newCount} baru
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                ['all', `Semua (${inbox.length})`],
                ['baru', 'Baru'],
                ['dibaca', 'Dibaca'],
                ['selesai', 'Selesai'],
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setStatusFilter(k)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                    statusFilter === k ? 'bg-[#053B2F] text-[#FAF9F6]' : 'bg-white text-[#053B2F]/75 hover:bg-white/80'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loadingInbox ? (
            <p className="text-xs text-[#053B2F]/60">Memuat kotak masuk...</p>
          ) : filteredInbox.length === 0 ? (
            <div className="rounded-2xl bg-white/80 p-4 text-xs text-[#053B2F]/65">
              Belum ada saran atau kritik pada filter ini.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredInbox.map((item) => {
                const st = STATUS_BADGE[item.status] ?? STATUS_BADGE.baru;
                return (
                  <div key={item.id} className="rounded-2xl bg-white p-4 space-y-2.5 shadow-[0_2px_12px_rgba(5,59,47,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${CAT_BADGE[item.category] ?? CAT_BADGE.lainnya}`}>
                          {item.category}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${st.cls}`}>
                          {st.label}
                        </span>
                        <span className="text-xs font-bold text-[#053B2F]">
                          {item.isAnonymous ? 'Anonim' : (item.senderName || 'Anonim')}
                        </span>
                        {!item.isAnonymous && item.senderContact && (
                          <span className="text-[11px] text-[#053B2F]/55">({item.senderContact})</span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#053B2F]/45">{formatDate(item.createdAt)}</span>
                    </div>

                    <p className="text-xs sm:text-sm text-[#053B2F]/85 whitespace-pre-wrap leading-relaxed">
                      {item.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {item.status === 'baru' && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleStatus(item.id, 'dibaca')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] text-[11px] font-bold"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Tandai Dibaca</span>
                        </button>
                      )}
                      {item.status !== 'selesai' && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleStatus(item.id, 'selesai')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#053B2F] hover:bg-[#074d3e] text-[#FAF9F6] text-[11px] font-bold"
                        >
                          <Check className="w-3 h-3" />
                          <span>Tandai Selesai</span>
                        </button>
                      )}
                      {isSuper && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleDelete(item.id)}
                          className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

