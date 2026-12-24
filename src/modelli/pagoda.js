// Pagoda giapponese a cinque piani, sulle proporzioni di quella dello Hōryū-ji (VII secolo): 32,5 m, tetti che si restringono salendo, cuspide ad anelli.
Modelli.add((() => {
  const G = Geo, K = Monumenti, { mix } = G, { DETAIL, HEIGHT, loop } = K;

  function build(p) {
    const n = p.floors, tall = 4.2 + 3.75 * n + 9.3, M = K.start(p, H => H, (T, w) => tall * ((n < 5 ? 3.62 - .2 * n : 2.62) * T + Math.max(0, w - .75 * T))), { T, wall, H } = M, f = H / tall, R = M.rich, m = wall + .3, base = K.ground(M, { a: 6.6 * f + T, text: this.plate, m: .7 });
    const body = i => mix(3.3, 1.95, n > 1 ? i / (n - 1) : 0) * f, eave = i => mix(6.6, 4.7, n > 1 ? i / (n - 1) : 0) * f, steps = [], walls = [];
    const four = K.four, top = (...a) => K.cap(M, ...a), deck = (id, name, y, a, args = [], shape) => K.plate(M, { id, name, args, y, a, r: .4, shape });
    // gronda: bordi appena rientranti, così gli angoli sembrano sollevarsi
    const roofEdge = a => { const s = a * .06, side = Array.from({ length: 13 }, (_, i) => { const k = i / 6 - 1; return [k * a, a - s * (1 - k ** 4)]; }), r = []; for (let q = 0; q < 4; q++) r.push(...side.slice(0, -1).map(v => G.rot(v, -q * Math.PI / 2))); return [G.area(r) < 0 ? r.reverse() : r]; };
    /* ---- Disegni ---- */
    const room = d => {                            // porta al centro, finestre a listelli ai lati, pilastri incisi
      const W = d.half(0), lo = m, hi = d.H - m, w = W * .3, holes = [K.line(-w, lo, w, lo, w, hi, -w, hi)], marks = [];
      if (p.lattice) { holes.length = 0; const c = K.fits(2 * w, Math.max(1.1, .18 * f), Math.max(1.2, wall * .7), [2, 3, 4][R]); holes.push(...K.row(c, w, x => G.rect(x - w / c + wall * .5, lo, x + w / c - wall * .5, hi))); const s = (W * .92 + w) / 2, sw = (W * .92 - w) - wall * 1.3; if (sw > 1.6) for (const k of [-1, 1]) holes.push(G.rect(k * s - sw / 2, d.H * .34, k * s + sw / 2, hi)); }
      for (const k of [-.94, -.4, .4, .94]) marks.push(K.line(k * W, .5, k * W, d.H - .5)); return { holes, marks };
    };
    const tiles = d => {                           // file di tegole, più fitte con il dettaglio
      const c = [7, 11, 15][R], marks = [], a = d.lo + .6, b = d.H - d.lo - .6; if (b - a < 2) return {}; for (let i = 0; i < c; i++) { const k = (i + .5) / c * 2 - 1; marks.push([[k * (d.half(a) - .7), a], [k * (d.half(b) - .7), b]]); } return { marks };
    };

    /* ---- Podio, poi per ogni piano: stanza, gronda, tetto ---- */
    const y0 = 1.5 * f, pod = K.storey(M, base, null, { id: 'pod', name: 'Podio, {0}', y0: 0, y1: y0, a0: 5 * f, front: d => ({ marks: [K.line(-d.half(0), d.H * .5, d.half(0), d.H * .5)], gaps: d.side ? [] : [] }) }), dp = deck('podium', 'Piano del podio', y0, 5 * f + wall + .5); top(pod, dp, K.ONE);
    steps.push(['Base e podio', 'Infila le quattro pareti nella base, poi fai scendere il solaio sulle loro linguette.', [base, four(pod), dp]]);
    let low = dp, y = y0 + T; const rise = 3.75 * f, hr = i => (i === n - 1 ? 2.15 : 1.95) * f;
    for (let i = 0; i < n; i++) {
      const b = body(i), e = eave(i), ye = y + (i ? rise - hr(i) - 2 * T : rise - hr(i) - T + .9 * f), next = i < n - 1 ? body(i + 1) + wall + .9 : 0, last = i === n - 1;
      const w = K.storey(M, low, null, { id: 'room' + i, name: 'Piano {1}, {0}', y0: y, y1: ye, a0: b, front: room, tb: K.MID }); w.forEach(q => q.args.push(i + 1));
      const g = deck('eave' + i, 'Gronda {0}', ye, 0, [i + 1], roofEdge(e)); top(w, g, K.TWO);
      const yr = ye + T + hr(i); let a1 = next - wall - .4; const a0of = () => (e * .94 - wall - .5 + T * a1 / hr(i)) / (1 + T / hr(i));   // la fessura resta dentro la gronda
      if (last) for (let k = 0; k < 6; k++) { const g = (a0of() - a1) / hr(i); a1 = Math.max(.9 * f, T * (Math.hypot(1, g) + g) + 1.6 * T / 2 + wall + .4); }   // in cima resta posto per l'innesto della cuspide
      const a0 = a0of(), t = K.storey(M, g, null, { id: 'roof' + i, name: 'Tetto {1}, {0}', y0: ye + T, y1: yr, a0, a1, front: tiles, tb: W => [[-.5 * W, .3 * W], [.5 * W, .3 * W]] }); t.forEach(q => q.args.push(i + 1));
      const d = deck('deck' + i, last ? 'Colmo' : 'Balcone {0}', yr, a1 + wall + .4, [i + 1]); top(t, d, (W, r) => last ? [[0, Math.min(W, 1.3 * T)]]  : K.TWO(W, r));
      steps.push(['Piano {0}', 'Infila le quattro pareti e fai scendere la gronda; poi infila le quattro falde del tetto e chiudi con il solaio di sopra.', [four(w), g, four(t), d], [i + 1]]); low = d; y = yr + T;
    }
    /* ---- Cuspide ad anelli (sōrin) ---- */
    const h = H - y, w = Math.max(.95 * f, T / 2 + wall + .6), th = Math.max(wall * .55, .17 * f), prof = [[0, w], [h * .13, w], [h * .19, w * .55]], rings = [5, 7, 9][R], r0 = h * .24, r1 = h * .72; prof.push([h * .2, th]);
    for (let i = 0; i < rings; i++) { const c = mix(r0, r1, (i + .5) / rings), k = (r1 - r0) / rings * .27, q = mix(.85 * w, .5 * w, i / rings); prof.push([c - k, th], [c - k + .01, q], [c + k, q], [c + k + .01, th]); }
    prof.push([h * .8, th], [h * .86, w * .5], [h * .91, th], [h * .94, w * .32], [h, .2]);
    const tip = K.spire(M, low, { y0: y, prof, cross: .17, tab: 1.6 * T, name: 'Cuspide ad anelli', name0: 'Cuspide, innesto' }); steps.push(['Cima', 'Infila il pezzo basso nel solaio, poi fai scendere l\'altro nella sua fessura.', tip]);
    for (const [t, d, l, a] of steps) M.step(t, d, K.down(...l.flat()), a);
    return K.finish(M);
  }

  return {
    id: 'pagoda', name: 'Pagoda giapponese', file: 'pagoda', plate: 'PAGODA', ord: 13, based: true, build, view: [.62, .16],
    icon: '<path d="M15 1v5M9 10c2-.5 4-2 5-4h2c1 2 3 3.500 5 4zM12 10v3M18 10v3M7.500 17c2.500-.5 4-2 5-4h5c1 2 2.500 3.500 5 4zM11.500 17v3M18.500 17v3M6 24c2.500-.5 4.500-2 5.500-4h7c1 2 3 3.500 5.500 4zM11 24v2M19 24v2M8 26h14"/>',
    def: { height: 300, floors: 5, rich: 'mid', lattice: true, text: '' },
    fields: [{ t: 'Dimensioni', f: [HEIGHT(140, 1000, 700), { k: 'floors', l: 'Piani', a: 3, b: 7 }] }, { t: 'Dettagli', f: [DETAIL, { k: 'lattice', l: 'Finestre a listelli', sw: 1 }] }]
  };
})());
