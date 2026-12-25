import { resample, atr } from '../engine.mjs';
export default {
  id: 'G006', day: 2, name: 'Asia Buy Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'एक research के मुताबिक gold अक्सर Asia के समय चढ़ता है और बाक़ी दिन कमज़ोर रहता है। तो सिर्फ़ सुबह BUY की छोटी grid, London खुलने पर सब बंद। रात का swap शून्य।',
  plan: {
    'शुरुआत': 'सोमवार से शुक्रवार, सुबह 5:30 IST पर 1 BUY। SELL कभी नहीं',
    'Gap': 'D1 ATR का 0.2 नीचे → एक और BUY (gold तेज़ तो gap अपने आप बड़ा)',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 3 level',
    'Profit': 'दोपहर 12:30 IST पर सब बंद, जो भी मिले',
    'Loss की हद': 'आख़िरी level से 1.5 gap नीचे सबका SL (पहले trade से 0.7 ATR)',
    'हफ़्ते की हद': 'हफ़्ते का loss 1 D1 ATR जितना हो जाए → सोमवार तक कोई नया trade नहीं',
    'Swap': 'रात में कोई trade खुला नहीं रहता, swap शून्य' },
  sabak: '58% basket जीतीं, पर कमाई छोटी है ($664, PF 1.08): 34 बार लगे SL (−$3,184) ने बाक़ी 1,269 दिनों की कमाई (+$3,848) का बड़ा हिस्सा खा लिया। DD $1,136 कुल कमाई से भी बड़ा।',
  params: { startH: 0, hold: 7, gapAtr: 0.2, levels: 3, slGap: 1.5, weekCap: 1 }, vary: ['hold', 'gapAtr', 'slGap', 'weekCap'],
  make(P) { let D, A, dayDone = -1, end = 0, wk = -1, lossW = 0; const H = 36e5; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    onBar(x) {
      if (x.nPos) { if (x.t >= end) x.closeAll('time'); return; }
      const dn = Math.floor(x.t / 864e5), w = Math.floor((dn + 3) / 7), wd = new Date(x.t).getUTCDay(); if (w !== wk) { wk = w; lossW = 0; } // hafta Somvaar se
      if (dn === dayDone || wd === 0 || wd === 6) return; const s = dn * 864e5 + P.startH * H; if (x.t < s || x.t >= s + H) return; dayDone = dn;
      const d = D.last(x.t); if (d < 20) return; const a = A[d]; if (lossW <= -P.weekCap * a * x.S.uv) return;
      end = s + P.hold * H; const g = P.gapAtr * a, e = x.ask, sl = e - g * (P.levels - 1 + P.slGap); x.market(1, 1, { sl }); for (let i = 1; i < P.levels; i++) x.pend(1, e - g * i, 1, { sl });
    },
    onFlat(x, r) { lossW += r.pl; x.cancel(); } }; },
};
