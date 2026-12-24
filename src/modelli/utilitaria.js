// Utilitaria squadrata degli anni Ottanta: due volumi, tre porte, vetri piatti, fianchi dritti.
// Proporzioni prese dal disegno in tre viste: 3408 mm di lunghezza, passo 2159, sbalzi quasi uguali, tetto a 1360 dal suolo.
// Coda: portellone dritto fino alla cintura, poi vetro inclinato come il parabrezza. Paraurti in plastica che sporgono alle due estremità.
// La costruzione è in src/carrozzeria.js.
Modelli.add((() => {
  const G = Geo, { mix } = G, C = Carrozzeria, loop = C.loop;
  const look = {
    // coda: portellone verticale sopra il paraurti, vetro inclinato; tetto piatto; parabrezza inclinato quanto il vetro posteriore
    roof: C.curve([[-.5, .3], [-.481, .3, 1], [-.479, .688, 1], [-.41, .846], [-.36, .955], [-.345, .985], [-.325, .998], [-.3, 1], [.035, 1], [.055, .996], [.07, .978], [.13, .835], [.195, .676, 1], [.197, .3, 1], [.5, .3]]),
    // paraurti posteriore, portellone, cintura dei finestrini (più alta dietro il montante), cofano in leggera discesa, frontale appena inclinato, paraurti anteriore
    belt: C.curve([[-.5, .425, 1], [-.483, .425, 1], [-.481, .6], [-.479, .688, 1], [-.3, .69], [-.165, .69, 1], [-.13, .664, 1], [.1, .664], [.195, .676, 1], [.3, .65], [.42, .614], [.455, .602], [.468, .585, 1], [.473, .5], [.477, .428, 1], [.5, .425, 1]]),
    floor: C.curve([[-.5, .25], [-.493, .2], [-.47, .17], [-.43, .155], [-.38, .148], [.38, .148], [.43, .155], [.47, .17], [.493, .2], [.5, .25]]),
    plan: C.curve([[-.5, .93], [-.494, .97], [-.48, .99], [-.45, 1], [.45, 1], [.48, .99], [.494, .97], [.5, .93]]),
    wc: () => .955, cabin: t => Math.pow(Math.max(0, 1 - Math.pow(t, 10)), .1), sill: .985, sideK: 9, fenders: false, axle: .001, ends: 3.4, arch: 1.22, bumper: [.017, .023], wheel: 'steel',
    // finestrino della porta, con il bordo davanti parallelo al parabrezza; finestrino posteriore fisso, con il bordo dietro più ripido del portellone
    windows({ L, H, m, top }) {
      return [[-.117 * L, .2 * L, (x, z) => top(x + .02 * L, z) - m], [-.37 * L, -.147 * L, x => (.69 + (x / L + .364) * 5.9) * H]];
    },
    sideMarks({ L, H, bottom, beltIn, xr, ra, z }) {
      const marks = [], lo = x => bottom(x, z) + .02 * H, r = (a, b, c, d, k = .008) => marks.push(loop(G.roundRect(a * L, b * H, c * L, d * H, k * H)));
      marks.push([[.177 * L, beltIn(.177 * L) - .2], [.177 * L, lo(.177 * L)]], [[-.13 * L, beltIn(-.13 * L) - .2], [-.124 * L, lo(-.124 * L)]]);   // porta
      marks.push([[-.478 * L, .612 * H], [.47 * L, .612 * H]]);                                // spigolo della fiancata, all'altezza dei fanali
      for (const f of [.413, .436]) marks.push([[-.5 * L, f * H], [.5 * L, f * H]]);            // fascia protettiva, alla quota dei paraurti
      r(-.13, .565, -.112, .594, .006);                                                         // maniglia
      r(.19, .366, .206, .394);                                                                 // freccia laterale
      r(-.483, .44, -.466, .612, .004); marks.push([[-.483 * L, .55 * H], [-.466 * L, .55 * H]]);   // fanale posteriore che gira sul fianco
      if (z < 0) marks.push(loop(G.circle([xr + ra + .05 * L, .52 * H], .022 * H)));             // tappo del serbatoio, a destra
      return marks;
    },
    faceMarks({ w, front, y0, y1, H }) {
      const marks = [], r = (a, b, c, d, k = .008) => marks.push(loop(G.roundRect(Math.min(a, c) * w, Math.min(b, d) * H, Math.max(a, c) * w, Math.max(b, d) * H, k * H))), l = (a, b, c, d) => marks.push([[a * w, b * H], [c * w, d * H]]);
      r(-.97, .21, .97, .425, .02);                                                             // paraurti
      if (front) {
        r(-.42, .23, .42, .33, .004);                                                           // targa
        for (const k of [1, -1]) { r(k * .66, .3, k * .8, .33, .004); r(k * .52, .43, k * .81, .54, .006); r(k * .84, .44, k * .95, .53, .006); }   // fendinebbia, fari quadrati, frecce d'angolo
        r(-.49, .43, .49, .53, .004); for (const y of [.455, .48, .505]) for (const k of [1, -1]) l(k * .09, y, k * .47, y);   // mascherina a listelli
        for (let i = 0; i < 5; i++) { const x = -.08 + i * .04; l(x, .445, x + .03, .515); }  // marchio a cinque barre
        l(-.95, .57, .95, .57);                                                                 // bordo del cofano
      } else {
        r(-.38, .25, .38, .38, .004);                                                           // targa nel paraurti
        for (const k of [1, -1]) { r(k * .75, .435, k * .93, .62, .006); l(k * .75, .55, k * .93, .55); }   // fanali alti, in due parti
        for (const k of [1, -1]) l(k * .73, .435, k * .73, y1 / H - .01);                         // bordi del portellone
        l(-.6, .54, -.42, .54); l(.42, .54, .6, .54);                                           // scritte
        marks.push(loop(G.circle([0, .49 * H], .012 * H)));                                     // serratura
      }
      return marks.filter(m => m.every(q => q[1] > y0 - 1 && q[1] < y1 + 1));
    }
  };
  function build(p, withBase) { return C.build({ ...p, spokes: 0 }, withBase, look, this.plate); }

  return {
    id: 'utilitaria', name: 'Utilitaria a sezioni', file: 'utilitaria', plate: 'CITY CAR 1980', build, view: [.7, .28],
    icon: '<path d="M2 21V9.500l1-1.500h13l5 6.500 6 1 1 1.500V21h-1.500M16.500 21h-5M4 21H2M16 8v6.500M3 14.500h25M9.500 8v6.500M28 18h-2"/><circle cx="8" cy="21" r="3.200"/><circle cx="21" cy="21" r="3.200"/>',
    def: { length: 240, width: 105, height: 96, wheelbase: 153, wheel: 39, discs: 2, long: 6, cross: 10, text: '' },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'length', l: 'Lunghezza', u: 'mm', a: 160, b: 600, sb: 500 }, { k: 'width', l: 'Larghezza', u: 'mm', a: 70, b: p => Math.round(p.length * .6), min: p => Math.max(70, Math.round(p.length * .34)) }, { k: 'height', l: 'Altezza', u: 'mm', a: 60, b: p => Math.round(p.length * .52), min: p => Math.max(60, Math.round(p.length * .34)) }, { k: 'wheelbase', l: 'Passo', u: 'mm', a: 80, b: p => Math.round(p.length * .7), min: p => Math.round(p.length * .5) }] },
      { t: 'Sezioni', f: [{ k: 'long', l: 'Longitudinali', a: 4, b: 9 }, { k: 'cross', l: 'Trasversali', a: 6, b: 18 }] },
      { t: 'Ruote', f: [{ k: 'wheel', l: 'Diametro', u: 'mm', a: 24, b: p => Math.round(p.height * .5), min: p => Math.max(24, Math.round(p.height * .3)) }, { k: 'discs', l: 'Dischi per ruota', a: 1, b: 3 }] }]
  };
})());
