// check_zones.py ke liye: har 7ve din ke demand zone (DS DW WS WW) ka mid likho.
import fs from 'fs';
import { loadM1 } from '../confluence-niraj/run.mjs';
import { buildZones } from './zones.mjs';
const [sym, out, ...files] = process.argv.slice(2);
const Z = buildZones(loadM1(files), sym); const days = {}; let c = 0;
for (const [k, v] of Z.byDay) { if (!v.full || c++ % 7) continue; days[k] = {}; for (const z of v.zones) if (z.side > 0) days[k][z.layer] = z.mid; }
fs.writeFileSync(out, JSON.stringify({ sym, days }));
