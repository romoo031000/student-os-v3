'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Trash2, FolderOpen, Cloud, FileText, BriefcaseBusiness, Link2, Upload, Plus, Download, ExternalLink, Sparkles, CalendarDays, Clock3, Network, LayoutGrid, List, X, Check, GraduationCap } from 'lucide-react';

type Doc = { key: string; name: string; size: number; type?: string; at: string; cat?: string; local?: boolean };
export type NoteChecklistItem = { id: string; text: string; done: boolean };
export type NoteItem = {
    id: string;
    title: string;
    course: string;
    content: string;
    updated: string;
    links?: string[];
    checklist?: NoteChecklistItem[];
};
type TaskItem = { id: string; title: string; course: string; due: string; priority: string; status: string };
type ScheduleItem = { id: string; title: string; lecturer: string; room: string; day: number; start: string; end: string; color: string };
export type GraphStatePayload = {
    customNodes: { label: string; course: string }[];
    manualEdges: [string, string][];
};

type Props = {
    page: string;
    onUpload?: (cat?: string) => void;
    docs?: Doc[];
    onDownload?: (d: Doc) => void;
    onDelete?: (d: Doc) => void;
    onNotice?: (m: string) => void;
    busy?: boolean;
    notes?: NoteItem[];
    tasks?: TaskItem[];
    schedules?: ScheduleItem[];
    initialSelected?: string;
    onNavigatePage?: (p: string) => void;
    initialGraphState?: GraphStatePayload | null;
    onSaveGraph?: (payload: GraphStatePayload) => Promise<void> | void;
    onToggleNoteChecklist?: (noteId: string, itemId: string) => void;
    onAddNoteChecklist?: (noteId: string, text: string) => void;
};

type GraphNode = {
    id: string;
    label: string;
    course: string;
    kind: 'core' | 'course' | 'note' | 'task' | 'custom';
    x: number;
    y: number;
    note?: NoteItem;
};

const fmtSize = (b: number) => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const fmtDate = (s: string) => { const d = new Date(s); return isNaN(+d) ? '-' : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) };
const act: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, background: 'transparent', border: 0, color: '#bfc9dc', fontSize: 10, cursor: 'pointer', padding: '2px 8px 2px 0' };
const catMap: Record<string, string> = { 'Dokumen Kuliah': 'Dokumen', 'Portofolio & Karya': 'Proyek', 'Sertifikat & CV': 'Sertifikat', 'Template & Riset': 'Template' };
const upOpts = [['Dokumen Kuliah', 'Makalah, laporan, tugas, materi kuliah'], ['Portofolio & Karya', 'Hasil proyek, desain, source code'], ['Sertifikat & CV', 'CV, sertifikat, surat rekomendasi'], ['Template & Riset', 'Template, jurnal, bahan riset']];
const cats = ['Semua File', 'Dokumen Kuliah', 'Portofolio & Karya', 'Sertifikat & CV', 'Template & Riset'];
const tabs = ['Ringkasan Harian', 'Focus & AI Assistant', 'Akademik & IPK', 'Keuangan & Statistik'];

const kindFill = (kind: GraphNode['kind'], course: string) => {
    if (kind === 'core') return '#7949d8';
    if (kind === 'note') return '#2b6cb0';
    if (kind === 'task') return '#b96b24';
    const c = course.toLowerCase();
    if (c.includes('diskrit') || c.includes('matematika')) return '#c53f79';
    if (c.includes('basis data') || c.includes('web')) return '#138e83';
    if (c.includes('sistem') || c.includes('jaringan')) return '#b96b24';
    return '#5146bf';
};

