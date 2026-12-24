// Contenitore impilabile, cassa ad angoli incrociati, espositore a gradini.
Modelli.add((() => {
  const G = Geo, K = Scatole;
  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), i = p.measure === 'in' ? 1 : 0, W = p.width + (i ? 2 * T : 0), Z = p.depth + (i ? 2 * T : 0), s = Math.min(8, p.height * .15), H = p.height + (i ? T + s : 0), x0 = -W / 2, z0 = -Z / 2, x1 = -x0, z1 = -z0;
    const lip = G.clamp(p.lip, T + 6, H - s), run = Math.min(H - lip, Z * .45), zs = z1 - Math.max(run, T), zm = z0 + (zs - z0) * .22, zn = zs - (zs - z0) * .12;
    // il bordo inferiore ricalca quello superiore: così un contenitore entra nell'altro
    const wave = y => [[z0, y], [zm - s, y], [zm, y - s], [zn - s, y - s], [zn, y], [zs, y]], cut = z => z > zs ? H - (z - zs) * (H - lip) / (z1 - zs) : H;
    const B = D.shell({ x0, x1, z0, z1, y0: 0, tops: { front: lip, back: H, left: H, right: H }, profile: [...wave(0), [z1, 0], [z1, lip], ...wave(H).reverse()], cornerF: lip, cornerB: H });
    const top = z => Math.max(T + 5, Math.min(cut(z), H - s)), bend = cut(z1) < H - s ? zs + s * (z1 - zs) / (H - lip) : z1, cw = K.cells(M, p.cols, p.colW, W - 2 * T), rd = K.cells(M, p.rows, '', Z - 2 * T), many = p.cols > 1 || p.rows > 1, div = many ? D.dividers({ x0, x1, z0, z1, y0: 0 }, B, cw, cw.map(() => rd), { top, knots: bend < z1 ? [bend] : [], fixed: true, base: true, wall: { front: lip, back: H } }) : [];
    if (p.wallHoles) for (const x of [-1, 1]) B.back.cuts.push(D.disc(B.back, x * (W / 2 - T - Math.min(14, W * .2)), H - s - 10, 2.2));
    if ((p.text || '').trim()) K.engrave(B.front, p.text, G.bbox([D.box(B.front, x0 + 2 * T, x1 - 2 * T, T + 1, lip - 2)]));
    M.step(many ? 'Fondo e divisori' : 'Fondo', many ? 'Appoggia il fondo sul tavolo. Infila dall\'alto prima i divisori con la fessura in su, poi le traverse.' : 'Appoggia il fondo sul tavolo, con il numero verso l\'alto.', [{ part: B.bottom, dir: [0, 1, 0] }, ...div.map(part => ({ part, dir: [0, -1, 0] }))]);
    M.step('Pareti', 'Chiudi le quattro pareti: il numero resta all\'interno. Controlla che gli angoli siano a squadra prima che la colla asciughi.', D.walls(B));
    M.pile = p.pile; M.pileStep = H;             // ogni scatola appoggia sulle pareti di quella sotto, alta H
    return K.close(M, { size: [W, H + s, Z], extra: [['Interno', [W - 2 * T, Z - 2 * T, H - s - T]], ['Scomparti', p.cols * p.rows], ...(p.pile > 1 ? [['Scatole', p.pile], ['Altezza della pila', [p.pile * H + s]]] : [])] });
  }
  return {
    id: 'impilabile', page: 'box', ord: 4, name: 'Impilabile', file: 'impilabile', plate: 'VITI', view: [.55, .4], build,
    icon: '<path d="M4 4h13l9 9v12H4zM4 14.500h13M26 19H4"/>',
    def: { ...K.FINGER, base: 'no', measure: 'in', width: 100, height: 75, depth: 130, lip: 35, pile: 3, cols: 1, rows: 1, colW: '', wallHoles: false, text: '' },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['in', 'Interne'], ['out', 'Esterne']] }, K.SIZE('width', 'Larghezza', 30, 800, 300), K.SIZE('depth', 'Profondità', 40, 800, 400), K.SIZE('height', 'Altezza', 25, 500, 250), { k: 'lip', l: 'Altezza del bordo frontale', u: 'mm', a: 10, b: 300, sb: 120, hint: 'I fianchi entrano nel contenitore che sta sotto.' }, { k: 'pile', l: 'Numero di scatole', a: 1, b: 12, hint: 'Si tagliano tutte e nella vista 3D sono impilate.' }] },
      { t: 'Divisori', f: [{ k: 'cols', l: 'Colonne', a: 1, b: 8 }, { k: 'rows', l: 'File', a: 1, b: 8 }, { k: 'colW', l: 'Larghezze delle colonne', text: 1, ph: '40 60 *', when: p => p.cols > 1 }] },
      K.J, { t: 'Dettagli', f: [{ k: 'wallHoles', l: 'Fori per appenderlo al muro', sw: 1 }, { k: 'text', l: 'Scritta incisa', text: 1 }] }]
  };
})());

