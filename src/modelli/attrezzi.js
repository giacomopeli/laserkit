// Cassetta con manico: vassoio lungo, due testate a punta, manico ricavato da una lastra centrale oppure tondino di legno.
Modelli.add((() => {
  const G = Geo, K = Scatole, UP = [0, 1, 0], DN = [0, -1, 0];
  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), i = p.measure === 'in' ? 2 * T : 0, plate = p.handle === 'plate', W = Math.max(p.width + i, 60), Z = Math.max(p.depth + i, 12 * T), h = T + p.height, d = p.rod, x0 = -W / 2, x1 = W / 2, z0 = -Z / 2, z1 = Z / 2;
    // sopra le sponde deve passare la mano: l'altezza del manico è quella della sua cima
    const grip = plate ? 26 : d + .3, rim = Math.max(8, 2 * T), top = Math.max(p.total, h + grip + (plate ? 2 * 9 : rim) + 12), half = Math.min(Z / 2 - 1, plate ? Math.max(3 * T, 14) : d / 2 + rim + 2); if (top > p.total) M.notes.push(['Manico alzato per far passare la mano']);
    const S = { x0, x1, z0, z1, y0: 0, tops: { front: h, back: h, left: top, right: top }, cornerF: h, cornerB: h, profile: [[z0, 0], [z1, 0], [z1, h], ...G.arc([half - 8, top - 8], 8, 0, Math.PI / 2), ...G.arc([8 - half, top - 8], 8, Math.PI / 2, Math.PI), [z0, h]], names: { left: 'Testata sinistra', right: 'Testata destra' } }, B = D.shell(S);
    const cw = K.cells(M, p.cols, p.colW, W - 2 * T), hd = T + p.height * p.divH / 100, div = p.cols > 1 ? D.dividers(S, B, cw, cw.map(() => [Z - 2 * T]), { top: () => hd, fixed: true, base: true, wall: { front: h, back: h } }) : [];
    let bar = null;
    if (plate) {
      bar = D.plate({ id: 'handle', name: 'Manico', group: 'wall', ax: 'z', at: 0, inn: 1, a: [x0, x1], b: [0, top], pts: [[x0, 0], [x1, 0], [x1, top - 8], ...G.arc([x1 - T - 8, top - 8], 8, 0, Math.PI / 2), ...G.arc([x0 + T + 8, top - 8], 8, Math.PI / 2, Math.PI), [x0, top - 8]], ex: [0, .5, 0] });
      const xs = div.map(q => q.at), k = [x0 + T / 2, ...xs, x1 - T / 2]; for (const q of div) { const m = T + (hd - T) / 2; D.join(q, bar, 'y', [[0, m, 1], [m, hd + 1, 0]]); }
      D.join(bar, B.bottom, 'x', K.fill(x0, x1, K.tabs(k.slice(1).map((x, j) => [k[j] + T / 2, x - T / 2]), p)));
      const y1 = top - 8 - 2, w = Math.max(10, 2.5 * T); for (const s of [B.left, B.right]) D.join(s, bar, 'y', [[0, T, 1], ...K.fill(T, top + 9, [[T + (h - T) * .25, T + (h - T) * .75], ...(y1 - w - h > 12 ? [[y1 - w - 4, y1 - 4]] : [])]).map(([a, b, o]) => [a, b, 1 - o])]);
      const gw = Math.min(p.gripW, W - 2 * T - 30); bar.cuts.push(D.round(bar, -gw / 2, gw / 2, top - 9 - grip, top - 9, grip / 2 - .01));
      const free = top - 9 - grip - Math.max(9, 2 * T) - h; if (p.light && free > 14) { const e = Math.max(12, 3 * T); bar.cuts.push(D.round(bar, x0 + T + e, x1 - T - e, h + 2, h + 2 + free - 2, 6)); }
    } else for (const s of [B.left, B.right]) s.cuts.push(D.disc(s, 0, top - rim - d / 2, d / 2 + .15));
    const text = (p.text || '').trim(), face = q => { const m = T + p.wall + 2, b = G.bbox([D.box(q, x0, x1, 0, h)]); return [b[0] + m, b[1] + m, b[2] - m, b[3] - p.wall - 3]; }; if (p.pattern !== 'none') for (const q of text ? [B.back] : [B.front, B.back]) if (!K.pierce(M, q, face(q), p.pattern, p.motif)) M.tight = true; if (M.tight) M.notes.push(['Poco spazio: in alcune lastre il traforo è stato tralasciato']); if (text) K.engrave(B.front, text, face(B.front));
    const inside = [...div, ...(bar ? [bar] : [])]; M.step(inside.length ? 'Fondo e interno' : 'Fondo', bar && div.length ? 'Appoggia il fondo sul tavolo. Infila i divisori, poi cala il manico nelle loro fessure.' : bar ? 'Appoggia il fondo sul tavolo e infila il manico nelle sue fessure.' : div.length ? 'Appoggia il fondo sul tavolo e infila i divisori.' : 'Appoggia il fondo sul tavolo, con il numero verso l\'alto.', [{ part: B.bottom, dir: UP }, ...inside.map(part => ({ part, dir: DN }))]);
    M.step('Pareti', bar ? 'Chiudi fronte e retro, poi le due testate, che prendono le linguette del manico.' : 'Chiudi le quattro pareti. Prima della seconda testata infila il tondino nei fori, con una goccia di colla.', D.walls(B));
    if (!plate) M.needs = [['Tondino di legno Ø {0} × {1} mm', [d, Math.round(W)], 1]];
    return K.close(M, { size: [W, top, Z], extra: [['Interno', [W - 2 * T, Z - 2 * T, p.height]], ...(plate ? [] : [['Tondino da comprare', `Ø ${d} × ${Math.round(W)} mm`]]), ...(p.cols > 1 ? [['Scomparti', p.cols * (plate ? 2 : 1)]] : [])] });
  }
  const pre = (width, depth, height, total, o = {}) => ({ measure: 'in', width, depth, height, total, handle: 'plate', cols: 1, colW: '', pattern: 'none', ...o });
  const PRE = { tools: pre(320, 180, 80, 210, { handle: 'rod', rod: 20 }), garden: pre(260, 160, 90, 220, { cols: 2 }), table: pre(180, 120, 60, 190, { cols: 3 }), pencils: pre(150, 90, 70, 160, { cols: 2 }), beer: pre(218, 146, 110, 270, { cols: 3 }) };
  return {
    id: 'attrezzi', page: 'box', ord: 11, name: 'Con manico', file: 'cassetta', plate: 'VITI', view: [.6, .4], build,
    icon: '<path d="M3 14h24v11H3zM3 14L13 4h4l10 10M11 8h8"/>',
    def: { ...K.FINGER, base: 'no', measure: 'in', width: 220, depth: 130, height: 65, total: 180, handle: 'plate', rod: 16, gripW: 100, light: true, cols: 2, colW: '', divH: 90, pattern: 'none', motif: 14, text: '' },
    fields: [
      { t: 'Modelli pronti', f: [{ k: 'ready', l: 'Parti da', preset: PRE, names: { tools: 'Attrezzi', garden: 'Giardinaggio', table: 'Posate e tovaglioli', pencils: 'Matite e pennelli', beer: 'Sei bottiglie piccole' }, menu: 1 }] },
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['in', 'Interne'], ['out', 'Esterne']] }, K.SIZE('width', 'Larghezza', 60, 1200, 500), K.SIZE('depth', 'Profondità', 50, 800, 300), K.SIZE('height', 'Altezza delle sponde', 20, 400, 200), K.SIZE('total', 'Altezza del manico', 60, 700, 350)] },
      { t: 'Manico', f: [{ k: 'handle', l: 'Tipo', seg: [['plate', 'Lastra centrale'], ['rod', 'Tondino']], hint: 'Il tondino di legno si compra a parte: i fori hanno 0,3 mm di gioco.' }, { k: 'gripW', l: 'Larghezza della presa', u: 'mm', a: 60, b: 200, when: p => p.handle === 'plate' }, { k: 'light', l: 'Lastra alleggerita', sw: 1, when: p => p.handle === 'plate' }, { k: 'rod', l: 'Diametro del tondino', u: 'mm', a: 6, b: 40, s: .5, when: p => p.handle === 'rod' }] },
      { t: 'Divisori', f: [{ k: 'cols', l: 'Colonne', a: 1, b: 10 }, { k: 'colW', l: 'Larghezze delle colonne', text: 1, ph: '40 60 *', when: p => p.cols > 1 }, { k: 'divH', l: 'Altezza dei divisori', u: '%', a: 30, b: 100, when: p => p.cols > 1 }] },
      K.J, { t: 'Decorazioni', f: [{ k: 'pattern', l: 'Traforo', opts: K.PATTERNS }, { k: 'motif', l: 'Misura del motivo', u: 'mm', a: 5, b: 60, when: p => p.pattern !== 'none' && p.pattern !== 'window' }, { k: 'text', l: 'Scritta incisa', text: 1 }] }]
  };
})());
