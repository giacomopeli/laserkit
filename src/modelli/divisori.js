// Divisori per cassetti: lo schema si disegna in pianta, le sponde e il fondo sono facoltativi.
// Schema in una riga di testo: colonne separate da |, per ognuna "larghezza:profondità,profondità"; * è una misura libera.
const Griglia = (() => {
  const LEAST = 8, num = s => { const v = parseFloat(s); return v > 0 ? v : null; }, r2 = v => Math.round(v * 100) / 100;
  const parse = s => { const g = String(s || '').split('|').slice(0, 20).map(c => { const [w, r] = c.split(':'); return { w: num(w), r: (r || '*').split(',').slice(0, 20).map(num) }; }); return g.length ? g : [{ w: null, r: [null] }]; };
  const text = g => g.map(c => (c.w ? r2(c.w) : '*') + ':' + c.r.map(v => v ? r2(v) : '*').join(',')).join('|');
  const uniform = (c, r) => text(Array.from({ length: c }, () => ({ w: null, r: Array(r).fill(null) })));
  // Fissa una misura nell'elenco; se non ne resta nessuna libera, si libera la vicina, che prende il resto
  function fix(l, i, v, room) {
    if (l.length < 2) return; const others = l.reduce((s, x, k) => s + (k === i ? 0 : x || LEAST), 0), loose = l.some((x, k) => k !== i && !x), n = i + 1 < l.length ? i + 1 : i - 1;
    const top = loose ? room - others : room - others + (l[n] || 0) - LEAST; l[i] = Math.max(LEAST, Math.min(v, top)); if (!loose) l[n] = null;
  }
  // Sposta il divisorio fra i e i+1: real sono le misure attuali
  function shift(l, i, d, real) { d = Math.max(LEAST - real[i], Math.min(real[i + 1] - LEAST, d)); l[i] = real[i] + d; l[i + 1] = real[i + 1] - d; if (l.every(Boolean)) l[i + 1] = null; }
  const ops = {
    width: (g, i, v, room) => { const l = g.map(c => c.w); if (v) fix(l, i, v, room); else l[i] = null; g.forEach((c, k) => c.w = l[k]); },
    depth: (g, i, j, v, room) => { if (v) fix(g[i].r, j, v, room); else g[i].r[j] = null; },
    moveCol: (g, i, d, real) => { const l = g.map(c => c.w); shift(l, i, d, real); g.forEach((c, k) => c.w = l[k]); },
    moveRow: (g, i, j, d, real) => shift(g[i].r, j, d, real),
    splitCol: (g, i) => { g[i].w = null; g.splice(i + 1, 0, { w: null, r: g[i].r.slice() }); },
    splitRow: (g, i, j) => { g[i].r[j] = null; g[i].r.splice(j + 1, 0, null); },
    remove: (g, i, j) => { if (g[i].r.length > 1) { g[i].r.splice(j, 1); if (g[i].r.every(Boolean)) g[i].r[Math.min(j, g[i].r.length - 1)] = null; } else if (g.length > 1) { g.splice(i, 1); if (g.every(c => c.w)) g[Math.min(i, g.length - 1)].w = null; } },
    free: g => g.forEach(c => { c.w = null; c.r = c.r.map(() => null); })
  };
  return { parse, text, uniform, LEAST, ...ops };
})();

