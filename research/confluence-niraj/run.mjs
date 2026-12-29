// Confluence by Niraj — BTC + gold 5m backtest (29 Dec 2026, Ankush: "Backtest करो").
// Chalao: node research/confluence-niraj/run.mjs BTC <btc-m1.csv.gz> [btc-recent.csv]
//         node research/confluence-niraj/run.mjs GOLD data/dukascopy/XAUUSD_M1_2025.csv.gz data/dukascopy/XAUUSD_M1_2026.csv.gz
//         node research/confluence-niraj/run.mjs --selftest
// Entry = signal wali 5m candle band hone ke baad AGLI candle ka open (chart wala close[1] nahi).
// BUY ask par (bid + spread), SELL bid par; exit bhi spread ke saath. Ek minute me SL aur TP dono = SL (saavdhaan).
import fs from 'fs';
import zlib from 'zlib';
import { signals, htfAligned } from './ind.mjs';

// Ek minute me SL aur TP dono chhue: 'sl' (saavdhaan, default) ya 'near' (open se jo paas tha wo pehle). AMB=near env se.
let AMB = process.env.AMB || 'sl';
export function setAmb(x) { AMB = x; }
const CFG = {
  BTC: { spread: 7, perUsd: 0.01 },   // 0.01 lot: $1 bhaav = $0.01
  GOLD: { spread: 0.20, perUsd: 1 },  // 0.01 lot = 1 oz: $1 bhaav = $1
};

export function loadM1(files) {
  const T = [], O = [], H = [], L = [], C = [];
  let last = -1;
  for (const f of files) {
    let buf = fs.readFileSync(f); if (f.endsWith('.gz')) buf = zlib.gunzipSync(buf);
    for (const line of buf.toString().split('\n')) {
      if (!/^\d/.test(line)) continue;
      const p = line.split(/[,\t]/); const t = +p[0];
      if (t <= last) continue;
      const o = +p[1], h = +p[2], l = +p[3], c = +p[4];
      if (!(o > 0 && h > 0 && l > 0 && c > 0)) continue;
      // Dukascopy bhari hui sapaat candle (o=h=l=c = pichhla close) chhodo — GRID 30 engine jaisa
      if (h === l && o === c && C.length && c === C[C.length - 1]) continue;
      T.push(t); O.push(o); H.push(h); L.push(l); C.push(c); last = t;
    }
  }
  // Dukascopy nakli 00:00 UTC candle (bazaar band, agli candle 6 ghante+ door) hatao
  let w = 0;
  for (let i = 0; i < T.length; i++) {
    if (i + 1 < T.length && H[i] === L[i] && new Date(T[i] * 1000).getUTCHours() === 0 && T[i + 1] - T[i] > 6 * 3600) continue;
    T[w] = T[i]; O[w] = O[i]; H[w] = H[i]; L[w] = L[i]; C[w] = C[i]; w++;
  }
  for (const a of [T, O, H, L, C]) a.length = w;
  return { t: Float64Array.from(T), o: Float64Array.from(O), h: Float64Array.from(H), l: Float64Array.from(L), c: Float64Array.from(C) };
}

export function toTF(m, sec) {
  const T = [], O = [], H = [], L = [], C = [], first = []; let cur = -1;
  for (let i = 0; i < m.t.length; i++) {
    const b = Math.floor(m.t[i] / sec) * sec;
    if (b !== cur) { cur = b; T.push(b); O.push(m.o[i]); H.push(m.h[i]); L.push(m.l[i]); C.push(m.c[i]); first.push(i); }
    else { const k = T.length - 1; if (m.h[i] > H[k]) H[k] = m.h[i]; if (m.l[i] < L[k]) L[k] = m.l[i]; C[k] = m.c[i]; }
  }
  return { t: Float64Array.from(T), o: Float64Array.from(O), h: Float64Array.from(H), l: Float64Array.from(L), c: Float64Array.from(C), first: Int32Array.from(first) };
}

