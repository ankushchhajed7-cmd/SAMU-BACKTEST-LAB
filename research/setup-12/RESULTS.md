# SETUP 12 — duniya ke 25 jaane-maane setup, SL + TP 1:2 (US OIL / GOLD / BTC)

**Ankush, 25 Dec 2026:** "SL TP ke saath ... perfect entry plan kare ... din me 1-2 trade ... 1:2 ratio ... duniya ke log jo use karte hain usi se achha banao" + BTC test ke idea bhi dekhna.

## Jawab (short)
1. **Din me 1-2 trade wale intraday setup (ORB, London/Asia breakout, PDH/PDL, sweep / turtle soup, EMA / VWAP pullback, FVG, Silver Bullet, BOS retest, BTC swing-stop) — spread ke baad kisi bhi instrument par pakka plus NAHI.** Zyadatar ka avgR −0.03 se −0.15 (1:2 me barabari ke liye ~34% jeet chahiye; ye 28–35% par atke).
2. **Jo tikte hain wo dheeme trend setup hain:** S22 (H4 MA50 cross + D1 SMA50 filter) aur S15 (H1 MACD cross + EMA200). Dono ko jodkar, gold + US OIL + BTC (S22) par **~0.9 trade/din (sab symbol milakar)**.
3. Isliye EA bana: **SAMU Trend Duo v1.00** (`ea/SAMU Trend Duo v1.00.mq5`) — sirf DEMO.

## Data aur niyam (sab setup ke liye ek jaise, pehle se tay, koi tuning nahi)
- US OIL: Dukascopy LIGHTCMDUSD M1 bid **1 Jan 2025 → 23 Dec 2026** (`../s6-recovery/data/`) + H1 bid **2014 → 22 Dec 2026** (`../ma-cross/data/`, sirf H1/H4/D1 wale setup). Spread **0.014** (Exness USOILm), stress 0.03. SELL swap −44.9 pts = −0.0449 bhaav har raat, Friday 3x.
- GOLD: Dukascopy XAUUSD M1 **2021 → 30 Jun 2026** (GRID 30 LOCK: 1 Jul 2026 ke baad ka gold data nahi khola). Spread **0.20**, stress 0.40, swap 0. Weekend ki nakli candle hata di.
- BTC: Binance BTCUSDT **5m 2021-01 → 2026-11** (naya workflow `setup12-btc-data.yml`, file `data/btc-m5-2021-01_2026-11.csv.gz`). Spread **$18**, stress $30, swap 0 maana.
- Entry: signal candle band hone ke baad agli candle ka open (BUY ask, SELL bid); FVG / BOS / Silver Bullet = limit, BTC swing = stop order.
- **SL = d, TP = 2d.** d = ATR guna ya structure (range ka doosra sira), clip 1–3 ATR. Ek candle me SL aur TP dono → SL maana.
- Ek waqt me ek trade, din me max 2, har setup ka time stop. R = (exit − entry) / d, spread + swap shaamil.
- **Random control:** wahi samay + wahi SL, disha sikka se (20 seed). "beat" = kitne seed se behtar.
- IS / OOS: US OIL M1 2025 / 2026 · US OIL H1 2014–2020 / 2021–2026 · GOLD 2021–23 / 2024–Jun 2026 · BTC 2021–23 / 2024–26.

