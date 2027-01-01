// BADI CHAAL — SAMU FX PRIME ke "बड़ी चाल" page ka hisaab (1 Jan 2027, Ankush: "ये नया पेज बना देना, नया ऑप्शन बना देना").
// Sirf paper. Koi asli order, key ya token nahi. Saare fn pure; har run START se dobara (wahi data = wahi nateeja).
// 1) badi(): 4H Bollinger 20/2 disha + 1H pichhli 20 band candle ka sira toota -> STOP entry. exit 'palta' (TP $ + 4H disha palte to EXIT) ya 'slTp' (2 ATR / 2 ATR).
// 2) c3(): SAMU 3 Color Scalper v1.05 ke default niyam (Pine file se), 15m. TP1 / SL / peeli.
export const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
const r2 = x => Math.round(x * 100) / 100;
// rows: [t(ms), o, h, l, c, v]
export function resample(R, ms, off = 0) { const out = []; let cur = null;
  for (const x of R) { const s = Math.floor((x[0] + off) / ms) * ms - off; if (!cur || cur[0] !== s) { cur = [s, x[1], x[2], x[3], x[4], x[5] || 0]; out.push(cur); } else { if (x[2] > cur[2]) cur[2] = x[2]; if (x[3] < cur[3]) cur[3] = x[3]; cur[4] = x[4]; cur[5] += x[5] || 0; } } return out; }
export function rma(v, n) { const o = new Array(v.length).fill(NaN); let s = 0; while (s < v.length && isNaN(v[s])) s++; if (v.length - s < n) return o; let a = 0; for (let i = s; i < s + n; i++) a += v[i]; o[s + n - 1] = a / n; for (let i = s + n; i < v.length; i++) o[i] = (o[i - 1] * (n - 1) + v[i]) / n; return o; }
export const trOf = B => B.map((x, i) => i ? Math.max(x[2] - x[3], Math.abs(x[2] - B[i - 1][4]), Math.abs(x[3] - B[i - 1][4])) : x[2] - x[3]);
// 4H disha: band toote to palta, band sirf ek taraf khisakta hai. carry = {dir, u, d, t} se aage bhi chal sakta hai
export function bbDir(C, n = 20, k = 2) { const out = []; let u0 = NaN, d0 = NaN, dir = 0;
  for (let i = 0; i < C.length; i++) { if (i < n - 1) { out.push({ dir: 0, u: NaN, d: NaN }); continue; } let m = 0; for (let j = i - n + 1; j <= i; j++) m += C[j]; m /= n; let s = 0; for (let j = i - n + 1; j <= i; j++) s += (C[j] - m) ** 2; s = Math.sqrt(s / n); let u = m + k * s, d = m - k * s;
    if (!isNaN(u0)) { dir = C[i] > u0 ? 1 : C[i] < d0 ? -1 : dir; if (dir > 0 && d < d0) d = d0; if (dir < 0 && u > u0) u = u0; } u0 = u; d0 = d; out.push({ dir, u, d }); } return out; }

