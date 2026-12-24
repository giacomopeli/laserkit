// Vassoio con le sponde inclinate, verso l'esterno o (angolo negativo) verso l'interno, rettangolare o poligonale.
// Le lastre sono tagliate a 90°: dove si incontrano di sbieco le dita si fermano a filo della faccia esterna più vicina,
// e gli intagli arretrano solo fin dove quel dito arriva: il contatto è sul bordo interno.
Modelli.add((() => {
  const G = Geo, K = Scatole, V = Kit.v3, UP = [0, 1, 0], DN = [0, -1, 0], plain = p => p.shape === 'rect';
  function build(p) {
    const M = new Kit.Model(p), T = M.T, n = plain(p) ? 4 : p.sides, rad = i => G.rad(plain(p) && p.two && i % 2 ? p.tilt2 : p.tilt), H = Math.max(p.height, 2 * T + 8);
    // i: 0 fronte, 1 fianco destro, 2 retro, 3 fianco sinistro. edge: sporgenza a filo oltre la linea media; run: lunghezza lungo la pendenza
    const tilt = Array.from({ length: n }, (_, i) => rad(i)), edge = a => K.tip(T, Math.abs(Math.sin(a)), Math.cos(a)), run = a => (H - T / 2 - T / 2 * Math.abs(Math.sin(a))) / Math.cos(a), floor0 = a => a < 0 ? T * (1 - Math.sin(a)) / 2 / Math.cos(a) : edge(a), grow = a => p.measure === 'out' ? -run(a) * Math.sin(a) - T / 2 * Math.cos(a) : floor0(a);
    let small = false; const half = (v, a) => { const h = v / 2 + grow(a), m = Math.max(plain(p) ? 20 : 4 * T / Math.tan(Math.PI / n) + 8, a < 0 ? 18 - run(a) * Math.sin(a) + 2 * T : 0); if (h < m) small = true; return Math.max(h, m); };
    let mid; if (plain(p)) { const x = half(p.width, tilt[1]), y = half(p.depth, tilt[0]); mid = [[-x, -y], [x, -y], [x, y], [-x, y]]; } else { const t = Math.PI / n, R = half(p.size, tilt[0]) / Math.cos(t); mid = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 - t + 2 * t * i; return [R * Math.cos(a), R * Math.sin(a)]; }); }
    if (small) M.notes.push(['Con questa inclinazione il fondo sarebbe troppo piccolo: ingrandito']);

    const side = mid.map((a, i) => { const b = mid[(i + 1) % n], e = G.unit(G.sub(b, a)); return { a, b, e, o: [e[1], -e[0]], c: G.lerp(a, b, .5), L: G.dist(a, b) }; });
    const keep = list => list.reduce((s, r) => G.inter(s, G.ccwAll([r])), [G.rect(-5000, -5000, 5000, 5000)]), beyond = (pt, d, inward, out) => G.bar(pt, inward, -out, 9000, 18000);   // semipiano: dalla retta verso l'interno, più la sporgenza
    const bottom = M.part({ id: 'bottom', name: 'Fondo', group: 'plate', frame: M.flat(T / 2), shape: keep(side.map((s, i) => beyond(s.c, s.e, G.mul(s.o, -1), edge(tilt[i])))), ex: [0, -.25, 0] });
    const NAMES = plain(p) ? ['Sponda anteriore', 'Sponda destra', 'Sponda posteriore', 'Sponda sinistra'] : null;
    const walls = side.map((s, i) => { const a = tilt[i], u = [-s.e[0], 0, s.e[1]], v = [s.o[0] * Math.sin(a), Math.cos(a), -s.o[1] * Math.sin(a)]; return M.part({ id: 'wall' + i, name: NAMES ? NAMES[i] : 'Parete {0}', args: [i + 1], group: 'wall', frame: { o: [s.c[0], T / 2, -s.c[1]], u, v, n: V.cross(u, v) }, shape: [G.rect(-1, 0, 1, 1)], ex: [s.o[0] * .3, 0, -s.o[1] * .3] }); });
    const corner = walls.map((q, i) => { const r = walls[(i + 1) % n], l = M.line(q, r, UP), k = Math.abs(V.dot(q.frame.n, r.frame.n)); return { q, r, l, e: K.tip(T, k, l.s), w: T * (1 + k) / l.s }; });
    walls.forEach((q, i) => {
      const cut = [corner[i], corner[(i + n - 1) % n]].map(c => { const { p: at, d } = M.on(q, c.l); let k = G.perp(d); if (G.dot(G.sub([0, run(tilt[i]) / 2], at), k) < 0) k = G.mul(k, -1); return beyond(at, d, k, c.e); });
      q.shape = keep([G.rect(-9000, -edge(tilt[i]), 9000, run(tilt[i])), ...cut]);
    });
    for (const c of corner) { const at = y => (y - c.l.p[1]) / c.l.d[1]; K.share(M, c.q, c.r, c.l.d, K.fingers(at(0), at(T / 2 + run(tilt[walls.indexOf(c.q)]) * Math.cos(tilt[walls.indexOf(c.q)])), { ...p, finger: Math.max(p.finger, c.w * .7) }), { ext: 2 * c.w, miter: 1 }); }
    walls.forEach((q, i) => { const d = q.frame.u, m = V.dot(q.frame.o, d), L = side[i].L, a = tilt[i], w = T * (1 + Math.abs(Math.sin(a))) / Math.cos(a), big = Math.max(w, corner[i].w, corner[(i + n - 1) % n].w); K.share(M, q, bottom, d, K.fingers(m - L / 2, m + L / 2, { ...p, finger: Math.max(p.finger, 1.5 * big) }), { ext: 2 * big, miter: 1 }); });

    /* ---- Maniglie, trafori, scritta ---- */
    const top = i => run(tilt[i]), grip = i => plain(p) ? i % 2 === 1 : n % 2 === 0 && (i === Math.round(n / 4) % n || i === (Math.round(n / 4) + n / 2) % n); let low = false;
    walls.forEach((q, i) => {
      const t = top(i), wide = v => { const r = G.intervals(q.shape, [0, v], [1, 0])[0]; return r ? r[1] - r[0] : 0; }, L = Math.min(side[i].L, tilt[i] < 0 || tilt[(i + 1) % n] < 0 || tilt[(i + n - 1) % n] < 0 ? wide(t - .1) : 1e9), floor = T * 1.5 / Math.cos(tilt[i]) + p.wall;
      if (p.grips && grip(i)) { const w = Math.min(p.gripW, L * .6, L - 2 * (Math.max(corner[i].w, corner[(i + n - 1) % n].w) + p.wall + 1)), h = Math.min(22, w * .45, t - floor - 8 - p.wall); if (h >= 8) q.cuts.push(G.roundRect(-w / 2, t - 8 - h, w / 2, t - 8, h / 2)); else low = true; }
      const text = !i && (p.text || '').trim(), m = Math.max(...[corner[i], corner[(i + n - 1) % n]].map(c => c.w)) + p.wall + 2, z = [-L / 2 + m, floor + 2, L / 2 - m, t - p.wall - 3];
      if (text) K.engrave(q, text, z); else if (p.pattern !== 'none' && !(p.grips && grip(i)) && !K.pierce(M, q, z, p.pattern, p.motif)) M.tight = true;
    });
    if (low) M.notes.push(['Fianchi troppo bassi per le maniglie']); if (M.tight) M.notes.push(['Poco spazio: in alcune lastre il traforo è stato tralasciato']);
    M.step('Fondo', 'Appoggia il fondo sul tavolo, con il numero verso l\'alto.', [{ part: bottom, dir: UP }]);
    M.step('Sponde', 'Infila le sponde nel fondo lasciandole un po\' aperte, poi stringile tutte insieme finché le dita degli angoli entrano. Fissale con nastro adesivo mentre la colla asciuga.', walls.map(part => ({ part, dir: DN, free: true })));
    const b = tilt.map(a => a < 0 ? -edge(a) * Math.sin(a) + T / 2 * Math.cos(a) : run(a) * Math.sin(a) + T / 2 * Math.cos(a)), inner = tilt.map(floor0), span = k => { const v = mid.map(q => q[k]); return Math.max(...v) - Math.min(...v); };
    const size = plain(p) ? [span(0) + 2 * b[1], H, span(1) + 2 * b[0]] : [span(0) + 2 * b[0], H, span(1) + 2 * b[0]];
    return K.close(M, { size, extra: [['Fondo interno', plain(p) ? [span(0) - 2 * inner[1], span(1) - 2 * inner[0]] : [2 * (G.dot(side[0].c, side[0].o) - inner[0])]], ['Altezza della sponda', tilt.slice(0, plain(p) && p.two ? 2 : 1).map(a => run(a) + edge(a))]] });
  }
  return {
    id: 'vassoio', page: 'box', ord: 7, name: 'Vassoio', file: 'vassoio', plate: 'BENVENUTI', view: [.5, .6], build,
    icon: '<path d="M2 9h26l-5 13H7zM7 22l2-8h12l2 8M2 9l7 5M28 9l-7 5"/>',
    def: { ...K.FINGER, base: 'no', shape: 'rect', measure: 'in', width: 220, depth: 140, size: 180, sides: 6, height: 45, tilt: 25, two: false, tilt2: 40, grips: true, gripW: 70, pattern: 'none', motif: 12, text: '' },
    fields: [
      { t: 'Forma', f: [{ k: 'shape', l: 'Tipo', seg: [['rect', 'Rettangolo'], ['poly', 'Poligono']] }, { k: 'sides', l: 'Lati', a: 3, b: 12, when: p => !plain(p) }] },
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['in', 'Del fondo, interne'], ['out', 'In alto, esterne']] }, { ...K.SIZE('width', 'Larghezza', 40, 1200, 500), when: plain }, { ...K.SIZE('depth', 'Profondità', 40, 1200, 500), when: plain }, { ...K.SIZE('size', 'Larghezza', 60, 1200, 500), when: p => !plain(p) }, K.SIZE('height', 'Altezza', 12, 300, 120)] },
      { t: 'Inclinazione', f: [{ k: 'tilt', l: 'Angolo delle sponde', u: '°', a: -30, b: 60, hint: 'A 0° le sponde sono verticali, più l\'angolo cresce più si aprono; sotto zero si chiudono verso l\'alto. Il laser taglia dritto: sulle facce esterne delle giunture resta una piccola scanalatura a V.' }, { k: 'two', l: 'Angolo diverso sui fianchi', sw: 1, when: plain }, { k: 'tilt2', l: 'Angolo dei fianchi', u: '°', a: -30, b: 60, when: p => plain(p) && p.two }] },
      K.J2,
      { t: 'Dettagli', f: [{ k: 'grips', l: 'Maniglie nei fianchi', sw: 1, when: p => plain(p) || p.sides % 2 === 0 }, { k: 'gripW', l: 'Larghezza delle maniglie', u: 'mm', a: 20, b: 150, when: p => p.grips && (plain(p) || p.sides % 2 === 0) }, { k: 'pattern', l: 'Traforo', opts: K.PATTERNS }, { k: 'motif', l: 'Misura del motivo', u: 'mm', a: 5, b: 60, when: p => p.pattern !== 'none' && p.pattern !== 'window' }, { k: 'text', l: 'Scritta incisa', text: 1 }] }]
  };
})());
