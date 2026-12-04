import { isTabEnabled } from '../config';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MapPin, Phone, Mail, Edit3, Save } from 'lucide-react';
import logoPagarNusa from '../assets/logo-pagarnusa.png';

export default function Footer() {
  const { navigateToTab, siteContent, currentUser, isAdmin, handleUpdateSiteContent } = useApp();
  const [secForm, setSecForm] = useState(null); // null = closed
  const sec = {
    name: siteContent.secretariatName || 'Sekretariat Perguruan',
    address: siteContent.secretariatAddress || '',
    phone: siteContent.secretariatPhone || '',
    email: siteContent.secretariatEmail || '',
  };
  const openSecEdit = () =>
    setSecForm({
      secretariatName: sec.name,
      secretariatAddress: sec.address,
      secretariatPhone: sec.phone,
      secretariatEmail: sec.email,
    });
  const saveSec = async (e) => {
    e.preventDefault();
    const saved = await handleUpdateSiteContent(secForm, 'Info sekretariat berhasil diperbarui!');
    if (saved !== false) setSecForm(null);
  };

  return (
    <footer className="mt-12 lg:mt-20 pb-28 lg:pb-0 bg-[#EDF5F2]/65 text-[#053B2F]/70 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

          {/* Brand & Motto */}
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white p-1.5 shadow-sm flex items-center justify-center">
                <img src={logoPagarNusa} alt="Pagar Nusa" className="w-full h-full object-contain" />
              </div>
              <span className="font-extrabold text-lg tracking-tight text-[#053B2F]">
                Pagar Nusa Kota Batam
              </span>
            </div>

            <p className="text-xs text-[#053B2F]/65 leading-relaxed max-w-md">
              Perguruan Pencak Silat Nahdlatul Ulama Pagar Nusa Kota Batam — membina raga, menata rasa, serta menyelenggarakan Ujian Kenaikan Tingkat terpadu.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-[#053B2F] uppercase tracking-wider">
              Menu Utama
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  onClick={() => navigateToTab('visi')}
                  className="hover:text-[#053B2F] font-medium transition-colors"
                >
                  Beranda &amp; Sejarah
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateToTab('berita')}
                  className="hover:text-[#053B2F] font-medium transition-colors"
                >
                  Kabar Batam
                </button>
              </li>
              {isTabEnabled('prestasi') && (
              <li>
                  <button
                    onClick={() => navigateToTab('prestasi')}
                    className="hover:text-[#053B2F] font-medium transition-colors"
                  >
                    Galeri Prestasi
                  </button>
                </li>
              )}
              {currentUser && isTabEnabled('agenda') && (
              <li>
                  <button
                    onClick={() => navigateToTab('agenda')}
                    className="hover:text-[#053B2F] font-medium transition-colors"
                  >
                    Agenda Kegiatan
                  </button>
                </li>
              )}
              {currentUser && (
                <>
                  <li>
                    <button
                      onClick={() => navigateToTab('donasi')}
                      className="hover:text-[#053B2F] font-medium transition-colors"
                    >
                      Donasi Sarana
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => navigateToTab('ukt')}
                      className="hover:text-[#053B2F] font-medium transition-colors"
                    >
                      Ujian Kenaikan Tingkat
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Contact & Secretariate */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-[#053B2F] uppercase tracking-wider">
                {sec.name}
              </h4>
              {isAdmin && (
                <button onClick={openSecEdit} className="p-1.5 rounded-full bg-white hover:bg-[#F6EFE0] text-[#053B2F] shadow-xs" title="Edit sekretariat">
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="space-y-2 text-xs text-[#053B2F]/70">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#E0A12E] shrink-0 mt-0.5" />
                <span>{sec.address || '-'}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#053B2F] shrink-0" />
                <span>{sec.phone || '-'}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#053B2F] shrink-0" />
                <span>{sec.email || '-'}</span>
              </p>
            </div>
          </div>

        </div>

        {/* Copyright bar */}
        <div className="mt-8 pt-6 border-t border-[#053B2F]/10 flex flex-col sm:flex-row items-center justify-between text-xs text-[#053B2F]/55 gap-2">
          <p>© 2026 Pagar Nusa Kota Batam.</p>
          <p>Sistem Manajemen Perguruan &amp; UKT</p>
        </div>
      </div>
      {secForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-50 border border-amber-500/40 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 font-['Cinzel'] mb-4">Edit Sekretariat</h3>
            <form onSubmit={saveSec} className="space-y-4">
              {[
                ['secretariatName', 'Nama Sekretariat'],
                ['secretariatAddress', 'Alamat'],
                ['secretariatPhone', 'Telepon'],
                ['secretariatEmail', 'Email'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="text-xs text-slate-700 font-medium block mb-1">{label}</label>
                  <input
                    type="text"
                    value={secForm[key]}
                    onChange={(e) => setSecForm({ ...secForm, [key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs focus:border-amber-500 outline-none"
                    required={key === 'secretariatName'}
                  />
                </div>
              ))}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSecForm(null)} className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">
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
    </footer>
  );
}
