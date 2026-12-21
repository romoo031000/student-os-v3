'use client';

import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Timer,
  GraduationCap,
  Wallet,
  NotebookPen,
  Play,
  Pause,
  RotateCcw,
  CloudRain,
  Sparkles,
  CheckCircle2,
  Circle,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';

export type DashboardModeId =
  | 'ringkasan'
  | 'focus'
  | 'akademik'
  | 'keuangan'
  | 'catatan';

interface DashboardModesProps {
  defaultOverview?: React.ReactNode;
  tasks: {
    id: string;
    title: string;
    course: string;
    due: string;
    priority: 'low' | 'medium' | 'high';
    status: 'todo' | 'doing' | 'done';
  }[];
  schedules: {
    id: string;
    title: string;
    lecturer: string;
    room: string;
    day: number;
    start: string;
    end: string;
    color: string;
  }[];
  notes: {
    id: string;
    title: string;
    course: string;
    content: string;
    updated: string;
  }[];
  onOpenAddTask: () => void;
  onNavigatePage: (pageName: string) => void;
}

const MODES: { id: DashboardModeId; label: string; icon: React.ReactNode }[] = [
  { id: 'ringkasan', label: 'Ringkasan Harian', icon: <LayoutDashboard size={15} /> },
  { id: 'focus', label: 'Focus & AI Assistant', icon: <Timer size={15} /> },
  { id: 'akademik', label: 'Akademik & IPK', icon: <GraduationCap size={15} /> },
  { id: 'keuangan', label: 'Keuangan & Statistik', icon: <Wallet size={15} /> },
  { id: 'catatan', label: 'Catatan & Refleksi', icon: <NotebookPen size={15} /> },
];

