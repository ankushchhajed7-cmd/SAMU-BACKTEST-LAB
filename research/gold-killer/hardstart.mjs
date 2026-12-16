// Hard-stop basket ki SHURUAAT ka naap + kai-din trend gate — Lab test 10 (Idea Bank 16 Dec 2026 17:13).
// Sawaal (Test 9 sabak): GK ka nuksaan kuch hard stop ($4,000) basket se. Wo basket kis haal me shuru hui?
//  Naap (har basket, shuru samay t0, side d = +1 BUY / -1 SELL; sirf t0 se PEHLE ke band UTC din — lookahead nahi):
//   atrD  = pichhle 14 band din ka ausat range (High - Low)
//   k1 / k5 / k20 = pichhle 1 / 5 / 20 din ki chaal "basket ke KHILAAF" (BUY ke liye girawat = plus) / atrD
//   kDay = aaj UTC 00:00 se t0 tak ki chaal khilaaf / atrD ;  vY = kal ka range / atrD ;  slot = 09:00 / 22:30 IST
//  Gate menu TEST SE PEHLE tay (IDEAS B20 / B49 / B95 "kai-din trend gauge"; Agla kadam 14 Dec):
//   G20(th): k20 >= th -> us side ki NAYI basket nahi (khuli basket same)     th in {1, 2, 3}
//   G5(th) : k5  >= th -> same                                                th in {1, 2, 3}
//   GV(th) : vY  >= th -> us din dono side ki nayi basket nahi                th in {1.5, 2}
//  Chunaav SIRF 2021-2023 (apna spread) ke kul net par; 2024-2026 + Exness 101 din + $0.26 = bahar ka data (walk-forward).
//  POST-HOC (test ke BAAD joda, score ke liye NAHI): --both = chuna gate dono side (|k20| >= th us din START band) — agla test isi ko pehle se tay karke.
//  Placebo: chuna hua gate, par side ULTI (trend ke SAATH wali basket roko) — agar ye bhi utna achha to disha ki jaankari nahi.
// Usage: node hardstart.mjs
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const ys = [2021, 2022, 2023, 2024, 2025, 2026];
const iso = t => new Date(t * 1000).toISOString().slice(0, 16);

// UTC din ke D1 bar (M1 se)
export function daily(M) {
  const D = { day: [], o: [], h: [], l: [], c: [] }; let cur = null;
  for (let i = 0; i < M.n; i++) { const d = Math.floor(M.t[i] / 86400);
    if (d !== cur) { D.day.push(d); D.o.push(M.o[i]); D.h.push(M.h[i]); D.l.push(M.l[i]); D.c.push(M.c[i]); cur = d; }
    else { const k = D.day.length - 1; if (M.h[i] > D.h[k]) D.h[k] = M.h[i]; if (M.l[i] < D.l[k]) D.l[k] = M.l[i]; D.c[k] = M.c[i]; } }
  D.idx = new Map(D.day.map((d, k) => [d, k])); return D;
}
// din d (UTC) shuru hone par: pichhle band din ke features (side-free). null = warmup.
export function dayFeat(D, d) {
  let k = D.idx.get(d); if (k === undefined) { k = D.day.findIndex(x => x > d); if (k < 0) k = D.day.length; }
  if (k < 21) return null;
  let a = 0; for (let j = k - 14; j < k; j++) a += D.h[j] - D.l[j]; a /= 14; if (!(a > 0)) return null;
  return { atrD: a, r1: (D.c[k - 1] - D.c[k - 2]) / a, r5: (D.c[k - 1] - D.c[k - 6]) / a, r20: (D.c[k - 1] - D.c[k - 21]) / a, vY: (D.h[k - 1] - D.l[k - 1]) / a, open: D.o[k] ?? D.c[k - 1] };
}
// gate map: UTC din -> { dir, both }  dir = trend disha (+1 upar / -1 neeche) jiske KHILAAF wali side band; both = dono side band
export function gateMap(D, g) {
  const map = new Map();
  for (let k = 21; k < D.day.length + 1; k++) {
    const d = k < D.day.length ? D.day[k] : D.day[D.day.length - 1] + 1, f = dayFeat(D, d); if (!f) continue;
    if (g.kind === 'V') { if (f.vY >= g.th) map.set(d, { both: true }); continue; }
    const r = g.kind === '20' ? f.r20 : f.r5;
    if (Math.abs(r) >= g.th) map.set(d, g.both ? { both: true } : { dir: (g.flip ? -1 : 1) * Math.sign(r) });
  }
  return map;
}

function study(M, r, D) {
  const rows = [];
  for (const b of r.baskets) {
    const d = Math.floor(b.t0 / 86400), f = dayFeat(D, d); if (!f) continue;
    const ist = (Math.floor((b.t0 + 19800) / 60) % 1440 + 1440) % 1440;
    // aaj 00:00 UTC se t0 tak ki chaal
    let i0 = 0, lo = 0, hi = M.n - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (M.t[m] < b.t0) { i0 = m; lo = m + 1; } else hi = m - 1; }
    rows.push({ hard: b.why === 'HARD' || b.why === 'BLOWN', lv: b.lv, pl: b.pl, d: b.d, t0: b.t0, slot: ist < 720 ? 'AM' : 'PM', wd: new Date(b.t0 * 1000).getUTCDay(),
      k1: -b.d * f.r1, k5: -b.d * f.r5, k20: -b.d * f.r20, kDay: -b.d * (M.c[i0] - f.open) / f.atrD, vY: f.vY });
  }
  return rows;
}
const med = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.floor((s.length - 1) / 2)].toFixed(2); };
const pct = (a, f) => a.length ? +(100 * a.filter(f).length / a.length).toFixed(0) : null;
function summary(rows, tag) {
  const H = rows.filter(x => x.hard), A = rows;
  const line = (nm, S) => `${nm} n ${S.length} | k1 ${med(S.map(x => x.k1))} k5 ${med(S.map(x => x.k5))} k20 ${med(S.map(x => x.k20))} kDay ${med(S.map(x => x.kDay))} vY ${med(S.map(x => x.vY))}`
    + ` | k5>=2 ${pct(S, x => x.k5 >= 2)}% k20>=2 ${pct(S, x => x.k20 >= 2)}% k20>=3 ${pct(S, x => x.k20 >= 3)}% vY>=1.5 ${pct(S, x => x.vY >= 1.5)}% | PM ${pct(S, x => x.slot === 'PM')}%`;
  console.log(tag, line('HARD/BLOWN', H)); console.log(tag, line('SAARI     ', A));
  console.log(tag, 'L8+ (hard samet)', line('', A.filter(x => x.lv >= 8)));
}