## Saare 25 setup — avgR (har trade ka R) IS / OOS, main spread (✅ = dono hisse plus)
| # | Setup | US OIL 2025 / 2026 | US OIL 13 saal (2014–20 / 2021–26) | GOLD (2021–23 / 2024–26) | BTC (2021–23 / 2024–26) | trade/din (gold) |
|---|---|---|---|---|---|---|
| S01 | ORB NY 15 min (9:30 NY) | +0.06 / -0.02 | — | -0.05 / -0.01 | -0.11 / -0.02 | 0.81 |
| S02 | ORB NY 30 min (9:30 NY) | +0.06 / -0.06 | — | +0.01 / +0.01 ✅ | -0.04 / +0.03 | 0.74 |
| S03 | London ORB 30 min (8:00 London) | -0.11 / +0.07 | — | -0.04 / +0.00 | -0.23 / -0.04 | 0.81 |
| S04 | Asia range breakout (00–07 UTC) | +0.03 / +0.10 ✅ | — | -0.11 / -0.01 | -0.16 / -0.02 | 0.65 |
| S05 | Asia range sweep ulta (Judas) | -0.20 / -0.08 | — | -0.14 / -0.12 | -0.26 / -0.08 | 0.58 |
| S06 | PDH/PDL breakout M15 | -0.01 / -0.07 | — | -0.06 / +0.06 | -0.10 / -0.01 | 0.81 |
| S07 | PDH/PDL sweep ulta (turtle soup) | +0.04 / -0.24 | — | -0.07 / -0.04 | -0.08 / -0.04 | 0.8 |
| S08 | Donchian 20 H1 (turtle) | -0.18 / +0.08 | -0.07 / -0.04 | -0.02 / +0.01 | +0.00 / +0.05 ✅ | 0.69 |
| S09 | Donchian 55 H4 (turtle 2) | -0.26 / +0.03 | +0.03 / -0.17 | +0.03 / +0.21 ✅ | +0.01 / +0.04 ✅ | 0.13 |
| S10 | EMA20 pullback M15 + H1 trend | -0.17 / -0.06 | — | -0.05 / +0.03 | -0.18 / -0.09 | 1.32 |
| S11 | VWAP(TWAP) pullback M15 | -0.18 / -0.04 | — | -0.04 / -0.01 | -0.14 / -0.05 | 0.92 |
| S12 | Inside bar breakout H1 | -0.05 / +0.11 | -0.10 / -0.06 | -0.11 / +0.04 | -0.10 / -0.01 | 0.69 |
| S13 | NR7 din breakout | -0.17 / +0.16 | +0.04 / +0.04 ✅ | -0.12 / +0.14 | -0.04 / -0.01 | 0.17 |
| S14 | Bollinger squeeze breakout M15 | -0.24 / -0.03 | — | -0.14 / -0.12 | -0.27 / -0.18 | 0.28 |
| S15 | MACD cross + EMA200 H1 | -0.14 / -0.09 | +0.08 / +0.03 ✅ | +0.03 / +0.15 ✅ | +0.04 / -0.01 | 0.26 |
| S16 | Supertrend 10/3 flip H1 | -0.10 / +0.12 | -0.02 / +0.01 | -0.06 / -0.12 | -0.03 / -0.07 | 0.44 |
| S17 | RSI(2) pullback + EMA200 H1 | -0.17 / +0.09 | -0.01 / -0.06 | +0.01 / +0.03 ✅ | -0.04 / +0.01 | 0.73 |
| S18 | Engulfing at EMA50 H1 trend | -0.21 / -0.01 | -0.04 / -0.04 | +0.03 / +0.02 ✅ | -0.03 / +0.03 | 0.42 |
| S19 | ICT Silver Bullet FVG (10–11 NY) | -0.04 / -0.06 | — | -0.05 / -0.06 | -0.12 / -0.14 | 0.47 |
| S20 | FVG retrace M15 + H1 trend | -0.06 / +0.11 | — | -0.05 / +0.08 | -0.17 / -0.01 | 1.3 |
| S21 | BOS + retest M15 | -0.13 / +0.08 | — | -0.12 / -0.03 | -0.25 / -0.08 | 1.65 |
| S22 | MA plan: H4 MA50 cross + D1 filter | -0.29 / +0.46 | +0.03 / +0.13 ✅ | -0.08 / +0.43 | +0.22 / -0.05 | 0.07 |
| S23 | BTC EA idea: M30 swing stop + ADX20 | -0.01 / +0.03 | — | -0.05 / -0.02 | -0.11 / -0.04 | 1.37 |
| S24 | Keltner breakout H1 | -0.08 / -0.01 | +0.02 / -0.03 | -0.02 / +0.07 | +0.05 / +0.04 ✅ | 0.58 |
| S25 | Ichimoku cloud breakout H1 | +0.02 / -0.11 | -0.11 / -0.03 | +0.01 / +0.03 ✅ | -0.03 / +0.01 | 0.41 |

**Dhyaan:** 25 setup × 4 data = 85 jaanch me 13 cell dono hisse plus aaye; sirf shor se bhi ~10–20% cell aise aa jaate. Isliye ek data par plus kaafi nahi — **kai instrument + padosi SL par tikna** dekha (neeche).

## Pakki jaanch: chune hue trend setup (`robust.py` → `robust.json`)
SL padosi 0.67× / 1× / 1.33× (TP hamesha 2× SL), avgR:

| Setup | GOLD | US OIL 13 saal | BTC | US OIL M1 2 saal |
|---|---|---|---|---|
| **S22 H4 MA50 + D1** | −0.03 / **+0.14** / +0.11 | +0.08 / **+0.08** / +0.11 | +0.07 / **+0.07** / +0.01 | +0.09 / **+0.08** / +0.19 |
| **S15 MACD + EMA200 H1** | +0.05 / **+0.09** / +0.19 | −0.01 / **+0.05** / +0.08 | −0.08 / **+0.02** / −0.04 | −0.19 / −0.12 / +0.01 |
| S09 Donchian 55 H4 | +0.07 / +0.12 / +0.13 | −0.02 / −0.07 / −0.10 | +0.02 / +0.02 / +0.04 | −0.26 / −0.11 / −0.19 |
| S13 NR7 | −0.02 / +0.01 / +0.12 | +0.07 / +0.05 / +0.09 | −0.06 / −0.02 / 0.00 | +0.03 / 0.00 / 0.00 |
| S24 Keltner H1 | +0.01 / +0.02 / +0.04 | +0.01 / 0.00 / +0.01 | +0.01 / +0.05 / +0.06 | −0.04 / −0.05 / −0.09 |

