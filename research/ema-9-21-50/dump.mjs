// Jaanch ke liye: ek data + timeframe ki candle CSV me (node dump.mjs OIL-13Y 240 out.csv)
import { writeFileSync } from 'node:fs';
import { datasets } from './bt.mjs';
import { resample } from '../grid-30/engine.mjs';
const [id, tf, file] = process.argv.slice(2), D = datasets().find(d => d.id === id), T = +tf;
const H = (D.base && T === D.base) ? D.B : resample(D.B, T);
let s = 't,o,h,l,c\n'; for (let i = 0; i < H.n; i++) s += `${H.t[i]},${H.o[i]},${H.h[i]},${H.l[i]},${H.c[i]}\n`;
writeFileSync(file, s);
