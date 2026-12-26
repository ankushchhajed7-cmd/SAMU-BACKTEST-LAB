import { resample, atr } from '../engine.mjs';
export default {
  id: 'G013', day: 4, name: 'Time Ladder Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'G012 की असली कमी सुधारने की कोशिश: उसमें सब कुछ रोज़ एक ही समय के फ़ैसले पर टिका था, समय बदलते ही 2021–23 घाटे में चला जाता था। यहाँ grid भाव की नहीं, समय की है: रोज़ एक छोटा trade, हर दिन अलग घंटे पर, और हर trade की अपनी उम्र। कोई एक समय या एक भाव पूरा नतीजा नहीं बिगाड़ सकता।',
  plan: {
    'शुरुआत': 'सोम से शुक्र रोज़ 1 फ़ैसला, अलग घंटे पर: सोम 07, मंगल 10, बुध 13, गुरु 16, शुक्र 19 UTC (IST 12:30, 15:30, 18:30, 21:30, 00:30)',
    'Filter': 'भाव 20, 60 और 120 दिन पहले से ऊपर है या नीचे? कम से कम 2 ऊपर हों तभी BUY। वरना उस दिन छुट्टी। SELL नहीं (G012 में SELL घाटे में था)',
    'Gap': 'भाव से नहीं, समय से: रोज़ ज़्यादा से ज़्यादा 1 नया trade',
    'Lot / Level': 'हर trade 0.01। कुल level = $150 ÷ D1 ATR, ज़्यादा से ज़्यादा 10। Gold ज़्यादा उछले तो level अपने आप कम, सबसे पुराना trade पहले बंद',
    'Profit': 'कोई TP नहीं; हर trade 14 दिन बाद उसी घंटे पर बंद। दिशा सही रहे तो नया जुड़ता रहता है',
    'Loss की हद': 'हर trade का अपना SL: 2 D1 ATR। सब एक साथ लगें तो भी करीब $300' },
  sabak: 'कुल profit अब तक का सबसे बड़ा (+$7,621), पर G012 की कमी नहीं सुधरी, बढ़ गई: 2021–23 में −$781, तीनों साल घाटे में। रोज़ एक ही घंटे पर फ़ैसला लेने से भी यह हिस्सा घाटे में ही रहता है, यानी दोष समय का नहीं, सपाट बाज़ार का है। इसी सीढ़ी में हमेशा BUY से +$7,953 मिलता है: filter ने profit नहीं बढ़ाया, सिर्फ़ DD $3,164 से $2,026 किया।',
  params: { n1: 20, risk: 150, maxN: 10, life: 14, sl: 2 }, vary: ['n1', 'risk', 'life', 'sl'],
  make(P) { let D, A, dd = -1, op = []; const N = [1, 3, 6].map((m) => Math.round(P.n1 * m)), HR = [99, 7, 10, 13, 16, 19, 99]; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    onBar(x) {
      if (op.length && x.t - op[0].t >= P.life * 864e5) for (const p of op.filter((p) => x.t - p.t >= P.life * 864e5)) x.close(p, 'time');
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5, wd = new Date(x.t).getUTCDay(); if (q === dd || h < HR[wd] || h >= HR[wd] + 1) return; dd = q;
      const d = D.last(x.t); if (d < N[2] + 1) return; const a = A[d], cap = Math.min(P.maxN, Math.round(P.risk / (a * x.S.uv)));
      while (op.length > cap) x.close(op[0], 'cap'); // ATR badha: sabse purana pehle band
      let v = 0; for (const n of N) v += Math.sign(D.c[d] - D.c[d - n]); if (v <= 0 || op.length >= cap) return;
      x.market(1, 1, { b: 'T' + q, sl: x.ask - P.sl * a }); // har trade apna basket: PF / Win % trade ke hisaab se
    },
    onFill(x, p) { op.push(p); }, onClose(x, p) { op = op.filter((q) => q !== p); } }; },
};
