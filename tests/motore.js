// Collaudo del motore su molte combinazioni di parametri, in processi paralleli.
// Uso: node tests/motore.js [filtro sul nome del caso] [v = mostra tutto]
const { load } = require('../scripts/sorgenti.js'), { spawn } = require('child_process'), os = require('os');
if (!process.env.SHARD) {
  const n = Math.max(1, Math.min(8, os.cpus().length - 2)); let out = '', left = n, bad = 0, tot = 0, want = 0;
  for (let i = 0; i < n; i++) {
    const p = spawn(process.execPath, [__filename, ...process.argv.slice(2)], { env: { ...process.env, SHARD: i + '/' + n } });
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
    p.on('close', c => {
      if (c) bad++; if (--left) return; out = out.replace(/^#(\d+)\n/gm, (_, k) => { tot += +k; return ''; }).replace(/^@(\d+)\n/gm, (_, k) => { want = +k; return ''; });
      if (tot < want) { bad++; out += `KO provati ${tot} casi su ${want}\n`; } process.stdout.write(out); console.log(`${tot} combinazioni: ` + (bad ? 'COLLAUDO NON SUPERATO' : 'collaudo superato')); process.exit(bad ? 1 : 0);
    });
  }
  return;
}
const { Geo, Kit, Modelli, Scatole, Griglia, Fette, Fogli, Testo, Libreria, Tracciato, Quadro, Mandala } = load(), cases = [];
const add = (model, o = {}, want = {}) => cases.push({ model, o, want, name: model + ' ' + JSON.stringify(o) });

/* ---- T-Rex ---- */
const T = o => add('trex', o); T();
for (const length of [220, 280, 320, 500, 650, 800, 1000]) for (const th of [2, 3, 4]) if (length / th >= 73) T({ length, T: th, sheetW: 1400, sheetH: 900 });
const poses = Modelli.get('trex').poses; for (const k in poses) for (const length of [300, 450]) for (const jaw of [4, 18, 40]) T({ ...poses[k], length, jaw });
for (const ribs of [4, 6, 12, 14]) for (const tailRibs of [2, 12]) T({ ribs, tailRibs });
for (const tail of [75, 130]) for (const tailCurve of [-8, 30]) T({ tail, tailCurve });
for (const pitch of [-8, 24]) for (const neck of [-20, 35]) for (const stride of [0, 100]) for (const crouch of [0, 60]) T({ pitch, neck, stride, crouch });
T({ base: 'auto' }); T({ base: 'auto', length: 600, T: 4, sheetW: 900 }); T({ kerf: .4, gap: .2 }); T({ gap: 0, kerf: 0 }); T({ wall: 3 }); T({ wall: 1, T: 1.5, length: 240 }); T({ details: false, plaque: false, numbers: false }); T({ text: 'SUE & STAN, 1990!' });
T({ length: 500, T: 5 }); T({ length: 700, T: 6, sheetW: 1000, sheetH: 600 });
/* ---- Auto ---- */
const A = o => add('auto', o); A();
for (const length of [160, 200, 300, 400, 600]) for (const th of [2, 3, 4]) if (length / th >= 66) { const k = length / 240; A({ length, width: Math.round(104 * k), height: Math.round(63 * k), wheelbase: Math.round(138 * k), wheel: Math.round(40 * k), T: th, sheetW: 1400, sheetH: 900 }); }
for (const long of [4, 5, 6, 8, 9]) for (const cross of [6, 9, 14, 18]) A({ long, cross });
for (const width of [82, 125, 144]) for (const height of [53, 75, 100]) A({ width, height, wheel: Math.round(height * .62) });
for (const wheelbase of [120, 130, 158]) for (const wheel of [32, 46]) A({ wheelbase, wheel });
for (const discs of [1, 3]) for (const spokes of [4, 12]) A({ discs, spokes }); A({ wing: false }); A({ base: 'yes' }); A({ base: 'yes', text: 'COUPÉ 12', discs: 1 }); A({ kerf: .4, gap: .2 }); A({ gap: 0, kerf: 0 }); A({ wall: 3 }); A({ T: 1.5, wall: 1 }); A({ details: false, numbers: false });
/* ---- Triceratopo, stegosauro, utilitaria ---- */
for (const id of ['triceratopo', 'stegosauro']) {
  const D = o => add(id, o); D();
  const poses = Modelli.get(id).poses; for (const k in poses) for (const length of [260, 450, 800]) D({ ...poses[k], length, sheetW: 1400, sheetH: 900 });
  for (const length of [300, 1000]) for (const th of [2, 3, 4, 6]) if (length / th >= 85) D({ length, T: th, sheetW: 1400, sheetH: 900 });
  for (const ribs of [3, 12]) for (const tailRibs of [2, 12]) D({ ribs, tailRibs });
  for (const tail of [75, 125]) for (const tailCurve of [-8, 35]) D({ tail, tailCurve });
  for (const neck of [-35, 20]) for (const stride of [0, 100]) for (const crouch of [0, 50]) D({ neck, stride, crouch });
  D({ frill: 70, plates: 60 }); D({ frill: 130, plates: 140 }); D({ base: 'yes', text: 'MUSEO 2026' }); D({ kerf: .4, gap: .2 }); D({ gap: 0, kerf: 0 }); D({ wall: 3 }); D({ wall: 1, T: 1.5, length: 260 }); D({ details: false, numbers: false });
}
const U = o => add('utilitaria', o); U();
for (const length of [160, 240, 400, 600]) for (const th of [2, 3, 4]) if (length / th >= 66) { const k = length / 240; U({ length, width: Math.round(104 * k), height: Math.round(103 * k), wheelbase: Math.round(153 * k), wheel: Math.round(39 * k), T: th, sheetW: 1400, sheetH: 900 }); }
for (const long of [4, 6, 9]) for (const cross of [6, 10, 18]) U({ long, cross });
const PN = o => add('pannelli', o); PN();
for (const length of [160, 240, 400, 600]) for (const th of [2, 3, 4, 6]) if (length / th >= 60) { const k = length / 240; PN({ length, width: Math.round(112 * k), height: Math.round(103 * k), wheelbase: Math.round(153 * k), wheel: Math.round(40 * k), T: th, sheetW: 1400, sheetH: 900 }); }
for (const finger of [4, 8, 20, 30]) PN({ finger }); for (const discs of [1, 3]) PN({ discs }); PN({ width: 87, height: 82 }); PN({ width: 148, height: 124, wheel: 66, wheelbase: 172 }); PN({ base: 'yes' }); PN({ kerf: .4, gap: .2 }); PN({ wall: 3 }); PN({ T: 1.5, wall: 1 }); PN({ details: false });
for (const discs of [1, 3]) U({ discs }); U({ width: 82, height: 82 }); U({ width: 144, height: 124, wheel: 60 }); U({ base: 'yes' }); U({ kerf: .4, gap: .2 }); U({ wall: 3 }); U({ T: 1.5, wall: 1 }); U({ details: false });
/* ---- Monumenti: dalla misura minima in su, spessori da 1,5 a 6, opzioni una per una ---- */
for (const m of Modelli.list.filter(m => m.based)) {
  const id = m.id, k = m.fields[0].f.some(f => f.k === 'height') ? 'height' : 'length', f0 = m.fields[0].f.find(f => f.k === k), big = { sheetW: 1400, sheetH: 900 }, D = o => add(id, o, { monument: k }); D();
  for (const T of [2, 3, 4, 6]) for (const v of [f0.a, 230, 300, 420, f0.sb]) D({ [k]: v, T, ...big, rich: ['low', 'mid', 'high'][(v + T) % 3] });
  for (const rich of ['low', 'high']) for (const v of [260, 520]) D({ rich, [k]: v, ...big });
  for (const s of m.fields) for (const f of s.f) if (f.sw) for (const v of [f0.a, 340]) D({ [f.k]: false, [k]: v, ...big });
  if (id === 'pagoda') for (const floors of [3, 4, 6, 7]) for (const height of [180, 420]) D({ floors, height, ...big }); if (id === 'pisa') for (const lean of [0, 2.5, 8]) for (const height of [180, 420]) D({ lean, height, ...big });
  D({ T: 1.5, wall: 1, ...big }); D({ T: 3, wall: 3, ...big }); D({ T: 2, wall: 5, [k]: f0.a, ...big }); D({ T: 3, wall: 4, [k]: f0.a, ...big }); D({ kerf: .4, gap: .2, ...big }); D({ kerf: 0, gap: 0, ...big }); D({ text: 'VIAGGIO 2026', details: false, ...big }); D({ numbers: false, plaque: false, ...big });
}
/* ---- Combinazioni a caso, sempre le stesse: valori presi dai cursori ---- */
let seed = +process.env.SEME || 11, seed2 = seed + 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rnd1 = rnd, rnd2 = () => (seed2 = seed2 * 16807 % 2147483647) / 2147483647,
  NEW = ['screwL', 'nutBack', 'pile'],   // campi aggiunti dopo: hanno numeri a parte, così le combinazioni già provate restano quelle
  CASI = +process.env.CASI || 24;
for (const id of ['trex', 'auto']) for (let i = 0; i < CASI; i++) {
  const m = Modelli.get(id), o = { T: [2, 2.7, 3, 3.2, 4][Math.floor(rnd() * 5)], sheetW: 1400, sheetH: 900 }, P = { ...Modelli.defaults(id), ...o }, v = (x, p) => typeof x === 'function' ? x(p) : x;
  for (const s of m.fields) for (const f of s.f) if (f.a !== undefined) { const lo = Math.max(v(f.min ?? f.a, P), f.k === 'length' ? o.T * (id === 'auto' ? 70 : 85) : 0), hi = Math.min(v(f.b, P), f.sb || 1e9); P[f.k] = o[f.k] = Math.round(lo + (hi - lo) * rnd()); } else if (f.sw) P[f.k] = o[f.k] = rnd() < .7;
  add(id, o);
}
{ let s3 = (+process.env.SEME || 11) + 2; const r3 = () => (s3 = s3 * 16807 % 2147483647) / 2147483647;   // modelli aggiunti dopo, numeri a parte
  for (const id of ['triceratopo', 'stegosauro', 'utilitaria', 'pannelli']) for (let i = 0; i < CASI; i++) {
    const m = Modelli.get(id), o = { T: [2, 2.7, 3, 3.2, 4][Math.floor(r3() * 5)], sheetW: 1400, sheetH: 900 }, P = { ...Modelli.defaults(id), ...o }, v = (x, p) => typeof x === 'function' ? x(p) : x;
    for (const s of m.fields) for (const f of s.f) if (f.a !== undefined) { const lo = Math.max(v(f.min ?? f.a, P), f.k === 'length' ? o.T * (id === 'utilitaria' ? 70 : id === 'pannelli' ? 60 : 85) : 0), hi = Math.min(v(f.b, P), f.sb || 1e9); P[f.k] = o[f.k] = Math.round(lo + (hi - lo) * r3()); }
    add(id, o);
  }
}
/* ---- Scatole ---- */
const box = (id, o = {}, want = {}) => add(id, { sheetW: 1400, sheetH: 900, ...o }, { box: 1, ...want }), LIDS = ['none', 'closed', 'rest', 'slip', 'slide', 'pin', 'doors', 'hinge', 'chest', 'dome', 'inset', 'book'];
for (const lid of LIDS) { box('scatola', { lid }); box('scatola', { lid, cols: 3, rows: 2, pull: 'handle', pattern: 'hex', patternOn: 'all' }); box('scatola', { lid, measure: 'out', width: 90, height: 60, depth: 70, T: 4, cols: 2, divFix: 'loose' }); box('scatola', { lid, width: 320, height: 140, depth: 240, T: 6, cols: 3, per: '1 2 3', colW: '60 * 90', finger: 20, joint: 'bolt', screw: 'M4', screwL: 16, grips: true, notch: true, slot: true }); }
for (const T of [2, 3, 5]) for (const joint of ['finger', 'flat']) for (const finger of [4, 9, 30]) box('scatola', { lid: 'closed', T, joint, finger, gap: 0 }, { solid: [150 + 2 * T, 60 + 2 * T, 100 + 2 * T], cavity: [150, 60, 100] });
for (const k in Modelli.get('scatola').fields[0].f[0].preset) box('scatola', Modelli.get('scatola').fields[0].f[0].preset[k]);
box('scatola', { slope: 15, cols: 3, rows: 2 }); box('scatola', { slope: 30, divFix: 'loose', cols: 2, per: '1 3' }); box('scatola', { feet: true, height: 80 }); box('scatola', { press: .1 });
// feritoia accanto alla maniglia del coperchio e sotto l'incavo del fronte: casi trovati dalle combinazioni a caso
box('scatola', { sheetW: 2000, sheetH: 2000, T: 4, measure: 'cell', width: 120, depth: 230, height: 216, lid: 'rest', pull: 'handle', cols: 3, rows: 2, joint: 'flat', feet: true, feetH: 24, notch2: true, slot: true, slotOn: 'lid', slotW: 243, slotH: 48, pattern: 'circle', patternOn: 'all', motif: 27 });
box('scatola', { sheetW: 2000, sheetH: 2000, T: 2.7, measure: 'out', width: 226, depth: 111, height: 58, lid: 'slip', lidH: 69, cols: 4, rows: 3, finger: 43, press: .1, notch: true, notchR: 37, slot: true, slotOn: 'front', slotW: 156, slotH: 29, pattern: 'diamond', patternOn: 'lid', motif: 22, textOn: 'lid' });
for (const pull of ['handle', 'hole', 'knob']) for (const lid of ['rest', 'slip', 'hinge', 'slide']) box('scatola', { lid, pull, slot: true, slotOn: 'lid', slotW: 200, slotH: 40, width: 200, depth: 160 });
for (const lid of ['none', 'closed', 'doors', 'slip']) box('scatola', { lid, notch: true, notchR: 40, slot: true, slotOn: 'front', slotW: 120, slotH: 30, height: 70 }); box('scatola', { measure: 'cell', width: 30, depth: 40, cols: 5, rows: 3 }, { size: [5 * 33 + 3, 63, 3 * 43 + 3] }); box('scatola', { measure: 'out', lid: 'closed' }, { size: [150, 60, 100] }); box('scatola', { text: 'GRAZIE & CIAO', textOn: 'lid', lid: 'slip' });
box('cassetti'); box('cassetti', { cols: 3, per: '1 2 3', tray: true }); box('cassetti', { dCols: 2, dRows: 2, cols: 1, rows: 2, pullD: 'hole' }); box('cassetti', { measure: 'cell', width: 60, depth: 80, height: 25, pattern: 'slats' }); box('cassetti', { rows: 1, cols: 1, T: 5, joint: 'bolt' }); box('cassetti', { rows: 4, rowH: '20 30 *', width: 400, height: 300 });
for (const shape of ['round', 'star', 'heart', 'rrect', 'letter']) for (const cap of ['open', 'closed', 'lid']) for (const wallK of ['slat', 'flex']) box('sagome', { shape, cap, wallK, pattern: 'hex', pull: true }); for (const sides of [3, 4, 5, 6, 8, 12, 16]) for (const cap of ['open', 'closed', 'lid']) { box('sagome', { sides, cap }); box('sagome', { sides, cap, wallP: 'slat', measure: 'out', size: 160 }); }
for (const bends of ['1', '2']) box('sagome', { shape: 'rrect', wallK: 'flex', bends, radius: 30, stretch: 5 }); for (const letter of ['B', '8', 'M', 'K', 'S', 'Q', '1']) for (const wallK of ['slat', 'flex']) box('sagome', { shape: 'letter', letter, wallK, size: 200, cap: 'closed' });
box('impilabile'); box('impilabile', { cols: 3, rows: 2, text: 'VITI', wallHoles: true }); box('impilabile', { measure: 'out', T: 5, lip: 60 }); for (const slats of [1, 2, 4, 10]) for (const slatGap of [2, 20]) box('incrociata', { slats, slatGap, grips: true, measure: 'in' }); for (const steps of [1, 3, 10]) for (const edge of [true, false]) box('gradini', { steps, edge, text: 'OK' });
const DV = (grid, o = {}) => box('divisori', { grid, ...o }); for (const divFix of ['fixed', 'loose']) for (const bottom of [true, false]) for (const run of ['z', 'x']) { DV('40:*,60|*:*|70:*,30,*', { divFix, bottom, run }); DV('*:*,*|*:*,*', { divFix, bottom, run, sFront: false, sLeft: false }); DV('*:*,50,*|80:30,*', { divFix, bottom, run, sRight: false, T: 5 }); DV('*:*,*,*|*:*,*,*|*:*,*,*', { divFix, bottom, run, sFront: false, sBack: false, sLeft: false, sRight: false }); }
box('divisori', {}, { size: [299, 50, 199] });
box('vassoio', { measure: 'out' }, { size: [220, 45, 140] }); for (const tilt of [0, 10, 30, 45, 60]) for (const T of [2, 3, 6]) { box('vassoio', { tilt, T, width: 280, depth: 200, height: 60, pattern: 'circle', text: 'OK' }); for (const sides of [3, 5, 6, 8, 12]) box('vassoio', { tilt, T, shape: 'poly', sides, size: 260 }); }
// interni della scatola, vani aperti, anelli impilati, sponde verso l'interno
for (const inner of ['tray', 'pockets', 'cradle']) for (const lid of LIDS) box('scatola', { inner, lid, cols: 2, width: 200, height: 90, depth: 120 }); for (const T of [2, 5]) { box('scatola', { T, inner: 'tray', traySize: 'half', trayN: 8, rows: 2 }); box('scatola', { T, inner: 'pockets', holesX: 16, holesZ: 10, holeK: 'square' }); box('scatola', { T, inner: 'cradle', bottles: 6, bottle: 130, cradles: 6 }); }
box('cassetti', { open: true }); box('cassetti', { open: true, cols: 4, per: '1 2 3 4', T: 5, tray: true }); for (const shape of ['oval', 'pill']) for (const wallK of ['slat', 'flex', 'stack']) for (const cap of ['open', 'closed', 'lid']) box('sagome', { shape, wallK, cap }); for (const shape of ['round', 'star', 'heart', 'rrect', 'letter']) box('sagome', { shape, wallK: 'stack', cap: 'lid', height: 30 }); box('sagome', { wallP: 'stack', measure: 'side', size: 60, sides: 3, ringW: 4 });
for (const tilt of [-10, -30]) for (const T of [2, 5]) { box('vassoio', { tilt, T }); box('vassoio', { tilt, T, two: true, tilt2: 20, height: 80 }); for (const sides of [3, 5, 8]) box('vassoio', { tilt, T, shape: 'poly', sides, size: 200 }); }
box('leggio', { measure: 'out', slope: 20 }, { size: [180, 73.30, 120] });
for (const T of [2, 3, 4, 6]) { for (const front of ['flex', 'finger']) for (const cols of [1, 3]) box('avvolta', { T, front, cols, rows: 4 - cols, radius: 30, pattern: 'hex' }); for (const roof of ['lift', 'fix']) for (const pitch of [20, 30, 45, 60]) box('casetta', { T, roof, pitch, slot: true, door: pitch > 40 ? 'hole' : 'door', perch: true, eave: pitch - 20 }); for (const handle of ['plate', 'rod']) for (const cols of [1, 3]) box('attrezzi', { T, handle, cols, pattern: 'circle' }); for (const slope of [5, 25, 45]) box('leggio', { T, slope, window: true, keys: true, ledge: true, cable: true, text: 'OK' }); for (const steps of [1, 3, 5]) box('dadi', { T, steps, height: 300, pattern: 'star' }); for (const style of ['cove', 'round', 'line']) box('mensola', { T, style, brackets: 3, lip: T > 2, pegs: true, above: T > 3 ? 0 : 40 }); for (const cap of [true, false]) box('annidate', { T, cap, count: 6, pattern: 'heart' }); }
for (const id of ['scatola', 'avvolta', 'casetta', 'attrezzi', 'leggio']) { const r = Modelli.get(id).fields[0].f[0].preset; for (const k in r) box(id, r[k]); }
for (const id of ['scatola', 'cassetti', 'sagome', 'impilabile', 'incrociata', 'gradini', 'vassoio', 'avvolta', 'casetta', 'attrezzi', 'leggio', 'dadi', 'mensola', 'annidate']) for (let i = 0; i < CASI * 2; i++) {
  const m = Modelli.get(id), o = { T: [2, 2.7, 3, 4, 6][Math.floor(rnd() * 5)], sheetW: 2000, sheetH: 2000 }, pick = l => l[Math.floor(rnd() * l.length)]; let big = 0;
  for (const s of m.fields) for (const f of s.f) if (f.a !== undefined) { const hi = Math.min(f.b, f.sb || 1e9, f.k === 'cols' || f.k === 'rows' ? 4 : 1e9, f.u === 'mm' ? 260 : 1e9), rnd = NEW.includes(f.k) ? rnd2 : rnd1; o[f.k] = Math.round(f.a + (hi - f.a) * rnd()); if (f.s && f.s < 1 && hi < 4) o[f.k] = +(f.a + (hi - f.a) * rnd()).toFixed(2); } else if (f.sw) o[f.k] = rnd() < .4; else if (f.opts || f.seg) o[f.k] = pick(f.opts || f.seg)[0];
  if ('width' in o && o.width < 60) o.width += 60; if ('depth' in o && o.depth < 60) o.depth += 60; if ('height' in o && o.height < 30) o.height += 30; if ('size' in o && o.size < 90) o.size += 70; box(id, o);
}
/* ---- Solido a fette: corpi di forma nota ---- */
const mesh = { // ogni funzione restituisce i triangoli
  box: (x, y, z, w = [0, 0, 0]) => { const p = [[0, 0, 0], [x, 0, 0], [x, y, 0], [0, y, 0], [0, 0, z], [x, 0, z], [x, y, z], [0, y, z]].map(q => q.map((v, i) => v + w[i])); return [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]].flatMap(t => t.flatMap(i => p[i])); },
  ring: (R, r, f) => { const a = [], N = 96, K = 48, q = (i, j) => { const u = i % N / N * 2 * Math.PI, v = j % K / K * 2 * Math.PI; return f ? f(u, v) : [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)]; }; for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) a.push(...q(i, j), ...q(i + 1, j), ...q(i + 1, j + 1), ...q(i, j), ...q(i + 1, j + 1), ...q(i, j + 1)); return a; }
};
const flipAll = a => { const o = a.slice(); for (let i = 0; i < o.length; i += 9) for (let k = 3; k < 6; k++) [o[i + k], o[i + k + 3]] = [o[i + k + 3], o[i + k]]; return o; };
const S = (tag, tri, o, want) => cases.push({ model: 'fette', o, want: { ...want, tri }, name: `fette ${tag} ${JSON.stringify(o)}` });
S('cubo', () => mesh.box(60, 40, 30), { height: 30 }, { layers: 10, parts: 10, volume: 72000, size: [60, 40, 30] });
S('cubo asse y', () => mesh.box(60, 40, 30), { height: 40, axis: 'y', T: 4 }, { layers: 10, parts: 10, volume: 72000, size: [60, 30, 40] });
S('cubo asse x', () => mesh.box(60, 40, 30), { height: 120, axis: 'x', flip: true }, { layers: 40, parts: 40, volume: 576000, size: [80, 60, 120] });
S('cubo rivoltato', () => flipAll(mesh.box(60, 40, 30)), { height: 30 }, { layers: 10, parts: 10, volume: 72000 });
S('toro coricato', () => mesh.ring(40, 15), { height: 30, T: 2 }, { layers: 15, parts: 15, volume: 2 * Math.PI ** 2 * 40 * 225, holes: 1 });
S('toro in piedi', () => mesh.ring(40, 15), { height: 110, axis: 'y', T: 2, base: 'auto' }, { layers: 55, volume: 2 * Math.PI ** 2 * 40 * 225 });
S('scatola cava', () => [...mesh.box(60, 60, 60), ...flipAll(mesh.box(40, 40, 40, [10, 10, 10]))], { height: 60, T: 2 }, { layers: 30, parts: 30, volume: 152000 });
S('due corpi compenetrati', () => [...mesh.box(60, 40, 30), ...mesh.box(60, 40, 30, [30, 10, 0])], { height: 30 }, { layers: 10, parts: 10, volume: 72000 * 2 - 30 * 30 * 30 });
S('tavolo', () => [...mesh.box(80, 60, 12, [0, 0, 48]), ...[[0, 0], [68, 0], [0, 48], [68, 48]].flatMap(([x, y]) => mesh.box(12, 12, 48, [x, y, 0]))], { height: 60 }, { layers: 20, parts: 68, volume: 57600 + 4 * 6912 });
S('superficie bucata', () => mesh.box(60, 40, 30).slice(0, -9), { height: 30 }, { layers: 10, note: true });
S('vaso senza fondo', () => mesh.box(60, 40, 30), { height: 30, vase: true, shell: 5, floor: 0 }, { layers: 10, parts: 10, volume: 10 * 3 * (2400 - 1500), holes: 1 });
S('vaso con fondo', () => mesh.box(60, 40, 30), { height: 30, vase: true, shell: 5, floor: 2 }, { layers: 10, parts: 10, volume: 2 * 3 * 2400 + 8 * 3 * (2400 - 1500) });
S('vaso da scatola cava', () => [...mesh.box(60, 60, 60), ...flipAll(mesh.box(40, 40, 40, [10, 10, 10]))], { height: 60, T: 2, vase: true, shell: 6, floor: 1 }, { layers: 30, parts: 30, volume: 2 * 3600 + 29 * 2 * (3600 - 48 * 48) });
S('su base', () => mesh.box(60, 40, 30), { height: 30, base: 'yes', text: 'PROVA' }, { layers: 10, parts: 11, volume: 0 });

