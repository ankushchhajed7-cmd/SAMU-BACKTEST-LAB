// Lock ke baad teesre trade ki entry: kaun sa niyam sabse kam galat. Aur bada lot (0.02 / 0.03) ka hisaab.
// node research/s6-recovery/lockexit/entry.mjs
import fs from 'fs'; import zlib from 'zlib'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const DATA = path.join(HERE, '..', 'data');
function load() {
  const files = [path.join(DATA, 'oil-2025-01-01_2026-12-22-bid.csv.gz')];
  for (const d of ['2026-12-22', '2026-12-23']) { const f = path.join(DATA, 'daily', d + '-bid.csv.gz'); if (fs.existsSync(f)) files.push(f); }
  const m = new Map();
  for (const f of files) { const t = zlib.gunzipSync(fs.readFileSync(f)).toString().split('\n'); for (let i = 1; i < t.length; i++) { const p = t[i].split(','); if (p.length < 5) continue; const h = +p[2], l = +p[3]; if (h > l) m.set(+p[0], [+p[1], h, l, +p[4]]); } }
  const VF = path.join(DATA, 'oil-2025-01-01_2026-12-23-bidvol.csv.gz'); const vm = new Map();
  if (fs.existsSync(VF)) { const t = zlib.gunzipSync(fs.readFileSync(VF)).toString().split('\n'); for (let i = 1; i < t.length; i++) { const p = t[i].split(','); if (p.length >= 6) vm.set(+p[0], +p[5]); } }
  const ts = [...m.keys()].sort((a, b) => a - b); return { ts, r: ts.map(t => m.get(t)), vol: vm.size ? ts.map(t => vm.get(t) ?? 0) : null };
}
const { ts, r, vol } = load(); const n = ts.length; if (vol) console.error('volume bars', vol.filter(x => x > 0).length);
// 15m / 1h / 4h(16x15m) indicators sirf band bars se
const b15 = [], b1h = []; let cur15 = null, cur1h = null;
const j15 = new Int32Array(n), j1h = new Int32Array(n);
for (let i = 0; i < n; i++) {
  const k = Math.floor(ts[i] / 9e5), h = Math.floor(ts[i] / 36e5), [o, hi, lo, c] = r[i];
  if (!cur15 || cur15.k !== k) { cur15 = { k, h: hi, l: lo, c, o }; b15.push(cur15); } else { cur15.h = Math.max(cur15.h, hi); cur15.l = Math.min(cur15.l, lo); cur15.c = c; }
  if (!cur1h || cur1h.k !== h) { cur1h = { k: h, c }; b1h.push(cur1h); } else cur1h.c = c;
  // is M1 ke band hone par: agar 15m bucket isi bar par khatam to wo bhi band
  const ce = ts[i] + 6e4; j15[i] = (ce % 9e5 === 0) ? b15.length - 1 : b15.length - 2; j1h[i] = (ce % 36e5 === 0) ? b1h.length - 1 : b1h.length - 2;
}
let e = null; for (const b of b15) { e = e === null ? b.c : e + (b.c - e) * 2 / 21; b.e20 = e; }
for (let j = 0; j < b15.length; j++) { let hh = -1e9, ll = 1e9; for (let q = Math.max(0, j - 15); q <= j; q++) { hh = Math.max(hh, b15[q].h); ll = Math.min(ll, b15[q].l); } b15[j].hi16 = hh; b15[j].lo16 = ll;
  let h96 = -1e9, l96 = 1e9; for (let q = Math.max(0, j - 95); q <= j; q++) { h96 = Math.max(h96, b15[q].h); l96 = Math.min(l96, b15[q].l); } b15[j].hi96 = h96; b15[j].lo96 = l96; }
e = null; for (const b of b1h) { e = e === null ? b.c : e + (b.c - e) * 2 / 51; b.e50 = e; }
// 5m card (SAMU FX PRIME jaisa, order flow ke bina): chalti 5m candle, 1-min dabav (aakhri 3 M1), aakhri 3 band 5m candle, 5m EMA20 — chaaron ek disha
const b5 = []; let cur5 = null; const j5 = new Int32Array(n);
for (let i = 0; i < n; i++) { const k = Math.floor(ts[i] / 3e5), [o, hi, lo, c] = r[i]; if (!cur5 || cur5.k !== k) { cur5 = { k, o, c }; b5.push(cur5); } else cur5.c = c; j5[i] = b5.length - 1; }
{ let e5 = null; for (const b of b5) { e5 = e5 === null ? b.c : e5 + (b.c - e5) * 2 / 21; b.e20 = e5; } }
function card(i) { const j = j5[i]; if (j < 4 || i < 3) return 0; const cu = b5[j]; const c = r[i][3];
  const s1 = Math.sign(c - cu.o), s2 = Math.sign(c - r[i - 3][3]); let s3 = 0; for (let q = j - 3; q < j; q++) s3 += Math.sign(b5[q].c - b5[q].o); s3 = s3 >= 2 ? 1 : s3 <= -2 ? -1 : 0; const s4 = Math.sign(b5[j - 1].c - b5[j - 1].e20);
  return (s1 === s2 && s2 === s3 && s3 === s4) ? s1 : 0; }
