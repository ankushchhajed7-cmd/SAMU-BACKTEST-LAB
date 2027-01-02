// Lab test 25 (Idea Bank 2 Jan 2027 17:13): B206 CPCV (Combinatorial Purged Cross-Validation, Lopez de Prado) — B165 D1 ke 9 cell ka
// CHUNAAV har OOS raaste par v1.13 se aage hai ya nahi. KOI NAYA TRADING NIYAM NAHI (sirf test ki imaandari).
// Niyam TEST SE PEHLE tay (IDEAS B206, 31 Dec 23:13 + PLAN-STATUS 1 Jan 17:13; is script ke chalne se pehle alag commit):
//  Data: Dukascopy 2021 → 4 Dec 2026, har saal $10k alag sim (yahi Lab ka 6-saal tareeka) — apna spread aur $0.26.
//  Groups N = 6 (saal 2021..2026), k = 2 → C(6,2) = 15 split, har split me 2 saal TEST, 4 saal TRAIN; phi = 15·2/6 = 5 poore OOS raaste.
//  Purge / embargo: har saal alag sim (balance reset, koi basket saal paar nahi karti) → train / test ke beech label-overlap shoonya;
//    isliye alag purge / embargo ki zaroorat nahi (IDEAS ka "embargo 10 din" yahan apne aap poora). Dhyan: bazaar-haalat ka jod saal paar reh sakta.
//  Umeedwar = B165 D1 ke 9 cell (dmax {12,15,18}% × cut {0.6,0.7,0.8}, eps 1.5%, mode 'now') — test 20 / 22 wala grid, koi naya cell nahi.
//  TRAIN par chunaav (pehle se tay, ek hi): score = (4 train saal ka kul net) − (4 train saal me sabse bura saal-DD); barabar → beech wala (dm15 c0.7) pehle, phir grid kram.
//  TEST: chuna cell un 2 saal par; har saal us split ka nateeja. Raasta p (0..4): har saal g ke liye, g wale 5 split (lexicographic) me p-vaan split.
//  CPCV raasta PASS = raaste ka 6-saal kul net >= v1.13 ka 6-saal net AUR raaste ka sabse bura saal-DD < v1.13 ka sabse bura saal-DD.
//  Intrabar raaste (B202): auto, ohlc, olhc, mc, adv + bb 3 seed (2101..2103). Har intrabar raaste par v1.13 aur 9 cell usi raaste par.
//  Intrabar raasta "WF-pakka" = CPCV 5 me >= 4 PASS, apna AUR $0.26 DONO. bb = 3 me >= 2 seed WF-pakka.
//  FAISLA: 6 intrabar raaste (auto/ohlc/olhc/mc/adv/bb) me >= 4 WF-pakka → B165 "CPCV WF-pakka" (README ⭐⭐⭐⭐ ka WF hissa);
//    warna ⭐⭐⭐ par "WF-naazuk" jhanda. (⭐⭐⭐⭐ ki baaki shart — Exness pathaar 3 / 9, PBO $0.26 0.734 — pehle se FAIL, isliye score nahi badhega.)
//  Jaankari line (faisla nahi): FIXED D1 (dm15 c0.7, koi chunaav nahi) aur "random chunaav" (har saal 9 cell ka ausat) — chunaav se fayda hai ya nahi.
// Usage: node b206.mjs run own|026 > part.jsonl   ;   node b206.mjs sum part1.jsonl part2.jsonl
import { runShield, fmt, loadDk } from './shield.mjs';
import fs from 'node:fs';

const CELLS = []; for (const dmax of [0.12, 0.15, 0.18]) for (const cut of [0.6, 0.7, 0.8]) CELLS.push([`dm${Math.round(dmax * 100)} c${cut}`, { dm: { dmax, eps: 0.015, cut, mode: 'now', waitD: 7 } }]);
const CENTER = 'dm15 c0.7';
const ORDER = [CENTER, ...CELLS.map(c => c[0]).filter(n => n !== CENTER)];
const PATHS = [['auto'], ['ohlc'], ['olhc'], ['mc'], ['adv'], ['bb', 2101], ['bb', 2102], ['bb', 2103]];
const YEARS = [2021, 2022, 2023, 2024, 2025, 2026];
const tag = (p, s) => s ? `${p}#${s}` : p;
const out = o => process.stdout.write(JSON.stringify(o) + '\n');

