import React, { useState } from 'react';
import { ChevronRight, Plus, Trash2, Building2, MapPin } from 'lucide-react';

const input = 'flex-1 min-w-0 px-3.5 py-2.5 rounded-full bg-white border border-[#053B2F]/15 text-[#053B2F] text-xs focus:border-[#053B2F] outline-none';

// Penelusuran PAC -> Ranting. Tempat latihan (Anak Ranting) ditampilkan induknya setelah Ranting dipilih.
// Admin menambah/menghapus PAC dan Ranting di sini; unit yang masih berisi tidak bisa dihapus.
export default function UnitNavigator({ units, grounds, isAdmin, pacId, rantingId, onSelect, onAdd, onDelete }) {
  const [name, setName] = useState('');
  const pac = units.find((u) => u.id === pacId);
  const ranting = units.find((u) => u.id === rantingId);
  const rantingsOf = (id) => units.filter((u) => u.parentId === id);
  const groundsOf = (rid) => grounds.filter((g) => g.rantingId === rid).length;
  const groundsInPac = (id) => rantingsOf(id).reduce((n, r) => n + groundsOf(r.id), 0);

  // Level yang ditampilkan: PAC (belum memilih), Ranting (PAC dipilih), atau tidak ada kartu (Ranting dipilih).
  const level = !pac ? 'PAC' : !ranting ? 'Ranting' : null;
  const list = level === 'PAC' ? units.filter((u) => u.level === 'PAC') : level === 'Ranting' ? rantingsOf(pac.id) : [];

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({ level, name, parentId: level === 'Ranting' ? pac.id : null });
    setName('');
  };

  const crumb = (label, target, active) => (
    <button
      type="button"
      onClick={() => onSelect(target)}
      disabled={active}
      className={active ? 'font-extrabold text-[#053B2F]' : 'font-semibold text-[#053B2F]/65 hover:text-[#053B2F] hover:underline'}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs">
        {crumb('Semua PAC', {}, !pac)}
        {pac && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-[#053B2F]/40" />
            {crumb(pac.name, { pacId: pac.id }, !ranting)}
          </>
        )}
        {ranting && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-[#053B2F]/40" />
            <span className="font-extrabold text-[#053B2F]">{ranting.name}</span>
          </>
        )}
      </nav>

      {level && (
        <>
          {list.length === 0 && (
            <p className="text-center text-sm font-medium text-[#053B2F]/60 py-8 bg-[#EDF5F2]/60 rounded-[22px]">
              {level === 'PAC' ? 'Belum ada PAC.' : 'Belum ada Ranting di PAC ini.'}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {list.map((u) => {
              const isPac = level === 'PAC';
              const sub = isPac
                ? `${rantingsOf(u.id).length} Ranting · ${groundsInPac(u.id)} Tempat Latihan`
                : `${groundsOf(u.id)} Tempat Latihan`;
              const empty = isPac ? rantingsOf(u.id).length === 0 : groundsOf(u.id) === 0;
              return (
                <div
                  key={u.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(isPac ? { pacId: u.id } : { pacId: pac.id, rantingId: u.id })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(isPac ? { pacId: u.id } : { pacId: pac.id, rantingId: u.id });
                    }
                  }}
                  className="trident-card rounded-[24px] p-5 cursor-pointer flex items-center gap-4 transition-all hover:bg-[#EDF5F2]/40 active:scale-[0.99]"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#EDF5F2] text-[#053B2F] flex items-center justify-center shrink-0">
                    {isPac ? <Building2 className="w-5 h-5" /> : <MapPin className="w-5 h-5 text-[#C28317]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-[#053B2F] truncate">{u.name}</p>
                    <p className="text-xs text-[#053B2F]/65 font-medium">{sub}</p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={!empty}
                      title={empty ? 'Hapus' : 'Tidak bisa dihapus: masih ada isinya'}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`Hapus ${u.name}?`)) onDelete(u.id);
                      }}
                      className="p-2 rounded-full text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#053B2F]/40 shrink-0" />
                </div>
              );
            })}
          </div>
          {isAdmin && (
            <form onSubmit={submit} className="flex gap-2 max-w-xl">
              <input
                className={input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={level === 'PAC' ? 'Nama PAC baru (mis. PAC Batam Kota)' : `Nama Ranting baru di ${pac.name}`}
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E0A12E] hover:bg-[#D19022] text-[#053B2F] text-xs font-extrabold shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{level === 'PAC' ? 'Tambah PAC' : 'Tambah Ranting'}</span>
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
