# BADI CHAAL — "बड़ी चाल" page का paper हिसाब

Ankush, 1 जनवरी 2027: "ये नया पेज बना देना, नया ऑप्शन बना देना, देखते हैं उसको एक बार।"

- **दिखता है:** SAMU FX PRIME → 📈 बड़ी चाल
- **चलता है:** GitHub Action `badi-chaal.yml` (हर 15 मिनट माँगा है, GitHub अक्सर देर करता है; हिसाब M1 भाव से पीछे का भी सही निकलता है)। VPS, MT5, key, असली order: कुछ नहीं।
- **शुरू:** 1 जनवरी 2027, 7:30 PM IST (14:00 UTC)। `config.json` शुरू होने के बाद बदलना नहीं।
- **Data branch:** `badi-chaal-data` → `state.json` (app यही पढ़ता है), `m1/` (पूरे दिनों के M1), `hist-btc.json` (BTC का warm-up)।

| खाता | नियम |
|---|---|
| `bg` gold, बड़ी चाल | 4H Bollinger 20/2 की दिशा + 1H पिछली 20 candle का सिरा टूटा → STOP entry। Target $20। SL नहीं; 4H दिशा पलटे तो EXIT |
| `bb` BTC, बड़ी चाल | वही entry, target = SL = 2 × ATR(14) 1H। सिर्फ़ paper, पुराने data पर भरोसे लायक नहीं |
| `cg`, `cb` | SAMU 3 Color Scalper v1.05 (15m), TP1 / SL / पीली। पीली होने वाली candle में लगा SL भी हार |

भाव: gold Dukascopy bid, spread 0.25; BTC Coinbase, spread 18। TradingView chart का feed अलग हो तो 3 Color का signal थोड़ा अलग आ सकता है। Swap नहीं गिना।

`selftest_data.py` + `selftest.mjs` = Lab के Python से trade-दर-trade मिलान (gold 460/466, BTC 1078/1078, 3 Color 685/685 और 767/767; gold के 6 फ़र्क़ EXIT वाले minute पर ही नई entry के हैं)।
पुराना backtest: `research/prime2-gate/`।
