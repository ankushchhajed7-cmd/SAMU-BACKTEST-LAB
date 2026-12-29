/* SAMU FX PRIME v1.1.14 — 💧 ऑर्डर फ्लो · BTC 5m (user 29 Dec 2026: "5 मिनट की कैंडल स्टार्ट होने के बाद जब पहला मिनट हो तब ऑटो एनालिसिस ...
   एनालिसिस ने सिर्फ मुझे बताया कि अभी बाय करो या सेल करो" + "पहले बीटीसी वाला बनाइए").
   Data: Binance BTCUSDT SPOT 1-min kline — volume aur "taker buy" (market order se kharidne wale) asli hote hain. Bechne wale = volume − taker buy.
   Niyam (user ko chitra se samjhaye, SELL me sab ulta) — paanchon saath hon tabhi BUY / SELL, ek bhi ✗ = ट्रेड नहीं:
     1 flow  पहले मिनट में बायर्स ÷ कुल ≥ 70%
     2 trend 1H par pichhla swing low usse pehle wale se ooncha, aur bhaav uske upar
     3 vol   पहला मिनट ÷ pichhli 20 five-min candle ke PEHLE minute ka ausat ≥ 1.5
     4 close (बंद − लो) ÷ (हाई − लो) ≥ 70%
     5 room  sabse paas ka resistance TP se door
   Safety: spread ≤ nishane ka 20%, badi news se 30 min pehle / baad nahi (app ka purana news lock).
   Nikalna (user 29 Dec, 8:46–8:48 PM: "सपोर्ट के नीचे SL ... टीपी भी ट्रेल करते रहेंगे" + "$0.25 से $0.50"): SL = support ke neeche ($0.50–$2.00 ke beech, 0.01 lot);
   +$0.35 hote hi SL +$0.25 par (pakka nafa), phir har +$0.10 par SL $0.10 aage. 5m candle band hone tak lock na laga ho to us waqt ke bhaav par band; lock lag gaya ho to trail chalta rahe.
   (0.01 lot BTC: bhaav me $1 = $0.01, isliye $0.25 = 25 bhaav.)
   Sab fn pure (test + SAMU Backtest Lab me yahi file chalti hai). Koi order nahi bhejta. */

export const M1 = 60e3, M5 = 300e3, M15 = 900e3, H1 = 3600e3;
export const OFR = {flow: 70, vol: 1.5, volN: 20, close: 70, tgt: 50, spTp: 0.2, slMin: 50, slMax: 200, slBuf: 5, lockAt: 35, lock: 25, step: 10, late: 120e3, lvl: 96, lot: 0.01};

const num = v => typeof v === 'number' && Number.isFinite(v);
/* Binance kline [openTime, o, h, l, c, volume, closeTime, quoteVol, trades, takerBuyBase, ...] -> {t, o, h, l, c, v, b} */
export function parseK(rows){
  return (Array.isArray(rows) ? rows : []).filter(r => Array.isArray(r) && r.length >= 10)
    .map(r => ({t: +r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5], b: +r[9]})).filter(x => x.t > 0 && num(x.c) && num(x.v) && num(x.b));
}
/* purani + nayi candles, samay se ek (nayi wali jeete), aakhri `keep` */
export function mergeK(old, nw, keep = 200){
  const M = new Map(); for(const x of old || []) M.set(x.t, x); for(const x of nw || []) M.set(x.t, x);
  return [...M.values()].sort((a, b) => a.t - b.t).slice(-keep);
}
export const slot = now => Math.floor(now / M5) * M5;

/* abhi ki 5m candle ke 5 minute: [{i, buy, sell, tot, pct, st: 'done'|'now'|'next'}] */
export function minutes(m1, t0, now){
  return [0, 1, 2, 3, 4].map(i => { const t = t0 + i * M1, x = (m1 || []).find(k => k.t === t);
    const st = now >= t + M1 ? 'done' : now >= t ? 'now' : 'next', tot = x ? x.v : 0, buy = x ? x.b : 0;
    return {i: i + 1, buy, sell: Math.max(0, tot - buy), tot, pct: tot > 0 ? buy / tot * 100 : null, st, bar: x || null} });
}

