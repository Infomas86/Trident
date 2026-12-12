import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Check, Search, Save, MapPin } from 'lucide-react';
import { useApp, ROLES } from '../context/AppContext';
import * as api from '../lib/api';

const STATUSES = [
  { id: 'hadir', label: 'Hadir', activeCls: 'bg-[#053B2F] text-[#FAF9F6] border-[#053B2F]' },
  { id: 'izin', label: 'Izin', activeCls: 'bg-[#E0A12E] text-[#053B2F] border-[#E0A12E]' },
  { id: 'sakit', label: 'Sakit', activeCls: 'bg-sky-600 text-white border-sky-600' },
  { id: 'alpa', label: 'Alpa', activeCls: 'bg-rose-600 text-white border-rose-600' },
];

const todayWib = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

const formatDateId = (iso) => {
  if (!iso) return '-';
  try {
    return new Date(`${iso}T12:00:00`).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
};

export default function AbsensiSection() {
  const { currentUser, role, isAdmin, isSuper: ctxSuper, trainingGrounds = [], setTrainingGrounds, trainingUnits = [], showToast } = useApp();
  const isSuper = Boolean(ctxSuper || currentUser?.isSuper);
  const isStaff = isSuper || isAdmin || role === ROLES.EXAMINER || Boolean(currentUser?.pac);

  const [groundId, setGroundId] = useState('');
  const [sessionDate, setSessionDate] = useState(() => todayWib());
  const [month, setMonth] = useState(() => todayWib().slice(0, 7));
  const [members, setMembers] = useState([]);
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({});
  const [dirty, setDirty] = useState(false);
  const [studentCountInput, setStudentCountInput] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const normPac = (s = '') => String(s).toUpperCase().replace(/\bPAC\b/g, '').replace(/[^A-Z0-9]/g, '');
  const scopedGrounds = useMemo(() => {
    if (isSuper) return trainingGrounds;
    if (!currentUser?.pac) return [];
    const target = normPac(currentUser.pac);
    const unitById = Object.fromEntries(trainingUnits.map((u) => [u.id, u]));
    return trainingGrounds.filter((g) => {
      const ranting = g.rantingId ? unitById[g.rantingId] : null;
      const pacUnit = ranting?.parentId ? unitById[ranting.parentId] : null;
      if (pacUnit && normPac(pacUnit.name) === target) return true;
      return normPac(g.parentPR || g.parentPr || '').includes(target);
    });
  }, [isSuper, currentUser?.pac, trainingGrounds, trainingUnits]);

  const selectedGroundId = scopedGrounds.some((g) => g.id === groundId) ? groundId : (scopedGrounds[0]?.id || '');
  const selectedGround = scopedGrounds.find((g) => g.id === selectedGroundId) || null;

  // Load member list (for staff — strictly scoped to own PAC for non-Super Admin)
  useEffect(() => {
    if (!isStaff) return undefined;
    let active = true;
    api.listAttendanceMembers()
      .then((list) => {
        if (!active) return;
        const myPac = !isSuper ? (currentUser?.pac || '') : null;
        const filtered = myPac !== null ? list.filter((m) => m.pac === myPac) : list;
        setMembers(filtered);
      })
      .catch((e) => console.error(e));
    return () => { active = false; };
  }, [isStaff, isSuper, currentUser?.pac]);

  // Load attendance rows for selected month (and ground for staff)
  useEffect(() => {
    if (!currentUser) return undefined;
    if (isStaff && !selectedGroundId) return undefined;
    let active = true;
    setLoading(true);
    api.listAttendanceByMonth(isStaff ? selectedGroundId : null, month)
      .then((data) => {
        if (!active) return;
        setRows(data);
        if (isStaff) {
          const map = {};
          data.filter((r) => r.session_date === sessionDate).forEach((r) => {
            map[r.member_id] = r.status;
          });
          setDraft(map);
          setDirty(false);
        }
      })
      .catch((e) => {
        console.error(e);
        if (active) showToast('Gagal memuat data absensi', 'error');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [currentUser, isStaff, selectedGroundId, month, sessionDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDateChange = (nextDate) => {
    setSessionDate(nextDate);
    if (nextDate && nextDate.slice(0, 7) !== month) {
      setMonth(nextDate.slice(0, 7));
    }
  };

  const sessionSaved = useMemo(
    () => rows.some((r) => r.session_date === sessionDate),
    [rows, sessionDate],
  );

  // Per-member monthly counts from saved rows
  const countsByMember = useMemo(() => {
    const out = {};
    for (const r of rows) {
      if (!out[r.member_id]) out[r.member_id] = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
      if (out[r.member_id][r.status] !== undefined) out[r.member_id][r.status] += 1;
    }
    return out;
  }, [rows]);

  const visibleMembers = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(needle) || m.regNumber.toLowerCase().includes(needle),
    );
  }, [members, q]);

  const setStatus = (memberId, status) => {
    setDraft((prev) => ({ ...prev, [memberId]: status }));
    setDirty(true);
  };

  const markAllHadir = () => {
    const next = { ...draft };
    for (const m of visibleMembers) next[m.id] = 'hadir';
    setDraft(next);
    setDirty(true);
  };

  const handleSave = async () => {
    if (!selectedGroundId) return showToast('Belum ada tempat latihan di PAC Anda', 'error');
    const entries = Object.entries(draft)
      .filter(([, st]) => Boolean(st))
      .map(([memberId, status]) => ({ memberId, status }));
    const rawCount = studentCountInput !== '' ? Number(studentCountInput) : null;
    if (!entries.length && rawCount === null) {
      return showToast('Pilih status minimal 1 pesilat atau isi jumlah siswa tempat latihan', 'error');
    }

    setSaving(true);
    try {
      if (entries.length > 0) {
        await api.saveAttendanceSession(selectedGroundId, sessionDate, entries);
        const fresh = await api.listAttendanceByMonth(selectedGroundId, month);
        setRows(fresh);
      }
      if (rawCount !== null && Number.isFinite(rawCount) && rawCount >= 0) {
        await api.syncGroundActiveStudents(selectedGroundId, rawCount);
        if (typeof setTrainingGrounds === 'function') {
          setTrainingGrounds((prev) =>
            prev.map((g) => (g.id === selectedGroundId ? { ...g, activeStudents: Math.round(rawCount) } : g)),
          );
        }
      }
      setDirty(false);
      showToast(
        rawCount !== null
          ? `Absensi & jumlah siswa (${Math.round(rawCount)}+) tersimpan — otomatis terupdate di Informasi Tempat Latihan`
          : `Absensi ${formatDateId(sessionDate)} tersimpan`,
      );
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal menyimpan absensi', 'error');
    } finally {
      setSaving(false);
    }
  };

  // --- View for regular Anggota (own monthly attendance recap) ---
  if (!isStaff) {
    const myCounts = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
    for (const r of rows) {
      if (myCounts[r.status] !== undefined) myCounts[r.status] += 1;
    }
    const groundMap = Object.fromEntries(trainingGrounds.map((g) => [g.id, g.name]));
    return (
      <div className="space-y-4">
        <div className="rounded-[24px] bg-white p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B67C13]">Rekap Kehadiran Pribadi</span>
              <h3 className="text-lg font-extrabold text-[#053B2F]">Absensi Latihan Saya</h3>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#053B2F]">
              <span>Bulan:</span>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="px-3 py-1.5 rounded-full bg-[#EDF5F2] border border-[#053B2F]/20 text-xs font-extrabold text-[#053B2F] outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-[#EDF5F2] p-3.5"><div className="text-[11px] font-bold text-[#053B2F]/65">Hadir</div><div className="text-2xl font-extrabold text-[#053B2F]">{myCounts.hadir}×</div></div>
            <div className="rounded-2xl bg-[#F6EFE0] p-3.5"><div className="text-[11px] font-bold text-[#053B2F]/65">Izin</div><div className="text-2xl font-extrabold text-[#053B2F]">{myCounts.izin}</div></div>
            <div className="rounded-2xl bg-sky-50 p-3.5"><div className="text-[11px] font-bold text-sky-800/75">Sakit</div><div className="text-2xl font-extrabold text-sky-900">{myCounts.sakit}</div></div>
            <div className="rounded-2xl bg-rose-50 p-3.5"><div className="text-[11px] font-bold text-rose-800/75">Alpa</div><div className="text-2xl font-extrabold text-rose-900">{myCounts.alpa}</div></div>
          </div>

          {loading ? (
            <p className="text-xs text-slate-500">Memuat riwayat kehadiran...</p>
          ) : rows.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF9F6] p-4 text-xs text-slate-500">
              Belum ada catatan absensi pada bulan ini.
            </div>
          ) : (
            <div className="space-y-2">
              {rows.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-[#FAF9F6] border border-slate-100">
                  <div>
                    <div className="text-xs font-extrabold text-[#053B2F]">{formatDateId(r.session_date)}</div>
                    <div className="text-[11px] text-slate-500">{groundMap[r.ground_id] || 'Tempat Latihan'}</div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[11px] font-extrabold uppercase bg-[#EDF5F2] text-[#053B2F]">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- View for Pelatih / Penguji / Admin PAC / Super Admin ---
  const draftVals = Object.values(draft);
  const todayStats = {
    hadir: draftVals.filter((v) => v === 'hadir').length,
    izin: draftVals.filter((v) => v === 'izin').length,
    sakit: draftVals.filter((v) => v === 'sakit').length,
    alpa: draftVals.filter((v) => v === 'alpa').length,
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[24px] bg-white p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
        {/* Header + Status Badge + Mark All */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B67C13]">
              Pelatih &amp; Pengurus · Rekap Per Bulan
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#053B2F] flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-[#E0A12E]" />
              <span>Absensi Latihan Rutin</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedGround ? `${selectedGround.name} · ` : ''}{formatDateId(sessionDate)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                dirty
                  ? 'bg-amber-100 text-amber-800'
                  : sessionSaved
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {dirty ? 'Belum Disimpan' : sessionSaved ? `✓ Tersimpan · ${sessionDate}` : 'Belum Diabsen'}
            </span>
            <button
              type="button"
              onClick={markAllHadir}
              disabled={visibleMembers.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E0A12E] hover:bg-[#D19022] disabled:opacity-50 text-[#053B2F] text-xs font-extrabold transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Tandai Semua Hadir</span>
            </button>
          </div>
        </div>

        {/* Session Pickers: Tempat Latihan, Tanggal Sesi, Rekap Bulan */}
        <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-2xl bg-[#EDF5F2]">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#053B2F]" />
            <select
              value={selectedGroundId}
              onChange={(e) => {
                setGroundId(e.target.value);
                setStudentCountInput('');
              }}
              aria-label="Pilih Tempat Latihan"
              className="px-3 py-1.5 rounded-full bg-white border border-[#053B2F]/20 text-xs font-bold text-[#053B2F] outline-none"
            >
              {scopedGrounds.length === 0 ? (
                <option value="">Belum ada tempat latihan di PAC Anda</option>
              ) : (
                scopedGrounds.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))
              )}
            </select>
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#053B2F]">
            <span>Tanggal:</span>
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="px-3 py-1.5 rounded-full bg-white border border-[#053B2F]/20 text-xs font-bold text-[#053B2F] outline-none"
            />
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#053B2F]">
            <span>Jumlah Siswa Aktif:</span>
            <input
              type="number"
              min={0}
              max={5000}
              value={studentCountInput}
              onChange={(e) => {
                setStudentCountInput(e.target.value);
                setDirty(true);
              }}
              placeholder={selectedGround?.activeStudents != null ? String(selectedGround.activeStudents) : 'Contoh: 30'}
              className="w-24 px-3 py-1.5 rounded-full bg-white border border-[#053B2F]/20 text-xs font-bold text-[#053B2F] outline-none"
            />
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#053B2F] sm:ml-auto">
            <span>Rekap Bulan:</span>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3 py-1.5 rounded-full bg-white border border-[#053B2F]/20 text-xs font-bold text-[#053B2F] outline-none"
            />
          </label>
        </div>

        {/* Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-[#EDF5F2] p-3"><div className="text-[11px] font-bold text-[#053B2F]/65">Hadir Sesi Ini</div><div className="text-xl font-extrabold text-[#053B2F]">{todayStats.hadir}</div></div>
          <div className="rounded-2xl bg-[#F6EFE0] p-3"><div className="text-[11px] font-bold text-[#053B2F]/65">Izin</div><div className="text-xl font-extrabold text-[#053B2F]">{todayStats.izin}</div></div>
          <div className="rounded-2xl bg-sky-50 p-3"><div className="text-[11px] font-bold text-sky-800/75">Sakit</div><div className="text-xl font-extrabold text-sky-900">{todayStats.sakit}</div></div>
          <div className="rounded-2xl bg-rose-50 p-3"><div className="text-[11px] font-bold text-rose-800/75">Alpa</div><div className="text-xl font-extrabold text-rose-900">{todayStats.alpa}</div></div>
        </div>

        {/* Search Member */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama atau nomor registrasi pesilat..."
            className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF9F6] border border-slate-200 text-xs text-[#053B2F] outline-none focus:border-[#E0A12E]"
          />
        </div>

        {/* Member Attendance List */}
        {loading ? (
          <p className="text-xs text-slate-500 py-4 text-center">Memuat data absensi...</p>
        ) : visibleMembers.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF9F6] p-5 text-xs text-slate-500 text-center">
            Belum ada anggota terdaftar yang cocok dengan pencarian.
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleMembers.map((m) => {
              const c = countsByMember[m.id] || { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
              const st = draft[m.id] || '';
              return (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAF9F6] border border-slate-200/70">
                  <div className="min-w-[180px] flex-1">
                    <div className="text-sm font-extrabold text-[#053B2F]">{m.name}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                      <span>{[m.regNumber, m.belt].filter(Boolean).join(' · ')}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">Hadir {c.hadir}×</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">Izin {c.izin}</span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold">Sakit {c.sakit}</span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">Alpa {c.alpa}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUSES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStatus(m.id, opt.id)}
                        className={`px-3 py-1.5 rounded-full border text-xs font-extrabold transition ${
                          st === opt.id
                            ? opt.activeCls
                            : 'bg-white text-[#053B2F]/80 border-slate-200 hover:border-[#053B2F]/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Save Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-dashed border-slate-200">
          <p className="text-xs text-slate-500">
            Data disimpan per <b>(Tempat Latihan + Tanggal)</b> — simpan ulang di tanggal sama otomatis memperbarui tanpa dobel.
          </p>
          <button
            type="button"
            disabled={saving || !selectedGroundId}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#053B2F] hover:bg-[#074d3e] disabled:opacity-50 text-[#FAF9F6] text-xs font-extrabold shadow-sm transition active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : sessionSaved ? 'Perbarui Absensi Sesi Ini' : 'Simpan Absensi Sesi Ini'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
