# GOLD KILLER v1.13 vs "Shield" ideas — pehla asli Lab test (4 Dec 2026)

**Script:** `shield.mjs` (Lab v0.9.10) · **Data:** Exness XAUUSDm M1, 10 Aug → 19 Nov 2026 (100,000 bar, ~101 din) — `data/XAUUSDm_M1.csv.gz` (INVESTOR-ID `data/m1` ki copy) · balance $10,000 · walk-forward cut 9 Oct 2026 (pehle 60% / baaki 40%).
**Raw output:** `shield-result.txt` · Chalane ke liye: `node research/gold-killer/shield.mjs`

Idea Bank (EA-STORAGE `7-IDEA-BANK`) ke niyam: ⭐⭐⭐ = DD kam **aur** net kam nahi; ⭐⭐⭐⭐ = walk-forward bhi pass.

## Nateeja (poora 101 din)
| Variant | Net $ | Max DD $ (%) | Ulcer | Martin | Max level | SAFE EXIT |
|---|---|---|---|---|---|---|
| **v1.13 baseline** | 5,659 | 3,772 (34.2%) | 2.58 | 21.97 | 8 | 122 |
| B22a: L7+ gap 2×, lot ruke (deep L8 ON) | 5,266 | 3,567 (32.4%) | 2.30 | 22.85 | 8 | 121 |
| B22b: deep OFF, L7–10 gap 2×, L11+ gap 4× + lot ½ | 4,659 | 2,552 (23.7%) | 1.16 | 40.33 | 22 | 122 |
| v1.13 deep OFF (B22b ki tulna) | 7,071 | 3,397 (24.6%) | 0.47 | 149.53 | 19 | 121 |

Account khatam (blown) = 0 aur hard stop = 0, sab variant me.

## Walk-forward
| Variant | WF-1 net / DD (60%) | WF-2 net / DD (40%) |
|---|---|---|
| v1.13 baseline | 3,566 / 3,772 (34.2%) | 2,092 / 2,781 (27.7%) |
| B22a | 3,314 / 3,567 (32.4%) | 1,952 / 691 (6.5%) |
| B22b | 2,892 / 2,552 (23.7%) | 1,767 / 1,791 (17.8%) |
| v1.13 deep OFF | 3,745 / 1,388 (12.4%) | 3,326 / 3,397 (33.8%) |

## B24 MAE (v1.13 baseline, 308 basket)
- TP-wali (profit) basket 275: level P50 4, P95 8, max 8 · sabse bura floating P50 −$20, P05 −$391.
- Loss wali basket 33: level P50 3, P95 7, max 8 · floating P50 −$11, P05 −$162.
- Max level 8 isliye ki deep bounce L8 par grid rok deta hai — "TP-wali basket kabhi L9+ nahi gayi" ka matlab is setting me hi hai.

## Faisla (Idea Bank score)
- **B22a:** DD −5.4% ($3,772 → $3,567), net −6.9% ($5,659 → $5,266). WF-2 me DD bahut kam ($2,781 → $691) par net phir −6.7%. Niyam "net kam nahi" fail → **⭐⭐ hi rahega** (⭐⭐⭐ nahi).
- **B22b:** apni sahi tulna (deep OFF) se DD −25% par net −34%, aur max level 22 (sabse gehra) → **fail**.
- **B26 (Ulcer / Martin):** ab scorecard me chal raha hai (process).
- **Naya dekha (idea nahi, sirf note):** deep bounce OFF par poore 101 din me net +25% aur DD −10%, **par** max level 19 aur WF-2 me DD 33.8% (baseline 27.7%) — yaani 2nd half me bura. Ek hi 101-din path, M1 (tick nahi) → akela saboot nahi.

## Dhyan
- Sirf 1 path (M1 OHLC 'auto': bullish O→L→H→C, bearish O→H→L→C). GOLD KILLER M1 par path-sensitive hai (v0.9.4) — tick data par number badal sakte hain.
- News filter simulate nahi; spread CSV se.
- B22 ke number paper (Alpha Engine) se fixed — data se chune nahi.
