"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Zap,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Sparkles,
  Plus,
  Pencil,
  AlertTriangle,
  SlidersHorizontal,
} from "lucide-react";

// --- TIPE DATA ---
interface KuliahItem {
  id: string;
  title: string;
  time: string;
  room: string;
  dayIndex: number; // 0 = Sen, 1 = Sel, 2 = Rab, 3 = Kam, 4 = Jum, 5 = Sab
  startHour: number; // e.g., 8.0 for 08:00, 8.5 for 08:30
  durationHours: number;
  color: "amber" | "indigo" | "purple" | "blue" | "cyan" | "teal";
}

interface TugasItem {
  id: string;
  title: string;
  course: string;
  deadlineDate: number; // Tanggal di Desember 2026
  deadlineTime: string;
  dayIndex: number;
  startHour: number;
  durationHours: number;
  targetLabel: string;
  completed?: boolean;
}

interface KegiatanItem {
  id: string;
  title: string;
  date: number;
  time: string;
}

// --- DATA CONTOH (Ganti dengan state/database asli Anda) ---
const JADWAL_MINGGUAN: KuliahItem[] = [
  {
    id: "k1",
    title: "Jaringan Komputer",
    time: "08:30 - 10:00",
    room: "Ruang 301",
    dayIndex: 0,
    startHour: 8.5,
    durationHours: 1.5,
    color: "amber",
  },
  {
    id: "k2",
    title: "Algoritma & Pemrograman Dasar",
    time: "08:00 - 09:40",
    room: "Ruang A.101",
    dayIndex: 2,
    startHour: 8.0,
    durationHours: 1.65,
    color: "indigo",
  },
  {
    id: "k3",
    title: "Matematika Diskrit",
    time: "10:00 - 11:40",
    room: "Ruang B.203",
    dayIndex: 2,
    startHour: 10.0,
    durationHours: 1.65,
    color: "blue",
  },
  {
    id: "k4",
    title: "Aplikasi Komputer",
    time: "10:30 - 11:50",
    room: "Lab Komputer 1",
    dayIndex: 3,
    startHour: 10.5,
    durationHours: 1.35,
    color: "purple",
  },
  {
    id: "k5",
    title: "AI & Machine Learning",
    time: "09:00 - 11:00",
    room: "Ruang 205",
    dayIndex: 4,
    startHour: 9.0,
    durationHours: 2.0,
    color: "blue",
  },
  {
    id: "k6",
    title: "Sistem Digital",
    time: "13:00 - 14:40",
    room: "Ruang C.202",
    dayIndex: 2,
    startHour: 13.0,
    durationHours: 1.65,
    color: "cyan",
  },
  {
    id: "k7",
    title: "Basis Data",
    time: "16:00 - 17:00",
    room: "Ruang D.301",
    dayIndex: 2,
    startHour: 16.0,
    durationHours: 1.0,
    color: "indigo",
  },
  {
    id: "k8",
    title: "Pemrograman Web",
    time: "13:00 - 15:00",
    room: "Lab Komputer 2",
    dayIndex: 5,
    startHour: 13.0,
    durationHours: 2.0,
    color: "teal",
  },
];

const DAFTAR_TUGAS: TugasItem[] = [
  {
    id: "t1",
    title: "Laporan Praktikum Basis Data",
    course: "Basis Data",
    deadlineDate: 15,
    deadlineTime: "23:59",
    dayIndex: 1,
    startHour: 13.0,
    durationHours: 1.5,
    targetLabel: "Target 12-15",
  },
  {
    id: "t2",
    title: "Tugas Makalah Sistem Digital",
    course: "Sistem Digital",
    deadlineDate: 16,
    deadlineTime: "23:59",
    dayIndex: 2,
    startHour: 15.0,
    durationHours: 1.3,
    targetLabel: "Target 12-16",
  },
  {
    id: "t3",
    title: "Review Jurnal AI",
    course: "AI & Machine Learning",
    deadlineDate: 18,
    deadlineTime: "23:59",
    dayIndex: 4,
    startHour: 13.0,
    durationHours: 1.35,
    targetLabel: "Target 13-18",
  },
];

const BEBAN_HARIAN = [
  { day: "Senin", hours: 1.5, max: 8, status: "Optimal", high: false },
  { day: "Selasa", hours: 1.5, max: 8, status: "Optimal", high: false },
  { day: "Rabu", hours: 7.5, max: 8, status: "Beban Tinggi", high: true },
  { day: "Kamis", hours: 1.3, max: 8, status: "Optimal", high: false },
  { day: "Jum'at", hours: 2.0, max: 8, status: "Optimal", high: false },
  { day: "Sabtu", hours: 2.0, max: 8, status: "Optimal", high: false },
];

