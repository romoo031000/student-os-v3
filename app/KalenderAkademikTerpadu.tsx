"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Zap, Plus, Pencil, Trash2, AlertTriangle, MapPin } from "lucide-react";

type Task = { id: string; title: string; course: string; due: string; priority: "low" | "medium" | "high"; status: "todo" | "doing" | "done" };
type Schedule = { id: string; title: string; lecturer: string; room: string; day: number; start: string; end: string; color: string };
type Activity = { id: string; title: string; category: string; date: string; start: string; end: string; place: string; remind: number; done: boolean };

interface Props {
  schedules: Schedule[];
  tasks: Task[];
  activities: Activity[];
  catColors: Record<string, string>;
  onAddClass: () => void;
  onEditClass: (s: Schedule) => void;
  onDeleteClass: (id: string) => void;
  onAddActivity: (presetDate?: string) => void;
  onEditActivity: (a: Activity) => void;
  onDeleteActivity: (id: string) => void;
  onToggleActivity: (id: string) => void;
  onAddTask: (presetDate?: string) => void;
  onToggleTask: (id: string) => void;
  onNotice?: (m: string) => void;
}

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const DAYS_HEADER = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const HOUR_PX = 44;
const OVERLOAD_HOURS = 6;

const toIso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const parseIso = (s: string) => new Date(s + "T00:00:00");
const toMin = (t: string) => { const [h, m] = (t || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const dur = (s: string, e: string) => Math.max(0, toMin(e) - toMin(s));
const tint = (c: string, a: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c + a : "rgba(113,150,255,.2)");
const solid = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#7196ff");
const fmtH = (min: number) => (Math.round((min / 60) * 10) / 10).toString().replace(".", ",") + "j";

export default function KalenderAkademikTerpadu({
  schedules, tasks, activities, catColors,
  onAddClass, onEditClass, onDeleteClass, onAddActivity, onEditActivity, onDeleteActivity,
  onToggleActivity, onAddTask, onToggleTask, onNotice,
}: Props) {
  const today = useMemo(() => new Date(), []);
  const todayIso = toIso(today);
  const [layers, setLayers] = useState({ kuliah: true, tugas: true, kegiatan: true });
  const [tab, setTab] = useState<"all" | "month" | "week">("all");
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [sel, setSel] = useState(todayIso);

  const actColor = (a: Activity) => catColors[a.category] || "#91a0b8";

  const itemsFor = (iso: string) => {
    const dow = parseIso(iso).getDay();
    return {
      classes: layers.kuliah ? schedules.filter((s) => s.day === dow).sort((a, b) => a.start.localeCompare(b.start)) : [],
      dayTasks: layers.tugas ? tasks.filter((t) => t.due === iso) : [],
      acts: layers.kegiatan ? activities.filter((a) => a.date === iso).sort((a, b) => a.start.localeCompare(b.start)) : [],
    };
  };

  // Beban & bentrok per tanggal (selalu dihitung dari semua data, tidak terpengaruh filter layer)
  const statsFor = (iso: string) => {
    const dow = parseIso(iso).getDay();
    const ev = [
      ...schedules.filter((s) => s.day === dow).map((s) => ({ s: toMin(s.start), e: toMin(s.end), k: "k" as const })),
      ...activities.filter((a) => a.date === iso).map((a) => ({ s: toMin(a.start), e: toMin(a.end), k: "a" as const })),
    ];
    const classMin = ev.filter((x) => x.k === "k").reduce((n, x) => n + Math.max(0, x.e - x.s), 0);
    const actMin = ev.filter((x) => x.k === "a").reduce((n, x) => n + Math.max(0, x.e - x.s), 0);
    let conflicts = 0;
    for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length; j++) if (ev[i].s < ev[j].e && ev[j].s < ev[i].e) conflicts++;
    return { classMin, actMin, total: classMin + actMin, conflicts };
  };

  // Minggu (Senin–Minggu) dari tanggal terpilih
  const weekDays = useMemo(() => {
    const d = parseIso(sel);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [sel]);
  const weekStats = weekDays.map((d) => ({ d, iso: toIso(d), ...statsFor(toIso(d)) }));
  const weekClassMin = weekStats.reduce((n, x) => n + x.classMin, 0);
  const weekActMin = weekStats.reduce((n, x) => n + x.actMin, 0);
  const weekConflicts = weekStats.reduce((n, x) => n + x.conflicts, 0);
  const busy = weekStats.filter((x) => x.total / 60 >= OVERLOAD_HOURS);
  const freeSorted = [...weekStats].sort((a, b) => a.total - b.total);
  const activeTasks = tasks.filter((t) => t.status !== "done").length;
  const weekTasks = tasks.filter((t) => t.status !== "done" && weekStats.some((x) => x.iso === t.due)).length;

  // Rentang jam untuk tampilan mingguan
  const [minHour, maxHour] = useMemo(() => {
    let lo = 8 * 60, hi = 17 * 60;
    schedules.forEach((s) => { lo = Math.min(lo, toMin(s.start)); hi = Math.max(hi, toMin(s.end)); });
    activities.forEach((a) => { lo = Math.min(lo, toMin(a.start)); hi = Math.max(hi, toMin(a.end)); });
    return [Math.floor(lo / 60), Math.min(24, Math.ceil(hi / 60))];
  }, [schedules, activities]);
  const hours = Array.from({ length: maxHour - minHour }, (_, i) => minHour + i);

  // Sel bulanan
  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)] as (number | null)[];
  }, [month]);

  const goMonth = (delta: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
  const goToday = () => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSel(todayIso); };
  const goWeek = (delta: number) => { const d = parseIso(sel); const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta * 7); setSel(toIso(n)); setMonth(new Date(n.getFullYear(), n.getMonth(), 1)); };
  const pick = (iso: string) => { setSel(iso); };

  const selData = itemsFor(sel);
  const selStats = statsFor(sel);
  const selDate = parseIso(sel);

  const layerBtn = (key: keyof typeof layers, label: string, on: string, dot: string) => (
    <button key={key} onClick={() => setLayers((p) => ({ ...p, [key]: !p[key] }))}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-2 ${layers[key] ? on : "bg-[#161A26] border-white/[0.06] text-slate-500"}`}>
      <span className={`w-2 h-2 rounded-sm ${layers[key] ? dot : "bg-slate-600"}`} />{label}
    </button>
  );
  const smallBtn = "px-2 py-1 rounded-md text-[10px] font-medium border border-white/10 bg-[#161A26] text-slate-200 hover:bg-white/10 transition flex items-center gap-1";

  return (
    <div className="text-slate-100 font-sans">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Kontrol atas */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#11141D] border border-white/[0.07] rounded-2xl px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mr-1"><Zap className="w-3.5 h-3.5 text-amber-400" />Layer Kalender:</span>
            {layerBtn("kuliah", "Jadwal Kuliah", "bg-blue-500/15 border-blue-500/35 text-blue-200", "bg-blue-400")}
            {layerBtn("tugas", "Deadline Tugas", "bg-indigo-500/15 border-indigo-500/35 text-indigo-200", "bg-indigo-400")}
            {layerBtn("kegiatan", "Kegiatan", "bg-emerald-500/15 border-emerald-500/35 text-emerald-200", "bg-emerald-400")}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#161A26] border border-white/[0.06] rounded-xl p-1">
              {([["all", "Terpadu"], ["month", "Bulanan"], ["week", "Mingguan"]] as const).map(([id, label]) => (
                <button key={id} onClick={() => setTab(id)} className={`px-3 py-1 rounded-lg text-xs font-medium transition ${tab === id ? "bg-[#242B3D] text-white shadow-sm" : "text-slate-400 hover:text-slate-200"}`}>{label}</button>
              ))}
            </div>
            <button className={smallBtn} onClick={onAddClass}><Plus className="w-3 h-3" />Kuliah</button>
            <button className={smallBtn} onClick={() => onAddTask(sel)}><Plus className="w-3 h-3" />Tugas</button>
            <button className={smallBtn} onClick={() => onAddActivity(sel)}><Plus className="w-3 h-3" />Kegiatan</button>
          </div>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-4">
            <p className="text-[11px] font-medium text-slate-400">Total Jam Terjadwal / Minggu</p>
            <p className="text-2xl font-semibold text-white mt-1.5">{fmtH(weekClassMin + weekActMin)}</p>
            <p className="text-[11px] text-slate-500 mt-1">{fmtH(weekClassMin)} Kuliah · {fmtH(weekActMin)} Kegiatan</p>
          </div>
          <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-4">
            <p className="text-[11px] font-medium text-slate-400">Status Keseimbangan Beban</p>
            <p className={`text-xl font-semibold mt-1.5 flex items-center gap-2 ${busy.length ? "text-amber-300" : "text-emerald-400"}`}>
              <span className={`w-2 h-2 rounded-full animate-pulse ${busy.length ? "bg-amber-400" : "bg-emerald-400"}`} />
              {busy.length ? "Ada Hari Padat" : "Seimbang (Optimal)"}
            </p>
            <p className="text-[11px] text-slate-500 mt-1.5">Rata-rata {fmtH((weekClassMin + weekActMin) / 7)}/hari · {activeTasks} tugas aktif ({weekTasks} minggu ini)</p>
          </div>
          <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-4">
            <p className="text-[11px] font-medium text-slate-400">Deteksi Bentrok & Overload</p>
            <p className="text-xl font-semibold text-white mt-1.5">{weekConflicts} Bentrok · {busy.length} Hari Padat</p>
            {busy.length > 0 && <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">Padat: {busy.map((b) => DAY_NAMES[b.d.getDay()] + " (" + fmtH(b.total) + ")").join(", ")}</span>}
          </div>
          <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-4">
            <p className="text-[11px] font-medium text-slate-400">Slot Hari Paling Luang</p>
            <p className="text-xl font-semibold text-white mt-1.5">{freeSorted.slice(0, 2).map((x) => DAY_NAMES[x.d.getDay()]).join(" & ")}</p>
            <p className="text-[11px] text-slate-500 mt-1.5">Beban terendah ({fmtH(freeSorted[0].total)} – {fmtH(freeSorted[1].total)}) — cocok untuk deep work</p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 space-y-5">
            {/* Bulanan */}
            {(tab === "all" || tab === "month") && (
              <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-white">{MONTHS[month.getMonth()]} {month.getFullYear()} <span className="text-xs font-normal text-slate-400">(Ringkasan Bulanan)</span></h2>
                    <p className="text-[11px] text-slate-500">Klik tanggal untuk membuka Agenda Harian di sebelah kanan</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#161A26] border border-white/[0.06] rounded-xl p-1">
                    <button aria-label="Bulan sebelumnya" onClick={() => goMonth(-1)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"><ChevronLeft className="w-3.5 h-3.5" /></button>
                    <button onClick={goToday} className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-200 hover:bg-white/5 transition">Hari Ini</button>
                    <button aria-label="Bulan berikutnya" onClick={() => goMonth(1)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"><ChevronRight className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                  {DAYS_HEADER.map((d) => <div key={d} className="py-2 text-center text-[11px] font-medium text-slate-400 bg-[#161A26]/70 rounded-lg border border-white/[0.04]">{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {cells.map((day, i) => {
                    if (day === null) return <div key={"e" + i} className="min-h-[84px] rounded-xl bg-[#0D1017]/40 border border-white/[0.02]" />;
                    const iso = toIso(new Date(month.getFullYear(), month.getMonth(), day));
                    const it = itemsFor(iso);
                    const isSel = iso === sel, isToday = iso === todayIso;
                    return (
                      <div key={iso} onClick={() => pick(iso)}
                        className={`min-h-[84px] p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${isSel ? "bg-indigo-500/[0.12] border-indigo-400/60 shadow-[0_0_20px_rgba(99,102,241,0.14)]" : "bg-[#141824] border-white/[0.05] hover:border-white/[0.14] hover:bg-[#181D2B]"}`}>
                        <span className={`text-xs font-semibold ${isToday ? "inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-500 text-white" : "text-slate-200"}`}>{day}</span>
                        <div className="space-y-0.5 mt-1">
                          {it.classes.length > 0 && <div className="text-[9px] text-blue-300 bg-blue-500/10 rounded px-1 py-0.5 truncate">{it.classes.length} kuliah</div>}
                          {it.dayTasks.length > 0 && <div className="text-[9px] text-indigo-300 bg-indigo-500/10 rounded px-1 py-0.5 truncate">{it.dayTasks.length} tugas</div>}
                          {it.acts.length > 0 && <div className="text-[9px] text-emerald-300 bg-emerald-500/10 rounded px-1 py-0.5 truncate">{it.acts.length} kegiatan</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mingguan */}
            {(tab === "all" || tab === "week") && (
              <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-white">Jadwal Mingguan <span className="text-xs font-normal text-slate-400">({weekDays[0].getDate()} {MONTHS[weekDays[0].getMonth()].slice(0, 3)} – {weekDays[6].getDate()} {MONTHS[weekDays[6].getMonth()].slice(0, 3)} {weekDays[6].getFullYear()})</span></h2>
                    <p className="text-[11px] text-slate-500">Klik blok kuliah atau kegiatan untuk mengubahnya</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#161A26] border border-white/[0.06] rounded-xl p-1">
                    <button aria-label="Minggu sebelumnya" onClick={() => goWeek(-1)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"><ChevronLeft className="w-3.5 h-3.5" /></button>
                    <button onClick={goToday} className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-200 hover:bg-white/5 transition">Minggu Ini</button>
                    <button aria-label="Minggu berikutnya" onClick={() => goWeek(1)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"><ChevronRight className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <div style={{ minWidth: 720 }}>
                    <div className="grid" style={{ gridTemplateColumns: "44px repeat(7, minmax(0, 1fr))" }}>
                      <div />
                      {weekDays.map((d) => {
                        const iso = toIso(d); const it = itemsFor(iso);
                        return (
                          <div key={iso} onClick={() => pick(iso)} className={`px-1 pb-2 text-center cursor-pointer ${iso === sel ? "text-indigo-300" : "text-slate-300"}`}>
                            <div className="text-[11px] font-medium">{DAY_NAMES[d.getDay()]}</div>
                            <div className={`text-[10px] ${iso === todayIso ? "text-indigo-400 font-semibold" : "text-slate-500"}`}>{d.getDate()} {MONTHS[d.getMonth()].slice(0, 3)}</div>
                            {it.dayTasks.slice(0, 2).map((t) => <div key={t.id} className={`mt-1 text-[9px] truncate rounded px-1 py-0.5 bg-indigo-500/15 text-indigo-200 ${t.status === "done" ? "line-through opacity-60" : ""}`} title={t.title}>⏰ {t.title}</div>)}
                            {it.dayTasks.length > 2 && <div className="text-[9px] text-slate-500">+{it.dayTasks.length - 2} tugas</div>}
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid" style={{ gridTemplateColumns: "44px repeat(7, minmax(0, 1fr))" }}>
                      <div>{hours.map((h) => <div key={h} style={{ height: HOUR_PX }} className="text-[10px] text-slate-500 pr-1 text-right">{String(h).padStart(2, "0")}:00</div>)}</div>
                      {weekDays.map((d) => {
                        const iso = toIso(d); const it = itemsFor(iso);
                        return (
                          <div key={iso} className={`relative border-l border-white/[0.05] ${iso === sel ? "bg-indigo-500/[0.04]" : ""}`} style={{ height: hours.length * HOUR_PX }}>
                            {hours.map((h, i) => <div key={h} className="absolute left-0 right-0 border-t border-white/[0.04]" style={{ top: i * HOUR_PX }} />)}
                            {it.classes.map((s) => {
                              const top = ((toMin(s.start) - minHour * 60) / 60) * HOUR_PX, h = Math.max((dur(s.start, s.end) / 60) * HOUR_PX, 22);
                              return (
                                <div key={s.id} onClick={() => onEditClass(s)} title={`${s.title} · ${s.start}-${s.end}`} className="absolute left-0.5 right-0.5 rounded-md px-1.5 py-1 overflow-hidden cursor-pointer text-[10px] leading-tight border-l-2 hover:brightness-125"
                                  style={{ top, height: h, background: tint(s.color, "26"), borderLeftColor: solid(s.color) }}>
                                  <div className="font-semibold text-slate-100 truncate">{s.title}</div>
                                  <div className="text-slate-400 truncate">{s.start}–{s.end} · {s.room}</div>
                                </div>
                              );
                            })}
                            {it.acts.map((a) => {
                              const top = ((toMin(a.start) - minHour * 60) / 60) * HOUR_PX, h = Math.max((dur(a.start, a.end) / 60) * HOUR_PX, 22);
                              return (
                                <div key={a.id} onClick={() => onEditActivity(a)} title={`${a.title} · ${a.start}-${a.end}`} className={`absolute left-2 right-0.5 rounded-md px-1.5 py-1 overflow-hidden cursor-pointer text-[10px] leading-tight border border-dashed hover:brightness-125 ${a.done ? "opacity-50" : ""}`}
                                  style={{ top, height: h, background: tint(actColor(a), "22"), borderColor: solid(actColor(a)) }}>
                                  <div className={`font-semibold text-slate-100 truncate ${a.done ? "line-through" : ""}`}>{a.title}</div>
                                  <div className="text-slate-400 truncate">{a.start}–{a.end}</div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar kanan */}
          <div className="xl:col-span-4 space-y-5">
            <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5">
              <p className="text-[11px] text-slate-400">Agenda Harian</p>
              <h3 className="text-lg font-semibold text-white mt-0.5">{DAY_NAMES[selDate.getDay()]}, {selDate.getDate()} {MONTHS[selDate.getMonth()]} {selDate.getFullYear()}</h3>
              <p className="text-[11px] text-slate-500 mb-3">Beban hari ini: {fmtH(selStats.total)}{selStats.conflicts > 0 && <span className="ml-2 text-amber-300 inline-flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{selStats.conflicts} bentrok</span>}</p>

              {!selData.classes.length && !selData.dayTasks.length && !selData.acts.length && <p className="text-xs text-slate-500 py-4">Tidak ada agenda di tanggal ini. Gunakan tombol + di atas untuk menambah.</p>}

              {selData.classes.length > 0 && <div className="space-y-2 mb-4">
                <p className="text-[11px] font-medium text-blue-300">Jadwal Kuliah</p>
                {selData.classes.map((s) => (
                  <div key={s.id} className="rounded-lg border-l-2 px-3 py-2 text-xs" style={{ background: tint(s.color, "1f"), borderLeftColor: solid(s.color) }}>
                    <div className="flex justify-between gap-2"><b className="text-slate-100">{s.title}</b>
                      <span className="flex gap-1">
                        <button aria-label="Edit kuliah" onClick={() => onEditClass(s)} className="text-slate-400 hover:text-white"><Pencil className="w-3 h-3" /></button>
                        <button aria-label="Hapus kuliah" onClick={() => { if (window.confirm('Hapus jadwal "' + s.title + '" dari semua minggu?')) { onDeleteClass(s.id); onNotice?.("Jadwal kuliah dihapus."); } }} className="text-slate-400 hover:text-red-300"><Trash2 className="w-3 h-3" /></button>
                      </span></div>
                    <div className="text-slate-400 flex items-center gap-1 mt-0.5">{s.start}–{s.end} · <MapPin className="w-3 h-3" />{s.room}{s.lecturer ? " · " + s.lecturer : ""}</div>
                  </div>
                ))}
              </div>}

              {selData.dayTasks.length > 0 && <div className="space-y-2 mb-4">
                <p className="text-[11px] font-medium text-indigo-300">Deadline Tugas</p>
                {selData.dayTasks.map((t) => (
                  <label key={t.id} className="flex items-start gap-2 rounded-lg bg-indigo-500/10 px-3 py-2 text-xs cursor-pointer">
                    <input type="checkbox" checked={t.status === "done"} onChange={() => onToggleTask(t.id)} className="mt-0.5 accent-indigo-500" />
                    <span className="flex-1"><b className={`text-slate-100 ${t.status === "done" ? "line-through opacity-60" : ""}`}>{t.title}</b><br /><span className="text-slate-400">{t.course} · prioritas {t.priority === "high" ? "tinggi" : t.priority === "medium" ? "sedang" : "rendah"}</span></span>
                  </label>
                ))}
              </div>}

              {selData.acts.length > 0 && <div className="space-y-2">
                <p className="text-[11px] font-medium text-emerald-300">Kegiatan</p>
                {selData.acts.map((a) => (
                  <div key={a.id} className="rounded-lg px-3 py-2 text-xs border border-dashed" style={{ background: tint(actColor(a), "1a"), borderColor: solid(actColor(a)) }}>
                    <div className="flex justify-between gap-2 items-start">
                      <label className="flex items-start gap-2 cursor-pointer"><input type="checkbox" checked={a.done} onChange={() => onToggleActivity(a.id)} className="mt-0.5 accent-emerald-500" /><b className={`text-slate-100 ${a.done ? "line-through opacity-60" : ""}`}>{a.title}</b></label>
                      <span className="flex gap-1">
                        <button aria-label="Edit kegiatan" onClick={() => onEditActivity(a)} className="text-slate-400 hover:text-white"><Pencil className="w-3 h-3" /></button>
                        <button aria-label="Hapus kegiatan" onClick={() => { if (window.confirm('Hapus kegiatan "' + a.title + '"?')) { onDeleteActivity(a.id); onNotice?.("Kegiatan dihapus."); } }} className="text-slate-400 hover:text-red-300"><Trash2 className="w-3 h-3" /></button>
                      </span>
                    </div>
                    <div className="text-slate-400 mt-0.5">{a.start}–{a.end} · {a.category}{a.place ? " · " + a.place : ""}</div>
                  </div>
                ))}
              </div>}
            </div>

            <div className="bg-[#11141D] border border-white/[0.07] rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-white mb-3">Beban Harian Minggu Ini</h3>
              <div className="space-y-2.5">
                {weekStats.map((x) => {
                  const hrs = x.total / 60, high = hrs >= OVERLOAD_HOURS;
                  return (
                    <div key={x.iso} onClick={() => pick(x.iso)} className="cursor-pointer">
                      <div className="flex justify-between text-[11px] mb-1"><span className="text-slate-300">{DAY_NAMES[x.d.getDay()]}</span><span className={high ? "text-amber-300" : "text-slate-400"}>{fmtH(x.total)} · {high ? "Beban Tinggi" : "Optimal"}</span></div>
                      <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden"><div className={`h-full rounded-full ${high ? "bg-amber-400" : "bg-indigo-400"}`} style={{ width: Math.min(100, (hrs / 8) * 100) + "%" }} /></div>
                    </div>
                  );
                })}
              </div>
              {busy.length > 0 && <p className="text-[11px] text-slate-400 mt-3">Saran: pindahkan sebagian kegiatan dari {DAY_NAMES[busy[0].d.getDay()]} ke {DAY_NAMES[freeSorted[0].d.getDay()]} yang lebih luang.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}