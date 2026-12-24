// Stegosauro: scheletro a quattro zampe (src/quadrupedi.js), placche sul dorso e aculei in punta alla coda.
Modelli.add((() => {
  const G = Geo, { mix, clamp } = G;
  const POSES = { walk: { neck: 0, stride: 50, crouch: 5, tailCurve: 8 }, defend: { neck: -10, stride: 75, crouch: 30, tailCurve: 26 }, graze: { neck: -28, stride: 10, crouch: 10, tailCurve: 2 }, alert: { neck: 18, stride: 0, crouch: 0, tailCurve: 14 } };

  // testa piccola e bassa, tutta nel centro della colonna: x dalla nuca (0) alla punta del becco (1), y in alto
  function head(C) {
    const { sv, sk, K, loop, p, wall } = C;
    const top = [[.0, .04], [.03, .17], [.12, .24], [.28, .265], [.44, .25], [.6, .205], [.74, .15], [.86, .095], [.95, .04], [1.01, -.02], [1.02, -.06]];
    const jaw = [[.97, -.085], [.88, -.105], [.74, -.13], [.58, -.165], [.44, -.215], [.32, -.235], [.2, -.205], [.1, -.14], [.03, -.07]];
    let center = G.merge([G.spline(sv([...top, ...jaw]), true)]);
    // bocca socchiusa: fessura dal becco verso la guancia
    const gap = Math.max(.012 * K, .6), mouth = G.strip(G.spline(sv([[1.03, -.07], [.9, -.08], [.74, -.09], [.58, -.105], [.48, -.12]]), false, .5), t => mix(gap, .2, Math.pow(t, 1.5)));
    if (K * .13 > wall * 2 + gap) center = G.diff(center, mouth);
    const eyeR = .052 * K, eye = eyeR > Math.max(1.2, wall * .6) ? G.circle(sk(.3, .11), eyeR) : null;
    if (eye && K * .1 > wall) center = G.diff(center, [eye]);
    const centerMarks = [G.spline(sv([[.2, .17], [.3, .2], [.42, .17]]), false, .5),                                     // arcata sopra l'occhio
      loop(G.circle(sk(.3, .11), eyeR * (eye ? 1.6 : 1))), loop(G.circle(sk(.87, .045), .028 * K, .018 * K, .2)),           // occhio, narice
      G.spline(sv([[.94, .03], [.98, -.035], [.93, -.07]]), false, .5), G.spline(sv([[.92, -.1], [.84, -.115]]), false, .5),  // bordo del becco
      G.spline(sv([[.16, -.04], [.3, -.07], [.44, -.1]]), false, .5), G.spline(sv([[.12, -.16], [.26, -.2], [.4, -.2]]), false, .5),   // guancia e mandibola
      ...[.5, .6, .7].map(x => G.spline(sv([[x, -.13 - (x - .5) * .2], [x + .025, -.155 - (x - .5) * .2]]), false, .5))];  // squame della gola
    return { center, centerMarks, parts: () => [] };
  }

  // placche: una per ogni tratto di dorso libero fra le fessure delle costole e delle vertebre
  function back3(C) {
    const { line, cum, Ltot, tops, half, p, S, T, tHip, tNeck } = C, k = p.plates / 100, out = [];
    const keys = [[tHip * .3, 0], [tHip * .5, .03], [tHip * .8, .07], [tHip, .085], [mix(tHip, tNeck, .35), .088], [mix(tHip, tNeck, .8), .062], [tNeck, .042], [mix(tNeck, 1, .6), .022], [mix(tNeck, 1, .85), 0]];
    const hOf = t => { for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], clamp((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]), 0, 1)); return 0; };
    const ss = tops.map(o => o.t * Ltot).sort((a, b) => a - b), m = T / 2 + p.gap + 1.5;
    for (let i = 1; i < ss.length; i++) {
      const g = ss[i] - ss[i - 1] - 2 * m, n = Math.max(1, Math.round(g / Math.max(.05 * S * k, 3 * T, 8))), sub = g / n;
      if (sub < Math.max(3, p.wall + 1)) continue;
      for (let j = 0; j < n; j++) {
        const t = (ss[i - 1] + m + sub * (j + .5)) / Ltot, h = hOf(t) * S * k; if (h < Math.max(4, 2 * p.wall)) continue;
        const { p: c, d } = G.at(line, t, cum), nn = G.perp(d), P = (a, b) => G.add(c, G.add(G.mul(d, a), G.mul(nn, b))), hw = Math.min(sub / 2 - (n > 1 ? .6 : 0), h * .42), bh = Math.min(hw, h * .2), y0 = half(t) * .4;
        out.push(G.spline([P(-bh, y0), P(bh, y0), P(hw * .95, y0 + h * .42), P(-h * .08, y0 + h), P(-hw * 1.05, y0 + h * .5)], true));
      }
    }
    return G.merge(out);
  }

  // punta della coda: quattro aculei verso l'esterno
  function tailEnd(C) {
    const { S, h, block, wall } = C, spikes = [];
    for (const k of [1, -1]) for (const [x, y, wd] of [[.075, .045, .011], [.072, .006, .01]]) spikes.push(G.strip(G.spline([[k * .004 * S, h * .2], [k * x * .5 * S, (y * .45 + .004) * S], [k * x * S, y * S]], false, .6), t => Math.max(wall * .55, mix(wd, .0015, Math.pow(t, 1.2)) * S)));
    return G.fillet(G.union([block], ...spikes), Math.min(.004 * S, 2));
  }

  const A = {
    xs: .25, j: .036, js: .03, back: [[.06, .066], [.13, .07], [.2, .05]], nb: [.035, -.005], neckDirs: [[.03, -.006], [.028, -.006], [.026, -.004]],
    hind: { F: .145, B: .118, pad: .013, toe: .05, blade: .04, w: [.028, .015, .02] }, fore: { F: .085, B: .07, pad: .012, toe: .04, blade: .045, w: [.022, .013, .017] },
    ribsBelow: true, tailLevel: .8, hindCrouch: .7, step: .05, tail: .42, droop: .02, tailLow: .05, thick: .02, neckThick: .013, tailW: .04, neckW: .032, zs: .2,
    ribW: f => .045 + .028 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.05)), .6), ribH: f => .1 + .06 * Math.pow(Math.sin(Math.PI * f * .9), .7),
    K: .12, lowPts: [[.32, -.235], [.44, -.215], [.58, -.165], [.8, -.13], [1.02, -.06]], headLow: .02, o: [.03, .03], snout: [1.02, -.04], skull0: 12, headK: .8, head, back3, tailEnd, tailEndName: 'Punta della coda con gli aculei'
  };
  function build(p, withBase) { return Quadrupedi.build(p, withBase, A, this.plate); }

  return {
    id: 'stegosauro', name: 'Stegosauro', file: 'stegosauro', plate: 'STEGOSAURUS STENOPS', build, poses: POSES, view: [.62, .2],
    icon: '<path d="M2 13c3 0 5-1 7-2.500 3-2.500 7-3.500 10-2 2 1 4 2.500 5.500 4.500l2.500.5.5 1.500-3 .5M10 16.500v7h2M14.500 17l.5 6.500h2M21 17l.5 6.500h2M9 10.500 8.500 7.500 11 9M13 8.500 13.500 5 15.500 8M17.500 8.500 19.500 5.500l.5 4M22 11l2.500-2 0 3.500M3 13l-1.500-2.500M3 13l-1.500 1.500"/>',
    def: { length: 400, ribs: 6, tail: 100, tailCurve: 8, tailRibs: 7, plates: 100, neck: 0, stride: 50, crouch: 5, base: 'auto', text: '' },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'length', l: 'Lunghezza', u: 'mm', a: 260, b: 1000, sb: 800 }, { k: 'ribs', l: 'Costole', a: 3, b: 12 }, { k: 'plates', l: 'Altezza delle placche', u: '%', a: 60, b: 140 }] },
      { t: 'Coda', f: [{ k: 'tail', l: 'Lunghezza della coda', u: '%', a: 75, b: 125 }, { k: 'tailCurve', l: 'Curvatura', u: '°', a: -5, b: 35 }, { k: 'tailRibs', l: 'Vertebre', a: 3, b: 12 }] },
      { t: 'Posa', f: [{ k: 'pose', preset: POSES, names: { walk: 'In cammino', defend: 'In difesa', graze: 'Al pascolo', alert: 'In allerta' } }, { k: 'neck', l: 'Altezza della testa', u: '°', a: -35, b: 20 },
        { k: 'stride', l: 'Ampiezza del passo', u: '%', a: 0, b: 100 }, { k: 'crouch', l: 'Piegamento delle zampe', u: '%', a: 0, b: 50, hint: 'La posa si sceglie ora: una volta tagliato, il modello resta fermo.' }] }]
  };
})());
