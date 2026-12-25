// BIG PLAYER plan — liquidity sweep entry ki jaanch (25 Dec 2026)
// Level: PDH/PDL (pichhla din, NY 17:00 rollover), PWH/PWL (pichhla hafta), round number
// (oil $1, gold $50), H1 = pichhle 1 ghante ka high/low (SAMU FX PRIME Smart Money agent jaisa).
// Sweep: 5m candle ka bid low level se neeche jaaye aur bid close level ke upar (BUY) — ulta SELL.
// Entry agli 5m candle ke open par (BUY = ask, SELL = bid). SL = sweep wick + 0.1 ATR(5m,14).
// TP = k × R. Time stop 12 ghante. Ek waqt me ek trade. Har level-type har din har side ek baar.
// Control: same ginti ke random samay + random side + same R list (20 seed).
// Koi time-of-day filter nahi (owner rule).
// Chalao: node research/big-player/sweep.mjs [oil|gold] [--selftest]
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.resolve(here, '../..');

export function loadGold(years){
  const B = [];
  for(const y of years){ const f = path.join(root, `data/dukascopy/XAUUSD_M1_${y}.csv.gz`); if(!fs.existsSync(f)) continue;
    const L = zlib.gunzipSync(fs.readFileSync(f)).toString().split('\n');
    for(let i = 1; i < L.length; i++){ const p = L[i].split('\t'); if(p.length < 9) continue;
      B.push({t: +p[0], bo: +p[1], bh: +p[2], bl: +p[3], bc: +p[4], ao: +p[5], ah: +p[6], al: +p[7], ac: +p[8]}) } }
  return B;
}
export function loadOil(){
  const rd = s => zlib.gunzipSync(fs.readFileSync(path.join(root, `research/s6-recovery/data/oil-2025-01-01_2026-12-23-${s}.csv.gz`))).toString().split('\n');
  const b = rd('bid'), a = rd('ask'), am = new Map(), B = [];
  for(let i = 1; i < a.length; i++){ const p = a[i].split(','); if(p.length >= 5) am.set(+p[0], p) }
  for(let i = 1; i < b.length; i++){ const p = b[i].split(','); if(p.length < 5) continue; const q = am.get(+p[0]); if(!q) continue;
    B.push({t: Math.round(+p[0] / 1000), bo: +p[1], bh: +p[2], bl: +p[3], bc: +p[4], ao: +q[1], ah: +q[2], al: +q[3], ac: +q[4]}) }
  return B;
}
// NY offset (DST) — din ke hisaab se cache
const offC = new Map();
function nyOff(t){ const d = Math.floor(t / 86400); if(offC.has(d)) return offC.get(d);
  const s = new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', hour: 'numeric', hour12: false}).format(new Date((d * 86400 + 12 * 3600) * 1000));
  const o = (+s % 24) - 12; offC.set(d, o); return o }
const tday = t => Math.floor((t + nyOff(t) * 3600 + 7 * 3600) / 86400);   // NY 17:00 = naya din
const tweek = d => Math.floor((d + 3) / 7);

export function m5(B, sec = 300){
  const R = []; let cur = null;
  for(const b of B){ const k = b.t - b.t % sec;
    if(!cur || cur.t !== k){ if(cur) R.push(cur); cur = {t: k, bo: b.bo, bh: b.bh, bl: b.bl, bc: b.bc, ao: b.ao, ah: b.ah, al: b.al, ac: b.ac, i0: null, flat: b.bh === b.bl} }
    else { cur.bh = Math.max(cur.bh, b.bh); cur.bl = Math.min(cur.bl, b.bl); cur.bc = b.bc; cur.ah = Math.max(cur.ah, b.ah); cur.al = Math.min(cur.al, b.al); cur.ac = b.ac; if(b.bh !== b.bl) cur.flat = false } }
  if(cur) R.push(cur); return R;
}

