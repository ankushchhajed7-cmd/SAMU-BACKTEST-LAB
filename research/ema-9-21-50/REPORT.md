# EMA 9/21 (2 EMA) और EMA 9/21/50 (3 EMA) cross — US OIL, GOLD, BTC (28 Dec 2026)

Ankush का सवाल (28 Dec 2026): "EMA क्रॉस 921 इस पे अगर ट्रेड करना है तो किस तरह से कर सकते हैं ... EMA 921 2AMA और एक 92150 3AMA तीनों का बैक टेस्ट करके मुझे बताना किस तरह से आप इस पे ट्रेड कर सकते हैं।"

## छोटा जवाब
- **5 मिनट और 15 मिनट chart पर कोई भी setting भरोसे लायक नहीं निकली** (तीनों बाज़ार, 2 EMA और 3 EMA दोनों, हर exit)। BTC 5m पर 30 में से 0 plus।
- **काम का हिस्सा 4 घंटे (4h) का chart है।** वहाँ तीनों बाज़ार पर plus setting मिलीं जो random disha से आगे, दोनों spread पर plus, और पड़ोसी EMA (7–11 / 18–26 / 40–60) पर भी plus रहीं।
- **US OIL पर 3 EMA (EMA 50 वाला) 2 EMA से बेहतर रहा।** Gold पर दोनों लगभग बराबर।
- **कमाई कम trade से आती है:** US OIL महीने में ~3–4 trade, gold ~2, BTC ~6–7। दिन में 1–2 trade वाला रूप (5m/15m) इस cross पर नहीं चलता।

## Plan (4h chart, 0.01 lot, एक समय में एक ही trade)
| | US OIL | GOLD | BTC |
|---|---|---|---|
| Entry | 9/21 cross, BUY तभी जब close > EMA 50, SELL तभी जब close < EMA 50 | 9 > 21 > 50 पहली बार बने = BUY, 9 < 21 < 50 = SELL, और 1 दिन (D1) का close उसके EMA 50 की उसी तरफ़ | 9/21 cross, EMA 50 की तरफ़ (US OIL जैसा) |
| SL | 1.5 × ATR(14) (पिछले 2 साल में आम तौर पर ~$11) | 1.5 × ATR (~$30) | 2 × ATR (~$21) |
| Exit | TP 3 × ATR (1:2) | TP 3 × ATR (1:2) | उल्टा 9/21 cross (agli candle open), SL सुरक्षा |
| 13 / 5.5 / 6 साल | **+$1,182**, 549 trade, जीत 38.8%, DD $233 | **+$1,226**, 119 trade, जीत 44.5%, DD $184 | **+$909**, 469 trade, जीत 29%, DD $291 |
| BUY / SELL | +$868 / +$314 | +$725 / +$501 | +$642 / +$267 |
| साल plus | 10 / 13 (2015, 2017, 2018 minus) | 5 / 6 (2023 −$44) | 5 / 6 (2022 −$33) |
| Random disha (20 seed) औसत | +$85, 20 / 20 से आगे | −$167, 20 / 20 से आगे | +$318, 19 / 20 से आगे |
| दोगुना spread | +$1,062 | +$1,089 (+ swap −0.30) | +$839 |
| पड़ोसी EMA plus | 59 / 59 | 59 / 59 | 57 / 59 |
| सबसे बुरा trade · लगातार हार | −$73 (gap) · 9 | −$140 · 5 | −$51 · 15 |

US OIL सिर्फ़ पिछले 21 महीने (Jan 2025 → Sep 2026, M1 से बना 4h): **+$257, 63 trade, DD $217**, 2025 +$127, 2026 +$131।

**ध्यान:** 0.01 lot पर DD $184–$291 है। $200 के खाते पर यह पूरा खाता है, इसलिए यह plan कम से कम ~$700–$1,000 के खाते या DEMO के लिए है। Trade कई दिन खुला रहता है (औसत 56–91 घंटे)।

## Data और हिसाब
- US OIL: Dukascopy H1 2014 → 2024 + M1 Jan 2025 → **30 Sep 2026**; GOLD M1 2021 → **30 Jun 2026** (GRID 30 LOCK माना: gold 1 Jul, oil 1 Oct 2026 से आगे नहीं देखा); BTC Binance 5m Jan 2021 → Nov 2026। Dukascopy की नकली 00:00 UTC candle हटी (`grid-30/engine.mjs` `loadBars`)।
- 0.01 lot: US OIL $0.10 = $1, gold $1 = $1, BTC $100 = $1।
- Spread: US OIL 0.014 (stress 0.03), gold 0.20 (stress 0.40), BTC $18 (stress $36)। BUY ask पर खुले bid पर बंद, SELL उल्टा।
- Swap: US OIL Exness (SELL −$0.449 / रात, Fri ×3, BUY 0)। Gold 0 (stress −$0.30 दोनों तरफ़, Wed ×3)। **BTC swap नहीं गिना** (Exness का BTC swap देखना बाकी)।
- Candle बंद होने पर signal, agli candle के open पर entry। एक candle में SL और TP दोनों = SL। Gap पर SL open भाव पर।
- Random control: वही entry समय, वही exit, सिर्फ़ disha सिक्का (20 seed)।
- "पक्का" = main + stress दोनों plus, तीनों तिहाई हिस्से plus, 20 में से ≥ 18 random से आगे। 510 setting में से 70 पक्के, सब 1h / 4h / 1D पर।

## Timeframe सारांश (30 setting हर एक में: 3 entry × 5 exit × 2 filter)
| | 5m | 15m | 1h | 4h | 1D |
|---|---|---|---|---|---|
| US OIL 2 साल | 9 plus, 0 पक्का | 3, 0 | 21, 2 | 17, 2 | — |
| US OIL 13 साल | — | — | 20, 7 | 28, 7 | 6, 0 |
| GOLD | 12, 0 | 19, 0 | 25, 6 | 30, 19 | 30, 10 |
| BTC | 0, 0 | 2, 0 | 20, 2 | 19, 3 | 28, 12 |

5m पर E2 + उल्टा cross (हमेशा bazaar में): US OIL −$524 (दिन में 8.7 trade), gold −$1,317, BTC −$6,414।

## कमज़ोरी (सच)
- 510 setting परखीं; सबसे अच्छी चुनने में किस्मत का हिस्सा है (selection bias)। पड़ोसी EMA, दोनों oil data, BUY + SELL दोनों plus होना इसे कम करता है, पर पक्का सबूत DEMO / LOCK के बाद का data ही है।
- Gold की कमाई का बड़ा हिस्सा 2025–26 की तेज़ी का है (तीसरा हिस्सा), फिर भी SELL side +$501।
- US OIL 2015, 2017, 2018 minus, 9 लगातार हार तक आई।
- Exness का असली fill / slippage, news का बड़ा spread नहीं गिना।

## Files
- `bt.mjs` (`--selftest` 13 PASS; पूरा run → `results.json`, 510 setting)
- `robust.mjs` → `robust.json` (BUY/SELL, पड़ोसी EMA, दोनों oil data)
- `plan.mjs` → `plan.json` (SL का $ आकार, औसत जीत/हार, लगातार हार, trade कितनी देर)
- `check.py` + `dump.mjs`: अलग Python code से US OIL 4h plan दोबारा गिना — **549 trade, +$1,182.44, जीत 38.8%, bilkul same**
