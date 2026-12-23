// S6 lock ke baad auto nikalna — v11.26 jaisa lock (pehla trade -$2 par ulta 0.01), US OIL 2 saal.
// node research/s6-recovery/lockexit/run.mjs [--selftest]
// Ek khaata, asli kram: ek samay ek hi cycle. Har UTC ghante ki shuruaat (khaata khaali ho to) pehla trade.
import fs from 'fs'; import zlib from 'zlib'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(HERE, '..', 'data');
const K = 10; // 0.01 lot = 10 bbl: 0.10 bhaav = $1

function load() {
  const files = [path.join(DATA, 'oil-2025-01-01_2026-12-22-bid.csv.gz')];
  for (const d of ['2026-12-22', '2026-12-23']) { const f = path.join(DATA, 'daily', d + '-bid.csv.gz'); if (fs.existsSync(f)) files.push(f); }
  const m = new Map();
  for (const f of files) {
    const t = zlib.gunzipSync(fs.readFileSync(f)).toString().split('\n');
    for (let i = 1; i < t.length; i++) { const p = t[i].split(','); if (p.length < 5) continue; m.set(+p[0], [+p[1], +p[2], +p[3], +p[4]]); }
  }
  const ts = [...m.keys()].sort((a, b) => a - b);
  const n = ts.length, T = new Float64Array(n), O = new Float64Array(n), H = new Float64Array(n), L = new Float64Array(n), C = new Float64Array(n);
  ts.forEach((t, i) => { const r = m.get(t); T[i] = t; O[i] = r[0]; H[i] = r[1]; L[i] = r[2]; C[i] = r[3]; });
  return { n, T, O, H, L, C };
}

function indicators(D) {
  // 15m aur 1h bars (bid), har M1 bar ke band hone par aakhri BAND 15m / 1h bar ke hisaab
  const b15 = new Map(), b1h = new Map();
  for (let i = 0; i < D.n; i++) {
    const k = Math.floor(D.T[i] / 900000), h = Math.floor(D.T[i] / 3600000);
    let a = b15.get(k); if (!a) b15.set(k, a = [D.H[i], D.L[i], D.C[i]]); else { a[0] = Math.max(a[0], D.H[i]); a[1] = Math.min(a[1], D.L[i]); a[2] = D.C[i]; }
    let b = b1h.get(h); if (!b) b1h.set(h, b = [D.C[i]]); else b[0] = D.C[i];
  }
  const k15 = [...b15.keys()].sort((a, b) => a - b), k1h = [...b1h.keys()].sort((a, b) => a - b);
  const pos15 = new Map(k15.map((k, j) => [k, j])), pos1h = new Map(k1h.map((k, j) => [k, j]));
  const hi16 = [], lo16 = [], e20 = [], c15 = [], hi96 = [], lo96 = [];
  let e = null;
  for (let j = 0; j < k15.length; j++) {
    const a = b15.get(k15[j]); c15.push(a[2]); e = e === null ? a[2] : e + (a[2] - e) * 2 / 21; e20.push(e);
    let hh = -1e9, ll = 1e9; for (let q = Math.max(0, j - 15); q <= j; q++) { const x = b15.get(k15[q]); hh = Math.max(hh, x[0]); ll = Math.min(ll, x[1]); }
    hi16.push(hh); lo16.push(ll);
    let h9 = -1e9, l9 = 1e9; for (let q = Math.max(0, j - 95); q <= j; q++) { const x = b15.get(k15[q]); h9 = Math.max(h9, x[0]); l9 = Math.min(l9, x[1]); }
    hi96.push(h9); lo96.push(l9);
  }
  const rsi = []; { let ag = 0, al = 0; for (let j = 0; j < c15.length; j++) { if (j === 0) { rsi.push(50); continue; } const d = c15[j] - c15[j - 1], g = Math.max(d, 0), lo = Math.max(-d, 0);
    if (j <= 14) { ag += g / 14; al += lo / 14; } else { ag = (ag * 13 + g) / 14; al = (al * 13 + lo) / 14; } rsi.push(al === 0 ? 100 : 100 - 100 / (1 + ag / al)); } }
  const e50 = []; let f = null; const c1h = [];
  for (let j = 0; j < k1h.length; j++) { const c = b1h.get(k1h[j])[0]; c1h.push(c); f = f === null ? c : f + (c - f) * 2 / 51; e50.push(f); }
  const I = { j15: new Int32Array(D.n), j1h: new Int32Array(D.n) };
  for (let i = 0; i < D.n; i++) {
    const ce = D.T[i] + 60000;
    const k = Math.floor(ce / 900000) - 1, h = Math.floor(ce / 3600000) - 1;
    I.j15[i] = pos15.has(k) ? pos15.get(k) : -1; I.j1h[i] = pos1h.has(h) ? pos1h.get(h) : -1;
  }
  Object.assign(I, { hi16, lo16, e20, c15, e50, c1h, hi96, lo96, rsi, h15: k15.map(k => b15.get(k)[0]), l15: k15.map(k => b15.get(k)[1]) });
  return I;
}

