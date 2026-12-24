// Righelli, squadre e goniometri: un pezzo tagliato con la scala incisa.
// La posizione di ogni tacca è i * unità / divisioni, mai una somma di passi. Le tacche partono dal bordo nominale:
// il kerf sposta in fuori solo la linea di taglio, così il bordo finito resta dove comincia la scala.
const Righello = (() => {
  const G = Geo, IN = 25.4, P = Math.PI, EDGE = .3;

  /* ---- Scritte: le minuscole servono solo alle sigle cm, mm, in ---- */
  const curve = (x, y, r, a, b) => Array.from({ length: 11 }, (_, i) => { const t = a + (b - a) * i / 10; return [x + r * Math.cos(t), y + r * Math.sin(t)]; }), arch = x => [...curve(x + .19, .42, .19, P, 0), [x + .38, 0]];
  const LOW = { c: [.4, [curve(.3, .3, .3, .75, 2 * P - .75)]], m: [.76, [[[0, 0], [0, .61]], arch(0), arch(.38)]], n: [.38, [[[0, 0], [0, .61]], arch(0)]], i: [0, [[[0, 0], [0, .61]], [[0, .84], [0, .94]]]] };
  function word(text, small) {
    if (!small) return Testo.write(text);
    const lines = []; let x = 0; for (const ch of text) { const l = LOW[ch], g = l ? { w: l[0], lines: l[1] } : ch === ' ' ? { w: .1, lines: [] } : Testo.write(ch); g.lines.forEach(r => lines.push(r.map(q => [q[0] + x, q[1]]))); x += g.w + .24; } return { lines, w: x - .24 };
  }
  // scritta alta h centrata in c, ruotata di a
  const letter = (t, h, c, a) => t.lines.map(l => l.map(q => G.add(c, G.rot([(q[0] - t.w / 2) * h, (q[1] - .5) * h], a))));

  /* ---- Scale: mm per ogni numero, divisioni fra un numero e l'altro ---- */
  const level = (i, n) => { i %= n; if (!i) return 1; if (n === 50) return i % 10 ? i % 5 ? .5 : .66 : .8; if (i * 2 === n) return .8; return n === 20 && i % 2 ? .42 : .6; };
  const LEN = { 1: 1, 2: .82, 4: .66, 8: .52, 16: .42, 32: .33, 64: .26 }, gcd = (a, b) => b ? gcd(b, a % b) : a;
  function scale(p, k, num) {
    const kind = p[k]; if (kind === 'none') return null;
    if (kind === 'cm' || kind === 'mm') { const n = Math.round(10 / +p[k + 'M']); return { unit: 10, div: n, level: i => level(i, n), text: j => String(kind === 'cm' ? j : j * 10), sign: kind }; }
    if (kind === 'in') { const n = +p[k + 'I']; return { unit: IN, div: n, level: i => LEN[n / gcd(i % n || n, n)], text: String, sign: 'in' }; }
    if (kind === 'dec') { const n = +p[k + 'D']; return { unit: IN, div: n, level: i => level(i, n), text: String, sign: 'in' }; }
    // disegno in scala 1:r, numeri in metri: il valore fra due numeri è 1, 2 o 5 volte una potenza di dieci
    const r = p[k + 'R'], need = Math.max(8, num * 3), all = []; for (let e = -4; e < 5; e++) for (const m of [1, 2, 5]) all.push([m, e]);
    const [m, e] = all.find(([m, e]) => m * 10 ** (e + 3) / r >= need && (r < 34 || e >= 0)), unit = m * 10 ** (e + 3) / r;
    const n = ({ 1: [20, 10, 5, 2, 1], 2: [20, 10, 4, 2, 1], 5: [50, 10, 5, 1] })[m].find(n => unit / n >= .999) || 1;
    return { unit, div: n, level: i => level(i, n), text: j => String(+(j * m * 10 ** e).toFixed(4)), sign: `1:${r} m` };
  }

  /* ---- Una scala lungo un bordo: o = zero, d = verso, n = verso l'interno, a = inclinazione dei numeri ---- */
  // S raccoglie incisioni, zone occupate e posizioni delle tacche; safe è il pezzo ristretto di poco
  const extent = (w, h, a, d) => { const c = Math.abs(Math.cos(a) * d[0] + Math.sin(a) * d[1]), s = Math.abs(Math.cos(a) * d[1] - Math.sin(a) * d[0]); return w * c + h * s; };
  const space = num => Math.max(.6, num * .32);
  const last = (s, L) => Math.floor(L * s.div / s.unit + 1e-6);
  const widest = (s, L) => { if (s.for !== L) { s.for = L; s.wide = 0; for (let j = Math.floor(last(s, L) / s.div); j >= 0; j--) s.wide = Math.max(s.wide, word(s.text(j)).w); } return s.wide; };
  const depth = (s, L, o) => !s ? 0 : o.num ? o.tick + space(o.num) + extent(widest(s, L) * o.num, o.num, o.a, o.n) : o.tick;
  function graduate(S, s, L, o) {
    const { d, n, num } = o, at = (x, h) => G.add(o.o, G.add(G.mul(d, x), G.mul(n, h))), i1 = last(s, L), i0 = o.center ? -i1 : 0, deep = depth(s, L, o), pos = [], mine = S.zones.length;
    for (let i = i0; i <= i1; i++) {
      const x = i * s.unit / s.div; let len = o.tick * s.level(Math.abs(i)); if (o.mitre) len = Math.min(len, x - .4); if (len < .5) continue;
      const free = G.intervals(S.safe, at(x, 0), n).find(v => v[1] > EDGE); if (!free || free[0] > EDGE + .003) continue;
      len = Math.min(len, free[1]); if (len < .5) continue; S.marks.push([at(x, 0), at(x, len)]); pos.push(x);
    }
    S.ticks.push({ step: s.unit / s.div, pos, o: o.o, d }); S.zones.push(G.merge([[at(o.center ? -L : 0, -1), at(L, -1), at(L, deep + .5), at(o.center ? -L : 0, deep + .5)]])[0]);
    if (!num) return;
    const wide = extent(widest(s, L) * num, num, o.a, d) + Math.max(.8, num * .35), every = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(k => k * s.unit >= wide) || 1000, put = [];
    const write = (t, x) => {                    // vicino alle estremità il numero rientra quanto basta
      const w = extent(t.w * num, num, o.a, d) / 2, h = extent(t.w * num, num, o.a, n), lo = (o.lo ?? -1e9) + w + .7, hi = (o.hi ?? 1e9) - w - .7, y = G.clamp(x, lo, hi); if (Math.abs(y - x) > w + .8) return null;
      const top = o.tick + space(num); if (o.mitre && y - w < top + h) return null;
      const l = letter(t, num, at(y, top + h / 2), o.a); return l.flat().every(q => G.inside(S.safe, q)) ? { l, a: y - w, b: y + w } : null;
    };
    for (let j = Math.ceil(i0 / s.div / every) * every; j * s.div <= i1; j += every) { const r = write(word(s.text(Math.abs(j))), j * s.unit); if (r) { S.marks.push(...r.l); S.boxes.push([at(r.a, 0), at(r.b, 0)]); put.push(r); } }
    for (const r of [put[0], put.at(-1)]) if (r) S.zones.push(G.merge([[at(r.a - .3, 0), at(r.b + .3, 0), at(r.b + .3, deep + .5), at(r.a - .3, deep + .5)]])[0]);   // i numeri estremi sporgono dalla scala
    if (!o.sign || !put.length) return; const sign = word(s.sign, true);
    if (extent(sign.w * num, num, o.a, n) <= deep - o.tick - space(num) + .01) for (let i = 1; i < put.length; i++) { const r = write(sign, (put[i - 1].b + put[i].a) / 2); if (r && r.a - put[i - 1].b > num * .3 && put[i].a - r.b > num * .3) { S.marks.push(...r.l); return; } }
    // non entra fra due numeri: va in una seconda riga lungo il bordo, quando si sa che cosa c'è sul bordo opposto
    const w = sign.w * num / 2, h = num, turn = Math.abs(Math.cos(o.a) * d[0] + Math.sin(o.a) * d[1]) > .5 ? o.a : o.a - P / 2, z = put.reduce((a, b) => Math.abs(b.b + b.a) < Math.abs(a.b + a.a) ? b : a), x = o.center ? (z.a + z.b) / 2 : z.a + w, y = deep + space(num) + h / 2, own = S.zones.slice(mine);
    S.later.push(() => { const l = letter(sign, num, at(x, y), turn), out = l.flat(); if (!out.every(q => G.inside(S.safe, q) && !S.zones.some(r => !own.includes(r) && G.inside([r], q)))) return 0; S.marks.push(...l); S.zones.push(G.merge([[at(x - w - .5, deep), at(x + w + .5, deep), at(x + w + .5, y + h / 2 + .5), at(x - w - .5, y + h / 2 + .5)]])[0]); return y + h / 2; });
  }
  const below = S => { let y = 0; for (const f of S.later) { const v = f(); y = Math.max(y, v); if (!v) S.unsigned = true; } return y; };

  /* ---- Foro e scritta: solo dove non c'è già qualcosa ---- */
  const near = (s, q) => { let best = null, m = 1 / 0; if (G.inside(s, q)) return q; for (const r of s) r.forEach((b, i) => { const a = r[(i || r.length) - 1], d = G.sub(b, a), l = G.dot(d, d), v = l ? G.lerp(a, b, G.clamp(G.dot(G.sub(q, a), d) / l, 0, 1)) : a, k = G.dist(v, q); if (k < m) { m = k; best = v; } }); return best; };
  const room = (shape, S) => { const s = S.ring ? G.diff(shape, S.ring) : shape; return S.zones.length ? G.diff(s, G.merge(S.zones)) : s; };
  const spot = (free, dia, to) => { const s = G.offset(free, -(dia / 2 + 2.5)); return s.length ? near(s, to) : null; };
  function caption(M, S, free, p, spots) {
    const text = (p.text || '').trim(); if (!text) return; const t = Testo.write(text), region = G.offset(free, -.8); let best = null;
    for (const [c, a = 0] of spots) for (let h = p.textSize; h >= 1.5 && (!best || h > best.h + .01); h *= .94) {
      const w = t.w * h / 2, k = h / 2 + (/[^\x00-\x7f]/.test(text) ? h * .15 : 0), n = Math.max(6, Math.ceil(w)), box = []; for (let i = 0; i <= n; i++) for (const y of [-k, 0, k]) box.push(G.add(c, G.rot([-w + 2 * w * i / n, y], a)));
      if (region.length && box.every(q => G.inside(region, q))) { best = { h, c, a }; break; }
    }
    if (!best) { M.notes.push(['Non c\'è posto per il testo: accorcialo o allarga il pezzo']); return; }
    S.marks.push(...letter(t, best.h, best.c, best.a)); if (best.h < p.textSize * .93) M.notes.push(['Testo ridotto a {0} mm per starci', +best.h.toFixed(1)]);
  }
  // Poligono con ogni vertice raccordato dal suo raggio
  function rounded(pts, radii) {
    return pts.flatMap((v, i) => {
      const r = radii[i]; if (!(r > .01)) return [v]; const n = pts.length, a = G.unit(G.sub(pts[(i + n - 1) % n], v)), b = G.unit(G.sub(pts[(i + 1) % n], v)), h = Math.acos(G.clamp(G.dot(a, b), -1, 1)) / 2;
      const c = G.add(v, G.mul(G.unit(G.add(a, b)), r / Math.sin(h))), s = G.add(v, G.mul(a, r / Math.tan(h))), e = G.add(v, G.mul(b, r / Math.tan(h))), a0 = Math.atan2(s[1] - c[1], s[0] - c[0]); let da = Math.atan2(e[1] - c[1], e[0] - c[0]) - a0; while (da < 0) da += 2 * P; while (da > 2 * P) da -= 2 * P; if (da > P) da -= 2 * P;
      return G.arc(c, r, a0, a0 + da);
    }).filter((v, i, l) => G.dist(v, l[(i || l.length) - 1]) > 1e-3);   // due archi che si toccano hanno un punto in comune
  }
  const fresh = shape => ({ marks: [], zones: [], ticks: [], boxes: [], later: [], ring: null, safe: G.offset(shape, -EDGE, 'miter') }), pierce = (c, d) => G.circle(c, d / 2).reverse();
  const sizes = (M, p, k) => { if (k < .995) M.notes.push(['Tacche e numeri ridotti al {0}% per starci', Math.round(k * 100)]); const num = p.numOn ? p.num * k : 0; if (num && num < 1.2) M.notes.push(['Numeri tralasciati: non c\'è altezza per cifre leggibili']); return { tick: p.tick * k, num: num < 1.2 ? 0 : num }; };

  // Fine comune: incisioni e contorno si rimettono dopo, perché il motore tiene le prime lontane dai bordi e semplifica il secondo
  function close(M, S, parts, size) {
    if (S.unsigned) M.notes.push(['Non c\'è posto per la sigla dell\'unità']);
    const mine = parts.map(q => [q.marks, q.shape]); parts.forEach(q => q.marks = []); M.wall = 1.5; M.finish();
    parts.forEach((q, i) => [q.marks, q.shape] = mine[i]); const fine = S.ticks.filter(t => t.pos.length).map(t => t.step), step = fine.length ? Math.min(...fine) : 0;
    M.ruler = { step, edge: !!M.edge, count: S.ticks.reduce((n, t) => n + t.pos.length, 0) + (M.angles || 0), ticks: S.ticks }; M.size = size;
    M.extra = [...(M.ruler.count ? [['Tacche incise', String(M.ruler.count)]] : []), ...(step ? [['Passo più fine', Math.round(step * 1000) / 1000, 'mm']] : []), ...(M.deg ? [['Passo degli angoli', M.deg + '°']] : [])]; return M;
  }
  const single = (M, S, shape, name, id) => { const q = M.part({ id, name, group: 'ruler', shape, noNum: true, frame: M.flat(M.T / 2), marks: S.marks }); M.step(name, 'Il pezzo è pronto appena tagliato.', [{ part: q, dir: [0, -1, 0] }]); return [q]; };

  /* =================== RIGHELLO DRITTO =================== */
  function straight(p) {
    const M = new Kit.Model(p), L = p.meas === 'in' ? p.inches * IN : p.length, H = p.width, center = p.zero === 'center', edge = M.edge = p.zero === 'edge', side = p.numTurn === 'side' ? P / 2 : 0;
    const top = scale(p, 'top', p.num), bot = scale(p, 'bot', p.num), run = center ? L / 2 : L, turned = p.botTurn && !!bot, rt = p.topRev, rb = p.botRev !== turned, fwd = center || top && !rt || bot && !rb || !top && !bot, bwd = !center && (top && rt || bot && rb);
    const need = k => { const o = { tick: p.tick * k, num: p.numOn ? p.num * k : 0, a: side, n: [0, 1] }; return depth(top, run, o) + depth(bot, run, o) + (top && bot ? 1 : .8); };
    let k = 1; while (need(k) > H && k > .1) k *= .97; const z = sizes(M, p, k), dt = depth(top, run, { ...z, a: side, n: [0, 1] }), db = depth(bot, run, { ...z, a: side, n: [0, 1] });
    if (!top && !bot) M.notes.push(['Nessuna scala: scegli un\'unità per almeno un bordo']);
    let lm = center ? p.m0 : fwd ? edge ? 0 : p.m0 : p.m1, rm = center ? p.m0 : bwd ? edge ? 0 : p.m0 : p.m1; const right = center || !bwd || !edge && fwd, held = fwd && bwd && edge; // estremità libera: quella senza lo zero
    const grow = v => { if (right) rm = Math.max(rm, v); else lm = Math.max(lm, v); }, dia = p.holeOn ? p.hole : 0;
    if (p.round) { if (held) M.notes.push(['Lo zero è su entrambe le estremità: restano dritte']); else grow(H / 2); }
    let shape, S, free, hole = null;
    for (let turn = 0; turn < 2; turn++) {
      const W = lm + L + rm, rl = Math.min(p.radius, lm, H / 2), rr = Math.min(p.radius, rm, H / 2), big = H / 2, a = p.round && !held && !right ? big : rl, b = p.round && !held && right ? big : rr;
      shape = [rounded([[0, 0], [W, 0], [W, H], [0, H]], [a, b, b, a])]; S = fresh(shape);
      const lay = (s, y, n, rev, a) => s && graduate(S, s, run, { ...z, o: [center ? lm + L / 2 : rev ? lm + L : lm, y], d: [rev ? -1 : 1, 0], n, a, center, lo: center ? -L / 2 - lm : rev ? -rm : -lm, hi: center ? L / 2 + rm : L + (rev ? lm : rm), sign: p.signOn });
      lay(top, H, [0, -1], rt && !center, side); lay(bot, 0, [0, 1], rb && !center, side + (turned ? P : 0)); below(S); free = room(shape, S);
      if (!dia || (hole = spot(free, dia, [p.round && !held ? right ? W - Math.min(H / 2, dia / 2 + 6) : Math.min(H / 2, dia / 2 + 6) : right ? W : 0, p.round && !held ? H / 2 : (H - dt + db) / 2]))) break;
      if (held || turn || dia + 5 > H - .5) { M.notes.push(['Non c\'è posto per il foro']); break; }
      grow(dia + 6); M.notes.push(['Margine finale portato a {0} mm per il foro', dia + 6]);
    }
    const W = lm + L + rm; if (hole) { shape.push(pierce(hole, dia)); free = G.diff(free, [G.circle(hole, dia / 2 + 1)]); }
    const cut = hole && hole[0] > W / 2 ? hole[0] - dia / 2 : W, from = hole && hole[0] < W / 2 ? hole[0] + dia / 2 : 0; caption(M, S, free, p, [[[W / 2, (H - dt + db) / 2]], [[(from + cut) / 2, (H - dt + db) / 2]]]);
    M.unit = Math.max(W, H); const size = `${+L.toFixed(1)}x${+H.toFixed(1)}`, parts = p.split ? pieces(M, S, shape, W, H, hole && [hole[0], dia / 2], p) : null;
    return close(M, S, parts || single(M, S, shape, 'Righello', 'ruler'), size);
  }
  // Righello più lungo della macchina: pezzi uniti a coda di rondine. Le spalle si toccano senza gioco, altrimenti la scala si allungherebbe.
  function pieces(M, S, shape, W, H, hole, p) {
    const tail = G.clamp(H * .32, 4, 14), count = Math.ceil(W / (p.piece - tail - 6)); if (count < 2) return null;
    const X = S.ticks.flatMap(t => t.pos.map(x => t.o[0] + t.d[0] * x)).sort((a, b) => a - b), cuts = [];
    for (let i = 1; i < count; i++) {
      let best = null; const x0 = W * i / count;
      for (let s = -60; s <= 60; s++) { const x = x0 + s / 20; let m = 2; for (const v of X) m = Math.min(m, Math.abs(v - x)); for (const [a, b] of S.boxes) if (x > Math.min(a[0], b[0]) - .3 && x < Math.max(a[0], b[0]) + .3) m -= 1; if (hole && Math.abs(hole[0] - x - tail / 2) < hole[1] + tail / 2 + 2) m -= 9; if (!best || m > best.m + 1e-6) best = { m, x }; }
      cuts.push(best.x);
    }
    const pin = x => [[x - .5, H / 2 - H * .14], [x, H / 2 - H * .14], [x + tail, H / 2 - H * .23], [x + tail, H / 2 + H * .23], [x, H / 2 + H * .14], [x - .5, H / 2 + H * .14]], list = [];
    for (let i = 0; i < count; i++) {
      let s = G.inter(shape, [G.rect(i ? cuts[i - 1] : -1, -1, i < count - 1 ? cuts[i] : W + 1, H + 1)]); if (i < count - 1) s = G.union(s, [pin(cuts[i])]); if (i) s = G.diff(s, G.offset([pin(cuts[i - 1])], p.fit, 'miter'));
      list.push(M.part({ id: 'ruler' + i, name: 'Pezzo {0} di {1}', args: [i + 1, count], group: 'ruler', shape: s, noNum: true, frame: M.flat(M.T / 2), marks: G.clipLines(S.marks, s), ex: [(i - (count - 1) / 2) * .06, 0, 0] }));
      if (i) M.joints.push({ type: 'glue', a: list[i - 1], b: list[i], area: H * M.T });
    }
    M.step('Unisci i pezzi', 'Lavora su un piano, contro una guida dritta. Inserisci ogni coda di rondine dall\'alto e spingi finché le spalle si toccano: così la scala continua esatta. Una goccia di colla la rende definitiva.', list.map(part => ({ part, dir: [0, -1, 0] }))); return list;
  }

  /* =================== SQUADRE =================== */
  function square(p) {
    const M = new Kit.Model(p), L = p.length, ell = p.shape === 'ell', V = ell ? p.short : p.shape === '45' ? L : L / Math.sqrt(3), hor = scale(p, 'hor', p.num), ver = scale(p, 'ver', p.num); M.edge = true;
    // il lato verticale ha i numeri dritti, quindi occupano la loro larghezza
    const wants = k => { const o = { tick: p.tick * k, num: p.numOn ? p.num * k : 0, a: 0 }; return Math.max(depth(hor, L, { ...o, n: [0, 1] }), depth(ver, V, { ...o, n: [1, 0] })); }, most = ell ? p.arm - 1 : Math.min(L, V) * .22;
    let k = 1; while (wants(k) > most && k > .1) k *= .97; const z = sizes(M, p, k), deep = wants(k), pts = ell ? [[0, 0], [L, 0], [L, p.arm], [p.arm, p.arm], [p.arm, V], [0, V]] : [[0, 0], [L, 0], [0, V]], r = Math.min(p.radius, (ell ? p.arm : V) / 3);
    const shape = [rounded(pts, ell ? [0, r, r, 0, r, r] : [0, r, r])], S = fresh(shape);
    if (hor) graduate(S, hor, L, { ...z, o: [0, 0], d: [1, 0], n: [0, 1], a: 0, mitre: true, sign: p.signOn }); if (ver) graduate(S, ver, V, { ...z, o: [0, 0], d: [0, 1], n: [1, 0], a: 0, mitre: true, sign: p.signOn });
    if (!hor && !ver) M.notes.push(['Nessuna scala: scegli un\'unità per almeno un bordo']);
    const row = below(S), band = Math.max(Math.max(deep, row) + 2.5, Math.min(L, V) * .13); let win = null;
    if (!ell && p.window) { win = G.soften(G.offset([pts], -band, 'miter'), 2); if (!win.length || G.areaOf(win) < 150) { win = null; M.notes.push(['Pezzo troppo piccolo per l\'apertura interna']); } }
    let body = win ? G.diff(shape, win) : shape, free = room(body, S), hole = null;
    if (p.holeOn) { hole = spot(free, p.hole, ell ? [L, p.arm] : [L * .4, V * .6]); if (hole) { body = G.diff(body, [G.circle(hole, p.hole / 2)]); free = G.diff(free, [G.circle(hole, p.hole / 2 + 1)]); } else M.notes.push(['Non c\'è posto per il foro']); }
    const h = Math.hypot(L, V), inr = (L + V - h) / 2, mid = f => G.add(G.lerp([0, V], [L, 0], f), G.mul([-V / h, -L / h], band / 2)), lie = -Math.atan2(V, L);
    caption(M, S, free, p, ell ? [[[L / 2, (deep + p.arm) / 2]], [[(L + deep) / 2, (deep + p.arm) / 2]], [[L * .4, (deep + p.arm) / 2]]] : win ? [.5, .6, .4, .68].map(f => [mid(f), lie]) : [[[inr, inr]], [[L * .33, deep + (V - deep) * .3]]]);
    M.unit = Math.max(L, V); return close(M, S, single(M, S, body, 'Squadra', 'square'), `${+L.toFixed(1)}x${+V.toFixed(1)}`);
  }

  /* =================== GONIOMETRI =================== */
  function protractor(p) {
    const M = new Kit.Model(p), R = p.rad, full = p.shape === 'full', low = full ? 0 : p.low, r = Math.min(p.radius, low / 2), arc = R * P / 180;
    let shape = [full ? G.circle([0, 0], R, R, .002) : low > .01 ? [...G.arc([0, 0], R, 0, P), ...rounded([[-R, 0], [-R, -low], [R, -low], [R, 0]], [0, r, r, 0]).slice(1, -1)] : G.arc([0, 0], R, 0, P)]; const S = fresh(shape), rows = p.double ? 2 : 1;
    const k = Math.min(1, R * .42 / (p.tick + rows * (p.num * 1.32 + .3))), z = sizes(M, p, k), gap = space(z.num), deg = p.fine === 'auto' ? [.5, 1, 2, 5].find(d => d * arc >= .85) || 5 : +p.fine, per = Math.round(1 / deg * 10), end = full ? 360 : 180;
    const inner = R - z.tick - (z.num ? rows * (z.num + gap) : 0), turn = g => full && p.compass ? P / 2 - G.rad(g) : G.rad(g), on = (a, q) => [q * Math.cos(a), q * Math.sin(a)];
    M.edge = !full && low <= EDGE; M.deg = deg; M.angles = 0;
    for (let i = 0; full ? i * deg < end : i * deg <= end; i++) {
      const g = i * deg, a = turn(g), len = z.tick * (g % 10 === 0 ? 1 : g % 5 === 0 ? .8 : g % 1 === 0 ? .58 : .4); if (!full && low <= EDGE && (g === 0 || g === 180)) continue;   // base al bordo: lo zero è il taglio
      S.marks.push([on(a, R), on(a, R - len)]); M.angles++;
    }
    const wide = z.num * Testo.write('360').w + z.num * .5, every = [10, 20, 30, 45, 90].find(g => G.rad(g) * (inner + (rows - 1) * (z.num + gap)) >= wide && (g !== 20 || !full)) || 90;
    if (z.num) for (let g = 0; full ? g < end : g <= end; g += every) for (let j = 0; j < rows; j++) {
      const a = turn(g), l = letter(Testo.write(String(j ? end - g : g)), z.num, on(a, R - z.tick - gap - z.num / 2 - j * (z.num + gap)), a - P / 2); if (l.flat().every(q => G.inside(S.safe, q))) S.marks.push(...l);
    }
    S.ring = G.diff([G.circle([0, 0], R + 1)], [G.circle([0, 0], inner - .8)]); if (!full) S.ring = G.inter(S.ring, [G.rect(-R - 1, -z.num, R + 1, R + 1)]);
    // riferimento: linea 0-180 e centro
    const dot = p.pinOn && (full || low >= p.pin / 2 + 1.5) ? p.pin : 0, c = Math.max(4, dot * 2), gapc = dot ? dot / 2 + .6 : 0, reach = Math.max(c, inner - 2), sides = full ? [0, P / 2, P, 1.5 * P] : low > EDGE ? [0, P / 2, P] : [P / 2];
    const bar = Math.max(5, dot / 2 + 3); for (const a of sides) S.marks.push([on(a, gapc), on(a, Math.abs(Math.sin(a)) > .5 ? Math.min(c, p.window ? bar - 1 : c) : reach)]);
    S.zones.push(G.rect(-reach, -.6, reach, .6), G.circle([0, 0], c + .5));
    let win = null, free0; if (p.window) { win = G.soften(G.diff([G.circle([0, 0], inner - 2.5)], [G.rect(-R - 1, full ? -bar : -R - 1, R + 1, bar)]), 2); if (!win.length || G.areaOf(win) < 150) { win = null; M.notes.push(['Pezzo troppo piccolo per l\'apertura interna']); } }
    const foot = full ? null : scale(p, 'foot', p.num), fo = { ...z, a: 0, n: [0, 1] };
    if (foot) { let q = 1; while (depth(foot, R, { ...fo, tick: z.tick * q, num: z.num * q }) > low - Math.max(1.2, dot / 2 + .8, z.num * .9 + .8) && q > .3) q *= .97; const num = z.num * q; if (q <= .3 || p.numOn && num < 1.2) M.notes.push(['Base troppo bassa per il righello']); else graduate(S, foot, R - Math.max(r, 2), { ...fo, tick: z.tick * q, num, o: [0, -low], d: [1, 0], center: true, lo: -R, hi: R, sign: p.signOn }); }
    below(S); if (win) shape = G.diff(shape, win); if (dot) shape = G.diff(shape, [G.circle([0, 0], dot / 2)]); free0 = room(shape, S); let hole = null;
    if (p.holeOn) { hole = spot(free0, p.hole, [0, inner]); if (hole) { shape = G.diff(shape, [G.circle(hole, p.hole / 2)]); free0 = G.diff(free0, [G.circle(hole, p.hole / 2 + 1)]); } else M.notes.push(['Non c\'è posto per il foro']); }
    caption(M, S, free0, p, [[[0, R * .4]], [[0, R * .3]], [[0, -low / 2]], [[0, -R * .35]]]); M.unit = 2 * R;
    return close(M, S, single(M, S, shape, full ? 'Goniometro da 360°' : 'Goniometro da 180°', 'protractor'), `${full ? 360 : 180}_r${+R.toFixed(1)}`);
  }

  /* ---- Campi ---- */
  const UNITS = [['none', 'Nessuna'], ['cm', 'Centimetri'], ['mm', 'Millimetri'], ['in', 'Pollici, frazioni'], ['dec', 'Pollici, decimali'], ['scale', 'In scala, metri']], metric = p => k => p[k] === 'cm' || p[k] === 'mm';
  const marks = (k, more = []) => [{ k, l: 'Scala', opts: UNITS }, { k: k + 'M', l: 'Divisione più fine', opts: [['0.5', '0,5 mm'], ['1', '1 mm'], ['2', '2 mm'], ['5', '5 mm'], ['10', '10 mm']], when: p => metric(p)(k) }, { k: k + 'I', l: 'Divisione più fine', opts: [2, 4, 8, 16, 32, 64].map(n => [String(n), `1/${n} di pollice`]), when: p => p[k] === 'in' }, { k: k + 'D', l: 'Divisione più fine', opts: [10, 20, 50].map(n => [String(n), `1/${n} di pollice`]), when: p => p[k] === 'dec' }, { k: k + 'R', l: 'Rapporto 1 :', a: 1, b: 5000, sb: 200, when: p => p[k] === 'scale' }, ...more];
  const start = (k, kind, more = {}) => ({ [k]: kind, [k + 'M']: '1', [k + 'I']: '16', [k + 'D']: '10', [k + 'R']: 100, ...more });
  const signs = more => ({ t: 'Tacche e numeri', f: [{ k: 'tick', l: 'Tacca più lunga', u: 'mm', a: 2, b: 20, s: .5 }, { k: 'numOn', l: 'Numeri', sw: 1 }, { k: 'num', l: 'Altezza dei numeri', u: 'mm', a: 1.5, b: 12, s: .1, en: 'numOn' }, ...more, { k: 'signOn', l: 'Sigla dell\'unità', sw: 1 }] });
  const extras = { t: 'Foro e scritta', f: [{ k: 'holeOn', l: 'Foro per appenderlo', sw: 1 }, { k: 'hole', l: 'Diametro del foro', u: 'mm', a: 2, b: 15, s: .5, en: 'holeOn' }, { k: 'text', l: 'Testo inciso', text: 1 }, { k: 'textSize', l: 'Altezza del testo', u: 'mm', a: 1.5, b: 30, s: .5, hint: 'Foro e testo vanno nello spazio lasciato libero dalle scale. Il testo si riduce da solo se non ci sta.' }] };
  const look = { tick: 6, numOn: true, num: 2.8, signOn: true, holeOn: false, hole: 5, text: '', textSize: 6, base: 'no' };
  const def = { meas: 'mm', length: 300, inches: 12, width: 35, zero: 'margin', m0: 5, m1: 5, radius: 3, round: false, ...start('top', 'cm', { topRev: false }), ...start('bot', 'none', { botRev: false, botTurn: false }), numTurn: 'flat', split: false, piece: 280, fit: .05, ...look };
  const only = o => ({ meas: 'mm', length: 300, inches: 12, width: 35, zero: 'margin', m0: 5, m1: 5, round: false, holeOn: false, top: 'cm', topM: '1', topRev: false, bot: 'none', botRev: false, botTurn: false, tick: 6, num: 2.8, split: false, ...o });
  const READY = { school: only({}), both: only({ width: 40, bot: 'in', botI: '16' }), edge: only({ zero: 'edge', m1: 6 }), inch: only({ meas: 'in', width: 30, top: 'in', topI: '32', bot: 'in', botI: '16', botTurn: true }), kids: only({ length: 150, width: 34, m0: 8, m1: 22, round: true, holeOn: true, hole: 7, topM: '5', tick: 8, num: 4.4 }), middle: only({ zero: 'center' }), plan: only({ width: 40, top: 'scale', topR: 100, bot: 'scale', botR: 50 }), rail: only({ length: 250, width: 40, top: 'scale', topR: 87, bot: 'scale', botR: 160 }), metre: only({ length: 1000, width: 40, bot: 'in', botI: '16', split: true, piece: 280 }) };
  const NAMES = { school: 'Scuola, 30 cm', both: 'Centimetri e pollici', edge: 'Zero sul bordo', inch: 'Pollici, 12 in', kids: 'Per bambini, 15 cm', middle: 'Zero al centro', plan: 'Scalimetro 1:100 e 1:50', rail: 'Modellismo 1:87 e 1:160', metre: 'Un metro, a pezzi' }, both = p => p.top !== 'none' || p.bot !== 'none', view = [0, 1.22];

  Modelli.add({
    id: 'righello', page: 'ruler', ord: 1, name: 'Righello', file: 'righello', plate: '', view, build: straight, def, icon: '<path d="M2 10h26v10H2z"/><path d="M5 10v5M8 10v3M11 10v3M14 10v5M17 10v3M20 10v3M23 10v5"/>',
    fields: [
      { t: 'Righello', f: [{ k: 'ready', l: 'Modelli pronti', menu: 1, preset: READY, names: NAMES }, { k: 'meas', l: 'Lunghezza della scala in', seg: [['mm', 'Millimetri'], ['in', 'Pollici']] }, { k: 'length', l: 'Lunghezza della scala', u: 'mm', a: 20, b: 2000, sb: 600, when: p => p.meas === 'mm' }, { k: 'inches', l: 'Lunghezza della scala', u: 'in', a: 1, b: 78, sb: 24, s: .5, when: p => p.meas === 'in' }, { k: 'width', l: 'Larghezza', u: 'mm', a: 10, b: 120, sb: 80, s: .5 }] },
      { t: 'Zero ed estremità', f: [{ k: 'zero', l: 'Posizione dello zero', seg: [['margin', 'Dopo un margine'], ['edge', 'Sul bordo'], ['center', 'Al centro']] }, { k: 'm0', l: 'Margine prima dello zero', u: 'mm', a: 1, b: 60, sb: 30, s: .5, when: p => p.zero !== 'edge' }, { k: 'm1', l: 'Margine dopo la fine', u: 'mm', a: 0, b: 60, sb: 30, s: .5, when: p => p.zero !== 'center' }, { k: 'radius', l: 'Raggio degli angoli', u: 'mm', a: 0, b: 40, sb: 15, s: .5 }, { k: 'round', l: 'Estremità tonda', sw: 1, hint: 'Il raggio non supera mai il margine, così nessuna tacca cade nella curva e lo zero sul bordo ha lo spigolo vivo.' }] },
      { t: 'Bordo superiore', f: marks('top', [{ k: 'topRev', l: 'Numera da destra', sw: 1, when: p => p.top !== 'none' && p.zero !== 'center' }]) },
      { t: 'Bordo inferiore', f: marks('bot', [{ k: 'botRev', l: 'Numera da destra', sw: 1, when: p => p.bot !== 'none' && p.zero !== 'center' }, { k: 'botTurn', l: 'Da leggere capovolto', sw: 1, when: p => p.bot !== 'none', hint: 'La scala si legge girando il righello: numeri capovolti e zero dall\'altra parte.' }]) },
      signs([{ k: 'numTurn', l: 'Verso dei numeri', seg: [['flat', 'Orizzontali'], ['side', 'Verticali']] }]), extras,
      { t: 'Righello lungo', sw: 'split', f: [{ k: 'piece', l: 'Pezzo più lungo', u: 'mm', a: 80, b: 1500, sb: 600, en: 'split' }, { k: 'fit', l: 'Gioco dell\'incastro', u: 'mm', a: 0, b: .4, s: .01, en: 'split', hint: 'Per righelli più lunghi della macchina: pezzi uniti a coda di rondine. Il gioco è solo sui fianchi, la scala non si sposta.' }] }]
  });
  Modelli.add({
    id: 'squadra', page: 'ruler', ord: 2, name: 'Squadra', file: 'squadra', plate: '', view, build: square, icon: '<path d="M5 4v21h21z"/><path d="M10 15.500V20h4.500z"/><path d="M9 25v-2M13 25v-2M17 25v-2M5 21h2M5 17h2M5 13h2"/>',
    def: { shape: '45', length: 160, short: 120, arm: 35, radius: 1, window: true, ...start('hor', 'cm'), ...start('ver', 'cm'), ...look },
    fields: [
      { t: 'Squadra', f: [{ k: 'shape', l: 'Forma', seg: [['45', '45°'], ['60', '30° e 60°'], ['ell', 'A L']] }, { k: 'length', l: 'Lato orizzontale', u: 'mm', a: 60, b: 800, sb: 400 }, { k: 'short', l: 'Lato verticale', u: 'mm', a: 50, b: 800, sb: 400, when: p => p.shape === 'ell' }, { k: 'arm', l: 'Larghezza dei bracci', u: 'mm', a: 14, b: p => Math.min(100, Math.floor(Math.min(p.length, p.short) * .6)), s: .5, when: p => p.shape === 'ell' }, { k: 'window', l: 'Apertura interna', sw: 1, when: p => p.shape !== 'ell' }, { k: 'radius', l: 'Raggio degli angoli', u: 'mm', a: 0, b: 10, s: .5, hint: 'L\'angolo retto resta vivo: è lo zero delle due scale.' }] },
      { t: 'Scala orizzontale', f: marks('hor') }, { t: 'Scala verticale', f: marks('ver') }, signs([]), extras]
  });
  Modelli.add({
    id: 'goniometro', page: 'ruler', ord: 3, name: 'Goniometro', file: 'goniometro', plate: '', view, build: protractor, icon: '<path d="M3 23V20a12 12 0 0 1 24 0v3z"/><path d="M15 8v3M6.500 11.500l2 2M23.500 11.500l-2 2M3 20h3M27 20h-3M13 20h4M15 18.500v3"/>',
    def: { shape: 'half', rad: 75, low: 15, radius: 3, fine: 'auto', double: true, compass: false, window: false, pinOn: true, pin: 1.5, ...start('foot', 'cm'), ...look },
    fields: [
      { t: 'Goniometro', f: [{ k: 'shape', l: 'Forma', seg: [['half', '180°'], ['full', '360°']] }, { k: 'rad', l: 'Raggio', u: 'mm', a: 30, b: 300, sb: 150 }, { k: 'low', l: 'Altezza della base', u: 'mm', a: 0, b: 50, sb: 30, s: .5, when: p => p.shape === 'half' }, { k: 'radius', l: 'Raggio degli angoli', u: 'mm', a: 0, b: 20, sb: 10, s: .5, when: p => p.shape === 'half' }, { k: 'window', l: 'Apertura interna', sw: 1 }, { k: 'pinOn', l: 'Foro al centro', sw: 1 }, { k: 'pin', l: 'Diametro del centro', u: 'mm', a: .5, b: 8, s: .1, en: 'pinOn' }] },
      { t: 'Scala degli angoli', f: [{ k: 'fine', l: 'Divisione più fine', opts: [['auto', 'Automatica'], ['0.5', '0,5 gradi'], ['1', '1 grado'], ['2', '2 gradi'], ['5', '5 gradi']] }, { k: 'double', l: 'Seconda fila al contrario', sw: 1 }, { k: 'compass', l: 'Come una bussola', sw: 1, when: p => p.shape === 'full', hint: 'Zero in alto e numeri in senso orario.' }] },
      { t: 'Righello alla base', f: marks('foot').map(f => ({ ...f, when: p => p.shape === 'half' && (!f.when || f.when(p)) })) }, signs([]), extras]
  });
  return { scale, word };
})();