/* ---- Quadri a strati ---- */
const Q = (o = {}, more = {}) => cases.push({ model: 'quadro', o: { sheetW: 1400, sheetH: 900, ...o }, want: { panel: 1, ...more }, name: 'quadro ' + JSON.stringify(o) }), ready = Modelli.get('quadro').fields[0].f[0].preset;
for (const k in ready) { Q(ready[k]); Q({ ...ready[k], back: false }); Q({ ...ready[k], shape: 'oval', layers: 3, T: 4, thin: 3 }); Q({ ...ready[k], frameOn: false }); }
for (const k in ready) if (k !== 'empty') Q({ ...ready[k], scene: Quadro.text(Quadro.parse(ready[k].scene).map((o, i) => ({ ...o, u: i % 2 }))) }, { alone: 1 });   // metà degli elementi solo sul loro strato
for (const shape of ['rect', 'round', 'oval', 'arch']) for (const [width, height] of [[60, 60], [300, 120], [120, 300]]) Q({ shape, width, height, frame: 5, radius: 100 });
const HANG = ['ball', 'olive', 'drop', 'onion', 'spire', 'bell', 'star', 'heart', 'tree'];   // palline: anello e foro liberi su ogni strato
for (const shape of HANG) for (const [width, height] of [[50, 50], [90, 120], [300, 200], [1200, 1200]]) Q({ shape, width, height, frame: 4, thin: 1, hole: 4, sheetW: 1400, sheetH: 1500 });
for (const shape of HANG) { Q({ shape, width: 90, height: 120, frame: 3, hole: 12, back: false }); Q({ shape, width: 90, height: 120, frame: 60, hole: 2 }); Q({ shape, width: 90, height: 120, frameOn: false, back: false, thin: 6, hole: 3 }); }
Q({ layers: 1 }); Q({ layers: 10, T: 2 }); Q({ frame: 60 }); Q({ guide: false, numbers: false }); Q({ kerf: .4, thin: .5 }); Q({ scene: '[]', frameOn: false, back: false }); Q({ scene: 'non valida' }); Q({ scene: '[["assente",1,0,0,0.5,0,1,1]]' });
{ let s4 = (+process.env.SEME || 11) + 3; const r4 = () => (s4 = s4 * 16807 % 2147483647) / 2147483647, all = Libreria.list();   // elementi presi a caso, girati e stirati
  for (let i = 0; i < CASI * 3; i++) Q({ width: 120 + Math.round(r4() * 200), height: 120 + Math.round(r4() * 200), layers: 1 + Math.floor(r4() * 7), frameOn: r4() < .8, shape: ['rect', 'round', 'oval', 'arch', ...HANG][Math.floor(r4() * 13)], scene: Quadro.text(Array.from({ length: 1 + Math.floor(r4() * 7) }, () => ({ s: all[Math.floor(r4() * all.length)].id, l: 1 + Math.floor(r4() * 7), x: r4() - .5, y: r4() - .5, h: .1 + r4() * .7, r: r4() < .5 ? 0 : r4() * 360 - 180, f: r4() < .5 ? 1 : -1, k: .6 + r4() }))) }); }

