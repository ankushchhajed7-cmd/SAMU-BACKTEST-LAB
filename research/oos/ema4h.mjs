// R01 — US OIL EMA 9/21/50, 4h: khisakti khidki ka test (docs/OOS-RULES.md, shartein pehle likhi gayi)
// 30 setting = 28 Dec 2026 wali poori list (3 entry × 5 exit × 2 filter), koi hatayi / jodi nahi.
// Chalaana: node research/oos/ema4h.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { run, prep, datasets, COST, RULES, EXITS, FILTERS } from '../ema-9-21-50/bt.mjs';
import { resample, ema, MIN } from '../grid-30/engine.mjs';

const here = dirname(fileURLToPath(import.meta.url)), r2 = x => Math.round(x * 100) / 100, Y = y => Date.UTC(y, 0, 1);
const plain = R => ({ n: R.n, t: Float64Array.from(R.t), o: Float64Array.from(R.o), h: Float64Array.from(R.h), l: Float64Array.from(R.l), c: Float64Array.from(R.c) });
const sideD1 = (H, B1) => { const G = resample(B1, 1440), e = ema(Float64Array.from(G.c), 50), s = new Int8Array(H.n); let j = -1; for (let i = 0; i < H.n; i++) { const ct = H.t[i] + 240 * MIN; while (j + 1 < G.n && G.t[j + 1] + 1440 * MIN <= ct) j++; s[i] = j >= 0 && !isNaN(e[j]) ? Math.sign(G.c[j] - e[j]) : 0; } return s; };

export function score(T) { // band hone ke kram me
  let eq = 0, pk = 0, dd = 0, gp = 0, gl = 0, w = 0;
  for (const x of T) { eq += x.pnl; if (eq > pk) pk = eq; if (pk - eq > dd) dd = pk - eq; if (x.pnl > 0) { gp += x.pnl; w++; } else gl -= x.pnl; }
  return { n: T.length, net: r2(eq), dd: r2(dd), pf: gl ? r2(gp / gl) : null, win: T.length ? r2(100 * w / T.length) : 0 };
}
export function walk({ cells, windows, seeds = 20, minTrades = 40, by = 'ratio' }) {
  const rows = [];
  for (const W of windows) {
    let best = null;
    for (const c of cells) {
      const s = score(c.main.filter(x => x.t0 >= W.tr0 && x.t1 < W.te0));
      if (s.n < minTrades) continue;
      const v = by === 'ratio' ? s.net / Math.max(s.dd, 1) : s.net;
      if (!best || v > best.v) best = { v, c, s };
    }
    const inW = x => x.t0 >= W.te0 && x.t0 < W.te1;
    rows.push({ test: W.label, setting: best.c.id, train: best.s, exam: score(best.c.main.filter(inW)), exam2x: score(best.c.dbl.filter(inW)), rnd: best.c.rnd.map(R => score(R.filter(inW)).net), T: best.c.main.filter(inW), T2: best.c.dbl.filter(inW) });
  }
  const all = score(rows.flatMap(r => r.T)), dbl = score(rows.flatMap(r => r.T2));
  const rnd = Array.from({ length: seeds }, (_, k) => r2(rows.reduce((a, r) => a + r.rnd[k], 0))).sort((a, b) => a - b);
  const plus = rows.filter(r => r.exam.net > 0).length, beat = rnd.filter(x => all.net > x).length;
  const need = Math.ceil(rows.length * 2 / 3);
  const J = { A: all.net > 0, B: dbl.net > 0, C: plus >= need, D: all.pf >= 1.15, E: beat >= Math.ceil(seeds * 0.9) };
  const verdict = Object.values(J).every(Boolean) ? 'PASS' : J.A && J.B ? 'WATCH' : 'FAIL';
  return { all, dbl, plus, of: rows.length, need, beat, seeds, rndMean: r2(rnd.reduce((a, x) => a + x, 0) / seeds), rndMax: rnd[seeds - 1], J, verdict, rows: rows.map(({ T, T2, rnd, ...k }) => k) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const D = datasets().find(d => d.id === 'OIL-13Y'), C = COST.OIL, H = plain(resample(D.B, 240)), pre = prep(H), side = sideD1(H, D.B);
  const cells = [];
  for (const rule of RULES) for (const exit of EXITS) for (const filter of FILTERS) {
    const b = { rule, exit, filter, uv: C.uv, triple: C.triple, tfMs: 240 * MIN, ...C.main }, go = o => run(H, pre, side, { ...b, seed: 0, ...o }).trades;
    cells.push({ id: `${rule}/${exit}/${filter}`, main: go({}), dbl: go({ spread: C.main.spread * 2 }), rnd: Array.from({ length: 20 }, (_, k) => go({ seed: 5000 + k })) });
  }
  const windows = []; for (let y = 2018; y <= 2026; y++) windows.push({ label: y === 2026 ? '2026 (Jan–Sep)' : String(y), tr0: Y(y - 4), te0: Y(y), te1: Y(y + 1) });
  const R = walk({ cells, windows }), alt = walk({ cells, windows, by: 'net' });
  // poora data dekhkar chuni hui plan setting, inhi saalon me (tulna)
  const plan = cells.find(c => c.id === 'E3A/TPSL/none').main.filter(x => x.t0 >= Y(2018));
  const each = cells.map(c => ({ id: c.id, ...score(c.main.filter(x => x.t0 >= Y(2018))) })).sort((a, b) => b.net - a.net);
  const out = { made: new Date().toISOString(), data: D.label, settings: cells.length, main: R, altByNet: alt, planSameYears: score(plan), eachSetting2018on: each };
  writeFileSync(join(here, 'ema4h.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ ...R, rows: undefined }, null, 0)); console.table(R.rows.map(r => ({ test: r.test, setting: r.setting, trainNet: r.train.net, trainDD: r.train.dd, examN: r.exam.n, exam: r.exam.net, exam2x: r.exam2x.net })));
  console.log('net se chuno:', JSON.stringify({ ...alt, rows: undefined })); console.log('plan 2018+', JSON.stringify(out.planSameYears)); console.log('2018+ plus settings', each.filter(e => e.net > 0).length, '/', each.length, each.slice(0, 4), each.slice(-2));
}
