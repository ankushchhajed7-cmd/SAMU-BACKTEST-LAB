// "Confluence by Niraj" (TradingView Pine v6, © NSFX, CC BY-NC-SA 4.0) — signal logic ka port.
// Sirf personal research ke liye (license: NonCommercial). Bechne wale EA / app me nahi.
// Pine ke default inputs: RSI 14, Kalman fast/slow (Q 0.001, R 0.01, slow R x 45/9),
// ARSI 14 + Kalman signal (0.01 / 0.10), Supertrend ATR 14 x 2.0, swing 5, ATR 14,
// SL = min(structure + 0.25 ATR, 1.5 ATR), TP 1R / 2R / 3R, confluence window 5.
// HTF filter (4H) aur ADX filter default band. Signal bar ke close par banta hai.

const NA = NaN;
const isna = Number.isNaN;

// Pine ta.rma: pehli value = pichhle `len` (sab non-na) ka SMA, phir alpha = 1/len.
export function rma(src, len) {
  const out = new Float64Array(src.length).fill(NA);
  let prev = NA;
  for (let i = 0; i < src.length; i++) {
    if (isna(prev)) {
      if (i >= len - 1) {
        let s = 0, ok = true;
        for (let k = i - len + 1; k <= i; k++) { if (isna(src[k])) { ok = false; break; } s += src[k]; }
        if (ok) prev = s / len;
      }
    } else {
      const x = isna(src[i]) ? 0 : src[i]; // Pine: alpha*src + (1-alpha)*nz(sum[1]); src na -> na
      prev = isna(src[i]) ? NA : (x + (len - 1) * prev) / len;
    }
    out[i] = prev;
  }
  return out;
}

// Pine ta.rsi(close, len)
export function rsi(c, len) {
  const n = c.length, up = new Float64Array(n).fill(NA), dn = new Float64Array(n).fill(NA);
  for (let i = 1; i < n; i++) { const d = c[i] - c[i - 1]; up[i] = Math.max(d, 0); dn[i] = Math.max(-d, 0); }
  const ru = rma(up, len), rd = rma(dn, len), out = new Float64Array(n).fill(NA);
  for (let i = 0; i < n; i++) {
    if (isna(ru[i]) || isna(rd[i])) continue;
    out[i] = rd[i] === 0 ? 100 : ru[i] === 0 ? 0 : 100 - 100 / (1 + ru[i] / rd[i]);
  }
  return out;
}

export function atr(h, l, c, len) {
  const n = c.length, tr = new Float64Array(n);
  for (let i = 0; i < n; i++) tr[i] = i === 0 ? h[i] - l[i] : Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1]));
  return rma(tr, len);
}

function highest(src, len, i) { if (i < len - 1) return NA; let m = -Infinity; for (let k = i - len + 1; k <= i; k++) { if (isna(src[k])) return NA; if (src[k] > m) m = src[k]; } return m; }
function lowest(src, len, i) { if (i < len - 1) return NA; let m = Infinity; for (let k = i - len + 1; k <= i; k++) { if (isna(src[k])) return NA; if (src[k] < m) m = src[k]; } return m; }

// f_arsi(len)
export function arsiCalc(c, len) {
  const n = c.length, u = new Float64Array(n), l = new Float64Array(n), diff = new Float64Array(n).fill(NA);
  for (let i = 0; i < n; i++) { u[i] = highest(c, len, i); l[i] = lowest(c, len, i); }
  for (let i = 0; i < n; i++) {
    const r = u[i] - l[i];
    const d = i > 0 ? c[i] - c[i - 1] : NA;
    const cu = i > 0 && u[i] > u[i - 1]; // na comparison = false
    const cl = i > 0 && l[i] < l[i - 1];
    diff[i] = cu ? r : cl ? -r : d;
  }
  const absd = diff.map(x => isna(x) ? NA : Math.abs(x));
  const num = rma(diff, len), den = rma(absd, len);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = (!isna(den[i]) && den[i] !== 0) ? num[i] / den[i] * 50 + 50 : 50;
  return out;
}

function kalman(src, procN, measN) {
  const out = new Float64Array(src.length); let est = NA, cov = 1.0;
  for (let i = 0; i < src.length; i++) {
    if (isna(est)) est = src[i];
    cov = cov + procN; const g = cov / (cov + measN);
    est = est + g * (src[i] - est); cov = (1 - g) * cov; out[i] = est;
  }
  return out;
}

