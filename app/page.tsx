"use client";

import React, { useState, useEffect } from "react";
import {
  Home,
  Timer,
  GraduationCap,
  Wallet,
  FileEdit,
  Play,
  Pause,
  RotateCcw,
  CloudRain,
  Sparkles,
  CheckCircle2,
  Circle,
  ExternalLink,
  AlertTriangle,
  Calendar,
  TrendingUp,
} from "lucide-react";
import DashboardWorkspace from "@/components/DashboardWorkspace";

export default function DashboardPage() {
  return (
    <main className="space-y-6 p-6">
      {/* Header sapaan & 4 kartu statistik atas (Mata Kuliah, Tugas Aktif, Tugas Selesai, Produktivitas) */}
      {/* ... */}

      {/* Area 5 Fitur Bergantian */}
      <DashboardWorkspace />
    </main>
  );
}
type ModeId = "ringkasan" | "focus" | "akademik" | "keuangan" | "catatan";

interface TabItem {
  id: ModeId;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}

const TABS: TabItem[] = [
  { id: "ringkasan", label: "Ringkasan Harian", shortcut: "Alt+1", icon: <Home className="w-4 h-4" /> },
  { id: "focus", label: "Focus & AI Assistant", shortcut: "Alt+2", icon: <Timer className="w-4 h-4" /> },
  { id: "akademik", label: "Akademik & IPK", shortcut: "Alt+3", icon: <GraduationCap className="w-4 h-4" /> },
  { id: "keuangan", label: "Keuangan & Statistik", shortcut: "Alt+4", icon: <Wallet className="w-4 h-4" /> },
  { id: "catatan", label: "Catatan & Refleksi", shortcut: "Alt+5", icon: <FileEdit className="w-4 h-4" /> },
];

