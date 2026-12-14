// B47 ghante-wise volatility "mausam" (intraday seasonality) — Lab test 9 (Idea Bank 14 Dec 2026 17:13).
// Niyam TEST SE PEHLE TAY (IDEAS B47; Cai-Cheung-Wong JFM 2001, Batten-Lucey 2007, Smales; koi optimize nahi):
//  - M15 bar range (High - Low) har UTC 15-min slot (96 slot / din).
//  - Din D, slot s: med_s = pichhle 20 din (sirf D se PEHLE, lookahead nahi) ke slot s ki range ka median (kam se kam 10 din ka data).
//    norm = un saare slot med ka median. f = med_s / norm, clamp [0.7, 1.5]. Data kam (< 10 din) -> f = 1.
//    Ratio hai, isliye gold ki keemat ka level (Test 8 ki galti) asar nahi karta.
//  - F[i] = M1 bar i ke M15 slot ka f (us din ke liye pehle se tay).
//  - Placebo: har din f ke 96 maan slot me random shuffle (seed 47) — same f, galat samay.
//  - Sthirta (B89 process): saal-wise slot median table ki Spearman rank corr (pichhle saal se, aur 2021-23 vs 2024-26).

const SLOTS = 96, LB = 20, MINOBS = 10, LO = 0.7, HI = 1.5;
const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };

// M15 bars: { day, slot, range, i0, i1 }
function m15(M) {
  const B = []; let cur = -1, b = null;
  for (let i = 0; i < M.n; i++) {
    const k = Math.floor(M.t[i] / 900);
    if (k !== cur) { if (b) B.push(b); cur = k; b = { day: Math.floor(M.t[i] / 86400), slot: k % SLOTS, h: M.h[i], l: M.l[i], i0: i, i1: i }; }
    else { if (M.h[i] > b.h) b.h = M.h[i]; if (M.l[i] < b.l) b.l = M.l[i]; b.i1 = i; }
  }
  if (b) B.push(b);
  for (const x of B) x.range = x.h - x.l;
  return B;
}

// F per M1 bar. opts.shuffle = seed -> placebo.
export function diurnalF(M, opts = {}) {
  const B = m15(M), F = new Float64Array(M.n).fill(1);
  const days = [...new Set(B.map(x => x.day))].sort((a, b) => a - b);
  const byDay = new Map(); for (const x of B) { if (!byDay.has(x.day)) byDay.set(x.day, []); byDay.get(x.day).push(x); }
  const hist = Array.from({ length: SLOTS }, () => []);   // har slot: [ [day, range], ... ]
  let s = opts.shuffle || 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const fDays = []; let used = 0;
  for (const d of days) {
    // pichhle 20 din (jinke paas data) — sirf d se pehle
    const f = new Array(SLOTS).fill(1), meds = new Array(SLOTS).fill(NaN);
    for (let sl = 0; sl < SLOTS; sl++) { const h = hist[sl].slice(-LB); if (h.length >= MINOBS) meds[sl] = med(h); }
    const ok = meds.filter(x => x > 0); const norm = ok.length >= 24 ? med(ok) : NaN;
    if (norm > 0) { used++; for (let sl = 0; sl < SLOTS; sl++) if (meds[sl] > 0) f[sl] = Math.min(HI, Math.max(LO, meds[sl] / norm)); }
    if (opts.shuffle && norm > 0) for (let k = SLOTS - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [f[k], f[j]] = [f[j], f[k]]; }
    for (const x of byDay.get(d)) for (let i = x.i0; i <= x.i1; i++) F[i] = f[x.slot];
    fDays.push(f);
    for (const x of byDay.get(d)) hist[x.slot].push(x.range);
  }
  let sum = 0; for (let i = 0; i < M.n; i++) sum += F[i];
  return { F, mean: sum / Math.max(1, M.n), daysWithF: used, days: days.length };
}

// Saal / hisse ka slot median table (range ka median, raw $) aur normalised (÷ median).
export function slotTable(M, t0 = -Infinity, t1 = Infinity) {
  const B = m15(M).filter(x => M.t[x.i0] >= t0 && M.t[x.i0] < t1), S = Array.from({ length: SLOTS }, () => []);
  for (const x of B) S[x.slot].push(x.range);
  const m = S.map(a => a.length >= 20 ? med(a) : NaN), n = med(m.filter(x => x > 0));
  return m.map(x => x / n);
}
const rank = a => { const idx = a.map((v, i) => [v, i]).filter(x => Number.isFinite(x[0])).sort((x, y) => x[0] - y[0]); const r = new Array(a.length).fill(NaN); idx.forEach(([, i], k) => r[i] = k); return r; };
export function spearman(a, b) {
  const keep = a.map((x, i) => Number.isFinite(x) && Number.isFinite(b[i]) ? i : -1).filter(i => i >= 0);
  const ra = rank(keep.map(i => a[i])), rb = rank(keep.map(i => b[i])), n = keep.length;
  const ma = (n - 1) / 2; let num = 0, da = 0, db = 0;
  for (let k = 0; k < n; k++) { num += (ra[k] - ma) * (rb[k] - ma); da += (ra[k] - ma) ** 2; db += (rb[k] - ma) ** 2; }
  return +(num / Math.sqrt(da * db)).toFixed(3);
}
// Top / bottom slot (UTC hh:mm) — padhne ke liye
export const slotName = sl => String(Math.floor(sl / 4)).padStart(2, '0') + ':' + String((sl % 4) * 15).padStart(2, '0');
export function topSlots(tab, n = 5) {
  const idx = tab.map((v, i) => [v, i]).filter(x => Number.isFinite(x[0])).sort((x, y) => y[0] - x[0]);
  return { high: idx.slice(0, n).map(([v, i]) => slotName(i) + ' ' + v.toFixed(2)), low: idx.slice(-n).reverse().map(([v, i]) => slotName(i) + ' ' + v.toFixed(2)) };
}
