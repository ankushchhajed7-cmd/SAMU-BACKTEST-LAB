// EMA DEMO — asli bhaav (Dukascopy M1 bid) par paper khaata. VPS nahi, MT5 nahi, asli order nahi.
// Har baar START se poora hisaab dobara (wahi data = wahi nateeja), isliye GitHub ka run late ho to bhi entry / SL / TP ka samay aur bhaav sahi.
// Signal: candle BAND hone par. Entry: agli candle ke pehle M1 ke open par. SL / TP / trailing: M1 par, ek M1 me dono = SL, gap par open bhaav.
import { resample, atr, MA, signals, htfSide, plain, rollovers, MIN, HOUR, DAY } from './lib.mjs';

const r2 = x => Math.round(x * 100) / 100, F64 = a => Float64Array.from(a);
// Bazaar band hone par Dukascopy 00:00 UTC par 1 sapaat candle deta hai → hatao (aakhri candle ho tab bhi, warna Ravivaar ko galat entry).
export function clean(rows) { // rows: [t(ms), o, h, l, c] badhte kram me
  const R = []; let prev = NaN;
  for (const x of rows) { const [, o, h, l, c] = x; if (h === l && o === c && c === prev) { if (!(new Date(x[0]).getUTCHours() === 0 && new Date(x[0]).getUTCMinutes() === 0)) continue; } R.push(x); prev = c; }
  const out = []; for (let i = 0; i < R.length; i++) { const [t, , h, l] = R[i], d = new Date(t), mid = d.getUTCHours() === 0 && d.getUTCMinutes() === 0;
    if (h === l && mid && ((i + 1 < R.length && R[i + 1][0] - t > 6 * HOUR) || (i > 0 && t - R[i - 1][0] > HOUR && i + 1 >= R.length))) continue; out.push(R[i]); }
  return { n: out.length, t: F64(out.map(x => x[0])), o: F64(out.map(x => x[1])), h: F64(out.map(x => x[2])), l: F64(out.map(x => x[3])), c: F64(out.map(x => x[4])) };
}
// seed (30m) + M1 → signal ke liye ek hi series; M1 wala hissa SL / TP ke liye
export function joinBars(seed, M) { const k = M.n ? M.t[0] : Infinity; let n = seed.n; while (n > 0 && seed.t[n - 1] >= k) n--; const cat = (a, b) => { const r = new Float64Array(n + b.length); r.set(a.subarray(0, n)); r.set(b, n); return r; }; return { n: n + M.n, t: cat(seed.t, M.t), o: cat(seed.o, M.o), h: cat(seed.h, M.h), l: cat(seed.l, M.l), c: cat(seed.c, M.c) }; }

