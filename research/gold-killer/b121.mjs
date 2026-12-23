// Lab test 15 (Idea Bank 23 Dec 2026 17:13): B121 "monkey test" — kya v1.13 ka START samay (09:00 + 22:30 IST) random START se behtar hai?
// Source: Idea Bank B121 (Wetphrairot, MQL5 blog 781535; Kevin Davey ka monkey test). Process naap — trading niyam nahi, isliye ⭐⭐⭐ ka sawaal nahi.
// Niyam (TEST SE PEHLE tay, 23 Dec 2026):
//   Asli: v1.13 tester (shield.mjs BASE) — START roz 09:00 + 22:30 IST (13.5 ghante ka antar), baaki sab same.
//   Monkey: har IST din ek random minute m1 (0-1439, seeded RNG) + m2 = (m1 + 810) mod 1440 -> din me 2 START, wahi antar, wahi ginti;
//     baaki grid (gap, 1.3x, TP, hard $4,000, deep L8, SAFE EXIT, NET $5) bilkul same. (Same weekday + ghanta khiskana tester me bekaar — START roz same samay.)
//   Runs: 6 saal Dukascopy 2021-26 (apna spread) N_DK = 200 monkey; Exness 101 din N_EX = 400 monkey (ALL + WF-1 60% + WF-2 40%).
//   Percentile = kitne % monkey asli se BURE (net: kam; saal-DD / max DD / hard: zyada). Had: >= P95 -> START samay me hunar;
//     <= P80 -> hunar nahi (v1.14 mehnat sirf risk-side par). Beech = saaf nahi.
//   B118 stop card: saal-wise hard / blown + hard $4,000 = 40% of $10k.
// Usage: node b121.mjs            (main: 2 worker chala ke jodta hai, ~15 min)
//        node b121.mjs --work dk|ex FROM TO OUT.json   (worker)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const YS = [2021, 2022, 2023, 2024, 2025, 2026], N_DK = 200, N_EX = 400;
const rng = seed => { let s = (seed * 2654435761) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const dayIST = t => Math.floor((t + 19800) / 86400);
function monkeySf(seed) {   // har IST din random [m1, m2]; din ka number seed ke saath hash -> run ke andar deterministic
  const cache = new Map();
  return (t, m) => { const d = dayIST(t); let p = cache.get(d);
    if (!p) { const r = rng(seed * 100003 + d); const m1 = Math.floor(r() * 1440); p = [m1, (m1 + 810) % 1440]; cache.set(d, p); }
    return m === p[0] || m === p[1]; };
}
const pick = r => ({ net: r.net, maxDD: r.maxDD, hard: r.hard, blown: r.blown, maxLv: r.maxLv, wb: r.worstBasket, starts: r.starts });

if (process.argv[2] === '--work') {
  const [, , , kind, a, b, out] = process.argv, res = [];
  if (kind === 'dk') {
    const MS = YS.map(y => loadDk([y]));
    for (let k = +a; k < +b; k++) res.push({ k, y: MS.map(M => pick(fmt(runShield(M, k < 0 ? {} : { sf: monkeySf(k + 1) })))) });
  } else {
    const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
    for (let k = +a; k < +b; k++) { const v = k < 0 ? {} : { sf: monkeySf(50000 + k) };
      res.push({ k, all: pick(fmt(runShield(E, v))), w1: pick(fmt(runShield(E, v, 0, cut))), w2: pick(fmt(runShield(E, v, cut, E.n))) }); }
  }
  fs.writeFileSync(out, JSON.stringify(res));
} else if (import.meta.url === 'file://' + process.argv[1]) {
  const tmp = new URL('./data/', import.meta.url).pathname, me = new URL(import.meta.url).pathname;
  const run = (args) => new Promise((ok, no) => { const p = spawn(process.execPath, [me, '--work', ...args], { stdio: 'inherit' }); p.on('exit', c => c ? no(new Error('worker ' + c)) : ok()); });
  const jobs = [['dk', -1, N_DK / 2, tmp + '_b121_dk1.json'], ['dk', N_DK / 2, N_DK, tmp + '_b121_dk2.json']];
  await Promise.all(jobs.map(j => run(j.map(String))));
  await Promise.all([['ex', -1, N_EX / 2, tmp + '_b121_ex1.json'], ['ex', N_EX / 2, N_EX, tmp + '_b121_ex2.json']].map(j => run(j.map(String))));
  const rd = f => { const x = JSON.parse(fs.readFileSync(f)); fs.unlinkSync(f); return x; };
  const DK = [...rd(tmp + '_b121_dk1.json'), ...rd(tmp + '_b121_dk2.json')], EX = [...rd(tmp + '_b121_ex1.json'), ...rd(tmp + '_b121_ex2.json')];
  const pct = (real, arr, higherBetter) => Math.round(100 * arr.filter(x => higherBetter ? x < real : x > real).length / arr.length);
  const q = (arr, p) => { const s = [...arr].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
  const row = (nm, real, arr, hb) => console.log(nm.padEnd(26), 'asli', real, '| monkey P05/P50/P95', q(arr, .05), '/', q(arr, .5), '/', q(arr, .95), '| asli percentile', pct(real, arr, hb));
  // 6 saal
  const agg = r => ({ net: r.y.reduce((s, x) => s + x.net, 0), dd: Math.max(...r.y.map(x => x.maxDD)), hard: r.y.reduce((s, x) => s + x.hard, 0), blown: r.y.reduce((s, x) => s + x.blown, 0), lv: Math.max(...r.y.map(x => x.maxLv)), wb: Math.min(...r.y.map(x => x.wb)) });
  const R = DK.find(x => x.k === -1), Mk = DK.filter(x => x.k >= 0), RA = agg(R), MA = Mk.map(agg);
  console.log(`B121 MONKEY TEST — Dukascopy 2021-26 apna spread, ${Mk.length} monkey`);
  row('6y kul net $', RA.net, MA.map(x => x.net), true);
  row('6y sabse bura saal-DD $', RA.dd, MA.map(x => x.dd), false);
  row('6y hard ginti', RA.hard, MA.map(x => x.hard), false);
  row('6y blown ginti', RA.blown, MA.map(x => x.blown), false);
  row('6y sabse buri basket $', RA.wb, MA.map(x => x.wb), true);
  console.log('6y sabse gehra level: asli', RA.lv, '| monkey max', Math.max(...MA.map(x => x.lv)));
  YS.forEach((y, i) => row(`saal ${y} net $`, R.y[i].net, Mk.map(x => x.y[i].net), true));
  YS.forEach((y, i) => row(`saal ${y} maxDD $`, R.y[i].maxDD, Mk.map(x => x.y[i].maxDD), false));
  console.log('STOP CARD (B118, asli): hard $4,000 = 40% of $10k | saal-wise hard/blown:', YS.map((y, i) => `${y} ${R.y[i].hard}/${R.y[i].blown}`).join(', '), '| starts', R.y.map(x => x.starts).join('/'), '| monkey starts P50', q(Mk.map(x => x.y.reduce((s, z) => s + z.starts, 0)), .5));
  const E = EX.find(x => x.k === -1), Me = EX.filter(x => x.k >= 0);
  console.log(`\nEXNESS 101 din, ${Me.length} monkey`);
  for (const [nm, key] of [['ALL', 'all'], ['WF-1 (60%)', 'w1'], ['WF-2 (40%)', 'w2']]) {
    row(`${nm} net $`, E[key].net, Me.map(x => x[key].net), true);
    row(`${nm} max DD $`, E[key].maxDD, Me.map(x => x[key].maxDD), false);
  }
  row('ALL hard ginti', E.all.hard, Me.map(x => x.all.hard), false);
  console.log('EXNESS asli ALL', JSON.stringify(E.all));
}
