'use client';
import React, { useMemo } from 'react';
import { Plus, Sparkles, CalendarDays, Clock3, Trash2, BookOpen } from 'lucide-react';

export type JmSchedule = { id: string; title: string; lecturer: string; room: string; day: number; start: string; end: string; color: string };
export type JmActivity = { id: string; title: string; category: string; date: string; start: string; end: string; place: string; remind: number; done: boolean };
export type JmTask = { id: string; title: string; course: string; due: string; priority: 'low' | 'medium' | 'high'; status: 'todo' | 'doing' | 'done' };

type Props = {
    schedules: JmSchedule[];
    activities: JmActivity[];
    tasks: JmTask[];
    catColors: Record<string, string>;
    onAddClass: () => void;
    onAddActivity: () => void;
    onEditClass: (s: JmSchedule) => void;
    onDeleteClass: (id: string) => void;
    onEditActivity: (a: JmActivity) => void;
    setActivities: React.Dispatch<React.SetStateAction<JmActivity[]>>;
    onNotice: (m: string) => void;
};

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const STUDY_CAT = 'Belajar';
const TASK_MIN = { high: 120, medium: 90, low: 60 } as const; // estimasi waktu pengerjaan tugas
const WIN_START = 8 * 60, WIN_END = 18 * 60; // jendela pencarian slot kosong
const MIN_GAP = 60; // slot kosong minimal (menit)
const HOUR_H = 54;
const HEAVY_MIN = 330, OVERLOAD_MIN = 360; // ambang hari padat / overload (menit)

