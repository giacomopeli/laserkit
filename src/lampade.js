// Parti comuni delle lampade: luci, distanza dal legno, profili, piani che reggono la luce, zampe, trafori.
// Asse della lampada: x = z = 0, y in alto. In tavolo la luce sta sul piano basso, in sospensione pende da quello alto.
const Lampade = (() => {
  const G = Geo, V = Kit.v3, UP = [0, 1, 0], DOWN = [0, -1, 0], TAU = 2 * Math.PI, { mix, clamp } = G;
  const round = (a, y = 0) => [Math.cos(a), y, -Math.sin(a)];                       // direzione orizzontale; sul piano orizzontale è l'angolo a

  /* ---- Luci: foro nel piano, ingombro della parte luminosa, spazio che serve sotto il piano ---- */
  const SOURCES = {
    e27: { light: 'e27', lightHole: 40.5, bulbD: 60, bulbH: 125, under: 50 }, e14: { light: 'e14', lightHole: 28.5, bulbD: 45, bulbH: 95, under: 45 },
    disc: { light: 'disc', lightHole: 12, bulbD: 60, bulbH: 12, under: 12 }, candle: { light: 'candle', lightHole: 15, bulbD: 39, bulbH: 45, under: 6 }
  };
  const SOURCE_NAMES = { e27: 'Portalampada E27 con ghiera', e14: 'Portalampada E14 con ghiera', disc: 'Modulo LED tondo', candle: 'Lumino LED a batteria' };
  const air = p => p.light === 'disc' || p.light === 'candle' ? 4 : 10;             // aria minima fra luce e legno
  const reach = p => p.bulbD / 2 + air(p) + 1;                                      // raggio che resta libero dal legno
  const hub = p => p.lightHole / 2 + Math.max(8, p.wall * 3);                       // legno attorno al foro del portalampada

  /* ---- Profili: raggio, da 0 a 1, in funzione dell'altezza. Il terzo numero segna uno spigolo ---- */
  const mirror = l => l.map(([t, r, k]) => [1 - t, r, k]).reverse();
  const TULIP = [[0, .42], [.14, .66], [.38, .86], [.62, .79], [.84, .84], [1, 1]];
  const FORMS = {
    egg: ['Uovo', [[0, .56], [.2, .87], [.42, 1], [.7, .87], [1, .46]]], ball: ['Sfera', [[0, .5], [.14, .78], [.33, .97], [.5, 1], [.67, .97], [.86, .78], [1, .5]]],
    pear: ['Pera', [[0, .62], [.15, .93], [.31, 1], [.54, .74], [.78, .47], [1, .43]]], amphora: ['Anfora', [[0, .42], [.22, .65], [.5, .95], [.66, 1], [.82, .73], [.92, .57], [1, .66]]],
    tulip: ['Tulipano', TULIP], bell: ['Campana', mirror(TULIP)], dome: ['Cupola', [[0, 1], [.3, .97], [.6, .83], [.85, .58], [1, .4]]], waist: ['Clessidra', [[0, 1], [.24, .77], [.5, .6], [.76, .77], [1, 1]]],
    straight: ['Cilindro', [[0, 1, 1], [1, 1, 1]]], cone: ['Cono', [[0, 1, 1], [1, .44, 1]]], top: ['Trottola', [[0, .4, 1], [.6, 1, 1], [1, .5, 1]]], lamp: ['Lanterna', [[0, .6, 1], [.22, 1, 1], [.78, 1, 1], [1, .6, 1]]]
  };
  const forms = Object.entries(FORMS).map(([k, f]) => [k, f[0]]);
  // curve: quanto la forma si allontana dal cilindro; belly: altezza a cui finisce la metà del profilo. Tutto in percentuale
  function profile(p) {
    const line = G.spline((FORMS[p.form] || FORMS.egg)[1].map(q => [q[0], q[1], q[2]]), false, .01), e = Math.log(.5) / Math.log(p.belly / 100), k = p.curve / 100;
    const top = Math.max(...line.map(q => q[1]));
    return t => { t = Math.pow(clamp(t, 0, 1), e); let i = 1; while (i < line.length - 1 && line[i][0] < t) i++; const a = line[i - 1], b = line[i]; return Math.max(.2, 1 - (1 - mix(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1)) / top) * k); };
  }
  const atLeast = (a, b, k = 8) => { const h = clamp(.5 + .5 * (a - b) / k, 0, 1); return mix(b, a, h) + k * h * (1 - h); };   // massimo raccordato

  /* ---- Piani orizzontali ---- */
  // Finestre fra il mozzo e il bordo, separate da n razze larghe w a partire dall'angolo a0: alleggeriscono e lasciano passare aria e luce
  function windows(r0, r1, n, w, a0 = 0) {
    if (r1 - r0 < 7) return []; const bars = Array.from({ length: n }, (_, i) => G.bar([0, 0], [Math.cos(a0 + i * TAU / n), Math.sin(a0 + i * TAU / n)], 0, r1 + 5, w));
    return G.soften(G.diff(G.diff([G.circle([0, 0], r1)], [G.circle([0, 0], r0)]), G.merge(bars)), Math.min(3, (r1 - r0) * .3)).filter(r => G.area(r) > 40);
  }
  const drill = (s, p) => G.diff(s, [G.circle([0, 0], p.lightHole / 2)]);

  /* ---- Zampe: lastre a raggiera infilate da sotto nel piano della luce ---- */
  // r: centro della linguetta, w: sua larghezza, out: fin dove si allarga la zampa, y: metà spessore del piano
  function legs(M, floor, o) {
    const { r, w, out, y, n, a0 } = o, T = M.T, h = y - T / 2, list = [];
    for (let i = 0; i < n; i++) {
      const d = round(a0 + i * TAU / n), in0 = r - w / 2 - M.wall * 1.5, toe = Math.max(8, 3 * T), f = { o: [0, 0, 0], u: d, v: UP, n: V.cross(d, UP) };
      const s = G.soften([[...G.spline([[in0, h], [mix(in0, out, .55), h * .52], [out - toe, 0]], false, 1), [out, 0], ...G.spline([[out + .01, .01], [out - toe * .12, h * .4], [out - toe * .1, h]], false, 1)].reverse()].map(r => G.area(r) < 0 ? r.slice().reverse() : r), 1.2);
      const q = M.part({ id: 'leg' + i, name: 'Zampa {0}', args: [i + 1], group: 'leg', frame: f, shape: G.union(s, [G.rect(in0 + 1, h - 3, out - toe * .1 - 1, h)]), ex: V.add(V.mul(d, .1), [0, -.12, 0]) });
      M.tab(q, floor, d, r, w, { side: floor.frame.n[1] < 0 ? -1 : 1, root: Math.min(h * .4, 2 * T) }); list.push(q);
    }
    return list;
  }

  /* ---- Trafori: aperture dentro la zona I. s: passo, w: legno più sottile ---- */
  const dice = s => { s = (s * 7919 + 13) % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  const PATTERNS = {
    shoji: ['Graticcio', (b, s, w) => { const o = [], m = Math.max(1, Math.round((b[2] - b[0]) / s)), k = Math.max(1, Math.round((b[3] - b[1]) / (s * 1.7))), W = (b[2] - b[0] + w) / m, H = (b[3] - b[1] + w) / k; for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) o.push(G.rect(b[0] + i * W, b[1] + j * H, b[0] + (i + 1) * W - w, b[1] + (j + 1) * H - w)); return o; }],
    star: ['Stelle di canapa', (b, s, w) => tri(b, s, w)],
    rhomb: ['Losanghe', (b, s, w) => { const o = [], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, h = s * 1.7, k = w / 2 * Math.hypot(1, 1.7); for (let j = Math.floor((b[1] - cy) / h * 2) - 1; j * h / 2 < b[3] - cy + h; j++) for (let i = Math.floor((b[0] - cx) / s) - 1; i * s < b[2] - cx + s; i++) { const x = cx + (i + (j & 1) / 2) * s, y = cy + j * h / 2; o.push([[x - s / 2 + k / 1.7, y], [x, y - h / 2 + k], [x + s / 2 - k / 1.7, y], [x, y + h / 2 - k]]); } return o; }],
    hex: ['Nido d\'ape', (b, s, w) => { const o = [], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, r = (s - w) / Math.sqrt(3), v = s * Math.sqrt(3) / 2; for (let j = Math.floor((b[1] - cy) / v) - 1; j * v < b[3] - cy + s; j++) for (let i = Math.floor((b[0] - cx) / s) - 1; i * s < b[2] - cx + s; i++) o.push(Array.from({ length: 6 }, (_, k) => [cx + (i + (j & 1) / 2) * s + r * Math.sin(k * TAU / 6), cy + j * v - r * Math.cos(k * TAU / 6)])); return o; }],
    leaves: ['Foglie', (b, s, w) => { const o = [], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, l = s * 1.02, h = l * Math.SQRT2 / 2; for (let j = Math.floor((b[1] - cy) / h) - 1; j * h < b[3] - cy + h; j++) for (let i = Math.floor((b[0] - cx) / h) - 1; i * h < b[2] - cx + h; i++) o.push(leaf(cx + (i + .5) * h, cy + (j + .5) * h, l - w * 1.8, l * .44 - w * .5, (i + j) & 1 ? 45 : -45)); return o; }],
    waves: ['Onde', (b, s, w) => { const o = [], a = s * .42, l = Math.max(50, s * 3.4), f = x => a * Math.sin(x / l * TAU), v = w * Math.hypot(1, TAU * a / l), h = Math.max(v * 2.2, s * .62); for (let y = b[1] - 2 * a; y < b[3] + 2 * a; y += h) { const g = (x, e) => y + f(x) + (e ? h - v : 0), n = Math.ceil((b[2] - b[0]) / l * 18), x = i => b[0] - 1 + (b[2] - b[0] + 2) * i / n; o.push([...Array.from({ length: n + 1 }, (_, i) => [x(i), g(x(i), 0)]), ...Array.from({ length: n + 1 }, (_, i) => [x(n - i), g(x(n - i), 1)])]); } return o; }],
    bubbles: ['Bolle', (b, s, w, q) => { const o = [], area = (b[2] - b[0]) * (b[3] - b[1]), most = s * .62, least = Math.max(1.6, s * .1); for (let i = 0; i < Math.min(9000, 700 + area / s / s * 260); i++) { const c = [mix(b[0], b[2], q()), mix(b[1], b[3], q())]; let r = Math.min(most * (.45 + .55 * q()), c[0] - b[0], b[2] - c[0], c[1] - b[1], b[3] - c[1]); for (const k of o) { r = Math.min(r, G.dist(c, k.c) - k.r - w); if (r < least) break; } if (r >= least) o.push({ c, r }); } return o.map(k => G.circle(k.c, k.r, k.r, .05)); }, 1],
    cells: ['Cellule', (b, s, w, q) => cells(b, s, w, q), 1],
    forest: ['Bosco', (b, s, w, q) => { const W = b[2] - b[0], H = b[3] - b[1], o = [ground('snowhills', b, H * .16, q() < .5)], n = clamp(Math.round(W / (s * 1.5)), 2, 14), kinds = ['fir', 'firtall', 'firplain', 'firthin'].filter(Libreria.has); for (let i = 0; i < n; i++) { const S = Libreria.get(kinds[Math.floor(q() * kinds.length)]), h = Math.min(H * (.42 + .5 * q()), W * .7 / S.ratio), x = b[0] + W * (i + .2 + .6 * q()) / n; o.push(G.move(S.levels[0], v => [x + v[0] * h, b[1] + H * .03 + (v[1] + .5) * h])); } return { wood: o.flat() }; }, 1],
    city: ['Città', (b, s, w, q) => { const H = b[3] - b[1], h = H * (.72 + .14 * q()); return { wood: ground('city', b, h, q() < .5).map(r => r.map(v => [v[0], v[1] - h * .3])) }; }, 1],
    open: ['Aperto, solo cornice', b => [G.rect(b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1)]]
  };
  const patterns = Object.entries(PATTERNS).map(([k, f]) => [k, f[0]]);
  // foglia lunga l e larga w, girata di g gradi
  function leaf(x, y, l, w, g) { if (l < 2 || w < 1) return []; const n = 12, h = i => Math.sin(Math.PI * i / n) * w / 2, a = G.rad(g); return [...Array.from({ length: n + 1 }, (_, i) => [l * (i / n - .5), -h(i)]), ...Array.from({ length: n - 1 }, (_, i) => [l * (.5 - (i + 1) / n), h(i + 1)])].map(v => G.add([x, y], G.rot(v, a))); }
  // stelle a sei punte: triangoli equilateri, ognuno diviso in tre dal suo centro
  function tri(b, s, w) {
    const o = [], a = s * 1.5, h = a * Math.sqrt(3) / 2, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, cut = (A, B, C) => { const r = G.offset([[A, B, C]].map(r => G.area(r) < 0 ? r.slice().reverse() : r), -w / 2, 'miter'); o.push(...r.filter(x => G.area(x) > 0)); };
    for (let j = Math.floor((b[1] - cy) / h) - 1; j * h < b[3] - cy + h; j++) for (let i = Math.floor((b[0] - cx) / a) - 2; i * a < b[2] - cx + 2 * a; i++) {
      const P = (i, j) => [cx + (i + (j & 1) / 2) * a, cy + j * h], k = j & 1, A = P(i, j), B = P(i + 1, j), C = P(i + k, j + 1), D = P(i + k + 1, j + 1);
      for (const t of [[A, B, C], [B, D, C]]) { const c = [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]; for (let e = 0; e < 3; e++) cut(t[e], t[(e + 1) % 3], c); }
    }
    return o;
  }
  // cellule irregolari: ogni punto si tiene la parte di piano più vicina a sé
  function cells(b, s, w, q) {
    const pts = [], h = s * .9; let j = 0; for (let y = b[1] - s; y < b[3] + s; y += h, j++) for (let x = b[0] - s + (j & 1) * s / 2; x < b[2] + s; x += s) pts.push([x + (q() - .5) * s * .72, y + (q() - .5) * s * .72]);
    const o = []; for (const c of pts) {
      let r = G.rect(c[0] - 2 * s, c[1] - 2 * s, c[0] + 2 * s, c[1] + 2 * s);
      for (const d of pts) { const l = G.dist(c, d); if (d === c || l > 3.2 * s) continue; const n = G.unit(G.sub(d, c)), k = G.dot(n, c) + l / 2 - w / 2, cut = []; r.forEach((v, i) => { const u = r[(i || r.length) - 1], a = G.dot(n, u) - k, e = G.dot(n, v) - k; if (a < 0 !== e < 0) cut.push(G.lerp(u, v, a / (a - e))); if (e < 0) cut.push(v); }); r = cut; if (r.length < 3) break; }
      if (r.length > 2) o.push(r);
    }
    return G.soften(o, Math.min(s * .12, 3));
  }
  // paesaggio della libreria, largo quanto la zona
  function ground(id, b, h, flip) { const S = Libreria.get(id) || Libreria.get('hills'), k = (b[2] - b[0] + 4) / S.ratio * (flip ? -1 : 1), s = G.move(S.levels[0], v => [(b[0] + b[2]) / 2 + v[0] * k, b[1] - 1 + (v[1] + .5) * h]); return flip ? s.map(r => r.reverse()) : s; }
  // Lastra s con le aperture del traforo nella zona I
  function pierce(s, I, p, seed = 0, kind = p.pattern) {
    if (!I.length || !PATTERNS[kind]) return s; const key = JSON.stringify([[s, I].map(l => l.map(r => r.map(v => v.map(x => Math.round(x * 100))))), kind, p.thin, p.cell, p.seed, seed]); if (cut.has(key)) return cut.get(key).map(r => r.map(v => v.slice()));
    const o = carve(s, I, p, seed, kind); if (cut.size > 60) cut.clear(); cut.set(key, o); return o.map(r => r.map(v => v.slice()));
  }
  const cut = new Map();                                                            // facce uguali: il disegno si calcola una volta sola
  function carve(s, I, p, seed, kind) {
    const w = Math.max(p.thin, .8), out = PATTERNS[kind][1](G.bbox(I), Math.max(p.cell, 3 * w), w, dice(p.seed * 31 + seed)), least = Math.max(5, w * w * 1.5);
    if (!out.wood && kind !== 'open') {                                               // fori separati fra loro: solo quelli sul bordo della zona vanno ritagliati, senza schegge
      const e = I[0].map((a, i) => { const b = I[0][(i + 1) % I[0].length], n = G.perp(G.unit(G.sub(b, a))); return [n, G.dot(n, a)]; }), far = r => Math.min(...e.map(([n, k]) => { let m = 1 / 0; for (const v of r) m = Math.min(m, G.dot(n, v) - k); return m; }));
      const all = out.filter(r => r.length > 2), inside = all.filter(r => far(r) >= 0), edge = all.filter(r => far(r) < 0 && r.some(v => e.every(([n, k]) => G.dot(n, v) > k))), cut = edge.length ? G.offset(G.offset(G.inter(edge, I), -.5, 'round', .08), .5, 'round', .08).map(r => G.simplify(r, .015)) : [];
      return [...s, ...[...inside.map(r => G.area(r) < 0 ? r.slice().reverse() : r), ...cut].filter(r => G.area(r) > least).map(r => r.filter((v, i) => G.dist(v, r[(i || r.length) - 1]) > .02).reverse())];
    }
    let holes = out.wood ? G.diff(I, G.soften(G.merge(out.wood), w / 2)).filter(r => Math.abs(G.area(r)) > 12) : G.inter(out, I);
    if (out.wood) holes = G.offset(G.offset(holes, .3), -.3);
    // ciò che resterebbe staccato cade con il ritaglio
    const all = G.diff(s, holes).filter(r => G.area(r) > 0 || -G.area(r) > least), main = all.reduce((a, r) => G.area(r) > G.area(a) ? r : a);
    return all.filter(r => r === main || G.area(r) < 0 && G.inside([main], r[0]) && !all.some(q => q !== main && G.area(q) > 0 && G.inside([q], r[0]))).map(r => r.filter((v, i) => G.dist(v, r[(i || r.length) - 1]) > .02)).filter(r => r.length > 2);
  }

  // Troppi fori rallentano il taglio e il programma: su grandi superfici il passo cresce. Il peso è il numero di fori per ogni quadrato di lato s
  const DENSE = { star: 3, bubbles: 2.6, leaves: 2, waves: 1.5, forest: 0, city: 0, open: 0 };
  function coarse(M, area, most = 2600) {
    const p = M.p, k = Math.sqrt(area * (DENSE[p.pattern] ?? 1.2) / most); if (k > Math.max(p.cell, 3 * p.thin)) { p.cell = Math.ceil(k); M.notes.push(['Passo del disegno portato a {0} mm: con questa misura i fori sarebbero troppi', p.cell]); }
  }
  // il controllo dei punti sottili usa il minimo generale: un traforo più fine è una scelta, e gli alberi lo sono sempre
  const fine = p => p.pattern === 'forest' || p.pattern !== 'open' && p.thin < p.wall + .01;

  /* ---- Avvio e chiusura del modello ---- */
  function start(p) { const M = new Kit.Model(p); M.unit = Math.max(p.height, p.diam); M.size = `${+p.diam.toFixed(1)}x${+p.height.toFixed(1)}`; M.lamp = { hang: p.mode === 'hang', hand: false, ties: 0 }; M.alerts = []; M.extra = []; return M; }
  // distanza minima fra la luce e il legno: bordi dei pezzi e, per le lastre in piedi, il punto più vicino all'asse
  function clearance(M, L, skip) {
    let best = 1 / 0; const hang = M.lamp.hang, behind = y => hang ? y > L.y1 - .1 : y < L.y0 + .1, far = (x, y, z) => Math.hypot(Math.max(0, Math.hypot(x, z) - L.r), Math.max(0, L.y0 - y, y - L.y1)), see = (...q) => { const d = far(...q) - M.T / 2; if (d < best) best = d; };
    for (const q of M.parts) {
      if (q === skip || q.group === 'leg') continue; const edge = q.frame.n, flat = Math.abs(edge[1]) > .999, f = q.frame, h = edge[0] ** 2 + edge[2] ** 2;
      // lastre che contengono l'asse, come le lamelle: lo spessore non avvicina il legno
      const radial = !flat && Math.abs(V.dot(edge, f.o)) < .01 && Math.abs(edge[1]) < .001, near = radial ? M.T / 2 : 0;
      for (const r of q.shape) r.forEach((v, i) => { const u = r[(i || r.length) - 1], n = Math.max(1, Math.ceil(G.dist(u, v) / 4)); for (let k = 1; k <= n; k++) { const c = Kit.to3(f, G.lerp(u, v, k / n)); if (behind(c[1])) continue; if (flat) { for (const s of [-1, 1]) { const d = far(c[0], c[1] + s * M.T / 2, c[2]); if (d < best) best = d; } } else { const d = far(...c) - M.T / 2 + near; if (d < best) best = d; } } });
      if (!flat && !radial) for (let y = L.y0; y <= L.y1; y += 5) { const k = (V.dot(edge, f.o) - edge[1] * y) / h, c = [edge[0] * k, y, edge[2] * k]; if (G.inside([q.shape.find(r => G.area(r) > 0)], Kit.to2(f, c))) see(...c); }
    }
    return Math.max(0, best);
  }
  // o: { carrier: piano che regge la luce, open: larghezza dell'apertura da cui si cambia la lampadina }
  // Parte elettrica e fissaggi da comprare
  function needs(M) {
    const { p } = M, { hang, ties } = M.lamp, socket = p.light === 'e27' || p.light === 'e14', o = [];
    if (socket) o.push(['Portalampada {0} con ghiera', [p.light.toUpperCase()], 1], ['Lampadina LED {0}, fino a {1} × {2} mm', [p.light.toUpperCase(), p.bulbD, p.bulbH], 1]);
    else o.push([p.light === 'disc' ? 'Modulo LED Ø {0} × {1} mm' : 'Lumino LED a batteria Ø {0} × {1} mm', [p.bulbD, p.bulbH], 1]);
    if (hang) o.push(['Kit da sospensione certificato, con serracavo e rosone', [], 1]); else if (socket) o.push(['Cavo certificato con spina, interruttore e serracavo', [], 1]);
    if (ties) o.push(['Fascetta larga al massimo {0} mm, oppure spago', [Math.max(1, p.tie - .5)], ties]);
    return o;
  }

  function finish(M, o) {
    const { p, T } = M, c = o.carrier, y = c.frame.o[1], hang = M.lamp.hang, L = M.light = hang ? { y0: y - T / 2 - p.bulbH, y1: y - T / 2, r: p.bulbD / 2 } : { y0: y + T / 2, y1: y + T / 2 + p.bulbH, r: p.bulbD / 2 };
    M.finish(); for (const q of M.parts) if (Math.abs(q.frame.n[1]) > .001 && Math.abs(q.frame.n[1]) < .999) q.box3 = [0, 1, 2].map(k => { let a = 1 / 0, b = -a; const f = q.frame, e = Math.abs(f.n[k]) * T / 2; for (const r of q.shape) for (const v of r) { const x = f.o[k] + v[0] * f.u[k] + v[1] * f.v[k]; if (x < a) a = x; if (x > b) b = x; } return [a - e, b + e]; });   // lastre inclinate: ingombro esatto
    const d = Math.floor(clearance(M, L, c) * 10) / 10, need = air(p), lo = Math.min(...M.parts.map(q => q.box3[1][0])), hi = Math.max(...M.parts.map(q => q.box3[1][1])), A = M.alerts, grams = M.parts.reduce((s, q) => s + q.area, 0) * T * .00065; M.air = d;
    A.push(d < need ? ['warn', 'Legno vicino alla luce', 'Restano {0} mm, ne servono almeno {1}: allarga la lampada o scegli una luce più piccola', d, need] : ['ok', 'Luce lontana dal legno', 'Almeno {0} mm di aria tutt\'intorno', d]);
    const past = hang ? lo - L.y0 : L.y1 - hi; if (past > 1) A.push(['warn', 'La luce sporge', 'Esce di {0} mm dalla lampada: aumenta l\'altezza o scegli una luce più bassa', Math.round(past)]);
    if (o.open < p.bulbD + 2) A.push(['note', 'Luce da montare prima', 'L\'apertura è di {0} mm: la lampadina non passa a lampada finita', Math.floor(o.open)]);
    if (hang && p.light === 'candle') A.push(['warn', 'Lumino in sospensione', 'Un lumino va appoggiato: scegli un portalampada o il formato da tavolo']);
    if (o.pierced && p.pattern !== 'open' && p.thin < p.wall + .01) A.push(['note', 'Traforo sottile', 'Le parti più sottili sono di {0} mm: maneggia le lastre con cura', p.thin]);
    A.push(['note', 'Solo luci a LED', 'Lampadine a incandescenza, alogene e candele vere possono incendiare il legno']);
    M.extra.push(['Peso del legno', Math.round(grams / 5) * 5, 'g']); M.tips = ['Controlla di avere tutti i pezzi e ordinali per numero.', o.hand ? 'Taglia le fascette a filo e gira le teste verso l\'interno: da fuori non si vedono.' : 'Prova ogni incastro a secco. Se è duro, passa la carta vetrata fine sui bordi della fessura: non forzare.', 'Usa solo luci a LED, con portalampada, cavo e serracavo certificati. Se non sei pratico, fai collegare la parte elettrica a un elettricista.', 'Misura il tuo portalampada prima di tagliare: il foro cambia da un modello all\'altro.', 'Nelle figure i pezzi da aggiungere sono colorati e staccati dalla loro posizione.'];
    M.needs = needs(M); return M;
  }

  /* ---- Campi della pagina ---- */
  const table = p => p.mode !== 'hang', LIGHT = { t: 'Luce', f: [{ k: 'source', l: 'Tipo di luce', menu: 1, preset: SOURCES, names: SOURCE_NAMES }, { k: 'lightHole', l: 'Foro per la luce', u: 'mm', a: 3, b: 70, s: .5, hint: 'Misura il collo filettato del tuo portalampada e aggiungi mezzo millimetro.' }, { k: 'bulbD', l: 'Diametro della luce', u: 'mm', a: 10, b: 130 }, { k: 'bulbH', l: 'Altezza della luce', u: 'mm', a: 5, b: 200 }, { k: 'under', l: 'Spazio sotto il piano della luce', u: 'mm', a: 0, b: 120, when: table, hint: 'Per il corpo del portalampada e il cavo.' }] };
  const MODE = { k: 'mode', l: 'Formato', seg: [['table', 'Da tavolo'], ['hang', 'A sospensione']] };
  const FORM = [{ k: 'form', l: 'Profilo', opts: forms }, { k: 'curve', l: 'Curvatura', u: '%', a: 0, b: 130, hint: 'A zero la forma diventa un cilindro.' }, { k: 'belly', l: 'Altezza della pancia', u: '%', a: 30, b: 70 }];
  const PIERCE = [{ k: 'pattern', l: 'Traforo', opts: patterns }, { k: 'cell', l: 'Passo del disegno', u: 'mm', a: 6, b: 60, when: p => p.pattern !== 'open' && p.pattern !== 'city' }, { k: 'thin', l: 'Parte più sottile', u: 'mm', a: 1, b: 6, s: .1, when: p => p.pattern !== 'open' }, { k: 'seed', l: 'Numero del disegno', a: 1, b: 999, when: p => PATTERNS[p.pattern] && PATTERNS[p.pattern][2] }];
  const def = { mode: 'table', base: 'no', height: 260, diam: 220, ...SOURCES.e27 };
  return { SOURCES, FORMS, PATTERNS, profile, atLeast, windows, drill, legs, pierce, coarse, fine, start, finish, clearance, reach, hub, air, round, LIGHT, MODE, FORM, PIERCE, def, UP, DOWN, TAU };
})();
