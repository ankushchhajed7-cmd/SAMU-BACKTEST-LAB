// Confluence by Niraj + Adaptive Demand & Supply Zones (ADSZ) — BTC + gold 5m (29 Dec 2026).
// Ankush: "नीरज इंडिकेटर प्लस ADZ ... दोनों का कॉम्बिनेशन करके अगर हमने ट्रेड लिया तो कैसे रहेगा"।
// Chalao: node research/adsz-niraj/bt.mjs BTC <btc-m1.csv.gz> research/council-agents/data/btc-m1-recent.csv
//         node research/adsz-niraj/bt.mjs GOLD data/dukascopy/XAUUSD_M1_2024.csv.gz data/dukascopy/XAUUSD_M1_2025.csv.gz data/dukascopy/XAUUSD_M1_2026.csv.gz
//         node research/adsz-niraj/bt.mjs --selftest
// Niraj ka signal, entry, spread, SL/TP = research/confluence-niraj (wahi code import). Trade sirf 2025-01-01 ke baad aur
// jab din + hafte dono ke zone ban chuke (weekly ATR 5 ke liye ~6 hafte); "Niraj akela" bhi usi khidki me gina.
import fs from 'fs';
import { loadM1, toTF, runTrade } from '../confluence-niraj/run.mjs';
import { signals, htfAligned } from '../confluence-niraj/ind.mjs';
import { buildZones } from './zones.mjs';

const CFG = { BTC: { spread: 7, perUsd: 0.01 }, GOLD: { spread: 0.20, perUsd: 1 } };
const START = Date.UTC(2025, 0, 1) / 1000;
const SEEDS = 20;
const SETS = { ALL: ['DS', 'DW', 'WS', 'WW'], STRONG: ['DS', 'WS'], DAILY: ['DS', 'DW'], WEEKLY: ['WS', 'WW'] };

function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const r2 = x => Math.round(x * 100) / 100;

export function summarize(trades, perUsd) {
  const n = trades.length; if (!n) return { n: 0, byYear: {} };
  let win = 0, gp = 0, gl = 0, net = 0; const byYear = {};
  const ev = trades.map(t => ({ x: t.exitT, p: t.pnl * perUsd })).sort((a, b) => a.x - b.x);
  let eq = 0, pk = 0, dd = 0; for (const e of ev) { eq += e.p; if (eq > pk) pk = eq; if (pk - eq > dd) dd = pk - eq; }
  for (const t of trades) {
    const p = t.pnl * perUsd; net += p; if (p > 0) { win++; gp += p; } else gl -= p;
    const y = new Date(t.t * 1000).getUTCFullYear(); const b = byYear[y] || (byYear[y] = { n: 0, w: 0, net: 0 }); b.n++; if (p > 0) b.w++; b.net += p;
  }
  for (const y in byYear) { const b = byYear[y]; byYear[y] = { n: b.n, win: r2(100 * b.w / b.n), net: r2(b.net) }; }
  return { n, win: r2(100 * win / n), net: r2(net), pf: gl ? r2(gp / gl) : null, maxDD: r2(dd), avg: r2(net / n), byYear };
}
function avgS(list) {
  const o = { n: list[0].n, win: r2(list.reduce((s, x) => s + (x.win || 0), 0) / list.length), net: r2(list.reduce((s, x) => s + (x.net || 0), 0) / list.length) };
  o.netWorst = Math.min(...list.map(x => x.net || 0)); o.netBest = Math.max(...list.map(x => x.net || 0));
  o.beat = 0; return o;
}

// SL/TP fill se. ex: {rr} (R = risk) ya {tpUsd, slUsd} ya {tpPx} (seedha bhaav, OPEN target)
function levels(dir, fill, risk, ex, perUsd) {
  if (ex.rr) return { sl: fill - dir * risk, tp: fill + dir * risk * ex.rr };
  if (ex.tpUsd) return { sl: fill - dir * ex.slUsd / perUsd, tp: fill + dir * ex.tpUsd / perUsd };
  return null;
}
const EXITS = { TP1: { rr: 1 }, TP2: { rr: 2 }, TP3: { rr: 3 }, MY: { tpUsd: 0.25, slUsd: 2 } };

