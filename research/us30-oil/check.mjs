// US30 ⚡ संकेत -> US OIL trade: इत्तेफ़ाक या सच? (Ankush, 17 Dec 2026)
// Ankush ne SAMU FX PRIME me US30 ka analysis dekh kar trade US OIL par liye, ~20 me 20 plus ($0.50 lock).
// Ye script wahi niyam (app ka pressure5 + readiness, COPY in pressure.mjs) US30 ke Dukascopy M1 par chalata hai:
//   har 5m candle me 2:00 ya 3:00 minute par (M1 band hone par) -> ⚡ confidence >= 75% AUR 🎯 trade lene layak = 100%
//   -> US OIL par usi disha me trade (asli bid / ask), TP +$0.50 (0.01 lot), SL $0.50 / $1 / $3, max 60 min.
// Tulna: ULTI disha aur SIKKA (har trade par 50/50 = dono ka ausat). Sikke se behtar na ho to = ittefaq.
// Chalao:
//   node research/us30-oil/check.mjs --us30 us30-bid.csv --oilb oil-bid.csv --oila oil-ask.csv \
//        --from 2026-12-17T17:30:00Z --to 2026-12-18T14:30:00Z --n 20 --out research/us30-oil/out
// CSV = dukascopy-node m1 (timestamp ms,open,high,low,close). --selftest = bina data ke chhota test.
import fs from 'fs'; import path from 'path';
import {pressure5} from './pressure.mjs';

const A = Object.fromEntries(process.argv.slice(2).reduce((acc, x, i, arr) => { if(x.startsWith('--')) acc.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return acc }, []));
const M = 60e3, F = 300e3;
export const CFG = {tpUsd: 0.5, slUsd: [0.5, 1, 3], contracts: [1000, 100], lot: 0.01, maxMin: 60, spreadDefault: 0.03, confMin: 75, readyMin: 100};