// hist = START se pehle ki candle (kisi bhi chhote TF ki), M = M1. cfg: {spread, uv, tp, tpAtr, slAtr, palta, gap}
export function badi(hist, M, start, cfg) {
  const all = M.length ? hist.filter(x => x[0] < M[0][0]).concat(M) : hist, H = resample(all, HOUR), F = resample(all, 4 * HOUR), A = rma(trOf(H), 14), B = bbDir(F.map(x => x[4])), s = cfg.spread, uv = cfg.uv, hi = new Map(H.map((x, i) => [x[0], i])), fi = new Map(F.map((x, i) => [x[0], i]));
  const T = []; let p = null, ch = -1, cf = -1, used = -1, lv = null;
  const shut = (x, t, why) => { const pnl = r2((x - p.e) * p.dir * uv); T.push({ ...p, x, t1: t, why, pnl }); p = null; };
  const levels = i => { if (i < 20 || isNaN(A[i - 1])) return null; let a = -Infinity, b = Infinity; for (let j = i - 20; j < i; j++) { if (H[j][2] > a) a = H[j][2]; if (H[j][3] < b) b = H[j][3]; } return { hi: a, lo: b, atr: A[i - 1] }; };
  for (const [t, o, h, l, c] of M) {
    const kh = hi.get(Math.floor(t / HOUR) * HOUR), kf = fi.get(Math.floor(t / (4 * HOUR)) * 4 * HOUR);
    if (kf !== cf) { cf = kf; if (p && cfg.palta && kf > 0 && B[kf - 1].dir === -p.dir) shut(p.dir > 0 ? o : o + s, t, 'EXIT'); }
    if (kh !== ch) { ch = kh; lv = levels(kh); if (lv && cfg.gap === false && H[kh][0] - H[kh - 1][0] > HOUR) lv = null; }
    const dir = cf > 0 ? B[cf - 1].dir : 0; let naya = false;
    if (lv && dir && used !== ch && (dir > 0 ? h >= lv.hi : l <= lv.lo)) { used = ch;
      if (!p && t >= start) { const e = dir > 0 ? Math.max(lv.hi, o) + s : Math.min(lv.lo, o), tp = cfg.tp ? cfg.tp : cfg.tpAtr * lv.atr; p = { dir, t0: t, e, tp: e + dir * tp, sl: cfg.slAtr ? e - dir * cfg.slAtr * lv.atr : null }; naya = true; } }
    if (p) { const H_ = p.dir > 0 ? h : h + s, L_ = p.dir > 0 ? l : l + s, O_ = p.dir > 0 ? o : o + s;
      if (p.sl != null && (p.dir > 0 ? L_ <= p.sl : H_ >= p.sl)) shut(!naya && (O_ - p.sl) * p.dir < 0 ? O_ : p.sl, t, 'SL');
      else if (p.dir > 0 ? H_ >= p.tp : L_ <= p.tp) shut(p.tp, t, 'TP'); }
  }
  // abhi: agli candle ke level (sirf band candle se) aur 4H disha
  const last = M.at(-1) || null; let ab = null;
  if (last) { const i = hi.get(Math.floor(last[0] / HOUR) * HOUR), L = levels(i), q = cf > 0 ? B[cf - 1] : null; ab = { bid: last[4], till: last[0], dir: q ? q.dir : 0, hi: L ? L.hi : null, lo: L ? L.lo : null, atr: L ? r2(L.atr) : null, h1: H[i][0], f4: cf > 0 ? F[cf - 1][0] : null, u: q ? q.u : null, d: q ? q.d : null }; }
  return { trades: T, open: p, ab };
}