Modelli.add((() => {
  const K = Scatole, DN = [0, -1, 0], UP = [0, 1, 0];
  function build(p) {
    const M = new Kit.Model(p), T = M.T, turn = p.run === 'x', W = p.width - p.play, Z = p.depth - p.play, h = p.height, LW = turn ? Z : W, LZ = turn ? W : Z;
    // con i divisori passanti da sinistra a destra il banco è girato di 90°: x locale va verso il retro, z locale verso destra
    const D = K.desk(M, turn ? K.place(([x, y, z]) => [z, y, -x], [0, 0, 0]) : K.here), has = turn ? { right: p.sBack, left: p.sFront, front: p.sRight, back: p.sLeft } : { front: p.sFront, back: p.sBack, left: p.sLeft, right: p.sRight }, real = turn ? { right: 'Retro', left: 'Fronte', front: 'Fianco destro', back: 'Fianco sinistro' } : { front: 'Fronte', back: 'Retro', left: 'Fianco sinistro', right: 'Fianco destro' };
    const x0 = -LW / 2, x1 = -x0, z0 = -LZ / 2, z1 = -z0, yf = p.bottom ? T : 0, t = k => has[k] ? T : 0, S = { x0, x1, z0, z1, y0: yf - T, xi: x0 + t('left'), xe: x1 - t('right'), zi: z0 + t('back'), ze: z1 - t('front') }, B = {}, fixed = p.divFix === 'fixed';
    if (p.bottom) B.bottom = D.plate({ id: 'bottom', name: 'Fondo', group: 'wall', ax: 'y', at: T / 2, inn: 1, a: [x0, x1], b: [z0, z1], ex: [0, -.2, 0] });
    for (const [k, ax, at, inn, r, ex] of [['front', 'z', z1 - T / 2, -1, [x0, x1], [0, 0, .3]], ['back', 'z', z0 + T / 2, 1, [x0, x1], [0, 0, -.3]], ['left', 'x', x0 + T / 2, 1, [z0, z1], [-.3, 0, 0]], ['right', 'x', x1 - T / 2, -1, [z0, z1], [.3, 0, 0]]]) if (has[k]) B[k] = D.plate({ id: k, name: real[k], group: 'wall', ax, at, inn, a: r, b: [0, h], ex });
    for (const a of ['front', 'back']) for (const b of ['left', 'right']) if (B[a] && B[b]) D.join(B[a], B[b], 'y', K.fingers(0, h, p));
    if (B.bottom) for (const k of ['front', 'back', 'left', 'right']) if (B[k]) D.join(B[k], B.bottom, B[k].ax === 'z' ? 'x' : 'z', K.fingers(...(B[k].ax === 'z' ? [x0, x1] : [z0, z1]), p));

    /* ---- Scomparti ---- */
    const g = Griglia.parse(p.grid), RX = S.xe - S.xi, RZ = S.ze - S.zi, most = r => Math.max(1, Math.floor((r + T) / (Griglia.LEAST + T))); let cutDown = false;
    if (g.length > most(RX)) { g.length = most(RX); cutDown = true; } for (const c of g) if (c.r.length > most(RZ)) { c.r.length = most(RZ); cutDown = true; } if (cutDown) M.notes.push(['Troppi scomparti per queste misure: ridotti']);
    const cw = K.cells(M, g.length, g.map(c => c.w), RX), rd = g.map(c => K.cells(M, c.r.length, c.r, RZ)), full = g.length > 1 || g[0].r.length > 1;
    const div = full ? D.dividers(S, B, cw, rd, { top: () => h, fixed, base: fixed && p.bottom, wall: { front: h, back: h, left: h, right: h } }) : [];
    // misure vere di ogni scomparto, per la pianta
    const xs = full ? div.plan.xs : [], at = full ? div.plan.at : [[]], cells = []; let x = S.xi;
    g.forEach((c, i) => { const xb = i < xs.length ? xs[i] - T / 2 : S.xe; let z = S.zi; for (let j = 0; j < c.r.length; j++) { const zb = j < at[i].length ? at[i][j] - T / 2 : S.ze; cells.push({ i, j, x0: x, x1: xb, z0: z, z1: zb, w: xb - x, d: zb - z, fw: !!c.w, fd: !!c.r[j] }); z = zb + T; } x = xb + T; });
    M.plan = { cells, turn, T, x0, x1, z0, z1, RX, RZ, room: [RX - (g.length - 1) * T, g.map(c => RZ - (c.r.length - 1) * T)], size: [p.width, p.depth], grid: g };

    if (B.bottom && !fixed) for (const q of div) K.glue(M, B.bottom, q, 'rest');
    const lone = (b => b.length > 1)(islands(M)); if (lone) M.notes.push(['Alcuni pezzi non si toccano: aggiungi una traversa, le sponde o il fondo']);
    const wall = D.walls({ front: B.front, back: B.back, left: B.left, right: B.right }).filter(i => i.part), inside = div.map(part => ({ part, dir: DN })), any = wall.length > 0;
    if (B.bottom) M.step('Fondo', 'Appoggia il fondo sul tavolo, con il numero verso l\'alto.', [{ part: B.bottom, dir: UP }]);
    const walls = () => any && M.step('Sponde', 'Monta le sponde attorno, con il numero verso l\'interno.', wall), inner = () => div.length && M.step('Divisori', any && !fixed ? 'Infila i divisori nelle fessure dall\'alto, poi le traverse. Restano estraibili.' : 'Metti in piedi i divisori con la fessura in su, poi cala le traverse: ogni fessura entra in quella opposta.', inside);
    if (fixed) { inner(); walls(); } else { walls(); inner(); }
    if (!M.parts.length) return lonely(p);
    return K.close(M, { size: [W, h, Z], extra: [['Scomparti', cells.length], ['Cassetto', [p.width, p.depth]]] });
  }
  // senza sponde, fondo né divisori non c'è nulla da tagliare: si parte da due scomparti
  const lonely = p => { const M = build({ ...p, grid: '*:*|*:*' }); M.notes.push(['Senza sponde né fondo serve almeno un divisorio']); return M; };
  function islands(M) { const left = new Set(M.parts), out = []; while (left.size) { const a = [left.values().next().value], seen = new Set(a); while (a.length) { const q = a.pop(); left.delete(q); for (const j of M.joints) if (j.a === q || j.b === q) { const o = j.a === q ? j.b : j.a; if (!seen.has(o)) { seen.add(o); a.push(o); } } } out.push(seen); } return out; }
  const redo = p => { p.grid = Griglia.uniform(p.cols, p.rows); };
  return {
    id: 'divisori', page: 'box', ord: 8, name: 'Divisori per cassetti', file: 'divisori', plate: '', view: [.4, .75], plan: true, build,
    icon: '<path d="M3 6h24v18H3zM11 6v18M11 14h16M19 14v10M3 17h8"/>',
    def: { ...K.FINGER, base: 'no', width: 300, depth: 200, height: 50, play: 1, run: 'z', cols: 3, rows: 2, grid: '*:*,*|*:*,*|*:*,*', sFront: true, sBack: true, sLeft: true, sRight: true, bottom: false, divFix: 'loose' },
    fields: [
      { t: 'Cassetto', f: [K.SIZE('width', 'Larghezza interna', 30, 1500, 600), K.SIZE('depth', 'Profondità interna', 30, 1500, 600), K.SIZE('height', 'Altezza dei divisori', 12, 400, 150), { k: 'play', l: 'Gioco nel cassetto', u: 'mm', a: 0, b: 10, s: .1, hint: 'Misura l\'interno del cassetto: il gioco è lo spazio totale lasciato perché entri.' }] },
      { t: 'Scomparti', f: [{ k: 'cols', l: 'Colonne', a: 1, b: 12, on: redo }, { k: 'rows', l: 'File', a: 1, b: 12, on: redo, hint: 'Questi valori rifanno la griglia con scomparti uguali. Per quote e divisioni singole usa la vista "Pianta".' }, { k: 'run', l: 'Divisori passanti', seg: [['z', 'Fronte-retro'], ['x', 'Destra-sinistra']] }] },
      { t: 'Sponde e fondo', f: [{ k: 'sFront', l: 'Sponda anteriore', sw: 1 }, { k: 'sBack', l: 'Sponda posteriore', sw: 1 }, { k: 'sLeft', l: 'Sponda sinistra', sw: 1 }, { k: 'sRight', l: 'Sponda destra', sw: 1 }, { k: 'bottom', l: 'Fondo', sw: 1 }, { k: 'divFix', l: 'Montaggio dei divisori', seg: [['fixed', 'Fissi'], ['loose', 'Estraibili']] }] },
      K.J2]
  };
})());
