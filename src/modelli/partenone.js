// Partenone di Atene (438 a.C.): 69,5 × 30,9 m sullo stilobate, 8 colonne in fronte e 17 sui lati, colonne di 10,4 m.
// Le due fronti stanno alle estremità dell'asse x; il tetto si infila sui timpani e sulle capriate.
Modelli.add((() => {
  const G = Geo, K = Monumenti, V = Kit.v3, { DETAIL, line, loop, four } = K;

  function build(p) {
    const M = K.start(p, L => L, (T, w) => 43 * T + 35 * w, 'length'), { T, wall } = M, L = M.H, f = Math.min((L - 2 * wall - 1) / 74.8, (L - 6 * wall - 3.4) / 68.4), R = M.rich, m = wall + .3; M.H = 0;
    const A = 34.2 * f, B = 14.9 * f, st = Math.max(1.6 * f, wall + .6), base = K.ground(M, { a: A + 3 * st + 1, b: B + 3 * st + 1, text: this.plate, m: .8 });
    const steps = [2, 1, 0].map((k, i) => { const q = K.plate(M, { id: 'step' + i, name: 'Gradino {0}', args: [i + 1], group: 'step', y: i * T, a: A + wall + .5 + k * st, b: B + wall + .5 + k * st }); q.ex = [0, i * .05, 0]; return q; }), top = steps[2], y0 = 3 * T, y1 = y0 + 13.7 * f;

    /* ---- Colonnato: un pettine per lato, con la trabeazione in alto ---- */
    const cw = Math.max(1.95 * f, wall + .5), hc = 10.4 * f;
    function comb(n, inset, cella) {
      return d => {
        const W = d.half(0) - inset, xs = Array.from({ length: n }, (_, i) => -W + cw / 2 + (2 * W - cw) * i / (n - 1)), t0 = cw * .4, cap = .75 * f, marks = [], keep = [G.rect(-d.half(0), hc, d.half(0), d.H)];
        for (const x of xs) {
          keep.push([[x - cw / 2, -1], [x + cw / 2, -1], [x + t0, hc - cap], [x + cw * .56, hc - cap * .45], [x + cw * .56, hc + .5], [x - cw * .56, hc + .5], [x - cw * .56, hc - cap * .45], [x - t0, hc - cap]]);
          const c = [1, 2, 3][R]; for (let i = 0; i < c; i++) { const k = c > 1 ? i / (c - 1) - .5 : 0, w = (cw - 1.4) * .8; marks.push([[x + k * w, .8], [x + k * w * .8, hc - cap - .3]]); }
        }
        if (!cella) {                             // architrave liscio, triglifi del fregio
          const a = hc + 1.35 * f, b = hc + 2.8 * f, r = d.half(0) - .3; marks.push(line(-r, a, r, a), line(-r, b, r, b));
          for (let i = 0; i < 2 * n - 1; i++) { const x = G.mix(xs[0], xs[n - 1], i / (2 * n - 2)); for (const k of R > 1 ? [-1, 0, 1] : [-1, 1]) marks.push(line(x + k * .32 * f, a, x + k * .32 * f, b)); }
        }
        d.xs = xs; const all = [G.rect(-d.half(0), 0, d.half(0), d.H)]; return { gaps: G.diff(all, G.merge(keep)), marks };
      };
    }
    const row = (o, n, inset, cella) => { let xs; const f0 = comb(n, inset, cella), q = K.wall(M, { y0, y1, ...o, draw: d => { const r = f0(d); xs = d.xs; return r; } }); q.band = hc; xs.forEach((x, i) => K.peg(M, q, top, x, Math.max(wall * .9, cw * .62), -1, { more: o.deep && (i === 1 || i === n - 2) ? [steps[1], steps[0], base] : [] })); return q; };
    const ends = [1, 3].map(side => row({ id: 'front' + side, name: 'Fronte, {0}', side, out0: A, half: () => B, deep: true }, 8, 0)), sides = [0, 2].map(side => row({ id: 'side' + side, name: 'Colonnato, {0}', side, out0: B, half: () => A - T - M.c / 2 - .03 }, 17, wall * .8)), walls = [];
    /* ---- Cella: due porte e, davanti, sei colonne ---- */
    if (p.cella) {
      const a = 23 * f, b = 9.6 * f, blocks = d => { const W = d.half(0), n = [4, 7, 10][R], marks = []; for (let i = 1; i < n; i++) marks.push(line(-W + .5, d.H * i / n, W - .5, d.H * i / n)); return { marks, gaps: d.side % 2 ? [G.rect(-2.4 * f, -9, 2.4 * f, 9.4 * f)] : [] }; };
      walls.push(...K.storey(M, top, null, { id: 'cella', name: 'Cella, {0}', y0, y1, a0: a, b0: b, front: blocks })); walls.sort((p, q) => p.side % 2 - q.side % 2);
      for (const side of [1, 3]) walls.push(row({ id: 'porch' + side, name: 'Vestibolo, {0}', side, out0: 28.4 * f, half: () => b }, 6, 0, true));
    }
    /* ---- Soffitto, timpani, capriate, falde ---- */
    const oa = A + Math.max(1 * f, wall + .5), ob = B + Math.max(1 * f, wall + .5), roofT = y1 + T, ceil = K.plate(M, { id: 'ceil', name: 'Soffitto e cornice', y: y1, a: oa, b: ob }); K.cap(M, [...ends, ...sides], ceil, W => [[0, Math.min(.3 * W, 40)]]); if (walls.length) K.cap(M, walls, ceil, W => [[0, Math.min(.3 * W, 30)]]);
    const g = Math.atan(.262), cg = Math.cos(g), sg = Math.sin(g), eave = ob + .7 * f, slope = (s, e) => ({ u: [s, 0, 0], v: [0, sg, -s * cg], n: [0, cg, s * sg], e });
    const roofs = [1, -1].map(s => { const F = slope(s), o = V.add([0, roofT + .05, s * eave], V.mul(F.n, T / 2)), len = (eave + (T / 2) * sg - (T / 2 * sg + .06)) / cg, marks = [], X = oa + .4 * f, n = [17, 25, 35][R];
      for (let i = 1; i < n; i++) { const x = -X + 2 * X * i / n; marks.push(line(x, .6, x, len - .6)); } for (let j = 1; j < 3 + R; j++) marks.push(line(-X + .6, len * j / (3 + R), X - .6, len * j / (3 + R)));
      const q = M.part({ id: s > 0 ? 'roofA' : 'roofB', name: s > 0 ? 'Falda, fronte' : 'Falda, retro', group: 'wall', frame: { o, u: F.u, v: F.v, n: F.n }, shape: [G.rect(-X, 0, X, len)], marks: p.details ? marks : [], ex: [0, .42, s * .12] }); q.dir = V.mul(F.n, -1); q.s = s; return q; });
    const zf = eave - (T / 2 + wall * .6) / Math.tan(g), rise = (eave) * Math.tan(g), nt = [1, 2, 3][R], trusses = [];
    for (let i = 0; i < nt + 2; i++) {
      const end = !i || i === nt + 1, x = G.mix(A - T / 2, -A + T / 2, i / (nt + 1)), sd = x >= 0 ? 1 : -1, q = M.part({ id: 'gable' + i, name: end ? 'Timpano, {0}' : 'Capriata {0}', args: [end ? { t: i ? 'sinistra' : 'destra' } : i], group: 'wall', frame: { o: [x, roofT, 0], u: [0, 0, -sd], v: K.UP, n: [sd, 0, 0] }, shape: [[[-zf, -.5], [zf, -.5], [zf, 1], [0, rise + 5], [-zf, 1]]], ex: [sd * (end ? .12 : 0), .28, 0] });
      const W = zf; for (const s of [-1, 1]) K.peg(M, q, ceil, s * .34 * W, .16 * W, -1);
      for (const r of roofs) { const c = V.add([x, roofT + (eave - .42 * eave) * Math.tan(g), 0], [0, 0, r.s * .42 * eave]); K.peg(M, q, r, 0, .16 * W, 1, { dir: r.frame.v, at: V.add(c, V.mul(r.frame.n, T / 2)) }); }
      if (end) {                                  // cornice del timpano e processione di figure, più alte al centro
        const tri = k => { const b = zf * .86 - k, h = rise - 1.5 * f - k * .4; return loop([[-b, .9 * f + k * .4], [b, .9 * f + k * .4], [0, h]]); }; if (p.details) q.marks.push(tri(0));
        if (p.sculptures && p.details) { const n = [5, 7, 9][R]; for (let j = 0; j < n; j++) { const z = (j - (n - 1) / 2) / ((n - 1) / 2) * zf * .56, h = (rise - 2.1 * f) * (1 - Math.abs(z) / (zf * .8)), w = Math.min(h * .3, zf * .5 / n), b = 1.05 * f; if (h < 1.6) continue; q.marks.push([[z - w, b], [z - w * .5, b + h * .62], [z + w * .5, b + h * .62], [z + w, b], [z - w, b]], loop(G.circle([z, b + h * .8], h * .16))); } }
      }
      trusses.push(q);
    }
    M.step('Base e gradini', 'Appoggia sulla base i tre gradini, dal più grande al più piccolo: li terranno fermi le linguette lunghe delle due fronti.', K.down(base, steps));
    if (walls.length) M.step('Cella', 'Infila nello stilobate le pareti della cella e le due file di sei colonne.', K.down(walls));
    M.step('Colonnato', 'Infila le due fronti fino alla base, poi i due lati lunghi. Procedi piano: ogni colonna ha la sua linguetta.', K.down(ends, sides));
    M.step('Soffitto', 'Fai scendere la cornice su tutte le linguette, partendo da un\'estremità.', K.down(ceil)); M.step('Timpani e capriate', 'Infila i due timpani alle estremità e le capriate in mezzo.', K.down(trusses));
    M.step('Tetto', 'Appoggia le due falde sui timpani: le linguette entrano nelle fessure.', roofs.map(part => ({ part, dir: part.dir })));
    return K.finish(M);
  }

  return {
    id: 'partenone', name: 'Partenone', file: 'partenone', plate: 'PARTENONE', ord: 15, based: true, build, view: [.95, .24],
    icon: '<path d="M2.500 10L15 4.500 27.500 10zM3.500 10v3h23v-3M5 13v9M9 13v9M13 13v9M17 13v9M21 13v9M25 13v9M3.500 22h23M2.500 24h25M1.500 26h27"/>',
    def: { length: 260, rich: 'mid', cella: true, sculptures: true, text: '' },
    fields: [{ t: 'Dimensioni', f: [{ k: 'length', l: 'Lunghezza', u: 'mm', a: 140, b: 900, sb: 600 }] }, { t: 'Dettagli', f: [DETAIL, { k: 'cella', l: 'Cella interna', sw: 1 }, { k: 'sculptures', l: 'Figure nei timpani', sw: 1 }] }]
  };
})());
