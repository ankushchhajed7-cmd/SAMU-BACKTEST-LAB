// S6 recovery — "100% मज़बूत पल" paper test (Ankush 17 Dec 2026, Strategy 6 / PERSONAL FX).
// Niyam (18 Dec ke routine jaise, data dekh kar badle nahi):
//   STRONG BUY (5m candle band hone par): 1h close > 1h EMA20 > 1h EMA50; 15m close > 15m EMA20;
//     5m close > 5m EMA20; pichhli 3 lagataar 5m candle hari; 5m RSI14 60..75.
//   STRONG SELL: ulta (1h close < EMA20 < EMA50, 15m/5m close EMA20 ke neeche, 3 laal, RSI14 25..40).
//   Paper trade: signal candle ke close par 0.01 lot, TP +$0.50, SL -$3, ek waqt par ek trade
//   (khula ho to naya signal sirf gina), 3 ghante me kuch na lage to us bhaav par band,
//   ek minute me TP + SL dono = SL. MAE (TP se pehle sabse zyada ulta, $). Har trade ki ULTI disha bhi.
//   1h / 15m = sirf poori band ho chuki candle.
// $ hisaab: US OIL contract maana 1000 bbl / lot -> 0.01 lot = 10 bbl ($0.10 chaal = $1). --bbl se badlo.
// Spread: do hisaab — "bid" (spread nahi) aur "real" (Dukascopy bid/ask: BUY ask par khule bid par band, SELL ulta).
// Chalao: node research/s6-recovery/strong.mjs --bid oil-bid.csv --ask oil-ask.csv --day 2026-12-17 --out DIR
//         node research/s6-recovery/strong.mjs --selftest
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import {pathToFileURL} from 'url';

const A = Object.fromEntries(process.argv.slice(2).reduce((acc, x, i, arr) => { if(x.startsWith('--')) acc.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return acc }, []));
const M = 60e3, IST = 330 * M;
export const CFG = {tpUsd: 0.5, slUsd: 3, maxMin: 180, lot: 0.01, rsiBuy: [60, 75], rsiSell: [25, 40]};

