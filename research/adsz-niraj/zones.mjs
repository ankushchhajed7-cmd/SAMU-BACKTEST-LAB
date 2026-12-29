// Adaptive Demand & Supply Zones (ADSZ, chetasmahajan, TradingView) — page par likhe ganit se banaya.
// Script ka code is research me padha nahi gaya (original "protected"; Ghost Zones roop open-source par code page par nahi dikha).
// Page ka ganit: EffVol = slope × ATR% (saalana, √252), σ = Price × EffVol / (100 × √252)  =>  σ = slope × ATR (us timeframe ka).
//   Strong zone = Open ± σ, chaudai σ/4.   Weak zone = Open ± σ/(2√2), chaudai σ/(4φ), φ = 1.618.
//   Daily: ATR 20, slope 0.69.   Weekly: ATR 5, slope 0.68 (Monday open).
// Hamari maan: zone level ke beech me (±chaudai/2); Open ke neeche = DEMAND (BUY), upar = SUPPLY (SELL).
// ATR pichhle BAND din / hafte ka (lookahead nahi), Wilder RMA (ta.atr jaisa). Open = us din / hafte ki pehli M1 ka open.
// Din = 00:00 UTC (Exness server GMT+0). Gold: Sunday shaam ki candle Monday me jodi (chhota nakli din nahi).
export const PHI = 1.618;
export const DAY = 86400;

export function dayKeyFn(sym) {
  return t => {
    let d = Math.floor(t / DAY);
    if (sym === 'GOLD' && new Date(t * 1000).getUTCDay() === 0) d += 1; // Sunday -> Monday
    return d;
  };
}
// Monday se shuru hafta (1970-01-01 = Thursday; din 4 = Monday)
export const weekOfDay = d => Math.floor((d + 3) / 7);

function rmaAtr(H, L, C, len) {
  const n = H.length, out = new Float64Array(n).fill(NaN); let s = NaN, cnt = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    const tr = i === 0 ? H[i] - L[i] : Math.max(H[i] - L[i], Math.abs(H[i] - C[i - 1]), Math.abs(L[i] - C[i - 1]));
    if (cnt < len) { sum += tr; cnt++; if (cnt === len) { s = sum / len; out[i] = s; } }
    else { s = (s * (len - 1) + tr) / len; out[i] = s; }
  }
  return out;
}

function agg(m, keyOf) {
  const K = [], O = [], H = [], L = [], C = [];
  for (let i = 0; i < m.t.length; i++) {
    const k = keyOf(m.t[i]); const j = K.length - 1;
    if (j < 0 || K[j] !== k) { K.push(k); O.push(m.o[i]); H.push(m.h[i]); L.push(m.l[i]); C.push(m.c[i]); }
    else { if (m.h[i] > H[j]) H[j] = m.h[i]; if (m.l[i] < L[j]) L[j] = m.l[i]; C[j] = m.c[i]; }
  }
  return { K, O, H, L, C };
}

// Har din (key) ke 8 zone: {side +1 demand / -1 supply, layer DS DW WS WW, lo, hi, mid, sig (daily σ)}
export function buildZones(m, sym, opt = {}) {
  const { dLen = 20, dSlope = 0.69, wLen = 5, wSlope = 0.68 } = opt;
  const dk = dayKeyFn(sym);
  const D = agg(m, dk);
  const W = agg(m, t => weekOfDay(dk(t)));
  const dAtr = rmaAtr(D.H, D.L, D.C, dLen), wAtr = rmaAtr(W.H, W.L, W.C, wLen);
  const wIdx = new Map(); W.K.forEach((k, i) => wIdx.set(k, i));
  const byDay = new Map();
  const mk = (O, sg, layer, side) => {
    const strong = layer[1] === 'S';
    const mid = strong ? O - side * sg : O - side * sg / (2 * Math.SQRT2);
    const half = strong ? sg / 8 : sg / (8 * PHI);
    return { side, layer, lo: mid - half, hi: mid + half, mid, open: O };
  };
  for (let i = 1; i < D.K.length; i++) {
    const a = dAtr[i - 1]; if (!(a > 0)) continue;
    const sD = dSlope * a, Od = D.O[i];
    const z = [];
    for (const side of [1, -1]) { z.push(mk(Od, sD, 'DS', side)); z.push(mk(Od, sD, 'DW', side)); }
    const wi = wIdx.get(weekOfDay(D.K[i]));
    let sW = NaN;
    if (wi > 0 && wAtr[wi - 1] > 0) {
      sW = wSlope * wAtr[wi - 1]; const Ow = W.O[wi];
      for (const side of [1, -1]) { z.push(mk(Ow, sW, 'WS', side)); z.push(mk(Ow, sW, 'WW', side)); }
    }
    byDay.set(D.K[i], { open: Od, sD, sW, zones: z, full: !isNaN(sW) });
  }
  return { byDay, dayKey: dk };
}
