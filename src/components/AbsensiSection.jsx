import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  Search,
  Save,
  UserPlus,
  Trash2,
  Lock,
  Unlock,
  Download,
  Printer,
  BarChart3,
  ClipboardList,
  CalendarRange,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import * as api from '../lib/api';

const STATUSES = [
  { id: 'hadir', label: 'Hadir', code: 'H', activeCls: 'bg-[#053B2F] text-[#FAF9F6] border-[#053B2F]' },
  { id: 'izin', label: 'Izin', code: 'I', activeCls: 'bg-[#E0A12E] text-[#053B2F] border-[#E0A12E]' },
  { id: 'sakit', label: 'Sakit', code: 'S', activeCls: 'bg-sky-600 text-white border-sky-600' },
  { id: 'alpa', label: 'Alpa', code: 'A', activeCls: 'bg-rose-600 text-white border-rose-600' },
];

const BELTS = [
  { id: 'Sabuk Hijau Strip Putih', short: 'Strip Putih', color: '#ffffff' },
  { id: 'Sabuk Hijau Strip Kuning', short: 'Strip Kuning', color: '#facc15' },
  { id: 'Sabuk Hijau Strip Merah', short: 'Strip Merah', color: '#ef4444' },
  { id: 'Sabuk Hijau Strip Biru', short: 'Strip Biru', color: '#3b82f6' },
  { id: 'Sabuk Hijau Strip Cokelat', short: 'Strip Cokelat', color: '#92400e' },
  { id: 'Sabuk Hijau Strip Hitam', short: 'Strip Hitam', color: '#111827' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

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

const formatShortDay = (iso) => {
  if (!iso) return '-';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const mIdx = Number(parts[1]) - 1;
  return `${parts[2]} ${MONTHS[mIdx] || parts[1]}`;
};

const normPac = (s = '') => String(s).toUpperCase().replace(/\bPAC\b/g, '').replace(/[^A-Z0-9]/g, '');

const csvCell = (val) => {
  const str = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
};

const downloadCsv = (filename, headers, rows) => {
  const lines = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const lvlClass = (h, max) => {
  if (!max) return 'bg-slate-100 text-slate-400';
  const pct = (h / max) * 100;
  if (pct >= 90) return 'bg-[#053B2F] text-white';
  if (pct >= 75) return 'bg-emerald-500 text-white';
  if (pct >= 50) return 'bg-emerald-100 text-[#053B2F]';
  return 'bg-amber-100 text-amber-800';
};

function BeltStripeIcon({ color }) {
  return (
    <span className="inline-block relative w-4 h-1.5 rounded-full bg-[#053B2F] border border-black/10 shrink-0 align-middle">
      <span
        className="absolute right-0.5 top-0 bottom-0 w-1 rounded-[1px]"
        style={{ backgroundColor: color || '#ffffff' }}
      />
    </span>
  );
}

export default function AbsensiSection() {
  const { currentUser, isSuper: ctxSuper, trainingGrounds = [], setTrainingGrounds, trainingUnits = [], showToast } = useApp();
  const isSuper = Boolean(ctxSuper || currentUser?.isSuper);

  // Sub-tab: 'input' | 'bulanan' | 'tahunan'
  const [subTab, setSubTab] = useState('input');
  const [yearView, setYearView] = useState('matrix'); // 'matrix' | 'student'

  // Cascade: PAC -> Ranting -> Anak Ranting (ground)
  const [selectedPacKey, setSelectedPacKey] = useState('');
  const [selectedRantingKey, setSelectedRantingKey] = useState('');
  const [groundId, setGroundId] = useState('');

  // Dates & Filters
  const [sessionDate, setSessionDate] = useState(() => todayWib());
  const [month, setMonth] = useState(() => todayWib().slice(0, 7));
  const [year, setYear] = useState(() => todayWib().slice(0, 4));
  const [beltFilter, setBeltFilter] = useState('all');
  const [q, setQ] = useState('');
  const [selectedStuId, setSelectedStuId] = useState('');

  // Data
  const [students, setStudents] = useState([]);
  const [rows, setRows] = useState([]);
  const [yearRows, setYearRows] = useState([]);
  const [draft, setDraft] = useState({});
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingYear, setLoadingYear] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add/Delete Student
  const [newName, setNewName] = useState('');
  const [newBelt, setNewBelt] = useState(BELTS[0].id);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Month detail modal (from 1-year matrix/chart)
  const [detailModal, setDetailModal] = useState(null); // { student, monthIdx }

  // Normalize all grounds into PAC -> Ranting -> Anak Ranting hierarchy
  const enrichedGrounds = useMemo(() => {
    const unitById = Object.fromEntries(trainingUnits.map((u) => [u.id, u]));
    const targetPac = normPac(currentUser?.pac || '');

    const items = trainingGrounds.map((g) => {
      const ranting = g.rantingId ? unitById[g.rantingId] : null;
      const pacUnit = ranting?.parentId ? unitById[ranting.parentId] : null;
      const rawParent = String(g.parentPR || g.parentPr || '').trim();

      let pacName = pacUnit?.name || '';
      let rantingName = ranting?.name || '';

      if (!pacName && rawParent) {
        const match = rawParent.match(/PAC\s+[^–—\-\/]+/i);
        if (match) pacName = match[0].trim();
      }
      if (!rantingName && rawParent) {
        const firstPart = rawParent.split(/[–—\-]/)[0]?.trim();
        rantingName = firstPart || 'Ranting Umum';
      }
      if (!pacName) pacName = currentUser?.pac || 'PAC Umum';
      if (!rantingName) rantingName = 'Ranting Umum';

      const pacKey = normPac(pacName) || pacName;
      const rantingKey = `${pacKey}::${rantingName.toUpperCase()}`;

      return {
        ground: g,
        pacKey,
        pacName,
        rantingKey,
        rantingName,
        rawParent,
      };
    });

    if (isSuper) return items;
    if (!targetPac) return [];
    return items.filter(
      (item) => item.pacKey === targetPac || normPac(item.rawParent).includes(targetPac),
    );
  }, [isSuper, currentUser?.pac, trainingGrounds, trainingUnits]);

  // Distinct PAC options
  const pacOptions = useMemo(() => {
    const map = new Map();
    enrichedGrounds.forEach((it) => {
      if (!map.has(it.pacKey)) map.set(it.pacKey, { key: it.pacKey, name: it.pacName });
    });
    if (!isSuper && currentUser?.pac && map.size === 0) {
      const k = normPac(currentUser.pac);
      map.set(k, { key: k, name: currentUser.pac });
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [enrichedGrounds, isSuper, currentUser?.pac]);

  const activePacKey = pacOptions.some((p) => p.key === selectedPacKey)
    ? selectedPacKey
    : (pacOptions[0]?.key || '');

  // Distinct Ranting options under active PAC
  const rantingOptions = useMemo(() => {
    const map = new Map();
    enrichedGrounds
      .filter((it) => it.pacKey === activePacKey)
      .forEach((it) => {
        if (!map.has(it.rantingKey)) map.set(it.rantingKey, { key: it.rantingKey, name: it.rantingName });
      });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [enrichedGrounds, activePacKey]);

  const activeRantingKey = rantingOptions.some((r) => r.key === selectedRantingKey)
    ? selectedRantingKey
    : (rantingOptions[0]?.key || '');

  // Anak Ranting (ground) options under active Ranting
  const groundOptions = useMemo(
    () => enrichedGrounds.filter((it) => it.pacKey === activePacKey && it.rantingKey === activeRantingKey),
    [enrichedGrounds, activePacKey, activeRantingKey],
  );

  const selectedGroundId = groundOptions.some((it) => it.ground.id === groundId)
    ? groundId
    : (groundOptions[0]?.ground.id || '');
  const selectedEntry = groundOptions.find((it) => it.ground.id === selectedGroundId) || null;
  const selectedGround = selectedEntry?.ground || null;

  const syncLocalGroundCount = (gId, count) => {
    if (typeof setTrainingGrounds === 'function') {
      setTrainingGrounds((prev) =>
        prev.map((g) => (g.id === gId ? { ...g, activeStudents: count } : g)),
      );
    }
  };

  // Load students & monthly attendance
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

  // Load full-year attendance when on 'tahunan' tab
  useEffect(() => {
    if (!currentUser || !selectedGroundId || subTab !== 'tahunan') return undefined;
    let active = true;
    setLoadingYear(true);
    api.listStudentAttendanceByYear(selectedGroundId, year)
      .then((res) => { if (active) setYearRows(res); })
      .catch((e) => {
        console.error(e);
        if (active) showToast('Gagal memuat rekap kehadiran 1 tahun', 'error');
      })
      .finally(() => { if (active) setLoadingYear(false); });
    return () => { active = false; };
  }, [currentUser, selectedGroundId, year, subTab]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // Filter by belt + search
  const beltScopedStudents = useMemo(
    () => students.filter((s) => beltFilter === 'all' || (s.belt || BELTS[0].id) === beltFilter),
    [students, beltFilter],
  );

  const filteredStudents = useMemo(() => {
    const term = q.trim().toLowerCase();
    return beltScopedStudents.filter((s) => !term || (s.name || '').toLowerCase().includes(term));
  }, [beltScopedStudents, q]);

  // Group filtered students by belt order
  const beltGroups = useMemo(() => {
    const knownIds = new Set(BELTS.map((b) => b.id));
    const groups = BELTS
      .map((b) => ({ ...b, items: filteredStudents.filter((s) => (s.belt || BELTS[0].id) === b.id) }))
      .filter((g) => g.items.length > 0);
    const others = filteredStudents.filter((s) => s.belt && !knownIds.has(s.belt));
    if (others.length > 0) {
      groups.push({ id: 'Sabuk Lainnya', short: 'Lainnya', color: '#94a3b8', items: others });
    }
    return groups;
  }, [filteredStudents]);

  // Daily summary
  const dailySummary = useMemo(() => {
    const c = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
    students.forEach((s) => {
      const st = draft[s.id];
      if (st && c[st] !== undefined) c[st] += 1;
    });
    return c;
  }, [students, draft]);

  // Monthly recap per student + total sessions in month
  const monthlyData = useMemo(() => {
    const byStudent = {};
    const sessionDates = new Set();
    const totals = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
    const allowedIds = new Set(beltScopedStudents.map((s) => s.id));

    rows.forEach((r) => {
      sessionDates.add(r.session_date);
      if (!byStudent[r.student_id]) {
        byStudent[r.student_id] = { hadir: 0, izin: 0, sakit: 0, alpa: 0, history: [] };
      }
      if (byStudent[r.student_id][r.status] !== undefined) {
        byStudent[r.student_id][r.status] += 1;
      }
      byStudent[r.student_id].history.push({ date: r.session_date, status: r.status });
      if (allowedIds.has(r.student_id) && totals[r.status] !== undefined) {
        totals[r.status] += 1;
      }
    });

    Object.values(byStudent).forEach((entry) => {
      entry.history.sort((a, b) => a.date.localeCompare(b.date));
    });

    return { byStudent, sessionCount: sessionDates.size, totals };
  }, [rows, beltScopedStudents]);

  // 1-Year recap aggregation (Jan-Dec)
  const yearlyData = useMemo(() => {
    const monthSessionSets = Array.from({ length: 12 }, () => new Set());
    const byStudent = {};
    students.forEach((s) => {
      byStudent[s.id] = {
        months: Array.from({ length: 12 }, () => ({ hadir: 0, izin: 0, sakit: 0, alpa: 0, entries: [] })),
        total: { hadir: 0, izin: 0, sakit: 0, alpa: 0 },
      };
    });

    yearRows.forEach((r) => {
      const mIdx = Number((r.session_date || '').slice(5, 7)) - 1;
      if (mIdx < 0 || mIdx > 11) return;
      monthSessionSets[mIdx].add(r.session_date);
      const bucket = byStudent[r.student_id];
      if (!bucket) return;
      if (bucket.months[mIdx][r.status] !== undefined) {
        bucket.months[mIdx][r.status] += 1;
        bucket.total[r.status] += 1;
      }
      bucket.months[mIdx].entries.push({ date: r.session_date, status: r.status });
    });

    const sessionsPerMonth = monthSessionSets.map((set) => set.size);
    const totalSessions = sessionsPerMonth.reduce((a, b) => a + b, 0);

    let sumH = 0, sumI = 0, sumS = 0, sumA = 0;
    let bestStudent = null;
    let bestH = -1;

    beltScopedStudents.forEach((s) => {
      const t = byStudent[s.id]?.total || { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
      sumH += t.hadir;
      sumI += t.izin;
      sumS += t.sakit;
      sumA += t.alpa;
      if (t.hadir > bestH) {
        bestH = t.hadir;
        bestStudent = s;
      }
    });

    const denom = beltScopedStudents.length * totalSessions;
    const avgPct = denom > 0 ? Math.round((sumH / denom) * 100) : 0;

    return {
      sessionsPerMonth,
      totalSessions,
      byStudent,
      sumH,
      sumI,
      sumS,
      sumA,
      avgPct,
      bestStudent,
      bestH: Math.max(bestH, 0),
    };
  }, [yearRows, students, beltScopedStudents]);

  // Actions
  const setStatus = (studentId, status) => {
    setDraft((prev) => ({ ...prev, [studentId]: status }));
    setDirty(true);
  };

  const markAllPresent = () => {
    const next = { ...draft };
    filteredStudents.forEach((s) => { next[s.id] = 'hadir'; });
    setDraft(next);
    setDirty(true);
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean || !selectedGroundId) return;
    setAdding(true);
    try {
      const created = await api.addTrainingStudent(selectedGroundId, clean, newBelt);
      const nextList = [...students, created].sort((a, b) => a.name.localeCompare(b.name, 'id'));
      setStudents(nextList);
      setNewName('');
      syncLocalGroundCount(selectedGroundId, nextList.length);
      showToast(`Siswa "${created.name}" ditambahkan (${nextList.length} siswa aktif)`, 'success');
    } catch (err) {
      console.error(err);
      showToast(err?.message || 'Gagal menambah siswa', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Hapus siswa "${student.name}" dari ${selectedGround?.name || 'tempat latihan ini'}?`)) return;
    setDeletingId(student.id);
    try {
      await api.deleteTrainingStudent(student.id);
      const nextList = students.filter((s) => s.id !== student.id);
      setStudents(nextList);
      setDraft((prev) => {
        const copy = { ...prev };
        delete copy[student.id];
        return copy;
      });
      syncLocalGroundCount(selectedGroundId, nextList.length);
      showToast(`Siswa "${student.name}" dihapus (${nextList.length} siswa aktif)`, 'info');
    } catch (err) {
      console.error(err);
      showToast(err?.message || 'Gagal menghapus siswa', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSave = async () => {
    if (!selectedGroundId) return showToast('Pilih tempat latihan terlebih dahulu', 'error');
    const entries = Object.entries(draft)
      .filter(([, status]) => Boolean(status))
      .map(([student_id, status]) => ({ student_id, status }));
    if (entries.length === 0) return showToast('Tandai minimal 1 siswa terlebih dahulu', 'error');
    setSaving(true);
    try {
      await api.saveStudentAttendanceSession(selectedGroundId, sessionDate, entries);
      const refreshed = await api.listStudentAttendanceByMonth(selectedGroundId, month);
      setRows(refreshed);
      setDirty(false);
      showToast(`Absensi ${selectedGround?.name || ''} (${formatDateId(sessionDate)}) tersimpan`, 'success');
    } catch (err) {
      console.error(err);
      showToast(err?.message || 'Gagal menyimpan absensi', 'error');
    } finally {
      setSaving(false);
    }
  };

  const exportMonthlyCsv = () => {
    const headers = ['Nama Siswa', 'Sabuk', 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Rincian Tanggal'];
    const csvRows = filteredStudents.map((s) => {
      const m = monthlyData.byStudent[s.id] || { hadir: 0, izin: 0, sakit: 0, alpa: 0, history: [] };
      const detail = m.history.map((h) => `${formatShortDay(h.date)}:${h.status[0].toUpperCase()}`).join(' | ');
      return [s.name, s.belt || BELTS[0].id, m.hadir, m.izin, m.sakit, m.alpa, detail];
    });
    const safeName = (selectedGround?.name || 'absensi').replace(/[^a-zA-Z0-9_-]+/g, '-');
    downloadCsv(`Rekap-Bulanan-${safeName}-${month}.csv`, headers, csvRows);
    showToast(`Rekap bulan ${month} berhasil diunduh`, 'success');
  };

  const exportYearlyCsv = () => {
    const headers = [
      'Nama Siswa',
      'Sabuk',
      ...MONTHS.map((m, i) => `${m} (${yearlyData.sessionsPerMonth[i]})`),
      'Total Hadir',
      'Total Izin',
      'Total Sakit',
      'Total Alpa',
    ];
    const csvRows = filteredStudents.map((s) => {
      const y = yearlyData.byStudent[s.id];
      const monthVals = MONTHS.map((_, i) => {
        const h = y?.months[i]?.hadir || 0;
        const max = yearlyData.sessionsPerMonth[i];
        return max ? `${h}/${max}` : '0/0';
      });
      return [
        s.name,
        s.belt || BELTS[0].id,
        ...monthVals,
        y?.total.hadir || 0,
        y?.total.izin || 0,
        y?.total.sakit || 0,
        y?.total.alpa || 0,
      ];
    });
    const safeName = (selectedGround?.name || 'absensi').replace(/[^a-zA-Z0-9_-]+/g, '-');
    downloadCsv(`Rekap-Tahunan-${safeName}-${year}.csv`, headers, csvRows);
    showToast(`Rekap 1 tahun (${year}) berhasil diunduh`, 'success');
  };

  const activeStuForChart = beltScopedStudents.find((s) => s.id === selectedStuId) || beltScopedStudents[0] || null;
  const currentYearNum = Number(todayWib().slice(0, 4));
  const yearOptions = [currentYearNum, currentYearNum - 1, currentYearNum - 2].map(String);

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#C28317]">
            {isSuper ? 'Super Admin • Semua PAC Kota Batam' : `Terkunci Wilayah • ${currentUser?.pac || 'PAC Anda'}`}
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#053B2F] flex items-center gap-2 mt-0.5">
            <CalendarCheck className="w-6 h-6 text-[#053B2F]" />
            <span>Absensi &amp; Rekap Latihan</span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {selectedEntry
              ? `${selectedEntry.pacName} › ${selectedEntry.rantingName} › ${selectedEntry.ground.name}`
              : 'Belum ada tempat latihan terdaftar untuk PAC Anda'}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EDF5F2] text-[#053B2F] text-xs font-bold">
          {isSuper ? <Unlock className="w-3.5 h-3.5 text-emerald-700" /> : <Lock className="w-3.5 h-3.5 text-[#C28317]" />}
          <span>{students.length} Siswa Aktif (sinkron ke Beranda)</span>
        </span>
      </div>

      {/* 3-Step Cascade Selector: PAC -> Ranting -> Anak Ranting */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#C28317]">
          <span>Pilih Wilayah Latihan</span>
          <span className="text-[#053B2F]/70 normal-case font-bold">
            {isSuper ? 'Akses Semua PAC' : 'PAC terkunci sesuai kode pendaftaran'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* 1. PAC */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
              <span>1. PAC</span>
              {!isSuper && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#EDF5F2] text-[#053B2F] font-bold">
                  <Lock className="w-2.5 h-2.5" /> Terkunci
                </span>
              )}
            </label>
            <select
              value={activePacKey}
              disabled={!isSuper}
              onChange={(e) => {
                setSelectedPacKey(e.target.value);
                setSelectedRantingKey('');
                setGroundId('');
              }}
              className={`w-full px-3 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                !isSuper
                  ? 'bg-[#EDF5F2] border-[#053B2F]/20 text-[#053B2F] cursor-not-allowed'
                  : 'bg-white border-slate-200 text-slate-800 focus:border-[#053B2F]'
              }`}
            >
              {pacOptions.length === 0 && <option value="">Belum ada PAC</option>}
              {pacOptions.map((p) => (
                <option key={p.key} value={p.key}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* 2. Ranting (PR) */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 block">2. Ranting (PR)</label>
            <select
              value={activeRantingKey}
              disabled={rantingOptions.length === 0}
              onChange={(e) => {
                setSelectedRantingKey(e.target.value);
                setGroundId('');
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-[#053B2F] disabled:bg-slate-50"
            >
              {rantingOptions.length === 0 && <option value="">Belum ada Ranting</option>}
              {rantingOptions.map((r) => (
                <option key={r.key} value={r.key}>{r.name}</option>
              ))}
            </select>
          </div>

          {/* 3. Anak Ranting (PAR) */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 block">3. Anak Ranting (PAR)</label>
            <select
              value={selectedGroundId}
              disabled={groundOptions.length === 0}
              onChange={(e) => setGroundId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-[#053B2F] disabled:bg-slate-50"
            >
              {groundOptions.length === 0 && <option value="">Belum ada Anak Ranting</option>}
              {groundOptions.map((it) => (
                <option key={it.ground.id} value={it.ground.id}>{it.ground.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mode Switcher: Input Harian | Rekap Bulanan | Rekap 1 Tahun */}
      <div className="grid grid-cols-3 gap-1.5 bg-white border border-slate-200 p-1.5 rounded-2xl shadow-xs no-print">
        {[
          { id: 'input', label: 'Input Harian', icon: ClipboardList },
          { id: 'bulanan', label: 'Rekap Bulanan', icon: CalendarRange },
          { id: 'tahunan', label: 'Rekap 1 Tahun', icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition-all ${
                active
                  ? 'bg-[#053B2F] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Belt Filter Pills (shared across all 3 tabs) */}
      {students.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 no-print">
          <button
            type="button"
            onClick={() => setBeltFilter('all')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
              beltFilter === 'all'
                ? 'bg-[#053B2F] text-white border-[#053B2F]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-[#053B2F]'
            }`}
          >
            Semua Sabuk ({students.length})
          </button>
          {BELTS.map((b) => {
            const cnt = students.filter((s) => (s.belt || BELTS[0].id) === b.id).length;
            if (!cnt) return null;
            const active = beltFilter === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setBeltFilter(b.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                  active
                    ? 'bg-[#053B2F] text-white border-[#053B2F]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-[#053B2F]'
                }`}
              >
                <BeltStripeIcon color={b.color} />
                <span>{b.short} ({cnt})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 1: INPUT ABSENSI HARIAN ==================== */}
      {subTab === 'input' && (
        <div className="space-y-4">
          {/* Date + Mark All */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-slate-200 rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-bold text-slate-600">Tanggal:</label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#053B2F]"
              />
              <span className="text-[11px] text-slate-500 hidden sm:inline">{formatDateId(sessionDate)}</span>
            </div>
            <button
              type="button"
              disabled={filteredStudents.length === 0}
              onClick={markAllPresent}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EDF5F2] hover:bg-[#dcebe6] text-[#053B2F] text-xs font-bold disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Tandai Semua Hadir</span>
            </button>
          </div>

          {/* 4 Daily KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-[#EDF5F2] p-3.5">
              <p className="text-[11px] font-bold text-[#053B2F]/70">Hadir Sesi Ini</p>
              <p className="text-2xl font-extrabold text-[#053B2F] mt-0.5">{dailySummary.hadir}</p>
            </div>
            <div className="rounded-2xl bg-[#F6EFE0] p-3.5">
              <p className="text-[11px] font-bold text-[#8A5A0A]">Izin</p>
              <p className="text-2xl font-extrabold text-[#8A5A0A] mt-0.5">{dailySummary.izin}</p>
            </div>
            <div className="rounded-2xl bg-sky-50 p-3.5">
              <p className="text-[11px] font-bold text-sky-800">Sakit</p>
              <p className="text-2xl font-extrabold text-sky-800 mt-0.5">{dailySummary.sakit}</p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-3.5">
              <p className="text-[11px] font-bold text-rose-800">Alpa</p>
              <p className="text-2xl font-extrabold text-rose-800 mt-0.5">{dailySummary.alpa}</p>
            </div>
          </div>

          {/* Add Student Form */}
          {selectedGroundId && (
            <form
              onSubmit={handleAddStudent}
              className="bg-white border border-dashed border-[#053B2F]/30 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-[1fr_200px_auto] gap-2.5 items-center"
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={`Tambah nama siswa di ${selectedGround?.name || 'tempat latihan'}...`}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-[#053B2F]"
              />
              <select
                value={newBelt}
                onChange={(e) => setNewBelt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-[#053B2F]"
              >
                {BELTS.map((b) => (
                  <option key={b.id} value={b.id}>{b.id}</option>
                ))}
              </select>
              <button
                type="submit"
                disabled={adding || !newName.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#053B2F] hover:bg-[#074E3E] text-white text-xs font-bold disabled:opacity-50"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{adding ? 'Menambah...' : 'Tambah Siswa'}</span>
              </button>
            </form>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama siswa..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-semibold outline-none focus:border-[#053B2F]"
            />
          </div>

          {/* Student Attendance List Grouped by Belt */}
          {loading ? (
            <div className="py-12 text-center text-xs font-semibold text-slate-500">Memuat daftar siswa...</div>
          ) : beltGroups.length === 0 ? (
            <div className="py-10 text-center bg-white border border-slate-200 rounded-2xl text-xs text-slate-500">
              {selectedGroundId
                ? 'Belum ada siswa di tempat latihan ini. Tambahkan siswa menggunakan form di atas.'
                : 'Belum ada tempat latihan yang terhubung ke PAC Anda.'}
            </div>
          ) : (
            <div className="space-y-3">
              {beltGroups.map((g) => (
                <div key={g.id} className="space-y-2">
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#EDF5F2] text-[11px] font-extrabold text-[#053B2F]">
                    <span className="inline-flex items-center gap-2">
                      <BeltStripeIcon color={g.color} />
                      <span>{g.id}</span>
                    </span>
                    <span>{g.items.length} siswa</span>
                  </div>
                  {g.items.map((student) => {
                    const currentStatus = draft[student.id];
                    return (
                      <div
                        key={student.id}
                        className="bg-white border border-slate-200 rounded-2xl px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-900 truncate">{student.name}</p>
                          <p className="text-[11px] text-slate-500">{g.short}</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {STATUSES.map((st) => {
                            const active = currentStatus === st.id;
                            return (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => setStatus(student.id, st.id)}
                                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                                  active
                                    ? st.activeCls
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                                }`}
                              >
                                {st.label}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            disabled={deletingId === student.id}
                            onClick={() => handleDeleteStudent(student)}
                            title="Hapus siswa"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {/* Save Bar */}
          {students.length > 0 && (
            <div className="sticky bottom-20 lg:bottom-4 z-20 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <p className="text-xs text-slate-600">
                Sesi: <strong className="text-[#053B2F]">{selectedGround?.name}</strong> • {formatDateId(sessionDate)}
                {dirty && <span className="ml-2 text-amber-600 font-bold">(belum disimpan)</span>}
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#053B2F] hover:bg-[#074E3E] text-white text-xs font-extrabold shadow-sm disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : sessionSaved ? 'Perbarui Absensi Sesi Ini' : 'Simpan Absensi Sesi Ini'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: REKAP BULANAN ==================== */}
      {subTab === 'bulanan' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-slate-200 rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-bold text-slate-600">Bulan:</label>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#053B2F]"
              />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari siswa..."
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-[#053B2F] w-44"
              />
            </div>
            <button
              type="button"
              disabled={filteredStudents.length === 0}
              onClick={exportMonthlyCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#053B2F] hover:bg-[#074E3E] text-white text-xs font-bold disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Rekap (.CSV)</span>
            </button>
          </div>

          {/* Monthly KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] font-bold text-slate-500">Total Pertemuan</p>
              <p className="text-2xl font-extrabold text-[#053B2F] mt-0.5">{monthlyData.sessionCount}×</p>
            </div>
            <div className="rounded-2xl bg-[#EDF5F2] p-3.5">
              <p className="text-[11px] font-bold text-[#053B2F]/70">Total Hadir</p>
              <p className="text-2xl font-extrabold text-[#053B2F] mt-0.5">{monthlyData.totals.hadir}</p>
            </div>
            <div className="rounded-2xl bg-[#F6EFE0] p-3.5">
              <p className="text-[11px] font-bold text-[#8A5A0A]">Izin / Sakit</p>
              <p className="text-2xl font-extrabold text-[#8A5A0A] mt-0.5">{monthlyData.totals.izin + monthlyData.totals.sakit}</p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-3.5">
              <p className="text-[11px] font-bold text-rose-800">Total Alpa</p>
              <p className="text-2xl font-extrabold text-rose-800 mt-0.5">{monthlyData.totals.alpa}</p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs font-semibold text-slate-500">Memuat rekap bulanan...</div>
          ) : beltGroups.length === 0 ? (
            <div className="py-10 text-center bg-white border border-slate-200 rounded-2xl text-xs text-slate-500">
              Belum ada data siswa pada filter ini.
            </div>
          ) : (
            <div className="space-y-3">
              {beltGroups.map((g) => (
                <div key={g.id} className="space-y-2">
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#EDF5F2] text-[11px] font-extrabold text-[#053B2F]">
                    <span className="inline-flex items-center gap-2">
                      <BeltStripeIcon color={g.color} />
                      <span>{g.id}</span>
                    </span>
                    <span>{g.items.length} siswa</span>
                  </div>
                  {g.items.map((student) => {
                    const m = monthlyData.byStudent[student.id] || { hadir: 0, izin: 0, sakit: 0, alpa: 0, history: [] };
                    return (
                      <div key={student.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">{student.name}</p>
                            <p className="text-[11px] text-slate-500">{g.short}</p>
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#EDF5F2] text-[#053B2F]">Hadir {m.hadir}×</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F6EFE0] text-[#8A5A0A]">Izin {m.izin}</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800">Sakit {m.sakit}</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800">Alpa {m.alpa}</span>
                          </div>
                        </div>
                        {m.history.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {m.history.map((h) => {
                              const cls =
                                h.status === 'hadir'
                                  ? 'bg-emerald-50 border-emerald-200 text-[#053B2F]'
                                  : h.status === 'izin'
                                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                                  : h.status === 'sakit'
                                  ? 'bg-sky-50 border-sky-200 text-sky-800'
                                  : 'bg-rose-50 border-rose-200 text-rose-800';
                              return (
                                <span key={h.date} className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-bold ${cls}`}>
                                  {formatShortDay(h.date)} • {h.status[0].toUpperCase()}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400">Belum ada catatan absensi di bulan {month}.</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: REKAP 1 TAHUN PENUH (JAN - DES) ==================== */}
      {subTab === 'tahunan' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-slate-200 rounded-2xl p-3.5 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-bold text-slate-600">Tahun:</label>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-[#053B2F]"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>Tahun {y}</option>
                ))}
              </select>
              {yearView === 'matrix' && (
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari nama siswa..."
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-[#053B2F] w-44"
                />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#053B2F] text-xs font-bold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak PDF</span>
              </button>
              <button
                type="button"
                disabled={filteredStudents.length === 0}
                onClick={exportYearlyCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#053B2F] hover:bg-[#074E3E] text-white text-xs font-bold disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Excel / CSV</span>
              </button>
            </div>
          </div>

          {/* 4 Yearly KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-white border border-slate-200 p-3.5">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">Pertemuan {year}</p>
              <p className="text-2xl font-extrabold text-[#053B2F] mt-0.5">{yearlyData.totalSessions}×</p>
              <p className="text-[11px] text-slate-500">Jan – Des {year}</p>
            </div>
            <div className="rounded-2xl bg-[#EDF5F2] p-3.5">
              <p className="text-[10.5px] font-bold uppercase text-[#053B2F]/70">Rata-Rata Hadir</p>
              <p className="text-2xl font-extrabold text-[#053B2F] mt-0.5">{yearlyData.avgPct}%</p>
              <p className="text-[11px] text-[#053B2F]/70">{yearlyData.sumH} total kehadiran</p>
            </div>
            <div className="rounded-2xl bg-[#F6EFE0] p-3.5">
              <p className="text-[10.5px] font-bold uppercase text-[#8A5A0A]">Izin / Sakit / Alpa</p>
              <p className="text-2xl font-extrabold text-[#8A5A0A] mt-0.5">
                {yearlyData.sumI + yearlyData.sumS} / <span className="text-rose-700">{yearlyData.sumA}</span>
              </p>
              <p className="text-[11px] text-[#8A5A0A]">Izin {yearlyData.sumI} • Sakit {yearlyData.sumS} • Alpa {yearlyData.sumA}</p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-3.5">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">Paling Rajin</p>
              <p className="text-sm font-extrabold text-[#053B2F] mt-1.5 truncate">
                {yearlyData.bestStudent ? yearlyData.bestStudent.name : '-'}
              </p>
              <p className="text-[11px] text-slate-500">
                Hadir {yearlyData.bestH} dari {yearlyData.totalSessions} sesi
              </p>
            </div>
          </div>

          {/* Sub-view Switcher: Matriks 12 Bulan vs Grafik per Siswa */}
          <div className="grid grid-cols-2 gap-1.5 bg-white border border-slate-200 p-1 rounded-xl no-print">
            <button
              type="button"
              onClick={() => setYearView('matrix')}
              className={`py-2 rounded-lg text-xs font-bold transition-all ${
                yearView === 'matrix' ? 'bg-[#053B2F] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Matriks 12 Bulan (Semua Siswa)
            </button>
            <button
              type="button"
              onClick={() => setYearView('student')}
              className={`py-2 rounded-lg text-xs font-bold transition-all ${
                yearView === 'student' ? 'bg-[#053B2F] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Grafik 1 Tahun per Siswa
            </button>
          </div>

          {loadingYear ? (
            <div className="py-12 text-center text-xs font-semibold text-slate-500">Memuat rekap 1 tahun ({year})...</div>
          ) : beltGroups.length === 0 ? (
            <div className="py-10 text-center bg-white border border-slate-200 rounded-2xl text-xs text-slate-500">
              Belum ada siswa untuk ditampilkan pada filter ini.
            </div>
          ) : yearView === 'matrix' ? (
            <>
              {/* Desktop 12-Month Matrix Table (hidden on small screens to avoid horizontal scrollbar) */}
              <div className="hidden lg:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f4f8f6] border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-600">
                      <th className="text-left py-2.5 pl-4 pr-2 border-r border-slate-200 min-w-[165px]">
                        Nama Siswa ({filteredStudents.length})
                      </th>
                      {MONTHS.map((m, idx) => (
                        <th key={m} className="py-2 px-1 text-center">
                          <div>{m}</div>
                          <div className="text-[9px] text-slate-400 font-semibold">({yearlyData.sessionsPerMonth[idx]})</div>
                        </th>
                      ))}
                      <th className="py-2 px-2 text-center">Total {year}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {beltGroups.map((g) => (
                      <React.Fragment key={g.id}>
                        <tr className="bg-[#EDF5F2] border-b border-slate-200">
                          <td colSpan={14} className="py-2 px-4">
                            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#053B2F]">
                              <span className="inline-flex items-center gap-2">
                                <BeltStripeIcon color={g.color} />
                                <span>{g.id}</span>
                              </span>
                              <span>{g.items.length} siswa</span>
                            </div>
                          </td>
                        </tr>
                        {g.items.map((stu) => {
                          const y = yearlyData.byStudent[stu.id];
                          return (
                            <tr key={stu.id} className="border-b border-slate-100 last:border-b-0">
                              <td className="py-2.5 pl-4 pr-2 border-r border-slate-100">
                                <p className="font-extrabold text-slate-900 truncate max-w-[160px]">{stu.name}</p>
                                <p className="text-[10px] text-slate-400">{g.short}</p>
                              </td>
                              {MONTHS.map((m, idx) => {
                                const h = y?.months[idx]?.hadir || 0;
                                const max = yearlyData.sessionsPerMonth[idx];
                                return (
                                  <td key={m} className="py-2 px-1 text-center">
                                    <button
                                      type="button"
                                      onClick={() => setDetailModal({ student: stu, monthIdx: idx })}
                                      title={`Klik lihat rincian ${m} ${year}`}
                                      className={`min-w-[38px] px-1.5 py-1 rounded-lg text-[10.5px] font-extrabold transition-transform hover:scale-105 ${lvlClass(h, max)}`}
                                    >
                                      {h}/{max}
                                    </button>
                                  </td>
                                );
                              })}
                              <td className="py-2 px-2 text-center">
                                <div className="flex flex-wrap justify-center gap-1 text-[10px] font-extrabold">
                                  <span className="px-1.5 py-0.5 rounded-full bg-[#EDF5F2] text-[#053B2F]">H {y?.total.hadir || 0}</span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800">I {y?.total.izin || 0}</span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-800">S {y?.total.sakit || 0}</span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700">A {y?.total.alpa || 0}</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile / APK 12-Month Cards (4x3 grid per student, ZERO horizontal scroll!) */}
              <div className="lg:hidden space-y-3">
                {beltGroups.map((g) => (
                  <div key={g.id} className="space-y-2.5">
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#EDF5F2] text-[11px] font-extrabold text-[#053B2F]">
                      <span className="inline-flex items-center gap-2">
                        <BeltStripeIcon color={g.color} />
                        <span>{g.id}</span>
                      </span>
                      <span>{g.items.length} siswa</span>
                    </div>
                    {g.items.map((stu) => {
                      const y = yearlyData.byStudent[stu.id];
                      return (
                        <div key={stu.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-slate-900 truncate">{stu.name}</p>
                              <p className="text-[11px] text-slate-500">{g.short}</p>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#EDF5F2] text-[#053B2F] text-[11px] font-extrabold shrink-0">
                              H {y?.total.hadir || 0}/{yearlyData.totalSessions}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {MONTHS.map((m, idx) => {
                              const h = y?.months[idx]?.hadir || 0;
                              const max = yearlyData.sessionsPerMonth[idx];
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setDetailModal({ student: stu, monthIdx: idx })}
                                  className={`py-1.5 px-1 rounded-xl flex flex-col items-center leading-tight ${lvlClass(h, max)}`}
                                >
                                  <span className="text-[9.5px] font-bold opacity-80">{m}</span>
                                  <span className="text-[11px] font-extrabold">{h}/{max}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[10.5px] font-bold pt-0.5">
                            <span className="px-2 py-0.5 rounded-full bg-[#EDF5F2] text-[#053B2F]">Hadir {y?.total.hadir || 0}</span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">Izin {y?.total.izin || 0}</span>
                            <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-800">Sakit {y?.total.sakit || 0}</span>
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">Alpa {y?.total.alpa || 0}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 px-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-[#053B2F]" /> 90–100%</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500" /> 75–89%</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-100" /> 50–74%</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-100" /> &lt;50%</span>
                </div>
                <span>Ketuk angka bulan mana saja untuk melihat rincian tanggal latihan</span>
              </div>
            </>
          ) : (
            /* Grafik 1 Tahun per Siswa */
            activeStuForChart && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#C28317]">
                      Riwayat 12 Bulan • Tahun {year}
                    </p>
                    <h3 className="text-lg font-extrabold text-[#053B2F]">{activeStuForChart.name}</h3>
                    <p className="text-xs text-slate-500">{activeStuForChart.belt || BELTS[0].id}</p>
                  </div>
                  <select
                    value={activeStuForChart.id}
                    onChange={(e) => setSelectedStuId(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-[#053B2F]"
                  >
                    {beltScopedStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({(s.belt || BELTS[0].id).replace('Sabuk Hijau ', '')})
                      </option>
                    ))}
                  </select>
                </div>

                {(() => {
                  const y = yearlyData.byStudent[activeStuForChart.id];
                  return (
                    <>
                      <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                        <span className="px-3 py-1 rounded-full bg-[#EDF5F2] text-[#053B2F]">
                          Total Hadir: {y?.total.hadir || 0} / {yearlyData.totalSessions} sesi
                        </span>
                        <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800">Izin: {y?.total.izin || 0}</span>
                        <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-800">Sakit: {y?.total.sakit || 0}</span>
                        <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700">Alpa: {y?.total.alpa || 0}</span>
                      </div>

                      <div className="grid grid-cols-6 sm:grid-cols-12 gap-2.5 pt-3 border-b border-slate-100 pb-3">
                        {MONTHS.map((m, idx) => {
                          const h = y?.months[idx]?.hadir || 0;
                          const max = yearlyData.sessionsPerMonth[idx];
                          const pct = max > 0 ? Math.round((h / max) * 100) : 0;
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setDetailModal({ student: activeStuForChart, monthIdx: idx })}
                              className="flex flex-col items-center gap-1.5 group"
                            >
                              <span className="text-[10px] font-extrabold text-[#053B2F]">{h}/{max}</span>
                              <div className="w-full max-w-[30px] h-28 bg-[#EDF5F2] rounded-lg flex items-end overflow-hidden">
                                <div
                                  className="w-full bg-gradient-to-t from-[#053B2F] to-emerald-600 rounded-t-lg transition-all"
                                  style={{ height: `${pct}%` }}
                                />
                              </div>
                              <span className="text-[10.5px] font-bold text-slate-600 group-hover:text-[#053B2F]">{m}</span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Ketuk batang bulan mana saja untuk melihat rincian tanggal kehadiran siswa di bulan tersebut.
                      </p>
                    </>
                  );
                })()}
              </div>
            )
          )}
        </div>
      )}

      {/* Month Detail Modal */}
      {detailModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setDetailModal(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const { student, monthIdx } = detailModal;
              const mData = yearlyData.byStudent[student.id]?.months[monthIdx] || {
                hadir: 0, izin: 0, sakit: 0, alpa: 0, entries: [],
              };
              const max = yearlyData.sessionsPerMonth[monthIdx] || 0;
              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#C28317]">
                        Rincian {MONTHS[monthIdx]} {year}
                      </p>
                      <h3 className="text-base font-extrabold text-[#053B2F]">{student.name}</h3>
                      <p className="text-xs text-slate-500">
                        {student.belt || BELTS[0].id} • {max} pertemuan bulan ini
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailModal(null)}
                      className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EDF5F2] text-[#053B2F]">Hadir {mData.hadir}×</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">Izin {mData.izin}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800">Sakit {mData.sakit}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700">Alpa {mData.alpa}</span>
                  </div>

                  {mData.entries.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1 max-h-48 overflow-y-auto">
                      {mData.entries.map((e) => {
                        const cls =
                          e.status === 'hadir'
                            ? 'bg-emerald-50 border-emerald-200 text-[#053B2F]'
                            : e.status === 'izin'
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : e.status === 'sakit'
                            ? 'bg-sky-50 border-sky-200 text-sky-800'
                            : 'bg-rose-50 border-rose-200 text-rose-800';
                        return (
                          <span key={e.date} className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${cls}`}>
                            {formatShortDay(e.date)} • {e.status[0].toUpperCase()}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 py-2">Tidak ada catatan absensi pada bulan {MONTHS[monthIdx]} {year}.</p>
                  )}

                  <button
                    type="button"
                    onClick={() => setDetailModal(null)}
                    className="w-full py-2.5 rounded-xl bg-[#053B2F] text-white text-xs font-bold"
                  >
                    Tutup
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
