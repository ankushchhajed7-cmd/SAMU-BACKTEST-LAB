// Lab test 17 (Idea Bank 25 Dec 2026 17:13): B154 "lagaatar din ki ginti" (streak) + B146 shock card + B153 weekend-khidki naap — ek script.
// Niyam TEST SE PEHLE tay (IDEAS B154 / B146 / B153; data dekhe bina, koi optimize nahi):
//  D1 = UTC din (Ravivaar ke bar Somvaar me jode), Dukascopy bid 2021-2026. Close vs pichhla close: neeche / upar / barabar (streak toot).
//  Din d ka streak = kal (d-1) tak ke PAKKE D1 close se — aaj ka adhoora din nahi (lookahead nahi). dir -1 = lagaatar neeche, +1 = upar.
//  "Khilaaf streak" = basket ki ulti disha ka streak (BUY basket + neeche streak, SELL + upar). Bin 0 / 1 / 2 / 3 / 4+ (saath-disha = 0).
//  Shock din (B146, Kaufman): range > 3 x ATR20, ya |High - pichhla close| ya |Low - pichhla close| > 3 x ATR20 (ATR20 = pichhle 20 din ka TR ausat).
//  Weekend (B153 ka sasta roop): basket Shanivaar paar khuli rahi (Shukravaar se Somvaar).
// NAAP (v1.13 baseline, koi niyam nahi): har basket START par khilaaf-streak bin -> ginti, TP %, hard + blown, ausat / kul $ (2021-23 vs 2024-26 alag).
//  Shock: hard + blown basket me se kitni shock-din ke dauraan khuli thi vs saari basket; shuffle control (har saal same ginti random shock din, 500 baar).
// VARIANT (pehle se tay, B154 IDEAS text):
//  S1 mukhya "B154 L5+ gap 2x": khilaaf streak >= 3 -> us side normal level L5+ ka gap 2x (shield.mjs sg). B121 ne START samay random jaisa dikhaya,
//     isliye mukhya niyam basket ke BEECH ka.
//  S2 "B154 START mana": khilaaf streak >= 3 -> us side nayi basket nahi (shield.mjs tg).
//  RANDOM control (B104): har saal utne hi (din, side) jhande random din + random side par (seed 1541 / 1542 / 1543), S1 aur S2 dono roop me.
//  Score (README): ⭐⭐⭐ = Exness max DD kam + net kam nahi AUR 6 saal sabse bura saal-DD kam + net kam nahi AUR random se ~$10k se zyada behtar;
//  ⭐⭐⭐⭐ = Exness WF-1 / WF-2 bhi. Shock variant tabhi jab hard ka shock-hissa saari basket ke 2x se zyada aur shuffle P95 se upar (warna sirf naap).
// Usage: node b154.mjs
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
const dayKey = t => { const d = Math.floor(t / 86400), wd = new Date(d * 86400000).getUTCDay(); return wd === 0 ? d + 1 : d; };

export function dailyBars(M) {
  const D = []; let cur = null;
  for (let i = 0; i < M.n; i++) { const k = dayKey(M.t[i]);
    if (!cur || cur.d !== k) { cur = { d: k, o: M.o[i], h: M.h[i], l: M.l[i], c: M.c[i] }; D.push(cur); }
    else { if (M.h[i] > cur.h) cur.h = M.h[i]; if (M.l[i] < cur.l) cur.l = M.l[i]; cur.c = M.c[i]; } }
  return D;
}
// streak[d] (us din ke shuru par jaana hua) + shock din set
export function streakAndShock(D) {
  const S = new Map(), shock = new Set(); let dir = 0, len = 0; const tr = [];
  for (let k = 0; k < D.length; k++) {
    const x = D[k], nextD = k + 1 < D.length ? D[k + 1].d : x.d + 1;
    if (k > 0) { const p = D[k - 1].c, sgn = x.c > p ? 1 : x.c < p ? -1 : 0;
      if (sgn === 0) { dir = 0; len = 0; } else if (sgn === dir) len++; else { dir = sgn; len = 1; }
      const TR = Math.max(x.h - x.l, Math.abs(x.h - p), Math.abs(x.l - p));
      if (tr.length >= 20) { const atr = tr.slice(-20).reduce((a, b) => a + b, 0) / 20;
        if (x.h - x.l > 3 * atr || Math.abs(x.h - p) > 3 * atr || Math.abs(x.l - p) > 3 * atr) shock.add(x.d); }
      tr.push(TR); }
    S.set(nextD, { dir, len });
    // Ravivaar / Shanivaar ke din key bhi (Exness ya chhutti ke bar ke liye) -> agle trading din tak wahi streak
    for (let e = x.d + 1; e < nextD; e++) S.set(e, { dir, len });
  }
  return { S, shock };
}
const against = (S, b) => { const g = S.get(dayKey(b.t0)); return g && g.dir === -b.d ? g.len : 0; };
const isBad = b => b.why === 'HARD' || b.why === 'BLOWN';
const crossSat = b => { for (let d = Math.floor(b.t0 / 86400); d <= Math.floor(b.t / 86400); d++) if (new Date(d * 86400000).getUTCDay() === 6) return true; return false; };
const overlap = (b, set) => { for (let d = dayKey(b.t0); d <= dayKey(b.t); d++) if (set.has(d)) return true; return false; };

