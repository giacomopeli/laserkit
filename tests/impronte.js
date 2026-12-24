// Impronte: pezzi, controlli e fogli di ogni modello devono restare identici quando si tocca il motore solo per renderlo più veloce o leggibile.
// Uso: node tests/impronte.js            confronta con tests/impronte.json
//      node tests/impronte.js aggiorna   riscrive le impronte: solo dopo un cambiamento voluto dei risultati
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const { Modelli, Fogli, Fette } = require('../scripts/sorgenti.js').load(), file = path.join(__dirname, 'impronte.json');

// ogni modello con i valori iniziali, più i casi che passano per strade diverse del motore
const cases = [...Modelli.list.map(m => [m.id, {}]),
  ['trex', { sheetW: 300, sheetH: 200 }], ['auto', { kerfOn: false, copies: 3 }], ['scatola', { bedW: 200, bedH: 200 }], ['gradini', { sheetOn: false }],
  ['sagome', { shape: 'round', wallK: 'flex' }], ['sagome', { shape: 'heart', wallK: 'stack' }], ['lamelle', { copies: 2, numbers: false }],
  ['lamelle', { mode: 'hang', wave: 25 }], ['lanterna', { pattern: 'bubble' }], ['mandalastrati', { depth: 'dome' }], ['righello', { bedW: 200, split: true, piece: 150 }]];

// ai decimi di micron: gli ultimi decimali possono cambiare da un processore all'altro
const round = (k, v) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 + 0 : v;
function print(id, o) {
  const M = Modelli.build({ ...Modelli.defaults(id), ...o }), D = Fogli.compose(M), q = M.qa, n = p => M.parts.indexOf(p), h = crypto.createHash('sha1'), put = x => h.update(JSON.stringify(x, round));
  for (const p of M.parts) put([p.id, p.shape, p.marks, p.label, p.cut, p.box3, p.pieces]);
  put([M.joints.map(j => [j.type, n(j.a), n(j.b), !!j.ok]), q.bodies.map(n), q.thin.map(n), q.orphan.map(n), q.missing.map(n)]);
  put([q.clashes.map(c => [n(c.a), n(c.b), c.w]), q.blocked.map(c => [n(c.part), n(c.by)]), q.balance]);
  put([M.steps.map(s => [s.title, s.items.map(i => [n(i.part), i.dir])]), M.notes, M.unnumbered.map(n)]);
  put([D.docs.map(d => [d.W, d.H, d.items.map(i => [i.layer, n(i.part), i.pts]), d.parts.map(p => p.angle)]), D.out.map(n), D.big.map(n), D.cut, D.eng]);
  return h.digest('hex').slice(0, 16);
}

Fette.example(); const now = {}; for (const [id, o] of cases) now[id + ' ' + JSON.stringify(o)] = print(id, o);
if (process.argv.includes('aggiorna')) { fs.writeFileSync(file, JSON.stringify(now, null, 1) + '\n'); console.log(`Impronte: ${cases.length} riscritte`); process.exit(); }
const old = JSON.parse(fs.readFileSync(file, 'utf8')), bad = Object.keys(now).filter(k => now[k] !== old[k]);
bad.forEach(k => console.log(`KO ${k}: ${old[k] ? 'risultato cambiato' : 'impronta assente'}`));
console.log(`Impronte: ${cases.length} casi, ` + (bad.length ? `${bad.length} diversi` : 'tutti identici')); process.exit(bad.length ? 1 : 0);
