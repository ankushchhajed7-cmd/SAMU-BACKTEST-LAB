// US30 SCALP — top setting ki pakki jaanch: padosi (lot / TP-SL point thoda upar-neeche, limit doori), extra kharcha, mahina-wise, random seed.
// Sab me TP $1 / SL $2 hi rehta hai (lot badle to point badalte hain).
import {loadM1, features, makeRules, run, SCALES, breakEven} from './bt.mjs';

const D = loadM1(), F = features(D.m1), rules = makeRules(F);
const t0 = D.m1[0].t, t1 = D.m1[D.m1.length - 1].t, splitT = t0 + 0.6 * (t1 - t0);
const spAvg = D.m1.reduce((a, b) => a + b.s, 0) / D.m1.length;
const f = x => `n=${String(x.n).padStart(4)} jeet ${(x.win * 100).toFixed(1).padStart(5)}%  net $${x.net.toFixed(2).padStart(7)}  IS $${x.isNet.toFixed(2).padStart(6)}  OOS $${x.osNet.toFixed(2).padStart(6)}  DD $${x.dd.toFixed(2)}`;
const sc = (lot, off = 0.3, x = 0) => ({lot, tp: 1 / lot / 1, sl: 2 / lot / 1, off, x});   // contract 1: $1 = 1/lot point

const CAND = [['RSI_TR', 'LIM', 'CASH', 0.05], ['NY5', 'LIM', 'CASH', 0.05], ['BRK', 'MKT', 'CASH', 0.01], ['NY5', 'MKT', 'CASH', 0.01]];
for(const [name, mode, ss, lot] of CAND){
  console.log(`\n===== ${name} ${mode} ${ss} (asli: ${lot} lot) =====`);
  console.log('-- lot padosi (TP $1 / SL $2) --');
  for(const L of [0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.10]){ const s = sc(L); console.log(`${String(L).padEnd(4)} lot TP ${s.tp.toFixed(1).padStart(5)} / SL ${s.sl.toFixed(1).padStart(5)} pt  BE ${(breakEven(s, spAvg) * 100).toFixed(1)}%  ` + f(run(D, F, rules, name, s, mode, ss, splitT))) }
  if(mode === 'LIM'){ console.log('-- limit doori (TP ka hissa) --'); for(const off of [0.1, 0.2, 0.3, 0.4, 0.5]) console.log(`off ${off}  ` + f(run(D, F, rules, name, sc(lot, off), mode, ss, splitT))) }
  console.log('-- extra kharcha (slip point) --');
  for(const x of [0, 0.5, 1, 2]) console.log(`+${x} pt  ` + f(run(D, F, rules, name, sc(lot, 0.3, x), mode, ss, splitT)));
  console.log('-- mahina-wise (asli setting) --');
  const months = {};
  for(let m = 7; m <= 10; m++){
    const a = Date.UTC(2026, m, 1) / 1000, b = Date.UTC(2026, m + 1, 1) / 1000;
    const sub = {meta: D.meta, m1: D.m1};
    // mahina = sirf us mahine me khule trade: split ko mahina seema banakar IS hissa padho
    const r1 = run(D, F, rules, name, sc(lot), mode, ss, a), r2 = run(D, F, rules, name, sc(lot), mode, ss, b);
    months[m + 1] = {n: r2.isN - r1.isN, net: r2.isNet - r1.isNet};
  }
  for(const [m, v] of Object.entries(months)) console.log(`2026-${String(m).padStart(2, '0')}  n=${v.n}  net $${v.net.toFixed(2)}`);
}

// random seed: sikke se kitni baar itna aata hai? (scale B, LIM, CASH)
console.log('\n===== RND 30 seed, 0.05 lot LIM CASH =====');
const nets = [];
for(let sd = 1; sd <= 30; sd++){ const R = makeRules(F, sd * 7919); nets.push(run(D, F, R, 'RND', sc(0.05), 'LIM', 'CASH', splitT)) }
nets.sort((a, b) => b.net - a.net);
console.log(`best ${f(nets[0])}\nmedian ${f(nets[15])}\nworst ${f(nets[29])}\nIS+OOS dono plus: ${nets.filter(x => x.isNet > 0 && x.osNet > 0).length}/30`);
