// Il modello montato come solidi 3D: STL, OpenSCAD e STEP, per chi vuole modificarlo in un CAD.
// Ogni pezzo è la sua lastra alla misura nominale (senza kerf), con lo spessore del materiale.
// Assi dei file: Z in alto (nel programma è Y), misure in millimetri.
const Solidi = (() => {
  const G = Geo, V = Kit.v3, EPS = 1e-6;
  const up = p => [p[0], -p[2], p[1]];           // dal sistema del programma (Y in alto) a quello dei CAD (Z in alto)

  /* ---- Anelli puliti: niente punti doppi ---- */
  function clean(r) {
    const o = []; for (const v of r) if (!o.length || G.dist(o[o.length - 1], v) > 1e-4) o.push(v);
    while (o.length > 2 && G.dist(o[0], o[o.length - 1]) <= 1e-4) o.pop(); return o.length > 2 ? o : null;
  }
  // Contorni esterni con i loro fori: ogni foro va al contorno più piccolo che lo contiene
  function groups(shape) {
    const rings = shape.map(clean).filter(Boolean), outer = rings.filter(r => G.area(r) > 0).map(r => ({ r, holes: [], a: G.area(r) }));
    for (const h of rings.filter(r => G.area(r) < 0)) { const o = outer.filter(o => G.inside([o.r], h[0])).sort((a, b) => a.a - b.a)[0]; if (o) o.holes.push(h); }
    return outer;
  }

  // Il triangolatore salta i punti allineati del contorno (anche di anelli diversi, come due fori in fila):
  // un triangolo con un punto del contorno sopra un suo lato si divide a ventaglio, così ogni lato combacia punto per punto
  // I triangoli di area zero (tre punti in fila) si scartano: il vicino che ha quel lato viene diviso al loro posto.
  function seal(tris, P) {
    const out = [], todo = tris.filter(t => Math.abs(G.area(t.map(i => P[i]))) > 1e-10);
    // punti in ordine di x e di y: per ogni lato si guardano solo quelli nella fascia più stretta
    const order = [0, 1].map(k => P.map((_, i) => i).sort((a, b) => P[a][k] - P[b][k])), slab = (k, lo, hi) => { const l = order[k]; let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; if (P[l[m]][k] < lo) a = m + 1; else b = m; } let e = a; b = l.length; while (e < b) { const m = e + b >> 1; if (P[l[m]][k] <= hi) e = m + 1; else b = m; } return [l, a, e]; };
    while (todo.length) {
      const t = todo.pop(); let split = false;
      for (let e = 0; e < 3 && !split; e++) {
        const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], A = P[a], d = G.sub(P[b], A), l2 = d[0] * d[0] + d[1] * d[1]; if (!l2) continue;
        const lo = [Math.min(A[0], P[b][0]) - 1e-6, Math.min(A[1], P[b][1]) - 1e-6], hi = [Math.max(A[0], P[b][0]) + 1e-6, Math.max(A[1], P[b][1]) + 1e-6], on = [];
        const [l, i0, i1] = [slab(0, lo[0], hi[0]), slab(1, lo[1], hi[1])].sort((x, y) => x[2] - x[1] - y[2] + y[1])[0];
        for (let i = i0; i < i1; i++) { const m = l[i], v = P[m]; if (m === a || m === b || m === c || v[0] < lo[0] || v[0] > hi[0] || v[1] < lo[1] || v[1] > hi[1]) continue; const w = G.sub(v, A), s = (d[0] * w[0] + d[1] * w[1]) / l2; if (s > 1e-9 && s < 1 - 1e-9 && Math.abs(d[0] * w[1] - d[1] * w[0]) < 1e-7 * Math.sqrt(l2)) on.push([s, m]); }
        if (!on.length) continue;
        const run = [a, ...on.sort((x, y) => x[0] - y[0]).map(x => x[1]), b]; for (let j = 0; j + 1 < run.length; j++) todo.push([run[j], run[j + 1], c]); split = true;
      }
      if (!split) out.push(t);
    }
    return out;
  }

  /* ---- Pareti curve: triangoli in fasce verticali strette, che seguono la piega ---- */
  // Fasce tra tutte le ascisse dei vertici e una griglia di 3 mm; in ogni fascia i lati che la attraversano, a coppie,
  // chiudono un trapezio. I trapezi vicini condividono tutti i punti sulle linee di confine: la superficie resta chiusa.
  function slabs(shape) {
    const rings = shape.map(r => clean(r.map(v => [Math.round(v[0] * 1e3) / 1e3, v[1]]))).filter(Boolean), edges = [], b = G.bbox(rings), xs = new Set();
    for (const r of rings) r.forEach((v, i) => { const a = r[(i || r.length) - 1]; xs.add(v[0]); if (a[0] !== v[0]) edges.push(a[0] < v[0] ? [a, v] : [v, a]); });
    const tops = [...xs]; for (let x = b[0]; x < b[2]; x += 3) if (!tops.some(v => Math.abs(v - x) < .05)) xs.add(x);   // niente fasce sottilissime
    const X = [...xs].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > EPS);
    const yAt = (e, c) => c === e[0][0] ? e[0][1] : c === e[1][0] ? e[1][1] : e[0][1] + (e[1][1] - e[0][1]) * (c - e[0][0]) / (e[1][0] - e[0][0]);
    const line = new Map(X.map(c => [c, []])), near = c => X.reduce((m, x) => Math.abs(x - c) < Math.abs(m - c) ? x : m, X[0]);
    for (const r of rings) for (const v of r) line.get(near(v[0])).push(v[1]);
    for (const e of edges) for (const c of X) if (c > e[0][0] && c < e[1][0]) line.get(c).push(yAt(e, c));
    for (const [c, l] of line) line.set(c, [...new Set(l)].sort((a, b) => a - b));
    const tris = [];
    for (let i = 0; i + 1 < X.length; i++) {
      const c0 = X[i], c1 = X[i + 1], m = (c0 + c1) / 2, E = edges.filter(e => e[0][0] <= c0 && e[1][0] >= c1).sort((a, b) => yAt(a, m) - yAt(b, m));
      for (let k = 0; k + 1 < E.length; k += 2) {
        const side = (c, lo, hi) => line.get(c).filter(y => y >= lo - EPS && y <= hi + EPS).map(y => [c, y]);
        const L = side(c0, yAt(E[k], c0), yAt(E[k + 1], c0)), R = side(c1, yAt(E[k], c1), yAt(E[k + 1], c1)); let a = 0, d = 0;
        while (a < L.length - 1 || d < R.length - 1) {
          if (d === R.length - 1 || a < L.length - 1 && L[a + 1][1] <= R[d + 1][1]) { tris.push([L[a], R[d], L[a + 1]]); a++; } else { tris.push([L[a], R[d], R[d + 1]]); d++; }
        }
      }
    }
    return tris;
  }

  /* ---- Un pezzo come solido: punti e facce, ogni faccia con i suoi anelli e i suoi triangoli ---- */
  // Anelli antiorari visti da fuori; ogni spigolo è percorso una volta in un verso e una nell'altro.
  // Forma ripulita: chiusa e riaperta di 2 micron, così un foro che tocca il contorno lungo un tratto diventa una tacca
  // (Clipper ammette contorni che si toccano, un solido no: sarebbe una parete di spessore zero)
  const tidy = shape => G.offset(G.offset(shape, -.002, 'miter'), .002, 'miter').map(r => r.filter((v, i) => G.dist(v, r[(i || r.length) - 1]) > 1e-3)).filter(r => r.length > 2);   // senza spigoli più corti di un micron
  function solid(q, T, shift = [0, 0, 0], name = '') {
    const pts = [], key = new Map(), faces = [], h = T / 2, shape = tidy(q.shape);
    const id = (v, s) => { const k = v[0].toFixed(6) + ',' + v[1].toFixed(6) + ',' + s; let i = key.get(k); if (i === undefined) { i = pts.length; key.set(k, i); pts.push(up(V.add(Kit.at(q, v, s * h), shift))); } return i; };
    const side = (a, b) => faces.push({ loops: [[id(a, -1), id(b, -1), id(b, 1), id(a, 1)]], tris: [[id(a, -1), id(b, -1), id(b, 1)], [id(a, -1), id(b, 1), id(a, 1)]] });
    if (!q.bend) {
      for (const g of groups(shape)) {
        const all = [g.r, ...g.holes], flat = all.flat(), tri = seal(THREE.ShapeUtils.triangulateShape(g.r.map(v => new THREE.Vector2(v[0], v[1])), g.holes.map(r => r.map(v => new THREE.Vector2(v[0], v[1])))), flat);
        const ccw = G.area(tri.length ? tri[0].map(k => flat[k]) : g.r) > 0;   // il verso dei triangoli dipende dal triangolatore
        const top = tri.map(t => (ccw ? t : [t[0], t[2], t[1]]).map(k => id(flat[k], 1))), bot = tri.map(t => (ccw ? [t[0], t[2], t[1]] : t).map(k => id(flat[k], -1)));
        faces.push({ loops: all.map(r => r.map(v => id(v, 1))), tris: top, n: q.frame.n }, { loops: all.map(r => r.slice().reverse().map(v => id(v, -1))), tris: bot, n: V.mul(q.frame.n, -1) });
        for (const r of all) r.forEach((v, i) => side(r[(i || r.length) - 1], v));
      }
    } else {
      const tris = slabs(shape), used = new Map(), k2 = v => v[0].toFixed(6) + ',' + v[1].toFixed(6);
      for (const t of tris) { if (Math.abs(G.area(t)) < 1e-9) continue; faces.push({ loops: [t.map(v => id(v, 1))] }, { loops: [[t[0], t[2], t[1]].map(v => id(v, -1))] }); t.forEach((v, i) => used.set(k2(v) + '>' + k2(t[(i + 1) % 3]), [v, t[(i + 1) % 3]])); }
      for (const [k, [a, b]] of used) if (!used.has(k2(b) + '>' + k2(a))) side(a, b);   // lati senza gemello: il bordo del pezzo
      for (const f of faces) if (!f.tris) f.tris = f.loops[0].length === 3 ? [f.loops[0]] : f.tris;
    }
    return { name, q, shift, shape, pts, faces };
  }
  // Tutti i pezzi, con le scatole della pila
  function solids(M, name = q => q.num + '. ' + q.id) {
    const out = M.parts.map(q => solid(q, M.T, [0, 0, 0], name(q)));
    for (let k = 1; k < (M.pile || 1); k++) for (const q of M.parts) out.push(solid(q, M.T, [0, k * M.pileStep, 0], `${name(q)} (${k + 1})`));
    return out;
  }

  /* ---- STL binario ---- */
  function stl(M, name) {
    const S = solids(M, name), n = S.reduce((s, o) => s + o.faces.reduce((t, f) => t + f.tris.length, 0), 0), b = new DataView(new ArrayBuffer(84 + 50 * n));
    'LaserKit, mm'.split('').forEach((c, i) => b.setUint8(i, c.charCodeAt(0))); b.setUint32(80, n, true); let o = 84;
    for (const s of S) for (const f of s.faces) for (const t of f.tris) {
      const [a, c, d] = t.map(i => s.pts[i]), nn = V.cross(V.sub(c, a), V.sub(d, a)), l = V.len(nn) || 1;
      for (const v of [V.mul(nn, 1 / l), a, c, d]) for (const x of v) { b.setFloat32(o, x, true); o += 4; }
      o += 2;
    }
    return b.buffer;
  }

  /* ---- OpenSCAD: una lastra estrusa per pezzo, posata con la sua matrice; le pareti curve come poliedri ---- */
  const N = v => (+v.toFixed(4)).toString();
  function scad(M, name, title = '') {
    const S = solids(M, name), o = [`// ${title}`, '// LaserKit: ogni pezzo è una lastra alla misura nominale, senza kerf. Misure in mm, Z in alto.', '// Cambiare T cambia lo spessore delle lastre, non le fessure: per incastri diversi rigenera il modello.', `T = ${N(M.T)};`, ''];
    S.forEach((s, i) => {
      const q = s.q, f = q.frame, mod = `pezzo_${i + 1}`, m = [up(f.u), up(f.v), up(f.n), up(V.add(f.o, s.shift))];
      o.push(`// ${s.name.replace(/\n/g, ' ')}`, `module ${mod}() {`);
      if (!q.bend) {
        for (const g of groups(s.shape)) { const all = [g.r, ...g.holes]; let k = 0; const paths = all.map(r => r.map(() => k++));
          o.push(`  multmatrix([${[0, 1, 2].map(r => `[${N(m[0][r])}, ${N(m[1][r])}, ${N(m[2][r])}, ${N(m[3][r])}]`).join(', ')}, [0, 0, 0, 1]])`,
            `    linear_extrude(height = T, center = true) polygon(points = [${all.flat().map(v => `[${N(v[0])}, ${N(v[1])}]`).join(', ')}], paths = [${paths.map(p => `[${p.join(', ')}]`).join(', ')}]);`); }
      } else o.push(`  polyhedron(points = [${s.pts.map(p => `[${p.map(N).join(', ')}]`).join(', ')}], faces = [${s.faces.flatMap(f => f.tris).map(t => `[${t[0]}, ${t[2]}, ${t[1]}]`).join(', ')}]);`);   // OpenSCAD vuole le facce in senso orario
      o.push('}');
    });
    o.push('', '// Il modello montato: togli un pezzo commentando la sua riga', ...S.map((s, i) => `pezzo_${i + 1}();  // ${s.name}`)); return o.join('\n') + '\n';
  }

  /* ---- STEP (AP214): un corpo solido per pezzo, facce piane delimitate da segmenti ---- */
  const R = (v, n = 6) => { const s = v.toFixed(n).replace(/0+$/, ''); return /^-?0\.$/.test(s) ? '0.' : s; };   // le direzioni hanno più cifre: su una lastra storta e lunga sei non bastano a tenere piane le facce
  const str = s => "'" + [...String(s)].map(c => c === "'" ? "''" : c === '\\' ? '\\\\' : c.charCodeAt(0) > 126 || c.charCodeAt(0) < 32 ? '\\X2\\' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') + '\\X0\\' : c).join('') + "'";
  function step(M, name, title = 'LaserKit', when = new Date()) {
    const S = solids(M, name), L = []; let n = 0; const E = s => { L.push(`#${++n}=${s};`); return '#' + n; };
    const dir = v => { const l = V.len(v) || 1; return E(`DIRECTION('',(${v.map(x => R(x / l, 10)).join(',')}))`); }, P = p => E(`CARTESIAN_POINT('',(${p.map(x => R(x)).join(',')}))`);
    const app = E("APPLICATION_CONTEXT('core data for automotive mechanical design processes')"); E(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${app})`);
    const mm = E('(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))'), rad = E('(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))'), sr = E('(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())');
    const unc = E(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-04),${mm},'distance_accuracy_value','confusion accuracy')`);
    const ctx = E(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${unc})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${mm},${rad},${sr})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`);
    const bodies = [];
    for (const s of S) {
      const vp = s.pts.map(p => { const c = P(p); return { c, v: E(`VERTEX_POINT('',${c})`) }; }), edges = new Map(), faces = [];
      const edge = (a, b) => { const k = Math.min(a, b) + '_' + Math.max(a, b); let e = edges.get(k); if (!e) { const i = Math.min(a, b), j = Math.max(a, b), d = V.sub(s.pts[j], s.pts[i]); e = { i, ref: E(`EDGE_CURVE('',${vp[i].v},${vp[j].v},${E(`LINE('',${vp[i].c},${E(`VECTOR('',${dir(d)},${R(V.len(d))})`)})`)},.T.)`) }; edges.set(k, e); } return E(`ORIENTED_EDGE('',*,*,${e.ref},${e.i === a ? '.T.' : '.F.'})`); };
      for (const f of s.faces) {
        const r = f.loops[0], p = r.map(i => s.pts[i]); let nn = [0, 0, 0]; for (let i = 0; i < p.length; i++) nn = V.add(nn, V.cross(p[i], p[(i + 1) % p.length]));   // normale di Newell
        nn = V.unit(nn); let x = V.sub(p[1], p[0]); x = V.unit(V.sub(x, V.mul(nn, V.dot(x, nn))));
        const plane = E(`PLANE('',${E(`AXIS2_PLACEMENT_3D('',${P(p[0])},${dir(nn)},${dir(x)})`)})`);
        const bounds = f.loops.map((l, k) => E(`${k ? 'FACE_BOUND' : 'FACE_OUTER_BOUND'}('',${E(`EDGE_LOOP('',(${l.map((a, i) => edge(a, l[(i + 1) % l.length])).join(',')}))`)},.T.)`));
        faces.push(E(`ADVANCED_FACE('',(${bounds.join(',')}),${plane},.T.)`));
      }
      bodies.push(E(`MANIFOLD_SOLID_BREP(${str(s.name)},${E(`CLOSED_SHELL('',(${faces.join(',')}))`)})`));
    }
    const origin = E(`AXIS2_PLACEMENT_3D('',${P([0, 0, 0])},${dir([0, 0, 1])},${dir([1, 0, 0])})`), rep = E(`ADVANCED_BREP_SHAPE_REPRESENTATION(${str(title)},(${[origin, ...bodies].join(',')}),${ctx})`);
    const pc = E(`PRODUCT_CONTEXT('',${app},'mechanical')`), prod = E(`PRODUCT(${str(title)},${str(title)},'',(${pc}))`); E(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${prod}))`);
    const pdf = E(`PRODUCT_DEFINITION_FORMATION('','',${prod})`), pd = E(`PRODUCT_DEFINITION('design','',${pdf},${E(`PRODUCT_DEFINITION_CONTEXT('part definition',${app},'design')`)})`);
    E(`SHAPE_DEFINITION_REPRESENTATION(${E(`PRODUCT_DEFINITION_SHAPE('','',${pd})`)},${rep})`);
    const stamp = when.toISOString().slice(0, 19);
    return ['ISO-10303-21;', 'HEADER;', `FILE_DESCRIPTION((${str(title)}),'2;1');`, `FILE_NAME(${str(title + '.step')},'${stamp}',(''),(''),'LaserKit','LaserKit','');`, "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));", 'ENDSEC;', 'DATA;', ...L, 'ENDSEC;', 'END-ISO-10303-21;'].join('\n') + '\n';
  }
  return { solids, stl, scad, step };
})();
