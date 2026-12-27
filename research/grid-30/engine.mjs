// GRID 30 engine — Ankush 23 Dec 2026: "रोज़ 4 grid idea, 30 din, backtest ke saath, phir ek final"
// Bhaav = bid; ask = bid + spread. BUY ask par khule / bid par band; SELL bid par khule / ask par band.
// u = 0.01 lot ki ginti. uv = $ per 0.01 lot per 1.0 bhaav chaal.
// Candle ke andar raasta: hari O→L→H→C, laal O→H→L→C. Gap: stop / SL / basket-SL open par (bura bhaav), limit / TP apne level par.
// Indicator sirf BAND candle se (lookahead nahi). LOCK ke baad ka data roz ke test me band hai (sirf --final).
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '../..');
export const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const U = (s) => Date.parse(s + 'T00:00:00Z');

// split = "seekhne wala" (IS) / "jaanch wala" (OOS) hissa ki seema; lock = final exam, 30 din tak band
export const SYMS = {
  XAUUSD: { uv: 1, spread: 0.20, stress: 0.40, swL: -0.30, swS: -0.30, triple: 3, split: U('2024-01-01'), lock: U('2026-07-01'), note: 'Dukascopy M1; swap 0.30/raat maana' },
  USOIL: { uv: 10, spread: 0.014, stress: 0.05, swL: 0, swS: -0.449, triple: 5, split: U('2026-01-01'), lock: U('2026-10-01'), note: 'Dukascopy M1 2025-26; Exness swap' },
  USOIL_H1: { uv: 10, spread: 0.03, stress: 0.05, swL: 0, swS: -0.449, triple: 5, split: U('2021-01-01'), lock: U('2025-01-01'), note: 'H1 2014-24, sirf jokhim test (2020 crash)' },
  AUDCAD: { uv: 735, spread: 0.00018, stress: 0.00035, swL: -0.04, swS: -0.04, triple: 3, split: U('2024-01-01'), lock: U('2026-07-01'), note: 'M5; spread / swap andaza' },
  AUDNZD: { uv: 600, spread: 0.00020, stress: 0.00040, swL: -0.04, swS: -0.04, triple: 3, split: U('2024-01-01'), lock: U('2026-07-01'), note: 'M5; spread / swap andaza' },
  NZDCAD: { uv: 735, spread: 0.00020, stress: 0.00040, swL: -0.04, swS: -0.04, triple: 3, split: U('2024-01-01'), lock: U('2026-07-01'), note: 'M5; spread / swap andaza' },
  EURGBP: { uv: 1270, spread: 0.00012, stress: 0.00025, swL: -0.04, swS: -0.04, triple: 3, split: U('2024-01-01'), lock: U('2026-07-01'), note: 'M5; spread / swap andaza' },
  EURCHF: { uv: 1130, spread: 0.00015, stress: 0.00030, swL: -0.04, swS: -0.04, triple: 3, split: U('2024-01-01'), lock: U('2026-07-01'), note: 'M5; spread / swap andaza' },
};

