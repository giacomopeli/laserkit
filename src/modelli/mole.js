// Mole Antonelliana di Torino (1889): 167,5 m, cupola quadrangolare a padiglione, tempietto a due ordini e guglia con la stella.
Modelli.add((() => {
  const G = Geo, K = Monumenti, { DETAIL, HEIGHT, loop, row, fits } = K;

  function build(p) {
    const M = K.start(p, H => H, (T, w) => Math.max(90 * T, 36 * T + 52 * w)), { T, wall, H } = M, f = H / 167.5, R = M.rich, m = wall + .3, base = K.ground(M, { a: 23 * f + (p.portico ? 2 * f : 0) + T, b: 23 * f + T + (p.portico ? 5 * f : 0), text: this.plate });
    const over = (a, k = 0) => a + Math.max(k, (wall + .4) / f), y = [0, 19, 35, 46, 61, 75.5, 87, 95.5, 103].map(v => v * f);
    const count = (W, lo, w) => { let n = fits(2 * W, w, wall, [5, 7, 9][R]); if (n % 2 === 0) n--; return Math.max(1, Math.min(n, n)); };
    /* ---- Pareti: lesene incise e finestre in mezzo ---- */
    const bays = (rows, o = {}) => d => {
      const W = d.half(0) - m * .5, n = count(W, 0, o.w || 4.2 * f), step = 2 * W / n, w = Math.min(step - wall - 1, step * .52), lo = d.lo + m + (o.foot || 0), hh = (d.H - lo - d.lo - m) / rows, holes = [], marks = [];
      for (let j = 0; j < rows; j++) holes.push(...row(n, W, (x, i) => o.door && !j && !d.side && i === (n - 1) / 2 ? K.arch(x, 0, w * 1.2, hh * .9 + lo) : (o.shape || K.arch)(x, lo + j * hh + wall * .5, w, hh - wall)));
      if (R) for (let i = 1; i < n; i++) { const x = -W + i * step; for (const e of R > 1 ? [-.22, .22] : [0]) marks.push(K.line(x + e * (step - w), d.lo + .6, x + e * (step - w), d.H - d.lo - .6)); }
      return { holes: o.door && !d.side ? holes.filter((_, i) => i !== (n - 1) / 2) : holes, gaps: o.door && !d.side ? [holes[(n - 1) / 2]] : [], marks };
    };
    const attic = d => { const W = d.half(0) - m * .5, n = count(W, 0, 6 * f), step = 2 * W / n, r = Math.min(step - wall - .8, 2 * (d.H - 2 * m)) * .46; return { holes: row(n, W, x => K.arch(x, d.H * .5 - r * .55, 2 * r, r * 1.1)), marks: [K.line(-W, m, W, m)] }; };
    // cupola: costoloni che convergono e file di finestrelle, più piccole salendo
    const dome = (rows, w0) => d => {
      const marks = [], n = [4, 6, 8][R], holes = []; for (let i = 1; i < n; i++) { const k = i / n * 2 - 1; marks.push([[k * d.half(d.lo + .5), d.lo + .5], [k * d.half(d.H - d.lo - .5), d.H - d.lo - .5]]); }
      if (p.windows) for (let j = 0; j < rows; j++) { const t = d.lo + m + (d.H - 2 * d.lo - 2 * m) * (j + .2) / rows, W = d.half(t), c = n - 2 >= 4 ? 4 : 2, h = Math.min(4.6 * f, (d.H - 2 * d.lo - 2 * m) / rows * .62); for (let i = 0; i < c; i++) { const k = (Math.floor((n - c) / 2) + i + .5) / n * 2 - 1; holes.push(K.arch(k * W, t, Math.max(1.5, Math.min(w0 * f, 2 * W / n - wall)), Math.max(2.4, h))); } }
      return { holes, marks };
    };
    const S = (i, id, name, low, a0, a1, fn, o = {}) => K.storey(M, low, null, { id, name, y0: y[i] + (i ? T : 0), y1: y[i + 1], a0: a0 * f, a1: a1 * f, front: fn, ...o });
    const deck = (id, name, i, a) => K.plate(M, { id, name, y: y[i], a: a * f, r: .5 }), top = (...a) => K.cap(M, ...a), four = K.four;
    const DUE = K.TWO, UNO = K.MID, END = (W, r) => K.pair(Math.min(.6 * W, r), Math.min(T, .3 * W));

    const s0 = S(0, 'ground', 'Pianterreno, {0}', base, 22, 22, bays(2, { door: true })), d0 = deck('deck0', 'Cornice del pianterreno', 1, over(22, 1.2)); top(s0, d0);
    const s1 = S(1, 'first', 'Primo ordine, {0}', d0, 20.4, 20.4, bays(1)), d1 = deck('deck1', 'Cornice del primo ordine', 2, over(20.4, 1.2)); top(s1, d1);
    const s2 = S(2, 'attic', 'Attico, {0}', d1, 19, 19, attic), d2 = deck('deck2', 'Cornice della cupola', 3, over(19, 1)); top(s2, d2, DUE);
    const s3 = S(3, 'domeA', 'Cupola in basso, {0}', d2, 18, 15.4, dome(2, 2), { tb: UNO }), d3 = deck('deck3', 'Primo anello', 4, over(15.4)); top(s3, d3, DUE);
    const s4 = S(4, 'domeB', 'Cupola a metà, {0}', d3, 15, 11.2, dome(2, 1.7), { tb: UNO }), d4 = deck('deck4', 'Secondo anello', 5, over(11.2)); top(s4, d4, DUE);
    const s5 = S(5, 'domeC', 'Cupola in alto, {0}', d4, 10.8, 7.2, dome(1, 1.4), { tb: UNO }), d5 = deck('deck5', 'Terrazza panoramica', 6, over(7.2, 1.5)); top(s5, d5, DUE);
    const open = d => { const W = d.half(0) - m * .3, n = fits(2 * W, 1.6, wall, 4), w = 2 * W / n - wall - .2; return { holes: row(n, W, x => K.arch(x, m, w, d.H - 2 * m)) }; };
    const s6 = S(6, 'lampA', 'Tempietto, {0}', d5, 6.4, 6.4, open, { tb: UNO }), d6 = deck('deck6', 'Solaio del tempietto', 7, over(6.4)); top(s6, d6, DUE);
    const s7 = S(7, 'lampB', 'Lanterna, {0}', d6, 5.4, 5.4, open, { tb: UNO }), d7 = deck('deck7', 'Solaio della guglia', 8, over(5.4)); top(s7, d7, END);

    /* ---- Guglia con la stella ---- */
    const y8 = y[8] + T, h = H - y8, w = Math.max(3.8 * f, T / 2 + wall + 1.5), r = Math.max(4.2 * f, 4), star = Array.from({ length: 10 }, (_, i) => G.rot([0, i % 2 ? r * .45 : r], i * Math.PI / 5)).map(v => [v[0], h - r + v[1]]), thin = Math.max(wall * .55, .7 * f);
    const tip = K.spire(M, d7, { y0: y8, cross: .3, tab: 1.6 * T, name: 'Guglia con la stella', prof: [[0, w], [h * .16, w * .82], [h * .165, w], [h * .19, w], [h * .195, w * .75], [h * .36, w * .6], [h * .365, w * .75], [h * .385, w * .75], [h * .39, w * .5], [h * .62, Math.max(thin, w * .34)], [h - r, thin]], add: [star] });

    /* ---- Portico: colonne libere, architrave e timpano davanti all'ingresso ---- */
    const extra = []; let porch = null;
    if (p.portico) {
      const W = 11 * f, hc = 13.5 * f, n = [4, 6, 6][R], out = 22 * f + 6 * f, step = (2 * W - 2.4 * f) / (n - 1), cw = Math.max(wall + .4, 1.9 * f), beam = 2.8 * f, sh = G.merge([...Array.from({ length: n }, (_, i) => { const x = -W + 1.2 * f + i * step; return G.rect(x - cw / 2, 0, x + cw / 2, hc + .5); }), G.rect(-W, hc, W, hc + beam), [[-W - f, hc + beam - .1], [W + f, hc + beam - .1], [0, hc + beam + 4.2 * f]]]);
      porch = M.part({ id: 'porch', name: 'Portico', group: 'wall', frame: { o: [0, 0, out], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, shape: sh, marks: p.details ? [K.line(-W, hc + beam, W, hc + beam), loop([[-W * .72, hc + beam + .9 * f], [W * .72, hc + beam + .9 * f], [0, hc + beam + 3.4 * f]])] : [], ex: [0, 0, .5] });
      for (let i = 0; i < n; i++) K.peg(M, porch, base, -W + 1.2 * f + i * step, Math.max(cw * .7, wall), -1);
      extra.push(porch);
    }

    const T1 = 'Infila le quattro pareti nel solaio, poi fai scendere quello di sopra sulle loro linguette.', T2 = 'Raddrizza le facce inclinate una alla volta e chiudi con il solaio di sopra.';
    M.step('Base e pianterreno', 'Infila le quattro pareti nella base, poi fai scendere il solaio sulle loro linguette.', K.down(base, four(s0), d0)); if (porch) M.step('Portico', 'Infila le colonne del portico nelle fessure davanti all\'ingresso.', K.down(porch));
    M.step('Primo ordine e attico', T1, K.down(four(s1), d1, four(s2), d2)); M.step('Cupola in basso', T2, K.down(four(s3), d3)); M.step('Cupola a metà', T2, K.down(four(s4), d4)); M.step('Cupola in alto', T2, K.down(four(s5), d5));
    M.step('Tempietto e lanterna', T1, K.down(four(s6), d6, four(s7), d7)); M.step('Cima', 'Infila il pezzo basso nel solaio, poi fai scendere l\'altro nella sua fessura.', K.down(tip));
    return K.finish(M);
  }

  return {
    id: 'mole', name: 'Mole Antonelliana', file: 'mole_antonelliana', plate: 'MOLE ANTONELLIANA', ord: 12, based: true, build, view: [.62, .16],
    icon: '<path d="M15 1v9M13.500 10h3v3h-3zM13 13h4M12.500 13C10.500 15 9 17 8.500 19.500h13C21 17 19.500 15 17.500 13M12.500 19.500l1-6M17.500 19.500l-1-6M7.500 19.500h15M8 19.500V25M22 19.500V25M11 25v-3h2v3M17 25v-3h2v3M6 25h18"/>',
    def: { height: 340, rich: 'mid', portico: true, windows: true, text: '' },
    fields: [{ t: 'Dimensioni', f: [HEIGHT(180, 1000, 700)] }, { t: 'Dettagli', f: [DETAIL, { k: 'portico', l: 'Portico', sw: 1 }, { k: 'windows', l: 'Finestre della cupola', sw: 1 }] }]
  };
})());
