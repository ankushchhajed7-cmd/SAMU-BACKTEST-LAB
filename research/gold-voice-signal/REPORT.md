# Gold Signal Voice — GitHub analysis के नियम (31 Dec 2026)

Ankush ने रास्ता 1 चुना ("हाँ, पहला रास्ता"): GitHub ख़ुद हर 15 मिनट gold जाँचे और APK पर आवाज़ भेजे, क्योंकि gold routine बदलना permission नियम ने रोका। नियम routine के prompt से लिखे: D1 + H4 trend एक तरफ़, H1 trigger, TP = entry ± $20, SL पास के swing के पार $15–25, structure टूटे तो EXIT, एक समय में एक trade।

Data: Dukascopy XAUUSD M1 bid + ask, 2021 → 4 Dec 2026 (असली spread, औसत ~0.40; उनका broker ~0.20)। 0.01 lot ($1 भाव = $1)। Signal सिर्फ़ 8 AM–11 PM IST सोम–शुक्र, 9–10 AM का signal 10 बजे; entry signal के ~10 मिनट बाद। `rules.py`, `bt.py`, `variants.py`।

| रूप | trades | जीत % | कुल $ | सबसे बड़ा DD $ | 2021–23 $ | 2024–26 $ |
|---|---|---|---|---|---|---|
| V1 MARKET (routine जैसा) | 681 | 49.8 | −397 | 731 | −100 | −298 |
| V2 LIMIT $5 पीछे | 564 | 52.8 | +796 | 322 | −61 | +857 |
| V3 LIMIT $3 पीछे | 614 | 51.6 | +414 | 457 | −70 | +483 |
| V4 LIMIT $5 + ATR≥30 | 470 | 54.9 | +758 | 241 | −60 | +818 |
| V5 LIMIT $5 + SL हमेशा $20 | 574 | 51.2 | +563 | 431 | −63 | +626 |
| V6 MARKET pullback RSI | 361 | 47.4 | −161 | 332 | −68 | −93 |

**नतीजा:** routine जैसा MARKET entry घाटे में। LIMIT $5 पीछे वाले रूप plus, पर पूरा फ़ायदा 2025–26 से है; 2021–23 में कोई रूप plus नहीं। इसलिए भरोसेमंद नहीं, सिर्फ़ हाल का दौर अच्छा। TP $20 / SL ~$20 पर बराबरी ~50% जीत पर होती है।

GOLD-SIGNAL-VOICE में V4 (DD सबसे कम) setting रखी है, पर analysis **बंद** है; चालू करना Ankush का फ़ैसला।

## नया नियम: SL नहीं, $50 उलटा जाने पर नई entry (31 Dec 2026 रात, Ankush)
Ankush: "$50 के DD के बाद हमारा फिर से नया एनालिसिस स्टार्ट होगा और वहाँ से फिर से नई एंट्री स्टार्ट होगी"। हर entry का अपना $20 target, पुराना trade खुला रहता है। `bt_avg.py`, `avg-results.json`। H1 bid/ask, 0.01 lot, 2021 → 4 Dec 2026।

| रूप | TP हिट | बंद मुनाफ़ा | आख़िर में खुले | खुले का घाटा | कुल | एक साथ सबसे ज़्यादा खुले | सबसे बड़ा खुला घाटा | सबसे लंबा अटका |
|---|---|---|---|---|---|---|---|---|
| LIMIT $5 + ATR≥30 (app) | 253 | +$5,060 | 15 | −$14,567 | −$9,507 | 18 | −$26,875 | 421 दिन |
| MARKET + ATR≥25 | 462 | +$9,240 | 21 | −$20,692 | −$11,452 | 24 | −$43,195 | 560 दिन |
| LIMIT, सिर्फ़ उसी तरफ़ | 106 | +$2,120 | 5 | −$3,488 | −$1,368 | 9 | −$15,008 | 421 दिन |
| LIMIT, max 2 खुले | 13 | +$260 | 2 | −$2,737 | −$2,477 | 2 | −$6,342 | 421 दिन |
| LIMIT, max 3 खुले | 17 | +$340 | 3 | −$4,233 | −$3,893 | 3 | −$9,641 | 421 दिन |

**नतीजा:** ज़्यादातर entry जल्दी TP पर बंद होती हैं (आधी 9 घंटे से कम में), पर जो उलटी फँसती हैं वे महीनों खुली रहती हैं और उनका घाटा सारे मुनाफ़े से बड़ा हो जाता है। हर रूप आख़िर में घाटे में। Ankush से पूछना बाकी कि ऐसे ही बनाएँ या नहीं।

## BTC in the main $20 signal (1 Jan 2027, `bt_btc.py`)

Ankush: "गोल्ड का डेली टारगेट का सिग्नल ... $20 का प्रॉफिट ... उसमें मुझे BTC भी ऐड करना है". Same rules and no-SL plan as gold; only $ sizes scaled
(GAP = 2.5 x TP, LIMIT offset = TP/4, D1 ATR floor = 1.5 x TP). Dukascopy BTCUSD 15m -> H1, spread $15. $ below = price move per 1 BTC; divide by 100 for 0.01 BTC.

| TP (price move) | days | TP hits | closed $ | open at end | net $ | worst floating $ | max open | hold p90 / max days |
|---|---|---|---|---|---|---|---|---|
| TP $300 | Mon-Fri | 754 | 226,200 | 7 | -143,763 | -415,804 | 12 | 2.5 / 849.9 |
| TP $300 | har din | 938 | 281,400 | 8 | -134,540 | -470,287 | 14 | 2.5 / 849.9 |
| TP $500 | Mon-Fri | 542 | 271,000 | 7 | -98,320 | -415,433 | 12 | 5.1 / 849.9 |
| TP $500 | har din | 626 | 313,000 | 9 | -106,772 | -469,865 | 14 | 5.0 / 849.9 |
| TP $1000 | Mon-Fri | 284 | 284,000 | 5 | 55,325 | -257,850 | 9 | 17.7 / 849.9 |
| TP $1000 | har din | 327 | 327,000 | 5 | 98,325 | -257,850 | 9 | 16.4 / 849.9 |
| TP $2000 | Mon-Fri | 67 | 134,000 | 2 | 63,966 | -91,705 | 5 | 41.8 / 298.9 |
| TP $2000 | har din | 74 | 148,000 | 2 | 77,966 | -91,705 | 5 | 39.1 / 298.9 |

Read: TP $300/$500 (same % as gold's $20) end in loss (stuck BUYs from the 2025 top). TP $1,000 and $2,000 end in plus, but trades can stay open for months
and the worst floating loss is large (TP $2,000: -$91,705 per BTC = -$917 on 0.01 BTC). Every day (weekends too) gives a few more TP hits than Mon-Fri.
