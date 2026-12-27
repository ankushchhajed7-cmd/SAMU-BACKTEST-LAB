// node research/grid-30/check-day05.mjs → results/G019-check.json, results/G020-check.json (sirf jaanch, niyam nahi badle)
// G019: hedge ne madad ki? (hedge ka apna hisaab + maxH = 0 se tulna) · G020: kamai core se ya har line ke chhote profit se?
import { simulate, metrics, loadBars, SYMS } from './engine.mjs'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import G19 from './ideas/G019.mjs'; import G20 from './ideas/G020.mjs';
const S = SYMS.XAUUSD, B = loadBars('XAUUSD'), out = (id, o) => { writeFileSync(fileURLToPath(new URL(`./results/${id}-check.json`, import.meta.url)), JSON.stringify(o, null, 1)); console.log(id, JSON.stringify(o, null, 1)); }, R2 = (v) => +v.toFixed(2);
const pick = ({ net, is, oos, maxDD, ddAt, pf }) => ({ net, is, oos, maxDD, ddAt, pf });
const run = (I, P, key) => { const st = I.make(P), old = st.onClose, parts = {}; st.onClose = (x, p, w, pl) => { const k = key(p), q = parts[k] || (parts[k] = { trade: 0, jeet: 0, net: 0 }); q.trade++; if (pl > 0) q.jeet++; q.net = R2(q.net + pl); if (old) old(x, p, w, pl); }; const r = simulate(B, S, st); return { ...pick(metrics(r, S)), hisse: parts }; };
out('G019', { 'G019 (wahi niyam)': run(G19, G19.params, (p) => (p.b.id === 'H' ? 'hedge' : 'mukhya')), 'Bina hedge': run(G19, { ...G19.params, maxH: 0 }, () => 'mukhya') });
out('G020', { 'G020 (wahi niyam)': run(G20, G20.params, (p) => (p.tag === 'core' ? 'core' : 'line wale')) });
