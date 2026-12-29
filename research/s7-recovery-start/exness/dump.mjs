// EA code jaanch ke liye: chuni hui cycle ka Lab nateeja (TURANT aur T2+VOL 2x) CSV me. node exness/dump.mjs <out> <kitni>
import fs from 'fs';
const [out, n] = [process.argv[2], +process.argv[3]]; process.argv[1] = 'x'; process.argv[2] = process.argv[4] || '7';
const src = fs.readFileSync(new URL('./sweep.mjs', import.meta.url), 'utf8').replace("'../engine.mjs'", `'${new URL('../engine.mjs', import.meta.url).href}'`) + '\nexport { bars, starts, wSig, cfg, runCycle };';
fs.writeFileSync('/tmp/sw2.mjs', src); const { bars, starts, wSig, cfg, sigArr } = await import('/tmp/sw2.mjs'); const { runCycle } = await import(new URL('../engine.mjs', import.meta.url).href);
const arr = sigArr(2); let sd = 777; const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
const S = starts.filter(i => bars.t[i] >= Date.parse('2025-10-01') / 1e3), rows = [], seen = new Set(); let lk = 0, nl = 0;
while (lk < n || nl < n / 10) { const i0 = S[Math.floor(rnd() * S.length)], d = rnd() < .5 ? 1 : -1, k = i0 + ',' + d; if (seen.has(k)) continue; seen.add(k); const a = runCycle(bars, i0, d, cfg, null); if (a.locked ? lk >= n : nl >= n / 10) continue; a.locked ? lk++ : nl++; const b = runCycle(bars, i0, d, cfg, wSig(arr)()); rows.push([i0, d, a.lockT, a.end, a.why, a.pl.toFixed(2), a.trades, a.minFl.toFixed(2), b.lockT, b.startT, b.end, b.why, b.pl.toFixed(2), b.trades, b.minFl.toFixed(2)].join(',')); }
fs.writeFileSync(out, rows.join('\n') + '\n'); console.log(rows.length, 'cycle');
