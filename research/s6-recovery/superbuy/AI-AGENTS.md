# S6 system — किस काम के लिए कौन सा AI / tool (22 Dec 2026)

Ankush (22 Dec 2026): "कौन सा AI एजेंट यूज़ करना, उस जगह पे क्या यूज़ करना, इसका एक डाटा बना के मुझे बताना।"
आपका setup: Android phone, GitHub (web), Windows VPS 2 GB RAM, Exness demo $200, MT5।

## छोटा नियम
**Trade का फ़ैसला और order = EA (MQL5 code)। सोचना, परखना, लिखना = Claude। Data रोज़ लाना = GitHub Actions।**
Live trade में chat वाला AI (Claude / Gemini) सीधे नहीं बैठता: वह धीमा है, हर बार थोड़ा अलग जवाब दे सकता है, 2 GB VPS पर नहीं चलेगा और हर मिनट पूछने का ख़र्च / limit लगती है।

| काम | सबसे सही tool | क्यों | आपके पास अभी |
|---|---|---|---|
| 1. सुपर BUY / सुपर SELL पहचानना (live) | **EA के अंदर MQL5 code** (iMA, iRSI, iHigh, candle रंग) | हर tick पर, बिना internet देरी, हर बार एक जैसा फ़ैसला; VPS पर हल्का | PERSONAL FX EA (S6 MANUAL) |
| 2. आँख से पक्का करना (phone) | **SAMU FX PRIME** 5m card (6/6 + order flow) | Order flow (Binance) सिर्फ़ app में है, EA / backtest में नहीं | v1.0.25 |
| 3. Backtest (पहला) | **SAMU Backtest Lab** + Claude (thread में script लिखकर चलाना) | 12 हफ़्ते का M1 data मिनटों में, नतीजा GitHub में रहता है | `research/s6-recovery/*` |
| 4. रोज़ नया data | **GitHub Actions** workflow `s6-oil-daily` (रोज़ ~8 AM IST) | मुफ़्त, अपने आप, phone से कुछ नहीं करना | चालू |
| 5. Backtest (आख़िरी जाँच) | **MT5 Strategy Tester** (VPS या laptop, "Every tick based on real ticks") | असली EA code, असली spread और **swap** भी गिनता है — Lab में swap नहीं | आपके पास MT5 है |
| 6. EA में बदलाव / नया version | **Claude** (code लिखे, GitHub PR, merge) → आप MetaEditor में compile | Claude यहाँ compile नहीं कर सकता; compile आपकी मशीन पर | Samusignal repo `vps-ea/` |
| 7. Order चलाना | **MT5 पर EA**, Exness demo, VPS | 24×5 चलता है; VPS पर 1–2 MT5 से ज़्यादा नहीं (2 GB RAM) | 414599532 demo |
| 8. Alert / निगरानी | **MT5 phone app push** (EA में SendNotification + MetaQuotes ID) + **Investor Watch** | मुफ़्त, तुरंत; Investor Watch सिर्फ़ देखता है, trade नहीं छूता | Investor Watch चालू |
| 9. रोज़ की research / नए idea | **Claude scheduled task** (रोज़ 9:42 AM वाला S6 ideas) | Lab का data पढ़कर रोज़ 10 idea + छोटा backtest | चालू |
| 10. गहरा test (जैसे यह report) | **Claude thread** (आप chat में बोलें) | नियम लिखकर, सभी spread पर, IS/OOS के साथ | — |
| 11. News से बचना | EA का **news filter** + Claude की रविवार वाली US news सूची | बड़ी news पर oil $1–2 उछलता है → lock बनते हैं | चालू |

## क्या काम का नहीं (इस काम के लिए)
- **TEXT TO QUANT**: आपके plan में सिर्फ़ crypto, US OIL / forex नहीं।
- **Twelve Data**: आपके plan में WTI नहीं।
- **Alpha Vantage**: WTI सिर्फ़ रोज़ का भाव, M1 नहीं।
- **Gemini / कोई chat AI सीधे EA में**: ऊपर बताई वजह से नहीं; free limit भी VOICE RATE में ख़र्च होती है।

## सही क्रम (नया idea → असली)
1. Claude: idea को साफ़ नियम में लिखे → 2. Lab backtest (3 spread, IS/OOS, **एक-खाता** test) → 3. पास हो तो Claude EA version बनाए → 4. आप compile + MT5 Strategy Tester → 5. Demo पर कम से कम 100 trade → 6. फिर ही असली खाता।
