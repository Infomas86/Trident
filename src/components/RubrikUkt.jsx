import React, { useState } from 'react';
import { Search, X, FileText, FileSpreadsheet, Trash2, ArrowLeft, ArrowRight, Wifi, WifiOff, Lock } from 'lucide-react';
import { TEMPLATE, GRADES, templateIndex, gradedCount } from '../lib/rubrik';
import SertifikatUkt from './SertifikatUkt';

const GRADE_LABEL = {
  A: 'Sangat Baik',
  B: 'Baik',
  C: 'Cukup',
  D: 'Kurang',
  E: 'Perlu Latihan',
};

const tingkatLabel = (ti, short = true) => {
  if (ti < 0) return 'Tingkat tak dikenali';
  const t = TEMPLATE[ti];
  return short ? `${t.dari.replace('Strip ', '')} → ${t.ke.replace('Strip ', '')}` : `${t.dari} → ${t.ke}`;
};

const beltColor = (ti) => {
  if (ti < 0) return '#64748b';
  const c = TEMPLATE[ti].warnaKe;
  return c === '#F9C80E' ? '#CA8A04' : c;
};

const beltHex = (label = '') => {
  const s = String(label).toLowerCase();
  if (s.includes('hitam')) return '#18181b';
  if (s.includes('cokelat') || s.includes('coklat')) return '#7B4A2E';
  if (s.includes('biru')) return '#1E5BD8';
  if (s.includes('merah')) return '#D32F2F';
  if (s.includes('kuning')) return '#E0A12E';
  if (s.includes('putih')) return '#CBD5E1';
  return '#053B2F';
};

