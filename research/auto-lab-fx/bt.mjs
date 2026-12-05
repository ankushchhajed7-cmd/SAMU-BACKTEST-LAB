// SAMU AUTO LAB FX — multi-strategy leaderboard backtest (video "Market Lab" idea, forex version)
// Data: INVESTOR-ID data/m1 (Exness M1, CSV spread). M1 -> M15 candles; signals on closed M15 bar,
// entry next M15 open (BUY = ask, SELL = bid), SL / TP checked on every M1 bar (same bar dono = SL,
// gap me minute ka open), niyam: engine.mjs (gold.mjs + EA bhi wahi).
// Leaderboard: strategy x symbol ko PEHLE hisse (IS) par chuno, phir DOOSRE hisse (OOS) par dekho
// (OOS data chunte waqt dekha hi nahi gaya = imaandaar number).
// Usage: node research/auto-lab-fx/bt.mjs [dataDir]   env: SPLIT=2026-10-20 RR=2.0 SLATR=1.5
import fs from 'fs'; import path from 'path';
import { STRATS, loadExness, toM15, indicators, runOne, stats } from './engine.mjs';

const DIR = process.argv[2] || '/home/claude/ankushchhajed7-cmd/investor-id/data/m1';
const SYMS = (process.env.SYMS || 'EURUSD,GBPUSD,USDJPY,AUDUSD,USDCAD,USDCHF,NZDUSD,XAUUSD').split(',');
const SPLIT = Date.parse((process.env.SPLIT || '2026-10-20') + 'T00:00:00Z') / 1000;
const SL_ATR = +(process.env.SLATR || 1.5), TP_ATR = +(process.env.TPATR || 2.0);
const MAX_HOLD_H = +(process.env.HOLD || 12);
const LOT = 0.01;
// Leaderboard pass rule (IS par): trades >= MIN_T, profit factor >= MIN_PF, net > 0
const MIN_T = +(process.env.MIN_T || 12), MIN_PF = +(process.env.MIN_PF || 1.2);

const all = [];
const board = [];
for (const sym of SYMS) {
  const { meta, m1 } = loadExness(DIR, sym);
  const B = toM15(m1);
  const I = indicators(B);
  for (const st of STRATS) {
    const tr = runOne(sym, meta, m1, B, I, st, { slAtr: SL_ATR, tpAtr: TP_ATR, holdH: MAX_HOLD_H, lot: LOT });
    all.push(...tr);
    const is = stats(tr.filter(x => x.t < SPLIT)), oos = stats(tr.filter(x => x.t >= SPLIT));
    const pass = is.n >= MIN_T && is.pf >= MIN_PF && is.net > 0;
    board.push({ sym, st, is, oos, pass });
  }
}

const sel = board.filter(b => b.pass);
const selKey = new Set(sel.map(b => b.sym + '|' + b.st));
const selOOS = all.filter(x => x.t >= SPLIT && selKey.has(x.sym + '|' + x.st));
const allOOS = all.filter(x => x.t >= SPLIT), allIS = all.filter(x => x.t < SPLIT);
const res = {
  data: { from: new Date(Math.min(...all.map(x => x.t)) * 1000).toISOString().slice(0, 10), split: new Date(SPLIT * 1000).toISOString().slice(0, 10), to: new Date(Math.max(...all.map(x => x.tOut)) * 1000).toISOString().slice(0, 10) },
  rules: { SL_ATR, TP_ATR, MAX_HOLD_H, LOT, MIN_T, MIN_PF },
  allIS: stats(allIS), allOOS: stats(allOOS),
  selected: sel.map(b => b.sym + ' ' + b.st), selectedIS: stats(all.filter(x => x.t < SPLIT && selKey.has(x.sym + '|' + x.st))), selectedOOS: stats(selOOS),
  first25: stats([...selOOS].sort((a, b) => a.t - b.t).slice(0, 25)),
  board,
};
// OOS hafte-wise (selected)
const wk = {};
for (const x of selOOS) { const d = new Date(x.t * 1000); const m = new Date(d); m.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); const k = m.toISOString().slice(0, 10); (wk[k] = wk[k] || []).push(x); }
res.weeksOOS = Object.entries(wk).sort().map(([k, v]) => ({ week: k, ...stats(v) }));
fs.writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), process.env.OUT || 'results.json'), JSON.stringify(res, null, 1));
console.log(JSON.stringify({ data: res.data, rules: res.rules, allIS: res.allIS, allOOS: res.allOOS, selected: res.selected, selectedIS: res.selectedIS, selectedOOS: res.selectedOOS, first25: res.first25, weeksOOS: res.weeksOOS }, null, 1));
for (const b of board) console.log(b.pass ? 'PASS' : '    ', b.sym.padEnd(7), b.st.padEnd(15), 'IS', JSON.stringify(b.is), 'OOS', JSON.stringify(b.oos));
