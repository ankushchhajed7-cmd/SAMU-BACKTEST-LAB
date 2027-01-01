import { resample, atr } from '../engine.mjs';
import { OTH, daily, units, ladder } from '../kit.mjs';
// Aakhri n D1 band bhaav par seedhi line (least squares): dhalaan, R2 (bhaav line par kitna tika, 0 se 1), sd (line se aam bhatkaav), L = aaj line kahan
const fit = (c, n) => c.map((_, d) => { if (d < n - 1) return null; let my = 0; const mx = (n - 1) / 2; for (let j = 0; j < n; j++) my += c[d - n + 1 + j] / n; let sxy = 0, sxx = 0, syy = 0; for (let j = 0; j < n; j++) { const a = j - mx, b = c[d - n + 1 + j] - my; sxy += a * b; sxx += a * a; syy += b * b; }
  const k = sxy / sxx, se = Math.max(0, syy - k * sxy); return { k, r2: syy ? 1 - se / syy : 0, sd: Math.sqrt(se / n), L: my + k * mx }; });
export default {
  id: 'G072', day: 10, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $75)', name: 'Straight Line Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'सारे trend ideas की साझी कमी 2021 से 2023 का सपाट बाज़ार है। एक research (Baltas और Kosowski) कहती है: trend तभी मानो जब भाव सच में एक सीधी ढलान पर टिका हो, वरना छुट्टी; इससे trade बहुत कम होते हैं और नतीजा लगभग उतना ही रहता है। यहाँ 60 दिन के भाव पर सीधी लाइन खींचते हैं। भाव लाइन से चिपका हो तो ही trend, और trade लाइन के पास लौटने पर, भागते भाव के पीछे नहीं।',
  plan: {
    'Trend की जाँच': 'रोज़ 07:00 UTC (12:30 IST): आख़िरी 60 D1 बंद भाव पर सीधी लाइन। भाव की 60% या ज़्यादा चाल लाइन से समझ आए (R² 0.6+) तभी trend, वरना छुट्टी',
    'शुरुआत': 'लाइन ऊपर चढ़ रही हो और भाव लाइन के पास हो (लाइन से आधा SD ऊपर से लेकर 1.5 SD नीचे तक) → BUY। लाइन नीचे जा रही हो तो इसका उल्टा, SELL',
    'Gap': '0.5 D1 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $75 ÷ SL की दूरी, 0.01 से 0.05। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; SL सबसे अच्छे भाव से 2 D1 ATR पीछे चलता है। लाइन की ढलान पलटे या R² 0.4 से नीचे जाए → सब बंद',
    'Loss की हद': 'पहला SL 1.5 D1 ATR, करीब $75। नया level जुड़ते ही सबका SL आगे आता है; तीनों level भरकर सीधा पलटे तो आम तौर पर करीब $150, gold बहुत तेज़ हो तो 0.01 lot की वजह से $300 तक (gap छोड़कर)' },
  sabak: 'फेल। सीधी लाइन की शर्त ने उल्टा असर किया: शर्त हटा दें तो यही grid +$5,697 और 2021–23 में +$2,303 देती है, शर्त के साथ सिर्फ़ +$942 और −$582। Gold में trend जब लाइन पर साफ़ दिखने लगता है तब तक बड़ा हिस्सा निकल चुका होता है। नतीजा लाइन की लंबाई पर भी बहुत बदलता है (40 दिन पर +$7,816, 60 दिन पर +$942), यानी भरोसे लायक नहीं।',
  params: { n: 60, r2: 0.6, out: 0.4, near: 0.5, far: 1.5, w: 1.5, trail: 2, g: 0.5, risk: 75, levels: 3 }, vary: ['n', 'r2', 'near', 'w', 'trail', 'g', 'risk'],
  make(P) { let D, A, F; const go = daily(7); return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); F = fit(D.c, Math.round(P.n)); },
    hold(x, st) { if (!go(x.t)) return; const f = F[D.last(x.t)]; if (f && (Math.sign(f.k) !== st.side || f.r2 < P.out)) x.closeAll('trend'); },
    sig(x) { if (!go(x.t)) return null; const d = D.last(x.t), f = F[d]; if (!f || isNaN(A[d]) || f.r2 < P.r2 || !f.k) return null; const side = Math.sign(f.k), z = side * (x.bid - f.L) / f.sd; if (z > P.near || z < -P.far) return null;
      const w = P.w * A[d]; return { side, w, trail: P.trail * A[d], g: P.g * A[d], n: P.levels, u: units(P.risk, w, x.S.uv) }; } }); },
};