- **S22** chaaron data par plus, padosi SL par bhi (ek ko chhod kar). US OIL 13 saal: 13 me 8 saal plus. Broker jaisa D1 (00:00 UTC) par bhi: GOLD +0.154, US OIL 13 saal +0.101, US OIL 2 saal +0.067. Ye Ankush ka purana MA plan (research/ma-cross) hi hai, yahan fixed 1:2 ke saath.
- **S15** GOLD par 6 me 5 saal plus, US OIL 13 saal me 13 me 9 saal plus, par 2025–26 US OIL par minus; BTC par ~0 → EA me BTC par default band.

## Jod: "Trend Duo" (`combo.py` → `combo.json`), 2021 → Jun 2026, har trade 1R

| Jod | trade | trade/din | jeet % | avg R | kul R | max DD (R) | saal (R) |
|---|---|---|---|---|---|---|---|
| **GOLD + US OIL (A + B) + BTC (A)** = EA default | 1,322 | **0.92** | 38.0 | **+0.085** | **+112.0** | **28.9** | 2021 −4.1 · 2022 +20.8 · 2023 +43.0 · 2024 +26.2 · 2025 −6.5 · 2026 +32.6 |
| GOLD + US OIL (A + B) | 1,136 | 0.79 | 37.3 | +0.077 | +87.3 | 34.2 | 2021 −15.6 · 2022 +24.1 · 2023 +31.4 · 2024 +19.3 · 2025 −3.4 · 2026 +31.6 |
| Sirf S22, teeno | 467 | 0.33 | 40.9 | +0.123 | +57.6 | 10.4 | 2021 +14.1 · 2022 +10.9 · 2023 +8.7 · 2024 +11.5 · 2025 −1.2 · 2026 +13.6 |
| US OIL A + B, 2014 → 2026 | 1,283 | 0.38 | 37.5 | +0.060 | +76.3 | 32.8 | 13 me 10 saal plus |

Stress spread (oil 0.03 / gold 0.40 / BTC $30): EA default +89.6 R, DD 36.1 R. Sabse lambi haar ki daud: 12 trade.

**$ me (misaal):** $1,000 khata, risk 0.5% = $5 / trade → 5.5 saal me ~+$560, sabse bada girav ~$145 (~15%), 12 haar lagatar = −$60. Saal me ~8–10%, kuch saal minus. **Ye "paisa chhapne wali machine" nahi** — chhota, dheema fayda, aur 25 me se chuna hai, isliye asli nateeja kuch kam ho sakta hai.

## Seema
- M1 candle (BTC 5m, oil 13 saal H1) par: ek candle me SL + TP = SL maana (bura maan kar). Asli tick se thoda alag.
- Volume nahi: VWAP = TWAP andaaz. News filter nahi. BTC Binance ka (Exness BTCUSDm ka spread / swap alag ho sakta).
- Session wale setup (ORB, London, Silver Bullet) time par chalte hain; FX PRIME me time filter nahi lagana — EA me bhi koi time filter nahi.

## Chalana
- `python3 research/setup-12/bt.py --selftest` (8 PASS) · `python3 research/setup-12/bt.py [--inst OIL,GOLD,BTC,OILH1]` → `results-<INST>.json`
- `python3 research/setup-12/robust.py` → `robust.json` · `python3 research/setup-12/combo.py` → `combo.json` · `python3 research/setup-12/table.py` (table)
- BTC data dobara: branch `feature-setup12-*` par `btc-run.json` badal kar push.

## EA: SAMU Trend Duo v1.00
- Module A = S22, Module B = S15, Lab ke same niyam (SMA, EMA pehli value se seed, ATR Wilder 14, entry = band candle ke baad market, SL/TP fill ke asli bhaav se).
- Ek symbol par har module ka ek trade, din me max 2, max khule 6, time stop A 10 din / B 72 ghante.
- Risk % balance (default 0.5%) ya fixed $; DD guard 20% (nayi entry band); InpDemoOnly = real account par order nahi.
- Full-screen Gold Luxe dashboard: TREND / BASKET / TODAY / CYCLE, IST + server time, banner, 3 progress bar, info line, trade table, PAUSE / CLOSE ALL / RESET GUARD. Popup nahi.