// ---- position helpers (bid bhaav b par) ----
const pl = (p, b, s) => p.d > 0 ? (b - p.e) * K : (p.e - (b + s)) * K;
const open = (d, b, s) => ({ d, e: d > 0 ? b + s : b });
function netAt(ps, real, b, s) { let x = real; for (const p of ps) x += pl(p, b, s); return x; }
function slope(ps) { let x = 0; for (const p of ps) x += p.d * K; return x; }
// net = target ho, wo bid bhaav (linear); slope 0 ho to null
function priceFor(ps, real, s, target) { const sl = slope(ps); if (!sl) return null; const n0 = netAt(ps, real, 0, s); return (target - n0) / sl; }

function trailStop(peak, st, lk, step) { return peak >= st ? lk + Math.floor((peak - st) / step + 1e-9) * step : null; }

function run(D, I, cfg) {
  const s = cfg.spread, startTs = cfg.startTs || 0;
  let real = 0, eqPeak = 0, maxDD = 0;
  let state = 0; // 0 khaali, 1 pehla trade, 2 cycle
  let f = null, peak = 0;           // pehla trade
  let cyc = null;
  const cycles = []; let firstWins = 0, firstN = 0, firstPL = 0;
  const T = D.T, O = D.O, H = D.H, L = D.L, C = D.C;
  let i0 = 0; while (i0 < D.n && T[i0] < startTs) i0++;
  let moving = 0;
  for (let i = i0; i < D.n; i++) {
    const o = O[i], h = H[i], l = L[i], c = C[i], isMove = h > l;
    if (!isMove) continue;   // bazaar band (Dukascopy flat bar) - chhodo
    moving++;
    // ---- pehla trade kholna ----
    if (state === 0) {
      if (T[i] % 3600000 === 0 && isMove) { f = open(cfg.dir, o, s); peak = 0; state = 1; firstN++; }
    }
    if (state === 1) {
      const adv = cfg.dir > 0 ? l : h, fav = cfg.dir > 0 ? h : l;
      const stp = trailStop(peak, 0.35, 0.25, 0.10);
      const pa = pl(f, adv, s);
      if (stp !== null && pa <= stp) {
        let b = cfg.dir > 0 ? f.e + stp / K : f.e - s - stp / K; // bid jahan pl = stp
        if (cfg.dir > 0 ? o < b : o > b) b = o;
        const r = pl(f, b, s); real += r; firstPL += r; firstWins++; state = 0; f = null;
      } else if (pa <= -2) {
        let b = cfg.dir > 0 ? f.e - 0.2 : f.e - s + 0.2;
        if (cfg.dir > 0 ? o < b : o > b) b = o;
        const lk = open(-cfg.dir, b, s);
        cyc = { t0: T[i], firstDir: cfg.dir, ps: [f, lk], real: 0, minNet: 0, third: null, nThird: 0, mv0: moving, pend: 0, unl: null, firstOpenAt: f.e };
        cyc.minNet = netAt(cyc.ps, 0, b, s);
        f = null; state = 2;
        if (cfg.method === 'HOLD') { /* kabhi nahi */ }
        continue;
      } else {
        peak = Math.max(peak, pl(f, fav, s));
      }
    }
    if (state === 2) {
      const done = stepCycle(cyc, cfg, D, I, i, s, moving);
      if (done) {
        real += cyc.result; cycles.push({ t0: cyc.t0, t1: T[i], net: cyc.result, why0: cyc.why, deep: cyc.minNet < -2.2 - 10 * s, minNet: cyc.minNet, nThird: cyc.nThird, why: cyc.why });
        state = 0; cyc = null;
      }
    }
    // equity
    let eq = real;
    if (state === 1) eq += pl(f, c, s);
    if (state === 2) eq += netAt(cyc.ps, cyc.real, c, s);
    if (eq > eqPeak) eqPeak = eq; if (eqPeak - eq > maxDD) maxDD = eqPeak - eq;
  }
  let openNet = 0, openCyc = null;
  if (state === 1) openNet = pl(f, C[D.n - 1], s);
  if (state === 2) { openNet = netAt(cyc.ps, cyc.real, C[D.n - 1], s); openCyc = { t0: cyc.t0, net: openNet, minNet: cyc.minNet, nThird: cyc.nThird, days: (T[D.n - 1] - cyc.t0) / 864e5 }; }
  const plus = cycles.filter(x => x.net > 0).length, minus = cycles.filter(x => x.net <= 0).length;
  const days = cycles.map(x => (x.t1 - x.t0) / 864e5); if (openCyc) days.push(openCyc.days);
  const worst = Math.min(0, ...cycles.map(x => x.net), openCyc ? openCyc.net : 0);
  const deepest = Math.min(0, ...cycles.map(x => x.minNet), openCyc ? openCyc.minNet : 0);
  return {
    total: +(real + openNet).toFixed(2), realized: +real.toFixed(2), firstN, firstWins, firstPL: +firstPL.toFixed(2),
    locks: cycles.length + (openCyc ? 1 : 0), plus, minus, openCyc,
    plusPct: cycles.length ? +(100 * plus / cycles.length).toFixed(1) : 0,
    worst: +worst.toFixed(2), deepest: +deepest.toFixed(2), longestDays: +Math.max(0, ...days).toFixed(1),
    maxDD: +maxDD.toFixed(2), avgThird: cycles.length ? +(cycles.reduce((a, x) => a + x.nThird, 0) / cycles.length).toFixed(1) : 0,
    maxThird: Math.max(0, ...cycles.map(x => x.nThird)),
    worstList: cycles.slice().sort((a,b)=>a.net-b.net).slice(0,3).map(x=>[new Date(x.t0).toISOString().slice(0,16),new Date(x.t1).toISOString().slice(0,16),+x.net.toFixed(2),x.why]),
    avgDays: cycles.length ? +(cycles.reduce((a, x) => a + (x.t1 - x.t0) / 864e5, 0) / cycles.length).toFixed(2) : 0,
    deepOver2: cycles.filter(x => x.deep).length + (openCyc && openCyc.minNet < -2.2 - 10 * s ? 1 : 0),
    lockCycleSum: +(cycles.reduce((a, x) => a + x.net, 0) + (openCyc ? openCyc.net : 0)).toFixed(2),
  };
}

