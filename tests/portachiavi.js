// Collaudo dei portachiavi a strati. Uso: node tests/portachiavi.js [filtro] [v = mostra tutto]
const part = require('./parti.js')(__filename, 'Portachiavi'); if (!part) return;
const fs = require('fs'), path = require('path'); globalThis.THREE = new Function('self', 'window', fs.readFileSync(path.join(__dirname, '..', 'src', 'librerie', 'three.min.js'), 'utf8') + ';return THREE')(globalThis, globalThis);
const { Geo: G, Kit, Modelli, Fogli, Libreria, Caratteri, Solidi } = require('../scripts/sorgenti.js').load(), arg = process.argv.slice(2), all = arg.includes('v'), only = arg.find(a => a !== 'v');
const cases = [], P = (o = {}, want = {}) => cases.push({ o, want }), ready = Modelli.get('portachiavi').fields[0].f[0].preset, STYLES = ['edge', 'cut', 'line'], PLATES = ['shape', 'round', 'oval', 'rect', 'hex'];
P(); for (const k in ready) P({ ...ready[k] });
for (const style of STYLES) for (const plate of PLATES) for (const layers of [1, 2, 3, 4]) P({ style, plate, layers, fig: layers % 2 ? 'paw' : 'fox' });
for (const style of STYLES) for (const plate of PLATES) for (const nameK of ['raise', 'cut', 'engrave']) { P({ style, plate, nameK, nameY: 0 }); P({ style, plate, nameK, fig: '', nameY: 0 }); }
Libreria.list().forEach((e, i) => { if (i % 3 === 0) P({ fig: e.id, style: STYLES[i / 3 % 3], names: 'Ada', size: 55 }); });
for (let a = 0; a <= 360; a += 30) { P({ ang1: a, fig: 'star5', nameOn: false }); P({ ang1: a, rings: '2', ang2: (a + 180) % 360, fig: 'fish' }); }
for (const names of ['Perché', 'àèìòùç ñü', 'Ångström', 'jgpqy', '0123456789', 'W', 'i', 'Zoë & Björn', "L'Aquila!", 'Emma, Leo, Giulia, Tommaso, Pia', 'A,,;B', 'Straße', 'M<b>x']) for (const nameK of ['raise', 'cut', 'engrave']) P({ names, nameK });
P({ names: Array.from({ length: 15 }, (_, i) => 'N' + i).join(',') }, { sets: 12, note: /Troppi nomi/ }); P({ names: 'Anna, Bea, Carla' }, { sets: 3 }); P({ names: ' , ;' }, { sets: 1 });
P({ size: 20 }); P({ size: 20, nameH: 4, layers: 4 }); P({ size: 200, nameH: 40, border: 15, layers: 4 }); P({ border: 1, thin: 3 }); P({ thin: 4, size: 30 }); P({ thin: .5 }); P({ T: 1.5 }); P({ T: 8 }); P({ line: 10, style: 'line' }); P({ hole: 15, ringW: 8, rings: '2' }); P({ hole: 1.5, ringW: 1.5 }); P({ ringW: 1.5, thin: 3 }, { note: /Legno attorno/ });
P({ nameR: 90 }); P({ nameR: -37, nameX: 60, nameY: 60 }); P({ nameX: 150, nameY: 150 }); P({ nameX: -150, nameY: -150, layers: 3 }); P({ space: -30, bold: 20 }); P({ space: 60 }); P({ nameH: 4 }, { note: /ingrossate/ }); P({ nameH: 60 }); P({ pad: .5, nameK: 'cut' }); P({ pad: 8, border: 12 });
P({ ratio: .4, plate: 'rect' }); P({ ratio: 4, plate: 'oval' }); P({ plate: 'round', rim: false }); P({ plate: 'round', fill: 30, figY: 40 }); P({ plate: 'hex', fill: 100, figY: -40 }); P({ rings: '0' }); P({ rings: '2', ang1: 90, ang2: 95 }, { note: /tralasciato/, rings: 1 }); P({ guide: false }); P({ kerfOn: false });
P({ fig: '', nameOn: false }, { note: /Scegli una figura/ }); P({ fig: 'manca' }, { note: /non è più/ }); P({ font: 'georgia' }, { note: /carattere/ });

