// Lab test 11 (Idea Bank 17 Dec 2026 17:13): basket ke BEECH ka niyam — B108 "chaal ki raftaar badhna" (acceleration, Ardila-Forro-Sornette).
// Sawaal (Test 10 sabak): hard basket ki SHURUAAT se pehchaan nahi hoti -> kya L5+ par basket ke KHILAAF chaal TEZ ho rahi ho
// to naye level / deep bounce rokne se hard stop kam hote hain, aur kya ye count-matched RANDOM freeze se behtar hai?
// Naap (har M1 bar i, sirf band bar i-1 tak — lookahead nahi; k = M1 bar ginti):
//   s_k   = ATR(M15,14)[i] x sqrt(k / 15)               (k bar ki chaal ka paimana)
//   rNow  = (c[i-1] - c[i-1-k]) / s_k ,  rPrev = (c[i-1-k] - c[i-1-2k]) / s_k
//   side d (+1 BUY, -1 SELL): advNow = -d x rNow (khilaaf chaal), A = -d x (rNow - rPrev) (khilaaf chaal ki raftaar ka badlaav)
// Gate menu TEST SE PEHLE tay: side ka level >= 5 aur advNow > 0 aur A >= th -> us side ka naya level + deep bounce nahi (khuli basket, TP / hard / NET same).
//   k in {30, 60, 240}, th in {1, 2}  (6 variant). Chunaav SIRF 2021-23 (apna spread) ke kul net se; 2024-26 + $0.26 + Exness 101 din = bahar.
// Placebo: same k / th, par "thakti" chaal (advNow > 0 aur A <= -th) par freeze.
// Control (B104): chune gate jitna hi L5+ samay (har saal ka mfOn %) RANDOM 30-min tukdon me freeze, 3 seed.
// Usage: node accel.mjs
import { runShield, fmt, loadDk, atr15 } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const ys = [2021, 2022, 2023, 2024, 2025, 2026];
const iso = t => new Date(t * 1000).toISOString().slice(0, 16);

export function accel(M, k) {
  const key = '_acc' + k; if (M[key]) return M[key];
  const A = atr15(M), rNow = new Float64Array(M.n), rPrev = new Float64Array(M.n);
  for (let i = 2 * k + 1; i < M.n; i++) { const s = A[i] * Math.sqrt(k / 15); if (!(s > 0)) continue;
    rNow[i] = (M.c[i - 1] - M.c[i - 1 - k]) / s; rPrev[i] = (M.c[i - 1 - k] - M.c[i - 1 - 2 * k]) / s; }
  return (M[key] = { rNow, rPrev });
}
export const gate = (M, g) => { const X = accel(M, g.k);
  return { from: 5, block: (d, i) => { const adv = -d * X.rNow[i], a = -d * (X.rNow[i] - X.rPrev[i]); return adv > 0 && (g.placebo ? a <= -g.th : a >= g.th); } }; };
const hash = (x) => { x = (x ^ 61) ^ (x >>> 16); x = x + (x << 3); x = x ^ (x >>> 4); x = Math.imul(x, 0x27d4eb2d); x = x ^ (x >>> 15); return (x >>> 0) / 4294967296; };
export const randGate = (f, seed) => ({ from: 5, block: (d, i, t) => hash(Math.floor(t / 1800) * 7 + (d > 0 ? 1 : 2) + seed * 1000003) < f });

