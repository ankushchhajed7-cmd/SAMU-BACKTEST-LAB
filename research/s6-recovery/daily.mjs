// S6 recovery — US OIL roz ka data + roz ki tracking (Ankush 18 Dec 2026: "डेली ट्रैकिंग रखना").
// Workflow "S6 OIL daily" (roz 02:30 UTC = 8:00 IST) Dukascopy LIGHTCMDUSD M1 bid + ask laata hai, phir ye script:
//   1. har UTC din ki alag file: research/s6-recovery/data/daily/<YYYY-MM-DD>-bid.csv.gz (+ -ask.csv.gz)
//      (header timestamp,open,high,low,close; timestamp = ms UTC; original lines jaisi thi waisi)
//   2. har poore IST din (pichhle ~6 din) ka "100% मज़बूत पल" report: research/s6-recovery/out/daily/<IST din>/REPORT.md + result.json
//   3. data/daily/index.json (kaunsa din, kitne bar, poora ya adhoora) + research/s6-recovery/DAILY.md (roz ki tracking table)
// Bina repo access ke padhna: public raw URL, DAILY.md me likha hai.
// Chalao: node research/s6-recovery/daily.mjs --bid dl/oil-bid.csv --ask dl/oil-ask.csv --from 2026-12-09 --to 2026-12-19 [--today]
//         node research/s6-recovery/daily.mjs --selftest
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
import {readCsv, report} from './strong.mjs';

const A = Object.fromEntries(process.argv.slice(2).reduce((acc, x, i, arr) => { if(x.startsWith('--')) acc.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return acc }, []));
const M = 60e3, DAY = 864e5, IST = 330 * M;
const ROOT = A.root || 'research/s6-recovery';
const RAW = 'https://raw.githubusercontent.com/ankushchhajed7-cmd/samu-backtest-lab/main/';
const WARM_DAYS = 3;          // EMA50 (1h) garam ho, isliye report sirf from + 3 din ke baad ke IST din
const MIN_BARS = 60;          // IST din me itne chalte (h != l) bar se kam = bazaar band, report nahi (Dukascopy band samay me flat bar bharta hai)

const utcDay = t => new Date(t).toISOString().slice(0, 10);
const istDay = t => new Date(t + IST).toISOString().slice(0, 10);
const istHM = t => new Date(t + IST).toISOString().slice(11, 16);

/* CSV ke original lines ko UTC din ke hisaab se baanto: {day: [lines]} */
export function splitByUtcDay(txt){
  const out = {};
  for(const ln of txt.split(/\r?\n/)){
    const p = ln.split(','); if(p.length < 5 || isNaN(+p[0]) || p[0] === '') continue;
    (out[utcDay(+p[0])] ||= []).push(ln);
  }
  for(const d in out) out[d].sort((a, b) => +a.split(',')[0] - +b.split(',')[0]);
  return out;
}
const gz = s => zlib.gzipSync(Buffer.from(s), {level: 9});   // Node gzip header me mtime 0 -> same data = same bytes = koi faltu commit nahi
const readTxt = f => { let b = fs.readFileSync(f); if(f.endsWith('.gz')) b = zlib.gunzipSync(b); return b.toString('utf8') };

export function istDaysToReport(bidB, from, lastT, withToday){
  const start = Date.parse(from + 'T00:00:00Z') + WARM_DAYS * DAY;
  const todayIst = istDay(lastT);
  const cnt = {};
  for(const b of bidB) if(b.t >= start - IST && b.h !== b.l) cnt[istDay(b.t)] = (cnt[istDay(b.t)] || 0) + 1;
  return Object.keys(cnt).sort().filter(d => cnt[d] >= MIN_BARS && Date.parse(d + 'T00:00:00Z') >= start && (withToday || d < todayIst));
}