const simple = r => { for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (G.dist(a, b) < 1e-7) return false; } if (r.length > 700) return true; const X = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); for (let i = 0; i < r.length; i++) for (let j = i + 2; j < r.length; j++) { if (!i && j === r.length - 1) continue; const a = r[i], b = r[i + 1], c = r[j], d = r[(j + 1) % r.length]; if (X(a, b, c) * X(a, b, d) < -1e-12 && X(c, d, a) * X(c, d, b) < -1e-12) return false; } return true; };
const area = s => s.length ? G.areaOf(s) : 0, sub = (a, b) => b.length ? G.diff(a, b) : a;
function check(M, want = {}) {
  const e = [], q = M.qa, p = M.p, id = o => o.id, sets = []; for (const o of M.parts) ((sets[o.set] ||= [])[o.k] ||= []).push(...o.shape);
  if (!M.parts.length) e.push('nessun pezzo'); if (q.bodies.length) e.push('spezzati ' + q.bodies.map(id)); if (q.orphan.length) e.push('senza colla ' + q.orphan.map(id)); if (q.missing.length) e.push('mai montati ' + q.missing.map(id)); if (q.thin.length) e.push('sottili ' + q.thin.map(id));
  if (sets.length !== (want.sets || sets.length)) e.push('portachiavi ' + sets.length); if (want.note ? !M.notes.some(n => want.note.test(n[0])) : M.notes.some(n => !/ingrossate|tralasciato|Legno attorno/.test(n[0]))) e.push('avvisi ' + JSON.stringify(M.notes));
  sets.forEach((L, s) => {
    L = Array.from(L); if (L.some(l => !l)) return e.push('strato vuoto'); for (let k = 1; k < L.length; k++) { const d = area(sub(L[k], G.offset(L[k - 1], .05, 'round', .02))); if (d > .3) e.push(`portachiavi ${s}, strato ${k} sporge di ${d.toFixed(2)} mm²`); }
    if (M.parts.filter(o => o.set === s && !o.k).length !== 1) e.push('fondo diviso'); if (L[0].flat().some(v => !Number.isFinite(v[0] + v[1]))) e.push('numeri non validi');
    const H = M.holes[s]; if (H.length !== (want.rings ?? +p.rings) && !M.notes.some(n => /tralasciato/.test(n[0]))) e.push('anelli ' + H.length);
    for (const h of H) { const core = [G.circle(h.c, p.hole / 2 - .03)], ear = G.diff([G.circle(h.c, p.hole / 2 + Math.max(p.ringW, p.thin) - .15)], [G.circle(h.c, p.hole / 2 + .03)]);
      L.forEach((l, k) => { if (area(G.inter(l, core)) > .02) e.push('foro coperto nello strato ' + k); const near = G.diff([G.circle(h.c, p.hole / 2 + p.thin - .1)], [G.circle(h.c, p.hole / 2 + .03)]), x = area(G.inter(l, near)); if (k && x > .1 && area(near) - x > .1) e.push('anello interrotto nello strato ' + k + ' ' + x.toFixed(2)); }); if (area(G.diff(ear, L[0])) > .1) e.push('legno attorno al foro mancante'); }
  });
  for (const o of M.parts) { if (!o.shape.every(simple)) e.push('contorno incrociato ' + o.id); if (o.marks.length && o.flip) e.push('incisione sul rovescio ' + o.id); if (o.hide && o.label && o.label.lines.flat().some(v => !G.inside(o.hide, v))) e.push('numero in vista ' + o.id); if (/[<>&]/.test(o.args[2])) e.push('nome non ripulito'); }
  if (p.nameOn && p.nameK === 'raise' && String(p.names).trim().length > 2 && M.panel.layers < 2) e.push('nome assente'); if (p.nameOn && p.nameK === 'engrave' && /\w/.test(p.names) && !M.parts.some(o => o.marks.length)) e.push('incisione assente');
  return e;
}
let bad = 0, done = 0, slow = 0, slowest = ''; const say = (n, ok) => { done++; if (!ok) { bad++; console.log('KO ' + n); } };
for (const [i, { o, want }] of cases.entries()) { if (!part.mine(i)) continue;
  const name = 'portachiavi ' + JSON.stringify(o); if (only && !name.includes(only)) continue; done++; let e, M; const t0 = performance.now();
  try { M = Modelli.build({ ...Modelli.defaults('portachiavi'), bedW: 1500, bedH: 1500, sheetW: 1500, sheetH: 1500, ...o }); const ms = performance.now() - t0; if (ms > slow) { slow = ms; slowest = name; } const D = Fogli.compose(M); e = check(M, want); if (D.out.length) e.push('fuori dal foglio'); if (D.docs.reduce((s, d) => s + d.parts.length, 0) !== M.parts.length) e.push('pezzi persi nei fogli'); if (i % 12 === 0 && Solidi) { if (Solidi.solids(M).length !== M.parts.length) e.push('solidi'); } }
  catch (x) { e = [x.stack.split('\n').slice(0, 3).join(' ')]; }
  if (e.length) bad++; if (e.length || all) console.log((e.length ? 'KO ' : 'ok ') + name + (e.length ? '\n     ' + [...new Set(e)].slice(0, 6).join('\n     ') : ` ${M.parts.length} pezzi, ${Math.round(performance.now() - t0)} ms`));
}
if (!only && part.first) {
  // misure: senza nome e senza anello il lato maggiore è quello chiesto
  const B = o => Modelli.build({ ...Modelli.defaults('portachiavi'), ...o }), box = M => { const b = M.parts[0].box; return [b[2] - b[0], b[3] - b[1]]; };
  for (const plate of PLATES) for (const size of [30, 60, 120]) { const w = box(B({ plate, size, nameOn: false, rings: '0' })); say(`misura ${plate} ${size}: ${w}`, Math.abs(Math.max(...w) - size) < .12); }
  const w = box(B({ plate: 'rect', ratio: 2.5, size: 80, nameOn: false, rings: '0' })); say('proporzioni della targhetta', Math.abs(w[0] / w[1] - 2.5) < .01);
  // errori che il collaudo deve vedere
  let M = B({}); M.parts[1].shape = M.parts[1].shape.map(r => r.map(v => [v[0] + 6, v[1]])); say('figura che sporge non vista', check(M).some(x => /sporge/.test(x)));
  M = B({}); M.parts[0].shape = M.parts[0].shape.filter(r => G.area(r) > 0); say('foro chiuso non visto', check(M).some(x => /foro coperto/.test(x)));
  M = B({}); M.holes[0][0].h = 2; M.parts[0].shape = G.diff(M.parts[0].shape, [G.circle(M.holes[0][0].c, 3.5)]); say('anello sottile non visto', check(M).some(x => /legno attorno/.test(x)));
  M = B({ names: 'A,B' }); M.joints = M.joints.filter(j => j.a.set !== 1); say('pezzo senza colla non visto', Kit.check(M).orphan.length);
  // lettere: tutte disegnate, diverse, con le minuscole vere
  const S = c => JSON.stringify(Caratteri.shape(c).rings), abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ßàèéìòùçñü&!?.,-+/()'; say('lettere uguali fra loro', new Set([...abc].map(S)).size === [...abc].length); say('lettera senza disegno', [...abc].every(Caratteri.known) && !Caratteri.known('字'));
  for (const c of abc) { const s = Caratteri.shape(c); say('lettera ' + c, s.rings.length && s.w > 0 && s.rings.every(simple)); } const lu = G.bbox(Caratteri.shape('Hx').rings); say('altezza delle maiuscole', Math.abs(lu[3] - 1.085) < .01 && Math.abs(lu[0]) < .01);
  // un carattere del computer finto: un rettangolo largo il doppio dell'altezza
  Caratteri.provider = () => { const width = 220, height = 120, data = new Uint8ClampedArray(width * height * 4); for (let y = 10; y < 110; y++) for (let x = 10; x < 210; x++) data[(y * width + x) * 4 + 3] = 255; return { width, height, data, base: 110, cap: 100 }; };
  const f = Caratteri.shape('Prova', 'georgia'), b = G.bbox(f.rings); say('carattere del computer ricalcato', !f.missing && Math.abs(b[3] - 1) < .01 && Math.abs(b[1]) < .01 && Math.abs(f.w - 2) < .02 && Math.abs(b[0]) < .001); M = B({ font: 'georgia' }); say('nome con carattere del computer', !check(M).length); Caratteri.provider = null;
}
part.end(done, bad, slow, slowest);