const DAYS_HEADER = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const WEEK_DAYS = [
  { label: "Senin", date: "14 Des" },
  { label: "Selasa", date: "15 Des" },
  { label: "Rabu", date: "16 Des" },
  { label: "Kamis", date: "17 Des" },
  { label: "Jumat", date: "18 Des" },
  { label: "Sabtu", date: "19 Des" },
];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

export default function KalenderAkademikTerpadu() {
  // Layer filter states
  const [layers, setLayers] = useState({
    kuliah: true,
    tugas: true,
    kegiatan: true,
  });

  // View & Selection states
  const [activeTab, setActiveTab] = useState<"all" | "month" | "week">("all");
  const [selectedDate, setSelectedDate] = useState<number>(16);
  const [tasks, setTasks] = useState<TugasItem[]>(DAFTAR_TUGAS);
  const [kegiatanList] = useState<KegiatanItem[]>([]);
  const [isOptimizing, setIsOptimizing] = useState(false);

  const toggleLayer = (key: keyof typeof layers) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleTaskDone = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  // Helper jumlah kuliah per tanggal di Desember 2026 (1 Des = Selasa)
  const getKuliahCountForDate = (day: number) => {
    const dayOfWeek = (day + 1) % 7; // 0=Min, 1=Sen, 2=Sel, 3=Rab, 4=Kam, 5=Jum, 6=Sab
    if (dayOfWeek === 0 || dayOfWeek === 2) return 0;
    if (dayOfWeek === 3) return 4;
    return 1;
  };

  const getBlockColors = (color: KuliahItem["color"]) => {
    const map = {
      amber: "bg-amber-500/15 border-l-amber-400 text-amber-100 border-amber-500/20",
      indigo: "bg-indigo-500/15 border-l-indigo-400 text-indigo-100 border-indigo-500/20",
      blue: "bg-blue-500/15 border-l-blue-400 text-blue-100 border-blue-500/20",
      purple: "bg-purple-500/15 border-l-purple-400 text-purple-100 border-purple-500/20",
      cyan: "bg-cyan-500/15 border-l-cyan-400 text-cyan-100 border-cyan-500/20",
      teal: "bg-teal-500/15 border-l-teal-400 text-teal-100 border-teal-500/20",
    };
    return map[color];
  };

  // Agenda Harian berdasarkan tanggal terpilih
  const selectedDayTugas = tasks.filter((t) => t.deadlineDate === selectedDate);
  const selectedDayKuliah =
    selectedDate === 16 ? JADWAL_MINGGUAN.filter((k) => k.dayIndex === 2) : JADWAL_MINGGUAN.slice(0, 2);

  return (
    <div className="min-h-screen bg-[#0B0D12] text-slate-100 p-4 md:p-6 font-sans">
      <div className="max-w-[1440px] mx-auto space-y-5">
        
        {/* 1. TOP CONTROL BAR: LAYER KALENDER & QUICK VIEW SWITCHER */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#11141D] border border-white/[0.07] rounded-2xl px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mr-1">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Layer Kalender:
            </span>

            <button
              onClick={() => toggleLayer("kuliah")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-2 ${
                layers.kuliah
                  ? "bg-blue-500/15 border-blue-500/35 text-blue-200"
                  : "bg-[#161A26] border-white/[0.06] text-slate-500"
              }`}
            >
              <span className={`w-2 h-2 rounded-sm ${layers.kuliah ? "bg-blue-400" : "bg-slate-600"}`} />
              Jadwal Kuliah
            </button>

            <button
              onClick={() => toggleLayer("tugas")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-2 ${
                layers.tugas
                  ? "bg-indigo-500/15 border-indigo-500/35 text-indigo-200"
                  : "bg-[#161A26] border-white/[0.06] text-slate-500"
              }`}
            >
              <span className={`w-2 h-2 rounded-sm ${layers.tugas ? "bg-indigo-400" : "bg-slate-600"}`} />
              Deadline Tugas
            </button>

            <button
              onClick={() => toggleLayer("kegiatan")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-2 ${
                layers.kegiatan
                  ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-200"
                  : "bg-[#161A26] border-white/[0.06] text-slate-500"
              }`}
            >
              <span className={`w-2 h-2 rounded-sm ${layers.kegiatan ? "bg-emerald-400" : "bg-slate-600"}`} />
              Kegiatan
            </button>
          </div>

          {/* View Mode Tabs */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#161A26] border border-white/[0.06] rounded-xl p-1">
              {[
                { id: "all", label: "Terpadu" },
                { id: "month", label: "Bulanan" },
                { id: "week", label: "Mingguan" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as "all" | "month" | "week")}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                    activeTab === tab.id
                      ? "bg-[#242B3D] text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* SUBTITLE */}
        <p className="text-xs text-slate-400 px-1">
          Pantau distribusi jam kuliah, tugas, dan kegiatan minggu ini secara real-time agar tetap seimbang ✨
        </p>

        {/* 2. TOP 4 KPI SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-4 hover:border-white/[0.14] transition">
            <p className="text-[11px] font-medium text-slate-400">Total Jam Terjadwal / Minggu</p>
            <p className="text-2xl font-semibold text-white mt-1.5">17.3 Jam</p>
            <p className="text-[11px] text-slate-500 mt-1">12.8j Kuliah · 4.5j Tugas & Kegiatan</p>
          </div>

          <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-4 hover:border-white/[0.14] transition">
            <p className="text-[11px] font-medium text-slate-400">Status Keseimbangan Beban</p>
            <p className="text-xl font-semibold text-emerald-400 mt-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Seimbang (Optimal)
            </p>
            <p className="text-[11px] text-slate-500 mt-1.5">Rata-rata 2.9 jam/hari · {tasks.length} tugas aktif</p>
          </div>

          <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-4 hover:border-white/[0.14] transition">
            <p className="text-[11px] font-medium text-slate-400">Deteksi Bentrok & Overload</p>
            <p className="text-xl font-semibold text-white mt-1.5">0 Bentrok · 1 Hari Padat</p>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
              Padat: Rabu (7.5j)
            </span>
          </div>

          <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-4 hover:border-white/[0.14] transition">
            <p className="text-[11px] font-medium text-slate-400">Slot Hari Paling Luang</p>
            <p className="text-xl font-semibold text-white mt-1.5">Kamis & Senin</p>
            <p className="text-[11px] text-slate-500 mt-1.5">Beban terendah (1.3j - 1.5j) — cocok untuk deep work</p>
          </div>
        </div>

        {/* 3. MAIN WORKSPACE: LEFT/CENTER (KALENDER BULANAN + MINGGUAN) & RIGHT SIDEBAR (AGENDA + BEBAN) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          
          {/* KOLOM KIRI / UTAMA (8 Kolom di layar besar) */}
          <div className="xl:col-span-8 space-y-5">
            
            {/* A. KALENDER BULANAN (7 KOLOM SIMETRIS) */}
            {(activeTab === "all" || activeTab === "month") && (
              <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      Desember 2026 <span className="text-xs font-normal text-slate-400">(Ringkasan Bulanan)</span>
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Klik tanggal untuk memperbarui panel Agenda Harian di sebelah kanan
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 bg-[#161A26] border border-white/[0.06] rounded-xl p-1">
                    <button className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition">
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setSelectedDate(16)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-200 hover:bg-white/5 transition"
                    >
                      Hari Ini
                    </button>
                    <button className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Header Nama Hari - Grid 7 Kolom Sama Lebar */}
                <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                  {DAYS_HEADER.map((day) => (
                    <div
                      key={day}
                      className="py-2 text-center text-[11px] font-medium text-slate-400 bg-[#161A26]/70 rounded-lg border border-white/[0.04]"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Grid Tanggal 1 - 31 (Simetris 7 Kolom) */}
                <div className="grid grid-cols-7 gap-1.5">
                  {/* Offset hari kosong awal bulan (1 Des 2026 = Selasa -> 2 slot kosong: Min, Sen) */}
                  <div className="min-h-[84px] rounded-xl bg-[#0D1017]/40 border border-white/[0.02]" />
                  <div className="min-h-[84px] rounded-xl bg-[#0D1017]/40 border border-white/[0.02]" />

                  {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                    const isSelected = selectedDate === day;
                    const isToday = day === 16;
                    const kuliahCount = getKuliahCountForDate(day);
                    const dayTasks = tasks.filter((t) => t.deadlineDate === day);

                    return (
                      <div
                        key={day}
                        onClick={() => setSelectedDate(day)}
                        className={`min-h-[84px] p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? "bg-indigo-500/[0.12] border-indigo-400/60 shadow-[0_0_20px_rgba(99,102,241,0.14)]"
                            : "bg-[#141824] border-white/[0.05] hover:border-white/[0.14] hover:bg-[#181D2B]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-semibold flex items-center justify-center ${
                                isToday
                                  ? "w-5 h-5 rounded-full bg-indigo-500 text-white text-[11px]"
                                  : "text-slate-200"
                              }`}
                            >
                              {day}
                            </span>
                          </div>

                          {layers.kuliah && kuliahCount > 0 && (
                            <p className="text-[10px] text-blue-300/90 mt-1 font-medium">
                              {kuliahCount} kuliah
                            </p>
                          )}

                          {layers.tugas &&
                            dayTasks.map((t) => (
                              <div
                                key={t.id}
                                className="mt-1 px-1.5 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/30 text-[9px] text-indigo-200 truncate"
                                title={t.title}
                              >
                                • {t.title}
                              </div>
                            ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* B. KALENDER JADWAL MINGGUAN (08:00 - 18:00) */}
            {(activeTab === "all" || activeTab === "week") && (
              <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5 overflow-x-auto">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-indigo-400" />
                    <h2 className="text-base font-semibold text-white">
                      Kalender Jadwal Mingguan (08:00 - 18:00)
                    </h2>
                  </div>
                  <span className="text-[11px] text-slate-400">14 Des – 19 Des 2026</span>
                </div>

                <div className="min-w-[720px]">
                  {/* Header Hari Minggu Ini */}
                  <div className="grid grid-cols-[60px_repeat(6,1fr)] border-b border-white/[0.07] pb-2.5">
                    <div />
                    {WEEK_DAYS.map((d, idx) => (
                      <div
                        key={d.label}
                        className={`text-center text-xs font-medium ${
                          idx === 2 ? "text-indigo-300" : "text-slate-300"
                        }`}
                      >
                        {d.label}{" "}
                        <span className="text-[10px] text-slate-500 font-normal">{d.date}</span>
                      </div>
                    ))}
                  </div>

                  {/* Time Grid */}
                  <div className="relative grid grid-cols-[60px_repeat(6,1fr)]">
                    {/* Kolom Jam Kiri */}
                    <div className="divide-y divide-white/[0.04]">
                      {HOURS.map((hour) => (
                        <div
                          key={hour}
                          className="h-14 pr-3 flex items-start justify-end pt-1 text-[10px] text-slate-500"
                        >
                          {String(hour).padStart(2, "0")}:00
                        </div>
                      ))}
                    </div>

                    {/* 6 Kolom Hari (Senin - Sabtu) */}
                    {WEEK_DAYS.map((day, dayIdx) => (
                      <div
                        key={day.label}
                        className={`relative border-l border-white/[0.05] divide-y divide-white/[0.04] ${
                          dayIdx === 2 ? "bg-indigo-500/[0.02]" : ""
                        }`}
                      >
                        {HOURS.map((h) => (
                          <div key={h} className="h-14" />
                        ))}

                        {/* Blok Jadwal Kuliah */}
                        {layers.kuliah &&
                          JADWAL_MINGGUAN.filter((k) => k.dayIndex === dayIdx).map((item) => {
                            const topPx = (item.startHour - 8) * 56;
                            const heightPx = item.durationHours * 56 - 4;
                            return (
                              <div
                                key={item.id}
                                style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                                className={`absolute left-1.5 right-1.5 rounded-lg border border-l-[3px] p-2 overflow-hidden transition hover:brightness-110 ${getBlockColors(
                                  item.color
                                )}`}
                              >
                                <p className="text-[10px] opacity-75 leading-tight">{item.time}</p>
                                <p className="text-[11px] font-semibold leading-snug truncate mt-0.5">
                                  {item.title}
                                </p>
                                <p className="text-[10px] opacity-70 truncate">{item.room}</p>
                              </div>
                            );
                          })}

                        {/* Blok Target Tugas */}
                        {layers.tugas &&
                          tasks
                            .filter((t) => t.dayIndex === dayIdx)
                            .map((task) => {
                              const topPx = (task.startHour - 8) * 56;
                              const heightPx = task.durationHours * 56 - 4;
                              return (
                                <div
                                  key={task.id}
                                  style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                                  className="absolute left-1.5 right-1.5 rounded-lg border border-dashed border-indigo-400/50 bg-[#1B2032]/90 p-2 overflow-hidden"
                                >
                                  <p className="text-[9px] text-indigo-300 font-medium">
                                    {task.targetLabel}
                                  </p>
                                  <p className="text-[11px] font-medium text-slate-200 leading-tight truncate mt-0.5">
                                    Tugas: {task.title}
                                  </p>
                                </div>
                              );
                            })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* KOLOM KANAN: AGENDA HARIAN + PENYEIMBANG BEBAN + AI (4 Kolom di layar besar) */}
          <div className="xl:col-span-4 space-y-5">
            
            {/* 1. PANEL AGENDA HARIAN */}
            <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5">
              <p className="text-[10px] font-semibold tracking-wider text-indigo-400 uppercase">
                Agenda Harian
              </p>
              <h3 className="text-lg font-semibold text-white mt-0.5">
                {selectedDate === 16 ? "Rabu, 16 Desember 2026" : `${selectedDate} Desember 2026`}
              </h3>
              <p className="text-xs text-slate-400">Jadwal & agenda hari ini</p>

              {/* Jadwal Kuliah Harian */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-blue-400" />
                    Jadwal Kuliah ({selectedDayKuliah.length})
                  </span>
                  <button className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5">
                    <Plus className="w-3 h-3" /> Kuliah
                  </button>
                </div>

                <div className="space-y-2">
                  {selectedDayKuliah.map((k) => (
                    <div
                      key={k.id}
                      className="p-3 rounded-xl bg-[#161A26] border border-white/[0.06] flex items-center justify-between group hover:border-white/[0.14] transition"
                    >
                      <div>
                        <p className="text-xs font-medium text-white">{k.title}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {k.time} • {k.room}
                        </p>
                      </div>
                      <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/5 transition">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Deadline Tugas Harian */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                    Deadline Tugas ({selectedDayTugas.length})
                  </span>
                  <button className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5">
                    <Plus className="w-3 h-3" /> Tugas
                  </button>
                </div>

                {selectedDayTugas.length > 0 ? (
                  <div className="space-y-2">
                    {selectedDayTugas.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => toggleTaskDone(t.id)}
                        className="p-3 rounded-xl bg-[#161A26] border border-white/[0.06] flex items-start gap-2.5 cursor-pointer hover:border-indigo-500/30 transition"
                      >
                        <input
                          type="checkbox"
                          checked={!!t.completed}
                          onChange={() => {}}
                          className="mt-0.5 rounded border-slate-600 bg-slate-800 text-indigo-500 focus:ring-0"
                        />
                        <div>
                          <p
                            className={`text-xs font-medium ${
                              t.completed ? "line-through text-slate-500" : "text-white"
                            }`}
                          >
                            {t.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {t.course} • {t.deadlineTime}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[#141824] border border-white/[0.04] text-[11px] text-slate-500">
                    Tidak ada deadline tugas pada tanggal ini.
                  </div>
                )}
              </div>

              {/* Kegiatan & Agenda */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-300">
                    Kegiatan & Agenda ({kegiatanList.length})
                  </span>
                  <button className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5">
                    <Plus className="w-3 h-3" /> Kegiatan
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-[#141824] border border-white/[0.04] text-[11px] text-slate-500">
                  Belum ada kegiatan terjadwal.
                </div>
              </div>
            </div>

            {/* 2. PENYEIMBANG BEBAN HARIAN */}
            <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
                  Penyeimbang Beban Harian
                </h3>
              </div>

              <div className="space-y-3">
                {BEBAN_HARIAN.map((item) => {
                  const pct = Math.min((item.hours / item.max) * 100, 100);
                  return (
                    <div key={item.day} className="grid grid-cols-[54px_1fr_32px_74px] items-center gap-2.5 text-xs">
                      <span className="text-slate-300 text-[11px]">{item.day}</span>
                      <div className="h-2 rounded-full bg-[#1A1F2E] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full transition-all ${
                            item.high ? "bg-amber-400" : "bg-indigo-400"
                          }`}
                        />
                      </div>
                      <span className="text-[11px] text-slate-400 text-right">{item.hours}j</span>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-md text-center border ${
                          item.high
                            ? "bg-amber-500/10 text-amber-300 border-amber-500/25"
                            : "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. DETEKSI BENTROK & REKOMENDASI AI */}
            <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  Deteksi Bentrok & Slot Kosong
                </h3>
                <div className="mt-2.5 space-y-1.5 text-[11px]">
                  <p className="text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    Bebas bentrok jadwal kuliah utama
                  </p>
                  <p className="text-amber-300/90 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    Rabu memiliki beban tinggi — hindari menambah tugas baru di hari tersebut.
                  </p>
                  <p className="text-slate-400 pt-1">
                    Rekomendasi Slot Fokus: <span className="text-slate-200 font-medium">Kamis 14:00–16:00</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.06]">
                <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Rekomendasi Penjadwalan AI
                </h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  Susun pembagian waktu belajar otomatis berdasarkan deadline tugas dan slot luang minggu ini.
                </p>
                <button
                  onClick={() => setIsOptimizing(!isOptimizing)}
                  className="mt-3 w-full py-2 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-200 text-xs font-medium transition flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isOptimizing ? "Jadwal Belajar Dioptimalkan ✓" : "Optimalkan Beban (AI)"}
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}