// CORE 3 SHIELD: Lab rules + EA defaults. Run: node tests/core3.test.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { ema, sma, rsi, bands, adx, walk, portfolio, legG } from '../research/core3/lib.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info != null ? '  -> ' + info : '')); if (!cond) fails++; };
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

// --- indicators (EA me same formula) ---
const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const e = ema(x, 3);
ok('EMA seed = SMA', near(e[2], 2) && isNaN(e[1]));
ok('EMA step', near(e[3], 0.5 * 4 + 0.5 * 2));
ok('SMA', near(sma(x, 4)[3], 2.5) && near(sma(x, 4)[9], 8.5));
const r = rsi([1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5, 6, 5, 6, 7, 6, 7], 14);
ok('RSI Wilder range', r[14] > 50 && r[14] < 100 && isNaN(r[13]), r[14].toFixed(2));
ok('RSI all up = 100', rsi([1, 2, 3, 4, 5], 3)[3] === 100);
const b = bands([1, 1, 1, 1, 2], 5, 2);
ok('Bands population SD', near(b.mid[4], 1.2) && near(b.up[4], 1.2 + 2 * 0.4));
const B = { h: [], l: [], c: [] }; for (let i = 0; i < 60; i++) { B.h.push(10 + i + 1); B.l.push(10 + i - 1); B.c.push(10 + i); }
const ax = adx(B, 14);
ok('ADX strong trend > 50', ax[59] > 50, ax[59].toFixed(1));

// --- trade path: same M1 bar me SL aur TP dono = SL ---
const m = { n: 3, t: [0, 60, 120], o: [100, 100, 100], h: [100, 103, 100], l: [100, 97, 100], c: [100, 100, 100], ao: [100.1, 100.1, 100.1], ah: [100.1, 103.1, 100.1], al: [100.1, 97.1, 100.1], ac: [100.1, 100.1, 100.1] };
const w = walk(m, 0, 1, 100.1, 98, 102, () => false, 0, 0);
ok('SL pehle (conservative)', w && w.why === 'SL' && near(w.xp, 98));
const w2 = walk(m, 0, -1, 100, 102, 98, () => false, 0, 0);
ok('SELL: ask se SL', w2 && w2.why === 'SL' && near(w2.xp, 102));

// --- portfolio: risk budget ke andar DD (har trade apne SL par band) ---
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const syms = ['A', 'B', 'C', 'D', 'E'];
const tr = []; let t = 1700000000;
for (let i = 0; i < 4000; i++) { t += 3600 * (1 + Math.floor(rnd() * 10)); const s = syms[Math.floor(rnd() * 5)]; tr.push({ sym: s, te: t, tx: t + 3600 * (1 + Math.floor(rnd() * 30)), R: rnd() < 0.42 ? 1.5 : -1 }); }
tr.sort((a, b) => a.te - b.te);
for (const cap of [1.5, 4, 6]) {
  const p = portfolio(tr, { capPct: cap });
  ok(`DD budget ${cap}% ke andar`, p.maxDDworst <= cap + 1e-9 && p.maxDD <= cap + 1e-9, `maxDD ${p.maxDD} worst ${p.maxDDworst} stops ${p.stops}`);
}
const p0 = portfolio(tr, { capPct: 4, maxOpen: 3 });
ok('max 3 khule, ek symbol ek trade', p0.trades > 0 && p0.skipped > 0);

// --- EA defaults = strategies/core3-shield.json ---
const eaFile = fs.readdirSync(path.join(root, 'ea')).filter(f => /^SAMU Core3 Shield v[\d.]+\.mq5$/.test(f)).sort().pop();
const ea = fs.readFileSync(path.join(root, 'ea', eaFile), 'utf8');
const st = JSON.parse(fs.readFileSync(path.join(root, 'strategies/core3-shield.json'), 'utf8'));
const inp = name => { const mm = ea.match(new RegExp('input\\s+[\\w ]+\\s' + name + '\\s*=\\s*([^;]+);')); return mm ? mm[1].trim().replace(/^"|"$/g, '') : undefined; };
const num = name => parseFloat(inp(name));
ok('EA file mila', !!eaFile, eaFile);
ok('EA source sirf ASCII', ![...ea].some(c => c.charCodeAt(0) > 127));
ok('SIGNAL ONLY default', inp('InpLiveTrading') === 'false');
ok('Leg G on/off', inp('InpLegG') === String(st.G.enabled));
ok('G range/buf/tp/trend', num('InpG_RangeMin') === st.G.rmin && num('InpG_RangeMax') === st.G.rmax && num('InpG_BufAtr') === st.G.bufA && num('InpG_TpR') === st.G.k && inp('InpG_Trend') === String(st.G.trend) && num('InpG_ExitHour') === st.G.exitH);
ok('Leg T on/off', inp('InpLegT') === String(st.T.enabled));
ok('T adx/sl/tp/hours', num('InpT_AdxMin') === st.T.adxMin && num('InpT_SlAtr') === st.T.slA && num('InpT_TpR') === st.T.tpR && num('InpT_MaxHours') === st.T.maxH);
ok('Leg M on/off', inp('InpLegM') === String(st.M.enabled));
ok('M dev/rsi/sl/exit', num('InpM_Dev') === st.M.dev && num('InpM_RsiLo') === st.M.rsiLo && num('InpM_SlAtr') === st.M.slA && num('InpM_ExitHour') === st.M.exitH);
ok('risk base / cap / buffer / min', num('InpBaseRiskPct') === st.risk.basePct && num('InpDDCapPct') === st.risk.ddCapPct && num('InpBufferPct') === st.risk.bufferPct && num('InpMinRiskPct') === st.risk.minPct);
ok('din / hafta / max open', num('InpDayLossPct') === st.risk.dayPct && num('InpWeekLossPct') === st.risk.weekPct && num('InpMaxOpen') === st.risk.maxOpen);
ok('hard guard <= cap', num('InpHardStopPct') <= num('InpDDCapPct') && num('InpHardStopPct') > num('InpDDCapPct') - num('InpBufferPct'));
ok('Friday rules in EA', /m >= 18 \* 60/.test(ea) && />= 20 \* 60/.test(ea));
ok('NFP rule in EA', /14 \* 60 \+ 30/.test(ea));
ok('time exits G/T/M', /C3G/.test(ea) && /C3T/.test(ea) && /C3M/.test(ea));
console.log(fails ? `\n${fails} FAIL` : '\nALL PASS');
process.exit(fails ? 1 : 0);
