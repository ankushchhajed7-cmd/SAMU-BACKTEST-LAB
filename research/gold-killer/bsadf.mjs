// B58 (11 Dec 2026, Idea Bank 17:13 run) — BSADF "explosive daur" gauge (Phillips-Shi-Yu 2015 backward sup ADF), gold D1.
// Niyam TEST SE PEHLE tay (data dekhe bina):
//  - y = ln(D1 close), D1 = UTC din ka aakhri M1 bid close (Dukascopy 2021-01 -> 2026-12; Lab data/dukascopy).
//  - ADF (constant + 1 lag): dy_t = a + b*y_{t-1} + c*dy_{t-1} + e ; stat = b / se(b).
//  - BSADF_t = max ADF stat over windows [s, t], s = t-W+1 ... t-r0+1  (rolling W = 120 din, sabse chhoti window r0 = 20 din).
//  - cv = 95% quantile of BSADF for random walk (Monte Carlo 2000, same W / r0, seed fixed) -> "explosive" = BSADF > cv.
//  - Zone = 2 din lagaatar explosive se shuru, BSADF < cv par band. Disha = sign(ln C_t - ln C_{t-20}).
//  - Gate agle din (D+1) se lagta (D ka close dekh ke) — lookahead nahi. Pehle W din (2021 ke ~6 mahine) gate nahi (history nahi).
import fs from 'node:fs';
import zlib from 'node:zlib';

export const W = 120, R0 = 20, LAG = 1;

function adf(y, s, t) {   // y[s..t], returns t-stat of b
  // regress dy_k on [1, y_{k-1}, dy_{k-1}] for k = s+2 .. t
  let n = 0, S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Sy = [0, 0, 0], syy = 0;
  for (let k = s + 2; k <= t; k++) {
    const x = [1, y[k - 1], y[k - 1] - y[k - 2]], d = y[k] - y[k - 1];
    for (let i = 0; i < 3; i++) { Sy[i] += x[i] * d; for (let j = 0; j < 3; j++) S[i][j] += x[i] * x[j]; }
    syy += d * d; n++;
  }
  if (n < 8) return -Infinity;
  const inv = inv3(S); if (!inv) return -Infinity;
  const beta = [0, 1, 2].map(i => inv[i][0] * Sy[0] + inv[i][1] * Sy[1] + inv[i][2] * Sy[2]);
  let sse = syy - (beta[0] * Sy[0] + beta[1] * Sy[1] + beta[2] * Sy[2]);
  const s2 = Math.max(1e-30, sse / (n - 3));
  return beta[1] / Math.sqrt(s2 * inv[1][1]);
}
function inv3(m) {
  const [a, b, c] = m[0], [d, e, f] = m[1], [g, h, i] = m[2];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-30) return null;
  return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
}
export function bsadfAt(y, t) {
  let best = -Infinity;
  for (let s = Math.max(0, t - W + 1); s <= t - R0 + 1; s++) { const v = adf(y, s, t); if (v > best) best = v; }
  return best;
}
export function critical(sims = 2000, q = 0.95, seed = 11) {
  let st = seed; const rnd = () => (st = (st * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const v = [];
  for (let k = 0; k < sims; k++) { const y = [0]; for (let i = 1; i < W; i++) y.push(y[i - 1] + gauss()); v.push(bsadfAt(y, W - 1)); }
  v.sort((a, b) => a - b); return v[Math.floor(q * (sims - 1))];
}
// Dukascopy saare saal -> D1 (UTC din) closes
export function dailyDk(years = [2021, 2022, 2023, 2024, 2025, 2026]) {
  const day = [], close = [];
  for (const yr of years) {
    const L = zlib.gunzipSync(fs.readFileSync(new URL(`../../data/dukascopy/XAUUSD_M1_${yr}.csv.gz`, import.meta.url))).toString().split('\n');
    for (let i = 1; i < L.length; i++) { const p = L[i].split('\t'); if (p.length < 9) continue; const d = Math.floor(+p[0] / 86400);
      if (day.length && d === day[day.length - 1]) close[close.length - 1] = +p[4]; else if (!day.length || d > day[day.length - 1]) { day.push(d); close.push(+p[4]); } }
  }
  return { day, close };
}
// gate: Map(utcDayNumber -> +1 / -1 explosive disha, jo us din lagu ho). shift = placebo (zone sequence ko N trading din aage khiskao).
export function gate(D, cv, shift = 0) {
  const y = D.close.map(Math.log), n = y.length, bs = new Array(n).fill(NaN), z = new Array(n).fill(0);
  for (let t = W - 1; t < n; t++) bs[t] = bsadfAt(y, t);
  let on = false, run = 0;
  for (let t = W - 1; t < n; t++) {
    const ex = bs[t] > cv; run = ex ? run + 1 : 0;
    if (!on && run >= 2) on = true; else if (on && !ex) on = false;
    if (on) z[t] = Math.sign(y[t] - y[Math.max(0, t - 20)]) || 1;
  }
  const m = new Map();
  for (let t = 0; t + 1 < n; t++) { const v = z[((t - shift) % n + n) % n]; if (v) m.set(D.day[t + 1], v); }
  return { map: m, bs, z };
}