const mode = process.argv[2];
if (mode === 'run') {
  const part = process.argv[3];
  for (const y of YEARS) {
    const K0 = loadDk([y]), K = part === '026' ? { ...K0, s: K0.s.map(() => 0.26) } : K0;
    for (const [p, s] of PATHS) for (const [v, cfg] of [['v1.13', {}], ...CELLS]) {
      const f = fmt(runShield(K, { ...cfg, path: p, seed: s }));
      out({ set: part, y, path: tag(p, s), v, net: f.net, dd: f.maxDD, hard: f.hard, blown: f.blown });
    }
  }
} else if (mode === 'sum') {
  const L = process.argv.slice(3).flatMap(f => fs.readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x)));
  const D = {}; for (const x of L) ((D[x.set + '|' + x.path] ??= {})[x.v] ??= {})[x.y] = x;
  const splits = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) splits.push([i, j]);
  const verdict = {};
  for (const [key, T] of Object.entries(D)) {
    const [sp, path] = key.split('|'), V = T['v1.13'];
    const vNet = YEARS.reduce((a, y) => a + V[y].net, 0), vDD = Math.max(...YEARS.map(y => V[y].dd)), vHard = YEARS.reduce((a, y) => a + V[y].hard, 0);
    // chunaav har split par
    const chosen = splits.map(([i, j]) => { const tr = YEARS.filter((_, g) => g !== i && g !== j); let best = null, bs = -Infinity;
      for (const n of ORDER) { const C = T[n]; const sc = tr.reduce((a, y) => a + C[y].net, 0) - Math.max(...tr.map(y => C[y].dd)); if (sc > bs + 1e-9) { bs = sc; best = n; } }
      return best; });
    // raaste
    const paths = [0, 1, 2, 3, 4].map(p => { const per = {}; YEARS.forEach((y, g) => { const idx = splits.map((s, k) => [s, k]).filter(([s]) => s.includes(g))[p][1]; per[y] = { cell: chosen[idx], ...T[chosen[idx]][y] }; });
      const net = YEARS.reduce((a, y) => a + per[y].net, 0), dd = Math.max(...YEARS.map(y => per[y].dd)), hard = YEARS.reduce((a, y) => a + per[y].hard, 0);
      return { net, dd, hard, pass: net >= vNet && dd < vDD, cells: YEARS.map(y => per[y].cell.replace(/^dm/, '').replace(' c', '/')).join(' ') }; });
    const C0 = T[CENTER], fNet = YEARS.reduce((a, y) => a + C0[y].net, 0), fDD = Math.max(...YEARS.map(y => C0[y].dd));
    const rNet = Math.round(YEARS.reduce((a, y) => a + CELLS.reduce((b, [n]) => b + T[n][y].net, 0) / 9, 0)), rDD = Math.round(Math.max(...YEARS.map(y => CELLS.reduce((b, [n]) => b + T[n][y].dd, 0) / 9)));
    const np = paths.filter(x => x.pass).length;
    console.log(`\n${sp.padEnd(4)} ${path.padEnd(8)} v1.13 net ${vNet} / saal-DD ${vDD} / hard ${vHard} | FIXED D1 ${fNet} / ${fDD} | random-chunaav ${rNet} / ${rDD} | CPCV PASS ${np} / 5`);
    paths.forEach((x, p) => console.log(`   raasta ${p + 1}: net ${x.net} / saal-DD ${x.dd} / hard ${x.hard} ${x.pass ? 'PASS' : 'fail'}  [${x.cells}]`));
    console.log('   split chunaav:', splits.map(([i, j], k) => `${YEARS[i] % 100}${YEARS[j] % 100}:${chosen[k].replace(/^dm/, '').replace(' c', '/')}`).join(' '));
    (verdict[path] ??= {})[sp] = { np, ok: np >= 4, paths, vNet, vDD, fNet, fDD, rNet, rDD };
  }
  console.log('\n=== FAISLA (pehle se tay): intrabar raasta WF-pakka = CPCV >= 4 / 5 apna AUR $0.26 ===');
  let fixedOK = 0, bbOK = 0, bbN = 0;
  for (const [p, o] of Object.entries(verdict)) { const ok = o.own?.ok && o['026']?.ok;
    console.log(p.padEnd(8), 'apna', `${o.own?.np}/5`, '| $0.26', `${o['026']?.np}/5`, '=>', ok ? 'WF-pakka' : 'WF-naazuk');
    if (p.startsWith('bb#')) { bbN++; if (ok) bbOK++; } else if (ok) fixedOK++; }
  const total = fixedOK + (bbOK >= 2 ? 1 : 0);
  console.log(`\nFixed raaste WF-pakka ${fixedOK} / 5, bb ${bbOK} / ${bbN} (>= 2 chahiye) => kul ${total} / 6 → ${total >= 4 ? 'B165 CPCV WF-PAKKA' : 'B165 CPCV WF-NAAZUK'}`);
} else console.log('usage: node b206.mjs run own|026  /  node b206.mjs sum files...');
