# SAMU FX PRIME — $0.25–$0.50 scalping, ASLI TICK par (23 Dec 2026)

Ankush: "24 आवर में एक भी एंट्री आई नहीं। वेट ही बता रहा है ... स्कैल्पिंग की एंट्री चाहिए, $0.25 से $0.50 प्रॉफिट".

## Nateeja
1. **App ka niyam kaam karta hai, par bahut kam baar.** 22 Dec 7:43 PM → 23 Dec 7:43 PM IST: 1,376 minute me 16 minute par faisla (12 alag mauke), 10 LIMIT nahi bhare, sirf 2 trade bharte: +$0.32 aur −$2.06.
2. **Purana backtest galat tha.** `fx-prime-entry` ka plus (US OIL 2025 +$12, 2026 +$51; gold +$87 / +$293) nakli tha: M1 candle ke high tak $0.10 wali trailing maan li thi. Usi hisaab me sikka (random) bhi 2026 me +$428 aata hai.
3. **Koi dheela niyam plus nahi.** Zyada entry = zyada nuksaan.

## Tick test (US OIL, 0.01 lot, spread 0.014, −$2 = band, entry candle ke 20 sec baad)
| Niyam | Trade / din | Jeet | Jun–Sep net | Oct–Dec net | Kul | Ausat / trade |
|---|---|---|---|---|---|---|
| App abhi (3/3) | 4 | 78% | −$76.7 | −$6.9 | −$83.6 (607) | −$0.14 |
| 3/3, Smart Money 5 min yaad | 10 | 76% | −$235.7 | −$43.4 | −$279.1 (1,513) | −$0.18 |
| 3/3, Smart Money 10 min yaad | 15 | 77% | −$295.5 | −$83.4 | −$378.9 (2,174) | −$0.17 |
| Trend + Momentum (2 agent) | 74 | 78% | −$1,030.6 | −$556.1 | −$1,586.7 (10,976) | −$0.14 |
| Sikka (random) | 55 | 77% | −$705.1 | −$609.2 | −$1,314.3 (8,185) | −$0.16 |

- 148 trading din, 1.67 crore tick. Oct–Dec par shortlist kiya, Jun–Sep bina badle jaancha.
- Exit badalne se bhi nahi: TP $0.25, TP $0.50, SL $1, dheemi trailing — Jun–Sep me sab minus. Spread aadha (0.007) ho tab bhi 3/3 Jun–Sep me −$56.7.
- **Wajah:** spread 0.014 = $0.14 har trade, yaani $0.25 ke target ka aadhe se zyada. App ke niyam me ausat jeet $0.36, isliye har −$2 ke liye 5–6 jeet chahiye; milti sirf lagbhag 4 hain.
- M1 (2 saal) par 45 entry idea (breakout, ulta, RSI, Bollinger, badi candle, sweep…) ki agli 5–60 min ki chaal dekhi: roz milne wale ideas me spread jitna bhi fayda dono saal nahi. Kuch NY-samay wale upar dikhe, par trade banakar jaancha to sab minus.

## Seema
Dukascopy ka mid bhaav + tay spread; Exness ki candle thodi alag ho sakti. News, Binance order flow aur Volume is test me nahi (purana data nahi). −$2 par ulta trade (user khud) nahi gina.

## Chalana
`python3 research/fx-prime-scalp/scalp.py <ticks folder>` — tick data (64 MB) main me nahi, in branch par: `feature-fx-prime-scalp-20261223` (1 Oct–23 Dec), `feature-fx-prime-ticks-oos` (1 Jun–30 Sep). Naya data: `ticks-run.json` badal kar `feature-fx-prime-ticks-*` branch par push (workflow "FX PRIME ticks").
