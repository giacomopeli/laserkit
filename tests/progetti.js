// Progetti salvati: per ogni modello ciò che si salva è ciò che si rilegge, con immagini e modello 3D; i file rovinati non fanno danni.
// Uso: node tests/progetti.js
const { Progetto, Modelli, Fette, Libreria, Geo: G } = require('../scripts/sorgenti.js').load(); let done = 0, bad = 0;
const say = (n, ok) => { done++; if (!ok) { bad++; console.log('KO ' + n); } }, eq = (a, b) => { const s = o => JSON.stringify(Object.entries(o).sort((x, y) => x[0] < y[0] ? -1 : 1)); return s(a) === s(b); };
let z = 11; const q = () => (z = z * 16807 % 2147483647) / 2147483647;
const again = p => Progetto.read(Progetto.text(p)), diff = (a, b) => Object.keys(a).filter(k => a[k] !== b[k]).join();
for (const m of Modelli.list) {
  const def = Modelli.defaults(m.id), F = m.fields.flatMap(s => s.f); let r = again(def); say(`${m.id}: valori iniziali ${diff(def, r.settings || {})}`, !r.error && eq(def, r.settings));
  for (const f of F.filter(f => f.preset)) for (const k in f.preset) { const p = { ...def, ...f.preset[k] }; r = again(p); say(`${m.id} ${k}: ${diff(p, r.settings || {})}`, !r.error && eq(p, r.settings)); }
  for (let i = 0; i < 12; i++) {
    const p = { ...def, T: 1.5 + Math.round(q() * 80) / 20, kerfOn: q() < .5, bedW: 300 + Math.round(q() * 900) };
    for (const f of F) { const val = x => typeof x === 'function' ? x(p) : x; if (f.preset || f.act || f.fonts || f.lib || !(f.k in def)) continue; if (f.a !== undefined) { const a = val(f.a), b = val(f.sb || f.b), s = f.s || 1; p[f.k] = +(a + Math.round(q() * (b - a) / s) * s).toFixed(4); } else if (f.sw) p[f.k] = q() < .5; else if (f.opts || f.seg) { const l = (f.opts || f.seg).filter(x => x[0] !== null); p[f.k] = l[Math.floor(q() * l.length)][0]; } else if (f.text) p[f.k] = 'Però "è" <b> & 12'.slice(0, f.max || 40); }
    r = again(p); say(`${m.id} a caso ${i}: ${diff(p, r.settings || {})}`, !r.error && eq(p, r.settings));
  }
}
// immagini dell'utente: viaggiano solo quelle usate, e si riaprono dove non ci sono
const ring = [[[0, 0], [40, 0], [40, 30], [0, 30]]], img = id => ({ id, name: 'Prova <' + id + '>', levels: [ring] }); for (const id of ['uuno', 'udue', 'utre']) Libreria.put(img(id));
for (const [n, p] of [['quadro', { ...Modelli.defaults('quadro'), scene: '[["uuno",2,0,0,0.5,0,1,1],["fir",1,0,0,0.5,0,1,1,0]]' }], ['portachiavi', { ...Modelli.defaults('portachiavi'), fig: 'uuno' }]]) { const r = again(p); say(n + ': immagine nel progetto', r.images.length === 1 && JSON.stringify(r.images[0]) === JSON.stringify(img('uuno')) && eq(p, r.settings)); }
say('nessuna immagine se non serve', !Progetto.text(Modelli.defaults('quadro')).includes('images'));
// modello 3D: identico numero per numero, a 32 e a 64 bit
const F0 = Modelli.defaults('fette'); say('solido a fette senza file', again(F0).mesh === null); Fette.example(); const pos = Fette.mesh.pos, r64 = again(F0); say('modello 3D a 64 bit', r64.mesh.pos.length === pos.length && r64.mesh.pos.every((v, i) => v === pos[i]));
const f32 = Float64Array.from(pos, Math.fround); Fette.set(f32, 'vaso.stl'); const s32 = Progetto.text(F0), r32 = Progetto.read(s32); say('modello 3D a 32 bit', JSON.parse(s32).mesh.bits === 32 && r32.mesh.name === 'vaso.stl' && r32.mesh.pos.every((v, i) => v === f32[i]));
{ const layers = () => { const M = Modelli.build(F0); return M.parts.map(p => G.areaOf(p.shape).toFixed(6)).join(); }, a = layers(); Fette.clear(); Fette.set(r32.mesh.pos, r32.mesh.name); say('stessi strati dopo la riapertura', layers() === a); }
// file estranei o rovinati
for (const x of ['', '{', 'null', '[]', '{}', '{"app":"Puzzlaser","format":1,"settings":{}}', '{"app":"LaserKit","format":1,"model":"trex"}', '{"app":"LaserKit","format":1,"model":"trex","settings":"x"}']) say('file estraneo ' + x, /non è un progetto/.test(Progetto.read(x).error));
const J = o => Progetto.read(JSON.stringify({ app: 'LaserKit', format: 1, model: 'scatola', settings: {}, ...o })); say('versione più recente', /più recente/.test(J({ format: 2 }).error)); say('modello sconosciuto', /più recente/.test(J({ model: 'nave' }).error)); say('modello 3D rovinato', ['%%%', 'AAAA', ''].every(data => /rovinato/.test(J({ model: 'fette', mesh: { bits: 32, data } }).error)));
{ const d = Modelli.defaults('scatola'), r = J({ settings: { width: 'x', depth: null, cols: 2.6, lid: '<img src=x>', joint: '<b>', screw: { a: 1 }, model: 'trex', nuovo: 3, kerfOn: 'si' }, images: [null, { id: 'fir', name: 'x', levels: [ring] }, { id: 'u1', name: 'x', levels: [[[['a', 1]]]] }] }).settings; say('valori non validi scartati', eq({ ...d, cols: 3 }, r)); say('immagini non valide scartate', !J({ images: [null, { id: 'fir', name: 'x', levels: [ring] }, 3] }).images.length); say('BOM iniziale', !Progetto.read('\uFEFF' + Progetto.text(d)).error); }
console.log(`Progetti: ${done} prove, ` + (bad ? bad + ' fallite' : 'tutte superate')); process.exit(bad ? 1 : 0);
