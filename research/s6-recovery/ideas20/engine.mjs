// S6 recovery — 20 ideas (S6-012…031) backtest engine. Ankush 19 Dec 2026:
// "20 के 20 पॉइंट पे बैक टेस्ट करो, जो अच्छे पॉइंट हैं उन्हें बाजू में रखो" + har test ka ulta-sulta.
// US OIL (Dukascopy LIGHTCMDUSD M1 bid+ask). 0.01 lot = 10 bbl: price 0.10 = $1  ->  $ = move * 10.
// Lock model (same for every idea, paired test):
//   base BUY 0.01 at every UTC hour start (one at a time), TP +$0.50, SL -$3 -> at -$3 a SELL 0.01 opens = LOCK.
//   Locked pair is worth -$3 - spread*10 when finally closed.
// Recovery (default): 0.01 trades one at a time, TP +$1, SL -$3, trail: after +$0.60 stop = peak - $0.50.
//   Cycle OK  = whole cycle (lock + recovery) >= target (+$1) -> close all.
//   Cycle STOP = a recovery trade hits -$3.   TIMEOUT = 24 trading hours.
import fs from 'fs'; import zlib from 'zlib';
export const M = 60e3, K = 10;
export function readCsv(f){
  let txt = fs.readFileSync(f); if(f.endsWith('.gz')) txt = zlib.gunzipSync(txt);
  const out = [];
  for(const ln of txt.toString('utf8').split(/\r?\n/)){ const p = ln.split(','); if(p.length < 5 || isNaN(+p[0])) continue; out.push({t: +p[0], o: +p[1], h: +p[2], l: +p[3], c: +p[4]}) }
  return out.sort((a, b) => a.t - b.t);
}
export function agg(b1, ms){ const out = []; let cur = null;
  for(const b of b1){ const t0 = Math.floor(b.t / ms) * ms;
    if(!cur || cur.t !== t0){ cur = {t: t0, end: t0 + ms, o: b.o, h: b.h, l: b.l, c: b.c}; out.push(cur) } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c } }
  return out }
export function ema(v, n){ const k = 2 / (n + 1); let e = v[0]; return v.map((x, i) => (e = i ? x * k + e * (1 - k) : x)) }
export function rsi(v, n = 14){ const out = new Array(v.length).fill(50); let g = 0, l = 0;
  for(let i = 1; i < v.length; i++){ const d = v[i] - v[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if(i <= n){ g += up; l += dn; if(i === n){ g /= n; l /= n } } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n }
    if(i >= n) out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l) } return out }
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export function rng(seed){ let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }

/* trading clock: Dukascopy oil is closed Fri 21:00 -> Sun 22:00 UTC and daily 21:00-22:00 UTC (flat filler bars) */
export function load(dir, tag){
  const bid = readCsv(`${dir}/oil-${tag}-bid.csv.gz`), askA = readCsv(`${dir}/oil-${tag}-ask.csv.gz`);
  const am = new Map(askA.map(x => [x.t, x]));
  const D = {n: bid.length, t: [], o: [], h: [], l: [], c: [], ah: [], al: [], ac: [], sp: [], mv: [], tm: []};
  let tm = 0;
  for(let i = 0; i < bid.length; i++){ const b = bid[i], a = am.get(b.t), s = a ? Math.max(0, a.c - b.c) : 0.05;
    D.t.push(b.t); D.o.push(b.o); D.h.push(b.h); D.l.push(b.l); D.c.push(b.c);
    D.ah.push(a ? a.h : b.h + s); D.al.push(a ? a.l : b.l + s); D.ac.push(a ? a.c : b.c + s); D.sp.push(s);
    const dt = new Date(b.t), wd = dt.getUTCDay(), hr = dt.getUTCHours();
    const open = !(wd === 6 || (wd === 5 && hr >= 21) || (wd === 0 && hr < 22) || hr === 21);
    const moving = open && !(b.h === b.l && i > 0 && b.c === D.c[i - 1]) && s < 0.2;
    D.mv.push(moving ? 1 : 0); if(open) tm++; D.tm.push(tm) }
  return D;
}

