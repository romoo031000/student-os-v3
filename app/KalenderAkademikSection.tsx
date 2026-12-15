'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  MapPin,
  Plus,
  Sparkles,
} from 'lucide-react';

export interface CalTask {
  id: string;
  title: string;
  course: string;
  due: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'doing' | 'done';
}

export interface CalSchedule {
  id: string;
  title: string;
  lecturer: string;
  room: string;
  day: number; // 0 = Minggu .. 6 = Sabtu
  start: string;
  end: string;
  color: string;
}

export interface CalActivity {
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

interface Props {
  tasks: CalTask[];
  schedules: CalSchedule[];
  activities: CalActivity[];
  catColors: Record<string, string>;
  onSwitchToWeekLoad: () => void;
  onQuickAddTask: (dateIso: string) => void;
  onQuickAddActivity: (dateIso: string) => void;
  onToggleTask: (id: string) => void;
  onToggleActivity: (id: string) => void;
}

const toLocalIso = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function KalenderAkademikSection({
  tasks,
  schedules,
  activities,
  catColors,
  onSwitchToWeekLoad,
  onQuickAddTask,
  onQuickAddActivity,
  onToggleTask,
  onToggleActivity,
}: Props) {
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toLocalIso(today), [today]);

  const [month, setMonth] = useState<Date>(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);

  // Filter layer kategori
  const [showClasses, setShowClasses] = useState(true);
  const [showTasks, setShowTasks] = useState(true);
  const [showActivities, setShowActivities] = useState(true);

