// Torre Eiffel (1889): 330 m con l'antenna, 125 m di lato a terra, piattaforme a 57, 115 e 276 m.
// Quattro facce inclinate per ogni tronco, infilate fra le piattaforme; in cima il faro e l'antenna incrociata.
Modelli.add((() => {
  const G = Geo, K = Monumenti, { mix } = G, { DETAIL, HEIGHT } = K;

  function build(p) {
    const M = K.start(p, H => H, (T, w) => Math.max(92 * T, 45 * T + 73 * w)), { T, wall, H } = M, f = H / 330, m = wall + .3, bar = Math.max(wall + .2, 1.5 * f), R = M.rich;
    const P1 = 57 * f, P2 = 115 * f, P3 = 272 * f, open = p.lattice;
    const base = K.ground(M, { a: 63 * f + T, text: this.plate });

    /* ---- Primo tronco: gambe a traliccio, arco e fascia sotto la piattaforma ---- */
    const legs = d => {
      const { H: h, half } = d, leg0 = Math.max(25 * f, 2 * T + 3 * m), leg1 = Math.max(17 * f, 2 * m + 5), band = h - d.lo - Math.max(10 * f, 2 * m + 3), inn = t => half(t) - mix(leg0, leg1, t / h), foot = 5 * f + T;
      const ys = 20 * f, r = inn(ys), top = band - 3.2 * bar, k = top - ys, ring = (e, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI; return [(r + e) * Math.cos(a), ys + (k + e) * Math.sin(a)]; });
      const gap = [[-inn(-9) , -9], [inn(-9), -9], ...ring(0)], holes = [];
      if (open) {
        const rib = bar * 1.25, solid = G.merge([[[-r - rib, ys], [r + rib, ys], ...ring(rib).slice(1, -1)]]);
        for (const s of [1, -1]) {
          const L = t => s * Math.max(inn(t) + bar, 0), O = t => s * (half(t) - bar), z = K.lattice(t => Math.min(L(t), O(t)), t => Math.max(L(t), O(t)), foot, band - bar, [3, 5, 6][R], bar);
          holes.push(...G.diff(z, solid));
          const tri = [[s * (r - 14 * f), band - bar], [s * inn(band) , band - bar], [s * inn(ys), ys]]; holes.push(...G.diff([G.area(tri) < 0 ? tri.reverse() : tri], [...solid]));   // vuoto fra gamba e arco
        }
        const n = [7, 11, 15][R], W = half(band) - m; holes.push(...K.lattice(() => -W, () => W, band + bar * .4, h - d.lo - m, 1, bar * .85, K.fits(2 * W, Math.max(5, 2 * W / n), 0, n)));
      }
      return { gaps: [gap], holes };
    };
    /* ---- Tronchi superiori ---- */
    const upper = n => d => {
      const { H: h, half, hi, lo } = d, a = lo + 3 * f + T * .8, b = hi - 3 * f - T * .8; if (!open) return { marks: [K.line(-half(a), a, half(a), a), K.line(-half(b), b, half(b), b), K.line(-half(a) + m, a, half(b) - m, b), K.line(half(a) - m, a, -half(b) + m, b)] };
      return { holes: K.lattice(t => -half(t) + m, t => half(t) - m, a, b, n, bar) };
    };
    const second = d => {                          // fra la prima e la seconda piattaforma le gambe sono ancora separate
      const { H: h, half, hi, lo } = d, a = lo + T + 3 * f, b = hi - Math.max(9 * f, T + m), leg = t => Math.max(half(t) * .46, 2 * m + 2.5), top = mix(a, b, .8), W = half(b) - m; if (!open) return upper(1)(d);
      const inn = t => half(t) - leg(t), hole = [[-inn(a), a], [inn(a), a], [inn(top), top], ...Array.from({ length: 9 }, (_, i) => { const v = (i + 1) / 10 * Math.PI; return [inn(top) * Math.cos(v), top + (b - bar - top) * Math.sin(v)]; }), [-inn(top), top]], out = [hole];
      for (const s of [1, -1]) { const L = t => s * (inn(t) + bar), O = t => s * (half(t) - m); out.push(...K.lattice(t => Math.min(L(t), O(t)), t => Math.max(L(t), O(t)), a, b - bar, [2, 3, 4][R], bar)); }
      out.push(...K.lattice(() => -W, () => W, b, hi - m, 1, bar * .85, K.fits(2 * W, 5, 0, [4, 6, 9][R]))); return { holes: out };
    };
    const feet = W => { const c = 12.5 * f, h = Math.max(9 * f, 1.6 * T); return [[-W + c, h], [W - c, h]]; };
    const s1 = K.storey(M, base, null, { id: 'leg', name: 'Gambe, {0}', y0: 0, y1: P1, a0: 62.5 * f, a1: 37 * f, front: legs, tb: feet });
    const rim = 3 * f + T, p1 = K.plate(M, { id: 'deck1', name: 'Prima piattaforma', y: P1, a: 37 * f + rim, r: 1 }), hole = 14 * f; p1.shape = G.diff(p1.shape, [G.rect(-hole, -hole, hole, hole)]);
    s1.forEach(q => { for (const s of [-1, 1]) K.peg(M, q, p1, s * 24 * f, 9 * f, 1); });
    const s2 = K.storey(M, p1, null, { id: 'mid', name: 'Secondo tronco, {0}', y0: P1 + T, y1: P2, a0: Math.min(32 * f, 37 * f - 1.75 * T - wall), a1: 21.5 * f, front: second, tb: W => [[-.77 * W, .3 * W], [.77 * W, .3 * W]] });
    const p2 = K.plate(M, { id: 'deck2', name: 'Seconda piattaforma', y: P2, a: 21.5 * f + rim, r: 1 }); s2.forEach(q => { for (const s of [-1, 1]) K.peg(M, q, p2, s * (q.hw(q.H) - 7.4 * f), 4 * f, 1); });
    const s3 = K.storey(M, p2, null, { id: 'up', name: 'Terzo tronco, {0}', y0: P2 + T, y1: P3, a0: 17 * f, a1: 8.6 * f, front: upper([5, 8, 10][R]), tb: W => [[0, .9 * W]] });
    const p3 = K.plate(M, { id: 'deck3', name: 'Terza piattaforma', y: P3, a: 8.6 * f + rim, r: 1 }); s3.forEach(q => K.peg(M, q, p3, 0, T, 1));

    /* ---- Ringhiere ---- */
    const rails = (low, id, y, a) => K.storey(M, low, null, { id, name: 'Ringhiera, {0}', y0: y, y1: y + Math.max(5.5 * f, 2 * wall + 3), a0: a, front: d => { const n = K.fits(2 * d.half(0) - m, Math.max(1.6, 1.8 * f), wall, 40), step = (2 * d.half(0) - m) / n; return { holes: K.row(n, n * step / 2, x => G.rect(x - (step - wall) / 2, wall, x + (step - wall) / 2, d.H - wall)) }; }, tb: W => [[0, .5 * W]] });
    const r1 = p.rails ? rails(p1, 'railA', P1 + T, 37 * f + rim - wall) : [], r2 = p.rails ? rails(p2, 'railB', P2 + T, 21.5 * f + rim - wall) : [];

    const y4 = P3 + T, top = H - y4, w = Math.max(5.2 * f, T / 2 + wall + .8);
    const tip = K.spire(M, p3, { y0: y4, id: 'tip', name: 'Faro e antenna', name0: 'Faro, innesto', cross: .3, tab: 1.3 * T, prof: [[0, w], [top * .2, w], [top * .3, w * .8], [top * .36, Math.max(wall * .6, 1.1 * f)], [top, Math.max(wall * .5, .5 * f)]] });

    M.step('Gambe', 'Infila le quattro facce inclinate nella base, prima fronte e retro. Restano un po\' aperte: le stringe la prima piattaforma.', K.down(base, [s1[0], s1[2], s1[1], s1[3]]));
    M.step('Prima piattaforma', 'Raddrizza le facce una alla volta e fai scendere la piattaforma sulle linguette.', K.down(p1));
    M.step('Secondo tronco', 'Infila le facce nella piattaforma, poi chiudi con quella di sopra.', K.down([s2[0], s2[2], s2[1], s2[3], p2]));
    if (r1.length) M.step('Ringhiere', 'Infila le ringhiere lungo il bordo delle piattaforme.', K.down([r1[0], r1[2], r1[1], r1[3], r2[0], r2[2], r2[1], r2[3]]));
    M.step('Terzo tronco', 'Infila le facce nella piattaforma, poi chiudi con quella di sopra.', K.down([s3[0], s3[2], s3[1], s3[3], p3]));
    M.step('Cima', 'Infila il pezzo basso nel solaio, poi fai scendere l\'altro nella sua fessura.', K.down(tip));
    return K.finish(M);
  }

  return {
    id: 'eiffel', name: 'Torre Eiffel', file: 'torre_eiffel', plate: 'TOUR EIFFEL 1889', ord: 10, based: true, build, view: [.62, .16],
    icon: '<path d="M15 2v6M13.500 8h3M14 8l-1.500 9h5L16 8M11.500 17h7M12.500 17L9 25h2.500c.5-2.500 6.500-2.500 7 0H21l-3.500-8M10.700 21.500h8.600M7 25h16"/>',
    def: { height: 330, rich: 'mid', lattice: true, rails: true, text: '' },
    fields: [{ t: 'Dimensioni', f: [HEIGHT(180, 1000, 700)] }, { t: 'Dettagli', f: [DETAIL, { k: 'lattice', l: 'Traliccio traforato', sw: 1 }, { k: 'rails', l: 'Ringhiere', sw: 1 }] }]
  };
})());