function closeAll(cyc, b, s, why) { cyc.result = netAt(cyc.ps, cyc.real, b, s); cyc.ps = []; cyc.why = why; return true; }

// cycle-level target / cap (bar ke andar, linear net)
function checkTargetCap(cyc, cfg, o, h, l, s) {
  const nH = netAt(cyc.ps, cyc.real, h, s), nL = netAt(cyc.ps, cyc.real, l, s);
  const lo = Math.min(nH, nL), hi = Math.max(nH, nL);
  cyc.minNet = Math.min(cyc.minNet, lo);
  if (cfg.cap > 0 && lo <= -cfg.cap) { let b = priceFor(cyc.ps, cyc.real, s, -cfg.cap); const no = netAt(cyc.ps, cyc.real, o, s); if (b === null || no <= -cfg.cap) b = o; return closeAll(cyc, b, s, 'cap'); }
  if (hi >= cfg.target) { let b = priceFor(cyc.ps, cyc.real, s, cfg.target); const no = netAt(cyc.ps, cyc.real, o, s); if (b === null || no >= cfg.target) b = o; return closeAll(cyc, b, s, 'target'); }
  return false;
}

function stepCycle(cyc, cfg, D, I, i, s, moving) {
  const o = D.O[i], h = D.H[i], l = D.L[i], c = D.C[i], t = D.T[i];
  const m = cfg.method;
  if (m === 'HOLD') { const n = netAt(cyc.ps, cyc.real, c, s); cyc.minNet = Math.min(cyc.minNet, n); return false; }
  if (m === 'WAIT24') { if (moving - cyc.mv0 >= 1440) return closeAll(cyc, c, s, '24h'); return checkTargetCap(cyc, cfg, o, h, l, s); }
  const j = I.j15[i], jh = I.j1h[i];
  if (m === 'REV') {
    // Ankush: lock ke baad bazaar bahut aage gaya, palatne wali jagah par LOCK wala trade profit me band, pehla trade wapas aane do
    if (checkTargetCap(cyc, cfg, o, h, l, s)) return true;
    if (cyc.ps.length === 1 && cyc.unl) {
      const p = cyc.ps[0];
      if (cfg.keptSL) { const adv = p.d > 0 ? l : h; if (pl(p, adv, s) - cyc.unl.pl0 <= -cfg.keptSL) { let b = p.d > 0 ? cyc.unl.b0 - cfg.keptSL / K : cyc.unl.b0 + cfg.keptSL / K; if (p.d > 0 ? o < b : o > b) b = o; return closeAll(cyc, b, s, 'keptSL'); } }
      if (cfg.relock) { const n = netAt(cyc.ps, cyc.real, c, s); if (n <= cyc.unl.n0 - 0.5) { cyc.ps.push(open(-p.d, c, s)); cyc.unl = null; cyc.relockAt = t; } }
      return false;
    }
    if (cyc.ps.length === 2 && j > 1 && (t + 60000) % 900000 === 0 && (!cyc.relockAt || t > cyc.relockAt)) {
      const lk = cyc.ps.find(p => p.d === -cyc.firstDir) || cyc.ps[1];
      const fd = -lk.d; // pehle trade ki disha (jidhar wapsi chahiye)
      const lockPL = pl(lk, c, s);
      // palatne ka sanket: lock trade kam se kam $X profit me + 15m RSI chhor par tha + abhi 15m candle wapsi ki disha me band, pichhli candle ka high/low paar
      const rsiOk = fd > 0 ? Math.min(I.rsi[j - 1], I.rsi[j]) < cfg.rsiLo : Math.max(I.rsi[j - 1], I.rsi[j]) > 100 - cfg.rsiLo;
      const turn = fd > 0 ? I.c15[j] > I.h15[j - 1] : I.c15[j] < I.l15[j - 1];
      if (lockPL >= cfg.lockGain && rsiOk && turn) {
        const k = cyc.ps.indexOf(lk); cyc.real += pl(lk, c, s); cyc.ps.splice(k, 1);
        cyc.unl = { n0: netAt(cyc.ps, cyc.real, c, s), b0: c, pl0: pl(cyc.ps[0], c, s) }; cyc.nThird++;
      }
    }
    return false;
  }
  if (m === 'UNL' || m === 'RELOCK') {
    // pair khula, unlock ka intezaar: M1 close 16x15m high/low ke paar
    if (checkTargetCap(cyc, cfg, o, h, l, s)) return true;
    if (cfg.keptSL && cyc.unl && cyc.ps.length === 1) {
      const p = cyc.ps[0]; const adv = p.d > 0 ? l : h;
      if (pl(p, adv, s) - cyc.unl.pl0 <= -cfg.keptSL) { // kept leg unlock ke baad $X ulta
        let b = p.d > 0 ? cyc.unl.b0 - cfg.keptSL / K : cyc.unl.b0 + cfg.keptSL / K; if (p.d > 0 ? o < b : o > b) b = o; return closeAll(cyc, b, s, 'keptSL'); }
    }
    if (j < 0 || t < cyc.t0 + 60000) return false;
    const twoLegs = cyc.ps.length === 2;
    if (twoLegs && (cyc.relockAt === undefined || t > cyc.relockAt)) {
      let closeDir = 0;
      if (c > I.hi16[j]) closeDir = -1; else if (c < I.lo16[j]) closeDir = 1; // upar toota: SELL band
      if (closeDir) {
        const k = cyc.ps.findIndex(p => p.d === closeDir);
        cyc.real += pl(cyc.ps[k], c, s); cyc.ps.splice(k, 1);
        const n = netAt(cyc.ps, cyc.real, c, s); cyc.unl = { n0: n, b0: c, pl0: pl(cyc.ps[0], c, s) }; cyc.nThird++;
      }
    } else if (m === 'RELOCK' && cyc.ps.length === 1 && cyc.unl) {
      const n = netAt(cyc.ps, cyc.real, c, s);
      if (n <= cyc.unl.n0 - 0.5) { cyc.ps.push(open(-cyc.ps[0].d, c, s)); cyc.relockAt = t; }
    }
    return false;
  }
  if (m === 'ANK') {
    // lock ke dono trade kabhi nahi hatte. Teesra trade sirf trend ki taraf.
    // (1) teesra khula ho to uska SL / trail / cycle target
    const th = cyc.third;
    if (th) {
      const p = th.p, adv = p.d > 0 ? l : h, fav = p.d > 0 ? h : l;
      if (cfg.sl > 0 && pl(p, adv, s) <= -cfg.sl) {
        let b = p.d > 0 ? p.e - cfg.sl / K : p.e - s + cfg.sl / K; if (p.d > 0 ? o < b : o > b) b = o;
        cyc.real += pl(p, b, s); cyc.ps.pop(); cyc.third = null; cyc.fails = (cyc.fails || 0) + 1;
        if (cfg.tries && cyc.fails >= cfg.tries) return closeAll(cyc, b, s, 'tries');
      } else if (!th.big && cfg.tp > 0) {
        if (pl(p, fav, s) >= cfg.tp) { let b = p.d > 0 ? p.e + cfg.tp / K : p.e - s - cfg.tp / K; if (p.d > 0 ? o > b : o < b) b = o; cyc.real += pl(p, b, s); cyc.ps.pop(); cyc.third = null; }
      } else if (!th.big) {
        const stp = trailStop(th.peak, cfg.tStart, cfg.tLock, cfg.tStep);
        if (stp !== null && pl(p, adv, s) <= stp) {
          let b = p.d > 0 ? p.e + stp / K : p.e - s - stp / K; if (p.d > 0 ? o < b : o > b) b = o;
          cyc.real += pl(p, b, s); cyc.ps.pop(); cyc.third = null;
        }
      }
    }
    if (checkTargetCap(cyc, cfg, o, h, l, s)) return true;
    if (cyc.third && !cyc.third.big) cyc.third.peak = Math.max(cyc.third.peak, pl(cyc.third.p, cyc.third.p.d > 0 ? h : l, s));
    // (2) naya teesra: bar ke band hone par faisla, agle bar ke open par khulta -> yahan c par kholte (c + spread)
    if (!cyc.third && j >= 15 && jh >= 4 && t > cyc.t0) {
      const up1h = I.c1h[jh] > I.e50[jh] && I.e50[jh] > I.e50[jh - 3];
      const dn1h = I.c1h[jh] < I.e50[jh] && I.e50[jh] < I.e50[jh - 3];
      let d = 0, big = false;
      if (cfg.mode === 'R5') { const x = c15j => 0; if (c > I.hi96[j] && up1h && I.c15[j] > I.e20[j]) { d = 1; big = true; } else if (c < I.lo96[j] && dn1h && I.c15[j] < I.e20[j]) { d = -1; big = true; } }
      else if (cfg.mode !== 'SMALL') { if (c > I.hi16[j] && up1h) { d = 1; big = true; } else if (c < I.lo16[j] && dn1h) { d = -1; big = true; } }
      if (!d && cfg.mode !== 'BIG' && cfg.mode !== 'R5' && (t + 60000) % 900000 === 0) { d = I.c15[j] > I.e20[j] ? 1 : -1; if (cfg.mode === 'SMALL1H' && !((d > 0 && up1h) || (d < 0 && dn1h))) d = 0; }
      if (d) { const p = open(d, c, s); cyc.ps.push(p); cyc.third = { p, big, peak: 0 }; cyc.nThird++; }
    }
    return false;
  }
  throw new Error('method ' + m);
}

