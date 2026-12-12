// B50 (12 Dec 2026, Idea Bank 17:13 run) — Lee-Mykland real-time jump flag (M15) + clustering freeze.
// Niyam TEST SE PEHLE tay (IDEAS B50, data dekhe bina):
//  - M15 bar = UTC 15-min bucket, close = aakhri M1 close. r_j = ln(C_j / C_{j-1}) (weekend / break ke baad ka pehla bar bhi — wo bhi jhatka hai).
//  - Deseasonalize (B47): 15-min slot s (din ke 96) ka factor f_s = slot ke pichhle DS = 20 |r| ka ausat ÷ saare slot buffers ka ausat;
//    slot me DSMIN = 5 se kam history ho to flag nahi (warm-up). r* = r / f_s. Sirf PICHHLA data (lookahead nahi).
//  - Lee-Mykland: sigma^2 = (1/(K-2)) * sum_{m=j-K+2}^{j-1} |r*_m| |r*_{m-1}|  (bipower, K = 150 pichhle bar, bar j shamil NAHI); L = r*_j / sigma.
//  - Had: (|L| - Cn) / Sn > beta*, beta* = -ln(-ln(1 - alpha)) = 4.60 (alpha 1%), n = 96 (ek din ke M15) ->
//    c = sqrt(2/pi), Cn = sqrt(2 ln n)/c - (ln pi + ln ln n) / (2c sqrt(2 ln n)), Sn = 1 / (c sqrt(2 ln n))  ->  |L| > ~5.14.
//  - Event samay = bar band hone par (bucket + 900 s) -> GK agle M1 bar se lagata. Disha d = sign(L).
//  - Freeze (shield.mjs jf): jump ke KHILAAF wali side (L < 0 -> BUY side) 180 min koi naya order nahi (level, deep bounce, nayi basket);
//    freeze chalu ho aur usi side ke khilaaf doosra jump -> 360 min (doosre jump se). TP / hard / NET chalu.
//    B50b: upar ke saath dono side ki NAYI basket (START) 180 min nahi. PLACEBO: B50a, par har event 7 din aage (same weekday + ghanta, utne hi event).
export const K = 150, NOBS = 96, ALPHA = 0.01, DS = 20, DSMIN = 5, F1 = 180, F2 = 360, SHIFT = 7 * 86400;

export function lmThreshold(n = NOBS, alpha = ALPHA) {
  const c = Math.sqrt(2 / Math.PI), s = Math.sqrt(2 * Math.log(n));
  const Cn = s / c - (Math.log(Math.PI) + Math.log(Math.log(n))) / (2 * c * s), Sn = 1 / (c * s);
  return Cn + (-Math.log(-Math.log(1 - alpha))) * Sn;
}

export function m15(M) {
  if (M._m15) return M._m15;
  const bt = [], h = [], l = [], c = [];
  let cur = -1;
  for (let i = 0; i < M.n; i++) { const b = Math.floor(M.t[i] / 900);
    if (b !== cur) { bt.push(b * 900); h.push(M.h[i]); l.push(M.l[i]); c.push(M.c[i]); cur = b; }
    else { const k = bt.length - 1; if (M.h[i] > h[k]) h[k] = M.h[i]; if (M.l[i] < l[k]) l[k] = M.l[i]; c[k] = M.c[i]; } }
  return (M._m15 = { bt, h, l, c, n: bt.length });
}

export function jumps(M, opt = {}) {
  const k = opt.K || K, thr = lmThreshold(opt.n || NOBS, opt.alpha || ALPHA);
  const B = m15(M), N = B.n, rs = new Float64Array(N), L = new Float64Array(N).fill(NaN);
  const buf = Array.from({ length: 96 }, () => []); let gSum = 0, gCnt = 0;
  const ev = [];
  for (let j = 1; j < N; j++) {
    const r = Math.log(B.c[j] / B.c[j - 1]), s = Math.floor(B.bt[j] / 900) % 96, bs = buf[s];
    let f = NaN;
    if (bs.length >= DSMIN && gCnt > 0) { const m = bs.reduce((x, y) => x + y, 0) / bs.length; f = Math.max(0.2, m / (gSum / gCnt)); }
    rs[j] = isNaN(f) ? NaN : r / f;
    bs.push(Math.abs(r)); gSum += Math.abs(r); gCnt++; if (bs.length > DS) { const x = bs.shift(); gSum -= x; gCnt--; }
    if (j < k + 1 || isNaN(rs[j])) continue;
    let bv = 0, ok = true;
    for (let m = j - k + 2; m <= j - 1; m++) { if (isNaN(rs[m]) || isNaN(rs[m - 1])) { ok = false; break; } bv += Math.abs(rs[m]) * Math.abs(rs[m - 1]); }
    if (!ok || bv <= 0) continue;
    L[j] = rs[j] / Math.sqrt(bv / (k - 2));
    if (Math.abs(L[j]) > thr) ev.push({ t: B.bt[j] + 900, d: Math.sign(L[j]), L: +L[j].toFixed(2), j });
  }
  return { ev, thr, L, B };
}

export const shiftEv = (ev, s = SHIFT) => ev.map(e => ({ ...e, t: e.t + s }));

// Clustering naap: event bar ke baad agle 12 / 24 M15 bar (3 / 6 ghante) ka range ÷ pichhle 96 bar ka ausat (H-L), aur
// jump ki disha me chaal (C_{j+12} - C_j) * d ÷ same. Placebo = 7 din pehle ka same slot bar (jahan |L| < had).
export function clusterStudy(J, from = -Infinity, to = Infinity) {
  const B = J.B, idx = new Map(B.bt.map((t, j) => [t, j]));
  const one = j => { if (j < 96 || j + 24 >= B.n) return null; let a = 0; for (let m = j - 96; m < j; m++) a += B.h[m] - B.l[m]; a /= 96; if (!(a > 0)) return null;
    const rg = n => { let hi = -1e9, lo = 1e9; for (let m = j + 1; m <= j + n; m++) { hi = Math.max(hi, B.h[m]); lo = Math.min(lo, B.l[m]); } return (hi - lo) / a; };
    return { r3: rg(12), r6: rg(24), c3: (B.c[j + 12] - B.c[j]) / a }; };
  const S = { jump: [], plac: [] };
  for (const e of J.ev) { const t0 = e.t - 900; if (t0 < from || t0 >= to) continue;
    const x = one(e.j); if (x) S.jump.push({ ...x, c3: x.c3 * e.d });
    const pj = idx.get(t0 - SHIFT); if (pj !== undefined && !(Math.abs(J.L[pj]) > J.thr)) { const y = one(pj); if (y) S.plac.push({ ...y, c3: y.c3 * e.d }); } }
  const avg = (a, f) => a.length ? +(a.reduce((x, y) => x + y[f], 0) / a.length).toFixed(2) : null;
  const med = (a, f) => { if (!a.length) return null; const s = a.map(x => x[f]).sort((x, y) => x - y); return +s[Math.floor(s.length / 2)].toFixed(2); };
  const row = a => ({ n: a.length, range3h: avg(a, 'r3'), range3hMed: med(a, 'r3'), range6h: avg(a, 'r6'), contAvg3h: avg(a, 'c3'), contPos3h: a.length ? +(100 * a.filter(x => x.c3 > 0).length / a.length).toFixed(1) : null });
  return { jump: row(S.jump), placebo: row(S.plac) };
}
