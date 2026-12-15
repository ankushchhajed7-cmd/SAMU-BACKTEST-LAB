// AT FLOW RADAR — Part 3: Part 2 ke "ULTA" plus nateeje pakke hain ya kismat?
// (a) padosi settings (burstK, sweepLb, session) — achha idea ho to paas ki settings bhi plus honi chahiye
// (b) random disha ke 300 seed (same samay, same R) se tulna — ULTA random se kitna behtar?
// Usage: node --max-old-space-size=6000 research/flow-radar/check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, prepare, run, stats } from './bt.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OOS = Date.UTC(2024, 0, 1) / 1000;
const M = loadM1(); const P = prepare(M);
const lines = []; const log = s => { console.log(s); lines.push(s); };
const base = { zoneTF: 900, trendReq: true, reverse: true, sweepLb: 24, burstK: 2 };
for (const [cn, c] of Object.entries({ FX: { fixedSpread: 0.26 }, DK: {} })) {
  log(`\n=== Padosi (ULTA, M15 zone), kharcha ${cn} ===`);
  let plus = 0, tot = 0;
  for (const session of [null, [7, 17], [12, 17]]) for (const tpMode of ['R2', 'R3']) for (const burstK of [1.5, 2, 2.5, 3]) for (const sweepLb of [12, 24, 36]) {
    const tr = run(P, { ...base, ...c, session, tpMode, burstK, sweepLb });
    const a = stats(tr), is = stats(tr.filter(x => x.t < OOS)), oos = stats(tr.filter(x => x.t >= OOS));
    tot++; if (a.sumR > 0) plus++;
    log(`${(session ? session.join('-') : 'allday').padEnd(6)} ${tpMode} k${burstK} lb${sweepLb}: n ${a.n}, ${a.sumR}R (avg ${a.avgR}), $${a.net} | IS ${is.sumR}R OOS ${oos.sumR}R`);
  }
  log(`R me plus: ${plus}/${tot}`);
}
// random disha tulna: M15 12-17 UTC R3 k2 lb24, FX
for (const [nm, o] of Object.entries({ 'M15 12-17UTC R3 k2': { session: [12, 17], tpMode: 'R3' }, 'M15 allday R3 k2': { tpMode: 'R3' } })) {
  const c = { fixedSpread: 0.26 };
  const ulta = stats(run(P, { ...base, ...c, ...o })).sumR;
  const vid = stats(run(P, { ...base, ...c, ...o, reverse: false })).sumR;
  const rs = [];
  for (let s = 1; s <= 300; s++) rs.push(stats(run(P, { ...base, ...c, ...o, reverse: false, randomDir: true, seed: s })).sumR);
  rs.sort((a, b) => a - b);
  const better = rs.filter(v => v >= ulta).length;
  log(`\n${nm} (FX): ULTA ${ulta}R · video disha ${vid}R · random 300 seed median ${rs[150]}R, 5%-95% ${rs[15]}R .. ${rs[284]}R · random >= ULTA: ${better}/300`);
}
fs.writeFileSync(path.join(HERE, 'check-result.txt'), lines.join('\n') + '\n');
