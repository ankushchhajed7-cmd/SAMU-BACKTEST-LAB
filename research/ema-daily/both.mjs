// Dono samay (pehle + pichhle 6 mahine) me tikne wali 1–2.5 trade / din setting, aur saada EMA 9/11/21 ka seedha hisaab.
// DHYAAN: yeh poora data dekhkar chuni jaati hai → sirf paper demo ka ummeedwar, saboot nahi. node research/ema-daily/both.mjs → both.json
import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
import { COST, CUT, trainData, loadM1, cells, run, stats, delay } from './bt.mjs'; import { MIN } from '../grid-30/engine.mjs';
const here = dirname(fileURLToPath(import.meta.url)), out = {}, syms = ['USOIL', 'XAUUSD', 'BTCUSD', 'EURUSD', 'GBPUSD'];
for (const sym of syms) {
  const C = COST[sym], B1 = trainData[sym](), B2 = loadM1(sym), a0 = B1.t[0], a1 = B1.t[B1.n - 1], b1 = B2.t[B2.n - 1], P1 = new Map();
  const one = (c, from, t0, t1, seeds) => { const go = q => stats(run(c.H, c.S, c.A, c.side, c.E, C, { ms: c.tf * MIN, from, ...q }), t0, t1, C.days), m = go({}); const r = { n: m.n, perDay: m.perDay, win: m.win, net: m.net, dd: m.dd, pf: m.pf, parts: m.parts }; if (seeds) { r.dbl = go({ spread: C.spread * 2 }).net; let b = 0; for (let k = 1; k <= 20; k++) if (m.net > go({ seed: 9000 + k }).net) b++; r.beat = b; } return r; };
  for (const c of cells(B1, C)) { const m = one(c, -Infinity, a0, a1); P1.set(c.id, m); }
  const rows = [], my = [], need = new Set();
  for (const c of cells(B2, C)) {
    const p = P1.get(c.id), q = one(c, CUT, CUT, b1), isMy = c.type === 'EMA' && c.set.join() === '9,11,21';
    if (isMy && q.perDay >= 0.8 && q.perDay <= 2.6) my.push({ id: c.id, pehle: p, six: q });
    if (p.net > 0 && q.net > 0 && p.perDay >= 0.9 && p.perDay <= 2.6 && q.perDay >= 0.9 && q.perDay <= 2.6) { const full = one(c, CUT, CUT, b1, 20), T = run(c.H, c.S, c.A, c.side, c.E, C, { ms: c.tf * MIN, from: CUT }); rows.push({ id: c.id, six: full, delay: delay(c.H, c.S, T, c.A, C.spread) }); need.add(c.id); }
  }
  for (const c of cells(B1, C)) if (need.has(c.id)) rows.find(r => r.id === c.id).pehle = one(c, -Infinity, a0, a1, 20);
  const yrs = (a1 - a0) / 31557600000, sc = r => Math.min(r.pehle.net / r.pehle.dd / Math.max(1, yrs), r.six.net / r.six.dd * 0.5);
  const strong = rows.filter(r => r.pehle.dbl > 0 && r.six.dbl > 0 && r.pehle.beat >= 18 && r.six.beat >= 18).sort((x, y) => sc(y) - sc(x));
  my.sort((x, y) => y.six.net - x.six.net);
  out[sym] = { dono: rows.length, mazboot: strong.length, strong: strong.slice(0, 10), my: my.slice(0, 8), myN: my.length, myPlusSix: my.filter(x => x.six.net > 0).length, myPlusBoth: my.filter(x => x.six.net > 0 && x.pehle.net > 0).length };
  console.log('\n' + sym, { dono: rows.length, mazboot: strong.length, my921121: my.length, plusSix: out[sym].myPlusSix, plusBoth: out[sym].myPlusBoth });
  const f = r => ({ id: r.id, day: r.six.perDay, win6: r.six.win, net6: r.six.net, dd6: r.six.dd, b6: r.six.beat, win0: r.pehle.win, net0: r.pehle.net, dd0: r.pehle.dd, pf0: r.pehle.pf, b0: r.pehle.beat, dMin: r.delay?.min, dAtr: r.delay?.atr });
  console.table((strong.length ? strong : rows.sort((x, y) => sc(y) - sc(x))).slice(0, 7).map(f)); console.table(my.slice(0, 5).map(f));
}
writeFileSync(join(here, 'both.json'), JSON.stringify(out, null, 1));
