// Torre dell'orologio di Westminster, detta Big Ben (1859): 96 m di altezza, 12 di lato, quadranti di 7 m.
Modelli.add((() => {
  const G = Geo, K = Monumenti, { DETAIL, HEIGHT, loop } = K;

  function build(p) {
    const M = K.start(p, H => H, (T, w) => Math.max(78 * T, 20 * T + 58 * w)), { T, wall, H } = M, f = H / 96.3, R = M.rich, m = wall + .3, base = K.ground(M, { a: 8.4 * f + T, text: this.plate });
    /* ---- Pareti ---- */
    const plinth = d => { const W = d.half(0), n = [1, 3, 5][R], w = 2 * (W - m) / n, k = []; for (let i = 0; i < n; i++) { const x = -W + m + (i + .5) * w; k.push(loop(K.gothic(x, d.H * .2, w * .7, d.H * .62))); } return { holes: d.side ? [] : [K.gothic(0, 0, Math.min(W * .5, d.H * .5), d.H * .72)], marks: d.side ? k : k.filter((_, i) => i !== (n - 1) / 2) }; };
    // fusto: finestre gotiche alte e strette fra le lesene
    const shaft = d => {
      const W = d.half(0) - m * .4, n = K.fits(2 * W, Math.max(2, 1.25 * f), Math.max(wall, 1.5 * f), [3, 4, 5][R]), rows = [2, 3, 3][R], lo = m + T * .6, hh = (d.H - 2 * lo) / rows, w = Math.max(1.5, Math.min(2 * W / n - wall - .3, 1.7 * f)), marks = [];
      for (let i = 1; i < n; i++) { const x = -W + 2 * W * i / n; marks.push(K.line(x, .8, x, d.H - .8)); }
      return { holes: Array.from({ length: rows }, (_, j) => K.row(n, W, x => K.gothic(x, lo + j * hh + wall * .6, w, hh - wall * 1.2))).flat(), marks: R ? marks : [] };
    };
    const clock = d => {
      const c = d.H / 2, W = d.half(0), r = Math.min(c - 1.2, W - 1.4), P = (a, k) => [Math.sin(a) * r * k, c + Math.cos(a) * r * k], marks = [], holes = []; if (!p.clocks) return { holes: K.row(3, W, x => K.gothic(x, m, W * .4, d.H - 2 * m)) };
      const w0 = wall * 1.12 / (2 * r * .7), step = Math.PI / 6;   // dodici finestrelle attorno al quadrante
      if (r * .86 * step > wall + 1.4) for (let i = 0; i < 12; i++) { const a = i * step; holes.push([P(a - step / 2 + w0, .7), P(a - step / 2 + w0, .88), P(a, .9), P(a + step / 2 - w0, .88), P(a + step / 2 - w0, .7), P(a, .72)].reverse()); }
      for (const k of [1, .62]) marks.push(loop(G.circle([0, c], r * k)));
      const hand = (a, l, w) => marks.push(loop([P(a + Math.PI, .1), P(a - w, l * .55), P(a, l), P(a + w, l * .55)])); hand(-Math.PI / 3, .4, .22); hand(Math.PI / 3, .57, .13);   // le dieci e dieci
      if (R) for (const s of [1, -1]) for (const e of [1, -1]) marks.push(loop(G.circle([s * (W - 1.1 * f - .6), c + e * (c - 1.1 * f - .6)], .45 * f)));
      return { holes, marks };
    };
    const bell = d => { const W = d.half(0), n = K.fits(2 * W, Math.max(1.8, 1.05 * f), wall, [4, 6, 7][R]), w = 2 * (W - m * .5) / n - wall - .2; return { holes: K.row(n, W - m * .5, x => K.gothic(x, m, w, d.H - 2 * m)) }; };
    const roof = d => {                            // tegole e abbaini
      const marks = [], n = [3, 5, 7][R]; for (let i = 1; i < n; i++) { const t = d.lo + (d.H - 2 * d.lo) * i / n; marks.push(K.line(-d.half(t) + .4, t, d.half(t) - .4, t)); }
      const k = Math.min(1.3 * f, d.half(0) * .3), y = d.H * .3; return { marks, holes: [-1, 0, 1].map(i => K.gothic(i * d.half(y) * .55, y, Math.max(1.6, k), Math.max(3, k * 1.9))) };
    };

    /* ---- Piani ---- */
    const y = [0, 5.4, 28, 50.6, 62.6, 69.6, 80, 86.2].map(v => v * f), deck = (id, name, i, a, r = .5) => K.plate(M, { id, name, y: y[i], a: Math.max(a * f, 0), r }), S = (i, id, name, low, a0, a1, fn, o = {}) => K.storey(M, low, null, { id, name, y0: y[i] + (i ? T : 0), y1: y[i + 1], a0: a0 * f, a1: a1 * f, front: fn, ...o });
    const top = (...a) => K.cap(M, ...a), four = K.four, END = (W, r) => K.pair(Math.min(.6 * W, r), Math.min(T, .3 * W));
    const over = (a, k = 0) => a + Math.max(k, (wall + .4) / f);    // sporto minimo oltre la fessura
    const s0 = S(0, 'plinth', 'Zoccolo, {0}', base, 8.2, 8.2, plinth), d0 = deck('deck0', 'Solaio dello zoccolo', 1, over(8.2)); top(s0, d0);
    const s1 = S(1, 'shaftA', 'Fusto in basso, {0}', d0, 7, 7, shaft), d1 = deck('deck1', 'Marcapiano', 2, over(7)); top(s1, d1);
    const s2 = S(2, 'shaftB', 'Fusto in alto, {0}', d1, 7, 7, shaft), d2 = deck('deck2', 'Cornice sotto l\'orologio', 3, over(7.7)); top(s2, d2);
    const s3 = S(3, 'clock', 'Orologio, {0}', d2, 7.7, 7.7, clock), d3 = deck('deck3', 'Cornice sopra l\'orologio', 4, over(7.7, .8)); top(s3, d3);
    const pin = p.pinnacles, far = 7.1 * f, pw = Math.max(1.5 * T, 1.15 * f, 1.5 * wall);
    const s4 = S(4, 'bell', 'Cella campanaria, {0}', d3, 6.9, 6.9, bell), d4 = deck('deck4', 'Cornice del tetto', 5, Math.max(over(6.9), over(7 + .27 * T / f), pin ? (far + .36 * T + .25 * pw + wall + .4) / f : 0), .5); top(s4, d4);
    const s5 = S(5, 'roof', 'Tetto, {0}', d4, 7, 4.3, roof), d5 = deck('deck5', 'Solaio della lanterna', 6, over(4.3)); top(s5, d5, K.TWO);
    const s6 = S(6, 'lamp', 'Lanterna, {0}', d5, 3.9, 3.9, d => { const W = d.half(0), n = K.fits(2 * W, 1.7, wall, 3); return { holes: K.row(n, W - m * .3, x => K.gothic(x, m, 2 * (W - m * .3) / n - wall - .2, d.H - 2 * m)) }; }, { tb: K.MID }), d6 = deck('deck6', 'Solaio della guglia', 7, over(3.9)); top(s6, d6, END);
    const pins = !pin ? [] : [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b], i) => { const w = pw, h = 9 * f; return K.post(M, d4, { id: 'pin' + i, name: 'Pinnacolo {0}', args: [i + 1], x: a * far, z: b * far, y0: y[5] + T, ang: a * b * Math.PI / 4, w: w * .7, shape: [[[-w / 2, 0], [w / 2, 0], [w / 2, h * .4], [w * .72, h * .42], [w * .72, h * .48], [w * .45, h * .5], [wall * .3, h], [-wall * .3, h], [-w * .45, h * .5], [-w * .72, h * .48], [-w * .72, h * .42], [-w / 2, h * .4]]] }); });
    const h = H - y[7] - T, w = Math.max(3.4 * f, T / 2 + wall + 2.5), tip = K.spire(M, d6, { y0: y[7] + T, cross: .4, tab: 1.6 * T, prof: [[0, w], [h * .12, w], [h * .5, w * .42], [h * .78, Math.max(.8, wall * .5)], [h * .8, Math.max(1.4, wall * .9)], [h * .84, Math.max(1.4, wall * .9)], [h * .86, Math.max(.8, wall * .5)], [h, wall * .4]] });

    const T1 = 'Infila le quattro pareti nel solaio, poi fai scendere quello di sopra sulle loro linguette.';
    M.step('Base e zoccolo', 'Infila le quattro pareti nella base, poi fai scendere il solaio sulle loro linguette.', K.down(base, four(s0), d0));
    M.step('Fusto', T1, K.down(four(s1), d1, four(s2), d2)); M.step('Orologio', T1, K.down(four(s3), d3)); M.step('Cella campanaria', T1, K.down(four(s4), d4));
    M.step('Tetto', 'Raddrizza le facce inclinate una alla volta e chiudi con il solaio di sopra.', K.down(four(s5), d5)); M.step('Lanterna', T1, K.down(four(s6), d6));
    M.step('Cima', 'Infila il pezzo basso nel solaio, poi fai scendere l\'altro nella sua fessura.', K.down(tip)); if (pins.length) M.step('Pinnacoli', 'Infila i pinnacoli negli angoli della cornice.', K.down(pins));
    return K.finish(M);
  }

  return {
    id: 'bigben', name: 'Big Ben', file: 'big_ben', plate: 'BIG BEN 1859', ord: 11, based: true, build, view: [.62, .16],
    icon: '<path d="M15 1v4M12.500 9L15 5l2.500 4M11 12.500l1.500-3.500h5l1.500 3.500M10.500 12.500h9v6h-9zM11.500 18.500V25M18.500 18.500V25M14 19.500V25M16 19.500V25M9.500 25h11"/><circle cx="15" cy="15.500" r="2"/>',
    def: { height: 300, rich: 'mid', clocks: true, pinnacles: true, text: '' },
    fields: [{ t: 'Dimensioni', f: [HEIGHT(180, 1000, 700)] }, { t: 'Dettagli', f: [DETAIL, { k: 'clocks', l: 'Quadranti dell\'orologio', sw: 1 }, { k: 'pinnacles', l: 'Pinnacoli', sw: 1 }] }]
  };
})());
