/* SAMU Backtest Lab — STRONG $10 TP: "sirf ek taraf" jaanch (Gold, BTC).
   Sawaal: STRICT ka plus signal ki wajah se hai, ya bas bazaar us samay ek taraf chala (gold 2024–26 upar)?
   Usi STRICT samay par: (a) STRICT ki disha, (b) hamesha BUY, (c) hamesha SELL. Exit 48h ya SL $20, TP $10, 0.01 lot.
   Chalao: node research/strong-10tp/oneside.mjs data/dukascopy-scr */
import fs from 'fs'; import path from 'path';
import {load} from './signals.mjs';
import {makeValue, spreadOf} from './sim.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), DIR = process.argv[2] || 'data/dukascopy-scr';
const strict = x => x.adx >= 30 && (x.d > 0 ? x.rsi >= 58 && x.rsi <= 70 : x.rsi >= 30 && x.rsi <= 42) && x.bo === x.d;
const out = {};
for(const p of ['XAUUSD', 'BTCUSD']){
  const b = load(path.join(DIR, p + '_M15.csv.gz')), sig = JSON.parse(fs.readFileSync(path.join(HERE, 'signals', p + '.json'))), v = makeValue({})(p, 0), sp = spreadOf(p);
  for(const [H, SL] of [[48, 0], [0, 20]]) for(const force of [0, 1, -1]){
    let free = -1, n = 0, net = 0, eq = 0, pk = 0, dd = 0, buyN = 0, buyNet = 0, sellN = 0, sellNet = 0;
    for(const x of sig){ if(x.i <= free || !strict(x)) continue; const d = force || x.d, c0 = b[x.i].c, pn = q => d > 0 ? (q - c0 - sp) * v : (c0 - q - sp) * v;
      let r = null, k; for(k = x.i + 1; k < b.length; k++){ const w = d > 0 ? pn(b[k].l) : pn(b[k].h), be = d > 0 ? pn(b[k].h) : pn(b[k].l);
        if(SL && w <= -SL){ r = -SL; break } if(be >= 10){ r = 10; break } if(H && b[k].t - b[x.i].t >= H * 3600e3){ r = pn(b[k].c); break } }
      if(r == null){ k = b.length - 1; r = pn(b[k].c) }
      free = k; n++; net += r; eq += r; pk = Math.max(pk, eq); dd = Math.min(dd, eq - pk);
      if(d > 0){ buyN++; buyNet += r } else { sellN++; sellNet += r } }
    const key = `${p} · ${H ? H + 'h' : 'SL $' + SL} · ${force ? (force > 0 ? 'hamesha BUY' : 'hamesha SELL') : 'STRICT disha'}`;
    out[key] = {n, net: +net.toFixed(0), dd: +dd.toFixed(0), buy: [buyN, +buyNet.toFixed(0)], sell: [sellN, +sellNet.toFixed(0)]};
    console.log(key, JSON.stringify(out[key])) } }
fs.writeFileSync(path.join(HERE, 'oneside-results.json'), JSON.stringify(out, null, 1));