const cache = new Map();
// NAKLI CANDLE (Ankush "Yes", 25 Dec 2026): Dukascopy bazaar band hone par bhi 00:00 UTC par 1 sapaat candle deta hai (Ravivaar + chhutti). Ab har symbol se hatti hai.
// Pehchaan: high = low, ghanta 00 UTC, aur agli candle 6 ghante se zyada door. raw: true = purana data (sirf tulna: check-data.mjs)
export const isFake = (t, h, l, tNext) => h === l && new Date(t).getUTCHours() === 0 && tNext - t > 6 * HOUR;
export function loadBars(sym, { final = false, raw = false } = {}) {
  const key = sym + final + raw; if (cache.has(key)) return cache.get(key);
  const T = [], O = [], H = [], L = [], C = []; let prev = NaN;
  const push = (t, o, h, l, c) => { if (h === l && o === c && c === prev) return; T.push(t); O.push(o); H.push(h); L.push(l); C.push(c); prev = c; };
  const lines = (f) => gunzipSync(readFileSync(join(ROOT, f))).toString().split('\n');
  if (sym === 'XAUUSD') for (let y = 2021; y <= 2026; y++) { const a = lines(`data/dukascopy/XAUUSD_M1_${y}.csv.gz`); for (let i = 1; i < a.length; i++) { const p = a[i].split('\t'); if (p.length > 4) push(+p[0] * 1000, +p[1], +p[2], +p[3], +p[4]); } }
  else if (sym === 'USOIL' || sym === 'USOIL_H1') { const a = lines(sym === 'USOIL' ? 'research/s6-recovery/data/oil-2025-01-01_2026-12-23-bid.csv.gz' : 'research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz'); for (let i = 1; i < a.length; i++) { const p = a[i].split(','); if (p.length > 4) push(+p[0], +p[1], +p[2], +p[3], +p[4]); } }
  else { const a = lines(`data/dukascopy-fx/${sym}_M5.csv.gz`); for (let i = 1; i < a.length; i++) { const p = a[i].split(','); if (p.length > 4) push(+p[0] * 1000, +p[1], +p[2], +p[3], +p[4]); } }
  if (!raw) { let w = 0; for (let i = 0; i < T.length; i++) { if (i + 1 < T.length && isFake(T[i], H[i], L[i], T[i + 1])) continue; T[w] = T[i]; O[w] = O[i]; H[w] = H[i]; L[w] = L[i]; C[w] = C[i]; w++; } for (const a of [T, O, H, L, C]) a.length = w; }
  let n = T.length; if (!final) while (n > 0 && T[n - 1] >= SYMS[sym].lock) n--;
  const B = { sym, n, t: Float64Array.from(T.slice(0, n)), o: Float64Array.from(O.slice(0, n)), h: Float64Array.from(H.slice(0, n)), l: Float64Array.from(L.slice(0, n)), c: Float64Array.from(C.slice(0, n)) };
  cache.set(key, B); return B;
}

// ---------- bade timeframe ----------
export function resample(B, mins) { // D1 candle 22:00 UTC se (Ravivaar ki chhoti candle nahi banti)
  const ms = mins * MIN, off = mins >= 1440 ? 2 * HOUR : 0, t = [], o = [], h = [], l = [], c = []; let k = -1, cur = NaN;
  for (let i = 0; i < B.n; i++) {
    const s = Math.floor((B.t[i] + off) / ms) * ms - off;
    if (s !== cur) { k++; cur = s; t.push(s); o.push(B.o[i]); h.push(B.h[i]); l.push(B.l[i]); c.push(B.c[i]); }
    else { if (B.h[i] > h[k]) h[k] = B.h[i]; if (B.l[i] < l[k]) l[k] = B.l[i]; c[k] = B.c[i]; }
  }
  let p = -1; // last(t): aakhri BAND candle ka index; t badhta hi jaana chahiye
  return { n: k + 1, t, o, h, l, c, ms, last(x) { while (p + 1 < t.length && t[p + 1] + ms <= x) p++; return p; } };
}
export const ema = (v, n) => { const r = new Float64Array(v.length).fill(NaN); let e = NaN; const k = 2 / (n + 1); for (let i = 0; i < v.length; i++) { e = isNaN(e) ? v[i] : e + k * (v[i] - e); if (i >= n) r[i] = e; } return r; };
export const sma = (v, n) => { const r = new Float64Array(v.length).fill(NaN); let s = 0; for (let i = 0; i < v.length; i++) { s += v[i]; if (i >= n) s -= v[i - n]; if (i >= n - 1) r[i] = s / n; } return r; };
export const stdev = (v, n) => { const m = sma(v, n), r = new Float64Array(v.length).fill(NaN); for (let i = n - 1; i < v.length; i++) { let q = 0; for (let j = i - n + 1; j <= i; j++) q += (v[j] - m[i]) ** 2; r[i] = Math.sqrt(q / n); } return r; };
export const atr = (H, n = 14) => { const r = new Float64Array(H.n).fill(NaN); let a = 0; for (let i = 0; i < H.n; i++) { const tr = i ? Math.max(H.h[i] - H.l[i], Math.abs(H.h[i] - H.c[i - 1]), Math.abs(H.l[i] - H.c[i - 1])) : H.h[i] - H.l[i]; if (i < n) { a += tr / n; if (i === n - 1) r[i] = a; } else { a += (tr - a) / n; r[i] = a; } } return r; };
export const rsi = (v, n = 14) => { const r = new Float64Array(v.length).fill(NaN); let g = 0, l = 0; for (let i = 1; i < v.length; i++) { const d = v[i] - v[i - 1], a = d > 0 ? d : 0, b = d < 0 ? -d : 0; if (i <= n) { g += a / n; l += b / n; } else { g += (a - g) / n; l += (b - l) / n; } if (i >= n) r[i] = g + l ? 100 * g / (g + l) : 50; } return r; };
export const adx = (H, n = 14) => { const r = new Float64Array(H.n).fill(NaN); let T = 0, P = 0, M = 0, A = NaN, s = 0, c = 0; for (let i = 1; i < H.n; i++) { const up = H.h[i] - H.h[i - 1], dn = H.l[i - 1] - H.l[i], p = up > dn && up > 0 ? up : 0, m = dn > up && dn > 0 ? dn : 0, tr = Math.max(H.h[i] - H.l[i], Math.abs(H.h[i] - H.c[i - 1]), Math.abs(H.l[i] - H.c[i - 1])); if (i <= n) { T += tr; P += p; M += m; if (i < n) continue; } else { T += tr - T / n; P += p - P / n; M += m - M / n; } const dx = P + M ? 100 * Math.abs(P - M) / (P + M) : 0; if (isNaN(A)) { s += dx; if (++c === n) r[i] = A = s / n; } else r[i] = A += (dx - A) / n; } return r; };
export const highest = (v, n) => { const r = new Float64Array(v.length).fill(NaN); for (let i = n - 1; i < v.length; i++) { let m = -Infinity; for (let j = i - n + 1; j <= i; j++) if (v[j] > m) m = v[j]; r[i] = m; } return r; };
export const lowest = (v, n) => { const r = new Float64Array(v.length).fill(NaN); for (let i = n - 1; i < v.length; i++) { let m = Infinity; for (let j = i - n + 1; j <= i; j++) if (v[j] < m) m = v[j]; r[i] = m; } return r; };
export const supertrend = (H, n = 10, m = 3) => { const a = atr(H, n), r = new Int8Array(H.n); let fu = NaN, fl = NaN, d = 1; for (let i = 0; i < H.n; i++) { if (isNaN(a[i])) continue; const x = (H.h[i] + H.l[i]) / 2, bu = x + m * a[i], bl = x - m * a[i], pc = i ? H.c[i - 1] : H.c[i]; fu = isNaN(fu) || bu < fu || pc > fu ? bu : fu; fl = isNaN(fl) || bl > fl || pc < fl ? bl : fl; if (d === 1 && H.c[i] < fl) d = -1; else if (d === -1 && H.c[i] > fu) d = 1; r[i] = d; } return r; };

