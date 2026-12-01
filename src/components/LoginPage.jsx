import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Turnstile from './Turnstile';
import { X, Lock, Eye, EyeOff, UserPlus } from 'lucide-react';
import logoPagarNusa from '../assets/logo-pagarnusa.png';

const inputCls =
  'w-full px-4 py-3 rounded-lg bg-white border border-slate-300 text-slate-900 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 outline-none';

function PasswordInput({ value, onChange, autoComplete, minLength }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="••••••••"
        autoComplete={autoComplete}
        minLength={minLength}
        className={`${inputCls} pr-11`}
        required
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-500 hover:text-teal-700"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

const Label = ({ children }) => <label className="text-sm text-slate-700 font-semibold block mb-1.5">{children}</label>;

export default function LoginPage() {
  const { isLoginModalOpen, setIsLoginModalOpen, signIn, signUp } = useApp();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [regCode, setRegCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [captcha, setCaptcha] = useState(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [showForgot, setShowForgot] = useState(false);

  if (!isLoginModalOpen) return null;

  const run = async (fn) => {
    setSubmitting(true);
    try {
      if (await fn()) setPassword('');
    } finally {
      setCaptcha(null);
      setCaptchaKey((k) => k + 1); // token sekali pakai
      setSubmitting(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    run(() => signIn(email.trim(), password, captcha));
  };

  const handleRegister = (e) => {
    e.preventDefault();
    run(() =>
      signUp({ fullName: fullName.trim(), email: email.trim(), regCode: regCode.trim(), password, captchaToken: captcha }),
    );
  };

  const isLogin = mode === 'login';
  const submitCls =
    'w-full py-3 rounded-lg bg-teal-700 hover:bg-teal-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors';
  const switchMode = (key) => { setMode(key); setShowForgot(false); };

  return (
    <div data-lenis-prevent className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-fadeIn overflow-y-auto">
      <div className="w-full max-w-4xl my-auto rounded-3xl overflow-hidden shadow-2xl bg-white flex flex-col md:flex-row relative">
        <button
          onClick={() => setIsLoginModalOpen(false)}
          aria-label="Tutup"
          className="absolute top-3 right-3 p-2 rounded-xl bg-white/20 md:bg-slate-100 text-white md:text-slate-500 hover:bg-white/30 md:hover:bg-slate-200 transition-colors z-30"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Panel merek: di HP mengecil jadi kepala di atas formulir */}
        <aside className="md:w-5/12 relative overflow-hidden bg-gradient-to-br from-teal-950 via-teal-800 to-teal-900 text-white p-6 pr-14 md:p-10 flex flex-col gap-3 md:gap-0 md:justify-between md:min-h-[520px]">
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-teal-400/10" />
          <div className="absolute -bottom-24 -left-10 w-72 h-72 rounded-full bg-amber-400/10" />
          <div className="relative flex items-center gap-3">
            <span className="bg-white rounded-xl p-1 shadow-md"><img src={logoPagarNusa} alt="" className="w-9 h-9 md:w-12 md:h-12 object-contain" /></span>
            <div>
              <p className="font-['Cinzel'] font-extrabold text-lg md:text-xl leading-none">PAGAR NUSA</p>
              <p className="text-xs text-teal-100/80 mt-1">Kota Batam</p>
            </div>
          </div>
          <div className="relative">
            <h3 className="text-xl md:text-4xl font-extrabold leading-tight">{isLogin ? 'Selamat datang kembali' : 'Gabung bersama kami'}</h3>
            <p className="text-xs md:text-sm text-teal-100/85 mt-1 md:mt-3 max-w-xs">
              {isLogin ? 'Masuk untuk membuka Donasi dan Ujian Kenaikan Tingkat.' : 'Daftar sebagai anggota organisasi dengan kode dari admin PAC.'}
            </p>
          </div>
          <p className="relative hidden md:block text-xs text-teal-100/60">Pagar Nusa Kota Batam © 2026</p>
        </aside>

        {/* Formulir */}
        <section className="md:w-7/12 p-6 md:p-10 flex flex-col justify-center">
          <h4 className="text-2xl font-extrabold text-slate-900">{isLogin ? 'Masuk' : 'Daftar'}</h4>
          <p className="text-sm text-slate-500 mt-1 mb-5">{isLogin ? 'Pakai email Anda ya.' : 'Isi data di bawah. Kode pendaftaran dari admin PAC Anda.'}</p>

          {isLogin ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label>Email</Label>
                <input type="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" autoComplete="username" className={inputCls} required />
              </div>
              <div>
                <Label>Kata Sandi</Label>
                <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
                <div className="text-right mt-1.5">
                  <button type="button" onClick={() => setShowForgot((v) => !v)} className="text-xs text-teal-700 hover:underline">Lupa kata sandi?</button>
                </div>
                {showForgot && (
                  <p className="mt-2 text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    Hubungi admin PAC Anda untuk reset. Anda akan diberi sandi sementara, lalu diminta membuat sandi baru saat masuk.
                  </p>
                )}
              </div>
              <Turnstile key={mode} resetKey={captchaKey} onToken={setCaptcha} />
              <button type="submit" disabled={submitting || !captcha} className={submitCls}>
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Memproses...' : 'Masuk'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <Label>Nama Lengkap</Label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nama sesuai KTA" autoComplete="name" className={inputCls} required />
              </div>
              <div>
                <Label>Email</Label>
                <input type="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" autoComplete="email" className={inputCls} required />
              </div>
              <div>
                <Label>Kode Pendaftaran</Label>
                <input type="text" autoCapitalize="characters" value={regCode} onChange={(e) => setRegCode(e.target.value.toUpperCase())} placeholder="Kode dari admin organisasi" className={`${inputCls} font-mono tracking-widest`} required />
                <p className="text-xs text-slate-500 mt-1">Belum punya kode? Minta ke admin PAC Anda.</p>
              </div>
              <div>
                <Label>Kata Sandi (minimal 8 karakter)</Label>
                <PasswordInput value={password} onChange={setPassword} autoComplete="new-password" minLength={8} />
              </div>
              <Turnstile key={mode} resetKey={captchaKey} onToken={setCaptcha} />
              <button type="submit" disabled={submitting || !captcha} className={submitCls}>
                <UserPlus className="w-4 h-4" />
                <span>{submitting ? 'Memproses...' : 'Daftar'}</span>
              </button>
            </form>
          )}

          <p className="text-sm text-slate-500 text-center mt-5">
            {isLogin ? 'Belum punya akun? ' : 'Sudah punya akun? '}
            <button type="button" onClick={() => switchMode(isLogin ? 'register' : 'login')} className="font-bold text-teal-700 hover:underline">
              {isLogin ? 'Daftar' : 'Masuk'}
            </button>
          </p>
        </section>
      </div>
    </div>
  );
}