// Ek trade M1 par chalao. dir 1 BUY / -1 SELL. Levels bid-bhaav par (chart jaise).
// mode 'lvl': sl/tp bhaav diye. Return {pnl (bhaav me), exitT, amb}
export function runTrade(m, k0, dir, entryBid, sp, sl, tp, maxBars = 1e9) {
  const n = m.t.length; let amb = 0;
  const entry = dir > 0 ? entryBid + sp : entryBid;
  for (let k = k0; k < n && k - k0 < maxBars; k++) {
    // BUY: exit bid par. SELL: exit ask (bid+sp) par.
    const ex = dir > 0 ? 0 : sp;
    const o = m.o[k] + ex, h = m.h[k] + ex, lo = m.l[k] + ex;
    if (dir > 0) {
      if (k > k0 && o <= sl) return { pnl: o - entry, exitT: m.t[k], amb, res: -1 };
      if (k > k0 && o >= tp) return { pnl: o - entry, exitT: m.t[k], amb, res: 1 };
      const hitS = lo <= sl, hitT = h >= tp;
      if (hitS && hitT) { amb = 1; if (AMB === 'near' && h - o < o - lo) return { pnl: tp - entry, exitT: m.t[k], amb, res: 1 }; return { pnl: sl - entry, exitT: m.t[k], amb, res: -1 }; }
      if (hitS) return { pnl: sl - entry, exitT: m.t[k], amb, res: -1 };
      if (hitT) return { pnl: tp - entry, exitT: m.t[k], amb, res: 1 };
    } else {
      if (k > k0 && o >= sl) return { pnl: entry - o, exitT: m.t[k], amb, res: -1 };
      if (k > k0 && o <= tp) return { pnl: entry - o, exitT: m.t[k], amb, res: 1 };
      const hitS = h >= sl, hitT = lo <= tp;
      if (hitS && hitT) { amb = 1; if (AMB === 'near' && o - lo < h - o) return { pnl: entry - tp, exitT: m.t[k], amb, res: 1 }; return { pnl: entry - sl, exitT: m.t[k], amb, res: -1 }; }
      if (hitS) return { pnl: entry - sl, exitT: m.t[k], amb, res: -1 };
      if (hitT) return { pnl: entry - tp, exitT: m.t[k], amb, res: 1 };
    }
  }
  const k = Math.min(n - 1, k0 + maxBars - 1);
  const px = dir > 0 ? m.c[k] : m.c[k] + sp;
  return { pnl: dir > 0 ? px - entry : entry - px, exitT: m.t[k], amb, res: 0, open: 1 };
}

function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function summarize(trades, perUsd, days) {
  const n = trades.length; if (!n) return { n: 0 };
  let win = 0, gp = 0, gl = 0, net = 0, amb = 0, open = 0;
  const byYear = {};
  const ev = trades.map(t => ({ x: t.exitT, p: t.pnl * perUsd })).sort((a, b) => a.x - b.x);
  let eq = 0, pk = 0, dd = 0;
  for (const e of ev) { eq += e.p; if (eq > pk) pk = eq; if (pk - eq > dd) dd = pk - eq; }
  for (const t of trades) {
    const p = t.pnl * perUsd; net += p; if (p > 0) { win++; gp += p; } else gl -= p;
    amb += t.amb || 0; open += t.open || 0;
    const y = new Date(t.t * 1000).getUTCFullYear();
    const b = byYear[y] || (byYear[y] = { n: 0, w: 0, net: 0 }); b.n++; if (p > 0) b.w++; b.net += p;
  }
  const r2 = x => Math.round(x * 100) / 100;
  for (const y in byYear) { const b = byYear[y]; byYear[y] = { n: b.n, win: r2(100 * b.w / b.n), net: r2(b.net) }; }
  return { n, win: r2(100 * win / n), net: r2(net), pf: gl ? r2(gp / gl) : null, maxDD: r2(dd), perDay: r2(n / days), avg: r2(net / n), amb, open, byYear };
}

function avgSummaries(list) {
  const keys = ['n', 'win', 'net', 'pf', 'maxDD', 'perDay', 'avg'];
  const o = {}; for (const k of keys) o[k] = Math.round(100 * list.reduce((s, x) => s + (x[k] || 0), 0) / list.length) / 100;
  const ys = {}; for (const x of list) for (const y in x.byYear) { const b = ys[y] || (ys[y] = { win: 0, net: 0, c: 0 }); b.win += x.byYear[y].win; b.net += x.byYear[y].net; b.c++; }
  o.byYear = {}; for (const y in ys) o.byYear[y] = { win: Math.round(100 * ys[y].win / ys[y].c) / 100, net: Math.round(100 * ys[y].net / ys[y].c) / 100 };
  o.netWorst = Math.min(...list.map(x => x.net)); o.netBest = Math.max(...list.map(x => x.net));
  return o;
}

