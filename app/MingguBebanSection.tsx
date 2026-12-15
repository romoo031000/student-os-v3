'use client';

import React, { useMemo, useState } from 'react';
import {
    AlertTriangle,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Plus,
    Sparkles,
} from 'lucide-react';

export interface WeekSchedule {
    id: string;
    title: string;
    lecturer: string;
    room: string;
    day: number; // 0 = Minggu .. 6 = Sabtu
    start: string;
    end: string;
    color: string;
}

export interface WeekTask {
    id: string;
    title: string;
    course: string;
    due: string;
    priority: 'low' | 'medium' | 'high';
    status: 'todo' | 'doing' | 'done';
}

export interface WeekActivity {
    id: string;
    title: string;
    category: string;
    date: string;
    start: string;
    end: string;
    place: string;
    remind: number;
    done: boolean;
}

interface AgendaBlock {
    id: string;
    dayIndex: number; // 0 = Senin .. 5 = Sabtu
    time: string;
    startHour: number;
    durationHours: number;
    name: string;
    kind: string;
    tone: 'purple' | 'blue' | 'orange' | 'teal' | 'muted';
}

interface Props {
    schedules: WeekSchedule[];
    tasks: WeekTask[];
    activities: WeekActivity[];
    onSwitchToMonth: () => void;
    onAddSchedule: () => void;
    onAddActivity: () => void;
    onNotice?: (msg: string) => void;
}

const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const toHours = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) + (m || 0) / 60;
};

const getMondayOfCurrentWeek = () => {
    const now = new Date();
    const dow = now.getDay(); // 0 = Min, 1 = Sen
    const diff = dow === 0 ? -6 : 1 - dow;
    const mon = new Date(now);
    mon.setDate(now.getDate() + diff);
    mon.setHours(0, 0, 0, 0);
    return mon;
};

