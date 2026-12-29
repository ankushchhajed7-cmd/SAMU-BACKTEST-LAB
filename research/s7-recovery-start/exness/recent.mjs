// Oct 2025 se (aaj jaisa Exness feed, ~50-120 tick / min) aur Oct-Dec 2026: TURANT vs T2 + VOL 2x (har mahina)
import fs from 'fs';
process.argv[1] = 'recent.mjs';
const src = fs.readFileSync(new URL('./sweep.mjs', import.meta.url), 'utf8').replace("'../engine.mjs'", `'${new URL('../engine.mjs', import.meta.url).href}'`) + '\nexport { run, wSig, q, f };';
fs.writeFileSync('/tmp/sw.mjs', src); const { run, wSig, sigArr, q, f } = await import('/tmp/sw.mjs');
const A = run(null), R = run(wSig(sigArr(2)));
const tab = (nm, a, b) => { for (const [n, X] of [['TURANT', A], ['T2+VOL 2x', R]]) { const k = X.filter(r => r.locked && r.t0 >= a && r.t0 < b), op = k.filter(r => r.why === 'open' || r.why === 'dataend'), w = k.filter(r => r.startT).map(r => r.wait / 3600).sort((x, y) => x - y); console.log([nm, n, 'lock ' + k.length, '$/lock ' + f(k.reduce((s, r) => s + r.pl, 0) / k.length), '14 din baad khuli ' + op.length + (n[0] === 'T' && n[1] === '2' ? ' (shuru nahi ' + op.filter(r => !r.startT).length + ')' : ''), 'sabse bura ' + f(Math.min(...k.map(r => r.minFl)), 0), 'max lot ' + Math.max(...k.map(r => r.maxLot)).toFixed(2), '-$100 se neeche ' + k.filter(r => r.minFl < -100).length, 'intezaar ' + (w.length && n !== 'TURANT' ? q(w, .5).toFixed(1) + 'h / 90% ' + q(w, .9).toFixed(0) + 'h' : '-')].join(' | ')); } };
const D = s => Date.parse(s) / 1e3;
tab('Oct25-Dec26', D('2025-10-01'), D('2027-01-01')); tab('Oct25-Apr26', D('2025-10-01'), D('2026-05-01')); tab('May26-Dec26', D('2026-05-01'), D('2027-01-01')); tab('Oct-Dec26', D('2026-10-01'), D('2027-01-01'));
