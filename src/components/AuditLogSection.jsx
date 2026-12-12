import React, { useEffect, useState } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import * as api from '../lib/api';

const CAT_BADGE = {
  ukt: { label: 'Koreksi UKT', cls: 'bg-amber-100 text-amber-800' },
  akun: { label: 'Kelola Akun', cls: 'bg-sky-100 text-sky-800' },
  donasi: { label: 'Verifikasi Donasi', cls: 'bg-emerald-100 text-emerald-800' },
  pengaturan: { label: 'Pengaturan', cls: 'bg-purple-100 text-purple-800' },
};

const formatTime = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

export default function AuditLogSection() {
  const [cat, setCat] = useState('all');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async (selectedCat = cat) => {
    setLoading(true);
    try {
      const data = await api.listAuditLogs(selectedCat);
      setLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.listAuditLogs(cat)
      .then((data) => { if (active) setLogs(data); })
      .catch((e) => console.error(e));
    return () => { active = false; };
  }, [cat]);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600">
            Khusus Super Admin · Append-Only
          </span>
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <span>Log Aktivitas Admin (Audit Trail)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Mencatat otomatis koreksi nilai UKT terkunci, aksi kelola akun, dan verifikasi donasi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load(cat)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          ['all', 'Semua'],
          ['ukt', 'Koreksi UKT'],
          ['akun', 'Kelola Akun'],
          ['donasi', 'Verifikasi Donasi'],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setCat(k)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition ${
              cat === k ? 'bg-[#053B2F] text-[#FAF9F6]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {logs.length === 0 ? (
        <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500 text-center">
          Belum ada catatan aktivitas admin pada kategori ini.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
          {logs.map((row) => {
            const badge = CAT_BADGE[row.category] ?? { label: row.category, cls: 'bg-slate-100 text-slate-700' };
            return (
              <div key={row.id} className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${badge.cls}`}>
                      {row.action || badge.label}
                    </span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {row.actor_name || 'Admin'}
                    </span>
                    {row.actor_role && (
                      <span className="text-[11px] text-slate-500">({row.actor_role})</span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">{formatTime(row.created_at)}</span>
                </div>
                <p className="text-xs text-slate-700">{row.summary}</p>
                {row.detail && (
                  <div className="font-mono text-[11px] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 break-all">
                    {row.detail}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
