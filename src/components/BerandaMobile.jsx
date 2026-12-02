import React from 'react';
import { Heart, GraduationCap, MapPin, Newspaper, Edit3 } from 'lucide-react';
import { useApp } from '../context/AppContext';

const Tile = ({ icon: Icon, tone, title, sub, onClick }) => (
  <button onClick={onClick} className="trident-card rounded-2xl p-4 border border-slate-200 text-left shadow-sm active:scale-[0.98] transition-transform">
    <span className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${tone}`}><Icon className="w-5 h-5" /></span>
    <span className="block text-sm font-bold text-slate-900">{title}</span>
    <span className="block text-[11.5px] text-slate-500">{sub}</span>
  </button>
);

// Beranda ringkas untuk HP (menggantikan hero besar di bawah lg): pengunjung melihat tombol Masuk/Daftar,
// anggota melihat sapaan dan jalan pintas. Teks hero tetap dari pengaturan admin (heroData).
export default function BerandaMobile({ heroData, onEditHero }) {
  const { currentUser, isAdmin, navigateToTab, openLogin } = useApp();
  const toLatihan = () => document.getElementById('tempat-latihan')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const first = (currentUser?.name || '').trim().split(/\s+/)[0];

  return (
    <section className="lg:hidden space-y-4">
      {currentUser ? (
        <>
          <div>
            <p className="text-xs text-slate-500">Selamat datang kembali</p>
            <h1 className="text-2xl font-extrabold text-slate-900">Halo, {first}</h1>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Tile icon={Heart} tone="bg-rose-100 text-rose-600" title="Donasi" sub="Salurkan donasi" onClick={() => navigateToTab('donasi')} />
            <Tile icon={GraduationCap} tone="bg-blue-100 text-blue-700" title="Hasil UKT" sub="Hasil dan sertifikat" onClick={() => navigateToTab('ukt')} />
            <Tile icon={MapPin} tone="bg-teal-100 text-teal-700" title="Tempat Latihan" sub="Cari terdekat" onClick={toLatihan} />
            <Tile icon={Newspaper} tone="bg-amber-100 text-amber-700" title="Berita" sub="Kabar terbaru" onClick={() => navigateToTab('berita')} />
          </div>
        </>
      ) : (
        <>
          <div className="rounded-3xl p-5 bg-gradient-to-br from-teal-950 via-teal-800 to-teal-900 text-white">
            <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-amber-300">{heroData?.titleMain || 'PENCAK SILAT NAHDLATUL ULAMA'}</p>
            <h1 className="text-3xl font-extrabold font-['Cinzel'] leading-tight mt-1.5">{heroData?.titleHighlight || 'PAGAR NUSA'}</h1>
            <p className="text-[13px] text-teal-50/90 mt-2 leading-snug">
              {heroData?.subtitle || 'Organisasi pencak silat di bawah naungan Nahdlatul Ulama, Cabang Kota Batam.'}
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button onClick={() => openLogin('login')} className="py-2.5 rounded-xl bg-amber-500 text-slate-950 text-sm font-extrabold">Masuk</button>
              <button onClick={() => openLogin('register')} className="py-2.5 rounded-xl bg-white/15 border border-white/40 text-white text-sm font-extrabold">Daftar</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Tile icon={MapPin} tone="bg-teal-100 text-teal-700" title="Tempat Latihan" sub="Cari terdekat" onClick={toLatihan} />
            <Tile icon={Newspaper} tone="bg-amber-100 text-amber-700" title="Berita" sub="Kabar terbaru" onClick={() => navigateToTab('berita')} />
          </div>
        </>
      )}
      {isAdmin && (
        <button onClick={onEditHero} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-700 text-[11px] font-bold">
          <Edit3 className="w-3 h-3" /> Edit slogan beranda
        </button>
      )}
    </section>
  );
}