function tracking(outRoot){
  const dir = path.join(outRoot, 'out', 'daily');
  const days = fs.existsSync(dir) ? fs.readdirSync(dir).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && fs.existsSync(path.join(dir, d, 'result.json'))).sort() : [];
  const L = ['# S6 recovery — US OIL roz ki tracking ("100% मज़बूत पल", paper)', '',
    'Apne aap bharti hai: workflow **S6 OIL daily** roz 02:30 UTC (8:00 IST) pichhle din ka Dukascopy LIGHTCMDUSD M1 laakar ye table dobara banata hai. Koi trade nahi, sirf paper.', '',
    'Niyam (strong.mjs): 1h close>EMA20>EMA50 · 15m/5m close EMA20 ke upar · 3 hari 5m · RSI14 60–75 = BUY (SELL ulta). 0.01 lot = 10 bbl (USOILm, $0.10 chaal = $1), TP +$0.50, SL −$3, max 3 ghante, ek waqt ek trade. $ = asli Dukascopy spread ke saath.', '',
    '| Din (IST) | Signal | Trade | TP | SL | 3h band | $ | BUY / SELL | Ulti disha $ | Kul $ |', '|---|---|---|---|---|---|---|---|---|---|'];
  let tot = 0;
  for(const d of days){
    const j = JSON.parse(fs.readFileSync(path.join(dir, d, 'result.json'), 'utf8'));
    const r = j[d] && j[d]['1000-real']; if(!r) continue;
    const part = fs.readFileSync(path.join(dir, d, 'REPORT.md'), 'utf8').startsWith('⚠') ? ' ⚠ adhoora' : '';
    tot += r.all.usd;
    L.push(`| [${d}](out/daily/${d}/REPORT.md)${part} | ${r.signals} | ${r.all.n} | ${r.all.win} | ${r.all.sl} | ${r.all.time} | ${r.all.usd} | ${r.buy.n} / ${r.sell.n} | ${r.opp.usd} | ${tot.toFixed(2)} |`);
  }
  L.push('', '## Bina repo access ke padhna (routine / koi bhi session)', '',
    'Repo public hai, isliye login nahi chahiye:', '',
    '```bash',
    `curl -s ${RAW}research/s6-recovery/data/daily/index.json      # kaunse din, kitne bar, poora ya adhoora`,
    `curl -s ${RAW}research/s6-recovery/DAILY.md                    # ye table`,
    `curl -s ${RAW}research/s6-recovery/out/daily/2026-12-17/REPORT.md   # ek IST din ka report (+ result.json)`,
    `curl -s ${RAW}research/s6-recovery/data/daily/2026-12-17-bid.csv.gz | gunzip | head   # ek UTC din ka M1 bid (+ -ask)`,
    '# ya poora repo: git clone --depth 1 https://github.com/ankushchhajed7-cmd/samu-backtest-lab',
    '```', '',
    'Data files UTC din ke hisaab se hain (IST din = pichhle UTC din 18:30 se is UTC din 18:30 tak). Reports IST din ke hisaab se.', '');
  fs.writeFileSync(path.join(outRoot, 'DAILY.md'), L.join('\n'));
  return days.length;
}

