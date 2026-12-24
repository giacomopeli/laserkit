// Parti comuni dei monumenti: pareti dritte o inclinate infilate fra solai orizzontali, guglie incrociate, trafori.
// Montaggio a piani: ogni solaio scende sulle linguette delle pareti che ha sotto e riceve quelle di sopra. Terra a y = 0, fronte verso +z.
const Monumenti = (() => {
  const G = Geo, V = Kit.v3, UP = [0, 1, 0], DOWN = [0, -1, 0], { mix } = G, loop = r => [...r, r[0]];
  // lato 0 fronte, 1 destra, 2 retro, 3 sinistra: direzione della larghezza e verso l'esterno
  const SIDES = [[[1, 0, 0], [0, 0, 1]], [[0, 0, -1], [1, 0, 0]], [[-1, 0, 0], [0, 0, -1]], [[0, 0, 1], [-1, 0, 0]]];
  const SIDE_NAMES = ['fronte', 'destra', 'retro', 'sinistra'];

  /* ---- Linguetta di una lastra con qualsiasi inclinazione dentro un solaio ---- */
  // La fessura è larga quanto basta perché la lastra inclinata scenda in verticale. side: 1 se il solaio sta sopra, -1 se sta sotto.
  // more: altri solai attraversati dalla stessa linguetta, uno dopo l'altro. at, dir: centro e direzione nello spazio, se la larghezza non segue l'asse u di a
  function peg(M, a, b, t, h, side, o = {}) {
    const T = M.T, u = o.dir || a.frame.u, l = M.line(a, b, u), k = Math.abs(V.dot(a.frame.n, b.frame.n)), edge = T * (1 + k) / (2 * l.s) + M.c / 2, tip = T * (1 - k) / (2 * l.s), more = o.more || [];
    const A = M.on(a, l), e = G.mul(G.unit([V.dot(b.frame.n, a.frame.u), V.dot(b.frame.n, a.frame.v)]), side * (b.frame.n[1] < -.01 ? -1 : 1)), s = o.at ? V.dot(l.d, V.sub(o.at, l.p)) : t + V.dot(u, a.frame.o) - V.dot(u, l.p);
    const box = (x0, x1, y0, y1) => G.merge([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => G.add(A.p, G.add(G.mul(A.d, x), G.mul(e, y))))])[0];
    if (!o.keep) a.trims.push(box(-3000, 3000, -edge, 3000));
    a.tabs.push(box(s - h / 2, s + h / 2, -edge - (o.root ?? M.wall * .9), tip + more.length * T));
    for (const q of [b, ...more]) { const L = q === b ? l : M.line(a, q, u), B = M.on(q, L); q.cuts.push(G.bar(B.p, B.d, s - h / 2 - M.c / 2, s + h / 2 + M.c / 2, L.w)); M.joints.push({ type: 'tab', a, b: q, l: L, t: s, h }); }
    return edge;
  }

  /* ---- Solaio: numero sulla faccia di sotto. y: faccia inferiore ---- */
  function plate(M, o) {
    const { x = 0, z = 0, a, b = a, r = 0, y } = o;
    return M.part({ group: 'floor', flip: true, ...o, frame: M.flat(y + M.T / 2), shape: o.shape || [G.roundRect(x - a, -z - b, x + a, -z + b, r)], ex: o.ex || [0, y / M.unit * .9, 0] });
  }

  /* ---- Parete fra due quote, verticale o inclinata verso l'asse ---- */
  // out0, out1: distanza della faccia esterna dall'asse alle due quote. half(y): mezza larghezza alla quota y.
  // draw riceve le misure locali (s di traverso, t lungo la parete) e restituisce { holes, gaps, marks, add }:
  // i fori restano lontani dai bordi della larghezza minima, le aperture (gaps) possono arrivare a terra
  function wall(M, o) {
    const { side, y0, y1, out0, out1 = out0, x = 0, z = 0, draw, ...rest } = o, T = M.T, [u, m] = SIDES[side], g = Math.atan2(out0 - out1, y1 - y0), c = Math.cos(g), s = Math.sin(g);
    const v = [-m[0] * s, c, -m[2] * s], n = V.cross(u, v), d = out0 - T / (2 * c), H = (y1 - y0) / c, half = t => o.half(y0 + t * c);
    const q = M.part({ group: 'wall', frame: { o: [x + m[0] * d, y0, z + m[2] * d], u, v, n }, ex: [m[0] * .3, y0 / M.unit * .9, m[2] * .3], name: 'Parete, {0}', args: [{ t: SIDE_NAMES[side] }], ...rest, half: undefined, shape: [[[-half(0), 0], [half(0), 0], [half(H), H], [-half(H), H]]] });
    q.H = H; q.hw = half; q.cos = c; q.lo = T * Math.abs(s) / (2 * c); q.side = side;
    if (draw) dress(M, q, draw({ H, half, lo: q.lo, hi: H - q.lo, T, wall: M.wall, m: M.wall + .3, side, cos: c }) || {});
    return q;
  }
  // Applica fori, aperture e incisioni a un pezzo già disegnato
  function dress(M, q, d) {
    let s = q.shape; if (d.add) s = G.merge([...s, ...d.add]); if (d.gaps && d.gaps.length) s = G.diff(s, G.merge(d.gaps));
    if (d.holes && d.holes.length) { const h = G.inter(G.merge(d.holes), G.offset(s, -(M.wall + .15), 'miter')); s = G.diff(s, h.filter(r => Math.abs(G.area(r)) > 1.5)); }
    // via i tratti di pochi millesimi, dove due aste del traforo quasi si toccano
    q.shape = G.tidy(s).map(r => r.filter((v, i) => G.dist(v, r[(i || r.length) - 1]) > .02)).filter(r => r.length > 2); if (M.p.details && d.marks) q.marks.push(...d.marks);
  }

  /* ---- Piano a pianta rettangolare: quattro pareti fra il solaio di sotto e quello di sopra ---- */
  // Pareti dritte: fronte e retro coprono i fianchi. Pareti inclinate: nessuna occupa l'angolo, altrimenti
  // quella che scende per ultima, più larga in basso, urterebbe le vicine già in piedi
  // f: { id, y0, y1, a0, b0, a1, b1 (mezze misure esterne in basso e in alto), front, side (disegni), tb, tt (linguette) }
  // Linguette [centro, larghezza] in funzione della mezza larghezza W; r: fin dove si può arrivare senza toccare le fessure delle pareti vicine.
  // Una al centro sopra e due ai lati sotto (o viceversa): così due piani possono usare lo stesso solaio
  const pair = (o, w) => [[-(o - w / 2), w], [o - w / 2, w]], TWO = (W, r) => { const o = Math.min(.77 * W, r); return pair(o, Math.min(.32 * W, .42 * o)); }, ONE = W => [[0, Math.min(.5 * W, 40)]], MID = W => [[0, .36 * W]];
  const room = (M, q) => { const k = Math.sqrt(1 - q.cos ** 2) / q.cos; return w => w - (k > .01 ? M.T * k : q.side % 2 ? 0 : M.T) - .8 * M.wall; };
  // Solaio sulle linguette delle pareti che ha sotto
  function cap(M, walls, top, t = ONE) { for (const q of walls) { const W = q.hw(q.H); for (const [c, w] of t(W, room(M, q)(W))) peg(M, q, top, c, w, 1); } return top; }
  function storey(M, low, top, f) {
    const { y0, y1, a0, b0 = a0, a1 = a0, b1 = f.b0 === undefined ? a1 : b0, x = 0, z = 0 } = f, T = M.T, h = y1 - y0, sl = (b0 - b1) / h, cf = Math.cos(Math.atan(sl)), sf = Math.sin(Math.atan(sl)), ss = Math.sin(Math.atan((a0 - a1) / h));
    const lean = Math.abs(sf) + Math.abs(ss) > .01, cs = Math.cos(Math.asin(ss)), A = y => mix(a0, a1, (y + T / 2 * Math.abs(sf) - y0) / h) - (lean ? T / cs + M.c / 2 + .03 : 0), B = y => mix(b0, b1, (y + T / 2 * Math.abs(ss) - y0) / h) - T / cf - M.c / 2 - .03, out = [];
    for (const side of f.sides || [0, 1, 2, 3]) {
      const long = side % 2 === 0, q = wall(M, { id: f.id + side, name: f.name, args: [{ t: SIDE_NAMES[side] }], side, x, z, y0, y1, out0: long ? b0 : a0, out1: long ? b1 : a1, half: long ? A : B, draw: long ? (side ? f.back || f.front : f.front) : f.side || f.front });
      const W = q.hw(0); for (const [t, w] of (f.tb || TWO)(W, room(M, q)(W))) peg(M, q, low, t, w, -1, { more: f.more }); out.push(q);
    }
    if (top) cap(M, out, top, f.tt); return out;
  }

  /* ---- Guglia: due sagome incrociate. prof: [[y, mezza larghezza]...] dal basso; la prima è bassa e fissata al solaio ---- */
  function spire(M, low, o) {
    const { y0, prof, x = 0, z = 0, id = 'spire', cross = .55 } = o, T = M.T, top = prof[prof.length - 1][0], wide = y => { let i = 1; while (i < prof.length - 1 && prof[i][0] < y) i++; const [p, q] = [prof[i - 1], prof[i]]; return mix(p[1], q[1], G.clamp((y - p[0]) / (q[0] - p[0] || 1), 0, 1)); };
    let hc = top * cross; while (hc > 3 * T && wide(hc) < T / 2 + M.wall + .3) hc -= .5;   // la parte incrociata finisce dove le due metà diventerebbero troppo strette
    const pts = [...prof.filter(p => p[0] < hc), [hc, wide(hc)]], sil = l => [[...l.map(p => [p[1], p[0]]), ...l.slice().reverse().map(p => [-p[1], p[0]])]];
    const mk = (n, u, shape, name) => M.part({ id: id + n, name, group: 'spire', frame: { o: [x, y0, z], u, v: UP, n: V.cross(u, UP) }, shape: G.merge(shape), ex: [0, y0 / M.unit * .9 + .08 + n * .08, 0] });
    const a = mk(0, [0, 0, -1], sil(pts), o.name0 || 'Guglia, innesto'), b = mk(1, [1, 0, 0], [...sil(prof), ...(o.add || [])], o.name || 'Guglia');
    peg(M, a, low, 0, o.tab || Math.min(2.2 * wide(0) - 2 * M.wall, Math.max(2 * T, wide(0))), -1); M.lap(a, b, UP);
    b.shape = G.diff(b.shape, [G.rect(-500, -500, 500, M.c / 2)]); if (o.marks && M.p.details) b.marks.push(...o.marks);
    return [a, b];
  }
  // Pezzo piatto isolato, in piedi su un solaio: pinnacoli, statue, croci
  function post(M, low, o) {
    const { x, z, y0, ang = 0, shape, w, ...rest } = o, u = [Math.cos(ang), 0, -Math.sin(ang)], q = M.part({ group: 'post', ...rest, frame: { o: [x, y0, z], u, v: UP, n: V.cross(u, UP) }, shape, ex: rest.ex || [x / M.unit * .4, y0 / M.unit * .9 + .1, z / M.unit * .4] });
    peg(M, q, low, 0, w, -1); return q;
  }

  /* ---- Trafori ---- */
  const arch = (cx, y0, w, h, n = 1) => { const r = w / 2, k = Math.min(h - .1, r * n), a = Array.from({ length: 17 }, (_, i) => i / 16 * Math.PI); return [[cx - r, y0], [cx + r, y0], ...a.map(v => [cx + r * Math.cos(v), y0 + h - k + k * Math.sin(v)])]; };
  const gothic = (cx, y0, w, h) => { const r = w / 2, k = Math.min(h * .8, w * .95), y = y0 + h - k, a = Array.from({ length: 9 }, (_, i) => i / 8); const f = v => [r * (1 - v ** 1.8), k * v]; return [[cx - r, y0], [cx + r, y0], ...a.map(v => [cx + f(v)[0], y + f(v)[1]]), ...a.slice(0, -1).reverse().map(v => [cx - f(v)[0], y + f(v)[1]])]; };
  // Reticolo a croci fra due linee: L(t) e R(t) sono i bordi, n le maglie; restituisce i fori.
  // Nelle strisce strette una sola diagonale per maglia: con le croci resterebbero solo fori minuscoli
  function lattice(L, R, t0, t1, n, bar, cols = 1) {
    const zone = [[[L(t0), t0], [R(t0), t0], [R(t1), t1], [L(t1), t1]]], bars = [], P = (i, j) => { const t = mix(t0, t1, j / n); return [mix(L(t), R(t), i / cols), t]; };
    const rod = (a, b) => { const d = G.unit(G.sub(b, a)); bars.push(G.bar(a, d, -bar, G.dist(a, b) + bar, bar)); };
    for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) { const w = G.dist(P(i, j), P(i + 1, j)), slim = Math.min(w, (t1 - t0) / n) < 5 * bar, odd = (i + j) % 2; if (!slim || !odd) rod(P(i, j), P(i + 1, j + 1)); if (!slim || odd) rod(P(i + 1, j), P(i, j + 1)); if (j) rod(P(i, j), P(i + 1, j)); if (i) rod(P(i, j), P(i, j + 1)); }
    return G.diff(zone, G.merge(bars)).filter(r => G.area(r) > 2.5);
  }
  // File di n aperture uguali larghe w, dentro ±W
  const row = (n, W, f) => Array.from({ length: n }, (_, i) => f((i + .5) / n * 2 * W - W, i));
  const line = (...p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
  // Fregi incisi: greca fra le quote y0 e y1, corona d'alloro
  function meander(W, y0, y1) { const h = y1 - y0, n = Math.max(2, Math.round(2 * W / (h * 1.15))), k = 2 * W / n; return row(n, W, x => [[.94, 0], [0, 0], [0, 1], [.7, 1], [.7, .32], [.34, .32], [.34, .66]].map(v => [x - k / 2 + v[0] * k, y0 + v[1] * h])); }
  function wreath(cx, cy, r, n = 7) { const o = []; for (const s of [1, -1]) { o.push(Array.from({ length: 15 }, (_, i) => { const a = -Math.PI / 2 + s * (.12 + i / 14 * 2.5); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; })); for (let i = 1; i <= n; i++) { const a = -Math.PI / 2 + s * (.1 + i / n * 2.45), p = [cx + r * Math.cos(a), cy + r * Math.sin(a)]; for (const e of [.62, 2.5]) { const d = a + s * e, l = r * .36, c = [p[0] + l * Math.cos(d), p[1] + l * Math.sin(d)], b = G.lerp(p, c, .5), w = G.mul(G.perp(G.unit(G.sub(c, p))), l * .2); o.push([p, G.add(b, w), c, G.sub(b, w), p]); } } } return o; }
  // quante aperture larghe almeno w, separate da almeno bar, stanno in L
  const fits = (L, w, bar, max = 99) => Math.max(1, Math.min(max, Math.floor((L - bar) / (w + bar))));

  /* ---- Avvio e chiusura ---- */
  const RICH = { low: 0, mid: 1, high: 2 };
  function start(p, unit, least, key = 'height') {
    const H = Math.max(p[key], Math.ceil(typeof least === 'function' ? least(p.T, p.wall) : least * p.T)); const M = new Kit.Model(p); M.H = H; M.unit = unit(H); M.rich = RICH[p.rich] ?? 1; M.front = true;
    if (H > p[key] + .01) M.notes.push([key === 'length' ? 'Lunghezza portata a {0} mm: più corto, con questo spessore i pezzi sarebbero troppo stretti' : 'Altezza portata a {0} mm: più basso, con questo spessore i pezzi sarebbero troppo stretti', H]);
    return M;
  }
  const ground = (M, o) => { const { a, b = a, text, m = 1 } = o, k = Math.max(M.wall + 2, .1 * Math.max(a, b)) * m, q = Modelli.stand(M, { feet: [], text, box: [-a - k, -b - k, a + k, b + k] }); q.ex = [0, -.08, 0]; q.hide = [G.rect(-.55 * a, b + .5, .55 * a, b + k)]; return q; };   // numero dietro il monumento
  // Le pareti senza incisioni portano il numero sulla faccia interna, le altre in basso, lontano dai disegni
  function finish(M) {
    for (const q of M.parts) delete q.hw;         // serviva solo per mettere le linguette
    const mine = M.parts.filter(q => q.group === 'wall'); for (const q of mine) if (!q.marks.length) q.flip = true; M.finish();
    for (const q of M.parts) if (Math.abs(q.frame.u[1]) > 1e-6) { const l = q.shape.flat().flatMap(v => [Kit.to3(q.frame, v, M.T / 2), Kit.to3(q.frame, v, -M.T / 2)]); q.box3 = [0, 1, 2].map(i => l.reduce((b, v) => [Math.min(b[0], v[i]), Math.max(b[1], v[i])], [1e9, -1e9])); }   // pezzi storti: ingombro vero, non quello del rettangolo che li contiene
    for (const q of mine) if (!q.flip) {   // band: quota da cui parte la fascia del numero
      const H = Math.min(M.p.numSize * 1.7 + 1.6, (q.H || 99) * .45), b = q.box, low = q.band ?? (q.H ? q.lo : b[1]); let s = G.inter(q.shape, [G.rect(b[0], low, b[2], low + H)]); const bars = [];
      for (const l of q.marks) for (let i = 1; i < l.length; i++) if (Math.min(l[i - 1][1], l[i][1]) < low + H && G.dist(l[i - 1], l[i]) > .01) bars.push(G.bar(l[i - 1], G.unit(G.sub(l[i], l[i - 1])), 0, G.dist(l[i - 1], l[i]), .1));
      if (bars.length) s = G.diff(s, G.merge(bars)); if (G.offset(s, -1.75).some(r => G.area(r) > .2)) q.hide = s;
    }
    return M;
  }
  const down = (...l) => l.flat().map(part => ({ part, dir: DOWN }));
  const four = s => [s[0], s[2], s[1], s[3]];             // prima fronte e retro, poi i fianchi
  const HEIGHT = (a, b, sb) => ({ k: 'height', l: 'Altezza', u: 'mm', a, b, sb }), DETAIL = { k: 'rich', l: 'Livello di dettaglio', seg: [['low', 'Semplice'], ['mid', 'Medio'], ['high', 'Ricco']] };
  return { SIDES, UP, DOWN, peg, plate, wall, dress, storey, spire, post, arch, gothic, lattice, row, line, loop, fits, meander, wreath, start, ground, finish, down, four, cap, pair, TWO, ONE, MID, HEIGHT, DETAIL };
})();
