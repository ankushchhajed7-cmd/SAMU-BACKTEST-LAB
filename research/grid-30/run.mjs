// node research/grid-30/run.mjs G001 [G002 ...]   → results/<ID>.json + saar. LOCK data yahan kabhi nahi khulta.
// node research/grid-30/run.mjs --final G001 ...  → sirf Day 30 ke baad: LOCK (naya, kabhi na dekha) data ka nateeja
import { simulate, metrics, curve, loadBars, SYMS, DAY } from './engine.mjs';
import { writeFileSync, mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), FINAL = args.includes('--final'), ids = args.filter((a) => /^G\d+$/.test(a));
// FAISLA — 6 jaanch, 23 Dec 2026 ko test se PEHLE tay. In hadon ko kabhi mat badalna.
export function judge(m, stress, nb) {
  const y = Object.values(m.years), c = [
    ['दोनों हिस्सों में profit (पुराना + नया data)', m.is > 0 && m.oos > 0], ['ज़्यादा spread पर भी profit', stress.net > 0], ['Profit factor 1.15+', m.pf >= 1.15],
    ['साल का profit ÷ max DD 0.5+', m.ratio >= 0.5], ['60%+ साल profit में', y.filter((v) => v.net > 0).length / y.length >= 0.6], ['आस-पास की 70%+ setting भी profit में', nb.plus >= 70]];
  const n = c.filter((q) => q[1]).length; return { checks: c, score: n, grade: n === 6 ? 'PASS' : c[0][1] && n >= 4 ? 'WATCH' : 'FAIL' };
}
const one = (I, sym, P, o = {}) => { const S = SYMS[sym], B = loadBars(sym, { final: FINAL }); return simulate(B, S, I.make(P), o); };
for (const id of ids) {
  const I = (await import(`./ideas/${id}.mjs`)).default, S = SYMS[I.symbol], t0 = Date.now(), r = one(I, I.symbol, I.params), m = metrics(r, S);
  if (FINAL) { const b = r.days.filter((d) => d.d * DAY < S.lock).pop(), late = r.recs.filter((c) => c.end >= S.lock); let pk = b.eq, dd = 0; for (const d of r.days) if (d.d * DAY >= S.lock) { if (pk - d.lo > dd) dd = pk - d.lo; if (d.eq > pk) pk = d.eq; }
    console.log(id, I.name, I.symbol, 'LOCK hissa:', { net: +(r.net - b.eq).toFixed(2), dd: +dd.toFixed(2), baskets: late.length, win: late.filter((c) => c.pl > 0).length, from: new Date(S.lock).toISOString().slice(0, 10), to: m.to }); continue; }
  const stress = metrics(one(I, I.symbol, I.params, { spread: S.stress }), S), nbr = [];
  for (const k of I.vary) for (const f of [0.75, 1.25]) { const q = metrics(one(I, I.symbol, { ...I.params, [k]: I.params[k] * f }), S); nbr.push({ k, v: +(I.params[k] * f).toFixed(4), net: q.net, dd: q.maxDD, is: q.is, oos: q.oos }); }
  const nb = { plus: Math.round(100 * nbr.filter((q) => q.net > 0).length / nbr.length), both: Math.round(100 * nbr.filter((q) => q.is > 0 && q.oos > 0).length / nbr.length), list: nbr };
  const others = {}; for (const s of I.others || []) { const q = metrics(one(I, s, I.params), SYMS[s]); others[s] = { net: q.net, dd: q.maxDD, pf: q.pf, is: q.is, oos: q.oos, baskets: q.baskets }; }
  const risk = I.risk ? (({ net, maxDD, ddAt, pf, from, to, worst }) => ({ sym: I.risk, net, maxDD, ddAt, pf, from, to, worst }))(metrics(one(I, I.risk, I.params), SYMS[I.risk])) : null;
  const J = judge(m, stress, nb), { make, ...pub } = I;
  mkdirSync(join(here, 'results'), { recursive: true });
  writeFileSync(join(here, 'results', id + '.json'), JSON.stringify({ ...pub, spread: S.spread, stressSpread: S.stress, note: S.note, main: m, stress: { net: stress.net, dd: stress.maxDD, pf: stress.pf, is: stress.is, oos: stress.oos }, nb, others, risk, judge: J, curve: curve(r) }, null, 1));
  console.log(`\n${id} ${I.name} · ${I.symbol} ${m.from} → ${m.to} · ${J.grade} ${J.score}/6  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  console.log(`  net $${m.net} (IS ${m.is} / OOS ${m.oos}) · maxDD $${m.maxDD} (${m.ddAt}) · PF ${m.pf} · baskets ${m.baskets} win ${m.winPct}% · saal $${m.perYear} · ratio ${m.ratio} · 7% DD par saal ${m.yrAt7}% (khata $${m.acct7}) · worst $${m.worst} · maxLot ${m.maxLot} · swap ${m.swap} · under ${m.underDays}d · months+ ${m.monthsPlus}%`);
  console.log('  why', JSON.stringify(m.why)); console.log('  saal', JSON.stringify(m.years)); console.log(`  stress net $${stress.net} dd ${stress.maxDD} · padosi + ${nb.plus}% (dono hisse ${nb.both}%) ${nbr.map((q) => `${q.k}=${q.v}:${Math.round(q.net)}`).join(' ')}`);
  console.log('  doosre', JSON.stringify(others)); if (risk) console.log('  risk', JSON.stringify(risk)); console.log('  ' + J.checks.map((c) => (c[1] ? '✅' : '❌') + c[0]).join(' · '));
}
