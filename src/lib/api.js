import { compressImage, extOf } from './image.js';
import { supabase } from './supabase';
import { validatePassword } from './password';

const ok = ({ data, error }) => {
  if (error) throw error;
  return data;
};

// Errors whose Indonesian message is safe to show the user as-is.
export class UserError extends Error {}

// Login lewat Edge Function `login`, bukan langsung ke Supabase Auth: ini yang menerapkan
// kunci 5x-gagal/15-menit per akun secara aman (lihat komentar di fungsi itu). Mengembalikan
// 'locked' | 'unconfirmed' | 'bad_credentials' | 'network_error' saat gagal, atau true saat
// berhasil (sesi sudah ditaruh di klien lewat supabase.auth.setSession).
export async function signIn(email, password) {
  let res;
  try {
    res = await fetch(`${supabase.supabaseUrl}/functions/v1/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: supabase.supabaseKey },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return 'network_error';
  }
  if (res.status === 429) return 'locked';
  const body = await res.json().catch(() => ({}));
  if (body.error_code === 'captcha_failed') return 'captcha';
  if (!res.ok) return body.error_code === 'email_not_confirmed' ? 'unconfirmed' : 'bad_credentials';
  const { error } = await supabase.auth.setSession({ access_token: body.access_token, refresh_token: body.refresh_token });
  return error ? 'bad_credentials' : true;
}

export const NOT_ALLOWED = 'Tidak diizinkan atau data tidak ditemukan';
// RLS-blocked update/delete returns no error and 0 rows; surface that as an error.
const hit = async (query, keyColumn = 'id') => {
  if (!ok(await query.select(keyColumn)).length) throw new Error(NOT_ALLOWED);
};

// Copy only the keys present in `patch`, renamed via map {appKey: dbColumn}.
const toRow = (patch, map) =>
  Object.fromEntries(Object.entries(map).filter(([k]) => patch[k] !== undefined).map(([k, col]) => [col, patch[k]]));

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

export async function getProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('id,full_name,role,is_super,must_change_password,belt,branch,reg_number,pac,photo_url').eq('id', userId).single();
  if (error) throw error;
  return data;
}

// --- Daftar mandiri ---
// Self sign-up always creates an 'anggota' profile (DB trigger); the name travels as metadata.
export async function signUp(email, password, fullName, regCode) {
  const pwErr = validatePassword(password);
  if (pwErr) throw new UserError(pwErr);
  // Kode pendaftaran diperiksa trigger di database saat akun dibuat (tidak ada pemeriksaan publik terpisah).
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, reg_code: regCode } } });
  if (error) {
    if (/registered|exists/i.test(error.message)) throw new UserError('Email sudah terdaftar, silakan masuk');
    if (/password/i.test(error.message)) throw new UserError('Kata sandi terlalu lemah (minimal 8 karakter, wajib huruf, angka, dan simbol)');
    if (/captcha/i.test(error.message)) throw new UserError('CAPTCHA masih aktif di Supabase Auth. Matikan di Dashboard Supabase.');
    if (/Database error|KODE_PENDAFTARAN/i.test(error.message)) throw new UserError('Kode pendaftaran salah atau tidak aktif. Minta kode ke admin organisasi.');
    throw error;
  }
  return data;
}

// --- Kode pendaftaran (admin) ---
export const listRegCodes = async () =>
  ok(await supabase.from('registration_codes').select('code,pac,label,active,created_at').order('created_at', { ascending: false }).limit(200));
export const createRegCode = async ({ code, pac, label }) =>
  hit(supabase.from('registration_codes').insert({ code: code.trim().toUpperCase(), pac: pac?.trim() || null, label: label?.trim() || null }), 'code');
export const setRegCodeActive = async (code, active) =>
  hit(supabase.from('registration_codes').update({ active }).eq('code', code), 'code');
export const updateRegCode = async (code, { pac, label }) =>
  hit(supabase.from('registration_codes').update({ pac: pac?.trim() || null, label: label?.trim() || null }).eq('code', code), 'code');
export const deleteRegCode = async (code) => hit(supabase.from('registration_codes').delete().eq('code', code), 'code');

// --- Berita ---
const NEWS_MAP = { title: 'title', category: 'category', summary: 'summary', content: 'content', image: 'image_url', tags: 'tags', author: 'author_name' };

export async function listNews() {
  const rows = ok(
    await supabase
      .from('news')
      .select('id,title,category,summary,content,image:image_url,tags,author:author_name,created_at')
      .order('created_at', { ascending: false })
      .limit(100),
  );
  return rows.map(({ created_at, ...n }) => ({ ...n, date: fmtDate(created_at) }));
}
export const addNews = async (input) => ok(await supabase.from('news').insert(toRow(input, NEWS_MAP)));
export const deleteNews = async (id) => hit(supabase.from('news').delete().eq('id', id));

// --- Prestasi ---
const ACH_MAP = { athleteName: 'athlete_name', championship: 'championship', scope: 'scope', medal: 'medal', category: 'category', year: 'year', notes: 'notes', photo: 'photo_url' };

export async function listAchievements() {
  return ok(
    await supabase
      .from('achievements')
      .select('id,athleteName:athlete_name,championship,scope,medal,category,year,notes,photo:photo_url')
      .order('created_at', { ascending: false })
      .limit(100),
  );
}
export const addAchievement = async (input) =>
  ok(await supabase.from('achievements').insert(toRow({ year: String(new Date().getFullYear()), ...input }, ACH_MAP)));
export const deleteAchievement = async (id) => hit(supabase.from('achievements').delete().eq('id', id));

// --- Agenda + RSVP ---
const AGENDA_MAP = { title: 'title', date: 'date', time: 'time_text', location: 'location', speaker: 'speaker', description: 'description' };

export async function listAgendas() {
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id;
  const [agendas, rsvps, mine] = await Promise.all([
    supabase
      .from('agendas')
      .select('id,title,date,time:time_text,location,speaker,description')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(ok),
    supabase.from('agenda_rsvps_public').select('agenda_id,user_id,full_name,status').then(ok),
    uid ? supabase.from('agenda_rsvps').select('agenda_id,status,reason').eq('user_id', uid).then(ok) : [],
  ]);
  return agendas.map((a) => {
    const m = mine.find((r) => r.agenda_id === a.id);
    return {
      ...a,
      attendees: rsvps
        .filter((r) => r.agenda_id === a.id)
        .map((r) => ({ id: r.user_id, name: r.full_name, status: r.status })),
      myRsvp: m ? { status: m.status, reason: m.reason } : null,
    };
  });
}
export const addAgenda = async (input) => ok(await supabase.from('agendas').insert(toRow(input, AGENDA_MAP)));
export const deleteAgenda = async (id) => hit(supabase.from('agendas').delete().eq('id', id));
// fullName comes from the caller (currentUser.name); user_id defaults to auth.uid() in the DB.
export const upsertRsvp = async (agendaId, status, reason, fullName) =>
  ok(
    await supabase
      .from('agenda_rsvps')
      .upsert(
        { agenda_id: agendaId, status, reason: status === 'izin' ? reason || null : null, full_name: fullName },
        { onConflict: 'agenda_id,user_id' },
      ),
  );

// --- Statistik ---
const STATS_MAP = { activeMembers: 'active_members', medalsCount: 'medals_count', padepokanBranches: 'padepokan_branches', uktPassRate: 'ukt_pass_rate', masterCouncil: 'master_council' };

export async function getSiteStats() {
  return ok(
    await supabase
      .from('site_stats')
      .select('activeMembers:active_members,medalsCount:medals_count,padepokanBranches:padepokan_branches,uktPassRate:ukt_pass_rate,masterCouncil:master_council')
      .eq('id', 1)
      .single(),
  );
}
export const updateSiteStats = async (patch) => hit(supabase.from('site_stats').update(toRow(patch, STATS_MAP)).eq('id', 1));

// --- Konten situs (hero; rekening/QRIS dipakai Task 9) ---
const CONTENT_MAP = {
  bankName: 'bank_name', bankAccount: 'bank_account', bankHolder: 'bank_holder', qrisImageUrl: 'qris_image_url',
  secretariatName: 'secretariat_name', secretariatAddress: 'secretariat_address',
  secretariatPhone: 'secretariat_phone', secretariatEmail: 'secretariat_email',
};
const HERO_MAP = { badge: 'hero_badge', titleMain: 'hero_title_main', titleHighlight: 'hero_title_highlight', subtitle: 'hero_subtitle' };

export async function getSiteContent() {
  const r = ok(await supabase.from('site_content').select('hero_badge,hero_title_main,hero_title_highlight,hero_subtitle,bank_name,bank_account,bank_holder,qris_image_url,secretariat_name,secretariat_address,secretariat_phone,secretariat_email').eq('id', 1).single());
  return {
    heroData: { badge: r.hero_badge, titleMain: r.hero_title_main, titleHighlight: r.hero_title_highlight, subtitle: r.hero_subtitle },
    bankName: r.bank_name,
    bankAccount: r.bank_account,
    bankHolder: r.bank_holder,
    qrisImageUrl: r.qris_image_url,
    secretariatName: r.secretariat_name,
    secretariatAddress: r.secretariat_address,
    secretariatPhone: r.secretariat_phone,
    secretariatEmail: r.secretariat_email,
  };
}
export const updateSiteContent = async (patch) =>
  hit(
    supabase
      .from('site_content')
      .update({ ...toRow(patch, CONTENT_MAP), ...toRow(patch.heroData ?? {}, HERO_MAP) })
      .eq('id', 1),
  );

// --- Pilar ---
const PILLAR_MAP = { title: 'title', desc: 'desc', icon: 'icon' };

export const listPillars = async () => ok(await supabase.from('pillars').select('id,title,desc,icon').order('sort_order'));
export async function addPillar(input) {
  const last = ok(await supabase.from('pillars').select('sort_order').order('sort_order', { ascending: false }).limit(1));
  return ok(await supabase.from('pillars').insert({ ...toRow(input, PILLAR_MAP), sort_order: (last[0]?.sort_order ?? 0) + 1 }));
}
export const updatePillar = async (id, patch) => hit(supabase.from('pillars').update(toRow(patch, PILLAR_MAP)).eq('id', id));
export const deletePillar = async (id) => hit(supabase.from('pillars').delete().eq('id', id));

// --- Sejarah perjalanan (timeline) ---
const TIMELINE_MAP = { year: 'year', title: 'title', desc: 'desc', badge: 'badge' };
export const listTimeline = async () =>
  ok(await supabase.from('timeline_events').select('id,year,title,desc,badge').order('sort_order'));
export async function addTimelineEvent(input) {
  const last = ok(await supabase.from('timeline_events').select('sort_order').order('sort_order', { ascending: false }).limit(1));
  return ok(await supabase.from('timeline_events').insert({ ...toRow(input, TIMELINE_MAP), sort_order: (last[0]?.sort_order ?? 0) + 1 }));
}
export const updateTimelineEvent = async (id, patch) =>
  hit(supabase.from('timeline_events').update(toRow(patch, TIMELINE_MAP)).eq('id', id));
export const deleteTimelineEvent = async (id) => hit(supabase.from('timeline_events').delete().eq('id', id));

// --- Tempat latihan ---
const GROUND_MAP = {
  name: 'name', tier: 'tier', parentPR: 'parent_pr', address: 'address', trainerName: 'trainer_name', trainerBelt: 'trainer_belt',
  trainerPhone: 'trainer_phone', trainerPhoto: 'trainer_photo_url', schedule: 'schedule', facilities: 'facilities',
  activeStudents: 'active_students', badge: 'badge', description: 'description', rantingId: 'ranting_id',
};

export const listTrainingGrounds = async () =>
  ok(
    await supabase
      .from('training_grounds')
      .select('id,name,tier,parentPR:parent_pr,address,trainerName:trainer_name,trainerBelt:trainer_belt,trainerPhone:trainer_phone,trainerPhoto:trainer_photo_url,schedule,facilities,activeStudents:active_students,badge,description,rantingId:ranting_id')
      .order('created_at', { ascending: false }),
  );
export const addTrainingGround = async (input) => ok(await supabase.from('training_grounds').insert(toRow(input, GROUND_MAP)));
export const updateTrainingGround = async (id, patch) => hit(supabase.from('training_grounds').update(toRow(patch, GROUND_MAP)).eq('id', id));
export const deleteTrainingGround = async (id) => hit(supabase.from('training_grounds').delete().eq('id', id));

// PAC -> Ranting (tempat latihan = Anak Ranting menempel ke Ranting lewat rantingId).
export const listTrainingUnits = async () =>
  ok(await supabase.from('training_units').select('id,level,name,parentId:parent_id').order('name'));
export const addTrainingUnit = async ({ level, name, parentId }) =>
  ok(await supabase.from('training_units').insert({ level, name: name.trim(), parent_id: parentId ?? null }));
export const deleteTrainingUnit = async (id) => {
  const { data, error } = await supabase.from('training_units').delete().eq('id', id).select('id');
  if (error) throw error.code === '23503' ? new UserError('Tidak bisa dihapus: masih ada isinya') : error;
  if (!data.length) throw new Error(NOT_ALLOWED);
};

// --- Direktori Pengurus PAC/Ranting ---
const OFFICIAL_MAP = {
  level: 'level', pac: 'pac', branch: 'branch', fullName: 'full_name', position: 'position',
  photoUrl: 'photo_url', phone: 'phone', period: 'period', active: 'active',
};

// Publik hanya lihat yang aktif (dijaga juga oleh RLS); admin memakai listOfficialsAdmin untuk lihat semua.
export const listOfficials = async () =>
  ok(
    await supabase
      .from('officials')
      .select('id,level,pac,branch,fullName:full_name,position,photoUrl:photo_url,phone,period')
      .eq('active', true)
      .order('level')
      .order('sort_order'),
  );
export const listOfficialsAdmin = async () =>
  ok(
    await supabase
      .from('officials')
      .select('id,level,pac,branch,fullName:full_name,position,photoUrl:photo_url,phone,period,active')
      .order('level')
      .order('sort_order'),
  );
export async function addOfficial(input) {
  const last = ok(await supabase.from('officials').select('sort_order').order('sort_order', { ascending: false }).limit(1));
  return ok(await supabase.from('officials').insert({ ...toRow(input, OFFICIAL_MAP), sort_order: (last[0]?.sort_order ?? 0) + 1 }));
}
export const updateOfficial = async (id, patch) => hit(supabase.from('officials').update(toRow(patch, OFFICIAL_MAP)).eq('id', id));
export const deleteOfficial = async (id) => hit(supabase.from('officials').delete().eq('id', id));

// --- UKT ---
const POS_KEYS = ['pos1', 'pos2', 'pos3', 'pos4'];
const STRUCT_KEYS = ['pp', 'pw', 'pc', 'pac', 'pr', 'par'];
// Hanya kolom yang dipakai fromCandidateRow (bukan select('*')).
const CANDIDATE_COLS = [
  'id', 'reg_number', 'name', 'branch', 'current_belt', 'target_belt', 'photo_url', 'user_id', ...POS_KEYS,
  'sub_scores', 'final_score', 'examiner_notes', 'examiner_id', 'examiner_name', 'exam_date', 'predikat', 'updated_at',
  ...STRUCT_KEYS.map((k) => `struct_${k}`),
].join(',');
const DEFAULT_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80';

const fromCandidateRow = (r) => ({
  id: r.id,
  regNumber: r.reg_number,
  name: r.name,
  branch: r.branch ?? '',
  currentBelt: r.current_belt ?? '',
  targetBelt: r.target_belt ?? '',
  photo: r.photo_url || DEFAULT_PHOTO,
  userId: r.user_id,
  posScores: Object.fromEntries(POS_KEYS.map((k) => [k, { score: Number(r[k]), sub: r.sub_scores?.[k] ?? {} }])),
  finalScore: Number(r.final_score),
  examinerNotes: r.examiner_notes ?? '',
  examinerId: r.examiner_id ?? null,
  examinerName: r.examiner_name,
  dateExam: r.exam_date ? fmtDate(r.exam_date) : null,
  structure: Object.fromEntries(STRUCT_KEYS.map((k) => [k, r[`struct_${k}`] ?? ''])),
  predikat: r.predikat ?? {},
  updatedAt: r.updated_at,
});

// eventId given â†’ that UKT's participants (examiners/admins); none â†’ whatever RLS allows (a member's own rows).
export async function listCandidates(eventId, userId) {
  let q = supabase.from('ukt_candidates').select(CANDIDATE_COLS).order('name').limit(500);
  if (eventId) q = q.eq('event_id', eventId);
  if (userId) q = q.eq('user_id', userId);
  return ok(await q).map(fromCandidateRow);
}

// --- Acara UKT per PAC ---
const genCode = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid misreading
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => alphabet[b % alphabet.length]).join('');
};
export const listUktEvents = async () =>
  ok(await supabase.from('ukt_events').select('id,pac,name,exam_date,location,examiner_code').order('exam_date', { ascending: false }).limit(100)).map(
    (e) => ({ id: e.id, pac: e.pac, name: e.name, examDate: e.exam_date, location: e.location, examinerCode: e.examiner_code }),
  );
export const createUktEvent = async ({ name, examDate, location, pac }) =>
  ok(await supabase.from('ukt_events').insert({ name, exam_date: examDate, location, pac: pac || null, examiner_code: genCode() }).select('id').single());
// New code replaces the old one immediately; examiners who already joined keep access.
export async function regenerateEventCode(id) {
  const code = genCode();
  await hit(supabase.from('ukt_events').update({ examiner_code: code }).eq('id', id));
  return code;
}
export const deleteUktEvent = async (id) => hit(supabase.from('ukt_events').delete().eq('id', id));
export async function joinUktByCode(code) {
  const { data, error } = await supabase.rpc('join_ukt_by_code', { p_code: code });
  if (error) throw new UserError(error.message.includes('tidak valid') ? 'Kode penguji tidak valid atau UKT sudah berakhir' : error.message);
  return data;
}

// Predikat huruf satu materi (grade null = hapus). Atomik di database: penguji lain tidak tertimpa.
export async function setPredikat(candidateId, materi, grade, { checkConflict = false, expectedGrade = null } = {}) {
  const { error } = await supabase.rpc('set_predikat', {
    p_id: candidateId,
    p_materi: materi,
    p_grade: grade,
    p_expected_grade: expectedGrade ?? null,
    p_check_conflict: Boolean(checkConflict),
  });
  if (!error) return;
  if (error.message?.includes('TERKUNCI_PREDIKAT:')) {
    const err = new UserError(error.message.split('TERKUNCI_PREDIKAT:')[1].trim());
    err.code = 'CONFLICT';
    throw err;
  }
  if (error.message?.includes('KONFLIK_PREDIKAT:')) {
    const err = new UserError(error.message.split('KONFLIK_PREDIKAT:')[1].trim());
    err.code = 'CONFLICT';
    throw err;
  }
  if (error.message?.includes('diizinkan')) throw new UserError('Tidak diizinkan menilai peserta ini');
  throw error;
}

// Peserta model rubrik: tanpa nilai angka. Impor ulang hanya memperbarui data diri; predikat tidak disentuh.
export async function upsertParticipants(rows, eventId) {
  const payload = rows.map((r) => ({
    event_id: eventId, reg_number: r.regNumber, name: r.name, branch: r.branch,
    current_belt: r.currentBelt, target_belt: r.targetBelt,
  }));
  ok(await supabase.from('ukt_candidates').upsert(payload, { onConflict: 'event_id,reg_number' }));
  return payload.length;
}

export const deleteCandidate = async (id) => hit(supabase.from('ukt_candidates').delete().eq('id', id));

// --- Donasi ---
const CAMPAIGN_MAP = { title: 'title', category: 'category', targetAmount: 'target_amount', deadline: 'deadline', description: 'description' };
export const PROOF_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;

// Upload a news/achievement photo to the public bucket and return its public URL (staff only by RLS).
export async function uploadPublicImage(file, folder) {
  const ext = PROOF_TYPES[file?.type];
  if (!ext) throw new UserError('Foto harus berupa gambar JPG, PNG, atau WEBP');
  if (file.size > MAX_PROOF_BYTES) throw new UserError('Ukuran foto maksimal 5 MB');
  const small = await compressImage(file);
  const path = `${folder}/${crypto.randomUUID()}.${extOf(small)}`;
  // cacheControl 1 tahun: nama file unik per unggahan, jadi aman di-cache lama oleh browser dan CDN.
  const { error } = await supabase.storage.from('public-images').upload(path, small, { contentType: small.type, cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('public-images').getPublicUrl(path).data.publicUrl;
}
export const MIN_DONATION = 1000;
export const MAX_DONATION = 1_000_000_000_000;
export const AMOUNT_ERROR = 'Nominal donasi harus bilangan bulat antara Rp 1.000 dan Rp 1.000.000.000.000';

export async function listCampaigns() {
  const [camps, totals, recent] = await Promise.all([
    supabase.from('campaigns').select('id,title,category,target_amount,deadline,description').is('deleted_at', null).order('created_at', { ascending: false }).limit(100).then(ok),
    supabase.from('campaign_totals').select('campaign_id,collected_amount,donors_count').then(ok),
    supabase.from('public_donations').select('id,campaign_id,donor_name,amount,message,created_at').order('created_at', { ascending: false }).limit(100).then(ok),
  ]);
  return camps.map((c) => {
    const t = totals.find((x) => x.campaign_id === c.id);
    return {
      id: c.id,
      title: c.title,
      category: c.category,
      targetAmount: Number(c.target_amount),
      deadlineDate: c.deadline ?? '',
      deadline: c.deadline ? fmtDate(c.deadline) : '-',
      description: c.description,
      collectedAmount: Number(t?.collected_amount ?? 0),
      donorsCount: t?.donors_count ?? 0,
      recentDonations: recent
        .filter((d) => d.campaign_id === c.id)
        .slice(0, 5)
        .map((d) => ({ id: d.id, donorName: d.donor_name, amount: Number(d.amount), message: d.message, date: fmtDate(d.created_at) })),
    };
  });
}
export const addCampaign = async (input) => ok(await supabase.from('campaigns').insert(toRow(input, CAMPAIGN_MAP)));
export const updateCampaign = async (id, patch) => hit(supabase.from('campaigns').update(toRow(patch, CAMPAIGN_MAP)).eq('id', id));
// "Hapus" = sembunyikan program (soft delete): donasinya tetap tercatat dan tetap ada di Laporan Donasi.
export const deleteCampaign = async (id) => hit(supabase.from('campaigns').update({ deleted_at: new Date().toISOString() }).eq('id', id).is('deleted_at', null));

const fromDonationRow = (r) => ({
  id: r.id,
  refNumber: r.ref_number,
  campaignId: r.campaign_id,
  campaignTitle: r.campaigns?.title ?? '',
  donorName: r.donor_name,
  amount: Number(r.amount),
  message: r.message,
  paymentMethod: r.payment_method,
  status: r.status,
  proofPath: r.proof_path,
  timestamp: new Date(r.created_at).toLocaleString('id-ID'),
});
const DONATION_COLS = 'id,ref_number,campaign_id,donor_name,amount,message,payment_method,status,proof_path,created_at,campaigns(title)';

export async function submitDonation({ campaignId, amount, donorName, message, paymentMethod, proofFile }) {
  const n = Number(amount);
  if (!Number.isInteger(n) || n < MIN_DONATION || n > MAX_DONATION) throw new UserError(AMOUNT_ERROR);
  const ext = PROOF_TYPES[proofFile?.type];
  if (!ext) throw new UserError('Bukti transfer harus berupa foto JPEG, PNG, atau WebP');
  if (proofFile.size > MAX_PROOF_BYTES) throw new UserError('Ukuran bukti transfer maksimal 5 MB');
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id;
  if (!uid) throw new UserError('Silakan masuk terlebih dahulu');
  const small = await compressImage(proofFile);
  const path = `${uid}/${crypto.randomUUID()}.${extOf(small)}`;
  const up = await supabase.storage.from('donation-proofs').upload(path, small, { contentType: small.type });
  if (up.error) throw up.error;
  // status is never sent: the force_pending trigger sets it.
  const ins = await supabase
    .from('donations')
    .insert({ campaign_id: campaignId, amount: n, donor_name: donorName, message, payment_method: paymentMethod, proof_path: path })
    .select(DONATION_COLS)
    .single();
  if (ins.error) {
    const rm = await supabase.storage.from('donation-proofs').remove([path]);
    if (rm.error || !rm.data?.length) console.error('Gagal membersihkan bukti yatim', path, rm.error);
    throw ins.error;
  }
  return fromDonationRow(ins.data);
}

// Admin-only (RLS mengizinkan non-admin melihat baris agregat yang terbentuk dari donasinya
// sendiri, tapi tidak dipakai begitu di UI - fitur ini hanya ditampilkan ke admin).
export async function listDonationReport() {
  const rows = ok(await supabase.from('donation_report').select('*').order('period_month', { ascending: true }));
  return rows.map((r) => ({
    campaignId: r.campaign_id,
    campaignTitle: r.campaign_title,
    periodMonth: r.period_month,
    donorsCount: r.donors_count,
    totalAmount: Number(r.total_amount),
  }));
}

export async function listMyDonations() {
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id;
  if (!uid) return [];
  return ok(await supabase.from('donations').select(DONATION_COLS).eq('user_id', uid).order('created_at', { ascending: false }).limit(100)).map(fromDonationRow);
}

export async function listPendingDonations() {
  const rows = ok(await supabase.from('donations').select(DONATION_COLS).eq('status', 'pending').order('created_at').limit(100)).map(fromDonationRow);
  return Promise.all(
    rows.map(async (d) => {
      const { data } = await supabase.storage.from('donation-proofs').createSignedUrl(d.proofPath, 600);
      return { ...d, signedProofUrl: data?.signedUrl ?? null };
    }),
  );
}

export async function setDonationStatus(id, status) {
  const { data: sess } = await supabase.auth.getSession();
  return hit(
    supabase
      .from('donations')
      .update({ status, verified_by: sess.session?.user?.id, verified_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'pending'),
  );
}

// --- Kelola Akun (Edge Function manage-user, admin only) ---
async function manageUser(body) {
  const { data, error } = await supabase.functions.invoke('manage-user', { body });
  if (!error) return data;
  const msg = await error.context?.json?.().then((j) => j?.error, () => null);
  throw msg ? new UserError(msg) : error;
}
export const listUsers = async () => (await manageUser({ action: 'list' })).users;
export const createUser = (input) => manageUser({ action: 'create', ...input });
export const resetPassword = (userId, password, force = false) => manageUser({ action: 'reset_password', user_id: userId, password, force });
// Kirim tautan reset ke email. Jawaban sama untuk email terdaftar maupun tidak (GoTrue tidak membocorkan).
// Tautan mengarah ke situs web, tempat sandi baru dibuat.
export async function requestPasswordReset(email) {
  // Dari web: kembali ke alamat yang sedang dipakai. Dari APK (origin https://localhost): ke situs utama.
  const o = window.location.origin;
  const redirectTo = /^https:\/\/(?!localhost)/.test(o) ? o : 'https://trisula.pages.dev';
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (!error) return;
  if (/captcha/i.test(error.message)) throw new UserError('CAPTCHA masih aktif di Supabase Auth. Matikan di Dashboard Supabase.');
  if (error.status === 429 || /rate limit|too many|seconds/i.test(error.message)) {
    throw new UserError('Terlalu banyak permintaan. Tunggu beberapa menit, atau minta reset ke admin PAC Anda.');
  }
  // Galat lain (mis. 500 "Error sending recovery email" = pengaturan SMTP Supabase bermasalah): tampilkan sebabnya.
  throw new UserError(`Gagal mengirim email (${error.status ?? 'tanpa kode'}: ${error.message}). Bila berlanjut, minta reset ke admin PAC.`);
}
export const changeOwnPassword = async (password) => {
  const pwErr = validatePassword(password);
  if (pwErr) throw new UserError(pwErr);
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new UserError(/same|different/i.test(error.message) ? 'Sandi baru harus berbeda dari sandi sementara' : 'Gagal mengganti sandi: ' + error.message);
  ok(await supabase.rpc('clear_must_change_password'));
};
export const setUserActive = (userId, active) => manageUser({ action: 'set_active', user_id: userId, active });
export const deleteUser = (userId) => manageUser({ action: 'delete', user_id: userId });
export const updateUserProfile = (userId, patch) => manageUser({ action: 'update_profile', user_id: userId, ...patch });

// --- Kotak Saran & Kritik ---
const FEEDBACK_COLS = 'id,user_id,sender_name,sender_contact,is_anonymous,category,message,status,admin_note,created_at';
const fromFeedbackRow = (r) => ({
  id: r.id,
  userId: r.user_id,
  senderName: r.sender_name,
  senderContact: r.sender_contact,
  isAnonymous: Boolean(r.is_anonymous),
  category: r.category,
  message: r.message,
  status: r.status,
  adminNote: r.admin_note,
  createdAt: r.created_at,
});

export async function submitFeedback({ category = 'saran', message, senderName = '', senderContact = '', isAnonymous = false }) {
  const cleanMsg = String(message ?? '').trim();
  if (cleanMsg.length < 5) throw new UserError('Pesan saran/kritik minimal 5 karakter');
  if (cleanMsg.length > 2000) throw new UserError('Pesan maksimal 2000 karakter');
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id ?? null;
  const row = {
    user_id: uid,
    category,
    message: cleanMsg,
    is_anonymous: Boolean(isAnonymous),
    sender_name: isAnonymous ? 'Anonim' : (String(senderName ?? '').trim() || 'Anonim'),
    sender_contact: isAnonymous ? null : (String(senderContact ?? '').trim() || null),
    status: 'baru',
  };
  const { error } = await supabase.from('feedbacks').insert(row);
  if (error) throw new UserError('Gagal mengirim saran & kritik. Coba lagi.');
}

export async function listFeedbacks() {
  return ok(await supabase.from('feedbacks').select(FEEDBACK_COLS).order('created_at', { ascending: false }).limit(100)).map(fromFeedbackRow);
}

export async function updateFeedbackStatus(id, status, adminNote) {
  const patch = { status };
  if (adminNote !== undefined) patch.admin_note = adminNote;
  return hit(supabase.from('feedbacks').update(patch).eq('id', id));
}

export const deleteFeedback = (id) => hit(supabase.from('feedbacks').delete().eq('id', id));

// --- #2 Absensi Latihan Rutin (Rekap Per Bulan) ---
export async function listAttendanceMembers() {
  return ok(await supabase.rpc('list_pac_attendance_members')).map((p) => ({
    id: p.id,
    name: p.full_name || 'Tanpa Nama',
    belt: p.belt || 'Sabuk Hijau',
    regNumber: p.reg_number || '',
    pac: p.pac || '',
    role: p.role || 'anggota',
  }));
}

export async function listAttendanceByMonth(groundId, yearMonth) {
  const [y, m] = yearMonth.split('-').map(Number);
  const start = `${yearMonth}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const end = `${yearMonth}-${String(lastDay).padStart(2, '0')}`;
  let q = supabase
    .from('training_attendance')
    .select('id,ground_id,session_date,member_id,status,updated_at')
    .gte('session_date', start)
    .lte('session_date', end)
    .order('session_date', { ascending: false });
  if (groundId) q = q.eq('ground_id', groundId);
  return ok(await q);
}

export async function saveAttendanceSession(groundId, sessionDate, entries) {
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id ?? null;
  const rows = entries.map((e) => ({
    ground_id: groundId,
    session_date: sessionDate,
    member_id: e.memberId,
    status: e.status,
    recorded_by: uid,
    updated_at: new Date().toISOString(),
  }));
  if (!rows.length) throw new UserError('Pilih status kehadiran minimal 1 pesilat');
  const { error } = await supabase
    .from('training_attendance')
    .upsert(rows, { onConflict: 'ground_id,session_date,member_id' });
  if (error) throw new UserError('Gagal menyimpan absensi: ' + error.message);
}

export async function syncGroundActiveStudents(groundId, activeStudents) {
  const n = Number(activeStudents);
  if (!Number.isFinite(n) || n < 0 || n > 5000) throw new UserError('Jumlah siswa harus angka 0–5000');
  const { error } = await supabase.rpc('sync_ground_active_students', {
    p_ground_id: groundId,
    p_active_students: Math.round(n),
  });
  if (error) throw new UserError(error.message || 'Gagal memperbarui jumlah siswa tempat latihan');
}

// --- #4 Log Aktivitas Admin (Audit Trail â€” Super Admin) ---
export async function listAuditLogs(category = 'all') {
  let q = supabase
    .from('admin_audit_logs')
    .select('id,actor_name,actor_role,category,action,summary,detail,created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (category && category !== 'all') q = q.eq('category', category);
  return ok(await q);
}

// --- #5 Notifikasi Pengurus (Realtime Web & APK) ---
export async function listNotifications() {
  return ok(
    await supabase
      .from('notifications')
      .select('id,title,body,target_pac,target_role,author_name,created_at')
      .order('created_at', { ascending: false })
      .limit(50),
  );
}

export async function sendNotification({ title, body, targetPac = null, targetRole = null, authorName = 'Pengurus' }) {
  const t = String(title ?? '').trim();
  const b = String(body ?? '').trim();
  if (t.length < 3) throw new UserError('Judul notifikasi minimal 3 karakter');
  if (b.length < 5) throw new UserError('Isi pesan minimal 5 karakter');
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id ?? null;
  const { error } = await supabase.from('notifications').insert({
    title: t,
    body: b,
    target_pac: targetPac || null,
    target_role: targetRole || null,
    created_by: uid,
    author_name: authorName,
  });
  if (error) throw new UserError('Gagal mengirim notifikasi: ' + error.message);
}

export const deleteNotification = (id) => hit(supabase.from('notifications').delete().eq('id', id));



// --- Daftar Siswa & Absensi per Tempat Latihan ---
export async function listTrainingStudents(groundId) {
  if (!groundId) return [];
  return ok(
    await supabase
      .from('training_students')
      .select('id,ground_id,name,belt,notes,created_at')
      .eq('ground_id', groundId)
      .order('name', { ascending: true })
      .limit(500),
  );
}

export async function addTrainingStudent(groundId, { name, belt = 'Sabuk Hijau Strip Putih', notes = '' }) {
  const cleanName = String(name ?? '').trim();
  if (cleanName.length < 2) throw new UserError('Nama siswa minimal 2 karakter');
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id ?? null;
  const { data, error } = await supabase
    .from('training_students')
    .insert({
      ground_id: groundId,
      name: cleanName,
      belt: String(belt || 'Sabuk Hijau Strip Putih').trim(),
      notes: String(notes ?? '').trim() || null,
      created_by: uid,
    })
    .select('id,ground_id,name,belt,notes,created_at')
    .single();
  if (error) throw new UserError('Gagal menambah siswa: ' + error.message);
  return data;
}

export async function deleteTrainingStudent(studentId) {
  const { error } = await supabase.from('training_students').delete().eq('id', studentId);
  if (error) throw new UserError('Gagal menghapus siswa: ' + error.message);
}

export async function listStudentAttendanceByMonth(groundId, yearMonth) {
  if (!groundId) return [];
  const [y, m] = yearMonth.split('-').map(Number);
    const start = `${yearMonth}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const end = `${yearMonth}-${String(lastDay).padStart(2, '0')}`;
  return ok(
    await supabase
      .from('training_student_attendance')
      .select('id,ground_id,session_date,student_id,status,updated_at')
      .eq('ground_id', groundId)
      .gte('session_date', start)
      .lte('session_date', end)
      .order('session_date', { ascending: false }),
  );
}

export async function listStudentAttendanceByYear(groundId, year) {
  if (!groundId) return [];
  const y = Number(year) || new Date().getFullYear();
  return ok(
    await supabase
      .from('training_student_attendance')
      .select('id,ground_id,session_date,student_id,status,updated_at')
      .eq('ground_id', groundId)
      .gte('session_date', `${y}-01-01`)
      .lte('session_date', `${y}-12-31`)
      .order('session_date', { ascending: true }),
  );
}

export async function saveStudentAttendanceSession(groundId, sessionDate, entries) {
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user?.id ?? null;
  const rows = entries.map((e) => ({
    ground_id: groundId,
    session_date: sessionDate,
    student_id: e.studentId,
    status: e.status,
    recorded_by: uid,
    updated_at: new Date().toISOString(),
  }));
  if (!rows.length) throw new UserError('Pilih status kehadiran minimal 1 siswa');
  const { error } = await supabase
    .from('training_student_attendance')
    .upsert(rows, { onConflict: 'ground_id,session_date,student_id' });
  if (error) throw new UserError('Gagal menyimpan absensi: ' + error.message);
}

