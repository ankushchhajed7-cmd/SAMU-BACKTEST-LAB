// node research/grid-30/check-day06.mjs → results/G022-check.json, G023-check.json, G024-check.json (sirf jaanch, niyam nahi badle)
// G022: kamai trend grid se ya range grid se? · G023: kaun-sa channel kamata hai? · G024: level par katai se fayda hua ya nuksaan?
import { simulate, metrics, loadBars, SYMS } from './engine.mjs'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import G22 from './ideas/G022.mjs'; import G23 from './ideas/G023.mjs'; import G24 from './ideas/G024.mjs';
const S = SYMS.XAUUSD, B = loadBars('XAUUSD'), R2 = (v) => +v.toFixed(2), out = (id, o) => { writeFileSync(fileURLToPath(new URL(`./results/${id}-check.json`, import.meta.url)), JSON.stringify(o, null, 1)); console.log(id, JSON.stringify(o)); };
const run = (I, P, key) => { const st = I.make(P), old = st.onClose, parts = {}; st.onClose = (x, p, w, pl) => { const k = key(p), q = parts[k] || (parts[k] = { trade: 0, jeet: 0, net: 0, '21-23': 0 }); q.trade++; if (pl > 0) q.jeet++; q.net = R2(q.net + pl); if (x.t < S.split) q['21-23'] = R2(q['21-23'] + pl); if (old) old(x, p, w, pl); };
  const { net, is, oos, maxDD, ddAt, pf } = metrics(simulate(B, S, st), S); return { net, is, oos, maxDD, ddAt, pf, hisse: parts }; };
out('G022', { 'G022 (wahi niyam)': run(G22, G22.params, (p) => (p.tp === null ? 'tez: trend grid' : 'shaant: range grid')) });
out('G023', { 'G023 (wahi niyam)': run(G23, G23.params, (p) => ({ C0: '10 din', C1: '20 din', C2: '40 din', C3: '80 din', C4: '160 din' })[p.b.id]) });
out('G024', { 'G024 (wahi niyam)': run(G24, G24.params, (p) => 'tukda ' + p.tag), 'Bina katai (0.03 poora 20:00 UTC tak)': run(G24, { ...G24.params, tp: 1000 }, () => 'sab') });
