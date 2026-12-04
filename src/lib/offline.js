const KEYS = ['trident_offline_predikat', 'trident_cache_candidates', 'trident_cache_profile'];
const ls = () => (typeof localStorage !== 'undefined' ? localStorage : null);

// Antrean offline untuk penilaian rubrik per (userId, candidateId, materi).
// Menyimpan ulang materi yang sama pada peserta yang sama menggantikan item lama namun menjaga baseGrade awal.
export function enqueuePredikat(queue, item) {
  const { failed: _failed, conflict: _conflict, ...clean } = item;
  const sameSlot = (q) => q.userId === clean.userId && q.candidateId === clean.candidateId && q.materi === clean.materi;
  const existing = queue.find(sameSlot);
  const baseGrade = existing && 'baseGrade' in existing ? existing.baseGrade : (clean.baseGrade ?? null);
  return [...queue.filter((q) => !sameSlot(q)), { ...clean, baseGrade }];
}

// Timpa predikat dari server/cache dengan antrean perangkat milik penguji agar ketukan terakhir selalu tampak.
// Item yang gagal/bentrok (failed) dilewati agar nilai asli dari server tetap terlihat saat penguji memilih resolusi.
export function overlayPredikat(candidates, queueMine) {
  const active = queueMine?.filter((i) => !i.failed) ?? [];
  if (!active.length) return candidates;
  return candidates.map((c) => {
    const items = active.filter((i) => i.candidateId === c.id);
    if (!items.length) return c;
    const predikat = { ...(c.predikat ?? {}) };
    for (const item of items) {
      if (item.grade) predikat[item.materi] = item.grade;
      else delete predikat[item.materi];
    }
    return { ...c, predikat };
  });
}

export const withoutUser = (list, userId) => list.filter((i) => i.userId !== userId);

// save(item) -> void (throws on error).
//  - online() false (default): error jaringan, hentikan; item ini & sisanya tetap di `remaining`.
//  - online() true: ditolak server untuk item ini; tandai `failed: <pesan>` lalu lanjutkan item lain.
export async function syncPredikatQueue(queue, save, { online = () => false } = {}) {
  const remaining = [];
  let synced = 0;
  for (let i = 0; i < queue.length; i++) {
    try {
      await save(queue[i]);
      synced++;
    } catch (e) {
      if (!online()) return { remaining: [...remaining, ...queue.slice(i)], synced };
      remaining.push({ ...queue[i], failed: e?.message || 'Gagal dikirim', conflict: e?.code === 'CONFLICT' });
    }
  }
  return { remaining, synced };
}

export function loadCache(key, fallback = null) {
  try { const v = ls()?.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
export function saveCache(key, value) {
  try { ls()?.setItem(key, JSON.stringify(value)); } catch { /* quota/blocked: cache is best-effort */ }
}
export const loadQueue = () => loadCache(KEYS[0], []);
export const saveQueue = (q) => saveCache(KEYS[0], q);
export function clearCaches() {
  try { [KEYS[1], KEYS[2]].forEach((k) => ls()?.removeItem(k)); } catch { /* ignore */ }
}
// User id of the session auth-js keeps in storage (kept even when an offline refresh fails).
export const storedAuthUserId = (storageKey) => loadCache(storageKey)?.user?.id ?? null;