export function runAccount(a, S, B, M, start, { endClose = false, noStop = false } = {}) {
  const ms = a.tf * MIN, H = plain(resample(B, a.tf)), A = atr(H, 14), ln = a.set.map(n => MA[a.type](H.c, n));
  const Sg = signals({ a: ln[0], b: ln[1], d: ln[2], c: H.c, n: H.n }, a.rule), side = a.htf ? htfSide(H, ms, B, a.htf) : null, s = S.spread, uv = S.uv;
  const T = [], eq = []; let bal = a.bal, p = null, dead = null, pk = bal, dd = 0, id = 0, last = null;
  const idx = new Map(); for (let i = 0; i < H.n; i++) idx.set(H.t[i], i);
  const pl = bid => (p.dir === 1 ? bid - p.e : p.e - bid - s) * uv, sw = t => rollovers(p.t0, t, S.triple) * (p.dir === 1 ? S.swL : S.swS);
  const shut = (px, t, why) => { const swap = sw(t), pnl = r2((p.dir === 1 ? px - p.e : p.e - px) * uv + swap); bal = r2(bal + pnl); T.push({ id: ++id, dir: p.dir, t0: p.t0, t1: t, e: p.e, x: px, sl0: p.sl0, tp: p.tp, pnl, swap: r2(swap), why, bal }); eq.push([t, bal]); p = null; if (bal <= 0) dead = t; };
  let cur = -1; for (let i = 0; i < H.n && H.t[i] <= (M.n ? M.t[0] : 0); i++) cur = i; // M1 shuru hone wali candle
  for (let k = 0; k < M.n && dead === null; k++) {
    const t = M.t[k], o = M.o[k], h = M.h[k], l = M.l[k], c = M.c[k], st = Math.floor(t / ms) * ms, i = idx.get(st);
    if (i !== cur && i !== undefined) { // nayi candle ka pehla M1 → pichhli (i − 1) band
      const j = i - 1; cur = i;
      if (j >= 0 && !isNaN(A[j])) {
        // gap se SL pehle (bar engine jaisa): khulte bhaav par SL paar ho to neeche wala hissa sambhalega, par trail / cross pichhli band candle se
        if (p && a.tr && H.t[j] >= p.bar) { if (p.dir === 1) { p.best = Math.max(p.best, H.h[j]); p.sl = Math.max(p.sl, p.best - a.tr * A[j]); } else { p.best = Math.min(p.best, H.l[j] + s); p.sl = Math.min(p.sl, p.best + a.tr * A[j]); } }
        if (p && a.x && Sg.x[j]) shut(p.dir === 1 ? o : o + s, t, 'CROSS');
        if (!p && dead === null && Sg.sig[j] && t >= start && (!side || side[j] === Sg.sig[j])) { const dir = Sg.sig[j], e = dir === 1 ? o + s : o; p = { dir, e, t0: t, bar: st, sl: e - dir * a.sl * A[j], tp: a.tp ? e + dir * a.tp * A[j] : null, best: dir === 1 ? o : o + s }; p.sl0 = p.sl; }
      }
    }
    if (p) {
      const lv = p.dir === 1 ? Math.min(o, p.sl) : Math.max(o + s, p.sl);
      // khaata khatam: balance + khula nuksaan <= 0 (SL se pehle ho to)
      if (!noStop) { const swp = sw(t), z = -(bal + swp) / uv, stopBid = p.dir === 1 ? p.e + z : p.e - z - s, hit = p.dir === 1 ? l <= stopBid && stopBid > p.sl : h >= stopBid && stopBid + s < p.sl; if (hit) { shut(p.dir === 1 ? Math.min(o, stopBid) : Math.max(o + s, stopBid + s), t, 'KHATAM'); if (bal < 0) { bal = 0; T.at(-1).bal = 0; eq.at(-1)[1] = 0; } dead = t; continue; } }
      if (p.dir === 1 ? l <= p.sl : h + s >= p.sl) shut(lv, t, p.sl === p.sl0 ? 'SL' : 'TRAIL');
      else if (p.tp != null && (p.dir === 1 ? h >= p.tp : l + s <= p.tp)) shut(p.dir === 1 ? Math.max(o, p.tp) : Math.min(o + s, p.tp), t, 'TP');
    }
    const now = bal + (p ? pl(c) + sw(t) : 0); if (now > pk) pk = now; if (pk - now > dd) dd = pk - now;
    last = { t, bid: c };
  }
  const fl = p && last ? r2(pl(last.bid) + sw(last.t)) : 0;
  if (endClose && p) shut(p.dir === 1 ? last.bid : last.bid + s, last.t, 'END');
  // agla signal kab dekha jaayega + line abhi kahan
  const nx = last ? (Math.floor(last.t / ms) + 1) * ms : null, q = H.n - 2, w = T.filter(x => x.pnl > 0).length, gp = T.reduce((z, x) => z + Math.max(0, x.pnl), 0), gl = T.reduce((z, x) => z + Math.max(0, -x.pnl), 0);
  return { id: a.id, bal0: a.bal, bal, float: fl, equity: r2(bal + fl), dead, dd: r2(dd), n: T.length, win: w, pf: gl ? r2(gp / gl) : null, net: r2(bal - a.bal), open: p ? { dir: p.dir, t0: p.t0, e: p.e, sl: p.sl, sl0: p.sl0, tp: p.tp, now: last.bid, pnl: fl } : null, trades: T, eq, next: nx,
    line: q >= 0 ? { t: H.t[q] + ms, a: ln[0][q], b: ln[1][q], d: ln[2][q], c: H.c[q], side: side ? side[q] : null } : null };
}
// purane band trade badle to chhupana nahi
export function compare(old, neu) { const k = x => [x.t0, x.t1, x.dir, r2(x.pnl)].join('|'), out = []; for (const o of old?.accounts || []) { const n = neu.find(x => x.id === o.id); if (!n) continue; o.trades.forEach((x, i) => { const y = n.trades[i]; if (!y || k(x) !== k(y)) out.push({ id: o.id, trade: x.id, pehle: x, ab: y || null }); }); } return out; }
export { DAY, MIN, HOUR };
