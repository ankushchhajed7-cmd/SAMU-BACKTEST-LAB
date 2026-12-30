import { resample, atr, sma, highest } from '../engine.mjs';
// Paanch khaane (S0..S4), sab ek saath andar, par har ek ka apna trailing. Kam jagah ho to beech wale (2 ATR) pehle bachte hain.
export const STEP = [0, -1, 1, -2, 2];
export default {
  id: 'G031', day: 8, name: 'Five Exit Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'अब तक की सारी trend grid घुसने की सीढ़ी थीं और निकलती एक साथ थीं: एक ही SL लगा और पूरा खुला profit वापस। यहाँ उल्टा है: घुसना एक साथ, निकलना सीढ़ी से। पाँच trade, पाँच अलग दूरी का चलता SL (1, 1.5, 2, 2.5, 3 ATR)। छोटी गिरावट में 1-2 trade ही कटते हैं, बड़ी गिरावट में सब। एक "सही SL" ढूँढने की ज़रूरत नहीं।',
  plan: {
    'शुरुआत': 'रोज़ एक बार 07:00 UTC (12:30 IST): D1 बंद भाव 100 दिन के औसत से ऊपर, और पिछले 10 दिन का सबसे ऊँचा बंद भाव हो → हर ख़ाली जगह पर 1 BUY। SELL नहीं',
    'Level': '5 जगह, हर जगह 1 trade: चलता SL 2, 1.5, 2.5, 1 और 3 D1 ATR पीछे (इसी क्रम में भरती हैं)',
    'Gap': 'निकलने का gap: हर अगला trade आधा ATR और दूर जाकर कटता है',
    'Lot': 'हर trade 0.01। कितनी जगह खुली रहेंगी = $150 ÷ D1 ATR, 1 से 5। Gold ज़्यादा उछले तो जगह कम',
    'दोबारा घुसना': 'कटा हुआ trade तभी लौटता है जब फिर 10 दिन का नया ऊँचा बंद भाव बने',
    'Profit': 'कोई TP नहीं; हर trade का SL उसके अपने सबसे अच्छे भाव के पीछे रोज़ खिसकता है',
    'Loss की हद': 'हर trade का अपना SL। पाँचों एक साथ सबसे बुरे भाव पर कटें तो कुल करीब $300 से $360 (gap छोड़कर)। D1 100 दिन के औसत से नीचे बंद हो → सब बंद' },
  sabak: '6/6 पास, पर idea की सोच ग़लत निकली: पाँचों trade का SL एक जैसा 2 ATR रखते तो ज़्यादा मिलता (+$5,771, DD $1,035), यानी अलग-अलग निकास से DD घटा नहीं। सबसे पास वाला (1 ATR) SL घाटे में रहा (−$51)। 2021–23 का profit भी पतला है: सिर्फ़ +$331, 2021 में −$591, और फ़ैसला 16 UTC पर लें तो यह हिस्सा सिर्फ़ +$5।',
  params: { n: 100, look: 10, mid: 2, gapX: 0.5, risk: 150 }, vary: ['n', 'look', 'mid', 'gapX', 'risk'],
  make(P) { let D, A, M, HI, dd = -1; const best = [0, 0, 0, 0, 0]; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); HI = highest(D.c, Math.round(P.look)); },
    onBar(x) {
      if (x.nPos) for (let k = 0; k < 5; k++) if (x.bid > best[k]) best[k] = x.bid; // khaali khaane ka best entry par dobara set hota hai
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 7 || h >= 8) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
      const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return; if (!(D.c[d] > M[d])) { if (x.nPos) x.closeAll('trend'); return; }
      const room = Math.min(5, Math.round(P.risk / (A[d] * x.S.uv)));
      for (let k = 4; k >= 0; k--) { const T = (P.mid + P.gapX * STEP[k]) * A[d], b = x.basket('S' + k);
        if (k >= room) { if (b.n) x.closeBasket('S' + k, 'budget'); continue; }
        if (b.n) { for (const p of b.pos) p.sl = Math.max(p.sl, best[k] - T); continue; }
        if (D.c[d] >= HI[d]) { best[k] = x.bid; x.market(1, 1, { b: 'S' + k, sl: x.bid - T }); } }
    } }; },
};
