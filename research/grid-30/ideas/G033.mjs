import { resample, atr, sma, loadBars, SYMS } from '../engine.mjs';
import { OTH, dailyBuy } from '../kit.mjs';
export default {
  id: 'G033', day: 8, khep: 2, name: 'Swiss Compass Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'Gold और Swiss Franc दोनों डर के समय ख़रीदे जाते हैं। तो gold का trend तभी मानो जब Franc भी मज़बूत हो रहा हो। दो अलग बाज़ार एक ही बात कहें, तभी सीढ़ी।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST): gold का D1 बंद भाव 50 दिन के औसत से ऊपर, और EURCHF अपने 50 दिन के औसत से नीचे (Franc मज़बूत) → 0.01 BUY। SELL नहीं',
    'Gap': 'रोज़ ज़्यादा से ज़्यादा 1 नया trade, सिर्फ़ profit में',
    'Lot / Level': 'हर trade 0.01, कुल level = $100 ÷ D1 ATR, 8 तक',
    'Profit': 'कोई TP नहीं; SL रोज़ आगे खिसकता है। दोनों में से एक भी शर्त टूटे → सब बंद',
    'Loss की हद': 'सबका SL = सबसे अच्छा भाव − 2 D1 ATR। SL लगे तो 5 दिन छुट्टी' },
  sabak: 'Franc वाला साथी trend नहीं पकड़ पाया: साढ़े 5 साल में सिर्फ़ +$804 और DD $1,050। 2021–23 में −$72, और साल 2022 में −$429। दो बाज़ार की "हाँ" से filter मज़बूत नहीं हुआ, बस trade कम हुए। Gold पर नहीं, AUDNZD पर ⭐।',
  params: { n: 50, nF: 50, risk: 100, maxU: 8, trail: 2, cool: 5 }, vary: ['n', 'nF', 'risk', 'trail', 'cool'],
  make(P) { let D, A, M, F, MF; return dailyBuy({ cool: P.cool,
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); F = resample(loadBars('EURCHF', { final: x.B.t[x.B.n - 1] >= SYMS.XAUUSD.lock }), 1440); MF = sma(F.c, Math.round(P.nF)); },
    want(x) { const d = D.last(x.t), f = F.last(x.t); if (isNaN(M[d] ?? NaN) || isNaN(MF[f] ?? NaN)) return undefined; return D.c[d] > M[d] && F.c[f] < MF[f] ? { u: Math.min(P.maxU, Math.round(P.risk / (A[d] * x.S.uv))), w: P.trail * A[d] } : null; } }); },
};
