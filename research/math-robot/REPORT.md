# MATH ROBOT — बिना तैयार indicator के, सिर्फ़ गणित वाला robot + $50–60 DD के बाद नई strategy (28 Dec 2026)

Ankush (28 Dec 2026, voice): "एक फॉरेक्स का रोबोट बनाना है, लेकिन अभी कोई इंडिकेटर वगैरह कुछ यूज़ नहीं करना, उसमें पूरा मैथमेटिकल कैलकुलेशन पे एक इंडिकेटर बनाना है ... सपोज़ हमने एक ट्रेड लिया, उसका डीडी ... $50-60 तक डीडी गया। उसके बाद नया स्ट्रैटेजी ओपन होना चाहिए। उसके लिए नया क्या मैथमेटिकल कैलकुलेशन कर सकते हैं, क्या स्ट्रैटेजी लगा सकते हैं, ये मुझे सर्च करके बताना।"

यह 5-step loop का **Discuss** है: research + एक सस्ता backtest। **कोई EA नहीं बना, कोई EA नहीं बदला।**
Script: [`bt.py`](bt.py) (`python3 bt.py` → `results.json`, `python3 bt.py --slow` → `results-slow.json`; नियम file के ऊपर, test से पहले लिखे)।

## सीधा जवाब
1. **हर indicator भी गणित ही है** (EMA = भारित औसत, RSI = ऊपर/नीचे चाल का अनुपात)। "अपना गणित" लिखने से अपने-आप फ़ायदा नहीं आता। फ़ायदा तभी है जब गणित बाज़ार की कोई सच्ची आदत पकड़े: **trend चलता रहता है** (momentum) या **खिंचाव वापस आता है** (mean reversion)।
2. **US OIL H1 13 साल पर 12 गणित entry परखीं (SL 1 दिन की चाल, TP 2 गुना): सब minus**, ज़्यादातर random दिशा से भी बुरी। छोटे समय (1–4 दिन) पर गणित से कोई पक्का फ़ायदा नहीं मिला।
3. **धीमा momentum (10–40 दिन की चाल का z-score) सबसे अच्छा उम्मीदवार है**: 8 में से 6 setting plus और random से आगे, पर **2020–26 वाले हिस्से में लगभग सब minus**। यानी पक्का नहीं। Lab का पुराना नतीजा (4h EMA 9/21/50, US OIL 13 साल +$1,182) इससे अब भी बेहतर है।
4. **$50 DD के बाद "नई strategy" — 5 तरीके परखे। काटना (cut) ही सबसे कम बुरा; lock और average-down सबसे बुरे** (नीचे table)। असली दिक़्क़त ratio है: **TP $5 और DD $50 पर 91% से ज़्यादा जीत चाहिए** (50 ÷ 55), जो random entry से मिलती ही ~89–90% है। इसलिए कोई भी recovery बाद में जोड़ो, घाटा बनता है।
5. **सलाह:** पहले backtest **"धीमा momentum + SL/TP दिन की चाल के हिसाब से (TP ≥ 2 × SL)"** का, Lab के 4h EMA plan के साथ तुलना करके। DD के बाद recovery के बजाय **"काटो + रुको + छोटे lot से फिर शुरू"** (equity-curve नियम)।

## $50 DD का मतलब (US OIL, Exness USOILm)
- 0.01 lot = 10 barrel, भाव $0.10 = $1। **$50 DD = भाव $5.00 उल्टा** (आज के ~$60–70 oil पर 7–8%)। यह अक्सर कई दिन / हफ़्ते में आता है।
- 0.05 lot पर $50 = भाव $1.00; 0.10 lot पर $0.50। **DD की हद lot के साथ बदलनी चाहिए**, नहीं तो एक ही नियम अलग lot पर अलग बर्ताव करेगा।
- Short swap −$0.45 / रात / 0.01 lot: SELL को हफ़्तों पकड़ना महँगा (शुक्रवार 3 गुना)।

