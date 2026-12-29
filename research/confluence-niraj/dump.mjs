// JS signal suchi (check.py se milane ke liye): node dump.mjs out.json [--htf] <m1 files...>
import fs from 'fs';
import { loadM1, toTF } from './run.mjs';
import { signals, htfAligned } from './ind.mjs';
const a = process.argv.slice(2); const out = a.shift(); const useHtf = a[0] === '--htf'; if (useHtf) a.shift();
const m = loadM1(a); const B = toTF(m, 300); const htf = htfAligned(B, toTF(m, 14400));
const { sig } = signals(B, { useHtf, htf });
fs.writeFileSync(out, JSON.stringify(sig.map(s => ({ t: B.t[s.i], dir: s.dir, risk: s.risk }))));