/* indicators per M1 index (decision at CLOSE of bar i) */
export function indicators(D, extra = {}){
  const n = D.n, b1 = D.t.map((t, i) => ({t, o: D.o[i], h: D.h[i], l: D.l[i], c: D.c[i]})).filter((_, i) => D.mv[i]);
  const c5 = agg(b1, 5 * M), c15 = agg(b1, 15 * M), c60 = agg(b1, 60 * M);
  const e5 = ema(c5.map(x => x.c), 20), r5 = rsi(c5.map(x => x.c)), e15 = ema(c15.map(x => x.c), 20);
  const tr5 = c5.map((x, k) => k ? Math.max(x.h - x.l, Math.abs(x.h - c5[k - 1].c), Math.abs(x.l - c5[k - 1].c)) : x.h - x.l);
  const atr5 = tr5.map((_, k) => { const s = tr5.slice(Math.max(1, k - 13), k + 1); return s.reduce((p, x) => p + x, 0) / (s.length || 1) });
  // ATR percentile vs last 1000 closed 5m candles
  const apct = atr5.map((a, k) => { if(k < 200) return 50; const w = atr5.slice(Math.max(0, k - 1000), k); let c = 0; for(const x of w) if(x < a) c++; return 100 * c / w.length });
  const I = {c5, c15, c60, e5, r5, e15, atr5, apct, k5: new Int32Array(n), k15: new Int32Array(n), k60: new Int32Array(n),
    S: new Float32Array(n), conf: new Int16Array(n), agree: new Int8Array(n), b1p: new Float32Array(n), cur5: new Float32Array(n), ready: new Int16Array(n)};
  let k5 = -1, k15 = -1, k60 = -1;
  const mvIdx = []; for(let i = 0; i < n; i++) if(D.mv[i]) mvIdx.push(i);
  let ptr = 0; // index into mvIdx for 1m pressure
  for(let i = 0; i < n; i++){
    const end = D.t[i] + M;
    while(k5 + 1 < c5.length && c5[k5 + 1].end <= end) k5++;
    while(k15 + 1 < c15.length && c15[k15 + 1].end <= end) k15++;
    while(k60 + 1 < c60.length && c60[k60 + 1].end <= end) k60++;
    I.k5[i] = k5; I.k15[i] = k15; I.k60[i] = k60;
    while(ptr < mvIdx.length && mvIdx[ptr] <= i) ptr++;
    if(k5 < 25 || !D.mv[i]) continue;
    // ---- SAMU FX PRIME pressure5 copy (non-gold path) ----
    const A = atr5[k5] || D.c[i] * 0.0005, px = D.c[i];
    const t5 = Math.floor(D.t[i] / (5 * M)) * 5 * M, curOpen = (c5[k5 + 1] && c5[k5 + 1].t === t5) ? c5[k5 + 1].o : c5[k5].c;
    const m = Math.round((end - t5) / M) % 5, mv = px - curOpen;      // minutes elapsed in running 5m candle (0 = just closed)
    const a = cl(Math.tanh(mv / (0.3 * A)), -1, 1) * (m >= 1 ? 1 : 0.5);
    let body = 0, rg = 0; for(let q = Math.max(0, ptr - 10); q < ptr; q++){ const j = mvIdx[q]; body += D.c[j] - D.o[j]; rg += Math.max(D.h[j] - D.l[j], 1e-12) }
    const b = cl(body / rg * 2, -1, 1);
    const l3 = [c5[k5 - 2], c5[k5 - 1], c5[k5]], cc = l3.reduce((p, x, q) => p + Math.sign(x.c - x.o) * (q + 1), 0) / 6;
    const e = e5[k5], e0 = e5[k5 - 3], d = cl(((px - e) / A) * 0.5 + Math.sign(e - e0) * 0.5, -1, 1);
    const S = a * 0.35 + b * 0.30 + cc * 0.15 + d * 0.20;
    I.S[i] = S; I.conf[i] = Math.round(cl(50 + 50 * Math.abs(S), 50, 95)); I.b1p[i] = b; I.cur5[i] = a;
    const sg = [a, b, cc, d].map(Math.sign); I.agree[i] = sg.every(x => x > 0) ? 1 : sg.every(x => x < 0) ? -1 : 0;
    // readiness (🎯)
    const el = m; const tt = el < 1 ? 0.55 + 0.25 * el : el < 2 ? 0.8 + 0.2 * (el - 1) : el <= 3.5 ? 1 : Math.max(0.6, 1 - 0.4 * (el - 3.5) / 1.5);
    const x = Math.sign(S) * mv / A, ss = x < 0 ? 0.8 : x <= 1 ? 1 : x <= 2 ? 1 - 0.15 * (x - 1) : Math.max(0.3, 0.85 - 0.2 * (x - 2));
    I.ready[i] = Math.abs(S) < 0.1 ? 0 : Math.round(100 * tt * ss);
  }
  // extra instruments: last close at or before bar time
  for(const [name, arr] of Object.entries(extra)){ const out = new Float64Array(n); let j = -1;
    for(let i = 0; i < n; i++){ while(j + 1 < arr.length && arr[j + 1].t <= D.t[i]) j++; out[i] = j >= 0 ? arr[j].c : NaN } I[name] = out }
  return I;
}

