// $1 CYCLE (BUY + SELL scalp) — M1 backtest (SAMU Backtest Lab research, 10 Dec 2026).
// Owner rules (10 Dec 2026, final after discussion):
//  1) Cycle owner manually start karta hai: BUY 0.01 (example 100). Backtest me: 24 ghante, cycle band -> turant naya cycle
//     (owner: "backtest me aapke hisaab se, 24 hours").
//  2) BUY sirf cycle ke saath band. Akeli BUY: +$1 (101) = cycle TP.
//  3) Entry se $2 neeche (98) tak sirf dekhna. Phir $1 gap par SELL: 97, 96, 95 ... (pehli = entry - 3), lot 0.01.
//     Level par SELL tab khulti hai jab bid us level tak NEECHE aaye aur us level ki SELL khuli na ho.
//  4) SELL close: koi bhi SELLs milkar (akeli / jodi / tikdi / chaukdi ...) kul >= +$1 ho to woh sab saath band.
//     Algorithm: khuli SELLs ko P/L ke hisaab se bade se chhote sort, sabse lamba prefix jiska jod >= $1 -> band
//     (isse atki hui loss wali SELL bhi profit wali ke saath nikal jaati hai).
//  5) Cycle net = band SELL ka kamaaya + BUY floating + khuli SELL floating >= +$1 -> sab band.
//  6) Daily TP $15: din (00:00 IST) ka band cycles ka profit >= $15 -> us din naya cycle nahi, agle din phir shuru.
//     Khula cycle din badalne par bhi chalta rehta hai; uska profit us din me gina jaata hai jis din band hua.
//  Koi SL nahi, koi news/time filter nahi (owner ne nahi bola).
// Data: Dukascopy XAUUSD M1 2021-2026 (bid + ask, lagataar ek run), aur Exness XAUUSDm M1 (10 Aug -> 19 Nov 2026).
// Intrabar path (bid): bullish O->L->H->C, bearish O->H->L->C, $0.05 ke kadam. Kadam ke andar TP cross = exact $1 fill;
// bar-gap (weekend / >3 min / open $0.5+ door) = jump: fill asli price par, beech ke levels me sirf ek SELL.
// Usage: node bt.mjs              (sab variants, results.json)
//        node bt.mjs --selftest
import fs from 'node:fs';
import zlib from 'node:zlib';

export const DEF = {
  first: 3,        // pehla SELL level = entry se $ neeche (100 -> 97)
  gap: 1,          // SELL levels ka gap $
  grpTp: 1,        // SELL group close $ (akeli ya jodi/tikdi)
  group: true,     // false = sirf akeli SELL $1 TP (jodi rule band)
  stuckFirst: false, // true = atki SELL ho to profit wali SELL usko saath leke hi band hogi (variant E)
  mode: 'free',    // 'free' = v0.9.23 (har SELL akeli $1 / jodi) · 'bottomUp' = NEECHE SE UPAR group (Ankush 10 Dec 20:05) · 'none' = SELL sirf cycle ke saath
  revUp: 0,        // bottomUp: 0 = hamesha chalu, 1 = sirf tab jab price neeche (trough) se $1 palta ho
  cycTp: 1,        // cycle net TP $
  dayTp: 15,       // daily TP $ (0 = off)
  lot: 0.01,
  fixSp: 0,        // >0 = fixed spread $ (Exness jaisa 0.26), 0 = data ka spread
  step: 0.05,
};
const IST = 19800;

