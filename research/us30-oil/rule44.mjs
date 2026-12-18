// US OIL apna ⚡ card: Ankush ka 18 Dec niyam — 5m card ke CHAARON point ek disha (4/4 BUY ya 4/4 SELL) + confidence 75% se upar.
// (main chat 18 Dec 2026). App SAMU FX PRIME pressure5 ki COPY (pressure.mjs; app v1.0.20 me sirf order flow line judi, score wahi).
// Point "saath" = app jaisa: v > 0.05 BUY, v < -0.05 SELL (app.js side()). Har 5m candle ke 2:00 / 3:00 minute, pehla jo shart poori kare.
// Trade US OIL par: 0.01 lot = 10 bbl (Ankush ka MT5: $0.10 chaal = $1), asli Dukascopy bid/ask, TP +$0.50, SL $1 / $3, max 60 min, ek minute me TP+SL = SL.
// Tulna: ULTI disha + SIKKA (har trade par 50/50, 20,000 baar). Din (7:00–21:00 IST) aur raat (21:00–7:00 IST) alag.
// node research/us30-oil/rule44.mjs --oilb bid.csv --oila ask.csv --from 2026-12-15T00:00:00Z --to 2026-12-19T00:00:00Z --out research/us30-oil/rule44
import fs from 'fs'; import path from 'path';
import {pressure5} from './pressure.mjs';
import {readCsv, trade} from './check.mjs';

const A = Object.fromEntries(process.argv.slice(2).reduce((acc, x, i, arr) => { if(x.startsWith('--')) acc.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return acc }, []));
const M = 60e3, F = 300e3, BBL = 10, TP = 0.5, SLS = [1, 3], MAXMIN = 60;
const side = v => v > 0.05 ? 'BUY' : v < -0.05 ? 'SELL' : '–';
function agg5(b1){ const out = []; let cur = null;
  for(const b of b1){ const t0 = Math.floor(b.t / F) * F;
    if(!cur || cur.t !== t0){ cur = {t: t0, o: b.o, h: b.h, l: b.l, c: b.c}; out.push(cur) }
    else{ cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c } }
  return out }
