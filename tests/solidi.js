// Prove dei file 3D (STL, OpenSCAD, STEP) senza programmi CAD: le verifiche leggono i file come farebbe un importatore.
//  - ogni solido è chiuso: ogni spigolo è percorso una volta per verso (STL e STEP)
//  - il volume di ogni solido è quello della lastra: area del pezzo per spessore
//  - nello STEP ogni riferimento esiste, ogni faccia è piana e i suoi spigoli stanno sul piano
const fs = require('fs'), path = require('path'), { load } = require('../scripts/sorgenti.js');
globalThis.THREE = new Function('self', 'window', fs.readFileSync(path.join(__dirname, '..', 'src', 'librerie', 'three.min.js'), 'utf8') + ';return THREE')(globalThis, globalThis);
const { Modelli, Solidi, Fette, Geo } = load(), Q0 = Modelli.get('quadro').fields[0].f[0].preset;
let fail = 0, done = 0; const ko = (n, m) => { fail++; console.log('KO ' + n + ': ' + m); };

const casi = [['trex'], ['auto'], ['triceratopo'], ['stegosauro'], ['utilitaria'], ['pannelli'], ['eiffel'], ['bigben'], ['mole'], ['pagoda', { floors: 3 }], ['arco'], ['partenone'], ['colosseo'], ['pisa'], ['lamelle'], ['guscio'], ['lampstrati'], ['lanterna'], ['poliedro'], ['portachiavi'], ['cerniera'], ['cerniera', { sample: true }], ['scatola', { lid: 'hinge', cols: 3, rows: 2, pattern: 'hex', patternOn: 'all' }], ['scatola', { lid: 'closed', joint: 'bolt', T: 5 }], ['cassetti'],
  ['sagome', { shape: 'round', wallK: 'flex', cap: 'lid' }], ['sagome', { shape: 'rrect', wallK: 'flex', bends: '2', radius: 30 }], ['sagome', { sides: 6 }], ['impilabile', { pile: 3 }], ['incrociata'], ['gradini'], ['vassoio', { tilt: 30 }], ['vassoio', { tilt: -20 }], ['scatola', { inner: 'tray', lid: 'book' }], ['sagome', { shape: 'heart', wallK: 'stack' }], ['avvolta', { cols: 2 }], ['avvolta', { front: 'finger' }], ['casetta'], ['casetta', { roof: 'fix', pitch: 30 }], ['attrezzi'], ['leggio', { ledge: true }], ['dadi'], ['mensola'], ['annidate'], ['divisori'], ['gridfinity', { magOn: true, scrOn: true }], ['gridfinity', { cols: 6.5, rows: 5, split: 'hand', tileX: 3, tileY: 3, seam: 'dove', off: 'B2', offK: 'cut' }], ['quadro'], ['quadro', Q0.balldeer], ['quadro', { ...Q0.ballsnow, back: false }], ['mandala'], ['mandala', { style: 'geo', edge: 'round', hang: 'ring' }], ['mandalastrati'], ['mandalastrati', { depth: 'bowl', layers: 4 }], ['mandalastrati', { depth: 'dome', layers: 4, hang: 'hole' }], ['fette'], ['righello', { zero: 'edge', holeOn: true, round: true }], ['righello', { length: 1000, split: true }], ['squadra'], ['squadra', { shape: 'ell' }], ['goniometro', { window: true }], ['goniometro', { shape: 'full' }]];