export function run(M, cfg = {}) {
  const C = { ...DEF, ...cfg };
  const k = C.lot * 100;                       // $ per $1 move (0.01 lot = $1)
  let bal = 0, peak = 0, maxDD = 0, worstFloat = 0;
  let cyc = null, prevB = NaN, curDay = -1, dayPL = 0, paused = false;
  const cycles = [], days = new Map();
  let groupCloses = 0, multiCloses = 0, scalps = 0, maxOpen = 0;
  const dayOf = t => Math.floor((t + IST) / 86400);

  const fMain = (b) => (b - cyc.e) * k;
  const fS = (p, a) => (p.e - a) * k;
  const net = (b, a) => { let x = cyc.real + fMain(b); for (const p of cyc.open) x += fS(p, a); return x; };

  function closeCycle(pl, t) {
    bal += pl; dayPL += pl;
    cycles.push({ t0: cyc.t0, t1: t, pl, n: cyc.nScalp, worst: cyc.worst, maxOpen: cyc.maxOpen });
    const d = dayOf(t); days.set(d, (days.get(d) || 0) + pl);
    cyc = null;
    if (C.dayTp > 0 && dayPL >= C.dayTp - 1e-9) paused = true;
  }

  function tick(b, sp, t, jump) {
    const a = b + sp;
    const d = dayOf(t);
    if (d !== curDay) { curDay = d; dayPL = 0; paused = false; }
    if (!cyc) {
      if (paused) { prevB = b; return; }
      cyc = { e: a, t0: t, real: 0, open: [], busy: new Set(), nScalp: 0, worst: 0, maxOpen: 0, trough: b, prevA: a };
      prevB = b;
    }
    // 3) SELL entries (bid neeche level tak)
    const d0 = cyc.e - prevB, d1 = cyc.e - b;
    if (d1 > d0 && d1 >= C.first - 1e-9) {
      const iTo = Math.floor((d1 - C.first) / C.gap + 1e-9);
      const iFrom = d0 >= C.first - 1e-9 ? Math.floor((d0 - C.first) / C.gap + 1e-9) + 1 : 0;
      for (let i = jump ? iTo : iFrom; i <= iTo; i++) {
        if (cyc.busy.has(i)) continue;
        const lvl = cyc.e - C.first - i * C.gap;
        cyc.open.push({ i, e: jump ? b : lvl }); cyc.busy.add(i); cyc.nScalp++; scalps++;
      }
    }
    // 4) SELL group close
    if (b < cyc.trough) cyc.trough = b;
    if (cyc.open.length && C.mode === 'bottomUp') {
      // NEECHE SE UPAR: sabse neeche (sabse kam entry) wali SELL se shuru, upar wali jodte jao; jod >= $1 hote hi wahan tak sab band.
      const T = C.grpTp * k - 1e-9;
      if (!(C.revUp > 0) || b - cyc.trough >= C.revUp - 1e-9) {
        for (let again = true; again && cyc.open.length;) {
          again = false;
          const srt = [...cyc.open].sort((x, y) => x.e - y.e);
          let s = 0, se = 0;
          for (let j = 0; j < srt.length; j++) {
            s += fS(srt[j], a); se += srt[j].e;
            if (s >= T) {
              const n = j + 1, sPrev = (se - n * cyc.prevA) * k;   // pichhle kadam par yahi group kitna tha
              cyc.real += (jump || sPrev >= T) ? s : C.grpTp * k;  // kadam ke andar cross = exact $1
              const del = new Set(srt.slice(0, n));
              for (const p of del) cyc.busy.delete(p.i);
              cyc.open = cyc.open.filter(p => !del.has(p));
              groupCloses++; if (n > 1) multiCloses++;
              if (C.dbg) console.log('  BU close', b.toFixed(2), [...del].map(p => p.e.toFixed(2)).join(' '), 'sum', s.toFixed(2));
              cyc.trough = b; again = true; break;
            }
          }
        }
      }
    } else if (cyc.open.length && C.mode === 'free') {
      if (C.group) {
        // profit wali sab SELL (v > 0) + atki loss wali (v < 0) sabse badi loss pehle, jab tak jod >= $1 rahe.
        // Breakeven (v ~ 0, abhi khuli) SELL ko nahi chhedte — warna har TP par agli taaza SELL bhi 0 par kat jaati.
        const E = (C.step + 0.005) * k, T = C.grpTp * k - 1e-9;   // breakeven zone = ek kadam (M1 path ka bhram na ho)
        const pos = [], neg = []; let W = 0;
        for (const p of cyc.open) { const v = fS(p, a); if (v > E) { pos.push(p); W += v; } else if (v < -E) neg.push({ p, v }); }
        neg.sort((x, y) => x.v - y.v);
        // stuckFirst (variant E): atki loss wali SELL ho to profit wali akeli band nahi — tab tak chalti hai jab tak
        // sabse gehri atki SELL ke saath jod >= $1 na ho jaaye.
        if (W >= T && !(C.stuckFirst && neg.length && W + neg[0].v < T)) {
          let sum = W; const del = new Set(pos);
          for (const x of neg) if (sum + x.v >= T) { sum += x.v; del.add(x.p); }
          cyc.real += jump ? sum : C.grpTp * k;      // kadam ke andar cross = exact $1
          for (const p of del) cyc.busy.delete(p.i);
          cyc.open = cyc.open.filter(p => !del.has(p));
          groupCloses++; if (del.size > 1) multiCloses++;
          if (C.dbg) console.log("  close", b.toFixed(2), [...del].map(p => p.e.toFixed(2) + ":" + fS(p, a).toFixed(2)).join(" "), "W", W.toFixed(2));
        }
      } else {
        for (let j = cyc.open.length - 1; j >= 0; j--) { const p = cyc.open[j], v = fS(p, a);
          if (v >= C.grpTp * k - 1e-9) { cyc.real += jump ? v : C.grpTp * k; cyc.busy.delete(p.i); cyc.open.splice(j, 1); groupCloses++; } }
      }
    }
    cyc.prevA = a;
    if (cyc.open.length > cyc.maxOpen) { cyc.maxOpen = cyc.open.length; if (cyc.maxOpen > maxOpen) maxOpen = cyc.maxOpen; }
    // 5) cycle net
    const n = net(b, a);
    if (n < cyc.worst) cyc.worst = n;
    if (n < worstFloat) worstFloat = n;
    const eq = bal + n; if (eq > peak) peak = eq; if (peak - eq > maxDD) maxDD = peak - eq;
    prevB = b;
    if (n >= C.cycTp * k - 1e-9) { closeCycle(jump ? n : C.cycTp * k, t); tick(b, sp, t, true); }
  }

  let lastT = 0;
  for (let i = 0; i < M.n; i++) {
    const o = M.o[i], h = M.h[i], l = M.l[i], c = M.c[i], t = M.t[i];
    const sp = C.fixSp > 0 ? C.fixSp : M.s[i];
    const jump = isNaN(prevB) || (t - lastT) > 180 || Math.abs(o - prevB) > 0.5;
    if (jump) tick(o, sp, t, true);
    else { const dd = o - prevB, nSt = Math.max(1, Math.ceil(Math.abs(dd) / C.step)); for (let q = 1; q <= nSt; q++) tick(prevB + dd / nSt, sp, t, false); }
    const pts = c >= o ? [o, l, h, c] : [o, h, l, c];
    for (let s = 1; s < 4; s++) {
      const p0 = pts[s - 1], dd = pts[s] - p0, nSt = Math.ceil(Math.abs(dd) / C.step);
      for (let q = 1; q <= nSt; q++) tick(p0 + dd * q / nSt, sp, t, false);
    }
    lastT = t;
  }
  let open = null;
  if (cyc) { const b = M.c[M.n - 1], a = b + (C.fixSp || M.s[M.n - 1]); open = { since: new Date(cyc.t0 * 1000).toISOString().slice(0, 16), pl: +net(b, a).toFixed(2), sells: cyc.open.length }; }
  return { cycles, days, bal, maxDD, worstFloat, groupCloses, multiCloses, scalps, maxOpen, open, M, C };
}