export function backtest(sym, m, { useHtf, seeds = 20 }) {
  const { spread: sp, perUsd } = CFG[sym];
  const B = toTF(m, 300), H4 = toTF(m, 14400);
  const htf = htfAligned(B, H4);
  const { sig, stats } = signals(B, { useHtf, htf });
  const days = (m.t[m.t.length - 1] - m.t[0]) / 86400;
  const usable = sig.filter(s => s.i + 1 < B.t.length);
  const exits = {
    TP1: { rr: 1 }, TP2: { rr: 2 }, TP3: { rr: 3 },
    MY: { tpUsd: 0.25, slUsd: 2 },   // Ankush: +$0.25 net / -$2 (0.01 lot)
  };
  const res = { sym, useHtf, days: Math.round(days), signals: usable.length, buys: usable.filter(s => s.dir > 0).length, stats };
  // TP / SL asli fill bhaav se naape (BUY ask, SELL bid), doori = indicator ka risk (R).
  // Chart par chhape bhaav (close[1] se) alag 'chartLvl' me sirf asli signal ke liye.
  function lvls(dir, entryRef, risk, ex, entryBid) {
    const e = dir > 0 ? entryBid + sp : entryBid;
    if (ex.rr) return dir > 0 ? { sl: e - risk, tp: e + risk * ex.rr } : { sl: e + risk, tp: e - risk * ex.rr };
    const tpd = ex.tpUsd / perUsd, sld = ex.slUsd / perUsd;
    return dir > 0 ? { sl: e - sld, tp: e + tpd } : { sl: e + sld, tp: e - tpd };
  }
  for (const [name, ex] of Object.entries(exits)) {
    const real = [], chart = [], chartLvl = [];
    for (const s of usable) {
      const k0 = B.first[s.i + 1]; const eb = m.o[k0];
      const { sl, tp } = lvls(s.dir, s.entryChart, s.risk, ex, eb);
      const r = runTrade(m, k0, s.dir, eb, sp, sl, tp); r.t = B.t[s.i]; real.push(r);
      if (ex.rr) { // chart jaisa: entry close[1], spread 0, signal candle ke baad se, chhape bhaav
        const csl = s.entryChart - s.dir * s.risk, ctp = s.entryChart + s.dir * s.risk * ex.rr;
        const r3 = runTrade(m, k0, s.dir, eb, sp, csl, ctp); r3.t = B.t[s.i]; chartLvl.push(r3);
        const r2 = runTrade(m, k0, s.dir, s.entryChart, 0, csl, ctp);
        const sl = csl, tp = ctp;
        r2.pnl = s.dir > 0 ? (r2.res > 0 ? tp - s.entryChart : r2.res < 0 ? sl - s.entryChart : r2.pnl) : (r2.res > 0 ? s.entryChart - tp : r2.res < 0 ? s.entryChart - sl : r2.pnl);
        r2.t = B.t[s.i]; chart.push(r2);
      }
    }
    const rnd = [], opp = [];
    for (let sd = 1; sd <= seeds; sd++) {
      const rng = mulberry(sd * 7919); const tr = [];
      for (const s of usable) {
        const d = rng() < 0.5 ? 1 : -1; const risk = s.risk;
        const k0 = B.first[s.i + 1]; const eb = m.o[k0];
        const { sl, tp } = lvls(d, s.entryChart, risk, ex, eb);
        const r = runTrade(m, k0, d, eb, sp, sl, tp); r.t = B.t[s.i]; tr.push(r);
      }
      rnd.push(summarize(tr, perUsd, days));
    }
    for (const s of usable) { // ULTA: signal ki ulti disha
      const d = -s.dir; const risk = s.risk;
      const k0 = B.first[s.i + 1]; const eb = m.o[k0];
      const { sl, tp } = lvls(d, s.entryChart, risk, ex, eb);
      const r = runTrade(m, k0, d, eb, sp, sl, tp); r.t = B.t[s.i]; opp.push(r);
    }
    // breakeven jeet % (MY): sl/(sl+tp)
    res[name] = { real: summarize(real, perUsd, days), random: avgSummaries(rnd), ulta: summarize(opp, perUsd, days) };
    if (chart.length) { res[name].chart = summarize(chart, perUsd, days); res[name].chartLvl = summarize(chartLvl, perUsd, days); }
    if (ex.rr) {
      const rs = real.map((r, j) => r.pnl / usable[j].risk);
      res[name].real.avgR = Math.round(1000 * rs.reduce((a, b) => a + b, 0) / rs.length) / 1000;
      res[name].riskMedianUsd = Math.round(100 * median(usable.map(s => s.risk * perUsd))) / 100;
      res[name].spreadPctOfRisk = Math.round(1000 * median(usable.map(s => sp / s.risk))) / 10;
    }
  }
  return res;
}
function median(a) { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

function selftest() {
  let pass = 0, fail = 0; const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL', msg); } };
  const mk = rows => ({ t: Float64Array.from(rows.map((_, i) => i * 60)), o: Float64Array.from(rows.map(r => r[0])), h: Float64Array.from(rows.map(r => r[1])), l: Float64Array.from(rows.map(r => r[2])), c: Float64Array.from(rows.map(r => r[3])) });
  // BUY: entry bid 100, sp 1 -> ask 101; TP 103 hit at bar 2
  let m = mk([[100, 100.5, 99.8, 100.2], [100.2, 101, 100, 100.8], [100.8, 103.2, 100.5, 103]]);
  let r = runTrade(m, 0, 1, 100, 1, 98, 103); ok(r.res === 1 && Math.abs(r.pnl - 2) < 1e-9, 'buy tp');
  r = runTrade(m, 0, 1, 100, 1, 99.9, 103); ok(r.res === -1 && Math.abs(r.pnl + 1.1) < 1e-9, 'buy sl first bar');
  // SELL: entry 100 bid, exit ask = bid+1; TP 97 needs bid low <= 96
  m = mk([[100, 100.2, 99, 99.5], [99.5, 99.6, 96.5, 97], [97, 97.2, 95.9, 96]]);
  r = runTrade(m, 0, -1, 100, 1, 103, 97); ok(r.res === 1 && Math.abs(r.pnl - 3) < 1e-9 && r.exitT === 120, 'sell tp uses ask');
  // both in same bar -> SL
  m = mk([[100, 105, 95, 100]]); r = runTrade(m, 0, 1, 100, 0, 98, 102); ok(r.res === -1 && r.amb === 1, 'ambiguous = sl');
  // gap through SL at open
  m = mk([[100, 100.1, 99.9, 100], [97, 97.5, 96, 97]]); r = runTrade(m, 0, 1, 100, 0, 98, 105); ok(r.res === -1 && Math.abs(r.pnl + 3) < 1e-9, 'gap sl at open');
  // open at end
  m = mk([[100, 100.1, 99.9, 100], [100, 100.2, 99.8, 100.1]]); r = runTrade(m, 0, 1, 100, 0, 90, 110); ok(r.open === 1 && Math.abs(r.pnl - 0.1) < 1e-9, 'open at end');
  // toTF
  const m5 = mk(Array.from({ length: 10 }, (_, i) => [i, i + 0.5, i - 0.5, i + 0.2]));
  const B = toTF(m5, 300); ok(B.t.length === 2 && B.o[0] === 0 && B.h[0] === 4.5 && B.l[0] === -0.5 && Math.abs(B.c[0] - 4.2) < 1e-9 && B.first[1] === 5, 'toTF');
  console.log(`selftest: ${pass} PASS, ${fail} FAIL`); if (fail) process.exit(1);
}

if (process.argv[1] && process.argv[1].endsWith('run.mjs')) {
  const a = process.argv.slice(2);
  if (a[0] === '--selftest') selftest();
  else {
    const sym = a[0]; const files = a.slice(1);
    const m = loadM1(files);
    console.error(sym, 'M1 bars', m.t.length, new Date(m.t[0] * 1000).toISOString(), '->', new Date(m.t[m.t.length - 1] * 1000).toISOString());
    const out = { amb: AMB, from: new Date(m.t[0] * 1000).toISOString(), to: new Date(m.t[m.t.length - 1] * 1000).toISOString(), spread: CFG[sym].spread, off: backtest(sym, m, { useHtf: false }), htf4h: backtest(sym, m, { useHtf: true }) };
    fs.writeFileSync(new URL(`./results-${sym}${AMB === 'near' ? '-near' : ''}.json`, import.meta.url), JSON.stringify(out, null, 1));
    console.log(JSON.stringify(out));
  }
}