export default function ReferenceScreens({
    page,
    onUpload,
    docs = [],
    onDownload,
    onDelete,
    onNotice,
    busy,
    notes = [],
    tasks = [],
    schedules = [],
    initialSelected,
    onNavigatePage,
    initialGraphState,
    onSaveGraph,
    onToggleNoteChecklist,
    onAddNoteChecklist,
}: Props) {
    const [filter, setFilter] = useState('Semua File'), [search, setSearch] = useState(''), [view, setView] = useState<'grid' | 'list'>('grid');
    const [selId, setSelId] = useState<string | null>(null), [detail, setDetail] = useState(false), [showPf, setShowPf] = useState(false), [pf, setPf] = useState({ name: '', tags: '', status: 'Draft', link: '', desc: '', fileId: '' }), [viewPj, setViewPj] = useState<string[] | null>(null), [ed, setEd] = useState({ link: '', desc: '', fileId: '' }), [chk, setChk] = useState([true, true, false, false]), [extraPf, setExtraPf] = useState<string[]>([]), [hidden, setHidden] = useState<string[]>([]);

    const [customNodes, setCustomNodes] = useState<{ label: string; course: string }[]>([
        { label: 'Rekursi & Iterasi', course: 'Algoritma & Pemrograman Dasar' },
        { label: 'Normalisasi (1NF–3NF)', course: 'Basis Data' },
        { label: 'ERD & Relasi', course: 'Basis Data' },
    ]);
    const [manualEdges, setManualEdges] = useState<[string, string][]>([]);
    const [savingGraph, setSavingGraph] = useState(false);
    const hydratedGraphRef = useRef(false);

    const [localChecklists, setLocalChecklists] = useState<Record<string, NoteChecklistItem[]>>({});
    const [newChecklistText, setNewChecklistText] = useState('');

    const [connectTarget, setConnectTarget] = useState('');
    const [graphCourse, setGraphCourse] = useState('Semua Mata Kuliah');
    const [graphSearch, setGraphSearch] = useState('');
    const [layoutMode, setLayoutMode] = useState<'radial' | 'cluster' | 'hierarchy'>('radial');
    const [zoom, setZoom] = useState(1);
    const [layoutSeed, setLayoutSeed] = useState(0);
    const svgRef = useRef<SVGSVGElement | null>(null);

    const [newNode, setNewNode] = useState('');
    const [newNodeCourse, setNewNodeCourse] = useState('Umum');
    const [selected, setSelected] = useState<string>(initialSelected || 'Kurikulum Semester 1 (IF)');
    useEffect(() => { if (initialSelected) setSelected(initialSelected); }, [initialSelected]);

    useEffect(() => {
        if (!initialGraphState || hydratedGraphRef.current) return;
        hydratedGraphRef.current = true;
        if (initialGraphState.customNodes.length > 0) {
            setCustomNodes(initialGraphState.customNodes);
        }
        setManualEdges(initialGraphState.manualEdges);
    }, [initialGraphState]);

    const persistGraphToBlobs = async (
        nextNodes: { label: string; course: string }[],
        nextEdges: [string, string][]
    ) => {
        const payload: GraphStatePayload = { customNodes: nextNodes, manualEdges: nextEdges };
        setSavingGraph(true);
        try {
            if (onSaveGraph) {
                await onSaveGraph(payload);
            } else {
                const res = await fetch('/api/graph', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) throw new Error('Request failed');
            }
            onNotice?.('Perubahan Knowledge Graph tersimpan permanen ke Netlify Blobs.');
        } catch {
            onNotice?.('Tersimpan di sesi lokal, namun gagal menyinkronkan ke Netlify Blobs.');
        } finally {
            setSavingGraph(false);
        }
    };

    const files = [['Laporan Akhir Praktikum Basis Data.pdf', '4.2 MB', '08 Des 2026', 'Basis Data'], ['Makalah Aljabar Linier & Matriks.docx', '2.1 MB', '06 Des 2026', 'Matematika'], ['Sertifikat Web Developer - Dicoding.pdf', '1.8 MB', '01 Des 2026', 'Sertifikat'], ['Proposal Proyek Akhir Sistem Digital.pdf', '3.5 MB', '28 Nov 2026', 'Proyek']];
    const [projects, setProjects] = useState<string[][]>([['Aplikasi Manajemen Kantin - Basis Data', 'Web App', 'MySQL', 'UI/UX', '85%', 'GitHub & Live Demo'], ['Sistem Informasi Kasir Kafe - Pemrograman Dasar', 'Python', 'CLI', 'Tugas Akhir', '100%', 'Selesai (Nilai A)'], ['Desain Portofolio UI/UX Student OS', 'Figma', 'UI/UX', 'Case Study', 'Draft', 'Draft Portofolio']]);
    const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const agenda = [{ day: 0, time: '08:00 - 10:30', name: 'Algoritma & Pemrograman Dasar', kind: '3 SKS', c: 'purple' }, { day: 1, time: '10:00 - 12:30', name: 'Matematika Diskrit', kind: '3 SKS', c: 'blue' }, { day: 2, time: '09:00 - 10:30', name: 'Sistem Digital', kind: '3 SKS', c: 'purple' }, { day: 3, time: '08:00 - 10:30', name: 'Praktikum Basis Data', kind: '2 SKS', c: 'orange' }, { day: 4, time: '09:00 - 11:20', name: 'Bahasa Inggris Akademik', kind: '2 SKS', c: 'teal' }, { day: 0, time: '13:00 - 15:30', name: 'Sesi Mandiri: Praktikum', kind: 'Belajar', c: 'muted' }, { day: 2, time: '13:00 - 15:00', name: 'Basis Data', kind: '3 SKS', c: 'teal' }, { day: 3, time: '13:00 - 16:30', name: 'Pengerjaan Tugas Besar', kind: 'Padat · 4.5 jam', c: 'muted' }];
    const rows = [...docs.map(d => ({ id: d.key, name: d.name, size: fmtSize(d.size), date: fmtDate(d.at), bytes: d.size, cat: d.cat && catMap[d.cat] ? catMap[d.cat] : /sertifikat|certificate|\bcv\b|resume/i.test(d.name) ? 'Sertifikat' : /template|riset|jurnal|research/i.test(d.name) ? 'Template' : 'Dokumen', doc: d as Doc | undefined })), ...files.map(f => ({ id: 's:' + f[0], name: f[0], size: f[1], bytes: parseFloat(f[1]) * 1048576, date: f[2], cat: f[3], doc: undefined as Doc | undefined }))].filter(r => !hidden.includes(r.id));
    const inCat = (r: typeof rows[number], c: string) => c === 'Semua File' || (c === 'Dokumen Kuliah' && r.cat !== 'Sertifikat' && r.cat !== 'Template' && r.cat !== 'Proyek') || (c === 'Portofolio & Karya' && (r.cat === 'Proyek' || extraPf.includes(r.id))) || (c === 'Sertifikat & CV' && r.cat === 'Sertifikat') || (c === 'Template & Riset' && r.cat === 'Template');
    const count = (c: string) => rows.filter(r => inCat(r, c)).length;
    const visible = rows.filter(r => inCat(r, filter) && (r.name + ' ' + r.cat).toLowerCase().includes(search.toLowerCase()));
    const sel = rows.find(r => r.id === selId) || visible[0] || null;
    const fmtBig = (b: number) => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : b > 0 ? Math.max(1, Math.round(b / 1024)) + ' KB' : '0 KB';
    const usedBytes = rows.reduce((s, r) => s + r.bytes, 0), pct = usedBytes / (25 * 1073741824) * 100, pctLabel = usedBytes > 0 && pct < 1 ? '<1%' : Math.round(pct) + '%';
    const bucket = (r: typeof rows[number]) => extraPf.includes(r.id) || r.cat === 'Proyek' ? 'Portofolio' : /^(image|video|audio)\//.test(r.doc?.type || '') ? 'Media & Aset' : inCat(r, 'Dokumen Kuliah') ? 'Dokumen Kuliah' : 'Lainnya';
    const storageRows = ['Dokumen Kuliah', 'Portofolio', 'Media & Aset', 'Lainnya'].map(n => [n, fmtBig(rows.filter(r => bucket(r) === n).reduce((s, r) => s + r.bytes, 0))]);
    const certCount = rows.filter(r => r.cat === 'Sertifikat').length;
    const filledCats = cats.slice(1).filter(c => count(c) > 0).length;
    const addToPortfolio = () => { if (!sel) return; const n = sel.name.replace(/\.[^.]+$/, ''); if (projects.some(p => p[0] === n)) { onNotice?.('File ini sudah ada di portofolio.'); return; } setProjects(v => [...v, [n, 'Dokumen', sel.cat, '', 'Draft', 'Draft Portofolio', '', '', sel.id]]); setExtraPf(v => [...v, sel.id]); onNotice?.('“' + n + '” ditambahkan ke portofolio.'); };
    const share = async () => { if (!sel) return; if (sel.doc && !sel.doc.local) { const u = location.origin + '/api/files?key=' + encodeURIComponent(sel.doc.key); try { await navigator.clipboard.writeText(u); onNotice?.('Link disalin (hanya bisa dibuka oleh yang punya kode akses).'); } catch { onNotice?.(u); } } else onNotice?.(sel.doc ? 'File ini tersimpan lokal di browser, jadi belum bisa dibagikan lewat link. Deploy ke Netlify untuk berbagi link.' : 'Ini file contoh (demo), tidak ada link untuk dibagikan.'); };
    const removeRow = (r: typeof rows[number]) => { if (!window.confirm('Hapus file "' + r.name + '"? Tindakan ini tidak bisa dibatalkan.')) return; if (r.doc) onDelete?.(r.doc); else setHidden(v => [...v, r.id]); setExtraPf(v => v.filter(x => x !== r.id)); setSelId(null); setDetail(false); onNotice?.('File "' + r.name + '" dihapus.'); };
    const removeProject = (p: string[]) => { if (!window.confirm('Hapus proyek "' + p[0] + '" dari portofolio?')) return; setProjects(v => v.filter(x => x !== p)); onNotice?.('Proyek "' + p[0] + '" dihapus.'); };
    const savePf = () => { if (!pf.name.trim()) { onNotice?.('Nama proyek wajib diisi.'); return; } const tg = pf.tags.split(',').map(s => s.trim()).filter(Boolean).slice(0, 3); setProjects(v => [...v, [pf.name.trim(), tg[0] || '', tg[1] || '', tg[2] || '', pf.status, pf.status === '100%' ? 'Selesai' : 'Dalam pengerjaan', pf.link.trim(), pf.desc.trim(), pf.fileId]]); setPf({ name: '', tags: '', status: 'Draft', link: '', desc: '', fileId: '' }); setShowPf(false); onNotice?.('Portofolio “' + pf.name.trim() + '” dibuat.'); };
    const [showAdd, setShowAdd] = useState(false), [showUp, setShowUp] = useState(false), [upCat, setUpCat] = useState('Dokumen Kuliah');
    const normUrl = (u: string) => /^https?:\/\//i.test(u) ? u : 'https://' + u;
    const openProject = (p: string[]) => { setViewPj(p); setEd({ link: p[6] || '', desc: p[7] || '', fileId: p[8] || '' }); };
    const saveProject = () => { if (!viewPj) return; const n = [...viewPj]; while (n.length < 9) n.push(''); n[6] = ed.link.trim(); n[7] = ed.desc.trim(); n[8] = ed.fileId; setProjects(v => v.map(x => x === viewPj ? n : x)); setViewPj(null); onNotice?.('Hasil proyek “' + n[0] + '” disimpan.'); };
    const viewFile = viewPj ? rows.find(r => r.id === ed.fileId) : undefined;

    const { graphNodes, graphEdges, courseList, selectedNode, relatedNodes } = useMemo(() => {
        const coreLabel = 'Kurikulum Semester 1 (IF)';
        const rawMap = new Map<string, Omit<GraphNode, 'x' | 'y'>>();
        rawMap.set(coreLabel, { id: 'core', label: coreLabel, course: 'Semua Mata Kuliah', kind: 'core' });

        const courses = Array.from(new Set([
            ...schedules.map(s => s.title),
            ...notes.map(n => n.course || 'Umum'),
            ...customNodes.map(c => c.course || 'Umum'),
        ])).filter(Boolean);

        courses.forEach((c, idx) => {
            if (!rawMap.has(c)) rawMap.set(c, { id: 'c-' + idx, label: c, course: c, kind: 'course' });
        });

        notes.forEach((n, idx) => {
            const lbl = (n.title || '').trim() || `Catatan ${idx + 1}`;
            if (!rawMap.has(lbl)) rawMap.set(lbl, { id: 'n-' + n.id, label: lbl, course: n.course || 'Umum', kind: 'note', note: n });
        });

        customNodes.forEach((cn, idx) => {
            const lbl = cn.label.trim();
            if (lbl && !rawMap.has(lbl)) rawMap.set(lbl, { id: 'cn-' + idx, label: lbl, course: cn.course || 'Umum', kind: 'custom' });
        });

        const list = Array.from(rawMap.values());
        const positioned: GraphNode[] = list.map((item, idx) => {
            if (item.kind === 'core') return { ...item, x: 390, y: 250 };
            const total = Math.max(1, list.length - 1);
            const angle = ((idx - 1) / total) * Math.PI * 2 + layoutSeed * 0.35;
            if (layoutMode === 'hierarchy') {
                const tier = item.kind === 'course' ? 120 : 285 + ((idx % 3) * 55);
                const spread = 90 + (((idx * 137 + layoutSeed * 53) % 600));
                return { ...item, x: spread, y: Math.min(450, tier) };
            }
            if (layoutMode === 'cluster') {
                const cIdx = Math.max(0, courses.indexOf(item.course));
                const cAngle = (cIdx / Math.max(1, courses.length)) * Math.PI * 2 + layoutSeed * 0.2;
                const cx = 390 + Math.cos(cAngle) * 185;
                const cy = 250 + Math.sin(cAngle) * 130;
                const subAngle = (idx * 2.1) + layoutSeed;
                const r = item.kind === 'course' ? 0 : 72;
                return { ...item, x: Math.max(95, Math.min(685, cx + Math.cos(subAngle) * r)), y: Math.max(45, Math.min(455, cy + Math.sin(subAngle) * r)) };
            }
            const rx = item.kind === 'course' ? 165 : 275;
            const ry = item.kind === 'course' ? 115 : 185;
            return { ...item, x: Math.max(95, Math.min(685, 390 + Math.cos(angle) * rx)), y: Math.max(45, Math.min(455, 250 + Math.sin(angle) * ry)) };
        });

        const byLabel = new Map(positioned.map(n => [n.label.toLowerCase(), n]));
        const edgeSet = new Set<string>();
        const edges: [GraphNode, GraphNode][] = [];
        const addEdge = (a?: GraphNode, b?: GraphNode) => {
            if (!a || !b || a.label === b.label) return;
            const key = [a.label.toLowerCase(), b.label.toLowerCase()].sort().join('::');
            if (edgeSet.has(key)) return;
            edgeSet.add(key);
            edges.push([a, b]);
        };

        const core = positioned[0];
        positioned.filter(n => n.kind === 'course').forEach(c => addEdge(core, c));
        positioned.filter(n => n.kind !== 'core' && n.kind !== 'course').forEach(n => {
            const parent = positioned.find(p => p.kind === 'course' && p.label === n.course);
            addEdge(parent || core, n);
        });
        notes.forEach(n => {
            const src = byLabel.get((n.title || '').toLowerCase());
            (n.links || []).forEach(lk => {
                const dst = byLabel.get(lk.toLowerCase()) || positioned.find(p => p.label.toLowerCase().includes(lk.toLowerCase()));
                addEdge(src, dst);
            });
        });
        manualEdges.forEach(([aLbl, bLbl]) => {
            addEdge(byLabel.get(aLbl.toLowerCase()), byLabel.get(bLbl.toLowerCase()));
        });

        const visibleNodes = positioned.filter(n => {
            const okCourse = graphCourse === 'Semua Mata Kuliah' || n.kind === 'core' || n.course === graphCourse;
            const okSearch = !graphSearch.trim() || n.label.toLowerCase().includes(graphSearch.toLowerCase()) || n.course.toLowerCase().includes(graphSearch.toLowerCase());
            return okCourse && okSearch;
        });
        const visSet = new Set(visibleNodes.map(n => n.label));
        const visibleEdges = edges.filter(([a, b]) => visSet.has(a.label) && visSet.has(b.label));

        const curSel = positioned.find(n => n.label === selected) || visibleNodes[0] || positioned[0];
        const relMap = new Map<string, GraphNode>();
        if (curSel) {
            for (const [a, b] of edges) {
                const other = a.label === curSel.label ? b : b.label === curSel.label ? a : null;
                if (other && other.label !== curSel.label && !relMap.has(other.id)) {
                    relMap.set(other.id, other);
                }
            }
        }
        const rel = Array.from(relMap.values());

        return { graphNodes: visibleNodes, graphEdges: visibleEdges, courseList: ['Semua Mata Kuliah', ...courses], selectedNode: curSel, relatedNodes: rel };
    }, [schedules, notes, customNodes, manualEdges, layoutMode, layoutSeed, graphCourse, graphSearch, selected]);

    const activeNoteChecklist: NoteChecklistItem[] = useMemo(() => {
        if (!selectedNode?.note) return [];
        if (Array.isArray(selectedNode.note.checklist)) return selectedNode.note.checklist;
        return localChecklists[selectedNode.note.id] || [];
    }, [selectedNode, localChecklists]);

    const handleToggleChecklistItem = (itemId: string) => {
        if (!selectedNode?.note) return;
        const noteId = selectedNode.note.id;
        if (onToggleNoteChecklist) {
            onToggleNoteChecklist(noteId, itemId);
            return;
        }
        setLocalChecklists(prev => {
            const base = prev[noteId] || selectedNode.note?.checklist || [];
            return {
                ...prev,
                [noteId]: base.map(it => it.id === itemId ? { ...it, done: !it.done } : it),
            };
        });
    };

    const handleAddChecklistItem = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedNode?.note || !newChecklistText.trim()) return;
        const text = newChecklistText.trim();
        const noteId = selectedNode.note.id;
        setNewChecklistText('');
        if (onAddNoteChecklist) {
            onAddNoteChecklist(noteId, text);
            return;
        }
        setLocalChecklists(prev => {
            const base = prev[noteId] || selectedNode.note?.checklist || [];
            return {
                ...prev,
                [noteId]: [...base, { id: `chk-${Date.now()}`, text, done: false }],
            };
        });
    };

    const handleExportSvg = () => {
        if (!svgRef.current) return;
        const serializer = new XMLSerializer();
        const source = serializer.serializeToString(svgRef.current);
        const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'knowledge-graph-student-os.svg';
        a.click();
        URL.revokeObjectURL(url);
        onNotice?.('Peta konsep berhasil diekspor sebagai SVG.');
    };

    const handleConnectManual = async () => {
        if (!selectedNode || !connectTarget || selectedNode.label === connectTarget) return;
        const exists = manualEdges.some(
            ([a, b]) =>
                (a.toLowerCase() === selectedNode.label.toLowerCase() && b.toLowerCase() === connectTarget.toLowerCase()) ||
                (b.toLowerCase() === selectedNode.label.toLowerCase() && a.toLowerCase() === connectTarget.toLowerCase())
        );
        if (exists) {
            onNotice?.('Koneksi tersebut sudah ada.');
            return;
        }
        const nextEdges: [string, string][] = [...manualEdges, [selectedNode.label, connectTarget]];
        setManualEdges(nextEdges);
        setConnectTarget('');
        onNotice?.(`Terhubung: "${selectedNode.label}" ↔ "${connectTarget}"`);
        await persistGraphToBlobs(customNodes, nextEdges);
    };

    const handleCreateNode = async () => {
        const t = newNode.trim();
        if (!t || page !== 'Peta Konsep & Knowledge Graph') return;
        const nextNodes = [...customNodes, { label: t, course: newNodeCourse.trim() || 'Umum' }];
        setCustomNodes(nextNodes);
        setSelected(t);
        setNewNode('');
        setShowAdd(false);
        onNotice?.(`Node "${t}" ditambahkan.`);
        await persistGraphToBlobs(nextNodes, manualEdges);
    };

    return <div className="ref-page">
        {page === 'Dokumen' && <>
            <div className="ref-tabs">{tabs.map(t => <span key={t}>{t}</span>)}<b><FolderOpen size={14} /> Dokumen & Portofolio</b><span>Catatan & Refleksi</span></div>
            <div className="ref-title"><div><h1>Manajemen Dokumen & Portofolio Proyek</h1><p>Simpan dokumen akademik, kelola tugas akhir, dan bangun portofolio karya terbaikmu. ✨</p></div><button className="ref-primary" onClick={() => { setUpCat(cats.slice(1).includes(filter) ? filter : 'Dokumen Kuliah'); setShowUp(true); }} disabled={busy}><Upload size={15} /> {busy ? 'Mengunggah…' : 'Unggah Dokumen'}</button><button className="ref-secondary" onClick={() => setShowPf(true)}><Plus size={15} /> Buat Portofolio</button></div>
            <div className="ref-stats"><article><Cloud /><small>Penyimpanan Cloud</small><strong>{fmtBig(usedBytes)} <small>/ 25 GB</small></strong><div className="ref-meter"><i style={{ width: Math.min(100, pct) + '%' }} /></div><small>{pctLabel} terpakai</small></article><article><FileText /><small>Total Dokumen</small><strong>{rows.length} File</strong><small>{rows.length ? filledCats + ' kategori terisi' : 'Belum ada file'}</small></article><article><BriefcaseBusiness /><small>Proyek Portofolio</small><strong>{projects.length} Proyek</strong><small className="green">{projects.filter(p => p[4] !== 'Draft').length} Siap Publish</small></article><article><Link2 /><small>Tautan & Sertifikat</small><strong>{certCount} Sertifikat</strong><small className="green">{certCount ? 'Tersimpan di dokumen' : 'Belum ada sertifikat'}</small></article></div>
            <div className="ref-filter">{cats.map(c => <button className={filter === c ? 'active' : ''} onClick={() => setFilter(c)} key={c}>{c} ({count(c)})</button>)}<input placeholder="Cari dokumen atau proyek..." value={search} onChange={e => setSearch(e.target.value)} /><button className={view === 'grid' ? 'active' : ''} title="Tampilan grid" onClick={() => setView('grid')}><LayoutGrid size={15} /></button><button className={view === 'list' ? 'active' : ''} title="Tampilan daftar" onClick={() => setView('list')}><List size={15} /></button></div>
            <div className="ref-doc-layout"><section><h3>Portofolio & Proyek Unggulan</h3><div className="ref-projects">{projects.filter(p => p.join(' ').toLowerCase().includes(search.toLowerCase())).map((p, i) => <article key={p[0] + i} style={{ position: 'relative', cursor: 'pointer' }} onClick={() => openProject(p)}><button title="Hapus proyek" onClick={e => { e.stopPropagation(); removeProject(p); }} style={{ position: 'absolute', top: 12, right: 12, zIndex: 2, background: '#0c1429e6', border: '1px solid #3b4562', borderRadius: 7, color: '#e66c76', padding: 5, cursor: 'pointer', display: 'grid', placeItems: 'center' }}><Trash2 size={13} /></button><div className={'ref-thumb thumb' + (i % 3)}><div className="mock-window"><div /><div /><div /></div></div><b>{p[0]}</b><div className="ref-tags">{p.slice(1, 4).filter(Boolean).map((x, j) => <span key={x + j}>{x}</span>)}</div><div className="ref-meter"><i style={{ width: p[4] === 'Draft' ? '28%' : p[4] }} /></div><small>{p[4] === 'Draft' ? 'Draft Portofolio' : p[5]}</small><small style={{ color: '#a99cff' }}>{p[6] ? '🔗 ' : ''}{p[8] ? '📎 ' : ''}Lihat hasil →</small></article>)}{!projects.length && <p className="muted">Belum ada proyek. Klik Buat Portofolio.</p>}</div>
                <h3 className="ref-subhead">Dokumen & Bahan Kuliah Terbaru</h3><div className={'ref-file-list ' + view}><div className="ref-file-row head"><span>Nama</span><span>Size</span><span>Tanggal</span><span>Status</span></div>{visible.map(f => <div className={'ref-file-row' + (sel && sel.id === f.id ? ' selected' : '')} key={f.id} style={{ cursor: 'pointer' }} onClick={() => { setSelId(f.id); setDetail(false) }}><span><FileText size={15} />{f.name}</span><span>{f.size}</span><span>{f.date}</span><span>{f.cat}<button title="Hapus file" style={{ marginLeft: 8, background: 'transparent', border: 0, color: '#e66c76', cursor: 'pointer' }} onClick={e => { e.stopPropagation(); removeRow(f); }}><Trash2 size={12} /></button></span></div>)}{!visible.length && <div className="ref-file-row"><span>Tidak ada file yang cocok.</span></div>}</div></section>
                <aside><h3>Kapasitas & Penggunaan Penyimpanan</h3><div className="ref-storage"><div className="ref-meter"><i style={{ width: Math.min(100, pct) + '%' }} /></div>{storageRows.map(x => <p key={x[0]}>{x[0]} <b>{x[1]}</b></p>)}</div><h3>Pratinjau Cepat & Detail File</h3><div className="ref-preview">{sel ? <><b>{sel.name}</b><small>{sel.cat} · {sel.size} · Diunggah {sel.date}{sel.doc ? '' : ' · contoh'}</small>{detail && <small>Tipe: {sel.doc?.type || sel.name.split('.').pop()?.toUpperCase() || '-'} · Penyimpanan: {sel.doc ? (sel.doc.local ? 'Browser (lokal)' : 'Cloud') : 'Data contoh'}</small>}<p>Quick Actions</p><span><button style={act} onClick={() => setDetail(d => !d)}><ExternalLink size={13} /> {detail ? 'Tutup Detail' : 'Lihat Detail'}</button><button style={act} onClick={() => sel.doc ? onDownload?.(sel.doc) : onNotice?.('Ini file contoh (demo), belum ada berkas asli. Unggah file milikmu untuk bisa mengunduh.')}><Download size={13} /> Unduh (Download)</button><button style={{ ...act, color: '#e66c76' }} onClick={() => removeRow(sel)}><Trash2 size={13} /> Hapus</button></span><span><button style={act} onClick={share}><Link2 size={13} /> Bagikan Link</button><button style={act} onClick={addToPortfolio}><FolderOpen size={13} /> Tambahkan ke Portofolio</button></span></> : <small>Pilih file dari daftar untuk melihat pratinjau.</small>}</div><h3>Checklist Kelengkapan Portofolio</h3>{['Unggah CV Terbaru', 'Hubungkan GitHub/Behance', 'Deskripsi Proyek 1-3 Lengkap', 'Tambahkan Link Live Demo'].map((x, i) => <label className="ref-check" key={x}><input type="checkbox" checked={chk[i]} onChange={() => setChk(c => c.map((v, j) => j === i ? !v : v))} />{x}</label>)}</aside></div>
            {showPf && <div className="ref-modal-back" onClick={() => setShowPf(false)}><div className="ref-modal" onClick={e => e.stopPropagation()}><button className="ref-close" onClick={() => setShowPf(false)}><X size={18} /></button><h3>Buat Portofolio Baru</h3><input autoFocus value={pf.name} onChange={e => setPf({ ...pf, name: e.target.value })} placeholder="Nama proyek" /><input value={pf.tags} onChange={e => setPf({ ...pf, tags: e.target.value })} placeholder="Tag, pisahkan dengan koma (mis. React, UI/UX)" /><select value={pf.status} onChange={e => setPf({ ...pf, status: e.target.value })} style={{ background: '#0b1428', border: '1px solid #384661', borderRadius: 8, padding: 11, color: 'white' }}><option>Draft</option><option>50%</option><option>85%</option><option>100%</option></select><input value={pf.link} onChange={e => setPf({ ...pf, link: e.target.value })} placeholder="Link hasil (GitHub / Live Demo / Behance) — opsional" /><textarea value={pf.desc} onChange={e => setPf({ ...pf, desc: e.target.value })} rows={3} placeholder="Deskripsi singkat hasil proyek — opsional" style={{ background: '#0b1428', border: '1px solid #384661', borderRadius: 8, padding: 11, color: 'white', font: 'inherit' }} /><select value={pf.fileId} onChange={e => setPf({ ...pf, fileId: e.target.value })} style={{ background: '#0b1428', border: '1px solid #384661', borderRadius: 8, padding: 11, color: 'white' }}><option value="">Lampirkan file hasil (opsional)</option>{rows.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select><button className="ref-primary" onClick={savePf}><Check size={15} /> Simpan</button></div></div>}
            {showUp && <div className="ref-modal-back" onClick={() => setShowUp(false)}><div className="ref-modal" onClick={e => e.stopPropagation()}><button className="ref-close" onClick={() => setShowUp(false)}><X size={18} /></button><h3>Unggah ke Folder Mana?</h3>{upOpts.map(o => <label key={o[0]} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 12px', borderRadius: 10, cursor: 'pointer', border: '1px solid ' + (upCat === o[0] ? '#8c79ef' : '#384661'), background: upCat === o[0] ? '#2a2160' : 'transparent' }}><input type="radio" name="upcat" checked={upCat === o[0]} onChange={() => setUpCat(o[0])} /><span><b>{o[0]}</b><br /><small>{o[1]}</small></span></label>)}<button className="ref-primary" onClick={() => { setShowUp(false); setFilter(upCat); onUpload?.(upCat); }}><Upload size={15} /> Pilih File…</button></div></div>}
            {viewPj && <div className="ref-modal-back" onClick={() => setViewPj(null)}><div className="ref-modal" onClick={e => e.stopPropagation()}><button className="ref-close" onClick={() => setViewPj(null)}><X size={18} /></button><h3>{viewPj[0]}</h3><div className="ref-tags">{viewPj.slice(1, 4).filter(Boolean).map((x, j) => <span key={x + j}>{x}</span>)}</div><div className="ref-meter"><i style={{ width: viewPj[4] === 'Draft' ? '28%' : viewPj[4] }} /></div><small>{viewPj[4] === 'Draft' ? 'Draft Portofolio' : viewPj[5]}</small>
                <textarea value={ed.desc} onChange={e => setEd({ ...ed, desc: e.target.value })} rows={3} placeholder="Deskripsi hasil proyek" style={{ background: '#0b1428', border: '1px solid #384661', borderRadius: 8, padding: 11, color: 'white', font: 'inherit' }} />
                <input value={ed.link} onChange={e => setEd({ ...ed, link: e.target.value })} placeholder="Link hasil (GitHub / Live Demo / Behance)" />
                <select value={ed.fileId} onChange={e => setEd({ ...ed, fileId: e.target.value })} style={{ background: '#0b1428', border: '1px solid #384661', borderRadius: 8, padding: 11, color: 'white' }}><option value="">Tanpa file lampiran</option>{rows.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {ed.link.trim() && <button className="ref-secondary" onClick={() => window.open(normUrl(ed.link.trim()), '_blank', 'noopener,noreferrer')}><ExternalLink size={14} /> Buka Hasil / Demo</button>}
                    {viewFile && <button className="ref-secondary" onClick={() => viewFile.doc ? onDownload?.(viewFile.doc) : onNotice?.('Ini file contoh (demo), belum ada berkas asli.')}><Download size={14} /> Unduh {viewFile.name}</button>}
                    {ed.fileId && !viewFile && <small>File lampiran sudah dihapus.</small>}
                </div>
                {!ed.link.trim() && !ed.fileId && <small className="muted">Belum ada hasil. Isi link atau lampirkan file, lalu simpan.</small>}
                <button className="ref-primary" onClick={saveProject}><Check size={15} /> Simpan</button></div></div>}
        </>}

        {page === 'Skripsi & Tugas Akhir' && <>
            <div className="ref-tabs">{tabs.map(t => <span key={t}>{t}</span>)}<b><GraduationCap size={14} /> Perencana Skripsi & TA</b></div>
            <div className="ref-title"><div><h1>Perencana Skripsi & Tugas Akhir</h1><p>Kelola progres bab, bimbingan dosen, kajian pustaka, dan draf tugas akhir secara terstruktur</p></div><button className="ref-primary" onClick={() => setShowAdd(true)}><Plus size={15} /> Tambah Target / Bab</button><button className="ref-secondary"><Download size={15} /> Unduh Draft & Logbook</button></div>
            <div className="ref-stats thesis"><article><small>Progres Keseluruhan TA</small><strong>62%</strong><div className="ref-meter"><i style={{ width: '62%' }} /></div><small>Bab 1-3 Selesai | Revisi Bab 4</small></article><article><small>Target Sidang / Tenggat</small><strong>150 Hari Lagi</strong><small>Target: Juni 2027 · Estimasi On-Track</small></article><article><small>Sesi Bimbingan</small><strong>14 / 20 Sesi</strong><small>Dosen Pembimbing 1 & 2 · Berikutnya: 15 Des 2026</small></article><article><small>Referensi & Sitasi</small><strong>42 Sumber</strong><small>28 Terdeteksi Scopus/Sinta · 12 Draft PDP</small></article></div>
            <div className="ref-thesis-grid"><section className="ref-panel"><h3>Progress Bab & Dokumen Skripsi</h3>{['Bab 1: Pendahuluan - Selesai (100%) - Disetujui (14 Sep 2026)', 'Bab 2: Tinjauan Pustaka - Selesai (100%) - Disetujui (12 Okt 2026)', 'Bab 3: Metodologi Penelitian - Selesai (100%) - Disetujui (08 Nov 2026)', 'Bab 4: Hasil & Pembahasan - Sedang Berjalan (65%) - Tenggat: 22 Des 2026', 'Bab 5: Kesimpulan & Saran - Belum Mulai (0%) - Tenggat: 15 Jan 2027', 'Draf Naskah Lengkap & Jurnal - Belum Mulai (0%) - Target: Feb 2027'].map((x, i) => <div className={'ref-chapter ' + (i < 3 ? 'done' : i === 3 ? 'doing' : '')} key={x}><span>{i < 3 ? '✓' : i === 3 ? '◉' : '○'}</span><div>{x}{i === 3 && <div className="ref-meter"><i style={{ width: '65%' }} /></div>}</div><small>{i < 3 ? 'Disetujui' : i === 3 ? 'Revisi Draft' : 'Belum Mulai'}</small></div>)}</section>
                <aside><section className="ref-panel ai"><h3><Sparkles size={15} /> AI Research Gap & Abstract Helper</h3><small>Topik: Sistem Prediksi Kesiapan Karir Mahasiswa Berbasis Machine Learning</small><p>AI Research Gap Insight: Masih minim penelitian yang mengintegrasikan data portofolio non-akademik dengan IPK di universitas lokal.</p><div className="ref-tags"><span>Evaluasi Abstrak</span><span>Cari Celah Penelitian (Gap)</span><span>Parafrase Akademik</span></div></section><section className="ref-panel"><h3>Kajian Pustaka & Referensi Utama</h3>{['Santoso et al. (2024) - Machine Learning in Academic Prediction', 'Wijaya & Putri (2023) - Analisis Kesiapan Kerja Mahasiswa IT', 'Chen, L. (2025) - Predictive Modeling for Higher Education'].map(x => <p className="ref-citation" key={x}>{x}</p>)}</section><section className="ref-panel"><h3>Milestone & Checklist Tugas Akhir</h3>{['Pengajuan Judul & Proposal (Selesai)', 'Seminar Proposal (Sempro) - Nilai: A', 'Pengumpulan Data & Kuesioner (Selesai)', 'Pengolahan & Analisis Data Bab 4', 'Seminar Hasil (Semhas) - Estimasi Jan 2027', 'Sidang Akhir / Pendadaran - Estimasi Mar 2027'].map((x, i) => <label className="ref-check" key={x}><input type="checkbox" defaultChecked={i < 3} />{x}</label>)}</section></aside>
                <section className="ref-panel ref-log"><h3>Logbook & Riwayat Bimbingan Dosen</h3>{[['08 Des 2026', 'Diskusi Bab 4 Analisis Data', 'Perbaiki interpretasi grafik Gambar 4.2 & tambah uji ANOVA', 'Sedang Dikerjakan'], ['24 Nov 2026', 'Review Bab 3 (Revisi Akhir)', 'Metode kuantitatif sudah solid, lanjutkan ke pengumpulan data', 'Selesai & Disetujui'], ['10 Nov 2026', 'Konsultasi Instrumen Kuesioner', 'Validasi 30 responden awal sudah cukup, sebarkan kuesioner utama', 'Selesai']].map(x => <div className="ref-logrow" key={x[0]}>{x.map(y => <span key={y}>{y}</span>)}</div>)}</section></div>
        </>}

        {page === 'Peta Konsep & Knowledge Graph' && <>
            <div className="ref-title">
                <div>
                    <h1>Peta Konsep & Knowledge Graph</h1>
                    <p>Visualisasikan hubungan antar catatan digital, mata kuliah, dan konsep secara interaktif. {savingGraph ? '· Menyimpan ke Netlify Blobs...' : ''}</p>
                </div>
                <button className="ref-primary" onClick={() => setShowAdd(true)} disabled={savingGraph}><Plus size={15} /> Buat Node Baru</button>
                <button className="ref-secondary" onClick={() => setLayoutSeed(s => s + 1)}>↻ Auto-Arrange</button>
                <button className="ref-secondary" onClick={handleExportSvg}><Download size={15} /> Ekspor SVG</button>
            </div>
            <div className="ref-graph-grid">
                <section className="ref-panel">
                    <div className="ref-panel-head" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <div>
                            <h3>Kanvas Knowledge Graph & Peta Konsep</h3>
                            <small>Terhubung otomatis dengan {notes.length} catatan digital · Zoom {Math.round(zoom * 100)}%</small>
                        </div>
                        <select
                            value={graphCourse}
                            onChange={e => setGraphCourse(e.target.value)}
                            className="ref-secondary"
                            style={{ padding: '6px 10px', borderRadius: 7 }}
                        >
                            {courseList.map(c => <option key={c} value={c} style={{ background: '#121a29', color: '#e8efff' }}>{c}</option>)}
                        </select>
                    </div>
                    <div className="ref-graph">
                        <svg ref={svgRef} viewBox="0 0 780 500" preserveAspectRatio="xMidYMid meet">
                            <defs>
                                <marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                                    <path d="M0,0 L0,6 L7,3 z" fill="#8c79ef" />
                                </marker>
                            </defs>
                            <g transform={`translate(390, 250) scale(${zoom}) translate(-390, -250)`}>
                                {graphEdges.map(([a, b], i) => {
                                    const activeEdge = selectedNode && (a.label === selectedNode.label || b.label === selectedNode.label);
                                    return (
                                        <line
                                            key={i}
                                            x1={a.x}
                                            y1={a.y}
                                            x2={b.x}
                                            y2={b.y}
                                            stroke={activeEdge ? '#c4b5fd' : '#8878df'}
                                            strokeWidth={activeEdge ? '2.2' : '1.4'}
                                            opacity={activeEdge ? '0.95' : '0.65'}
                                            markerEnd="url(#arr)"
                                        />
                                    );
                                })}
                                {graphNodes.map(n => {
                                    const w = Math.max(114, Math.min(205, n.label.length * 7.2 + 26));
                                    const h = n.kind === 'core' ? 32 : 28;
                                    const isSel = selectedNode?.label === n.label;
                                    return (
                                        <g key={n.id} onClick={() => setSelected(n.label)} style={{ cursor: 'pointer' }}>
                                            <rect
                                                x={n.x - w / 2}
                                                y={n.y - h / 2}
                                                width={w}
                                                height={h}
                                                rx={8}
                                                fill={kindFill(n.kind, n.course)}
                                                stroke={isSel ? '#ffffff' : '#a99cff'}
                                                strokeWidth={isSel ? 2.2 : 1}
                                            />
                                            <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize={n.kind === 'core' ? 11.5 : 10} fill="#ffffff">
                                                {n.label.length > 26 ? n.label.slice(0, 24) + '…' : n.label}
                                            </text>
                                        </g>
                                    );
                                })}
                            </g>
                        </svg>
                    </div>
                    <div className="ref-graph-tools" style={{ flexWrap: 'wrap' }}>
                        <button type="button" title="Perbesar" onClick={() => setZoom(z => Math.min(1.6, +(z + 0.15).toFixed(2)))}>＋</button>
                        <button type="button" title="Perkecil" onClick={() => setZoom(z => Math.max(0.65, +(z - 0.15).toFixed(2)))}>－</button>
                        <button type="button" title="Reset Zoom" onClick={() => setZoom(1)}>↻</button>
                        <button type="button" onClick={() => setLayoutMode(m => m === 'radial' ? 'cluster' : m === 'cluster' ? 'hierarchy' : 'radial')}>
                            Mode: {layoutMode === 'radial' ? 'Radial' : layoutMode === 'cluster' ? 'Klaster' : 'Hierarki'}
                        </button>
                        <input
                            value={graphSearch}
                            onChange={e => setGraphSearch(e.target.value)}
                            placeholder="Cari topik atau catatan..."
                        />
                    </div>
                </section>
                <aside className="ref-panel">
                    <h3><Network size={15} /> Inspektur Node</h3>
                    {selectedNode && (
                        <div className="ref-node">
                            <b><Network size={14} /> {selectedNode.label}</b>
                            <small style={{ marginTop: 4 }}>Mata Kuliah / Topik: {selectedNode.course}</small>
                            <small>Jenis Node: {selectedNode.kind === 'note' ? 'Catatan Digital' : selectedNode.kind === 'course' ? 'Mata Kuliah' : selectedNode.kind === 'core' ? 'Pusat Kurikulum' : 'Konsep Tambahan'}</small>
                            {selectedNode.note && (
                                <>
                                    <p style={{ marginTop: 8, whiteSpace: 'pre-wrap', maxHeight: 110, overflow: 'auto' }}>
                                        {selectedNode.note.content || '(Catatan belum memiliki isi teks)'}
                                    </p>
                                    <div style={{ marginTop: 10 }}>
                                        <small style={{ display: 'block', marginBottom: 6 }}>
                                            Checklist Catatan ({activeNoteChecklist.filter(c => c.done).length}/{activeNoteChecklist.length} selesai)
                                        </small>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                            {activeNoteChecklist.map(item => (
                                                <label
                                                    key={item.id}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 6,
                                                        fontSize: 11,
                                                        cursor: 'pointer',
                                                        textDecoration: item.done ? 'line-through' : 'none',
                                                        opacity: item.done ? 0.72 : 1,
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={item.done}
                                                        onChange={() => handleToggleChecklistItem(item.id)}
                                                    />
                                                    <span>{item.text}</span>
                                                </label>
                                            ))}
                                        </div>
                                        <form onSubmit={handleAddChecklistItem} style={{ display: 'flex', gap: 6, marginTop: 7 }}>
                                            <input
                                                value={newChecklistText}
                                                onChange={e => setNewChecklistText(e.target.value)}
                                                placeholder="Tambah item checklist..."
                                                style={{ flex: 1, minWidth: 0, background: '#0c1428', border: '1px solid #33425e', borderRadius: 6, padding: '5px 7px', color: '#fff', fontSize: 11 }}
                                            />
                                            <button type="submit" className="ref-secondary" style={{ padding: '5px 8px', fontSize: 11 }}>
                                                + Item
                                            </button>
                                        </form>
                                    </div>
                                </>
                            )}
                            {selectedNode.kind === 'note' && onNavigatePage && (
                                <button type="button" className="ref-secondary" style={{ marginTop: 10, width: '100%' }} onClick={() => onNavigatePage('Catatan Digital')}>
                                    Edit di Catatan Digital →
                                </button>
                            )}
                        </div>
                    )}
                    <h3 style={{ marginTop: 12 }}>Hubungkan Node Manual</h3>
                    <div style={{ display: 'flex', gap: 6 }}>
                        <select
                            value={connectTarget}
                            onChange={e => setConnectTarget(e.target.value)}
                            style={{ flex: 1, minWidth: 0, background: '#0c1428', border: '1px solid #33425e', borderRadius: 7, padding: '7px 8px', color: '#fff', fontSize: 11 }}
                        >
                            <option value="">Pilih node tujuan...</option>
                            {graphNodes.filter(n => n.label !== selectedNode?.label).map(n => <option key={n.id} value={n.label}>{n.label}</option>)}
                        </select>
                        <button type="button" className="ref-secondary" style={{ padding: '7px 10px' }} onClick={handleConnectManual} disabled={savingGraph}>+ Hubungkan</button>
                    </div>
                    {relatedNodes.length > 0 && (
                        <>
                            <h3 style={{ marginTop: 12 }}>Node Terhubung ({relatedNodes.length})</h3>
                            {relatedNodes.slice(0, 5).map(r => (
                                <button key={r.id} type="button" className="ref-suggest" onClick={() => setSelected(r.label)}>
                                    {r.label} <small style={{ display: 'inline', color: '#9bb0d3' }}>· {r.course}</small>
                                </button>
                            ))}
                        </>
                    )}
                    <h3 style={{ marginTop: 12 }}>Statistik Keterkaitan</h3>
                    <div className="ref-mini-stats">
                        <b>{graphNodes.length}<small>Nodes Tampil</small></b>
                        <b>{graphEdges.length}<small>Koneksi</small></b>
                        <b>{Math.max(1, courseList.length - 1)}<small>Mata Kuliah</small></b>
                    </div>
                </aside>
            </div>
        </>}

        {page === 'Jadwal Mingguan & Beban' && <>
            <div className="ref-tabs">{tabs.slice(0, 4).map(t => <span key={t}>{t}</span>)}<b><CalendarDays size={14} /> Jadwal Mingguan & Beban</b></div>
            <div className="ref-title"><div><h1>Jadwal Mingguan & Penyeimbang Beban Kuliah</h1><p>Pantau distribusi jam kuliah, tugas, dan seimbangkan beban belajar harian agar tidak burnout ✨</p></div><button className="ref-primary" onClick={() => setShowAdd(true)}><Plus size={15} /> Tambah Kegiatan/Kuliah</button><button className="ref-secondary"><Sparkles size={15} /> Optimalkan Beban (AI)</button></div>
            <div className="ref-stats thesis"><article><small>Total Jam Belajar / Minggu</small><strong>28.5 Jam</strong><small>18 Jam Kuliah · 10.5 Jam Tugas</small></article><article><small>Status Keseimbangan Beban</small><strong className="green">● Seimbang (Optimal)</strong><small>Rata-rata 4.5 jam/hari · Beban merata</small></article><article><small>Deteksi Bentrok & Overload</small><strong>0 Bentrok · 1 Hari Padat</strong><small>Kamis · 7 jam</small></article><article><small>Slot Kosong Terbaik</small><strong>14 Jam Tersedia</strong><small>Rekomendasi slot: Sel & Kam sore</small></article></div>
            <div className="ref-week-grid"><section className="ref-panel"><h3><CalendarDays size={15} /> Kalender Jadwal Mingguan & Distribusi Beban</h3><div className="ref-week"><div className="ref-hours">{Array.from({ length: 11 }, (_, i) => <span key={i}>{String(i + 8).padStart(2, '0')}:00</span>)}</div>{days.map((d, i) => <div className="ref-day" key={d}><b>{d}</b>{agenda.filter(a => a.day === i).map((a, j) => <div key={j} className={'ref-event ' + a.c} style={{ top: `${(parseInt(a.time.slice(0, 2)) - 8) * 52 + 28}px`, height: a.time.includes('13:') ? 82 : 72 }}><b>{a.time}</b><strong>{a.name}</strong><small>{a.kind}</small></div>)}</div>)}</div></section><aside><section className="ref-panel"><h3>Penyeimbang Beban Harian</h3>{days.map((d, i) => <div className="ref-load" key={d}><span>{d}</span><div><i style={{ width: [72, 68, 88, 100, 55, 35][i] + '%' }} /></div><small>{[4.5, 4.5, 5.5, 7, 4, 2][i]}j</small><em>{i === 3 ? 'Beban Tinggi' : i === 2 ? 'Agak Padat' : 'Optimal'}</em></div>)}</section><section className="ref-panel"><h3><Clock3 size={15} /> Deteksi Bentrok & Rekomendasi Slot Kosong</h3><p className="green">✓ Bebas Bentrok Jadwal Kuliah Utama</p><p>⚠ Kamis sore berpotensi overload</p><p>Rekomendasi Slot Fokus Mandiri: Selasa 14:00–15:30</p><p>Jumat 14:00–16:00</p></section><section className="ref-panel"><h3>Analisis Beban Mingguan</h3><p>Distribusi jam kuliah dan tugas terpantau seimbang. Pastikan istirahat cukup di hari Rabu.</p></section></aside></div>
        </>}

        {showAdd && <div className="ref-modal-back" onClick={() => setShowAdd(false)}><div className="ref-modal" onClick={e => e.stopPropagation()}><button className="ref-close" onClick={() => setShowAdd(false)}><X size={18} /></button><h3>{page === 'Peta Konsep & Knowledge Graph' ? 'Buat Node Baru' : page === 'Skripsi & Tugas Akhir' ? 'Tambah Target / Bab' : 'Tambah Item Baru'}</h3><input autoFocus value={newNode} onChange={e => setNewNode(e.target.value)} placeholder="Masukkan nama konsep / node..." />{page === 'Peta Konsep & Knowledge Graph' && <input value={newNodeCourse} onChange={e => setNewNodeCourse(e.target.value)} placeholder="Mata kuliah (mis. Basis Data)" />}<button className="ref-primary" onClick={handleCreateNode}><Check size={15} /> Simpan</button></div></div>}
    </div>;
}