// ---------------- main ----------------
const D = load(); const I = indicators(D);
if (process.argv.includes('--selftest')) {
  // jaanch: locked pair ka net = -2 - 10*spread hamesha
  const s = 0.014, b = 70, f = open(1, b, s), lk = open(-1, f.e - 0.2, s);
  const n1 = netAt([f, lk], 0, 69, s), n2 = netAt([f, lk], 0, 71, s);
  console.log('pair net', n1.toFixed(3), n2.toFixed(3), 'expect', (-2 - 10 * s).toFixed(3));
  if (Math.abs(n1 - n2) > 1e-9 || Math.abs(n1 + 2 + 10 * s) > 1e-9) process.exit(1);
  console.log('bars', D.n, new Date(D.T[0]).toISOString(), new Date(D.T[D.n - 1]).toISOString()); process.exit(0);
}
const W12 = Date.UTC(2026, 8, 28);
const variants = [];
variants.push({ name: 'HOLD (v11.26, koi kuch na kare)', method: 'HOLD' });
variants.push({ name: 'WAIT24 (24h baad lock band)', method: 'WAIT24', target: 1, cap: 0 });
for (const cap of [6, 10, 20]) variants.push({ name: `UNL16 + kept SL $2, cap ${cap}`, method: 'UNL', target: 1, cap, keptSL: 2 });
for (const cap of [6, 10, 20]) variants.push({ name: `UNL16 (kept SL nahi), cap ${cap}`, method: 'UNL', target: 1, cap });
for (const cap of [0, 10, 20]) variants.push({ name: `RELOCK (v11.23), cap ${cap || 'nahi'}`, method: 'RELOCK', target: 1, cap });
for (const mode of ['ANK', 'BIG', 'SMALL']) for (const sl of [1, 2, 0]) for (const cap of [0, 10, 20]) {
  if (sl === 0 && cap === 0 && mode !== 'ANK') continue;
  variants.push({ name: `${mode} third SL ${sl ? '$' + sl : 'nahi'}, cap ${cap || 'nahi'}`, method: 'ANK', mode, sl, cap, target: 1, tStart: 0.35, tLock: 0.25, tStep: 0.10 });
}
for (const sl of [2, 3]) for (const tries of [1, 2]) variants.push({ name: `R5 sabse mazboot, SL $${sl}, ${tries} koshish phir sab band`, method: 'ANK', mode: 'R5', sl, cap: 0, tries, target: 1 });
for (const sl of [2, 3]) for (const cap of [0, 10, 20]) variants.push({ name: `R5 sabse mazboot, SL $${sl}, baar baar, cap ${cap || 'nahi'}`, method: 'ANK', mode: 'R5', sl, cap, target: 1 });
for (const lockGain of [1, 2]) for (const ex of [{ keptSL: 2, cap: 0 }, { relock: true, cap: 10 }, { relock: true, cap: 20 }, { relock: true, cap: 0 }])
  variants.push({ name: `REV palatne par lock hatao (lock +$${lockGain}, RSI<30), ${ex.keptSL ? 'bacha SL $2' : 're-lock'}, cap ${ex.cap || 'nahi'}`, method: 'REV', target: 1, lockGain, rsiLo: 30, ...ex });