Modelli.add((() => {
  const K = Scatole;
  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), o = p.measure === 'in' ? 2 * T : 0, e = Math.max(p.over, p.wall + 1), W = p.width + o, Z = p.depth + o, H = p.height, x0 = -W / 2, z0 = -Z / 2, x1 = -x0, z1 = -z0; let N = p.slats, g = p.slatGap;
    // ogni listello morde quello sopra e quello sotto: serve abbastanza materiale fra le due fessure
    const least = 4 * Math.max(p.wall, 2) + .5, wide = () => (H - (N - 1) * g) / N; while (N > 1 && wide() - g < least && g > 1) g = Math.max(1, g - .5); while (N > 1 && (wide() - g < least || wide() < T + 2 * p.wall + 2)) N--;
    if (N !== p.slats || (N > 1 && g !== p.slatGap)) M.notes.push(['Listelli ridotti a {0}, distanti {1} mm: di più non reggerebbero', N, g]);
    const b = N > 1 ? wide() : H, pitch = b + g, long = [], side = [], rows = N > 1 ? N + 1 : 1, span = j => N > 1 ? [Math.max(0, (j - .5) * pitch), Math.min(H, (j - .5) * pitch + b)] : [0, H], nm = s => N > 1 ? s + ' {0}' : s;
    for (let i = 0; i < N; i++) long.push([['front', 'Fronte', z1 - T / 2, -1, .3], ['back', 'Retro', z0 + T / 2, 1, -.3]].map(([id, name, at, inn, k]) => D.plate({ id: id + i, name: nm(name), args: [i + 1], group: 'wall', ax: 'z', at, inn, a: [x0 - e, x1 + e], b: [i * pitch, i * pitch + b], ex: [0, i * .06, k] })));
    for (let j = 0; j < rows; j++) side.push([['left', 'Fianco sinistro', x0 + T / 2, 1, -.3], ['right', 'Fianco destro', x1 - T / 2, -1, .3]].map(([id, name, at, inn, k]) => D.plate({ id: id + j, name: nm(name), args: [j + 1], group: 'wall', ax: 'x', at, inn, a: [z0 - e, z1 + e], b: span(j), ex: [k, j * .06 - .03, 0] })));
    long.forEach((A, i) => { for (const j of N > 1 ? [i, i + 1] : [0]) for (const a of A) for (const s of side[j]) { const [u, v] = span(j), lo = Math.max(i * pitch, u), hi = Math.min(i * pitch + b, v), m = (lo + hi) / 2, under = N > 1 && j === i; D.join(under ? s : a, under ? a : s, 'y', [[lo, m, 1], [m, hi, 0]], { ext: .5 }); } });
    const yb = N > 1 ? b / 2 - T / 2 : Math.max(p.wall + 1, 4), bottom = D.plate({ id: 'bottom', name: 'Fondo', group: 'wall', ax: 'y', at: yb + T / 2, inn: 1, a: [x0 + T, x1 - T], b: [z0, z1], ex: [0, -.2, 0] });
    for (const a of long[0]) D.join(bottom, a, 'x', K.fill(x0 + T, x1 - T, K.tabs([[x0 + T, x1 - T]], p))); for (const s of side[0]) K.glue(M, bottom, s);
    if (p.grips && N === 1) { const h = 22, w = Math.min(p.gripW, Z * .6); if (H > h + 45) for (const s of side[0]) s.cuts.push(D.round(s, -w / 2, w / 2, H - h - 14, H - 14, h / 2)); else M.notes.push(['Fianchi troppo bassi per le maniglie']); }
    M.step('Base', 'Infila il fondo fra il primo fronte e il primo retro.', [{ part: long[0][0], dir: [0, 0, -1] }, { part: bottom, dir: [0, 0, 1] }, { part: long[0][1], dir: [0, 0, 1] }, ...(N > 1 ? side[0].map(part => ({ part, dir: [0, 1, 0] })) : [])]);
    const rest = N > 1 ? [] : side[0].slice(); for (let i = 1; N > 1 && i <= N; i++) { rest.push(...side[i]); if (i < N) rest.push(...long[i]); }
    M.step(N > 1 ? 'Listelli' : 'Fianchi', N > 1 ? 'Posa i listelli uno strato alla volta, alternando fianchi e fronti: ogni fessura entra in quella sotto.' : 'Cala i due fianchi dall\'alto nelle fessure di fronte e retro.', rest.map(part => ({ part, dir: [0, -1, 0] })));
    return K.close(M, { size: [W + 2 * e, H, Z + 2 * e], extra: [['Interno', [W - 2 * T, Z - 2 * T, H - yb - T]], ...(N > 1 ? [['Altezza dei listelli', [b]]] : [])] });
  }
  return {
    id: 'incrociata', page: 'box', ord: 5, name: 'Angoli incrociati', file: 'incrociata', plate: '', view: [.6, .38], build,
    icon: '<path d="M3 9h24M3 15h24M3 21h24M7 5v20M23 5v20"/>',
    def: { ...K.FINGER, base: 'no', measure: 'out', width: 220, height: 110, depth: 150, slats: 4, slatGap: 8, over: 8, grips: false, gripW: 80 },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['in', 'Interne'], ['out', 'Esterne']] }, K.SIZE('width', 'Larghezza', 40, 1200, 500), K.SIZE('depth', 'Profondità', 40, 1200, 500), K.SIZE('height', 'Altezza', 30, 800, 300)] },
      { t: 'Pareti', f: [{ k: 'slats', l: 'Listelli per parete', a: 1, b: 10, hint: 'Con 1 le pareti sono piene.' }, { k: 'slatGap', l: 'Distanza fra i listelli', u: 'mm', a: 1, b: 40, s: .5, when: p => p.slats > 1 }, { k: 'over', l: 'Sporgenza agli angoli', u: 'mm', a: 3, b: 40 }, { k: 'grips', l: 'Maniglie nei fianchi', sw: 1, when: p => p.slats === 1 }, { k: 'gripW', l: 'Larghezza delle maniglie', u: 'mm', a: 20, b: 150, when: p => p.slats === 1 && p.grips }] }]
  };
})());

