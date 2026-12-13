// B73 (13 Dec 2026, Idea Bank 17:13 run) — Volatility targeting = "poonch ka beema" (Harvey et al. JPM 2018; Cederburg et al. JFE 2020).
// Niyam TEST SE PEHLE tay (IDEAS B73, data dekhe bina; koi optimize nahi):
//  - M5 bar = UTC 5-min bucket, close = aakhri M1 close (Dukascopy bid). r = close - pichhla close ($)  [B73a mukhya: GK ka grid $ me hai]
//    B73b: r = ln(close / pichhla close) (% chaal, Harvey jaisa).
//  - EWMA variance, half-life 20 TRADING din = 20 x 276 M5 bar (gold ~23 ghante / din). Warm-up: pehle 20 din scalar = 1.
//  - Har UTC din D ka sigma_D = din ke aakhri M5 ke baad ka sqrt(EWMA). Din D+1 ka scalar s = min(1, sigma_ref / sigma_D)
//    (pichhle din ka sigma -> lookahead nahi). sigma_ref = 2021-2026 ke saare din ke sigma_D ka MEDIAN (pehle se fix; poore 6 saal se,
//    ye ek "level" lookahead hai — IDEAS B73 ka niyam yahi tha).
//  - GK me (shield.mjs vt): s < 0.5 -> us din NAYI basket (START) nahi; warna basket ka har level lot = max(0.01, round2(lot x s)),
//    deep bounce lot = round2(0.20 x s); s basket shuru par lock (basket ke beech nahi badalta).
//  - PLACEBO: B73a ke din-wise s ko HAR SAAL ke andar shuffle (seed 73) -> same saalana average lot / utne hi START-mana din, galat din.
// Exness 101 din ke liye bhi yahi Dukascopy din-map (UTC din; Exness server = UTC).
export const HL_DAYS = 20, BARS_DAY = 276, SMIN = 0.5;

export function dailySigma(M, mode = 'usd') {
  const lam = Math.pow(0.5, 1 / (HL_DAYS * BARS_DAY));
  let cur = -1, last = null, prevC = null, v = null, nb = 0;
  const days = [];   // [{d, sig}]
  let curDay = -1;
  for (let i = 0; i < M.n; i++) {
    const b = Math.floor(M.t[i] / 300);
    if (b !== cur && cur >= 0 && last !== null) {   // M5 bar cur band
      if (prevC !== null) { const r = mode === 'log' ? Math.log(last / prevC) : last - prevC; v = v === null ? r * r : lam * v + (1 - lam) * r * r; nb++; }
      prevC = last;
    }
    const d = Math.floor(M.t[i] / 86400);
    if (d !== curDay) { if (curDay >= 0 && v !== null) days.push({ d: curDay, sig: Math.sqrt(v), warm: nb >= HL_DAYS * BARS_DAY }); curDay = d; }
    cur = b; last = M.c[i];
  }
  if (curDay >= 0 && v !== null) days.push({ d: curDay, sig: Math.sqrt(v), warm: nb >= HL_DAYS * BARS_DAY });
  return days;
}

// din -> scalar (agle din ke liye). ref = median sigma (warm din).
export function scalarMap(days) {
  const w = days.filter(x => x.warm).map(x => x.sig).sort((a, b) => a - b);
  const ref = w[Math.floor((w.length - 1) / 2)];
  const map = new Map();
  for (let k = 0; k < days.length - 1; k++) { const s = days[k].warm ? Math.min(1, ref / days[k].sig) : 1; map.set(days[k + 1].d, s); }
  // aakhri din ke baad wala din (agar data aage ho)
  const L = days[days.length - 1]; map.set(L.d + 1, L.warm ? Math.min(1, ref / L.sig) : 1);
  return { map, ref };
}

export function shuffleByYear(map, seed = 73) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const byY = {};
  for (const [d, v] of map) { const y = new Date(d * 86400000).getUTCFullYear(); (byY[y] = byY[y] || []).push([d, v]); }
  const out = new Map();
  for (const y of Object.keys(byY)) { const arr = byY[y], vals = arr.map(x => x[1]);
    for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
    arr.forEach(([d], i) => out.set(d, vals[i])); }
  return out;
}

export function stats(map, t0, t1) {   // din [t0, t1) me scalar ka average aur START-mana din (sirf hafte ke din)
  let n = 0, sum = 0, off = 0;
  for (const [d, v] of map) { const t = d * 86400; if (t < t0 || t >= t1) continue; const wd = new Date(t * 1000).getUTCDay(); if (wd === 0 || wd === 6) continue; n++; sum += v; if (v < SMIN) off++; }
  return { days: n, avgS: +(sum / Math.max(1, n)).toFixed(3), startOffDays: off };
}