// Market trade agli candle ke open se (Niraj jaisa). fill = ask (BUY) / bid (SELL). levels bid-bhaav par (runTrade jaisa:
// BUY ka exit bid, SELL ka exit ask). runTrade ke andar BUY entry = bid+sp.
function marketTrade(m, k0, dir, risk, ex, sp, perUsd) {
  const eb = m.o[k0]; const fill = dir > 0 ? eb + sp : eb;
  const lv = levels(dir, fill, risk, ex, perUsd);
  return runTrade(m, k0, dir, eb, sp, lv.sl, lv.tp);
}

// LIMIT: BUY limit px = ask par; SELL limit px = bid par. k0..k1 tak intezaar. Bhara to SL/TP.
// Bharne wale minute me sirf SL jaancha (saavdhaan), TP agle minute se.
// Order tabhi "zinda" jab bhaav sahi taraf ho (BUY limit ke liye ask > px, SELL limit ke liye bid < px) — bhaav pehle se
// zone ke paar ho to zone ke wapas upar / neeche aane tak intezaar (warna limit turant galat bhaav par bhar jaata).
export function limitTrade(m, k0, k1, dir, px, sp, mkLv) {
  let armed = false;
  for (let k = k0; k <= k1 && k < m.t.length; k++) {
    if (!armed) { armed = dir > 0 ? m.o[k] + sp > px : m.o[k] < px; if (!armed) continue; }
    let fill;
    if (dir > 0) { if (m.l[k] + sp > px) continue; fill = Math.min(px, m.o[k] + sp); }
    else { if (m.h[k] < px) continue; fill = Math.max(px, m.o[k]); }
    const { sl, tp } = mkLv(fill);
    // gap me SL ke bhi paar bhara: turant band (bid/ask par) = sirf spread ka ghata
    if (dir > 0 ? fill - sp <= sl : fill + sp >= sl) return { pnl: -sp, exitT: m.t[k], t: m.t[k], fillK: k, fill, res: -1 };
    if (dir > 0 ? m.l[k] <= sl : m.h[k] + sp >= sl) return { pnl: dir > 0 ? sl - fill : fill - sl, exitT: m.t[k], t: m.t[k], fillK: k, fill, res: -1 };
    if (k + 1 >= m.t.length) return null;
    const r = runTrade(m, k + 1, dir, fill - (dir > 0 ? sp : 0), sp, sl, tp);
    r.t = m.t[k]; r.fillK = k; r.fill = fill; return r;
  }
  return null;
}

function nearZone(zs, layers, dir, lowMin, highMax, close, tol) {
  for (const z of zs) {
    if (z.side !== dir || !layers.includes(z.layer)) continue;
    if (dir > 0 && lowMin <= z.hi + tol && close >= z.lo) return z;
    if (dir < 0 && highMax >= z.lo - tol && close <= z.hi) return z;
  }
  return null;
}

