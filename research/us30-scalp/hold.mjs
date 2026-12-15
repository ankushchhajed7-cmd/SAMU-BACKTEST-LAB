// NY5 (NY open ki pehli 5-min candle ki disha) — har trade kitne minute me band hua + BUY/SELL alag (0.02 / 0.03 lot, MKT + LIM)
import {loadM1, features, makeRules, simTrade} from './bt.mjs';
const D = loadM1(), F = features(D.m1), rules = makeRules(F), {m5} = F;
for(const lot of [0.02, 0.03]) for(const mode of ['MKT', 'LIM']){
  const sc = {lot, tp: 1 / lot, sl: 2 / lot, off: 0.3}; const mins = [], side = {1: [0, 0], '-1': [0, 0]};
  for(let k = 60; k < m5.length - 1; k++){ const d = rules.NY5(k); if(!d) continue;
    const t = simTrade(D.m1, m5[k].last + 1, d, sc, mode, m5[k].c); if(!t || t.res === 'NOFILL' || t.res === 'OPEN') continue;
    mins.push((D.m1[t.end].t - t.t) / 60); side[d][0]++; side[d][1] += t.pts * lot }
  mins.sort((a, b) => a - b);
  console.log(`${lot} lot ${mode}: ${mins.length} trade, band hone ka samay median ${mins[mins.length >> 1]} min, 90% ${mins[Math.floor(mins.length * 0.9)]} min | BUY ${side[1][0]} trade $${side[1][1].toFixed(2)} · SELL ${side[-1][0]} trade $${side[-1][1].toFixed(2)}`);
}
