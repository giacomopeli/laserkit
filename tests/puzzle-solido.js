// Puzzle come modello 3D: le lastre coprono esattamente il puzzle, cornice e fondo stanno al loro posto, i solidi sono chiusi.
// Uso: node tests/puzzle-solido.js
const fs = require('fs'), path = require('path');
globalThis.THREE = new Function('self', 'window', fs.readFileSync(path.join(__dirname, '..', 'src', 'librerie', 'three.min.js'), 'utf8') + ';return THREE')(globalThis, globalThis);
const { Core, PuzzleSolido, Solidi, Geo: G } = require('../scripts/sorgenti.js').load();
const page = fs.readFileSync(path.join(__dirname, '..', 'src', 'puzzle', 'pagina.js'), 'utf8'), DEF = new Function('return ' + page.match(/const DEF = (\{.*?\});/)[1])();
let done = 0, bad = 0; const say = (n, ok) => { done++; if (!ok) { bad++; console.log('KO ' + n); } }, near = (a, b, e) => Math.abs(a - b) < e;

// un disegno: ellisse nera con una finestra bianca
const W = 300, H = 240, data = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x - 150) / 130, v = (y - 120) / 100, k = u * u + v * v < 1 && !(Math.abs(u) < .3 && Math.abs(v) < .3) ? 0 : 255; data.set([k, k, k, 255], (y * W + x) * 4); }
const image = Core.imageFromRGBA(data, W, H), cases = [];
for (const type of ['classic', 'hex', 'circular', 'celtic', 'voronoi']) for (const o of [{}, { base: true, numbers: true }, { frame: false, startTabs: true }, { kerfOn: true, kerfMode: 'separate', base: true, hole: 8, startTabs: true, stDir: 'in' }]) cases.push([{ type, ...o }]);
for (const type of ['classic', 'voronoi']) for (const o of [{}, { imgFrame: 'rect', base: true }, { imgUse: 'engrave' }, { imgVoids: '0.5,0.5' }]) cases.push([{ type, imgOn: true, w: 160, h: 130, ...o }, image]);
for (const [o, img] of cases) {
  const name = JSON.stringify(o), T = 3;
  try {
    const m = Core.generate({ ...DEF, ...o }, img || null); Core.compose(m); const before = JSON.stringify(m.faces.map(f => f.num)), M = PuzzleSolido.build(m, T), p = m.p;
    const pieces = M.parts.filter(q => q.id.startsWith('piece')), area = l => l.reduce((s, q) => s + q.area, 0), faces = m.faces.reduce((s, f) => s + f.area, 0);
    say(name + ': tutti i pezzi', pieces.length === m.faces.length && near(area(pieces) / faces, 1, .012)); say(name + ': il puzzle non cambia', JSON.stringify(m.faces.map(f => f.num)) === before);
    say(name + ': ogni pezzo intero', M.parts.every(q => q.shape.filter(r => G.area(r) > 0).length === 1));
    const frame = M.parts.find(q => q.id === 'frame'), base = M.parts.find(q => q.id === 'base'), low = p.frame && p.base ? T : 0; say(name + ': cornice e fondo', !!frame === p.frame && !!base === !!low && pieces.every(q => near(q.box3[1][0], low, 1e-9)) && (!base || base.box3[1][0] === 0));
    if (frame) { const over = pieces.reduce((s, q) => { const x = G.inter(q.shape, frame.shape); return s + (x.length ? Math.abs(G.areaOf(x)) : 0); }, 0); say(name + ': i pezzi non entrano nella cornice: ' + over.toFixed(2), over < 2); }
    if (p.numbers) say(name + ': numeri', pieces.filter(q => q.marks.length).length >= pieces.length * .8); if (img) say(name + ': disegno', pieces.some(q => q.paint.length));
    const S = Solidi.solids(M); say(name + ': solidi', S.length === M.parts.length && new DataView(Solidi.stl(M)).getUint32(80, true) > 100);
  } catch (e) { say(name + ' ' + e.stack.split('\n').slice(0, 3).join(' '), false); }
}
console.log(`Puzzle in 3D: ${done} prove, ` + (bad ? bad + ' fallite' : 'tutte superate')); process.exit(bad ? 1 : 0);
