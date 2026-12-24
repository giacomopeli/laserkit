// Cassettiera: la struttura è una scatola coricata con l'apertura verso chi guarda; ogni cassetto è una scatola a sé.
Modelli.add((() => {
  const G = Geo, K = Scatole, V = Kit.v3;
  function build(p) {
    const M = new Kit.Model(p), T = M.T, c = p.play, nr = K.perCol(p.cols, p.rows, p.per), mr = Math.max(...nr), cap = p.tray ? p.trayH : 0;
    let W = p.width, H = p.height, Z = p.depth;                        // ingombro esterno
    if (p.measure === 'cell') { W = p.cols * (W + 2 * T + 2 * c) + (p.cols + 1) * T; H = mr * (H + T + 2 * c) + (mr + 1) * T; Z += 3 * T + c; }
    const least = [p.cols * (18 + 3 * T) + T, mr * (12 + 2 * T) + T, 30 + 3 * T]; if (W < least[0] || H < least[1] || Z < least[2]) { W = Math.max(W, least[0]); H = Math.max(H, least[1]); Z = Math.max(Z, least[2]); M.notes.push(['Misure troppo piccole per lo spessore: ingrandite']); }
    // coordinate locali della struttura: x resta x, y viene avanti, z scende
    const X = K.place(([x, y, z]) => [x, -z, y], [0, H / 2, -Z / 2]), D = K.desk(M, X, 'case_'), tops = { front: Z, back: Z, left: Z, right: Z }, S = { x0: -W / 2, x1: W / 2, z0: -H / 2, z1: H / 2, y0: 0, tops, group: 'case', names: { bottom: 'Schienale', front: 'Base', back: 'Piano superiore', left: 'Fianco sinistro', right: 'Fianco destro' } };
    const B = D.shell(S), cw = K.cells(M, p.cols, p.colW, W - 2 * T), rh = nr.map(n => K.cells(M, n, n === mr ? p.rowH : '', H - 2 * T));
    const div = p.cols > 1 || mr > 1 ? D.dividers(S, B, cw, rh, { top: () => Z, fixed: true, base: p.divBase, wall: tops }) : []; for (const q of div) { const row = q.id.includes('row'); if (row) q.name = 'Ripiano {0}'; q.ex = [0, 0, row ? .45 : .3]; }

    /* ---- Cassetti ---- */
    const boxes = []; let x = -W / 2 + T, n = 0;
    cw.forEach((w, i) => {
      let y = H - T;
      for (const h of rh[i]) {
        y -= h; if (p.open) { y -= T; continue; } const dw = w - 2 * c, dh = h - 2 * c, dz = Z - T - c, key = 'd' + ++n, no = n, C = K.desk(M, K.moved([x + w / 2, y, Z / 2]), key + '_'), t = { front: dh, back: dh, left: dh, right: dh }, box = { x0: -dw / 2, x1: dw / 2, z0: -dz, z1: 0, y0: 0 };
        const b = C.shell({ ...box, tops: t, group: 'drawer', names: { bottom: 'Cassetto {0}, fondo', front: 'Cassetto {0}, fronte', back: 'Cassetto {0}, retro', left: 'Cassetto {0}, lato sinistro', right: 'Cassetto {0}, lato destro' } });
        const room = (v, k) => Math.max(1, Math.min(k, Math.floor((v - 2 * T + T) / (12 + T)))), flat = dh - T < 2 * T, dC = flat ? 1 : room(dw, p.dCols), dR = flat ? 1 : room(dz, p.dRows); if (dC < p.dCols || dR < p.dRows) M.crowded = true;
        const dd = dC > 1 || dR > 1 ? C.dividers(box, b, K.cells(M, dC, '', dw - 2 * T), Array.from({ length: dC }, () => K.cells(M, dR, '', dz - 2 * T)), { top: () => dh, fixed: true, base: true, wall: t }) : [];
        const mid = T + (dh - T) / 2, lane = dC % 2 ? 0 : (dw - T) / dC / 2, side = (dC % 2 ? dw - 2 * T : (dw - T) / dC - T) / 2 - p.wall - 1, r = Math.min(p.pullR, side), f = b.front;   // con colonne pari la presa sta in uno scomparto, non sul divisorio
        if (r < 2 && p.pullD !== 'none') M.narrow = true; else if (p.pullD === 'top') f.cuts.push(C.disc(f, lane, dh, Math.min(r, (dh - T) * .7))); else if (p.pullD === 'hole') f.cuts.push(C.disc(f, lane, mid, Math.max(2, Math.min(r, (dh - T) / 2 - p.wall - 1)))); else if (p.pullD === 'knob') f.cuts.push(C.disc(f, lane, mid, Math.min(p.knob / 2, (dh - T) / 2 - p.wall - .5)));
        if (p.pattern !== 'none') { const a = G.bbox([C.box(f, -dw / 2, dw / 2, 0, dh)]), m = T + p.wall + 2; K.pierce(M, f, [a[0] + m, a[1] + m, a[2] - m, a[3] - m], p.pattern, p.motif); }
        for (const q of [...Object.values(b), ...dd]) { q.args = [no, ...q.args]; if (q.name === 'Divisorio {0}') q.name = 'Cassetto {0}, divisorio {1}'; if (q.name === 'Traversa {0}') q.name = 'Cassetto {0}, traversa {1}'; q.ex = V.add([0, 0, .95], V.mul(q.ex, .25)); q.open = { m: [0, 0, (.25 + .15 * (no % 3)) * Z / Math.max(W, H + cap, Z)] }; }
        K.glue(M, b.bottom, B.left, 'rest'); boxes.push({ b, dd, key, C }); y -= T;
      }
      x += w + T;
    });

    if (p.open && p.hangers) for (const e of [-1, 1]) { const at = Math.min(W / 2 - T - 12, W * .4), x = e * at, near = div.filter(q => q.id.includes('col')).map(q => q.at).find(v => Math.abs(v - x) < T / 2 + 8); K.keyhole(K.desk(M, K.place(v => v, [0, 0, 0])), B.bottom, near === undefined ? x : near - e * (T / 2 + 9), H - T - 22); }
    if (M.narrow) M.notes.push(['Cassetti troppo stretti per la presa']); if (M.crowded) M.notes.push(['Cassetti piccoli: scomparti interni ridotti']);
    const it = (q, d) => ({ part: q, dir: D.dir(d) });
    M.step(div.length ? 'Schienale e ripiani' : 'Schienale', div.length ? 'Appoggia lo schienale sul tavolo. Infila prima i divisori verticali, poi i ripiani nelle loro fessure.' : 'Appoggia lo schienale sul tavolo, con il numero verso l\'alto.', [it(B.bottom, [0, 1, 0]), ...div.map(q => it(q, [0, -1, 0]))]);
    M.step('Struttura', 'Chiudi piano, base e fianchi attorno ai ripiani.', D.walls(B));
    if (p.tray) {                                                      // sponde incollate sul piano: un vano aperto in alto
      const C = K.desk(M, K.moved([0, H, 0]), 'tray_'), o = {}, w = W / 2, z = Z / 2;
      for (const [id, name, ax, at, inn, r] of [['front', 'Sponda anteriore', 'z', z - T / 2, -1, w], ['back', 'Sponda posteriore', 'z', -z + T / 2, 1, w], ['left', 'Sponda sinistra', 'x', -w + T / 2, 1, z], ['right', 'Sponda destra', 'x', w - T / 2, -1, z]]) { o[id] = C.plate({ id, name, group: 'case', ax, at, inn, a: [-r, r], b: [0, cap], ex: [0, .35, 0] }); K.glue(M, o[id], B.back); }
      for (const s of ['left', 'right']) for (const k of ['front', 'back']) C.join(o[k], o[s], 'y', K.fingers(0, cap, p)); M.step('Vano superiore', 'Unisci a parte le quattro sponde.', C.walls(o, 'tray')); M.step('Vano al suo posto', 'Incolla le sponde sul piano superiore.', [{ part: o.front, dir: [0, -1, 0], bring: 'tray' }]);
    }
    if (!p.open) M.step('Cassetti', 'Monta ogni cassetto a parte: fondo, eventuali divisori, poi le quattro pareti.', boxes.flatMap(({ b, dd, key, C }) => [{ part: b.bottom, dir: [0, 1, 0], bench: key }, ...dd.map(part => ({ part, dir: [0, -1, 0], bench: key })), ...C.walls(b, key)]));
    if (!p.open) M.step('Inserimento', 'Infila i cassetti. Se uno è duro, leviga i bordi invece di forzarlo.', boxes.map(({ b, key }) => ({ part: b.front, dir: [0, 0, -1], bring: key })));
    if (!p.open && p.pullD === 'knob') M.needs = [['Pomello con vite Ø {0} mm', [p.knob], boxes.length]];
    return K.close(M, { size: [W, H + cap, Z], extra: p.open ? [['Vani', nr.reduce((a, b) => a + b, 0)], ['Larghezza interna', cw], ['Altezza interna', rh.find(r => r.length === mr)], ['Profondità interna', [Z - T]]] : [['Cassetti', boxes.length], ['Larghezza interna', cw.map(w => w - 2 * c - 2 * T)], ['Altezza interna', rh.find(r => r.length === mr).map(v => v - 2 * c - T)], ['Profondità interna', [Z - 3 * T - c]]] });
  }
  return {
    id: 'cassetti', page: 'box', ord: 2, name: 'Cassettiera', file: 'cassettiera', plate: '', view: [.5, .35], build,
    icon: '<path d="M4 5h22v20H4zM4 12h22M4 18.500h22M15 5v20M8 8.500h3M19 8.500h3M8 15h3M19 15h3M8 22h3M19 22h3"/>',
    def: { ...K.FINGER, base: 'no', open: false, hangers: true, measure: 'out', width: 220, height: 150, depth: 140, cols: 2, rows: 3, per: '', colW: '', rowH: '', play: .4, pullD: 'top', pullR: 12, knob: 4, dCols: 1, dRows: 1, divBase: true, tray: false, trayH: 25, pattern: 'none', motif: 10 },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['out', 'Esterne'], ['cell', 'Interno del cassetto']] }, K.SIZE('width', 'Larghezza', 14, 1500, 600), K.SIZE('depth', 'Profondità', 20, 1500, 500), K.SIZE('height', 'Altezza', 10, 1500, 600)] },
      { t: 'Disposizione', f: [{ k: 'cols', l: 'Colonne', a: 1, b: 8 }, { k: 'rows', l: 'File', a: 1, b: 8 }, { k: 'per', l: 'Cassetti per colonna', text: 1, ph: '1 2 3', when: p => p.cols > 1, hint: 'Vuoto: tutte uguali. Altrimenti un numero per colonna.' }, { k: 'colW', l: 'Larghezze delle colonne', text: 1, ph: '60 80 *', when: p => p.cols > 1 && p.measure === 'out' }, { k: 'rowH', l: 'Altezze delle file', text: 1, ph: '30 40 *', when: p => p.measure === 'out', hint: 'In mm, dall\'alto e separate da spazi. L\'asterisco divide lo spazio che resta.' }, { k: 'divBase', l: 'Linguette nello schienale', sw: 1 }, { k: 'tray', l: 'Vano aperto sopra', sw: 1 }, { k: 'trayH', l: 'Altezza del vano', u: 'mm', a: 10, b: 100, when: p => p.tray }] },
      { t: 'Cassetti', f: [{ k: 'open', l: 'Vani aperti, senza cassetti', sw: 1 }, { k: 'hangers', l: 'Asole per appenderla al muro', sw: 1, when: p => p.open }, { k: 'play', l: 'Gioco dei cassetti', u: 'mm', a: .1, b: 2, s: .05, when: p => !p.open }, { k: 'pullD', l: 'Presa', seg: [['top', 'Incavo'], ['hole', 'Foro'], ['knob', 'Pomello'], ['none', 'No']], when: p => !p.open }, { k: 'pullR', l: 'Raggio della presa', u: 'mm', a: 4, b: 40, when: p => !p.open && (p.pullD === 'top' || p.pullD === 'hole') }, { k: 'knob', l: 'Foro del pomello', u: 'mm', a: 2, b: 12, s: .5, when: p => !p.open && p.pullD === 'knob' }, { k: 'dCols', l: 'Colonne nel cassetto', a: 1, b: 6, when: p => !p.open }, { k: 'dRows', l: 'File nel cassetto', a: 1, b: 6, when: p => !p.open }] },
      K.J, { t: 'Decorazioni', f: [{ k: 'pattern', l: 'Traforo dei frontali', opts: K.PATTERNS, when: p => !p.open }, { k: 'motif', l: 'Misura del motivo', u: 'mm', a: 5, b: 60, when: p => !p.open && p.pattern !== 'none' && p.pattern !== 'window' }] }]
  };
})());
