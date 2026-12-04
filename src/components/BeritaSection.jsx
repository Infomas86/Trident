import React, { useState } from 'react';
import ImageField from './ImageField';
import { useApp } from '../context/AppContext';
import {
  Newspaper,
  Search,
  PlusCircle,
  Calendar,
  User,
  Tag,
  X,
  Trash2,
} from 'lucide-react';

export default function BeritaSection() {
  const { newsList, handleAddNews, handleDeleteNews, isStaff, isSuper, currentUser } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [activeArticle, setActiveArticle] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form state for Examiner
  const [newNewsForm, setNewNewsForm] = useState({
    title: '',
    category: 'Pengumuman',
    summary: '',
    content: '',
    image: 'https://images.unsplash.com/photo-1555597673-b21d5c935865?auto=format&fit=crop&w=800&q=80',
    tags: 'UKT, Perguruan',
  });

  const categories = ['Semua', 'Pengumuman', 'Prestasi', 'Perguruan'];

  const filteredNews = newsList.filter((item) => {
    const matchesCategory =
      selectedCategory === 'Semua' || item.category === selectedCategory;
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleSubmitNews = (e) => {
    e.preventDefault();
    handleAddNews({
      title: newNewsForm.title,
      category: newNewsForm.category,
      summary: newNewsForm.summary,
      content: newNewsForm.content,
      image: newNewsForm.image,
      tags: newNewsForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
    });
    setNewNewsForm({
      title: '',
      category: 'Pengumuman',
      summary: '',
      content: '',
      image: 'https://images.unsplash.com/photo-1555597673-b21d5c935865?auto=format&fit=crop&w=800&q=80',
      tags: 'UKT, Perguruan',
    });
    setIsAddModalOpen(false);
  };

  const leadArticle = filteredNews[0] ?? null;
  const secondaryArticles = filteredNews.slice(1);
  const canDeleteArticle = (item) => isSuper || (isStaff && item.authorId === currentUser?.id);

  return (
    <div className="space-y-6 py-4 sm:py-6">

      {/* Header and Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#053B2F] tracking-tight">
            Kabar Batam
          </h2>
          <p className="text-xs sm:text-sm text-[#053B2F]/60">
            Liputan kejuaraan, pengumuman UKT, dan kabar resmi Pagar Nusa Kota Batam.
          </p>
        </div>

        {isStaff && (
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] font-extrabold text-xs shadow-xs transition active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Tulis Warta</span>
          </button>
        )}
      </div>

      {/* Borderless Category Pills & Search Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-[#053B2F] text-[#FAF9F6]'
                  : 'bg-[#EDF5F2] text-[#053B2F] hover:bg-[#e1eeea]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative sm:min-w-[260px]">
          <Search className="w-4 h-4 text-[#053B2F]/45 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari kabar atau pengumuman..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-9 py-2.5 rounded-full bg-[#EDF5F2]/85 text-xs text-[#053B2F] placeholder-[#053B2F]/45 focus:bg-white focus:ring-2 focus:ring-[#053B2F]/20 outline-none transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#053B2F]/50 hover:text-[#053B2F]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Editorial Feed */}
      {filteredNews.length === 0 ? (
        <div className="text-center py-16 bg-[#EDF5F2] rounded-[28px]">
          <Newspaper className="w-10 h-10 text-[#053B2F]/40 mx-auto mb-3" />
          {newsList.length === 0 ? (
            <p className="text-sm font-bold text-[#053B2F]">Belum ada berita</p>
          ) : (
            <>
              <p className="text-sm font-bold text-[#053B2F]">Tidak ada warta yang sesuai pencarian</p>
              <p className="text-xs text-[#053B2F]/60 mt-1">Coba kata kunci lain atau pilih kategori "Semua".</p>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Featured Lead Story Card (Photo-first with soft gradient scrim) */}
          {leadArticle && (
            <article
              onClick={() => setActiveArticle(leadArticle)}
              className="relative h-64 sm:h-80 rounded-[28px] overflow-hidden bg-[#053B2F] cursor-pointer group shadow-[0_14px_34px_-12px_rgba(5,59,47,0.28)]"
            >
              <img
                src={leadArticle.image}
                alt={leadArticle.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#053B2F] via-[#053B2F]/45 to-transparent" />

              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#E0A12E] text-[#053B2F] text-[11px] font-extrabold uppercase tracking-wide">
                  {leadArticle.category}
                </span>
                {canDeleteArticle(leadArticle) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Hapus berita "${leadArticle.title}"?`)) handleDeleteNews(leadArticle.id);
                    }}
                    className="p-2 rounded-full bg-white/90 hover:bg-rose-50 text-rose-600 transition-colors shadow"
                    title="Hapus Berita"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 text-white space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-[#EDF5F2]/80 font-medium">
                  <span>{leadArticle.date}</span>
                  <span>•</span>
                  <span className="truncate">{leadArticle.author}</span>
                </div>
                <h3 className="text-lg sm:text-2xl font-extrabold leading-snug line-clamp-2">
                  {leadArticle.title}
                </h3>
                <p className="hidden sm:block text-xs text-[#EDF5F2]/85 line-clamp-2 max-w-2xl">
                  {leadArticle.summary}
                </p>
              </div>
            </article>
          )}

          {/* Secondary Editorial Stories */}
          {secondaryArticles.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {secondaryArticles.map((item) => (
                <article
                  key={item.id}
                  onClick={() => setActiveArticle(item)}
                  className="trident-card rounded-[22px] p-3 flex items-center gap-3.5 cursor-pointer group transition-transform active:scale-[0.99]"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shrink-0 bg-[#EDF5F2]"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#C28317]">
                        {item.category}
                      </span>
                      {canDeleteArticle(item) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Hapus berita "${item.title}"?`)) handleDeleteNews(item.id);
                          }}
                          className="p-1 rounded-full hover:bg-rose-50 text-rose-600 shrink-0"
                          title="Hapus Berita"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#053B2F] group-hover:text-[#0B5A49] leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                    <div className="text-[11px] text-[#053B2F]/55 truncate">
                      {item.date} • {item.author}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Detail Berita (Bottom Sheet on mobile) */}
      {activeArticle && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#053B2F]/40 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-2xl bg-[#FAF9F6] rounded-t-[32px] sm:rounded-[28px] overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            
            {/* Header bar */}
            <div className="relative h-60 overflow-hidden bg-white">
              <img
                src={activeArticle.image}
                alt={activeArticle.title}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setActiveArticle(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/70 hover:bg-white text-slate-900 backdrop-blur-md transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 left-4">
                <span className="text-xs font-bold px-3 py-1 rounded-md bg-amber-500 text-slate-950 uppercase tracking-wider">
                  {activeArticle.category}
                </span>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex items-center gap-3 text-xs text-slate-500 border-b border-slate-200 pb-3">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-teal-600" />
                  {activeArticle.date}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <User className="w-4 h-4 text-amber-500" />
                  {activeArticle.author}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-['Cinzel'] leading-snug">
                {activeArticle.title}
              </h2>

              <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-700 leading-relaxed italic">
                "{activeArticle.summary}"
              </div>

              <div className="text-sm text-slate-700 leading-relaxed space-y-3">
                <p>{activeArticle.content}</p>
              </div>

              {activeArticle.tags && (
                <div className="pt-4 border-t border-slate-200 flex items-center gap-2 flex-wrap">
                  <Tag className="w-3.5 h-3.5 text-slate-500" />
                  {activeArticle.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 bg-white flex justify-end">
              <button
                onClick={() => setActiveArticle(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold"
              >
                Tutup Warta
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal Publish Berita Baru (Bottom Sheet on mobile) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#053B2F]/40 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg bg-[#FAF9F6] rounded-t-[32px] sm:rounded-[28px] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900 font-['Cinzel'] flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-amber-500" />
                Publikasikan Warta Perguruan
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitNews} className="space-y-4">
              <div>
                <label className="text-xs text-slate-700 font-semibold block mb-1">
                  Judul Warta / Pengumuman
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Jadwal Ujian Kenaikan Tingkat Sabuk Hijau..."
                  value={newNewsForm.title}
                  onChange={(e) => setNewNewsForm({ ...newNewsForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-700 font-semibold block mb-1">
                    Kategori Warta
                  </label>
                  <select
                    value={newNewsForm.category}
                    onChange={(e) => setNewNewsForm({ ...newNewsForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  >
                    <option value="Pengumuman">Pengumuman</option>
                    <option value="Prestasi">Prestasi</option>
                    <option value="Perguruan">Perguruan</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-700 font-semibold block mb-1">
                    Tag (Pisahkan Koma)
                  </label>
                  <input
                    type="text"
                    value={newNewsForm.tags}
                    onChange={(e) => setNewNewsForm({ ...newNewsForm, tags: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <ImageField

                label="Gambar Pendukung"

                value={newNewsForm.image}

                onChange={(url) => setNewNewsForm({ ...newNewsForm, image: url })}

                folder="berita"

              />

              <div>
                <label className="text-xs text-slate-700 font-semibold block mb-1">
                  Ringkasan Singkat (Lead Summary)
                </label>
                <textarea
                  rows={2}
                  value={newNewsForm.summary}
                  onChange={(e) => setNewNewsForm({ ...newNewsForm, summary: e.target.value })}
                  placeholder="Ringkasan 1-2 kalimat untuk kartu depan warta..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-semibold block mb-1">
                  Isi Lengkap Warta
                </label>
                <textarea
                  rows={4}
                  value={newNewsForm.content}
                  onChange={(e) => setNewNewsForm({ ...newNewsForm, content: e.target.value })}
                  placeholder="Tuliskan detail pengumuman atau berita secara lengkap..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md"
                >
                  Tayangkan Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