/* ---- Righelli: le tacche attese sono scritte qui, dal bordo sinistro o dallo zero, e confrontate con SVG e DXF ---- */
const RU = (id, o = {}, want = {}) => cases.push({ model: id, o: { sheetW: 2400, sheetH: 1400, ...o }, want: { ruler: 1, ...want }, name: 'righelli ' + id + ' ' + JSON.stringify(o) }), run = (first, step, n) => Array.from({ length: n }, (_, i) => first + i * step), inch = 25.4;
for (const kerf of [0, .15, .4]) for (const kerfOn of [true, false]) {
  const k = { kerf, kerfOn }; RU('righello', k, { top: run(5, 1, 301), bot: [], W: 310 });
  RU('righello', { ...k, zero: 'edge', m1: 6, bot: 'in', width: 40 }, { top: run(1, 1, 300), bot: run(inch / 16, inch / 16, 188), W: 306 });
  RU('righello', { ...k, zero: 'edge', m1: 0, bot: 'cm', botM: '0.5', botTurn: true, width: 40 }, { top: run(1, 1, 299), bot: run(.5, .5, 599), W: 300 });
  RU('squadra', { ...k, length: 160 }, { hor: [1, 157], ver: [1, 157] }); RU('goniometro', k, { deg: 1, n: 181 });
}
for (const [n, i] of [['2', 25], ['8', 97], ['16', 193], ['32', 385], ['64', 769]]) RU('righello', { meas: 'in', inches: 12, top: 'in', topI: n }, { top: run(5, inch / n, i), W: 12 * inch + 10 });
RU('righello', { meas: 'in', inches: 6.5, top: 'dec', topD: '50', bot: 'dec' }, { top: run(5, inch / 50, 326), bot: run(5, inch / 10, 66) });
RU('righello', { zero: 'center', bot: 'in', botI: '8' }, { top: run(5, 1, 301), bot: run(155 - 47 * inch / 8, inch / 8, 95), W: 310 });
RU('righello', { top: 'scale', topR: 87, bot: 'scale', botR: 50 }, { top: run(5, 100 / 87, 262), bot: run(5, 1, 301) }); RU('righello', { top: 'scale', topR: 160, bot: 'scale', botR: 2.5 * 8 }, { top: run(5, 1000 / 160 / 5, 241), bot: run(5, 1, 301) });
RU('righello', { m0: 8, m1: 20, topRev: true, bot: 'mm', width: 45 }, { top: run(8, 1, 301), bot: run(8, 1, 301), W: 316 }); RU('righello', { m0: 8, m1: 20, topRev: true }, { top: run(20, 1, 301), W: 328 });
RU('righello', { length: 1000, topM: '0.5' }, { top: run(5, .5, 2001) }); RU('righello', { round: true, holeOn: true, text: 'Officina n. 7', textSize: 12 }, { top: run(5, 1, 301), W: 322.5, holes: 1 }); RU('righello', { holeOn: true, text: 'È MIO' }, { top: run(5, 1, 301), W: 310, holes: 1 });
for (const piece of [150, 280]) for (const fit of [0, .1]) RU('righello', { length: 1000, width: 40, bot: 'in', split: true, piece, fit }, { join: piece, top: run(5, 1, 1001), bot: run(5, inch / 16, 630), W: 1010 }); RU('righello', { length: 1000, zero: 'edge', split: true, holeOn: true, text: 'LUNGO' }, { join: 280, top: run(1, 1, 1000), W: 1005 });
for (const fine of ['0.5', '2', '5']) for (const shape of ['half', 'full']) RU('goniometro', { fine, shape, compass: true }, { deg: +fine, n: shape === 'full' ? 360 / fine : 180 / fine + 1 }); RU('goniometro', { low: 0, foot: 'none' }, { deg: 1, n: 179 });
for (const o of [{ shape: 'full', window: true }, { window: true, holeOn: true, text: 'A' }, { rad: 30, tick: 20, num: 12 }, { rad: 300 }, { low: 50, foot: 'in', text: 'CLASSE 2' }, { numOn: false, pinOn: false, double: false }, { pin: 8, low: 3 }]) RU('goniometro', o);
for (const shape of ['45', '60', 'ell']) for (const length of [60, 160, 400]) { RU('squadra', { shape, length, holeOn: true, text: 'AULA 3' }); RU('squadra', { shape, length, window: false, hor: 'in', ver: 'scale', radius: 10, tick: 20, num: 12 }); }
for (const id of ['righello', 'squadra', 'goniometro']) { const m = Modelli.get(id), D = Modelli.defaults(id), v = (x, p) => typeof x === 'function' ? x(p) : x, F = m.fields.flatMap(s => [...(s.sw ? [{ k: s.sw, sw: 1 }] : []), ...s.f]);
  for (const f of F) if (f.a !== undefined) for (const x of [v(f.min ?? f.a, D), v(f.b, D)]) RU(id, { [f.k]: x, text: 'PROVA', holeOn: true });   // ogni cursore ai suoi estremi
  if (m.fields[0].f[0].preset) for (const k in m.fields[0].f[0].preset) RU(id, m.fields[0].f[0].preset[k]);
  let s5 = (+process.env.SEME || 11) + 5; const r5 = () => (s5 = s5 * 16807 % 2147483647) / 2147483647;                                       // e tutto a caso
  for (let i = 0; i < CASI * 3; i++) { const o = {}; for (const f of F) { if (f.a !== undefined) { const lo = v(f.a, { ...D, ...o }), hi = Math.min(v(f.b, { ...D, ...o }), f.sb || 1e9), st = f.s || 1; o[f.k] = +(lo + Math.round((hi - lo) * r5() / st) * st).toFixed(3); } else if (f.sw) o[f.k] = r5() < .5; else if (f.seg || f.opts) { const l = f.seg || f.opts; o[f.k] = l[Math.floor(r5() * l.length)][0]; } else if (f.text) o[f.k] = r5() < .5 ? 'LAB 12' : ''; } RU(id, o); }
}