export default function DashboardWorkspace() {
  const [activeTab, setActiveTab] = useState<ModeId>("ringkasan");

  // 1. Restore tab terakhir & pasang keyboard shortcut Alt + 1..5
  useEffect(() => {
    const saved = localStorage.getItem("student_os_active_tab") as ModeId | null;
    if (saved && TABS.some((t) => t.id === saved)) {
      setActiveTab(saved);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && ["1", "2", "3", "4", "5"].includes(e.key)) {
        e.preventDefault();
        const index = Number(e.key) - 1;
        handleSelectTab(TABS[index].id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSelectTab = (id: ModeId) => {
    setActiveTab(id);
    localStorage.setItem("student_os_active_tab", id);
  };

  return (
    <div className="w-full space-y-5 text-slate-100">
      {/* Segmented Pill Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-500/20 bg-[#0f1326]/90 p-2 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleSelectTab(tab.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden pr-3 text-xs text-slate-400 xl:inline-block">
          Tekan <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-slate-300">Alt + 1–5</kbd> untuk ganti mode
        </span>
      </div>

      {/* Konten Dinamis Berdasarkan Mode Aktif */}
      <div className="animate-fadeIn transition-all duration-200">
        {activeTab === "ringkasan" && <RingkasanView />}
        {activeTab === "focus" && <FocusAiView />}
        {activeTab === "akademik" && <AkademikIpkView />}
        {activeTab === "keuangan" && <KeuanganStatistikView />}
        {activeTab === "catatan" && <CatatanRefleksiView />}
      </div>
    </div>
  );
}

/* ============================================================================
   1. MODE RINGKASAN HARIAN (Jadwal + Quick LMS, Deadline, Kalender Mini)
============================================================================ */
function RingkasanView() {
  const jadwal = [
    { jam: "08:00 - 09:40", matkul: "Algoritma & Pemrograman Dasar", dosen: "Pak Budi Santoso • Ruang A.101", status: "Selesai" },
    { jam: "10:00 - 11:40", matkul: "Matematika Diskrit", dosen: "Bu Siti Nurhaliza • Ruang B.203", status: "Selesai" },
    { jam: "13:00 - 14:40", matkul: "Sistem Digital", dosen: "Pak Hudi Hartono • Ruang C.202", status: "Selesai" },
    { jam: "16:00 - 17:00", matkul: "Basis Data", dosen: "Bu Dewi Lestari • Ruang D.301", status: "Selesai" },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Jadwal Hari Ini */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold text-white">Jadwal Hari Ini</h3>
          <span className="text-xs text-indigo-400 hover:underline cursor-pointer">Lihat Semua →</span>
        </div>
        <div className="space-y-4">
          {jadwal.map((item, idx) => (
            <div key={idx} className="flex items-start justify-between gap-3 border-b border-white/5 pb-3 last:border-none last:pb-0">
              <div>
                <p className="text-xs text-slate-400">{item.jam}</p>
                <p className="font-medium text-slate-100">{item.matkul}</p>
                <p className="text-xs text-slate-400">{item.dosen}</p>
                <div className="mt-1.5 flex gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-indigo-500/20 cursor-pointer">
                    LMS <ExternalLink className="w-2.5 h-2.5" />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-indigo-500/20 cursor-pointer">
                    Materi <ExternalLink className="w-2.5 h-2.5" />
                  </span>
                </div>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-400">
                {item.status} ✓
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Deadline Terdekat */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold text-white">Deadline Terdekat</h3>
          <span className="text-xs text-indigo-400 hover:underline cursor-pointer">Lihat Semua →</span>
        </div>
        <div className="space-y-3">
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5">
            <span className="rounded bg-rose-500 px-2 py-0.5 text-[10px] font-semibold text-white">Hari Ini • 23:59</span>
            <p className="mt-1.5 font-medium text-white">Laporan Praktikum Basis Data</p>
            <p className="text-xs text-slate-400">Mata Kuliah: Basis Data</p>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5">
            <span className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-semibold text-slate-950">Besok • 23:59</span>
            <p className="mt-1.5 font-medium text-white">Tugas Makalah Sistem Digital</p>
            <p className="text-xs text-slate-400">Mata Kuliah: Sistem Digital</p>
          </div>
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3.5">
            <span className="rounded bg-indigo-500 px-2 py-0.5 text-[10px] font-semibold text-white">3 Hari Lagi</span>
            <p className="mt-1.5 font-medium text-white">Review Jurnal AI</p>
            <p className="text-xs text-slate-400">Mata Kuliah: AI & Machine Learning</p>
          </div>
        </div>
      </div>

      {/* Kalender Akademik Mini */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-3">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-400" /> Desember 2026
          </h3>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400 mb-2">
          {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
            const isToday = day === 9;
            const isExam = day === 14 || day === 21;
            return (
              <div
                key={day}
                className={`flex h-8 w-8 items-center justify-center rounded-full mx-auto ${
                  isToday
                    ? "bg-indigo-600 font-bold text-white"
                    : isExam
                    ? "border border-rose-500/50 bg-rose-500/15 text-rose-300"
                    : "text-slate-300 hover:bg-white/5"
                }`}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. MODE FOCUS & AI ASSISTANT (Pomodoro + Sub-task + AI Ekstrak Pengumuman)
============================================================================ */
function FocusAiView() {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [rainOn, setRainOn] = useState(true);
  const [rawText, setRawText] = useState(
    'Dosen Basis Data: "Tolong kumpulkan laporan praktikum Modul 4 paling lambat hari Jumat depan jam 23:59 di web kuliah."'
  );
  const [subtasks, setSubtasks] = useState([
    { id: 1, text: "Cari & baca jurnal AI utama", done: true },
    { id: 2, text: "Buat ringkasan metodologi", done: false },
    { id: 3, text: "Tulis analisis kelebihan & kekurangan", done: false },
    { id: 4, text: "Cek format sitasi & submit", done: false },
  ]);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [running]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  const toggleTask = (id: number) => {
    setSubtasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Kiri: Focus Mode Pomodoro */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Timer className="w-4 h-4 text-indigo-400" /> Focus Mode Aktif
          </h3>
          <span className="text-xs text-slate-400">Pomodoro 1/4</span>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-indigo-500/20 bg-[#0b0f20] py-6">
          <div className="text-5xl font-bold tracking-wider text-white">
            {mins}:{secs}
          </div>
          <div className="mt-4 flex gap-2.5">
            <button
              onClick={() => setRunning(!running)}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {running ? "Pause" : "Mulai"}
            </button>
            <button
              onClick={() => {
                setRunning(false);
                setSeconds(25 * 60);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 hover:bg-white/10"
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </div>

        {/* Ambient Sound & Sub-task */}
        <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            <CloudRain className="w-4 h-4 text-sky-400" />
            <span>Suara Ambient: Hujan (Rain)</span>
          </div>
          <button
            onClick={() => setRainOn(!rainOn)}
            className={`h-6 w-11 rounded-full transition ${rainOn ? "bg-indigo-600" : "bg-slate-700"}`}
          >
            <div className={`h-4 w-4 rounded-full bg-white transition ${rainOn ? "translate-x-6" : "translate-x-1"}`} />
          </button>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-slate-400">Daftar Sub-tugas: Review Jurnal AI</p>
          <div className="space-y-2">
            {subtasks.map((t) => (
              <button
                key={t.id}
                onClick={() => toggleTask(t.id)}
                className="flex w-full items-center gap-2.5 rounded-lg bg-white/[0.02] px-3 py-2 text-left text-sm hover:bg-white/5"
              >
                {t.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                )}
                <span className={t.done ? "line-through text-slate-500" : "text-slate-200"}>{t.text}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Kanan: AI Assistant & Ekstrak Pengumuman */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-6 flex flex-col justify-between">
        <div>
          <h3 className="mb-3 font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" /> AI Assistant • Prioritas & Ekstraksi
          </h3>

          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 mb-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-300">🚨 Prioritas 1 • Bobot 15%</span>
              <span className="text-xs text-slate-300">Malam Ini • 23:59</span>
            </div>
            <p className="mt-1 font-medium text-white">Laporan Praktikum Basis Data</p>
            <p className="text-xs text-slate-300 mt-0.5">Saran AI: Selesaikan 1 sesi Pomodoro lagi sebelum istirahat.</p>
          </div>

          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Tempel Pengumuman Dosen / Grup Kelas untuk Auto-Jadwal:
          </label>
          <textarea
            rows={3}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0b0f20] p-3 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          />
          <button className="mt-2.5 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-2 text-xs font-semibold text-white hover:opacity-95">
            ✨ Ekstrak Jadwal & Deadline Otomatis
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
          <p className="text-xs font-medium text-emerald-300">Hasil Deteksi Siap Simpan:</p>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span>📝 Laporan Praktikum Modul 4 (Jumat, 23:59)</span>
            <button className="rounded-lg bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-500">
              + Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. MODE AKADEMIK & IPK (Pelacak Absen + Simulator IPK)
============================================================================ */
function AkademikIpkView() {
  const [grades, setGrades] = useState([
    { matkul: "Algoritma & Pemrograman", sks: 3, hadir: 12, total: 12, nilai: 4.0 },
    { matkul: "Matematika Diskrit", sks: 3, hadir: 11, total: 12, nilai: 3.7 },
    { matkul: "Sistem Digital", sks: 3, hadir: 10, total: 12, nilai: 3.3 },
    { matkul: "Basis Data", sks: 4, hadir: 11, total: 12, nilai: 4.0 },
  ]);

  const totalSks = grades.reduce((acc, g) => acc + g.sks, 0);
  const ipk = (grades.reduce((acc, g) => acc + g.sks * g.nilai, 0) / totalSks).toFixed(2);

  const updateNilai = (idx: number, val: number) => {
    setGrades((prev) => prev.map((g, i) => (i === idx ? { ...g, nilai: val } : g)));
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Kehadiran & Batas Aman */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-6">
        <h3 className="mb-1 font-semibold text-white">Kehadiran & Batas Aman Absen</h3>
        <p className="mb-4 text-xs text-slate-400">Batas minimal kehadiran kampus: 75%</p>
        <div className="space-y-3.5">
          {grades.map((g, i) => {
            const pct = Math.round((g.hadir / g.total) * 100);
            const warning = pct <= 84;
            return (
              <div key={i}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-200">{g.matkul}</span>
                  <span className={warning ? "text-amber-400 flex items-center gap-1" : "text-emerald-400"}>
                    {warning && <AlertTriangle className="w-3 h-3" />}
                    {pct}% ({g.hadir}/{g.total})
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${warning ? "bg-amber-500" : "bg-indigo-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Simulator IPK Interaktif */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-white">Simulator IPK Semester</h3>
            <p className="text-xs text-slate-400">Ubah target grade untuk simulasi otomatis</p>
          </div>
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-right">
            <span className="text-[11px] text-indigo-300 block">Estimasi IPK</span>
            <span className="text-2xl font-bold text-white">{ipk}</span>
          </div>
        </div>

        <div className="space-y-2.5">
          {grades.map((g, idx) => (
            <div key={idx} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-sm">
              <div>
                <p className="font-medium text-slate-200">{g.matkul}</p>
                <p className="text-xs text-slate-400">{g.sks} SKS</p>
              </div>
              <select
                value={g.nilai}
                onChange={(e) => updateNilai(idx, Number(e.target.value))}
                className="rounded-lg border border-white/10 bg-[#0b0f20] px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value={4.0}>Grade A (4.0)</option>
                <option value={3.7}>Grade A- (3.7)</option>
                <option value={3.3}>Grade B+ (3.3)</option>
                <option value={3.0}>Grade B (3.0)</option>
                <option value={2.7}>Grade B- (2.7)</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   4. MODE KEUANGAN & STATISTIK (Budget per Pos + Split Bill + Jam Belajar)
============================================================================ */
function KeuanganStatistikView() {
  const posAnggaran = [
    { nama: "Kos & Makan", terpakai: "Rp 1.250.000", batas: "Rp 1.800.000", pct: 69, warna: "bg-violet-500" },
    { nama: "Keperluan Kuliah & Print", terpakai: "Rp 350.000", batas: "Rp 600.000", pct: 58, warna: "bg-sky-500" },
    { nama: "Tabungan", terpakai: "Rp 500.000", batas: "Rp 750.000", pct: 67, warna: "bg-emerald-500" },
  ];

  const jamBelajar = [
    { hari: "Sen", jam: 4.5 },
    { hari: "Sel", jam: 5.2 },
    { hari: "Rab", jam: 6.2 },
    { hari: "Kam", jam: 5.8 },
    { hari: "Jum", jam: 4.1 },
    { hari: "Sab", jam: 3.5 },
    { hari: "Min", jam: 3.2 },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Keuangan Bulanan & Split Bill */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-6">
        <h3 className="font-semibold text-white">Keuangan Bulanan • Desember 2026</h3>
        <p className="mt-1 text-2xl font-bold text-white">
          Rp 1.450.000 <span className="text-xs font-normal text-slate-400">/ Sisa Anggaran</span>
        </p>

        <div className="mt-4 space-y-3">
          {posAnggaran.map((p, i) => (
            <div key={i}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">{p.nama}</span>
                <span className="text-slate-400">{p.terpakai} / {p.batas}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10">
                <div className={`h-full rounded-full ${p.warna}`} style={{ width: `${p.pct}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 border-t border-white/10 pt-3">
          <p className="text-xs font-semibold text-slate-300 mb-2">Split Bill Tugas Kelompok</p>
          <div className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2 text-xs">
            <span>Patungan Print & Jilid Basis Data (3 org)</span>
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-400">Lunas ✓</span>
          </div>
        </div>
      </div>

      {/* Statistik Jam Belajar Mingguan */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-6 flex flex-col justify-between">
        <div>
          <h3 className="font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-400" /> Statistik Jam Belajar Mingguan
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Total minggu ini: 32.5 Jam • Efisiensi 84%</p>
        </div>

        <div className="mt-6 flex items-end justify-between gap-2 h-40 pt-4">
          {jamBelajar.map((d, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-[11px] text-slate-400">{d.jam}j</span>
              <div className="w-full max-w-[34px] rounded-t-lg bg-white/5 flex items-end h-28">
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-violet-400 transition-all"
                  style={{ height: `${(d.jam / 7) * 100}%` }}
                />
              </div>
              <span className="text-xs text-slate-300">{d.hari}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   5. MODE CATATAN & REFLEKSI (Pinned Cheat-sheet + Nightly Check-in)
============================================================================ */
function CatatanRefleksiView() {
  const [priorities, setPriorities] = useState([
    { id: 1, text: "Ikuti Kuis Matematika Diskrit (10:00)", done: true },
    { id: 2, text: "Pelajari Kisi-kisi UTS Algoritma & Pemrograman", done: false },
    { id: 3, text: "Finalisasi Laporan Praktikum Basis Data", done: false },
  ]);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Pinned Cheat-sheet & Catatan Kuliah */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-6">
        <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
          📌 Pinned Cheat-Sheet • Basis Data
        </span>
        <h3 className="mt-2 font-semibold text-white">Aturan Normalisasi & SQL Joins</h3>
        <ul className="mt-2 space-y-1 text-xs text-slate-300 list-disc pl-4">
          <li><strong>1NF:</strong> Tidak ada atribut bernilai ganda (atomik).</li>
          <li><strong>2NF:</strong> Memenuhi 1NF + tidak ada ketergantungan parsial.</li>
          <li><strong>3NF:</strong> Memenuhi 2NF + tidak ada ketergantungan transitif.</li>
        </ul>
        <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-[#0b0f20] p-3 text-xs text-sky-300">
{`SELECT m.nim, m.nama, k.nilai
FROM mahasiswa m
INNER JOIN krs k ON m.nim = k.nim
WHERE k.matkul = 'Basis Data';`}
        </pre>
      </div>

      {/* Nightly Check-in & Prioritas Besok */}
      <div className="rounded-2xl border border-white/10 bg-[#11162d] p-5 lg:col-span-6 flex flex-col justify-between">
        <div>
          <h3 className="font-semibold text-white">🌙 Nightly Check-in • Prioritas Besok</h3>
          <p className="text-xs text-slate-400 mt-0.5">Pilih maksimal 3 fokus utama agar besok lebih terarah</p>

          <div className="mt-4 space-y-2">
            {priorities.map((p) => (
              <button
                key={p.id}
                onClick={() =>
                  setPriorities((prev) => prev.map((item) => (item.id === p.id ? { ...item, done: !item.done } : item)))
                }
                className="flex w-full items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] px-3.5 py-2.5 text-left text-xs hover:bg-white/5"
              >
                {p.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                )}
                <span className={p.done ? "line-through text-slate-500" : "text-slate-200"}>{p.text}</span>
              </button>
            ))}
          </div>
        </div>

        <button className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500">
          Simpan Evaluasi Malam ✓
        </button>
      </div>
    </div>
  );
}