// ---- summary (per period) ----
export function summary(R, fromT = -Infinity, toT = Infinity) {
  const cs = R.cycles.filter(c => c.t1 >= fromT && c.t1 < toT);
  const pl = cs.reduce((s, c) => s + c.pl, 0);
  const dur = cs.map(c => (c.t1 - c.t0) / 3600).sort((x, y) => x - y);
  const q = p => dur.length ? +dur[Math.min(dur.length - 1, Math.floor(p * dur.length))].toFixed(1) : 0;
  // trading days in period (data days)
  const dset = new Set(); for (let i = 0; i < R.M.n; i++) { const t = R.M.t[i]; if (t >= fromT && t < toT) dset.add(Math.floor((t + IST) / 86400)); }
  let hit = 0, zero = 0; for (const d of dset) { const v = R.days.get(d) || 0; if (v >= R.C.dayTp - 1e-9 && R.C.dayTp > 0) hit++; if (v < 1e-9) zero++; }
  const worst = cs.reduce((m, c) => Math.min(m, c.worst), 0);
  const stuck = cs.filter(c => c.t1 - c.t0 > 86400);
  return {
    days: dset.size, cycles: cs.length, closedPL: +pl.toFixed(0), perDay: +(pl / Math.max(1, dset.size)).toFixed(2),
    dayTpHit: hit, zeroDays: zero, worstCycleFloat: +worst.toFixed(0),
    cycleHrs: { p50: q(0.5), p90: q(0.9), p99: q(0.99), max: q(1) },
    stuck1d: stuck.length, maxSellsOpen: cs.reduce((m, c) => Math.max(m, c.maxOpen), 0),
  };
}

