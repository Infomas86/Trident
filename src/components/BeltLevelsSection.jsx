import React, { useState } from 'react';
import { Award, ArrowRight, Lock } from 'lucide-react';
import { BELT_LEVELS, parseBeltInfo } from '../lib/belts';

// Ilustrasi Sabuk Hijau Pagar Nusa dengan strip warna di ujung kanan.
export function BeltSvg({ stripColor = '#F9C80E', className = 'w-full max-w-[210px] mx-auto' }) {
  return (
    <svg viewBox="0 0 220 96" className={className} aria-hidden="true">
      {/* Ujung kiri */}
      <path d="M55 64 L28 92 L58 92 L80 68 Z" fill="#1B6A49" />
      {/* Ujung kanan */}
      <path d="M165 64 L192 92 L162 92 L140 68 Z" fill="#145338" />
      {/* Strip tingkatan di ujung kanan */}
      <polygon
        points="151,75 160,85 186,85 177,75"
        fill={stripColor}
        stroke="rgba(0, 0, 0, 0.18)"
        strokeWidth="1"
      />
      {/* Lingkar utama sabuk */}
      <rect x="20" y="24" width="180" height="36" rx="18" fill="#166041" />
      <rect x="20" y="38" width="180" height="8" fill="#0A3A27" opacity="0.3" />
      {/* Simpul tengah */}
      <rect x="88" y="18" width="44" height="48" rx="14" fill="#1B6A49" stroke="#0C3D28" strokeWidth="2" />
      <line x1="94" y1="31" x2="126" y2="31" stroke="#0C3D28" strokeWidth="2" opacity="0.4" />
      <line x1="94" y1="53" x2="126" y2="53" stroke="#0C3D28" strokeWidth="2" opacity="0.4" />
    </svg>
  );
}

// Kartu status sabuk pribadi saat login (klik untuk membuka/scroll ke jenjang tingkatan).
export function PersonalBeltCard({ belt, onClick, className = '' }) {
  const info = parseBeltInfo(belt);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-[26px] bg-[#EDF5F2] hover:bg-[#e3f0eb] p-5 text-left flex flex-col justify-between transition active:scale-[0.99] overflow-hidden ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#053B2F]/55">
            Tingkat Sabuk
          </span>
          <h3 className="text-base sm:text-lg font-extrabold text-[#053B2F] leading-snug mt-0.5">
            {info.title}
          </h3>
          <p className="text-xs sm:text-sm font-bold text-[#053B2F]/80">{info.strip}</p>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-[#053B2F]/70 bg-white/75 px-2.5 py-1 rounded-full">
          <span>Jenjang</span>
          <ArrowRight className="w-3 h-3" />
        </span>
      </div>

      <BeltSvg stripColor={info.color} className="w-full max-w-[190px] sm:max-w-[220px] mx-auto mt-3" />
    </button>
  );
}

// Seksi interaktif 6 Tingkatan Sabuk & Kurikulum UKT (jenjang sabuk publik; rincian materi khusus login).
export default function BeltLevelsSection({ id = 'tingkatan-sabuk', userBelt = '', isLoggedIn = false, onRequireLogin = null }) {
  const userInfo = userBelt ? parseBeltInfo(userBelt) : null;
  const [activeIdx, setActiveIdx] = useState(userInfo ? userInfo.idx : 1); // default Strip Kuning
  const current = BELT_LEVELS[activeIdx] ?? BELT_LEVELS[1];

  return (
    <section id={id} className="space-y-5 scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C28317]">
            <Award className="w-3.5 h-3.5" />
            <span>Kurikulum Resmi</span>
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#053B2F] tracking-tight mt-0.5">
            Tingkatan Sabuk &amp; Materi UKT
          </h2>
          <p className="text-xs sm:text-sm text-[#053B2F]/65 mt-0.5">
            Jenjang resmi Sabuk Hijau Pagar Nusa dari Strip Putih hingga Pendadaran Strip Hitam.
          </p>
        </div>
      </div>

      {/* Pilihan 6 tingkatan sabuk */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {BELT_LEVELS.map((b, idx) => {
          const selected = idx === activeIdx;
          const isMine = userInfo && userInfo.idx === idx;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-pressed={selected}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                selected
                  ? 'bg-[#053B2F] text-[#FAF9F6] shadow-xs'
                  : 'bg-[#EDF5F2] text-[#053B2F] hover:bg-[#dfeee9]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ background: b.color, border: `1px solid ${b.dotBorder}` }}
              />
              <span>{b.name}</span>
              {isMine && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                  selected ? 'bg-[#E0A12E] text-[#053B2F]' : 'bg-[#053B2F]/10 text-[#053B2F]'
                }`}>
                  Anda
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Kartu Visual Sabuk + Daftar Materi Resmi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 rounded-[26px] p-5 sm:p-6 bg-[#EDF5F2] text-[#053B2F] flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#053B2F]/55">
                Tingkat Sabuk
              </span>
              <h3 className="text-lg sm:text-xl font-extrabold leading-snug mt-0.5">
                Sabuk Hijau
              </h3>
              <p className="text-sm font-bold text-[#053B2F]/80">{current.name}</p>
            </div>
            <span className="shrink-0 text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#053B2F] text-[#E0A12E]">
              {current.badge}
            </span>
          </div>

          <BeltSvg stripColor={current.color} className="w-full max-w-[220px] mx-auto my-2" />

          <div className="pt-3 border-t border-[#053B2F]/10 flex items-center justify-between text-xs font-semibold text-[#053B2F]/70">
            <span>Tingkat {activeIdx + 1} dari {BELT_LEVELS.length}</span>
            <span className="font-extrabold text-[#053B2F]">{current.flow}</span>
          </div>
        </div>

        <div className="lg:col-span-7 trident-card rounded-[26px] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C28317]">
              Materi &amp; Syarat Kenaikan
            </span>
            <p className="text-xs sm:text-sm text-[#053B2F]/75 mt-1 leading-relaxed">
              {current.desc}
            </p>
          </div>

          {isLoggedIn ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {current.materi.map((m, idx) => (
                <div
                  key={m.no}
                  className={`rounded-2xl p-3.5 ${idx % 2 === 0 ? 'bg-[#EDF5F2]/80' : 'bg-[#F6EFE0]/80'}`}
                >
                  <div className="text-xs font-extrabold text-[#053B2F]">
                    {m.no}. {m.judul}
                  </div>
                  {m.sub.length > 0 ? (
                    <p className="text-[11px] text-[#053B2F]/70 mt-1 leading-relaxed">
                      {m.sub.join(' · ')}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#053B2F]/60 mt-1">
                      Evaluasi langsung oleh tim penguji UKT.
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl p-5 bg-[#FAF9F6] border border-dashed border-[#053B2F]/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#F6EFE0] text-[#C28317] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#053B2F]">
                    Rincian Materi Khusus Anggota
                  </div>
                  <p className="text-xs text-[#053B2F]/65 mt-0.5 leading-relaxed">
                    Masuk terlebih dahulu untuk melihat daftar materi Fisik, Teknik Dasar, Jurus, dan Ke-Pagar Nusa-an pada tingkatan {current.name}.
                  </p>
                </div>
              </div>
              {onRequireLogin && (
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="shrink-0 px-4 py-2 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] text-xs font-extrabold shadow-xs transition active:scale-95"
                >
                  Masuk
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
