import { resample, atr, ema, highest, lowest } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, fresh } from '../kit.mjs';
export default {
  id: 'G050', day: 8, khep: 2, name: 'Daily Envelope Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'पहले दिन का हिसाब तय, फिर trade। एक दिन में $30 से ज़्यादा loss नहीं, और $60 मिल जाए तो दुकान बंद। इसी लिफ़ाफ़े के अंदर trend की तरफ़ छोटी सीढ़ी।',
  plan: {
    'शुरुआत': '07:00 से 17:00 UTC (12:30 से 22:30 IST): D1 EMA20, EMA50 से ऊपर और H1 candle पिछले 8 घंटे की सबसे ऊँची बंद → BUY (उल्टे trend में SELL)',
    'Gap': 'समय से: हर घंटे ज़्यादा से ज़्यादा 1 नया trade, और भाव पिछले से आगे हो तभी',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 4 level',
    'Profit': 'दिन का profit $60 → सब बंद, कल तक छुट्टी। 20:00 UTC (01:30 IST) पर भी सब बंद',
    'Loss की हद': 'दिन का loss $30 → सब बंद, कल तक छुट्टी (हर मिनट जाँच)। हर trade का SL 0.5 D1 ATR' },
  sabak: 'दिन का loss cap loss को बाँधता है, profit नहीं बनाता: 259 दिन −$30 वाली हद लगी (−$8,460) और 144 दिन $60 का target मिला (+$9,178)। कुल सिर्फ़ +$279, और spread दुगना करने पर −$212।',
  params: { look: 8, sl: 0.5, loss: 30, goal: 60, levels: 4 }, vary: ['look', 'sl', 'loss', 'goal'],
  make(P) { let D, A, E1, E2, h1, HI, LO, dn = -1, base = 0, off = false; const nw = fresh(); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); E1 = ema(D.c, 20); E2 = ema(D.c, 50); h1 = resample(x.B, 60); HI = highest(h1.c, Math.round(P.look)); LO = lowest(h1.c, Math.round(P.look)); },
    onBar(x) { const q = Math.floor(x.t / DAY), h = hr(x.t), k = h1.last(x.t), n = nw(k); if (q !== dn) { if (x.nPos) x.closeAll('time'); dn = q; base = x.equity; off = false; }
      if (x.nPos) { const e = x.equity - base; if (h >= 20) { x.closeAll('time'); return; } if (e <= -P.loss || e >= P.goal) { x.closeAll(e < 0 ? 'dayLoss' : 'dayGoal'); off = true; return; } }
      if (off || !n || h < 7 || h >= 17 || wd(x.t) % 6 === 0) return; if (x.equity - base <= -P.loss) { off = true; return; } const d = D.last(x.t); if (isNaN(E2[d] ?? NaN) || isNaN(HI[k] ?? NaN)) return; const s = E1[d] > E2[d] ? 1 : -1, b = x.basket();
      if (!(s > 0 ? h1.c[k] >= HI[k] : h1.c[k] <= LO[k]) || b.n >= P.levels || (b.n && s * (x.bid - b.pos[b.n - 1].e) <= 0)) return; x.market(s, 1, { sl: x.bid - s * P.sl * A[d] + (s > 0 ? 0 : x.spread) }); } }; },
};
