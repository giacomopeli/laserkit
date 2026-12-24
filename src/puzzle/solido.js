// Il puzzle come modello 3D: ogni pezzo è una lastra, più la cornice e il fondo d'appoggio.
// Le forme sono quelle montate, alla misura nominale, anche quando sul foglio i pezzi sono separati.
const PuzzleSolido = (() => {
  const G = Geo, FINE = .05, EDGE = .003;        // scarto delle curve in mm: incisioni, bordi di cornice e fondo
  const SPREAD = .42, RISE = .3, DROP = .22;     // vista esplosa: distanza fra i pezzi, salita della cornice, discesa del fondo

  const crosses = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const turned = (r, positive) => G.area(r) > 0 === positive ? r : r.slice().reverse();   // pieni antiorari, fori orari

  function build(model, T) {
    const doc = Core.compose({ ...model, qa: { ...model.qa }, p: { ...model.p, kerfOn: false } }), { frame, base } = model.p;
    const line = (i, tolerance = FINE) => Core.flatten(i.segs, tolerance), role = name => doc.items.find(i => i.role === name), of = layer => doc.items.filter(i => i.layer === layer);
    const rim = line(role('outer'), EDGE), box = G.bbox([rim]), cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
    // nel disegno y va in basso: qui verso chi guarda, quindi sul piano del pezzo cambia segno
    const place = l => l.map(([x, y]) => [x - cx, cy - y]), unit = Math.max(box[2] - box[0], box[3] - box[1]);
    const low = frame && base ? T : 0, flat = y => ({ o: [0, y, 0], u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0] });
    const engraved = of('ENG').map(i => withBox(place(line(i)))), digits = of('NUM').map(i => withBox(place(line(i))));
    const art = G.evenOdd(of('ART').map(i => place(line(i)))).map(withBox);
    const cutouts = model.cutouts.map(h => place(h.poly.map(([x, y]) => [x + doc.ox, y + doc.oy])));

    const parts = [], part = o => parts.push({ args: [], marks: [], flip: false, ...finish(o, T) });
    for (const p of doc.pieces) {
      const outer = turned(place(p.poly), true), holes = [...(p.holes || []).map(s => place(Core.flatten(s, FINE))), ...cutouts.filter(h => G.inside([outer], h[0]))];
      const shape = [outer, ...holes.map(h => turned(h, false))], b = G.bbox([outer]), [mx, my] = G.centroid([outer]);
      part({
        id: 'piece' + parts.length, name: p.num ? 'Pezzo {0}' : 'Pezzo', args: p.num ? [p.num] : [], shape, frame: flat(low + T / 2), tint: SHADES[p.tone % SHADES.length],
        marks: [...G.clipLines(engraved.filter(l => crosses(l.box, b)), shape), ...digits.filter(l => crosses(l.box, b) && G.inside([outer], l[0]))],
        paint: filled(art.filter(r => crosses(r.box, b)), shape), ex: [mx / unit * SPREAD, 0, -my / unit * SPREAD]
      });
    }
    if (frame) part({ id: 'frame', name: 'Cornice', shape: [turned(place(rim), true), turned(place(line(role('inner'), EDGE)), false)], frame: flat(low + T / 2), tint: .82, ex: [0, RISE, 0] });
    if (low) part({ id: 'base', name: 'Fondo d\'appoggio', shape: [turned(place(rim), true)], frame: flat(T / 2), tint: .7, ex: [0, -DROP, 0] });
    parts.forEach((q, i) => { q.num = i + 1; });
    return { parts, T, unit, steps: steps(parts), info: { name: 'Puzzle', view: [.45, .85] } };
  }
  // prima il fondo e la cornice, poi i pezzi, una fila dopo l'altra partendo da quella lontana
  function steps(parts) {
    const down = part => ({ part, dir: [0, -1, 0] }), find = id => parts.filter(q => q.id === id), row = q => Math.round(q.box3[2][0] / 12);
    const pieces = parts.filter(q => q.id.startsWith('piece')).sort((a, b) => row(a) - row(b) || a.box3[0][0] - b.box3[0][0]);
    const list = [['Fondo d\'appoggio', 'Appoggia il fondo su un piano.', find('base')], ['Cornice', find('base').length ? 'Incolla la cornice sul fondo, allineando i bordi.' : 'Appoggia la cornice su un piano.', find('frame')], ['Pezzi', 'Metti i pezzi al loro posto, una fila alla volta.', pieces]];
    return list.filter(s => s[2].length).map(([title, text, l]) => ({ title, text, args: [], items: l.map(down) }));
  }
  const SHADES = [1, .93, 1.05, .88, .98, 1.08, .9];   // tinte vicine, per distinguere i pezzi
  function withBox(l) { l.box = G.bbox([l]); return l; }
  // parte del disegno che cade sul pezzo, divisa in zone piene con i loro fori
  function filled(art, shape) {
    if (!art.length) return [];
    const rings = G.inter(art, shape), zones = rings.filter(r => G.area(r) > .05).map(r => ({ outer: r, holes: [] }));
    for (const h of rings.filter(r => G.area(r) < -.05)) { const z = zones.find(z => G.inside([z.outer], h[0])); if (z) z.holes.push(h); }
    return zones;
  }
  // ingombro nel foglio e nello spazio
  function finish(q, T) {
    const box = G.bbox(q.shape), y = q.frame.o[1];
    return { ...q, box, area: G.areaOf(q.shape), box3: [[box[0], box[2]], [y - T / 2, y + T / 2], [-box[3], -box[1]]] };
  }
  return { build };
})();
