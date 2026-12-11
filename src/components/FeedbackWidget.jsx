import React, { useEffect, useState } from 'react';
import { MessageCircle, X, Send, CheckCircle2, Inbox, Trash2, Check, Eye } from 'lucide-react';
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
    return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
};

export default function FeedbackWidget() {
  const { currentUser, isAdmin, isSuper: ctxSuper, showToast } = useApp();
  const isSuper = Boolean(ctxSuper || currentUser?.isSuper);

  const [open, setOpen] = useState(false);
  const [bubbleHidden, setBubbleHidden] = useState(false);
  const [tab, setTab] = useState('send'); // 'send' | 'inbox'

  // Form state
  const [category, setCategory] = useState('saran');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  // Admin inbox state
  const [inbox, setInbox] = useState([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const refreshInbox = async () => {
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
    if (!isAdmin) return undefined;
    let active = true;
    api.listFeedbacks().then((rows) => {
      if (active) setInbox(rows);
    }).catch((e) => console.error(e));
    return () => { active = false; };
  }, [isAdmin]);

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
      if (isAdmin) refreshInbox();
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
    <div className="fixed bottom-24 lg:bottom-6 right-4 lg:right-6 z-40 no-print flex flex-col items-end gap-2.5">
      {/* Floating Popover Panel */}
      {open && (
        <div className="w-[calc(100vw-2rem)] sm:w-[370px] max-h-[72vh] flex flex-col rounded-3xl bg-white shadow-[0_20px_50px_rgba(5,59,47,0.22)] border border-[#053B2F]/12 overflow-hidden animate-fadeIn">
          {/* Header */}
          <div className="bg-[#053B2F] text-[#FAF9F6] px-4 py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#E0A12E] text-[#053B2F] flex items-center justify-center shrink-0 shadow-inner">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold leading-tight truncate">Kotak Saran &amp; Kritik</h3>
                <p className="text-[11px] text-[#EDF5F2]/75 truncate">Pagar Nusa Kota Batam</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup Kotak Saran"
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Admin Tab Switcher */}
          {isAdmin && (
            <div className="px-3 pt-2.5 pb-1 bg-[#FAF9F6] border-b border-slate-100 flex gap-1.5">
              <button
                type="button"
                onClick={() => setTab('send')}
                className={`flex-1 py-1.5 rounded-full text-xs font-extrabold transition-colors ${
                  tab === 'send' ? 'bg-[#053B2F] text-[#FAF9F6]' : 'bg-white text-[#053B2F]/70 hover:text-[#053B2F]'
                }`}
              >
                Kirim Masukan
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('inbox');
                  refreshInbox();
                }}
                className={`flex-1 py-1.5 rounded-full text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 ${
                  tab === 'inbox' ? 'bg-[#053B2F] text-[#FAF9F6]' : 'bg-white text-[#053B2F]/70 hover:text-[#053B2F]'
                }`}
              >
                <Inbox className="w-3.5 h-3.5" />
                <span>Masuk</span>
                {newCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#E0A12E] text-[#053B2F] text-[10px] font-black">
                    {newCount}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Scrollable Body */}
          <div className="p-4 overflow-y-auto space-y-3 bg-[#FAF9F6]/60">
            {tab === 'send' || !isAdmin ? (
              <form onSubmit={handleSubmit} className="space-y-3">
                <p className="text-xs text-[#053B2F]/75 leading-relaxed bg-white rounded-2xl p-3 border border-slate-100">
                  Halo! Ada saran, kritik membangun, atau masukan untuk latihan, UKT, maupun aplikasi Trisula? Pesan Anda hanya dibaca pengurus.
                </p>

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
                      className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition-colors ${
                        category === c.id
                          ? 'bg-[#053B2F] text-[#FAF9F6]'
                          : 'bg-white border border-slate-200 text-[#053B2F]/75 hover:border-[#053B2F]/30'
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

                {!isAnonymous && (
                  <div className="grid grid-cols-1 gap-2">
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder={currentUser?.name ? `Nama (${currentUser.name})` : 'Nama Anda (opsional)'}
                      maxLength={80}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-[#053B2F] placeholder-slate-400 focus:border-[#E0A12E] outline-none"
                    />
                    <input
                      type="text"
                      value={senderContact}
                      onChange={(e) => setSenderContact(e.target.value)}
                      placeholder="WhatsApp / Email (opsional)"
                      maxLength={80}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-[#053B2F] placeholder-slate-400 focus:border-[#E0A12E] outline-none"
                    />
                  </div>
                )}

                <div>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (sent) setSent(false);
                    }}
                    maxLength={2000}
                    required
                    placeholder="Tulis saran atau kritik Anda di sini..."
                    className="w-full px-3 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs text-[#053B2F] placeholder-slate-400 focus:border-[#E0A12E] outline-none resize-none"
                  />
                  <div className="flex items-center justify-between mt-1">
                    {sent ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Terkirim! Terima kasih.
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Minimal 5 karakter</span>
                    )}
                    <span className="text-[10px] text-slate-400 tabular-nums">{message.length}/2000</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || message.trim().length < 5}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#053B2F] hover:bg-[#074d3e] disabled:opacity-50 text-[#FAF9F6] text-xs font-extrabold shadow-sm transition active:scale-[0.99]"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Mengirim...' : 'Kirim Masukan'}</span>
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1">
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
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors ${
                        statusFilter === k ? 'bg-[#053B2F] text-[#FAF9F6]' : 'bg-white border border-slate-200 text-[#053B2F]/75'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {loadingInbox ? (
                  <p className="text-xs text-slate-500 text-center py-4">Memuat kotak masuk...</p>
                ) : filteredInbox.length === 0 ? (
                  <div className="rounded-2xl bg-white p-4 text-xs text-slate-500 text-center border border-slate-100">
                    Belum ada saran atau kritik.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredInbox.map((item) => {
                      const st = STATUS_BADGE[item.status] ?? STATUS_BADGE.baru;
                      return (
                        <div key={item.id} className="rounded-2xl bg-white p-3 space-y-2 border border-slate-100 shadow-xs">
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${CAT_BADGE[item.category] ?? CAT_BADGE.lainnya}`}>
                                {item.category}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${st.cls}`}>
                                {st.label}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400">{formatDate(item.createdAt)}</span>
                          </div>

                          <div className="text-[11px] font-bold text-[#053B2F]">
                            {item.isAnonymous ? 'Anonim' : (item.senderName || 'Anonim')}
                            {!item.isAnonymous && item.senderContact && (
                              <span className="font-normal text-slate-500"> · {item.senderContact}</span>
                            )}
                          </div>

                          <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                            {item.message}
                          </p>

                          <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
                            {item.status === 'baru' && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleStatus(item.id, 'dibaca')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EDF5F2] text-[#053B2F] text-[10px] font-bold"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Dibaca</span>
                              </button>
                            )}
                            {item.status !== 'selesai' && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleStatus(item.id, 'selesai')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#053B2F] text-[#FAF9F6] text-[10px] font-bold"
                              >
                                <Check className="w-3 h-3" />
                                <span>Selesai</span>
                              </button>
                            )}
                            {isSuper && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => handleDelete(item.id)}
                                className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-full bg-rose-50 text-rose-600 text-[10px] font-bold"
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
          </div>
        </div>
      )}

      {/* Floating Speech Bubble + Round Mascot/Icon Launcher */}
      {!open && !bubbleHidden && (
        <div className="relative flex items-center gap-1.5 bg-white text-[#053B2F] pl-4 pr-2.5 py-2 rounded-full shadow-[0_8px_28px_rgba(5,59,47,0.14)] border border-slate-100 animate-fadeIn">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#053B2F] whitespace-nowrap"
          >
            Ada saran atau kritik?
          </button>
          <button
            type="button"
            onClick={() => setBubbleHidden(true)}
            aria-label="Sembunyikan sapaan"
            className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Buka Kotak Saran & Kritik"
        className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[#E0A12E] to-[#F5C55B] text-[#053B2F] flex items-center justify-center shadow-[0_10px_25px_rgba(5,59,47,0.22)] ring-4 ring-white/90 hover:scale-105 active:scale-95 transition-transform"
      >
        <span className="w-11 h-11 rounded-full bg-[#053B2F] text-[#FAF9F6] flex items-center justify-center">
          {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5 text-[#E0A12E]" />}
        </span>
        {isAdmin && newCount > 0 && !open && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
            {newCount > 99 ? '99+' : newCount}
          </span>
        )}
      </button>
    </div>
  );
}
