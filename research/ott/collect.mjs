// OTT forward data collector (v0.9.16).
// Twelve Data XAU/USD 5min (UTC = Exness server time, 5 Dec 2026 ko 19 Nov ke bars se milaya) ko
// research/ott/data/XAUUSD_TD_M5.csv me jodta hai (duplicate hatake, time se sort).
// Usage: node collect.mjs <raw.txt>      raw = Twelve Data ka jawab jaisa ka taisa:
//          datetime;open;high;low;close   (har line: 2026-12-04 13:05:00;4190.1;...)
//        node collect.mjs --missing      Exness data ke baad se kaunse din abhi CSV me nahi (Mon–Fri, UTC)
//        node collect.mjs --skip YYYY-MM-DD   chhutti / adhoora din (Twelve Data me < 200 bar) → data/skip-days.txt, dobara nahi maanga jaayega
// Weekend bars (Sat, Sun 22:00 UTC se pehle, Fri 22:00 UTC ke baad) gold band hota hai → hataye jaate hain.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CSV = path.join(HERE, 'data', 'XAUUSD_TD_M5.csv');
export const FWD_FROM = '2026-11-19';            // Exness M1 data yahan tak hai (14:24 UTC)

export function readCsv(file = CSV) {
  if (!fs.existsSync(file)) return new Map();
  const m = new Map();
  for (const ln of fs.readFileSync(file, 'utf8').split(/\r?\n/).slice(1)) { if (!ln.trim()) continue; const [t, ...v] = ln.split(','); m.set(t, v.map(Number)); }
  return m;
}
const closed = t => { const d = new Date(t.replace(' ', 'T') + 'Z'), w = d.getUTCDay(), h = d.getUTCHours();
  return w === 6 || (w === 0 && h < 22) || (w === 5 && h >= 22); };

function merge(raw) {
  const m = readCsv(); let add = 0, skip = 0;
  for (const ln of fs.readFileSync(raw, 'utf8').split(/\r?\n/)) {
    const p = ln.trim().split(';'); if (p.length < 5 || !/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(p[0])) continue;
    const t = p[0].slice(0, 16), v = p.slice(1, 5).map(Number);
    if (v.some(x => !isFinite(x) || x <= 0) || closed(t)) { skip++; continue; }
    if (!m.has(t)) add++;
    m.set(t, v);
  }
  const keys = [...m.keys()].sort();
  fs.mkdirSync(path.dirname(CSV), { recursive: true });
  fs.writeFileSync(CSV, 'time_utc,open,high,low,close\n' + keys.map(k => k + ',' + m.get(k).map(x => +x.toFixed(3)).join(',')).join('\n') + '\n');
  console.log(JSON.stringify({ added: add, skipped: skip, bars: keys.length, from: keys[0], to: keys[keys.length - 1] }));
}

const SKIP = path.join(HERE, 'data', 'skip-days.txt');
const skips = () => new Set(fs.existsSync(SKIP) ? fs.readFileSync(SKIP, 'utf8').split(/\s+/).filter(Boolean) : []);
function missing() {
  const m = readCsv(), have = new Map(), sk = skips();
  for (const k of m.keys()) { const d = k.slice(0, 10); have.set(d, (have.get(d) || 0) + 1); }
  const out = [], today = new Date().toISOString().slice(0, 10);
  for (let d = new Date(FWD_FROM + 'T00:00:00Z'); d.toISOString().slice(0, 10) < today; d.setUTCDate(d.getUTCDate() + 1)) {
    const s = d.toISOString().slice(0, 10), w = d.getUTCDay();
    if (w === 0 || w === 6) continue;                 // Sunday 22:00+ wale bars Monday ke fetch me aa jaate hain
    if ((have.get(s) || 0) < 200 && !sk.has(s)) out.push(s);       // poora din ≈ 270 bar
  }
  console.log(JSON.stringify({ missing: out, haveDays: have.size }));
}

if (process.argv[1] && process.argv[1].endsWith('collect.mjs')) {
  if (process.argv[2] === '--missing') missing();
  else if (process.argv[2] === '--skip' && /^\d{4}-\d\d-\d\d$/.test(process.argv[3] || '')) {
    const sk = skips(); sk.add(process.argv[3]); fs.mkdirSync(path.dirname(SKIP), { recursive: true });
    fs.writeFileSync(SKIP, [...sk].sort().join('\n') + '\n'); console.log(JSON.stringify({ skipped: [...sk].sort() })); }
  else if (process.argv[2]) merge(process.argv[2]);
  else console.log('Usage: node collect.mjs <raw.txt> | --missing');
}
