import { resample, atr, highest, lowest } from '../engine.mjs';
export default {
  id: 'G023', day: 6, name: 'Five Channel Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'एक ही "जादुई" setting पर भरोसा नहीं। पाँच अलग लंबाई के channel (10, 20, 40, 80, 160 दिन) साथ-साथ देखो। हर channel grid का एक level है: अपनी टूट पर अपना trade, अपना SL। छोटी तेज़ी में 1-2 level, बड़ी तेज़ी में पाँचों, और गिरावट में एक-एक करके बाहर।',
  plan: {
    'शुरुआत': 'रोज़ एक बार 07:00 UTC (12:30 IST): D1 बंद भाव पिछले N दिन के सबसे ऊँचे बंद भाव से ऊपर → उस channel का 1 BUY। SELL नहीं (G012 में SELL घाटे में था)',
    'Level': '5 channel = ज़्यादा से ज़्यादा 5 level: 10, 20, 40, 80 और 160 दिन। हर channel का एक समय में एक ही trade',
    'Gap': 'भाव से नहीं, channel की लंबाई से: जितनी लंबी तेज़ी, उतने ज़्यादा level खुलते हैं',
    'Lot': 'हर level 0.01। एक समय में खुले level = $150 ÷ D1 ATR तक ही। Gold ज़्यादा उछले तो छोटे channel वाला trade पहले बंद',
    'Profit': 'कोई TP नहीं; हर level का अपना SL रोज़ अपने channel के बीच तक ऊपर खिसकता है, नीचे कभी नहीं',
    'Loss की हद': 'हर level का SL = channel का बीच, पर शुरुआत से 3 D1 ATR से ज़्यादा दूर कभी नहीं। SL के बाद उस channel में नई टूट पर ही दोबारा trade' },
  sabak: '5/6, पर फेल: 2021–23 में −$106। उन सालों में 10, 20 और 40 दिन वाले channel profit में थे (+$236, +$51, +$71), 80 और 160 दिन वाले घाटे में (−$192, −$287)। लगभग सारी कमाई 2024–26 की तेज़ी की है (+$6,161), DD $1,358।',
  params: { n: 10, mid: 0.5, cap: 3, risk: 150 }, vary: ['n', 'mid', 'cap', 'risk'],
  make(P) { let D, A, dd = -1, HI, LO; const NN = [1, 2, 4, 8, 16].map((k) => Math.round(P.n * k)); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); HI = NN.map((n) => highest(D.c, n)); LO = NN.map((n) => lowest(D.c, n)); },
    onBar(x) {
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 7 || h >= 8) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
      const d = D.last(x.t); if (d < 20) return; const room = Math.min(5, Math.round(P.risk / (A[d] * x.S.uv)));
      for (let k = 0; k < 5 && x.nPos > room; k++) x.closeBasket('C' + k, 'budget'); // sabse chhota channel pehle
      for (let k = 4; k >= 0; k--) { if (d < NN[k]) continue; const b = x.basket('C' + k), mid = LO[k][d] + P.mid * (HI[k][d] - LO[k][d]);
        if (b.n) { for (const p of b.pos) p.sl = Math.max(p.sl, mid); continue; }
        if (x.nPos >= room || !(D.c[d] > HI[k][d - 1])) continue; const sl = Math.max(mid, x.bid - P.cap * A[d]); if (sl < x.bid) x.market(1, 1, { b: 'C' + k, sl }); }
    } }; },
};