function binTable(baskets, S) {
  const bins = {};
  for (const b of baskets) { const a = against(S, b), k = a >= 4 ? '4+' : String(a);
    const z = bins[k] = bins[k] || { n: 0, tp: 0, bad: 0, sum: 0 };
    z.n++; if (b.why === 'TP' || b.why === 'DEEP_TP') z.tp++; if (isBad(b)) z.bad++; z.sum += b.pl; }
  const out = {};
  for (const k of ['0', '1', '2', '3', '4+']) { const z = bins[k]; if (!z) continue;
    out[k] = { n: z.n, tpPct: +(100 * z.tp / z.n).toFixed(1), bad: z.bad, badPer100: +(100 * z.bad / z.n).toFixed(2), avg: Math.round(z.sum / z.n), sum: Math.round(z.sum) }; }
  return out;
}
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

if (import.meta.url === 'file://' + process.argv[1]) {
  const ys = [2021, 2022, 2023, 2024, 2025, 2026];
  const ALL = loadDk(ys), DB = dailyBars(ALL), { S, shock } = streakAndShock(DB);
  console.log('DUKASCOPY all', ALL.n, 'bars', iso(ALL.t[0]), '->', iso(ALL.t[ALL.n - 1]), '| D1 din', DB.length, '| shock din', shock.size);
  const flagMap = new Map(); for (const [d, g] of S) if (g.len >= 3) flagMap.set(d, { dir: g.dir, both: false });
  const byYearFlags = {}; for (const [d] of flagMap) { const wd = new Date(d * 86400000).getUTCDay(); if (wd === 0 || wd === 6) continue; const y = new Date(d * 86400000).getUTCFullYear(); byYearFlags[y] = (byYearFlags[y] || 0) + 1; }
  console.log('streak >= 3 jhande (trading din) saal-wise', JSON.stringify(byYearFlags));
  // random control maps (count-matched, har saal)
  const tradingDays = {}; for (const x of DB) { const y = new Date(x.d * 86400000).getUTCFullYear(); (tradingDays[y] = tradingDays[y] || []).push(x.d); }
  const randMap = seed => { const r = rng(seed), m = new Map();
    for (const y of Object.keys(byYearFlags)) { const pool = [...tradingDays[y]]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      for (let i = 0; i < Math.min(pool.length, byYearFlags[y]); i++) m.set(pool[i], { dir: r() < 0.5 ? -1 : 1, both: false }); }
    return m; };
  const sgOf = m => { const mm = new Map(); for (const [d, g] of m) mm.set(d, { dir: g.dir, len: 3 }); return { map: mm, from: 5, g: 2, min: 3 }; };
  const R = [1541, 1542, 1543].map(randMap);
  const V = [['v1.13 baseline', {}],
    ['S1 B154 L5+ gap 2x', { sg: sgOf(flagMap) }],
    ['S2 B154 START mana', { tg: { map: flagMap } }],
    ...R.map((m, i) => [`RAND${i + 1} gap 2x`, { sg: sgOf(m) }]),
    ...R.map((m, i) => [`RAND${i + 1} START mana`, { tg: { map: m } }])];

  // ---- Exness 101 din
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  for (const [name, v] of V) {
    const all = runShield(E, v);
    console.log(name.padEnd(20), 'ALL', JSON.stringify(fmt(all)));
    console.log(''.padEnd(20), 'WF-1', JSON.stringify(fmt(runShield(E, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(E, v, cut, E.n))));
    if (name === 'v1.13 baseline') console.log(''.padEnd(20), 'NAAP streak bin (Exness)', JSON.stringify(binTable(all.baskets, S)));
  }

  // ---- 6 saal, saal-dar-saal ($10k har saal alag)
  const tot = {}, baseB = { early: [], late: [] };
  for (const y of ys) {
    const K = loadDk([y]), K26 = { ...K, s: K.s.map(() => 0.26) };
    console.log('DUKASCOPY', y, K.n, 'bars');
    for (const [sp, KK] of [['own', K], ['0.26', K26]]) for (const [name, v] of V) {
      const r = runShield(KK, v), f = fmt(r), key = sp + '|' + name;
      const T = tot[key] = tot[key] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, maxLv: 0, yrs: {} };
      T.net += f.net; T.worstYearDD = Math.max(T.worstYearDD, f.maxDD); T.hard += f.hard; T.blown += f.blown; T.maxLv = Math.max(T.maxLv, f.maxLv); T.yrs[y] = f.net;
      console.log(sp.padEnd(5), name.padEnd(20), JSON.stringify({ net: f.net, maxDD: f.maxDD, hard: f.hard, blown: f.blown, maxLv: f.maxLv, worstBasket: f.worstBasket, baskets: f.baskets, tp: f.tp, UI: f.UI }));
      if (sp === 'own' && name === 'v1.13 baseline') { (y <= 2023 ? baseB.early : baseB.late).push(...r.baskets); }
    }
  }
  console.log('=== 6 SAAL KUL ===');
  for (const [k, T] of Object.entries(tot)) console.log(k.padEnd(26), JSON.stringify({ net: T.net, worstYearDD: T.worstYearDD, hard: T.hard, blown: T.blown, maxLv: T.maxLv, yrs: T.yrs }));

  // ---- NAAP: streak bin, shock overlap, weekend
  console.log('=== NAAP (v1.13 baseline, apna spread) ===');
  console.log('streak bin 2021-23', JSON.stringify(binTable(baseB.early, S)));
  console.log('streak bin 2024-26', JSON.stringify(binTable(baseB.late, S)));
  const B = [...baseB.early, ...baseB.late], bad = B.filter(isBad);
  const share = (arr, set) => +(100 * arr.filter(b => overlap(b, set)).length / Math.max(1, arr.length)).toFixed(1);
  const shAll = share(B, shock), shBad = share(bad, shock);
  const shockByY = {}; for (const d of shock) { const y = new Date(d * 86400000).getUTCFullYear(); shockByY[y] = (shockByY[y] || 0) + 1; }
  const r = rng(146), sims = [];
  for (let s = 0; s < 500; s++) { const fake = new Set();
    for (const y of Object.keys(shockByY)) { const pool = tradingDays[y]; let n = 0; while (n < shockByY[y]) { const d = pool[Math.floor(r() * pool.length)]; if (!fake.has(d)) { fake.add(d); n++; } } }
    sims.push(share(bad, fake)); }
  sims.sort((a, b) => a - b);
  console.log('SHOCK din saal-wise', JSON.stringify(shockByY), '| hard+blown', bad.length, 'me shock ke dauraan khuli', shBad + '%', '| saari basket', B.length, 'me', shAll + '%',
    '| shuffle (hard+blown) P50', sims[250] + '%', 'P95', sims[474] + '%');
  const wAll = +(100 * B.filter(crossSat).length / B.length).toFixed(1), wBad = +(100 * bad.filter(crossSat).length / Math.max(1, bad.length)).toFixed(1);
  console.log('WEEKEND paar khuli: hard+blown', wBad + '%', '| saari basket', wAll + '%');
  console.log('HARD+BLOWN list:', JSON.stringify(bad.map(b => ({ t0: iso(b.t0), side: b.d > 0 ? 'BUY' : 'SELL', lv: b.lv, pl: Math.round(b.pl), hrs: +(b.min / 60).toFixed(1), streakAgainst: against(S, b), shock: overlap(b, shock), weekend: crossSat(b) }))));
}