const EPS = 1e-9;
// strat = { init(x), onBar(x), onFill(x,p), onClose(x,p,why), onFlat(x,rec), onEqStop(x) } — sab optional, onBar zaroori
// x.market(side,u,{b,sl,tp,tag}) · x.pend(side,price,u,{...}) price = trade ka bhaav (BUY ask / SELL bid) · x.cancel(fn) · x.close(p) · x.closeBasket(b)
// x.basket(id) -> {n,u,pos[],tp,sl,trail:{start,give}} ($ me; tp / sl / trail kabhi bhi badal sakte) · x.pl(id) · x.eqStop = equity ka sabse neecha level ($)
export function simulate(B, S, strat, { spread = S.spread, swap = true } = {}) {
  const uv = S.uv, s = spread, baskets = new Map(); let pend = [], realized = 0, K = 0, C = 0, nPos = 0;
  const recs = []; let trades = 0, gp = 0, gl = 0, maxU = 0, maxN = 0, swapPaid = 0;
  let peak = 0, maxDD = 0, ddAt = 0, under = 0, longUnder = 0; const days = []; let day = null; const years = {};
  const x = { B, S, spread: s, t: 0, i: 0, bid: B.o[0], eqStop: null, pend: null,
    get ask() { return x.bid + s; }, get equity() { return realized + C + K * x.bid; }, get nPos() { return nPos; }, get pendings() { return pend; },
    basket(id = 'A') { let b = baskets.get(id); if (!b) { b = { id, n: 0, u: 0, pos: [], K: 0, C: 0, tp: null, sl: null, trail: null, peak: -Infinity, start: 0, banked: 0, maxN: 0, minFl: 0 }; baskets.set(id, b); } return b; },
    pl(id = 'A') { const b = baskets.get(id); return b ? b.C + b.K * x.bid : 0; },
    market(side, u, o = {}) { return open(side, u, side > 0 ? x.bid + s : x.bid, o); },
    pend_(side, price, u, o = {}) { const q = side > 0 ? price - s : price, p = { side, price, u, o, q, up: q > x.bid, limit: side > 0 ? q <= x.bid : q > x.bid }; pend.push(p); return p; },
    cancel(fn = () => true) { pend = pend.filter((p) => !fn(p)); },
    close(p, why = 'rule') { shut(p, x.bid, why); }, closeBasket(id = 'A', why = 'rule') { const b = baskets.get(id); if (b) for (const p of b.pos.slice()) shut(p, x.bid, why); },
    closeAll(why = 'rule') { for (const id of [...baskets.keys()]) x.closeBasket(id, why); } };
  x.pend = x.pend_;
  function open(side, u, e, o) {
    const b = x.basket(o.b || 'A'); if (!b.n) { b.start = x.t; b.banked = 0; b.maxN = 0; b.minFl = 0; b.peak = -Infinity; }
    const c = side > 0 ? -uv * u * e : uv * u * (e - s), k = side * uv * u, p = { side, u, e, sl: o.sl ?? null, tp: o.tp ?? null, tag: o.tag, b, C: c, K: k, t: x.t, swap: 0 };
    b.pos.push(p); b.n++; b.u += u; b.K += k; b.C += c; K += k; C += c; nPos++; if (b.n > b.maxN) b.maxN = b.n; if (nPos > maxN) maxN = nPos;
    let tu = 0; for (const q of baskets.values()) tu += q.u; if (tu > maxU) maxU = tu;
    if (strat.onFill) strat.onFill(x, p); return p;
  }
  function shut(p, bid, why) {
    const b = p.b, j = b.pos.indexOf(p); if (j < 0) return; const pl = p.C + p.K * bid;
    b.pos.splice(j, 1); b.n--; b.u -= p.u; b.K -= p.K; b.C -= p.C; K -= p.K; C -= p.C; nPos--; if (!b.n) { b.K = 0; b.C = 0; b.u = 0; } if (!nPos) { K = 0; C = 0; }
    realized += pl; b.banked += pl; trades++; if (strat.onClose) strat.onClose(x, p, why, pl);
    if (!b.n) { const r = { id: b.id, start: b.start, end: x.t, pl: b.banked, why, maxN: b.maxN, minFl: b.minFl }; recs.push(r); if (r.pl > 0) gp += r.pl; else gl -= r.pl; b.tp = b.sl = b.trail = null; b.peak = -Infinity; baskets.delete(b.id); if (strat.onFlat) strat.onFlat(x, r); }
  }
  function mark(bid) {
    const eq = realized + C + K * bid; if (eq >= peak) { peak = eq; if (under && x.t - under > longUnder) longUnder = x.t - under; under = 0; } else { if (!under) under = x.t; if (peak - eq > maxDD) { maxDD = peak - eq; ddAt = x.t; } }
    for (const b of baskets.values()) { const f = b.banked + b.C + b.K * bid; if (f < b.minFl) b.minFl = f; }
    const Y = years[x.y] || (years[x.y] = { s: day ? day.prev : 0, e: eq, pk: eq, dd: 0 }); Y.e = eq; if (eq > Y.pk) Y.pk = eq; if (Y.pk - eq > Y.dd) Y.dd = Y.pk - eq; day.eq = eq; if (eq < day.lo) day.lo = eq;
  }
  function walk(to, gap) {
    for (let g = 0; g < 5000; g++) {
      const cur = x.bid, dir = to > cur ? 1 : to < cur ? -1 : 0; let q = null, ev = null, ref = null;
      const see = (lv, kind, r) => { if (dir > 0 ? lv <= to + EPS && lv >= cur - EPS : lv >= to - EPS && lv <= cur + EPS) if (q === null || (dir > 0 ? lv < q : lv > q)) { q = lv; ev = kind; ref = r; } };
      const now = (kind, r) => { if (q !== cur || ev === null) { q = cur; ev = kind; ref = r; } };
      if (nPos) {
        for (const b of baskets.values()) { if (!b.n) continue; const pl = b.C + b.K * cur;
          if (b.trail && pl > b.peak) b.peak = pl;
          if (b.sl !== null && pl <= b.sl + EPS) now('bsl', b); else if (b.tp !== null && pl >= b.tp - EPS) now('btp', b);
          else if (b.trail && b.peak >= b.trail.start && pl <= b.peak - b.trail.give + EPS) now('btr', b);
          else if (dir && b.K) { if (b.K * dir > 0) { if (b.tp !== null) see((b.tp - b.C) / b.K, 'btp', b); } else { if (b.sl !== null) see((b.sl - b.C) / b.K, 'bsl', b); if (b.trail && b.peak >= b.trail.start) see((b.peak - b.trail.give - b.C) / b.K, 'btr', b); } }
          for (const p of b.pos) { if (p.sl !== null) { const lv = p.side > 0 ? p.sl : p.sl - s; if (p.side > 0 ? cur <= lv + EPS : cur >= lv - EPS) now('sl', p); else if (dir === -p.side) see(lv, 'sl', p); } if (p.tp !== null) { const lv = p.side > 0 ? p.tp : p.tp - s; if (p.side > 0 ? cur >= lv - EPS : cur <= lv + EPS) now('tp', p); else if (dir === p.side) see(lv, 'tp', p); } } }
        if (x.eqStop !== null) { const e = realized + C + K * cur; if (e <= x.eqStop + EPS) now('eq', null); else if (dir && K * dir < 0) see((x.eqStop - realized - C) / K, 'eq', null); }
      }
      if (dir) for (const p of pend) if (p.up === dir > 0) see(p.q, 'pend', p);
      if (ev === null) { x.bid = to; return; }
      const bad = gap && (ev === 'sl' || ev === 'bsl' || ev === 'btr' || ev === 'eq' || (ev === 'pend' && !ref.limit)); // gap me bura bhaav
      x.bid = bad ? to : q; mark(x.bid);
      if (ev === 'pend') { pend.splice(pend.indexOf(ref), 1); open(ref.side, ref.u, ref.side > 0 ? x.bid + s : x.bid, ref.o); }
      else if (ev === 'sl' || ev === 'tp') shut(ref, x.bid, ev);
      else if (ev === 'eq') { x.eqStop = null; x.closeAll('eqstop'); x.cancel(); if (strat.onEqStop) strat.onEqStop(x); }
      else x.closeBasket(ref.id, ev === 'btp' ? 'basketTP' : ev === 'bsl' ? 'basketSL' : 'trail');
    }
    throw new Error('walk guard ' + new Date(x.t).toISOString());
  }
  if (strat.init) strat.init(x);
  let lastT = B.t[0], dk = -1;
  for (let i = 0; i < B.n; i++) {
    const t = B.t[i]; x.t = t; x.i = i; const d = Math.floor(t / DAY);
    if (d !== dk) { const prev = day ? day.eq : 0; day = { d, eq: prev, lo: prev, prev }; days.push(day); dk = d; x.y = new Date(t).getUTCFullYear(); }
    if (swap && nPos) for (let r = Math.floor(lastT / DAY) * DAY + 22 * HOUR; r <= t; r += DAY) { if (r <= lastT) continue; const w = new Date(r).getUTCDay(), n = w === 0 || w === 6 ? 0 : w === S.triple ? 3 : 1; if (!n) continue; for (const b of baskets.values()) for (const p of b.pos) { const v = (p.side > 0 ? S.swL : S.swS) * p.u * n; p.C += v; b.C += v; C += v; swapPaid += v; } }
    lastT = t;
    if (i && (nPos || pend.length)) { walk(B.o[i], true); } x.bid = B.o[i];
    strat.onBar(x);
    if (nPos || pend.length) { const g = B.c[i] >= B.o[i], a = g ? B.l[i] : B.h[i], b = g ? B.h[i] : B.l[i]; walk(B.o[i], false); mark(x.bid); walk(a, false); mark(x.bid); walk(b, false); mark(x.bid); walk(B.c[i], false); }
    x.bid = B.c[i]; mark(x.bid);
  }
  if (under && x.t - under > longUnder) longUnder = x.t - under;
  return { net: realized + C + K * x.bid, openFloat: C + K * x.bid, realized, recs, trades, gp, gl, maxU, maxN, maxDD, ddAt, longUnder, days, years, swapPaid, from: B.t[0], to: B.t[B.n - 1] };
}

