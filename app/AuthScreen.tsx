'use client';

import React, { useRef, useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, Laptop, Lock, ShieldCheck, Sparkles, User } from 'lucide-react';

export interface AuthUser {
  name: string;
  email: string;
  role: string;
  storageMode: 'cloud' | 'local';
  loggedInAt: string;
}

interface Props {
  onSuccess: (user: AuthUser, passcode?: string) => void;
  defaultPasscode?: string;
}

type StoredAccount = { name: string; email: string; password: string; role: string };

const USERS_KEY = 'sos_users';
const SESSION_KEY = 'sos_session';

/* Kotak isometrik untuk gedung di dalam bola */
function Box({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const b = w / 2;
  return (
    <g>
      <polygon points={`${x},${y - h - b} ${x + w},${y - h} ${x},${y - h + b} ${x - w},${y - h}`} fill="#bfeaff" fillOpacity=".9" />
      <polygon points={`${x - w},${y - h} ${x},${y - h + b} ${x},${y + b} ${x - w},${y}`} fill="#5aa9e6" fillOpacity=".75" />
      <polygon points={`${x},${y - h + b} ${x + w},${y - h} ${x + w},${y} ${x},${y + b}`} fill="#7c6cf0" fillOpacity=".7" />
    </g>
  );
}

function CapLogo() {
  return (
    <svg viewBox="0 0 120 90" width="112" height="84" aria-hidden="true">
      <defs>
        <linearGradient id="capG" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#5ef0ff" />
          <stop offset="1" stopColor="#8b7bff" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#capG)" strokeWidth="1.6" strokeLinejoin="round">
        <polygon points="60,8 112,34 60,60 8,34" fill="#5ef0ff" fillOpacity=".12" />
        <path d="M30 46v18c0 8 60 8 60 0V46" />
        <path d="M60 8 30 46M60 8l30 38M8 34l22 12M112 34 90 46M60 60 30 46M60 60l30-14" strokeOpacity=".6" />
        <path d="M100 38v26" />
        <circle cx="100" cy="68" r="3" fill="#8b7bff" />
      </g>
    </svg>
  );
}

export default function AuthScreen({ onSuccess, defaultPasscode = '' }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [storageMode, setStorageMode] = useState<'cloud' | 'local'>('cloud');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState(defaultPasscode);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const getUsers = (): StoredAccount[] => {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password.trim()) return setError('NIM / Email dan password wajib diisi.');

    setLoading(true);
    try {
      const users = getUsers();
      const activePasscode = storageMode === 'cloud' ? passcode.trim() : '';

      const finish = (acc: StoredAccount) => {
        const session: AuthUser = { name: acc.name, email: acc.email, role: acc.role, storageMode, loggedInAt: new Date().toISOString() };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        if (activePasscode) localStorage.setItem('sos_pass', activePasscode);
        onSuccess(session, activePasscode || undefined);
      };

      if (mode === 'register') {
        if (!name.trim()) return setError('Nama lengkap wajib diisi.');
        if (password.length < 6) return setError('Password minimal 6 karakter.');
        if (users.some((u) => u.email === cleanEmail)) return setError('Akun sudah terdaftar. Silakan masuk.');
        const acc: StoredAccount = { name: name.trim(), email: cleanEmail, password, role: 'Mahasiswa' };
        localStorage.setItem(USERS_KEY, JSON.stringify([...users, acc]));
        return finish(acc);
      }

      if (!users.length) {
        const first: StoredAccount = { name: cleanEmail.split('@')[0] || 'Mahasiswa', email: cleanEmail, password, role: 'Mahasiswa' };
        localStorage.setItem(USERS_KEY, JSON.stringify([first]));
        return finish(first);
      }

      const found = users.find((u) => u.email === cleanEmail);
      if (!found || found.password !== password) return setError('NIM / Email atau password tidak sesuai.');
      finish(found);
    } finally {
      setLoading(false);
    }
  };

  const isLogin = mode === 'login';

  /* Efek parallax: bola bergeser halus mengikuti kursor */
  const stageRef = useRef<HTMLDivElement>(null);
  const onStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--px', `${((e.clientX - r.left) / r.width - 0.5) * 16}px`);
    el.style.setProperty('--py', `${((e.clientY - r.top) / r.height - 0.5) * 12}px`);
  };
  const onStageLeave = () => {
    stageRef.current?.style.setProperty('--px', '0px');
    stageRef.current?.style.setProperty('--py', '0px');
  };

  return (
    <div className="sos-auth-shell">
      <div className="sos-auth-grid">
        {/* KIRI: kartu login */}
        <section className="sos-auth-frame">
          <div className="sos-auth-card">
            <div className="sos-auth-brand">
              <CapLogo />
              <h1>STUDENT OS</h1>
              <small>ACADEMIC OPERATING SYSTEM • V2.0</small>
            </div>

            <div className="sos-auth-welcome">
              <h2>{isLogin ? 'Selamat Datang Kembali' : 'Buat Akun Mahasiswa'}</h2>
              <p>
                {isLogin
                  ? 'Akses pusat kendali akademik, jadwal, AI, dan tugas Anda.'
                  : 'Mulai kelola jadwal kuliah, tugas, dan catatan dalam satu ruang kerja.'}
              </p>
            </div>

            <div className="sos-auth-mode-toggle" role="group" aria-label="Mode penyimpanan">
              <button type="button" className={storageMode === 'cloud' ? 'active' : ''} onClick={() => setStorageMode('cloud')}>
                <Sparkles size={15} /> Mode Netlify Cloud
              </button>
              <button type="button" className={storageMode === 'local' ? 'active' : ''} onClick={() => setStorageMode('local')}>
                <Laptop size={15} /> Mode Lokal
              </button>
            </div>

            <form onSubmit={handleSubmit} className="sos-auth-form" noValidate>
              {!isLogin && (
                <div className="sos-field">
                  <label htmlFor="sos-name">NAMA LENGKAP</label>
                  <div className="sos-input-wrap">
                    <User size={16} />
                    <input id="sos-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama sesuai KTM" autoComplete="name" />
                  </div>
                </div>
              )}

              <div className="sos-field">
                <label htmlFor="sos-email">NIM / EMAIL</label>
                <div className="sos-input-wrap">
                  <User size={16} />
                  <input id="sos-email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nim@mahasiswa.ac.id" autoComplete="username" />
                </div>
              </div>

              <div className="sos-field">
                <label htmlFor="sos-pass">PASSWORD</label>
                <div className="sos-input-wrap">
                  <Lock size={16} />
                  <input
                    id="sos-pass"
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                  />
                  <button type="button" className="sos-eye-btn" onClick={() => setShowPass((v) => !v)}>
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    <span>{showPass ? 'Sembunyi' : 'Lihat'}</span>
                  </button>
                </div>
              </div>

              {storageMode === 'cloud' && (
                <div className="sos-field">
                  <label htmlFor="sos-code">KODE AKSES CLOUD (OPSIONAL)</label>
                  <div className="sos-input-wrap">
                    <KeyRound size={16} />
                    <input id="sos-code" type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} placeholder="Masukkan APP_PASSCODE" />
                  </div>
                </div>
              )}

              <div className="sos-auth-links">
                <button type="button" onClick={() => setError('Reset password lokal: hapus akun lama di pengaturan browser atau daftar akun baru.')}>
                  Lupa Password?
                </button>
                <button type="button" onClick={() => { setMode(isLogin ? 'register' : 'login'); setError(''); }}>
                  {isLogin ? 'Daftar Akun Baru' : 'Sudah punya akun? Masuk'}
                </button>
              </div>

              {error && <div className="sos-auth-error" role="alert">{error}</div>}

              <button type="submit" className="sos-auth-submit" disabled={loading}>
                {loading ? 'MEMPROSES...' : isLogin ? 'MASUK KE DASHBOARD' : 'DAFTAR & MASUK'}
                <ArrowRight size={16} />
              </button>
            </form>

            <div className="sos-auth-badge">
              <ShieldCheck size={13} />
              <span>{storageMode === 'cloud' ? 'Terenkripsi & Sinkronisasi Real-time Netlify Blobs' : 'Data tersimpan di browser perangkat ini'}</span>
            </div>
          </div>
        </section>

        {/* KANAN: showcase */}
        <aside className="sos-auth-showcase">
          <div className="sos-hero-copy">
            <h2>Kuasai Semestermu dengan AI &amp; Data.</h2>
            <p>Atur kuliah, deadline, catatan digital, dan peta konsep dalam satu sistem terintegrasi.</p>
          </div>

          <div className="sos-stage" ref={stageRef} onMouseMove={onStageMove} onMouseLeave={onStageLeave}>
            <svg className="sos-globe" viewBox="0 0 520 440" aria-hidden="true">
              <defs>
                <radialGradient id="gl" cx=".5" cy=".4" r=".65">
                  <stop offset="0" stopColor="#7be7ff" stopOpacity=".55" />
                  <stop offset=".7" stopColor="#6a5cff" stopOpacity=".28" />
                  <stop offset="1" stopColor="#1b1f5e" stopOpacity=".15" />
                </radialGradient>
              </defs>
              <g fill="none" stroke="#5b8cff" strokeOpacity=".35">
                <ellipse cx="260" cy="250" rx="250" ry="80" />
                <ellipse className="sos-march" cx="260" cy="250" rx="200" ry="62" strokeDasharray="3 6" />
                <ellipse cx="260" cy="292" rx="150" ry="38" stroke="#5ef0ff" strokeOpacity=".5" />
              </g>
              <circle cx="260" cy="215" r="132" fill="url(#gl)" stroke="#8fe8ff" strokeOpacity=".7" strokeWidth="1.5" />
              <g fill="none" stroke="#8fe8ff" strokeOpacity=".4">
                <ellipse cx="260" cy="215" rx="132" ry="44" />
                <path d="M170 150 220 110 300 120 350 165M200 175 260 130 330 190M220 110 260 130" />
              </g>
              <circle className="sos-meridian m1" cx="260" cy="215" r="132" />
              <circle className="sos-meridian m2" cx="260" cy="215" r="132" />
              <circle className="sos-meridian m3" cx="260" cy="215" r="132" />
              <g className="sos-city">
                <Box x={200} y={265} w={22} h={22} />
                <Box x={236} y={275} w={26} h={44} />
                <Box x={282} y={268} w={22} h={30} />
                <Box x={318} y={258} w={24} h={36} />
                <Box x={262} y={248} w={30} h={20} />
              </g>
              <g fill="#bff6ff">
                {[[170, 150], [220, 110], [300, 120], [350, 165], [260, 130], [330, 190]].map(([cx, cy]) => (
                  <circle key={`${cx}-${cy}`} className="sos-node" cx={cx} cy={cy} r="4.5" />
                ))}
              </g>
              <g className="sos-flow" stroke="#6fc3ff" strokeOpacity=".55" fill="none">
                <path d="M350 165 420 110 470 100" />
                <path d="M170 150 110 120 70 110" />
                <path d="M200 300 150 340 100 340" />
                <path d="M330 300 400 340 440 350" />
              </g>
            </svg>

            <div className="sos-float-card card-schedule">
              <small>JADWAL HARI INI •</small>
              <strong>Jaringan Komputer</strong>
              <div className="sos-chips"><span>08:30 – 10:00</span><span>Ruang 301</span></div>
            </div>

            <div className="sos-float-card card-ai">
              <small>AI TASK BREAKDOWN</small>
              <ul>
                <li className="done">Desain ERD</li>
                <li className="done">Uji Query</li>
                <li>Laporan PDF</li>
              </ul>
              <span className="sos-ai-tag"><Sparkles size={12} /> AI Menyusun Langkah</span>
            </div>

            <div className="sos-float-card card-timer">
              <small>POMODORO TIMER</small>
              <div className="sos-ring">
                <svg viewBox="0 0 84 84" aria-hidden="true">
                  <circle cx="42" cy="42" r="34" fill="none" stroke="#25305e" strokeWidth="6" />
                  <circle cx="42" cy="42" r="34" fill="none" stroke="#6f8cff" strokeWidth="6" strokeLinecap="round" strokeDasharray="213.6" strokeDashoffset="53" transform="rotate(-90 42 42)" />
                </svg>
                <strong>25:00</strong>
                <em>SIAP FOKUS</em>
              </div>
            </div>

            <div className="sos-float-card card-stats">
              <small>STATISTIK MINGGUAN</small>
              <svg viewBox="0 0 160 60" className="sos-chart" aria-hidden="true">
                <polygon points="0,56 0,50 30,38 55,44 90,22 120,28 160,6 160,56" fill="#38e0ff" fillOpacity=".15" />
                <polyline points="0,50 30,38 55,44 90,22 120,28 160,6" fill="none" stroke="#5ef0ff" strokeWidth="2" />
              </svg>
              <span>+12 Tugas Selesai • 94% Produktivitas</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}