/* ---- Base Gridfinity ---- */
const GF = (o = {}, want = {}) => add('gridfinity', { sheetW: 1400, sheetH: 900, ...o }, { box: 1, foot: 1, ...want });
GF({}, { size: [168, 6, 126], cells: [4, 3] }); GF({ cols: 1, rows: 1 }, { size: [42, 6, 42], cells: [1, 1] }); GF({ bottom: false }, { size: [168, 3, 126] }); GF({ border: 10 }, { size: [188, 6, 146] }); GF({ cols: 2.5, rows: 3.5, magOn: true }, { size: [105, 9, 147], cells: [2.5, 3.5] });
for (const T of [1.5, 1.8, 2, 2.7, 3, 3.2, 4, 5, 6, 10]) for (const rest of ['auto', 'floor', 'edge']) GF({ T, rest, wall: 1 }); for (const T of [1.5, 2, 3]) for (const gridN of ['1', '2', '3']) for (const rest of ['floor', 'edge']) GF({ T, gridN, rest, wall: 1 }); for (const footGap of [.05, .15, .4, .8]) for (const T of [1.5, 2.7, 3]) GF({ footGap, T, wall: 1 });
GF({ by: 'drawer' }, { size: [379, 6, 289], cells: [9, 6] }); GF({ by: 'drawer', width: 400, depth: 300, half: true, alignX: 'lo', alignY: 'hi' }, { size: [399, 6, 299], cells: [9.5, 7] }); GF({ by: 'drawer', width: 55, depth: 1000, play: 10 }, { cells: [1, 23] });
for (const magH of [1, 2, 3, 6]) for (const T of [2, 3, 5]) GF({ magOn: true, magH, T }); GF({ magOn: true, magN: '2', bottom: false }); for (const scrAt of ['corner', 'all']) for (const headH of [.5, 2, 6]) GF({ scrOn: true, scrAt, headH, magOn: headH === 2, bottom: false }); for (const corner of [0, 4, 12, 40]) GF({ corner, border: corner / 4 });
for (const seam of ['puzzle', 'dove', 'flat']) for (const stagger of [false, true]) for (const gap of [0, .1]) { GF({ cols: 7, rows: 5, seam, stagger, gap, split: 'hand', tileX: 3, tileY: 2, magOn: true, scrOn: true }); GF({ cols: 6.5, rows: 4.5, seam, stagger, gap, split: 'hand', tileX: 2, tileY: 3, off: 'B2 D3-E4 A1', offK: 'cut' }); GF({ cols: 5, rows: 3, seam, stagger, gap, split: 'hand', tileX: 1, tileY: 1 }); }
for (const [sheetW, sheetH] of [[300, 200], [200, 300], [400, 400], [128, 90]]) { GF({ sheetW, sheetH, cols: 9, rows: 7, magOn: true }, { fits: 1 }); GF({ sheetW, sheetH, by: 'drawer', width: 520, depth: 380, seam: 'dove', stagger: true }, { fits: 1 }); }
GF({ off: 'A1-D3' }); GF({ off: 'B2 Z9 pippo' }); GF({ off: 'B2 C1-C2', magOn: true }); GF({ off: 'A2 B1', offK: 'cut' }, { apart: 1 }); GF({ cols: 5, bottom: false, split: 'hand', tileX: 2 }); GF({ copies: 2, kerf: .4 }); GF({ numbers: false, kerfOn: false });
{ let s5 = (+process.env.SEME || 11) + 4; const r5 = () => (s5 = s5 * 16807 % 2147483647) / 2147483647, pick = l => l[Math.floor(r5() * l.length)];
  for (let i = 0; i < CASI * 2; i++) {
    const o = { T: pick([1.5, 2, 2.7, 3, 4, 6]), wall: pick([1, 1.5, 2]), gap: pick([0, .05, .2]), kerf: pick([0, .15, .3]) }; if (r5() < .4) Object.assign(o, { sheetW: 300, sheetH: 300 });
    for (const s of Modelli.get('gridfinity').fields) { if (s.sw) o[s.sw] = r5() < .5; for (const f of s.f) if (f.a !== undefined) { const hi = Math.min(f.b, f.k === 'cols' || f.k === 'rows' ? 8 : f.k === 'width' || f.k === 'depth' ? 420 : 1e9), n = Math.round((hi - f.a) / (f.s || 1) * r5()); o[f.k] = +(f.a + n * (f.s || 1)).toFixed(2); } else if (f.sw) o[f.k] = r5() < .5; else if (f.seg) o[f.k] = pick(f.seg)[0]; else if (f.k === 'off') o.off = pick(['', '', 'B2', 'A1 C2-D3']); }
    if (o.off && o.offK === 'cut') o.off = 'B2'; GF(o, { fits: o.split === 'auto' });
  }
}

/* ---- Mandala, in un pezzo solo e a strati ---- */
const MD = (model, o = {}) => cases.push({ model, o: { sheetW: 1400, sheetH: 1400, ...o }, want: { mandala: 1 }, name: model + ' ' + JSON.stringify(o) }), STY = Object.keys(Mandala.STYLES), EDG = Object.keys(Mandala.EDGE);
for (const id of ['mandala', 'mandalastrati']) for (const o of Object.values(Modelli.get(id).fields[0].f[0].preset)) { MD(id, o); MD(id, { ...o, hang: 'hole', back: false }); MD(id, { ...o, hang: 'ring', frameOn: true, frame: 5 }); }
STY.forEach((style, i) => { EDG.forEach((edge, j) => { MD('mandala', { style, edge, n: [4, 6, 9, 16, 24][(i + j) % 5], seed: 10 * i + j + 1 }); MD('mandalastrati', { style, edge, n: [8, 5, 12, 20, 7][(i + j) % 5], seed: 10 * i + j + 1, depth: ['cut', 'bowl', 'dome'][(i + j) % 3], layers: 2 + (i + j) % 9, twist: !(i % 2) }); }); for (const density of [1, 5]) MD('mandala', { style, density, rings: density * 2, edge: 'round', diam: 300 }); });
for (const depth of ['cut', 'bowl', 'dome']) for (const [diam, layers, thin] of [[60, 10, 2], [60, 3, .8], [1200, 4, 5], [120, 2, 6]]) MD('mandalastrati', { depth, diam, layers, thin, hang: 'hole', hole: 3 });
MD('mandala', { diam: 60, thin: 6 }); MD('mandala', { diam: 60, n: 24, rings: 10 }); MD('mandala', { diam: 60, frameOn: true, frame: 9 }); MD('mandala', { n: 24, rings: 10, density: 5, thin: .8, edge: 'round' }); MD('mandala', { hang: 'ring', hole: 12, edge: 'star' }); MD('mandala', { kerf: .4, T: 6 });
{ let s5 = (+process.env.SEME || 11) + 4; const r5 = () => (s5 = s5 * 16807 % 2147483647) / 2147483647, of = l => l[Math.floor(r5() * l.length)];
  for (let i = 0; i < CASI * 3; i++) MD(i % 2 ? 'mandala' : 'mandalastrati', { style: of(STY), edge: of(EDG), seed: 1 + Math.floor(r5() * 9999), n: 4 + Math.floor(r5() * 21), rings: 1 + Math.floor(r5() * 8), density: 1 + Math.floor(r5() * 5), diam: 80 + Math.round(r5() * 320), thin: +(.8 + r5() * 2.4).toFixed(1), frameOn: r5() < .3, frame: 3 + Math.round(r5() * 6), hang: of(['no', 'no', 'hole', 'ring']), hole: 2 + Math.round(r5() * 5), ...(i % 2 ? {} : { depth: of(['cut', 'bowl', 'dome']), layers: 2 + Math.floor(r5() * 7), step: +(.5 + r5() * 4).toFixed(1), twist: r5() < .5, back: r5() < .5 }) }); }
// Distanza minima fra contorni diversi, misurata da ogni vertice ai lati vicini
function closest(s) { const b = s.map(r => Geo.bbox([r])); let m = 1 / 0; for (let i = 0; i < s.length; i++) for (let j = 0; j < s.length; j++) { if (i === j || b[i][0] > b[j][2] + m || b[j][0] > b[i][2] + m || b[i][1] > b[j][3] + m || b[j][1] > b[i][3] + m) continue; for (const v of s[i]) if (v[0] > b[j][0] - m && v[0] < b[j][2] + m && v[1] > b[j][1] - m && v[1] < b[j][3] + m) m = Math.min(m, Geo.toEdge([s[j]], v)); if (m === 1 / 0) m = 50; } return m; }
// Scarto massimo fra due disegni: ogni vertice del primo deve stare su un contorno del secondo
function apart(a, b) { const B = b.map(r => ({ r, b: Geo.bbox([r]) })), g = .3; let w = 0; for (const r of a) for (const v of r) { let m = g; for (const o of B) if (v[0] > o.b[0] - m && v[0] < o.b[2] + m && v[1] > o.b[1] - m && v[1] < o.b[3] + m) m = Math.min(m, Geo.toEdge([o.r], v)); w = Math.max(w, m); } return w; }
function mandala(M, p) {
  const G = Geo, e = [], L = M.parts, wedge = v => { const a = Math.atan2(v[0], v[1]); return a > -.05 && a < 2 * Math.PI / p.n; },
    // legno di a che non ha legno di b sotto: basta uno spicchio, la simmetria è provata a parte
    over = (a, b) => { let w = 0; const deep = (s, v) => G.toEdge(s, v); for (const r of a) for (const v of r) if (wedge(v) && !G.inside(b, v)) w = Math.max(w, deep(b, v)); for (const r of b) for (const v of r) if (wedge(v) && G.inside(a, v)) w = Math.max(w, deep(a, v)); return w; }, R = p.diam / 2, holes = s => s.filter(r => G.area(r) < 0);
  if (L.length !== (p.layers || 1) + (p.layers && p.back ? 1 : 0)) e.push('pezzi ' + L.length); if (!p.layers && L[0].shape.length < 2) { if (p.diam > 100 && p.thin < 3) e.push('nessuna apertura'); }
  L.forEach((q, i) => {
    const s = q.shape, h = holes(s).map(r => r.slice().reverse()), name = 'strato ' + i; if (s.length - h.length !== 1) e.push(name + ' in più parti'); if (!s.every(simple)) e.push(name + ' intrecciato');
    const m = closest(s); if (m < p.thin - .03) e.push(`${name}: ponticello di ${m.toFixed(2)} mm`);
    for (const r of h) if (Math.abs(G.area(r) - Math.PI * p.hole * p.hole / 4) > .1 && G.area(r) < 3.2 || !G.offset([r], -.3).length) { e.push(`${name}: foro microscopico ${G.area(r).toFixed(2)}`); break; }
    for (const r of h) if (wedge(G.centroid([r])) || Math.hypot(...G.centroid([r])) < 1) { const f = G.fillet([r], p.thin * .47), grown = G.areaOf(f) - G.area(r); if (f.length !== 1 || grown > p.thin * p.thin * .2) { e.push(`${name}: legno sottile dentro un'apertura, ${grown.toFixed(2)} mm²`); break; } }
    if (p.hang === 'no') for (const [k, t] of [['rotazione', r => Mandala.turn(r, 2 * Math.PI / p.n)], ...(p.edge === 'flame' ? [] : [['specchio', Mandala.flip]])]) { const d = apart(s.map(t), s); if (d > .08) e.push(`${name}: ${k} non simmetrica, scarto ${d.toFixed(2)} mm`); }
    const out = i ? over(s, L[i - 1].shape) : 0; if (out > .1) e.push(`${name} sporge da quello sotto di ${out.toFixed(2)} mm`);
  });
  const far = Math.max(...L[0].shape.flat().map(v => Math.hypot(...v))); if (p.hang !== 'ring' && Math.abs(far - R) > .05) e.push('diametro ' + 2 * far);
  if (p.hang !== 'no') for (const q of p.depth === 'dome' ? L.slice(0, p.back ? 2 : 1) : L) if (!holes(q.shape).some(r => { const b = G.bbox([r]); return Math.abs(b[2] + b[0]) < .03 && Math.abs(b[2] - b[0] - p.hole) < .05 && Math.abs(b[3] - b[1] - p.hole) < .05 && b[1] > 0; })) { e.push('foro per appendere assente'); break; }
  if (p.seed % 5 === 0 && JSON.stringify(Modelli.build(p).parts.map(q => q.shape)) !== JSON.stringify(L.map(q => q.shape))) e.push('stesso seme, disegno diverso');
  return e;
}

const [SH, NS] = process.env.SHARD.split('/').map(Number), only = process.argv[2] && process.argv[2] !== 'v' ? process.argv[2] : '', all = process.argv.includes('v'); let fail = 0, done = 0, mitred = 0;
if (!SH) console.log('@' + cases.filter(c => c.name.includes(only)).length);
const segCross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), x = o(a, b, c), y = o(a, b, d), z = o(c, d, a), w = o(c, d, b); return x > 0 !== y > 0 && z > 0 !== w > 0; };
function simple(r) { for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; for (let j = i + 2; j < r.length; j++) { if (!i && j === r.length - 1) continue; if (segCross(a, b, r[j], r[(j + 1) % r.length])) return false; } } return true; }