// Bars: {t,o,h,l,c} arrays (5m). htf: optional {fast,slow,arsi,rsi} arrays already aligned per 5m bar
// (pichhli band 4H candle ki value), opts.htf = true to apply filter.
export function signals(B, opts = {}) {
  const { useHtf = false, htf = null, swingLen = 5, win = 5 } = opts;
  const { o, h, l, c } = B, n = c.length;
  const rsiV = rsi(c, 14);
  // Kalman RSI fast / slow (exact Pine order)
  const fast = new Float64Array(n).fill(NA), slow = new Float64Array(n).fill(NA);
  let fX = NA, fP = 1.0, sX = NA, sP = 1.0; const Q = 0.001, R = 0.01, ratio = Math.trunc(45 / 9);
  for (let i = 0; i < n; i++) {
    const fK = fP / (fP + R);
    const fb = isna(fX) ? rsiV[i] : fX; fX = fb + fK * (rsiV[i] - fb); fP = (1 - fK) * fP + Q;
    const sK = sP / (sP + R * ratio);
    const sb = isna(sX) ? rsiV[i] : sX; sX = sb + sK * (rsiV[i] - sb); sP = (1 - sK) * sP + Q;
    fast[i] = fX; slow[i] = sX;
  }
  const atrV = atr(h, l, c, 14);
  const arsi = arsiCalc(c, 14);
  const arsiSig = kalman(arsi, 0.01, 0.10);
  const ad = new Float64Array(n).fill(NA); for (let i = 1; i < n; i++) ad[i] = Math.abs(arsi[i] - arsi[i - 1]);
  const arsiAtr = rma(ad, 14);
  const merged = new Float64Array(n).fill(NA);
  let st = NA, trendUp = true;
  for (let i = 0; i < n; i++) {
    const ub = arsi[i] + 2.0 * arsiAtr[i], lb = arsi[i] - 2.0 * arsiAtr[i];
    const prevSt = st, prevUp = trendUp;
    if (isna(prevSt)) { st = ub; trendUp = true; }
    else {
      if (arsi[i] > prevSt) trendUp = true; else if (arsi[i] < prevSt) trendUp = false; else trendUp = prevUp;
      // math.max/min with na -> na in Pine
      st = trendUp ? (isna(lb) ? NA : Math.max(lb, prevSt)) : (isna(ub) ? NA : Math.min(ub, prevSt));
    }
    merged[i] = isna(st) ? arsiSig[i] : (arsiSig[i] + st) / 2;
  }
  const out = []; // {i, dir, swingLow, swingHigh, atr1, entryChart}
  let lastSH = NA, lastSL = NA, lastSHBar = NA, lastSLBar = NA, procH = NA, procL = NA, trend3 = 0;
  let bsB1 = 9999, bsS1 = 9999, bsB2 = 9999, bsS2 = 9999, bsB3 = 9999, bsS3 = 9999;
  let prevBullConf = null, prevBearConf = null;
  const L = swingLen;
  const stats = { s1b: 0, s1s: 0, s2b: 0, s2s: 0, s3b: 0, s3s: 0, both: 0 };
  for (let i = 0; i < n; i++) {
    const hb = useHtf && htf;
    const gt = (a, b) => !isna(a) && !isna(b) && a > b, lt = (a, b) => !isna(a) && !isna(b) && a < b;
    const le = (a, b) => !isna(a) && !isna(b) && a <= b, ge = (a, b) => !isna(a) && !isna(b) && a >= b;
    const rawBull1 = i >= 2 && gt(fast[i - 1], slow[i - 1]) && le(fast[i - 2], slow[i - 2]);
    const rawBear1 = i >= 2 && lt(fast[i - 1], slow[i - 1]) && ge(fast[i - 2], slow[i - 2]);
    const htfBull1 = hb ? gt(htf.fast[i], htf.slow[i]) : true, htfBear1 = hb ? lt(htf.fast[i], htf.slow[i]) : true;
    const bull1 = rawBull1 && htfBull1, bear1 = rawBear1 && htfBear1;
    const rawBull2 = i >= 2 && gt(arsi[i - 1], merged[i - 1]) && le(arsi[i - 2], merged[i - 2]);
    const rawBear2 = i >= 2 && lt(arsi[i - 1], merged[i - 1]) && ge(arsi[i - 2], merged[i - 2]);
    const bull2 = rawBull2 && (hb ? ge(htf.arsi[i], 50) : true), bear2 = rawBear2 && (hb ? lt(htf.arsi[i], 50) : true);
    const okB3 = hb ? gt(htf.rsi[i], 50) : true, okS3 = hb ? lt(htf.rsi[i], 50) : true;
    // pivots
    if (i >= 2 * L) {
      const cH = h[i - L], cL = l[i - L]; let okH = true, okL = true;
      for (let k = 0; k <= L - 1; k++) { if (h[i - k] >= cH) okH = false; if (l[i - k] <= cL) okL = false; }
      for (let k = L + 1; k <= 2 * L; k++) { if (h[i - k] > cH) okH = false; if (l[i - k] < cL) okL = false; }
      if (okH) { lastSH = cH; lastSHBar = i - L; }
      if (okL) { lastSL = cL; lastSLBar = i - L; }
    }
    const breakUp = !isna(lastSH) && c[i] > lastSH && okB3 && (isna(procH) || lastSHBar !== procH);
    const breakDn = !isna(lastSL) && c[i] < lastSL && okS3 && (isna(procL) || lastSLBar !== procL);
    if (breakUp) { procH = lastSHBar; trend3 = 1; }
    if (breakDn) { procL = lastSLBar; trend3 = -1; }
    bsB1 = bull1 ? 0 : bsB1 + 1; bsS1 = bear1 ? 0 : bsS1 + 1;
    bsB2 = bull2 ? 0 : bsB2 + 1; bsS2 = bear2 ? 0 : bsS2 + 1;
    bsB3 = breakUp ? 0 : bsB3 + 1; bsS3 = breakDn ? 0 : bsS3 + 1;
    if (bull1) stats.s1b++; if (bear1) stats.s1s++; if (bull2) stats.s2b++; if (bear2) stats.s2s++; if (breakUp) stats.s3b++; if (breakDn) stats.s3s++;
    const bullConf = bsB1 <= win && bsB2 <= win && bsB3 <= win;
    const bearConf = bsS1 <= win && bsS2 <= win && bsS3 <= win;
    const longSig = bullConf && prevBullConf === false;
    const shortSig = bearConf && prevBearConf === false;
    prevBullConf = bullConf; prevBearConf = bearConf;
    if (longSig && shortSig) stats.both++;
    const atr1 = i > 0 && !isna(atrV[i - 1]) ? atrV[i - 1] : atrV[i];
    if (i < 1 || isna(atr1)) continue;
    const entry = c[i - 1];
    if (longSig) {
      const cap = atr1 * 1.5; const sd = isna(lastSL) ? NA : entry - (lastSL - atr1 * 0.25);
      const risk = (isna(sd) || sd <= 0) ? cap : Math.min(sd, cap);
      out.push({ i, dir: 1, entryChart: entry, risk });
    }
    if (shortSig) {
      const cap = atr1 * 1.5; const sd = isna(lastSH) ? NA : (lastSH + atr1 * 0.25) - entry;
      const risk = (isna(sd) || sd <= 0) ? cap : Math.min(sd, cap);
      out.push({ i, dir: -1, entryChart: entry, risk });
    }
    // random ke liye: dono disha ka risk har signal par chahiye -> run.mjs me alag nikaala
    if (longSig || shortSig) {
      const last = out[out.length - 1];
      const capB = atr1 * 1.5, sdB = isna(lastSL) ? NA : entry - (lastSL - atr1 * 0.25);
      const capS = atr1 * 1.5, sdS = isna(lastSH) ? NA : (lastSH + atr1 * 0.25) - entry;
      const rB = (isna(sdB) || sdB <= 0) ? capB : Math.min(sdB, capB);
      const rS = (isna(sdS) || sdS <= 0) ? capS : Math.min(sdS, capS);
      for (const s of out.slice(-2)) if (s.i === i) { s.riskBuy = rB; s.riskSell = rS; }
      void last;
    }
  }
  return { sig: out, stats, fast, slow, arsi, merged };
}

// HTF (4H, UTC 00/04/08...) values: pichhli band 4H candle ki rma(rsi,9), rma(rsi,45), arsi(14), rsi(14).
export function htfAligned(B5, H) {
  const r = rsi(H.c, 14);
  const f = rma(r, 9), s = rma(r, 45), a = arsiCalc(H.c, 14);
  const n = B5.t.length, out = { fast: new Float64Array(n).fill(NA), slow: new Float64Array(n).fill(NA), arsi: new Float64Array(n).fill(NA), rsi: new Float64Array(n).fill(NA) };
  let j = 0; // H index of the 4H bar containing B5.t[i]
  for (let i = 0; i < n; i++) {
    const tb = Math.floor(B5.t[i] / 14400) * 14400;
    while (j < H.t.length - 1 && H.t[j + 1] <= tb) j++;
    // H.t[j] == tb normally; use j-1 (pichhli band)
    const k = H.t[j] === tb ? j - 1 : (H.t[j] < tb ? j : j - 1);
    if (k >= 0) { out.fast[i] = f[k]; out.slow[i] = s[k]; out.arsi[i] = a[k]; out.rsi[i] = r[k]; }
  }
  return out;
}
