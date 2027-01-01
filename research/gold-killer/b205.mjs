// Lab test 24 (Idea Bank 1 Jan 2027 17:13): B205 "mahine ka reset-farsh" (Elder 6% niyam + Wealth-Lab Limit Monthly Drawdown + Nielsen
// arXiv 1311.2550 periodic-reset Kelly) — v1.13 vs M1 (lot + band) vs M2 (sirf band) vs B165 D1, + count-matched random, B202 raaste par.
// Niyam TEST SE PEHLE tay (IDEAS B205, 31 Dec 17:13; is script ke chalne se pehle commit):
//  Farsh: har UTC mahine ke pehle bar ke OPEN par F = equity x (1 - c), c = 6% (Elder) — ek hi maan, koi optimize nahi.
//  equity <= F (kisi bhi price point par) -> us mahine ke ant tak naya START band; khuli basket ka TP / hard / NET / naye level chalu.
//  M1 'lot': nayi basket ka lot x s, s = clamp((1 - F / equity) / c, 0, 1) (mahine shuru par 1, farsh par 0; min 0.01), basket shuru par lock,
//     L5+ / deep par min(lock, abhi ka s)  +  band.   M2 'band': sirf band (lot same) = Elder ka seedha roop.
//  D1 = B165 'now' (dmax 15%, eps 1.5%, cut 0.7) — sirf tulna.
//  Random control (B104, sirf 5 fixed raaste, seed 2051–2053): M2R = M2 ki har band-khidki jitne din (L = ceil((ant - shuru) / 1 din)) kisi random
//     mahine ke AAKHRI L din par naya START band (same saal / same data ke mahino me se); M1R = wahi random khidki + M1 ke basket-scalar (dmSeq / dmSeq5)
//     shuffle karke random basket ko (B165 random jaisa).
//  Raaste (B202 / test 23 seekh 4): auto, ohlc, olhc, mc, adv + bb 10 seed (2101–2110).
//  Data: Exness 101 din (ALL + WF-1 60% / WF-2 40%), Dukascopy 2021 → 4 Dec 2026 har saal $10k alag, apna spread aur $0.26.
//  Naya column: sabse bura mahina (din-wise MTM `eqDay` se, UTC mahina; 6 saal me sabse bura).
//  Raaste ka PASS (X = M1 ya M2): Exness ALL X max DD < v1.13 AUR net >= v1.13, AUR 6 saal apna: X sabse bura saal-DD < v1.13 AUR net >= v1.13
//     AUR X ka sabse bura mahina v1.13 se kam bura.
//  Random se behtar (fixed raasta): 6 saal apna X net >= random ke 3 seed ka median AUR X saal-DD <= random median.
//  Faisla: 6 raaste (auto / ohlc / olhc / mc / adv / bb; bb = 10 me >= 8) me >= 4 PASS AUR random se behtar >= 3 / 5 fixed raaste
//     -> X ⭐⭐⭐ (Plan 1 ka naya Lab ⭐⭐⭐); warna FAIL. ⭐⭐⭐⭐ ke liye alag se WF (Exness WF-1 + WF-2 dono) + CPCV (B206) — yahan sirf WF jaankari.
// Usage: node b205.mjs run exness|own|026 > part.jsonl   ;   node b205.mjs sum part1.jsonl part2.jsonl ...
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';
import fs from 'node:fs';

const C6 = 0.06;
const VARS = [['v1.13', {}], ['D1', { dm: { dmax: 0.15, eps: 0.015, cut: 0.7, mode: 'now', waitD: 7 } }],
  ['M1', { mr: { c: C6, mode: 'lot' } }], ['M2', { mr: { c: C6, mode: 'band' } }]];
const FIXED = ['auto', 'ohlc', 'olhc', 'mc', 'adv'];
const PATHS = [...FIXED.map(p => [p]), ...Array.from({ length: 10 }, (_, k) => ['bb', 2101 + k])];
const SEEDS = [2051, 2052, 2053];
const tag = (p, s) => s ? `${p}#${s}` : p;
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function shuffled(arr, seed) { const r = rng(seed), p = [...arr]; for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; }
const monKey = t => { const D = new Date(t * 1000); return D.getUTCFullYear() * 12 + D.getUTCMonth(); };
const monEndDay = mk => Math.floor(Date.UTC(Math.floor(mk / 12), (mk % 12) + 1, 1) / 86400000);

