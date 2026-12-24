// Ponticelli, montaggio animato e lista della spesa. Uso: node tests/officina.js
const fs = require('fs'), path = require('path');
const { Ponticelli, Montaggio, Spesa, Modelli, Fogli, Fette, Kit, Core, PuzzleSolido, Geo: G } = require('../scripts/sorgenti.js').load(), V = Kit.v3;
let done = 0, bad = 0; const say = (n, ok) => { done++; if (!ok) { bad++; console.log('KO ' + n); } }, near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
Fette.example(); const make = (id, o = {}) => Modelli.build({ ...Modelli.defaults(id), bedW: 1500, bedH: 1500, sheetW: 1500, sheetH: 1500, ...o });

/* ---- Ponticelli ---- */
const square = [[0, 0], [100, 0], [100, 60], [0, 60]], round = G.circle([0, 0], 30), length = l => G.lineLen(l);
for (const [name, ring] of [['rettangolo', square], ['cerchio', round], ['triangolo piccolo', [[0, 0], [14, 0], [0, 14]]]]) for (const width of [.3, .6, 2]) for (const kerf of [0, .15]) for (const step of [20, 90, 400]) {
  const b = Ponticelli.split(ring, { width, kerf, step }), total = G.lineLen(ring, true); if (b.whole) { say(name + ' troppo piccolo', total < 2 * (width + kerf + 4)); continue; }
  const cut = b.lines.reduce((s, l) => s + length(l), 0); say(`${name} ${width} ${kerf} ${step}: legno che resta`, near(total - cut, b.points.length * (width + kerf), 1e-3) && b.lines.length === b.points.length && b.points.length >= 1);
  say(`${name} ${width} ${kerf} ${step}: sul contorno`, b.lines.flat().every(v => G.toEdge([ring], v) < 1e-6));
}
{ const b = Ponticelli.split(square, { width: .6, kerf: .15, step: 60 }); say('lontano dagli angoli', b.points.every(p => square.every(c => G.dist(p, c) > 2))); }
for (const id of ['trex', 'scatola', 'lanterna', 'portachiavi', 'mandala', 'colosseo']) {
  const A = Fogli.compose(make(id)), M = make(id, { bridges: true, bridgeHoles: true }), B = Fogli.compose(M), n = B.docs.reduce((s, d) => s + d.bridges.length, 0), k = M.p.kerf;
  say(id + ': taglio accorciato dei soli ponticelli', near(A.cut - B.cut, n * (M.p.bridgeW + k), .02) && A.eng === B.eng && n >= M.parts.length); say(id + ': stessi posti', JSON.stringify(A.docs.map(d => d.parts.map(p => p.rings))) === JSON.stringify(B.docs.map(d => d.parts.map(p => p.rings))));
  say(id + ': ogni contorno esterno interrotto', B.docs.every(d => d.items.every(i => i.layer !== 'EXT' || !i.closed))); say(id + ': file esportati', B.docs.every(d => Fogli.toSVG(d).includes('<path') && Fogli.toDXF(d).endsWith('EOF\r\n')));
}
{ const M = make('trex', { bridges: true, bridgeSmall: 60 }), S = Fogli.compose(M), held = new Set(S.docs.flatMap(d => d.items.filter(i => i.layer === 'EXT' && !i.closed).map(i => i.part))); say('solo i pezzi piccoli', held.size > 0 && M.parts.every(q => held.has(q) === (Math.max(q.box[2] - q.box[0], q.box[3] - q.box[1]) <= 60))); }

