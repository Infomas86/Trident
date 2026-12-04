import { createClient } from 'npm:@supabase/supabase-js@2';

// Login dilewatkan fungsi ini (bukan langsung dari browser ke Supabase Auth) agar penguncian
// akun setelah beberapa kali gagal bisa diterapkan dengan aman: fungsi inilah yang memanggil
// Supabase dan melihat sendiri apakah percobaannya benar-benar gagal, sehingga tak seorang pun
// bisa "melaporkan kegagalan" palsu untuk mengunci akun orang lain tanpa pernah mencoba
// passwordnya (lihat catatan di migrasi login_guard_table).
// Domain situs live ditulis langsung di sini (bukan hanya ALLOWED_ORIGINS) karena secret itu
// ternyata belum pernah di-set - akibatnya login dari situs asli ditolak CORS browser dan
// tampak seperti "gagal masuk" padahal akun & password benar.
const ORIGINS = ['capacitor://localhost', 'https://localhost', 'http://localhost:5173', 'http://127.0.0.1:5173',
  'https://trisula.pages.dev', 'https://trident-academy.pages.dev', 'https://pagarnusa-batam.pages.dev',
  ...(Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean)];

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const db = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false, autoRefreshToken: false } });

const MAX_FAILS = 5;
const LOCKED_MSG = 'Terlalu banyak percobaan gagal untuk akun ini. Coba lagi dalam 15 menit.';

class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
    ...(origin && ORIGINS.includes(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
  };
}

// Hitung kegagalan beruntun terbaru dalam 15 menit (berhenti begitu menemui login yang sukses).
async function recentFails(email: string): Promise<number> {
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data, error } = await db
    .from('login_guard')
    .select('success')
    .eq('email', email)
    .gte('attempted_at', since)
    .order('attempted_at', { ascending: false })
    .limit(MAX_FAILS);
  if (error) throw new Error(error.message);
  let fails = 0;
  for (const row of data ?? []) {
    if (row.success) break;
    fails++;
  }
  return fails;
}

const record = (email: string, success: boolean) => db.from('login_guard').insert({ email, success });

async function handle(req: Request) {
  const b = await req.json().catch(() => { throw new HttpError(400, 'JSON tidak valid'); });
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const password = typeof b.password === 'string' ? b.password : '';
  const captchaToken = typeof b.captchaToken === 'string' ? b.captchaToken : undefined;
  if (!email || !password) throw new HttpError(400, 'email dan password wajib diisi');

  if ((await recentFails(email)) >= MAX_FAILS) throw new HttpError(429, LOCKED_MSG);

  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: ANON_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ email, password, gotrue_meta_security: { captcha_token: captchaToken } }),
  });
  let body = await r.text();
  const code = (JSON.parse(body || '{}') as { error_code?: string }).error_code;
  // Kegagalan captcha bukan percobaan sandi: jangan dihitung (kalau dihitung, siapa pun bisa
  // mengunci akun orang lain tanpa captcha) dan jangan bocorkan status akun ke permintaan tanpa captcha.
  if (r.ok || code === 'invalid_credentials') await record(email, r.ok);

  // GoTrue sengaja membalas "invalid_credentials" yang sama untuk password salah MAUPUN email
  // belum dikonfirmasi (menghindari kebocoran status akun). Di sini kita beda-kan supaya pesan di
  // aplikasi tepat ("cek email" vs "password salah"); hanya untuk percobaan yang lolos captcha.
  if (code === 'invalid_credentials') {
    const { data: confirmed } = await db.rpc('is_email_confirmed', { p_email: email });
    if (confirmed === false) {
      body = JSON.stringify({ error_code: 'email_not_confirmed', msg: 'Email belum dikonfirmasi. Cek email Anda dan klik link konfirmasi.' });
    }
  }
  return new Response(body, { status: r.status, headers: { 'content-type': 'application/json' } });
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin');
  const cors = corsHeaders(origin);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  try {
    const res = await handle(req);
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    return res;
  } catch (e) {
    if (e instanceof HttpError) {
      return new Response(JSON.stringify({ error: e.message }), { status: e.status, headers: { 'content-type': 'application/json', ...cors } });
    }
    console.error(e);
    return new Response(JSON.stringify({ error: 'kesalahan server' }), { status: 500, headers: { 'content-type': 'application/json', ...cors } });
  }
});
