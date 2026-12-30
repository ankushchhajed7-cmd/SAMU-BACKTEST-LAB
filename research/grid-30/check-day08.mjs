// node research/grid-30/check-day08.mjs → results/G030-check.json (sirf jaanch, niyam nahi badle)
// G030: jhoothi toot me BUY aur SELL ka hissa, seedhi se fayda?, aur isi jagah SEEDHI toot (jhoothi hone ka intezaar nahi) se tulna ke liye G030 ka 1 level wala roop
import { simulate, metrics, loadBars, SYMS, DAY } from './engine.mjs'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import G25 from './ideas/G025.mjs'; import G29 from './ideas/G029.mjs'; import G30 from './ideas/G030.mjs';
const S = SYMS.XAUUSD, B = loadBars('XAUUSD'), pick = (r) => { const { net, is, oos, maxDD, ddAt, pf, winPct, baskets, years } = metrics(r, S); return { net, is, oos, maxDD, ddAt, pf, winPct, baskets, saal: Object.fromEntries(Object.entries(years).map(([y, v]) => [y, v.net])) }; };
const only = (st, sd) => { let v; return { init(x) { v = Object.create(x, { market: { value: (s, u, o) => (s === sd ? x.market(s, u, o) : null) }, pend: { value: (s, p, u, o) => (s === sd ? x.pend(s, p, u, o) : null) } }); st.init(v); }, onBar() { st.onBar(v); }, onFill(x, p) { st.onFill(v, p); }, onFlat(x, r) { st.onFlat(v, r); } }; };
const o = { 'G030 (wahi niyam)': pick(simulate(B, S, G30.make(G30.params))), 'Sirf BUY': pick(simulate(B, S, only(G30.make(G30.params), 1))), 'Sirf SELL': pick(simulate(B, S, only(G30.make(G30.params), -1))), 'Seedhi nahi, 1 hi level': pick(simulate(B, S, G30.make({ ...G30.params, levels: 1 }))) };
writeFileSync(fileURLToPath(new URL('./results/G030-check.json', import.meta.url)), JSON.stringify(o, null, 1)); for (const [k, v] of Object.entries(o)) console.log(k, JSON.stringify(v));
// sabse lamba daur bina naye high (din ke ant ki equity se) + 2026 ke mahine: G025 vs G029
for (const G of [G25, G29]) { const r = simulate(B, S, G.make(G.params)); let pk = -1e9, pd = 0, best = [0]; for (const d of r.days) { if (d.eq > pk) { pk = d.eq; pd = d.d; } else if (d.d - pd > best[0]) best = [d.d - pd, pd, d.d]; } const f = (d) => new Date(d * DAY).toISOString().slice(0, 10);
  console.log(G.id, 'bina naye high', best[0], 'din', f(best[1]), '→', f(best[2]), '· 2026 mahine', JSON.stringify(metrics(r, S).months.slice(-6))); }
