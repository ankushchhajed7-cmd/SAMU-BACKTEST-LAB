// EMA DEMO ke jame hue formule — research/ ki copy (29 Dec 2026), taaki demo ke beech me research ka code badle to bhi niyam wahi rahe.
// selftest.mjs har baar inhe research/ ke engine se milaata hai.
export const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
const F64 = a => Float64Array.from(a);
export const plain = R => ({ n: R.n, t: F64(R.t), o: F64(R.o), h: F64(R.h), l: F64(R.l), c: F64(R.c) });
export function resample(B, mins) { // D1 candle 22:00 UTC se
  const ms = mins * MIN, off = mins >= 1440 ? 2 * HOUR : 0, t = [], o = [], h = [], l = [], c = []; let k = -1, cur = NaN;
  for (let i = 0; i < B.n; i++) { const s = Math.floor((B.t[i] + off) / ms) * ms - off;
    if (s !== cur) { k++; cur = s; t.push(s); o.push(B.o[i]); h.push(B.h[i]); l.push(B.l[i]); c.push(B.c[i]); } else { if (B.h[i] > h[k]) h[k] = B.h[i]; if (B.l[i] < l[k]) l[k] = B.l[i]; c[k] = B.c[i]; } }
  return { n: k + 1, t, o, h, l, c };
}
export const ema = (v, n) => { const r = new Float64Array(v.length).fill(NaN); let e = NaN; const k = 2 / (n + 1); for (let i = 0; i < v.length; i++) { e = isNaN(e) ? v[i] : e + k * (v[i] - e); if (i >= n) r[i] = e; } return r; };
const raw = (v, n) => { const r = new Float64Array(v.length), k = 2 / (n + 1); let e = NaN; for (let i = 0; i < v.length; i++) { e = isNaN(e) ? v[i] : e + k * (v[i] - e); r[i] = e; } return r; };
export const MA = { EMA: ema, DEMA: (c, n) => { const e = raw(c, n), b = raw(e, n), r = new Float64Array(c.length).fill(NaN); for (let i = n; i < c.length; i++) r[i] = 2 * e[i] - b[i]; return r; } };
export const atr = (H, n = 14) => { const r = new Float64Array(H.n).fill(NaN); let a = 0; for (let i = 0; i < H.n; i++) { const tr = i ? Math.max(H.h[i] - H.l[i], Math.abs(H.h[i] - H.c[i - 1]), Math.abs(H.l[i] - H.c[i - 1])) : H.h[i] - H.l[i]; if (i < n) { a += tr / n; if (i === n - 1) r[i] = a; } else { a += (tr - a) / n; r[i] = a; } } return r; };
export function signals({ a, b, d, c, n }, rule) {
  const sig = new Int8Array(n), x = new Int8Array(n);
  for (let i = 1; i < n; i++) { if (isNaN(d[i - 1]) || isNaN(b[i - 1])) continue;
    const up = a[i] > b[i] && !(a[i - 1] > b[i - 1]), dn = a[i] < b[i] && !(a[i - 1] < b[i - 1]); x[i] = up ? 1 : dn ? -1 : 0;
    if (rule === '2') sig[i] = x[i]; else if (rule === '3A') sig[i] = up && c[i] > d[i] ? 1 : dn && c[i] < d[i] ? -1 : 0;
    else { const bu = k => a[k] > b[k] && b[k] > d[k], be = k => a[k] < b[k] && b[k] < d[k]; sig[i] = bu(i) && !bu(i - 1) ? 1 : be(i) && !be(i - 1) ? -1 : 0; } }
  return { sig, x };
}
export function htfSide(H, ms, B, mins) { const G = resample(B, mins), e = ema(F64(G.c), 50), s = new Int8Array(H.n), gms = mins * MIN; let j = -1; for (let i = 0; i < H.n; i++) { const ct = H.t[i] + ms; while (j + 1 < G.n && G.t[j + 1] + gms <= ct) j++; s[i] = j >= 0 && !isNaN(e[j]) ? Math.sign(G.c[j] - e[j]) : 0; } return s; }
export function rollovers(E, X, triple) { let n = 0; for (let r = Math.floor(E / DAY) * DAY + 22 * HOUR; r < X; r += DAY) { if (r <= E) continue; const wd = new Date(r).getUTCDay(); n += wd === triple ? 3 : (wd === 0 || wd === 6) ? 0 : 1; } return n; }