function loadDk(years) {
  const M = { t: [], o: [], h: [], l: [], c: [], s: [], n: 0 };
  for (const y of years) {
    const L = zlib.gunzipSync(fs.readFileSync(new URL(`../../data/dukascopy/XAUUSD_M1_${y}.csv.gz`, import.meta.url))).toString().split('\n');
    for (let i = 1; i < L.length; i++) { const p = L[i].split('\t'); if (p.length < 9) continue; const t = +p[0]; if (M.t.length && t <= M.t[M.t.length - 1]) continue;
      M.t.push(t); M.o.push(+p[1]); M.h.push(+p[2]); M.l.push(+p[3]); M.c.push(+p[4]); M.s.push(Math.max(0.01, +p[8] - +p[4])); }
  }
  M.n = M.t.length; return M;
}
function loadExness() {
  const L = zlib.gunzipSync(fs.readFileSync(new URL('../gold-killer/data/XAUUSDm_M1.csv.gz', import.meta.url))).toString().split(/\r?\n/);
  const M = { t: [], o: [], h: [], l: [], c: [], s: [], n: 0 };
  for (let i = 1; i < L.length; i++) { const k = L[i].split('\t'); if (k.length < 6) continue;
    const d = k[0].split('.').map(Number), tm = k[1].split(':').map(Number);
    M.t.push(Date.UTC(d[0], d[1] - 1, d[2], tm[0], tm[1]) / 1000); M.o.push(+k[2]); M.h.push(+k[3]); M.l.push(+k[4]); M.c.push(+k[5]); M.s.push((+(k[8] || 0)) * 0.001); }
  M.n = M.t.length; return M;
}

export const VARIANTS = [
  ['A OWNER (jodi rule + $15 daily)', {}],
  ['A spread $0.26 (Exness)', { fixSp: 0.26 }],
  ['B jodi rule OFF', { group: false }],
  ['C daily TP OFF', { dayTp: 0 }],
  ['D pehli SELL 98 par', { first: 2 }],
  ['E atki SELL pehle (jodi zaroori)', { stuckFirst: true }],
];

function bars(arr) { const M = { t: [], o: [], h: [], l: [], c: [], s: [], n: 0 }; let t = 1767600000;
  for (const [o, h, l, c] of arr) { M.t.push(t); M.o.push(o); M.h.push(h); M.l.push(l); M.c.push(c); M.s.push(0.0001); t += 60; } M.n = arr.length; return M; }