const toMin = (t: string) => { const [h, m] = (t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const hrs = (m: number) => Math.round(m / 6) / 10;
const fmt = (m: number) => String(hrs(m)).replace('.', ',');
const dayName = (isoDate: string) => DAYS[(new Date(isoDate + 'T00:00:00').getDay() + 6) % 7];
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const endOf = (a: { start: string; end: string }) => (a.end && toMin(a.end) > toMin(a.start) ? toMin(a.end) : toMin(a.start) + 60);
const level = (m: number): [string, string] => m < 180 ? ['Ringan', 'light'] : m <= 270 ? ['Optimal', 'ok'] : m < OVERLOAD_MIN ? ['Normal', 'mid'] : ['Beban Tinggi', 'high'];

type DayModel = {
    i: number; date: string;
    classes: JmSchedule[]; acts: JmActivity[];
    lectureMin: number; studyMin: number; taskMin: number; total: number;
    clashes: number; gaps: [number, number][]; freeMin: number;
};

export default function JadwalMingguan({ schedules, activities, tasks, catColors, onAddClass, onAddActivity, onEditClass, onDeleteClass, onEditActivity, setActivities, onNotice }: Props) {
    const model = useMemo(() => {
        const now = new Date();
        const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
        const days: DayModel[] = DAYS.map((_, i) => {
            const date = iso(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
            const classes = schedules.filter(s => s.day === i + 1).sort((a, b) => a.start.localeCompare(b.start));
            const acts = activities.filter(a => a.date === date && !a.done).sort((a, b) => a.start.localeCompare(b.start));
            const lectureMin = classes.reduce((n, s) => n + Math.max(0, toMin(s.end) - toMin(s.start)), 0);
            const studyMin = acts.filter(a => a.category === STUDY_CAT).reduce((n, a) => n + (endOf(a) - toMin(a.start)), 0);
            const taskMin = tasks.filter(t => t.status !== 'done' && t.due === date).reduce((n, t) => n + TASK_MIN[t.priority], 0);
            const busy: [number, number][] = [
                ...classes.map(s => [toMin(s.start), toMin(s.end)] as [number, number]),
                ...acts.map(a => [toMin(a.start), endOf(a)] as [number, number]),
            ].sort((a, b) => a[0] - b[0]);
            let clashes = 0;
            for (let x = 0; x < busy.length; x++) for (let y = x + 1; y < busy.length; y++) if (busy[y][0] < busy[x][1] && busy[x][0] < busy[y][1]) clashes++;
            const gaps: [number, number][] = [];
            let cur = WIN_START, free = 0;
            for (const [s, e] of busy) {
                if (s > cur) { const g: [number, number] = [cur, Math.min(s, WIN_END)]; if (g[1] > g[0]) { free += g[1] - g[0]; if (g[1] - g[0] >= MIN_GAP) gaps.push(g); } }
                cur = Math.max(cur, e);
                if (cur >= WIN_END) break;
            }
            if (cur < WIN_END) { free += WIN_END - cur; if (WIN_END - cur >= MIN_GAP) gaps.push([cur, WIN_END]); }
            return { i, date, classes, acts, lectureMin, studyMin, taskMin, total: lectureMin + studyMin + taskMin, clashes, gaps, freeMin: free };
        });
        const lecture = days.reduce((n, d) => n + d.lectureMin, 0);
        const self = days.reduce((n, d) => n + d.studyMin + d.taskMin, 0);
        const free = days.reduce((n, d) => n + d.gaps.reduce((m, g) => m + g[1] - g[0], 0), 0);
        const rest = days.reduce((n, d) => n + d.freeMin, 0);
        const clashes = days.reduce((n, d) => n + d.clashes, 0);
        const overload = days.filter(d => d.total >= OVERLOAD_MIN);
        const heavy = [...days].sort((a, b) => b.total - a.total)[0];
        const spread = Math.max(...days.map(d => d.total)) - Math.min(...days.map(d => d.total));
        // minMin & maxMin untuk rentang jam kalender
        const all = [...schedules.filter(s => s.day >= 1 && s.day <= 6).map(s => [toMin(s.start), toMin(s.end)]), ...days.flatMap(d => d.acts.map(a => [toMin(a.start), endOf(a)]))];
        const minH = Math.min(8, ...all.map(x => Math.floor(x[0] / 60)));
        const maxH = Math.max(18, ...all.map(x => Math.ceil(x[1] / 60)));
        const slots = days.flatMap(d => d.gaps.map(g => ({ d, g, len: g[1] - g[0] })))
            .sort((a, b) => a.d.total - b.d.total || b.len - a.len);
        const pickSlots: { d: DayModel; g: [number, number] }[] = [];
        for (const s of slots) { if (pickSlots.length >= 2) break; if (pickSlots.some(p => p.d.i === s.d.i)) continue; pickSlots.push({ d: s.d, g: [s.g[0], Math.min(s.g[1], s.g[0] + 120)] }); }
        return { days, lecture, self, free, rest, clashes, overload, heavy, spread, minH, maxH, pickSlots, total: lecture + self };
    }, [schedules, activities, tasks]);

    const { days, lecture, self, free, rest, clashes, overload, heavy, spread, minH, maxH, pickSlots, total } = model;
    const avg = total / 6;
    const maxTotal = Math.max(OVERLOAD_MIN, ...days.map(d => d.total));
    const status = overload.length >= 2 || clashes > 0 ? ['Perlu Penyesuaian', 'bad'] : overload.length === 1 ? ['Cukup Padat', 'warn'] : ['Seimbang (Optimal)', 'good'];
    const light = [...days].filter(d => d.i !== heavy.i).sort((a, b) => a.total - b.total)[0];
    const movable = heavy.acts.filter(a => a.category === STUDY_CAT);
    const pie = [lecture, self, rest]; const pieSum = pie.reduce((a, b) => a + b, 0) || 1;
    const pct = pie.map(v => Math.round((v / pieSum) * 100));
    const nextTask = tasks.filter(t => t.status !== 'done' && t.due >= days[0].date && t.due <= days[5].date).sort((a, b) => a.due.localeCompare(b.due))[0];

    const tip = heavy.total >= HEAVY_MIN
        ? (movable.length
            ? `Saran AI: Pindahkan ${fmt(endOf(movable[movable.length - 1]) - toMin(movable[movable.length - 1].start))} jam belajar mandiri ${DAYS[heavy.i]} ke ${DAYS[light.i]}.`
            : `Saran AI: ${DAYS[heavy.i]} padat (${fmt(heavy.total)} jam). Tambahkan sesi "Belajar" di ${DAYS[light.i]} untuk mencicil tugas lebih awal.`)
        : 'Saran AI: Beban mingguan sudah merata. Pertahankan ritme dan sisakan waktu istirahat.';

    const optimize = () => {
        if (heavy.total < HEAVY_MIN) { onNotice('Beban mingguan sudah seimbang, tidak ada yang perlu dipindah.'); return; }
        if (!movable.length) { onNotice(`Hari ${DAYS[heavy.i]} padat karena kuliah/tugas. Tambahkan kegiatan kategori "Belajar" agar bisa dipindahkan otomatis.`); return; }
        const blk = [...movable].sort((a, b) => (endOf(b) - toMin(b.start)) - (endOf(a) - toMin(a.start)))[0];
        const dur = endOf(blk) - toMin(blk.start);
        const targets = [...days].filter(d => d.i !== heavy.i && d.total + dur < heavy.total - dur / 2).sort((a, b) => a.total - b.total);
        for (const t of targets) {
            const g = t.gaps.find(x => x[1] - x[0] >= dur);
            if (!g) continue;
            setActivities(v => v.map(x => x.id === blk.id ? { ...x, date: t.date, start: toTime(g[0]), end: toTime(g[0] + dur) } : x));
            onNotice(`"${blk.title}" dipindahkan dari ${DAYS[heavy.i]} ke ${DAYS[t.i]} pukul ${toTime(g[0])}–${toTime(g[0] + dur)}.`);
            return;
        }
        onNotice('Belum ada slot kosong yang cukup di hari yang lebih ringan.');
    };

    const R = 26, C = 2 * Math.PI * R;
    let off = 0;
    const colors = ['#a083ff', '#38c99c', '#4b5878'];
    const hours = Array.from({ length: maxH - minH + 1 }, (_, i) => minH + i);
    const place = (s: string, e: number) => ({ top: ((toMin(s) - minH * 60) / 60) * HOUR_H, height: Math.max(26, ((e - toMin(s)) / 60) * HOUR_H - 2) });

    return <div className="jm">
        <div className="jm-head">
            <div><h1>Jadwal Mingguan & Penyeimbang Beban Kuliah</h1><p>Pantau distribusi jam kuliah, tugas mandiri, dan seimbangkan beban belajar harian agar tidak burnout</p></div>
            <div className="jm-actions">
                <button className="jm-btn" onClick={onAddClass}><BookOpen size={15} /> Tambah Kuliah</button>
                <button className="jm-btn primary" onClick={onAddActivity}><Plus size={15} /> Tambah Kegiatan</button>
                <button className="jm-btn ghost" onClick={optimize}><Sparkles size={15} /> Optimalkan Beban (AI)</button>
            </div>
        </div>

        <div className="jm-stats">
            <article><small>Total Jam Belajar / Minggu</small><strong>{fmt(total)} Jam</strong><div className="jm-bar"><i style={{ width: `${total ? Math.round((lecture / total) * 100) : 0}%` }} /></div><em>{fmt(lecture)} Jam Kuliah • {fmt(self)} Jam Mandiri & Tugas</em></article>
            <article><small>Status Keseimbangan</small><strong className={'jm-status ' + status[1]}>{status[0]}</strong><em>Rata-rata {fmt(avg)} jam belajar per hari • {spread <= 180 ? 'Beban merata' : 'Beban timpang'}</em></article>
            <article><small>Deteksi Bentrok & Overload</small><strong>{clashes} Bentrok • {overload.length} Hari Padat</strong>{heavy.total >= OVERLOAD_MIN ? <span className="jm-chip warn">⚠ Hari {DAYS[heavy.i]}: Beban Tinggi ({fmt(heavy.total)} Jam)</span> : <span className="jm-chip ok">✓ Tidak ada hari overload</span>}</article>
            <article><small>Slot Kosong Terbaik</small><strong>{fmt(free)} Jam Tersedia</strong><em><Clock3 size={12} /> {pickSlots.length ? 'Rekomendasi: ' + pickSlots.map(p => DAYS[p.d.i]).join(' & ') : 'Belum ada slot ≥ 1 jam'}</em></article>
        </div>

        <div className="jm-grid">
            <section className="jm-panel">
                <h3><CalendarDays size={15} /> Kalender Jadwal Mingguan & Distribusi Beban</h3>
                <div className="jm-scroll"><div className="jm-cal" style={{ ['--hh' as string]: HOUR_H + 'px' }}>
                    <div className="jm-corner" />
                    {DAYS.map((d, i) => <div key={d} className={'jm-dayhead' + (days[i].total >= OVERLOAD_MIN ? ' over' : '')}>{d}</div>)}
                    <div className="jm-hours" style={{ height: (maxH - minH) * HOUR_H }}>{hours.map(h => <span key={h} style={{ top: (h - minH) * HOUR_H }}>{String(h).padStart(2, '0')}:00</span>)}</div>
                    {days.map(d => <div key={d.i} className="jm-col" style={{ height: (maxH - minH) * HOUR_H }}>
                        {d.classes.map(s => <div key={s.id} className="jm-block class" style={{ ...place(s.start, toMin(s.end)), borderColor: s.color, background: s.color + '33' }} onClick={() => onEditClass(s)} title="Klik untuk mengubah">
                            <button className="jm-del" title="Hapus jadwal" onClick={e => { e.stopPropagation(); onDeleteClass(s.id); }}><Trash2 size={11} /></button>
                            <b>{s.start}-{s.end}</b><strong>{s.title}</strong>{s.room && <small>{s.room}</small>}
                        </div>)}
                        {d.acts.map(a => {
                            const c = catColors[a.category] || '#91a0b8'; return <div key={a.id} className={'jm-block act' + (a.category === STUDY_CAT ? ' study' : '')} style={{ ...place(a.start, endOf(a)), borderColor: c, background: c + '26' }} onClick={() => onEditActivity(a)} title="Klik untuk mengubah">
                                <button className="jm-del" title="Hapus kegiatan" onClick={e => { e.stopPropagation(); setActivities(v => v.filter(x => x.id !== a.id)); }}><Trash2 size={11} /></button>
                                <b>{a.start}-{toTime(endOf(a))}</b><strong>{a.title}</strong><small>{a.category}</small>
                            </div>;
                        })}
                    </div>)}
                </div></div>
                {!schedules.some(s => s.day >= 1 && s.day <= 6) && <p className="jm-empty">Belum ada jadwal kuliah. Klik "Tambah Kuliah" untuk mengisi kalender.</p>}
            </section>

            <aside className="jm-side">
                <section className="jm-panel">
                    <h3>⚖ Penyeimbang Beban Harian (Daily Workload Balance)</h3>
                    <div className="jm-legend"><span><i className="k" /> Kuliah</span><span><i className="m" /> Tugas/Mandiri</span></div>
                    {days.map(d => {
                        const [lbl, cls] = level(d.total); const own = d.studyMin + d.taskMin; return <div className="jm-load" key={d.i}>
                            <span>{DAYS[d.i]}</span>
                            <div className="jm-track"><i className="k" style={{ width: (d.lectureMin / maxTotal) * 100 + '%' }} /><i className="m" style={{ width: (own / maxTotal) * 100 + '%' }} /></div>
                            <small><b>{fmt(d.lectureMin)}</b> + <b>{fmt(own)}</b> → {fmt(d.total)}j</small>
                            <em className={cls}>{lbl}</em>
                        </div>;
                    })}
                    <p className="jm-tip">{tip}</p>
                </section>

                <section className="jm-panel">
                    <h3><Clock3 size={15} /> Deteksi Bentrok & Rekomendasi Slot Kosong (Smart Slot Finder)</h3>
                    {clashes === 0 ? <p className="jm-line good">✓ Bebas Bentrok Jadwal Utama</p> : <>{days.filter(d => d.clashes).map(d => <p key={d.i} className="jm-line bad">✕ Bentrok di {DAYS[d.i]}: {d.clashes} jadwal saling tumpang tindih</p>)}</>}
                    {pickSlots.length ? pickSlots.map(p => <p key={p.d.i} className="jm-line"><span className="star">★</span> Rekomendasi Sesi Fokus: {DAYS[p.d.i]} {toTime(p.g[0])} - {toTime(p.g[1])} ({p.d.total < 270 ? 'Kondisi Segar' : 'Cukup Longgar'})</p>) : <p className="jm-line">Belum ada slot kosong ≥ 1 jam pada pukul 08:00–18:00.</p>}
                    {overload.length ? overload.map(d => <p key={d.i} className="jm-line warn">⚠ Deteksi Potensi Overload: {DAYS[d.i]} ({fmt(d.total)} jam kegiatan total)</p>) : <p className="jm-line good">✓ Tidak ada potensi overload minggu ini</p>}
                </section>

                <section className="jm-panel">
                    <h3><Sparkles size={15} /> Analisis & Rekomendasi Beban (AI Workload Insights)</h3>
                    <div className="jm-insight">
                        <div className="jm-note">{nextTask
                            ? <>✨ Peringatan AI: Ada tugas "{nextTask.title}" jatuh tempo {dayName(nextTask.due)} ini. Cicil lebih awal di hari yang lebih ringan{light ? ` seperti ${DAYS[light.i]}` : ''}.</>
                            : <>✨ Peringatan AI: Tidak ada tenggat tugas minggu ini. Gunakan slot kosong untuk mengulang materi.</>}
                            {' '}Pastikan istirahat cukup di hari yang padat.</div>
                        <svg viewBox="0 0 70 70" className="jm-donut"><g transform="rotate(-90 35 35)">{pie.map((v, i) => { const len = (v / pieSum) * C; const el = <circle key={i} cx="35" cy="35" r={R} fill="none" stroke={colors[i]} strokeWidth="9" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} />; off += len; return el; })}</g></svg>
                        <ul className="jm-pie"><li><i style={{ background: colors[0] }} />Kuliah <b>{pct[0]}%</b></li><li><i style={{ background: colors[1] }} />Tugas Mandiri <b>{pct[1]}%</b></li><li><i style={{ background: colors[2] }} />Istirahat <b>{pct[2]}%</b></li></ul>
                    </div>
                </section>
            </aside>
        </div>
    </div>;
}