const MENU = [['G20 th1', { kind: '20', th: 1 }], ['G20 th2', { kind: '20', th: 2 }], ['G20 th3', { kind: '20', th: 3 }],
  ['G5 th1', { kind: '5', th: 1 }], ['G5 th2', { kind: '5', th: 2 }], ['G5 th3', { kind: '5', th: 3 }], ['GV th1.5', { kind: 'V', th: 1.5 }], ['GV th2', { kind: 'V', th: 2 }]];
const tg = (D, g) => ({ tg: { map: gateMap(D, g) } });

if (import.meta.url === 'file://' + process.argv[1]) {
const res = {}, allRows = [];
const Ms = {};
for (const y of ys) { Ms[y] = loadDk([y]); }
// D1 lagaatar (pichhle saal ke din bhi) -> saal ke shuru me warmup nahi
const ALL = loadDk(ys), DA = daily(ALL);
for (const y of ys) {
  const M = Ms[y], base = runShield(M, {});
  const rows = study(M, base, DA); allRows.push(...rows);
  console.log('DUKASCOPY', y, M.n, 'bars', iso(M.t[0]), '->', iso(M.t[M.n - 1]), '| v1.13', JSON.stringify(fmt(base)));
  for (const x of rows.filter(x => x.hard)) console.log('  HARD', iso(x.t0), x.d > 0 ? 'BUY ' : 'SELL', 'L' + x.lv, Math.round(x.pl), x.slot, 'wd' + x.wd, `k1 ${x.k1.toFixed(1)} k5 ${x.k5.toFixed(1)} k20 ${x.k20.toFixed(1)} kDay ${x.kDay.toFixed(2)} vY ${x.vY.toFixed(1)}`);
  res[y] = { base: fmt(base) };
  for (const [nm, g] of MENU) res[y][nm] = fmt(runShield(M, tg(DA, g)));
  console.log('  menu', JSON.stringify(Object.fromEntries(MENU.map(([nm]) => [nm, [res[y][nm].net, res[y][nm].maxDD, res[y][nm].hard, res[y][nm].blown]]))));
}
summary(allRows.filter(x => new Date(x.t0 * 1000).getUTCFullYear() <= 2023), '2021-23');
summary(allRows.filter(x => new Date(x.t0 * 1000).getUTCFullYear() >= 2024), '2024-26');
const sum = (nm, Y) => Y.reduce((s, y) => s + (nm === 'base' ? res[y].base.net : res[y][nm].net), 0);
const IS = [2021, 2022, 2023], OOS = [2024, 2025, 2026];
console.log('IS 2021-23 kul net: base', sum('base', IS), '|', MENU.map(([nm]) => nm + ' ' + sum(nm, IS)).join(' | '));
console.log('OOS 2024-26 kul net (sirf dekhne ko): base', sum('base', OOS), '|', MENU.map(([nm]) => nm + ' ' + sum(nm, OOS)).join(' | '));
const best = MENU.reduce((b, m) => sum(m[0], IS) > sum(b[0], IS) ? m : b);
console.log('CHUNA (sirf IS se):', best[0]);

// Chune hue gate ka poora test: 6 saal dono spread + placebo (ulti side) + Exness 101 din WF
const gB = best[1], gP = { ...best[1], flip: true };
const BOTH = process.argv.includes('--both');
const V = [['v1.13 baseline', {}], ['CHUNA ' + best[0], tg(DA, gB)], ['PLACEBO ulti side', tg(DA, gP)], ...(BOTH ? [['POSTHOC dono side', tg(DA, { ...gB, both: true })]] : [])];
for (const y of ys) {
  const M = Ms[y], M26 = { ...M, s: M.s.map(() => 0.26) };
  console.log('FINAL', y);
  for (const [nm, v] of V) console.log('  ' + nm.padEnd(18), JSON.stringify(fmt(runShield(M, v))));
  for (const [nm, v] of V) console.log('  ' + (nm + ' sp0.26').padEnd(18), JSON.stringify(fmt(runShield(M26, v))));
}
const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6), DE = daily(E);
// Exness: D1 sirf Exness data se (pehle ~21 din warmup, gate nahi)
const VE = [['v1.13 baseline', {}], ['CHUNA ' + best[0], tg(DE, gB)], ['PLACEBO ulti side', tg(DE, gP)], ...(BOTH ? [['POSTHOC dono side', tg(DE, { ...gB, both: true })]] : [])];
console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10), '| gate din', gateMap(DE, gB).size);
for (const [nm, v] of VE) {
  console.log('  ' + nm.padEnd(18), 'ALL', JSON.stringify(fmt(runShield(E, v))));
  console.log('  '.padEnd(20), 'WF-1', JSON.stringify(fmt(runShield(E, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(E, v, cut, E.n))));
}
}
