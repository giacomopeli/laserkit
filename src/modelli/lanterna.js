// Lanterna: pannelli traforati fra due piani, dritti o inclinati. In tavolo sta sulle zampe quando serve spazio sotto la luce.
(() => {
  const G = Geo, L = Lampade, K = Monumenti, V = Kit.v3, { TAU } = L, { clamp, mix } = G;

  function build(p0) {
    const p = { ...p0 }, T = p.T, wall = p.wall, n = p.sides, hang = p.mode === 'hang', notes = [], tan = Math.tan(Math.PI / n), ratio = p.top / 100;
    // larghezza: fra due facce opposte, nel punto più largo
    // con i pannelli molto inclinati la distanza dalla luce e lo spessore vanno misurati di traverso
    const small = Math.min(ratio, 1 / ratio); let A = p.diam / 2, need = 0; for (let i = 0; i < 6; i++) { const lean = Math.hypot(1, Math.max(A, need / small) * (1 - small) / Math.max(p.height - (hang ? 0 : p.under), 60)); need = Math.max((L.reach(p) + T + 1.5) * lean, L.hub(p) + Math.max(4, 2 * wall) + T * lean + 1); } if (A * small < need) { A = need / small; p.diam = Math.ceil(2 * A); A = p.diam / 2; notes.push(['Larghezza portata a {0} mm: serve spazio per la luce e gli incastri', p.diam]); }
    const feet = !hang && p.under > 2 * T, y0 = feet ? p.under : 0, needH = y0 + 2 * T + Math.max(2 * p.rim + 20, p.bulbH > 60 ? 80 : 40); if (p.height < needH) { p.height = Math.ceil(needH); notes.push(['Altezza portata a {0} mm: serve spazio per la luce', p.height]); }
    const M = L.start(p), H = p.height, lo = y0 + T / 2, hi = H - T / 2, a0 = A * Math.min(1, 1 / ratio), a1 = A * Math.min(1, ratio); M.notes.push(...notes);
    const g = Math.atan2(a0 - a1, hi - lo), cg = Math.cos(g), sg = Math.sin(g), len = (hi - lo) / cg, lip = Math.max(p.over, wall + .5);

    /* ---- Piani ---- */
    const poly = (r, z = 0) => Array.from({ length: n }, (_, i) => { const a = (i + .5) * TAU / n - Math.PI / 2, k = r / Math.cos(Math.PI / n) + z; return [k * Math.cos(a), k * Math.sin(a)]; }), many = n > 4 && n % 2 === 0 ? n / 2 : n, turn = Math.PI / n - Math.PI / 2;
    const plan = (id, y, r) => {
      const light = id === (hang ? 'roof' : 'floor'), out = G.soften([poly(r + lip)], Math.min(4, lip)), rim = r - T / cg - T * Math.abs(sg) - Math.max(wall + 1, 3), spoke = Math.max(feet ? T + 2 * wall + 3 : 6, 3 * wall);
      return M.part({ id, name: light ? 'Piano della luce' : id === 'roof' ? 'Cornice in alto' : 'Cornice in basso', group: 'ring', frame: M.flat(y), flip: true, rim, shape: light ? G.diff(L.drill(out, p), L.windows(L.hub(p), rim, many, spoke, turn)) : G.diff(out, G.soften([poly(rim)], 3)), ex: [0, id === 'roof' ? .3 : -.12, 0] });
    }, floor = plan('floor', lo, a0), roof = plan('roof', hi, a1), carrier = hang ? roof : floor, open = 2 * (hang ? floor : roof).rim;

    /* ---- Pannelli: ognuno resta nel suo spicchio, così scende dritto senza toccare i vicini ---- */
    L.coarse(M, n * (a0 + a1) * tan * len); const walls = Array.from({ length: n }, (_, i) => {
      const a = i * TAU / n, m = [Math.sin(a), 0, Math.cos(a)], u = [Math.cos(a), 0, -Math.sin(a)], v = [-m[0] * sg, cg, -m[2] * sg], d = a0 - T / (2 * cg), half = t => (d - t * sg) * tan - T / (2 * cg) * tan - .12, h0 = half(0), h1 = half(len), s = [[-h0, 0], [h0, 0], [h1, len], [-h1, len]];
      const rim = Math.min(Math.max(p.rim, 2 * wall), Math.min(h0, h1) * .6), I = G.offset([s], -rim, 'miter').filter(r => G.area(r) > 0), zone = G.inter(I, [G.rect(-1e3, rim + T / 2, 1e3, len - rim - T / 2)]);
      return M.part({ id: 'wall' + i, name: 'Pannello {0}', args: [i + 1], group: 'wall', frame: { o: [m[0] * d, lo, m[2] * d], u, v, n: V.cross(u, v) }, shape: L.pierce([s], zone, p, i % 4), slim: L.fine(p), ex: V.add(V.mul(m, .3), [0, .06, 0]), w: [h0, h1], dir: u });
    });
    const tabs = h => h > 45 ? [[-h * .55, Math.min(30, h * .4)], [h * .55, Math.min(30, h * .4)]] : [[0, Math.min(h * .9, 34)]];
    for (const q of walls) { for (const [t, w] of tabs(q.w[0])) K.peg(M, q, floor, t, w, -1); for (const [t, w] of tabs(q.w[1])) K.peg(M, q, roof, t, w, 1); }
    let stand = []; if (feet) { const r0 = L.hub(p) - 2, w = clamp((floor.rim - r0) * .55, 7, 24), r = Math.max(r0 + wall + w / 2, mix(r0, floor.rim, .52)); stand = L.legs(M, floor, { r, w, out: Math.max((a0 + lip) * .98, r + w), y: lo, n: many, a0: turn }); }

    M.step(hang ? 'Cornice in basso' : 'Piano della luce', stand.length ? 'Capovolgi il piano e infila le zampe: le linguette arrivano a filo della faccia opposta. Poi rimettilo in piedi.' : 'Appoggia il primo piano sul tavolo.', [{ part: floor, dir: L.DOWN }, ...stand.map(part => ({ part, dir: L.UP }))]);
    M.step('Pannelli', 'Infila i pannelli dall\'alto, uno accanto all\'altro.', walls.map(part => ({ part, dir: L.DOWN })));
    M.step(hang ? 'Piano della luce' : 'Cornice in alto', hang ? 'Appoggia il piano, guida le linguette una alla volta e premi. Incollale tutte con cura: in sospensione reggono il peso.' : 'Appoggia l\'ultimo piano e guida le linguette una alla volta, poi premi. Fissalo con poche gocce di colla.', [{ part: roof, dir: L.DOWN }]);
    M.extra.push(['Apertura', Math.floor(open), 'mm']);
    M.alerts.push(['note', 'Per una luce più morbida', 'Incolla carta di riso o pergamena sul rovescio dei pannelli, lontano dalla lampadina']); return L.finish(M, { carrier, open, pierced: true });
  }

  const S = L.SOURCES, base = { ...L.def, ...S.e14, sides: 4, height: 270, diam: 150, top: 100, over: 5, rim: 10, pattern: 'star', cell: 20, thin: 2, seed: 1 }, ready = {}, names = {};
  for (const [k, name, o] of [['hemp', 'Canapa', {}], ['paper', 'Lanterna di carta', { pattern: 'shoji', cell: 34, thin: 3, height: 300, diam: 160 }], ['hive', 'Alveare', { sides: 6, pattern: 'hex', cell: 15, height: 240, diam: 190, top: 72 }], ['wood', 'Bosco', { sides: 6, pattern: 'forest', cell: 18, height: 230, diam: 210, seed: 4 }],
    ['skyline', 'Città di notte', { sides: 5, pattern: 'city', height: 260, diam: 190, thin: 1.6 }], ['coral', 'Corallo', { ...S.e27, mode: 'hang', sides: 6, pattern: 'cells', cell: 20, height: 260, diam: 250, top: 60, seed: 3 }], ['foam', 'Schiuma', { ...S.e27, mode: 'hang', sides: 8, pattern: 'bubbles', cell: 22, height: 240, diam: 260, top: 130, seed: 2 }], ['foliage', 'Fogliame', { ...S.e27, sides: 5, pattern: 'leaves', cell: 26, height: 330, diam: 210, top: 80 }], ['tealight', 'Lumino', { ...S.candle, sides: 6, pattern: 'waves', cell: 14, height: 120, diam: 100, rim: 7, over: 4 }]]) { ready[k] = { ...base, ...o }; delete ready[k].base; names[k] = name; }
  Modelli.add({
    id: 'lanterna', page: 'lamp', ord: 3, name: 'Lanterna traforata', file: 'lanterna', plate: '', view: [.5, .22], build, icon: '<path d="M6 6h18M6 23h18M8 6v17M22 6v17M8 14.500L15 6l7 8.500L15 23zM10 23v3M20 23v3M15 6v17"/>', def: { ...base },
    fields: [{ t: 'Lampada', f: [{ k: 'ready', l: 'Modelli pronti', menu: 1, preset: ready, names }, L.MODE, { k: 'sides', l: 'Numero di lati', a: 3, b: 10 }, { k: 'height', l: 'Altezza', u: 'mm', a: 60, b: 900, sb: 500 }, { k: 'diam', l: 'Larghezza', u: 'mm', a: 60, b: 900, sb: 500 }, { k: 'top', l: 'Larghezza in alto', u: '%', a: 40, b: 200, hint: 'Rispetto alla base: sotto 100 si stringe verso l\'alto, sopra si allarga.' }] },
      { t: 'Pannelli', f: [...L.PIERCE, { k: 'rim', l: 'Cornice dei pannelli', u: 'mm', a: 4, b: 30, s: .5 }, { k: 'over', l: 'Sporgenza dei piani', u: 'mm', a: 2, b: 30, s: .5 }] }, L.LIGHT]
  });
})();
