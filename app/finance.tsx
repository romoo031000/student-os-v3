'use client';
import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Download, PiggyBank, Pencil, Plus, Trash2, Wallet, X } from 'lucide-react';

type Tx = { id: string; type: 'in' | 'out'; title: string; amount: number; category: string; date: string; note: string };
type Goal = { name: string; target: number; saved: number };

const OUT = ['Makan & Minum', 'Transport', 'Kos & Tagihan', 'Pendidikan', 'Hiburan', 'Belanja', 'Kesehatan', 'Lainnya'];
const INN = ['Uang Saku', 'Beasiswa', 'Part-time', 'Hadiah', 'Lainnya'];
const COLORS: Record<string, string> = {
  'Makan & Minum': '#f4a24a', Transport: '#5b8cff', 'Kos & Tagihan': '#a078ff', Pendidikan: '#22d3a0',
  Hiburan: '#ff6fb0', Belanja: '#3fd0ff', Kesehatan: '#ff5d6c', Lainnya: '#8b9ab8',
};
const rp = (n: number) => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
const short = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(n));
const iso = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const ago = (n: number) => iso(new Date(Date.now() - n * 86400000));
const ymOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const load = <T,>(k: string, f: T): T => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : f; } catch { return f; } };

const seed = (): Tx[] => [
  { id: 's1', type: 'in', title: 'Uang saku bulanan', amount: 2500000, category: 'Uang Saku', date: ago(8), note: '' },
  { id: 's2', type: 'in', title: 'Beasiswa semester', amount: 750000, category: 'Beasiswa', date: ago(6), note: '' },
  { id: 's3', type: 'out', title: 'Bayar kos', amount: 800000, category: 'Kos & Tagihan', date: ago(7), note: '' },
  { id: 's4', type: 'out', title: 'Makan siang kantin', amount: 18000, category: 'Makan & Minum', date: ago(1), note: '' },
  { id: 's5', type: 'out', title: 'Ojek online ke kampus', amount: 22000, category: 'Transport', date: ago(2), note: '' },
  { id: 's6', type: 'out', title: 'Fotokopi & print tugas', amount: 35000, category: 'Pendidikan', date: ago(3), note: '' },
  { id: 's7', type: 'out', title: 'Nonton bareng teman', amount: 60000, category: 'Hiburan', date: ago(4), note: '' },
  { id: 's8', type: 'out', title: 'Belanja bulanan', amount: 150000, category: 'Belanja', date: ago(5), note: '' },
  { id: 's9', type: 'out', title: 'Paket data', amount: 75000, category: 'Kos & Tagihan', date: ago(5), note: '' },
  { id: 's10', type: 'in', title: 'Uang saku bulan lalu', amount: 2500000, category: 'Uang Saku', date: ago(38), note: '' },
  { id: 's11', type: 'out', title: 'Kos bulan lalu', amount: 800000, category: 'Kos & Tagihan', date: ago(37), note: '' },
  { id: 's12', type: 'out', title: 'Makan & jajan bulan lalu', amount: 620000, category: 'Makan & Minum', date: ago(33), note: '' },
];
const seedBudget: Record<string, number> = { 'Makan & Minum': 700000, Transport: 250000, 'Kos & Tagihan': 950000, Pendidikan: 200000, Hiburan: 150000, Belanja: 250000 };

