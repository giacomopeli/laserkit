// Passaggio dal Web Worker alla pagina: per ogni modello, spedito e ricevuto, restano identici pezzi, controlli, fogli e file 3D.
// Uso: node tests/trasferimento.js
const fs = require('fs'), path = require('path');
globalThis.THREE = new Function('self', 'window', fs.readFileSync(path.join(__dirname, '..', 'src', 'librerie', 'three.min.js'), 'utf8') + ';return THREE')(globalThis, globalThis);
const { Trasferimento: X, Modelli, Fogli, Fette, Kit, Solidi, Libreria } = require('../scripts/sorgenti.js').load();
let done = 0, bad = 0; const say = (n, ok) => { done++; if (!ok) { bad++; console.log('KO ' + n); } };
const text = S => S.docs.map(d => Fogli.toSVG(d) + Fogli.toDXF(d)).join(), who = l => l.map(q => q.id).join();
const checks = M => JSON.stringify(Object.entries(M.qa).map(([k, v]) => [k, Array.isArray(v) ? v.length : v]));
const bent = q => [0, .5, 1].flatMap(k => (q.fold ? [q.bend, q.fold(k)] : [q.bend]).map(f => f([q.box[0] + (q.box[2] - q.box[0]) * k, q.box[1]], 1)));

Fette.example();
const cases = Modelli.list.map(m => [m.id, {}]);
for (const o of [{ shape: 'round', wallK: 'flex' }, { shape: 'rrect', wallK: 'flex', radius: 30 }, { shape: 'heart', wallK: 'flex', cap: 'lid' }]) cases.push(['sagome', o]);
cases.push(['scatola', { joint: 'bolt', T: 5, lid: 'hinge', cols: 3 }], ['trex', { sheetW: 200, sheetH: 200 }], ['auto', { copies: 2 }], ['portachiavi', { names: 'Anna, Luca' }]);
for (const [id, o] of cases) {
  const name = id + ' ' + JSON.stringify(o);
  try {
    const M = Modelli.build({ ...Modelli.defaults(id), ...o }), S = Fogli.compose(M), before = text(S), qa = checks(M), curves = JSON.stringify(M.parts.filter(q => q.bend).map(bent)), solid = id === 'fette' ? '' : Solidi.scad(M, q => q.id, 'x');
    const N = X.unpack(structuredClone(X.pack(M))), R = X.unpackSheets(structuredClone(X.packSheets(S, M)), N);
    say(name + ': fogli', text(R) === before && who(R.out) === who(S.out) && who(R.big) === who(S.big));
    say(name + ': controlli', checks(N) === qa && N.info === Modelli.get(id) && N.steps.every(s => s.items.every(i => i.bring || N.parts.includes(i.part))) && R.docs.every(d => d.parts.every(p => N.parts.includes(p.part))));
    say(name + ': pieghe', JSON.stringify(N.parts.filter(q => q.bend).map(bent)) === curves);
    if (solid) say(name + ': file 3D', Solidi.scad(N, q => q.id, 'x') === solid);
  } catch (e) { say(name + ' ' + e.stack.split('\n').slice(0, 2).join(' '), false); }
}
// immagini e modello 3D partono solo quando cambiano
let known = X.version(); say('niente da spedire', !Object.keys(X.context(known)).length);
Libreria.put({ id: 'uprova', name: 'Prova', levels: [[[[0, 0], [9, 0], [9, 9]]]] }); let c = structuredClone(X.context(known)); say('solo la libreria', Object.keys(c).join() === 'library');
Libreria.drop('uprova'); X.receive(c); say('immagine arrivata', Libreria.has('uprova')); known = X.version(); Libreria.drop('uprova'); X.receive(X.context(known)); say('immagine eliminata', !Libreria.has('uprova'));
known = X.version(); const n = Fette.mesh.n; Fette.clear(); say('modello 3D tolto', X.context(known).mesh === null); Fette.example(); c = structuredClone(X.context(known)); Fette.clear(); X.receive(c); say('modello 3D arrivato', Fette.mesh.n === n);
console.log(`Trasferimento: ${done} prove, ` + (bad ? bad + ' fallite' : 'tutte superate')); process.exit(bad ? 1 : 0);
