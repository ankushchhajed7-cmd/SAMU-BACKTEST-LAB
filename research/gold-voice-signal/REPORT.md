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