## A. गणित वाली entry — क्या-क्या है (research)
| # | गणित | कैसे काम करता है | मुख्य खतरा |
|---|---|---|---|
| 1 | **Momentum z-score** | z = (आज का भाव − n घंटे पहले का) ÷ (1 घंटे की चाल का std × √n)। z > +1.5 = BUY | छोटे समय पर शोर; trend पलटे तो SL |
| 2 | **Mean reversion z-score** | z = (भाव − पिछले n का औसत) ÷ std। z < −2 = BUY (उल्टा दांव) | trend वाले दिन बार-बार SL |
| 3 | **Linear regression slope का t-stat** | पिछले n close पर सीधी रेखा; ढलान पक्की हो (t > 3) तो उसी तरफ़ | देर से entry, momentum जैसा ही |
| 4 | **Hurst exponent / Variance ratio** | variance समय के साथ कितनी तेज़ बढ़ती है: H > 0.5 trend, < 0.5 वापसी। मोड़ के हिसाब से 1 या 2 चुनो | माप शोर वाला, बार-बार बदलता |
| 5 | **Volatility (भाव का std / range)** | SL, TP, lot = "आज बाज़ार कितना चलता है" से | अकेले दिशा नहीं बताता — सिर्फ़ size / SL के लिए |
| 6 | Kalman filter / Ornstein–Uhlenbeck half-life | भाव का "छुपा" औसत और वापस आने का समय | settings पर बहुत निर्भर, ज़्यादा fit का खतरा |
| 7 | Entropy, भाव की गति / त्वरण, fractal swing | बाज़ार कितना बेतरतीब है, चाल तेज़ हो रही या धीमी | Lab में SLOPE DIVERGENCE, ABC LEVEL जैसे पहले FAIL |
| 8 | **Kelly / risk %** | lot = (खाता × risk %) ÷ (SL की दूरी × $ per point) | पूरा Kelly बहुत आक्रामक, आधा या चौथाई |