// Righelli: linee lette dal testo dei file, riportate al verso del pezzo e misurate dal bordo finito (taglio più mezzo kerf)
const fromSVG = s => [...s.matchAll(/<g id="(\w+)"[^]*?<\/g>/g)].flatMap(g => [...g[0].matchAll(/ d="M([^"Z]*)(Z?)"/g)].map(m => ({ ly: g[1], closed: !!m[2], pts: m[1].split('L').map(q => q.split(' ').map(Number)).map(([x, y]) => [x, -y]) })));
const fromDXF = s => s.split(/\r\n0\r\nPOLYLINE\r\n/).slice(1).map(b => { const l = b.split('\r\n'), v = b.split('\r\nVERTEX\r\n').slice(1).map(q => { const w = q.split('\r\n'); return [+w[3], +w[5]]; }); return { ly: l[1], closed: /\r\n70\r\n1\r\n/.test(b.split('VERTEX')[0]), pts: v }; });
function rulerCheck(M, D, want) {
  const G = Geo, e = [], p = M.p, k = p.kerfOn ? p.kerf / 2 : 0, same = (a, b, n, tol = 4e-4) => { a = a.slice().sort((x, y) => x - y); if (a.length !== b.length) e.push(`${n}: ${a.length} tacche invece di ${b.length}`); else { const i = a.findIndex((v, i) => Math.abs(v - b[i]) > tol); if (i >= 0) e.push(`${n}: tacca ${i} a ${a[i].toFixed(4)} invece di ${b[i].toFixed(4)}`); } };
  if (M.parts.some(q => q.label)) e.push('numero di pezzo inciso'); if (!Object.values(M.p).every(v => typeof v !== 'number' || Number.isFinite(v))) e.push('parametri');
  for (const q of M.parts) for (const m of q.marks) for (const v of m) if (!v.every(Number.isFinite) || !G.inside(q.shape, v) && G.toEdge(q.shape, v) > .006) { e.push('incisione fuori dal pezzo ' + v); break; }
  if (want.W && !want.join && Math.abs(M.parts[0].box[2] - M.parts[0].box[0] - want.W) > 1e-3) e.push(`lunghezza ${M.parts[0].box[2] - M.parts[0].box[0]}`); if (want.holes && M.parts[0].shape.filter(r => G.area(r) < 0).length !== want.holes) e.push('foro assente');
  if (want.join) {                               // pezzi: le tacche proseguono da uno all'altro, le spalle si toccano, ogni pezzo sta nella misura
    const at = y => M.parts.flatMap(q => q.marks).filter(m => m.length === 2 && Math.abs(m[0][1] - y) < 1e-6 && m[0][0] === m[1][0]).map(m => m[0][0]); same(at(p.width), want.top, 'sopra'); if (want.bot) same(at(0), want.bot, 'sotto');
    if (M.parts.length < 2 || M.parts.some(q => q.box[2] - q.box[0] > want.join + 1e-6)) e.push('pezzi troppo lunghi'); const line = q => G.intervals(q.shape, [0, 1], [1, 0]); M.parts.forEach((q, i) => { const a = line(q)[0], b = M.parts[i + 1] && line(M.parts[i + 1])[0]; if (b && Math.abs(b[0] - a[1]) > 3e-4) e.push('spalle staccate ' + (b[0] - a[1])); }); if (Math.abs(M.parts.at(-1).box[2] - want.W) > .02) e.push('lunghezza totale');
    for (let i = 1; i < M.parts.length; i++) { const x = G.inter(M.parts[i - 1].shape, M.parts[i].shape); if (x.length && G.areaOf(x) > .02) e.push('pezzi sovrapposti'); }
  }
  if (want.top || want.deg || want.hor) for (const [n, list] of [['SVG', fromSVG(Fogli.toSVG(D.docs[0]))], ['DXF', fromDXF(Fogli.toDXF(D.docs[0]))]]) {
    if (want.join) { if (list.filter(l => l.ly === 'TAGLIO_ESTERNO').length !== D.docs[0].parts.length) e.push(n + ': contorni'); continue; }
    const back = -G.rad(D.docs[0].parts[0].angle), R = list.map(l => ({ ...l, pts: l.pts.map(q => G.rot(q, back)) })), ext = R.filter(l => l.ly === 'TAGLIO_ESTERNO'), b = G.bbox(ext.map(l => l.pts)), x0 = b[0] + k, y0 = b[1] + k, y1 = b[3] - k, eng = R.filter(l => l.ly === 'INCISIONE').map(l => l.pts.map(q => [q[0] - x0, q[1] - y0])).filter(l => l.length === 2), H = y1 - y0;
    if (ext.length !== 1 || !ext[0].closed) e.push(n + ': contorno'); const up = l => Math.abs(l[0][0] - l[1][0]) < 3e-4, flat = l => Math.abs(l[0][1] - l[1][1]) < 3e-4;
    if (want.top) { const on = y => eng.filter(l => up(l) && Math.min(Math.abs(l[0][1] - y), Math.abs(l[1][1] - y)) < 3e-4).map(l => l[0][0]); same(on(H), want.top, n + ' sopra'); same(on(0), want.bot || [], n + ' sotto'); }
    if (want.hor) { same(eng.filter(l => up(l) && Math.abs(l[0][1]) < 3e-4).map(l => l[0][0]), run(want.hor[0], 1, want.hor[1]), n + ' orizzontale'); same(eng.filter(l => flat(l) && Math.abs(l[0][0]) < 3e-4).map(l => l[0][1]), run(want.ver[0], 1, want.ver[1]), n + ' verticale'); }
    if (want.deg) { const c = [(b[2] - b[0]) / 2 - k, H - p.rad], A = eng.map(l => l.map(q => G.sub(q, c))).filter(l => Math.abs(G.len(l[0]) - p.rad) < .02).map(l => ({ g: (Math.atan2(l[0][1], l[0][0]) * 180 / Math.PI + 360 + .01) % 360 - .01, off: Math.abs(l[0][0] * l[1][1] - l[0][1] * l[1][0]) / G.dist(l[0], l[1]) })), g0 = want.n === 179 ? 1 : 0; same(A.map(a => a.g), run(g0, want.deg, want.n), n + ' angoli', .02); if (A.some(a => a.off > .03)) e.push(n + ': tacca non rivolta al centro'); }
  }
  return e;
}
// Giunture inclinate: in sezione, il dito di una lastra deve toccare il fondo dell'intaglio dell'altra, senza entrarci
function joint(M, j) {
  const G = Geo, V = Kit.v3, T = M.T, n = V.unit(j.l.d), bad = []; let seen = 0;
  const inn = q => { const L = M.on(q, j.l); let e = G.perp(L.d); if (G.dot(G.sub(G.centroid(q.shape), L.p), e) < 0) e = G.mul(e, -1); return { ...L, e, v: V.add(V.mul(q.frame.u, e[0]), V.mul(q.frame.v, e[1])), q }; }, A = inn(j.a), B = inn(j.b);
  const X = A.v, Y = V.cross(n, X), flat = (v, s, h, N) => { const P = V.add(V.mul(v, s), V.mul(N, h)); return [V.dot(P, X), V.dot(P, Y)]; };
  for (const [a, b] of j.segs.length > 2 ? j.segs.slice(1, -1) : []) {   // agli estremi arriva una terza lastra
    if (b - a < 4) continue; const t = (a + b) / 2, rect = S => { const i = G.intervals(S.q.shape, G.add(S.p, G.mul(S.d, t)), S.e).find(i => i[1] > T * 2); return i && [[i[0], T / 2], [i[0], -T / 2], [i[0] + 2 * T, -T / 2], [i[0] + 2 * T, T / 2]].map(([s, h]) => flat(S.v, s, h, S.q.frame.n)); }, P = rect(A), Q = rect(B); if (!P || !Q) continue; seen++;
    const over = Math.abs(G.areaOf(G.inter(G.ccwAll([P]), G.ccwAll([Q])))), d = Math.min(...P.map(v => G.toEdge([Q], v)), ...Q.map(v => G.toEdge([P], v))); if (over > .02) bad.push('si compenetrano ' + over.toFixed(2)); else if (d > M.c / 2 + .06) bad.push('vuoto di ' + d.toFixed(2) + ' mm');
  }
  return { bad, seen };
}
// Base Gridfinity: il piede di un contenitore standard, ricostruito dalle quote pubblicate, si cala in ogni cella dei pezzi veri
const FOOT = [[0, 35.6, .8], [.8, 37.2, 1.6], [2.6, 37.2, 1.6], [4.75, 41.5, 3.75], [99, 41.5, 3.75]];
function foot(z, cx, cy, w, d) {                 // sezione a quota z, per una cella w × d
  const i = Math.max(1, FOOT.findIndex(f => f[0] >= z)), a = FOOT[i - 1], b = FOOT[i], t = (Math.max(0, z) - a[0]) / (b[0] - a[0]), s = (a[1] + (b[1] - a[1]) * t) / 2 - 21, r = a[2] + (b[2] - a[2]) * t; return Geo.roundRect(cx - w / 2 - s, cy - d / 2 - s, cx + w / 2 + s, cy + d / 2 + s, r);
}
function gridCheck(M, D, want) {
  const G = Geo, e = [], p = M.p, T = p.T, by = []; for (const q of M.parts) (by[q.k] ||= []).push(q); const all = by.map(l => l.flatMap(q => q.shape)), n = M.grid.layers.length, solid = M.grid.solid, top = by[n - 1], H = (n - solid) * T, lift = M.grid.lift, base = solid * T;
  if (by.length !== n) e.push('strati mancanti'); by.forEach((l, k) => { if (l.some(q => Math.abs(q.frame.o[1] - (k + .5) * T) > 1e-9)) e.push('quota dello strato ' + k); });
  // celle come fori dello strato più alto; il passo è 42 mm, 31,5 verso una mezza cella
  const holes = top.flatMap(q => q.shape.filter(r => G.area(r) < 0)).map(r => G.bbox([r])).filter(b => b[2] - b[0] < 42 && b[3] - b[1] < 42).map(b => ({ b, c: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], w: b[2] - b[0] > 25 ? 42 : 21, d: b[3] - b[1] > 25 ? 42 : 21 })), W = G.bbox(all.flat());
  if (holes.length !== M.grid.open.length) e.push(`celle ${holes.length} attese ${M.grid.open.length}`);
  for (const [k, u] of [[0, 'w'], [1, 'd']]) { const v = [...new Map(holes.map(h => [Math.round(h.c[k] * 100), h])).values()].sort((a, b) => a.c[k] - b.c[k]), full = v.filter(h => h[u] === 42); for (const h of v) { const d = (h.c[k] - full[0]?.c[k]) / 42, want = h[u] === 42 ? 0 : .75; if (full.length && Math.abs(d - want - Math.round(d - want)) * 42 > .001) e.push('passo ' + (d * 42)); } if (want.cells && (v.length !== Math.ceil(want.cells[k]) || full.length !== Math.floor(want.cells[k]))) e.push('numero di celle ' + v.length); }
  // urto e gioco a ogni quota, contatto alla quota di appoggio
  const g = p.footGap, hit = (z, k, grow) => { const s = holes.map(h => foot(z, ...h.c, h.w, h.d)), a = Math.abs(grow) > 1e-6 ? G.offset(G.merge(s), grow) : G.merge(s), x = G.inter(all[k], a); return x.length ? G.areaOf(x) : 0; };
  for (let k = solid; k < n; k++) for (const f of [.02, .5, .98, 1]) { const y = (k - solid + f) * T, z = y - lift; if (z < 0) continue; if (hit(z, k, -.03) > .01) e.push(`il piede urta lo strato ${k} a ${z.toFixed(2)} mm`); if ((M.grid.rest === 'floor' || z <= 2.6) && hit(z, k, g - .03) > .01) e.push(`gioco sotto ${g} mm nello strato ${k} a ${z.toFixed(2)} mm`); }
  if (lift < -1e-9) e.push('piede sotto il piano'); if (M.grid.rest === 'floor' ? lift !== 0 : Math.abs(H - lift - 2.6 - g) > 1e-6) e.push('quota di appoggio');
  if (M.grid.rest === 'edge') { const s = holes.map(h => G.areaOf(G.inter(all[n - 1], [foot(H - lift + .1, ...h.c, h.w, h.d)]))); if (s.some(a => a < 3)) e.push('un piede non tocca i bordi'); }
  else if (solid) for (const h of holes) if (h.w + h.d === 84) { const s = foot(0, ...h.c, 42, 42), a = G.areaOf(G.inter(all[solid - 1], [s])); if (a < .6 * 35.6 ** 2) e.push('piano di appoggio ridotto'); }
  // strato per strato: le piastre non si sovrappongono, insieme riempiono il contorno, ogni strato poggia su quello sotto
  const gone = p.offK === 'cut' && G.areaOf(all[0]) && M.grid.open.length < M.grid.X.n * M.grid.Y.n, w = W[2] - W[0], d = W[3] - W[1], R = M.grid.R, area = w * d - (4 - Math.PI) * R * R;
  by.forEach((l, k) => {
    const sum = l.reduce((s, q) => s + q.area, 0), one = G.areaOf(G.union(G.merge(l.flatMap(q => q.shape.filter(r => G.area(r) > 0))))), join = G.offset(G.offset(all[k], .3, 'miter'), -.3, 'miter'), whole = join.filter(r => G.area(r) > 0);
    if (!gone && whole.length !== 1) e.push(`strato ${k} in ${whole.length} parti`); if (!gone && Math.abs(G.area(whole[0]) - area) > 1 + (l.length > 1 ? l.length * 20 * p.gap : 0) + (w + d) * .02) e.push(`strato ${k}: contorno ${G.area(whole[0]).toFixed(1)} atteso ${area.toFixed(1)}`);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (Kit.clash(l[i], l[j], T)) e.push(`piastre sovrapposte ${l[i].num} ${l[j].num}`);
    if (k) { const x = G.diff(all[k], G.offset(all[k - 1], p.gap / 2 + .02, 'miter')); if ((!p.scrOn || p.headD > p.scrD) && !(p.magOn && (p.magD + p.magPlay) / 2 > 4.7)) if (x.length && G.areaOf(x) > .5) e.push(`strato ${k} senza legno sotto: ${G.areaOf(x).toFixed(1)} mm²`); }
  });
  // giunti: scendono dall'alto senza urti e poi trattengono la piastra
  const order = M.steps.flatMap(s => s.items.flatMap(i => i.bring ? M.steps.flatMap(s => s.items.filter(j => j.bench === i.bring)) : i.bench ? [] : [i])), done = []; if (new Set(order.map(i => i.part)).size !== M.parts.length) e.push('passi incompleti');
  for (const { part } of order) { const o = done.find(o => Kit.blocked(o, part, T, [0, -1, 0])); if (o) e.push(`${part.num} urta ${o.num} scendendo`); done.push(part); }
  if (p.seam !== 'flat' && !gone) M.grid.tiles.slice(0, solid).forEach(l => { for (const a of l) for (const b of l) { if (b.a === a.a + 1 && b.b === a.b && !Kit.clash(a.part, b.part, T, [1, 0, 0])) { const h = Math.min(a.part.box[3], b.part.box[3]) - Math.max(a.part.box[1], b.part.box[1]); if (h > 55) e.push(`giunto aperto fra ${a.part.num} e ${b.part.num}`); } if (b.b === a.b + 1 && b.a === a.a && !Kit.clash(a.part, b.part, T, [0, 0, -1])) { const h = Math.min(a.part.box[2], b.part.box[2]) - Math.max(a.part.box[0], b.part.box[0]); if (h > 55) e.push(`giunto aperto fra ${a.part.num} e ${b.part.num}`); } } });
  // magneti: quattro per cella intera, a 26 mm, diametro giusto, in uno strato sotto la griglia e chiusi dal fondo
  if (p.magOn) { const r = (p.magD + p.magPlay) / 2, seats = by[solid - 1].flatMap(q => q.shape.filter(r => G.area(r) < 0)).map(h => ({ b: G.bbox([h]), h })).filter(x => Math.abs(x.b[2] - x.b[0] - 2 * r) < .05 && Math.abs(x.b[3] - x.b[1] - 2 * r) < .05).map(x => [(x.b[0] + x.b[2]) / 2, (x.b[1] + x.b[3]) / 2]), full = holes.filter(h => h.w + h.d === 84);
    for (const h of full) for (const sx of [-13, 13]) for (const sy of [-13, 13]) if (!seats.some(s => G.dist(s, [h.c[0] + sx, h.c[1] + sy]) < .03)) { e.push('magnete assente'); break; }
    const extra = p.scrOn && Math.abs(p.headD + .3 - 2 * r) < .06; if (!extra && seats.length !== full.length * 4) e.push(`magneti ${seats.length} per ${full.length} celle`);
    const deep = by.slice(0, solid).filter(l => l.some(q => full.length && G.inside([foot(0, ...full[0].c, 42, 42)], [full[0].c[0] + 13, full[0].c[1] + 13]) && !G.inside(q.shape, [full[0].c[0] + 13, full[0].c[1] + 13]) && G.inside([q.shape.find(r => G.area(r) > 0)], [full[0].c[0] + 13, full[0].c[1] + 13]))).length * T, says = M.alerts.some(a => a[1] === 'I magneti sporgono'); if (full.length && says !== deep + lift < p.magH - .01) e.push(`magneti alti ${p.magH} in sede da ${deep}, avviso ${says}`); }
  // i numeri incisi sopra restano sotto lo strato seguente
  const over = all.map(s => G.offset(s, p.gap / 2 + .02, 'miter')); for (const q of M.parts) if (q.label && !q.flip) for (const l of q.label.lines) for (const v of l) if (!G.inside(over[q.k + 1] || [], v)) { e.push('numero visibile ' + q.num); break; }
  if (want.fits && D.out.length && M.grid.tiles[0].some(t => D.out.includes(t.part) && Math.max(t.part.box[2] - t.part.box[0], t.part.box[3] - t.part.box[1]) > 105)) e.push('piastre troppo grandi per il foglio');
  if (!!want.apart !== M.alerts.some(a => a[1] === 'Base divisa in più parti')) e.push('parti separate non segnalate'); return e;
}
for (const [ci, { model, o, want, name }] of cases.entries()) {
  if (ci % NS !== SH || !name.includes(only)) continue; done++; const e = [], t0 = performance.now(), id = q => q.num + ':' + q.id; let M, D;
  try {
    if (want.tri) Fette.set(Float64Array.from(want.tri()), name);
    M = Modelli.build({ ...Modelli.defaults(model), ...(o.sheetW ? { bedW: o.sheetW, bedH: o.sheetH || 400 } : {}), ...o }); D = Fogli.compose(M); const q = M.qa, p = M.p, T = p.T, k = p.kerfOn ? p.kerf : 0;
    { const made = new Set(); for (const s of M.steps) { for (const x of s.items) if (x.bring && !made.has(x.bring)) e.push('gruppo ' + x.bring + ' posato prima di montarlo: ' + s.title); for (const x of s.items) if (x.bench) made.add(x.bench); } }
    for (const x of ['bodies', ...(want.foot && M.alerts.some(a => a[1] === 'Pareti sottili') ? [] : ['thin']), ...(want.panel && !p.back || want.apart || want.alone ? [] : ['orphan']), 'missing']) if (q[x].length) e.push(x + ' ' + q[x].slice(0, 6).map(id));
    if (q.joints.length) e.push('incastri ' + q.joints.slice(0, 5).map(j => `${id(j.a)}-${id(j.b)}${j.missing ? ' assente' : ' ' + [j.depthA, j.depthB, j.rest].map(v => v && v.toFixed(1))}`).join('; '));
    if (q.clashes.length) e.push('urti ' + q.clashes.slice(0, 5).map(c => `${id(c.a)}-${id(c.b)} ${c.w.toFixed(1)}`).join('; '));
    if (q.blocked.length) e.push('montaggio ' + q.blocked.slice(0, 5).map(c => `${id(c.part)} da ${id(c.by)}`).join('; '));
    if (p.base !== 'no' && !want.panel && q.balance.margin < q.need) e.push('equilibrio ' + q.balance.margin.toFixed(1));
    if (D.out.length && !want.foot && Math.min(D.area.W, D.area.H) >= 400) e.push('fuori foglio ' + D.out.map(id));
    // il kerf sposta ogni contorno di metà: le misure del pezzo tagliato crescono di un kerf, quelle dei fori calano di un kerf
    for (const d of D.docs) for (const i of d.items) if (i.closed && i.part.cut !== i.part.shape) { const s = i.layer === 'EXT' ? 1 : -1, a = Geo.bbox([i.pts]), r = i.part.shape.filter(r => Math.sign(Geo.area(r)) === s); if (s > 0) { const ang = d.parts.find(x => x.part === i.part).angle % 90; if (!ang) { const b = Geo.bbox(r), w = [a[2] - a[0], a[3] - a[1]].sort((x, y) => x - y), v = [b[2] - b[0], b[3] - b[1]].sort((x, y) => x - y); if (w.some((x, n) => x < v[n] + k - .03 || x > v[n] + k * 3.1 + .03)) e.push(`kerf ${id(i.part)} ${w} contro ${v}`); } } }
    // i pezzi stanno nel foglio, senza toccarsi e senza autointersezioni
    for (const d of D.docs) {
      const ext = d.items.filter(i => i.layer === 'EXT').map(i => ({ i, b: Geo.bbox([i.pts]), in: d.items.filter(x => x.layer === 'INT' && x.part === i.part).map(x => x.pts) }));
      for (const x of ext) { if (x.b[0] < p.spacing - .6 || x.b[1] < p.spacing - .6 || x.b[2] > d.W - p.spacing + .6 || x.b[3] > d.H - p.spacing + .6) e.push('margine ' + id(x.i.part)); if (!simple(x.i.pts)) e.push('contorno intrecciato ' + id(x.i.part)); }
      for (let a = 0; a < ext.length; a++) for (let b = a + 1; b < ext.length; b++) {
        const A = ext[a], B = ext[b], g = p.spacing; if (A.b[0] > B.b[2] + g || B.b[0] > A.b[2] + g || A.b[1] > B.b[3] + g || B.b[1] > A.b[3] + g) continue;
        const sub = A.i.pts.filter(v => v[0] > B.b[0] - g && v[0] < B.b[2] + g && v[1] > B.b[1] - g && v[1] < B.b[3] + g); let m = 1 / 0; for (const v of sub) m = Math.min(m, Geo.toEdge([B.i.pts], v));
        if (m < g - .12) e.push(`distanza ${id(A.i.part)}-${id(B.i.part)} ${m.toFixed(2)}`); if (sub.length && Geo.inside([B.i.pts, ...B.in], sub[0])) e.push(`sovrapposti ${id(A.i.part)}-${id(B.i.part)}`);
      }
    }
    if (want.ruler) e.push(...rulerCheck(M, D, want)); if (p.numbers && !want.box && !want.panel && !want.mandala && !want.monument && M.unnumbered.length > 2) e.push('senza numero ' + M.unnumbered.map(id));
    for (const u of M.parts) { if (u.label) for (const l of u.label.lines) for (const v of l) if (!Geo.inside(u.shape, v)) { e.push('numero fuori ' + id(u)); break; } if (!want.ruler) for (const m of u.marks) for (const v of m) if (!Geo.inside(u.shape, v)) { e.push('incisione fuori ' + id(u)); break; } }
    if (want.box) {                              // prova indipendente dai controlli del motore: nessun punto dello spazio sta in due lastre
      const hard = M.parts.filter(q => !q.bend), lo = [0, 1, 2].map(i => Math.min(...hard.map(q => q.box3[i][0]))), hi = [0, 1, 2].map(i => Math.max(...hard.map(q => q.box3[i][1]))); let r = 7 + ci; const rn = () => (r = r * 16807 % 2147483647) / 2147483647;
      const held = P => hard.filter(q => { if (q.box3.some((b, i) => P[i] < b[0] || P[i] > b[1])) return false; const d = Kit.v3.sub(P, q.frame.o); return Math.abs(Kit.v3.dot(d, q.frame.n)) < T / 2 - .06 && Geo.inside(q.shape, Kit.to2(q.frame, P)) && Geo.toEdge(q.shape, Kit.to2(q.frame, P)) > .08; });
      for (let i = 0; i < 1500; i++) { const q = hard[i % hard.length], b = q.box, P = Kit.to3(q.frame, i % 3 ? [b[0] + (b[2] - b[0]) * (i % 2 ? rn() : rn() < .5 ? rn() * .06 : 1 - rn() * .06), b[1] + (b[3] - b[1]) * rn()] : [b[0] + (b[2] - b[0]) * rn(), b[1] + (b[3] - b[1]) * (rn() < .5 ? rn() * .06 : 1 - rn() * .06)], (rn() - .5) * T * .95), h = held(P); if (h.length > 1) { e.push('stesso spazio ' + h.map(id)); break; } }
      const V = M.parts.reduce((s, q) => s + q.area, 0) * T, prod = a => a[0] * a[1] * a[2]; if (want.solid) { const w = prod(want.solid) - prod(want.cavity); if (Math.abs(V / w - 1) > 1e-3) e.push(`volume ${V.toFixed(0)} atteso ${w.toFixed(0)}`); }
      if (model === 'vassoio' && lo[1] < -.02) e.push('sponde sotto il fondo ' + lo[1].toFixed(2));
      for (const j of M.joints) if (j.out) { const r = joint(M, j); if (r.bad.length) e.push(`giuntura ${id(j.a)}-${id(j.b)}: ${r.bad[0]}`); mitred += r.seen; }
      if (want.size) [0, 1, 2].forEach(i => { if (Math.abs(hi[i] - lo[i] - want.size[i]) > .02) e.push(`misura ${i}: ${(hi[i] - lo[i]).toFixed(2)} attesa ${want.size[i]}`); });
    }
    if (want.foot) e.push(...gridCheck(M, D, want));
    const placed = D.docs.reduce((s, d) => s + d.parts.length, 0); if (placed + Fogli.many(M) * D.out.length !== Fogli.many(M) * M.parts.length) e.push('pezzi persi');
    if (want.panel) { const f = Quadro.fit(p); // da dietro in avanti ogni strato regge per intero il successivo; davanti si vede quello che è stato composto
      const G = Geo, by = []; for (const q of M.parts) (by[q.k + 1] ||= []).push(...q.shape); const L = by.filter(Boolean), O = Quadro.outline(f), W = G.bbox(L[0]), free = Quadro.parse(p.scene).some(o => !o.u);
      if (!free) for (let i = 1; i < L.length; i++) { const d = G.diff(L[i], G.offset(L[i - 1], .06, 'round', .02)); if (d.length && G.areaOf(d) > .5) e.push('strato ' + i + ' sporge di ' + G.areaOf(d).toFixed(1) + ' mm²'); }
      if (p.back || p.frameOn || HANG.includes(p.shape)) if (Math.abs(W[2] - W[0] - p.width) > .03 || Math.abs(W[3] - W[1] - f.height) > .03) e.push('misure ' + W); if (G.areaOf(G.diff(L.flat().length ? G.union(...L) : [], G.offset(O, .05))) > .5) e.push('fuori dal quadro');
      for (const o of Quadro.parse(p.scene)) Quadro.place(o, f).forEach((s, i) => { const k = Math.min(p.layers, Math.min(p.layers, o.l) + i), core = G.offset(G.inter(s, O), -p.thin * .6).filter(r => G.area(r) > 0), have = (by[k] || []).length ? by[k] : [], miss = core.length ? G.diff(G.inter(G.offset(G.inter(s, O), -p.thin * .6), O), have) : []; if (miss.length && G.areaOf(miss.filter(r => G.area(r) > Math.max(6, p.thin * p.thin * 1.5))) > 1) e.push('manca ' + o.s + ' nello strato ' + k); });
      if (HANG.includes(p.shape)) {              // il foro passa per tutti gli strati che hanno l'anello, tondo e del diametro chiesto; intorno resta materiale
        const hole = O.filter(r => G.area(r) < 0).filter(r => Math.abs(-G.area(r) / (Math.PI * p.hole * p.hole / 4) - 1) < .02)[0], core = hole && G.offset([hole.slice().reverse()], -.05);
        if (!hole) e.push('foro assente'); else { if (L.some(s => { const x = G.inter(s, core); return x.length && G.areaOf(x) > .02; })) e.push('foro coperto'); const ear = G.diff(G.offset([hole.slice().reverse()], 2.3), G.offset([hole.slice().reverse()], .1)); for (const s of p.frameOn ? L : [L[0]]) { const d = G.diff(ear, s); if (d.length && G.areaOf(d) > .1) { e.push('anello troppo sottile'); break; } } }
        if (p.shape === 'ball') { const B = Quadro.outline(f), b = G.bbox(G.inter(B, [G.rect(-1e3, -1e3, 1e3, -f.height / 2 + p.width / 2)])); if (Math.abs(b[2] - b[0] - p.width) > .03 || Math.abs(b[3] - b[1] - p.width / 2) > .03) e.push('pallina non tonda'); }
      }
      for (const q of M.parts) if (q.marks.length && q.flip) e.push('guida sul rovescio ' + id(q));
      if (/assente/.test(p.scene) !== M.notes.some(n => /non sono più/.test(n[0]))) e.push('immagine assente non segnalata');
    }
    if (want.mandala) { e.push(...mandala(M, p)); if (p.diam >= 100 && p.diam <= 400 && M.unnumbered.length) e.push('senza numero ' + M.unnumbered.map(id)); }
    if (want.monument) {                          // ogni fessura chiusa ha materiale tutt'intorno; la misura chiesta c'è, o l'aumento è segnalato; pochi pezzi restano senza numero
      const G = Geo, open = new Set(); for (const j of M.joints) if (j.type === 'tab') { const B = M.on(j.b, j.l), c = G.add(B.p, G.mul(B.d, j.t)), n = G.perp(B.d); for (const s of [-1, 1]) for (const u of [-.45, 0, .45]) if (!G.inside(j.b.shape, G.add(c, G.add(G.mul(B.d, u * j.h), G.mul(n, s * (j.l.w / 2 + M.wall * .7)))))) open.add(id(j.a) + ' in ' + id(j.b)); } if (open.size) e.push('fessura vicina al bordo: ' + [...open].slice(0, 4));
      const top = Math.max(...M.parts.map(q => q.box3[1][1])), body = M.parts.filter(q => q !== M.parts.find(b => b.id === 'base')), ax = want.monument === 'height' ? 1 : 0, size = ax ? top : Math.max(...body.map(q => q.box3[0][1])) - Math.min(...body.map(q => q.box3[0][0])); if (size < p[want.monument] * .93 || !M.notes.length && size > p[want.monument] * 1.09) e.push('misura ' + size.toFixed(1)); if (M.unnumbered.length > M.parts.length * .4 && !M.notes.length) e.push('senza numero ' + M.unnumbered.length);
    }
    if (want.tri) {
      const L = M.parts.filter(q => q.group === 'layer'), n = new Set(L.map(q => q.k)).size, vol = L.reduce((s, q) => s + q.area, 0) * T;
      if (want.layers && n !== want.layers) e.push(`strati ${n}`); if (want.parts && M.parts.length !== want.parts) e.push(`pezzi ${M.parts.length}`);
      if (want.volume && Math.abs(vol / want.volume - 1) > .012) e.push(`volume ${vol.toFixed(0)} atteso ${want.volume.toFixed(0)}`);
      if (want.size) for (let i = 0; i < 3; i++) { const ax = [0, 2, 1][i], lo = Math.min(...L.map(q => q.box3[ax][0])), hi = Math.max(...L.map(q => q.box3[ax][1])); if (Math.abs(hi - lo - want.size[i]) > .05) e.push(`misura ${i}: ${(hi - lo).toFixed(2)}`); }
      if (want.holes && L.some(q => q.shape.length !== 1 + want.holes)) e.push('fori mancanti'); if (want.note && !M.notes.length) e.push('superficie aperta non segnalata'); if (!want.note && M.notes.length) e.push('avviso inatteso ' + M.notes);
    }
  } catch (x) { e.push(x.stack.split('\n').slice(0, 3).join(' ')); }
  if (e.length) fail++; if (e.length || all) console.log((e.length ? 'KO ' : 'ok ') + name + (e.length ? '\n     ' + e.join('\n     ') : ` ${M.parts.length} pezzi, ${D.docs.length} fogli, ${Math.round(performance.now() - t0)} ms`));
}
// Controlli che devono fallire: se il motore non vede l'errore, il collaudo non vale nulla
if (!SH && !only) {
  const G = Geo, M0 = () => Modelli.build(Modelli.defaults('trex')), say = (n, c) => { if (!c) { fail++; console.log('KO errore non rilevato: ' + n); } }; done++;
  let M = M0(); const r = M.parts.find(q => q.id === 'rib4'); r.shape = r.full; say('costola senza fessura', (q => q.clashes.length && q.joints.length)(Kit.check(M)));
  M = M0(); M.steps.reverse(); say('ordine di montaggio sbagliato', Kit.check(M).blocked.length);
  M = M0(); const l = M.parts.find(q => q.id === 'legL'), b = l.box; l.shape = G.diff(l.shape, [G.rect(b[0] - 1, b[1] + 60, b[2] + 1, b[1] + 62)]); say('zampa spezzata', Kit.check(M).bodies.includes(l));
  M = Modelli.build({ ...Modelli.defaults('trex'), base: 'no' }); say('modello che si rovescia', M.qa.balance.margin < M.qa.need);
  const S = o => Modelli.build({ ...Modelli.defaults('scatola'), ...o }), part = (M, k) => M.parts.find(q => q.id === k);
  M = S({ lid: 'closed' }); const w = part(M, 'left'); w.shape = w.full; say('fianco senza dita', (q => q.clashes.length && q.joints.length)(Kit.check(M)));
  M = S({ cols: 2 }); const d = part(M, 'col0'), bb = d.box; d.shape = [G.rect(bb[0] + 3, bb[1] + 3, bb[2] - 3, bb[3])]; say('divisore senza linguette', Kit.check(M).joints.length);
  M = S({ lid: 'pin' }); M.steps[1].items.push(M.steps[1].items.splice(3, 1)[0]); say('coperchio su perni infilato per ultimo', Kit.check(M).blocked.length);
  M = Modelli.build({ ...Modelli.defaults('cassetti'), copies: 2, sheetW: 900, bedW: 900 }); say('copie mancanti', Fogli.compose(M).docs.reduce((s, d) => s + d.parts.length, 0) === 2 * M.parts.length);
  { const g = Griglia.parse('*:*|*:*|*:*'), P = { ...Modelli.defaults('divisori'), width: 301, depth: 201 }, at = () => Modelli.build({ ...P, grid: Griglia.text(g) }).plan; Griglia.width(g, 1, 70, at().room[0]); say('quota scritta', Math.abs(at().cells[1].w - 70) < .01 && Math.abs(at().cells[0].w - at().cells[2].w) < .01);
    Griglia.splitRow(g, 0, 0); Griglia.depth(g, 0, 1, 55, at().room[1][0]); say('profondità scritta', Math.abs(at().cells[1].d - 55) < .01 && at().cells.length === 4); Griglia.width(g, 0, 9999, at().room[0]); say('quota oltre il limite', at().cells.every(c => c.w >= 7.99)); Griglia.width(g, 2, 50, at().room[0]); const w = i => at().cells.find(c => c.i === i).w; say('tutte fissate: il resto va alla vicina', Math.abs(w(2) - 50) < .01 && Math.abs(w(0) + w(1) + w(2) + 12 - 300) < .01); Griglia.remove(g, 1, 0); say('scomparto eliminato', at().grid.length === 2);
    M = Modelli.build({ ...P, grid: '*:*|*:*|*:*', sFront: false, sBack: false, sLeft: false, sRight: false }); say('divisore isolato', M.qa.orphan.length && M.notes.length); }
  M = Modelli.build({ ...Modelli.defaults('vassoio'), shape: 'poly', sides: 8 }); const w0 = part(M, 'wall0'), j0 = M.joints.find(j => j.a === w0 && j.b.id === 'wall1'); w0.shape = G.offset(w0.shape, -.4, 'miter'); say('giuntura inclinata con vuoto', joint(M, j0).bad.length);
  say('scomparti scritti a mano', JSON.stringify([Scatole.list('40 60 *'), Scatole.list('40,5 60'), Scatole.list('1,2,3')]) === '[[40,60,null],[40.5,60],[1,2,3]]');
  // viti: il dado sta dopo il materiale scelto, la vite lo attraversa; vite corta = nessuna vite e segnalazione
  for (const [screw, screwL, nutBack, T] of [['M3', 12, 3, 5], ['M3', 16, 6, 5], ['M2.5', 10, 2.5, 4.3], ['M4', 20, 5, 6], ['M5', 25, 6, 7]]) {
    M = S({ lid: 'closed', joint: 'bolt', screw, screwL, nutBack, T, wall: 2 }); const s = Scatole.SCREWS[screw], bo = M.bolt, side = part(M, 'left');
    say(`viti ${screw} × ${screwL} montate`, bo && bo.n >= 8 && !bo.minT && screwL >= bo.need && !M.qa.thin.length);
    // nel fianco, parallele allo spigolo: davanti al dado passa solo la vite (s.d + .2), poi la tasca del dado (s.nut + .2), poi di nuovo la vite fino alla punta
    const j = M.joints.find(j => j.a.id === 'front' && j.b === side), L = M.on(side, j.l); let e = G.perp(L.d); if (G.dot(G.sub(G.centroid(side.shape), L.p), e) < 0) e = G.mul(e, -1);
    const gaps = u => { const iv = G.intervals(side.shape, G.add(L.p, G.mul(e, u)), L.d); return iv.slice(1).map((v, i) => v[0] - iv[i][1]); }, has = (u, w) => gaps(u).some(g => Math.abs(g - w) < .02);
    const n0 = T / 2 + nutBack, deep = screwL - T / 2 + .5;
    say(`viti ${screw}: materiale davanti al dado`, has(n0 - .3, s.d + .2) && !has(n0 - .3, s.nut + .2));
    say(`viti ${screw}: tasca del dado`, has(n0 + s.h / 2, s.nut + .2) && !has(n0 + s.h + .3, s.nut + .2));
    say(`viti ${screw}: punta`, has(deep - .3, s.d + .2) && !has(deep + .3, s.d + .2));
  }
  M = S({ joint: 'bolt', screw: 'M3', screwL: 8, nutBack: 3, T: 3 }); say('vite troppo corta', M.bolt.L < M.bolt.need && !M.bolt.n);
  M = S({ joint: 'bolt', screw: 'M3', screwL: 12, nutBack: 1, T: 3 }); say('poco materiale davanti al dado', M.bolt.back < M.bolt.backMin);
  M = S({ joint: 'bolt', screw: 'M4', T: 3 }); say('lastra sottile per la vite', M.bolt.minT && !M.bolt.n);
  { const R = o => Modelli.build({ ...Modelli.defaults('righello'), zero: 'edge', ...o }), want = { top: Array.from({ length: 300 }, (_, i) => i + 1) }, bad = f => { const m = R(); f(m); return rulerCheck(m, Fogli.compose(m), want).length; };
    say('righello giusto respinto', !bad(() => {})); say('tacca spostata di un centesimo', bad(m => { m.parts[0].marks[40].forEach(v => v[0] += .01); })); say('bordo dello zero spostato', bad(m => { m.parts[0].shape = m.parts[0].shape.map(r => r.map(v => [v[0] < 1 ? .02 : v[0], v[1]])); })); say('tacca mancante', bad(m => m.parts[0].marks.shift()));
    const D = Fogli.compose(R({ bedW: 200, bedH: 200 })); say('righello più lungo della macchina', D.big.length === 1 && !Fogli.compose(R({ bedW: 200, bedH: 200, split: true, piece: 150 })).out.length); }
  { const m = o => JSON.stringify(Modelli.build({ ...Modelli.defaults('mandala'), ...o }).parts[0].shape); say('semi diversi, mandala diversi', new Set([1, 2, 3, 4, 5, 6].map(seed => m({ seed }))).size === 6); say('stili diversi, mandala diversi', new Set(STY.map(style => m({ style }))).size === STY.length); }
  // elemento solo sul suo strato: sotto non lascia traccia; senza legno sotto viene segnalato, con altro legno sotto si incolla lì
  { const Q = (u, o = {}) => Modelli.build({ ...Modelli.defaults('quadro'), layers: 4, scene: JSON.stringify([['disc', 4, 0, 0, .4, 0, 1, 1, ...u], ...(o.more || [])]), ...o.p }), on = (M, k) => M.parts.some(q => q.k === k && G.inside(q.shape, [0, 0])), all = M => [0, 1, 2, 3].map(k => +on(M, k)).join('');
    say('elemento anche sotto', all(Q([])) === '1111' && all(Q([1])) === '1111' && !Q([]).qa.orphan.length); say('elemento solo sul suo strato', all(Q([0])) === '0001'); say('elemento senza legno sotto', Q([0]).qa.orphan.length === 1);
    const M = Q([0], { more: [['disc', 3, 0, 0, .3, 0, 1, 1]] }); say('elemento appoggiato su un altro', all(M) === '1111' && !M.qa.orphan.length && G.areaOf(M.parts.find(q => q.k === 1 && G.inside(q.shape, [0, 0])).shape) < G.areaOf(M.parts.find(q => q.k === 3 && G.inside(q.shape, [0, 0])).shape) * .6);
    const c = Q([0], { p: { scene: '[["disc",4,-0.4,0,0.4,0,1,1,0]]' } }); say('elemento attaccato alla cornice', !c.qa.orphan.length && c.parts.filter(q => q.k === 3).length === 1 && c.parts.filter(q => q.k < 3 && q.k >= 0).every(q => !G.inside(q.shape, [-60, 0])) && c.parts.some(q => q.k === 3 && G.inside(q.shape, [-60, 0])));
    say('spunta salvata nel testo', Quadro.text(Quadro.parse('[["disc",4,0,0,0.4,0,1,1,0],["fir",2,0,0,0.4,0,1,1]]')) === '[["disc",4,0,0,0.4,0,1,1,0],["fir",2,0,0,0.4,0,1,1]]'); }
  // libreria: ogni sagoma è disegnabile, centrata, alta 1, con contorni semplici
  for (const s of Libreria.list()) { const g = Libreria.get(s.id), b = G.bbox(g.levels[0]); say('sagoma ' + s.id, g.levels[0].some(r => G.area(r) > 0) && g.levels[0].every(simple) && Math.abs(b[3] - b[1] - 1) < 1e-6 && Math.abs(b[0] + b[2]) < 1e-6 && g.ratio > .05 && Libreria.CATS.some(c => c[0] === s.cat)); }
  say('sagome senza doppioni', new Set(Libreria.list().map(s => s.id)).size === Libreria.list().length && Libreria.list().length > 350);
  // immagini: forme note disegnate punto per punto
  { const img = (w, h, f) => { const data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(f(x + .5, y + .5), (y * w + x) * 4); return { width: w, height: h, data }; }, grey = v => [v, v, v, 255], o = { kind: 'cut', src: 'dark', t: null, smooth: 0, detail: 1 }, near = (a, b, e = .02) => Math.abs(a / b - 1) < e;
    const disc = img(200, 100, (x, y) => grey(Math.hypot(x - 60, y - 40) < 30 ? 20 : 240)), a = Tracciato.trace(disc, o).levels[0], c = G.centroid(a); say('immagine: area del cerchio', a.length === 1 && near(G.areaOf(a), Math.PI * 225)); say('immagine: posizione, y in alto', Math.abs(c[0] - 30) < .1 && Math.abs(c[1] - 30) < .1);
    const hole = img(200, 200, (x, y) => { const r = Math.hypot(x - 100, y - 100); return grey(r < 80 && r > 40 ? 0 : 255); }), H = Tracciato.trace(hole, o).levels[0]; say('immagine: foro', H.length === 2 && near(G.areaOf(H), Math.PI * (1600 - 400))); say('immagine: buchi riempiti', Tracciato.trace(hole, { ...o, fill: true }).levels[0].length === 1);
    say('immagine: parti chiare', near(G.areaOf(Tracciato.trace(disc, { ...o, src: 'light' }).levels[0]), 5000 - Math.PI * 225)); const col = img(100, 100, (x, y) => Math.abs(x - 50) < 20 && Math.abs(y - 50) < 20 ? [200, 60, 60, 255] : [60, 130, 60, 255]); say('immagine: tutto tranne lo sfondo', near(G.areaOf(Tracciato.trace(col, { ...o, src: 'bg' }).levels[0]), 1600));
    const al = img(100, 100, x => [255, 255, 255, x < 50 ? 255 : 0]); say('immagine: trasparenza', Tracciato.clear(al) && !Tracciato.clear(col) && near(G.areaOf(Tracciato.trace(al, { ...o, src: 'alpha' }).levels[0]), 5000));
    const tones = img(300, 300, (x, y) => { const r = Math.hypot(x - 150, y - 150), k = v => Math.min(1, Math.max(0, v - r + .5)); return grey(255 - 70 * k(140) - 70 * k(90) - 90 * k(40)); }), R = Tracciato.trace(tones, { ...o, kind: 'relief', levels: 5, smooth: 1 }).levels; say('rilievo: tre toni anche se se ne chiedono cinque', R.length === 3 && [140, 90, 40].every((r, i) => near(G.areaOf(R[i]), Math.PI * r * r / 9, .03))); say('immagine vuota', !Tracciato.trace(img(50, 50, () => grey(255)), o).levels.length);
    say('sagoma salvata e riletta', Libreria.put({ id: 'uprova', name: 'Prova', levels: R }) && (t => { Libreria.drop('uprova'); return !Libreria.has('uprova') && Libreria.read(t) === 1 && Libreria.get('uprova').levels.length === 3; })(Libreria.text()));
    const m = Modelli.build({ ...Modelli.defaults('quadro'), scene: Quadro.text([{ s: 'uprova', l: 2, x: 0, y: 0, h: .8, r: 0, f: 1, k: 1 }]) }), at = k => m.parts.filter(q => q.k === k).length; say('rilievo su tre strati', at(0) === 2 && at(1) === 2 && at(2) === 2 && at(3) === 2 && at(4) === 1 && !m.qa.orphan.length); Libreria.drop('uprova');
    for (const bad of ['{', '{}', '{"laserkit":"libreria"}', 'null']) say('libreria non valida ' + bad, Libreria.read(bad) === -1); for (const e of [{ id: 'fir', name: 'x', levels: R }, { id: 'u1"><b', name: 'x', levels: R }, { id: 'u1', name: 'x', levels: [[[[0, 0], [1, 1], [NaN, 2]]]] }, { id: 'u1', name: 'x', levels: [] }, null]) say('sagoma non valida', !Libreria.put(e)); }
  // base Gridfinity: un'apertura stretta o un piede sospeso devono essere visti
  { const B = o => Modelli.build({ ...Modelli.defaults('gridfinity'), ...o }), top = m => m.parts[m.parts.length - 1], ok = m => !gridCheck(m, { out: [] }, {}).length; m = B({}); say('base Gridfinity corretta', ok(m)); top(m).shape = G.offset(top(m).shape, .15, 'miter'); say('aperture troppo strette', !ok(m)); m = B({}); top(m).shape = G.offset(top(m).shape, -.3, 'miter'); say('piede senza appoggio', !ok(m));
    const see = (o, s) => B(o).alerts.some(a => a[1] === s); say('avviso: appoggio impossibile sul piano', see({ T: 5, rest: 'floor' }, 'Appoggio cambiato')); say('avviso: appoggio impossibile sui bordi', see({ T: 2, rest: 'edge' }, 'Appoggio cambiato')); say('avviso: magneti sporgenti', see({ T: 2, magOn: true, magH: 6, magN: '1' }, 'I magneti sporgono')); say('avviso: magneti lontani', see({ T: 5, magOn: true }, 'Magneti lontani dal contenitore')); say('avviso: pareti sottili', see({ T: 3, rest: 'floor' }, 'Pareti sottili')); say('avviso: senza fondo le piastre si accostano', see({ cols: 9, rows: 9, bottom: false, sheetW: 200, sheetH: 200 }, 'Piastre solo accostate')); say('avviso: celle non riconosciute', see({ off: 'Z9' }, 'Celle non riconosciute')); say('nessun avviso con i valori iniziali', B({}).alerts.every(a => a[0] === 'ok') && !B({}).notes.length); }
  // macchina e foglio: il foglio si riduce all'area di lavoro e si gira se conviene; i pezzi troppo grandi per la macchina sono distinti
  { const a = Fogli.area, eq = (A, W, H, turn, cut) => A.W === W && A.H === H && A.turn === turn && A.cut === cut;
    say('foglio dentro la macchina', eq(a({ bedW: 600, bedH: 400, sheetOn: true, sheetW: 300, sheetH: 200 }), 300, 200, false, false));
    say('foglio da girare', eq(a({ bedW: 300, bedH: 600, sheetOn: true, sheetW: 500, sheetH: 250 }), 250, 500, true, false));
    say('foglio più grande della macchina', eq(a({ bedW: 300, bedH: 300, sheetOn: true, sheetW: 600, sheetH: 400 }), 300, 300, false, true));
    say('foglio disattivato', eq(a({ bedW: 400, bedH: 400, sheetOn: false, sheetW: 100, sheetH: 100 }), 400, 400, false, false));
    const B = o => Fogli.compose(Modelli.build({ ...Modelli.defaults('scatola'), width: 280, depth: 100, ...o }));
    let D = B({ bedW: 600, bedH: 400, sheetW: 200, sheetH: 200 }); say('pezzi più grandi del foglio ma non della macchina', D.out.length && !D.big.length);
    D = B({ bedW: 200, bedH: 200, sheetW: 600, sheetH: 400 }); say('pezzi più grandi della macchina', D.big.length && D.docs.every(d => d.W === 200 && d.H === 200));
    D = B({ bedW: 600, bedH: 400, sheetOn: false, sheetW: 100, sheetH: 100 }); say('foglio disattivato: conta la macchina', !D.out.length && D.docs[0].W === 600); }
  say('lettera senza disegno', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,-\'/&!?:+() ÀÈÉÌÒÙÇÑ'.split('').every(Testo.known));
}
if (!only && !mitred) { fail++; console.log('KO nessuna giuntura inclinata misurata'); } console.log('#' + done); process.exit(fail ? 1 : 0);
