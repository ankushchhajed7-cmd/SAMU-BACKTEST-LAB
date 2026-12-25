// node research/grid-30/check-data.mjs [G003 ...] — sirf jaanch, results/ ko nahi chhoota: purana data (nakli candle ke saath) vs saaf data (official, 25 Dec 2026 se).
import { loadBars, simulate, metrics, resample, SYMS } from './engine.mjs'; import { readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const arg = process.argv.slice(2).filter((a) => /^G\d+$/.test(a)); process.argv.length = 2; const { judge } = await import('./run.mjs'); // argv khaali: run.mjs sirf judge deta hai
const here = dirname(fileURLToPath(import.meta.url)), ids = arg.length ? arg : readdirSync(join(here, 'ideas')).map((f) => f.slice(0, 4)).sort(), S = SYMS.XAUUSD, R = loadBars('XAUUSD', { raw: true }), C = loadBars('XAUUSD');
console.log(`XAUUSD: ${R.n - C.n} nakli candle, D1 candle ${resample(R, 1440).n} → ${resample(C, 1440).n}`);
for (const id of ids) {
  const I = (await import(`./ideas/${id}.mjs`)).default, go = (D) => { const one = (P, o) => metrics(simulate(D, S, I.make(P), o), S), m = one(I.params), st = one(I.params, { spread: S.stress }); let n = 0, p = 0; for (const k of I.vary) for (const f of [0.75, 1.25]) { n++; if (one({ ...I.params, [k]: I.params[k] * f }).net > 0) p++; } const j = judge(m, st, { plus: Math.round(100 * p / n) }); return `${j.grade} ${j.score}/6 · net ${m.net} · 21-23 ${m.is} · 24-26 ${m.oos} · DD ${m.maxDD} · PF ${m.pf} · dugna spread ${st.net} · ${m.baskets} basket`; };
  console.log(`${id}\n  purana    ${go(R)}\n  saaf data ${go(C)}`);
}
