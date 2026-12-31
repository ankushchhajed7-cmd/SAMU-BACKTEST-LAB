import { resample, atr, sma } from '../engine.mjs';
import { OTH, DAY, H, daily, units, ladder } from '../kit.mjs';
export default {
  id: 'G067', day: 9, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $30)', name: 'Night Buy Day Sell Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'एक research (Blose और साथी, 2018) कहती है कि gold रात में चढ़ता है और दिन के बाज़ार में गिरता है, तेज़ी और मंदी दोनों में। तो trend और घड़ी दोनों साथ हों तभी trade: ऊपर के trend में सिर्फ़ Asia के समय BUY, नीचे के trend में सिर्फ़ London और New York के समय SELL। अब तक के लगभग सब ideas सिर्फ़ BUY से कमाते हैं; यह गिरते gold में भी कमाने की कोशिश है।',
  plan: {
    'Trend': 'D1 बंद भाव 100 दिन के औसत से ऊपर → BUY वाला दिन, नीचे → SELL वाला दिन',
    'BUY': '00:00 UTC (05:30 IST) पर 1 BUY, 07:00 UTC (12:30 IST) पर सब बंद',
    'SELL': '07:00 UTC (12:30 IST) पर 1 SELL, 20:00 UTC (01:30 IST) पर सब बंद',
    'Gap': '0.25 D1 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $30 ÷ SL की दूरी, 0.01 से 0.05। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं, समय पर बंद। रात 22:00 UTC पार कभी नहीं, swap शून्य',
    'Loss की हद': 'SL 0.5 D1 ATR, यानी करीब $30। नए level पर सबका SL आगे आता है। दिन में सिर्फ़ 1 कोशिश' },
  sabak: 'फेल। घड़ी वाली बात कुछ हद तक सही निकली, पर कमाई के लायक नहीं: 1,249 basket में +$1,787, PF 1.13, DD $1,154 और 2021–23 में −$273। उल्टी घड़ी (दिन में BUY, रात में SELL) इससे भी बुरी रही: +$898 और DD $2,172। काम की बात: दिन वाला SELL अकेला दोनों हिस्सों में profit में रहा (+$221 और +$588)।',
  params: { n: 100, gap: 0.25, sl: 0.5, risk: 30, levels: 3 }, vary: ['n', 'gap', 'sl', 'risk'],
  make(P) { let D, A, M; const raat = daily(0), din = daily(7); return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    sig(x) { const r = raat(x.t), q = din(x.t); if (!r && !q) return null; const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return null; const side = D.c[d] > M[d] ? 1 : -1; if ((side > 0) !== r) return null;
      const w = P.sl * A[d]; return { side, w, g: P.gap * A[d], n: P.levels, u: units(P.risk, w, x.S.uv), until: Math.floor(x.t / DAY) * DAY + (r ? 7 : 20) * H }; } }); },
};