/* ---- locks: base BUY at UTC hour start (one at a time), TP +0.05 ($0.50) / SL -0.30 (-$3) -> lock.
   After a lock the next base waits 6 trading hours (so locks from one crash are not counted many times).
   Every idea is tested on the SAME locks (paired test). ---- */
export function locks(D){
  const L = []; let i = 0;
  while(i < D.n){
    if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const E = D.ac[i]; let j = i + 1, res = null;
    for(; j < D.n && D.tm[j] - D.tm[i] < 1440; j++){ if(!D.mv[j]) continue;
      if(D.l[j] <= E - 0.30){ res = 'SL'; break } if(D.h[j] >= E + 0.05){ res = 'TP'; break } }
    i = j + 1;
    if(res === 'SL'){ L.push({i0: i - j - 1 + j, j, E, Lp: E - 0.30}); L[L.length - 1].i0 = undefined; while(i < D.n && D.tm[i] - D.tm[j] < 360) i++ }
  }
  return L;
}

/* ---- cycle simulator ----
 opt: entry(i, ctx) -> 0 | {dir, tp?, sl?, trail?:[act,dist]|null}
      target(hoursElapsed) -> $ ; mech(state, i, ctx) -> optional custom per-bar hook (unlock etc); maxRec */
export function cycle(D, lk, opt){
  const pos = [{dir: 1, lot: 1, e: lk.E, lock: 1}, {dir: -1, lot: 1, e: lk.Lp, lock: 1}];
  let real = 0, nrec = 0, i = lk.j + 1, open = null, res = 'TIMEOUT';
  const tm0 = D.tm[lk.j], target = opt.target || (() => 1), ctx = {lk, pos, nrec: 0, last: -1e9, st: {}};
  const mtm = (i) => pos.reduce((p, x) => p + x.dir * ((x.dir > 0 ? D.c[i] : D.ac[i]) - x.e) * K * x.lot, 0);
  const closeAll = (i) => { real += mtm(i); pos.length = 0 };
  for(; i < D.n; i++){
    if(D.tm[i] - tm0 >= 1440){ i--; while(i > 0 && !D.mv[i]) i--; closeAll(i); break }
    if(!D.mv[i]) continue;
    const hrs = (D.tm[i] - tm0) / 60;
    // open recovery trade exits (intrabar)
    if(open){ const x = open, hi = x.dir > 0 ? D.h[i] : D.ah[i], lo = x.dir > 0 ? D.l[i] : D.al[i];
      const adv = x.dir > 0 ? x.e - lo : hi - x.e, fav = x.dir > 0 ? hi - x.e : x.e - lo;
      let px = null;
      if(adv >= x.sl){ px = x.e - x.dir * x.sl; x.why = 'SL' }
      else if(x.stop != null && (x.dir > 0 ? lo <= x.stop : hi >= x.stop)){ px = x.stop; x.why = 'TR' }
      else if(fav >= x.tp){ px = x.e + x.dir * x.tp; x.why = 'TP' }
      if(px == null && x.trail){ x.pk = Math.max(x.pk, fav); if(x.pk >= x.trail[0]) x.stop = x.e + x.dir * (x.pk - x.trail[1]) }
      if(px != null){ const r = x.dir * (px - x.e) * K * x.lot; real += r; pos.splice(pos.indexOf(x), 1); open = null; ctx.last = i; ctx.lastRes = r;
        if(x.why === 'SL' && !opt.noStopOnSL){ closeAll(i); res = 'STOP'; break } } }
    if(opt.mech){ const r = opt.mech(D, i, ctx, {pos, mtm, real: () => real, addReal: v => real += v}); if(r === 'STOP'){ closeAll(i); res = 'STOP'; break } }
    const tot = real + mtm(i);
    if(tot >= target(hrs)){ closeAll(i); res = 'OK'; break }
    if(!open && opt.entry && (!opt.maxRec || nrec < opt.maxRec)){
      const s = opt.entry(i, ctx, hrs);
      if(s){ const dir = s.dir || s; const x = {dir, lot: 1, e: dir > 0 ? D.ac[i] : D.c[i], tp: s.tp ?? 0.10, sl: s.sl ?? 0.30, trail: s.trail === undefined ? null : s.trail, pk: 0, stop: null};
        pos.push(x); open = x; nrec++; ctx.nrec = nrec } }
  }
  if(i >= D.n){ closeAll(D.n - 1) }
  return {res, usd: +real.toFixed(2), hrs: +((D.tm[Math.min(i, D.n - 1)] - tm0) / 60).toFixed(2), nrec, t: D.t[lk.j]};
}

