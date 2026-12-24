// Auto sportiva: profili e incisioni; la costruzione è in src/carrozzeria.js.
Modelli.add((() => {
  const G = Geo, { mix, smooth } = G;

  const C = Carrozzeria, loop = C.loop;
  const look = {
    roof: C.curve([[-.5, .5], [-.4, .655], [-.31, .74], [-.2, .9], [-.1, .985], [-.02, 1], [.05, .965], [.13, .83], [.2, .68], [.25, .6], [.5, .25]]),
    belt: C.curve([[-.5, .55], [-.485, .625], [-.42, .675], [-.3, .69], [-.15, .64], [0, .61], [.13, .62], [.26, .635], [.36, .59], [.44, .5], [.485, .39], [.5, .31]]),
    floor: C.curve([[-.5, .37], [-.47, .27], [-.4, .155], [-.3, .125], [.36, .125], [.45, .125], [.49, .165], [.5, .2]]),
    plan: C.curve([[-.5, .8], [-.47, .91], [-.38, .985], [-.28, 1], [-.02, .977], [.26, 1], [.36, 1], [.43, .985], [.468, .88], [.49, .72], [.5, .6]]),
    wc: u => mix(.79, .7, smooth(-.02, .2, u)) * (1 - .12 * smooth(-.12, -.36, u)), cabin: t => Math.pow(1 - Math.pow(t, 3), 1 / 2.3), sill: .97, sideK: 5, fenders: true, axle: .012, wheel: 'sport',
    sideMarks({ L, H, xr, xf, ra, top, bottom, z }) {       // porta, maniglia, presa d'aria
      const marks = [], a = xr + ra + .035 * L, b = xf - ra - .05 * L, tp = x => top(x, z) - H * .055, bt = x => mix(bottom(x, z), top(x, z), .42);
      const door = [[a + .05 * L, bt(a) + 0], [b, bt(b)], [b + .012 * L, mix(bt(b), tp(b), .6)], [b - .01 * L, tp(b)], [a + .02 * L, tp(a)], [a, mix(bt(a), tp(a), .55)]];
      marks.push(loop(door), G.spline([[b + .03 * L, mix(bt(b), tp(b), .45)], [(a + b) / 2, mix(bt(0), tp(0), .62)], [a - .0 * L + .012 * L, mix(bt(a), tp(a), .8)]], false, 1));
      const hx = a + .06 * L, hy = tp(hx) - H * .085; marks.push(loop(G.roundRect(hx, hy, hx + .05 * L, hy + H * .035, H * .015)));
      for (let k = 0; k < 3; k++) marks.push([[b + (.022 + k * .009) * L, mix(bt(b), tp(b), .3)], [b + (.028 + k * .009) * L, mix(bt(b), tp(b), .52)]]);
      return marks;
    },
    faceMarks({ w, front, y0, y1 }) {                         // fari e mascherina
      const marks = [], hh = y1 - y0;
      for (const k of [1, -1]) {
        if (front) { const c = [k * w * .7, mix(y0, y1, .66)]; marks.push(...[G.circle(c, w * .13, hh * .13, .03), G.circle(c, w * .06, hh * .075, .03)].map(loop)); }
        else marks.push(loop(G.roundRect(Math.min(k * w * .42, k * w * .84), mix(y0, y1, .62), Math.max(k * w * .42, k * w * .84), mix(y0, y1, .8), hh * .06)));
      }
      marks.push(loop(front ? G.roundRect(-w * .42, mix(y0, y1, .16), w * .42, mix(y0, y1, .44), hh * .1) : G.roundRect(-w * .24, mix(y0, y1, .26), w * .24, mix(y0, y1, .52), hh * .04)));
      if (front) for (const f of [.25, .34]) marks.push([[-w * .36, mix(y0, y1, f)], [w * .36, mix(y0, y1, f)]]);
      return marks;
    }
  };
  function build(p, withBase) { return C.build(p, withBase, look, this.plate); }

  return {
    id: 'auto', name: 'Auto sportiva', file: 'auto', plate: 'GRAN TURISMO', build, view: [.72, .3],
    icon: '<path d="M2 18.500c0-3 1-4 4-4.500 2.500-3 5-5 9-5 3.500 0 5.500 2 7.500 4.500 3.500.5 5.500 1.500 5.500 5h-2.500M17.500 18.500h-5M4.500 18.500H2M1.500 11h5M4 11v3.500M15 9v9.500M11 10v4"/><circle cx="8.500" cy="18.500" r="3.700"/><circle cx="21.500" cy="18.500" r="3.700"/><circle cx="8.500" cy="18.500" r="1"/><circle cx="21.500" cy="18.500" r="1"/>',
    def: { length: 240, width: 104, height: 63, wheelbase: 138, wheel: 40, discs: 2, spokes: 7, long: 7, cross: 12, wing: true, text: '' },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'length', l: 'Lunghezza', u: 'mm', a: 160, b: 600, sb: 500 }, { k: 'width', l: 'Larghezza', u: 'mm', a: 70, b: p => Math.round(p.length * .6), min: p => Math.max(70, Math.round(p.length * .34)) }, { k: 'height', l: 'Altezza', u: 'mm', a: 44, b: p => Math.round(p.length * .42), min: p => Math.max(44, Math.round(p.length * .22)) }, { k: 'wheelbase', l: 'Passo', u: 'mm', a: 80, b: p => Math.round(p.length * .66), min: p => Math.round(p.length * .5) }] },
      { t: 'Sezioni', f: [{ k: 'long', l: 'Longitudinali', a: 4, b: 9 }, { k: 'cross', l: 'Trasversali', a: 6, b: 18 }] },
      { t: 'Ruote', f: [{ k: 'wheel', l: 'Diametro', u: 'mm', a: 24, b: p => Math.round(p.height * .74), min: p => Math.max(24, Math.round(p.height * .5)) }, { k: 'spokes', l: 'Raggi', a: 4, b: 12 }, { k: 'discs', l: 'Dischi per ruota', a: 1, b: 3 }] },
      { t: 'Carrozzeria', f: [{ k: 'wing', l: 'Alettone', sw: 1 }] }]
  };
})());
