// Lab test 16 (Idea Bank 24 Dec 2026 17:13): B140 side-wise downside semivariance lot (Wang & Yan, JBF 131, 2021) — B73 (test 8 FAIL) ka sudhra roop.
// Niyam TEST SE PEHLE tay (IDEAS B140; koi optimize nahi, data dekhe bina):
//  - M5 bar = UTC 5-min bucket, close = aakhri M1 close (Dukascopy bid). r = ln(close / pichhla close)  [log — test 8 ki "$ σ = keemat ka level" galti se bachne ko]
//  - EWMA half-life 5 TRADING din = 5 x 276 M5 bar ("pichhle ~5 din"). Teen series: neeche  D = EWMA(r^2 x [r<0]), upar U = EWMA(r^2 x [r>0]), kul T = EWMA(r^2).
//    σ = sqrt(EWMA). Warm-up: pehle 5 din scalar 1.
//  - Din D+1 ka scalar kal (din D ke aakhri M5) ke σ se -> lookahead nahi. ref = 2021-2026 ke warm din ke σ ka MEDIAN (har series ka apna; poore 6 saal se — B73 jaisa "level" lookahead, log me chhota).
//  - B140 mukhya: s_BUY = min(1, refD / σD), s_SELL = min(1, refU / σU). Sirf lot (START mana NAHI), basket shuru par lock (shield.mjs sv).
//  - KUL-σ (B73b ka same-dhaancha roop, START mana nahi): dono side s = min(1, refT / σT).
//  - ULTA control: s_BUY upar-σ se, s_SELL neeche-σ se -> agar ulta bhi utna achha to "side" ki jaankari bekaar.
//  - PLACEBO: B140 ke din-wise [sBUY, sSELL] jode har saal ke andar shuffle (seed 140) -> same lot-kaat ki matra, galat din.
//  Score (README): ⭐⭐⭐ = Lab me max DD kam + net kam nahi (Exness + 6 saal), ⭐⭐⭐⭐ = WF-1 / WF-2 bhi. Placebo / ulta se behtar na ho to "side ki jaankari" saabit nahi.
// Usage: node b140.mjs   (Exness 101 din ALL + WF 60/40, phir Dukascopy 2021-2026 saal-dar-saal apna spread + $0.26, ant me kul)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

export const HL_DAYS = 5, BARS_DAY = 276;
const iso = t => new Date(t * 1000).toISOString().slice(0, 16);

export function dailySemi(M) {
  const lam = Math.pow(0.5, 1 / (HL_DAYS * BARS_DAY));
  let cur = -1, last = null, prevC = null, vD = 0, vU = 0, vT = 0, nb = 0, curDay = -1;
  const days = [];
  const push = d => days.push({ d, D: Math.sqrt(vD), U: Math.sqrt(vU), T: Math.sqrt(vT), warm: nb >= HL_DAYS * BARS_DAY });
  for (let i = 0; i < M.n; i++) {
    const b = Math.floor(M.t[i] / 300);
    if (b !== cur && cur >= 0 && last !== null) {
      if (prevC !== null) { const r = Math.log(last / prevC), r2 = r * r;
        vD = lam * vD + (1 - lam) * (r < 0 ? r2 : 0); vU = lam * vU + (1 - lam) * (r > 0 ? r2 : 0); vT = lam * vT + (1 - lam) * r2; nb++; }
      prevC = last;
    }
    const d = Math.floor(M.t[i] / 86400);
    if (d !== curDay) { if (curDay >= 0) push(curDay); curDay = d; }
    cur = b; last = M.c[i];
  }
  if (curDay >= 0) push(curDay);
  return days;
}
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
export function maps(days) {
  const w = days.filter(x => x.warm), ref = { D: med(w.map(x => x.D)), U: med(w.map(x => x.U)), T: med(w.map(x => x.T)) };
  const B = new Map(), K = new Map(), U = new Map();
  for (let k = 0; k < days.length; k++) { const x = days[k], nd = k + 1 < days.length ? days[k + 1].d : x.d + 1;
    const sD = x.warm && x.D > 0 ? Math.min(1, ref.D / x.D) : 1, sU = x.warm && x.U > 0 ? Math.min(1, ref.U / x.U) : 1, sT = x.warm && x.T > 0 ? Math.min(1, ref.T / x.T) : 1;
    B.set(nd, [sD, sU]); K.set(nd, [sT, sT]); U.set(nd, [sU, sD]); }
  return { B, K, U, ref };
}
export function shuffleByYear(map, seed = 140) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const byY = {};
  for (const [d, v] of map) { const y = new Date(d * 86400000).getUTCFullYear(); (byY[y] = byY[y] || []).push([d, v]); }
  const out = new Map();
  for (const y of Object.keys(byY)) { const arr = byY[y], vals = arr.map(x => x[1]);
    for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
    arr.forEach(([d], i) => out.set(d, vals[i])); }
  return out;
}
const avgS = (map, t0, t1) => { let n = 0, b = 0, s = 0, lowB = 0, lowS = 0;
  for (const [d, v] of map) { const t = d * 86400; if (t < t0 || t >= t1) continue; const wd = new Date(t * 1000).getUTCDay(); if (wd === 0 || wd === 6) continue;
    n++; b += v[0]; s += v[1]; if (v[0] < 0.75) lowB++; if (v[1] < 0.75) lowS++; }
  return { days: n, sBUY: +(b / Math.max(1, n)).toFixed(3), sSELL: +(s / Math.max(1, n)).toFixed(3), buyLt075: lowB, sellLt075: lowS }; };