export function summarize(rs){
  const n = rs.length, ok = rs.filter(r => r.res === 'OK'), be = rs.filter(r => r.usd >= -0.01);
  const left = rs.filter(r => r.usd < 0).reduce((p, r) => p + r.usd, 0), net = rs.reduce((p, r) => p + r.usd, 0);
  return {n, ok: ok.length, okPct: n ? +(100 * ok.length / n).toFixed(1) : 0, bePct: n ? +(100 * be.length / n).toFixed(1) : 0,
    stop: rs.filter(r => r.res === 'STOP').length, tout: rs.filter(r => r.res === 'TIMEOUT').length,
    left: +left.toFixed(1), net: +net.toFixed(1), trades: rs.reduce((p, r) => p + r.nrec, 0), hOk: ok.length ? +(ok.reduce((p, r) => p + r.hrs, 0) / ok.length).toFixed(1) : null};
}

/* per-trade edge test over the whole data: one trade at a time, TP/SL, max 24 trading h */
export function tradeTest(D, entry, o = {}){
  const tp0 = o.tp ?? 0.10, sl0 = o.sl ?? 0.30; let open = null; const out = []; const ctx = {last: -1e9, nrec: 0, st: {}};
  for(let i = 0; i < D.n; i++){ if(!D.mv[i]) continue;
    if(open){ const x = open, hi = x.dir > 0 ? D.h[i] : D.ah[i], lo = x.dir > 0 ? D.l[i] : D.al[i];
      const adv = x.dir > 0 ? x.e - lo : hi - x.e, fav = x.dir > 0 ? hi - x.e : x.e - lo; let px = null;
      if(adv >= x.sl) px = x.e - x.dir * x.sl; else if(fav >= x.tp) px = x.e + x.dir * x.tp;
      else if(D.tm[i] - D.tm[x.i] >= 1440) px = x.dir > 0 ? D.c[i] : D.ac[i];
      if(px != null){ out.push({usd: x.dir * (px - x.e) * K, t: D.t[x.i], dir: x.dir, i: x.i}); open = null; ctx.last = i } }
    if(!open){ const s = entry(i, ctx, 0); if(s){ const dir = s.dir || s; open = {dir, i, e: dir > 0 ? D.ac[i] : D.c[i], tp: s.tp ?? tp0, sl: s.sl ?? sl0} } }
  }
  return out;
}
export function tsum(tr){ const n = tr.length, w = tr.filter(x => x.usd > 0).length, s = tr.reduce((p, x) => p + x.usd, 0);
  return {n, win: n ? +(100 * w / n).toFixed(1) : 0, usd: +s.toFixed(1), per: n ? +(s / n).toFixed(3) : 0} }
