// Lampada a strati orizzontali: sagome distanziate, tenute da montanti a pettine che si infilano dall'interno. Nessuna barra filettata.
// Il piano della luce poggia su mensole dei montanti; in sospensione è capovolto e le mensole poggiano su di lui.
(() => {
  const G = Geo, L = Lampade, V = Kit.v3, { TAU } = L, { clamp, mix } = G;
  // Contorni di raggio 1
  const around = f => Array.from({ length: 180 }, (_, i) => { const a = i * TAU / 180, r = f(a); return [r * Math.cos(a), r * Math.sin(a)]; });
  const gon = n => Array.from({ length: n }, (_, i) => [Math.cos(i * TAU / n), Math.sin(i * TAU / n)]);
  const SHAPES = {
    poly: ['Poligono', gon], petal: ['Petali', n => around(a => .87 + .13 * Math.cos(n * a))], star: ['Stella', n => Array.from({ length: 2 * n }, (_, i) => { const r = i % 2 ? .74 : 1, a = i * Math.PI / n; return [r * Math.cos(a), r * Math.sin(a)]; })],
    oval: ['Ovale', () => around(a => .74 / Math.hypot(.74 * Math.cos(a), Math.sin(a)))], pebble: ['Sasso', () => around(a => .86 + .09 * Math.cos(2 * a + .4) + .05 * Math.cos(3 * a))], round: ['Tondo', () => around(() => 1)]
  };

  function build(p0) {
    const p = { ...p0 }, T = p.T, wall = p.wall, c = p.gap, notes = [], tab = Math.max(5, 1.6 * T), ledge = tab + 2 * wall + 1, ov = Math.max(9, 3 * T), spine = Math.max(6, 2.5 * wall, 2 * T);
    const r0 = Math.max(L.reach(p), L.hub(p) + ledge - wall), ri = r0 + spine, s = ri + ov / 2, ro = s + Math.max(wall + 2, 4), kind = SHAPES[p.outline] || SHAPES.poly, unit = kind[1](p.sides), low = G.toEdge([unit], [0, 0]), least = (ro + Math.max(2, wall)) / low;
    if (p.diam / 2 < least * 1.05) { p.diam = Math.ceil(least * 2.1); notes.push(['Diametro portato a {0} mm: serve spazio per la luce e gli incastri', p.diam]); }
    const hang = p.mode === 'hang', foot = Math.max(5, 1.5 * T), cap = wall + 1.5, needH = (hang ? 0 : p.under) + 8 * T + 30 + (p.bulbH > 60 ? 40 : 0); if (p.height < needH) { p.height = Math.ceil(needH); notes.push(['Altezza portata a {0} mm: serve spazio per la luce', p.height]); }
    // numero di strati: la distanza chiesta si ritocca perché riempiano tutta l'altezza
    const H = p.height, from = hang ? cap : foot, to = hang ? H - foot : H - cap; let N = Math.max(3, Math.round((to - from - T) / (T + p.space)) + 1); if (N > 60) { N = 60; notes.push(['Strati ridotti a {0}: aumenta la distanza o riduci l\'altezza', N]); }
    const M = L.start(p), f = L.profile(p), step = (to - from - T) / (N - 1), n = p.posts; M.notes.push(...notes);

    /* ---- Strati: contorno girato, fascia, mozzo e razze verso i montanti ---- */
    const spokes = G.merge(Array.from({ length: n }, (_, i) => G.bar([0, 0], [Math.cos(i * TAU / n), Math.sin(i * TAU / n)], 0, p.diam, Math.max(6, 3 * wall)))), hubs = [G.circle([0, 0], ro)], hole = [G.circle([0, 0], ri)];
    const layers = Array.from({ length: N }, (_, i) => {
      const t = i / (N - 1), R = L.atLeast(p.diam / 2 * f(t), least, 4), a = G.rad(p.twist * t + (p.alt && i % 2 ? 180 / p.sides : 0)), out = [unit.map(q => G.rot([q[0] * R, q[1] * R], a))].map(r => p.outline === 'poly' || p.outline === 'star' ? G.soften([r], 2)[0] : r);
      const inside = G.offset(out, -Math.max(p.band, 2 * wall), 'miter').filter(r => G.area(r) > 0), gaps = p.band < p.diam / 2 && inside.length ? G.soften(G.diff(G.diff(inside, hubs), spokes), 2).filter(r => G.area(r) > 60) : [];
      return M.part({ id: 'layer' + i, name: 'Strato {0}', args: [i + 1], group: 'ring', frame: M.flat(from + T / 2 + i * step), shape: G.diff(G.diff(out, gaps), hole), ex: [0, (t - .5) * .7, 0] });
    });

    /* ---- Montanti e piano della luce ---- */
    const yc = hang ? H - foot - Math.max(T, H * .06) : Math.max(p.under + T / 2, 6 + T), e = hang ? 1 : -1, y = yc + e * T / 2, far = y + e * 7, deep = clamp(far + e * ledge * .8, 0, H);
    const post = G.union([G.rect(r0, 0, ri + ov, H)], [[[r0 + 1, y], [r0 - ledge, y], [r0 - ledge, clamp(far, 0, H)], [r0 + 1, deep]]].map(r => G.area(r) < 0 ? r.slice().reverse() : r));
    const posts = Array.from({ length: n }, (_, i) => { const d = L.round(i * TAU / n), q = M.part({ id: 'post' + i, name: 'Montante {0}', args: [i + 1], group: 'rib', frame: { o: [0, 0, 0], u: d, v: L.UP, n: V.cross(d, L.UP) }, shape: post, ex: V.mul(d, -.05) }); q.out = d; return q; });
    const inner = r0 - .4, plate = M.part({ id: 'plate', name: 'Piano della luce', group: 'ring', frame: M.flat(yc), shape: L.drill([G.circle([0, 0], inner)], p), ex: [0, hang ? -.5 : .5, 0] });
    for (const q of posts) { for (const s of layers) M.lap(s, q, V.mul(q.out, -1)); M.tab(q, plate, q.out, r0 - ledge + wall + tab / 2 + .3, tab, { side: -e, trim: false, root: T }); }

    /* ---- Montaggio: tutto si sposta di pochi millimetri, dall'interno verso l'esterno ---- */
    const near = ov + 1, first = posts[0]; M.step('Primo montante', 'Appoggia un montante sul tavolo, con le fessure in alto.', [{ part: first, dir: [0, 0, 1] }]);
    M.step('Strati', 'Infila gli strati attorno al montante, in ordine di numero, e spingi ognuno nella sua fessura.', layers.map(part => ({ part, dir: V.mul(first.out, -1), near })));
    M.step('Altri montanti', 'Fai scendere gli altri montanti dentro la lampada e spingili verso l\'esterno: ognuno prende tutti gli strati insieme.', posts.slice(1).map(part => ({ part, dir: part.out, near })));
    M.step('Piano della luce', hang ? 'Infila il piano da sotto, fino alle mensole dei montanti: reggerà tutta la lampada. Fissalo con un velo di colla.' : 'Fai scendere il piano dall\'alto sulle mensole dei montanti: le linguette lo tengono fermo.', [{ part: plate, dir: hang ? L.UP : L.DOWN }]);
    M.extra.push(['Strati', N], ['Distanza fra gli strati', Math.round((step - T) * 10) / 10, 'mm'], ['Apertura', Math.floor(2 * r0), 'mm']); return L.finish(M, { carrier: plate, open: 2 * r0 });
  }

  const e14 = L.SOURCES.e14, base = { ...L.def, ...e14, height: 230, diam: 220, outline: 'poly', sides: 6, form: 'ball', curve: 45, belly: 50, twist: 90, alt: false, space: 8, band: 16, posts: 4 }, ready = {}, names = {};
  for (const [k, name, o] of [['screw', 'Cavatappi', {}], ['whirl', 'Mulinello', { outline: 'petal', sides: 5, form: 'waist', curve: 60, twist: 110, height: 260, diam: 240 }], ['cairn', 'Sassi', { outline: 'pebble', form: 'egg', curve: 80, twist: 60, space: 9, height: 220, diam: 230 }],
    ['tower', 'Torre girata', { outline: 'poly', sides: 4, form: 'straight', twist: 90, height: 330, diam: 210, space: 11 }], ['brickwork', 'Stella alterna', { outline: 'star', sides: 8, form: 'ball', curve: 60, twist: 0, alt: true, space: 9, height: 220, diam: 240 }], ['ellipse', 'Ellisse sospesa', { mode: 'hang', outline: 'oval', form: 'ball', curve: 50, twist: 180, height: 250, diam: 290, space: 10 }], ['candle', 'Lumino', { ...L.SOURCES.candle, outline: 'petal', sides: 6, form: 'tulip', curve: 70, twist: 40, height: 130, diam: 160, space: 6, band: 10, posts: 3 }]]) { ready[k] = { ...base, ...o }; delete ready[k].base; names[k] = name; }
  Modelli.add({
    id: 'lampstrati', page: 'lamp', ord: 2, name: 'Strati orizzontali', file: 'lampada_strati', plate: '', view: [.5, .34], build, icon: '<path d="M7 5h16M5 9h18M4 13h20M4 17h22M6 21h20M8 25h16M12 5v20M18 5v20"/>', def: { ...base },
    fields: [{ t: 'Lampada', f: [{ k: 'ready', l: 'Modelli pronti', menu: 1, preset: ready, names }, L.MODE, { k: 'height', l: 'Altezza', u: 'mm', a: 80, b: 900, sb: 500 }, { k: 'diam', l: 'Diametro', u: 'mm', a: 100, b: 900, sb: 500 }] },
      { t: 'Strati', f: [{ k: 'outline', l: 'Contorno', opts: Object.entries(SHAPES).map(([k, v]) => [k, v[0]]) }, { k: 'sides', l: 'Lati o punte', a: 3, b: 12, when: p => ['poly', 'petal', 'star'].includes(p.outline) }, { k: 'space', l: 'Distanza fra gli strati', u: 'mm', a: 3, b: 40, s: .5, hint: 'Si ritocca da sola per riempire l\'altezza. Più è piccola, più materiale serve.' }, { k: 'band', l: 'Larghezza della fascia', u: 'mm', a: 6, b: 80, sb: 50 }, { k: 'posts', l: 'Montanti', a: 3, b: 6 }] },
      { t: 'Forma', f: [...L.FORM, { k: 'twist', l: 'Rotazione dal basso in alto', u: '°', a: -360, b: 360, when: p => p.outline !== 'round' }, { k: 'alt', l: 'Uno strato sì e uno no girato', sw: 1, when: p => ['poly', 'petal', 'star'].includes(p.outline) }] }, L.LIGHT]
  });
})();
