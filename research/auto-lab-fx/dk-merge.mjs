// Dukascopy bid + ask M1 CSV (timestamp ms,open,high,low,close) -> ek file har saal:
// time(unix s)\tbidO\tbidH\tbidL\tbidC\taskO\taskH\taskL\taskC   (sirf woh minute jahan bid + ask dono hain)
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
const [, , IN, OUT] = process.argv;
fs.mkdirSync(OUT, { recursive: true });
const files = fs.readdirSync(IN);
const read = f => {
  const m = new Map();
  for (const ln of fs.readFileSync(path.join(IN, f), 'utf8').split(/\r?\n/)) {
    const p = ln.split(','); if (p.length < 5 || isNaN(+p[0])) continue;
    m.set(Math.round(+p[0] / 1000), [+p[1], +p[2], +p[3], +p[4]]);
  }
  return m;
};
const summary = {};
for (let y = 2021; y <= 2026; y++) {
  const fb = files.find(f => f.startsWith(`xau-${y}-bid`)), fa = files.find(f => f.startsWith(`xau-${y}-ask`));
  if (!fb || !fa) { summary[y] = { error: 'missing ' + (!fb ? 'bid ' : '') + (!fa ? 'ask' : '') }; continue; }
  const B = read(fb), A = read(fa);
  const ts = [...B.keys()].filter(t => A.has(t)).sort((a, b) => a - b);
  const lines = ['time\tbo\tbh\tbl\tbc\tao\tah\tal\tac'];
  let bad = 0, spSum = 0;
  for (const t of ts) {
    const b = B.get(t), a = A.get(t);
    if (a[0] < b[0] || a[3] < b[3]) bad++;
    spSum += a[0] - b[0];
    lines.push([t, ...b.map(v => v.toFixed(3)), ...a.map(v => v.toFixed(3))].join('\t'));
  }
  fs.writeFileSync(path.join(OUT, `XAUUSD_M1_${y}.csv.gz`), zlib.gzipSync(lines.join('\n')));
  summary[y] = { bid: B.size, ask: A.size, joined: ts.length, from: new Date(ts[0] * 1000).toISOString(), to: new Date(ts[ts.length - 1] * 1000).toISOString(), avgSpread: +(spSum / ts.length).toFixed(3), askBelowBid: bad };
}
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
