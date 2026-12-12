import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Check, Search, Save, MapPin, UserPlus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import * as api from '../lib/api';

const STATUSES = [
  { id: 'hadir', label: 'Hadir', activeCls: 'bg-[#053B2F] text-[#FAF9F6] border-[#053B2F]' },
  { id: 'izin', label: 'Izin', activeCls: 'bg-[#E0A12E] text-[#053B2F] border-[#E0A12E]' },
  { id: 'sakit', label: 'Sakit', activeCls: 'bg-sky-600 text-white border-sky-600' },
  { id: 'alpa', label: 'Alpa', activeCls: 'bg-rose-600 text-white border-rose-600' },
];

const BELT_OPTIONS = [
  'Sabuk Hijau Strip Putih',
  'Sabuk Hijau Strip Kuning',
  'Sabuk Hijau Strip Merah',
  'Sabuk Hijau Strip Biru',
  'Sabuk Hijau Strip Cokelat',
  'Sabuk Hijau Strip Hitam',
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
  const { currentUser, isSuper: ctxSuper, trainingGrounds = [], setTrainingGrounds, trainingUnits = [], showToast } = useApp();
  const isSuper = Boolean(ctxSuper || currentUser?.isSuper);

  const [groundId, setGroundId] = useState('');
  const [sessionDate, setSessionDate] = useState(() => todayWib());
  const [month, setMonth] = useState(() => todayWib().slice(0, 7));
  const [students, setStudents] = useState([]);
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({});
  const [dirty, setDirty] = useState(false);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form tambah siswa
  const [newName, setNewName] = useState('');
  const [newBelt, setNewBelt] = useState(BELT_OPTIONS[0]);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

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

  const syncLocalGroundCount = (gId, count) => {
    if (typeof setTrainingGrounds === 'function') {
      setTrainingGrounds((prev) =>
        prev.map((g) => (g.id === gId ? { ...g, activeStudents: count } : g)),
      );
    }
  };

  // Load students & monthly attendance for selected ground
  useEffect(() => {
    if (!currentUser || !selectedGroundId) return undefined;
    let active = true;
    setLoading(true);
    Promise.all([
      api.listTrainingStudents(selectedGroundId),
      api.listStudentAttendanceByMonth(selectedGroundId, month),
    ])
      .then(([studentList, attRows]) => {
        if (!active) return;
        setStudents(studentList);
        setRows(attRows);
        const map = {};
        attRows.filter((r) => r.session_date === sessionDate).forEach((r) => {
          map[r.student_id] = r.status;
        });
        setDraft(map);
        setDirty(false);
      })
      .catch((e) => {
        console.error(e);
        if (active) showToast('Gagal memuat daftar siswa & absensi', 'error');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [currentUser, selectedGroundId, month, sessionDate]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const countsByStudent = useMemo(() => {
    const out = {};
    for (const r of rows) {
      if (!out[r.student_id]) out[r.student_id] = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
      if (out[r.student_id][r.status] !== undefined) out[r.student_id][r.status] += 1;
    }
    return out;
  }, [rows]);

  const visibleStudents = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return students;
    return students.filter(
      (s) => s.name.toLowerCase().includes(needle) || (s.belt || '').toLowerCase().includes(needle),
    );
  }, [students, q]);

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!selectedGroundId) return showToast('Belum ada tempat latihan di PAC Anda', 'error');
    const clean = newName.trim();
    if (clean.length < 2) return showToast('Nama siswa minimal 2 karakter', 'error');
    setAdding(true);
    try {
      const created = await api.addTrainingStudent(selectedGroundId, { name: clean, belt: newBelt });
      const nextList = [...students, created].sort((a, b) => a.name.localeCompare(b.name));
      setStudents(nextList);
      setNewName('');
      syncLocalGroundCount(selectedGroundId, nextList.length);
      showToast(`Siswa "${created.name}" ditambahkan (Total: ${nextList.length} siswa — otomatis terupdate di Beranda)`);
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal menambah siswa', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Hapus siswa "${student.name}" dari ${selectedGround?.name || 'tempat latihan ini'} beserta riwayat absensinya?`)) return;
    setDeletingId(student.id);
    try {
      await api.deleteTrainingStudent(student.id);
      const nextList = students.filter((s) => s.id !== student.id);
      setStudents(nextList);
      setRows((prev) => prev.filter((r) => r.student_id !== student.id));
      setDraft((prev) => {
        const copy = { ...prev };
        delete copy[student.id];
        return copy;
      });
      syncLocalGroundCount(selectedGroundId, nextList.length);
      showToast(`Siswa "${student.name}" dihapus (Total: ${nextList.length} siswa — otomatis terupdate di Beranda)`);
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal menghapus siswa', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const setStatus = (studentId, status) => {
    setDraft((prev) => ({ ...prev, [studentId]: status }));
    setDirty(true);
  };

  const markAllHadir = () => {
    const next = { ...draft };
    for (const s of visibleStudents) next[s.id] = 'hadir';
    setDraft(next);
    setDirty(true);
  };

  const handleSave = async () => {
    if (!selectedGroundId) return showToast('Belum ada tempat latihan di PAC Anda', 'error');
    const entries = Object.entries(draft)
      .filter(([, st]) => Boolean(st))
      .map(([studentId, status]) => ({ studentId, status }));
    if (!entries.length) {
      return showToast('Pilih status kehadiran minimal 1 siswa (atau klik Tandai Semua Hadir)', 'error');
    }
    setSaving(true);
    try {
      await api.saveStudentAttendanceSession(selectedGroundId, sessionDate, entries);
      const fresh = await api.listStudentAttendanceByMonth(selectedGroundId, month);
      setRows(fresh);
      setDirty(false);
      showToast(`Absensi ${formatDateId(sessionDate)} tersimpan`);
    } catch (err) {
      showToast(err instanceof api.UserError ? err.message : 'Gagal menyimpan absensi', 'error');
    } finally {
      setSaving(false);
    }
  };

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
              Absensi Per Tempat Latihan {currentUser?.pac ? `· PAC ${currentUser.pac}` : '· Semua PAC'}
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#053B2F] flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-[#E0A12E]" />
              <span>Absensi &amp; Daftar Siswa Latihan</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedGround ? `${selectedGround.name} (${students.length} siswa) · ` : ''}{formatDateId(sessionDate)}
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
              disabled={visibleStudents.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E0A12E] hover:bg-[#D19022] disabled:opacity-50 text-[#053B2F] text-xs font-extrabold transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Tandai Semua Hadir</span>
            </button>
          </div>
        </div>

        {/* Session Pickers: Tempat Latihan (PAC sendiri), Tanggal Sesi, Rekap Bulan */}
        <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-2xl bg-[#EDF5F2]">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#053B2F]" />
            <select
              value={selectedGroundId}
              onChange={(e) => setGroundId(e.target.value)}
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

        {/* Form Tambah Siswa Baru (otomatis update jumlah siswa di Beranda!) */}
        {selectedGroundId && (
          <form onSubmit={handleAddStudent} className="flex flex-wrap items-center gap-2 p-3.5 rounded-2xl bg-[#FAF9F6] border border-slate-200">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tambah nama siswa baru..."
              maxLength={120}
              required
              className="flex-1 min-w-[180px] px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs text-[#053B2F] outline-none focus:border-[#E0A12E]"
            />
            <select
              value={newBelt}
              onChange={(e) => setNewBelt(e.target.value)}
              aria-label="Sabuk siswa"
              className="px-3 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-[#053B2F] outline-none"
            >
              {BELT_OPTIONS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={adding}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#053B2F] hover:bg-[#074d3e] disabled:opacity-50 text-[#FAF9F6] text-xs font-extrabold transition"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#E0A12E]" />
              <span>{adding ? 'Menambah...' : 'Tambah Siswa'}</span>
            </button>
          </form>
        )}

        {/* Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-[#EDF5F2] p-3"><div className="text-[11px] font-bold text-[#053B2F]/65">Hadir Sesi Ini</div><div className="text-xl font-extrabold text-[#053B2F]">{todayStats.hadir}</div></div>
          <div className="rounded-2xl bg-[#F6EFE0] p-3"><div className="text-[11px] font-bold text-[#053B2F]/65">Izin</div><div className="text-xl font-extrabold text-[#053B2F]">{todayStats.izin}</div></div>
          <div className="rounded-2xl bg-sky-50 p-3"><div className="text-[11px] font-bold text-sky-800/75">Sakit</div><div className="text-xl font-extrabold text-sky-900">{todayStats.sakit}</div></div>
          <div className="rounded-2xl bg-rose-50 p-3"><div className="text-[11px] font-bold text-rose-800/75">Alpa</div><div className="text-xl font-extrabold text-rose-900">{todayStats.alpa}</div></div>
        </div>

        {/* Search Student */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama atau sabuk siswa..."
            className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF9F6] border border-slate-200 text-xs text-[#053B2F] outline-none focus:border-[#E0A12E]"
          />
        </div>

        {/* Student Attendance List */}
        {loading ? (
          <p className="text-xs text-slate-500 py-4 text-center">Memuat daftar siswa &amp; absensi...</p>
        ) : !selectedGroundId ? (
          <div className="rounded-2xl bg-[#FAF9F6] p-5 text-xs text-slate-500 text-center">
            Belum ada tempat latihan yang terdaftar di PAC Anda. Minta Admin PAC untuk menambahkan tempat latihan di Beranda.
          </div>
        ) : visibleStudents.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF9F6] p-5 text-xs text-slate-500 text-center">
            Belum ada siswa di <b>{selectedGround?.name}</b>. Tambahkan nama siswa lewat kolom <b>Tambah Siswa</b> di atas — jumlah pesilat aktif di Beranda akan otomatis ikut terupdate!
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleStudents.map((s) => {
              const c = countsByStudent[s.id] || { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
              const st = draft[s.id] || '';
              return (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAF9F6] border border-slate-200/70">
                  <div className="min-w-[180px] flex-1">
                    <div className="text-sm font-extrabold text-[#053B2F]">{s.name}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                      <span>{s.belt}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">Hadir {c.hadir}×</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">Izin {c.izin}</span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold">Sakit {c.sakit}</span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">Alpa {c.alpa}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {STATUSES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStatus(s.id, opt.id)}
                        className={`px-3 py-1.5 rounded-full border text-xs font-extrabold transition ${
                          st === opt.id
                            ? opt.activeCls
                            : 'bg-white text-[#053B2F]/80 border-slate-200 hover:border-[#053B2F]/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={deletingId === s.id}
                      onClick={() => handleDeleteStudent(s)}
                      title={`Hapus ${s.name}`}
                      aria-label={`Hapus ${s.name}`}
                      className="p-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 transition ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Save Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-dashed border-slate-200">
          <p className="text-xs text-slate-500">
            Menambah atau menghapus siswa otomatis memperbarui angka <b>Pesilat Aktif</b> di Informasi Tempat Latihan (Beranda).
          </p>
          <button
            type="button"
            disabled={saving || !selectedGroundId || students.length === 0}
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