function Progress({ c }) {
  const { done, total } = gradedCount(c);
  const [cls, label] =
    total === 0 ? ['bg-rose-50 text-rose-700', 'Sabuk?']
    : done === total ? ['bg-[#053B2F] text-[#E0A12E]', 'Lengkap']
    : done > 0 ? ['bg-[#F6EFE0] text-[#053B2F]', `${done}/${total}`]
    : ['bg-[#EDF5F2] text-[#053B2F]/60', 'Belum'];
  return <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full tabular-nums ${cls}`}>{label}</span>;
}

// Penilaian UKT model rubrik: Master-Detail Athletic Editorial (tombol lingkaran A-E + progress ring + tonal surfaces).
export default function RubrikUkt({ candidates, onGrade, onDelete, onExportExcel, area, isOnline = true, offlineCount = 0, currentUserId = null, canEditLocked = false }) {
  const [view, setView] = useState('input'); // 'input' | 'hasil'
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState(null); // null = daftar terbuka di HP
  const [showCert, setShowCert] = useState(false);

  const items = candidates.map((c) => ({ c, ti: templateIndex(c.targetBelt, c.currentBelt) }));
  const rank = (ti) => (ti < 0 ? 99 : ti);
  const present = [...new Set(items.map((x) => x.ti))].sort((a, b) => rank(a) - rank(b));
  const needle = q.trim().toLowerCase();
  const shown = items
    .filter((x) => (filter === 'all' || x.ti === filter) && [x.c.name, x.c.regNumber].some((v) => v?.toLowerCase().includes(needle)))
    .sort((a, b) => rank(a.ti) - rank(b.ti) || a.c.name.localeCompare(b.c.name));

  const selected = selectedId ? shown.find((x) => x.c.id === selectedId) ?? null : null;
  const active = selected ?? shown[0] ?? null;
  const activeIdx = active ? shown.findIndex((x) => x.c.id === active.c.id) : -1;
  const nextCandidate = shown.length > 1 && activeIdx >= 0 ? shown[(activeIdx + 1) % shown.length] : null;
  const tpl = active && active.ti >= 0 ? TEMPLATE[active.ti] : null;
  const activeProgress = active ? gradedCount(active.c) : { done: 0, total: 0 };

  const openParticipant = (id) => {
    setSelectedId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGradeTap = (m, g) => {
    if (!active) return;
    const val = active.c.predikat?.[m.no];
    if (val && !canEditLocked) return; // Terkunci bagi penguji setelah disubmit; hanya Admin yang dapat mengubah.
    const next = val === g ? null : g;
    const gradedByOther = Boolean(val && active.c.examinerId && currentUserId && active.c.examinerId !== currentUserId);
    if (gradedByOther) {
      const who = active.c.examinerName || 'penguji lain';
      const msg = next
        ? `Materi ${m.no} (${m.judul}) sudah dinilai "${val}" oleh ${who}. Yakin ingin menimpa menjadi "${next}"?`
        : `Materi ${m.no} (${m.judul}) sudah dinilai "${val}" oleh ${who}. Yakin ingin menghapus nilai ini?`;
      if (!window.confirm(msg)) return;
    }
    onGrade(active.c.id, m.no, next);
  };

  const goNext = () => {
    if (!nextCandidate) return;
    openParticipant(nextCandidate.c.id);
  };

  const tab = (key, label, color) => (
    <button
      key={String(key)}
      onClick={() => setFilter(key)}
      aria-pressed={filter === key}
      className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
        filter === key ? 'bg-[#053B2F] text-[#FAF9F6]' : 'bg-[#EDF5F2] text-[#053B2F] hover:bg-[#e1eeea]'
      }`}
    >
      {color && <span className="w-2.5 h-2.5 rounded-full ring-1 ring-black/10" style={{ background: color }} />}
      {label}
    </button>
  );

  const filterBar = (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {tab('all', `Semua (${items.length})`)}
        {present.map((ti) =>
          tab(ti, `${ti < 0 ? 'Tingkat tak dikenali' : TEMPLATE[ti].ke} (${items.filter((x) => x.ti === ti).length})`, ti < 0 ? null : TEMPLATE[ti].warnaKe),
        )}
      </div>
      <div className="relative">
        <Search className="w-4 h-4 text-[#053B2F]/45 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama atau no. registrasi peserta"
          aria-label="Cari nama peserta"
          className="w-full pl-11 pr-10 py-3 rounded-full bg-[#EDF5F2]/85 text-sm text-[#053B2F] placeholder-[#053B2F]/45 focus:bg-white focus:ring-2 focus:ring-[#053B2F]/20 outline-none transition"
        />
        {q && (
          <button onClick={() => setQ('')} aria-label="Hapus pencarian" className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#053B2F]/50 hover:text-[#053B2F]">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  if (candidates.length === 0) {
    return (
      <div className="rounded-[24px] p-6 bg-[#EDF5F2] text-sm font-medium text-[#053B2F]/75">
        Belum ada peserta di UKT ini. Tambah lewat tombol "Tambah Peserta" atau "Impor CSV".
      </div>
    );
  }

  const ringRadius = 18;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringPct = activeProgress.total > 0 ? activeProgress.done / activeProgress.total : 0;
  const ringOffset = ringCirc * (1 - ringPct);

  return (
    <div className="space-y-4">
      <div className={selected && view === 'input' ? 'hidden lg:block space-y-4' : 'space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-full bg-[#EDF5F2] w-full sm:w-auto">
            {[['input', 'Input Penilaian'], ['hasil', 'Lihat Hasil']].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setView(k)}
                className={`flex-1 sm:flex-none px-5 py-2 rounded-full text-xs font-extrabold transition-all ${
                  view === k ? 'bg-[#053B2F] text-[#FAF9F6] shadow-xs' : 'text-[#053B2F]/70 hover:text-[#053B2F]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {onExportExcel && (
            <button
              type="button"
              onClick={() => onExportExcel(shown.map((x) => x.c))}
              disabled={shown.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#053B2F] hover:bg-[#074E3E] disabled:opacity-45 text-[#FAF9F6] text-xs font-bold shadow-xs transition"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#E0A12E]" />
              <span>Ekspor Excel</span>
            </button>
          )}
        </div>

        {filterBar}
      </div>

      {view === 'hasil' ? (
        <div className="overflow-x-auto trident-card rounded-[24px]">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#EDF5F2] text-[#053B2F]/70 uppercase text-[11px] tracking-wide">
              <tr>{['Peserta', 'Kenaikan', 'I', 'II', 'III', 'IV', 'Status'].map((h) => <th key={h} className={`px-3 py-3 font-extrabold ${h === 'Status' ? 'hidden sm:table-cell' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-[#053B2F]/6">
              {shown.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-8 text-center text-[#053B2F]/60">Tidak ada peserta yang cocok.</td></tr>
              )}
              {shown.map(({ c, ti }) => (
                <tr key={c.id} className="text-[#053B2F]">
                  <td className="px-3 py-3 min-w-28"><b className="font-bold">{c.name}</b><div className="text-[11px] text-[#053B2F]/55">{c.branch}</div></td>
                  <td className="px-3 py-3 whitespace-nowrap">{tingkatLabel(ti)}</td>
                  {['I', 'II', 'III', 'IV'].map((no) => (
                    <td key={no} className="px-3 py-3 text-center font-black tabular-nums">{c.predikat?.[no] ?? <span className="text-[#053B2F]/25 font-normal">–</span>}</td>
                  ))}
                  <td className="px-3 py-3 hidden sm:table-cell"><Progress c={c} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          {/* Master List */}
          <div className={`${selected ? 'hidden lg:block' : 'block'} lg:col-span-5 space-y-2.5`}>
            <div className="flex justify-between items-baseline px-1">
              <h3 className="text-sm font-extrabold text-[#053B2F]">Daftar Peserta</h3>
              <span className="text-xs font-semibold text-[#053B2F]/55">{shown.length} dari {items.length}</span>
            </div>
            {shown.length === 0 && (
              <p className="text-xs text-[#053B2F]/60 text-center py-8 bg-[#EDF5F2] rounded-[22px]">Tidak ada peserta yang cocok.</p>
            )}
            {shown.map(({ c, ti }, i) => {
              const isSelected = active?.c.id === c.id;
              return (
                <React.Fragment key={c.id}>
                  {filter === 'all' && (i === 0 || shown[i - 1].ti !== ti) && (
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#053B2F]/50 pt-2 px-1">
                      {tingkatLabel(ti, false)}
                    </div>
                  )}
                  <button
                    onClick={() => openParticipant(c.id)}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-[22px] text-left transition-all active:scale-[0.99] ${
                      isSelected
                        ? 'lg:bg-[#EDF5F2] bg-white shadow-[0_6px_22px_-8px_rgba(5,59,47,0.12)]'
                        : 'bg-white shadow-[0_4px_18px_-8px_rgba(5,59,47,0.08)] hover:bg-[#EDF5F2]/50'
                    }`}
                  >
                    <span
                      className="w-10 h-10 shrink-0 rounded-full text-white font-extrabold text-xs flex items-center justify-center shadow-xs"
                      style={{ background: beltColor(ti) }}
                    >
                      {c.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-extrabold text-[#053B2F] truncate">{c.name}</span>
                      <span className="block text-xs text-[#053B2F]/60 truncate">
                        {[c.branch || c.regNumber, ti >= 0 ? TEMPLATE[ti].ke : null, gradedCount(c).done > 0 && c.examinerName ? `Dinilai ${c.examinerName}` : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <Progress c={c} />
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          {/* Detail Tactile Evaluation Sheet (Screen 2 of Athletic Editorial mockup) */}
          {active && (
            <div className={`${selected ? 'block' : 'hidden lg:block'} lg:col-span-7 space-y-3.5`}>
              {/* Minimalist Top Bar inside focused sheet */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="lg:hidden w-10 h-10 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] flex items-center justify-center transition active:scale-95"
                  aria-label="Kembali ke daftar peserta"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="hidden lg:inline text-xs font-bold text-[#053B2F]/60">
                  Peserta {activeIdx + 1} dari {shown.length}
                </span>

                <span
                  className={`ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                    !isOnline || offlineCount > 0 ? 'bg-[#F6EFE0] text-[#053B2F]' : 'bg-[#EDF5F2] text-[#053B2F]'
                  }`}
                >
                  {!isOnline ? <WifiOff className="w-3.5 h-3.5 text-[#C28317]" /> : <Wifi className="w-3.5 h-3.5 text-emerald-700" />}
                  <span>
                    {!isOnline
                      ? `Offline • ${offlineCount} tersimpan`
                      : offlineCount > 0
                      ? `Online • ${offlineCount} antre`
                      : 'Tersinkronisasi'}
                  </span>
                </span>
              </div>

              {/* Soft-Mint Athlete Header Card + Belt Progression Bar + Circular Progress Ring */}
              <div className="rounded-[26px] p-4 sm:p-5 bg-[#EDF5F2] space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-[#053B2F] text-[#FAF9F6] font-extrabold text-sm flex items-center justify-center shrink-0">
                      {active.c.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-extrabold text-[#053B2F] leading-tight truncate">
                        {active.c.name}
                      </h3>
                      <p className="text-xs text-[#053B2F]/65 font-medium truncate">
                        {[active.c.branch, active.c.regNumber].filter(Boolean).join(' · ')}
                      </p>
                      {activeProgress.done > 0 && active.c.examinerName && (() => {
                        const gradedByOther = Boolean(active.c.examinerId && currentUserId && active.c.examinerId !== currentUserId);
                        return (
                          <span
                            className={`mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              gradedByOther ? 'bg-[#E0A12E]/25 text-[#5C3D00]' : 'bg-[#053B2F]/10 text-[#053B2F]/80'
                            }`}
                          >
                            {gradedByOther ? `Sudah dinilai oleh ${active.c.examinerName}` : `Dinilai oleh ${active.c.examinerName}`}
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  {onDelete && (
                    <button
                      onClick={() => window.confirm(`Hapus peserta ${active.c.name} beserta nilainya?`) && onDelete(active.c.id)}
                      className="shrink-0 p-2 rounded-full bg-white/80 hover:bg-rose-50 text-rose-600 transition-colors"
                      title="Hapus peserta"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {tpl && (
                  <div className="flex items-center gap-4">
                    <div className="flex-1 space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#053B2F]/70">
                        <span className="truncate">{tpl.dari} → {tpl.ke}</span>
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#E0A12E]/25 text-[#5C3D00]">{tpl.jenis}</span>
                      </div>
                      {/* Visual Belt Progression Track */}
                      <div className="relative h-3 rounded-full bg-white/80 overflow-hidden flex items-center">
                        <div className="h-full w-1/2" style={{ background: beltHex(tpl.dari) }} />
                        <div className="h-full w-1/2" style={{ background: beltHex(tpl.ke) }} />
                        <span className="absolute left-1/2 -translate-x-1/2 w-5 h-4 rounded-md bg-[#7B4A2E] ring-2 ring-[#EDF5F2]" />
                      </div>
                    </div>

                    {/* Circular Ring Indicator */}
                    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                      <svg viewBox="0 0 44 44" className="w-12 h-12 -rotate-90" aria-hidden="true">
                        <circle cx="22" cy="22" r={ringRadius} fill="none" stroke="rgba(5, 59, 47, 0.12)" strokeWidth="4" />
                        <circle
                          cx="22"
                          cy="22"
                          r={ringRadius}
                          fill="none"
                          stroke="#053B2F"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={ringCirc}
                          strokeDashoffset={ringOffset}
                        />
                      </svg>
                      <span className="absolute text-[11px] font-black text-[#053B2F] tabular-nums">
                        {activeProgress.done}/{activeProgress.total}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {!tpl ? (
                <div className="rounded-[24px] p-4 bg-rose-50 text-sm text-rose-800 font-medium">
                  Tingkat peserta ini tidak dikenali dari sabuk targetnya ("{active.c.targetBelt || 'kosong'}"). Impor ulang dengan Sabuk Target Strip Kuning, Merah, Biru, Cokelat, atau Hitam.
                </div>
              ) : (
                <>
                  {/* Alternating Borderless Tonal Cards + Big Circular A-E Tactile Buttons */}
                  {tpl.materi.map((m, idx) => {
                    const val = active.c.predikat?.[m.no];
                    const locked = Boolean(val && !canEditLocked);
                    const surface = idx % 2 === 0 ? 'bg-[#EDF5F2]' : 'bg-[#F6EFE0]';
                    const badgeCls = idx % 2 === 0 ? 'bg-[#053B2F]/10 text-[#053B2F]' : 'bg-[#E0A12E]/25 text-[#5C3D00]';
                    return (
                      <div key={m.no} className={`rounded-[24px] p-4 sm:p-5 ${surface} space-y-3`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm sm:text-base font-extrabold text-[#053B2F]">
                              {m.no}. {m.judul}
                            </h4>
                            {m.sub.length > 0 && (
                              <p className="text-xs text-[#053B2F]/65 mt-1 leading-relaxed">
                                {m.sub.join(' · ')}
                              </p>
                            )}
                          </div>
                          {val ? (
                            <span className={`shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold ${badgeCls}`}>
                              {locked && <Lock className="w-3 h-3" />}
                              <span>{GRADE_LABEL[val]}{locked ? ' · Terkunci' : ''}</span>
                            </span>
                          ) : (
                            <span className="shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/70 text-[#053B2F]/45">
                              Belum
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          {GRADES.map((g) => (
                            <button
                              key={g}
                              type="button"
                              disabled={locked}
                              onClick={() => handleGradeTap(m, g)}
                              aria-pressed={val === g}
                              title={locked ? 'Nilai sudah dikunci — hanya Admin yang dapat mengubah' : undefined}
                              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full text-sm font-extrabold transition-all duration-150 ${
                                locked
                                  ? val === g
                                    ? 'bg-[#053B2F] text-[#FAF9F6] shadow-md cursor-not-allowed'
                                    : 'bg-white/60 text-[#053B2F]/35 cursor-not-allowed'
                                  : val === g
                                  ? 'bg-[#053B2F] text-[#FAF9F6] shadow-md scale-105 active:scale-90'
                                  : 'bg-white text-[#053B2F] shadow-[0_2px_10px_rgba(5,59,47,0.06)] hover:bg-white/90 active:scale-90'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  {/* Pill Action Row */}
                  <div className="space-y-2.5 pt-1">
                    {nextCandidate && (
                      <button
                        type="button"
                        onClick={goNext}
                        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] text-sm font-extrabold shadow-[0_8px_20px_rgba(224,161,46,0.3)] transition active:scale-[0.99]"
                      >
                        <span>Simpan &amp; Lanjut: {nextCandidate.c.name.split(' ')[0]}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowCert(true)}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] text-xs sm:text-sm font-bold transition"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Lihat Lembar Hasil Resmi</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {showCert && active && tpl && (
        <div className="fixed inset-0 z-50 bg-[#053B2F]/50 backdrop-blur-xs overflow-y-auto p-3 sm:p-6" onClick={() => setShowCert(false)}>
          <div className="max-w-xl mx-auto" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowCert(false)} aria-label="Tutup" className="ml-auto mb-2 flex items-center gap-1 px-4 py-2 rounded-full bg-white text-[#053B2F] text-xs font-extrabold shadow">
              <X className="w-4 h-4" /> Tutup
            </button>
            <SertifikatUkt candidate={active.c} template={tpl} area={active.c.structure?.pac || area} />
          </div>
        </div>
      )}
    </div>
  );
}