// trade chalao M1 par: side +1 BUY / -1 SELL, entry bar index (M1) se
function runTrade(B, i0, side, sl, tpK, maxSec){
  const e = side > 0 ? B[i0].ao : B[i0].bo, R = side > 0 ? e - sl : sl - e;
  if(!(R > 0)) return null;
  const tp = e + side * tpK * R, tEnd = B[i0].t + maxSec;
  for(let i = i0; i < B.length; i++){ const b = B[i];
    if(side > 0){ if(b.bl <= sl) return {r: (sl - e) / R, x: sl, i, e, R, why: 'SL'}; if(b.bh >= tp) return {r: tpK, x: tp, i, e, R, why: 'TP'} }
    else { if(b.ah >= sl) return {r: (e - sl) / R, x: sl, i, e, R, why: 'SL'}; if(b.al <= tp) return {r: tpK, x: tp, i, e, R, why: 'TP'} }
    if(b.t >= tEnd){ const x = side > 0 ? b.bc : b.ac; return {r: side * (x - e) / R, x, i, e, R, why: 'TIME'} } }
  return null;
}

export function signals(B, M, sym, MINR = 0){
  const rnd = sym === 'oil' ? 1 : 50, idx = new Map(); B.forEach((b, i) => idx.set(b.t, i));
  // din / hafte ka high-low
  const DH = new Map(), WH = new Map();
  for(const b of M){ if(b.flat) continue; const d = tday(b.t), w = tweek(d);
    const x = DH.get(d) || {h: -1e9, l: 1e9}; x.h = Math.max(x.h, b.bh); x.l = Math.min(x.l, b.bl); DH.set(d, x);
    const y = WH.get(w) || {h: -1e9, l: 1e9}; y.h = Math.max(y.h, b.bh); y.l = Math.min(y.l, b.bl); WH.set(w, y) }
  const days = [...DH.keys()].sort((a, b) => a - b), prevDay = new Map(); for(let i = 1; i < days.length; i++) prevDay.set(days[i], days[i - 1]);
  const S = []; let atr = 0; const used = new Set();
  for(let j = 13; j < M.length - 1; j++){ const b = M[j], p = M[j - 1]; if(b.flat) continue;
    const tr = Math.max(b.bh - b.bl, Math.abs(b.bh - p.bc), Math.abs(b.bl - p.bc)); atr = atr ? atr + (tr - atr) / 14 : tr;
    if(j < 40) continue;
    const d = tday(b.t), pd = prevDay.get(d), w = tweek(d), pw = WH.get(w - 1);
    const lv = [];
    if(pd != null){ const x = DH.get(pd); lv.push(['PD', x.h, -1], ['PD', x.l, +1]) }
    if(pw) lv.push(['PW', pw.h, -1], ['PW', pw.l, +1]);
    // round: bar ke paas wale
    const r0 = Math.floor(b.bl / rnd) * rnd, r1 = Math.ceil(b.bh / rnd) * rnd;
    for(let r = r0; r <= r1 + 1e-9; r += rnd){ lv.push(['RN', r, -1], ['RN', r, +1]) }
    // H1: pichhle 12 5m bar (is bar se pehle)
    let hh = -1e9, hl = 1e9; for(let k = j - 12; k < j; k++){ hh = Math.max(hh, M[k].bh); hl = Math.min(hl, M[k].bl) }
    lv.push(['H1', hh, -1], ['H1', hl, +1]);
    for(const [typ, L, side] of lv){
      const sw = side > 0 ? (b.bl < L && b.bc > L && p.bc > L) : (b.bh > L && b.bc < L && p.bc < L);
      if(!sw) continue;
      const key = typ === 'H1' ? `${typ}${side}${j}` : `${typ}${side}${d}${typ === 'RN' ? L : ''}`;
      if(typ !== 'H1' && used.has(key)) continue; used.add(key);
      let sl = side > 0 ? b.bl - 0.1 * atr : b.bh + 0.1 * atr;
      // MINR: SL kam se kam MINR × ATR(5m) door (bahut paas SL = sirf spread ka khel)
      if(MINR > 0){ const ref = side > 0 ? b.bc : b.bc; if(side > 0) sl = Math.min(sl, ref - MINR * atr); else sl = Math.max(sl, ref + MINR * atr) }
      const nx = M[j + 1], i0 = idx.get(nx.t); if(i0 == null) continue;
      S.push({t: nx.t, i0, side, sl, typ, d, atr});
    }
  }
  return S;
}