export function backtest(sym, m) {
  const { spread: sp, perUsd } = CFG[sym];
  const B = toTF(m, 300), H4 = toTF(m, 14400);
  const htf = htfAligned(B, H4);
  const Z = buildZones(m, sym);
  // khidki: pehla din jab weekly zone bhi bane aur >= START
  let firstDay = Infinity; for (const [k, v] of Z.byDay) if (v.full && k * 86400 >= START - 86400 && k < firstDay) firstDay = k;
  const T0 = Math.max(START, firstDay * 86400);
  const out = { sym, from: new Date(T0 * 1000).toISOString(), to: new Date(m.t[m.t.length - 1] * 1000).toISOString(), spread: sp };

  // ---------- A: Niraj signal + zone filter ----------
  for (const useHtf of [false, true]) {
    const tag = useHtf ? 'htf4h' : 'off';
    const { sig } = signals(B, { useHtf, htf });
    const base = sig.filter(s => B.t[s.i] >= T0 && s.i + 1 < B.t.length && Z.byDay.get(Z.dayKey(B.t[s.i]))?.full);
    const groups = { NIRAJ: base };
    for (const [sn, layers] of Object.entries(SETS)) for (const tolK of [0, 0.25]) {
      groups[`${sn}${tolK ? '_NEAR' : ''}`] = base.filter(s => {
        const zd = Z.byDay.get(Z.dayKey(B.t[s.i]));
        let lo = Infinity, hi = -Infinity; for (let j = Math.max(0, s.i - 2); j <= s.i; j++) { lo = Math.min(lo, B.l[j]); hi = Math.max(hi, B.h[j]); }
        return !!nearZone(zd.zones, layers, s.dir, lo, hi, B.c[s.i], tolK * zd.sD);
      });
    }
    // ULTA-zone: Niraj BUY par supply zone (galat taraf) — kya zone ka koi asar hai?
    groups.WRONG_SIDE = base.filter(s => {
      const zd = Z.byDay.get(Z.dayKey(B.t[s.i]));
      let lo = Infinity, hi = -Infinity; for (let j = Math.max(0, s.i - 2); j <= s.i; j++) { lo = Math.min(lo, B.l[j]); hi = Math.max(hi, B.h[j]); }
      return !!nearZone(zd.zones, SETS.ALL, -s.dir, lo, hi, B.c[s.i], 0);
    });
    const res = {};
    for (const [g, list] of Object.entries(groups)) {
      res[g] = { signals: list.length };
      for (const [en, ex] of Object.entries(EXITS)) {
        const real = list.map(s => { const k0 = B.first[s.i + 1]; const r = marketTrade(m, k0, s.dir, s.risk, ex, sp, perUsd); r.t = B.t[s.i]; return r; });
        const rnd = [];
        for (let sd = 1; sd <= SEEDS; sd++) {
          const rng = mulberry(sd * 7919);
          rnd.push(summarize(list.map(s => { const d = rng() < 0.5 ? 1 : -1; const k0 = B.first[s.i + 1]; const r = marketTrade(m, k0, d, s.risk, ex, sp, perUsd); r.t = B.t[s.i]; return r; }), perUsd));
        }
        const R = summarize(real, perUsd), A = avgS(rnd); A.beat = rnd.filter(x => (x.net || 0) < R.net).length;
        res[g][en] = { real: R, random: A };
      }
    }
    out['A_' + tag] = res;
  }

  // ---------- D: jaanch — kya zone ki jagah khaas hai? (HTF band) ----------
  // DISCOUNT: BUY sirf din ke open ke neeche, SELL upar (koi zone nahi). FAKE_k: strong zone open ∓ k·σ par (asli k = 1).
  {
    const { sig } = signals(B, { useHtf: false, htf });
    const base = sig.filter(s => B.t[s.i] >= T0 && s.i + 1 < B.t.length && Z.byDay.get(Z.dayKey(B.t[s.i]))?.full);
    const groups = {
      DISCOUNT: base.filter(s => { const zd = Z.byDay.get(Z.dayKey(B.t[s.i])); return s.dir > 0 ? B.c[s.i] < zd.open : B.c[s.i] > zd.open; }),
    };
    for (const k of [0.25, 0.5, 0.75, 1, 1.5, 2]) groups['FAKE_' + k] = base.filter(s => {
      const zd = Z.byDay.get(Z.dayKey(B.t[s.i])); const mid = zd.open - s.dir * k * zd.sD, half = zd.sD / 8;
      let lo = Infinity, hi = -Infinity; for (let j = Math.max(0, s.i - 2); j <= s.i; j++) { lo = Math.min(lo, B.l[j]); hi = Math.max(hi, B.h[j]); }
      return s.dir > 0 ? lo <= mid + half && B.c[s.i] >= mid - half : hi >= mid - half && B.c[s.i] <= mid + half;
    });
    const res = {};
    for (const [g, list] of Object.entries(groups)) {
      res[g] = { signals: list.length };
      for (const en of ['TP1', 'TP2', 'TP3']) {
        const ex = EXITS[en];
        const real = list.map(s => { const r = marketTrade(m, B.first[s.i + 1], s.dir, s.risk, ex, sp, perUsd); r.t = B.t[s.i]; return r; });
        const rnd = [];
        for (let sd = 1; sd <= SEEDS; sd++) { const rng = mulberry(sd * 7919); rnd.push(summarize(list.map(s => { const d = rng() < 0.5 ? 1 : -1; const r = marketTrade(m, B.first[s.i + 1], d, s.risk, ex, sp, perUsd); r.t = B.t[s.i]; return r; }), perUsd)); }
        const R = summarize(real, perUsd), A = avgS(rnd); A.beat = rnd.filter(x => (x.net || 0) < R.net).length;
        res[g][en] = { real: R, random: A };
      }
    }
    out.D_control = res;
  }

  // ---------- B: zone LIMIT, Niraj ke bina (har zone din me pehli baar) ----------
  const resB = {};
  const kStartOfDay = new Map(); for (let k = 0; k < m.t.length; k++) { const d = Z.dayKey(m.t[k]); if (!kStartOfDay.has(d)) kStartOfDay.set(d, k); }
  const dayList = [...kStartOfDay.keys()].sort((a, b) => a - b);
  const EXB = { ...EXITS, OPEN: { open: 1 } };
  for (const [sn, layers] of Object.entries({ DS: ['DS'], DW: ['DW'], WS: ['WS'], WW: ['WW'], ALL: SETS.ALL })) {
    resB[sn] = {};
    for (const [en, ex] of Object.entries(EXB)) {
      const real = [], meta = [];
      for (let di = 0; di < dayList.length; di++) {
        const d = dayList[di]; const zd = Z.byDay.get(d); if (!zd || !zd.full || d * 86400 < T0 - 86400) continue;
        const k0 = kStartOfDay.get(d); const k1 = (di + 1 < dayList.length ? kStartOfDay.get(dayList[di + 1]) : m.t.length) - 1;
        if (m.t[k0] < T0) continue;
        for (const z of zd.zones) {
          if (!layers.includes(z.layer)) continue;
          const dir = z.side; const px = dir > 0 ? z.hi : z.lo;
          const slPx = dir > 0 ? z.lo - zd.sD / 8 : z.hi + zd.sD / 8;
          const openPx = z.open; // apna (din / hafte ka) open = TP 'OPEN'
          const mkLv = fill => {
            const risk = Math.abs(fill - slPx);
            if (ex.open) return { sl: slPx, tp: openPx };
            if (ex.rr) return { sl: slPx, tp: fill + dir * risk * ex.rr };
            return { sl: fill - dir * ex.slUsd / perUsd, tp: fill + dir * ex.tpUsd / perUsd };
          };
          const r = limitTrade(m, k0, k1, dir, px, sp, mkLv);
          if (r) { real.push(r); meta.push({ k: r.fillK, risk: Math.abs(r.fill - slPx), tpd: Math.abs(openPx - r.fill) }); }
        }
      }
      const rnd = [];
      for (let sd = 1; sd <= SEEDS; sd++) {
        const rng = mulberry(sd * 104729);
        rnd.push(summarize(meta.filter(x => x.k + 1 < m.t.length).map(x => {
          const d = rng() < 0.5 ? 1 : -1; const k0 = x.k + 1;
          const exx = ex.open ? { rr: x.tpd / x.risk } : ex;
          const r = marketTrade(m, k0, d, x.risk, exx, sp, perUsd); r.t = m.t[x.k]; return r;
        }), perUsd));
      }
      const R = summarize(real, perUsd), A = avgS(rnd); A.beat = rnd.filter(x => (x.net || 0) < R.net).length;
      resB[sn][en] = { real: R, random: A };
    }
  }
  out.B_zoneLimit = resB;

  // ---------- C: Niraj ki disha + zone par LIMIT (der wali entry ka ilaaj?) ----------
  for (const useHtf of [false, true]) {
    const tag = useHtf ? 'htf4h' : 'off';
    const { sig } = signals(B, { useHtf, htf });
    const base = sig.filter(s => B.t[s.i] >= T0 && s.i + 13 < B.t.length && Z.byDay.get(Z.dayKey(B.t[s.i]))?.full);
    const res = {};
    const variants = {
      ZONE: s => { // sabse paas wala same-side zone edge, abhi ke bhaav se 2R ke andar
        const zd = Z.byDay.get(Z.dayKey(B.t[s.i])); const eb = m.o[B.first[s.i + 1]]; let best = null;
        for (const z of zd.zones) {
          if (z.side !== s.dir) continue;
          const px = s.dir > 0 ? z.hi : z.lo; const ref = s.dir > 0 ? eb + sp : eb;
          const dist = s.dir > 0 ? ref - px : px - ref;
          if (dist <= 0 || dist > 2 * s.risk) continue;
          if (!best || dist < best.dist) best = { px, dist };
        }
        return best && best.px;
      },
      HALF_R: s => { const eb = m.o[B.first[s.i + 1]]; return s.dir > 0 ? eb + sp - 0.5 * s.risk : eb + 0.5 * s.risk; }, // control: bina zone, 0.5R peeche
    };
    for (const [vn, pxOf] of Object.entries(variants)) {
      res[vn] = {};
      for (const [en, ex] of Object.entries(EXITS)) {
        const real = [], meta = [];
        for (const s of base) {
          const px = pxOf(s); if (px == null) continue;
          const k0 = B.first[s.i + 1]; const k1 = B.first[s.i + 13] - 1; // 1 ghanta
          const r = limitTrade(m, k0, k1, s.dir, px, sp, fill => levels(s.dir, fill, s.risk, ex, perUsd));
          if (r) { real.push(r); meta.push({ k: r.fillK, risk: s.risk }); }
        }
        const rnd = [];
        for (let sd = 1; sd <= SEEDS; sd++) {
          const rng = mulberry(sd * 15485863);
          rnd.push(summarize(meta.filter(x => x.k + 1 < m.t.length).map(x => { const d = rng() < 0.5 ? 1 : -1; const r = marketTrade(m, x.k + 1, d, x.risk, ex, sp, perUsd); r.t = m.t[x.k]; return r; }), perUsd));
        }
        const R = summarize(real, perUsd), A = real.length ? avgS(rnd) : { n: 0 }; A.beat = rnd.filter(x => (x.net || 0) < R.net).length;
        res[vn][en] = { real: R, random: A, tried: base.length };
      }
    }
    out['C_' + tag] = res;
  }
  return out;
}

