import { TEMPLATE } from './rubrik.js';

const DASAR_BELT = {
  id: 'putih',
  name: 'Strip Putih',
  color: '#F1F5F9',
  dotBorder: '#94A3B8',
  badge: 'Dasar',
  flow: 'Tingkat Awal',
  desc: 'Tingkatan awal bagi pesilat baru Pagar Nusa sebelum mengikuti UKT pertama.',
  materi: [
    { no: 'I', judul: 'Pengenalan Fisik Dasar', sub: ['Pemanasan', 'Kelenturan', 'Disiplin latihan rutin'] },
    { no: 'II', judul: 'Sikap & Kuda-kuda Awal', sub: ['Sikap pasang', 'Kuda-kuda dasar', 'Hormat perguruan'] },
    { no: 'III', judul: 'Adab & Prasetya', sub: ['Pengenalan Prasetya Pagar Nusa', 'Tata tertib latihan'] },
  ],
};

const LEVEL_META = [
  { id: 'kuning', dotBorder: '#CA8A04', desc: 'Kenaikan tingkat pertama: penguasaan teknik dasar 1 gerakan & pengenalan lambang.' },
  { id: 'merah', dotBorder: '#991B1B', desc: 'Kombinasi 2 gerakan, jurus Langkah 17, Salam NU, dan Jurus Tunggal.' },
  { id: 'biru', dotBorder: '#1E40AF', desc: 'Kombinasi 3 gerakan, sapuan, Jurus Wudlu, serta pengenalan senjata Golok.' },
  { id: 'cokelat', dotBorder: '#57331E', desc: 'Kombinasi 4 gerakan, guntingan & kempitan, Jurus Paket 1A/1B, serta Toya.' },
  { id: 'hitam', dotBorder: '#000000', desc: 'Tahap Pendadaran: penguasaan penuh teknik 4 gerakan, Jurus Beregu 1-5, dan Amaliyah Tahlil.' },
];

export const BELT_LEVELS = [
  DASAR_BELT,
  ...TEMPLATE.map((t, idx) => ({
    id: LEVEL_META[idx].id,
    name: t.ke,
    color: t.warnaKe,
    dotBorder: LEVEL_META[idx].dotBorder,
    badge: t.jenis,
    flow: `${t.dari.replace('Strip ', '')} → ${t.ke.replace('Strip ', '')}`,
    desc: LEVEL_META[idx].desc,
    materi: t.materi,
  })),
];

export function beltIndexFromText(text = '') {
  const s = String(text || '').toLowerCase();
  if (s.includes('hitam')) return 5;
  if (s.includes('cokelat') || s.includes('coklat')) return 4;
  if (s.includes('biru')) return 3;
  if (s.includes('merah')) return 2;
  if (s.includes('kuning')) return 1;
  if (s.includes('putih')) return 0;
  return 1; // default Sabuk Hijau Strip Kuning
}

export function parseBeltInfo(rawBelt = '') {
  const userBelt = rawBelt?.trim() || 'Sabuk Hijau • Strip Kuning';
  const [title, strip] = userBelt.includes('•')
    ? userBelt.split('•').map((s) => s.trim())
    : userBelt.includes('Strip')
    ? ['Sabuk Hijau', `Strip ${userBelt.split('Strip')[1]?.trim() || 'Kuning'}`]
    : [userBelt, 'Strip Kuning'];
  const idx = beltIndexFromText(userBelt);
  const level = BELT_LEVELS[idx] ?? BELT_LEVELS[1];
  return { title, strip, idx, color: level.color, dotBorder: level.dotBorder, level };
}