/* pakke swing (dono taraf k candle) */
export function swings(B, k = 2){
  const hi = [], lo = [];
  for(let i = k; i < B.length - k; i++){ let H = true, L = true;
    for(let j = 1; j <= k; j++){ if(!(B[i].h > B[i - j].h && B[i].h >= B[i + j].h)) H = false; if(!(B[i].l < B[i - j].l && B[i].l <= B[i + j].l)) L = false }
    if(H) hi.push(B[i].h); if(L) lo.push(B[i].l) }
  return {hi, lo};
}
/* 1H trend: BUY = swing low ऊँचा होता जाए (aur bhaav aakhri low ke upar) · SELL = swing high नीचा होता जाए (aur bhaav aakhri high ke neeche) · dono / koi nahi = '' */
export function trend1h(h1, px){
  if(!h1 || h1.length < 12) return {v: '', why: '1H की candles कम'};
  const s = swings(h1), n = s.lo.length, m = s.hi.length;
  if(n < 2 || m < 2) return {v: '', why: '1H में swing नहीं बने'};
  const up = s.lo[n - 1] > s.lo[n - 2] && px > s.lo[n - 1], dn = s.hi[m - 1] < s.hi[m - 2] && px < s.hi[m - 1];
  const o = {lo: s.lo.slice(-2), hi: s.hi.slice(-2)};
  return up && !dn ? {v: 'BUY', why: 'लो ऊँचे होते जा रहे', ...o} : dn && !up ? {v: 'SELL', why: 'हाई नीचे होते जा रहे', ...o} : {v: '', why: up ? 'दोनों तरफ़ सिकुड़ रहा, साफ़ नहीं' : 'दिशा साफ़ नहीं', ...o};
}
/* 15m ke swing + aakhri 2 band 15m candle ke high / low -> {res, sup} sabse paas ka, ups / dns = saare (paas se door) */
export function levels(m15, px, n = OFR.lvl){
  const B = (m15 || []).slice(-n), s = swings(B), last = B.slice(-2);
  const ups = [...s.hi, ...last.map(x => x.h)].filter(v => v > px).sort((a, b) => a - b), dns = [...s.lo, ...last.map(x => x.l)].filter(v => v < px).sort((a, b) => b - a);
  return {res: ups.length ? ups[0] : null, sup: dns.length ? dns[0] : null, ups, dns};
}
/* SL ki doori (bhaav me): entry se kam se kam slMin door wala sabse paas ka level (15m swing ya pehle minute ka low / high), uske slBuf paar. slMin–slMax me baandha */
export function slDist(dir, e, L, f, R = OFR){
  const s = dir === 'BUY' ? 1 : -1, C = [...(s > 0 ? L.dns : L.ups), s > 0 ? f.l : f.h].map(v => s * (e - v) + R.slBuf).filter(d => d >= R.slMin).sort((a, b) => a - b);
  const raw = C.length ? C[0] : null;
  return {d: Math.min(R.slMax, raw == null ? R.slMax : raw), raw, cap: raw == null || raw > R.slMax};
}
/* itne nafe (bhaav me) par SL entry se kitna aage: 35 -> 25, 45 -> 35, 55 -> 45 ... · lock se pehle null */
export function lockAt(p, R = OFR){ return p >= R.lockAt - 1e-9 ? Math.floor((p - R.lockAt) / R.step + 1e-9) * R.step + R.lock : null }
/* PEHLE minute ka faisla. m1 = 1m candles, m15 / h1 = band candles, px = abhi ka bhaav (Binance = bid maana), sp = spread (bhaav me),
   news = {locked, ok, t}. -> null (data adhoora) ya {t0, dir, final: 'BUY'|'SELL'|'NO', checks[5], gates[2], n, entry, tp, sl, td, ...} */