const toLocalIso = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function MingguBebanSection({
    schedules,
    tasks,
    activities,
    onSwitchToMonth,
    onAddSchedule,
    onAddActivity,
    onNotice,
}: Props) {
    const [aiAdvice, setAiAdvice] = useState<string | null>(null);
    const [aiLoading, setAiLoading] = useState(false);

    // Rentang tanggal Senin - Sabtu minggu ini
    const weekDates = useMemo(() => {
        const mon = getMondayOfCurrentWeek();
        return Array.from({ length: 6 }, (_, idx) => {
            const d = new Date(mon);
            d.setDate(mon.getDate() + idx);
            return {
                dayIndex: idx,
                dow: idx + 1, // 1 = Senin .. 6 = Sabtu
                name: DAY_NAMES[idx],
                iso: toLocalIso(d),
                shortDate: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
            };
        });
    }, []);

    // Gabungkan Jadwal Kuliah, Kegiatan minggu ini, & Blok Estimasi Pengerjaan Tugas aktif
    const { blocks, dailyStats, summary } = useMemo(() => {
        const items: AgendaBlock[] = [];
        const tones: AgendaBlock['tone'][] = ['purple', 'blue', 'teal', 'orange'];

        // 1. Jadwal Kuliah (Senin - Sabtu)
        schedules.forEach((s, idx) => {
            if (s.day < 1 || s.day > 6) return;
            const startH = toHours(s.start);
            const endH = Math.max(startH + 0.5, toHours(s.end));
            items.push({
                id: `sch-${s.id}`,
                dayIndex: s.day - 1,
                time: `${s.start} - ${s.end}`,
                startHour: startH,
                durationHours: endH - startH,
                name: s.title,
                kind: s.room || 'Kuliah',
                tone: tones[idx % tones.length],
            });
        });

        // 2. Kegiatan pada minggu berjalan
        const weekIsoMap = new Map(weekDates.map((w) => [w.iso, w.dayIndex]));
        activities.forEach((a) => {
            const dIdx = weekIsoMap.get(a.date);
            if (dIdx === undefined || a.done) return;
            const startH = toHours(a.start || '13:00');
            const endH = a.end ? Math.max(startH + 0.5, toHours(a.end)) : startH + 1.5;
            items.push({
                id: `act-${a.id}`,
                dayIndex: dIdx,
                time: `${a.start}${a.end ? ` - ${a.end}` : ''}`,
                startHour: startH,
                durationHours: endH - startH,
                name: a.title,
                kind: a.category,
                tone: 'teal',
            });
        });

        // 3. Estimasi blok pengerjaan tugas aktif yang deadline-nya minggu ini (ditempatkan di sesi siang 14:00)
        const activeTasks = tasks.filter((t) => t.status !== 'done');
        activeTasks.forEach((t, idx) => {
            const dIdx = weekIsoMap.get(t.due);
            if (dIdx === undefined) return;
            const estHours = t.priority === 'high' ? 2 : t.priority === 'medium' ? 1.5 : 1;
            const startH = 14 + (idx % 2) * 1.5;
            items.push({
                id: `tsk-${t.id}`,
                dayIndex: dIdx,
                time: `Target ${t.due.slice(5)}`,
                startHour: startH,
                durationHours: estHours,
                name: `Tugas: ${t.title}`,
                kind: `${t.course || 'Umum'} · ~${estHours}j`,
                tone: 'muted',
            });
        });

        // Hitung beban jam per hari
        const perDay = weekDates.map((w) => {
            const dayItems = items.filter((b) => b.dayIndex === w.dayIndex);
            const classHours = dayItems
                .filter((b) => b.id.startsWith('sch-'))
                .reduce((acc, b) => acc + b.durationHours, 0);
            const extraHours = dayItems
                .filter((b) => !b.id.startsWith('sch-'))
                .reduce((acc, b) => acc + b.durationHours, 0);
            const total = +(classHours + extraHours).toFixed(1);
            const status =
                total >= 6.5 ? 'Beban Tinggi' : total >= 4.5 ? 'Agak Padat' : 'Optimal';
            return {
                ...w,
                classHours: +classHours.toFixed(1),
                extraHours: +extraHours.toFixed(1),
                total,
                pct: Math.min(100, Math.round((total / 8) * 100)),
                status,
            };
        });

        const totalClassHours = +perDay.reduce((s, d) => s + d.classHours, 0).toFixed(1);
        const totalTaskActHours = +perDay.reduce((s, d) => s + d.extraHours, 0).toFixed(1);
        const totalAllHours = +(totalClassHours + totalTaskActHours).toFixed(1);
        const avgDaily = +(totalAllHours / 6).toFixed(1);
        const heavyDays = perDay.filter((d) => d.total >= 6.5);
        const lightDays = [...perDay].sort((a, b) => a.total - b.total).slice(0, 2);

        // Deteksi bentrok jadwal kuliah di hari yang sama
        let conflicts = 0;
        for (let d = 0; d < 6; d++) {
            const cls = items
                .filter((b) => b.dayIndex === d && b.id.startsWith('sch-'))
                .sort((a, b) => a.startHour - b.startHour);
            for (let i = 1; i < cls.length; i++) {
                if (cls[i].startHour < cls[i - 1].startHour + cls[i - 1].durationHours) {
                    conflicts++;
                }
            }
        }

        return {
            blocks: items,
            dailyStats: perDay,
            summary: {
                totalAllHours,
                totalClassHours,
                totalTaskActHours,
                avgDaily,
                heavyDays,
                lightDays,
                conflicts,
                activeTaskCount: activeTasks.length,
            },
        };
    }, [schedules, tasks, activities, weekDates]);

    const handleOptimizeAi = async () => {
        if (aiLoading) return;
        setAiLoading(true);
        try {
            const bebanText = dailyStats
                .map((d) => `${d.name}: ${d.total} jam (${d.status})`)
                .join(', ');
            const tugasText = tasks
                .filter((t) => t.status !== 'done')
                .slice(0, 5)
                .map((t) => `${t.title} (${t.course || 'Umum'}, deadline ${t.due})`)
                .join('; ');

            const res = await fetch('/api/ai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [
                        {
                            role: 'user',
                            content: `Berdasarkan beban mingguan saya (${bebanText}) dan tugas aktif (${tugasText || 'tidak ada'}), berikan 3 saran singkat pembagian slot fokus belajar minggu ini dalam bentuk poin ringkas.`,
                        },
                    ],
                }),
            });
            const data = await res.json();
            if (data?.reply) {
                setAiAdvice(String(data.reply));
            } else {
                setAiAdvice(
                    `1. Gunakan hari ${summary.lightDays.map((d) => d.name).join(' & ')} untuk mencicil tugas prioritas tinggi.\n2. Hindari menumpuk tugas pada hari dengan jadwal kuliah padat.\n3. Bagi sesi belajar menjadi blok 50 menit fokus + 10 menit istirahat.`
                );
            }
            onNotice?.('Analisis penyeimbang beban mingguan diperbarui.');
        } catch {
            setAiAdvice(
                `Rekomendasi otomatis: Manfaatkan slot luang di hari ${summary.lightDays
                    .map((d) => d.name)
                    .join(' dan ')} untuk menyelesaikan ${summary.activeTaskCount} tugas aktif agar tidak menumpuk mendekati deadline.`
            );
        } finally {
            setAiLoading(false);
        }
    };

    return (
        <div className="ref-page">
            {/* Header & Tombol Aksi */}
            <div className="ref-title">
                <div>
                    <h1>Jadwal Mingguan & Penyeimbang Beban Kuliah</h1>
                    <p>
                        Pantau distribusi jam kuliah, tugas, dan kegiatan minggu ini secara real-time agar tetap seimbang ✨
                    </p>
                </div>

                <div className="cal-toggle">
                    <button type="button" onClick={onSwitchToMonth}>
                        Bulan
                    </button>
                    <button type="button" className="active">
                        Minggu & Beban
                    </button>
                </div>

                <button type="button" className="ref-primary" onClick={onAddSchedule}>
                    <Plus size={15} /> Tambah Kuliah
                </button>
                <button type="button" className="ref-secondary" onClick={onAddActivity}>
                    <Plus size={15} /> Tambah Kegiatan
                </button>
                <button
                    type="button"
                    className="ref-secondary"
                    onClick={handleOptimizeAi}
                    disabled={aiLoading}
                >
                    <Sparkles size={15} /> {aiLoading ? 'Menganalisis...' : 'Optimalkan Beban (AI)'}
                </button>
            </div>

            {/* 4 Kartu Statistik Dinamis */}
            <div className="ref-stats thesis">
                <article>
                    <small>Total Jam Terjadwal / Minggu</small>
                    <strong>{summary.totalAllHours} Jam</strong>
                    <small>
                        {summary.totalClassHours}j Kuliah · {summary.totalTaskActHours}j Tugas & Kegiatan
                    </small>
                </article>

                <article>
                    <small>Status Keseimbangan Beban</small>
                    <strong className={summary.heavyDays.length > 1 ? '' : 'green'}>
                        {summary.heavyDays.length > 1 ? '● Perlu Penyesuaian' : '● Seimbang (Optimal)'}
                    </strong>
                    <small>Rata-rata {summary.avgDaily} jam/hari · {summary.activeTaskCount} tugas aktif</small>
                </article>

                <article>
                    <small>Deteksi Bentrok & Overload</small>
                    <strong>
                        {summary.conflicts} Bentrok · {summary.heavyDays.length} Hari Padat
                    </strong>
                    <small>
                        {summary.heavyDays.length
                            ? `Padat: ${summary.heavyDays.map((d) => `${d.name} (${d.total}j)`).join(', ')}`
                            : 'Tidak ada hari yang melebihi batas padat'}
                    </small>
                </article>

                <article>
                    <small>Slot Hari Paling Luang</small>
                    <strong>
                        {summary.lightDays.map((d) => d.name).join(' & ') || 'Sabtu'}
                    </strong>
                    <small>
                        Beban terendah ({summary.lightDays.map((d) => `${d.total}j`).join(' · ')}) — cocok untuk deep work
                    </small>
                </article>
            </div>

            {/* Grid Utama: Kalender Mingguan (Kiri) + Panel Analisis Beban (Kanan) */}
            <div className="ref-week-grid">
                <section className="ref-panel">
                    <h3>
                        <CalendarDays size={15} /> Kalender Jadwal Mingguan (08:00 – 18:00)
                    </h3>

                    <div className="ref-week">
                        <div className="ref-hours">
                            {Array.from({ length: 11 }, (_, i) => (
                                <span key={i}>{String(i + 8).padStart(2, '0')}:00</span>
                            ))}
                        </div>

                        {weekDates.map((w) => (
                            <div className="ref-day" key={w.name}>
                                <b>
                                    {w.name}{' '}
                                    <small style={{ fontWeight: 400, opacity: 0.7 }}>{w.shortDate}</small>
                                </b>

                                {blocks
                                    .filter((b) => b.dayIndex === w.dayIndex)
                                    .map((b) => {
                                        const clampedStart = Math.max(8, Math.min(17.5, b.startHour));
                                        const topPx = (clampedStart - 8) * 52 + 28;
                                        const heightPx = Math.max(54, Math.min(130, Math.round(b.durationHours * 46)));

                                        return (
                                            <div
                                                key={b.id}
                                                className={`ref-event ${b.tone}`}
                                                style={{ top: `${topPx}px`, height: heightPx }}
                                                title={`${b.time} — ${b.name} (${b.kind})`}
                                            >
                                                <b>{b.time}</b>
                                                <strong>{b.name}</strong>
                                                <small>{b.kind}</small>
                                            </div>
                                        );
                                    })}
                            </div>
                        ))}
                    </div>
                </section>

                <aside>
                    {/* Penyeimbang Beban Harian */}
                    <section className="ref-panel">
                        <h3>Penyeimbang Beban Harian</h3>
                        {dailyStats.map((d) => (
                            <div className="ref-load" key={d.name}>
                                <span>{d.name}</span>
                                <div>
                                    <i style={{ width: `${d.pct}%` }} />
                                </div>
                                <small>{d.total}j</small>
                                <em>{d.status}</em>
                            </div>
                        ))}
                    </section>

                    {/* Deteksi Bentrok & Rekomendasi Slot */}
                    <section className="ref-panel">
                        <h3>
                            <Clock3 size={15} /> Deteksi Bentrok & Slot Kosong
                        </h3>
                        {summary.conflicts === 0 ? (
                            <p className="green">
                                <CheckCircle2 size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                                Bebas bentrok jadwal kuliah utama
                            </p>
                        ) : (
                            <p style={{ color: '#ff8a9b' }}>
                                <AlertTriangle size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                                Terdeteksi {summary.conflicts} jadwal kuliah tumpang tindih
                            </p>
                        )}

                        {summary.heavyDays.length > 0 && (
                            <p>
                                ⚠ {summary.heavyDays.map((d) => d.name).join(', ')} memiliki beban tinggi—hindari menambah tugas baru di hari tersebut.
                            </p>
                        )}

                        <p>
                            Rekomendasi Slot Fokus Mandiri:{' '}
                            <b>
                                {summary.lightDays
                                    .map((d) => `${d.name} 14:00–16:00`)
                                    .join(' · ')}
                            </b>
                        </p>
                    </section>

                    {/* Hasil Rekomendasi AI */}
                    <section className="ref-panel">
                        <h3>
                            <Sparkles size={15} /> Rekomendasi Penjadwalan AI
                        </h3>
                        {aiAdvice ? (
                            <p style={{ whiteSpace: 'pre-line', lineHeight: 1.55 }}>{aiAdvice}</p>
                        ) : (
                            <p>
                                Klik tombol <b>Optimalkan Beban (AI)</b> di atas untuk menyusun pembagian waktu belajar dari daftar tugas dan jadwal kuliahmu.
                            </p>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    );
}