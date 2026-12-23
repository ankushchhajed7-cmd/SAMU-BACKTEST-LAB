/* Dukascopy tick csv (timestamp,askPrice,bidPrice,...) -> chhota binary: har tick 10 byte = int32 ms-din-me, int32 mid*10000, int16 spread*10000; gzip */
import fs from 'node:fs'; import zlib from 'node:zlib';
const [, , f, day, out] = process.argv, t0 = Date.parse(day + 'T00:00:00Z');
const L = fs.readFileSync(f, 'utf8').trim().split('\n'), H = L[0].split(','), ia = H.findIndex(x => /ask.*price|^ask$/i.test(x)), ib = H.findIndex(x => /bid.*price|^bid$/i.test(x));
const R = []; let pm = null, ps = null;
for(let i = 1; i < L.length; i++){ const v = L[i].split(','), t = +v[0] - t0, a = +v[ia], b = +v[ib]; if(!(a > 0 && b > 0)) continue; const m = Math.round((a + b) * 5000), s = Math.round((a - b) * 10000); if(m === pm && s === ps) continue; pm = m; ps = s; R.push([t, m, s]) }
const B = Buffer.alloc(R.length * 10); R.forEach((r, i) => { B.writeInt32LE(r[0], i * 10); B.writeInt32LE(r[1], i * 10 + 4); B.writeInt16LE(Math.min(32767, r[2]), i * 10 + 8) });
fs.writeFileSync(out, zlib.gzipSync(B, {level: 9})); console.log(day, H.join('|'), L.length - 1, '->', R.length);