function main(){
  const dataDir = path.join(ROOT, 'data', 'daily'), outRoot = ROOT;
  fs.mkdirSync(dataDir, {recursive: true});
  const bidTxt = readTxt(A.bid), askTxt = A.ask && fs.existsSync(A.ask) ? readTxt(A.ask) : '';
  const head = bidTxt.split(/\r?\n/)[0].startsWith('timestamp') ? bidTxt.split(/\r?\n/)[0] : 'timestamp,open,high,low,close';
  const bidD = splitByUtcDay(bidTxt), askD = askTxt ? splitByUtcDay(askTxt) : {};
  const idxF = path.join(dataDir, 'index.json');
  const idx = fs.existsSync(idxF) ? JSON.parse(fs.readFileSync(idxF, 'utf8')) : {days: {}};
  const bidB = readCsv(A.bid), askB = askTxt ? readCsv(A.ask) : bidB;
  if(!bidB.length){ console.log('koi bar nahi mila — kuch nahi likha'); return }
  const lastT = bidB[bidB.length - 1].t, todayUtc = utcDay(lastT);
  for(const d of Object.keys(bidD).sort()){
    fs.writeFileSync(path.join(dataDir, `${d}-bid.csv.gz`), gz([head, ...bidD[d]].join('\n') + '\n'));
    if(askD[d]) fs.writeFileSync(path.join(dataDir, `${d}-ask.csv.gz`), gz([head, ...askD[d]].join('\n') + '\n'));
    const ts = bidD[d].map(l => +l.split(',')[0]), moving = bidD[d].filter(l => { const p = l.split(','); return p[2] !== p[3] }).length;
    idx.days[d] = {bars: ts.length, movingBars: moving, askBars: askD[d] ? askD[d].length : 0, first: new Date(ts[0]).toISOString(), last: new Date(ts[ts.length - 1]).toISOString(), complete: d < todayUtc,
      bid: `research/s6-recovery/data/daily/${d}-bid.csv.gz`, ask: askD[d] ? `research/s6-recovery/data/daily/${d}-ask.csv.gz` : null};
  }
  const days = istDaysToReport(bidB, A.from, lastT, !!A.today);
  const todayIst = istDay(lastT);
  for(const d of days){
    const od = path.join(outRoot, 'out', 'daily', d);
    report(bidB, askB, [d], od);
    if(d === todayIst){ const f = path.join(od, 'REPORT.md'); fs.writeFileSync(f, `⚠ adhoora din — data ${istHM(lastT)} IST tak. Agle din 8:00 IST ka run poora din dobara likhega.\n\n` + fs.readFileSync(f, 'utf8')) }
  }
  const sorted = Object.keys(idx.days).sort();
  idx.days = Object.fromEntries(sorted.map(d => [d, idx.days[d]]));
  Object.assign(idx, {symbol: 'LIGHTCMDUSD (Dukascopy US OIL / WTI CFD), M1, timestamp ms UTC', broker: 'USOILm: 0.01 lot = 10 bbl, $0.10 chaal = $1',
    rawBase: RAW, updatedUtc: new Date().toISOString().slice(0, 16) + 'Z', lastBarUtc: new Date(lastT).toISOString(),
    reports: fs.readdirSync(path.join(outRoot, 'out', 'daily')).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().map(d => `research/s6-recovery/out/daily/${d}/REPORT.md`)});
  // updatedUtc har run badalta hai; data na badle to commit faltu na ho isliye workflow sirf data/out badle tab commit karta hai
  fs.writeFileSync(idxF, JSON.stringify(idx, null, 1) + '\n');
  const n = tracking(outRoot);
  console.log(`UTC din files: ${Object.keys(bidD).length} · IST reports: ${days.join(', ') || 'koi nahi'} · tracking din: ${n} · aakhri bar ${new Date(lastT).toISOString()}`);
}

function selftest(){
  const t0 = Date.parse('2026-12-14T00:00:00Z'); const lines = ['timestamp,open,high,low,close'];
  for(let i = 0; i < 5 * 1440; i += 1) lines.push(`${t0 + i * M},60,60.1,59.9,60.05`);
  const sp = splitByUtcDay(lines.join('\n'));
  const ok1 = Object.keys(sp).length === 5 && sp['2026-12-14'].length === 1440 && !('timestamp' in sp);
  const bars = lines.slice(1).map(l => { const p = l.split(','); return {t: +p[0], h: +p[2], l: +p[3]} });
  const last = bars[bars.length - 1].t;          // 18 Dec 23:59 UTC = 19 Dec 05:29 IST
  const d1 = istDaysToReport(bars, '2026-12-14', last, false), d2 = istDaysToReport(bars, '2026-12-14', last, true);
  const ok2 = JSON.stringify(d1) === JSON.stringify(['2026-12-17', '2026-12-18']) && JSON.stringify(d2) === JSON.stringify(['2026-12-17', '2026-12-18', '2026-12-19']);  // --today = adhoora aaj ka IST din bhi
  const ok3 = istDay(Date.parse('2026-12-17T18:30:00Z')) === '2026-12-18' && istDay(Date.parse('2026-12-17T18:29:00Z')) === '2026-12-17';
  const g1 = gz('abc'), g2 = gz('abc'); const ok4 = g1.equals(g2);
  console.log(`daily selftest: split ${ok1 ? 'OK' : 'FAIL'} · IST din ${ok2 ? 'OK' : 'FAIL ' + d1 + ' / ' + d2} · IST seema ${ok3 ? 'OK' : 'FAIL'} · gzip same ${ok4 ? 'OK' : 'FAIL'}`);
  if(!(ok1 && ok2 && ok3 && ok4)) process.exit(1);
}

if(A.selftest) selftest(); else if(A.bid) main(); else console.log('--bid FILE --from YYYY-MM-DD [--ask FILE] [--today] ya --selftest');