export function analyse({m1, m15, h1, t0, px, sp = 0, news = null, R = OFR}){
  const f = (m1 || []).find(x => x.t === t0); if(!f || !(f.v > 0)) return null;
  const past = []; for(let k = 1; k <= R.volN; k++){ const x = m1.find(q => q.t === t0 - k * M5); if(x) past.push(x.v) }
  if(past.length < R.volN * 0.8) return null;
  if(!(px > 0)) px = f.c;
  const buy = f.b / f.v * 100, dir = buy >= 50 ? 'BUY' : 'SELL', s = dir === 'BUY' ? 1 : -1, mine = s > 0 ? buy : 100 - buy;
  const avg = past.reduce((a, b) => a + b, 0) / past.length, vr = avg > 0 ? f.v / avg : 0;
  const rg = f.h - f.l, cl = rg > 0 ? (s > 0 ? f.c - f.l : f.h - f.c) / rg * 100 : 0;
  const T = trend1h(h1, px), L = levels(m15, px), td = R.tgt, lv = s > 0 ? L.res : L.sup, room = lv == null ? Infinity : Math.abs(lv - px);
  const who = s > 0 ? 'बायर्स' : 'सेलर्स';
  const checks = [
    {k: 'flow', n: 'ऑर्डर फ्लो', ok: mine >= R.flow, v: `${who} ${mine.toFixed(0)}%`, need: R.flow + '%+'},
    {k: 'trend', n: 'ट्रेंड (1H)', ok: T.v === dir, v: T.v ? (T.v === 'BUY' ? '▲ ऊपर' : '▼ नीचे') : 'साफ़ नहीं', need: s > 0 ? 'ऊपर' : 'नीचे', why: T.why},
    {k: 'vol', n: 'वॉल्यूम', ok: vr >= R.vol, v: vr.toFixed(1) + '×', need: R.vol + '×+', why: `${f.v.toFixed(1)} ÷ औसत ${avg.toFixed(1)} BTC`},
    {k: 'close', n: 'भाव चला', ok: cl >= R.close, v: cl.toFixed(0) + '%', need: R.close + '%+', why: s > 0 ? 'पहला मिनट हाई के कितना पास बंद' : 'पहला मिनट लो के कितना पास बंद'},
    {k: 'room', n: 'आगे जगह', ok: room > td, v: room === Infinity ? 'खाली' : '$' + room.toFixed(0), need: '$' + td.toFixed(0) + ' से ज़्यादा', why: lv == null ? '24 घंटे में उस तरफ़ कोई level नहीं' : (s > 0 ? 'रेजिस्टेंस ' : 'सपोर्ट ') + lv.toFixed(0)}
  ];
  const gates = [
    {k: 'sp', n: 'स्प्रेड', ok: sp <= R.spTp * td, v: '$' + sp.toFixed(1), need: '$' + (R.spTp * td).toFixed(1) + ' तक'},
    {k: 'news', n: 'न्यूज़', ok: !(news && news.locked), v: news && news.locked ? 'बड़ी news पास' : news && news.ok === false ? 'calendar नहीं मिला' : 'साफ़', need: '30 मिनट दूर'}
  ];
  const n = checks.filter(c => c.ok).length, go = n === 5 && gates.every(g => g.ok), e = s > 0 ? px + sp : px, D = slDist(dir, e, L, f, R);
  return {t0, dir, final: go ? dir : 'NO', n, checks, gates, buy, lots: f.v, avg, vr, cl, trend: T.v, room, sp, px, entry: e, sld: D.d, slCap: D.cap, sl: e - s * D.d, tp1: e + s * R.lock, tp2: e + s * R.tgt};
}
/* ek line ki wajah: kya kam raha */
export function whyNo(a){
  if(!a) return 'data अधूरा';
  const bad = [...a.checks, ...a.gates].filter(c => !c.ok).map(c => c.n);
  return bad.length ? bad.join(', ') + ' ✗' : '';
}

/* paper trade ka nateeja: B = 1-second candles entry ke baad se. Bhaav = bid, ask = bid + sp.
   Har second pehle purana SL jaancho, phir naya unchai -> SL aage (bura maano). `end` = 5m candle ka ant: tab tak lock na laga ho to us bhaav par band.
   -> {res: 'SL'|'LOCK'|'TIME', x, pnl (bhaav me), at} ya {open: true, lock, peak, upto} (abhi chal raha / data adhoora) */
export function settle(e, B, R = OFR){
  const end = e.t0 + (R.hold || M5), s = e.dir === 'BUY' ? 1 : -1, sp = e.sp || 0;
  let lk = null, peak = 0, upto = e.at, last = null;
  for(const x of B || []){
    if(x.t < e.at) continue;
    if(x.t >= end && lk == null){ const c = last ? last.c : x.o, y = s > 0 ? c : c + sp; return {res: 'TIME', x: y, pnl: s * (y - e.e), at: end} }
    const lo = s > 0 ? x.l - e.e : e.e - (x.h + sp), hi = s > 0 ? x.h - e.e : e.e - (x.l + sp), stop = lk == null ? -e.sld : lk;
    if(lo <= stop){ const op = s > 0 ? x.o - e.e : e.e - (x.o + sp), p = Math.min(stop, op); return {res: lk == null ? 'SL' : 'LOCK', x: e.e + s * p, pnl: p, at: x.t} }   /* second khulte hi bhaav SL ke paar tha = khulne wale bhaav par (SL par nahi) */
    if(hi > peak){ peak = hi; const n = lockAt(peak, R); if(n != null && (lk == null || n > lk)) lk = n }
    last = x; upto = x.t + 1000;
  }
  return {open: true, lock: lk, peak, upto};
}
/* record ka hisaab: $ = bhaav × lot (BTC: 1 lot = 1 BTC) */
export function ofStats(L, lot = OFR.lot){
  const D = (L || []).filter(e => e.res && e.res !== 'NA'), win = D.filter(e => e.pnl > 0).length, usd = D.reduce((a, e) => a + e.pnl * lot, 0);
  return {n: D.length, win, wp: D.length ? Math.round(win / D.length * 100) : null, usd, lock: D.filter(e => e.res === 'LOCK').length, sl: D.filter(e => e.res === 'SL').length, time: D.filter(e => e.res === 'TIME').length, wait: (L || []).filter(e => !e.res).length};
}