export function readCsv(f){
  let txt = fs.readFileSync(f); if(f.endsWith('.gz')) txt = zlib.gunzipSync(txt);
  const out = [];
  for(const ln of txt.toString('utf8').split(/\r?\n/)){
    const p = ln.split(','); if(p.length < 5 || isNaN(+p[0])) continue;
    out.push({t: +p[0], o: +p[1], h: +p[2], l: +p[3], c: +p[4]});
  }
  return out.sort((a, b) => a.t - b.t);
}
export function agg(b1, ms){
  const out = []; let cur = null;
  for(const b of b1){ const t0 = Math.floor(b.t / ms) * ms;
    if(!cur || cur.t !== t0){ cur = {t: t0, end: t0 + ms, o: b.o, h: b.h, l: b.l, c: b.c}; out.push(cur) }
    else{ cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c } }
  return out;
}
export function ema(v, n){ const k = 2 / (n + 1), out = []; let e = v[0]; for(let i = 0; i < v.length; i++){ e = i ? v[i] * k + e * (1 - k) : v[0]; out.push(e) } return out }
export function rsi(v, n = 14){
  const out = new Array(v.length).fill(null); let g = 0, l = 0;
  for(let i = 1; i < v.length; i++){
    const d = v[i] - v[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if(i <= n){ g += up; l += dn; if(i === n){ g /= n; l /= n; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l) } }
    else{ g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l) }
  }
  return out;
}
/* signals on bid M1: [{t (5m band hone ka waqt), dir, price, rsi}] */
export function signals(b1){
  const c5 = agg(b1, 5 * M), c15 = agg(b1, 15 * M), c60 = agg(b1, 60 * M);
  const e5 = ema(c5.map(x => x.c), 20), r5 = rsi(c5.map(x => x.c), 14);
  const e15 = ema(c15.map(x => x.c), 20), e60a = ema(c60.map(x => x.c), 20), e60b = ema(c60.map(x => x.c), 50);
  const last = (arr, t) => { let lo = 0, hi = arr.length - 1, k = -1; while(lo <= hi){ const m = (lo + hi) >> 1; if(arr[m].end <= t){ k = m; lo = m + 1 } else hi = m - 1 } return k };
  const out = [];
  for(let i = 3; i < c5.length - 1; i++){        // aakhri (shayad adhoori) 5m candle chhodo
    const t = c5[i].end, j = last(c15, t), h = last(c60, t);
    if(j < 20 || h < 50 || r5[i] == null || i < 30) continue;
    const g3 = [0, 1, 2].every(k => c5[i - k].c > c5[i - k].o), r3 = [0, 1, 2].every(k => c5[i - k].c < c5[i - k].o);
    const H = c60[h].c, ok = (dir) => dir > 0
      ? H > e60a[h] && e60a[h] > e60b[h] && c15[j].c > e15[j] && c5[i].c > e5[i] && g3 && r5[i] >= CFG.rsiBuy[0] && r5[i] <= CFG.rsiBuy[1]
      : H < e60a[h] && e60a[h] < e60b[h] && c15[j].c < e15[j] && c5[i].c < e5[i] && r3 && r5[i] >= CFG.rsiSell[0] && r5[i] <= CFG.rsiSell[1];
    if(ok(1)) out.push({t, dir: 1, price: c5[i].c, rsi: +r5[i].toFixed(1)});
    else if(ok(-1)) out.push({t, dir: -1, price: c5[i].c, rsi: +r5[i].toFixed(1)});
  }
  return out;
}
/* ek trade. bid/ask = {b, idx}. mode 'bid' = spread nahi. */
export function trade(bid, ask, t, dir, perUsd, mode){
  const tp = CFG.tpUsd / perUsd, sl = CFG.slUsd / perUsd;   // price doori
  const i0 = bid.idx.get(t - M); if(i0 === undefined) return null;
  const A_ = i => { const b = bid.b[i]; if(mode === 'bid') return b; const k = ask.idx.get(b.t); return k === undefined ? null : ask.b[k] };
  const a0 = A_(i0); if(!a0) return null;
  const entry = dir > 0 ? a0.c : bid.b[i0].c, spread = +(a0.c - bid.b[i0].c).toFixed(3);
  let mae = 0;
  for(let i = i0 + 1; i < bid.b.length; i++){
    const b = bid.b[i], a = A_(i) || {h: b.h + spread, l: b.l + spread, c: b.c + spread};
    const mins = Math.round((b.t - t) / M) + 1;
    if(b.t >= t + CFG.maxMin * M){ const px = dir > 0 ? bid.b[i - 1].c : (A_(i - 1) || {c: bid.b[i - 1].c + spread}).c; const r = (dir > 0 ? px - entry : entry - px) * perUsd; return {res: 'TIME', usd: +r.toFixed(2), mae: +mae.toFixed(2), min: mins - 1, entry, spread} }
    const fav = dir > 0 ? b.h - entry : entry - a.l, adv = dir > 0 ? entry - b.l : a.h - entry;
    if(adv >= sl) return {res: 'SL', usd: -CFG.slUsd, mae: CFG.slUsd, min: mins, entry, spread};
    if(fav >= tp) return {res: 'TP', usd: CFG.tpUsd, mae: +Math.max(mae, adv * perUsd).toFixed(2), min: mins, entry, spread};
    mae = Math.max(mae, adv * perUsd);
  }
  return {res: 'OPEN', usd: 0, mae: +mae.toFixed(2), min: 0, entry, spread};
}
export function run(bidB, askB, from, to, perUsd, mode){
  const bid = {b: bidB, idx: new Map(bidB.map((x, i) => [x.t, i]))}, ask = {b: askB, idx: new Map(askB.map((x, i) => [x.t, i]))};
  const sig = signals(bidB).filter(s => s.t >= from && s.t < to);
  const trades = []; let busyTill = 0, skipped = 0;
  for(const s of sig){
    if(s.t < busyTill){ skipped++; continue }
    const r = trade(bid, ask, s.t, s.dir, perUsd, mode), o = trade(bid, ask, s.t, -s.dir, perUsd, mode);
    if(!r) continue;
    trades.push({...s, ...r, opp: o});
    busyTill = r.res === 'OPEN' ? Infinity : s.t + r.min * M;
  }
  const sum = (arr, f) => +arr.reduce((a, x) => a + f(x), 0).toFixed(2);
  const st = arr => ({n: arr.length, win: arr.filter(x => x.res === 'TP').length, sl: arr.filter(x => x.res === 'SL').length, time: arr.filter(x => x.res === 'TIME').length, usd: sum(arr, x => x.usd)});
  return {signals: sig.length, skipped, trades, all: st(trades), buy: st(trades.filter(x => x.dir > 0)), sell: st(trades.filter(x => x.dir < 0)),
    opp: st(trades.map(x => x.opp).filter(Boolean)), avgMae: trades.length ? +(sum(trades, x => x.mae) / trades.length).toFixed(2) : 0,
    avgSpread: trades.length ? +(trades.reduce((a, x) => a + x.spread, 0) / trades.length).toFixed(3) : 0};
}
const fmtT = t => new Date(t + IST).toISOString().slice(11, 16);
const dayRange = d => { const s = Date.parse(d + 'T00:00:00Z') - IST; return [s, s + 864e5] };