Modelli.add((() => {
  const G = Geo, K = Scatole;
  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), n = p.steps, r = Math.max(p.rise, 2 * T + 8), d = Math.max(p.run, 3 * T + 4), lip = p.edge ? p.edgeH : 0, W = p.width, Z = n * d + T, x0 = -W / 2, x1 = W / 2, z1 = Z / 2, zf = i => z1 - i * d, prof = [[z1, 0]], plate = o => D.plate({ group: 'wall', ...o });
    for (let i = 0; i < n; i++) { prof.push([zf(i), (i + 1) * r + lip]); if (i < n - 1) prof.push([zf(i + 1), (i + 1) * r + lip]); } prof.push([-z1, n * r + lip], [-z1, 0]);
    const side = [['left', 'Fianco sinistro', x0 + T / 2, 1], ['right', 'Fianco destro', x1 - T / 2, -1]].map(([id, name, at, inn]) => plate({ id, name, ax: 'x', at, inn, pts: prof, ex: [-.35 * inn, 0, 0] }));
    const tall = i => [!i || i === n ? 0 : i * r - T, i === n ? n * r + lip : (i + 1) * r + lip], risers = Array.from({ length: n + 1 }, (_, i) => plate({ id: i === n ? 'back' : 'riser' + i, name: i === n ? 'Retro' : 'Alzata {0}', args: [i + 1], ax: 'z', at: zf(i) - T / 2, inn: i === n ? 1 : -1, a: [x0, x1], b: tall(i), ex: [0, 0, i === n ? -.3 : .25 - i * .05] }));
    const treads = Array.from({ length: n }, (_, i) => plate({ id: 'tread' + i, name: 'Ripiano {0}', args: [i + 1], ax: 'y', at: (i + 1) * r - T / 2, inn: -1, a: [x0, x1], b: [zf(i + 1) - T, zf(i)], ex: [0, .25 + i * .06, 0] }));
    risers.forEach((q, i) => { for (const s of side) D.join(q, s, 'y', K.fingers(...tall(i), p)); });
    treads.forEach((q, i) => { for (const k of [risers[i], risers[i + 1]]) D.join(k, q, 'x', K.fingers(x0, x1, p)); for (const s of side) D.join(s, q, 'z', K.fingers(zf(i + 1) - T, zf(i), p)); });
    if ((p.text || '').trim()) K.engrave(risers[0], p.text, G.bbox([D.box(risers[0], x0 + 2 * T, x1 - 2 * T, 2, r - T - 1)]));
    const chain = [{ part: risers[0], dir: [0, 0, 1] }]; treads.forEach((q, i) => chain.push({ part: q, dir: [0, 0, 1] }, { part: risers[i + 1], dir: [0, 0, 1] }));
    M.step('Gradini', 'Parti dall\'alzata davanti e aggiungi da dietro ripiani e alzate, uno alla volta.', chain); M.step('Fianchi', 'Chiudi con i due fianchi, premendo poco per volta su tutta la lunghezza.', side.map((part, i) => ({ part, dir: [i ? -1 : 1, 0, 0] })));
    return K.close(M, { size: [W, n * r + lip, Z], extra: [['Ripiano utile', [W - 2 * T, d - T]]] });
  }
  return {
    id: 'gradini', page: 'box', ord: 6, name: 'Gradini e pedane', file: 'gradini', plate: 'NOVITÀ', view: [.6, .4], build,
    icon: '<path d="M3 25V19h8v-6h8V7h8v18zM11 19v6M19 13v12"/>',
    def: { ...K.FINGER, base: 'no', width: 200, steps: 3, rise: 45, run: 50, edge: false, edgeH: 12, text: '' },
    fields: [{ t: 'Dimensioni', f: [K.SIZE('width', 'Larghezza', 40, 1200, 500), { k: 'steps', l: 'Gradini', a: 1, b: 10, hint: 'Con un solo gradino diventa una pedana.' }, K.SIZE('rise', 'Altezza del gradino', 12, 300, 120), K.SIZE('run', 'Profondità del gradino', 15, 400, 150), { k: 'edge', l: 'Bordo sul davanti', sw: 1 }, { k: 'edgeH', l: 'Altezza del bordo', u: 'mm', a: 5, b: 60, when: p => p.edge }, { k: 'text', l: 'Scritta incisa', text: 1 }] }, K.J2]
  };
})());
