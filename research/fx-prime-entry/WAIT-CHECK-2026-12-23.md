# 🧠 sirf WAIT kyun? (23 Dec 2026)

Ankush: "कल रात से अब तक ... वेट ही बता रहा है" (v1.0.33/34, USOIL, AUTO).

## Raat ka data (Dukascopy M1, 22 Dec 18:00 UTC -> 23 Dec 05:30 UTC = 11:30 PM -> 11:00 AM IST, 689 minute)
`node research/fx-prime-entry/night-check.mjs USOIL 0.014` (app ka asli `src/brain.js` har minute)
- US OIL: sirf **5 minute** me Trend + Momentum + Smart Money teeno saath (sab SELL): 6:35, 7:43, 7:44, 7:55, 10:46 AM IST.
  Spread 0.014 maana to ye 5 SELL LIMIT bante (84.346, 84.158, 84.150, 84.077, 83.766). Dukascopy ka apna spread 0.05 -> paanchon "spread ज़्यादा" WAIT.
- Smart Money 689 me se 587 minute "—" (sabse bada rok). Trend / Momentum aksar saath, par usi minute Smart Money nahi.
- Gold (spread 0.16 maana): isi raat 9 trade minute.
- Pichhla hafta (16–22 Dec) US OIL @0.014: 65 trade (~11 / din, zyaadatar NY samay).
- App me spread / news / order flow ki jaanch sirf 3/3 ke baad hoti hai, isliye card par "3 में से 2" dikhta hai, spread ki baat nahi.

## Dheel ka test (btw.py, 2025 banaya / 2026 jaancha, Smart Money ka signal N minute tak maano)
| roop | 2025 net | 2026 net | trade / din (2026) |
|---|---|---|---|
| abhi (N=1) NY @0.014 | +12.4 | +51.0 | 0.9 |
| abhi (N=1) poora din @0.014 | +9.9 | +33.5 | 3.1 |
| N=5 NY @0.014 | +2.9 | +65.4 | 2.2 |
| N=5 poora din @0.014 | −34.8 | +74.8 | 7.5 |
| N=10 poora din @0.014 | −74.7 | +141.6 | 10.5 |
| koi bhi roop @0.03 | minus | minus | — |
Dheel se trade badhte hain par 2025 minus ho jaata hai, aur spread 0.03 par sab minus. Isliye niyam dheela karne ki salah nahi; asli sawaal broker ka spread hai.
