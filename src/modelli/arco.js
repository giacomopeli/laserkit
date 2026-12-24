// Arco di Trionfo dell'Étoile (1836): 49,5 m di altezza, 44,8 di larghezza, 22,2 di profondità.
// Oltre alle quattro facciate ci sono le pareti dei due passaggi, incrociate a mezza altezza dentro i piloni.
Modelli.add((() => {
  const G = Geo, K = Monumenti, { DETAIL, HEIGHT, loop, line, four } = K;

  function build(p) {
    const M = K.start(p, H => H, (T, w) => Math.max(26 * T + 14 * w, 52.5 * w)), { T, wall, H } = M, f = H / 49.5, R = M.rich, m = wall + .3, A = 22.4 * f, B = 11.1 * f, big = [7.3 * f, 29.2 * f], small = [4.2 * f, 18.7 * f];
    const base = K.ground(M, { a: A + T, b: B + T, text: this.plate, m: .8 }), y1 = 35 * f, y2 = 45.2 * f, art = p.reliefs, gate = ([r, h]) => K.arch(0, -9, 2 * r, h + 9), ring = ([r, h], e) => { const a = K.arch(0, 0, 2 * (r + e), h + e); return a.slice(1).concat([a[0]]); };
    /* ---- Facciate ---- */
    const frame = (cx, y0, w, h) => [loop(G.rect(cx - w / 2, y0, cx + w / 2, y0 + h)), loop(G.rect(cx - w / 2 + .5 * f, y0 + .5 * f, cx + w / 2 - .5 * f, y0 + h - .5 * f))];
    const swords = (cx, cy, r) => [1, -1].flatMap(s => { const P = (x, y) => G.add([cx, cy], G.rot([x, y], s * .62)); return [[P(-.05 * r, -r), P(-.05 * r, .8 * r), P(0, r), P(.05 * r, .8 * r), P(.05 * r, -r)], [P(-.24 * r, -.62 * r), P(.24 * r, -.62 * r)]]; });
    const face = (g, W) => d => {
      const marks = [], fr = [d.H - 3.4 * f, d.H - 1.1 * f], pier = (g[0] + W) / 2, w = (W - g[0]) * .7, imp = g[1] - g[0], low = 20.5 * f;
      marks.push(ring(g, 1.1 * f), line(-W + .3, fr[0] - .6 * f, W - .3, fr[0] - .6 * f)); if (R) marks.push(...K.meander(W - 1.2 * f, ...fr));
      for (const s of [1, -1]) {
        marks.push(line(s * (g[0] + 1.1 * f), imp, s * (W - .3), imp), line(s * (g[0] + 1.1 * f), imp - .8 * f, s * (W - .3), imp - .8 * f), line(s * (g[0] + .5 * f), 2.4 * f, s * (W - .3), 2.4 * f));
        if (!art) continue; const lo = 4.6 * f, hi = Math.min(imp - 1.8 * f, 17.5 * f); marks.push(...frame(s * pier, lo, w, hi - lo));
        const r = Math.min(w * .3, (hi - lo) * .3), cy = (lo + hi) / 2; if (R) marks.push(...K.wreath(s * pier, cy, r, R > 1 ? 7 : 5)); if (w > 8 * f) marks.push(...swords(s * pier, cy, r * .62));
        const y = Math.max(imp + 1.3 * f, low + 2 * f); if (fr[0] - y > 6 * f) { marks.push(...frame(s * (W - w * .5 - 1.4 * f), fr[0] - 1.6 * f - 4.6 * f, w, 4.6 * f)); if (R) marks.push(...[-.3, 0, .3].map(k => loop(G.circle([s * (W - w * .5 - 1.4 * f) + k * w, fr[0] - 3.9 * f], Math.min(1.1 * f, w * .12))))); }
      }
      return { gaps: [gate(g)], marks };
    };
    // attico: scudi rotondi fra due cornici
    const attic = d => { const W = d.half(0) - .8 * f, n = Math.max(3, Math.round(W / (R > 1 ? 1.9 : 2.6) / f)), marks = [line(-W, 1.6 * f, W, 1.6 * f), line(-W, d.H - 1.4 * f, W, d.H - 1.4 * f)], r = Math.min(1.35 * f, W / n * .8), cy = d.H / 2; if (art) K.row(n, W, x => { marks.push(loop(G.circle([x, cy], r))); if (R) marks.push(loop(G.circle([x, cy], r * .45))); }); K.row(n + 1, W * (n + 1) / n, x => { if (Math.abs(x) < W + .1) marks.push(line(x, 2.2 * f, x, d.H - 2 * f)); }); return { marks }; };
    const comb = d => { const W = d.half(0) - m * .4, n = K.fits(2 * W, 1.5 * f, wall, [9, 17, 25][R]), w = 2 * W / n - wall - .2; return { holes: K.row(n, W, x => K.arch(x, m, w, d.H - 2 * m)) }; };

    const s0 = K.storey(M, base, null, { id: 'face', name: 'Facciata, {0}', y0: 0, y1, a0: A, b0: B, front: face(big, A), side: face(small, B - T) });
    // passaggi: due pareti lungo ogni direzione, forate dall'arco dell'altra
    const inner = [1, 3, 0, 2].map((side, i) => { const cross = i < 2, half = (cross ? B : A) - T - M.c / 2 - .05, q = K.wall(M, { id: 'pass' + i, name: cross ? 'Passaggio grande, {0}' : 'Passaggio piccolo, {0}', side, y0: 0, y1, out0: (cross ? big[0] : small[0]) + T, half: () => half, draw: () => ({ gaps: [gate(cross ? small : big)] }) }); q.ex = q.ex.map((v, i) => i === 1 ? v : v * .5); return q; });
    for (const q of inner) { const cross = q.side % 2, g = cross ? small[0] : big[0], end = q.hw(0), c = (g + T + end) / 2 + wall / 2, w = Math.min((end - g - T) * .5, 9 * f); for (const s of [-1, 1]) K.peg(M, q, base, s * c, w, -1); }
    for (const a of inner.slice(0, 2)) for (const b of inner.slice(2)) M.lap(a, b, K.UP);
    const over = T + wall + .5, d1 = K.plate(M, { id: 'deck1', name: 'Cornicione', y: y1, a: A + Math.max(1.3 * f, wall + .4), b: B + Math.max(1.3 * f, wall + .4), r: .5 }); K.cap(M, s0, d1);
    for (const q of inner) K.peg(M, q, d1, 0, Math.min((q.side % 2 ? small[0] : big[0]) * 1.1, 40), 1);
    const s1 = K.storey(M, d1, null, { id: 'attic', name: 'Attico, {0}', y0: y1 + T, y1: y2, a0: 21.6 * f, b0: 10.4 * f, front: attic }), d2 = K.plate(M, { id: 'deck2', name: 'Terrazza', y: y2, a: 21.6 * f + Math.max(1.1 * f, over * .6), b: 10.4 * f + Math.max(1.1 * f, over * .6), r: .5 }); K.cap(M, s1, d2, K.ONE);
    const s2 = K.storey(M, d2, null, { id: 'comb', name: 'Coronamento, {0}', y0: y2 + T, y1: Math.max(H, y2 + T + 2 * wall + 2.5), a0: 21.6 * f, b0: 10.4 * f, front: comb });

    M.step('Passaggi interni', 'Infila nella base le due pareti del passaggio grande, poi fai scendere le altre due nelle loro fessure.', K.down(base, inner));
    M.step('Facciate', 'Infila le quattro facciate attorno ai passaggi, prima fronte e retro.', K.down(four(s0))); M.step('Cornicione', 'Fai scendere il cornicione su tutte le linguette, un lato alla volta.', K.down(d1));
    M.step('Attico', 'Infila le quattro pareti nel solaio, poi fai scendere quello di sopra sulle loro linguette.', K.down(four(s1), d2)); M.step('Coronamento', 'Infila il coronamento lungo il bordo della terrazza.', K.down(four(s2)));
    return K.finish(M);
  }

  return {
    id: 'arco', name: 'Arco di Trionfo', file: 'arco_di_trionfo', plate: 'ARC DE TRIOMPHE', ord: 14, based: true, build, view: [.5, .2],
    icon: '<path d="M4 25V8h22v17M3 11h24M5 8V4h20v4M11.500 25v-7a3.500 3.500 0 0 1 7 0v7M6.500 21v-6h2.500v6zM21 21v-6h2.500v6zM2 25h9.500M18.500 25H28"/>',
    def: { height: 180, rich: 'mid', reliefs: true, text: '' },
    fields: [{ t: 'Dimensioni', f: [HEIGHT(80, 600, 450)] }, { t: 'Dettagli', f: [DETAIL, { k: 'reliefs', l: 'Rilievi incisi', sw: 1 }] }]
  };
})());