/* ---- Montaggio animato ---- */
const page = fs.readFileSync(path.join(__dirname, '..', 'src', 'puzzle', 'pagina.js'), 'utf8'), DEF = new Function('return ' + page.match(/const DEF = (\{.*?\});/)[1])();
const puzzle = o => { const m = Core.generate({ ...DEF, ...o }); Core.compose(m); return PuzzleSolido.build(m, 3); };
const all = [...Modelli.list.map(m => [m.id, make(m.id)]), ['cassettiera col vano', make('cassetti', { tray: true })], ['scatola col vassoietto', make('scatola', { inner: 'tray', lid: 'book' })], ['serie chiusa', make('annidate')], ['puzzle', puzzle({ base: true })], ['puzzle da 300', puzzle({ type: 'voronoi', pieces: 300 })]];
for (const [name, M] of all) {
  const L = Montaggio.timeline(M), span = i => Math.max(...L.stage.map(b => b[i][1])) - Math.min(...L.stage.map(b => b[i][0])); L.reach = V.len([0, 1, 2].map(span)) + M.unit; const at = (q, t) => Montaggio.where(L, q, t);
  say(name + ': passi', L.steps.length === M.steps.length && L.steps.every((s, i) => s.end > s.start && (!i || s.start > L.steps[i - 1].end - 1e-9)) && L.length > 0 && L.length < 30 + 14 * M.steps.length);
  const end = M.parts.map(q => at(q, L.length + 1)); say(name + ': alla fine tutto al suo posto ' + M.parts.filter((q, i) => !end[i] || V.len(end[i].move) > 1e-6).map(q => q.id).slice(0, 4), end.every(e => e && V.len(e.move) < 1e-6 && !e.moving));
  let jump = 0, back = 0; const N = 240, was = new Map(); for (let i = 0; i <= N; i++) { const t = L.length * i / N; for (const q of M.parts) { const now = at(q, t), old = was.get(q); if (old && !now) back++; if (old && now) jump = Math.max(jump, V.len(V.sub(now.move, old.move))); was.set(q, now); } }
  say(name + ': i pezzi non spariscono', !back); say(`${name}: nessuno scatto (${jump.toFixed(0)} mm)`, jump < 5 * L.reach * (L.length / N) + 1); say(name + ': inquadratura', L.stage.length >= 1 && L.stage.flat(2).every(Number.isFinite));
}

/* ---- Lista della spesa ---- */
const names = M => Spesa.list(M, Fogli.compose(M)), has = (M, re, n) => names(M).some(r => re.test(r.name) && (n === undefined || r.n === n)), nx = String, it = (k, ...v) => k.replace(/\{(\d)\}/g, (_, i) => v[i]);
for (const [name, M] of all.slice(0, Modelli.list.length)) { const l = names(M); say(name + ': lista', /^Foglio/.test(l[0].name) && l[0].n >= 1 && l.every(r => !/\{\d\}|undefined|NaN/.test(Spesa.line(r, it, nx)))); }
say('viti e dadi', has(make('scatola', { joint: 'bolt', T: 5, lid: 'closed' }), /^Vite \{0\}/, make('scatola', { joint: 'bolt', T: 5, lid: 'closed' }).bolt.n)); say('copie', has(make('attrezzi', { handle: 'rod', copies: 3 }), /Tondino/, 3)); say('pomelli', has(make('cassetti', { pullD: 'knob' }), /Pomello/, 6)); say('magneti', has(make('gridfinity', { magOn: true }), /Magnete/, 48)); say('magneti spenti', !has(make('gridfinity'), /Magnete|Vite/));
say('lampada da tavolo', has(make('lamelle'), /Portalampada/, 1) && has(make('lamelle'), /Cavo/, 1) && !has(make('lamelle'), /sospensione/)); say('lampada sospesa', has(make('lamelle', { mode: 'hang' }), /sospensione/, 1)); say('fascette', has(make('poliedro'), /Fascetta/, 60) && !has(make('poliedro'), /Colla/)); say('anelli', has(make('portachiavi', { names: 'Anna, Luca', rings: '2' }), /Anello/, 4)); say('muro', has(make('mensola'), /tasselli/)); say('righello', !has(make('righello'), /Colla/)); say('nastro', has(make('quadro', { ...Modelli.get('quadro').fields[0].f[0].preset.ballfirs }), /Nastro/, 1));
console.log(`Ponticelli, montaggio e spesa: ${done} prove, ` + (bad ? bad + ' fallite' : 'tutte superate')); process.exit(bad ? 1 : 0);