बाहर की research का निचोड़:
- **Oil में trend की आदत:** Ernie Chan के माप में USO (crude oil) का Hurst intraday ~0.515, daily ~0.56 = trend वाला; gold daily ~0.47 = वापसी वाला ([Chan, 2016](https://epchan.blogspot.com/2016/04/mean-reversion-momentum-and-volatility.html?m=1))।
- **Time-series momentum** 58 futures (commodity भी) में 1–12 महीने तक टिकता है, फिर कुछ उलटता है ([Moskowitz, Ooi, Pedersen](https://papers.ssrn.com/abstract=2089463))। यानी फ़ायदा **धीमे** समय पर है, 5m–1h पर नहीं — Lab के EMA, SETUP 12, SCREENER नतीजे भी यही कहते हैं।
- **Zone recovery का गणित:** हर level पर lot लगभग 3 गुना (0.01, 0.02, 0.07, 0.23, 0.77…), 9 level पर कुल 4.54 lot खुले, सबसे बुरा घाटा हज़ारों $; और "random walk पर कोई भी sizing edge नहीं बनाता, सिर्फ़ नतीजों का आकार बदलता है" ([MQL5 blog](https://www.mql5.com/en/blogs/post/786443))।

## B. Backtest 1 — छोटी अवधि की गणित entry (US OIL H1, 2014 → 22 Dec 2026)
Data Dukascopy LIGHTCMDUSD H1 bid (`../ma-cross/data/`), spread 0.014 (stress 0.03), Exness swap। SL = 1 × (1 दिन की चाल), TP = 2 ×, 120 घंटे बाद बंद, 0.01 lot, एक समय एक trade। Random = उन्हीं समय पर सिक्के की दिशा, 20 seed।

| Entry | Trades | Net | Max DD | PF | 2014–19 | 2020–26 | 20 random में से कितनों से बेहतर |
|---|---|---|---|---|---|---|---|
| Z_MOM 24h 1.5 | 1002 | −$667 | $941 | 0.93 | −$522 | −$146 | 13 |
| Z_MOM 48h 1.5 | 740 | −$651 | $928 | 0.91 | −$62 | −$589 | 8 |
| Z_MOM 96h 1.5 | 553 | −$606 | $892 | 0.88 | +$24 | −$630 | 4 |
| Z_MR 48h 2.0 | 1330 | −$782 | $1,050 | 0.94 | −$392 | −$390 | 7 |
| SLOPE 96h t4 | 1480 | −$773 | $1,351 | 0.95 | −$333 | −$440 | 16 |
| VR switch (Hurst जैसा) | 1257 | −$767 | $1,070 | 0.94 | −$16 | −$751 | 8 |
(12 में से बाकी 6 भी minus; पूरी सूची `results.json`.) **एक भी plus नहीं।**

## C. Backtest 2 — धीमा momentum (10–40 दिन), SL 2–3 दिन की चाल, TP दोगुना
| Setting | Trades | Net | DD | 2014–19 | 2020–26 | random से बेहतर |
|---|---|---|---|---|---|---|
| z 240h(~10 दिन) k1, SL3 TP6 | 181 | +$328 | $1,177 | +$343 | −$16 | 18/20 |
| z 480h k1.5, SL2 TP4 | 158 | +$80 | $465 | +$26 | +$54 | 14/20 |
| z 960h k1, SL2 TP4 | 221 | +$359 | $892 | +$599 | −$241 | 17/20 |
| z 960h k1, SL3 TP6 | 123 | −$371 | $1,144 | +$347 | −$718 | 11/20 |
(8 में से 6 plus; spread 0.03 पर भी लगभग वही। पर ज़्यादातर का 2020–26 minus, और DD $465–1,177 = $200 खाते के लिए बहुत बड़ा।) **फ़ैसला: WATCH — पक्का नहीं।**

## D. Backtest 3 — trade $50 DD पर पहुँचे तो क्या करें
पहला trade 0.01, कोई SL नहीं, TP $5 (भाव 0.50)। Floating −$50 (भाव −5.00) पर:
| तरीका | क्या होता है | Random entry (10 seed औसत) | Z_MOM entry |
|---|---|---|---|
| **D0 HOLD** | कुछ मत करो, TP तक रुको | +$493 (−$251 … +$906), जीत 96.7%, **पर floating −$861 तक, cycle महीनों अटका, अंत में −$190 खुला** | −$227, floating −$834, अंत में −$532 खुला |
| **D1 CUT** | −$50 पर बंद, फिर नया | −$1,469, जीत 88.9% | −$682, जीत 90% |
| **D2 REVERSE** | बंद + उल्टा trade (SL $25 TP $50) | −$1,427 | −$748 |
| **D3 LOCK** | उल्टा lock, momentum लौटे तो खोलो, max 3 बार | **−$3,251** | −$2,552 |
| **D4 AVERAGE** | 1 और trade उसी तरफ़, साथ में +$5, −$150 पर सब बंद | **−$3,064**, floating −$431 | −$2,441 |
(H1 candle के अंदर gap की वजह से कुछ cut −$50 से नीचे भरे — असली में भी ऐसा होगा, खासकर 2020 में।)

**सीख:** recovery से नहीं, **entry के TP : SL ratio** से नतीजा तय होता है। TP $5 / DD $50 में हर 11 में से 1 हार 10 जीत खा जाती है। Lock (D3) और average (D4) घाटे को छोटा नहीं, **बड़ा और देर से** करते हैं — Lab में यह पहले भी कई बार दिखा (नीचे)।

## E. पहले से परखे और फेल हुए DD-recovery ideas (फिर से मत दोहराओ)
| Idea | कहाँ परखा | नतीजा |
|---|---|---|
| $2/$3 lock + तीसरा trade से cycle बंद | `s6-recovery/lockexit/`, `sl2/` | कोई भरोसेमंद तीसरा-trade नियम नहीं (41% vs 38.9% breakeven) |
| Re-lock (v11.23), कभी घाटे में मत काटो | `s6-recovery/trendsell/` | 95% cycle +$1, पर कुछ cycle हफ़्तों खुले, −$150 से −$280 |
| "सुपर BUY तक SELL hold" | `s6-recovery/superbuy/` | 35 में से 23 शुरुआत ~59 दिन अटकी |
| Grid + 50% hedge (GRID AI) | `grid-ai/` | US OIL −$9k DD $22k; gold −$45k |
| GRIDHEDGEEA 1.5x hedge chain | `hedge-grid/` | DD घटा पर net minus, 432 setting में 0 दोनों हिस्से plus |
| दोनों तरफ़ $1 grid | `both-side-grid/` | minus / अनगिनत trade |
| Zone recovery (बाहर की research) | MQL5 blog | lot 3 गुना हर level, cap ज़रूरी, edge नहीं बनाता |

## F. Shortlist (Ankush के लिए)
**Entry (backtest के लायक, best पहले):**
1. **धीमा momentum z-score** (10–20 दिन, k 1–1.5) + SL 2 दिन की चाल, TP 4 — oil की trend आदत से मेल, random से आगे; 2020–26 कमज़ोर।
2. **Volatility से SL/TP/lot** — किसी भी entry के साथ; दिशा नहीं, सिर्फ़ size।
3. **Hurst/variance ratio सिर्फ़ filter** — trend वाला मोड़ हो तभी momentum trade; अकेले फ़ायदा नहीं दिखा।
4. Mean-reversion z-score — oil पर नहीं (trend वाला), gold daily पर परखने लायक।

**DD phase:**
1. **काटो + रुको + छोटे lot से फिर** — घाटा तय और छोटा; नियम: −$X पर बंद, फिर 24h कोई trade नहीं या lot आधा जब तक नया high न बने।
2. **हर trade पर पहले से SL** (दिन की चाल × 1–2) ताकि $50 तक पहुँचे ही नहीं।
3. Hold (D0) तभी जब खाता बहुत बड़ा हो — floating −$800+ झेलना पड़ा।

**मेरी सलाह:** अगला backtest = Shortlist 1 + DD phase 1, gold पर भी, और Lab के 4h EMA plan से तुलना। EA सिर्फ़ Ankush की हाँ पर।

## कमियाँ
- H1 data, candle के अंदर SL पहले माना; tick नहीं। Slippage नहीं गिना।
- 12 + 8 + 5 setting परखी: सबसे अच्छी चुनने पर संयोग का खतरा।
- 2020 (oil negative) data में है — बड़े gap वहीं से।
