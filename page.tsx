'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AuthScreen, { type AuthUser } from './AuthScreen';
import dynamic from 'next/dynamic';
import DashboardModes from './DashboardModes';
import type { GraphStatePayload, NoteChecklistItem } from './ReferenceScreens';
import { localList, localPut, localGet, localDelete } from './docStore';
import { LogOut, Wallet, Moon, Crown, Bot, ClipboardList, SquarePen, Activity, AlarmClock, Archive, ArrowDownToLine, ArrowUpFromLine, Bell, BookOpen, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, FileText, FolderOpen, GraduationCap, Network, LayoutDashboard, Menu, MoreHorizontal, NotebookPen, Plus, Search, Send, Settings, Sparkles, Target, Timer, Trash2, TrendingUp, Upload, X, Zap, Paperclip,
  Laptop
} from 'lucide-react';


// Halaman berat dimuat hanya saat dibuka (code splitting) supaya load awal ringan
const Loading = () => <div style={{ padding: 28, color: '#91a0b8', fontSize: 13 }}>Memuat halaman…</div>;
const Finance = dynamic(() => import('./finance'), { ssr: false, loading: Loading });
const TugasDeadlineSection = dynamic(() => import('./TugasDeadlineSection'), { ssr: false, loading: Loading });
const JadwalMingguan = dynamic(() => import('./JadwalMingguan'), { ssr: false, loading: Loading });
const KalenderAkademikTerpadu = dynamic(() => import('./KalenderAkademikTerpadu'), { ssr: false, loading: Loading });
const ReferenceScreens = dynamic(() => import('./ReferenceScreens'), { ssr: false, loading: Loading });

type Task = { id: string; title: string; course: string; due: string; priority: 'low' | 'medium' | 'high'; status: 'todo' | 'doing' | 'done' };
type Schedule = { id: string; title: string; lecturer: string; room: string; day: number; start: string; end: string; color: string };
type Activity = { id: string; title: string; category: string; date: string; start: string; end: string; place: string; remind: number; done: boolean };
type Note = { id: string; title: string; course: string; content: string; updated: string; links?: string[]; checklist?: NoteChecklistItem[] };

const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const td = new Date().getDay();
const initialSchedules: Schedule[] = [
    { id: 's1', title: 'Algoritma & Pemrograman Dasar', lecturer: 'Pak Ubai', room: '', day: 1, start: '09:00', end: '11:00', color: '#3b82f6' },
    { id: 's2', title: 'Matematika Diskrit', lecturer: 'Buk Serly', room: '', day: 1, start: '13:00', end: '15:40', color: '#e64f91' },
    { id: 's3', title: 'Sistem Digital', lecturer: 'Pak Ruswa', room: '', day: 2, start: '08:30', end: '09:50', color: '#24b78d' },
    { id: 's4', title: 'Aplikasi Komputer', lecturer: 'Pak Ubai', room: '', day: 2, start: '10:30', end: '11:50', color: '#f59e0b' },
    { id: 's5', title: 'Pengantar Teknologi Informasi', lecturer: 'Buk Diah', room: '', day: 3, start: '10:30', end: '12:00', color: '#a855f7' },
    { id: 's6', title: 'Praktikum Algoritma & Pemrograman Dasar', lecturer: 'Pak Ubai', room: '', day: 3, start: '13:30', end: '14:40', color: '#14b8a6' },
    { id: 's7', title: 'Pendidikan Agama Islam', lecturer: 'Pak Evianto', room: '', day: 4, start: '07:30', end: '09:00', color: '#c0392b' },
    { id: 's8', title: 'Pendidikan Pancasila', lecturer: 'Pak Jailani', room: '', day: 4, start: '09:30', end: '12:00', color: '#7f8f1e' }
];
// Naikkan angka ini setiap kali jadwal bawaan (initialSchedules) diganti: jadwal lama yang tersimpan akan ditimpa sekali.
const SCHED_VER = 2;
const lIso = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const actCats: Record<string, string> = { Organisasi: '#a083ff', Olahraga: '#38c99c', Belajar: '#7196ff', Pribadi: '#f4aa51', Lainnya: '#91a0b8' };
const remindOpts: [number, string][] = [[0, 'Tanpa pengingat'], [10, '10 menit sebelumnya'], [30, '30 menit sebelumnya'], [60, '1 jam sebelumnya'], [1440, '1 hari sebelumnya']];
const dayLabel = (iso: string) => { const t = lIso(), tm = lIso(new Date(Date.now() + 86400000)); if (iso === t) return 'Hari ini'; if (iso === tm) return 'Besok'; return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }); };
const dIso = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const initialTasks: Task[] = [
    { id: 't1', title: 'Laporan Praktikum Basis Data', course: 'Basis Data', due: dIso(0), priority: 'high', status: 'todo' },
    { id: 't2', title: 'Tugas Makalah Sistem Digital', course: 'Sistem Digital', due: dIso(1), priority: 'medium', status: 'doing' },
    { id: 't3', title: 'Review Jurnal AI', course: 'AI & Machine Learning', due: dIso(3), priority: 'low', status: 'todo' },
    ...Array.from({ length: 12 }, (_, i) => ({ id: 'd' + i, title: 'Tugas selesai ' + (i + 1), course: 'Umum', due: dIso(-i - 1), priority: 'low' as const, status: 'done' as const }))
];
const nav = [
    ['Dashboard', LayoutDashboard],
    ['Kalender Akademik', CalendarDays],
    ['Tugas & Deadline', CheckCircle2],
    ['Catatan Digital', NotebookPen],
    ['Dokumen', FolderOpen],
    ['Skripsi & Tugas Akhir', GraduationCap],
    ['Peta Konsep & Knowledge Graph', Network],
    ['Ujian', GraduationCap],
    ['Keuangan', Wallet],
    ['Focus Mode', Timer],
    ['AI Assistant', Sparkles],
    ['Statistik', TrendingUp],
    ['Notifikasi', Bell],
    ['Pengaturan', Settings]
] as const;
const uid = () => Math.random().toString(36).slice(2, 10);
const nowStamp = () => new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const today = new Date();