const istH = t => ((new Date(t).getUTCHours() + new Date(t).getUTCMinutes() / 60 + 5.5) % 24);
const isNight = t => { const h = istH(t); return h >= 21 || h < 7 };
const ist = t => new Date(t + 5.5 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');

export function signals(ob, from, to, {needReady = false} = {}){
  const out = [], idx = ob.idx, b = ob.b;
  for(let t0 = Math.floor(from / F) * F; t0 < to; t0 += F){
    if(!idx.has(t0)) continue;
    for(const el of [2, 3]){
      const now = t0 + el * M, i = idx.get(now - M); if(i === undefined) continue;
      const b1 = b.slice(Math.max(0, i - 400), i + 1);
      let p; try{ p = pressure5({b1, b5: agg5(b1), live: b[i].c, now, sym: 'USOIL'}) }catch(e){ continue }
      if(p.even || !(p.conf > 75)) continue;
      const agree = p.parts.filter(x => side(x.v) === p.dir).length;
      if(agree < 4) continue;
      if(needReady && p.ready.pct < 100) continue;
      out.push({t: now, dir: p.dir, conf: p.conf, ready: p.ready.pct, el}); break;
    }
  }
  return out;
}
function rng(seed){ let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
function evalSet(sig, ob, oa, sl, sp){
  const k = BBL, tpP = TP / k, slP = sl / k, rows = [];
  for(const s of sig){ const d = s.dir === 'BUY' ? 1 : -1, a = trade(ob, oa, s.t, d, tpP, slP, MAXMIN, sp), o = trade(ob, oa, s.t, -d, tpP, slP, MAXMIN, sp);
    if(!a || !o) continue; rows.push({...s, night: isNight(s.t), a: {...a, usd: +(a.r * k).toFixed(2)}, o: {...o, usd: +(o.r * k).toFixed(2)}}) }
  const stat = R => { const n = R.length, w = R.filter(r => r.a.usd > 0).length, ow = R.filter(r => r.o.usd > 0).length;
    const usd = +R.reduce((p, r) => p + r.a.usd, 0).toFixed(2), ousd = +R.reduce((p, r) => p + r.o.usd, 0).toFixed(2);
    const g = rng(7); let ge = 0, cw = 0; const N = 20000;
    for(let j = 0; j < N; j++){ let x = 0; for(const r of R) x += (g() < 0.5 ? r.a : r.o).usd > 0 ? 1 : 0; cw += x; if(x >= w) ge++ }
    return {n, win: w, pct: n ? Math.round(w / n * 100) : 0, usd, oppWin: ow, oppPct: n ? Math.round(ow / n * 100) : 0, oppUsd: ousd,
      coinPct: n ? Math.round(cw / N / n * 100) : 0, pCoin: n ? Math.round(ge / N * 100) : null} };
  return {sl, all: stat(rows), day: stat(rows.filter(r => !r.night)), night: stat(rows.filter(r => r.night)), rows};
}
if(import.meta.url === `file://${process.argv[1]}`){
  const from = Date.parse(A.from), to = Date.parse(A.to), out = A.out || 'research/us30-oil/rule44';
  const ix = b => ({b, idx: new Map(b.map((x, i) => [x.t, i]))});
  const obB = readCsv(A.oilb), oaB = A.oila ? readCsv(A.oila) : [], ob = ix(obB), oa = ix(oaB);
  const sp = obB.filter(b => b.t >= from && b.t < to && oa.idx.has(b.t)).map(b => oa.b[oa.idx.get(b.t)].c - b.c);
  const spread = A.spread ? +A.spread : sp.reduce((p, x) => p + x, 0) / (sp.length || 1);   // --spread 0.02 + ask file na do = broker jaisa kam spread
  const last = obB.filter(b => b.t < to).pop();
  const L = ['# US OIL ⚡ card — 4/4 point + confidence 75% से ऊपर (Ankush का 18 Dec नियम)', '',
    `- समय (IST): ${ist(from)} → ${ist(Math.min(to, last ? last.t + M : to))} · Data: Dukascopy LIGHTCMDUSD M1 bid + ask (Lab में committed) · औसत spread ${spread.toFixed(3)} (10 bbl पर $${(spread * BBL).toFixed(2)} हर trade)`,
    `- नियम: US OIL का अपना 5m card (app की copy), 2:00 या 3:00 मिनट पर चारों point (चल रही candle, 1-min दबाव, पिछली 3 candle, EMA20) एक ही दिशा और confidence > 75%। हर 5m candle में एक trade, trade ओवरलैप हो सकते हैं (जैसे हाथ से)।`,
    `- Trade: 0.01 lot = 10 barrel ($0.10 चाल = $1), TP +$${TP}, SL $1 या $3, ज़्यादा से ज़्यादा ${MAXMIN} मिनट। एक ही मिनट में TP और SL दोनों = SL। Recovery / lock / दूसरा trade इसमें नहीं — सिर्फ़ signal की दिशा जाँची।`, ''];
  const res = {};
  for(const [name, opt] of [['4/4 + conf > 75 (आपका नियम)', {}], ['4/4 + conf > 75 + 🎯 100%', {needReady: true}]]){
    const sig = signals(ob, from, to, opt); res[name] = [];
    L.push(`## ${name} — ${sig.length} signal`, '', '| SL | हिस्सा | Trade | signal जीत | signal $ | उल्टी दिशा जीत | उल्टी $ | सिक्का जीत | सिक्के से इत्तेफ़ाक chance |', '|---|---|---|---|---|---|---|---|---|');
    for(const sl of SLS){ const e = evalSet(sig, ob, oa, sl, spread); res[name].push(e);
      for(const [lab, s] of [['सारे', e.all], ['दिन 7–21', e.day], ['रात 21–7', e.night]])
        L.push(`| $${sl} | ${lab} | ${s.n} | ${s.win}/${s.n} (${s.pct}%) | ${s.usd >= 0 ? '+' : ''}${s.usd} | ${s.oppWin}/${s.n} (${s.oppPct}%) | ${s.oppUsd >= 0 ? '+' : ''}${s.oppUsd} | ${s.coinPct}% | ${s.pCoin == null ? '—' : s.pCoin + '%'} |`) }
    L.push('');
  }
  const main = res['4/4 + conf > 75 (आपका नियम)'].find(e => e.sl === 3);
  L.push('**कैसे पढ़ें:** "इत्तेफ़ाक chance" = हर trade पर सिक्का उछालकर दिशा चुनें तो कितनी बार signal जितनी (या ज़्यादा) जीत आती है। 5% से कम = signal में दम; 30% से ज़्यादा = इत्तेफ़ाक जैसा।', '',
    '## Trade सूची (आपका नियम, SL $3)', '', '| # | समय IST | दिशा | conf | नतीजा | $ | उल्टी दिशा |', '|---|---|---|---|---|---|---|');
  main.rows.forEach((r, i) => L.push(`| ${i + 1} | ${ist(r.t)}${r.night ? ' 🌙' : ''} | ${r.dir} (${r.el}:00) | ${r.conf}% | ${r.a.res} ${r.a.min} मिनट | ${r.a.usd >= 0 ? '+' : ''}${r.a.usd} | ${r.o.res} ${r.o.usd >= 0 ? '+' : ''}${r.o.usd} |`));
  fs.mkdirSync(out, {recursive: true});
  fs.writeFileSync(path.join(out, 'REPORT.md'), L.join('\n') + '\n');
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({from: A.from, to: A.to, spread, bbl: BBL, tp: TP,
    sets: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.map(({rows, ...s}) => s)]))}, null, 1));
  console.log(L.slice(0, 30).join('\n'));
}
