// Casetta: due frontoni a punta, due pareti basse e un tetto a due falde, fisso oppure da sollevare.
// Nel banco il colmo corre lungo x; tutto è girato di un quarto, così il frontone con la porta guarda chi osserva.
Modelli.add((() => {
  const G = Geo, K = Scatole, V = Kit.v3, UP = [0, 1, 0], DN = [0, -1, 0];
  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M, K.place(([x, y, z]) => [z, y, -x], [0, 0, 0])), out = p.measure === 'out' ? 2 * T : 0, W = Math.max(p.width - out, 6 * T), Z = Math.max(p.depth - out, 6 * T), yt = T + p.height, f = G.rad(p.pitch), s = Math.sin(f), c = Math.cos(f), tan = s / c;
    // hw: mezza larghezza esterna; la faccia sotto delle falde passa per lo spigolo alto delle pareti
    const hw = W / 2 + T, hz = Z / 2 + T, apex = yt + hw * tan, under = z => apex - Math.abs(z) * tan, lift = p.roof === 'lift', pl = Math.max(.2, p.play);
    const B = D.shell({ x0: -hz, x1: hz, z0: -hw, z1: hw, y0: 0, tops: { front: yt, back: yt, left: apex, right: apex }, cornerF: yt, cornerB: yt, profile: [[-hw, 0], [hw, 0], [hw, yt], [0, apex], [-hw, yt]], names: { front: 'Parete destra', back: 'Parete sinistra', left: 'Frontone anteriore', right: 'Frontone posteriore' } });

    /* ---- Falde: si uniscono sul colmo con le dita, a qualsiasi angolo ---- */
    const over = p.eave, k = Math.abs(c * c - s * s), sn = 2 * s * c, tip = K.tip(T, k, sn), L = hw / c + over, xr = hz + p.gable, slabs = [1, -1].map(e => {
      const n = [0, c, e * s], up = [0, s, -e * c], u = V.cross(up, n), top = [0, apex + T / 2 / c, 0];      // origine sul colmo, piano medio
      const q = M.part({ id: e > 0 ? 'roofR' : 'roofL', name: e > 0 ? 'Falda destra' : 'Falda sinistra', group: 'lid', frame: { o: D.X.pt(top), u: D.dir(u), v: D.dir(up), n: D.dir(n) }, shape: [G.rect(-xr, -L - T / 2 * tan, xr, tip)], ex: D.dir([0, .45, .12 * e]) }); q.e = e; q.up = up; return q;
    });
    const ridge = T * (1 + k) / sn, seg = K.fingers(-xr, xr, { ...p, finger: Math.max(p.finger, ridge * .7) }); K.share(M, slabs[0], slabs[1], D.dir([1, 0, 0]), seg, { ext: 2 * ridge, miter: 1 });
    // linguette dei frontoni (tetto fisso) o delle centine (tetto da sollevare) dentro le falde
    const carry = (q, z0) => slabs.forEach(r => { const d = r.up, a = -(z0 / c), b = -ridge - T, base = V.dot([0, apex + T / 2 / c, 0], d); K.share(M, q, r, D.dir(d), K.fill(base + a - 40, base + 9, K.tabs([[a + 3, b]], p).map(t => t.map(v => v + base))), { ext: 60 }); });
    let ribs = [];
    if (lift) {
      const w = W / 2 - pl, y0 = yt - Math.min(10, p.height * .3), g = Math.max(.3, pl);
      ribs = [[-1, 'Centina anteriore'], [1, 'Centina posteriore']].map(([e, name], i) => D.plate({ id: 'rib' + i, name, group: 'lid', ax: 'x', at: e * (hz - T - g - T / 2), inn: -e, pts: [[-w, y0], [w, y0], [w, under(w) + 9], [0, apex + 9], [-w, under(w) + 9]], ex: [0, .32, 0] }));
      for (const q of ribs) { q.shape = G.inter(q.shape, [D.poly(q, [[-9e3, -9e3], [9e3, -9e3], [9e3, apex + T / c - 9e3 * tan], [0, apex + T / c], [-9e3, apex + T / c - 9e3 * tan]])]); carry(q, w); const h = apex - y0 - Math.max(12, 3 * T) * (1 + 1 / c); if (h > 8) { const a = h / tan; q.cuts.push(...G.soften([D.poly(q, [[-a, y0 + Math.max(10, 2.5 * T)], [a, y0 + Math.max(10, 2.5 * T)], [0, y0 + Math.max(10, 2.5 * T) + h - 2]])], 2, 2)); } }
      for (const q of [...slabs, ...ribs]) q.open = { m: [0, .45, 0] }; K.glue(M, slabs[0], B.front, 'rest');
    } else for (const q of [B.left, B.right]) { q.shape = [D.poly(q, [[-hw, 0], [hw, 0], [hw, yt], [hw, yt + .01], [0, apex + T / c], [-hw, yt + .01], [-hw, yt]])]; q.shape = G.inter(G.union(q.shape, [D.poly(q, [[-hw, yt - 1], [hw, yt - 1], [hw, yt + T / c], [0, apex + T / c], [-hw, yt + T / c]])]), [D.box(q, -hw, hw, 0, 9e3)]); carry(q, hw); }

    /* ---- Porta, foro, finestre, camino, fessura ---- */
    const front = B.left, floor = T + p.wall + 1, m = T + p.wall + 2;
    if (p.door === 'door') { const w = Math.min(p.doorW, W - 2 * p.wall - 4), h = Math.min(w * 1.7, p.height * .8), r = w / 2; front.cuts.push(D.poly(front, [[-r, floor], [r, floor], ...G.arc([0, floor + h - r], r, 0, Math.PI)])); }
    if (p.door === 'hole') {
      // appoggiato in basso, il foro deve lasciare legno anche sotto gli spioventi: nelle casette basse si restringe
      const most = ((apex - floor) * c - p.wall - .3) / (1 + c), r = Math.min(p.holeD / 2, W / 2 - p.wall - 2, most);
      if (most < Math.min(p.holeD / 2, W / 2 - p.wall - 2)) M.notes.push(['Foro ridotto a {0} mm: il frontone è basso', Math.floor(20 * r) / 10]);
      const y = Math.min(yt + W * tan * .12, under(r + p.wall) - r * 1.2), low = Math.max(y, floor + r); front.cuts.push(D.disc(front, 0, low, r));
      if (p.perch) front.cuts.push(D.disc(front, 0, Math.max(floor + 3, low - r - 12), p.perchD / 2 + .1));
    }
    const pane = (q, a, b, w, h) => { const g = Math.max(p.wall, 2) / 2; for (const i of [-1, 0]) for (const j of [-1, 0]) q.cuts.push(D.box(q, a + (i ? -w / 2 : g), a + (i ? -g : w / 2), b + (j ? -h / 2 : g), b + (j ? -g : h / 2))); };
    if (p.windows) { const n = Math.max(1, Math.min(6, p.winN)), span = Z - 8, w = Math.min(span / n - 5, p.height * .5, 40), h = w * 1.1; if (w >= 9 && h < p.height - 2 * m + T) for (const q of [B.front, B.back]) for (let i = 0; i < n; i++) pane(q, span * ((i + .5) / n - .5), T + p.height * .52, w, h); else M.notes.push(['Pareti troppo piccole per le finestre']); }
    if (p.slot) { const w = Math.min(p.slotW, Z * .7), q = slabs[0], y = -L * .5; q.cuts.push(G.roundRect(-w / 2, y - p.slotH / 2, w / 2, y + p.slotH / 2, p.slotH / 2 - .01)); }
    if (p.tiles) for (const q of slabs) { const step = Math.max(8, L / 7), N = Math.floor((L - 4) / step); for (let i = 1; i <= N; i++) { const y = -i * step, n = Math.max(3, Math.round(2 * xr / (step * 1.4))), w = (2 * xr - 6) / n, o = []; for (let j = 0; j < n; j++) for (let a = 0; a <= 8; a++) o.push([-xr + 3 + w * (j + a / 8), y - Math.sin(Math.PI * a / 8) * step * .28]); q.marks.push(o); } }
    const text = (p.text || '').trim(); if (text) K.engrave(B.right, text, G.bbox([D.box(B.right, -W / 2 + 3, W / 2 - 3, T + 3, yt)]));

    M.step('Fondo', 'Appoggia il fondo sul tavolo, con il numero verso l\'alto.', [{ part: B.bottom, dir: UP }]);
    M.step('Pareti', 'Chiudi le due pareti e i due frontoni attorno al fondo: il numero resta all\'interno.', D.walls(B));
    if (lift) { M.step('Tetto', 'Unisci a parte le due falde sul colmo e incolla sotto le due centine, che tengono il tetto al suo posto.', [...slabs.map(q => ({ part: q, dir: V.mul(q.frame.n, -1), free: true, bench: 'roof' })), ...ribs.map(part => ({ part, dir: UP, free: true, bench: 'roof' }))]); M.step('Chiusura', 'Appoggia il tetto sulla casetta: le centine scendono fra i frontoni. Non va incollato.', [{ part: slabs[0], dir: DN, bring: 'roof' }]); }
    else M.step('Tetto', 'Infila le due falde sulle linguette dei frontoni, un po\' aperte, poi stringile insieme sul colmo.', slabs.map(q => ({ part: q, dir: V.mul(q.frame.n, -1), free: true })));
    return K.close(M, { size: [2 * L * c, apex + T / c, 2 * xr], extra: [['Interno', [W, Z, p.height]], ['Altezza al colmo', [apex + T / c]]] });
  }
  const pre = (width, depth, height, pitch, o = {}) => ({ measure: 'in', width, depth, height, pitch, roof: 'fix', door: 'none', windows: false, slot: false, tiles: true, eave: 10, gable: 10, perch: false, ...o });
  const PRE = { gift: pre(70, 80, 60, 45, { roof: 'lift', door: 'door', doorW: 22, windows: true, winN: 2 }), bird: pre(120, 120, 160, 35, { roof: 'lift', door: 'hole', holeD: 32, eave: 25, gable: 30, tiles: false }), bank: pre(80, 100, 60, 45, { slot: true, slotW: 45, slotH: 4, windows: true, winN: 2 }), lamp: pre(80, 90, 90, 50, { door: 'door', doorW: 26, windows: true, winN: 2 }) };
  return {
    id: 'casetta', page: 'box', ord: 10, name: 'Casetta', file: 'casetta', plate: '', view: [.6, .32], build,
    icon: '<path d="M2 15L15 4l13 11M6 12v14h18V12M12 26v-8h6v8"/>',
    def: { ...K.FINGER, base: 'no', measure: 'in', width: 80, depth: 100, height: 65, pitch: 40, roof: 'lift', eave: 10, gable: 10, play: .4, door: 'door', doorW: 24, holeD: 32, perch: false, perchD: 6, windows: true, winN: 2, slot: false, slotW: 45, slotH: 4, tiles: true, text: '' },
    fields: [
      { t: 'Modelli pronti', f: [{ k: 'ready', l: 'Parti da', preset: PRE, names: { gift: 'Casetta regalo', bird: 'Nido per uccelli', bank: 'Salvadanaio', lamp: 'Lanterna' }, menu: 1 }] },
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['in', 'Interne'], ['out', 'Esterne']] }, K.SIZE('width', 'Larghezza', 30, 800, 300), K.SIZE('depth', 'Profondità', 30, 800, 300), K.SIZE('height', 'Altezza delle pareti', 20, 600, 250)] },
      { t: 'Tetto', f: [{ k: 'roof', l: 'Montaggio del tetto', seg: [['lift', 'Da sollevare'], ['fix', 'Fisso']] }, { k: 'pitch', l: 'Pendenza', u: '°', a: 20, b: 60 }, { k: 'eave', l: 'Sporgenza sui lati', u: 'mm', a: 0, b: 60 }, { k: 'gable', l: 'Sporgenza davanti e dietro', u: 'mm', a: 5, b: 60 }, { k: 'play', l: 'Gioco del coperchio', u: 'mm', a: .2, b: 2, s: .05, when: p => p.roof === 'lift' }, { k: 'tiles', l: 'Tegole incise', sw: 1 }] },
      { t: 'Aperture', f: [{ k: 'door', l: 'Davanti', seg: [['none', 'Niente'], ['door', 'Porta'], ['hole', 'Foro tondo']] }, { k: 'doorW', l: 'Larghezza della porta', u: 'mm', a: 8, b: 200, sb: 80, when: p => p.door === 'door' }, { k: 'holeD', l: 'Diametro del foro', u: 'mm', a: 8, b: 120, when: p => p.door === 'hole' }, { k: 'perch', l: 'Foro per il posatoio', sw: 1, when: p => p.door === 'hole' }, { k: 'perchD', l: 'Diametro del tondino', u: 'mm', a: 3, b: 12, s: .5, when: p => p.door === 'hole' && p.perch }, { k: 'windows', l: 'Finestre nelle pareti', sw: 1 }, { k: 'winN', l: 'Finestre per parete', a: 1, b: 6, when: p => p.windows }, { k: 'slot', l: 'Fessura per monete', sw: 1 }, { k: 'slotW', l: 'Larghezza della feritoia', u: 'mm', a: 15, b: 200, when: p => p.slot }, { k: 'slotH', l: 'Altezza della feritoia', u: 'mm', a: 2, b: 15, s: .5, when: p => p.slot }, { k: 'text', l: 'Scritta incisa', text: 1 }] },
      K.J2]
  };
})());