function stats(T){
  const n = T.length; if(!n) return {n: 0};
  let s = 0, w = 0, pk = 0, cum = 0, dd = 0; for(const x of T){ s += x.r; if(x.r > 0) w++; cum += x.r; pk = Math.max(pk, cum); dd = Math.max(dd, pk - cum) }
  return {n, win: +(100 * w / n).toFixed(1), avgR: +(s / n).toFixed(3), totR: +s.toFixed(1), ddR: +dd.toFixed(1)};
}

export function backtest(B, S, tpK, maxSec, usd){
  // ek waqt me ek trade, time ke kram me
  const T = []; let busy = -1; S = [...S].sort((a, b) => a.i0 - b.i0);
  for(const s of S){ if(s.i0 <= busy) continue; const r = runTrade(B, s.i0, s.side, s.sl, tpK, maxSec); if(!r) continue;
    busy = r.i; T.push({...s, ...r, usd: s.side * (r.x - r.e) * usd}) }
  return T;
}

function rng(seed){ let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296 } }
export function control(B, M, T, tpK, maxSec, seeds = 20){
  const live = M.filter(b => !b.flat), idx = new Map(); B.forEach((b, i) => idx.set(b.t, i));
  const out = [];
  for(let sd = 1; sd <= seeds; sd++){ const r = rng(sd * 7919), C = []; let busy = -1;
    const picks = T.map(x => ({k: Math.floor(r() * live.length), dist: Math.abs(x.e - x.sl), side: r() < 0.5 ? 1 : -1})).sort((a, b) => a.k - b.k);
    for(const pk of picks){ const nb = live[pk.k]; const i0 = idx.get(nb.t); if(i0 == null || i0 <= busy) continue;
      const e = pk.side > 0 ? B[i0].ao : B[i0].bo, sl = e - pk.side * pk.dist;
      const t = runTrade(B, i0, pk.side, sl, tpK, maxSec); if(!t) continue; busy = t.i; C.push(t) }
    out.push(stats(C)) }
  const avg = k => +(out.reduce((p, x) => p + x[k], 0) / out.length).toFixed(3);
  const sorted = out.map(x => x.avgR).sort((a, b) => a - b);
  return {n: avg('n'), win: avg('win'), avgR: avg('avgR'), totR: avg('totR'), p95avgR: sorted[Math.floor(0.95 * (sorted.length - 1))], best: sorted[sorted.length - 1]};
}

function selftest(){
  // chhota nakli data: 100.0 par level, neeche sweep, phir upar
  const B = []; let t = 1735776000; // 2 Jan 2025 00:00 UTC
  const push = (p, s = 0.01) => { B.push({t, bo: p, bh: p, bl: p, bc: p, ao: p + s, ah: p + s, al: p + s, ac: p + s}); t += 60 };
  for(let i = 0; i < 60; i++) push(100.5);
  B[B.length - 1].bl = 99.9; // wick neeche
  for(let i = 0; i < 60; i++) push(100.6);
  for(let i = 0; i < 60; i++) push(101.5);
  const r = runTrade(B, 60, 1, 99.85, 1, 43200);
  if(!r || r.why !== 'TP' || Math.abs(r.r - 1) > 1e-9) throw new Error('selftest TP fail ' + JSON.stringify(r));
  const r2 = runTrade(B, 60, -1, 100.9, 1, 43200);
  if(!r2 || r2.why !== 'SL') throw new Error('selftest SL fail');
  if(tday(Date.UTC(2025, 0, 6, 21, 59) / 1000) === tday(Date.UTC(2025, 0, 6, 22, 1) / 1000)) throw new Error('rollover fail (EST 17:00 = 22:00 UTC)');
  if(tday(Date.UTC(2025, 6, 7, 20, 59) / 1000) === tday(Date.UTC(2025, 6, 7, 21, 1) / 1000)) throw new Error('rollover fail (EDT 17:00 = 21:00 UTC)');
  console.log('selftest PASS');
}