function worstMonth(r) {   // din-wise cum MTM P/L -> UTC mahine ka P/L, sabse bura
  const days = [...r.EQD.keys()].sort((a, b) => a - b); let prev = 0, last = null, cur = null, worst = 0;
  for (const d of days) { const mk = monKey(d * 86400); if (cur !== null && mk !== cur) { worst = Math.min(worst, last - prev); prev = last; } cur = mk; last = r.EQD.get(d); }
  if (cur !== null) worst = Math.min(worst, last - prev);
  return Math.round(worst);
}
function randMask(M, from, to, ep, seed) {   // M2 ki band khidkiyon jitne din, random mahine ke aakhri L din
  const r = rng(seed); for (let w = 0; w < 5; w++) r();
  const mks = [...new Set([monKey(M.t[from]), monKey(M.t[to - 1])])]; for (let mk = mks[0]; mk <= mks[mks.length - 1]; mk++) if (!mks.includes(mk)) mks.push(mk);
  const map = new Map(); let days = 0;
  for (const e of ep) { const L = Math.max(1, Math.ceil((e.end - e.t) / 86400)), mk = mks[Math.floor(r() * mks.length)], end = monEndDay(mk);
    for (let d = end - L; d < end; d++) { if (!map.has(d)) days++; map.set(d, { both: true, dir: 0 }); } }
  return { map, days };
}
const row = (r) => { const f = fmt(r); return { net: f.net, maxDD: f.maxDD, maxLv: f.maxLv, hard: f.hard, blown: f.blown, worstBasket: f.worstBasket, baskets: f.baskets,
  wMon: worstMonth(r), trig: r.dmTrig || 0, ep: r.mrEp ? r.mrEp.length : 0, bandDays: r.mrEp ? Math.round(r.mrEp.reduce((x, e) => x + (e.end - e.t) / 86400, 0)) : 0 }; };
const out = o => process.stdout.write(JSON.stringify(o) + '\n');

function runAll(M, from, to, p, s, withRand) {   // ek data-khand, ek raasta: 4 mukhya + (fixed raasta par) 6 random
  const res = {}, raw = {};
  for (const [v, cfg] of VARS) { const r = runShield(M, { ...cfg, path: p, seed: s, eqDay: true }, from, to); raw[v] = r; res[v] = row(r); }
  if (withRand) SEEDS.forEach((sd, i) => {
    const m2 = randMask(M, from, to, raw.M2.mrEp, sd);
    const r2 = runShield(M, { tg: { map: m2.map }, path: p, seed: s, eqDay: true }, from, to); res[`M2R${i + 1}`] = { ...row(r2), bandDays: m2.days };
    const m1 = randMask(M, from, to, raw.M1.mrEp, sd + 100), q = raw.M1, idx = shuffled(q.dmSeq.map((_, j) => j), sd), g = (A, k) => (k < idx.length ? A[idx[k]] : 1);
    const r1 = runShield(M, { tg: { map: m1.map }, lsf: k => g(q.dmSeq, k), lsf5: k => g(q.dmSeq5, k), path: p, seed: s, eqDay: true }, from, to); res[`M1R${i + 1}`] = { ...row(r1), bandDays: m1.days };
  });
  return res;
}

