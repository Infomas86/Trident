import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ORGANIZATIONAL_HIERARCHY } from '../data/static';
import { waNumber } from '../lib/phone';
import heroImg from '../assets/hero.png';
import UnitNavigator from './UnitNavigator';
import {
  Shield,
  Zap,
  Users,
  Award,
  Calendar,
  Sparkles,
  Edit3,
  Building2,
  Trophy,
  Network,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Clock,
  Plus,
  Trash2,
  MessageCircle,
  Save,
} from 'lucide-react';

export default function VisiMisiSection() {
  const {
    stats,
    handleUpdateStats,
    heroData,
    handleUpdateHero,
    trainingGrounds,
    trainingUnits,
    handleAddTrainingUnit,
    handleDeleteTrainingUnit,
    handleUpdateTrainingGround,
    handleAddTrainingGround,
    handleDeleteTrainingGround,
    timeline,
    handleAddTimeline,
    handleUpdateTimeline,
    handleDeleteTimeline,
    pillars,
    handleUpdatePillar,
    handleAddPillar,
    handleDeletePillar,
    newsList,
    campaignList,
    currentUser,
    isStaff,
    isAdmin,
    navigateToTab,
  } = useApp();

  // Active Tier in Hierarchy diagram
  const [activeTierLevel, setActiveTierLevel] = useState(6); // Default to PAR (Tempat Latihan)

  // Edit Stats Modal
  const [isEditingStats, setIsEditingStats] = useState(false);
  const [statsForm, setStatsForm] = useState({ ...stats });

  // Admin CMS: Edit Hero Modal
  const [isEditingHero, setIsEditingHero] = useState(false);
  const [heroForm, setHeroForm] = useState({ ...heroData });

  // Admin CMS: Edit / Add Timeline (Sejarah) Modal — form null = closed, form.id = editing
  const EMPTY_TIMELINE = { year: '', title: '', desc: '', badge: '' };
  const [timelineForm, setTimelineForm] = useState(null);
  const handleSaveTimeline = async (e) => {
    e.preventDefault();
    const { id, ...fields } = timelineForm;
    const saved = id ? await handleUpdateTimeline(id, fields) : await handleAddTimeline(fields);
    if (saved !== false) setTimelineForm(null);
  };

  // Admin CMS: Edit / Add Pillar Modal
  const [editingPillar, setEditingPillar] = useState(null); // null or pillar object
  const [isAddPillarOpen, setIsAddPillarOpen] = useState(false);
  const [newPillarForm, setNewPillarForm] = useState({
    title: '',
    desc: '',
    icon: 'Shield',
  });

  // Admin CMS: Edit / Add Training Ground Modal
  const [editingTrainingGround, setEditingTrainingGround] = useState(null); // null or ground object
  const [isAddGroundOpen, setIsAddGroundOpen] = useState(false);
  const [nav, setNav] = useState({}); // { pacId, rantingId } penelusuran PAC -> Ranting
  const navPac = trainingUnits.find((u) => u.id === nav.pacId);
  const navRanting = trainingUnits.find((u) => u.id === nav.rantingId);
  const [groundForm, setGroundForm] = useState({
    name: '',
    tier: 'Anak Ranting (PAR)',
    parentPR: '',
    address: '',
    trainerName: '',
    trainerBelt: 'Sabuk Hijau Strip Hitam',
    trainerPhone: '',
    trainerPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    schedule: '',
    facilitiesText: 'Matras Standar IPSI, Samsak Gantung, Body Protector, P3K',
    badge: 'Tempat Latihan Resmi',
    description: '',
  });

  const handleStatsSubmit = (e) => {
    e.preventDefault();
    handleUpdateStats({
      activeMembers: Number(statsForm.activeMembers),
      medalsCount: Number(statsForm.medalsCount),
      padepokanBranches: Number(statsForm.padepokanBranches),
      masterCouncil: Number(statsForm.masterCouncil),
    });
    setIsEditingStats(false);
  };

  const handleHeroSubmit = (e) => {
    e.preventDefault();
    handleUpdateHero(heroForm);
    setIsEditingHero(false);
  };

  const handleSavePillarEdit = (e) => {
    e.preventDefault();
    if (!editingPillar) return;
    handleUpdatePillar(editingPillar.id, editingPillar);
    setEditingPillar(null);
  };

  const handleCreateNewPillar = (e) => {
    e.preventDefault();
    handleAddPillar(newPillarForm);
    setIsAddPillarOpen(false);
    setNewPillarForm({ title: '', desc: '', icon: 'Shield' });
  };

  const handleOpenGroundEdit = (ground) => {
    setEditingTrainingGround(ground);
    setGroundForm({
      ...ground,
      facilitiesText: (ground.facilities || []).join(', '),
    });
  };

  const handleSaveGroundEdit = (e) => {
    e.preventDefault();
    if (!editingTrainingGround) return;
    const facilities = groundForm.facilitiesText.split(',').map((s) => s.trim()).filter(Boolean);
    handleUpdateTrainingGround(editingTrainingGround.id, {
      ...groundForm,
      facilities,
    });
    setEditingTrainingGround(null);
  };

  const handleCreateNewGround = (e) => {
    e.preventDefault();
    const facilities = groundForm.facilitiesText.split(',').map((s) => s.trim()).filter(Boolean);
    handleAddTrainingGround({
      ...groundForm,
      facilities,
      activeStudents: 30,
      rantingId: nav.rantingId,
      parentPR: `${navRanting?.name ?? ''} - ${navPac?.name ?? ''}`,
    });
    setIsAddGroundOpen(false);
    setGroundForm({
      name: '',
      tier: 'Anak Ranting (PAR)',
      parentPR: '',
      address: '',
      trainerName: '',
      trainerBelt: 'Sabuk Hijau Strip Hitam',
      trainerPhone: '',
      trainerPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      schedule: '',
      facilitiesText: 'Matras Standar IPSI, Samsak Gantung, Body Protector, P3K',
      badge: 'Tempat Latihan Resmi',
      description: '',
    });
  };

  const getPillarIcon = (name) => {
    switch (name) {
      case 'Shield': return Shield;
      case 'Zap': return Zap;
      case 'Users': return Users;
      default: return Award;
    }
  };

  const latestNews = newsList?.[0] ?? null;
  const topCampaign = campaignList?.[0] ?? null;
  const donPct =
    topCampaign && topCampaign.targetAmount > 0
      ? Math.min(100, Math.round((topCampaign.collectedAmount / topCampaign.targetAmount) * 100))
      : 66;
  const arcLen = 125.6;
  const arcOffset = arcLen - (arcLen * donPct) / 100;

  const userBelt = currentUser?.belt || 'Sabuk Hijau • Strip Kuning';
  const [beltTitle, beltStrip] = userBelt.includes('•')
    ? userBelt.split('•').map((s) => s.trim())
    : userBelt.includes('Strip')
    ? ['Sabuk Hijau', `Strip ${userBelt.split('Strip')[1]?.trim() || 'Putih'}`]
    : [userBelt, 'Kurikulum Pagar Nusa'];
  const beltLower = userBelt.toLowerCase();
  const beltStripHex = beltLower.includes('hitam')
    ? '#18181b'
    : beltLower.includes('cokelat') || beltLower.includes('coklat')
    ? '#7B4A2E'
    : beltLower.includes('biru')
    ? '#1E5BD8'
    : beltLower.includes('merah')
    ? '#D32F2F'
    : beltLower.includes('putih')
    ? '#FFFFFF'
    : '#E0A12E';

  return (
    <div className="space-y-12 sm:space-y-16 py-4 sm:py-6">

      {/* Athletic Editorial Hero + Bento Grid */}
      <section className="space-y-3.5 sm:space-y-4">
        {/* Full-bleed Atmospheric Deep-Jade Hero Card */}
        <div className="relative overflow-hidden rounded-[28px] bg-[#053B2F] text-white p-6 sm:p-10 min-h-[215px] sm:min-h-[270px] flex flex-col justify-between shadow-[0_18px_42px_-14px_rgba(5,59,47,0.38)]">
          <img
            src={heroImg}
            alt="Pagar Nusa Kota Batam"
            className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-luminosity scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#053B2F] via-[#053B2F]/80 to-[#0B5A49]/45" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/12 backdrop-blur-md text-[#EDF5F2] text-xs font-semibold">
              {heroData?.badge || 'Pagar Nusa Kota Batam'}
            </span>
            {isAdmin && (
              <button
                onClick={() => {
                  setHeroForm({ ...heroData });
                  setIsEditingHero(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] text-xs font-extrabold transition-colors"
              >
                <Edit3 className="w-3 h-3" />
                <span>Edit Hero</span>
              </button>
            )}
          </div>

          <div className="relative z-10 space-y-3 max-w-xl mt-6">
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12]">
              {heroData?.titleHighlight || 'UKT Serentak 2026'}
            </h1>
            <p className="text-xs sm:text-sm text-[#EDF5F2]/85 leading-relaxed line-clamp-2 sm:line-clamp-none">
              {heroData?.subtitle || 'Evaluasi kenaikan tingkat resmi Pagar Nusa Cabang Kota Batam berbasis rubrik terpadu.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {currentUser ? (
                <>
                  <button
                    onClick={() => navigateToTab('ukt')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] font-extrabold text-xs sm:text-sm shadow-md transition active:scale-95"
                  >
                    <span>Buka Penilaian</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigateToTab('berita')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md text-white font-bold text-xs sm:text-sm transition"
                  >
                    <span>Kabar Batam</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={() => navigateToTab('berita')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] font-extrabold text-xs sm:text-sm shadow-md transition active:scale-95"
                >
                  <span>Kabar Batam</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Asymmetrical Bento Grid (logged-in) vs Featured Berita Card (public) */}
        {currentUser ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Tall Left Belt Card */}
            <button
              type="button"
              onClick={() => navigateToTab('ukt')}
              className="row-span-2 lg:col-span-2 rounded-[26px] bg-[#EDF5F2] hover:bg-[#e3f0eb] p-5 text-left flex flex-col justify-between transition active:scale-[0.99] overflow-hidden"
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#053B2F]/55">
                  Tingkat Sabuk
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-[#053B2F] leading-snug mt-0.5">
                  {beltTitle}
                </h3>
                <p className="text-xs sm:text-sm font-bold text-[#053B2F]/80">{beltStrip}</p>
              </div>

              <svg viewBox="0 0 220 96" className="w-full max-w-[190px] sm:max-w-[220px] mx-auto mt-3" aria-hidden="true">
                <path d="M55 64 L28 92 L58 92 L80 68 Z" fill="#1B6A49" />
                <path d="M165 64 L192 92 L162 92 L140 68 Z" fill="#145338" />
                <polygon points="155,77 163,87 181,87 173,77" fill={beltStripHex} />
                <rect x="20" y="24" width="180" height="36" rx="18" fill="#166041" />
                <rect x="20" y="38" width="180" height="8" fill="#0A3A27" opacity="0.3" />
                <rect x="88" y="18" width="44" height="48" rx="14" fill="#1B6A49" stroke="#0C3D28" strokeWidth="2" />
                <line x1="94" y1="31" x2="126" y2="31" stroke="#0C3D28" strokeWidth="2" opacity="0.4" />
                <line x1="94" y1="53" x2="126" y2="53" stroke="#0C3D28" strokeWidth="2" opacity="0.4" />
              </svg>
            </button>

            {/* Right Top News Card */}
            <button
              type="button"
              onClick={() => navigateToTab('berita')}
              className="lg:col-span-2 rounded-[24px] overflow-hidden relative min-h-[126px] sm:min-h-[140px] bg-[#053B2F] text-white p-4 text-left flex flex-col justify-end group transition active:scale-[0.99]"
            >
              <img
                src={latestNews?.image || heroImg}
                alt={latestNews?.title || 'Berita Terbaru'}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#053B2F] via-[#053B2F]/45 to-transparent" />
              <div className="relative z-10">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#E0A12E]">Berita Terbaru</span>
                <p className="text-xs sm:text-sm font-extrabold leading-snug line-clamp-2 mt-0.5">
                  {latestNews?.title || 'Warta & Pengumuman Pagar Nusa Kota Batam'}
                </p>
              </div>
            </button>

            {/* Right Bottom Donation Arc Gauge Card */}
            <button
              type="button"
              onClick={() => navigateToTab('donasi')}
              className="lg:col-span-2 rounded-[24px] bg-[#F6EFE0] hover:bg-[#f0e6d0] p-4 flex flex-col items-center justify-between text-center transition active:scale-[0.99]"
            >
              <span className="text-xs sm:text-sm font-extrabold text-[#053B2F]">Donasi Sarana</span>
              <div className="relative w-28 h-16 mt-1 flex items-end justify-center">
                <svg viewBox="0 0 100 56" className="w-full h-full overflow-visible" aria-hidden="true">
                  <path
                    d="M 10 50 A 40 40 0 0 1 90 50"
                    fill="none"
                    stroke="rgba(5, 59, 47, 0.12)"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 10 50 A 40 40 0 0 1 90 50"
                    fill="none"
                    stroke="#E0A12E"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={arcLen}
                    strokeDashoffset={arcOffset}
                  />
                </svg>
                <span className="absolute bottom-0 text-sm sm:text-base font-black text-[#053B2F] tabular-nums">
                  {topCampaign ? `${donPct}%` : 'Bantu'}
                </span>
              </div>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigateToTab('berita')}
            className="w-full rounded-[24px] overflow-hidden relative min-h-[140px] sm:min-h-[160px] bg-[#053B2F] text-white p-5 text-left flex flex-col justify-end group transition active:scale-[0.99]"
          >
            <img
              src={latestNews?.image || heroImg}
              alt={latestNews?.title || 'Berita Terbaru'}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#053B2F] via-[#053B2F]/45 to-transparent" />
            <div className="relative z-10">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#E0A12E]">Berita Terbaru</span>
              <p className="text-sm sm:text-base font-extrabold leading-snug line-clamp-2 mt-0.5">
                {latestNews?.title || 'Warta & Pengumuman Pagar Nusa Kota Batam'}
              </p>
            </div>
          </button>
        )}
      </section>

      {/* Real-time Statistics Counter (Borderless Tonal Bento) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#053B2F] tracking-tight">
              Statistik Perguruan
            </h2>
            <p className="text-xs text-[#053B2F]/60 mt-0.5">
              Akumulasi anggota, medali prestasi, dan tempat latihan Kota Batam
            </p>
          </div>

          {isStaff && (
            <button
              onClick={() => {
                setStatsForm({ ...stats });
                setIsEditingStats(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] text-xs font-bold transition-colors shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="rounded-[24px] p-5 bg-[#EDF5F2]">
            <div className="w-9 h-9 rounded-full bg-white text-[#053B2F] flex items-center justify-center mb-3 shadow-xs">
              <Users className="w-4 h-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#053B2F] tabular-nums tracking-tight">
              {stats.activeMembers.toLocaleString('id-ID')}+
            </div>
            <div className="text-xs font-semibold text-[#053B2F]/65 mt-1">
              Pesilat Aktif
            </div>
          </div>

          <div className="rounded-[24px] p-5 bg-[#F6EFE0]">
            <div className="w-9 h-9 rounded-full bg-white text-[#C28317] flex items-center justify-center mb-3 shadow-xs">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#053B2F] tabular-nums tracking-tight">
              {stats.medalsCount.toLocaleString('id-ID')}
            </div>
            <div className="text-xs font-semibold text-[#053B2F]/65 mt-1">
              Medali Resmi
            </div>
          </div>

          <div className="rounded-[24px] p-5 bg-[#EDF5F2]">
            <div className="w-9 h-9 rounded-full bg-white text-[#053B2F] flex items-center justify-center mb-3 shadow-xs">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#053B2F] tabular-nums tracking-tight">
              {stats.padepokanBranches}
            </div>
            <div className="text-xs font-semibold text-[#053B2F]/65 mt-1">
              Cabang &amp; PAC
            </div>
          </div>

          <div className="rounded-[24px] p-5 bg-[#F6EFE0]">
            <div className="w-9 h-9 rounded-full bg-white text-[#053B2F] flex items-center justify-center mb-3 shadow-xs">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#053B2F] tabular-nums tracking-tight">
              {trainingGrounds.length}
            </div>
            <div className="text-xs font-semibold text-[#053B2F]/65 mt-1">
              Tempat Latihan
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pilar Visi & Misi (Borderless Tonal Grid) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#C28317]">Fondasi Nilai Luhur</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#053B2F] tracking-tight mt-0.5">
              Pilar Visi &amp; Misi
            </h2>
          </div>

          {isAdmin && (
            <button
              onClick={() => setIsAddPillarOpen(true)}
              className="self-start sm:self-auto flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] text-xs font-extrabold shadow-xs transition-all shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pilar</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {pillars.map((pillar, idx) => {
            const Icon = getPillarIcon(pillar.icon);
            const surface = idx % 2 === 0 ? 'bg-[#EDF5F2]' : 'bg-[#F6EFE0]';
            return (
              <div
                key={pillar.id}
                className={`rounded-[24px] p-5 ${surface} transition-all duration-200 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-2xl bg-[#053B2F] text-[#E0A12E] flex items-center justify-center shadow-xs">
                      <Icon className="w-5 h-5" />
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditingPillar({ ...pillar })}
                          className="p-1.5 rounded-full bg-white/80 hover:bg-white text-[#053B2F] transition-colors"
                          title="Edit Pilar Ini"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {pillars.length > 1 && (
                          <button
                            onClick={() => confirm(`Hapus pilar "${pillar.title}"?`) && handleDeletePillar(pillar.id)}
                            className="p-1.5 rounded-full bg-white/80 hover:bg-rose-50 text-rose-600 transition-colors"
                            title="Hapus Pilar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <h3 className="text-base font-extrabold text-[#053B2F] leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-[#053B2F]/75 mt-2 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#053B2F]/10 flex items-center justify-between text-[11px] text-[#053B2F]/60 font-semibold">
                  <span>Pilar #{idx + 1}</span>
                  <span>Pagar Nusa</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* BAGAN STRUKTURAL ORGANISASI (6 TINGKATAN) */}
      <section className="space-y-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[#C28317] text-xs font-bold uppercase tracking-wider">
            <Network className="w-3.5 h-3.5" />
            <span>Hierarki Organisasi</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#053B2F] tracking-tight">
            Struktur Pusat hingga Tempat Latihan
          </h2>
        </div>

        {/* Horizontal scrollable pill strip on mobile, 6-col on lg */}
        <div className="flex lg:grid lg:grid-cols-6 gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {ORGANIZATIONAL_HIERARCHY.map((tier) => {
            const isSelected = activeTierLevel === tier.level;
            return (
              <button
                key={tier.level}
                onClick={() => setActiveTierLevel(tier.level)}
                className={`shrink-0 w-36 lg:w-auto text-left p-4 rounded-[22px] transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#053B2F] text-[#FAF9F6] shadow-md'
                    : 'bg-[#EDF5F2] text-[#053B2F] hover:bg-[#e3f0eb]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center ${
                      isSelected ? 'bg-[#E0A12E] text-[#053B2F]' : 'bg-white text-[#053B2F]'
                    }`}>
                      {tier.level}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isSelected ? 'bg-white/15 text-[#E0A12E]' : 'bg-white/80 text-[#053B2F]/70'
                    }`}>
                      {tier.short}
                    </span>
                  </div>
                  <h4 className="text-xs font-extrabold leading-tight">{tier.tier}</h4>
                  <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-[#EDF5F2]/80' : 'text-[#053B2F]/60'}`}>
                    {tier.scope}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {(() => {
          const currentTier = ORGANIZATIONAL_HIERARCHY.find((t) => t.level === activeTierLevel) || ORGANIZATIONAL_HIERARCHY[0];
          return (
            <div className="trident-card rounded-[26px] p-5 sm:p-7">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#053B2F] text-[#E0A12E] text-xs font-extrabold">
                      Level {currentTier.level}
                    </span>
                    <h3 className="text-lg sm:text-xl font-extrabold text-[#053B2F]">
                      {currentTier.tier}
                    </h3>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#EDF5F2] text-[#053B2F]">
                      {currentTier.scope}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#053B2F]/75 leading-relaxed">
                    {currentTier.desc}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#053B2F]/60">Satuan Administrasi:</span>
                    <strong className="text-[#053B2F] font-mono bg-[#F6EFE0] px-3 py-1 rounded-full">
                      {currentTier.example}
                    </strong>
                  </div>
                </div>

                <div className="shrink-0 bg-[#EDF5F2] p-4 rounded-2xl text-xs space-y-1.5">
                  <span className="text-[11px] text-[#053B2F]/60 font-bold uppercase tracking-wider block">
                    Alur Koordinasi
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 font-extrabold font-mono text-xs text-[#053B2F]/45">
                    {['PP', 'PW', 'PC', 'PAC', 'PR', 'PAR'].map((abbr, idx, arr) => (
                      <React.Fragment key={abbr}>
                        <span className={currentTier.level === idx + 1 ? 'text-[#053B2F] bg-[#E0A12E] px-2 py-0.5 rounded-full' : ''}>{abbr}</span>
                        {idx < arr.length - 1 && <span>→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                  <p className="text-[11px] text-emerald-800 pt-1 flex items-center gap-1 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Terisolasi Per-PAC (Anti-Bentrok)</span>
                  </p>
                </div>
              </div>
            </div>
          );
        })()}
      </section>

      {/* INFO TEMPAT LATIHAN (PAR) & KONTAK PELATIH RESMI */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#C28317]">Anak Ranting (PAR)</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#053B2F] tracking-tight mt-0.5">
              Tempat Latihan &amp; Kontak Pelatih
            </h2>
          </div>

          {isAdmin && nav.rantingId && (
            <button
              onClick={() => setIsAddGroundOpen(true)}
              className="self-start sm:self-auto flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] text-xs font-extrabold shadow-xs transition-all shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Tempat Latihan</span>
            </button>
          )}
        </div>

        <UnitNavigator
          units={trainingUnits}
          grounds={trainingGrounds}
          isAdmin={isAdmin}
          pacId={nav.pacId}
          rantingId={nav.rantingId}
          onSelect={setNav}
          onAdd={handleAddTrainingUnit}
          onDelete={handleDeleteTrainingUnit}
        />

        {nav.rantingId && trainingGrounds.filter((g) => g.rantingId === nav.rantingId).length === 0 && (
          <p className="text-center text-sm font-semibold text-[#053B2F]/60 py-10">Belum ada tempat latihan di ranting ini</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(nav.rantingId ? trainingGrounds.filter((g) => g.rantingId === nav.rantingId) : []).map((ground) => {
            const cleanPhone = waNumber(ground.trainerPhone);
            const waLink = `https://wa.me/${cleanPhone}?text=Salam%20Persaudaraan%20Pelatih%20${encodeURIComponent(ground.trainerName)},%20saya%20ingin%20menanyakan%20informasi%20pendaftaran%20di%20${encodeURIComponent(ground.name)}.`;

            return (
              <div
                key={ground.id}
                className="trident-card rounded-[26px] p-5 sm:p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#EDF5F2] text-[#053B2F]">
                        {ground.badge || 'Tempat Latihan'}
                      </span>
                      <h3 className="text-lg font-extrabold text-[#053B2F] mt-2">
                        {ground.name}
                      </h3>
                      <p className="text-xs text-[#C28317] font-bold">
                        {ground.parentPR}
                      </p>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleOpenGroundEdit(ground)}
                          className="p-2 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] transition-colors"
                          title="Edit Tempat Latihan Ini"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {trainingGrounds.length > 1 && (
                          <button
                            onClick={() => confirm(`Hapus ${ground.name}?`) && handleDeleteTrainingGround(ground.id)}
                            className="p-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                            title="Hapus Tempat Latihan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 text-xs bg-[#FAF9F6] p-3.5 rounded-2xl">
                    <div className="flex items-start gap-2.5 text-[#053B2F]/80">
                      <MapPin className="w-4 h-4 text-[#E0A12E] shrink-0 mt-0.5" />
                      <span>{ground.address}</span>
                    </div>
                    <div className="flex items-start gap-2.5 text-[#053B2F]/80">
                      <Clock className="w-4 h-4 text-[#053B2F] shrink-0 mt-0.5" />
                      <span className="font-semibold text-[#053B2F]">{ground.schedule}</span>
                    </div>
                  </div>

                  {ground.facilities && ground.facilities.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ground.facilities.map((fac, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#EDF5F2] text-[#053B2F]"
                        >
                          {fac}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Trainer Profile Tonal Pill Card */}
                  <div className="p-3.5 rounded-2xl bg-[#EDF5F2] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={ground.trainerPhoto}
                        alt={ground.trainerName}
                        className="w-11 h-11 rounded-full object-cover shadow-sm shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] text-[#053B2F]/60 uppercase tracking-wider block font-bold">
                          Pelatih PAR
                        </span>
                        <p className="text-xs font-extrabold text-[#053B2F] truncate">{ground.trainerName}</p>
                        <p className="text-[11px] text-[#053B2F]/70 font-medium truncate">{ground.trainerBelt}</p>
                      </div>
                    </div>

                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-full bg-[#053B2F] hover:bg-[#074E3E] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-transform active:scale-95 shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#E0A12E]" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs text-[#053B2F]/60 font-medium">
                  <span>Kontak: <strong className="font-mono text-[#053B2F]">{ground.trainerPhone}</strong></span>
                  <span className="font-bold text-[#053B2F]">{ground.activeStudents || 40}+ Pesilat Aktif</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive History Timeline */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#C28317]">Rekam Jejak</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#053B2F] tracking-tight mt-0.5">
              Sejarah Perjalanan Perguruan
            </h2>
          </div>
          {isAdmin && (
            <button
              onClick={() => setTimelineForm({ ...EMPTY_TIMELINE })}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] text-xs font-extrabold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Sejarah</span>
            </button>
          )}
        </div>
        {timeline.length === 0 && (
          <p className="text-center text-xs text-[#053B2F]/60">Belum ada sejarah perjalanan.</p>
        )}

        <div className="relative border-l-2 border-[#053B2F]/15 ml-3 md:ml-16 space-y-6 pl-6 md:pl-8">
          {timeline.map((item, idx) => (
            <div key={item.id ?? idx} className="relative group">
              <div className="absolute -left-[31px] md:-left-[39px] top-4 w-4 h-4 rounded-full bg-[#E0A12E] ring-4 ring-[#FAF9F6]" />

              <div className="trident-card rounded-[24px] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl sm:text-2xl font-black text-[#053B2F] tabular-nums">
                      {item.year}
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F6EFE0] text-[#053B2F]">
                      {item.badge}
                    </span>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setTimelineForm({ ...item })}
                        className="p-1.5 rounded-full bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F]"
                        title="Edit sejarah"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Hapus sejarah "${item.title}"?`)) handleDeleteTimeline(item.id);
                        }}
                        className="p-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600"
                        title="Hapus sejarah"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-[#053B2F] mb-1.5">
                  {item.title}
                </h3>

                <p className="text-xs sm:text-sm text-[#053B2F]/75 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* MODALS UNTUK PENGELOLAAN KONTEN ADMIN                                     */}
      {/* ========================================================================= */}

      {/* 1. Modal Edit Statistik */}
      {isEditingStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 font-['Cinzel'] mb-4 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-amber-500" />
              Pembaruan Counter Statistik Perguruan
            </h3>
            
            <form onSubmit={handleStatsSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Jumlah Anggota Aktif</label>
                <input
                  type="number"
                  value={statsForm.activeMembers}
                  onChange={(e) => setStatsForm({ ...statsForm, activeMembers: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-sm focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Jumlah Medali Kejuaraan</label>
                <input
                  type="number"
                  value={statsForm.medalsCount}
                  onChange={(e) => setStatsForm({ ...statsForm, medalsCount: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-sm focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Jumlah Cabang Perguruan</label>
                <input
                  type="number"
                  value={statsForm.padepokanBranches}
                  onChange={(e) => setStatsForm({ ...statsForm, padepokanBranches: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-sm focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditingStats(false)}
                  className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal Edit Hero Slogan (Admin) */}
      {isEditingHero && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg bg-slate-50 border border-amber-500/40 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 font-['Cinzel'] mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Kelola Slogan & Teks Hero (Admin)
            </h3>
            
            <form onSubmit={handleHeroSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Teks Badge Atas</label>
                <input
                  type="text"
                  value={heroForm.badge}
                  onChange={(e) => setHeroForm({ ...heroForm, badge: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-700 font-medium block mb-1">Judul Utama</label>
                  <input
                    type="text"
                    value={heroForm.titleMain}
                    onChange={(e) => setHeroForm({ ...heroForm, titleMain: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 font-medium block mb-1">Kata Emas (Highlight)</label>
                  <input
                    type="text"
                    value={heroForm.titleHighlight}
                    onChange={(e) => setHeroForm({ ...heroForm, titleHighlight: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Deskripsi Slogan Perguruan</label>
                <textarea
                  rows="3"
                  value={heroForm.subtitle}
                  onChange={(e) => setHeroForm({ ...heroForm, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditingHero(false)}
                  className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md"
                >
                  Simpan Slogan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit / Tambah Sejarah Perjalanan */}
      {timelineForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-50 border border-amber-500/40 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 font-['Cinzel'] mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-500" />
              {timelineForm.id ? 'Edit Sejarah Perjalanan' : 'Tambah Sejarah Perjalanan'}
            </h3>
            <form onSubmit={handleSaveTimeline} className="space-y-4">
              {[
                ['year', 'Tahun', 'Contoh: 1984'],
                ['title', 'Judul', 'Contoh: Pendirian Perguruan Utama'],
                ['badge', 'Label', 'Contoh: Akar Tradisi'],
              ].map(([key, label, ph]) => (
                <div key={key}>
                  <label className="text-xs text-slate-700 font-medium block mb-1">{label}</label>
                  <input
                    type="text"
                    value={timelineForm[key] ?? ''}
                    onChange={(e) => setTimelineForm({ ...timelineForm, [key]: e.target.value })}
                    placeholder={ph}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                    required={key !== 'badge'}
                  />
                </div>
              ))}
              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Keterangan</label>
                <textarea
                  rows="3"
                  value={timelineForm.desc ?? ''}
                  onChange={(e) => setTimelineForm({ ...timelineForm, desc: e.target.value })}
                  placeholder="Uraian singkat peristiwa..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setTimelineForm(null)} className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">
                  Batal
                </button>
                <button type="submit" className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold">
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Modal Edit / Add Pillar */}
      {(editingPillar || isAddPillarOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-50 border border-amber-500/40 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 font-['Cinzel'] mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-500" />
              {editingPillar ? 'Edit Pilar Visi & Misi' : 'Tambah Pilar Baru'}
            </h3>
            
            <form onSubmit={editingPillar ? handleSavePillarEdit : handleCreateNewPillar} className="space-y-4">
              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Judul Pilar</label>
                <input
                  type="text"
                  value={editingPillar ? editingPillar.title : newPillarForm.title}
                  onChange={(e) =>
                    editingPillar
                      ? setEditingPillar({ ...editingPillar, title: e.target.value })
                      : setNewPillarForm({ ...newPillarForm, title: e.target.value })
                  }
                  placeholder="Contoh: Kedisiplinan & Keteguhan Jiwa"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Penjelasan / Doktrin Pilar</label>
                <textarea
                  rows="3"
                  value={editingPillar ? editingPillar.desc : newPillarForm.desc}
                  onChange={(e) =>
                    editingPillar
                      ? setEditingPillar({ ...editingPillar, desc: e.target.value })
                      : setNewPillarForm({ ...newPillarForm, desc: e.target.value })
                  }
                  placeholder="Uraian nilai dasar yang terkandung..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Simbol Ikon</label>
                <select
                  value={editingPillar ? editingPillar.icon : newPillarForm.icon}
                  onChange={(e) =>
                    editingPillar
                      ? setEditingPillar({ ...editingPillar, icon: e.target.value })
                      : setNewPillarForm({ ...newPillarForm, icon: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                >
                  <option value="Shield">Perisai (Shield) - Integritas</option>
                  <option value="Zap">Petir (Zap) - Ketangkasan Fisik</option>
                  <option value="Users">Persaudaraan (Users) - Silaturahmi</option>
                  <option value="Award">Piala (Award) - Prestasi & Pengabdian</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPillar(null);
                    setIsAddPillarOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md"
                >
                  Simpan Pilar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Modal Edit / Add Training Ground (Admin) */}
      {(editingTrainingGround || isAddGroundOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg bg-slate-50 border border-amber-500/40 rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 font-['Cinzel'] mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-amber-500" />
              {editingTrainingGround ? 'Edit Info Tempat Latihan & Pelatih' : 'Tambah Tempat Latihan (PAR) Baru'}
            </h3>
            
            <form onSubmit={editingTrainingGround ? handleSaveGroundEdit : handleCreateNewGround} className="space-y-4">
              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Nama Tempat Latihan (PAR)</label>
                <input
                  type="text"
                  value={groundForm.name}
                  onChange={(e) => setGroundForm({ ...groundForm, name: e.target.value })}
                  placeholder="Contoh: PAR Buana Garden (Tempat Latihan)"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-700 font-medium block mb-1">Ranting / PAC</label>
                  <input
                    type="text"
                    value={editingTrainingGround ? groundForm.parentPR : `${navRanting?.name ?? ''} - ${navPac?.name ?? ''}`}
                    readOnly
                    className="w-full px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 font-medium block mb-1">Badge Kategori</label>
                  <input
                    type="text"
                    value={groundForm.badge}
                    onChange={(e) => setGroundForm({ ...groundForm, badge: e.target.value })}
                    placeholder="Contoh: Rayon Utama / Kelas Remaja"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Alamat Lengkap Lokasi Latihan</label>
                <input
                  type="text"
                  value={groundForm.address}
                  onChange={(e) => setGroundForm({ ...groundForm, address: e.target.value })}
                  placeholder="Fasum / Gedung Serbaguna..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Jadwal Latihan Rutin</label>
                <input
                  type="text"
                  value={groundForm.schedule}
                  onChange={(e) => setGroundForm({ ...groundForm, schedule: e.target.value })}
                  placeholder="Contoh: Selasa & Jumat: 16:00 - 18:00 WIB • Minggu: 07:30 - 10:00 WIB"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-700 font-medium block mb-1">Nama Pelatih Pembina</label>
                  <input
                    type="text"
                    value={groundForm.trainerName}
                    onChange={(e) => setGroundForm({ ...groundForm, trainerName: e.target.value })}
                    placeholder="Contoh: Pendekar Hendro Suwarno"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 font-medium block mb-1">Tingkatan Sabuk Pelatih</label>
                  <input
                    type="text"
                    value={groundForm.trainerBelt}
                    onChange={(e) => setGroundForm({ ...groundForm, trainerBelt: e.target.value })}
                    placeholder="Contoh: Sabuk Hijau Strip Hitam"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">No. Kontak WhatsApp Pelatih</label>
                <input
                  type="text"
                  value={groundForm.trainerPhone}
                  onChange={(e) => setGroundForm({ ...groundForm, trainerPhone: e.target.value })}
                  placeholder="Contoh: +62 812-7721-9988"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium block mb-1">Fasilitas (Pisahkan dengan koma)</label>
                <input
                  type="text"
                  value={groundForm.facilitiesText}
                  onChange={(e) => setGroundForm({ ...groundForm, facilitiesText: e.target.value })}
                  placeholder="Matras Standar IPSI, Samsak Gantung, Body Protector, P3K"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTrainingGround(null);
                    setIsAddGroundOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md"
                >
                  Simpan Tempat Latihan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