export default function DashboardModes({
  defaultOverview,
  tasks,
  schedules,
  notes,
  onNavigatePage,
}: DashboardModesProps) {
  const [mode, setMode] = useState<DashboardModeId>('ringkasan');
  const [auto, setAuto] = useState(true);     // putar otomatis aktif/mati
  const [paused, setPaused] = useState(false); // berhenti sementara saat disentuh/diklik

  // State Focus Mode
  const [secs, setSecs] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [rain, setRain] = useState(true);
  const [subtasks, setSubtasks] = useState([
    { id: 'st1', label: 'Cari & baca referensi utama', done: true },
    { id: 'st2', label: 'Susun kerangka / poin penting', done: false },
    { id: 'st3', label: 'Finalisasi & cek format pengumpulan', done: false },
  ]);

  // State AI Ekstraksi Pengumuman
  const [announcement, setAnnouncement] = useState(
    'Dosen Basis Data: "Tolong kumpulkan laporan praktikum Modul 4 paling lambat hari Jumat depan jam 23:59."'
  );

  // State Simulator IPK & Kehadiran
  const [courseGrades, setCourseGrades] = useState([
    { name: 'Algoritma & Pemrograman Dasar', sks: 3, hadir: 12, total: 12, grade: 4.0 },
    { name: 'Matematika Diskrit', sks: 3, hadir: 11, total: 12, grade: 3.7 },
    { name: 'Sistem Digital', sks: 3, hadir: 10, total: 12, grade: 3.3 },
    { name: 'Basis Data', sks: 4, hadir: 11, total: 12, grade: 4.0 },
  ]);

  // State Refleksi Malam / Prioritas Besok
  const [tomorrowGoals, setTomorrowGoals] = useState([
    { id: 'g1', text: 'Selesaikan tugas prioritas tinggi sebelum malam', done: true },
    { id: 'g2', text: 'Review catatan kuliah & latihan soal singkat', done: false },
    { id: 'g3', text: 'Cek jadwal & link kelas untuk besok pagi', done: false },
  ]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('sos_dash_mode') as DashboardModeId | null;
      if (saved && MODES.some((m) => m.id === saved)) setMode(saved);
    } catch { }

    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && ['1', '2', '3', '4', '5'].includes(e.key)) {
        e.preventDefault();
        const picked = MODES[Number(e.key) - 1].id;
        setMode(picked);
        try {
          localStorage.setItem('sos_dash_mode', picked);
        } catch { }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecs((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!auto || paused) return;
    const id = setInterval(() => {
      if (document.hidden) return; // jangan berpindah kalau tab browser sedang tidak dilihat
      setMode((cur) => MODES[(MODES.findIndex((m) => m.id === cur) + 1) % MODES.length].id);
    }, 10000); // ganti 10000 untuk mengubah jeda (milidetik)
    return () => clearInterval(id);
  }, [auto, paused, mode]);

  const selectMode = (id: DashboardModeId) => {
    setMode(id);
    try {
      localStorage.setItem('sos_dash_mode', id);
    } catch { }
  };

  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');

  const totalSks = courseGrades.reduce((a, b) => a + b.sks, 0);
  const ipk = (
    courseGrades.reduce((a, b) => a + b.sks * b.grade, 0) / Math.max(1, totalSks)
  ).toFixed(2);

  const activeTasks = tasks.filter((t) => t.status !== 'done');

  return (
    <div
      className="mode-switcher-wrap"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => {
        setPaused(true);
        setTimeout(() => setPaused(false), 15000); // di HP lanjut lagi setelah 15 detik
      }}
    >
      {/* Bar Tab Pergantian 5 Mode */}
      <div className="mode-bar" role="tablist" aria-label="Mode Tampilan Dashboard">
        <div className="mode-tabs">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => selectMode(m.id)}
              className={`mode-tab ${mode === m.id ? 'is-active' : ''}`}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>
        <button type="button" className="soft-chip" onClick={() => setAuto((v) => !v)}>
          {auto ? '⏸ Auto' : '▶ Auto'}
        </button>
      </div>
      {auto && (
        <div className="mode-progress" aria-hidden="true">
          <i key={`${mode}-${paused}`} style={{ animationDuration: '10s', animationPlayState: paused ? 'paused' : 'running' }} />
        </div>
      )}

      <div className="mode-panel" key={mode}>
        {/* 1. Ringkasan Harian (Tampilan Asli Dashboard) */}
        {mode === 'ringkasan' && defaultOverview}

        {/* 2. Focus & AI Assistant */}
        {mode === 'focus' && (
          <div className="mode-grid-2">
            <section className="d-panel">
              <div className="d-head">
                <h3>
                  <Timer size={20} /> Focus Mode Pomodoro
                </h3>
                <button type="button" onClick={() => onNavigatePage('Focus Mode')}>
                  Buka Penuh →
                </button>
              </div>
              <div className="mode-timer-box">
                <div className="mode-timer-digits">
                  {mm}:{ss}
                </div>
                <div className="mode-timer-btns">
                  <button type="button" className="primary small" onClick={() => setRunning((r) => !r)}>
                    {running ? <Pause size={14} /> : <Play size={14} />}
                    {running ? 'Pause' : 'Mulai Fokus'}
                  </button>
                  <button
                    type="button"
                    className="secondary small"
                    onClick={() => {
                      setRunning(false);
                      setSecs(25 * 60);
                    }}
                  >
                    <RotateCcw size={14} /> Reset
                  </button>
                </div>
              </div>

              <div className="mode-ambient-row">
                <span>
                  <CloudRain size={15} /> Suara Latar Hujan
                </span>
                <button type="button" className="soft-chip" onClick={() => setRain((v) => !v)}>
                  {rain ? 'Aktif' : 'Mati'}
                </button>
              </div>

              <div className="mode-checklist">
                {subtasks.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className="mode-check-item"
                    onClick={() =>
                      setSubtasks((prev) =>
                        prev.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x))
                      )
                    }
                  >
                    {st.done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    <span className={st.done ? 'done-text' : ''}>{st.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="d-panel">
              <div className="d-head">
                <h3>
                  <Sparkles size={20} /> AI Assistant • Prioritas & Ekstraksi
                </h3>
                <button type="button" onClick={() => onNavigatePage('AI Assistant')}>
                  Chat Penuh →
                </button>
              </div>

              <div className="mode-callout">
                <small>Rekomendasi Tugas Terdekat ({activeTasks.length} aktif)</small>
                <strong>
                  {activeTasks[0]?.title || 'Laporan Praktikum Basis Data'}
                </strong>
                <p>
                  Mata kuliah: {activeTasks[0]?.course || 'Basis Data'} • Tenggat:{' '}
                  {activeTasks[0]?.due || 'Hari ini'}
                </p>
              </div>

              <label className="mode-label">Tempel Pengumuman Dosen / Chat Kelas:</label>
              <textarea
                className="mode-textarea"
                rows={3}
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
              />
              <button
                type="button"
                className="primary small"
                style={{ marginTop: 10, width: '100%' }}
                onClick={() => onNavigatePage('Tugas & Deadline')}
              >
                Ekstrak & Kelola di Tugas & Deadline →
              </button>
            </section>
          </div>
        )}

        {/* 3. Akademik & IPK */}
        {mode === 'akademik' && (
          <div className="mode-grid-2">
            <section className="d-panel">
              <div className="d-head">
                <h3>
                  <GraduationCap size={20} /> Kehadiran & Batas Aman
                </h3>
                <button type="button" onClick={() => onNavigatePage('Jadwal Kuliah')}>
                  {schedules.length} Jadwal →
                </button>
              </div>
              <div className="mode-list-stack">
                {courseGrades.map((c, idx) => {
                  const pct = Math.round((c.hadir / c.total) * 100);
                  const low = pct <= 84;
                  return (
                    <div key={idx} className="mode-metric-row">
                      <div className="mode-metric-top">
                        <b>{c.name}</b>
                        <span className={low ? 'warn-text' : 'ok-text'}>
                          {low && <AlertTriangle size={13} />} {pct}% ({c.hadir}/{c.total})
                        </span>
                      </div>
                      <div className="mode-bar-track">
                        <div
                          className="mode-bar-fill"
                          style={{
                            width: `${pct}%`,
                            background: low
                              ? 'linear-gradient(90deg,#f59e0b,#ef4444)'
                              : 'linear-gradient(90deg,#5b8cff,#a078ff)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="d-panel">
              <div className="d-head">
                <h3>Simulator IPK Semester</h3>
                <span className="pill p1">Estimasi IPK: {ipk}</span>
              </div>
              <div className="mode-list-stack">
                {courseGrades.map((c, idx) => (
                  <div key={idx} className="mode-grade-row">
                    <div>
                      <b>{c.name}</b>
                      <small>{c.sks} SKS</small>
                    </div>
                    <select
                      value={c.grade}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCourseGrades((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, grade: val } : item))
                        );
                      }}
                      className="mode-select"
                    >
                      <option value={4.0}>A (4.0)</option>
                      <option value={3.7}>A- (3.7)</option>
                      <option value={3.3}>B+ (3.3)</option>
                      <option value={3.0}>B (3.0)</option>
                      <option value={2.7}>B- (2.7)</option>
                    </select>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* 4. Keuangan & Statistik */}
        {mode === 'keuangan' && (
          <div className="mode-grid-2">
            <section className="d-panel">
              <div className="d-head">
                <h3>
                  <Wallet size={20} /> Anggaran & Split Bill
                </h3>
                <button type="button" onClick={() => onNavigatePage('Keuangan')}>
                  Detail Keuangan →
                </button>
              </div>
              <div className="mode-list-stack">
                {[
                  { label: 'Kos & Makan', used: 69, info: 'Rp1.250.000 / Rp1.800.000' },
                  { label: 'Keperluan Kuliah', used: 58, info: 'Rp350.000 / Rp600.000' },
                  { label: 'Tabungan', used: 67, info: 'Rp500.000 / Rp750.000' },
                ].map((b) => (
                  <div key={b.label} className="mode-metric-row">
                    <div className="mode-metric-top">
                      <b>{b.label}</b>
                      <span>{b.info}</span>
                    </div>
                    <div className="mode-bar-track">
                      <div className="mode-bar-fill" style={{ width: `${b.used}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mode-callout" style={{ marginTop: 14 }}>
                <small>Split Bill Tugas Kelompok</small>
                <strong>Patungan Print & Jilid Basis Data — Lunas</strong>
              </div>
            </section>

            <section className="d-panel">
              <div className="d-head">
                <h3>
                  <TrendingUp size={20} /> Statistik Jam Belajar Mingguan
                </h3>
                <button type="button" onClick={() => onNavigatePage('Statistik')}>
                  Lihat Statistik →
                </button>
              </div>
              <div className="mini-chart tall">
                {[
                  ['Sen', 4.5],
                  ['Sel', 5.2],
                  ['Rab', 6.2],
                  ['Kam', 5.8],
                  ['Jum', 4.1],
                  ['Sab', 3.5],
                  ['Min', 3.2],
                ].map(([day, hrs]) => (
                  <div className="bar-col" key={String(day)}>
                    <b>{hrs}j</b>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ height: `${Math.min(100, (Number(hrs) / 7) * 100)}%` }}
                      />
                    </div>
                    <small>{day}</small>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* 5. Catatan & Refleksi */}
        {mode === 'catatan' && (
          <div className="mode-grid-2">
            <section className="d-panel">
              <div className="d-head">
                <h3>
                  <NotebookPen size={20} /> Catatan Terakhir ({notes.length})
                </h3>
                <button type="button" onClick={() => onNavigatePage('Catatan Digital')}>
                  Buka Catatan →
                </button>
              </div>
              <div className="mode-callout">
                <small>{notes[0]?.course || 'Umum'} • {notes[0]?.updated || 'Baru saja'}</small>
                <strong>{notes[0]?.title || 'Ide project semester'}</strong>
                <p>{notes[0]?.content || 'Catatan penting untuk perkuliahan dan proyek semester ini.'}</p>
              </div>
            </section>

            <section className="d-panel">
              <div className="d-head">
                <h3>Nightly Check-in • Prioritas Besok</h3>
              </div>
              <div className="mode-checklist">
                {tomorrowGoals.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="mode-check-item"
                    onClick={() =>
                      setTomorrowGoals((prev) =>
                        prev.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x))
                      )
                    }
                  >
                    {g.done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    <span className={g.done ? 'done-text' : ''}>{g.text}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
