// OTT 7 forward test (v0.9.16) — 19 Nov 2026 ke BAAD ka naya data (jo selection me kabhi nahi dekha).
// Data: Exness M1 (Lab, 10 Aug → 19 Nov, sirf warmup ke liye M5 bana kar) + Twelve Data XAU/USD M5 (data/XAUUSD_TD_M5.csv).
// Spread: Twelve Data me spread nahi → fixed SPREAD_PTS (default 250 = Exness gold ka average).
// SL / TP M5 high/low par (M1 nahi) — thoda mota, isliye "forward" number Part 2 se seedhe barabar nahi.
// Usage: node forward.mjs            → forward-results.json + REPORT.md ka Part 3 block update + JSON summary (good: true/false)
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
import { run, indicators } from './filter.mjs'; import { readCsv } from './collect.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const EXNESS = path.join(HERE, '..', 'gold-killer', 'data', 'XAUUSDm_M1.csv.gz');
const SPREAD = +(process.env.SPREAD_PTS || 250);
const meta = { symbol: 'XAUUSDm', point: 0.001, contract: 100 };

// Pehle se tay (Part 2 ke baad, 5 Dec 2026) — forward data dekhne se PEHLE. Inhe badalna nahi.
export const CANDIDATES = {
  C1: { tf: 5, pct: 0.4, cfg: { trend: '', adx: 0, sl: 2, tp: 2, sess: false }, label: 'M5·0.4·SL ATR×2·TP 2R (Part 2 best)' },
  C2: { tf: 15, pct: 0.6, cfg: { trend: '', adx: 0, sl: 0, tp: 0, sess: true }, label: 'M15·0.6·session 12:30–22:30 IST' },
  C3: { tf: 5, pct: 0.4, cfg: { trend: '', adx: 0, sl: 0, tp: 0, sess: false }, label: 'M5·0.4 bina filter (baseline)' },
  N1: { tf: 5, pct: 0.6, cfg: { trend: '', adx: 0, sl: 2, tp: 2, sess: false }, label: 'C1 ka padosi: M5·0.6·SL×2·TP 2R' },
  N2: { tf: 5, pct: 1, cfg: { trend: '', adx: 0, sl: 2, tp: 2, sess: false }, label: 'C1 ka padosi: M5·1.0·SL×2·TP 2R' },
};
// "Achha" (FINAL ke laayak) ki shart — sab ek saath:
export const GOOD = { minDays: 20, minTrades: 60, minPF: 1.2 };

function dataset() {
  const t = [], o = [], h = [], l = [], c = [], s = [];
  // Exness M1 → M5
  const L = zlib.gunzipSync(fs.readFileSync(EXNESS)).toString().split(/\r?\n/);
  for (let i = 1; i < L.length; i++) { const p = L[i].split('\t'); if (p.length < 6) continue; const d = p[0].split('.'), tm = p[1].split(':');
    const ts = Date.UTC(+d[0], d[1] - 1, +d[2], +tm[0], +tm[1]) / 1000, k = Math.floor(ts / 300) * 300, n = t.length - 1;
    if (n < 0 || t[n] !== k) { t.push(k); o.push(+p[2]); h.push(+p[3]); l.push(+p[4]); c.push(+p[5]); s.push(+(p[8] || SPREAD)); }
    else { h[n] = Math.max(h[n], +p[3]); l[n] = Math.min(l[n], +p[4]); c[n] = +p[5]; } }
  const exEnd = t[t.length - 1];
  let fwd = 0;
  for (const [k, v] of [...readCsv().entries()].sort()) {
    const ts = Date.parse(k.replace(' ', 'T') + ':00Z') / 1000; if (ts <= exEnd) continue;
    if (!fwd) fwd = ts; t.push(ts); o.push(v[0]); h.push(v[1]); l.push(v[2]); c.push(v[3]); s.push(SPREAD);
  }
  return { d: { t, o, h, l, c, s }, fwd, exEnd };
}
const bars5 = (d, tf) => { const B = [], st = tf * 60;
  for (let i = 0; i < d.t.length; i++) { const k = Math.floor(d.t[i] / st) * st, b = B[B.length - 1];
    if (!b || b.t !== k) B.push({ t: k, i0: i, i1: i, o: d.o[i], h: d.h[i], l: d.l[i], c: d.c[i] });
    else { b.h = Math.max(b.h, d.h[i]); b.l = Math.min(b.l, d.l[i]); b.c = d.c[i]; b.i1 = i; } }
  return B; };

