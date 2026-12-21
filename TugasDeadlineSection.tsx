'use client';

import React, { useMemo, useState } from 'react';
import {
    Activity,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Clock3,
    Flame,
    Kanban,
    LayoutList,
    Play,
    Plus,
    Sparkles,
    Trash2,
} from 'lucide-react';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'doing' | 'done';

export interface StudentTask {
    id: string;
    title: string;
    course: string;
    due: string;
    priority: TaskPriority;
    status: TaskStatus;
}

interface SubStep {
    id: string;
    text: string;
    done: boolean;
}

interface Props {
    tasks: StudentTask[];
    query: string;
    onOpenAdd: () => void;
    onToggleTask: (id: string) => void;
    onSetTaskStatus: (id: string, status: TaskStatus) => void;
    onDeleteTask: (id: string) => void;
    onStartFocusTask: (task: StudentTask) => void;
    onAskAiBreakdown?: (task: StudentTask) => Promise<string[] | null> | void;
    onNotice?: (msg: string) => void;
}

const DEFAULT_STEPS: Record<string, string[]> = {
    'Basis Data': [
        'Susun skema / ERD & relasi tabel',
        'Uji query & dokumentasikan hasil',
        'Rapikan format laporan sebelum unggah',
    ],
    'Sistem Digital': [
        'Pelajari materi & rangkum poin inti',
        'Buat diagram / simulasi rangkaian',
        'Susun struktur makalah & referensi',
    ],
    'AI & Machine Learning': [
        'Baca ringkasan, metode, dan hasil utama',
        'Catat kelebihan, keterbatasan, dan ide lanjutan',
    ],
};

const toLocalIso = (offsetDays = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const getDeadlineBadge = (due?: string) => {
    if (!due) return { label: 'Tanpa deadline', tone: 'neutral' as const };
    const today = toLocalIso(0);
    const tomorrow = toLocalIso(1);
    if (due < today) return { label: 'Terlambat', tone: 'urgent' as const };
    if (due === today) return { label: 'Hari ini', tone: 'urgent' as const };
    if (due === tomorrow) return { label: 'Besok', tone: 'soon' as const };
    const formatted = new Date(due + 'T00:00:00').toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
    });
    return { label: formatted, tone: 'neutral' as const };
};