for (const [id, o = {}] of casi) {
  const name = id + ' ' + JSON.stringify(o); done++;
  try {
    if (id === 'fette') Fette.example();
    const M = Modelli.build({ ...Modelli.defaults(id), ...o }), T = M.T, S = Solidi.solids(M), many = M.pile || 1;
    if (S.length !== M.parts.length * many) ko(name, `solidi ${S.length}, pezzi ${M.parts.length} × ${many}`);
    // STL: lo si rilegge dai byte
    const b = new DataView(Solidi.stl(M)), n = b.getUint32(80, true); if (b.byteLength !== 84 + 50 * n) ko(name, 'lunghezza STL');
    let at = 84; const tri = []; for (let i = 0; i < n; i++, at += 50) tri.push([1, 2, 3].map(k => [0, 1, 2].map(j => b.getFloat32(at + 12 * k + 4 * j, true))));
    // i triangoli del file, solido per solido, nell'ordine in cui sono scritti
    let k = 0;
    for (const s of S) {
      const cnt = s.faces.reduce((a, f) => a + f.tris.length, 0), t = tri.slice(k, k + cnt); k += cnt;
      // il file riporta i punti del solido; la chiusura si conta sugli indici dei punti, perché le due estremità
      // di una parete curva possono toccarsi nello spazio pur essendo punti diversi del pezzo
      const I = s.faces.flatMap(f => f.tris), E = new Map(); let vol = 0;
      if (t.some((x, i) => x.some((p, j) => p.some((v, c) => Math.abs(v - s.pts[I[i][j]][c]) > 1e-3)))) { ko(name, `${s.name}: punti dello STL diversi dal solido`); break; }
      for (const [a, c, d] of t) vol += (a[0] * (c[1] * d[2] - c[2] * d[1]) - a[1] * (c[0] * d[2] - c[2] * d[0]) + a[2] * (c[0] * d[1] - c[1] * d[0])) / 6;
      for (const [a, c, d] of I) for (const [p, q] of [[a, c], [c, d], [d, a]]) { const e = p + '>' + q; E.set(e, (E.get(e) || 0) + 1); }
      let open = 0; for (const [e, c] of E) { const [p, q] = e.split('>'); if (c !== 1 || E.get(q + '>' + p) !== 1) open++; }
      if (open) { ko(name, `${s.name}: ${open} spigoli aperti nello STL`); break; }
      const want = Math.abs(Geo.areaOf(s.q.shape)) * T; if (Math.abs(vol / want - 1) > (s.q.bend ? .02 : 2e-4)) { ko(name, `${s.name}: volume ${vol.toFixed(1)}, atteso ${want.toFixed(1)}`); break; }
    }
    // STEP: lettura delle entità, riferimenti, facce piane e spigoli condivisi
    const txt = Solidi.step(M, q => q.num + '. ' + q.id, 'prova'), ent = new Map();
    if (!/^ISO-10303-21;\nHEADER;[\s\S]*\nDATA;\n[\s\S]*\nENDSEC;\nEND-ISO-10303-21;\n$/.test(txt)) ko(name, 'struttura STEP');
    for (const l of txt.split('\n')) { const m = l.match(/^#(\d+)=(.*);$/); if (m) { if (ent.has(+m[1])) ko(name, 'entità doppia #' + m[1]); ent.set(+m[1], m[2]); } }
    for (const [i, v] of ent) for (const r of v.replace(/'[^']*'/g, '').matchAll(/#(\d+)/g)) if (!ent.has(+r[1])) { ko(name, `#${i} cita #${r[1]} che non esiste`); break; }
    const num = s => s.split(',').map(Number), get = (i, t) => { const v = ent.get(+i.slice(1)); if (!v.startsWith(t + '(')) throw new Error(`#${i} non è ${t}: ${v.slice(0, 40)}`); return v; };
    const pt = i => num(get(i, 'CARTESIAN_POINT').match(/\(([^()]*)\)\)$/)[1]), vx = i => pt(get(i, 'VERTEX_POINT').match(/#\d+/)[0]), dirOf = i => num(get(i, 'DIRECTION').match(/\(([^()]*)\)\)$/)[1]);
    const breps = [...ent.values()].filter(v => v.startsWith('MANIFOLD_SOLID_BREP(')); if (breps.length !== S.length) ko(name, `corpi STEP ${breps.length}`);
    let bad = '';
    for (const br of breps.slice(0, 40)) {
      const use = new Map(), shell = get(br.match(/#\d+\)$/)[0].slice(0, -1), 'CLOSED_SHELL'), faces = shell.match(/#\d+/g);
      for (const f of faces) {
        const af = get(f, 'ADVANCED_FACE'), refs = af.match(/#\d+/g), plane = get(refs[refs.length - 1], 'PLANE'), ax = get(plane.match(/#\d+/)[0], 'AXIS2_PLACEMENT_3D').match(/#\d+/g), o = pt(ax[0]), nn = dirOf(ax[1]);
        for (const bd of refs.slice(0, -1)) {
          const loop = get(get(bd, /^FACE_OUTER/.test(ent.get(+bd.slice(1))) ? 'FACE_OUTER_BOUND' : 'FACE_BOUND').match(/#\d+/)[0], 'EDGE_LOOP').match(/#\d+/g); let prev = null, first = null;
          for (const oe of loop) {
            const v = get(oe, 'ORIENTED_EDGE'), ec = v.match(/#\d+/)[0], sense = v.endsWith('.T.)'), e = get(ec, 'EDGE_CURVE').match(/#\d+/g), [a, c] = sense ? [e[0], e[1]] : [e[1], e[0]];
            use.set(ec + sense, (use.get(ec + sense) || 0) + 1); if (prev && prev !== a) bad = 'anello spezzato'; prev = c; first = first || a;
            for (const p of [vx(a), vx(c)]) if (Math.abs((p[0] - o[0]) * nn[0] + (p[1] - o[1]) * nn[1] + (p[2] - o[2]) * nn[2]) > 1e-4) bad = 'faccia non piana';
            const line = get(e[2], 'LINE').match(/#\d+/g), d = dirOf(get(line[1], 'VECTOR').match(/#\d+/)[0]), p0 = vx(e[0]), p1 = vx(e[1]), w = p1.map((x, j) => x - p0[j]), l = Math.hypot(...w);
            if (l < 1e-6 || Math.abs((w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / l - 1) > 1e-5) bad = 'segmento fuori dalla sua retta';
          }
          if (prev !== first) bad = 'anello non chiuso';
        }
      }
      for (const [k, c] of use) if (c !== 1 || use.get(k.endsWith('true') ? k.slice(0, -4) + 'false' : k.slice(0, -5) + 'true') !== 1) { bad = 'spigolo non condiviso da due facce'; break; }
      if (bad) { ko(name, br.slice(0, 60) + ': ' + bad); break; }
    }
    // OpenSCAD: un modulo e una chiamata per pezzo, parentesi in pari
    const sc = Solidi.scad(M, q => q.num + '. ' + q.id, 'prova'), mods = (sc.match(/^module pezzo_\d+\(\) \{$/gm) || []).length;
    if (mods !== S.length || (sc.match(/^pezzo_\d+\(\);/gm) || []).length !== S.length) ko(name, `moduli OpenSCAD ${mods}`);
    for (const [a, c] of ['()', '[]', '{}']) if (sc.split(a).length !== sc.split(c).length) ko(name, 'parentesi OpenSCAD ' + a + c);
    if (/NaN|undefined|Infinity/.test(sc + txt)) ko(name, 'numeri non validi');
  } catch (x) { ko(name, x.stack.split('\n').slice(0, 3).join(' ')); }
}
console.log(`File 3D: ${done} modelli, ` + (fail ? `${fail} errori` : 'tutto chiuso e coerente')); process.exit(fail ? 1 : 0);
