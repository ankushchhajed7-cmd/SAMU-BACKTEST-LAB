// Lab test 23 (Idea Bank 31 Dec 2026 17:13): B202 "bar ka raasta" pathaar — v1.13 vs B165 D1 har intrabar raaste par.
// KOI NAYA TRADING NIYAM NAHI. Sawaal: Shield test 1–22 sab ek hi maanyata par the (M1 bar ke andar close ki disha se
// bull O-L-H-C / bear O-H-L-C). GK ka gap $0.80 aur gold M1 range aksar isse badi → fill / TP ka kram maanyata par tika.
// Kya B165 D1 (Plan 1 ka akela Lab ⭐⭐⭐) ka fayda doosre raaston par bhi tikta hai?
// Niyam TEST SE PEHLE tay (IDEAS B202, 31 Dec 11:13; is script ke chalne se pehle):
//  Raaste (shield.mjs barPath): auto (purana), ohlc, olhc, mc (MultiCharts open-doori), adv (badi khuli basket ke khilaaf extreme pehle),
//    bb (random kram, P(High pehle) = L-pehle raaste ki lambai / jod; 20 seed: 2101..2120). Har raaste par v1.13 aur D1 DONO usi raaste par.
//  D1 = B165 'now': dmax 15%, eps 1.5%, cut 0.7 (test 19 jaisa).
//  Data: Exness 101 din (ALL + WF-1 60% / WF-2 40%), Dukascopy 2021 → 4 Dec 2026 har saal $10k alag, apna spread aur $0.26.
//  Raaste ka PASS (B165 ⭐⭐⭐ wali shart, test 19): Exness ALL D1 max DD < v1.13 AUR D1 net >= v1.13
//    AUR 6 saal apna spread: D1 sabse bura saal-DD < v1.13 AUR D1 6-saal net >= v1.13.
//  Faisla: auto / ohlc / olhc / mc / adv / bb (bb = 20 me >= 16 seed PASS) — 6 me >= 5 PASS → "raasta-pakka";
//    warna B165 ⭐⭐⭐ par "raasta-naazuk" jhanda. $0.26 aur WF sirf jaankari (⭐⭐⭐⭐ ki shart alag, test 20 / 22 me pehle se FAIL).
//  Column: wide% = Exness / Dukascopy M1 bar jahan H − L >= $0.80; evWide% = fill + close ghatna me se kitni aise bar me.
// Usage: node b202.mjs run exness|own|026 > part.jsonl   ;   node b202.mjs sum part1.jsonl part2.jsonl ...
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';
import fs from 'node:fs';

const D1 = { dm: { dmax: 0.15, eps: 0.015, cut: 0.7, mode: 'now', waitD: 7 } };
const PATHS = [['auto'], ['ohlc'], ['olhc'], ['mc'], ['adv'], ...Array.from({ length: 20 }, (_, k) => ['bb', 2101 + k])];
const VARS = [['v1.13', {}], ['D1', D1]];
const tag = (p, s) => s ? `${p}#${s}` : p;
const row = (r) => { const f = fmt(r); return { net: f.net, maxDD: f.maxDD, maxLv: f.maxLv, hard: f.hard, blown: f.blown, worstBasket: f.worstBasket, baskets: f.baskets, evN: r.evN, evWide: r.evWide, wide: r.wideBars }; };
const out = o => process.stdout.write(JSON.stringify(o) + '\n');