export default function TugasDeadlineSection({
    tasks,
    query,
    onOpenAdd,
    onToggleTask,
    onSetTaskStatus,
    onDeleteTask,
    onStartFocusTask,
    onAskAiBreakdown,
    onNotice,
}: Props) {
    const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
    const [courseFilter, setCourseFilter] = useState<string>('all');
    const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
    const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
    const [showDone, setShowDone] = useState<boolean>(false);
    const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
    const [stepsMap, setStepsMap] = useState<Record<string, SubStep[]>>({});
    const [aiBusyId, setAiBusyId] = useState<string | null>(null);

    const courses = useMemo(() => {
        const set = new Set<string>();
        tasks.forEach((t) => set.add(t.course || 'Umum'));
        return ['all', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
    }, [tasks]);

    const counts = useMemo(() => ({
        all: tasks.length,
        todo: tasks.filter((t) => t.status === 'todo').length,
        doing: tasks.filter((t) => t.status === 'doing').length,
        done: tasks.filter((t) => t.status === 'done').length,
    }), [tasks]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return tasks.filter((t) => {
            const matchQuery = !q || `${t.title} ${t.course || ''}`.toLowerCase().includes(q);
            const matchCourse = courseFilter === 'all' || (t.course || 'Umum') === courseFilter;
            const matchPriority = priorityFilter === 'all' || t.priority === priorityFilter;
            const matchStatus = statusFilter === 'all' || t.status === statusFilter;
            return matchQuery && matchCourse && matchPriority && matchStatus;
        });
    }, [tasks, query, courseFilter, priorityFilter, statusFilter]);

    const activeList = useMemo(
        () =>
            filtered
                .filter((t) => t.status !== 'done')
                .sort((a, b) => {
                    if (a.due && b.due && a.due !== b.due) return a.due.localeCompare(b.due);
                    const rank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
                    return rank[a.priority] - rank[b.priority];
                }),
        [filtered]
    );

    const doneList = useMemo(
        () => filtered.filter((t) => t.status === 'done'),
        [filtered]
    );

    const ensureSteps = (task: StudentTask): SubStep[] => {
        if (stepsMap[task.id]) return stepsMap[task.id];
        const presets = DEFAULT_STEPS[task.course] || [
            `Pahami poin utama "${task.title}"`,
            'Kerjakan draf bagian inti',
            'Periksa hasil & kumpulkan tepat waktu',
        ];
        return presets.map((text, idx) => ({
            id: `${task.id}-st-${idx}`,
            text,
            done: false,
        }));
    };

    const toggleExpand = (task: StudentTask) => {
        setStepsMap((prev) => ({
            ...prev,
            [task.id]: prev[task.id] || ensureSteps(task),
        }));
        setExpandedIds((prev) => ({ ...prev, [task.id]: !prev[task.id] }));
    };

    const handleToggleStep = (taskId: string, stepId: string) => {
        setStepsMap((prev) => {
            const list = prev[taskId] || [];
            return {
                ...prev,
                [taskId]: list.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)),
            };
        });
    };

    const handleBreakdown = async (task: StudentTask) => {
        if (aiBusyId) return;
        setAiBusyId(task.id);
        setExpandedIds((prev) => ({ ...prev, [task.id]: true }));
        try {
            const aiItems = onAskAiBreakdown ? await onAskAiBreakdown(task) : null;
            const lines =
                aiItems && aiItems.length
                    ? aiItems
                    : [
                        `Rincikan outline & kebutuhan untuk "${task.title}"`,
                        'Selesaikan bagian tersulit terlebih dahulu di sesi fokus',
                        'Cek ulang ketepatan format & deadline',
                    ];
            setStepsMap((prev) => {
                const current = prev[task.id] || ensureSteps(task);
                const existingTitles = new Set(current.map((c) => c.text.toLowerCase()));
                const added: SubStep[] = lines
                    .filter((l) => !existingTitles.has(l.toLowerCase()))
                    .map((text, idx) => ({
                        id: `${task.id}-ai-${Date.now()}-${idx}`,
                        text,
                        done: false,
                    }));
                return { ...prev, [task.id]: [...current, ...added] };
            });
            onNotice?.(`Checklist langkah untuk "${task.title}" siap digunakan.`);
        } finally {
            setAiBusyId(null);
        }
    };

    const priorityLabel = (p: TaskPriority) =>
        p === 'high' ? 'Tinggi' : p === 'medium' ? 'Sedang' : 'Rendah';

    return (
        <>
            <div className="page-title">
                <div>
                    <div className="eyebrow">TASK MANAGEMENT</div>
                    <h1>Tugas & Deadline</h1>
                    <p>Kelola pekerjaan, pecah langkah tugas, dan mulai sesi fokus langsung dari daftar tugas.</p>
                </div>
                <button className="primary" onClick={onOpenAdd}>
                    <Plus size={17} /> Tambah tugas
                </button>
            </div>

            {/* 4 Kartu Statistik Interaktif (klik untuk menyaring status) */}
            <div className="stat-grid compact">
                <div
                    className="stat-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => setStatusFilter('all')}
                    style={{
                        cursor: 'pointer',
                        outline: statusFilter === 'all' ? '1.5px solid #6d93ff' : undefined,
                    }}
                >
                    <div className="stat-icon blue"><LayoutList size={20} /></div>
                    <div>
                        <span>Semua tugas</span>
                        <strong>{counts.all}</strong>
                        <small>{statusFilter === 'all' ? 'Menampilkan semua' : 'Klik untuk tampilkan semua'}</small>
                    </div>
                </div>

                <div
                    className="stat-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => setStatusFilter((s) => (s === 'todo' ? 'all' : 'todo'))}
                    style={{
                        cursor: 'pointer',
                        outline: statusFilter === 'todo' ? '1.5px solid #f4a24a' : undefined,
                    }}
                >
                    <div className="stat-icon orange"><Clock3 size={20} /></div>
                    <div>
                        <span>Belum dikerjakan</span>
                        <strong>{counts.todo}</strong>
                        <small>{statusFilter === 'todo' ? 'Filter aktif' : 'Klik untuk filter'}</small>
                    </div>
                </div>

                <div
                    className="stat-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => setStatusFilter((s) => (s === 'doing' ? 'all' : 'doing'))}
                    style={{
                        cursor: 'pointer',
                        outline: statusFilter === 'doing' ? '1.5px solid #a078ff' : undefined,
                    }}
                >
                    <div className="stat-icon violet"><Activity size={20} /></div>
                    <div>
                        <span>Sedang dikerjakan</span>
                        <strong>{counts.doing}</strong>
                        <small>{statusFilter === 'doing' ? 'Filter aktif' : 'Klik untuk filter'}</small>
                    </div>
                </div>

                <div
                    className="stat-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => setStatusFilter((s) => (s === 'done' ? 'all' : 'done'))}
                    style={{
                        cursor: 'pointer',
                        outline: statusFilter === 'done' ? '1.5px solid #22d3a0' : undefined,
                    }}
                >
                    <div className="stat-icon green"><CheckCircle2 size={20} /></div>
                    <div>
                        <span>Selesai</span>
                        <strong>{counts.done}</strong>
                        <small>{counts.all ? `${Math.round((counts.done / counts.all) * 100)}% tuntas` : '0%'}</small>
                    </div>
                </div>
            </div>

            {/* Toolbar Filter Mata Kuliah, Prioritas & Mode Tampilan */}
            <div
                className="panel"
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '12px 16px',
                    marginBottom: 14,
                }}
            >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <select
                        value={courseFilter}
                        onChange={(e) => setCourseFilter(e.target.value)}
                        style={{
                            background: '#0e1629',
                            color: '#e8efff',
                            border: '1px solid #2c3a58',
                            borderRadius: 10,
                            padding: '7px 12px',
                            fontSize: 13,
                        }}
                    >
                        {courses.map((c) => (
                            <option key={c} value={c}>
                                {c === 'all' ? 'Semua mata kuliah' : c}
                            </option>
                        ))}
                    </select>

                    <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
                        style={{
                            background: '#0e1629',
                            color: '#e8efff',
                            border: '1px solid #2c3a58',
                            borderRadius: 10,
                            padding: '7px 12px',
                            fontSize: 13,
                        }}
                    >
                        <option value="all">Semua prioritas</option>
                        <option value="high">Prioritas tinggi</option>
                        <option value="medium">Prioritas sedang</option>
                        <option value="low">Prioritas rendah</option>
                    </select>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                    <button
                        type="button"
                        className={viewMode === 'list' ? 'primary' : 'secondary'}
                        style={{ padding: '7px 12px', fontSize: 13 }}
                        onClick={() => setViewMode('list')}
                    >
                        <LayoutList size={15} /> Daftar
                    </button>
                    <button
                        type="button"
                        className={viewMode === 'kanban' ? 'primary' : 'secondary'}
                        style={{ padding: '7px 12px', fontSize: 13 }}
                        onClick={() => setViewMode('kanban')}
                    >
                        <Kanban size={15} /> Kanban
                    </button>
                </div>
            </div>

            {viewMode === 'list' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="task-list panel">
                        {activeList.map((task) => {
                            const dl = getDeadlineBadge(task.due);
                            const isOpen = !!expandedIds[task.id];
                            const steps = stepsMap[task.id] || [];
                            const doneSteps = steps.filter((s) => s.done).length;
                            const pct = steps.length ? Math.round((doneSteps / steps.length) * 100) : 0;

                            return (
                                <div key={task.id} style={{ borderBottom: '1px solid rgba(145,160,184,0.12)' }}>
                                    <div className="task-row" style={{ borderBottom: 0 }}>
                                        <button
                                            type="button"
                                            className={`task-check ${task.status === 'done' ? 'checked' : ''}`}
                                            onClick={() => onToggleTask(task.id)}
                                            title="Tandai selesai"
                                        >
                                            {task.status === 'done' && <Check size={13} />}
                                        </button>

                                        <div className="task-copy" style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                <b>{task.title}</b>
                                                <span
                                                    className="soft-chip"
                                                    style={{
                                                        fontSize: 11,
                                                        padding: '2px 8px',
                                                        color:
                                                            dl.tone === 'urgent'
                                                                ? '#ff8a9b'
                                                                : dl.tone === 'soon'
                                                                    ? '#ffd180'
                                                                    : '#b8c7e4',
                                                    }}
                                                >
                                                    <CalendarDays size={12} style={{ marginRight: 4, verticalAlign: '-2px' }} />
                                                    {dl.label}
                                                </span>
                                                {task.status === 'doing' && (
                                                    <span className="soft-chip" style={{ fontSize: 11, padding: '2px 8px' }}>
                                                        <Flame size={12} style={{ marginRight: 4, verticalAlign: '-2px' }} />
                                                        Sedang dikerjakan
                                                    </span>
                                                )}
                                            </div>

                                            <small>
                                                {task.course || 'Umum'}
                                                {steps.length > 0 ? ` · Langkah ${doneSteps}/${steps.length} (${pct}%)` : ''}
                                            </small>

                                            {steps.length > 0 && (
                                                <div
                                                    style={{
                                                        height: 4,
                                                        background: 'rgba(145,160,184,0.16)',
                                                        borderRadius: 999,
                                                        marginTop: 6,
                                                        maxWidth: 280,
                                                        overflow: 'hidden',
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            width: `${pct}%`,
                                                            height: '100%',
                                                            background: '#6d93ff',
                                                            transition: 'width 0.2s ease',
                                                        }}
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                            <button
                                                type="button"
                                                className="secondary"
                                                style={{ padding: '5px 10px', fontSize: 12 }}
                                                onClick={() => onStartFocusTask(task)}
                                                title="Mulai sesi fokus untuk tugas ini"
                                            >
                                                <Play size={13} /> Fokus
                                            </button>

                                            <button
                                                type="button"
                                                className="secondary"
                                                style={{ padding: '5px 10px', fontSize: 12 }}
                                                disabled={aiBusyId === task.id}
                                                onClick={() => handleBreakdown(task)}
                                                title="Pecah tugas menjadi langkah kecil"
                                            >
                                                <Sparkles size={13} />{' '}
                                                {aiBusyId === task.id ? 'Menyusun...' : 'Langkah'}
                                            </button>

                                            <button
                                                type="button"
                                                className="icon-btn"
                                                onClick={() => toggleExpand(task)}
                                                title={isOpen ? 'Tutup langkah' : 'Lihat langkah'}
                                            >
                                                {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                            </button>

                                            <span className={`priority ${task.priority}`}>{priorityLabel(task.priority)}</span>

                                            <button
                                                type="button"
                                                className="icon-btn task-delete"
                                                onClick={() => onDeleteTask(task.id)}
                                                title="Hapus tugas"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>

                                    {isOpen && (
                                        <div
                                            style={{
                                                padding: '0 18px 14px 48px',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 6,
                                            }}
                                        >
                                            {steps.map((st) => (
                                                <label
                                                    key={st.id}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 8,
                                                        fontSize: 13,
                                                        color: st.done ? '#8fa1c2' : '#dce6fa',
                                                        textDecoration: st.done ? 'line-through' : 'none',
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={st.done}
                                                        onChange={() => handleToggleStep(task.id, st.id)}
                                                    />
                                                    <span>{st.text}</span>
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {!activeList.length && statusFilter !== 'done' && (
                            <div className="empty-state">Tidak ada tugas aktif yang cocok dengan filter.</div>
                        )}
                    </div>

                    {/* Bagian Tugas Selesai dibuat collapsible agar tugas aktif lebih menonjol */}
                    {doneList.length > 0 && statusFilter !== 'todo' && statusFilter !== 'doing' && (
                        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
                            <button
                                type="button"
                                onClick={() => setShowDone((v) => !v)}
                                style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '14px 18px',
                                    background: 'transparent',
                                    border: 0,
                                    color: '#c7d3ea',
                                    cursor: 'pointer',
                                    fontSize: 14,
                                    fontWeight: 600,
                                }}
                            >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                    {showDone ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                                    Tugas Selesai ({doneList.length})
                                </span>
                                <span style={{ fontSize: 12, color: '#91a0b8', fontWeight: 400 }}>
                                    {showDone ? 'Sembunyikan' : 'Tampilkan'}
                                </span>
                            </button>

                            {showDone && (
                                <div className="task-list" style={{ borderTop: '1px solid rgba(145,160,184,0.12)' }}>
                                    {doneList.map((task) => (
                                        <div className="task-row is-done" key={task.id}>
                                            <button
                                                type="button"
                                                className="task-check checked"
                                                onClick={() => onToggleTask(task.id)}
                                            >
                                                <Check size={13} />
                                            </button>
                                            <div className="task-copy">
                                                <b>{task.title}</b>
                                                <small>{task.course || 'Umum'}</small>
                                            </div>
                                            <span className={`priority ${task.priority}`}>{priorityLabel(task.priority)}</span>
                                            <button
                                                type="button"
                                                className="icon-btn task-delete"
                                                onClick={() => onDeleteTask(task.id)}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : (
                /* Tampilan Kanban 3 Kolom: Belum Dikerjakan / Sedang Dikerjakan / Selesai */
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: 14,
                    }}
                >
                    {(
                        [
                            ['todo', 'Belum dikerjakan'],
                            ['doing', 'Sedang dikerjakan'],
                            ['done', 'Selesai'],
                        ] as const
                    ).map(([colKey, colTitle]) => {
                        const colTasks = filtered.filter((t) => t.status === colKey);
                        return (
                            <div className="panel" key={colKey} style={{ padding: 14 }}>
                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        marginBottom: 12,
                                    }}
                                >
                                    <strong style={{ fontSize: 14 }}>{colTitle}</strong>
                                    <span className="soft-chip">{colTasks.length}</span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    {colTasks.map((task) => {
                                        const dl = getDeadlineBadge(task.due);
                                        return (
                                            <div
                                                key={task.id}
                                                style={{
                                                    padding: 12,
                                                    borderRadius: 12,
                                                    background: '#0e1629',
                                                    border: '1px solid rgba(145,160,184,0.16)',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: 8,
                                                }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                                                    <span style={{ fontSize: 12, color: '#8fb0ff' }}>{task.course || 'Umum'}</span>
                                                    <span className={`priority ${task.priority}`}>{priorityLabel(task.priority)}</span>
                                                </div>
                                                <b style={{ fontSize: 14 }}>{task.title}</b>
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        fontSize: 12,
                                                        color: '#91a0b8',
                                                    }}
                                                >
                                                    <span>{dl.label}</span>
                                                    <div style={{ display: 'flex', gap: 6 }}>
                                                        {colKey !== 'doing' && colKey !== 'done' && (
                                                            <button
                                                                type="button"
                                                                className="secondary"
                                                                style={{ padding: '4px 8px', fontSize: 11 }}
                                                                onClick={() => onSetTaskStatus(task.id, 'doing')}
                                                            >
                                                                Kerjakan
                                                            </button>
                                                        )}
                                                        {colKey !== 'done' && (
                                                            <button
                                                                type="button"
                                                                className="primary"
                                                                style={{ padding: '4px 8px', fontSize: 11 }}
                                                                onClick={() => onToggleTask(task.id)}
                                                            >
                                                                Selesai
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {!colTasks.length && (
                                        <div style={{ fontSize: 12, color: '#7e90ae', padding: '12px 4px' }}>
                                            Kosong
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}