import React, { useEffect, useRef, useState } from 'react';
import { TURNSTILE_SITE_KEY } from '../config';

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading;
const loadScript = () =>
  (loading ??= new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onload = () => resolve(window.turnstile);
    s.onerror = () => { loading = undefined; reject(new Error('turnstile')); };
    document.head.appendChild(s);
  }));

// Widget verifikasi manusia. `onToken(token|null)` dipanggil saat lulus / kedaluwarsa / gagal.
// Token sekali pakai: ganti prop `resetKey` untuk memuat widget baru setelah tiap percobaan.
export default function Turnstile({ onToken, resetKey = 0 }) {
  const box = useRef(null);
  const [failed, setFailed] = useState(null); // null = baik, selain itu kode galat dari Cloudflare
  const [attempt, setAttempt] = useState(0);
  const cb = useRef(onToken);
  cb.current = onToken;

  useEffect(() => {
    let id;
    let dead = false;
    loadScript()
      .then((ts) => {
        if (dead || !box.current) return;
        id = ts.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          retry: 'auto',
          'retry-interval': 3000,
          callback: (t) => { setFailed(null); cb.current(t); },
          'expired-callback': () => cb.current(null),
          'error-callback': (code) => { console.warn('Turnstile error', code); setFailed(String(code ?? 'tidak diketahui')); cb.current(null); },
        });
      })
      .catch(() => { setFailed('skrip-tidak-termuat'); cb.current(null); });
    return () => {
      dead = true;
      try { if (id !== undefined) window.turnstile?.remove(id); } catch { /* ignore */ }
    };
  }, [resetKey, attempt]);


  return (
    <>
      <div ref={box} className="flex justify-center min-h-[65px]" />
      {failed && (
        <div className="text-[11px] text-rose-600 text-center space-y-1">
          <p>Verifikasi bermasalah (kode: {failed}). Tunggu beberapa detik, widget mencoba lagi sendiri.</p>
          <button type="button" onClick={() => { setFailed(null); setAttempt((n) => n + 1); }} className="underline font-semibold">Coba lagi</button>
          <p className="text-slate-500">Masih gagal? Matikan pemblokir iklan/VPN, atau buka di Chrome.</p>
        </div>
      )}
    </>
  );
}