for (const mode of ['SMALL', 'SMALL1H']) for (const tp of [0.10, 0.20, 0.25]) for (const target of [0, 1]) for (const sl of [0, 1, 2])
  variants.push({ name: `UNLIMITED chhote ${mode === 'SMALL1H' ? '(1h trend bhi)' : '(15m EMA20)'} TP $${tp.toFixed(2)} spread ke baad, SL ${sl ? '$' + sl : 'nahi'}, cycle ${target ? '+$1' : '$0'}`, method: 'ANK', mode, sl, cap: 0, target, tp });
// chhote trade ka fixed chhota profit roop (trail 0.20 -> 0.10)
for (const cap of [10, 20]) variants.push({ name: `ANK small trail 0.20->0.10, third SL $2, cap ${cap}`, method: 'ANK', mode: 'ANK', sl: 2, cap, target: 1, tStart: 0.20, tLock: 0.10, tStep: 0.10 });
const out = [];
for (const v of variants) for (const spread of [0.014, 0.03]) for (const dir of [1, -1]) {
  const r2 = run(D, I, { ...v, spread, dir });
  const r12 = run(D, I, { ...v, spread, dir, startTs: W12 });
  out.push({ name: v.name, spread, dir: dir > 0 ? 'BUY' : 'SELL', y2: r2, w12: r12 });
  process.stderr.write('.');
}
fs.writeFileSync(path.join(HERE, 'results.json'), JSON.stringify({ bars: D.n, from: new Date(D.T[0]).toISOString(), to: new Date(D.T[D.n - 1]).toISOString(), out }, null, 1));
console.log('\nok', out.length);