export function forward() {
  const { d, fwd } = dataset();
  if (!fwd) return { error: 'forward data nahi (data/XAUUSD_TD_M5.csv khaali)' };
  const last = d.t[d.t.length - 1], days = new Set(d.t.filter(x => x >= fwd).map(x => new Date(x * 1000).toISOString().slice(0, 10))).size;
  const cache = {}, B = {}, ind = (tf, pct) => cache[tf + '|' + pct] ??= indicators(d, B[tf] ??= bars5(d, tf), pct);
  const res = {};
  for (const [id, c] of Object.entries(CANDIDATES)) res[id] = { ...run(d, meta, B[c.tf] ?? (ind(c.tf, c.pct), B[c.tf]), ind(c.tf, c.pct), c.cfg, fwd), label: c.label };
  // poora grid (sirf jaankari, selection ke liye nahi)
  let n = 0, plus = 0, pf12 = 0;
  for (const tf of [5, 15]) for (const pct of [0.4, 0.6, 1]) for (const trend of ['', 'H1', 'H4']) for (const adx of [0, 20, 25]) for (const sl of [0, 1.5, 2]) for (const tp of sl ? [0, 2] : [0]) for (const sess of [false, true]) {
    const r = run(d, meta, B[tf] ?? (ind(tf, pct), B[tf]), ind(tf, pct), { trend, adx, sl, tp, sess }, fwd); if (!r.trades) continue;
    n++; if (r.net > 0) plus++; if (r.net > 0 && r.pf >= GOOD.minPF) pf12++;
  }
  const C1 = res.C1, sideOk = C1.buy >= -0.25 * Math.abs(C1.net) && C1.sell >= -0.25 * Math.abs(C1.net);
  const checks = {
    days: days >= GOOD.minDays, trades: C1.trades >= GOOD.minTrades, net: C1.net > 0, pf: C1.pf >= GOOD.minPF,
    dd: C1.dd <= C1.net, sides: sideOk, neighbors: res.N1.net >= 0 && res.N2.net >= 0,
  };
  const good = Object.values(checks).every(Boolean);
  const iso = x => new Date(x * 1000).toISOString().slice(0, 16).replace('T', ' ');
  return { from: iso(fwd), to: iso(last), days, spread: SPREAD, res, grid: { n, plus, pf12 }, checks, good };
}

function writeReport(f) {
  const rp = path.join(HERE, 'REPORT.md'); let md = fs.readFileSync(rp, 'utf8');
  const row = (id, r) => `| ${id} | ${r.label} | ${r.trades} | ${r.net >= 0 ? '+' : '−'}$${Math.abs(r.net).toFixed(0)} | $${r.dd.toFixed(0)} | ${r.pf} | ${r.win}% | ${r.buy.toFixed(0)} / ${r.sell.toFixed(0)} |`;
  const ok = b => b ? '✅' : '❌';
  const blk = `<!-- FWD:START -->
_Auto (forward.mjs) · data ${f.from} → ${f.to} UTC · **${f.days} din** · spread fixed ${f.spread} pts · SL/TP M5 par_

| ID | Setting | Trades | Net | Max DD | PF | Win | BUY / SELL $ |
|---|---|---|---|---|---|---|---|
${Object.entries(f.res).map(([k, r]) => row(k, r)).join('\n')}

Poora grid (sirf jaankari): ${f.grid.n} setting me se plus ${f.grid.plus}, plus + PF ≥ 1.2: ${f.grid.pf12}

**FINAL shart (C1):** din ≥ ${GOOD.minDays} ${ok(f.checks.days)} · trades ≥ ${GOOD.minTrades} ${ok(f.checks.trades)} · net > 0 ${ok(f.checks.net)} · PF ≥ ${GOOD.minPF} ${ok(f.checks.pf)} · DD ≤ net ${ok(f.checks.dd)} · BUY aur SELL dono theek ${ok(f.checks.sides)} · padosi N1/N2 minus nahi ${ok(f.checks.neighbors)} → **${f.good ? '✅ ACHHA — Ankush ko batao' : '⏳ abhi nahi'}**
<!-- FWD:END -->`;
  md = md.includes('<!-- FWD:START -->') ? md.replace(/<!-- FWD:START -->[\s\S]*<!-- FWD:END -->/, blk) : md + '\n' + blk + '\n';
  fs.writeFileSync(rp, md);
}

if (process.argv[1] && process.argv[1].endsWith('forward.mjs')) {
  const f = forward();
  if (f.error) { console.log(JSON.stringify(f)); process.exit(1); }
  fs.writeFileSync(path.join(HERE, 'forward-results.json'), JSON.stringify(f, null, 1));
  writeReport(f);
  console.log(JSON.stringify({ from: f.from, to: f.to, days: f.days, C1: { tr: f.res.C1.trades, net: f.res.C1.net, dd: f.res.C1.dd, pf: f.res.C1.pf }, grid: f.grid, good: f.good, checks: f.checks }));
}