  const cells = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const totalDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: totalDays }, (_, i) => i + 1),
    ];
  }, [month]);

  // Hitung item untuk tanggal tertentu
  const getItemsForDate = (dateObj: Date) => {
    const iso = toLocalIso(dateObj);
    const dow = dateObj.getDay();
    const dayClasses = showClasses
      ? schedules
          .filter((s) => s.day === dow)
          .sort((a, b) => a.start.localeCompare(b.start))
      : [];
    const dayTasks = showTasks ? tasks.filter((t) => t.due === iso) : [];
    const dayActs = showActivities
      ? activities
          .filter((a) => a.date === iso)
          .sort((a, b) => a.start.localeCompare(b.start))
      : [];
    return { iso, dayClasses, dayTasks, dayActs };
  };

  // Detail tanggal yang sedang dipilih di panel kanan
  const selectedData = useMemo(() => {
    const dateObj = new Date(selectedIso + 'T00:00:00');
    const dow = dateObj.getDay();
    const dayClasses = schedules
      .filter((s) => s.day === dow)
      .sort((a, b) => a.start.localeCompare(b.start));
    const dayTasks = tasks.filter((t) => t.due === selectedIso);
    const dayActs = activities
      .filter((a) => a.date === selectedIso)
      .sort((a, b) => a.start.localeCompare(b.start));
    const label = dateObj.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return { dateObj, label, dayClasses, dayTasks, dayActs };
  }, [selectedIso, schedules, tasks, activities]);

  // Statistik bulan berjalan
  const monthSummary = useMemo(() => {
    const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
    const activeMonthTasks = tasks.filter((t) => t.due.startsWith(prefix) && t.status !== 'done').length;
    const monthActs = activities.filter((a) => a.date.startsWith(prefix)).length;
    return { activeMonthTasks, monthActs };
  }, [month, tasks, activities]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Toolbar Layer Filter & Ringkasan Bulan */}
      <div
        className="panel"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#91a0b8', marginRight: 4 }}>
            <Filter size={14} /> Tampilkan:
          </span>
          <button
            type="button"
            className={showClasses ? 'primary' : 'secondary'}
            style={{ padding: '5px 11px', fontSize: 12 }}
            onClick={() => setShowClasses((v) => !v)}
          >
            <BookOpen size={13} /> Jadwal Kuliah
          </button>
          <button
            type="button"
            className={showTasks ? 'primary' : 'secondary'}
            style={{ padding: '5px 11px', fontSize: 12 }}
            onClick={() => setShowTasks((v) => !v)}
          >
            <CheckCircle2 size={13} /> Deadline Tugas
          </button>
          <button
            type="button"
            className={showActivities ? 'primary' : 'secondary'}
            style={{ padding: '5px 11px', fontSize: 12 }}
            onClick={() => setShowActivities((v) => !v)}
          >
            <Sparkles size={13} /> Kegiatan
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: '#a8b7d4' }}>
          <span className="soft-chip">📌 {monthSummary.activeMonthTasks} tugas bulan ini</span>
          <span className="soft-chip">🗓 {monthSummary.monthActs} kegiatan</span>
        </div>
      </div>

      {/* Layout Utama 2 Kolom: Grid Kalender (Kiri) + Detail Agenda Tanggal (Kanan) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.85fr) minmax(290px, 1fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* PANEL KIRI: KALENDER BULANAN */}
        <div className="panel calendar-panel" style={{ margin: 0 }}>
          <div className="calendar-head">
            <div>
              <h2>{month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</h2>
              <p>Klik tanggal untuk melihat atau menambah agenda harian</p>
            </div>
            <div className="calendar-nav">
              <div className="cal-toggle">
                <button type="button" className="active">Bulan</button>
                <button type="button" onClick={onSwitchToWeekLoad}>Minggu & Beban</button>
              </div>
              <button
                type="button"
                className="icon-btn"
                title="Bulan sebelumnya"
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                  setSelectedIso(todayIso);
                }}
              >
                Hari ini
              </button>
              <button
                type="button"
                className="icon-btn"
                title="Bulan berikutnya"
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="calendar-grid">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
              <b className="weekday" key={d}>{d}</b>
            ))}

            {cells.map((n, i) => {
              if (!n) return <div className="calendar-cell" key={i} style={{ opacity: 0.35 }} />;

              const dateObj = new Date(month.getFullYear(), month.getMonth(), n);
              const { iso, dayClasses, dayTasks, dayActs } = getItemsForDate(dateObj);
              const isToday = iso === todayIso;
              const isSelected = iso === selectedIso;
              const pendingTasks = dayTasks.filter((t) => t.status !== 'done');

              return (
                <div
                  key={i}
                  onClick={() => setSelectedIso(iso)}
                  className={`calendar-cell ${isToday ? 'today' : ''}`}
                  style={{
                    cursor: 'pointer',
                    minHeight: 84,
                    padding: 8,
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    outline: isSelected ? '1.5px solid #7c9eff' : undefined,
                    background: isSelected ? 'rgba(91, 140, 255, 0.12)' : undefined,
                  }}
                >
                  <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{n}</span>
                    {dayClasses.length > 0 && (
                      <small style={{ fontSize: 10, color: '#8ba4d0' }}>
                        {dayClasses.length} matkul
                      </small>
                    )}
                  </div>

                  {/* Preview badge langsung di dalam kotak tanggal */}
                  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 3, marginTop: 4 }}>
                    {pendingTasks.slice(0, 1).map((t) => (
                      <div
                        key={t.id}
                        style={{
                          fontSize: 10,
                          padding: '2px 5px',
                          borderRadius: 5,
                          background: 'rgba(160, 120, 255, 0.22)',
                          color: '#d8c8ff',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        • {t.title}
                      </div>
                    ))}
                    {pendingTasks.length > 1 && (
                      <small style={{ fontSize: 9.5, color: '#b79cff' }}>
                        +{pendingTasks.length - 1} tugas lainnya
                      </small>
                    )}
                    {dayActs.slice(0, 1).map((a) => (
                      <div
                        key={a.id}
                        style={{
                          fontSize: 10,
                          padding: '2px 5px',
                          borderRadius: 5,
                          background: 'rgba(56, 201, 156, 0.18)',
                          color: '#8cf0cf',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        ★ {a.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="calendar-legend" style={{ marginTop: 14, flexWrap: 'wrap' }}>
            <span><i className="legend-blue" /> Hari ini</span>
            <span><i className="legend-violet" /> Deadline tugas</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <i style={{ width: 8, height: 8, borderRadius: 99, background: '#38c99c', display: 'inline-block' }} /> Kegiatan
            </span>
          </div>
        </div>

        {/* PANEL KANAN: INSPEKTOR AGENDA TANGGAL TERPILIH */}
        <aside className="panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <span className="eyebrow">AGENDA TERPILIH</span>
            <h3 style={{ margin: '4px 0 2px', fontSize: 16 }}>{selectedData.label}</h3>
            <small style={{ color: '#91a0b8' }}>
              {selectedIso === todayIso ? 'Hari ini' : 'Klik tanggal lain di kalender untuk melihat detail'}
            </small>
          </div>

          {/* Tombol Quick Add khusus untuk tanggal yang diklik */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="primary"
              style={{ padding: '7px 10px', fontSize: 12, justifyContent: 'center' }}
              onClick={() => onQuickAddTask(selectedIso)}
            >
              <Plus size={14} /> Tugas
            </button>
            <button
              type="button"
              className="secondary"
              style={{ padding: '7px 10px', fontSize: 12, justifyContent: 'center' }}
              onClick={() => onQuickAddActivity(selectedIso)}
            >
              <Plus size={14} /> Kegiatan
            </button>
          </div>

          {/* Bagian 1: Deadline Tugas */}
          <div>
            <b style={{ fontSize: 12, color: '#b7c6e4', display: 'block', marginBottom: 8 }}>
              Deadline Tugas ({selectedData.dayTasks.length})
            </b>
            {selectedData.dayTasks.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {selectedData.dayTasks.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: '#0d1527',
                      border: '1px solid rgba(145,160,184,0.15)',
                    }}
                  >
                    <button
                      type="button"
                      className={`task-check ${t.status === 'done' ? 'checked' : ''}`}
                      onClick={() => onToggleTask(t.id)}
                    >
                      {t.status === 'done' && <Check size={12} />}
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          textDecoration: t.status === 'done' ? 'line-through' : 'none',
                          opacity: t.status === 'done' ? 0.6 : 1,
                        }}
                      >
                        {t.title}
                      </div>
                      <small style={{ color: '#8fa1c2', fontSize: 11 }}>{t.course || 'Umum'}</small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <small style={{ color: '#7e90ae' }}>Tidak ada deadline tugas di tanggal ini.</small>
            )}
          </div>

          {/* Bagian 2: Kegiatan */}
          <div>
            <b style={{ fontSize: 12, color: '#b7c6e4', display: 'block', marginBottom: 8 }}>
              Kegiatan & Agenda ({selectedData.dayActs.length})
            </b>
            {selectedData.dayActs.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {selectedData.dayActs.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: '#0d1527',
                      borderLeft: `3px solid ${catColors[a.category] || '#7196ff'}`,
                    }}
                  >
                    <button
                      type="button"
                      className={`task-check ${a.done ? 'checked' : ''}`}
                      onClick={() => onToggleActivity(a.id)}
                    >
                      {a.done && <Check size={12} />}
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, textDecoration: a.done ? 'line-through' : 'none' }}>
                        {a.title}
                      </div>
                      <small style={{ color: '#8fa1c2', fontSize: 11 }}>
                        {a.start}{a.end ? `–${a.end}` : ''}{a.place ? ` · ${a.place}` : ''}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <small style={{ color: '#7e90ae' }}>Belum ada kegiatan terjadwal.</small>
            )}
          </div>

          {/* Bagian 3: Jadwal Kuliah */}
          <div>
            <b style={{ fontSize: 12, color: '#b7c6e4', display: 'block', marginBottom: 8 }}>
              Jadwal Kuliah ({selectedData.dayClasses.length})
            </b>
            {selectedData.dayClasses.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {selectedData.dayClasses.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: '#0d1527',
                      borderLeft: `3px solid ${c.color || '#5b8cff'}`,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{c.title}</div>
                    <small style={{ color: '#8fa1c2', fontSize: 11, display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                      <span><Clock3 size={11} style={{ verticalAlign: '-1px' }} /> {c.start}–{c.end}</span>
                      {c.room && <span><MapPin size={11} style={{ verticalAlign: '-1px' }} /> {c.room}</span>}
                    </small>
                  </div>
                ))}
              </div>
            ) : (
              <small style={{ color: '#7e90ae' }}>Tidak ada jadwal kuliah pada hari ini.</small>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}