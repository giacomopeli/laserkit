// Scatole di forma libera: poligono, cerchio, stella, cuore, rettangolo arrotondato, lettera. Pareti a dita, a doghe o flessibili.
Modelli.add((() => {
  const G = Geo, K = Scatole, V = Kit.v3, UP = [0, 1, 0], DN = [0, -1, 0];
  const SHAPES = [['poly', 'Poligono'], ['round', 'Cerchio'], ['oval', 'Ovale'], ['pill', 'Capsula'], ['star', 'Stella'], ['heart', 'Cuore'], ['rrect', 'Rettangolo con angoli curvi'], ['letter', 'Lettera o numero']];
  const wallOf = p => p.shape === 'poly' ? p.wallP : p.wallK;

  /* ---- Linea media delle pareti, in pianta: x a destra, secondo asse verso il retro ---- */
  function outline(p, T) {
    const e = p.measure === 'out' ? -T : T, s = p.size, scale = (r, w) => { const b = G.bbox([r]), k = w / (b[2] - b[0]); return r.map(v => [(v[0] - (b[0] + b[2]) / 2) * k, (v[1] - (b[1] + b[3]) / 2) * k]); };
    if (p.shape === 'poly') { const n = p.sides, t = Math.PI / n, ap = (p.measure === 'side' ? s / 2 / Math.tan(t) : s / 2) + e / 2, R = ap / Math.cos(t); return [Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 - t + 2 * t * i; return [R * Math.cos(a), R * Math.sin(a)]; })]; }
    if (p.shape === 'round') { const r = (s + e) / 2, n = Math.max(48, Math.ceil(2 * Math.PI * r / 2.5)); return [Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + 2 * Math.PI * i / n; return [r * Math.cos(a), r * Math.sin(a)]; })]; }
    if (p.shape === 'oval' || p.shape === 'pill') {
      const x = (s + e) / 2, y = (p.deepS + e) / 2; if (p.shape === 'pill') { const o = G.roundRect(-x, -y, x, y, Math.min(x, y) - .001).filter((v, i, a) => !i || G.dist(v, a[i - 1]) > .4), k = o.reduce((b, v, i) => G.dist(v, [0, y]) < G.dist(o[b], [0, y]) ? i : b, 0); return [[...o.slice(k), ...o.slice(0, k)].filter((v, i, a) => G.dist(v, a[(i + 1) % a.length]) > .4)]; }
      const m = 720, c = Array.from({ length: m }, (_, i) => { const a = Math.PI / 2 + 2 * Math.PI * i / m; return [x * Math.cos(a), y * Math.sin(a)]; }), ln = G.measure([...c, c[0]]), L = ln[m], n = Math.max(48, Math.ceil(L / 2.5)), o = []; for (let i = 0, j = 0; i < n; i++) { while (ln[j + 1] < L * i / n) j++; o.push(G.lerp(c[j], c[(j + 1) % m], (L * i / n - ln[j]) / (ln[j + 1] - ln[j]))); } return [o];
    }
    if (p.shape === 'star') { const n = p.points, k = 1 - p.deep / 100; return [scale(Array.from({ length: 2 * n }, (_, i) => G.rot([0, i % 2 ? k : 1], i * Math.PI / n)), s + e)]; }
    if (p.shape === 'heart') return [scale(K.heart(Math.max(80, Math.round(s * 1.2))), s + e)];
    if (p.shape === 'rrect') {
      const x = (s + e) / 2, y = (p.deepS + e) / 2, r = G.clamp(p.radius, 6, Math.min(x, y) - .5), on = { 1: [1, 0, 0, 0], 2: [1, 1, 0, 0] }[+p.bends] || [1, 1, 1, 1], o = [[0, y]], h = Math.PI / 2, m = Math.max(6, Math.ceil(r * h / 2.5));
      // dal centro del retro, in senso antiorario: angoli retro-sinistra, fronte-sinistra, fronte-destra, retro-destra
      for (const [cx, cy, a, k] of [[-x, y, h, on[2]], [-x, -y, 2 * h, on[0]], [x, -y, 3 * h, on[1]], [x, y, 4 * h, on[3]]]) { if (!k) { o.push([cx, cy]); continue; } const c = [cx - Math.sign(cx) * r, cy - Math.sign(cy) * r]; for (let i = 0; i <= m; i++) { const t = a + h * i / m; o.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); } }
      if (+p.bends !== 4) o.shift(); return [o];
    }
    // lettera: i tratti di Testo diventano barre larghe, unite fra loro
    const t = Testo.write((p.letter || 'A').trim().slice(0, 2) || 'A'), w = s * p.stroke / 100, k = s - w, b = [];
    for (const l of t.lines) for (let i = 0; i < l.length; i++) { const v = G.mul(l[i], k), q = i && G.mul(l[i - 1], k); if (i && G.dist(v, q) > .01) b.push(G.bar(q, G.unit(G.sub(v, q)), i === 1 ? -w / 2 : 0, G.dist(v, q) + (i === l.length - 1 ? w / 2 : 0), w)); if (i && i < l.length - 1) b.push(G.circle(v, w / 2, w / 2, .3)); }
    const r = G.offset(G.merge(b), e / 2, 'miter'), bb = G.bbox(r); return r.filter(q => Math.abs(G.area(q)) > 40).map(q => dropShort(G.simplify(q, .12), 1.2).map(v => [v[0] - (bb[0] + bb[2]) / 2, v[1] - (bb[1] + bb[3]) / 2]));
  }
  const dropShort = (r, m) => { r = r.slice(); for (let i = 0; i < r.length && r.length > 4;) { const j = (i + 1) % r.length; if (G.dist(r[i], r[j]) < m) { r[i] = G.lerp(r[i], r[j], .5); r.splice(j, 1); } else i++; } return r; };
  const turnAt = (r, i) => { const n = r.length, a = G.unit(G.sub(r[i], r[(i + n - 1) % n])), b = G.unit(G.sub(r[(i + 1) % n], r[i])); return Math.atan2(a[0] * b[1] - a[1] * b[0], G.dot(a, b)); };
  const bow = l => Math.max(...l.map(v => G.segDist(v, l[0], l[l.length - 1])));
  // Divide un anello negli spigoli vivi: ogni tratto è una parete
  function split(r) {
    const n = r.length, k = r.map((_, i) => i).filter(i => Math.abs(turnAt(r, i)) > .4); if (!k.length) return [{ path: [...r, r[0]], closed: true, t: [0, 0] }];
    return k.map((a, j) => { const b = k[(j + 1) % k.length], o = [r[a]]; let i = a; do { i = (i + 1) % n; o.push(r[i]); } while (i !== b); return { path: o, t: [turnAt(r, a), turnAt(r, b)] }; });
  }
  const along = (path, t) => { const c = G.measure(path), v = t * c[c.length - 1]; let i = 1; while (i < c.length - 1 && c[i] < v) i++; return G.lerp(path[i - 1], path[i], (v - c[i - 1]) / (c[i] - c[i - 1] || 1)); };
  // Doghe: ogni tratto curvo diventa una spezzata di lati uguali
  const facets = (r, w) => dropShort(split(r).flatMap(({ path, closed }) => { const m = closed ? Math.max(5, Math.round(G.lineLen(path) / w)) : bow(path) < .05 ? 1 : Math.max(2, Math.round(G.lineLen(path) / w)); return Array.from({ length: m }, (_, i) => along(path, i / m)); }), 6);

  function build(p) {
    const M = new Kit.Model(p), T = M.T; let kind = wallOf(p);
    // lati corti e lastra spessa: le dita degli angoli mangerebbero la parete
    if (kind === 'finger') { const t = 2 * Math.PI / p.sides, r = outline(p, T)[0], w = T * (1 + Math.abs(Math.cos(t))) / Math.sin(t); if (G.dist(r[0], r[1]) - w < 3 * T) { kind = 'slat'; M.notes.push(['Lati troppo corti per le dita: pareti a doghe']); } }
    if (p.shape === 'letter' && kind === 'stack') kind = 'slat'; const layers = kind === 'stack' ? Math.max(1, Math.round(p.height / T)) : 0, H = layers ? layers * T : p.height, pl = Math.max(.1, p.play), yc = T + H, capped = p.cap === 'closed', rim = kind === 'finger' || kind === 'stack' ? 0 : p.rim;
    // i vuoti che le lastre chiuderebbero quasi del tutto si tolgono
    const rings = outline(p, T).filter(r => G.area(r) > 0 || G.areaOf(G.offset([r.slice().reverse()], -(T / 2 + rim + 2))) > 9);
    const mid = kind === 'slat' ? rings.map(r => facets(r, Math.max(p.facet, 2.5 * T))) : rings, join = p.shape === 'letter' || kind === 'stack' || (kind === 'flex' && p.shape !== 'star') ? 'round' : 'miter', out = d => G.tidy(G.offset(mid, d, join, .03)), ringW = Math.max(4, 1.5 * T, p.wall * 2);
    let framed = kind !== 'finger' && kind !== 'stack' && !capped; if (framed && p.shape === 'letter' && G.tidy(G.diff(out(T / 2 + rim), out(-(T / 2 + ringW)))).filter(r => G.area(r) > 0).length > out(T / 2 + rim).filter(r => G.area(r) > 0).length) { framed = false; M.notes.push(['Cornice tolta: con questa lettera sarebbe in più pezzi']); }
    const flat = (id, name, y, shape, ex, flip) => M.part({ id, name, group: 'plate', frame: M.flat(y), shape, ex: [0, ex, 0], flip: !!flip }), ringO = p.measure === 'out' ? T / 2 : -T / 2 + p.ringW, edge = kind === 'stack' ? out(ringO) : out(T / 2 + rim), hollow = kind === 'stack' ? out(ringO - p.ringW).filter(r => G.area(r) > 0) : framed ? out(-(T / 2 + ringW)) : out(-T / 2);
    const bottom = flat('bottom', 'Fondo', T / 2, edge, -.25), top = capped ? flat('top', 'Coperchio', yc + T / 2, edge, .4, 1) : framed ? flat('ring', 'Cornice superiore', yc + T / 2, G.tidy(G.diff(edge, hollow)), .3, 1) : null, walls = []; let gaps = 0;
    const panel = (id, name, i, a, b, u0, u1, hi) => { const e = G.unit(G.sub(b, a)), c = G.lerp(a, b, .5), d = [-e[0], 0, e[1]]; return M.part({ id, name, args: [i], group: 'wall', frame: { o: [c[0], 0, -c[1]], u: d, v: UP, n: V.cross(d, UP) }, shape: [G.rect(u0, 0, u1, hi)], ex: [e[1] * .3, 0, e[0] * .3] }); };

    if (kind === 'stack') {                                             // strati incollati: nessuna piega, la parete è fatta di anelli
      const ring = G.tidy(G.diff(edge, hollow)), line = out(ringO - p.ringW / 2)[0], d = p.ringW - 2 * Math.max(p.wall, 1.5) >= p.pin ? p.pin : 0, pins = [];
      if (p.pin && !d) M.notes.push(['Parete troppo stretta per le spine: tolte']); if (d) { const c = [...line, line[0]], n = Math.max(3, Math.min(10, Math.round(G.lineLen(c) / 90))); for (let i = 0; i < n; i++) pins.push(G.circle(G.at(c, (i + .5) / n).p, d / 2 + .05)); }
      for (let i = 0; i < layers; i++) { const q = flat('ring' + i, 'Anello {0}', T * (i + 1.5), ring, .1 + .5 * i / layers); q.args = [i + 1]; q.cuts.push(...pins); K.glue(M, walls[i - 1] || bottom, q); walls.push(q); } bottom.cuts.push(...pins); if (top) K.glue(M, walls[layers - 1], top); M.pins = pins.length && [pins.length, d];
    } else if (kind === 'finger') {
      const r = mid[0], n = r.length, t = 2 * Math.PI / n, w = (T + T * Math.abs(Math.cos(t))) / Math.sin(t), hi = yc + (capped ? T : 0), L = G.dist(r[0], r[1]), Lo = L + T * Math.tan(Math.PI / n), e = K.tip(T, Math.abs(Math.cos(t)), Math.sin(t)), f = { ...p, finger: Math.max(p.finger, 1.5 * w) };
      r.forEach((a, i) => walls.push(panel('wall' + i, 'Parete {0}', i + 1, a, r[(i + 1) % n], -L / 2 - e, L / 2 + e, hi)));
      walls.forEach((q, i) => { K.share(M, q, walls[(i + 1) % n], UP, K.fingers(0, hi, p), { miter: 1 }); const d = q.frame.u, m = V.dot(q.frame.o, d); for (const b of capped ? [bottom, top] : [bottom]) K.share(M, q, b, d, K.fingers(m - Lo / 2, m + Lo / 2, f), { ext: 1.5 * w }); });
    } else {
      const plates = [{ part: bottom, lo: 0, hi: T }, ...(top ? [{ part: top, lo: yc, hi: yc + T }] : [])]; let n = 0;
      for (const r of mid) for (const s of kind === 'slat' ? r.map((a, i) => ({ path: [a, r[(i + 1) % r.length]], t: [turnAt(r, i), turnAt(r, (i + 1) % r.length)] })) : split(r)) {
        const trim = s.t.map(a => s.closed ? .05 : T / 2 * Math.min(20, Math.tan(Math.abs(a) / 2)) + .04), L = G.lineLen(s.path); if (L - trim[0] - trim[1] < Math.max(4, 1.3 * T)) { gaps++; continue; }
        if (s.closed || bow(s.path) > .05) { walls.push(K.ribbon(M, { id: 'wall' + n, name: 'Parete flessibile {0}', args: [++n], path: s.path, y0: T, y1: yc, plates, trim, stretch: p.stretch, pitch: p.pitch, every: p.every, kind: p.flexK })); continue; }
        const q = panel('wall' + n, kind === 'slat' ? 'Doga {0}' : 'Parete {0}', ++n, s.path[0], s.path[s.path.length - 1], -L / 2 + trim[1], L / 2 - trim[0], yc + (top ? T : 0)); walls.push(q);
        const d = q.frame.u, m = V.dot(q.frame.o, d), lo = m - L / 2 + trim[1], w = L - trim[0] - trim[1], tw = Math.min(Math.max(p.finger, 2 * T), w * .55), k = Math.max(1, Math.round(w / Math.max(p.every, 3 * tw))), tb = Array.from({ length: k }, (_, i) => { const x = lo + w * (i + .5) / k; return [x - tw / 2, x + tw / 2]; }); for (const { part } of plates) K.share(M, q, part, d, K.fill(lo, lo + w, tb), { ext: .01 });
      }
      if (gaps) M.notes.push(['{0} tratti troppo corti lasciati aperti', gaps]);
    }
    let lid = null; const plug = [], yl = yc + (framed ? T : 0);
    if (p.cap === 'lid') {
      const fit = G.tidy(G.offset(hollow, -pl, 'round', .03)); lid = flat('lid', 'Coperchio', yl + T / 2, edge, .6, 1);
      fit.filter(r => G.area(r) > 80).sort((a, b) => G.area(b) - G.area(a)).forEach((r, i) => { const q = flat('plug' + i, 'Bordo del coperchio', yl - T / 2, [r, ...fit.filter(h => G.area(h) < 0 && G.inside([r], h[0]))], .42, 1); plug.push(q); K.glue(M, lid, q); });
      K.glue(M, lid, top || walls[0], 'rest'); for (const q of [lid, ...plug]) q.open = { m: [0, .5, 0] }; if (p.pull && p.pattern !== 'window') for (const q of [lid, ...plug.slice(0, 1)]) if (G.inside(q.shape, [0, 0])) q.cuts.push(G.circle([0, 0], Math.min(9, p.size * .12)));
    }
    const cover = lid || (capped ? top : null); if (p.pattern !== 'none' && cover) {
      const m = Math.max(5, 1.5 * T), area = G.tidy(G.offset(hollow, -m - pl - 1)), keep = cover.cuts.length ? G.offset(G.merge(cover.cuts), M.wall) : [], own = { cuts: [] };
      if (area.length) { if (p.pattern === 'window') own.cuts = keep.length ? G.diff(area, keep) : area; else { K.pierce(M, own, G.bbox(area), p.pattern, p.motif); own.cuts = own.cuts.filter(r => G.area(r) - G.areaOf(G.inter([r], area)) < .05 && (!keep.length || G.areaOf(G.inter([r], keep)) < .01)); } }
      if (own.cuts.length) { cover.holes = own.cuts; for (const q of plug) q.holes = G.tidy(G.offset(q.shape, -m)); } else M.notes.push(['Poco spazio: in alcune lastre il traforo è stato tralasciato']);
      for (const q of [cover, ...plug]) if (q.holes && q.holes.length) q.shape = G.diff(q.shape, q.holes);
    }
    M.step('Fondo', 'Appoggia il fondo sul tavolo, con il numero verso l\'alto.', [{ part: bottom, dir: UP }]);
    M.step('Pareti', kind === 'stack' ? (M.pins ? 'Incolla gli anelli uno sull\'altro, infilando le spine nei fori per tenerli allineati.' : 'Incolla gli anelli uno sull\'altro, ben allineati, e tienili stretti finché la colla asciuga.') : kind === 'flex' ? 'Piega piano le pareti flessibili e infila le linguette nel fondo, un tratto alla volta.' : kind === 'slat' ? 'Infila ogni doga nella sua fessura, con un po\' di colla.' : 'Monta le pareti una dopo l\'altra attorno al fondo. Lascia gli angoli un po\' aperti e stringili tutti insieme alla fine.', walls.map(part => ({ part, dir: kind === 'finger' ? V.mul(part.frame.n, 1) : DN, free: kind === 'finger' })));
    if (top) M.step(capped ? 'Coperchio' : 'Cornice', 'Posa la lastra sulle linguette delle pareti, partendo da un lato.', [{ part: top, dir: DN }]);
    if (lid) { M.step('Coperchio', 'Incolla il bordo sotto il coperchio, ben centrato: serve a tenerlo in posizione.', [{ part: lid, dir: UP, bench: 'lid' }, ...plug.map(part => ({ part, dir: UP, bench: 'lid' }))]); M.step('Chiusura', 'Appoggia il coperchio sulla scatola.', [{ part: lid, dir: DN, bring: 'lid' }]); }
    if (M.pins) M.needs = [['Spina di legno Ø {0} × {1} mm', [M.pins[1], Math.round(H + T)], M.pins[0]]];
    const b = G.bbox(edge); return K.close(M, { size: [b[2] - b[0], yc + (top ? T : 0) + (lid ? T : 0), b[3] - b[1]], extra: [['Altezza interna', [H]], ['Volume', G.areaOf(out(-T / 2)) * H / 1e6, 'litri'], ...(layers ? [['Anelli', layers], ...(M.pins ? [['Spine da comprare', `${M.pins[0]} × Ø ${M.pins[1]} × ${Math.round(H + T)} mm`]] : [])] : [['Pareti', walls.length]])] });
  }
  const curved = p => p.shape !== 'poly', flex = p => wallOf(p) === 'flex', plates = p => wallOf(p) !== 'finger' && wallOf(p) !== 'stack', stack = p => wallOf(p) === 'stack' && p.shape !== 'letter', two = p => ['rrect', 'oval', 'pill'].includes(p.shape);
  return {
    id: 'sagome', page: 'box', ord: 3, name: 'Forme e poligoni', file: 'forma', plate: '', view: [.5, .6], build,
    icon: '<path d="M8 6h14l5 8-12 11L3 14zM3 14h24M8 6l7 19 7-19"/>',
    def: { ...K.FINGER, base: 'no', shape: 'poly', measure: 'in', size: 110, deepS: 80, height: 50, sides: 6, points: 5, deep: 45, radius: 20, bends: '4', letter: 'A', stroke: 20, wallP: 'finger', wallK: 'slat', ringW: 10, pin: 4, facet: 18, rim: 4, every: 30, pitch: 2, flexK: 'lines', stretch: 0, cap: 'open', play: .4, pull: false, pattern: 'none', motif: 12 },
    fields: [
      { t: 'Forma', f: [{ k: 'shape', l: 'Tipo', opts: SHAPES }, { k: 'sides', l: 'Lati', a: 3, b: 16, when: p => p.shape === 'poly' }, { k: 'points', l: 'Punte', a: 4, b: 12, when: p => p.shape === 'star' }, { k: 'deep', l: 'Profondità delle punte', u: '%', a: 25, b: 65, when: p => p.shape === 'star' }, { k: 'letter', l: 'Lettera o numero', text: 1, max: 2, ph: 'A', when: p => p.shape === 'letter' }, { k: 'stroke', l: 'Spessore del tratto', u: '%', a: 12, b: 32, when: p => p.shape === 'letter' }] },
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['in', 'Interne'], ['out', 'Esterne']], when: curved }, { k: 'measure', l: 'Le misure sono', seg: [['in', 'Interne'], ['out', 'Esterne'], ['side', 'Di un lato']], when: p => !curved(p) }, K.SIZE('size', 'Larghezza', 30, 1200, 400), { ...K.SIZE('deepS', 'Profondità', 30, 1200, 400), when: two }, K.SIZE('height', 'Altezza', 8, 800, 250), { k: 'radius', l: 'Raggio degli angoli', u: 'mm', a: 6, b: 300, sb: 100, when: p => p.shape === 'rrect' }, { k: 'bends', l: 'Angoli curvi', seg: [['1', '1'], ['2', '2'], ['4', '4']], when: p => p.shape === 'rrect' }] },
      { t: 'Pareti', f: [{ k: 'wallP', l: 'Tipo', seg: [['finger', 'Dita'], ['slat', 'Doghe'], ['stack', 'Anelli']], when: p => !curved(p) }, { k: 'wallK', l: 'Tipo', seg: [['slat', 'Doghe'], ['flex', 'Flessibili'], ['stack', 'Anelli']], when: p => curved(p) && p.shape !== 'letter' }, { k: 'wallK', l: 'Tipo', seg: [['slat', 'Doghe'], ['flex', 'Flessibili']], when: p => p.shape === 'letter' }, { k: 'ringW', l: 'Larghezza della parete', u: 'mm', a: 4, b: 40, s: .5, when: stack, hint: 'La parete è una pila di anelli incollati: robusta e senza pieghe, ma usa più legno.' }, { k: 'pin', l: 'Spine di allineamento', u: 'mm', a: 0, b: 10, s: .5, when: stack, hint: 'Diametro dei tondini che tengono in fila gli anelli. A zero sono tolte.' }, { k: 'facet', l: 'Larghezza delle doghe', u: 'mm', a: 8, b: 80, when: p => curved(p) && !flex(p) && !stack(p) }, { k: 'rim', l: 'Bordo sporgente', u: 'mm', a: 0, b: 30, s: .5, when: plates }, { k: 'every', l: 'Distanza fra le linguette', u: 'mm', a: 12, b: 120, when: plates }, { ...Flessibile.FIELD, when: flex }, { k: 'pitch', l: 'Distanza fra i tagli', u: 'mm', a: 1, b: 5, s: .1, when: flex, hint: 'Più i tagli sono vicini, più la parete si piega. Prova prima su uno scarto.' }, { k: 'stretch', l: 'Allungamento delle curve', u: '%', a: -10, b: 10, s: .5, when: flex }] },
      { t: 'Chiusura', f: [{ k: 'cap', l: 'Sopra', seg: [['open', 'Aperta'], ['closed', 'Chiusa'], ['lid', 'Coperchio']] }, { k: 'play', l: 'Gioco del coperchio', u: 'mm', a: .1, b: 2, s: .05, when: p => p.cap === 'lid' }, { k: 'pull', l: 'Foro per la presa', sw: 1, when: p => p.cap === 'lid' }, { k: 'pattern', l: 'Traforo', opts: K.PATTERNS.filter(x => x[0] !== 'slats'), when: p => p.cap !== 'open' }, { k: 'motif', l: 'Misura del motivo', u: 'mm', a: 5, b: 60, when: p => p.cap !== 'open' && p.pattern !== 'none' && p.pattern !== 'window' }] },
      K.J2]
  };
})());