const MENU = [];
for (const k of [30, 60, 240]) for (const th of [1, 2]) MENU.push([`k${k} th${th}`, { k, th }]);
const med = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.floor((s.length - 1) / 2)].toFixed(2); };
const pct = (a, f) => a.length ? +(100 * a.filter(f).length / a.length).toFixed(0) : null;
const idxAt = (M, t) => { let lo = 0, hi = M.n - 1, r = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (M.t[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; };

if (import.meta.url === 'file://' + process.argv[1]) {
  const Ms = {}; for (const y of ys) Ms[y] = loadDk([y]);
  // 1) NAAP: v1.13 ki har L5+ basket — L5 bharne ke samay advNow / A (k 60 / 240): hard-blown vs baaki
  const rows = [];
  for (const y of ys) { const M = Ms[y], r = runShield(M, {});
    for (const b of r.baskets) { if (!b.t5) continue; const i = idxAt(M, b.t5) + 1; if (i >= M.n) continue; const o = { y, hard: b.why === 'HARD' || b.why === 'BLOWN', pl: b.pl };
      for (const k of [60, 240]) { const X = accel(M, k); o['adv' + k] = -b.d * X.rNow[i]; o['A' + k] = -b.d * (X.rNow[i] - X.rPrev[i]); } rows.push(o); } }
  for (const [tag, f] of [['2021-23', x => x.y <= 2023], ['2024-26', x => x.y >= 2024]]) for (const h of [true, false]) {
    const R = rows.filter(x => f(x) && x.hard === h);
    console.log('NAAP L5', tag, h ? 'HARD/BLOWN' : 'baaki     ', 'n', R.length, '| adv60', med(R.map(x => x.adv60)), 'A60', med(R.map(x => x.A60)), 'A60>=1', pct(R, x => x.adv60 > 0 && x.A60 >= 1) + '%',
      '| adv240', med(R.map(x => x.adv240)), 'A240', med(R.map(x => x.A240)), 'A240>=1', pct(R, x => x.adv240 > 0 && x.A240 >= 1) + '%', '| avg P/L', R.length ? Math.round(R.reduce((s, x) => s + x.pl, 0) / R.length) : null);
  }
  // 2) MENU (6 saal apna spread)
  const res = {};
  for (const y of ys) { const M = Ms[y]; res[y] = { base: fmt(runShield(M, {})) };
    for (const [nm, g] of MENU) res[y][nm] = fmt(runShield(M, { mf: gate(M, g) }));
    console.log('MENU', y, 'base', res[y].base.net, res[y].base.maxDD, 'h' + res[y].base.hard, '|', MENU.map(([nm]) => `${nm} ${res[y][nm].net}/${res[y][nm].maxDD}/h${res[y][nm].hard}/on${res[y][nm].mfOnPct}%`).join(' | ')); }
  const sum = (nm, Y) => Y.reduce((s, y) => s + res[y][nm].net, 0);
  const IS = [2021, 2022, 2023], OOS = [2024, 2025, 2026];
  console.log('IS 2021-23 kul: base', sum('base', IS), '|', MENU.map(([nm]) => nm + ' ' + sum(nm, IS)).join(' | '));
  console.log('OOS 2024-26 kul (sirf dekhne ko): base', sum('base', OOS), '|', MENU.map(([nm]) => nm + ' ' + sum(nm, OOS)).join(' | '));
  const best = MENU.reduce((b, m) => sum(m[0], IS) > sum(b[0], IS) ? m : b);
  console.log('CHUNA (sirf IS se):', best[0]);
  // 3) FINAL: chuna vs placebo vs random (count-matched) — 6 saal dono spread
  const g = best[1], tot = {};
  const add = (k, r) => { tot[k] = tot[k] || { net: 0, worstYearDD: 0, hard: 0, blown: 0 }; tot[k].net += r.net; tot[k].worstYearDD = Math.max(tot[k].worstYearDD, r.maxDD); tot[k].hard += r.hard; tot[k].blown += r.blown; };
  for (const y of ys) { const M = Ms[y], M26 = { ...M, s: M.s.map(() => 0.26) };
    const fOwn = res[y][best[0]].mfOnPct / 100;
    const V = [['v1.13', {}], ['CHUNA ' + best[0], { mf: gate(M, g) }], ['PLACEBO thaki', { mf: gate(M, { ...g, placebo: true }) }],
      ...[11, 22, 33].map(s => ['RANDOM s' + s, { mf: randGate(fOwn, s) }])];
    console.log('FINAL', y, 'random f', (100 * fOwn).toFixed(1) + '%');
    for (const [nm, v] of V) for (const [sp, K] of [['own', M], ['0.26', M26]]) { const r = fmt(runShield(K, { ...v, ...(v.mf && !nm.startsWith('RANDOM') ? { mf: gate(K, nm.startsWith('PLACEBO') ? { ...g, placebo: true } : g) } : {}) }));
      add(nm + ' ' + sp, r); console.log('  ' + (nm + ' ' + sp).padEnd(22), JSON.stringify(r)); }
  }
  for (const [k, v] of Object.entries(tot)) console.log('KUL', k.padEnd(22), JSON.stringify(v));
  // 4) Exness 101 din + WF 60 / 40
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  const fE = fmt(runShield(E, { mf: gate(E, g) })).mfOnPct / 100;
  for (const [nm, v] of [['v1.13', {}], ['CHUNA ' + best[0], { mf: gate(E, g) }], ['PLACEBO thaki', { mf: gate(E, { ...g, placebo: true }) }], ...[11, 22, 33].map(s => ['RANDOM s' + s, { mf: randGate(fE, s) }])]) {
    console.log('  ' + nm.padEnd(18), 'ALL', JSON.stringify(fmt(runShield(E, v))));
    console.log('  '.padEnd(20), 'WF-1', JSON.stringify(fmt(runShield(E, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(E, v, cut, E.n))));
  }
}