export default function Finance({ notify, cloud = false, cloudReady = false, initial = null, onChange }: { notify: (m: string) => void; cloud?: boolean; cloudReady?: boolean; initial?: any; onChange?: (d: { txs: Tx[]; budgets: Record<string, number>; goal: Goal }) => void }) {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [budgets, setBudgets] = useState<Record<string, number>>(seedBudget);
  const [goal, setGoal] = useState<Goal>({ name: 'Laptop baru', target: 8000000, saved: 1500000 });
  const [ready, setReady] = useState(false);
  const [month, setMonth] = useState(new Date());
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all');
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editBudget, setEditBudget] = useState<string | null>(null);
  const [editGoal, setEditGoal] = useState(false);
  const [form, setForm] = useState({ type: 'out' as 'in' | 'out', title: '', amount: '', category: OUT[0], date: iso(), note: '' });

  useEffect(() => {
    if (cloud && cloudReady) {
      setTxs(initial?.txs ?? seed()); setBudgets(initial?.budgets ?? seedBudget);
      setGoal(initial?.goal ?? { name: 'Laptop baru', target: 8000000, saved: 1500000 }); setReady(true); return;
    }
    setBudgets(load('fin_budgets', seedBudget));
    setGoal(load('fin_goal', { name: 'Laptop baru', target: 8000000, saved: 1500000 }));
    setTxs(load('fin_txs', seed())); setReady(true);
  }, [cloud, cloudReady]);
  useEffect(() => { if (ready && cloud && cloudReady && onChange) onChange({ txs, budgets, goal }); }, [txs, budgets, goal, ready]);
  useEffect(() => { if (ready && !cloud) save('fin_txs', txs); }, [txs, ready, cloud]);
  useEffect(() => { if (ready && !cloud) save('fin_budgets', budgets); }, [budgets, ready, cloud]);
  useEffect(() => { if (ready && !cloud) save('fin_goal', goal); }, [goal, ready, cloud]);

  const ym = ymOf(month);
  const mt = useMemo(() => txs.filter(t => t.date.startsWith(ym)), [txs, ym]);
  const inc = mt.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0);
  const exp = mt.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0);
  const balance = txs.reduce((s, t) => s + (t.type === 'in' ? t.amount : -t.amount), 0);
  const rate = inc ? Math.round(((inc - exp) / inc) * 100) : 0;
  const cats = OUT.map(c => ({ c, v: mt.filter(t => t.type === 'out' && t.category === c).reduce((s, t) => s + t.amount, 0) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
  const totalBudget = Object.values(budgets).reduce((s, v) => s + v, 0);
  const list = mt.filter(t => (filter === 'all' || t.type === filter) && (t.title + t.category).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date));
  const flow = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(month.getFullYear(), month.getMonth() - 5 + i, 1), k = ymOf(d), m = txs.filter(t => t.date.startsWith(k));
    return { l: d.toLocaleDateString('id-ID', { month: 'short' }), i: m.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0), o: m.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0) };
  });
  const maxFlow = Math.max(1, ...flow.flatMap(f => [f.i, f.o]));

  const add = async () => {
    const amount = Number(String(form.amount).replace(/\D/g, ''));
    if (!amount) { notify('Isi jumlah uang terlebih dahulu.'); return; }
    const base = { type: form.type, title: form.title.trim() || form.category, amount, category: form.category, date: form.date, note: form.note };
    setTxs(v => [{ ...base, id: Math.random().toString(36).slice(2, 10) }, ...v]);
    setForm({ ...form, title: '', amount: '', note: '' }); setShowForm(false); notify('Transaksi dicatat.');
  };
  const remove = async (id: string) => {
    setTxs(v => v.filter(t => t.id !== id));
  };
  const exportCsv = () => {
    const rows = [['Tanggal', 'Jenis', 'Judul', 'Kategori', 'Jumlah', 'Catatan'], ...txs.map(t => [t.date, t.type === 'in' ? 'Pemasukan' : 'Pengeluaran', t.title, t.category, t.amount, t.note])];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'keuangan-student-os.csv'; a.click();
  };
  const setType = (t: 'in' | 'out') => setForm({ ...form, type: t, category: (t === 'in' ? INN : OUT)[0] });

  let acc = 0;
  const gp = goal.target ? Math.min(100, Math.round((goal.saved / goal.target) * 100)) : 0;
  const insight = cats[0] ? `Pengeluaran terbesar bulan ini: ${cats[0].c} (${Math.round((cats[0].v / exp) * 100)}%).` : 'Belum ada pengeluaran bulan ini.';
  const left = totalBudget - cats.filter(x => budgets[x.c]).reduce((s, x) => s + x.v, 0);

  return (
    <div className="fin">
      <div className="page-title">
        <div><div className="eyebrow">MONEY MANAGEMENT</div><h1>Keuangan</h1><p>Catat uang masuk dan keluar, atur anggaran, dan capai target tabunganmu.</p></div>
        <div className="fin-actions"><button className="secondary" onClick={exportCsv}><Download size={15} /> Ekspor CSV</button><button className="primary" onClick={() => setShowForm(s => !s)}><Plus size={15} /> Catat Transaksi</button></div>
      </div>

      {showForm && (
        <section className="panel fin-form">
          <div className="fin-seg"><button className={form.type === 'out' ? 'on out' : ''} onClick={() => setType('out')}><ArrowUpRight size={15} /> Pengeluaran</button><button className={form.type === 'in' ? 'on in' : ''} onClick={() => setType('in')}><ArrowDownLeft size={15} /> Pemasukan</button></div>
          <div className="fin-fields">
            <label>Jumlah (Rp)<input inputMode="numeric" placeholder="25000" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></label>
            <label>Judul<input placeholder="mis. Makan siang" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
            <label>Kategori<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{(form.type === 'in' ? INN : OUT).map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Tanggal<input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
          </div>
          <div className="fin-form-foot"><input placeholder="Catatan (opsional)" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /><button className="secondary" onClick={() => setShowForm(false)}>Batal</button><button className="primary" onClick={add}>Simpan</button></div>
        </section>
      )}

      <div className="fin-month"><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={16} /></button><b>{month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</b><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={16} /></button></div>

      <div className="fin-cards">
        <div className="fin-card c1"><Wallet size={22} /><span>Saldo Total</span><strong>{rp(balance)}</strong><small>Semua transaksi</small></div>
        <div className="fin-card c2"><ArrowDownLeft size={22} /><span>Pemasukan</span><strong>{rp(inc)}</strong><small>Bulan ini</small></div>
        <div className="fin-card c3"><ArrowUpRight size={22} /><span>Pengeluaran</span><strong>{rp(exp)}</strong><small>{inc ? Math.round((exp / inc) * 100) : 0}% dari pemasukan</small></div>
        <div className="fin-card c4"><PiggyBank size={22} /><span>Rasio Tabungan</span><strong>{rate}%</strong><small>{inc - exp >= 0 ? 'Sisa ' : 'Defisit '}{rp(Math.abs(inc - exp))}</small></div>
      </div>

      <div className="fin-grid">
        <section className="panel">
          <div className="panel-head"><div><h3>Pengeluaran per Kategori</h3><p>{insight}</p></div></div>
          {cats.length ? (
            <div className="donut-wrap">
              <svg viewBox="0 0 42 42" className="donut"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="#1a2342" strokeWidth="6" />
                {cats.map(x => { const p = (x.v / exp) * 100, el = <circle key={x.c} cx="21" cy="21" r="15.9155" fill="none" stroke={COLORS[x.c]} strokeWidth="6" strokeDasharray={`${p} ${100 - p}`} strokeDashoffset={25 - acc} />; acc += p; return el; })}
                <text x="21" y="20" textAnchor="middle" fill="#91a0b8" fontSize="3">Total</text><text x="21" y="25" textAnchor="middle" fill="#fff" fontSize="4" fontWeight="700">{short(exp)}</text>
              </svg>
              <ul className="legend">{cats.map(x => <li key={x.c}><i style={{ background: COLORS[x.c] }} />{x.c}<b>{rp(x.v)}</b></li>)}</ul>
            </div>
          ) : <div className="empty-state">Belum ada pengeluaran di bulan ini.</div>}
        </section>

        <section className="panel">
          <div className="panel-head"><div><h3>Anggaran Bulanan</h3><p>{totalBudget ? (left >= 0 ? `Sisa anggaran ${rp(left)}` : `Melebihi anggaran ${rp(-left)}`) : 'Atur batas tiap kategori'}</p></div></div>
          <div className="budget-list">
            {OUT.filter(c => budgets[c] || editBudget === c).concat(OUT.filter(c => !budgets[c] && editBudget !== c)).slice(0, 8).map(c => {
              const spent = mt.filter(t => t.type === 'out' && t.category === c).reduce((s, t) => s + t.amount, 0), b = budgets[c] || 0, pc = b ? Math.min(100, (spent / b) * 100) : 0;
              return (
                <div className="budget" key={c}>
                  <div className="budget-top"><span><i style={{ background: COLORS[c] }} />{c}</span>
                    {editBudget === c ? <input autoFocus type="number" defaultValue={b || ''} onBlur={e => { setBudgets({ ...budgets, [c]: Number(e.target.value) || 0 }); setEditBudget(null); }} onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
                      : <button onClick={() => setEditBudget(c)}>{b ? `${rp(spent)} / ${rp(b)}` : 'Atur batas'} <Pencil size={11} /></button>}</div>
                  {b > 0 && <div className="bar"><div style={{ width: pc + '%', background: spent > b ? '#ff4d6d' : pc > 80 ? '#f4a24a' : COLORS[c] }} /></div>}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="fin-grid">
        <section className="panel">
          <div className="panel-head"><div><h3>Arus Kas 6 Bulan</h3><p>Pemasukan vs pengeluaran</p></div><div className="fin-key"><i style={{ background: '#22d3a0' }} />Masuk<i style={{ background: '#ff6fb0' }} />Keluar</div></div>
          <div className="flow">{flow.map(f => <div key={f.l}><div className="pair"><u style={{ height: (f.i / maxFlow) * 100 + '%', background: '#22d3a0' }} /><u style={{ height: (f.o / maxFlow) * 100 + '%', background: '#ff6fb0' }} /></div><small>{f.l}</small></div>)}</div>
        </section>
        <section className="panel goal">
          <div className="panel-head"><div><h3>Target Tabungan</h3><p>{goal.name}</p></div><button className="text-button" onClick={() => setEditGoal(e => !e)}>{editGoal ? <X size={13} /> : <Pencil size={13} />}</button></div>
          {editGoal ? (
            <div className="goal-edit"><input value={goal.name} onChange={e => setGoal({ ...goal, name: e.target.value })} /><input type="number" value={goal.target} onChange={e => setGoal({ ...goal, target: Number(e.target.value) })} /><input type="number" value={goal.saved} onChange={e => setGoal({ ...goal, saved: Number(e.target.value) })} /></div>
          ) : (<>
            <div className="goal-ring" style={{ background: `conic-gradient(#8a5cff ${gp * 3.6}deg,#1a2342 0)` }}><div><b>{gp}%</b><small>tercapai</small></div></div>
            <p className="goal-text">{rp(goal.saved)} dari {rp(goal.target)}</p>
            <button className="secondary full" onClick={() => setGoal({ ...goal, saved: goal.saved + 100000 })}>+ Setor Rp100.000</button>
          </>)}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head"><div><h3>Riwayat Transaksi</h3><p>{list.length} transaksi</p></div>
          <div className="fin-filter"><input placeholder="Cari..." value={q} onChange={e => setQ(e.target.value)} />{(['all', 'in', 'out'] as const).map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{{ all: 'Semua', in: 'Masuk', out: 'Keluar' }[f]}</button>)}</div></div>
        {list.length ? list.map(t => (
          <div className="tx" key={t.id}>
            <div className={'tx-ico ' + t.type}>{t.type === 'in' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</div>
            <div className="tx-main"><b>{t.title}</b><small>{t.category} • {new Date(t.date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}{t.note ? ' • ' + t.note : ''}</small></div>
            <strong className={t.type}>{t.type === 'in' ? '+' : '-'}{rp(t.amount)}</strong>
            <button className="task-delete icon-btn" onClick={() => remove(t.id)} aria-label="Hapus"><Trash2 size={15} /></button>
          </div>
        )) : <div className="empty-state">Belum ada transaksi. Klik "Catat Transaksi" untuk memulai.</div>}
      </section>
    </div>
  );
}