// ---------- SAMU 3 Color v1.05 ----------
function emaS(x, n) { const o = new Array(x.length).fill(NaN); if (x.length < n) return o; let a = 0; for (let i = 0; i < n; i++) a += x[i]; o[n - 1] = a / n; const k = 2 / (n + 1); for (let i = n; i < x.length; i++) o[i] = k * x[i] + (1 - k) * o[i - 1]; return o; }
function linreg(x, n, off = 0) { const kb = (n - 1) / 2; let d = 0; for (let k = 0; k < n; k++) d += (k - kb) ** 2; const o = new Array(x.length).fill(NaN); for (let i = n - 1; i < x.length; i++) { let m = 0, c = 0; for (let k = 0; k < n; k++) { const v = x[i - n + 1 + k]; m += v; c += (k - kb) * v; } o[i] = m / n + (c / d) * (n - 1 - off - kb); } return o; }
const roll = (x, n, f) => x.map((_, i) => i < n - 1 ? NaN : f(x.slice(i - n + 1, i + 1))), sum = a => a.reduce((p, q) => p + q, 0);
function zoneOf(D, n) { const a = rma(trOf(D), n); return new Map(D.map((x, i) => [x[0], { o: x[1], a: i ? a[i - 1] : NaN }])); }
// B = 15m candle [t,o,h,l,c,v], D / W = din / hafte ki candle, keyD(t), keyW(t) = us candle ka din / hafta
export function color3(B, D, W, keyD, keyW) {
  const n = B.length, o = B.map(x => x[1]), h = B.map(x => x[2]), l = B.map(x => x[3]), c = B.map(x => x[4]), v = B.map(x => x[5] || 0), ch = c.map((x, i) => i ? x - c[i - 1] : NaN);
  const up = rma(ch.map(x => isNaN(x) ? NaN : Math.max(x, 0)), 9), dn = rma(ch.map(x => isNaN(x) ? NaN : Math.max(-x, 0)), 9), rsi = up.map((u, i) => isNaN(u) ? NaN : dn[i] === 0 ? 100 : u === 0 ? 0 : 100 - 100 / (1 + u / dn[i]));
  const aU = roll(c, 9, a => Math.max(...a)), aL = roll(c, 9, a => Math.min(...a)), ad = c.map((_, i) => i && aU[i] > aU[i - 1] ? aU[i] - aL[i] : i && aL[i] < aL[i - 1] ? -(aU[i] - aL[i]) : ch[i]);
  const nu = rma(ad, 9), de = rma(ad.map(Math.abs), 9), ar = nu.map((x, i) => isNaN(de[i]) || de[i] === 0 ? 50 : x / de[i] * 50 + 50), aatr = rma(ar.map((x, i) => i ? Math.abs(x - ar[i - 1]) : NaN), 10);
  const A = rma(trOf(B), 14), ap = A.map((a, i) => 100 * a / c[i]), av = roll(ap, 50, a => sum(a) / 50), e21 = emaS(c, 21);
  const uv = roll(c.map((x, i) => x > o[i] ? v[i] : 0), 10, sum), dv = roll(c.map((x, i) => x < o[i] ? v[i] : 0), 10, sum);
  const um = h.map((x, i) => i ? x - h[i - 1] : NaN), dm = l.map((x, i) => i ? l[i - 1] - x : NaN), pd = um.map((u, i) => isNaN(u) ? NaN : u > dm[i] && u > 0 ? u : 0), md = dm.map((d, i) => isNaN(d) ? NaN : d > um[i] && d > 0 ? d : 0), tt = rma(trOf(B).map((x, i) => i ? x : NaN), 10), P = rma(pd, 10).map((x, i) => 100 * x / tt[i]), Mm = rma(md, 10).map((x, i) => 100 * x / tt[i]), adx = rma(P.map((x, i) => isNaN(x) ? NaN : Math.abs(x - Mm[i]) / (x + Mm[i] || 1)), 10).map(x => 100 * x);
  const path = roll(ch.map(Math.abs), 14, sum), s0 = linreg(c, 14, 0), s1 = linreg(c, 14, 1), l1 = linreg(c, 50), l2 = linreg(l1, 50), ZD = zoneOf(D, 20), ZW = zoneOf(W, 5), piv = (x, sg) => x.map((_, i) => { if (i < 6) return NaN; const m = x[i - 3] * sg; for (let k = i - 6; k < i - 3; k++) if (!(m > x[k] * sg)) return NaN; for (let k = i - 2; k <= i; k++) if (!(m >= x[k] * sg)) return NaN; return x[i - 3]; }), ph = piv(h, 1), pl = piv(l, -1);
  let fx = NaN, sx = NaN, fp = 1, sp = 1, est = NaN, cov = 1, stl = NaN, stu = true, SH = NaN, SL = NaN, sd = 0, st = 0, yb = 100, tL = NaN, tS = NaN; const S = new Array(n).fill(0), sig = [];
  for (let i = 0; i < n; i++) {
    let k = fp / (fp + .01), b = isNaN(fx) ? rsi[i] : fx; fx = b + k * (rsi[i] - b); fp = (1 - k) * fp + .001; k = sp / (sp + .01 * 4.2); b = isNaN(sx) ? rsi[i] : sx; sx = b + k * (rsi[i] - b); sp = (1 - k) * sp + .001; const kb = fx > sx ? 1 : fx < sx ? -1 : 0;
    const cp = cov + .01, g = cp / (cp + .1); est = isNaN(est) ? ar[i] : est + g * (ar[i] - est); cov = (1 - g) * cp; const U = ar[i] + 1.5 * aatr[i], Dn = ar[i] - 1.5 * aatr[i], p = stl; stu = isNaN(p) ? true : ar[i] > p ? true : ar[i] < p ? false : stu; stl = isNaN(p) ? U : stu ? Math.max(Dn, p) : Math.min(U, p); const m = isNaN(stl) ? est : (est + stl) / 2, ab = ar[i] > m ? 1 : ar[i] < m ? -1 : 0;
    if (!isNaN(ph[i])) SH = ph[i]; if (!isNaN(pl[i])) SL = pl[i]; sd = c[i] > SH ? 1 : c[i] < SL ? -1 : sd;
    const tv = uv[i] + dv[i], bp = tv > 0 ? uv[i] / tv * 100 : 50, rv = i ? ap[i] / av[i - 1] : NaN, ok = isNaN(rv) || (rv >= .6 && rv <= 2.5), er = path[i] > 0 && i >= 14 ? Math.abs(c[i] - c[i - 14]) / path[i] : 0, sl = (s0[i] - s1[i]) / A[i], ln = 2 * l1[i] - l2[i];
    const zd = ZD.get(keyD(B[i][0])), zw = ZW.get(keyW(B[i][0])), ds = zd ? .69 * zd.a : NaN, ws = zw ? .68 * zw.a : NaN, tch = (q, f) => c[i] >= q - f && c[i] <= q + f, sup = (zd && tch(zd.o + ds, ds / 8)) || (zw && tch(zw.o + ws, ws / 8)), dem = (zd && tch(zd.o - ds, ds / 8)) || (zw && tch(zw.o - ws, ws / 8));
    const bv = (kb > 0) + (ab > 0) + (sd > 0), sv = (kb < 0) + (ab < 0) + (sd < 0), com = ok && adx[i] >= 15 && er >= .2;
    const EB = bv >= 2 && sd >= 0 && c[i] > e21[i] && (!(tv > 0) || bp >= 50) && com && sl >= 0 && c[i] > ln && !sup, ES = sv >= 2 && sd <= 0 && c[i] < e21[i] && (!(tv > 0) || 100 - bp >= 50) && com && sl <= 0 && c[i] < ln && !dem;
    const ns = st === 1 ? (c[i] >= tL ? 1 : 0) : st === -1 ? (c[i] <= tS ? -1 : 0) : yb >= 3 && EB ? 1 : yb >= 3 && ES ? -1 : 0;
    tL = ns === 1 ? (st === 1 ? Math.max(tL, c[i] - 2.5 * A[i]) : c[i] - 2.5 * A[i]) : NaN; tS = ns === -1 ? (st === -1 ? Math.min(tS, c[i] + 2.5 * A[i]) : c[i] + 2.5 * A[i]) : NaN; yb = ns === 0 ? (st === 0 ? yb + 1 : 1) : 0;
    if (ns !== 0 && ns !== st) { let r = ns > 0 ? c[i] - (SL - .25 * A[i]) : SH + .25 * A[i] - c[i]; if (isNaN(r)) r = 1.5 * A[i]; sig.push({ i, dir: ns, e: c[i], r: Math.min(Math.max(r, .5 * A[i]), 1.5 * A[i]) }); }
    st = ns; S[i] = ns;
  }
  return { st: S, sig };
}
// signal -> trade: entry agli candle ke pehle M1 open par (spread), TP1 / SL indicator ki line par, peeli hui to us candle ke band hone ke baad.
// TP1 aur SL dono ek M1 me = SL. Peeli hone wali candle me laga SL bhi haar gina jaata hai.
export function c3(B, D, W, keyD, keyW, M, start, cfg, tf = 15 * MIN) {
  const { st, sig } = color3(B, D, W, keyD, keyW), s = cfg.spread, T = []; let open = null, k = 0; const last = M.at(-1);
  // aakhri candle abhi ban rahi ho to uska signal nahi
  const closed = i => last && B[i][0] + tf <= last[0] + MIN;
  for (const g of sig) { const t0 = B[g.i][0] + tf; if (t0 < start || !closed(g.i)) continue; while (k < M.length && M[k][0] < t0) k++; const sl = g.e - g.dir * g.r, tp = g.e + g.dir * g.r, q = { dir: g.dir, t0, e: g.e, tp, sl };
    let y = g.i + 1; while (y < B.length && closed(y) && st[y] === g.dir) y++; const tEnd = y < B.length && closed(y) ? B[y][0] + tf : Infinity;
    let done = null, en = NaN; for (let j = k; j < M.length; j++) { const [t, o, h, l, c] = M[j]; if (isNaN(en)) { if (t >= tEnd) break; en = o + (g.dir > 0 ? s : 0); } if (t >= tEnd) { done = { x: o + (g.dir > 0 ? 0 : s), t1: t, why: 'PEELI' }; break; } const hh = h + (g.dir > 0 ? 0 : s), ll = l + (g.dir > 0 ? 0 : s); if (g.dir > 0 ? ll <= sl : hh >= sl) { done = { x: sl, t1: t, why: 'SL' }; break; } if (g.dir > 0 ? hh >= tp : ll <= tp) { done = { x: tp, t1: t, why: 'TP' }; break; } }
    if (isNaN(en)) { open = { ...q, en: null }; continue; } if (done) T.push({ ...q, en, ...done, pnl: r2((done.x - en) * g.dir * cfg.uv) }); else open = { ...q, en }; }
  const ci = B.length - 1 - (B.length && closed(B.length - 1) ? 0 : 1); return { trades: T, open, ab: last ? { bid: last[4], till: last[0], rang: ci >= 0 ? st[ci] : 0, c15: ci >= 0 ? B[ci][0] + tf : null } : null };
}
export function hisaab(T) { const w = T.filter(x => x.pnl > 0).length; let e = 0, pk = 0, dd = 0; for (const x of T) { e += x.pnl; pk = Math.max(pk, e); dd = Math.max(dd, pk - e); } return { n: T.length, win: w, net: r2(e), dd: r2(dd), tp: T.filter(x => x.why === 'TP').length }; }
// purane band trade badle to chhupana nahi
export function compare(old, neu) { const k = x => [x.t0, x.t1, x.dir, r2(x.pnl)].join('|'), out = []; for (const o of old?.khaate || []) { const n = neu.find(x => x.id === o.id); if (!n) continue; o.trades.forEach((x, i) => { const y = n.trades[i]; if (!y || k(x) !== k(y)) out.push({ id: o.id, t0: x.t0 }); }); } return out; }