if (import.meta.url === 'file://' + process.argv[1]) {
  if (process.argv[2] === '--selftest') {
    let ok = true; const chk = (nm, c) => { console.log(c ? 'OK  ' : 'FAIL', nm); ok = ok && c; };
    // 1) seedha upar: har $1 = ek cycle, $15 ke baad din band
    const up = []; for (let i = 0; i < 60; i++) up.push([100 + i * 0.5, 100.5 + i * 0.5, 100 + i * 0.5, 100.5 + i * 0.5]);
    const r1 = run(bars(up)); chk('upar: 15 cycle, $15 ke baad ruk', r1.cycles.length === 15 && Math.abs(r1.bal - 15) < 0.01);
    const r1b = run(bars(up), { dayTp: 0 }); chk('daily off: ~29 cycle', r1b.cycles.length >= 28);
    // 2) jodi: SELL 95 khuli (94.5), price 97.6 (SELL 95 -2.6 atki), jump gap se 95.3 par khule (97 level ki SELL jump par 95.3... ) ->
    //    seedha check: SELL 97 aur SELL 96 dono profit me (0.6 + 1.6 jump) + SELL 95 (-0.3) => jodi/tikdi ek saath
    const V2 = [[100, 100, 100, 100], [100, 100, 94.5, 94.5], [94.5, 97.6, 94.5, 97.6], [97.6, 97.6, 96.7, 96.7], [96.7, 96.7, 96.05, 96.05]];
    const r2 = run(bars(V2), { dayTp: 0, step: 0.5 });
    const r2c = run(bars(V2), { dayTp: 0 });
    console.log('    jodi test', r2.multiCloses, r2.open, '| fine step', r2c.multiCloses, r2c.open);
    chk('taaza breakeven SELL nahi katti (chain chalti rahe)', (() => { const down = []; for (let i = 0; i < 20; i++) down.push([100 - i * 0.5, 100 - i * 0.5, 99.5 - i * 0.5, 99.5 - i * 0.5]);
      const r = run(bars([[100, 100, 100, 100], ...down]), { dayTp: 0 }); return r.multiCloses === 0 && r.groupCloses >= 5; })());
    const r2b = run(bars(V2), { dayTp: 0, group: false });
    chk('jodi OFF bhi chale', r2b.groupCloses >= 2);
    // 3) neeche fir upar: 100 -> 95 -> 101.5: scalps 97,96 (+2), SELL 95 khuli? (95 par khuli, 94 TP nahi) -> net at 101: buy +1, sell95 -6, real +2 => -3 ... cycle tab tak band nahi
    const r3 = run(bars([[100, 100, 100, 100], [100, 100, 95, 95], [95, 101.5, 95, 101.5]]), { dayTp: 0 });
    chk('ulta move: cycle khula, net minus', r3.cycles.length === 0 && r3.open.pl < 0);
    // 4) cycle net: 100 -> 94.5 (real +2, SELL 95 +0.5) -> 98.6 => buy -1.4 + 2 + sell95 -3.6 = -3 (band nahi); 94.5 -> 99.6: sell95 -4.6 ... jodi ke baad real badhta hai
    const r4 = run(bars([[100, 100, 100, 100], [100, 100, 96, 96], [96, 99.1, 96, 99.1]]), { dayTp: 0 });
    chk('97 SELL TP +1, phir 99.1 par net = -0.9+1 = +0.1 (band nahi), 99.9 par band', r4.cycles.length === 0);
    const r5 = run(bars([[100, 100, 100, 100], [100, 100, 96, 96], [96, 100.05, 96, 100.05]]), { dayTp: 0 });
    chk('97 TP ke saath 96 SELL khuli; 100 par net = 1 + 0 - 4 = -3 => band nahi', r5.cycles.length === 0 && r5.open.sells === 1);
    const r6 = run(bars([[100, 100, 100, 100], [100, 100, 97.5, 97.5], [97.5, 101.05, 97.5, 101.05]]), { dayTp: 0 });
    chk('98 tak koi SELL nahi, 101 par cycle +1', r6.cycles.length === 1 && Math.abs(r6.cycles[0].pl - 1) < 1e-6 && r6.cycles[0].n === 0);
    // E: SELL 95 atki (-2.6 at 97.6); neeche aate SELL 97 (97 se) profit chalti rahe jab tak SELL 95 ke saath >= 1
    const VE = [[100, 100, 100, 100], [100, 100, 94.5, 94.5], [94.5, 97.6, 94.5, 97.6], [97.6, 97.9, 95.0, 95.0]];
    const rE = run(bars(VE), { dayTp: 0, stuckFirst: true }), rA = run(bars(VE), { dayTp: 0 });
    console.log('    E', rE.multiCloses, rE.open, '| A', rA.multiCloses, rA.open);
    chk('E: jodi hui (97 + 95 saath)', rE.multiCloses >= 1);
    // 5) NEECHE SE UPAR (F1): 100 -> 90.8 (SELL 97..91 sab khuli, koi akeli band nahi) -> 92: 91 (-1) + 92 (0) + 93 (+1) + 94 (+2) => jod >= 1
    const BU = [[100, 100, 100, 100], [100, 100, 90.8, 90.8], [90.8, 92.2, 90.8, 92.2]];
    const rb = run(bars(BU), { dayTp: 0, mode: 'bottomUp', revUp: 1 });
    console.log('    F1', rb.groupCloses, rb.multiCloses, rb.cycles.length, rb.open);
    chk('F1: SELL girte waqt jama -> cycle net +1 girte-girte hi (palat se pehle) band', rb.cycles.length >= 1 && rb.cycles[0].pl === 1);
    const rbn = run(bars([[100, 100, 100, 100], [100, 100, 90.8, 90.8]]), { dayTp: 0, mode: 'bottomUp', revUp: 1 });
    chk('F1: 90.8 tak 7 SELL khuli ya cycle +1 se band', (rbn.open && rbn.open.sells === 7) || rbn.cycles.length >= 1);
    const rn = run(bars(BU), { dayTp: 0, mode: 'none' });
    chk('F3: SELL alag se band nahi', rn.groupCloses === 0);
    console.log(ok ? 'SELFTEST OK' : 'SELFTEST FAIL'); process.exit(ok ? 0 : 1);
  }
  if (process.argv[2] === '--fresh' || process.argv[2] === '--bu') { /* neeche */ } else {
  const t0 = Date.now();
  const DK = loadDk([2021, 2022, 2023, 2024, 2025, 2026]);
  const EX = loadExness();
  const yrs = [2021, 2022, 2023, 2024, 2025, 2026].map(y => [String(y), Date.UTC(y, 0, 1) / 1000, Date.UTC(y + 1, 0, 1) / 1000]);
  const out = { meta: { dk: { from: new Date(DK.t[0] * 1000).toISOString().slice(0, 10), to: new Date(DK.t[DK.n - 1] * 1000).toISOString().slice(0, 10), bars: DK.n },
    ex: { from: new Date(EX.t[0] * 1000).toISOString().slice(0, 10), to: new Date(EX.t[EX.n - 1] * 1000).toISOString().slice(0, 10), bars: EX.n } }, dk: {}, ex: {} };
  for (const [nm, v] of VARIANTS) {
    const R = run(DK, v);
    const o = { all: summary(R), maxDD: +R.maxDD.toFixed(0), worstFloat: +R.worstFloat.toFixed(0), groupCloses: R.groupCloses, multiCloses: R.multiCloses, open: R.open, years: {} };
    for (const [y, a, b] of yrs) o.years[y] = summary(R, a, b);
    // sabse lambe 5 atke cycle
    o.longest = R.cycles.map(c => ({ start: new Date(c.t0 * 1000).toISOString().slice(0, 16), days: +((c.t1 - c.t0) / 86400).toFixed(1), worst: +c.worst.toFixed(0), sells: c.maxOpen }))
      .sort((x, y) => y.days - x.days).slice(0, 5);
    out.dk[nm] = o;
    console.log('DK ', nm.padEnd(32), JSON.stringify({ ...o.all, maxDD: o.maxDD, multi: o.multiCloses, open: o.open }));
    for (const y in o.years) console.log('    ', y, JSON.stringify(o.years[y]));
    console.log('     longest', JSON.stringify(o.longest));
    const E = run(EX, v);
    out.ex[nm] = { all: summary(E), maxDD: +E.maxDD.toFixed(0), worstFloat: +E.worstFloat.toFixed(0), multiCloses: E.multiCloses, open: E.open };
    console.log('EX ', nm.padEnd(32), JSON.stringify(out.ex[nm]));
  }
  fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(out, null, 1));
  console.log('time', ((Date.now() - t0) / 1000).toFixed(0), 's');
  }
}