// ---------- portfolio (Day 5): kai chhote system ek hi khaate me. parts = [[id, strat], ...]
// Har system ko apna alag "view" milta hai: apni basket, apne pending, apna nPos. Bhaav, samay aur equity poore khaate ki. eqStop yahan nahi.
export function combine(parts) {
  const V = new Map(), own = (b) => V.get(String(b).split('|')[0]);
  const view = (x, id) => { const nm = (n = 'A') => id + '|' + n, mine = new Set(), v = { id, n: 0, mine, B: x.B, S: x.S, spread: x.spread,
    get t() { return x.t; }, get i() { return x.i; }, get bid() { return x.bid; }, get ask() { return x.ask; }, get equity() { return x.equity; }, get nPos() { return v.n; }, get pendings() { return x.pendings.filter((p) => p.o.b.startsWith(id + '|')); },
    basket: (n) => x.basket(nm(n)), pl: (n) => x.pl(nm(n)), market: (s, u, o = {}) => x.market(s, u, { ...o, b: nm(o.b) }), pend: (s, p, u, o = {}) => x.pend(s, p, u, { ...o, b: nm(o.b) }),
    cancel: (fn = () => true) => x.cancel((p) => p.o.b.startsWith(id + '|') && fn(p)), close: (p, w) => x.close(p, w), closeBasket: (n, w) => x.closeBasket(nm(n), w), closeAll: (w) => { for (const n of [...mine]) x.closeBasket(n, w); } }; return v; };
  return {
    init(x) { for (const [id, st] of parts) { const v = view(x, id); V.set(id, { v, st }); if (st.init) st.init(v); } },
    onBar() { for (const { v, st } of V.values()) st.onBar(v); },
    onFill(x, p) { const q = own(p.b.id); q.v.n++; q.v.mine.add(p.b.id); if (q.st.onFill) q.st.onFill(q.v, p); },
    onClose(x, p, why, pl) { const q = own(p.b.id); q.v.n--; if (q.st.onClose) q.st.onClose(q.v, p, why, pl); },
    onFlat(x, r) { const q = own(r.id); q.v.mine.delete(r.id); if (q.st.onFlat) q.st.onFlat(q.v, r); } };
}