if (import.meta.url === 'file://' + process.argv[1]) {
  const ys = [2021, 2022, 2023, 2024, 2025, 2026];
  const ALL = loadDk(ys), MP = maps(dailySemi(ALL)), P = shuffleByYear(MP.B, 140);
  console.log('DUKASCOPY all', ALL.n, 'bars', iso(ALL.t[0]), '->', iso(ALL.t[ALL.n - 1]));
  console.log('ref σ (M5 log, HL 5 din, median): neeche', MP.ref.D.toExponential(3), '| upar', MP.ref.U.toExponential(3), '| kul', MP.ref.T.toExponential(3));
  const V = [['v1.13 baseline', {}], ['B140 side-semi', { sv: { map: MP.B } }], ['KUL-σ (same)', { sv: { map: MP.K } }], ['ULTA side', { sv: { map: MP.U } }], ['PLACEBO shuffle', { sv: { map: P } }]];
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  console.log('EXNESS scalar B140', JSON.stringify(avgS(MP.B, E.t[0], E.t[E.n - 1])), '| KUL', JSON.stringify(avgS(MP.K, E.t[0], E.t[E.n - 1])));
  for (const [name, v] of V) {
    console.log(name.padEnd(16), 'ALL', JSON.stringify(fmt(runShield(E, v))));
    console.log(''.padEnd(16), 'WF-1', JSON.stringify(fmt(runShield(E, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(E, v, cut, E.n))));
  }
  const tot = {};
  for (const y of ys) {
    const t0 = Date.UTC(y, 0, 1) / 1000, t1 = Date.UTC(y + 1, 0, 1) / 1000;
    const K = loadDk([y]), K26 = { ...K, s: K.s.map(() => 0.26) };
    console.log('DUKASCOPY', y, K.n, 'bars | scalar B140', JSON.stringify(avgS(MP.B, t0, t1)), '| KUL', JSON.stringify(avgS(MP.K, t0, t1)));
    for (const [sp, KK] of [['own', K], ['0.26', K26]]) for (const [name, v] of V) {
      const r = fmt(runShield(KK, v)); console.log((name + ' ' + sp).padEnd(22), JSON.stringify(r));
      const k = name + ' | ' + sp; tot[k] = tot[k] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, maxLv: 0, worstBasket: 0 };
      tot[k].net += r.net; tot[k].worstYearDD = Math.max(tot[k].worstYearDD, r.maxDD); tot[k].hard += r.hard; tot[k].blown += r.blown; tot[k].maxLv = Math.max(tot[k].maxLv, r.maxLv); tot[k].worstBasket = Math.min(tot[k].worstBasket, r.worstBasket);
    }
  }
  for (const [k, v] of Object.entries(tot)) console.log('KUL 6 saal', k.padEnd(26), JSON.stringify(v));
}