const mode = process.argv[2];
if (mode === 'run') {
  const part = process.argv[3];
  if (part === 'exness') {
    const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
    out({ info: 'exness', n: E.n, from: new Date(E.t[0] * 1000).toISOString(), to: new Date(E.t[E.n - 1] * 1000).toISOString(), wfCut: new Date(E.t[cut] * 1000).toISOString() });
    for (const [p, s] of PATHS) for (const [v, cfg] of VARS) {
      const c = { ...cfg, path: p, seed: s };
      out({ set: 'exness', path: tag(p, s), v, n: E.n, ALL: row(runShield(E, c)), W1: row(runShield(E, c, 0, cut)), W2: row(runShield(E, c, cut, E.n)) });
    }
  } else {
    for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) {
      const K0 = loadDk([y]), K = part === '026' ? { ...K0, s: K0.s.map(() => 0.26) } : K0;
      for (const [p, s] of PATHS) for (const [v, cfg] of VARS) out({ set: part, y, path: tag(p, s), v, n: K.n, R: row(runShield(K, { ...cfg, path: p, seed: s })) });
    }
  }
} else if (mode === 'sum') {
  const L = process.argv.slice(3).flatMap(f => fs.readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x)));
  const info = L.find(x => x.info); if (info) console.log('EXNESS', info.n, 'bars', info.from, '->', info.to, '| WF cut', info.wfCut);
  const ex = {}, yr = {};
  for (const x of L) { if (x.set === 'exness') (ex[x.path] = ex[x.path] || {})[x.v] = x;
    else if (x.set) { const k = x.set + '|' + x.path; const T = (yr[k] = yr[k] || {}); const A = (T[x.v] = T[x.v] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, maxLv: 0, evN: 0, evWide: 0, wide: 0, n: 0, yrs: {} });
      A.net += x.R.net; A.worstYearDD = Math.max(A.worstYearDD, x.R.maxDD); A.hard += x.R.hard; A.blown += x.R.blown; A.maxLv = Math.max(A.maxLv, x.R.maxLv);
      A.evN += x.R.evN; A.evWide += x.R.evWide; A.wide += x.R.wide; A.n += x.n; A.yrs[x.y] = x.R.net; } }
  const pct = (a, b) => b ? +(100 * a / b).toFixed(1) : null;
  const res = {};
  console.log('\n=== Exness 101 din (v1.13 | D1) ===');
  for (const [p, o] of Object.entries(ex)) { const a = o['v1.13'], d = o.D1;
    console.log(p.padEnd(8), 'ALL', `${a.ALL.net}/${a.ALL.maxDD} L${a.ALL.maxLv} h${a.ALL.hard}`, '|', `${d.ALL.net}/${d.ALL.maxDD} L${d.ALL.maxLv} h${d.ALL.hard}`,
      '| WF1', `${a.W1.net}/${a.W1.maxDD}`, `${d.W1.net}/${d.W1.maxDD}`, '| WF2', `${a.W2.net}/${a.W2.maxDD}`, `${d.W2.net}/${d.W2.maxDD}`,
      '| wide%', pct(a.ALL.wide, a.n), 'evWide%', pct(a.ALL.evWide, a.ALL.evN));
    res[p] = { exOK: d.ALL.maxDD < a.ALL.maxDD && d.ALL.net >= a.ALL.net, wfOK: d.W1.net >= a.W1.net && d.W1.maxDD <= a.W1.maxDD && d.W2.net >= a.W2.net && d.W2.maxDD <= a.W2.maxDD,
      ex: { v: a.ALL, d: d.ALL } }; }
  for (const sp of ['own', '026']) {
    console.log(`\n=== 6 saal Dukascopy, spread ${sp} (v1.13 | D1): net / sabse bura saal-DD / hard / blown / max level ===`);
    for (const [k, T] of Object.entries(yr)) { if (!k.startsWith(sp + '|')) continue; const p = k.split('|')[1], a = T['v1.13'], d = T.D1;
      console.log(p.padEnd(8), `${a.net}/${a.worstYearDD} h${a.hard} b${a.blown} L${a.maxLv}`, '|', `${d.net}/${d.worstYearDD} h${d.hard} b${d.blown} L${d.maxLv}`,
        '| wide%', pct(a.wide, a.n), 'evWide%', pct(a.evWide, a.evN), '| yrs v', JSON.stringify(a.yrs), 'D1', JSON.stringify(d.yrs));
      if (res[p]) { res[p]['dk' + sp] = { ok: d.worstYearDD < a.worstYearDD && d.net >= a.net, v: { net: a.net, dd: a.worstYearDD, hard: a.hard, blown: a.blown }, d: { net: d.net, dd: d.worstYearDD, hard: d.hard, blown: d.blown } }; } }
  }
  console.log('\n=== Raasta PASS (pehle se tay: Exness DD kam + net kam nahi AUR 6 saal apna saal-DD kam + net kam nahi) ===');
  let fixedPass = 0, bbPass = 0, bbN = 0;
  for (const [p, r] of Object.entries(res)) { const pass = r.exOK && r.dkown && r.dkown.ok;
    if (p.startsWith('bb#')) { bbN++; if (pass) bbPass++; } else if (pass) fixedPass++;
    console.log(p.padEnd(8), 'Exness', r.exOK ? 'ok' : 'NO', '| 6 saal apna', r.dkown?.ok ? 'ok' : 'NO', '| $0.26', r.dk026?.ok ? 'ok' : 'NO', '| WF1+WF2', r.wfOK ? 'ok' : 'NO', '=>', pass ? 'PASS' : 'FAIL'); }
  const bbOK = bbPass >= 16, total = fixedPass + (bbOK ? 1 : 0);
  console.log(`\nFixed raaste PASS ${fixedPass} / 5, bb ${bbPass} / ${bbN} (>= 16 chahiye: ${bbOK ? 'ok' : 'NO'}) => kul ${total} / 6 → ${total >= 5 ? 'RAASTA-PAKKA' : 'RAASTA-NAAZUK'}`);
} else console.log('usage: node b202.mjs run exness|own|026  /  node b202.mjs sum files...');