export function metrics(r, S) {
  const eqAt = (t) => { let v = 0; const d = Math.floor(t / DAY); for (const y of r.days) { if (y.d >= d) break; v = y.eq; } return v; };
  const yrs = (r.to - r.from) / (365.25 * DAY), mo = new Map(); for (const y of r.days) mo.set(new Date(y.d * DAY).toISOString().slice(0, 7), y.eq);
  const months = []; let p = 0; for (const [k, v] of mo) { months.push([k, +(v - p).toFixed(2)]); p = v; }
  const w = r.recs.filter((c) => c.pl > 0).length, IS = eqAt(S.split), why = {}; for (const c of r.recs) { const q = why[c.why] || (why[c.why] = [0, 0]); q[0]++; q[1] += c.pl; }
  const R2 = (v) => +(+v).toFixed(2), years = Object.fromEntries(Object.entries(r.years).map(([y, v]) => [y, { net: R2(v.e - v.s), dd: R2(v.dd) }]));
  const act = months.filter((m) => m[1] !== 0);
  return { net: R2(r.net), is: R2(IS), oos: R2(r.net - IS), maxDD: R2(r.maxDD), ddAt: new Date(r.ddAt).toISOString().slice(0, 10), pf: r.gl ? R2(r.gp / r.gl) : (r.gp ? 99 : 0), baskets: r.recs.length, trades: r.trades, winPct: r.recs.length ? R2(100 * w / r.recs.length) : 0,
    perYear: R2(r.net / yrs), ratio: r.maxDD ? R2(r.net / yrs / r.maxDD) : 0, yrAt7: r.maxDD ? R2(7 * r.net / yrs / r.maxDD) : 0, acct7: R2(r.maxDD / 0.07), worst: R2(Math.min(0, ...r.recs.map((c) => c.pl))), worstFloat: R2(Math.min(0, ...r.recs.map((c) => c.minFl))),
    maxLot: r.maxU / 100, maxOpen: r.maxN, underDays: Math.round(r.longUnder / DAY), monthsPlus: act.length ? R2(100 * act.filter((m) => m[1] > 0).length / act.length) : 0, swap: R2(r.swapPaid), openFloat: R2(r.openFloat), years, months, why: Object.fromEntries(Object.entries(why).map(([k, v]) => [k, [v[0], R2(v[1])]])),
    from: new Date(r.from).toISOString().slice(0, 10), to: new Date(r.to).toISOString().slice(0, 10) };
}
export function curve(r, n = 160) { const st = Math.max(1, Math.floor(r.days.length / n)), o = []; for (let i = 0; i < r.days.length; i += st) o.push([r.days[i].d, +r.days[i].eq.toFixed(1)]); const l = r.days[r.days.length - 1]; o.push([l.d, +l.eq.toFixed(1)]); return o; }