export default function Home() {
    const [page, setPage] = useState('Dashboard'), [mobileNav, setMobileNav] = useState(false);
    const [schedules, setSchedules] = useState<Schedule[]>(initialSchedules), [tasks, setTasks] = useState<Task[]>(initialTasks);
    const [notes, setNotes] = useState<Note[]>([
        {
            id: 'n1',
            title: 'Ide project semester',
            course: 'Pemrograman Web',
            content: 'Rancang fitur dashboard mahasiswa terintegrasi dengan peta konsep mata kuliah.',
            updated: 'Baru saja',
            links: ['Basis Data'],
            checklist: [
                { id: 'c1', text: 'Susun wireframe dashboard & peta konsep', done: true },
                { id: 'c2', text: 'Hubungkan relasi antar catatan mata kuliah', done: false },
            ],
        }
    ]);
    const [noteFilter, setNoteFilter] = useState('Semua');
    const [linkPick, setLinkPick] = useState<Record<string, string>>({});
    const [checklistDraft, setChecklistDraft] = useState<Record<string, string>>({});
    const [focusGraphNode, setFocusGraphNode] = useState<string | null>(null);
    const [graphState, setGraphState] = useState<GraphStatePayload | null>(null);

    const [query, setQuery] = useState(''), [showModal, setShowModal] = useState(false), [modalType, setModalType] = useState<'task' | 'schedule' | 'note' | 'activity'>('task'), [formTitle, setFormTitle] = useState(''), [formCourse, setFormCourse] = useState(''), [formDate, setFormDate] = useState(new Date().toISOString().slice(0, 10)), [formPriority, setFormPriority] = useState<'low' | 'medium' | 'high'>('medium'), [formDay, setFormDay] = useState(1), [formStart, setFormStart] = useState('09:00'), [formEnd, setFormEnd] = useState('10:30'), [formRoom, setFormRoom] = useState(''), [editId, setEditId] = useState<string | null>(null), [courseOther, setCourseOther] = useState(false), [actCat, setActCat] = useState('Organisasi'), [actPlace, setActPlace] = useState(''), [actRemind, setActRemind] = useState(30);
    const [focusSeconds, setFocusSeconds] = useState(25 * 60), [focusRunning, setFocusRunning] = useState(false), [focusLabel, setFocusLabel] = useState('Sesi belajar'), [focusMode, setFocusMode] = useState<'focus' | 'short' | 'long'>('focus');
    const [chat, setChat] = useState<{ role: 'user' | 'assistant'; content: string; files?: string[]; atts?: Att[] }[]>([{ role: 'assistant', content: 'Halo! Aku Student OS AI. Aku bisa membantu merangkum materi, menjelaskan konsep, membuat kuis latihan, dan menyusun rencana belajar. Ada yang ingin kamu pelajari?' }]);
    const [chatInput, setChatInput] = useState(''), [chatLoading, setChatLoading] = useState(false), [notice, setNotice] = useState(''); const fileRef = useRef<HTMLInputElement>(null);
    const [aiFiles, setAiFiles] = useState<Att[]>([]); const aiFileRef = useRef<HTMLInputElement>(null);
    const pickAiFiles = async (list: FileList | null) => {
        if (!list || !list.length) return; const next = [...aiFiles]; let total = next.reduce((n, a) => n + a.size, 0);
        for (const f of Array.from(list)) {
            if (next.length >= AI_MAX_FILES) { setNotice('Maksimal ' + AI_MAX_FILES + ' file per pesan.'); break; }
            if (total + f.size > AI_MAX_BYTES) { setNotice(f.name + ' dilewati: total lampiran maksimal 4 MB per pesan.'); continue; }
            try { const a = await readAtt(f); if (!a) { setNotice(f.name + ' dilewati: jenis file belum didukung (PDF, DOCX, teks/kode, gambar).'); continue; } next.push(a); total += f.size; } catch { setNotice('Gagal membaca ' + f.name); }
        }
        setAiFiles(next); if (aiFileRef.current) aiFileRef.current.value = '';
    };
    const [month, setMonth] = useState(new Date()); const [calView, setCalView] = useState<'bulan' | 'minggu'>('bulan');
    useEffect(() => { if (!focusRunning) return; const id = setInterval(() => setFocusSeconds(s => { if (s <= 1) { setFocusRunning(false); setNotice('Sesi fokus selesai. Istirahat sejenak!'); return 0; } return s - 1; }), 1000); return () => clearInterval(id); }, [focusRunning]);
    const pending = tasks.filter(t => t.status !== 'done').length, completed = tasks.filter(t => t.status === 'done').length;
    const filteredTasks = useMemo(() => tasks.filter(t => (t.title + ' ' + t.course).toLowerCase().includes(query.toLowerCase())), [tasks, query]);
    const [activities, setActivities] = useState<Activity[]>([]), [notifPerm, setNotifPerm] = useState<string>('default'), [tick, setTick] = useState(0);
    const [soundEnabled, setSoundEnabled] = useState(false);
    const soundEnabledRef = useRef(false);
    useEffect(() => { const saved = localStorage.getItem('sos_notification_sound') === 'on'; setSoundEnabled(saved); soundEnabledRef.current = saved; }, []);
    const playNotificationSound = useCallback(() => { if (!soundEnabledRef.current || typeof window === 'undefined') return; try { const Ctx = window.AudioContext || (window as any).webkitAudioContext; if (!Ctx) return; const ctx = new Ctx(); const start = ctx.currentTime; [0, 0.16].forEach((offset, i) => { const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.type = 'sine'; osc.frequency.setValueAtTime(i === 0 ? 880 : 1174.66, start + offset); gain.gain.setValueAtTime(0.0001, start + offset); gain.gain.exponentialRampToValueAtTime(0.12, start + offset + 0.015); gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.42); osc.connect(gain); gain.connect(ctx.destination); osc.start(start + offset); osc.stop(start + offset + 0.45); }); window.setTimeout(() => { void ctx.close(); }, 900); } catch (e) { console.warn('Suara notifikasi tidak dapat diputar:', e); } }, []);
    const toggleNotificationSound = async () => { const next = !soundEnabled; setSoundEnabled(next); soundEnabledRef.current = next; localStorage.setItem('sos_notification_sound', next ? 'on' : 'off'); if (next) { playNotificationSound(); setNotice('Suara notifikasi diaktifkan.'); } else setNotice('Suara notifikasi dimatikan.'); };
    const testNotificationSound = () => { soundEnabledRef.current = true; playNotificationSound(); };
    const firedRef = useRef<Set<string>>(new Set());
    useEffect(() => { try { firedRef.current = new Set(JSON.parse(localStorage.getItem('sos_fired') || '[]')); } catch { } if (typeof Notification !== 'undefined') setNotifPerm(Notification.permission); else setNotifPerm('unsupported'); }, []);
    useEffect(() => { if (!notice) return; const id = setTimeout(() => setNotice(''), 7000); return () => clearTimeout(id); }, [notice]);
    useEffect(() => { const id = setInterval(() => setTick(n => n + 1), 30000); return () => clearInterval(id); }, []);
    useEffect(() => {
        const fire = (key: string, title: string, body: string) => { if (firedRef.current.has(key)) return; firedRef.current.add(key); try { localStorage.setItem('sos_fired', JSON.stringify(Array.from(firedRef.current).slice(-300))); } catch { } setNotice('🔔 ' + title + ' · ' + body); playNotificationSound(); try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { body }); } catch { } };
        const now = Date.now(), today = lIso();
        activities.forEach(a => { if (a.done || !a.remind) return; const st = new Date(a.date + 'T' + a.start + ':00').getTime(), en = new Date(a.date + 'T' + (a.end || a.start) + ':00').getTime(); if (now >= st - a.remind * 60000 && now < Math.max(en, st + 60000)) fire('a:' + a.id + ':' + a.date + a.start + ':' + a.remind, 'Kegiatan: ' + a.title, (a.date === today ? 'mulai ' + a.start : dayLabel(a.date) + ' ' + a.start) + (a.place ? ' · ' + a.place : '')); });
        schedules.forEach(c => { if (c.day !== new Date().getDay()) return; const st = new Date(today + 'T' + c.start + ':00').getTime(), en = new Date(today + 'T' + c.end + ':00').getTime(); if (now >= st - 15 * 60000 && now < en) fire('c:' + c.id + ':' + today, 'Kuliah: ' + c.title, 'mulai ' + c.start + (c.room ? ' · ' + c.room : '')); });
    }, [activities, schedules, tick, playNotificationSound]);
    const enableNotif = async () => { if (typeof Notification === 'undefined') { setNotice('Browser ini tidak mendukung notifikasi.'); return; } const r = await Notification.requestPermission(); setNotifPerm(r); setNotice(r === 'granted' ? 'Notifikasi browser diaktifkan.' : 'Izin notifikasi ditolak. Ubah lewat pengaturan situs di browser.'); };
    const notifs = (() => {
        void tick; const now = Date.now(), today = lIso(), tm = lIso(new Date(now + 86400000)); const out: { id: string; kind: 'task' | 'act' | 'class'; title: string; desc: string; key: number }[] = [];
        tasks.filter(t => t.status !== 'done' && t.due && t.due <= tm).forEach(t => out.push({ id: 't' + t.id, kind: 'task', title: (t.due < today ? 'Terlambat: ' : t.due === today ? 'Deadline hari ini: ' : 'Deadline besok: ') + t.title, desc: (t.course || 'Tugas') + ' · ' + (t.due < today ? 'lewat ' + t.due : t.due), key: new Date(t.due + 'T23:59:00').getTime() }));
        activities.filter(a => !a.done).forEach(a => { const st = new Date(a.date + 'T' + a.start + ':00').getTime(), en = new Date(a.date + 'T' + (a.end || a.start) + ':00').getTime(); if (en >= now && st <= now + 48 * 3600000) out.push({ id: 'a' + a.id, kind: 'act', title: a.title, desc: dayLabel(a.date) + ' · ' + a.start + (a.end ? '–' + a.end : '') + (a.place ? ' · ' + a.place : ''), key: st }); });
        schedules.filter(c => c.day === new Date().getDay()).forEach(c => { const en = new Date(today + 'T' + c.end + ':00').getTime(); if (en >= now) out.push({ id: 'c' + c.id, kind: 'class', title: 'Kuliah: ' + c.title, desc: 'Hari ini · ' + c.start + '–' + c.end + (c.room ? ' · ' + c.room : ''), key: new Date(today + 'T' + c.start + ':00').getTime() }); });
        return out.sort((a, b) => a.key - b.key);
    })();
    const openEditActivity = (a: Activity) => { setModalType('activity'); setEditId(a.id); setFormTitle(a.title); setActCat(a.category); setFormDate(a.date); setFormStart(a.start); setFormEnd(a.end); setActPlace(a.place); setActRemind(a.remind); setShowModal(true); };
    const courseOptions = Array.from(new Set([...schedules.map(x => x.title), ...notes.map(n => n.course)].filter(Boolean))).sort((a, b) => a.localeCompare(b));
    const noteCourses = useMemo(() => ['Semua', ...Array.from(new Set(notes.map(n => n.course || 'Umum')))], [notes]);
    const filteredNotes = useMemo(() => notes.filter(n => {
        const c = n.course || 'Umum';
        const matchCourse = noteFilter === 'Semua' || c === noteFilter;
        const matchQuery = !query.trim() || (n.title + ' ' + c + ' ' + n.content + ' ' + (n.links || []).join(' ') + ' ' + (n.checklist || []).map(ch => ch.text).join(' ')).toLowerCase().includes(query.toLowerCase());
        return matchCourse && matchQuery;
    }), [notes, noteFilter, query]);
    const updateNote = (id: string, patch: Partial<Note>) => setNotes(v => v.map(x => x.id === id ? { ...x, ...patch, updated: nowStamp() } : x));
    const addNoteLink = (noteId: string, target: string) => {
        const clean = target.trim();
        if (!clean) return;
        setNotes(v => v.map(x => {
            if (x.id !== noteId) return x;
            const current = x.links || [];
            if (current.some(l => l.toLowerCase() === clean.toLowerCase())) return x;
            return { ...x, links: [...current, clean], updated: nowStamp() };
        }));
        setLinkPick(p => ({ ...p, [noteId]: '' }));
    };
    const removeNoteLink = (noteId: string, target: string) => {
        setNotes(v => v.map(x => x.id !== noteId ? x : { ...x, links: (x.links || []).filter(l => l !== target), updated: nowStamp() }));
    };
    const addChecklistToNote = useCallback((noteId: string, text: string) => {
        const clean = text.trim();
        if (!clean) return;
        setNotes(v => v.map(x => {
            if (x.id !== noteId) return x;
            const nextList = [...(x.checklist || []), { id: 'chk-' + uid(), text: clean, done: false }];
            return { ...x, checklist: nextList, updated: nowStamp() };
        }));
        setChecklistDraft(p => ({ ...p, [noteId]: '' }));
    }, []);
    const toggleChecklistInNote = useCallback((noteId: string, itemId: string) => {
        setNotes(v => v.map(x => {
            if (x.id !== noteId) return x;
            const nextList = (x.checklist || []).map(ch => ch.id === itemId ? { ...ch, done: !ch.done } : ch);
            return { ...x, checklist: nextList, updated: nowStamp() };
        }));
    }, []);
    const deleteChecklistInNote = useCallback((noteId: string, itemId: string) => {
        setNotes(v => v.map(x => {
            if (x.id !== noteId) return x;
            const nextList = (x.checklist || []).filter(ch => ch.id !== itemId);
            return { ...x, checklist: nextList, updated: nowStamp() };
        }));
    }, []);
    const openInGraph = (label: string) => {
        setFocusGraphNode(label);
        setPage('Peta Konsep & Knowledge Graph');
    };

    const addItem = async () => {
        if (!formTitle.trim()) return;
        if (modalType === 'activity') { if (formEnd && formEnd <= formStart) { setNotice('Jam selesai harus setelah jam mulai.'); return; } const a: Activity = { id: editId || uid(), title: formTitle, category: actCat, date: formDate, start: formStart, end: formEnd, place: actPlace, remind: actRemind, done: editId ? (activities.find(x => x.id === editId)?.done || false) : false }; const wasEdit = !!editId; setActivities(v => wasEdit ? v.map(x => x.id === a.id ? a : x) : [...v, a]); setShowModal(false); setFormTitle(''); setEditId(null); setNotice(wasEdit ? 'Kegiatan berhasil diubah.' : 'Kegiatan ditambahkan.' + (actRemind ? ' Pengingat aktif.' : '')); return; }
        if (modalType === 'task') { const t: Task = { id: uid(), title: formTitle, course: formCourse, due: formDate, priority: formPriority, status: 'todo' }; setTasks(v => [t, ...v]); } else if (modalType === 'note') { const n: Note = { id: uid(), title: formTitle.trim(), course: formCourse.trim() || 'Umum', content: '', updated: 'Baru saja', links: [], checklist: [] }; setNotes(v => [n, ...v]); } else { if (formEnd <= formStart) { setNotice('Jam selesai harus setelah jam mulai.'); return; } if (editId) { const old = schedules.find(x => x.id === editId); const s: Schedule = { id: editId, title: formTitle, lecturer: formCourse, room: formRoom, day: formDay, start: formStart, end: formEnd, color: old?.color || '#6D93FF' }; setSchedules(v => v.map(x => x.id === editId ? s : x)); } else { const s: Schedule = { id: uid(), title: formTitle, lecturer: formCourse, room: formRoom, day: formDay, start: formStart, end: formEnd, color: '#6D93FF' }; setSchedules(v => [...v, s]); } } const wasEdit = !!editId; setShowModal(false); setFormTitle(''); setFormCourse(''); setFormRoom(''); setEditId(null); setNotice(wasEdit ? 'Jadwal berhasil diubah.' : 'Data berhasil ditambahkan.');
    };
    const toggleTask = async (id: string) => { const t = tasks.find(x => x.id === id); if (!t) return; const status = t.status === 'done' ? 'todo' : 'done'; setTasks(v => v.map(x => x.id === id ? { ...x, status } : x)); };
    const deleteTask = async (id: string) => { setTasks(v => v.filter(x => x.id !== id)); };
    const sendChat = async () => {
        if ((!chatInput.trim() && !aiFiles.length) || chatLoading) return;
        const userMsg = { role: 'user' as const, content: chatInput.trim() || 'Tolong analisis file yang saya lampirkan.', files: aiFiles.map(f => f.name), atts: aiFiles };
        const next = [...chat, userMsg]; setChat(next); setChatInput(''); setAiFiles([]); setChatLoading(true);
        // Isi file hanya dikirim untuk pesan terakhir yang punya lampiran (agar permintaan tetap kecil); pesan lama cukup dicatat nama filenya.
        const lastWith = next.map(m => !!m.atts?.length).lastIndexOf(true);
        const payload = next.map((m, i) => ({ role: m.role, content: m.content + (m.files?.length && i !== lastWith ? '\n[Lampiran sebelumnya: ' + m.files.join(', ') + ']' : ''), attachments: i === lastWith ? m.atts : undefined }));
        try {
            const r = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-passcode': pc() }, body: JSON.stringify({ messages: payload }) });
            const data = await r.json().catch(() => ({ error: r.status === 413 ? 'Lampiran terlalu besar untuk dikirim (maksimal ±4 MB).' : 'Respons server tidak valid (HTTP ' + r.status + ').' }));
            setChat(v => [...v, { role: 'assistant', content: data.reply || data.error || 'Terjadi kesalahan.' }]);
        } catch { setChat(v => [...v, { role: 'assistant', content: 'Tidak dapat terhubung ke layanan AI.' }]); } finally { setChatLoading(false); }
    };
    const exportBackup = () => { const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), schedules, tasks, notes, activities, graph: graphState }, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'student-os-backup.json'; a.click(); URL.revokeObjectURL(a.href); };
    const importBackup = (f?: File) => { if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(String(r.result)); if (d.tasks) setTasks(d.tasks); if (d.schedules) setSchedules(d.schedules); if (d.notes) setNotes(d.notes); if (d.activities) setActivities(d.activities); if (d.graph) setGraphState(d.graph); setNotice('Backup berhasil dipulihkan ke tampilan ini.'); } catch { setNotice('File backup tidak valid.'); } }; r.readAsText(f); };
    const openAdd = (type: 'task' | 'schedule' | 'note' | 'activity') => { setFormDate(lIso()); setActCat('Organisasi'); setActPlace(''); setActRemind(30); setModalType(type); setEditId(null); setCourseOther(false); setFormTitle(''); setFormCourse(''); setFormRoom(''); const d = new Date().getDay(); setFormDay(d >= 1 && d <= 6 ? d : 1); setFormStart('09:00'); setFormEnd('10:30'); setShowModal(true); };
    const openEditSchedule = (s: Schedule) => { setModalType('schedule'); setEditId(s.id); setFormTitle(s.title); setFormCourse(s.lecturer); setFormRoom(s.room); setFormDay(s.day); setFormStart(s.start); setFormEnd(s.end); setShowModal(true); };
    const calendarCells = () => { const first = new Date(month.getFullYear(), month.getMonth(), 1).getDay(); const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(); return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]; };

    const [cloud, setCloud] = useState(false), [cloudReady, setCloudReady] = useState(false), [needPass, setNeedPass] = useState(false), [passInput, setPassInput] = useState(''), [finData, setFinData] = useState<any>(null), [finTick, setFinTick] = useState(0), [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle'); const [cloudBackend, setCloudBackend] = useState('');
    const finRef = useRef<any>(null);
    const pc = () => { try { return localStorage.getItem('sos_pass') || '' } catch { return '' } };
    const [docs, setDocs] = useState<{ key: string; name: string; size: number; type?: string; at: string; cat?: string; ch?: string; stage?: string; local?: boolean }[]>([]), [docBusy, setDocBusy] = useState(false);
    const loadDocs = async () => { if (!cloud) { try { setDocs(await localList()); } catch { } return; } try { const r = await fetch('/api/files', { headers: { 'x-passcode': pc() } }); if (!r.ok) return; const j = await r.json(); if (j.enabled) setDocs(j.files || []); } catch { } };
    const upCat = useRef('Dokumen Kuliah'); const upMeta = useRef<{ ch?: string; stage?: string }>({}); const uploadFiles = async (list?: FileList | null, cat: string = 'Dokumen Kuliah', meta: { ch?: string; stage?: string } = {}) => { if (!list || !list.length) return; const files = Array.from(list); const limit = cloud ? 1024 * 1024 * 1024 : 100 * 1024 * 1024; setDocBusy(true); let ok = 0; for (const f of files) { if (f.size > limit) { setNotice(f.name + ' lebih dari ' + (cloud ? '1 GB' : '100 MB') + ', dilewati.'); continue; } try { if (cloud) { const sign = await fetch('/api/files', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-passcode': pc() }, body: JSON.stringify({ name: f.name, size: f.size, type: f.type || 'application/octet-stream', cat, ch: meta.ch || '', stage: meta.stage || '' }) }); if (!sign.ok) { const err = await sign.json().catch(() => ({})); setNotice(err.error || 'Gagal menyiapkan upload ' + f.name); continue; } const signed = await sign.json(); const put = await fetch(signed.uploadUrl, { method: 'PUT', headers: signed.headers || { 'Content-Type': f.type || 'application/octet-stream' }, body: f }); if (put.ok) ok++; else setNotice('Gagal mengunggah ' + f.name + ' ke Backblaze B2. Periksa CORS bucket.'); } else { await localPut(f, cat, meta); ok++; } } catch { setNotice('Gagal mengunggah ' + f.name); } } setDocBusy(false); if (ok) setNotice(ok + ' file berhasil diunggah' + (cloud ? '.' : ' (disimpan lokal di browser ini).')); loadDocs(); };
    const downloadDoc = async (d: { key: string; name: string; local?: boolean }) => { try { let b: Blob | null; if (d.local || !cloud) { b = await localGet(d.key); if (!b) { setNotice('Gagal mengunduh file.'); return; } } else { const r = await fetch('/api/files?key=' + encodeURIComponent(d.key), { headers: { 'x-passcode': pc() } }); if (!r.ok) { setNotice('Gagal mengunduh file.'); return; } b = await r.blob(); } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = d.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); } catch { setNotice('Gagal mengunduh file.'); } };
    const deleteDoc = async (d: { key: string; local?: boolean }) => { const prev = docs; setDocs(v => v.filter(x => x.key !== d.key)); try { if (d.local || !cloud) { await localDelete(d.key); } else { const r = await fetch('/api/files?key=' + encodeURIComponent(d.key), { method: 'DELETE', headers: { 'x-passcode': pc() } }); if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'HTTP ' + r.status); } setNotice('Dokumen dihapus permanen.'); } } catch (e) { setDocs(prev); setNotice('Gagal menghapus dokumen: ' + (e instanceof Error ? e.message : 'kesalahan tidak diketahui')); } };
    useEffect(() => { if (!cloud || cloudReady) loadDocs(); }, [cloud, cloudReady]);

    const loadGraphFromBlobs = useCallback(async () => {
        try {
            const r = await fetch('/api/graph', { headers: { 'x-passcode': pc() } });
            if (!r.ok) return;
            const j = await r.json();
            if (j?.enabled) {
                setGraphState({
                    customNodes: Array.isArray(j.customNodes) ? j.customNodes : [],
                    manualEdges: Array.isArray(j.manualEdges) ? j.manualEdges : [],
                });
            }
        } catch { }
    }, []);

    const saveGraphToBlobs = useCallback(async (payload: GraphStatePayload) => {
        setGraphState(payload);
        const r = await fetch('/api/graph', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-passcode': pc() },
            body: JSON.stringify(payload),
        });
        if (!r.ok) {
            throw new Error('Gagal menyimpan Knowledge Graph');
        }
    }, []);

    const loadCloud = async () => { try { const r = await fetch('/api/data', { cache: 'no-store', headers: { 'Cache-Control': 'no-cache', 'x-passcode': pc() } }); if (r.status === 401) { setNeedPass(true); return; } if (!r.ok) { const ej = await r.json().catch(() => ({})); throw new Error('HTTP ' + r.status + (ej.detail ? ' — ' + ej.detail : '')); } const j = await r.json(); if (!j.enabled) throw new Error(j.error || 'Penyimpanan cloud belum aktif.'); setNeedPass(false); setCloudBackend(j.backend || ''); if (j.data) { if (Array.isArray(j.data.tasks)) setTasks(j.data.tasks); if (j.data.schedVer === SCHED_VER && Array.isArray(j.data.schedules)) setSchedules(j.data.schedules); if (Array.isArray(j.data.notes)) setNotes(j.data.notes); if (Array.isArray(j.data.activities)) setActivities(j.data.activities); finRef.current = j.data.fin || null; setFinData(j.data.fin || null); } setCloud(true); setCloudReady(true); await loadGraphFromBlobs(); } catch (error) { console.error('Gagal menghubungkan Student OS Cloud:', error); setSyncState('error'); setNotice('Gagal memuat data cloud: ' + (error instanceof Error ? error.message : 'kesalahan tidak diketahui')); } };
    const [authUser, setAuthUser] = useState<AuthUser | null>(null), [authReady, setAuthReady] = useState(false);
    const [localDataReady, setLocalDataReady] = useState(false);
    const LOCAL_DATA_KEY = 'student_os_app_state_v1';
    const changeStorageMode = (mode: 'cloud' | 'local') => {
        if (!authUser || authUser.storageMode === mode) return;
        // Simpan snapshot sebelum berpindah mode agar data saat ini tidak hilang.
        try {
            localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify({
                version: 1, updatedAt: new Date().toISOString(),
                schedules, schedVer: SCHED_VER, tasks, notes, activities, graph: graphState,
            }));
            const nextUser: AuthUser = { ...authUser, storageMode: mode };
            localStorage.setItem('sos_session', JSON.stringify(nextUser));
            setAuthUser(nextUser);
            if (mode === 'local') {
                setCloud(false); setCloudReady(false); setNeedPass(false);
                setLocalDataReady(true);
                setNotice('Mode Lokal aktif. Data aplikasi disimpan di browser perangkat ini.');
            } else {
                setLocalDataReady(false); setCloud(false); setCloudReady(false);
                setNotice('Mode Cloud dipilih. Data cloud akan dimuat dari server.');
            }
        } catch (error) {
            console.error('Gagal mengganti mode penyimpanan:', error);
            setNotice('Mode penyimpanan gagal diubah. Pastikan browser mengizinkan penyimpanan data.');
        }
    };
    useEffect(() => { try { const raw = localStorage.getItem('sos_session'); if (raw) setAuthUser(JSON.parse(raw)); } catch { } setAuthReady(true); }, []);

    // Mode Lokal harus memuat dan menyimpan data aplikasi, bukan hanya menyimpan sesi login.
    // Penanda localDataReady mencegah state awal menimpa data tersimpan sebelum proses baca selesai.
    useEffect(() => {
        if (!authUser || authUser.storageMode !== 'local') { setLocalDataReady(false); return; }
        try {
            const raw = localStorage.getItem(LOCAL_DATA_KEY);
            if (raw) {
                const saved = JSON.parse(raw);
                if (saved.schedVer === SCHED_VER && Array.isArray(saved.schedules)) setSchedules(saved.schedules);
                if (Array.isArray(saved.tasks)) setTasks(saved.tasks);
                if (Array.isArray(saved.notes)) setNotes(saved.notes);
                if (Array.isArray(saved.activities)) setActivities(saved.activities);
                if (saved.graph) setGraphState(saved.graph);
            }
        } catch (error) {
            console.error('Gagal memuat data lokal Student OS:', error);
            setNotice('Data lokal tidak dapat dibaca. Periksa penyimpanan browser.');
        } finally {
            setLocalDataReady(true);
        }
    }, [authUser]);

    useEffect(() => {
        if (!authUser || authUser.storageMode !== 'local' || !localDataReady) return;
        try {
            localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify({
                version: 1,
                updatedAt: new Date().toISOString(),
                schedules, schedVer: SCHED_VER, tasks, notes, activities, graph: graphState,
            }));
        } catch (error) {
            console.error('Gagal menyimpan data lokal Student OS:', error);
            setNotice('Penyimpanan browser penuh atau tidak tersedia. Ekspor Backup data untuk mengamankan perubahan.');
        }
    }, [authUser, localDataReady, schedules, tasks, notes, activities, graphState]);

    useEffect(() => { if (!authUser || authUser.storageMode === 'local') return; loadCloud(); loadGraphFromBlobs(); }, [authUser, loadGraphFromBlobs]);
    const cloudSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
    const cloudSaveVersionRef = useRef(0);
    useEffect(() => {
        if (!cloud || !cloudReady) return;
        const version = ++cloudSaveVersionRef.current;
        const payload = { tasks, schedules, schedVer: SCHED_VER, notes, activities, fin: finRef.current };
        setSyncState('saving');
        // Serialisasi PUT mencegah permintaan lama selesai setelah data yang lebih baru.
        cloudSaveQueueRef.current = cloudSaveQueueRef.current
            .catch(() => undefined)
            .then(async () => {
                const r = await fetch('/api/data', {
                    method: 'PUT',
                    cache: 'no-store',
                    keepalive: true,
                    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', 'x-passcode': pc() },
                    body: JSON.stringify(payload),
                });
                if (!r.ok) throw new Error('Gagal menyimpan data cloud: HTTP ' + r.status);
                if (version === cloudSaveVersionRef.current) setSyncState('saved');
            })
            .catch((error) => {
                console.error('Sinkronisasi Student OS gagal:', error);
                if (version === cloudSaveVersionRef.current) setSyncState('error');
            });
    }, [tasks, schedules, notes, activities, finTick, cloud, cloudReady]);

    if (!authReady) return null;
    const logout = () => { try { localStorage.removeItem('sos_session'); localStorage.removeItem('sos_pass'); } catch { } setMobileNav(false); setAuthUser(null); window.location.reload(); };
    if (!authUser) return <AuthScreen onSuccess={u => setAuthUser(u)} />;

    return <div className="app-shell">
        <aside className={`sidebar ${mobileNav ? 'show' : ''}`}><div className="brand"><div className="brand-mark"><GraduationCap size={23} /></div><div><b>Student OS</b><small>Your Academic Life, Organized.</small></div><button className="icon-btn mobile-close" onClick={() => setMobileNav(false)}><X size={18} /></button></div><nav>{nav.map(([label, Icon]) => <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} onClick={() => { setPage(label); setMobileNav(false); }}><Icon size={18} /><span>{label}</span>{label === 'Tugas & Deadline' && pending > 0 && <i>{pending}</i>}{label === 'Notifikasi' && notifs.length > 0 && <i>{notifs.length}</i>}</button>)}</nav><div className="sidebar-bottom"><div className="upgrade-card"><b><Crown size={17} /> Upgrade ke Pro</b><p>Dapatkan fitur premium untuk produktivitas maksimal!</p><button onClick={() => setNotice('Paket Pro belum tersedia di versi demo.')}>Upgrade Sekarang <ChevronRight size={14} /></button></div><div className="profile-mini"><div className="avatar">{(authUser.name || 'S').charAt(0).toUpperCase()}</div><div className="profile-copy"><b>{authUser.name}</b><small>{authUser.role}</small></div><button className="icon-btn" title="Pengaturan" onClick={() => setPage('Pengaturan')}><MoreHorizontal size={18} /></button><button className="icon-btn" title="Keluar" aria-label="Keluar" onClick={logout}><LogOut size={18} /></button></div></div></aside>
        {mobileNav && <div className="scrim" onClick={() => setMobileNav(false)} />}
        <main className="main-area"><header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button><div className="searchbox"><Search size={18} /><input placeholder="Cari jadwal, tugas, atau catatan..." value={query} onChange={e => setQuery(e.target.value)} /><kbd>Ctrl + K</kbd></div><div className="top-actions"><Clock /><button className="icon-btn notification-btn" onClick={() => setPage('Notifikasi')}><Bell size={20} />{notifs.length > 0 && <em className="badge">{notifs.length}</em>}</button><span className="vsep" /><button className="icon-btn" title="Tema gelap"><Moon size={19} /></button><span className="vsep" /><div className="top-avatar">{(authUser.name || 'A').charAt(0).toUpperCase()}</div></div></header>
            <div className="content page-anim" key={page}>
                {page === 'Dashboard' && <DashboardModes defaultOverview={<Dash name={authUser.name} schedules={schedules} tasks={tasks} setPage={setPage} openAdd={openAdd} />} tasks={tasks} schedules={schedules} notes={notes} onOpenAddTask={() => openAdd('task')} onNavigatePage={setPage} />}
                {page === 'Jadwal Kuliah' && <JadwalMingguan schedules={schedules} activities={activities} tasks={tasks} catColors={actCats} onAddClass={() => openAdd('schedule')} onAddActivity={() => openAdd('activity')} onEditClass={openEditSchedule} onDeleteClass={id => setSchedules(v => v.filter(x => x.id !== id))} onEditActivity={openEditActivity} setActivities={setActivities} onNotice={setNotice} />}

                {page === 'Kalender Akademik' && (
                    <KalenderAkademikTerpadu
                        schedules={schedules}
                        tasks={tasks}
                        activities={activities}
                        catColors={actCats}
                        onAddClass={() => openAdd('schedule')}
                        onEditClass={openEditSchedule}
                        onDeleteClass={(id) => setSchedules((v) => v.filter((x) => x.id !== id))}
                        onAddActivity={(presetDate) => {
                            openAdd('activity');
                            if (presetDate) setFormDate(presetDate);
                        }}
                        onEditActivity={openEditActivity}
                        onDeleteActivity={(id) => setActivities((v) => v.filter((x) => x.id !== id))}
                        onToggleActivity={(id) =>
                            setActivities((v) =>
                                v.map((x) => (x.id === id ? { ...x, done: !x.done } : x))
                            )
                        }
                        onAddTask={(presetDate) => {
                            openAdd('task');
                            if (presetDate) setFormDate(presetDate);
                        }}
                        onToggleTask={toggleTask}
                        onNotice={setNotice}
                    />
                )}
                {page === 'Tugas & Deadline' && (
                    <TugasDeadlineSection
                        tasks={tasks}
                        query={query}
                        onOpenAdd={() => openAdd('task')}
                        onToggleTask={toggleTask}
                        onSetTaskStatus={(id, status) =>
                            setTasks((v) => v.map((x) => (x.id === id ? { ...x, status } : x)))
                        }
                        onDeleteTask={deleteTask}
                        onStartFocusTask={(task) => {
                            setFocusLabel(task.title);
                            setFocusMode('focus');
                            setFocusSeconds(25 * 60);
                            setFocusRunning(true);
                            setPage('Focus Mode');
                        }}
                        onAskAiBreakdown={async (task) => {
                            try {
                                const r = await fetch('/api/ai', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json', 'x-passcode': pc() },
                                    body: JSON.stringify({
                                        messages: [
                                            {
                                                role: 'user',
                                                content: `Pecah tugas kuliah "${task.title}" (mata kuliah: ${task.course || 'Umum'}) menjadi 3 langkah pengerjaan singkat per baris tanpa penomoran berlebih.`,
                                            },
                                        ],
                                    }),
                                });
                                const data = await r.json();
                                if (!data?.reply) return null;
                                return String(data.reply)
                                    .split('\n')
                                    .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
                                    .filter(Boolean)
                                    .slice(0, 4);
                            } catch {
                                return null;
                            }
                        }}
                        onNotice={setNotice}
                    />
                )}

                {page === 'Catatan Digital' && <>
                    <PageTitle eyebrow="YOUR KNOWLEDGE SPACE" title="Catatan Digital" desc="Simpan ide, materi, rangkuman kuliah, checklist, dan tautkan konsep ke peta pengetahuan." action={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="secondary" onClick={() => openInGraph(notes[0]?.title || 'Kurikulum Semester 1 (IF)')}><Network size={16} /> Buka Knowledge Graph</button><button className="primary" onClick={() => openAdd('note')}><Plus size={17} /> Catatan baru</button></div>} />
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 14 }}>
                        {noteCourses.map(c => (
                            <button
                                key={c}
                                type="button"
                                className={noteFilter === c ? 'primary' : 'secondary'}
                                style={{ padding: '6px 12px', fontSize: 12 }}
                                onClick={() => setNoteFilter(c)}
                            >
                                {c} ({c === 'Semua' ? notes.length : notes.filter(n => (n.course || 'Umum') === c).length})
                            </button>
                        ))}
                    </div>
                    <div className="notes-grid">
                        {filteredNotes.map(n => {
                            const links = n.links || [];
                            const checklist = n.checklist || [];
                            const candidates = Array.from(new Set([...notes.filter(x => x.id !== n.id).map(x => x.title), ...courseOptions, ...tasks.map(t => t.title)])).filter(Boolean);
                            return (
                                <article className="note-card" key={n.id}>
                                    <div className="note-top" style={{ gap: 8, flexWrap: 'wrap' }}>
                                        <select
                                            className="soft-chip"
                                            style={{ border: '1px solid #354766', cursor: 'pointer', padding: '4px 9px' }}
                                            value={n.course || 'Umum'}
                                            onChange={e => updateNote(n.id, { course: e.target.value })}
                                        >
                                            {Array.from(new Set(['Umum', n.course || 'Umum', ...courseOptions])).map(opt => (
                                                <option key={opt} value={opt} style={{ background: '#121a29', color: '#e8efff' }}>{opt}</option>
                                            ))}
                                        </select>
                                        <div style={{ display: 'flex', gap: 4 }}>
                                            <button className="icon-btn" title="Lihat di Peta Konsep" onClick={() => openInGraph(n.title)}><Network size={15} /></button>
                                            <button className="icon-btn" title="Hapus catatan" onClick={() => setNotes(v => v.filter(x => x.id !== n.id))}><Trash2 size={15} /></button>
                                        </div>
                                    </div>
                                    <input className="note-title" value={n.title} onChange={e => updateNote(n.id, { title: e.target.value })} placeholder="Judul catatan..." />
                                    <textarea value={n.content} placeholder="Mulai tulis catatanmu di sini..." onChange={e => updateNote(n.id, { content: e.target.value })} />
                                    <div style={{ margin: '8px 0', padding: '8px 10px', borderRadius: 8, background: '#0c1428', border: '1px solid #283652' }}>
                                        <small style={{ display: 'block', marginBottom: 6 }}>
                                            Checklist ({checklist.filter(c => c.done).length}/{checklist.length})
                                        </small>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                            {checklist.map(ch => (
                                                <div key={ch.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: 12 }}>
                                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', flex: 1, textDecoration: ch.done ? 'line-through' : 'none', opacity: ch.done ? 0.65 : 1 }}>
                                                        <input type="checkbox" checked={ch.done} onChange={() => toggleChecklistInNote(n.id, ch.id)} />
                                                        <span>{ch.text}</span>
                                                    </label>
                                                    <button type="button" onClick={() => deleteChecklistInNote(n.id, ch.id)} style={{ background: 'transparent', border: 0, color: '#e66c76', cursor: 'pointer', padding: 0 }}>×</button>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{ display: 'flex', gap: 6, marginTop: 7 }}>
                                            <input
                                                value={checklistDraft[n.id] || ''}
                                                onChange={e => setChecklistDraft(p => ({ ...p, [n.id]: e.target.value }))}
                                                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addChecklistToNote(n.id, checklistDraft[n.id] || ''); } }}
                                                placeholder="Tambah checklist..."
                                                style={{ flex: 1, minWidth: 0, background: '#111c36', border: '1px solid #2e3d59', borderRadius: 6, padding: '5px 8px', color: '#e8efff', fontSize: 11 }}
                                            />
                                            <button type="button" className="secondary" style={{ padding: '5px 8px', fontSize: 11 }} onClick={() => addChecklistToNote(n.id, checklistDraft[n.id] || '')}>+ Item</button>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', margin: '8px 0' }}>
                                        {links.map(lk => (
                                            <span key={lk} className="soft-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10 }}>
                                                <button type="button" onClick={() => openInGraph(lk)} style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', padding: 0 }}>🔗 {lk}</button>
                                                <button type="button" onClick={() => removeNoteLink(n.id, lk)} style={{ background: 'transparent', border: 0, color: '#e66c76', cursor: 'pointer', padding: 0 }}>×</button>
                                            </span>
                                        ))}
                                    </div>
                                    <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                                        <input
                                            list={`rel-${n.id}`}
                                            value={linkPick[n.id] || ''}
                                            onChange={e => setLinkPick(p => ({ ...p, [n.id]: e.target.value }))}
                                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addNoteLink(n.id, linkPick[n.id] || ''); } }}
                                            placeholder="Tautkan topik / catatan..."
                                            style={{ flex: 1, minWidth: 0, background: '#0c1428', border: '1px solid #2e3d59', borderRadius: 7, padding: '5px 8px', color: '#e8efff', fontSize: 11 }}
                                        />
                                        <datalist id={`rel-${n.id}`}>
                                            {candidates.map(c => <option key={c} value={c} />)}
                                        </datalist>
                                        <button type="button" className="secondary" style={{ padding: '5px 9px', fontSize: 11 }} onClick={() => addNoteLink(n.id, linkPick[n.id] || '')}>+ Relasi</button>
                                    </div>
                                    <small>{n.updated}</small>
                                </article>
                            );
                        })}
                        <button className="note-card new-note" onClick={() => openAdd('note')}><Plus size={24} /><b>Buat catatan baru</b><small>Tuangkan ide dan materi kuliahmu</small></button>
                    </div>
                </>}

                {page === 'Dokumen' && <><ReferenceScreens page={page} onUpload={(cat?: string, meta?: { ch?: string; stage?: string }) => { upCat.current = cat || 'Dokumen Kuliah'; upMeta.current = meta || {}; fileRef.current?.click(); }} docs={docs} onDownload={downloadDoc} onDelete={deleteDoc} onNotice={setNotice} busy={docBusy} /><input ref={fileRef} type="file" hidden multiple onChange={e => { uploadFiles(e.target.files, upCat.current, upMeta.current); e.target.value = ''; }} /></>}
                {['Skripsi & Tugas Akhir', 'Peta Konsep & Knowledge Graph'].includes(page) && <ReferenceScreens page={page} docs={docs} onDownload={downloadDoc} notes={notes} tasks={tasks} schedules={schedules} initialSelected={focusGraphNode || undefined} onNavigatePage={setPage} onNotice={setNotice} initialGraphState={graphState} onSaveGraph={saveGraphToBlobs} onToggleNoteChecklist={toggleChecklistInNote} onAddNoteChecklist={addChecklistToNote} />}
                {page === 'Keuangan' && <Finance notify={setNotice} cloud={cloud} cloudReady={cloudReady} initial={finData} onChange={d => { finRef.current = d; setFinTick(n => n + 1); }} />}
                {page === 'Ujian' && <><PageTitle eyebrow="EXAM PREPARATION" title="Persiapan Ujian" desc="Rencanakan persiapan ujian dan pantau kesiapan setiap mata kuliah." action={<button className="primary" onClick={() => openAdd('task')}><Plus size={17} /> Tambah agenda</button>} /><div className="panel exam-empty"><div className="empty-icon"><GraduationCap size={28} /></div><h3>Persiapkan ujian dengan terencana</h3><p>Tambahkan agenda ujian sebagai event kalender atau tugas belajar, lalu buat rangkuman dan kuis latihan dengan AI Assistant.</p><button className="secondary" onClick={() => setPage('AI Assistant')}>Buka AI Assistant <Sparkles size={15} /></button></div></>}
                {page === 'Focus Mode' && <><PageTitle eyebrow="DEEP WORK" title="Focus Mode" desc="Kurangi distraksi dan bangun sesi belajar yang konsisten." /><div className="focus-layout"><div className="panel focus-main"><div className="focus-tabs">{(['focus', 'short', 'long'] as const).map((m) => <button className={focusMode === m ? 'selected' : ''} key={m} onClick={() => { setFocusMode(m); setFocusRunning(false); setFocusSeconds(m === 'focus' ? 1500 : m === 'short' ? 300 : 900); }}>{m === 'focus' ? 'Fokus' : m === 'short' ? 'Istirahat pendek' : 'Istirahat panjang'}</button>)}</div><div className="timer-ring"><div><strong>{String(Math.floor(focusSeconds / 60)).padStart(2, '0')}:{String(focusSeconds % 60).padStart(2, '0')}</strong><small>{focusRunning ? 'SEDANG BERJALAN' : 'SIAP MEMULAI'}</small></div></div><input className="focus-label" value={focusLabel} onChange={e => setFocusLabel(e.target.value)} /><div className="timer-actions"><button className="primary" onClick={() => setFocusRunning(!focusRunning)}>{focusRunning ? 'Pause' : 'Mulai fokus'} <Timer size={16} /></button><button className="secondary" onClick={() => { setFocusRunning(false); setFocusSeconds(focusMode === 'focus' ? 1500 : focusMode === 'short' ? 300 : 900); }}>Reset</button></div><p className="muted-center">Tips: jauhkan ponsel, tutup tab yang tidak diperlukan, dan fokus pada satu tujuan.</p></div><div className="panel focus-side"><div className="focus-icon"><Target /></div><h3>Target sesi ini</h3><p>Selesaikan satu pekerjaan penting sebelum berpindah ke aktivitas lain.</p><div className="focus-tip"><b>Metode Pomodoro</b><span>25 menit fokus · 5 menit istirahat</span></div><div className="focus-tip"><b>Jaga konsistensi</b><span>Mulai dari sesi kecil dan tingkatkan bertahap.</span></div></div></div></>}
                {page === 'AI Assistant' && <><PageTitle eyebrow="YOUR STUDY COMPANION" title="AI Assistant" desc="Teman belajar untuk memahami materi dan menyusun strategi akademik." /><div className="chat-panel panel"><div className="chat-head"><div className="ai-avatar"><Sparkles /></div><div><b>Student OS AI</b><small><span /> Asisten akademik siap membantu</small></div><span className="soft-chip">AI POWERED</span></div><div className="chat-messages">{chat.map((m, i) => <div className={`chat-message ${m.role}`} key={i}><div className="chat-bubble">{m.content}{!!m.files?.length && <div className="chat-files">📎 {m.files.join(', ')}</div>}</div></div>)}{chatLoading && <div className="chat-message assistant"><div className="chat-bubble">Sedang berpikir…</div></div>}</div><div className="prompt-chips">{['Rangkum materi ini', 'Buatkan 5 soal latihan', 'Susun jadwal belajar', 'Jelaskan konsep sulit'].map(x => <button key={x} onClick={() => setChatInput(x)}>{x}</button>)}</div>{!!aiFiles.length && <div className="chat-chips">{aiFiles.map((f, i) => <span className="chat-chip" key={f.name + i}><Paperclip size={12} /> {f.name}<button title="Hapus lampiran" onClick={() => setAiFiles(v => v.filter((_, k) => k !== i))}><X size={12} /></button></span>)}</div>}<input ref={aiFileRef} type="file" hidden multiple accept={AI_ACCEPT} onChange={e => pickAiFiles(e.target.files)} /><div className="chat-compose"><button className="secondary chat-attach" title="Lampirkan file (PDF, DOCX, teks/kode, gambar)" onClick={() => aiFileRef.current?.click()} disabled={chatLoading}><Paperclip size={17} /></button><input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()} placeholder={aiFiles.length ? "Tulis pertanyaan tentang file ini (opsional)..." : "Tanyakan sesuatu tentang materi kuliah..."} /><button className="primary send-btn" onClick={sendChat} disabled={chatLoading}><Send size={17} /></button></div><p className="ai-disclaimer">Periksa kembali informasi penting dan gunakan AI sebagai pendamping belajar.</p></div></>}
                {page === 'Statistik' && <><PageTitle eyebrow="YOUR PROGRESS" title="Statistik Produktivitas" desc="Kenali pola belajarmu dan evaluasi perkembangan akademik." /><div className="stat-grid"><Stat icon={<CheckCircle2 />} label="Tugas selesai" value={completed} tone="green" /><Stat icon={<Clock3 />} label="Tugas aktif" value={pending} tone="orange" /><Stat icon={<TrendingUp />} label="Penyelesaian" value={`${tasks.length ? Math.round(completed / tasks.length * 100) : 0}%`} tone="blue" /><Stat icon={<Zap />} label="Konsistensi" value="—" change="Data sesi fokus akan tampil di sini" tone="violet" /></div><div className="panel analytics-panel"><div className="panel-head"><div><h3>Aktivitas belajar</h3><p>Visualisasi contoh aktivitas mingguan</p></div><span className="soft-chip">Minggu ini</span></div><div className="mini-chart tall">{['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d, i) => <div className="bar-col" key={d}><b>{[2, 4, 3, 5, 3, 2, 1][i]}j</b><div className="bar-track"><div className="bar-fill" style={{ height: `${[40, 75, 55, 95, 60, 35, 20][i]}%` }} /></div><small>{d}</small></div>)}</div><p className="chart-note">Grafik ilustrasi. Statistik waktu belajar aktual akan dihitung dari sesi Focus Mode yang tersimpan.</p></div></>}
                {page === 'Notifikasi' && <><PageTitle eyebrow="STAY ON TRACK" title="Notifikasi" desc="Pengingat kuliah, kegiatan, dan deadline yang akan datang." action={notifPerm === 'default' ? <button className="primary" onClick={enableNotif}><Bell size={16} /> Aktifkan notifikasi browser</button> : <span className="soft-chip">{notifPerm === 'granted' ? 'Notifikasi browser aktif' : notifPerm === 'denied' ? 'Notifikasi diblokir browser' : 'Tidak didukung'}</span>} /><div className="panel notification-list">{notifs.length ? notifs.map(n => <div className="notification-item" key={n.id}><div className={`notification-icon ${n.kind === 'task' ? 'orange' : n.kind === 'act' ? 'blue' : 'violet'}`}>{n.kind === 'task' ? <AlarmClock /> : n.kind === 'act' ? <CalendarDays /> : <BookOpen />}</div><div><b>{n.title}</b><p>{n.desc}</p><small>{n.kind === 'task' ? 'Tugas' : n.kind === 'act' ? 'Kegiatan' : 'Kuliah'}</small></div></div>) : <div className="empty-state">Tidak ada pengingat saat ini. Semua aman ✨</div>}</div><p className="settings-desc" style={{ marginTop: 12 }}>Pengingat muncul selama aplikasi terbuka di browser (kegiatan sesuai pengaturan pengingatnya, kuliah 15 menit sebelum mulai).</p></>}
                {page === 'Pengaturan' && <><PageTitle eyebrow="PREFERENCES" title="Pengaturan" desc="Kelola akun, data, dan preferensi Student OS." /><div className="settings-grid"><section className="panel settings-section"><h3>Penyimpanan</h3><div className="setting-row"><div><b>Mode penyimpanan aktif</b><p>{authUser.storageMode === 'local' ? 'Mode Lokal: data jadwal, tugas, catatan, dan kegiatan disimpan di browser perangkat ini.' : cloud ? 'Mode Cloud aktif. Catatan, jadwal, dan tugas disimpan di ' + (cloudBackend || 'cloud') + '; file dokumen disimpan di Backblaze B2.' : 'Mode Cloud dipilih; menunggu koneksi penyimpanan cloud.'}</p></div><span className="soft-chip">{authUser.storageMode === 'local' ? 'Lokal' : cloud ? 'Cloud aktif' : 'Cloud'}</span></div><div className="button-row" style={{ marginTop: 12 }}><button className={authUser.storageMode === 'local' ? 'primary' : 'secondary'} onClick={() => changeStorageMode('local')} disabled={authUser.storageMode === 'local'}> <Laptop size={16} /> Gunakan Lokal</button><button className={authUser.storageMode === 'cloud' ? 'primary' : 'secondary'} onClick={() => changeStorageMode('cloud')} disabled={authUser.storageMode === 'cloud'}><Sparkles size={16} /> Gunakan Cloud</button></div><p className="settings-desc" style={{ marginTop: 10 }}>Mode Lokal menyimpan data hanya di browser/perangkat ini. Mode Cloud menyimpan data di server (Backblaze B2) dan bisa dibuka dari perangkat lain. Data kedua mode tidak otomatis digabungkan.</p></section><section className="panel settings-section"><h3>Backup & Restore</h3><p className="settings-desc">Ekspor data jadwal, tugas, dan catatan ke file JSON. Simpan backup di tempat aman.</p><div className="button-row"><button className="primary" onClick={exportBackup}><ArrowDownToLine size={16} /> Backup data</button><button className="secondary" onClick={() => document.getElementById('backup-file')?.click()}><ArrowUpFromLine size={16} /> Restore</button><input id="backup-file" type="file" accept="application/json" hidden onChange={e => importBackup(e.target.files?.[0])} /></div></section><section className="panel settings-section"><h3>Notifikasi & Suara</h3><div className="setting-row"><div><b>Nada dering notifikasi</b><p>Suara pendek bergaya iPhone untuk deadline, kegiatan, dan pengingat kuliah saat Student OS terbuka.</p></div><span className="soft-chip">{soundEnabled ? 'Aktif' : 'Nonaktif'}</span></div><div className="button-row" style={{ marginTop: 12 }}><button className={soundEnabled ? 'primary' : 'secondary'} onClick={toggleNotificationSound}><Bell size={16} /> {soundEnabled ? 'Matikan suara' : 'Aktifkan suara'}</button><button className="secondary" onClick={testNotificationSound}><Zap size={16} /> Tes suara</button></div><p className="settings-desc" style={{ marginTop: 10 }}>Di iPhone/iPad, tekan Aktifkan suara terlebih dahulu agar browser mengizinkan pemutaran audio. Suara tidak dapat menjamin pengingat saat browser ditutup.</p></section><section className="panel settings-section"><h3>Tampilan</h3><div className="setting-row"><div><b>Dark Premium</b><p>Tema gelap aktif dengan aksen biru dan ungu.</p></div><span className="soft-chip">Aktif</span></div></section><section className="panel settings-section"><h3>Integrasi</h3><div className="setting-row"><div><b>Backblaze B2</b><p>Penyimpanan file dokumen dan data aplikasi (catatan, jadwal, tugas).</p></div><span className={`status-dot ${cloud ? 'online' : ''}`} /></div><div className="setting-row"><div><b>OpenAI API</b><p>Asisten AI membutuhkan API key di server.</p></div><span className="soft-chip">Server-side</span></div></section></div></>}
            </div><footer className="footer"><span>© 2026 Student OS</span><span>Made for your academic journey <span className="footer-star">✦</span></span></footer></main>
        {showModal && <div className="modal-backdrop" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">QUICK CREATE</span><h2>{modalType === 'task' ? 'Tambah tugas' : modalType === 'schedule' ? (editId ? 'Ubah jadwal kuliah' : 'Tambah jadwal kuliah') : modalType === 'activity' ? (editId ? 'Ubah kegiatan' : 'Tambah kegiatan') : 'Buat catatan baru'}</h2></div><button className="icon-btn" onClick={() => setShowModal(false)}><X /></button></div><label>Nama / Judul</label><input autoFocus value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder={modalType === 'schedule' ? 'Contoh: Algoritma & Pemrograman' : modalType === 'activity' ? 'Contoh: Rapat organisasi' : 'Masukkan judul...'} />{modalType === 'activity' ? <><label>Kategori</label><select value={actCat} onChange={e => setActCat(e.target.value)}>{Object.keys(actCats).map(c => <option key={c} value={c}>{c}</option>)}</select><label>Tanggal</label><input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} /><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}><div><label>Jam mulai</label><input type="time" value={formStart} onChange={e => setFormStart(e.target.value)} /></div><div><label>Jam selesai</label><input type="time" value={formEnd} onChange={e => setFormEnd(e.target.value)} /></div></div><label>Tempat</label><input value={actPlace} onChange={e => setActPlace(e.target.value)} placeholder="Contoh: Aula kampus" /><label>Pengingat</label><select value={actRemind} onChange={e => setActRemind(Number(e.target.value))}>{remindOpts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></> : <><label>{modalType === 'schedule' ? 'Nama dosen' : modalType === 'note' ? 'Kategori / Mata kuliah' : 'Mata kuliah'}</label>{modalType === 'schedule' ? <input value={formCourse} onChange={e => setFormCourse(e.target.value)} placeholder="Contoh: Dr. Budi Santoso" /> : courseOptions.length ? <><select value={courseOther ? '__other' : formCourse} onChange={e => { if (e.target.value === '__other') { setCourseOther(true); setFormCourse(''); } else { setCourseOther(false); setFormCourse(e.target.value); } }}><option value="">Pilih mata kuliah</option>{courseOptions.map(c => <option key={c} value={c}>{c}</option>)}<option value="__other">Lainnya (ketik sendiri)</option></select>{courseOther && <input style={{ marginTop: 8 }} autoFocus value={formCourse} onChange={e => setFormCourse(e.target.value)} placeholder="Ketik nama mata kuliah" />}</> : <input value={formCourse} onChange={e => setFormCourse(e.target.value)} placeholder="Contoh: Algoritma & Pemrograman" />}{modalType === 'schedule' && <><label>Hari</label><select value={formDay} onChange={e => setFormDay(Number(e.target.value))}>{days.slice(1).map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</select><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}><div><label>Jam mulai</label><input type="time" value={formStart} onChange={e => setFormStart(e.target.value)} /></div><div><label>Jam selesai</label><input type="time" value={formEnd} onChange={e => setFormEnd(e.target.value)} /></div></div><label>Ruangan</label><input value={formRoom} onChange={e => setFormRoom(e.target.value)} placeholder="Contoh: Lab Komputer 2" /></>}</>}{modalType === 'task' && <><label>Deadline</label><input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} /><label>Prioritas</label><select value={formPriority} onChange={e => setFormPriority(e.target.value as any)}><option value="low">Rendah</option><option value="medium">Sedang</option><option value="high">Tinggi</option></select></>}<div className="modal-actions"><button className="secondary" onClick={() => setShowModal(false)}>Batal</button><button className="primary" onClick={addItem}>Simpan <Check size={16} /></button></div></div></div>}
        {needPass && <div className="modal-backdrop"><div className="modal"><div className="modal-head"><div><span className="eyebrow">PRIVATE WORKSPACE</span><h2>Masukkan kode akses</h2></div></div><p className="settings-desc">Data tersimpan di cloud dan dilindungi kode akses (APP_PASSCODE).</p><label>Kode akses</label><input type="password" value={passInput} onChange={e => setPassInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { try { localStorage.setItem('sos_pass', passInput) } catch { } loadCloud(); } }} /><div className="modal-actions"><button className="primary" onClick={() => { try { localStorage.setItem('sos_pass', passInput) } catch { } loadCloud(); }}>Buka</button></div></div></div>}
        {cloud && <div className="sync-chip">{{ idle: '☁ Cloud aktif', saving: '☁ Menyimpan…', saved: '☁ Tersimpan', error: '⚠ Gagal menyimpan' }[syncState]}</div>}
        {notice && <div className="toast"><CheckCircle2 size={17} />{notice}<button onClick={() => setNotice('')}><X size={15} /></button></div>}
    </div>;
}
function Stat({ icon, label, value, change, tone }: { icon: any; label: string; value: any; change?: string; tone: string }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{change || 'Data akademik'}</small></div></div> }
function TaskRow({ task, onToggle, onDelete }: { task: Task; onToggle: (id: string) => void; onDelete: (id: string) => void }) { return <div className={`task-row ${task.status === 'done' ? 'is-done' : ''}`}><button className={`task-check ${task.status === 'done' ? 'checked' : ''}`} onClick={() => onToggle(task.id)}>{task.status === 'done' && <Check size={13} />}</button><div className="task-copy"><b>{task.title}</b><small>{task.course || 'Umum'} · {task.due ? new Date(task.due + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Tanpa deadline'}</small></div><span className={`priority ${task.priority}`}>{task.priority === 'high' ? 'Tinggi' : task.priority === 'medium' ? 'Sedang' : 'Rendah'}</span><button className="icon-btn task-delete" onClick={() => onDelete(task.id)}><Trash2 size={15} /></button></div> }
function PageTitle({ eyebrow, title, desc, action }: { eyebrow: string; title: string; desc: string; action?: any }) { return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div>{action}</div> }
function Empty({ text }: { text: string }) { return <div className="empty-state"><CircleHelp size={20} />{text}</div> }
function ListIcon() { return <Archive /> }

function Clock() {
    const [mounted, setMounted] = useState(false);
    const [n, setN] = useState(() => new Date());

    useEffect(() => {
        setMounted(true);
        setN(new Date());
        const i = setInterval(() => setN(new Date()), 1000);
        return () => clearInterval(i);
    }, []);

    return (
        <div className="clock">
            <Clock3 size={26} />
            <div>
                <b>{mounted ? n.toLocaleTimeString('id-ID', { hour12: false }).replace(/\./g, ':') : '--:--:--'}</b>
                <small>{mounted ? n.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'Memuat...'}</small>
            </div>
        </div>
    );
}

const toMin = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3, 5);
type Att = { name: string; kind: 'text' | 'image' | 'pdf' | 'docx'; mime?: string; data?: string; text?: string; size: number };
const AI_MAX_BYTES = 4 * 1024 * 1024, AI_MAX_FILES = 3;
const AI_ACCEPT = '.pdf,.docx,.txt,.md,.csv,.tsv,.json,.py,.js,.jsx,.ts,.tsx,.java,.c,.cpp,.cs,.php,.sql,.html,.css,.xml,.yml,.yaml,.log,.tex,image/png,image/jpeg,image/webp,image/gif';
const AI_TEXT_EXT = /\.(txt|md|csv|tsv|json|py|js|jsx|ts|tsx|java|c|cpp|h|cs|php|rb|go|rs|sql|html|css|xml|yml|yaml|ini|log|tex|r)$/i;
const toB64 = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
async function readAtt(f: File): Promise<Att | null> {
    if (/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return { name: f.name, kind: 'image', mime: f.type, data: await toB64(f), size: f.size };
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) return { name: f.name, kind: 'pdf', data: await toB64(f), size: f.size };
    if (/\.docx$/i.test(f.name)) return { name: f.name, kind: 'docx', data: await toB64(f), size: f.size };
    if (f.type.startsWith('text/') || AI_TEXT_EXT.test(f.name)) return { name: f.name, kind: 'text', text: (await f.text()).slice(0, 60000), size: f.size };
    return null;
}
const smooth = (P: ReadonlyArray<readonly [number, number]>) => P.map((p, i) => i ? `C${(P[i - 1][0] + p[0]) / 2} ${P[i - 1][1]} ${(P[i - 1][0] + p[0]) / 2} ${p[1]} ${p[0]} ${p[1]}` : `M${p[0]} ${p[1]}`).join(' ');
function Spark({ c, data }: { c: string; data?: number[] }) {
    const d = data && data.length > 1 ? data : [0, 0], max = Math.max(...d, 1);
    const line = smooth(d.map((v, i) => [i * 120 / (d.length - 1), 44 - (v / max) * 36] as const));
    return <svg className="spark" viewBox="0 0 120 50" preserveAspectRatio="none"><defs><linearGradient id={'g' + c.slice(1)} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".35" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient></defs><path d={line + ' L120 50 L0 50Z'} fill={'url(#g' + c.slice(1) + ')'} /><path d={line} fill="none" stroke={c} strokeWidth="2" /></svg>
}
function Dash({ name, schedules, tasks, setPage, openAdd }: { name: string; schedules: Schedule[]; tasks: Task[]; setPage: (p: string) => void; openAdd: (t: 'task' | 'schedule' | 'note') => void }) {
    const now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), [cal, setCal] = useState(new Date());
    const greeting = now.getHours() < 11 ? 'Selamat pagi' : now.getHours() < 15 ? 'Selamat siang' : now.getHours() < 18 ? 'Selamat sore' : 'Selamat malam';
    const list = schedules.filter(s => s.day === now.getDay()).sort((a, b) => a.start.localeCompare(b.start));
    const active = tasks.filter(t => t.status !== 'done'), done = tasks.length - active.length;
    const upcoming = [...active].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);
    const courses = new Set(schedules.map(s => s.title)).size, prod = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    // ---- Statistik nyata dari data tugas & jadwal ----
    const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
    const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const rate = (from: Date, to: Date) => { const a = iso(from), b = iso(to), ts = tasks.filter(t => t.due >= a && t.due <= b); return { total: ts.length, done: ts.filter(t => t.status === 'done').length }; };
    const pctOf = (r: { total: number; done: number }) => r.total ? Math.round(r.done / r.total * 100) : null;
    const [range, setRange] = useState<'7D' | '30D' | '90D'>('7D');
    const dayName = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const buckets = range === '7D' ? Array.from({ length: 7 }, (_, i) => { const d = addDays(today0, i - 6); return { from: d, to: d, label: dayName[d.getDay()], tip: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) }; })
        : range === '30D' ? Array.from({ length: 30 }, (_, i) => { const d = addDays(today0, i - 29); return { from: d, to: d, label: i % 5 === 4 || i === 0 ? String(d.getDate()) : '', tip: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) }; })
            : Array.from({ length: 13 }, (_, i) => { const to = addDays(today0, (i - 12) * 7), from = addDays(to, -6); return { from, to, label: i % 2 === 0 ? `${from.getDate()}/${from.getMonth() + 1}` : '', tip: `${from.getDate()}/${from.getMonth() + 1} – ${to.getDate()}/${to.getMonth() + 1}` }; });
    const series = buckets.map(b => { const r = rate(b.from, b.to); return { ...b, ...r, v: pctOf(r) }; });
    const pts = series.map((s, i) => ({ ...s, x: 30 + i * (570 / (series.length - 1)), y: s.v === null ? null : 150 - s.v * 1.3 }));
    const runs: typeof pts[] = []; let cur: typeof pts = [];
    pts.forEach(p => { if (p.y === null) { if (cur.length) runs.push(cur); cur = []; } else cur.push(p); }); if (cur.length) runs.push(cur);
    const hasData = pts.some(p => p.y !== null), lastPt = [...pts].reverse().find(p => p.y !== null);
    const wk = rate(addDays(today0, -6), today0), prevWk = rate(addDays(today0, -13), addDays(today0, -7));
    const pNow = pctOf(wk), pPrev = pctOf(prevWk), prodDelta = pNow !== null && pPrev !== null ? pNow - pPrev : 0;
    const dueSoon = active.filter(t => t.due >= iso(today0) && t.due <= iso(addDays(today0, 7))).length;
    const last7 = Array.from({ length: 7 }, (_, i) => rate(addDays(today0, i - 6), addDays(today0, i - 6)));
    const next7 = Array.from({ length: 7 }, (_, i) => { const k = iso(addDays(today0, i)); return active.filter(t => t.due === k).length; });
    const perDay = [1, 2, 3, 4, 5, 6, 0].map(dd => schedules.filter(s => s.day === dd).length);
    const stats = [
        [BookOpen, 'Mata Kuliah', courses, `${list.length} hari ini`, '#3b82f6', 'blue', perDay],
        [ClipboardList, 'Tugas Aktif', active.length, `${dueSoon} dalam 7 hari`, '#a078ff', 'violet', next7],
        [CheckCircle2, 'Tugas Selesai', done, `${wk.done} minggu ini`, '#22d3a0', 'green', last7.map(r => r.done)],
        [Target, 'Produktivitas', prod + '%', prodDelta > 0 ? `↑ +${prodDelta}% vs minggu lalu` : prodDelta < 0 ? `↓ ${prodDelta}% vs minggu lalu` : '→ sama seperti minggu lalu', '#f4a24a', 'orange', last7.map(r => pctOf(r) ?? 0)],
    ] as const;
    const first = new Date(cal.getFullYear(), cal.getMonth(), 1), offset = (first.getDay() + 6) % 7, count = new Date(cal.getFullYear(), cal.getMonth() + 1, 0).getDate();
    const cells = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
    const dueSet = new Set(active.map(t => t.due));
    const tools = [[ClipboardList, 'Tambah Tugas', () => openAdd('task')], [SquarePen, 'Buat Catatan', () => openAdd('note')], [Timer, 'Pomodoro Timer', () => setPage('Focus Mode')], [Bot, 'AI Assistant', () => setPage('AI Assistant')], [Upload, 'Upload Dokumen', () => setPage('Dokumen')], [CalendarDays, 'Lihat Kalender', () => setPage('Kalender Akademik')]] as const;
    const dl = (d: string) => { const n = Math.round((new Date(d + 'T00:00:00').getTime() - new Date(now.toDateString()).getTime()) / 86400000); return n <= 0 ? ['Hari Ini', 'red'] : n === 1 ? ['Besok', 'amber'] : [n + ' Hari Lagi', 'blue'] };
    return <div className="dash">
        <div className="d-hero"><div><h1><span className="wave">👋</span> {greeting}, <em>{name}!</em></h1><p>Semoga harimu penuh semangat untuk belajar dan meraih prestasi ✨</p></div><blockquote className="quote">“Belajar hari ini,<br />untuk masa depan yang lebih baik.”</blockquote></div>
        <div className="d-stats">{stats.map(([I, l, v, c, col, t, series2]) => <div className={'d-stat ' + t} key={l}><div className="d-ico"><I size={28} /></div><div><span>{l}</span><strong>{v} <small>{c}</small></strong></div><Spark c={col} data={[...series2]} /></div>)}</div>
        <div className="d-row1">
            <section className="d-panel"><div className="d-head"><h3><CalendarDays size={20} /> Jadwal Hari Ini</h3><button onClick={() => setPage('Jadwal Kuliah')}>Lihat Semua →</button></div><div className="timeline">{list.length ? list.map(s => { const st = nm > toMin(s.end) ? 0 : nm >= toMin(s.start) ? 1 : 2; return <div className="tl-item" key={s.id}><i style={{ background: s.color }} /><span className="tl-time">{s.start} – {s.end}</span><div className="tl-body"><b>{s.title}</b><small>👤 {s.lecturer} &nbsp; ▫ {s.room}</small></div><em className={'pill p' + st}>{['Selesai ✓', 'Berlangsung', 'Mendatang'][st]}</em></div> }) : <div className="empty-state">Tidak ada kuliah hari ini.</div>}</div></section>
            <section className="d-panel"><div className="d-head"><h3><CheckCircle2 size={20} className="g" /> Deadline Terdekat</h3><button onClick={() => setPage('Tugas & Deadline')}>Lihat Semua →</button></div>{upcoming.map((t, i) => { const [l, c] = dl(t.due); return <div className="dl-item" key={t.id}><div className={'dl-ico i' + i}><FileText size={22} /></div><div><em className={'tag ' + c}>{l}</em><b>{t.title}</b><small>Mata Kuliah: {t.course}</small></div><span className={'dl-time ' + c}>◷ 23:59</span></div> })}{!upcoming.length && <div className="empty-state">Tidak ada deadline. Hebat!</div>}</section>
            <section className="d-panel"><div className="d-head"><h3><CalendarDays size={20} /> Kalender Akademik</h3><span className="nav2"><button onClick={() => setCal(new Date(cal.getFullYear(), cal.getMonth() - 1, 1))}><ChevronLeft size={16} /></button><button onClick={() => setCal(new Date(cal.getFullYear(), cal.getMonth() + 1, 1))}><ChevronRight size={16} /></button></span></div><div className="mc-title">{cal.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</div><div className="mc-grid">{['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => <b key={d}>{d}</b>)}{cells.map((n, i) => { const iso = n ? new Date(Date.UTC(cal.getFullYear(), cal.getMonth(), n)).toISOString().slice(0, 10) : ''; const isT = n && new Date(cal.getFullYear(), cal.getMonth(), n).toDateString() === now.toDateString(); return <span key={i} className={isT ? 'today' : ''}>{n}{n && dueSet.has(iso) && <u />}</span> })}</div></section>
        </div>
        <div className="d-row2">
            <section className="d-panel"><div className="d-head"><h3><TrendingUp size={20} /> Statistik Produktivitas</h3><span className="seg">{(['7D', '30D', '90D'] as const).map(k => range === k ? <b key={k}>{k}</b> : <i key={k} role="button" style={{ cursor: 'pointer' }} onClick={() => setRange(k)}>{k}</i>)}</span></div><svg viewBox="0 0 620 200" className="chart"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4f7cff" stopOpacity=".5" /><stop offset="1" stopColor="#4f7cff" stopOpacity="0" /></linearGradient></defs>{[0, 25, 50, 75, 100].map(v => <g key={v}><line x1="30" x2="600" y1={150 - v * 1.3} y2={150 - v * 1.3} stroke="#26324d" strokeDasharray="3 4" /><text x="0" y={154 - v * 1.3} fill="#91a0b8" fontSize="11">{v}%</text></g>)}{runs.map((r, k) => { const line = smooth(r.map(p => [p.x, p.y as number] as const)); return r.length > 1 && <g key={k}><path d={line + ` L${r[r.length - 1].x} 150 L${r[0].x} 150Z`} fill="url(#cg)" /><path d={line} fill="none" stroke="#5b8cff" strokeWidth="2.5" /></g>; })}{pts.map((p, i) => p.y !== null && <circle key={i} cx={p.x} cy={p.y} r={range === '30D' ? 3 : 4} fill="#cfe0ff" stroke="#5b8cff"><title>{`${p.tip}: ${p.v}% (${p.done}/${p.total} tugas)`}</title></circle>)}{lastPt && lastPt.y !== null && <g><rect x={lastPt.x - 24} y={lastPt.y - 34} width="48" height="22" rx="8" fill="#1a2440" stroke="#3b4f86" /><text x={lastPt.x} y={lastPt.y - 19} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">{lastPt.v}%</text></g>}{pts.map((p, i) => p.label && <text key={'l' + i} x={p.x} y="178" textAnchor="middle" fill="#91a0b8" fontSize="11">{p.label}</text>)}{!hasData && <text x="315" y="92" textAnchor="middle" fill="#91a0b8" fontSize="13">Belum ada tugas dengan deadline di periode ini.</text>}</svg></section>
            <section className="d-panel"><div className="d-head"><h3>⚡ Tools Cepat</h3></div><div className="tools">{tools.map(([I, l, f]) => <button key={l} onClick={f}><I size={22} />{l}</button>)}</div></section>
            <section className="d-panel ai"><div className="bubble">Ada yang bisa saya bantu?</div><svg viewBox="0 0 120 130" className="robot"><line x1="60" y1="8" x2="60" y2="22" stroke="#9db4ff" strokeWidth="3" /><circle cx="60" cy="7" r="5" fill="#5b8cff" /><rect x="26" y="22" width="68" height="52" rx="22" fill="#e8eeff" /><rect x="34" y="31" width="52" height="34" rx="14" fill="#10173a" /><circle cx="48" cy="48" r="6" fill="#3fd0ff" /><circle cx="72" cy="48" r="6" fill="#3fd0ff" /><rect x="38" y="78" width="44" height="40" rx="18" fill="#dbe4ff" /><circle cx="60" cy="98" r="7" fill="#5b8cff" /><circle cx="22" cy="48" r="7" fill="#7b61ff" /><circle cx="98" cy="48" r="7" fill="#7b61ff" /></svg><button className="chat-btn" onClick={() => setPage('AI Assistant')}>Chat dengan AI →</button></section>
        </div></div>;
}