// --bu: NEECHE SE UPAR close (Ankush 10 Dec 20:05) — F1 / F2 / F3 vs v0.9.23 owner, Exness + Dukascopy (lagataar + har saal naya)
export const BU_VARIANTS = [
  ['A v0.9.23 (akeli $1)', {}],
  ['F1 palat $1 -> neeche se upar', { mode: 'bottomUp', revUp: 1 }],
  ['F2 neeche se upar hamesha', { mode: 'bottomUp', revUp: 0 }],
  ['F3 SELL sirf cycle ke saath', { mode: 'none' }],
];
if (import.meta.url === 'file://' + process.argv[1] && process.argv[2] === '--bu') {
  const out = { exness: {}, dk: {}, fresh: {} };
  const brief = (R) => { const s = summary(R); return { cycles: s.cycles, closedPL: s.closedPL, perDay: s.perDay, dayTpHit: s.dayTpHit, days: s.days, maxDD: +R.maxDD.toFixed(0),
    worstFloat: +R.worstFloat.toFixed(0), stuck1d: s.stuck1d, maxCycleDays: +(s.cycleHrs.max / 24).toFixed(1), maxSells: s.maxSellsOpen, multi: R.multiCloses, endOpen: R.open }; };
  const EX = loadExness();
  for (const [nm, v] of BU_VARIANTS) { const r = brief(run(EX, v)); out.exness[nm] = r; console.log('EX ', nm.padEnd(32), JSON.stringify(r)); }
  for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) { const M = loadDk([y]);
    for (const [nm, v] of BU_VARIANTS) { const r = brief(run(M, v)); (out.fresh[y] ||= {})[nm] = r; console.log(y, nm.padEnd(32), JSON.stringify(r)); } }
  const DK = loadDk([2021, 2022, 2023, 2024, 2025, 2026]);
  for (const [nm, v] of BU_VARIANTS) { const R = run(DK, v); const r = brief(R);
    r.longest = R.cycles.map(c => ({ start: new Date(c.t0 * 1000).toISOString().slice(0, 10), days: +((c.t1 - c.t0) / 86400).toFixed(1), worst: +c.worst.toFixed(0) })).sort((x, z) => z.days - x.days).slice(0, 3);
    out.dk[nm] = r; console.log('DK6', nm.padEnd(32), JSON.stringify(r)); }
  fs.writeFileSync(new URL('./bu-results.json', import.meta.url), JSON.stringify(out, null, 1));
}