function selftest() {
  let pass = 0, fail = 0; const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL', msg); } };
  const mk = (rows, t0 = 0) => ({ t: Float64Array.from(rows.map((_, i) => t0 + i * 60)), o: Float64Array.from(rows.map(r => r[0])), h: Float64Array.from(rows.map(r => r[1])), l: Float64Array.from(rows.map(r => r[2])), c: Float64Array.from(rows.map(r => r[3])) });
  // BUY limit 99 (ask), sp 1 -> bid low 98 chahiye; SL 95, TP 103 (bid)
  let m = mk([[100, 100.5, 99.5, 100], [99.5, 99.6, 97.9, 98.5], [98.5, 103.5, 98.4, 103]]);
  let r = limitTrade(m, 0, 2, 1, 99, 1, f => ({ sl: 95, tp: f + 4 }));
  ok(r && r.fillK === 1 && r.fill === 99 && r.res === 1 && Math.abs(r.pnl - 4) < 1e-9, 'buy limit fill + tp');
  // gap: open bid 96 -> ask 97 < 99 => fill 97
  m = mk([[100, 100.5, 99.5, 100], [96, 96.5, 95.8, 96.2], [96.2, 102, 96, 101]]);
  r = limitTrade(m, 0, 2, 1, 99, 1, f => ({ sl: 94, tp: f + 4 })); ok(r && r.fill === 97 && r.res === 1, 'buy limit gap better fill');
  // fill minute me SL bhi -> SL
  m = mk([[100, 100.5, 99.5, 100], [99, 99.2, 94, 95]]);
  r = limitTrade(m, 0, 1, 1, 99, 1, f => ({ sl: 95, tp: f + 4 })); ok(r && r.res === -1 && Math.abs(r.pnl + 4) < 1e-9, 'fill minute sl');
  // fill minute me TP nahi gina
  m = mk([[100, 100.5, 99.5, 100], [99, 104, 97.9, 103], [101, 102, 100.5, 101]]);
  r = limitTrade(m, 0, 2, 1, 99, 1, f => ({ sl: 95, tp: f + 4 })); ok(r && r.res === 0 && r.open === 1, 'no tp in fill minute');
  // SELL limit 101 bid; SL ask 104 (bid 103); TP 97
  m = mk([[100, 100.5, 99.5, 100], [100.5, 101.2, 100.4, 101], [101, 101.1, 95.9, 97]]);
  r = limitTrade(m, 0, 2, -1, 101, 1, f => ({ sl: 104, tp: 97 })); ok(r && r.fill === 101 && r.res === 1 && Math.abs(r.pnl - 4) < 1e-9, 'sell limit tp (ask)');
  // na bhara
  m = mk([[100, 100.5, 99.5, 100], [100, 100.4, 99.6, 100]]); ok(limitTrade(m, 0, 1, 1, 99, 1, f => ({ sl: 95, tp: 103 })) === null, 'not filled');
  // zones: 25 din, har din range 10 -> ATR 10, σ 6.9; din 21 open 100 -> DS mid 93.1 width 1.725
  const rows = []; const t0 = 20000 * 86400; // Monday? 20000 % 7 ... sirf daily jaancha
  for (let d = 0; d < 60; d++) for (let k = 0; k < 3; k++) rows.push([100, 105, 95, 100]);
  const mm = { t: Float64Array.from(rows.map((_, i) => t0 + Math.floor(i / 3) * 86400 + (i % 3) * 3600)), o: Float64Array.from(rows.map(r => r[0])), h: Float64Array.from(rows.map(r => r[1])), l: Float64Array.from(rows.map(r => r[2])), c: Float64Array.from(rows.map(r => r[3])) };
  const Z = buildZones(mm, 'BTC'); const zd = Z.byDay.get(20000 + 45);
  const ds = zd.zones.find(z => z.layer === 'DS' && z.side === 1), ss = zd.zones.find(z => z.layer === 'DS' && z.side === -1), dw = zd.zones.find(z => z.layer === 'DW' && z.side === 1);
  ok(Math.abs(zd.sD - 6.9) < 1e-9 && Math.abs(ds.mid - 93.1) < 1e-9 && Math.abs(ds.hi - ds.lo - 6.9 / 4) < 1e-9, 'DS zone');
  ok(Math.abs(ss.mid - 106.9) < 1e-9, 'supply strong');
  ok(Math.abs(dw.mid - (100 - 6.9 / (2 * Math.SQRT2))) < 1e-9 && Math.abs(dw.hi - dw.lo - 6.9 / (4 * 1.618)) < 1e-9, 'DW zone');
  ok(zd.full && zd.sW > 0, 'weekly bana');
  // bhaav pehle se zone ke neeche: turant nahi bharega, upar aakar wapas aaye tab
  m = mk([[98, 98.2, 97.8, 98], [99.5, 100.5, 99.4, 100], [100, 100.2, 97.5, 98], [98, 98.1, 97.9, 98]]);
  r = limitTrade(m, 0, 2, 1, 99, 1, f => ({ sl: 90, tp: 120 })); ok(r && r.fillK === 2, 'armed: pehle upar jaana');
  console.log(`selftest: ${pass} PASS, ${fail} FAIL`); if (fail) process.exit(1);
}

if (process.argv[1] && process.argv[1].endsWith('adsz-niraj/bt.mjs')) {
  const a = process.argv.slice(2);
  if (a[0] === '--selftest') selftest();
  else {
    const sym = a[0]; const m = loadM1(a.slice(1));
    console.error(sym, m.t.length, new Date(m.t[0] * 1000).toISOString(), '->', new Date(m.t[m.t.length - 1] * 1000).toISOString());
    const out = backtest(sym, m);
    fs.writeFileSync(new URL(`./results-${sym}.json`, import.meta.url), JSON.stringify(out, null, 1));
    console.error('done', sym);
  }
}