const mode = process.argv[2];
if (mode === 'run') {
  const part = process.argv[3];
  if (part === 'exness') {
    const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
    out({ info: 'exness', n: E.n, from: new Date(E.t[0] * 1000).toISOString(), to: new Date(E.t[E.n - 1] * 1000).toISOString(), wfCut: new Date(E.t[cut] * 1000).toISOString() });
    for (const [p, s] of PATHS) { const fx = !s;
      out({ set: 'exness', path: tag(p, s), ALL: runAll(E, 0, E.n, p, s, fx), W1: runAll(E, 0, cut, p, s, false), W2: runAll(E, cut, E.n, p, s, false) }); }
  } else {
    for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) {
      const K0 = loadDk([y]), K = part === '026' ? { ...K0, s: K0.s.map(() => 0.26) } : K0;
      for (const [p, s] of PATHS) out({ set: part, y, path: tag(p, s), R: runAll(K, 0, K.n, p, s, !s) });
    }
  }
} else if (mode === 'sum') {
  const L = process.argv.slice(3).flatMap(f => fs.readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x)));
  const info = L.find(x => x.info); if (info) console.log('EXNESS', info.n, 'bars', info.from, '->', info.to, '| WF cut', info.wfCut);
  const ex = {}, yr = {};
  for (const x of L) { if (x.set === 'exness') ex[x.path] = x;
    else if (x.set) { const k = x.set + '|' + x.path; const T = (yr[k] = yr[k] || {});
      for (const [v, R] of Object.entries(x.R)) { const A = (T[v] = T[v] || { net: 0, dd: 0, hard: 0, blown: 0, maxLv: 0, wMon: 0, trig: 0, bandDays: 0, yrs: {} });
        A.net += R.net; A.dd = Math.max(A.dd, R.maxDD); A.hard += R.hard; A.blown += R.blown; A.maxLv = Math.max(A.maxLv, R.maxLv); A.wMon = Math.min(A.wMon, R.wMon);
        A.trig += R.trig; A.bandDays += R.bandDays; A.yrs[x.y] = R.net; } } }
  const med = xs => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  const sh = a => `${a.net}/${a.maxDD ?? a.dd} L${a.maxLv} h${a.hard} b${a.blown} wM${a.wMon}`;
  console.log('\n=== Exness 101 din: net / DD / max level / hard / blown / sabse bura mahina (ALL | WF1 | WF2) ===');
  for (const [p, o] of Object.entries(ex)) for (const v of Object.keys(o.ALL))
    console.log(p.padEnd(8), v.padEnd(5), sh(o.ALL[v]), o.W1[v] ? `| WF1 ${o.W1[v].net}/${o.W1[v].maxDD} | WF2 ${o.W2[v].net}/${o.W2[v].maxDD}` : '', `trig ${o.ALL[v].trig} bandDays ${o.ALL[v].bandDays}`);
  for (const sp of ['own', '026']) {
    console.log(`\n=== 6 saal Dukascopy, spread ${sp}: net / sabse bura saal-DD / max level / hard / blown / sabse bura mahina | trig mahine | band din ===`);
    for (const [k, T] of Object.entries(yr)) { if (!k.startsWith(sp + '|')) continue; const p = k.split('|')[1];
      for (const [v, A] of Object.entries(T)) console.log(p.padEnd(8), v.padEnd(5), sh(A), `| trig ${A.trig} band ${A.bandDays}d`, v.length <= 5 && !v.includes('R') ? JSON.stringify(A.yrs) : ''); }
  }
  console.log('\n=== Raasta PASS (pehle se tay) ===');
  const verdict = {};
  for (const X of ['M1', 'M2']) {
    let fixedPass = 0, bbPass = 0, bbN = 0, randOK = 0;
    for (const p of Object.keys(ex)) { const e = ex[p].ALL, o = yr['own|' + p], q = yr['026|' + p];
      const exOK = e[X].maxDD < e['v1.13'].maxDD && e[X].net >= e['v1.13'].net;
      const dkOK = o[X].dd < o['v1.13'].dd && o[X].net >= o['v1.13'].net;
      const mOK = o[X].wMon > o['v1.13'].wMon;
      const wf = ex[p].W1, w2 = ex[p].W2, wfOK = wf[X].net >= wf['v1.13'].net && wf[X].maxDD <= wf['v1.13'].maxDD && w2[X].net >= w2['v1.13'].net && w2[X].maxDD <= w2['v1.13'].maxDD;
      const q26 = q[X].dd < q['v1.13'].dd && q[X].net >= q['v1.13'].net;
      const pass = exOK && dkOK && mOK; let rtxt = '';
      if (!p.startsWith('bb#')) { const R = [1, 2, 3].map(i => o[`${X}R${i}`]); const rn = med(R.map(a => a.net)), rd = med(R.map(a => a.dd));
        const rOK = o[X].net >= rn && o[X].dd <= rd; if (rOK) randOK++; if (pass) fixedPass++; rtxt = `| random med ${rn}/${rd} -> ${rOK ? 'behtar' : 'NAHI'}`; }
      else { bbN++; if (pass) bbPass++; }
      console.log(X, p.padEnd(8), 'Exness', exOK ? 'ok' : 'NO', '| 6s apna', dkOK ? 'ok' : 'NO', '| bura mahina', mOK ? 'ok' : 'NO', '| $0.26', q26 ? 'ok' : 'NO', '| WF', wfOK ? 'ok' : 'NO', '=>', pass ? 'PASS' : 'FAIL', rtxt); }
    const bbOK = bbPass >= 8, total = fixedPass + (bbOK ? 1 : 0), star = total >= 4 && randOK >= 3;
    verdict[X] = star;
    console.log(`${X}: fixed PASS ${fixedPass} / 5, bb ${bbPass} / ${bbN} (>= 8: ${bbOK ? 'ok' : 'NO'}) => raaste ${total} / 6; random se behtar ${randOK} / 5 => ${star ? '⭐⭐⭐' : 'FAIL'}`);
  }
} else console.log('usage: node b205.mjs run exness|own|026  /  node b205.mjs sum files...');