export function readCsv(f){
  const out = [];
  for(const ln of fs.readFileSync(f, 'utf8').split(/\r?\n/)){
    const p = ln.split(','); if(p.length < 5 || isNaN(+p[0])) continue;
    out.push({t: +p[0], o: +p[1], h: +p[2], l: +p[3], c: +p[4]});
  }
  return out.sort((a, b) => a.t - b.t);
}
/* M1 -> 5m (sirf poori ho chuki minute) */
function agg5(b1){
  const out = []; let cur = null;
  for(const b of b1){ const t0 = Math.floor(b.t / F) * F;
    if(!cur || cur.t !== t0){ cur = {t: t0, o: b.o, h: b.h, l: b.l, c: b.c}; out.push(cur) }
    else{ cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c } }
  return out;
}
/* US30 par sanket dhoondo: [{t (entry ka waqt ms), dir, conf, ready, el}] */
export function signals(us, from, to){
  const out = [], idx = new Map(us.map((b, i) => [b.t, i]));
  for(let t0 = Math.floor(from / F) * F; t0 < to; t0 += F){
    if(t0 < from) continue;
    for(const el of [2, 3]){
      const now = t0 + el * M, i = idx.get(now - M); if(i === undefined) continue;   // abhi band hui minute
      if(!idx.has(t0)) break;                                                         // candle ka pehla minute hi nahi
      const b1 = us.slice(Math.max(0, i - 400), i + 1), b5 = agg5(b1);
      let p; try{ p = pressure5({b1, b5, live: us[i].c, now, sym: 'US30'}) }catch(e){ continue }
      if(!p.even && p.conf >= CFG.confMin && p.ready.pct >= CFG.readyMin){ out.push({t: now, dir: p.dir, conf: p.conf, ready: p.ready.pct, el, us30: us[i].c, mvA: p.mvA}); break }
    }
  }
  return out;
}
/* US OIL par ek trade: dir +1 BUY / -1 SELL. Ek hi minute me TP aur SL dono -> SL (sakht). */
export function trade(ob, oa, t, dir, tpP, slP, maxMin, spD){
  const i0 = ob.idx.get(t - M); if(i0 === undefined) return null;
  const ask = i => (oa.idx.has(ob.b[i].t) ? oa.b[oa.idx.get(ob.b[i].t)] : null);
  const a0 = ask(i0), bid0 = ob.b[i0].c, ask0 = a0 ? a0.c : bid0 + spD;
  const entry = dir > 0 ? ask0 : bid0;
  for(let i = i0 + 1; i < ob.b.length && ob.b[i].t < t + maxMin * M; i++){
    const b = ob.b[i], a = ask(i) || {h: b.h + spD, l: b.l + spD, c: b.c + spD};
    const fav = dir > 0 ? b.h - entry : entry - a.l, adv = dir > 0 ? entry - b.l : a.h - entry;
    const hitS = adv >= slP, hitT = fav >= tpP;
    if(hitS) return {r: -slP, res: 'SL', min: Math.round((b.t - t) / M) + 1, both: hitT};
    if(hitT) return {r: tpP, res: 'TP', min: Math.round((b.t - t) / M) + 1};
  }
  const last = ob.b.filter(b => b.t < t + maxMin * M).pop(), la = last && ask(ob.b.indexOf(last));
  const ex = dir > 0 ? last.c : (la ? la.c : last.c + spD);
  return {r: dir > 0 ? ex - entry : entry - ex, res: 'TIME', min: maxMin};
}
function rng(seed){ let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
export function evalSet(sig, ob, oa, contract, slUsd){
  const k = contract * CFG.lot, tpP = CFG.tpUsd / k, slP = slUsd / k, rows = [];
  for(const s of sig){
    const d = s.dir === 'BUY' ? 1 : -1, a = trade(ob, oa, s.t, d, tpP, slP, CFG.maxMin, CFG.spreadDefault), b = trade(ob, oa, s.t, -d, tpP, slP, CFG.maxMin, CFG.spreadDefault);
    if(!a || !b) continue;
    rows.push({...s, sig: a, opp: b, usd: +(a.r * k).toFixed(2), oppUsd: +(b.r * k).toFixed(2)});
  }
  const sum = f => rows.reduce((p, x) => p + f(x), 0), n = rows.length;
  const w = rows.filter(x => x.sig.res === 'TP' || (x.sig.res === 'TIME' && x.sig.r > 0)).length;
  const wo = rows.filter(x => x.opp.res === 'TP' || (x.opp.res === 'TIME' && x.opp.r > 0)).length;
  /* sikka: har trade par 50/50 disha. 20,000 baar ulat-pulat -> sikka kitni baar sanket jitna ya zyada jeeta */
  const R = rng(7); let ge = 0; const T = 20000;
  const winOf = x => (x.res === 'TP' || (x.res === 'TIME' && x.r > 0)) ? 1 : 0;
  for(let j = 0; j < T; j++){ let c = 0; for(const x of rows) c += winOf(R() < 0.5 ? x.sig : x.opp); if(c >= w) ge++ }
  return {contract, slUsd, tpUsd: CFG.tpUsd, tpPrice: +tpP.toFixed(4), slPrice: +slP.toFixed(4), n,
    sig: {win: w, pct: n ? Math.round(w / n * 100) : 0, usd: +sum(x => x.usd).toFixed(2)},
    opp: {win: wo, pct: n ? Math.round(wo / n * 100) : 0, usd: +sum(x => x.oppUsd).toFixed(2)},
    coin: {pct: n ? Math.round((w + wo) / 2 / n * 100) : 0, usd: +(sum(x => x.usd + x.oppUsd) / 2).toFixed(2)},
    pCoin: n ? +(ge / T).toFixed(3) : null, rows};
}
const ist = t => new Date(t + 5.5 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
export function report({sigAll, sig, sets, from, to, n, oilSpread, W}){
  const L = [];
  L.push(`# US30 ⚡ संकेत → US OIL trade: इत्तेफ़ाक या सच?`, '');
  L.push(`- समय (IST): **${(W || [[from, to]]).map(([a, b]) => ist(a) + ' → ' + ist(b).slice(11)).join(' और ')}** · Data: Dukascopy M1 (US30 = USA30IDXUSD bid, US OIL = LIGHTCMDUSD bid + ask, UTC)`);
  L.push(`- नियम (app SAMU FX PRIME v1.0.14 जैसा): 5m candle के 2:00 या 3:00 मिनट पर ⚡ confidence ≥ ${CFG.confMin}% **और** 🎯 trade लेने लायक = ${CFG.readyMin}% → US OIL पर उसी दिशा में trade, 0.01 lot, TP +$${CFG.tpUsd}, max ${CFG.maxMin} मिनट (फिर बाज़ार भाव पर बंद)। एक ही मिनट में TP और SL दोनों → SL गिना।`);
  L.push(`- संकेत मिले: ${sigAll.length} (इस समय में) · जाँचे: ${n ? `पहले ${sig.length} (सीमा ${n})` : `सारे ${sig.length}`} · US OIL औसत spread ${oilSpread != null ? oilSpread.toFixed(3) : '—'}`);
  L.push(`- ⚠ $ का हिसाब broker के contract पर टिका है: 1 lot = 1000 barrel हो तो $0.50 = भाव में ${(0.5 / 10).toFixed(2)} की चाल; 100 barrel हो तो ${(0.5 / 1).toFixed(2)}। दोनों दिखाए हैं — Ankush अपने MT5 में USOIL → Specification → Contract size देखें।`, '');
  L.push('| Contract | SL ($) | Trade | संकेत की दिशा जीत | संकेत $ | उल्टी दिशा जीत | सिक्का (50/50) जीत | सिक्के से इत्तेफ़ाक का chance |', '|---|---|---|---|---|---|---|---|');
  for(const s of sets) L.push(`| ${s.contract} bbl | ${s.slUsd} | ${s.n} | ${s.sig.win}/${s.n} (${s.sig.pct}%) | ${s.sig.usd >= 0 ? '+' : ''}${s.sig.usd} | ${s.opp.win}/${s.n} (${s.opp.pct}%) | ${s.coin.pct}% | ${s.pCoin == null ? '—' : Math.round(s.pCoin * 100) + '%'} |`);
  L.push('', '**कैसे पढ़ें:** "इत्तेफ़ाक का chance" = हर trade पर सिक्का उछालकर दिशा चुनें तो कितनी बार संकेत जितनी (या ज़्यादा) जीत मिलती है। 5% से कम = संकेत में दम; 30% से ज़्यादा = इत्तेफ़ाक जैसा। उल्टी दिशा भी लगभग उतनी ही जीते तो छोटा TP ($0.50) ही जीत दिला रहा है, संकेत नहीं।', '');
  const main = sets.find(s => s.contract === 1000 && s.slUsd === 1) || sets[0];
  if(main && main.rows.length){
    L.push(`## Trade सूची (contract ${main.contract}, SL $${main.slUsd})`, '', '| # | समय IST | US30 संकेत | conf | US OIL नतीजा | $ | उल्टी दिशा |', '|---|---|---|---|---|---|---|');
    main.rows.forEach((x, i) => L.push(`| ${i + 1} | ${ist(x.t)} | ${x.dir} (${x.el}:00) | ${x.conf}% | ${x.sig.res} ${x.sig.min} मिनट${x.sig.both ? ' (एक मिनट में दोनों)' : ''} | ${x.usd >= 0 ? '+' : ''}${x.usd} | ${x.opp.res} ${x.oppUsd >= 0 ? '+' : ''}${x.oppUsd} |`));
  }
  return L.join('\n') + '\n';
}

function selftest(){
  // nakli data: US30 lagataar upar, oil bhi upar -> BUY sanket + TP; ulti disha SL
  const t0 = Date.UTC(2026, 11, 16, 10, 0), us = [], ob = [], oa = [];
  for(let i = 0; i < 600; i++){ const t = t0 + i * M, p = 48000 + i * 2 + (i % 5) * 1.5; us.push({t, o: p - 1, h: p + 1, l: p - 2, c: p});
    const q = 70 + i * 0.01; ob.push({t, o: q - 0.005, h: q + 0.02, l: q - 0.01, c: q}); oa.push({t, o: q + 0.025, h: q + 0.05, l: q + 0.02, c: q + 0.03}) }
  const ix = b => ({b, idx: new Map(b.map((x, i) => [x.t, i]))});
  const sg = signals(us, t0 + 150 * M, t0 + 500 * M);
  if(!sg.length || sg.some(s => s.dir !== 'BUY')) throw new Error('selftest: BUY sanket nahi mila ' + JSON.stringify(sg.slice(0, 2)));
  const s = evalSet(sg, ix(ob), ix(oa), 1000, 1);
  if(s.sig.win !== s.n || s.opp.win !== 0) throw new Error('selftest: nateeja galat ' + JSON.stringify({n: s.n, w: s.sig.win, o: s.opp.win}));
  if(s.pCoin > 0.01) throw new Error('selftest: pCoin ' + s.pCoin);
  console.log('selftest OK:', sg.length, 'sanket, sab BUY, TP', s.sig.win + '/' + s.n, 'ulti', s.opp.win, 'pCoin', s.pCoin);
}

if(import.meta.url === `file://${process.argv[1]}`){
  if(A.selftest){ selftest(); process.exit(0) }
  /* v0.9.45: kai samay-khidki: --windows "FROM/TO,FROM/TO" (UTC ISO). --n 0 = SAARE sanket */
  const W = A.windows ? String(A.windows).split(',').map(x => x.split('/').map(Date.parse)) : [[Date.parse(A.from), Date.parse(A.to)]];
  const from = Math.min(...W.map(w => w[0])), to = Math.max(...W.map(w => w[1])), n = A.n === undefined ? 20 : +A.n, out = A.out || 'research/us30-oil/out';
  const us = readCsv(A.us30), obB = readCsv(A.oilb), oaB = A.oila && fs.existsSync(A.oila) ? readCsv(A.oila) : [];
  const ix = b => ({b, idx: new Map(b.map((x, i) => [x.t, i]))}), ob = ix(obB), oa = ix(oaB);
  const inW = t => W.some(([a, b]) => t >= a && t < b);
  const sp = oaB.length ? obB.filter(b => oa.idx.has(b.t) && inW(b.t)).map(b => oa.b[oa.idx.get(b.t)].c - b.c) : [];
  const oilSpread = sp.length ? sp.reduce((p, x) => p + x, 0) / sp.length : null;
  if(oilSpread != null) CFG.spreadDefault = oilSpread;
  const sigAll = W.flatMap(([a, b]) => signals(us, a, b)), sig = n ? sigAll.slice(0, n) : sigAll;
  const sets = [];
  for(const c of CFG.contracts) for(const sl of CFG.slUsd) sets.push(evalSet(sig, ob, oa, c, sl));
  fs.mkdirSync(out, {recursive: true});
  const meta = {windows: W.map(w => w.map(t => new Date(t).toISOString())), n, us30Bars: us.length, oilBars: obB.length, oilAskBars: oaB.length, oilSpread, signalsAll: sigAll.length, made: new Date().toISOString()};
  fs.writeFileSync(path.join(out, 'REPORT.md'), report({sigAll, sig, sets, from, to, n, oilSpread, W}));
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({meta, sets: sets.map(({rows, ...s}) => s), trades: sets.find(s => s.contract === 1000 && s.slUsd === 1).rows}, null, 1));
  console.log(JSON.stringify(meta));
  for(const s of sets) console.log(`contract ${s.contract} SL $${s.slUsd}: ${s.n} trade · sanket ${s.sig.win} jeet ${s.sig.usd}$ · ulta ${s.opp.win} · sikka ${s.coin.pct}% · ittefaq ${s.pCoin}`);
}