// volume: M1 aur 5m ka pichhla ausat (sirf band bars)
let vavg60 = null, v5 = null;
if (vol) { vavg60 = new Float64Array(n); let sum = 0; for (let i = 0; i < n; i++) { vavg60[i] = i >= 60 ? sum / 60 : 0; sum += vol[i]; if (i >= 60) sum -= vol[i - 60]; }
  v5 = b5.map(() => 0); for (let i = 0; i < n; i++) v5[j5[i]] += vol[i]; }
function v5avg(j) { let s = 0; for (let q = j - 20; q < j; q++) s += v5[q]; return s / 20; }
const ind = (i) => { const a = b15[j15[i]], b = b1h[j1h[i]], b3 = b1h[j1h[i] - 3]; if (!a || !b || !b3) return null; return { a, up1h: b.c > b.e50 && b.e50 > b3.e50, dn1h: b.c < b.e50 && b.e50 < b3.e50 }; };

// first touch: entry bar i close par, dir d, TP / SL bhaav-doori (bid ke hisaab, spread s)
function touch(i, d, s, tp, sl, maxBars = 1440 * 5) {
  const c = r[i][3], e = d > 0 ? c + s : c; // BUY ask par, band bid par; SELL bid par, band ask par
  for (let q = i + 1; q < Math.min(n, i + maxBars); q++) {
    const [o, h, l] = r[q];
    const adv = d > 0 ? (l - e) : (e - (h + s)), fav = d > 0 ? (h - e) : (e - (l + s));
    if (adv <= -sl) return -1; if (fav >= tp) return 1;
  }
  return 0;
}
// lock ke pal: har UTC ghante BUY/SELL, -2 par lock (0.20 bhaav). ek samay ek (lock ke baad 6 ghante naya nahi)
function locks(dir, s) {
  const out = []; let i = 0;
  while (i < n) {
    if (ts[i] % 36e5 !== 0) { i++; continue; }
    const e = dir > 0 ? r[i][0] + s : r[i][0]; let peak = 0, done = false;
    for (let q = i; q < n; q++) {
      const [o, h, l] = r[q]; const adv = dir > 0 ? (l - e) * 10 : (e - (h + s)) * 10, fav = dir > 0 ? (h - e) * 10 : (e - (l + s)) * 10;
      const stp = peak >= 0.35 ? 0.25 + Math.floor((peak - 0.35) / 0.1 + 1e-9) * 0.1 : null;
      if (stp !== null && adv <= stp) { i = q + 1; done = true; break; }
      if (adv <= -2) { out.push(q); i = q + 360; done = true; break; }
      peak = Math.max(peak, fav);
    }
    if (!done) break;
  }
  return out;
}
const RULES = {
  'R0 sikka (random disha, turant)': (i, ld, k) => ({ i, d: (k % 2) ? 1 : -1 }),
  'R1 lock ki disha (chaal jaari), turant': (i, ld) => ({ i, d: ld }),
  'R2 pehle trade ki disha (vaapsi), turant': (i, ld) => ({ i, d: -ld }),
  'R3 15m EMA20 ki taraf (agli 15m candle)': (i) => { for (let q = i + 1; q < Math.min(n, i + 60); q++) if ((ts[q] + 6e4) % 9e5 === 0) { const a = b15[j15[q]]; return { i: q, d: a.c > a.e20 ? 1 : -1 }; } return null; },
  'R4 bada trend: 4h breakout + 1h EMA50 saath': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { const x = ind(q); if (!x) continue; const c = r[q][3]; if (c > x.a.hi16 && x.up1h) return { i: q, d: 1 }; if (c < x.a.lo16 && x.dn1h) return { i: q, d: -1 }; } return null; },
  'R5 sabse mazboot: 24h breakout + 1h EMA50 + 15m EMA20': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { const x = ind(q); if (!x) continue; const c = r[q][3]; if (c > x.a.hi96 && x.up1h && x.a.c > x.a.e20) return { i: q, d: 1 }; if (c < x.a.lo96 && x.dn1h && x.a.c < x.a.e20) return { i: q, d: -1 }; } return null; },
  'R6 1h EMA50 trend ki taraf, turant': (i) => { const x = ind(i); if (!x) return null; if (x.up1h) return { i, d: 1 }; if (x.dn1h) return { i, d: -1 }; return null; },
  'R7 4h breakout (trend filter nahi)': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { const x = ind(q); if (!x) continue; const c = r[q][3]; if (c > x.a.hi16) return { i: q, d: 1 }; if (c < x.a.lo16) return { i: q, d: -1 }; } return null; },
  'R8 5m card 4/4 (1m + 5m)': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { const d = card(q); if (d) return { i: q, d }; } return null; },
  'R9 5m card 4/4 + 1h EMA50 saath': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { const d = card(q); if (!d) continue; const x = ind(q); if (x && ((d > 0 && x.up1h) || (d < 0 && x.dn1h))) return { i: q, d }; } return null; },
};
if (vol) Object.assign(RULES, {
  'V1 1m volume ≥ 2x (pichhle 60 ka ausat), usi candle ki disha': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { if (vavg60[q] > 0 && vol[q] >= 2 * vavg60[q]) { const d = Math.sign(r[q][3] - r[q][0]); if (d) return { i: q, d }; } } return null; },
  'V2 5m volume ≥ 2x (pichhle 20 ka ausat), usi 5m candle ki disha': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { if ((ts[q] + 6e4) % 3e5 !== 0) continue; const j = j5[q]; if (j < 21) continue; const a = v5avg(j); if (a > 0 && v5[j] >= 2 * a) { const d = Math.sign(b5[j].c - b5[j].o); if (d) return { i: q, d }; } } return null; },
  'V3 5m volume ≥ 2x + 1h EMA50 saath': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { if ((ts[q] + 6e4) % 3e5 !== 0) continue; const j = j5[q]; if (j < 21) continue; const a = v5avg(j); if (a > 0 && v5[j] >= 2 * a) { const d = Math.sign(b5[j].c - b5[j].o); const x = ind(q); if (d && x && ((d > 0 && x.up1h) || (d < 0 && x.dn1h))) return { i: q, d }; } } return null; },
  'V4 5m card 4/4 + 5m volume ≥ 1.5x': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { const d = card(q); if (!d) continue; const j = j5[q]; if (j < 21) continue; const a = v5avg(j); if (a > 0 && v5[j - 1] >= 1.5 * a) return { i: q, d }; } return null; },
  'V5 5m volume ≥ 3x, candle body ≥ 60%, usi disha': (i) => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { if ((ts[q] + 6e4) % 3e5 !== 0) continue; const j = j5[q]; if (j < 21) continue; const a = v5avg(j); if (a > 0 && v5[j] >= 3 * a) { let hi = -1e9, lo = 1e9; for (let k = q; k >= 0 && j5[k] === j; k--) { hi = Math.max(hi, r[k][1]); lo = Math.min(lo, r[k][2]); } const body = Math.abs(b5[j].c - b5[j].o); if (hi > lo && body >= 0.6 * (hi - lo)) return { i: q, d: Math.sign(b5[j].c - b5[j].o) }; } } return null; },
});
// (lot, TP bhaav-doori jisse lock ka -$2.14 + $1 = $3.14 nikle) x (SL $ total)
const PLANS = [
  { lot: 0.01, tp: 0.314, sls: [2, 3] }, { lot: 0.01, tp: 0.035, sls: [1, 2], small: true },
  { lot: 0.01, tp: 0.010, sls: [1, 2], small: 0.10 }, { lot: 0.01, tp: 0.020, sls: [1, 2], small: 0.20 }, { lot: 0.01, tp: 0.025, sls: [1, 2], small: 0.25 },
  { lot: 0.02, tp: 0.157, sls: [2, 3, 4] }, { lot: 0.03, tp: 0.105, sls: [3, 6] }, { lot: 0.05, tp: 0.063, sls: [5, 10] },
];
const W12 = Date.UTC(2026, 8, 28);
const res = [];
for (const s of [0.014, 0.03]) {
  const L = [...locks(1, s).map(q => [q, -1]), ...locks(-1, s).map(q => [q, 1])]; // BUY ka lock = SELL disha
  for (const [name, fn] of Object.entries(RULES)) for (const P of PLANS) for (const sl$ of P.sls) {
    const slDist = sl$ / (P.lot * 1000); // $ -> bhaav (0.01 lot: $1 = 0.10)
    let N = 0, W = 0, Lo = 0, U = 0, n12 = 0, w12 = 0, l12 = 0, k = 0;
    for (const [q, ld] of L) { const en = fn(q, ld, k++); if (!en) continue; const o = touch(en.i, en.d, s, P.tp, slDist); N++; if (o > 0) W++; else if (o < 0) Lo++; else U++; if (ts[q] >= W12) { n12++; if (o > 0) w12++; else if (o < 0) l12++; } }
    const win$ = P.small === true ? 0.35 : P.small ? P.small : 3.14; const ev = N ? (W * win$ - Lo * sl$) / N : 0;
    res.push({ s, rule: name, lot: P.lot, tp$: win$, sl$, N, winPct: N ? +(100 * W / N).toFixed(1) : 0, lossPct: N ? +(100 * Lo / N).toFixed(1) : 0, open: U, ev: +ev.toFixed(2), w12Pct: n12 ? +(100 * w12 / n12).toFixed(1) : 0, n12, ev12: n12 ? +((w12 * win$ - l12 * sl$) / n12).toFixed(2) : 0, needPct: +(100 * sl$ / (sl$ + win$)).toFixed(1) });
  }
}
fs.writeFileSync(path.join(HERE, 'entry.json'), JSON.stringify(res, null, 1));
for (const x of res) console.log([x.s, x.rule.padEnd(52), x.lot, 'TP$' + x.tp$, 'SL$' + x.sl$, 'N' + x.N, 'jeet ' + x.winPct + '%', 'zaroori ' + x.needPct + '%', 'EV ' + x.ev, '| 12w ' + x.w12Pct + '% n' + x.n12 + ' EV ' + x.ev12].join(' '));
