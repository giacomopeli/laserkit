// Base Gridfinity: griglia da 42 mm per contenitori componibili, fatta di lastre piane incollate.
// Misure dello standard aperto pubblicato su gridfinity.xyz (sistema ideato da Zack Freedman); costruzione a strati nostra.
// Il laser taglia dritto: ogni strato ha aperture verticali, larghe quanto il piede del contenitore alla quota più alta dello strato, più il gioco.
const Gridfinity = (() => {
  const G = Geo, K = Scatole, UP = [0, 1, 0], DN = [0, -1, 0], P = 42, HALF = 21, IN = 13;   // passo, mezza cella, distanza dei magneti dal centro della cella
  // Piede del contenitore: a quota z dal suo punto più basso rientra di tanto rispetto al corpo (passo meno 0,5 mm)
  const FOOT = { play: .25, r: 3.75, top: 4.75, side: 2.6 }, inset = z => z < .8 ? 2.95 - Math.max(0, z) : z < 2.6 ? 2.15 : z < 4.75 ? 4.75 - z : 0;
  // Mezza parete fra due celle che lascia passare il piede fino alla quota z con gioco g per lato
  const half = (z, g) => FOOT.play + inset(z) - g;

  /* ---- Griglia: celle lungo un lato, margini, piastre ---- */
  function side(p, drawer, n, size, align) {
    let len, cells, m = [p.border, p.border];
    if (drawer) { len = size - p.play; cells = Math.max(1, Math.floor((len + 1e-6) / P)); if (p.half && len - cells * P >= HALF - 1e-6) cells += .5; const free = Math.max(0, len - cells * P); m = align === 'mid' ? [free / 2, free / 2] : align === 'lo' ? [0, free] : [free, 0]; }
    else { cells = Math.max(1, Math.round(n * 2) / 2); len = cells * P + 2 * p.border; }
    const w = cells * P + m[0] + m[1], c = []; let at = -w / 2 + m[0]; for (let k = cells; k > .1; k -= 1) { const s = k >= 1 ? P : HALF; c.push([at, at + s, s === P]); at += s; }
    return { w, m, cells, c, n: c.length };
  }
  // Indici di taglio: il minor numero di parti il più possibile uguali, tutte non più lunghe di room (o di most celle)
  function split(S, room, most, reach) {
    for (let k = 1; k <= S.n; k++) {
      const cut = Array.from({ length: k + 1 }, (_, i) => Math.round(S.n * i / k)), fit = i => { const a = i ? S.c[cut[i]][0] : -S.w / 2, b = i < k - 1 ? S.c[cut[i + 1]][0] : S.w / 2; return b - a + (i < k - 1 ? reach : 0) <= room && cut[i + 1] - cut[i] <= most; };
      if (Array.from({ length: k }, (_, i) => i).every(fit)) return cut;
    }
    return Array.from({ length: S.n + 1 }, (_, i) => i);
  }
  const shift = cut => cut.length < 3 ? cut : [...new Set([0, ...cut.slice(1).map((b, i) => Math.floor((cut[i] + b) / 2)), cut[cut.length - 1]])];
  // Spazio per una piastra sul piano di lavoro, tolti margini, raggio e arrotondamenti della disposizione
  function bed(p) { const A = Fogli.area(p), less = 2 * p.spacing + (p.kerfOn ? p.kerf : 0) + 3.4 * Math.max(1, Math.max(A.W, A.H) / 340); return [A.W - less, A.H - less]; }
  function tiling(p, X, Y, reach) {
    if (p.split === 'no') return [[0, X.n], [0, Y.n]]; if (p.split === 'hand') return [split(X, 1e9, p.tileX, 0), split(Y, 1e9, p.tileY, 0)];
    const [w, h] = bed(p), a = [split(X, w, 1e9, reach), split(Y, h, 1e9, reach)], b = [split(X, h, 1e9, reach), split(Y, w, 1e9, reach)], n = l => (l[0].length - 1) * (l[1].length - 1); return n(b) < n(a) ? b : a;
  }
  // Celle scritte come sulla scacchiera, colonna e fila: "B2 C1-D3"
  function cells(text, nx, ny) {
    const o = new Set(), col = s => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1; let bad = 0;
    for (const w of String(text || '').toUpperCase().split(/[\s,;]+/).filter(Boolean)) {
      const m = w.match(/^([A-Z]{1,2})(\d{1,2})(?:-([A-Z]{1,2})(\d{1,2}))?$/); if (!m) { bad++; continue; }
      const a = [col(m[1]), m[2] - 1], b = m[3] ? [col(m[3]), m[4] - 1] : a, lo = [0, 1].map(i => Math.min(a[i], b[i])), hi = [0, 1].map(i => Math.max(a[i], b[i])); if (lo[1] < 0 || hi[0] >= nx || hi[1] >= ny) bad++;
      for (let i = lo[0]; i <= Math.min(hi[0], nx - 1); i++) for (let j = Math.max(0, lo[1]); j <= Math.min(hi[1], ny - 1); j++) o.add(i + ',' + j);
    }
    return { o, bad };
  }

  /* ---- Giunto fra due piastre, negli strati pieni: sporge lungo +x dall'origine ---- */
  const KEY = { puzzle: 9.5, dove: 8, flat: 0 }, shapes = {};
  const key = k => shapes[k] ||= k === 'puzzle' ? G.union([G.rect(-1, -3, 5, 3)], [G.circle([5, 0], 4.5)]) : G.union(G.soften([[[-3, -2.5], [8, -6], [8, 6], [-3, 2.5]]], .6).flatMap(r => G.inter([r], [G.rect(-1, -9, 9, 9)])));
  const put = (s, o, up) => s.map(r => up ? r.map(v => [o[0] - v[1], o[1] + v[0]]) : r.map(v => [o[0] + v[0], o[1] + v[1]]));

  /* ---- Quanti strati ha la griglia e dove appoggia il piede ---- */
  // floor: il piede tocca il piano sotto la griglia; edge: gli smussi a 45° del piede poggiano sul bordo superiore delle aperture
  function profile(p, T) {
    const g = p.footGap, deep = FOOT.side + g, n = p.gridN === 'auto' ? (T >= 1.8 ? 1 : 2) : +p.gridN, H = n * T, can = { floor: half(H, g) >= .75, edge: H >= deep - 1e-9 };
    let rest = p.rest; if (rest === 'auto') rest = half(H, g) >= p.wall - 1e-6 || !can.edge ? 'floor' : 'edge';
    const moved = !can[rest]; if (moved) rest = rest === 'floor' ? 'edge' : 'floor';
    const lift = rest === 'edge' ? H - deep : 0, rows = Array.from({ length: n }, (_, k) => half(Math.max(0, (k + 1) * T - lift), rest === 'edge' && k === n - 1 ? 0 : g));   // in cima, sui bordi, il contatto è voluto
    // riprova quota per quota: distanza orizzontale fra piede e parete
    let least = 1e9; for (let z = lift; z <= H + 1e-9; z += .05) { const k = Math.min(n - 1, Math.max(0, Math.ceil(z / T - 1e-9) - 1)); least = Math.min(least, FOOT.play + inset(z - lift) - rows[k]); }
    return { n, H, rest, moved, lift, rows, least, depth: H - lift };
  }

  function build(p) {
    const M = new Kit.Model(p), T = M.T, drawer = p.by === 'drawer', X = side(p, drawer, p.cols, p.width, p.alignX), Y = side(p, drawer, p.rows, p.depth, p.alignY), F = profile(p, T), alerts = M.alerts = [];
    M.stack = true;

    /* ---- Celle escluse ---- */
    const { o: off, bad } = cells(p.off, X.n, Y.n); if (bad) alerts.push(['warn', 'Celle non riconosciute', 'Scrivi colonna e fila come sulla scacchiera, per esempio B2 oppure B2-D3, entro {0}{1}', name(X.n - 1), Y.n]);
    if (off.size === X.n * Y.n) { off.clear(); M.notes.push(['Tutte le celle erano escluse: ripristinate']); }
    const gone = p.offK === 'cut' ? off : new Set(), open = [], full = [];
    X.c.forEach((a, i) => Y.c.forEach((b, j) => { if (off.has(i + ',' + j)) return; open.push([i, j]); if (a[2] && b[2]) full.push([i, j]); }));

    /* ---- Strati, dal basso ---- */
    const magN = p.magOn ? p.magN === 'auto' ? Math.max(1, Math.ceil(p.magH / T - .02)) : +p.magN : 0, seatN = p.scrOn ? Math.max(0, Math.ceil((p.headH - F.lift) / T - .02)) : 0, mid = Math.max(magN, seatN), bottom = p.bottom || p.scrOn;
    if (p.scrOn && !p.bottom) M.notes.push(['Le viti stringono sul fondo pieno: aggiunto']);
    const layers = [...(bottom ? [{ kind: 'floor' }] : []), ...Array.from({ length: mid }, (_, k) => ({ kind: 'seat', mag: k >= mid - magN, last: k === mid - 1 })), ...F.rows.map((e, k) => ({ kind: 'grid', e, k }))], solid = layers.length - F.n;
    const seam = solid ? p.seam : 'flat', [cx, cy] = tiling(p, X, Y, KEY[seam]), many = cx.length > 2 || cy.length > 2, stag = p.stagger && many && layers.length > 1;

    /* ---- Contorno esterno: il raggio lascia materiale attorno alle aperture d'angolo ---- */
    const eTop = F.rows[F.n - 1], ro = FOOT.r - FOOT.play + eTop, corner = [0, 1].flatMap(a => [0, 1].map(b => { const ex = X.m[a] + eTop + (3.75 + .25 - eTop), ey = Y.m[b] + eTop + (4 - eTop); return [ex, ey]; })), hole = 4 - eTop;
    const okR = R => corner.every(([ex, ey]) => { const d = Math.max(0, R - ex) || Math.max(0, R - ey) ? Math.hypot(Math.max(0, R - ex), Math.max(0, R - ey)) : 0; return !d || R - d - hole >= Math.min(p.wall, eTop) - 1e-6; });
    let R = Math.min(p.corner, X.w / 2, Y.w / 2); const R0 = R; while (R > 0 && !okR(R)) R = Math.max(0, R - .25); if (R < p.corner - .01) M.notes.push(['Raggio degli angoli ridotto a {0} mm per non tagliare le celle', Math.round(R * 100) / 100]);
    const O = [G.roundRect(-X.w / 2, -Y.w / 2, X.w / 2, Y.w / 2, R)];
    const holesOut = [...gone].map(k => { const [i, j] = k.split(',').map(Number); return G.rect(i ? X.c[i][0] : -X.w, j ? Y.c[j][0] : -Y.w, i < X.n - 1 ? X.c[i][1] : X.w, j < Y.n - 1 ? Y.c[j][1] : Y.w); });
    const body = holesOut.length ? G.soften(G.diff(O, G.merge(holesOut)), 1) : O;

    /* ---- Fori ---- */
    const ctr = ([i, j]) => [(X.c[i][0] + X.c[i][1]) / 2, (Y.c[j][0] + Y.c[j][1]) / 2], window_ = e => open.map(([i, j]) => G.roundRect(X.c[i][0] + e, Y.c[j][0] + e, X.c[i][1] - e, Y.c[j][1] - e, 4 - e));
    const mags = p.magOn ? full.flatMap(q => { const c = ctr(q); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(s => [c[0] + s[0] * IN, c[1] + s[1] * IN]); }) : [];
    // celle intere agli angoli di ogni piastra; se l'angolo è occupato da una mezza cella vale la vicina
    const near = (S, cut) => new Set(cut.slice(1).flatMap((b, k) => { const l = []; for (let i = cut[k]; i < b; i++) if (S.c[i][2]) l.push(i); return l.length ? [l[0], l[l.length - 1]] : []; })), nx = near(X, cx), ny = near(Y, cy);
    const screws = p.scrOn ? full.filter(([i, j]) => p.scrAt === 'all' || nx.has(i) && ny.has(j)).map(ctr) : [];
    if (p.scrOn && !screws.length) alerts.push(['warn', 'Nessuna vite', 'Le celle agli angoli delle piastre sono escluse: scegli le viti in ogni cella']);
    const drill = L => L.kind === 'grid' ? window_(L.e) : L.kind === 'floor' ? screws.map(c => G.circle(c, p.scrD / 2 + .1)) : [...(L.mag ? mags.map(c => G.circle(c, (p.magD + p.magPlay) / 2)) : []), ...screws.map(c => G.circle(c, p.headD / 2 + .15))];

    /* ---- Piastre ---- */
    const has = (i, j) => i >= 0 && j >= 0 && i < X.n && j < Y.n && !gone.has(i + ',' + j), tiers = [], sheets = layers.map(L => { const h = drill(L); return h.length ? G.diff(body, G.merge(h)) : body; });
    const tab = key(seam === 'flat' ? 'puzzle' : seam), slot = G.offset(tab, M.c / 2);
    layers.forEach((L, n) => {
      const sx = stag && n % 2 ? shift(cx) : cx, sy = stag && n % 2 ? shift(cy) : cy, list = [], xs = i => i ? i < X.n ? X.c[i][0] : X.w : -X.w, ys = j => j ? j < Y.n ? Y.c[j][0] : Y.w : -Y.w;
      for (let b = 0; b + 1 < sy.length; b++) for (let a = 0; a + 1 < sx.length; a++) {
        let s = many ? G.inter(sheets[n], [G.rect(xs(sx[a]), ys(sy[b]), xs(sx[a + 1]), ys(sy[b + 1]))]) : sheets[n]; if (gone.size && many) s = G.offset(G.offset(s, -.1, 'miter'), .1, 'miter'); if (!s.length) continue;   // via i lembi larghi zero lungo le giunte
        if (L.kind !== 'grid' && seam !== 'flat') {
          const add = [], cut = [], line = (c, lo, hi, up, list, tool) => { for (let j = lo; j < hi; j++) { const S = up ? X : Y, D = up ? Y : X; if (!S.c[j][2] || !(up ? has(j, c - 1) && has(j, c) : has(c - 1, j) && has(c, j))) continue; const m = (S.c[j][0] + S.c[j][1]) / 2, e = D.c[c][0]; list.push(...put(tool, up ? [m, e] : [e, m], up)); } };
          if (a + 2 < sx.length) line(sx[a + 1], sy[b], sy[b + 1], 0, add, tab); if (b + 2 < sy.length) line(sy[b + 1], sx[a], sx[a + 1], 1, add, tab);
          if (a) line(sx[a], sy[b], sy[b + 1], 0, cut, slot); if (b) line(sy[b], sx[a], sx[a + 1], 1, cut, slot);
          if (add.length) s = G.union(s, add); if (cut.length) s = G.diff(s, G.merge(cut));
        }
        for (const shape of (gone.size ? Fette.bodies(s) : [s]).filter(s => G.areaOf(s) > 40)) list.push({ a, b, id: b * 100 + a, shape, box: G.bbox(shape) });
      }
      tiers.push(list);
    });
    // Numeri: sulla faccia di sopra se lo strato seguente li copre, altrimenti sul rovescio, contro lo strato di sotto
    const NAMES = { floor: 'Fondo', seat: 'Strato delle sedi', grid: 'Griglia' }, spread = { x: cx.length - 2, y: cy.length - 2 };
    tiers.forEach((list, n) => {
      const L = layers[n], up = n + 1 < layers.length ? G.offset(sheets[n + 1], -.4) : [], count = layers.filter(q => q.kind === L.kind).length, nth = layers.slice(0, n + 1).filter(q => q.kind === L.kind).length, multi = list.length > 1;
      list.forEach((t, i) => {
        const cover = up.length ? G.tidy(G.inter(t.shape, up)) : [], room = cover.length && G.offset(cover, -2.1).length > 0;
        t.part = M.part({ id: 'layer' + n + '_' + i, name: NAMES[L.kind] + (count > 1 ? ' {0}' : '') + (multi ? ', piastra {1}' : ''), args: [nth, i + 1], group: 'layer', frame: M.flat((n + .5) * T), shape: t.shape, flip: !room, hide: room ? cover : null, tint: L.kind === 'grid' ? 1 : L.kind === 'seat' ? .86 : .72, ex: [(t.a - spread.x / 2) * .05, n * .16, -(t.b - spread.y / 2) * .05], k: n });
      });
    });

    /* ---- Collegamenti ---- */
    const hit = (a, b, m = .01) => a.box[0] < b.box[2] + m && b.box[0] < a.box[2] + m && a.box[1] < b.box[3] + m && b.box[1] < a.box[3] + m;
    tiers.forEach((list, n) => {
      if (n) for (const b of list) for (const a of tiers[n - 1]) if ((stag || a.id === b.id) && hit(a, b)) { const area = G.areaOf(G.inter(a.shape, b.shape)); if (area > 1) M.joints.push({ type: 'glue', a: a.part, b: b.part, area }); }
      if (many && (n === 0 || stag)) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (hit(list[i], list[j])) { const w = G.areaOf(G.inter(G.offset(list[i].shape, .1, 'miter'), list[j].shape)) / .1; if (w > 1) M.joints.push({ type: 'glue', kind: 'seam', a: list[i].part, b: list[j].part, area: w * T }); }
    });

    /* ---- Montaggio ---- */
    const TEXT = { seat: 'Incolla lo strato delle sedi allineando i bordi esterni.', grid: 'Stendi poca colla, lontano dalle aperture, e incolla la griglia allineando i bordi esterni. Tieni tutto sotto un peso finché asciuga, così la base resta piana.' };
    const apart = many && !stag && layers.length > 1;
    tiers.forEach((list, n) => {
      const L = layers[n]; M.step(NAMES[L.kind], !n ? list[0].part.flip ? 'Appoggia lo strato su un piano, con il numero verso il basso.' : 'Appoggia lo strato su un piano, con il numero verso l\'alto.' : TEXT[L.kind], list.map(t => ({ part: t.part, dir: n ? DN : UP, ...(apart ? { bench: 'tile' + t.id } : {}) })));
      if (L.last && p.magOn) M.steps[M.steps.length - 1].text = n ? 'Incolla lo strato delle sedi allineando i bordi esterni, poi incolla i magneti nei fori, a filo del piano e tutti con lo stesso polo verso l\'alto.' : 'Appoggia lo strato su un piano e incolla i magneti nei fori, a filo del piano e tutti con lo stesso polo verso l\'alto.';
    });
    if (apart) {
      const ids = [...new Set(tiers.flat().map(t => t.id))].sort((a, b) => a - b), lead = id => ({ part: tiers.flat().find(t => t.id === id).part, dir: DN, bring: 'tile' + id });
      M.step('Prima piastra', 'Metti al suo posto la piastra nell\'angolo anteriore sinistro.', [lead(ids[0])]);
      if (ids.length > 1) M.step('Unisci le piastre', seam === 'flat' || !solid ? 'Accosta le altre piastre, da sinistra a destra e dal fronte al retro.' : 'Cala dall\'alto le altre piastre, da sinistra a destra e dal fronte al retro: ogni sede scende sulla linguetta della piastra vicina.', ids.slice(1).map(lead));
    }

    /* ---- Avvisi ---- */
    const r2 = v => Math.round(v * 100) / 100, wall2 = 2 * eTop;
    if (F.moved) alerts.push(['warn', 'Appoggio cambiato', F.rest === 'edge' ? 'Con {0} mm di griglia il piede non può toccare il piano: fra le celle non resterebbe materiale. Appoggia sui bordi' : 'Con {0} mm di griglia il piede tocca prima il piano: per appoggiare sui bordi servono almeno {1} mm', r2(F.H), r2(FOOT.side + p.footGap)]);
    alerts.push(['ok', 'Il piede entra e appoggia', F.rest === 'floor' ? 'Tocca il piano sotto la griglia, con almeno {0} mm di gioco per lato e {1} mm di guida' : 'Gli smussi poggiano sui bordi della griglia, con {0} mm di gioco sul tratto dritto e {1} mm di guida; sotto restano {2} mm', r2(F.least < .01 ? p.footGap : F.least), r2(F.depth), r2(F.lift)]);
    const e0 = Math.min(...F.rows), rim = Math.min(2 * e0, e0 + (many ? 0 : Math.min(...X.m, ...Y.m))); if (rim < p.wall - .01) alerts.push(['warn', 'Pareti sottili', 'Nel punto più stretto della griglia restano {0} mm, meno dei {1} mm richiesti: aumenta il bordo, riduci gli strati o appoggia sui bordi', r2(rim), r2(p.wall)]);
    if (F.depth < 1.6) alerts.push(['warn', 'Guida bassa', 'La griglia trattiene il piede solo per {0} mm: aggiungi uno strato', r2(F.depth)]);
    if (F.lift > 4) alerts.push(['note', 'Griglia più alta del necessario', 'Il piede entra per {0} mm su {1}: basta una griglia più sottile', r2(F.depth), r2(F.H)]);
    if (p.magOn) {
      const deep = magN * T, over = p.magH - deep - F.lift, gap = Math.max(0, F.lift);
      if (over > .01) alerts.push(['err', 'I magneti sporgono', 'Sono alti {0} mm e la sede è profonda {1} mm: sollevano il contenitore. Aggiungi uno strato', r2(p.magH), r2(deep)]);
      else if (gap > .6) alerts.push(['warn', 'Magneti lontani dal contenitore', 'Il piede resta {0} mm sopra i magneti: la presa è debole. Usa un materiale più sottile', r2(gap)]);
      else if (deep - p.magH > .3) alerts.push(['note', 'Sede più profonda del magnete', 'Avanzano {0} mm: incolla i magneti a filo del piano, non sul fondo del foro', r2(deep - p.magH)]);
      else alerts.push(['ok', 'Sedi dei magneti', '{0} magneti da {1} × {2} mm', mags.length, r2(p.magD), r2(p.magH)]);
      if (!bottom && !p.scrOn && mid === magN) alerts.push(['note', 'Magneti senza fondo', 'I fori sono passanti: i magneti sono tenuti solo dalla colla']);
      if (X.c.concat(Y.c).some(c => !c[2])) alerts.push(['note', 'Mezze celle senza magneti', 'I quattro fori non ci starebbero']);
    }
    if (p.scrOn && p.headD <= p.scrD + .4) alerts.push(['err', 'Testa della vite troppo piccola', 'Passerebbe dal foro: la testa deve essere più larga della vite']);
    if (many && !solid) alerts.push(['warn', 'Piastre solo accostate', 'Senza strati pieni non c\'è posto per il giunto: aggiungi il fondo oppure incolla la base su un piano']);
    if (gone.size && islands(M) > 1) alerts.push(['warn', 'Base divisa in più parti', 'Le celle tolte separano la base: le parti non si toccano']);
    if (many && p.split === 'auto') alerts.push(['note', 'Base divisa in piastre', '{0} × {1} piastre, perché ognuna entri nell\'area di taglio', cx.length - 1, cy.length - 1]);

    M.section = { T, solid, layers: layers.map(L => L.kind === 'grid' ? L.e : 0), lift: F.lift };
    M.grid = { X, Y, cx, cy, layers, lift: F.lift, rest: F.rest, open, full, mags, screws, tiles: tiers.map(l => l.map(t => ({ a: t.a, b: t.b, part: t.part }))), stag, solid, R };
    const r1 = v => Math.round(v * 10) / 10, dot = v => String(v).replace('.5', '½').replace(/^0½/, '½');
    M.needs = [['Magnete Ø {0} × {1} mm', [p.magD, p.magH], mags.length], ['Vite di fissaggio Ø {0} mm', [p.scrD], screws.length]];
    return K.close(M, { size: [X.w, layers.length * T, Y.w], extra: [['Celle', dot(X.cells) + ' × ' + dot(Y.cells)], ['Strati della griglia', F.n], ['Apertura delle celle', [P - wall2]], ['Parete fra le celle', [wall2]], ...(drawer ? [['Margini sinistra e destra', X.m.map(r1)], ['Margini fronte e retro', Y.m.map(r1)]] : []), ...(many ? [['Piastre', tiers[0].length]] : []), ...(mags.length ? [['Magneti', mags.length]] : []), ...(screws.length ? [['Viti di fissaggio', screws.length]] : [])] });
  }
  function islands(M) { const left = new Set(M.parts); let n = 0; while (left.size) { n++; const a = [left.values().next().value]; while (a.length) { const q = a.pop(); if (!left.delete(q)) continue; for (const j of M.joints) if (j.a === q) a.push(j.b); else if (j.b === q) a.push(j.a); } } return n; }
  function name(i) { return i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + i % 26); }

  // Sezione attraverso la parete fra due celle: strati, piede dei contenitori
  function drawing(S, t) {
    const n = S.layers.length, T = S.T, z0 = S.solid * T, w = 11, top = Math.max(n * T, z0 + S.lift + 4.75) + 1.6, f = v => v.toFixed(2), box = (a, b, k, c) => `<rect x="${f(a)}" y="${f(top - (k + 1) * T)}" width="${f(b - a)}" height="${f(T)}" class="${c}"/>`;
    const foot = s => 'M' + [[w, 0], [3.2, 0], [2.4, .8], [2.4, 2.6], [.25, 4.75], [.25, 9], [w, 9]].map(([x, z]) => f(s * x) + ' ' + f(Math.max(0, top - z0 - S.lift - z))).join('L');
    return `<svg viewBox="${-w} 0 ${2 * w} ${f(top)}" role="img" aria-label="${t('Sezione fra due celle')}"><g>${S.layers.map((e, k) => e ? box(-e, e, k, 'g') : box(-w, w, k, 's')).join('')}</g><path d="${foot(1)}${foot(-1)}"/></svg><p class="hint"><i class="g"></i>${t('Strati di legno')} <i class="b"></i>${t('Piede dei contenitori')}</p>`;
  }

  const units = p => p.by === 'units', drawer = p => p.by === 'drawer', LAY = [['auto', 'Auto'], ['1', '1'], ['2', '2'], ['3', '3']];
  const ready = {
    plain: { by: 'units', cols: 4, rows: 3, border: 0, bottom: false, magOn: false, scrOn: false, off: '' }, magnets: { by: 'units', cols: 4, rows: 3, border: 0, bottom: true, magOn: true, scrOn: false, off: '' },
    screws: { by: 'units', cols: 4, rows: 3, border: 0, bottom: true, magOn: false, scrOn: true, off: '' }, drawer: { by: 'drawer', width: 380, depth: 290, play: 1, bottom: true, magOn: false, scrOn: false, off: '' }
  };
  Modelli.add({
    section: drawing,                            // disegno della sezione nel pannello dei risultati
    id: 'gridfinity', page: 'box', ord: 16, name: 'Base Gridfinity', file: 'base_gridfinity', plate: '', view: [.42, .85], build,
    icon: '<path d="M3 5h24v20H3zM5.500 7.500h5.500v6.500H5.500zM12.500 7.500h5v6.500h-5zM19 7.500h5.500v6.500H19zM5.500 16h5.500v6.500H5.500zM12.500 16h5v6.500h-5zM19 16h5.500v6.500H19z"/>',
    def: { base: 'no', by: 'units', cols: 4, rows: 3, border: 0, width: 380, depth: 290, play: 1, half: false, alignX: 'mid', alignY: 'mid', gridN: 'auto', rest: 'auto', footGap: .25, bottom: true, corner: 4, magOn: false, magD: 6, magH: 2, magPlay: .1, magN: 'auto', scrOn: false, scrD: 3, headD: 6, headH: 2, scrAt: 'corner', off: '', offK: 'full', split: 'auto', tileX: 4, tileY: 4, seam: 'puzzle', stagger: false },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'ready', l: 'Modelli pronti', menu: 1, preset: ready, names: { plain: 'Griglia semplice', magnets: 'Con magneti', screws: 'Da avvitare', drawer: 'Fondo di un cassetto' } }, { k: 'by', l: 'Misura', seg: [['units', 'In celle'], ['drawer', 'Dal cassetto']] },
        { k: 'cols', l: 'Celle in larghezza', a: 1, b: 24, sb: 12, s: .5, when: units }, { k: 'rows', l: 'Celle in profondità', a: 1, b: 24, sb: 12, s: .5, when: units, hint: 'Passo di 42 mm. Un mezzo valore aggiunge a destra o sul retro una mezza cella da 21 mm, per i contenitori a mezzo passo.' }, { k: 'border', l: 'Bordo in più attorno', u: 'mm', a: 0, b: 60, s: .5, when: units },
        { ...K.SIZE('width', 'Larghezza interna', 55, 1000, 600), when: drawer }, { ...K.SIZE('depth', 'Profondità interna', 55, 1000, 600), when: drawer }, { k: 'play', l: 'Gioco nel cassetto', u: 'mm', a: 0, b: 10, s: .1, when: drawer, hint: 'Misura l\'interno del cassetto: il gioco è lo spazio totale lasciato perché entri.' },
        { k: 'half', l: 'Mezze celle nello spazio che avanza', sw: 1, when: drawer }, { k: 'alignX', l: 'Griglia, da sinistra a destra', seg: [['lo', 'A sinistra'], ['mid', 'Al centro'], ['hi', 'A destra']], when: drawer }, { k: 'alignY', l: 'Griglia, dal fronte al retro', seg: [['lo', 'Verso il fronte'], ['mid', 'Al centro'], ['hi', 'Dietro']], when: drawer }] },
      { t: 'Griglia', f: [{ k: 'gridN', l: 'Strati della griglia', seg: LAY }, { k: 'rest', l: 'Il contenitore appoggia', seg: [['auto', 'Auto'], ['floor', 'Sul piano'], ['edge', 'Sui bordi']], hint: 'Sul piano: il piede tocca il fondo. Sui bordi: i suoi smussi a 45° poggiano sul bordo delle aperture, che restano più strette e le pareti più robuste.' }, { k: 'footGap', l: 'Gioco attorno al piede', u: 'mm', a: .05, b: .8, s: .05, hint: 'Per lato. Lo standard prevede 0,25 mm.' }, { k: 'bottom', l: 'Fondo pieno', sw: 1 }, { k: 'corner', l: 'Raggio degli angoli esterni', u: 'mm', a: 0, b: 40, s: .5 }] },
      { t: 'Magneti', sw: 'magOn', f: [{ k: 'magD', l: 'Diametro del magnete', u: 'mm', a: 3, b: 10, s: .1, en: 'magOn' }, { k: 'magH', l: 'Altezza del magnete', u: 'mm', a: 1, b: 6, s: .1, en: 'magOn' }, { k: 'magPlay', l: 'Gioco nel foro', u: 'mm', a: 0, b: .6, s: .05, en: 'magOn' }, { k: 'magN', l: 'Profondità in strati', seg: LAY, en: 'magOn', hint: 'Quattro per cella intera, a 26 mm fra loro. Lo standard usa magneti da 6 × 2 mm.' }] },
      { t: 'Viti di fissaggio', sw: 'scrOn', f: [{ k: 'scrD', l: 'Diametro della vite', u: 'mm', a: 2, b: 6, s: .1, en: 'scrOn' }, { k: 'headD', l: 'Diametro della testa', u: 'mm', a: 3, b: 13, s: .1, en: 'scrOn' }, { k: 'headH', l: 'Altezza della testa', u: 'mm', a: .5, b: 6, s: .1, en: 'scrOn' }, { k: 'scrAt', l: 'Dove', seg: [['corner', 'Agli angoli'], ['all', 'In ogni cella']], en: 'scrOn', hint: 'Al centro delle celle, per fissare la base al cassetto o al banco. La testa resta sotto il piede del contenitore.' }] },
      { t: 'Celle escluse', f: [{ k: 'off', l: 'Quali', text: 1, max: 120, ph: 'B2 C1-D2', hint: 'Colonne A, B, C da sinistra, file 1, 2, 3 dal fronte. Un trattino indica un rettangolo di celle.' }, { k: 'offK', l: 'Al loro posto', seg: [['full', 'Piano pieno'], ['cut', 'Vuoto']] }] },
      { t: 'Piastre', f: [{ k: 'split', l: 'Divisione', seg: [['auto', 'Se serve'], ['no', 'Mai'], ['hand', 'A mano']], hint: 'Se serve: la base si divide in parti uguali che entrano nell\'area di taglio.' }, { k: 'tileX', l: 'Celle per piastra in larghezza', a: 1, b: 24, sb: 12, when: p => p.split === 'hand' }, { k: 'tileY', l: 'Celle per piastra in profondità', a: 1, b: 24, sb: 12, when: p => p.split === 'hand' }, { k: 'seam', l: 'Giunto', seg: [['puzzle', 'Puzzle'], ['dove', 'Coda di rondine'], ['flat', 'Liscio']], hint: 'È negli strati pieni, nascosto sotto la griglia. Usa il gioco negli incastri.', when: p => p.split !== 'no' }, { k: 'stagger', l: 'Giunte sfalsate fra gli strati', sw: 1, when: p => p.split !== 'no', hint: 'Ogni strato scavalca le giunte di quello sotto: la base incollata è più rigida, ma non si smonta in piastre.' }] }]
  });
  return { inset, half, cells, name, profile, drawing, KEY };
})();
