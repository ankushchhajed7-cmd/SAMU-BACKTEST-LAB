# MILLIONAIRE NEXUS - Intelligence — asli signals ka jaanch (v0.9.27)

**Owner (11 Dec 2026):** apna kharida TradingView indicator; settings (Target 3 / Stop 6) + gold M5 ke 8 screenshot bheje, "check karna".
Scripts: `check.mjs` (signals ka nateeja; `SYM=USDJPY node check.mjs`), `rules.mjs` (signal-niyam khoj) · Raw: `result.txt` (gold), `result-usdjpy.txt`

## Indicator ke niyam (pakke)
- **ENTRY** = signal candle ka close. **Signal hamesha ulta-palta** (Sell → Buy → Sell …) → trend palatne wala indicator (lal/hari band).
- **Ikai** = (ENTRY − SL) ÷ Stop Increment. **SL = 6 ikai**, **TP_k = 3·k ikai** → TP1 0.5R, TP2 1R, TP3 1.5R, TP4 2R. 19/19 labels me exact.
- **Ikai ≈ 1.26 × ATR(100)** (gold 19 signal: sd sirf 0.048; USDJPY 2 signal: 1.25 — dono feed par same). Yaani SL ≈ 7.5 × ATR(100), TP step ≈ 3.8 × ATR(100). ATR 14 / 50 / 200 se mel nahi.

## 19 gold signal (OANDA M5, 8 Dec 17:50 → 11 Dec 18:15 IST, beech me koi signal chhoota nahi)
Data: Dukascopy M1 bid/ask (11 Dec 21:20 IST tak, `data/dukascopy` 2026 update). Fill = signal candle ke baad pehle minute ka open (spread sahit). 3 trade abhi khule.

SL se pehle kitna gaya (R): 1.12, 0.38, 0.95, 0.09, 0.49, 1.33, 0.36, 1.23, 0.10, 1.01, 1.80, 0.41, **2.07**, 0.74, **2.04**, 1.06 → TP4 (2R) sirf 2 baar.

| Exit plan | Trade | Jeet | Net R | Net $ (0.01) |
|---|---|---|---|---|
| Poora TP1 (0.5R) | 19 | 13 | +0.50 | +62 |
| **Poora TP2 (1R)** | 18 | 10 | **+2.00** | **+122** |
| Poora TP3 (1.5R) | 18 | 5 | −5.50 | −115 |
| Poora TP4 (2R) | 16 | 2 | −10.00 | −298 |
| ¼ har TP + TP1 ke baad BE | 16 | 10 | −1.75 | −37 |
| TP2 + ulta signal par band | 18 | 6 | +1.65 | +99 |
| TP3 + ulta signal par band | 18 | 4 | +0.53 | +61 |
| ¼ har TP + BE + ulta signal | 18 | 7 | +0.60 | +62 |

**Matlab:** 3.5 din me lagbhag **barabar** (break-even ke paas). TP1 par jeet 13/19 dikhti hai, par jeet 0.5R vs haar 1R → 67% se zyada jeet chahiye. Sirf TP2 (1R) thoda plus. TP3/TP4 tak rukna nuksan. SL bahut door ($30–60) aur signal jaldi palat-te hain.

## USDJPY — 18 signal (FXCM M5, 1 Dec 13:20 → 8 Dec 06:45 IST, lagatar)
Screenshot **1:1 setting** par the → ikai u = |ENTRY − SL|, default me badla (SL 6u, TP 3u·k). Label farq sirf ±0.03 (Dukascopy se mel acchha). 11 Dec ke 2 signal abhi khule; 8 → 11 Dec ke beech ke screenshot nahi.
Data: Dukascopy USDJPY M1 bid/ask 20 Nov → 11 Dec (`data/dukascopy-fx/`, naya workflow `dukascopy-fx.yml` branch `data-dukascopy-fx`).

SL se pehle max: 9/18 trade **TP4 (2R)** tak gaye; 7 seedhe SL (max < 1R).

| Exit plan | Trade | Jeet | Net R |
|---|---|---|---|
| Poora TP1 (0.5R) | 18 | 15 | +4.50 |
| Poora TP2 (1R) | 18 | 10 | +2.00 |
| Poora TP3 (1.5R) | 18 | 9 | +4.51 |
| **Poora TP4 (2R)** | 18 | 9 | **+9.00** |
| ¼ har TP + BE | 18 | 15 | +4.25 |
| TP4 + ulta signal par band | 19 | 11 | +8.66 |

$ me (0.01 lot) chhota (+$17) kyunki USDJPY ka R sirf ~0.3 yen ≈ $1.9 / 0.01 lot; jokhim ke hisaab se lot (jaise $20 / trade) par +9R ≈ +$180.

## Gold vs USDJPY
| | Gold (19) | USDJPY (18) |
|---|---|---|
| TP4 tak pahunche | 2 | 9 |
| Poora TP1 | +0.5 R | +4.5 R |
| Poora TP2 | +2.0 R | +2.0 R |
| Poora TP4 | −10 R | +9 R |
Ek hi indicator, alag nateeja: USDJPY (1–8 Dec) achha, gold (8–11 Dec) barabar / TP4 par bura. Dono hafte alag the, aur 18–19 signal kam hain → abhi tay nahi ki kis symbol par lagatar kaam karta hai.

## Signal-niyam khoj (`rules.mjs`)
19 asli signal samay (±1 candle) se: EMA cross (10×11 jodi), close × EMA, EMA(hl2) × EMA, Supertrend (7×8), UT Bot (5×5).
Sabse achha **EMA15 × EMA55: 10/19** (11 faltu signal), EMA20×50 9/19, UT a4 c10 8/19 → **koi seedha niyam nahi mila**. Signal kuch aur (shayad band/cloud ka apna hisaab) se aata hai.

## Faisla
- 37 signal (2 symbol, ~1.5 hafta): USDJPY par achha (+9R TP4), gold par barabar (TP2 +2R, TP4 −10R). Abhi pakka faisla nahi — har symbol ke 60–100 signal chahiye.
- Exit: koi ek plan dono par best nahi; TP2 dono par plus (+2R), TP1 dono par plus (+0.5 / +4.5R).
- EA (clone) ke liye signal-niyam chahiye — abhi nahi mila. Aage: (1) aur purane signal (2–3 hafte), (2) band ki line ki value (agar Data Window me aaye).
