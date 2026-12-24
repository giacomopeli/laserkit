// Triceratopo: scheletro a quattro zampe (src/quadrupedi.js), cranio con tre corni e collare di traverso.
Modelli.add((() => {
  const G = Geo, { mix, rad } = G;
  const POSES = { walk: { neck: 0, stride: 55, crouch: 5, tailCurve: 4 }, charge: { neck: -8, stride: 95, crouch: 30, tailCurve: 14 }, graze: { neck: -14, stride: 12, crouch: 12, tailCurve: -2 }, alert: { neck: 18, stride: 0, crouch: 0, tailCurve: 10 } };
  const shrink = (r, d) => d ? G.offset([r], -d)[0] : r;

  // cranio in frazioni della sua lunghezza: x dalla nuca (0) al becco (1), y in alto
  function head(C) {
    const { M, p, K, T, wall, sk, sv, hu, hu3, zs, w, loop } = C, mh = [];
    const horn = (a, m, b, w0) => G.strip(G.spline(sv([a, m, b]), false, .7), t => K * mix(w0, .006, Math.pow(t, 1.1)));
    const center = G.union(G.merge([G.spline(sv([[.03, .0], [.0, .14], [.07, .26], [.18, .29], [.32, .27], [.45, .22], [.58, .18], [.7, .14], [.8, .12], [.9, .08], [.97, .02], [1.01, -.04], [.99, -.09], [.93, -.12], [.86, -.16], [.74, -.2], [.56, -.24], [.38, -.25], [.24, -.22], [.12, -.15], [.05, -.07]]), true)]), horn([.74, .12], [.78, .22], [.8, .31], .055));
    const outline = G.merge([G.spline(sv([[.26, .21], [.33, .25], [.45, .21], [.58, .17], [.7, .13], [.82, .1], [.92, .05], [.97, -.04], [.92, -.11], [.76, -.18], [.56, -.22], [.4, -.23], [.31, -.21], [.26, -.12], [.245, .04]]), true)]);
    const eye = shrink(G.spline(sv([[.33, .06], [.36, .12], [.41, .12], [.43, .07], [.4, .03], [.35, .03]]), true), Math.max(0, wall + .4 - .03 * K));
    let face = G.union(outline, horn([.4, .19], [.6, .36], [.86, .5], .07), horn([.3, -.2], [.29, -.26], [.26, -.31], .045));
    face = G.fillet(face, .01 * K); if (eye) face = G.diff(face, [eye]);
    const centerMarks = [G.spline(sv([[.97, -.07], [.9, -.1], [.82, -.11]]), false, .6), loop(G.circle(sk(.38, .08), .045 * K))];

    function parts(col) {
      const th = a => Math.max(a * K, T * 1.1), zi = zs - T / 2, out = [];
      const brace = (id, name, x, y0, y1, w1) => {
        const s = [G.spline([[-zi - 2, y0 * K], [-zi - 2, y1 * .62 * K], [-zi * w1, y1 * .93 * K], [0, (y1 + .035) * K], [zi * w1, y1 * .93 * K], [zi + 2, y1 * .62 * K], [zi + 2, y0 * K], [zi * .5, (y0 + .02) * K], [-zi * .5, (y0 + .02) * K]], true)];
        return M.part({ id, name, group: 'head', frame: M.across(sk(x, 0), hu), shape: s, up: hu3, ex: [0, .12, 0], more: .13 });
      };
      const b1 = brace('brow', 'Traversa delle orbite', .3, -.13, .17, .72), b2 = brace('snout', 'Traversa del muso', .68, -.12, .07, .66);
      M.lap(col, b1, hu3, { f: .45 }); M.lap(col, b2, hu3, { f: .45 });
      const faces = [1, -1].map(sd => {
        const mk = p.details ? [G.spline(sv([[.97, -.06], [.88, -.1], [.75, -.13], [.6, -.15]]), false, .6), G.spline(sv([[.5, .2], [.66, .33], [.82, .45]]), false, .6), ...(eye ? [loop(G.offset([eye], .015 * K)[0])] : []), G.spline(sv([[.25, -.05], [.3, -.15], [.36, -.2]]), false, .6)] : mh;
        return M.part({ id: sd > 0 ? 'faceL' : 'faceR', name: sd > 0 ? 'Lato sinistro del cranio' : 'Lato destro del cranio', group: 'head', frame: M.side(sd * zs), flip: sd < 0, shape: face, marks: mk, ex: [.05, .12, sd * .13] });
      });
      faces.forEach((f, i) => { const side = i ? -1 : 1; M.tab(b1, f, hu3, G.dot(G.sub(sk(.3, .03), M.line(b1, f, hu3).p.slice(0, 2)), hu), th(.12), { side }); M.tab(b2, f, hu3, G.dot(G.sub(sk(.68, -.03), M.line(b2, f, hu3).p.slice(0, 2)), hu), th(.08), { side }); });

      /* ---- Collare: pezzo di traverso, inclinato all'indietro sulla nuca ---- */
      const fd = G.rot([0, 1], C.skullA + rad(38)), fh = p.frill / 100, fw = .44 * K, pts = [[-.13, -.2], [.13, -.2], [.3, -.02], [.42, .18 * fh], [.44, .38 * fh], [.37, .53 * fh], [.21, .62 * fh], [0, .64 * fh], [-.21, .62 * fh], [-.37, .53 * fh], [-.44, .38 * fh], [-.42, .18 * fh], [-.3, -.02]].map(v => [v[0] * K, v[1] * K]);
      const rim = G.spline(pts, true), cum = G.measure([...rim, rim[0]]), L = cum.at(-1), bumps = [];
      for (let i = 0; i < 16; i++) { const a = G.at([...rim, rim[0]], .2 + .6 * (i + .5) / 16, cum), n = G.mul(G.perp(a.d), -1), b = Math.max(.035 * K, T * .8), d = G.mul(a.d, b / 2); bumps.push([G.sub(a.p, d), G.add(G.add(a.p, G.mul(n, b * .7)), G.mul(a.d, 0)), G.add(a.p, d)].map(v => v)); }
      let fs = G.fillet(G.union([rim], G.merge(bumps.map(r => G.area(r) < 0 ? r.slice().reverse() : r))), Math.min(.008 * K, 1.2));
      const fm = p.details ? [G.spline([[-.36 * K, .4 * fh * K], [0, .55 * fh * K], [.36 * K, .4 * fh * K]], false, .8), ...[-.24, 0, .24].map(x => [[x * K * .6, .05 * K], [x * K, .5 * fh * K]])] : [];
      const frill = M.part({ id: 'frill', name: 'Collare', group: 'head', frame: M.across(sk(.07, .13), fd), shape: fs, marks: fm, up: [...fd, 0], ex: [-.06, .16, 0], more: .1 });
      M.lap(col, frill, [...fd, 0], { f: .4 });
      out.push({ title: 'Cranio', text: 'Infila le due traverse sul centro del cranio, poi premi i due lati sulle loro linguette, con i corni in avanti.', items: [{ part: b1, dir: Kit.v3.mul(hu3, -1) }, { part: b2, dir: Kit.v3.mul(hu3, -1) }, { part: faces[0], dir: [0, 0, -1] }, { part: faces[1], dir: [0, 0, 1] }] });
      out.push({ title: 'Collare', text: 'Cala il collare sulla nuca, inclinato all\'indietro.', items: [{ part: frill, dir: Kit.v3.mul([...fd, 0], -1) }] });
      return out;
    }
    return { center, centerMarks, parts };
  }

  const A = {
    xs: .27, j: .034, js: .03, back: [[.07, .042], [.15, .045], [.22, .038]], nb: [.045, .004], neckDirs: [[.034, -.004], [.03, -.008], [.026, -.01]],
    hind: { F: .125, B: .1, pad: .014, toe: .05, blade: .04, w: [.03, .017, .022] }, fore: { F: .098, B: .083, pad: .014, toe: .045, blade: .05, w: [.026, .015, .019] },
    step: .055, tail: .34, droop: .03, tailLow: .04, thick: .021, neckThick: .021, tailW: .045, neckW: .045, zs: .04,
    ribW: f => .05 + .03 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.1)), .6), ribH: f => .1 + .055 * Math.pow(Math.sin(Math.PI * f), .7),
    K: .21, lowPts: [[.26, -.32], [.38, -.25], [.56, -.24], [.74, -.2], [.93, -.12], [1.01, -.05], [.07, -.25]], headLow: .03, o: [.03, .03], snout: [1.01, -.05], skull0: -14, headK: .7, head
  };
  function build(p, withBase) { return Quadrupedi.build(p, withBase, A, this.plate); }

  return {
    id: 'triceratopo', name: 'Triceratopo', file: 'triceratopo', plate: 'TRICERATOPS HORRIDUS', build, poses: POSES, view: [.62, .18],
    icon: '<path d="M2 15c3 1 5 0 7-1.500 3-2.200 7-3 10-2.500l2-4 1.500 4.500 3.500 1.200 1-2 .5 3.200-1 2.400-2.800.5c-1 2.500-3 3.500-5 3.700M11 17.500v6h2.500M15.500 18l.5 5.500h2.500M22 17v6.500h2M7 17l-.5 6.500H9"/>',
    def: { length: 400, ribs: 7, tail: 100, tailCurve: 4, tailRibs: 6, frill: 100, neck: 0, stride: 55, crouch: 5, base: 'auto', text: '' },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'length', l: 'Lunghezza', u: 'mm', a: 260, b: 1000, sb: 800 }, { k: 'ribs', l: 'Costole', a: 3, b: 12 }, { k: 'frill', l: 'Altezza del collare', u: '%', a: 70, b: 130 }] },
      { t: 'Coda', f: [{ k: 'tail', l: 'Lunghezza della coda', u: '%', a: 75, b: 125 }, { k: 'tailCurve', l: 'Curvatura', u: '°', a: -8, b: 25 }, { k: 'tailRibs', l: 'Vertebre', a: 2, b: 10 }] },
      { t: 'Posa', f: [{ k: 'pose', preset: POSES, names: { walk: 'In cammino', charge: 'Alla carica', graze: 'Al pascolo', alert: 'In allerta' } }, { k: 'neck', l: 'Altezza della testa', u: '°', a: -35, b: 20 },
        { k: 'stride', l: 'Ampiezza del passo', u: '%', a: 0, b: 100 }, { k: 'crouch', l: 'Piegamento delle zampe', u: '%', a: 0, b: 50, hint: 'La posa si sceglie ora: una volta tagliato, il modello resta fermo.' }] }]
  };
})());