if(process.argv[1] && process.argv[1].endsWith('sweep.mjs')){
  if(process.argv.includes('--selftest')){ selftest(); process.exit(0) }
  const sym = process.argv[2] || 'oil';
  const B = sym === 'oil' ? loadOil() : loadGold([2021, 2022, 2023, 2024, 2025, 2026]);
  const usd = sym === 'oil' ? 10 : 1;  // 0.01 lot: oil 10 bbl, gold 1 oz
  // --spread=X : ask = bid + X (Exness jaisa: oil 0.014, gold 0.20; 0 = bina kharch, sirf disha ki jaanch)
  const spA = process.argv.find(a => a.startsWith('--spread=')), minA = process.argv.find(a => a.startsWith('--minr='));
  const MINR = minA ? +minA.split('=')[1] : 0;
  if(spA){ const x = +spA.split('=')[1]; for(const b of B){ b.ao = b.bo + x; b.ah = b.bh + x; b.al = b.bl + x; b.ac = b.bc + x } }
  const tfA = process.argv.find(a => a.startsWith('--tf=')), TF = tfA ? +tfA.split('=')[1] : 5, HOLD = (TF >= 60 ? 48 : 12) * 3600;
  const M = m5(B, TF * 60), S = signals(B, M, sym, MINR), out = {sym, from: new Date(B[0].t * 1000).toISOString(), to: new Date(B[B.length - 1].t * 1000).toISOString(), m1: B.length, signals: S.length, res: {}};
  // ausat spread (sirf chalti bars)
  let sp = 0, ns = 0; for(let i = 0; i < B.length; i += 50){ const b = B[i]; if(b.bh !== b.bl){ sp += b.ac - b.bc; ns++ } } out.avgSpread = +(sp / ns).toFixed(3);
  console.log('avgSpread(data)', out.avgSpread, 'spread mode', spA || 'data', 'minR', MINR);
  const mid = B[Math.floor(B.length / 2)].t;
  for(const tpK of [1, 2]){
    for(const typ of ['ALL', 'PD', 'PW', 'RN', 'H1']){
      const Sx = typ === 'ALL' ? S.filter(s => s.typ !== 'H1') : S.filter(s => s.typ === typ);
      const T = backtest(B, Sx, tpK, HOLD, usd);
      const st = stats(T), h1 = stats(T.filter(x => x.t < mid)), h2 = stats(T.filter(x => x.t >= mid));
      const usdTot = +T.reduce((p, x) => p + x.usd, 0).toFixed(1);
      const byYear = {}; for(const x of T){ const y = new Date(x.t * 1000).getUTCFullYear(); (byYear[y] ||= []).push(x) }
      const yr = Object.fromEntries(Object.entries(byYear).map(([y, a]) => [y, stats(a).avgR]));
      const ctl = control(B, M, T, tpK, HOLD, 20);
      out.res[`${typ}_TP${tpK}R`] = {all: st, half1: h1, half2: h2, usd001: usdTot, year: yr, random: ctl};
      console.log(sym, typ, 'TP' + tpK + 'R', JSON.stringify(st), 'h1', h1.avgR, 'h2', h2.avgR, '$', usdTot, '| random', JSON.stringify(ctl));
    }
  }
  out.spreadMode = spA ? +spA.split('=')[1] : 'data'; out.minR = MINR; out.tf = TF;
  const tag = (spA ? '-sp' + spA.split('=')[1] : '') + (MINR ? '-minr' + MINR : '') + (TF !== 5 ? '-tf' + TF : '');
  fs.writeFileSync(path.join(here, `results-${sym}${tag}.json`), JSON.stringify(out, null, 1));
}
