> ⚠ **23 Dec 2026 sudhaar: neeche ke plus wale nateeje GALAT hain.** M1 candle ke andar $0.10 trailing ka hisaab bahut achha maan liya tha (sikka bhi plus aata tha). Asli tick par yahi niyam US OIL me 607 trade, 78% jeet, −$83.6. Sahi nateeja: `../fx-prime-scalp/REPORT.md`.

# SAMU FX PRIME — Final entry नियम + backtest नतीजे (22 दिसंबर 2026)
Data: Dukascopy M1, US OIL (LIGHTCMDUSD) Jan 2025 – 21 Dec 2026, XAUUSD Jan 2025 – 4 Dec 2026 (Backtest Lab का data, सिर्फ़ पढ़ा)।
2025 = नियम बनाने का साल, 2026 = बिना बदले जाँच। 0.01 lot (oil 10 barrel: $0.10 भाव = $1; gold: $1 भाव = $1)।
एक समय पर एक trade। −$2 छूना = "lock", हिसाब में −$2 गिना (असली नतीजा आपके हाथ के फ़ैसले पर)।
Script: backtest/bt.py, bt2.py (समय), bt3.py (random / उल्टा)।

## Final नियम (मेरा फ़ैसला)
1. Spread पहले: oil 0.02 से ज़्यादा = WAIT, gold 0.20 से ज़्यादा = WAIT।
2. दिशा: Trend (5m EMA50 ढलान + 15m EMA20) + Momentum (1m RSI 9, 5m RSI 14 बहुत खिंचा हो तो रोक) + Smart Money (sweep / BOS) — तीनों साथ (3/3)।
3. Order Flow (Binance) उल्टा = WAIT। Volume card सिर्फ़ दिखेगा और record होगा, 100 trade बाद वोट तय।
4. WAIT 1–3 मिनट: बाज़ार बहुत तेज़ (ATR 3 गुना), बहुत सुस्त, अभी बड़ी candle, news खिड़की।
5. Order type: MARKET सिर्फ़ जब भाव 1m EMA20 के 0.3 ATR अंदर हो और आख़िरी 1m candle साथ हो; भाव 0.5 ATR से ज़्यादा खिंचा या sideways = LIMIT (1m EMA20 पर / 0.3 ATR बेहतर भाव), 5 मिनट; level के पास दबाव + शांत बाज़ार = STOP (बहुत कम); बाकी WAIT 1 मिनट।
6. Exit: +$0.35 पर stop +$0.25, फिर हर +$0.10 पर stop +$0.10 ऊपर। $0.50 की सीमा नहीं।
7. Oil का सबसे अच्छा समय: शाम 6:30 – रात 12:30 IST (13–19 UTC)। बाकी समय फ़ैसला मिलेगा पर "कमज़ोर समय" लिखा दिखेगा।

## नतीजे — US OIL
| नियम | spread | 2025 | 2026 |
|---|---|---|---|
| Final (NY समय) | 0.014 | 210 trade, 78.6% जीत, 44 बार −$2, **+$12.4** | 287 trade, 73.5%, 76 बार −$2, **+$51.0**, 12 में 10 महीने plus, सबसे बड़ी गिरावट $16.9 |
| वही समय, दिशा सिक्के से (10 बार औसत) | 0.014 | +$5.3 | +$25.8 |
| वही समय, उल्टी दिशा | 0.014 | −$6.2 | +$8.2 |
| Final (NY समय) | 0.03 | −$17.4 | −$21.9 |
| Final (सारा दिन) | 0.014 | +$9.9 | +$34.5 |
| Final पर $0.50 सीमा | 0.014 | −$63.4 | −$151.4 |
| Final पर सीधा TP $0.25 | 0.014 | −$108.4 | −$228.0 |
| Final पर सब MARKET (LIMIT नहीं) | 0.014 | −$171.1 | −$377.5 |
| 2/3 साथ (3/3 की जगह) | 0.014 | −$1,106.9 | −$2,323.7 |
| पुराना ⚡ card 4/4 + 75% | 0.014 | −$941.1 | −$1,627.0 |
| पुराना ⚡ card का उल्टा | 0.014 | −$685.2 | −$1,307.4 |
(पुराने नियम वाली पंक्तियाँ $0.50 सीमा वाले exit से हैं।)

## नतीजे — XAUUSD
| नियम | spread | 2025 | 2026 |
|---|---|---|---|
| Final (सारा दिन) | 0.16 | +$87.2 (1,244 trade, 355 बार −$2) | +$293.3 (1,107 trade, 465 बार −$2) |
| वही, दिशा सिक्के से | 0.16 | +$130.0 | +$207.4 |
| Final | 0.25 | $0.0 | +$175.8 |
Gold में plus दिशा से नहीं, trailing से आया (2025–26 में gold लगातार चढ़ा)। दिशा का फ़ायदा साबित नहीं।

## आपसी मेल (correlation, oil)
Trend–Momentum 0.11, Trend–Smart Money −0.05, Momentum–Smart Money −0.12 → तीनों सच में अलग।
पुराना ⚡ card का Momentum (RSI) से मेल 0.58 → पुराना card ज़्यादातर RSI जैसा ही था।

## जो यहाँ नहीं परखा जा सका
Volume, Order Flow (Binance का पुराना data यहाँ से नहीं खुलता), News (पुराना calendar नहीं)। ये demo / paper record से परखे जाएँगे।

## सच
- Oil में फ़ायदा छोटा है: 2026 में लगभग +$0.18 प्रति trade, और spread 0.03 पर यह minus हो जाता है। इसलिए spread का नियम सबसे ज़रूरी।
- हर 4 में से लगभग 1 oil trade −$2 तक गया (gold में 10 में से 4)।
- पुराना ⚡ card नियम दोनों साल अपने उल्टे से भी कमज़ोर रहा।