// --fresh: har saal (aur Exness wali khidki) NAYE sire se — kyunki owner cycle manually lagata hai, saal ke shuru me koi atka cycle nahi.
if (import.meta.url === 'file://' + process.argv[1] && process.argv[2] === '--fresh') {
  const out = {};
  const slice = (M, a, b) => { const i0 = M.t.findIndex(t => t >= a); let i1 = M.t.findIndex(t => t >= b); if (i1 < 0) i1 = M.n;
    return { t: M.t.slice(i0, i1), o: M.o.slice(i0, i1), h: M.h.slice(i0, i1), l: M.l.slice(i0, i1), c: M.c.slice(i0, i1), s: M.s.slice(i0, i1), n: i1 - i0 }; };
  const V = [['A OWNER', {}], ['A spread $0.26', { fixSp: 0.26 }]];
  for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) {
    const M = loadDk([y]);
    for (const [nm, v] of V) { const R = run(M, v); const s = summary(R);
      const r = { ...s, maxDD: +R.maxDD.toFixed(0), endOpen: R.open, longest: R.cycles.map(c => ({ start: new Date(c.t0 * 1000).toISOString().slice(0, 10), days: +((c.t1 - c.t0) / 86400).toFixed(1), worst: +c.worst.toFixed(0) })).sort((x, z) => z.days - x.days)[0] };
      (out[y] ||= {})[nm] = r; console.log(y, nm.padEnd(16), JSON.stringify(r)); }
    if (y === 2026) { const W = slice(M, Date.UTC(2026, 7, 10, 20, 26) / 1000, Date.UTC(2026, 10, 19, 14, 25) / 1000);
      for (const [nm, v] of V) { const R = run(W, v); const r = { ...summary(R), maxDD: +R.maxDD.toFixed(0), endOpen: R.open }; (out['dk-exness-window'] ||= {})[nm] = r; console.log('DK Aug-Nov 2026', nm.padEnd(16), JSON.stringify(r)); } }
  }
  fs.writeFileSync(new URL('./fresh-results.json', import.meta.url), JSON.stringify(out, null, 1));
}
