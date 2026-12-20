'use client';
import React, { useEffect, useState } from 'react';
import { Plus, Download, Sparkles, Trash2, Check, X, Pencil } from 'lucide-react';

type Chapter = { id: string; title: string; progress: number; due: string; approved: boolean; approvedAt?: string };
type Milestone = { id: string; text: string; done: boolean };
type Log = { id: string; date: string; topic: string; note: string; status: string };
type Ref = { id: string; text: string };
export const STAGES = [
    { id: 'draf', label: 'Draf Awal', value: 40 },
    { id: 'revisi', label: 'Revisi Dosen', value: 75 },
    { id: 'final', label: 'Final / Siap Disetujui', value: 100 },
];
type DocLite = { key: string; name: string; size: number; at: string; cat?: string; ch?: string; stage?: string; local?: boolean };
type State = { chapters: Chapter[]; milestones: Milestone[]; logs: Log[]; refs: Ref[]; target: string; sessionTarget: number };

const KEY = 'studentos.thesis.v1';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const fmt = (iso?: string) => {
    if (!iso) return '-';
    const d = new Date(iso + 'T00:00:00');
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const seed = (): State => ({
    chapters: [
        { id: 'bab1', title: 'Bab 1: Pendahuluan', progress: 0, due: '2026-09-14', approved: false },
        { id: 'bab2', title: 'Bab 2: Tinjauan Pustaka', progress: 0, due: '2026-10-12', approved: false },
        { id: 'bab3', title: 'Bab 3: Metodologi Penelitian', progress: 0, due: '2026-11-08', approved: false },
        { id: 'bab4', title: 'Bab 4: Hasil & Pembahasan', progress: 0, due: '2026-12-22', approved: false },
        { id: 'bab5', title: 'Bab 5: Kesimpulan & Saran', progress: 0, due: '2027-01-15', approved: false },
        { id: 'bab6', title: 'Draf Naskah Lengkap & Jurnal', progress: 0, due: '2027-02-15', approved: false },
    ],
    milestones: [
        { id: uid(), text: 'Pengajuan Judul & Proposal', done: true },
        { id: uid(), text: 'Seminar Proposal (Sempro)', done: true },
        { id: uid(), text: 'Pengumpulan Data & Kuesioner', done: true },
        { id: uid(), text: 'Pengolahan & Analisis Data Bab 4', done: false },
        { id: uid(), text: 'Seminar Hasil (Semhas)', done: false },
        { id: uid(), text: 'Sidang Akhir / Pendadaran', done: false },
    ],
    logs: [
        { id: uid(), date: '2026-12-08', topic: 'Diskusi Bab 4 Analisis Data', note: 'Perbaiki interpretasi grafik Gambar 4.2 & tambah uji ANOVA', status: 'Sedang Dikerjakan' },
        { id: uid(), date: '2026-11-24', topic: 'Review Bab 3 (Revisi Akhir)', note: 'Metode kuantitatif sudah solid, lanjutkan ke pengumpulan data', status: 'Selesai & Disetujui' },
        { id: uid(), date: '2026-11-10', topic: 'Konsultasi Instrumen Kuesioner', note: 'Validasi 30 responden awal sudah cukup, sebarkan kuesioner utama', status: 'Selesai' },
    ],
    refs: [
        { id: uid(), text: 'Santoso et al. (2024) - Machine Learning in Academic Prediction' },
        { id: uid(), text: 'Wijaya & Putri (2023) - Analisis Kesiapan Kerja Mahasiswa IT' },
        { id: uid(), text: 'Chen, L. (2025) - Predictive Modeling for Higher Education' },
    ],
    target: '2027-05-15',
    sessionTarget: 20,
});

const field: React.CSSProperties = { background: '#0b1428', border: '1px solid #384661', borderRadius: 8, padding: '8px 10px', color: 'white', font: 'inherit', fontSize: 11 };
const iconBtn: React.CSSProperties = { background: 'transparent', border: 0, color: '#a6b5cb', cursor: 'pointer', padding: 4, display: 'inline-flex', alignItems: 'center' };
const miniBtn: React.CSSProperties = { background: '#2a3550', border: '1px solid #445276', color: 'white', borderRadius: 6, padding: '3px 8px', fontSize: 10, cursor: 'pointer' };

export const readThesisChapters = (): { id: string; title: string }[] => {
    try { const raw = localStorage.getItem(KEY); if (raw) { const j = JSON.parse(raw); if (Array.isArray(j.chapters)) return j.chapters.map((c: Chapter) => ({ id: c.id, title: c.title })); } } catch { }
    return seed().chapters.map(c => ({ id: c.id, title: c.title }));
};

export default function ThesisPlanner({ onNotice, docs = [], onDownload, onNavigatePage }: { onNotice?: (m: string) => void; docs?: DocLite[]; onDownload?: (d: DocLite) => void; onNavigatePage?: (p: string) => void }) {
    const [st, setSt] = useState<State>(seed);
    const [loaded, setLoaded] = useState(false);
    const [open, setOpen] = useState<string | null>(null);        // bab yang sedang diedit
    const [confirm, setConfirm] = useState<string | null>(null);   // item yang menunggu konfirmasi hapus
    const [modal, setModal] = useState<null | 'chapter' | 'log'>(null);
    const [cf, setCf] = useState({ title: '', due: '', progress: 0 });
    const [lf, setLf] = useState({ date: today(), topic: '', note: '', status: 'Sedang Dikerjakan' });
    const [newMs, setNewMs] = useState('');
    const [newRef, setNewRef] = useState('');

    useEffect(() => {
        try { const raw = localStorage.getItem(KEY); if (raw) setSt({ ...seed(), ...JSON.parse(raw) }); } catch { }
        setLoaded(true);
    }, []);
    useEffect(() => { if (loaded) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } } }, [st, loaded]);

    const patchChapter = (id: string, p: Partial<Chapter>) => setSt(s => ({
        ...s,
        chapters: s.chapters.map(c => {
            if (c.id !== id) return c;
            const n = { ...c, ...p };
            n.progress = Math.max(0, Math.min(100, Math.round(Number(n.progress) || 0)));
            if (n.progress < 100) { n.approved = false; n.approvedAt = undefined; }
            else if (n.approved && !n.approvedAt) n.approvedAt = today();
            return n;
        }),
    }));
    const removeChapter = (id: string) => { setSt(s => ({ ...s, chapters: s.chapters.filter(c => c.id !== id) })); setConfirm(null); if (open === id) setOpen(null); onNotice?.('Bab dihapus.'); };

    const addChapter = () => {
        const t = cf.title.trim();
        if (!t) { onNotice?.('Isi nama bab / target dulu.'); return; }
        setSt(s => ({ ...s, chapters: [...s.chapters, { id: uid(), title: t, progress: 0, due: cf.due, approved: false }] }));
        setCf({ title: '', due: '', progress: 0 }); setModal(null); onNotice?.('Bab “' + t + '” ditambahkan.');
    };
    const addLog = () => {
        const t = lf.topic.trim();
        if (!t) { onNotice?.('Isi topik bimbingan dulu.'); return; }
        setSt(s => ({ ...s, logs: [{ id: uid(), date: lf.date || today(), topic: t, note: lf.note.trim(), status: lf.status }, ...s.logs] }));
        setLf({ date: today(), topic: '', note: '', status: 'Sedang Dikerjakan' }); setModal(null); onNotice?.('Catatan bimbingan ditambahkan.');
    };
    const addMs = () => { const t = newMs.trim(); if (!t) return; setSt(s => ({ ...s, milestones: [...s.milestones, { id: uid(), text: t, done: false }] })); setNewMs(''); };
    const addRef = () => { const t = newRef.trim(); if (!t) return; setSt(s => ({ ...s, refs: [...s.refs, { id: uid(), text: t }] })); setNewRef(''); };

    const stageVal = (id?: string) => STAGES.find(x => x.id === id)?.value ?? 0;
    const docsOf = (id: string) => docs.filter(d => d.cat === 'Skripsi & TA' && d.ch === id);
    // Progres bab 100% otomatis dari dokumen: tahap tertinggi yang sudah diunggah (belum ada dokumen = 0%).
    const chs = st.chapters.map(c => { const ds = docsOf(c.id); const auto = ds.length > 0; const progress = auto ? Math.max(...ds.map(d => stageVal(d.stage))) : 0; return { ...c, progress, auto, ds, approved: c.approved && progress >= 100 }; });
    const total = chs.length;
    const doneCount = chs.filter(c => c.progress >= 100).length;
    const overall = total ? Math.round(chs.reduce((a, c) => a + c.progress, 0) / total) : 0;
    const active = chs.find(c => c.progress > 0 && c.progress < 100);
    const daysLeft = st.target ? Math.ceil((new Date(st.target + 'T00:00:00').getTime() - new Date(today() + 'T00:00:00').getTime()) / 86400000) : null;
    const msDone = st.milestones.filter(m => m.done).length;

    const statusOf = (c: Chapter) => c.approved ? 'Disetujui' : c.progress >= 100 ? 'Selesai' : c.progress > 0 ? 'Sedang Berjalan' : 'Belum Mulai';

    const download = () => {
        const L: string[] = ['# Draft & Logbook Tugas Akhir', '', '## Progres Bab', ''];
        chs.forEach(c => L.push('- ' + c.title + ' — ' + c.progress + '% — ' + statusOf(c) + (c.approved ? ' (' + fmt(c.approvedAt) + ')' : c.due ? ' — Tenggat: ' + fmt(c.due) : '')));
        L.push('', '## Milestone', ''); st.milestones.forEach(m => L.push('- [' + (m.done ? 'x' : ' ') + '] ' + m.text));
        L.push('', '## Logbook Bimbingan', ''); st.logs.forEach(l => L.push('- ' + fmt(l.date) + ' | ' + l.topic + ' | ' + l.note + ' | ' + l.status));
        L.push('', '## Kajian Pustaka', ''); st.refs.forEach(r => L.push('- ' + r.text));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([L.join('\n')], { type: 'text/markdown;charset=utf-8' }));
        a.download = 'draft-logbook-tugas-akhir.md'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    const Del = ({ id, onYes, label }: { id: string; onYes: () => void; label: string }) => confirm === id
        ? <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }} onClick={e => e.stopPropagation()}><small>Hapus?</small><button style={{ ...miniBtn, background: '#7a2b3b', borderColor: '#a8475a' }} onClick={onYes}>Ya</button><button style={miniBtn} onClick={() => setConfirm(null)}>Batal</button></span>
        : <button title={label} aria-label={label} style={iconBtn} onClick={e => { e.stopPropagation(); setConfirm(id); }}><Trash2 size={13} /></button>;

    return <>
        <div className="ref-title"><div><h1>Perencana Skripsi & Tugas Akhir</h1><p>Kelola progres bab, bimbingan dosen, kajian pustaka, dan draf tugas akhir secara terstruktur</p></div>
            <button className="ref-primary" onClick={() => setModal('chapter')}><Plus size={15} /> Tambah Target / Bab</button>
            <button className="ref-secondary" onClick={download}><Download size={15} /> Unduh Draft & Logbook</button></div>

        <div className="ref-stats thesis">
            <article><small>Progres Keseluruhan TA</small><strong>{overall}%</strong><div className="ref-meter"><i style={{ width: overall + '%' }} /></div><small>{total ? doneCount + ' dari ' + total + ' bab selesai' + (active ? ' | Sedang: ' + active.title.split(':')[0] : '') : 'Belum ada bab'}</small></article>
            <article><small>Target Sidang / Tenggat</small><strong>{daysLeft === null ? '-' : daysLeft >= 0 ? daysLeft + ' Hari Lagi' : 'Lewat ' + Math.abs(daysLeft) + ' Hari'}</strong>
                <small style={{ display: 'flex', gap: 6, alignItems: 'center' }}>Target: <input type="date" value={st.target} onChange={e => setSt(s => ({ ...s, target: e.target.value }))} style={{ ...field, padding: '3px 6px', fontSize: 10 }} /></small></article>
            <article><small>Sesi Bimbingan</small><strong>{st.logs.length} / {st.sessionTarget} Sesi</strong>
                <small style={{ display: 'flex', gap: 6, alignItems: 'center' }}>Target sesi: <input type="number" min={1} value={st.sessionTarget} onChange={e => setSt(s => ({ ...s, sessionTarget: Math.max(1, Number(e.target.value) || 1) }))} style={{ ...field, width: 56, padding: '3px 6px', fontSize: 10 }} /></small></article>
            <article><small>Referensi & Sitasi</small><strong>{st.refs.length} Sumber</strong><small>Milestone: {msDone}/{st.milestones.length} selesai</small></article>
        </div>

        <div className="ref-thesis-grid">
            <section className="ref-panel"><h3>Progress Bab & Dokumen Skripsi</h3>
                {!chs.length && <p>Belum ada bab. Klik “Tambah Target / Bab”.</p>}
                {chs.map(c => {
                    const cls = c.progress >= 100 ? 'done' : c.progress > 0 ? 'doing' : '';
                    const isOpen = open === c.id;
                    return <div key={c.id}>
                        <div className={'ref-chapter ' + cls} style={{ cursor: 'pointer' }} onClick={() => setOpen(isOpen ? null : c.id)}>
                            <span title="Progres otomatis dari dokumen" onClick={e => { e.stopPropagation(); onNotice?.('Progres bab terisi otomatis dari dokumen yang diunggah di folder Skripsi & TA.'); }} style={{ cursor: 'pointer' }}>{c.progress >= 100 ? '✓' : c.progress > 0 ? '◉' : '○'}</span>
                            <div>{c.title} - {c.progress}% {c.approved ? '- Disetujui (' + fmt(c.approvedAt) + ')' : c.due ? '- Tenggat: ' + fmt(c.due) : ''}{c.auto ? ' 📎' + c.ds.length : ''}
                                {c.progress > 0 && c.progress < 100 && <div className="ref-meter"><i style={{ width: c.progress + '%' }} /></div>}</div>
                            <small>{statusOf(c)}</small>
                            <button title="Edit bab" aria-label="Edit bab" style={iconBtn} onClick={e => { e.stopPropagation(); setOpen(isOpen ? null : c.id); }}><Pencil size={13} /></button>
                            <Del id={'ch' + c.id} label="Hapus bab" onYes={() => removeChapter(c.id)} />
                        </div>
                        {isOpen && <div style={{ display: 'grid', gap: 8, padding: 12, margin: '-2px 0 8px', background: '#0f1a31', border: '1px solid #35415d', borderRadius: 8, fontSize: 11 }}>
                            <input style={field} value={c.title} onChange={e => patchChapter(c.id, { title: e.target.value })} placeholder="Nama bab" />
                            <div style={{ display: 'grid', gap: 4 }}>Progres: {c.progress}% (otomatis dari dokumen)<div className="ref-meter"><i style={{ width: c.progress + '%' }} /></div></div>
                            <div style={{ display: 'grid', gap: 4 }}><b>Dokumen bab ini ({c.ds.length})</b>{!c.ds.length && <small>Belum ada dokumen. Unggah di menu Dokumen → folder “Skripsi & TA” agar progres terisi otomatis (Draf 40% → Revisi 75% → Final 100%).</small>}{c.ds.map(d => <div key={d.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><span>{d.name} · <small>{STAGES.find(x => x.id === d.stage)?.label || '-'}</small></span><button style={miniBtn} onClick={() => onDownload?.(d)}>Unduh</button></div>)}<button style={{ ...miniBtn, justifySelf: 'start' }} onClick={() => onNavigatePage?.('Dokumen')}>Ke menu Dokumen untuk unggah</button></div>
                            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>Tenggat <input type="date" style={field} value={c.due} onChange={e => patchChapter(c.id, { due: e.target.value })} /></label>
                            <label className="ref-check" style={{ opacity: c.progress >= 100 ? 1 : .5 }}><input type="checkbox" disabled={c.progress < 100} checked={c.approved} onChange={e => patchChapter(c.id, { approved: e.target.checked })} />Disetujui dosen pembimbing{c.progress < 100 ? ' (aktif setelah progres 100%)' : ''}</label>
                        </div>}
                    </div>;
                })}
            </section>

            <aside>
                <section className="ref-panel ai"><h3><Sparkles size={15} /> AI Research Gap & Abstract Helper</h3><small>Topik: Sistem Prediksi Kesiapan Karir Mahasiswa Berbasis Machine Learning</small><p>AI Research Gap Insight: Masih minim penelitian yang mengintegrasikan data portofolio non-akademik dengan IPK di universitas lokal.</p><div className="ref-tags"><span>Evaluasi Abstrak</span><span>Cari Celah Penelitian (Gap)</span><span>Parafrase Akademik</span></div></section>

                <section className="ref-panel"><h3>Kajian Pustaka & Referensi Utama</h3>
                    {st.refs.map(r => <p className="ref-citation" key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><span>{r.text}</span><Del id={'rf' + r.id} label="Hapus referensi" onYes={() => { setSt(s => ({ ...s, refs: s.refs.filter(x => x.id !== r.id) })); setConfirm(null); }} /></p>)}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}><input style={{ ...field, flex: 1 }} value={newRef} onChange={e => setNewRef(e.target.value)} onKeyDown={e => e.key === 'Enter' && addRef()} placeholder="Penulis (Tahun) - Judul" /><button style={miniBtn} onClick={addRef}><Plus size={12} /></button></div>
                </section>

                <section className="ref-panel"><h3>Milestone & Checklist Tugas Akhir</h3>
                    {st.milestones.map(m => <label className="ref-check" key={m.id} style={{ justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={m.done} onChange={() => setSt(s => ({ ...s, milestones: s.milestones.map(x => x.id === m.id ? { ...x, done: !x.done } : x) }))} />{m.text}</span>
                        <Del id={'ms' + m.id} label="Hapus milestone" onYes={() => { setSt(s => ({ ...s, milestones: s.milestones.filter(x => x.id !== m.id) })); setConfirm(null); }} />
                    </label>)}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}><input style={{ ...field, flex: 1 }} value={newMs} onChange={e => setNewMs(e.target.value)} onKeyDown={e => e.key === 'Enter' && addMs()} placeholder="Tambah milestone..." /><button style={miniBtn} onClick={addMs}><Plus size={12} /></button></div>
                </section>
            </aside>

            <section className="ref-panel ref-log">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h3>Logbook & Riwayat Bimbingan Dosen</h3><button style={miniBtn} onClick={() => setModal('log')}><Plus size={12} /> Tambah Catatan</button></div>
                {!st.logs.length && <p>Belum ada catatan bimbingan.</p>}
                {st.logs.map(l => <div className="ref-logrow" key={l.id}><span>{fmt(l.date)}</span><span>{l.topic}</span><span>{l.note}</span>
                    <span style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>{l.status}<Del id={'lg' + l.id} label="Hapus catatan" onYes={() => { setSt(s => ({ ...s, logs: s.logs.filter(x => x.id !== l.id) })); setConfirm(null); }} /></span></div>)}
            </section>
        </div>

        {modal === 'chapter' && <div className="ref-modal-back" onClick={() => setModal(null)}><div className="ref-modal" onClick={e => e.stopPropagation()}><button className="ref-close" onClick={() => setModal(null)}><X size={18} /></button>
            <h3>Tambah Target / Bab</h3>
            <input autoFocus value={cf.title} onChange={e => setCf({ ...cf, title: e.target.value })} onKeyDown={e => e.key === 'Enter' && addChapter()} placeholder="Nama bab / target (mis. Bab 6: Penutup)" />
            <label style={{ display: 'grid', gap: 4, fontSize: 11 }}>Tenggat (opsional)<input type="date" value={cf.due} onChange={e => setCf({ ...cf, due: e.target.value })} /></label>
            <small>Progres akan terisi otomatis saat kamu mengunggah dokumen bab ini di menu Dokumen → Skripsi & TA.</small>
            <button className="ref-primary" onClick={addChapter}><Check size={15} /> Simpan</button></div></div>}

        {modal === 'log' && <div className="ref-modal-back" onClick={() => setModal(null)}><div className="ref-modal" onClick={e => e.stopPropagation()}><button className="ref-close" onClick={() => setModal(null)}><X size={18} /></button>
            <h3>Catatan Bimbingan Baru</h3>
            <input type="date" value={lf.date} onChange={e => setLf({ ...lf, date: e.target.value })} />
            <input autoFocus value={lf.topic} onChange={e => setLf({ ...lf, topic: e.target.value })} placeholder="Topik bimbingan" />
            <input value={lf.note} onChange={e => setLf({ ...lf, note: e.target.value })} placeholder="Catatan / arahan dosen" />
            <select value={lf.status} onChange={e => setLf({ ...lf, status: e.target.value })} style={{ background: '#0b1428', border: '1px solid #384661', borderRadius: 8, padding: 11, color: 'white' }}><option>Sedang Dikerjakan</option><option>Selesai</option><option>Selesai & Disetujui</option></select>
            <button className="ref-primary" onClick={addLog}><Check size={15} /> Simpan</button></div></div>}
    </>;
}