// Mensola da parete: ripiano, schienale con asole per le viti e staffe curve.
Modelli.add((() => {
  const G = Geo, K = Scatole, UP = [0, 1, 0], DN = [0, -1, 0];
  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), W = p.width, Z = p.depth, hb = p.below, up = p.above, y = hb + T / 2, x0 = -W / 2, x1 = W / 2, n = Math.min(p.brackets, Math.max(1, Math.floor((W / 2 - 3 * T) / 1.5 / T))), reach = Math.max(4 * T, (Z - T) * p.reach / 100);
    if (n < p.brackets) M.notes.push(['Staffe ridotte a {0}: la mensola è stretta', n]);
    const shelf = D.plate({ id: 'shelf', name: 'Ripiano', group: 'wall', ax: 'y', at: y, inn: -1, a: [x0, x1], b: [0, Z], ex: [0, .3, .1] }), back = D.plate({ id: 'back', name: 'Schienale', group: 'wall', ax: 'z', at: T / 2, inn: 1, a: [x0, x1], b: [0, hb + T + up], ex: [0, 0, -.3] });
    const over = Math.min(p.inset, W / 2 - 2 * T - (n > 1 ? 1.5 * T * n : 0)), xs = Array.from({ length: n }, (_, i) => n > 1 ? x0 + over + T / 2 + (W - 2 * over - T) * i / (n - 1) : 0), br = xs.map((x, i) => {
      const foot = Math.max(3 * T, 10), nose = Math.max(2 * T, 7), a = T + reach, pts = [[0, 0], [T + foot * .5, 0]];                 // staffa: dal piede sullo schienale alla punta sotto il ripiano
      if (p.style === 'line') pts.push([a, hb - nose]); else for (let k = 0; k <= 24; k++) { const t = Math.PI / 2 * k / 24, c = [a, 0], rx = reach - foot * .5, ry = hb - nose; pts.push(p.style === 'round' ? [T + foot * .5 + rx * Math.sin(t), ry * (1 - Math.cos(t))] : [c[0] - rx * Math.cos(t), ry * Math.sin(t)]); }
      pts.push([a, hb + T], [0, hb + T]); return D.plate({ id: 'bracket' + i, name: 'Staffa {0}', args: [i + 1], group: 'wall', ax: 'x', at: x, inn: x > 0 ? -1 : 1, pts, ex: [0, -.25, .1] });
    });
    // il ripiano entra nello schienale con linguette, fra una staffa e l'altra
    const free = [x0, ...xs, x1].slice(1).map((x, i) => [[x0, ...xs, x1][i] + (i ? T : 0), x - (i < n ? T : 0)]).filter(s => s[1] - s[0] > 3 * T); D.join(shelf, back, 'x', K.fill(x0, x1, K.tabs(free, p)));
    for (const q of br) { D.join(q, back, 'y', K.fill(0, hb + T, K.tabs([[T, hb - T / 2]], p))); D.join(q, shelf, 'z', K.fill(0, T + reach, K.tabs([[2 * T, T + reach - T]], p))); }
    if (p.lip) { const f = D.plate({ id: 'lip', name: 'Bordo anteriore', group: 'wall', ax: 'z', at: Z - T / 2, inn: -1, a: [x0, x1], b: [hb, hb + T + p.lipH], ex: [0, .1, .4] }); D.join(shelf, f, 'x', K.fingers(x0, x1, p)); M.lip = f; }
    const hy = up > 26 ? hb + T + up - 17 : hb * .55, m = Math.min(Math.max(over + 3 * T + 8, 22), W / 2 - 8); let sx = [-(W / 2 - m), W / 2 - m]; if (up <= 26) sx = sx.map(v => { const near = xs.find(x => Math.abs(x - v) < T / 2 + 9); return near === undefined ? v : near + (v < 0 ? 1 : -1) * (T / 2 + 10); });
    if (hy > 14) for (const x of sx) K.keyhole(D, back, x, hy - 6, p.screwD * 1.05, p.screwD / 2 + .3); else M.notes.push(['Schienale troppo basso per le asole']);
    const text = (p.text || '').trim(); if (text && up > 14) { back.noNum = true; const w = Testo.write(text), h = up - 4, k = Math.min(h * .5, 24, (sx[1] - sx[0] - 24) * .8 / Math.max(.3, w.w)); back.marks.push(...w.lines.map(l => l.map(v => D.p2(back, (v[0] - w.w / 2) * k, hb + T + up / 2 + (v[1] - .5) * k)))); }
    if (p.pegs) { const r = p.pegD / 2, k = Math.max(1, Math.floor((W - 2 * over - 4 * T) / p.pegGap)); for (let i = 0; i <= k; i++) { const x = (i - k / 2) * p.pegGap; if (xs.every(b => Math.abs(b - x) > T / 2 + r + p.wall) && Math.abs(x) < W / 2 - r - p.wall) shelf.cuts.push(D.disc(shelf, x, Z - (p.lip ? T : 0) - r - Math.max(6, p.wall * 2), r)); } }
    M.hang = true; M.step('Schienale e staffe', 'Appoggia lo schienale sul tavolo e infila le staffe nelle loro fessure, con un po\' di colla.', [{ part: back, dir: [0, 0, 1] }, ...br.map(part => ({ part, dir: [0, 0, -1] }))]);
    M.step('Ripiano', 'Infila il ripiano: le linguette dietro entrano nello schienale, quelle delle staffe nel ripiano. Tieni le staffe un po\' lente finché tutto è a posto.', [{ part: shelf, dir: [0, 0, -1], free: true }]); if (M.lip) M.step('Bordo anteriore', 'Premi il bordo sulle dita del ripiano.', [{ part: M.lip, dir: [0, 0, -1] }]);
    return K.close(M, { size: [W, hb + T + up, Z], extra: [['Ripiano utile', [W, Z - T]], ['Distanza fra le viti', [sx[1] - sx[0]]]] });
  }
  return {
    id: 'mensola', page: 'box', ord: 14, name: 'Mensola', file: 'mensola', plate: 'SPEZIE', view: [.6, .25], build,
    icon: '<path d="M3 12h24M5 5v20M5 23c10 0 14-5 15-11"/>',
    def: { ...K.FINGER, base: 'no', width: 260, depth: 100, below: 80, above: 40, brackets: 2, inset: 25, reach: 85, style: 'cove', lip: false, lipH: 12, screwD: 4, pegs: false, pegD: 12, pegGap: 30, text: '' },
    fields: [{ t: 'Dimensioni', f: [K.SIZE('width', 'Larghezza', 60, 1200, 500), K.SIZE('depth', 'Profondità', 30, 400, 200), K.SIZE('below', 'Schienale sotto il ripiano', 30, 300, 150), K.SIZE('above', 'Schienale sopra il ripiano', 0, 300, 120)] },
      { t: 'Staffe', f: [{ k: 'brackets', l: 'Numero di staffe', a: 1, b: 6 }, { k: 'style', l: 'Forma', seg: [['cove', 'Concava'], ['round', 'Convessa'], ['line', 'Dritta']] }, { k: 'reach', l: 'Lunghezza sotto il ripiano', u: '%', a: 40, b: 95 }, { k: 'inset', l: 'Distanza dai lati', u: 'mm', a: 6, b: 200, when: p => p.brackets > 1 }] },
      { t: 'Dettagli', f: [{ k: 'screwD', l: 'Vite nel muro', u: 'mm', a: 2.5, b: 8, s: .5, hint: 'Diametro del gambo. La testa passa nel tondo e la mensola scende sulla vite.' }, { k: 'lip', l: 'Bordo sul davanti', sw: 1 }, { k: 'lipH', l: 'Altezza del bordo', u: 'mm', a: 5, b: 60, when: p => p.lip }, { k: 'pegs', l: 'Fila di fori nel ripiano', sw: 1 }, { k: 'pegD', l: 'Diametro del foro', u: 'mm', a: 4, b: 60, s: .5, when: p => p.pegs }, { k: 'pegGap', l: 'Distanza fra i fori', u: 'mm', a: 10, b: 100, when: p => p.pegs }, { k: 'text', l: 'Scritta incisa', text: 1 }] }, K.J2]
  };
})());
