// Scatola con il retro curvo: fondo, retro e coperchio sono una sola lastra con due pieghe flessibili; il corpo ci sta incollato sopra.
// Di lato: lastra esterna [0,T], base interna [T,2T], corpo [2T,2T+H], coperchio [2T+H,3T+H].
Modelli.add((() => {
  const G = Geo, K = Scatole, UP = [0, 1, 0], DN = [0, -1, 0], Q = Math.PI / 2;
  // Lastra che gira attorno alla scatola: fondo, piega dietro, retro, seconda piega, coperchio. k: apertura del coperchio, da 0 a 1
  K.CURVES.wrap = ({ T, r, zc, zb, ze, s1, s2, s3, s4 }) => {
    const Rm = r - T / 2, A = Q * Rm, back = zb + T / 2;
    // punto del percorso alla distanza s e sua direzione f, da π (verso il retro) a 0 (verso il fronte)
    const track = (s, c) => {
      if (s <= s1) return { f: Math.PI, z: ze - s, y: T / 2 };
      if (s <= s2) { const a = (s - s1) / Rm; return { f: Math.PI - a, z: zc - Rm * Math.sin(a), y: r - Rm * Math.cos(a) }; }
      if (s <= s3) return { f: Q, z: back, y: r + s - s2 };
      const t = Math.min(s, s4) - s3, f = Q - c * t, flat = Math.abs(c) < 1e-6, over = Math.max(0, s - s4);
      const z = back + (flat ? 0 : (Math.sin(Q) - Math.sin(f)) / c), y = r + s3 - s2 + (flat ? t : (Math.cos(f) - Math.cos(Q)) / c);
      return { f, z: z + over * Math.cos(f), y: y + over * Math.sin(f) };
    };
    const fold = k => { const c = (Q - k * G.rad(105)) / A; return (v, h) => { const { f, z, y } = track(v[0], c); return [v[1], y + h * Math.cos(f), z - h * Math.sin(f)]; }; };
    return { bend: fold(0), fold };
  };

  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), curved = p.front === 'flex'; let W = p.width, Z = p.depth, H = p.height;
    // lungo la piega il legno lavora solo se il raggio è almeno cinque volte lo spessore; fra le due pieghe resta un tratto piano
    let r = Math.max(p.radius, 5 * T); const flatBack = Math.max(4, 1.5 * T); if (H + 3 * T < 2 * r + flatBack) { r = Math.max(5 * T, (H + 3 * T - flatBack) / 2); H = Math.max(H, 2 * r + flatBack - 3 * T); }
    let rf = curved ? Math.max(p.bend, 5 * T) : 0; const lw = Math.min(28, Math.max(14, 4 * T)), need = curved ? 2 * rf + lw + 12 - 2 * T : lw + 6 * T;
    if (W < need) { if (curved) rf = Math.max(5 * T, (W + 2 * T - lw - 12) / 2); W = Math.max(W, curved ? 2 * rf + lw + 12 - 2 * T : need); } Z = Math.max(Z, curved ? rf + 4 * T + 10 : 30);
    if (r !== p.radius || H !== p.height || W !== p.width || Z !== p.depth || curved && rf !== p.bend) M.notes.push(['Raggi e misure adattati allo spessore']);
    const m = Math.max(p.wall, 2), o = Math.max(p.over, m), tall = H + 3 * T, zb = -(r + m + 2 * T + Z + o) / 2, zc = zb + r, zi = zc + m + T, z1 = zi + Z + T, x1 = W / 2 + T, x0 = -x1, xe = x1 + o, ze = z1 + o, y0 = 2 * T, y1 = y0 + H;

    /* ---- Lastra esterna, in sviluppo: u dal bordo anteriore del fondo a quello del coperchio, v = x ---- */
    const Rm = r - T / 2, A = Q * Rm, s1 = ze - zc, s2 = s1 + A, s3 = s2 + tall - 2 * r, s4 = s3 + A, end = s4 + ze - zc;
    const wrap = M.part({ id: 'wrap', name: 'Fondo, retro e coperchio', group: 'wall', frame: { o: [0, 0, 0], u: [0, 0, -1], v: [1, 0, 0], n: DN }, shape: [G.roundRect(0, -xe, end, xe, Math.min(curved ? rf + o : 4, xe - 1, s1 - 1))], ex: [0, 0, -.35], flip: true });
    K.curve(wrap, { kind: 'wrap', T, r, zc, zb, ze, s1, s2, s3, s4 }); wrap.open = {}; for (const [a, b] of [[s1, s2], [s3, s4]]) K.hinge(wrap, a, b, -xe, xe, p.pitch, T, p.flexK); K.tight(M, p.flexK, p.pitch, r - T / 2);
    const top = z => s4 + z - zc;                                      // quota z sul coperchio

    /* ---- Base interna e corpo ---- */
    const insert = M.part({ id: 'insert', name: 'Base interna', group: 'plate', frame: M.flat(1.5 * T), shape: G.inter([G.roundRect(-xe, -ze, xe, -zc + 60, curved ? rf + o : 4)], [G.rect(-xe, -ze, xe, -zc)]), ex: [0, -.15, 0] }); insert.ax = 'y'; insert.at = 1.5 * T; K.glue(M, wrap, insert);
    const rear = D.plate({ id: 'rear', name: 'Parete posteriore', group: 'wall', ax: 'z', at: zi - T / 2, inn: 1, a: [-W / 2, W / 2], b: [T, y1], ex: [0, .3, -.1] }); K.share(M, rear, insert, [1, 0, 0], K.fill(-W / 2, W / 2, K.tabs([[-W / 2, W / 2]], p)));
    const g = .25, prof = G.inter([G.roundRect(zb + T + g, T, zb + 900, y1, r - T - g)], [G.rect(zb, curved ? y0 : T, z1, y1)]), tab = [y0 + H * .35, y0 + H * .65], hz = zi - T / 2, back = Math.min(...prof[0].map(v => v[0]));
    // linguetta della chiusura: spaccata al centro, con due denti che tengono sopra il coperchio
    const lock = (P, c) => { const b = .35, t = y1 + T + .15, e = lw / 2; return { tab: P([[c - e, y1 - .5], [c + e, y1 - .5], [c + e, t], [c + e + b, t + .7], [c + e - 2, t + T + 1], [c - e + 2, t + T + 1], [c - e - b, t + .7], [c - e, t]]), cut: P(G.rect(c - .6, y1 - Math.min(H * .35, 22), c + .6, t + T + 3)) }; };
    const hold = p.lock ? 1 : 0, bench = []; let sides;
    if (curved) {
      const n = Math.ceil(rf * Q / 2.5), R = rf - T / 2, xm = x1 - T / 2, zm = z1 - T / 2, path = [[-xm, -back]];
      for (let i = 0; i <= n; i++) { const a = 2 * Q + Q * i / n; path.push([-xm + R + R * Math.cos(a), -zm + R + R * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = 3 * Q + Q * i / n; path.push([xm - R + R * Math.cos(a), -zm + R + R * Math.sin(a)]); } path.push([xm, -back]);
      const L0 = zi - back + 2, body = K.ribbon(M, { id: 'body', name: 'Fianchi e fronte', path, y0, y1, plates: [{ part: insert, lo: T, hi: y0 }], trim: [0, 0], stretch: p.stretch, pitch: p.pitch, kind: p.flexK, every: p.every, ex: [0, .15, .3], grip: [L0, 0] }); sides = [body];
      const L = Math.max(...body.shape[0].map(v => v[0])), side = s => prof.map(q => q.map(v => [s ? L - (v[0] - back) : v[0] - back, v[1]]));
      body.shape = G.union(G.inter(body.shape, [G.rect(r, 0, L - r, y1 + 1)]), ...[0, 1].map(s => G.inter(G.ccwAll(side(s)), [G.rect(s ? L - r - 1 : 0, 0, s ? L : r + 1, y1)])));
      for (const s of [0, 1]) { const c = hz - back; body.cuts.push(G.rect(s ? L - c - T / 2 - M.c / 2 : c - T / 2 - M.c / 2, tab[0] - M.c / 2, s ? L - c + T / 2 + M.c / 2 : c + T / 2 + M.c / 2, tab[1] + M.c / 2)); }
      rear.tabs.push(D.box(rear, x0, x1, ...tab)); K.glue(M, body, rear, 'slot'); if (hold) { const k = lock(a => a, L / 2); body.tabs.push(k.tab); body.cuts.push(k.cut); }
      bench.push({ part: body, dir: [0, 0, 1], bench: 'body' }, { part: rear, dir: DN, bench: 'body' });
    } else {
      const [left, right] = [['left', 'Fianco sinistro', x0 + T / 2, 1], ['right', 'Fianco destro', x1 - T / 2, -1]].map(([id, name, at, inn]) => D.plate({ id, name, group: 'wall', ax: 'x', at, inn, pts: prof[0], ex: [-.3 * inn, .15, 0] }));
      const front = D.plate({ id: 'front', name: 'Fronte', group: 'wall', ax: 'z', at: z1 - T / 2, inn: -1, a: [x0, x1], b: [T, y1], ex: [0, .15, .3] }); sides = [left, right, front];
      for (const s of [left, right]) { D.join(front, s, 'y', [[T, y0, 1], ...K.fingers(y0, y1, p)]); rear.tabs.push(D.box(rear, s === left ? x0 : W / 2 - .5, s === left ? -W / 2 + .5 : x1, ...tab)); s.cuts.push(D.box(s, hz - T / 2 - M.c / 2, hz + T / 2 + M.c / 2, tab[0] - M.c / 2, tab[1] + M.c / 2)); K.glue(M, s, rear, 'slot'); D.join(s, insert, 'z', K.fill(zb, z1, K.tabs([[zi, z1 - T]], p))); }
      D.join(front, insert, 'x', K.fill(x0, x1, K.tabs([[-W / 2, W / 2]], p))); if (hold) { const k = lock(a => D.poly(front, a), 0); front.tabs.push(k.tab); front.cuts.push(k.cut); }
      bench.push({ part: left, dir: [1, 0, 0], bench: 'body' }, { part: rear, dir: [-1, 0, 0], bench: 'body' }, { part: front, dir: [-1, 0, 0], bench: 'body' }, { part: right, dir: [-1, 0, 0], bench: 'body' });
    }
    if (hold) wrap.cuts.push(G.rect(top(z1 - T) - .2, -lw / 2 - .15, top(z1) + .2, lw / 2 + .15));

    /* ---- Divisori: una griglia piantata nella base ---- */
    const many = p.cols > 1 || p.rows > 1, cw = K.cells(M, p.cols, p.colW, W), rd = K.cells(M, p.rows, p.rowD, Z), e = .2, hd = y0 + H * p.divH / 100;
    const div = many ? D.dividers({ x0: -W / 2 + e, x1: W / 2 - e, z0: zi + e, z1: z1 - T - e, y0: T, xi: -W / 2, xe: W / 2, zi, ze: z1 - T }, { bottom: insert }, cw, cw.map(() => rd), { top: () => hd, fixed: true, base: true, wall: {} }) : [];
    if (curved) { const inner = [G.roundRect(-W / 2 + e, -(z1 - T - e), W / 2 - e, 900, rf - T)]; for (const q of div) { const f = q.frame, iv = G.intervals(inner, q.ax === 'x' ? [q.at + (q.at > 0 ? T / 2 : -T / 2), 0] : [0, -q.at - T / 2], q.ax === 'x' ? [0, 1] : [1, 0])[0]; if (q.ax === 'x') q.trims.push(D.box(q, -iv[0], 9e3, -9, 9e3)); else q.trims.push(D.box(q, -9e3, iv[0], -9, 9e3), D.box(q, iv[1], 9e3, -9, 9e3)); } }

    /* ---- Coperchio: traforo o scritta ---- */
    const text = (p.text || '').trim(), z = [s4 + m + 2, x0 + 8, top(z1 - T) - 8, x1 - 8];
    if (text) { const w = Testo.write(text), h = z[2] - z[0], k = Math.min(h * .4, 24, (z[3] - z[1]) * .8 / Math.max(.3, w.w)), c = (z[0] + z[2]) / 2; wrap.flip = false; wrap.noNum = true; wrap.marks.push(...w.lines.map(l => l.map(v => [c - (v[1] - .5) * k, (v[0] - w.w / 2) * k]))); }
    else if (p.pattern !== 'none' && !K.pierce(M, wrap, z, p.pattern, p.motif)) M.notes.push(['Poco spazio: in alcune lastre il traforo è stato tralasciato']);

    M.step(many ? 'Base interna e divisori' : 'Base interna', many ? 'Appoggia la base interna sul tavolo e infila i divisori, poi le traverse, con un po\' di colla.' : 'Appoggia la base interna sul tavolo, con il numero verso l\'alto.', [{ part: insert, dir: UP }, ...div.map(part => ({ part, dir: DN }))]);
    M.step('Corpo', curved ? 'Piega piano la fascia attorno agli angoli e aggancia ai due capi la parete posteriore.' : 'Unisci fronte e fianchi a parte, con la parete posteriore fra i due fianchi.', bench);
    M.step('Corpo sulla base', 'Cala il corpo sulla base: ogni linguetta entra nella sua fessura. Incolla e lascia asciugare.', [{ part: rear, dir: DN, bring: 'body' }]);
    M.step('Lastra esterna', 'Incolla la base interna sulla lastra esterna, a filo sul davanti e sui lati. Solo a colla asciutta piega il retro e il coperchio.', [{ part: wrap, dir: UP }]);
    return K.close(M, { size: [2 * xe, tall + (hold ? T + 1.2 : 0), ze - zb], extra: [['Interno', [W, Z, H]], ['Volume', W * Z * H / 1e6, 'litri'], ['Raggio delle pieghe', [r]], ...(many ? [['Scomparti', p.cols * p.rows]] : [])] });
  }
  const pre = (width, depth, height, o = {}) => ({ width, depth, height, radius: 20, bend: 20, cols: 1, rows: 1, colW: '', rowD: '', front: 'flex', ...o });
  const PRE = { small: pre(100, 80, 42), tea: pre(220, 160, 80, { cols: 4, rows: 2 }), jewel: pre(260, 110, 50, { cols: 3 }), cash: pre(240, 160, 100, { cols: 2, colW: '170 *' }), glasses: pre(310, 240, 100, { cols: 2, colW: '* 100', radius: 30 }) }, NAMES = { small: 'Piccoli oggetti', tea: 'Bustine di tè', jewel: 'Portagioie', cash: 'Portasoldi', glasses: 'Bottiglia e bicchieri' };
  return {
    id: 'avvolta', page: 'box', ord: 9, name: 'Retro curvo', file: 'retro_curvo', plate: 'GRAZIE', view: [.75, .4], build,
    icon: '<path d="M27 24H9c-7 0-7-18 0-18h18M10 21h15V9H10zM10 9v12M27 6v3"/>',
    def: { ...K.FINGER, base: 'no', width: 130, depth: 110, height: 52, radius: 20, front: 'flex', bend: 20, pitch: 2, flexK: 'lines', stretch: 0, every: 45, over: 3, lock: true, cols: 1, rows: 1, colW: '', rowD: '', divH: 90, pattern: 'none', motif: 14, text: '' },
    fields: [
      { t: 'Modelli pronti', f: [{ k: 'ready', l: 'Parti da', preset: PRE, names: NAMES, menu: 1 }] },
      { t: 'Dimensioni interne', f: [K.SIZE('width', 'Larghezza', 40, 800, 400), K.SIZE('depth', 'Profondità', 30, 800, 400), K.SIZE('height', 'Altezza', 15, 400, 200)] },
      { t: 'Pieghe', f: [{ k: 'radius', l: 'Raggio dietro', u: 'mm', a: 10, b: 150, sb: 60, hint: 'Almeno cinque volte lo spessore. Il coperchio si apre piegando il legno: prova prima la piega su uno scarto dello stesso materiale.' }, { k: 'front', l: 'Angoli davanti', seg: [['flex', 'Curvi'], ['finger', 'A dita']] }, { k: 'bend', l: 'Raggio davanti', u: 'mm', a: 10, b: 150, sb: 60, when: p => p.front === 'flex' }, Flessibile.FIELD, { k: 'pitch', l: 'Distanza fra i tagli', u: 'mm', a: 1, b: 5, s: .1, hint: 'Più i tagli sono vicini, più la parete si piega. Prova prima su uno scarto.' }, { k: 'stretch', l: 'Allungamento delle curve', u: '%', a: -10, b: 10, s: .5, when: p => p.front === 'flex' }] },
      { t: 'Chiusura', f: [{ k: 'lock', l: 'Linguetta a scatto', sw: 1, hint: 'Entra in una fessura del coperchio e lo tiene chiuso.' }, { k: 'over', l: 'Bordo sporgente', u: 'mm', a: 2, b: 20, s: .5 }] },
      { t: 'Divisori', f: [{ k: 'cols', l: 'Colonne', a: 1, b: 10 }, { k: 'rows', l: 'File', a: 1, b: 10 }, { k: 'colW', l: 'Larghezze delle colonne', text: 1, ph: '40 60 *', when: p => p.cols > 1 }, { k: 'rowD', l: 'Profondità delle file', text: 1, ph: '40 60 *', when: p => p.rows > 1 }, { k: 'divH', l: 'Altezza dei divisori', u: '%', a: 30, b: 98, when: p => p.cols > 1 || p.rows > 1 }] },
      K.J2,
      { t: 'Decorazioni', f: [{ k: 'pattern', l: 'Traforo', opts: K.PATTERNS }, { k: 'motif', l: 'Misura del motivo', u: 'mm', a: 5, b: 60, when: p => p.pattern !== 'none' && p.pattern !== 'window' }, { k: 'text', l: 'Scritta incisa', text: 1 }] }]
  };
})());
