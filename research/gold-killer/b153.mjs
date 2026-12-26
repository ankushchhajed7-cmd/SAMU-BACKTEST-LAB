// Lab test 18 (Idea Bank 26 Dec 2026 17:13): B153 weekend-khidki exit — "Shukravaar 20:00 UTC par L >= 6 wali basket band"
// + count-matched random-exit control + B158 "kata phir TP chhua?" column + B165 sasta naap (equity DD >= 13.5% kitni baar).
// Niyam TEST SE PEHLE tay (IDEAS B153 status line, 25 Dec 17:13 / 23:13 sujhaav; data dekhe bina, koi optimize nahi):
//  W1 mukhya: har Shukravaar (UTC) pehla bar >= 20:00 UTC par jis side ka normal level >= 6 ho, wo poori side (deep samet) bar ke OPEN par band.
//     Baaki v1.13 same (START / TP / hard / NET). Shukravaar 20:00 ke baad koi START nahi hota (17:00 UTC wala window 18:00 tak).
//  W2 jaanch: same par level >= 8 (sirf deep-bounce wali basket).
//  RANDOM control (B104): har saal utne hi din jitne us saal Shukravaar, par random Somvaar-Guruvaar (UTC) 20:00 par wahi W1 niyam (L >= 6),
//     seed 1531 / 1532 / 1533 -> "weekend" ki khaas baat hai ya bas "L6+ basket kabhi bhi kaato" jaisa?
//  B158 column: W1 me kati har basket ka v1.13 baseline me (same side + same shuru samay) aakhri nateeja — TP / NET / HARD / BLOWN, $ farak.
//  B165 naap: v1.13 ki har ghante equity DD % (peak se) — 13.5% paar ke episode (naya peak par reset), saal-wise.
//  Score (README): ⭐⭐⭐ = Exness max DD kam + net kam nahi AUR 6 saal sabse bura saal-DD kam + net kam nahi AUR random se saaf behtar
//  (~$10k shor had, test 9); ⭐⭐⭐⭐ = Exness WF-1 / WF-2 bhi.
// Usage: node b153.mjs
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
const wd = d => new Date(d * 86400000).getUTCDay();
const yr = d => new Date(d * 86400000).getUTCFullYear();
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const daysOf = M => { const s = new Set(); for (let i = 0; i < M.n; i++) s.add(Math.floor(M.t[i] / 86400)); return [...s].sort((a, b) => a - b); };
const friMap = days => { const m = new Map(); for (const d of days) if (wd(d) === 5) m.set(d, 1200); return m; };
function randMap(days, seed) {   // har saal: Shukravaar ki ginti jitne random Som-Guru din, 20:00 UTC
  const r = rng(seed), m = new Map(), by = {};
  for (const d of days) { const y = yr(d); (by[y] = by[y] || { fri: 0, pool: [] }); if (wd(d) === 5) by[y].fri++; else if (wd(d) >= 1 && wd(d) <= 4) by[y].pool.push(d); }
  for (const y of Object.keys(by)) { const p = [...by[y].pool];
    for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < Math.min(p.length, by[y].fri); i++) m.set(p[i], 1200); }
  return m;
}
const isBad = b => b.why === 'HARD' || b.why === 'BLOWN';
function ddEpisodes(R, th = 13.5) { let n = 0, on = false, mx = 0; for (const x of R) { if (x > mx) mx = x; if (!on && x >= th) { n++; on = true; } if (on && x === 0) on = false; } return { ep: n, maxPct: +mx.toFixed(1) }; }
// B158: kati basket (W1) -> baseline me same side + same t0 wali basket ka nateeja
function b158(cutRun, baseRun) {
  const cuts = cutRun.baskets.filter(b => b.why === 'WEXIT'), idx = new Map(baseRun.baskets.map(b => [b.d + ':' + b.t0, b]));
  const o = { cuts: cuts.length, matched: 0, base: {}, cutPL: 0, basePL: 0, baseBad: 0, list: [] };
  for (const c of cuts) { o.cutPL += c.pl; const b = idx.get(c.d + ':' + c.t0);
    if (!b) { o.list.push({ t: iso(c.t), side: c.d > 0 ? 'BUY' : 'SELL', lv: c.lv, cut: Math.round(c.pl), base: 'na' }); continue; }
    o.matched++; o.basePL += b.pl; const k = b.why === 'NET' ? (b.pl >= 0 ? 'NET+' : 'NET-') : b.why; o.base[k] = (o.base[k] || 0) + 1; if (isBad(b)) o.baseBad++;
    o.list.push({ t: iso(c.t), side: c.d > 0 ? 'BUY' : 'SELL', lv: c.lv, cut: Math.round(c.pl), base: k, basePL: Math.round(b.pl), baseLv: b.lv }); }
  o.cutPL = Math.round(o.cutPL); o.basePL = Math.round(o.basePL); return o;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const ys = [2021, 2022, 2023, 2024, 2025, 2026];
  const mkV = days => { const F = friMap(days); return [['v1.13 baseline', {}],
    ['W1 Fri20 L6+ band', { wx: { map: F, from: 6 } }],
    ['W2 Fri20 L8+ band', { wx: { map: F, from: 8 } }],
    ...[1531, 1532, 1533].map((s, i) => [`RAND${i + 1} MonThu L6+`, { wx: { map: randMap(days, s), from: 6 } }])]; };

  // ---- Exness 101 din
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6), VE = mkV(daysOf(E));
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10), '| Shukravaar', VE[1][1].wx.map.size);
  let eBase = null;
  for (const [name, v] of VE) {
    const all = runShield(E, v); if (!eBase) eBase = all;
    console.log(name.padEnd(20), 'ALL', JSON.stringify((({ R, ...x }) => x)(fmt(all))));
    console.log(''.padEnd(20), 'WF-1', JSON.stringify(fmt(runShield(E, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(E, v, cut, E.n))));
    if (name.startsWith('W1')) console.log(''.padEnd(20), 'B158 (Exness)', JSON.stringify(b158(all, eBase)));
    if (name === 'v1.13 baseline') console.log(''.padEnd(20), 'B165 naap (Exness) DD>=13.5% episode', JSON.stringify(ddEpisodes(all.R)));
  }

  // ---- 6 saal, saal-dar-saal ($10k har saal alag)
  const tot = {}, B158 = { cuts: 0, matched: 0, base: {}, cutPL: 0, basePL: 0, baseBad: 0, list: [] }, dd = {};
  let badTot = 0;
  for (const y of ys) {
    const K = loadDk([y]), K26 = { ...K, s: K.s.map(() => 0.26) }, V = mkV(daysOf(K));
    console.log('DUKASCOPY', y, K.n, 'bars', iso(K.t[0]), '->', iso(K.t[K.n - 1]), '| Shukravaar', V[1][1].wx.map.size, '| random din', V[3][1].wx.map.size);
    for (const [sp, KK] of [['own', K], ['0.26', K26]]) { let base = null;
      for (const [name, v] of V) {
        const r = runShield(KK, v), f = fmt(r), key = sp + '|' + name; if (!base) base = r;
        const T = tot[key] = tot[key] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, maxLv: 0, wxCut: 0, wxLoss: 0, yrs: {} };
        T.net += f.net; T.worstYearDD = Math.max(T.worstYearDD, f.maxDD); T.hard += f.hard; T.blown += f.blown; T.maxLv = Math.max(T.maxLv, f.maxLv); T.wxCut += f.wxCut || 0; T.wxLoss += f.wxLoss || 0; T.yrs[y] = f.net;
        console.log(sp.padEnd(5), name.padEnd(20), JSON.stringify({ net: f.net, maxDD: f.maxDD, hard: f.hard, blown: f.blown, maxLv: f.maxLv, worstBasket: f.worstBasket, baskets: f.baskets, tp: f.tp, UI: f.UI, wxCut: f.wxCut, wxLoss: f.wxLoss }));
        if (sp === 'own' && name === 'v1.13 baseline') { dd[y] = ddEpisodes(r.R); badTot += r.baskets.filter(isBad).length; }
        if (sp === 'own' && name.startsWith('W1')) { const o = b158(r, base); B158.cuts += o.cuts; B158.matched += o.matched; B158.cutPL += o.cutPL; B158.basePL += o.basePL; B158.baseBad += o.baseBad;
          for (const [k, n] of Object.entries(o.base)) B158.base[k] = (B158.base[k] || 0) + n; B158.list.push(...o.list); }
      } }
  }
  console.log('=== 6 SAAL KUL ===');
  for (const [k, T] of Object.entries(tot)) console.log(k.padEnd(28), JSON.stringify(T));
  console.log('=== B158 (W1 kati basket ka baseline nateeja, 6 saal apna spread) ===');
  console.log(JSON.stringify({ ...B158, list: undefined, baselineHardBlownTotal: badTot }));
  console.log('list', JSON.stringify(B158.list));
  console.log('=== B165 naap: v1.13 equity DD >= 13.5% episode (saal-wise, $10k har saal) ===', JSON.stringify(dd));
}
