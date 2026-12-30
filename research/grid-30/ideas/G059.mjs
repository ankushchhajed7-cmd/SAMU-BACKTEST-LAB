import { resample, atr } from '../engine.mjs';
import { OTH, dailyBuy } from '../kit.mjs';
export default {
  id: 'G059', day: 8, khep: 2, name: 'Adaptive Line Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'आम औसत सपाट बाज़ार में भी ऊपर-नीचे हिलता रहता है और झूठे signal देता है। यह औसत ख़ुद को बदलता है: चाल सीधी हो तो तेज़, बाज़ार घूम रहा हो तो लगभग रुका हुआ। लाइन चले तभी सीढ़ी चले।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST): D1 KAMA(10) कल से 0.05 ATR ऊपर उठे और भाव उससे ऊपर → 0.01 BUY। SELL नहीं',
    'Gap': 'रोज़ 1 नया trade, सिर्फ़ profit में',
    'Lot / Level': 'हर trade 0.01, कुल level = $75 ÷ D1 ATR, 6 तक',
    'Profit': 'कोई TP नहीं; KAMA नीचे मुड़े → सब बंद। लाइन सपाट हो तो पुराने trade रखो, नया मत लो',
    'Loss की हद': 'सबका SL = KAMA − 1.5 D1 ATR, आगे ही खिसकता है। SL लगे तो 3 दिन छुट्टी' },
  sabak: '6/6 पास, DD $727 छोटा और 2021–23 भी profit में (+$482)। पर नाज़ुक है: साल का सिर्फ़ $455, सिर्फ़ 43 basket, और फ़ैसला 19 UTC पर लें तो 2021–23 सिर्फ़ +$7 रह जाता है।',
  params: { er: 10, up: 0.05, pad: 1.5, risk: 75, maxU: 6, cool: 3 }, vary: ['er', 'up', 'pad', 'risk'],
  make(P) { let D, A, KA; const kama = (v, n) => { const r = new Float64Array(v.length).fill(NaN); let e = NaN; for (let i = n; i < v.length; i++) { let q = 0; for (let j = i - n + 1; j <= i; j++) q += Math.abs(v[j] - v[j - 1]); const er = q ? Math.abs(v[i] - v[i - n]) / q : 0, c = (er * (2 / 3 - 2 / 31) + 2 / 31) ** 2; e = isNaN(e) ? v[i] : e + c * (v[i] - e); r[i] = e; } return r; };
    return dailyBuy({ cool: P.cool, init(x) { D = resample(x.B, 1440); A = atr(D, 14); KA = kama(D.c, Math.round(P.er)); },
    want(x) { const d = D.last(x.t); if (d < 40) return undefined; const dk = KA[d] - KA[d - 1]; if (dk < 0) return null; return { u: Math.min(P.maxU, Math.round(P.risk / (A[d] * x.S.uv))), line: KA[d] - P.pad * A[d], wait: !(dk > P.up * A[d] && D.c[d] > KA[d]) }; } }); },
};
