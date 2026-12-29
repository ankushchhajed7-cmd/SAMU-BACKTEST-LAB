// node live/ema-demo/selftest.mjs — live engine (M1) = Lab ka backtest engine (candle)? + lookahead, late run, khaata khatam, nakli candle
import { readFileSync } from 'node:fs'; import { runAccount, joinBars, clean, compare } from './engine.mjs';
import { loadM1, run, signals, MA, htfSide, plain, COST } from '../../research/ema-daily/bt.mjs'; import { resample, atr, MIN } from '../../research/grid-30/engine.mjs';
const cfg = JSON.parse(readFileSync(new URL('./config.json', import.meta.url))), r2 = x => Math.round(x * 100) / 100; let bad = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
const slice = (B, a, b) => { const i = B.t.findIndex(t => t >= a); let j = B.t.findIndex(t => t >= b); if (j < 0) j = B.n; return { n: j - i, t: B.t.slice(i, j), o: B.o.slice(i, j), h: B.h.slice(i, j), l: B.l.slice(i, j), c: B.c.slice(i, j) }; };
const half = B => plain(resample(B, 30)), S0 = Date.UTC(2026, 6, 1), cut = Date.UTC(2026, 5, 29);
for (const a of cfg.accounts) {
  const S = cfg.symbols[a.sym], B = loadM1(a.sym), C = COST[a.sym], M = slice(B, cut, Infinity), seed = half(slice(B, 0, cut)), J = joinBars(seed, M), start = S0;
  const H = plain(resample(B, a.tf)), A = atr(H, 14), Sg = signals({ a: MA[a.type](H.c, a.set[0]), b: MA[a.type](H.c, a.set[1]), d: MA[a.type](H.c, a.set[2]), c: H.c, n: H.n }, a.rule);
  const T = run(H, Sg, A, a.htf ? htfSide(H, a.tf * MIN, B, a.htf) : null, { sl: a.sl, tp: a.tp, tr: a.tr, x: a.x }, C, { ms: a.tf * MIN, from: start });
  const R = runAccount({ ...a, bal: 1e6 }, S, J, M, start, { endClose: true }), Z = R.trades;
  const same = T.filter(x => Z.some(y => y.t0 === x.t0 && y.dir === x.dir && Math.abs(y.e - x.e) < 1e-6)).length, n1 = r2(T.reduce((z, x) => z + x.pnl, 0)), n2 = r2(Z.reduce((z, x) => z + x.pnl, 0));
  ok(same >= T.length - 1 && Math.abs(T.length - Z.length) <= 1 && Math.abs(n1 - n2) <= Math.max(3, Math.abs(n1) * 0.05), `${a.id}: candle engine ${T.length} trade ${n1} · live engine ${Z.length} trade ${n2} · entry same ${same}`);
  // late / baar-baar run: data beech me kaato → tab tak band trade bilkul wahi
  const mid = Date.UTC(2026, 9, 14, 13, 17), M2 = slice(B, cut, mid), R2 = runAccount({ ...a, bal: 1e6 }, S, joinBars(seed, M2), M2, start), full = runAccount({ ...a, bal: 1e6 }, S, J, M, start);
  ok(compare({ accounts: [R2] }, [full]).length === 0 && R2.n > 0, `${a.id}: 14 Oct tak ka run = poore run ka pehla hissa (${R2.n} band trade)`);
  if (R2.open) { const f = full.trades[R2.n] || full.open; ok(f && f.t0 === R2.open.t0 && Math.abs(f.e - R2.open.e) < 1e-9, `${a.id}: khula trade bhi wahi`); }
  const D = runAccount({ ...a, bal: 20 }, S, J, M, start); ok(D.bal >= 0 && (D.dead === null || (D.trades.at(-1).bal === 0 && !D.open)), `${a.id}: $20 khaata ${D.dead ? 'khatam ' + new Date(D.dead).toISOString().slice(0, 10) : 'bacha $' + D.bal}, minus me nahi gaya`);
  const E = runAccount(a, S, J, M, start); console.log(`     $100 khaata 1 Jul → ${new Date(M.t[M.n - 1]).toISOString().slice(0, 10)}: $${E.equity}, ${E.n} trade, ${E.win} jeet, DD $${E.dd}${E.dead ? ', KHATAM' : ''}`);
}
const t = Date.UTC(2027, 0, 1, 21, 59), sun = Date.UTC(2027, 0, 3), rows = [[t - 60e3, 1, 2, 1, 2], [t, 2, 3, 2, 3], [sun, 3, 3, 3, 3]]; ok(clean(rows).n === 2, 'Ravivaar ki nakli candle (aakhri) hati'); ok(clean([...rows, [sun + 22 * 3600e3, 3, 4, 3, 4]]).n === 3, 'nakli candle (beech me) hati, asli khulna rakha');
ok(clean([[Date.UTC(2026, 11, 29, 23, 59), 1, 2, 1, 2], [Date.UTC(2026, 11, 30), 2, 2, 2, 2]]).n === 2, 'aam din ki 00:00 candle nahi hati');
console.log(bad ? `${bad} FAIL` : 'Sab PASS'); process.exit(bad ? 1 : 0);
