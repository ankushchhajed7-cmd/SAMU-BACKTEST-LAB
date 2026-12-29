// node agg.mjs <glob prefix>  — kai offset (start samay) ke nateeje jod kar
import fs from 'fs';
const pre = process.argv[2];
const files = fs.readdirSync('out').filter((f) => f.startsWith(pre)).sort();
const A = new Map();
for (const f of files) {
  const j = JSON.parse(fs.readFileSync('out/' + f));
  for (const r of j.rules) {
    const a = A.get(r.name) || { name: r.name, locked: 0, pl: 0, stuck: 0, worst: 0, minSum: 0, p5: [], maxLot: 0, rnd: 0, rndN: 0, wins: 0, runs: 0, h1: 0, h2: 0 };
    a.locked += r.locked; a.pl += r.lockedPl; a.stuck += r.stuck; a.worst = Math.min(a.worst, r.worstMinFl); a.minSum += r.avgMinFl * r.locked; a.p5.push(r.p5MinFl); a.maxLot = Math.max(a.maxLot, r.maxLot); a.runs++;
    if (r.random) { a.rnd += r.random.lockedPl; a.rndN++; if (r.lockedPl > r.random.lockedPl) a.wins++; }
    a.h1 += r.perLockH1; a.h2 += r.perLockH2;
    A.set(r.name, a);
  }
}
const f = (x, d = 2) => (x >= 0 ? '+' : '') + x.toFixed(d);
console.log(`${pre}: ${files.length} start-samay (offset)`);
console.log('niyam | lock | $/lock | random $/lock | random se behtar (runs) | phansi | ausat sabse neeche | 5% bura (ausat) | sabse bura | max lot | H1 / H2 $/lock');
const rows = [...A.values()];
for (const a of rows) console.log(`${a.name} | ${a.locked} | ${f(a.pl / a.locked)} | ${a.rndN ? f(a.rnd / a.locked) : '-'} | ${a.rndN ? a.wins + '/' + a.rndN : '-'} | ${a.stuck} | ${f(a.minSum / a.locked)} | ${f(a.p5.reduce((x, y) => x + y, 0) / a.p5.length)} | ${f(a.worst, 0)} | ${a.maxLot.toFixed(2)} | ${f(a.h1 / a.runs)} / ${f(a.h2 / a.runs)}`);