export function report(bidB, askB, days, outDir){
  const L = ['# S6 मज़बूत पल paper test — US OIL (LIGHTCMDUSD, Dukascopy M1)', '',
    'Niyam: 1h close>EMA20>EMA50 · 15m close>EMA20 · 5m close>EMA20 · 3 lagataar hari · RSI14 60–75 = BUY (SELL ulta, RSI 25–40). 0.01 lot, TP +$0.50, SL −$3, max 3 ghante, ek waqt par ek trade. Samay IST.', '',
    'Contract maana: 1000 bbl / lot → 0.01 lot = 10 bbl ($0.10 chaal = $1) → TP = 0.05, SL = 0.30 bhaav me. Neeche 100 bbl / lot wala bhi.', ''];
  const json = {};
  for(const d of days){
    const [f, t] = dayRange(d); json[d] = {};
    for(const [bbl, mode] of [[1000, 'bid'], [1000, 'real'], [100, 'bid'], [100, 'real']]){
      const perUsd = bbl * CFG.lot, r = run(bidB, askB, f, t, perUsd, mode); json[d][`${bbl}-${mode}`] = r;
      L.push(`## ${d} (IST) · ${bbl} bbl/lot · ${mode === 'bid' ? 'spread nahi' : 'asli Dukascopy spread (ausat ' + r.avgSpread + ')'}`, '',
        `Signal ${r.signals} (khule trade ke dauraan gine: ${r.skipped}) · Trade ${r.all.n}: TP ${r.all.win} · SL ${r.all.sl} · 3 ghante band ${r.all.time} · **$ ${r.all.usd}** · ausat MAE $${r.avgMae}`,
        `BUY ${r.buy.n} (jeet ${r.buy.win}, $ ${r.buy.usd}) · SELL ${r.sell.n} (jeet ${r.sell.win}, $ ${r.sell.usd}) · ULTI disha: jeet ${r.opp.win}/${r.opp.n}, $ ${r.opp.usd}`, '');
      if(bbl === 1000){
        L.push('| # | Samay | Disha | Entry | RSI | Nateeja | $ | MAE $ | Min | Ulti disha |', '|---|---|---|---|---|---|---|---|---|---|');
        r.trades.forEach((x, i) => L.push(`| ${i + 1} | ${fmtT(x.t)} | ${x.dir > 0 ? 'BUY' : 'SELL'} | ${x.entry} | ${x.rsi} | ${x.res} | ${x.usd} | ${x.mae} | ${x.min} | ${x.opp ? x.opp.res + ' ' + x.opp.usd : '-'} |`));
        L.push('');
      }
    }
  }
  fs.mkdirSync(outDir, {recursive: true});
  fs.writeFileSync(path.join(outDir, 'REPORT.md'), L.join('\n') + '\n');
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(json, null, 1));
  return L.join('\n');
}

function selftest(){
  // banaya hua data: dheere chadhta bhaav + chhoti lehar -> BUY signal aane chahiye, SELL nahi
  const b = [], a = []; let p = 60; const t0 = Date.parse('2026-12-10T00:00:00Z');
  for(let i = 0; i < 6 * 1440; i++){ const t = t0 + i * M; p += 0.002 + 0.01 * Math.sin(i / 17); b.push({t, o: p - 0.004, h: p + 0.01, l: p - 0.01, c: p}); a.push({t, o: p, h: p + 0.04, l: p + 0.02, c: p + 0.03}) }
  const s = signals(b); const buys = s.filter(x => x.dir > 0).length, sells = s.filter(x => x.dir < 0).length;
  const ok1 = buys > 0 && sells === 0;
  const r = run(b, a, t0 + 3 * 864e5, t0 + 6 * 864e5, 10, 'bid');
  const ok2 = r.trades.every((x, i, arr) => !i || x.t >= arr[i - 1].t + arr[i - 1].min * M);
  // TP+SL ek hi minute -> SL
  const bb = [{t: 0, o: 1, h: 1, l: 1, c: 1}, {t: M, o: 1, h: 2, l: 0, c: 1}];
  const tr = trade({b: bb, idx: new Map([[0, 0], [M, 1]])}, {b: bb, idx: new Map([[0, 0], [M, 1]])}, M, 1, 10, 'bid');
  const ok3 = tr.res === 'SL' && tr.usd === -3;
  const ok4 = Math.abs(rsi([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])[14] - 100) < 1e-9;
  console.log(`selftest: buy ${buys} sell ${sells} ${ok1 ? 'OK' : 'FAIL'} · ek-trade ${ok2 ? 'OK' : 'FAIL'} · TP+SL=SL ${ok3 ? 'OK' : 'FAIL'} · rsi ${ok4 ? 'OK' : 'FAIL'}`);
  if(!(ok1 && ok2 && ok3 && ok4)) process.exit(1);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if(!isMain){}  // daily.mjs jaise import kare to kuch na chale
else if(A.selftest) selftest();
else if(A.bid){
  const bidB = readCsv(A.bid), askB = A.ask ? readCsv(A.ask) : bidB;
  const days = String(A.day || '').split(',').filter(Boolean);
  console.log(report(bidB, askB, days, A.out || 'research/s6-recovery/out'));
}
