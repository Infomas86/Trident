import test from 'node:test';
import assert from 'node:assert/strict';
import { enqueuePredikat, overlayPredikat, withoutUser, syncPredikatQueue } from '../src/lib/offline.js';

test('enqueuePredikat: ganti item untuk (user, candidate, materi) yang sama, materi/user lain utuh', () => {
  let q = enqueuePredikat([], { userId: 'u1', candidateId: 'c1', materi: 'I', grade: 'B', savedAt: 't1', failed: 'lama' });
  q = enqueuePredikat(q, { userId: 'u1', candidateId: 'c1', materi: 'II', grade: 'A', savedAt: 't2' });
  q = enqueuePredikat(q, { userId: 'u2', candidateId: 'c1', materi: 'I', grade: 'C', savedAt: 't3' });
  q = enqueuePredikat(q, { userId: 'u1', candidateId: 'c1', materi: 'I', grade: 'A', savedAt: 't4' });

  assert.equal(q.length, 3);
  const updated = q.find((i) => i.userId === 'u1' && i.candidateId === 'c1' && i.materi === 'I');
  assert.equal(updated.grade, 'A');
  assert.equal(updated.savedAt, 't4');
  assert.equal('failed' in updated, false);
});

test('overlayPredikat: timpa predikat dengan antrean saya termasuk hapus (null) tanpa mutasi sumber', () => {
  const cands = [
    { id: 'c1', predikat: { I: 'C', II: 'B' } },
    { id: 'c2', predikat: { I: 'A' } },
  ];
  const out = overlayPredikat(cands, [
    { candidateId: 'c1', materi: 'I', grade: 'A' },
    { candidateId: 'c1', materi: 'II', grade: null },
  ]);

  assert.deepEqual(out[0].predikat, { I: 'A' });
  assert.deepEqual(cands[0].predikat, { I: 'C', II: 'B' });
  assert.equal(out[1], cands[1]);
});

test('withoutUser membuang hanya item satu pengguna', () => {
  assert.deepEqual(withoutUser([{ userId: 'a' }, { userId: 'b' }], 'a'), [{ userId: 'b' }]);
});

test('syncPredikatQueue: terkirim dihapus, error jaringan berhenti dan simpan sisanya', async () => {
  const q = [
    { candidateId: 'a', materi: 'I', grade: 'A' },
    { candidateId: 'b', materi: 'II', grade: 'B' },
    { candidateId: 'c', materi: 'III', grade: 'C' },
  ];
  const r = await syncPredikatQueue(q, async (i) => {
    if (i.candidateId === 'b') throw new Error('offline');
  });
  assert.equal(r.synced, 1);
  assert.deepEqual(r.remaining.map((i) => i.candidateId), ['b', 'c']);
});

test('syncPredikatQueue online: error per item ditandai failed, sisanya tetap dikirim', async () => {
  const q = [
    { candidateId: 'a', materi: 'I', grade: 'A' },
    { candidateId: 'b', materi: 'II', grade: 'B' },
    { candidateId: 'c', materi: 'III', grade: 'C' },
  ];
  const r = await syncPredikatQueue(
    q,
    async (i) => {
      if (i.candidateId === 'b') throw new Error('ditolak');
    },
    { online: () => true },
  );
  assert.equal(r.synced, 2);
  assert.deepEqual(r.remaining.map((i) => [i.candidateId, i.failed]), [['b', 'ditolak']]);
});

test('enqueuePredikat menjaga baseGrade awal saat materi diubah berulang kali offline', () => {
  let q = enqueuePredikat([], { userId: 'u1', candidateId: 'c1', materi: 'I', grade: 'B', baseGrade: null, savedAt: 't1' });
  q = enqueuePredikat(q, { userId: 'u1', candidateId: 'c1', materi: 'I', grade: 'A', baseGrade: 'B', savedAt: 't2' });
  assert.equal(q.length, 1);
  assert.equal(q[0].grade, 'A');
  assert.equal(q[0].baseGrade, null);
});

test('overlayPredikat melewati item yang gagal/bentrok agar nilai asli server tampil', () => {
  const cands = [{ id: 'c1', predikat: { I: 'C', II: 'B' } }];
  const out = overlayPredikat(cands, [
    { candidateId: 'c1', materi: 'I', grade: 'A', failed: 'Sudah dinilai oleh zio', conflict: true },
    { candidateId: 'c1', materi: 'II', grade: 'A' },
  ]);
  assert.deepEqual(out[0].predikat, { I: 'C', II: 'A' });
});

test('syncPredikatQueue menandai conflict: true saat error ber-kode CONFLICT', async () => {
  const q = [
    { candidateId: 'a', materi: 'I', grade: 'A' },
    { candidateId: 'b', materi: 'II', grade: 'B' },
  ];
  const r = await syncPredikatQueue(
    q,
    async (i) => {
      if (i.candidateId === 'a') {
        const err = new Error('Materi I sudah dinilai "C" oleh zio');
        err.code = 'CONFLICT';
        throw err;
      }
    },
    { online: () => true },
  );
  assert.equal(r.synced, 1);
  assert.deepEqual(r.remaining, [{ candidateId: 'a', materi: 'I', grade: 'A', failed: 'Materi I sudah dinilai "C" oleh zio', conflict: true }]);
});
