// Pezzi piatti nello spazio, incastri e controlli.
// Assi del modello: x avanti, y in alto, z verso il lato sinistro del modello. Misure in mm.
// Ogni pezzo è disegnato sul piano (u,v) della sua cornice ed è spesso T, metà per parte lungo n = u × v.
const Kit = (() => {
  const G = Geo;
  const v3 = { add: (a, b) => a.map((x, i) => x + b[i]), sub: (a, b) => a.map((x, i) => x - b[i]), mul: (a, k) => a.map(x => x * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(...a) };
  v3.unit = a => v3.mul(a, 1 / (v3.len(a) || 1));

  const frame = (o, u, v) => ({ o, u, v, n: v3.cross(u, v) });
  // Punto di un pezzo nello spazio: le pareti flessibili hanno una propria curva
  const at = (q, v, h = 0) => q.bend ? q.bend(v, h) : to3(q.frame, v, h);
  const to3 = (f, q, h = 0) => [0, 1, 2].map(i => f.o[i] + f.u[i] * q[0] + f.v[i] * q[1] + f.n[i] * h);
  const to2 = (f, p) => { const d = v3.sub(p, f.o); return [v3.dot(d, f.u), v3.dot(d, f.v)]; };
  const dir2 = (f, d) => [v3.dot(d, f.u), v3.dot(d, f.v)];

  class Model {
    constructor(p) { this.p = p; this.T = p.T; this.c = p.gap; this.wall = p.wall; this.parts = []; this.joints = []; this.steps = []; this.notes = []; }
    /* Piani: di lato (parallelo alla mezzeria), trasversale (contiene l'asse z), orizzontale */
    side(z) { return frame([0, 0, z], [1, 0, 0], [0, 1, 0]); }
    across(p, d) { return frame([p[0], p[1], 0], [0, 0, 1], [d[0], d[1], 0]); }
    flat(y) { return frame([0, y, 0], [1, 0, 0], [0, 0, -1]); }
    // o: { id, name, args, group, shape, frame, flip: faccia incisa verso -n, marks: linee incise, ex: spostamento nella vista esplosa }
    part(o) { const q = { marks: [], flip: false, ex: [0, 0, 0], args: [], trims: [], tabs: [], cuts: [], ...o }; this.parts.push(q); return q; }
    step(title, text, items, args = []) { this.steps.push({ title, text, items, args }); }  // items: [{ part, dir }] nell'ordine di montaggio

    line(a, b, up) {                             // retta comune ai due piani medi, orientata come up
      const n1 = a.frame.n, n2 = b.frame.n; let d = v3.cross(n1, n2); const s = v3.len(d); d = v3.mul(d, 1 / s);
      if (up && v3.dot(d, up) < 0) d = v3.mul(d, -1);
      const h1 = v3.dot(n1, a.frame.o), h2 = v3.dot(n2, b.frame.o), k = v3.dot(n1, n2), q = 1 - k * k;
      const p = v3.add(v3.mul(n1, (h1 - h2 * k) / q), v3.mul(n2, (h2 - h1 * k) / q));
      return { p, d, s, w: (this.T + this.T * Math.abs(k)) / s + this.c };
    }
    on(part, l) { const p = to2(part.frame, l.p), d = dir2(part.frame, l.d); return { p, d, iv: s => G.intervals(s, p, d) }; }

    /* Incastro a mezza altezza: "low" ha la fessura aperta verso up, "top" vi scende sopra */
    lap(low, top, up, o = {}) {
      const l = this.line(low, top, up), A = this.on(low, l), B = this.on(top, l);
      let best = null;
      for (const a of A.iv(low.shape)) for (const b of B.iv(top.shape)) {
        const lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]), k = hi - lo; if (k > .3 && (!best || k > best.k)) best = { lo, hi, k, a, b };
      }
      const j = { type: 'lap', a: low, b: top, l, name: o.name }; this.joints.push(j);
      if (!best) { j.missing = true; return j; }
      const { lo, hi, a, b } = best, s = lo + (hi - lo) * (o.f ?? .5), w = l.w, c = this.c / 2; j.lo = lo; j.hi = hi; j.s = s;
      const reach = (shape, X, dir, end) => {     // fin dove arriva il materiale su tutta la larghezza della fessura
        let m = end; for (const k of [-.5, -.25, .25, .5]) for (const i of G.intervals(shape, G.add(X.p, G.mul(G.perp(X.d), k * w)), X.d)) if (i[0] < s && i[1] > s) m = dir > 0 ? Math.max(m, i[1]) : Math.min(m, i[0]);
        // sporgenze inclinate che coprono l'imbocco della fessura
        if (o.clear && dir > 0) for (const k of [-.5, -.25, 0, .25, .5]) for (const i of G.intervals(shape, G.add(X.p, G.mul(G.perp(X.d), k * w)), X.d)) if (i[0] > s && i[0] < m + o.clear) m = Math.max(m, i[1]);
        return m + dir * .6;
      };
      low.cuts.push(G.bar(A.p, A.d, s - c, reach(low.shape, A, 1, a[1]), w));
      top.cuts.push(G.bar(B.p, B.d, reach(top.shape, B, -1, b[0]), s + c, w));
      j.restA = s - a[0]; j.restB = b[1] - s; return j;
    }

    /* Linguetta di "a" che attraversa "b". t: centro lungo la retta comune (orientata come up), h: larghezza della linguetta */
    tab(a, b, up, t, h, o = {}) {
      const l = this.line(a, b, up), A = this.on(a, l), B = this.on(b, l), T = this.T;
      const nb = dir2(a.frame, b.frame.n), side = o.side, e = G.mul(G.unit(nb), side); // verso in cui la linguetta esce
      const half = T / 2, P = (x, y) => G.add(A.p, G.add(G.mul(A.d, x), G.mul(e, y)));
      const box = (x0, x1, y0, y1) => G.merge([[P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]])[0];
      const inset = this.c / 2;
      if (o.trim !== false) a.trims.push(box(t - (o.span || 500), t + (o.span || 500), -half - inset, o.over ? half * 3 : 2000));
      a.tabs.push(box(t - h / 2, t + h / 2, -half - inset - (o.root ?? 3 * T), half + (o.out || 0)));
      b.cuts.push(G.bar(B.p, B.d, t - h / 2 - inset, t + h / 2 + inset, l.w));
      const j = { type: 'tab', a, b, l, t, h, name: o.name }; this.joints.push(j); return j;
    }

    finish() {
      for (const q of this.parts) {
        let s = q.shape; if (q.trims.length) s = G.diff(s, q.trims); if (q.tabs.length) s = G.union(s, q.tabs); if (q.cuts.length) s = G.diff(s, G.merge(q.cuts));
        q.full = q.shape; q.shape = G.tidy(s); const main = Math.max(...q.shape.map(r => G.area(r)));
        q.shape = q.shape.filter(r => { const a = G.area(r); return a < 0 || a === main || a > Math.max(12, main * .02); });  // schegge isolate dalle fessure
        q.box = G.bbox(q.shape); q.area = G.areaOf(q.shape); if (!q.shape.length) throw new Error('Pezzo vuoto: ' + q.id);
        const safe = q.marks.length ? G.tidy(G.offset(q.shape, -.5)) : []; q.marks = G.clipLines(q.marks.map(thin), safe).filter(m => G.lineLen(m) > .8);
        const b = q.box, c = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].flatMap(k => [to3(q.frame, k, this.T / 2), to3(q.frame, k, -this.T / 2)]);
        if (q.bend) { c.length = 0; for (let i = 0; i <= 60; i++) for (const y of [b[1], b[3]]) for (const h of [this.T / 2, -this.T / 2]) c.push(at(q, [b[0] + (b[2] - b[0]) * i / 60, y], h)); }
        q.box3 = [0, 1, 2].map(i => [Math.min(...c.map(k => k[i])), Math.max(...c.map(k => k[i]))]);
      }
      this.parts.forEach((q, i) => q.num = i + 1);
      return this;
    }
  }
  function thin(m) { const o = [m[0]]; for (let i = 1; i < m.length - 1; i++) { const a = o[o.length - 1]; if (G.segDist(m[i], a, m[i + 1]) > .01 || G.dist(a, m[i]) > 3) o.push(m[i]); } o.push(m[m.length - 1]); return o; }

  /* =================== CONTROLLI =================== */
  // Rette di prova lungo l'intersezione di due lastre: per ognuna i tratti pieni dei due pezzi
  function probe(A, B, T, m, use) {
    const n1 = A.frame.n, n2 = B.frame.n, k = v3.dot(n1, n2), q = 1 - k * k, s = Math.sqrt(q), e = T / 2 - .03, h1 = v3.dot(n1, A.frame.o), h2 = v3.dot(n2, v3.add(B.frame.o, m));
    const d = v3.mul(v3.cross(n1, n2), 1 / s), da = dir2(A.frame, d), db = dir2(B.frame, d), N = s > .5 ? 2 : 4;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const a1 = h1 + e * (2 * i / N - 1), a2 = h2 + e * (2 * j / N - 1), p = v3.add(v3.mul(n1, (a1 - a2 * k) / q), v3.mul(n2, (a2 - a1 * k) / q));
      const ia = G.intervals(A.shape, to2(A.frame, p), da); if (!ia.length) continue;
      const ib = G.intervals(B.shape, to2(B.frame, v3.sub(p, m)), db); if (ib.length && use(ia, ib, d)) return true;
    }
    return false;
  }
  const parallel = (A, B) => 1 - v3.dot(A.frame.n, B.frame.n) ** 2 < 1e-6;
  // Compenetrazione, con il secondo pezzo spostato di m: lunghezza del contatto vietato (0 = liberi)
  function clash(A, B, T, m = [0, 0, 0], tol = .12) {
    if (A.bend || B.bend) return 0;
    for (let i = 0; i < 3; i++) if (A.box3[i][1] < B.box3[i][0] + m[i] + .01 || B.box3[i][1] + m[i] < A.box3[i][0] + .01) return 0;
    let worst = 0;
    if (parallel(A, B)) {
      const n = A.frame.n; if (Math.abs(v3.dot(n, A.frame.o) - v3.dot(n, v3.add(B.frame.o, m))) > T - .03) return 0;
      const a = Math.abs(G.areaOf(G.inter(A.shape, G.ccwAll(G.move(B.shape, q => to2(A.frame, v3.add(to3(B.frame, q), m))))))); return a > .3 ? Math.sqrt(a) : 0;
    }
    probe(A, B, T, m, (ia, ib) => { for (const x of ia) for (const y of ib) { const w = Math.min(x[1], y[1]) - Math.max(x[0], y[0]); if (w > tol) worst = Math.max(worst, w); } });
    return worst;
  }
  // Il pezzo B arriva al suo posto muovendosi lungo dir: urta A lungo il percorso? near: lunghezza del tratto da controllare,
  // per i pezzi che partono già da dentro il modello (altrimenti si parte da lontano)
  function blocked(A, B, T, dir, near) {
    if (A.bend || B.bend) return false;
    const flat = Math.abs(v3.dot(dir, A.frame.n)) < 1e-6 && Math.abs(v3.dot(dir, B.frame.n)) < 1e-6;
    for (let i = 0; i < 3; i++) if (Math.abs(dir[i]) < 1e-9 && (A.box3[i][1] < B.box3[i][0] + .01 || B.box3[i][1] < A.box3[i][0] + .01)) return false;
    if (flat && !parallel(A, B) && !near) return probe(A, B, T, [0, 0, 0], (ia, ib, d) => {   // moto lungo la retta comune: verifica esatta
      const up = v3.dot(dir, d) > 0;             // x: materiale fermo; y: materiale in arrivo, alla posizione finale
      return ia.some(x => ib.some(y => up ? y[1] - .5 > x[0] + .12 : y[0] + .5 < x[1] - .12));
    });
    const far = near || v3.len(A.box3.map(b => b[1] - b[0])) + v3.len(B.box3.map(b => b[1] - b[0])) + T;
    for (let d = .5; d < far; d += Math.min(Math.max(.6, d * .3), T * .9)) if (clash(A, B, T, v3.mul(dir, -d))) return true;
    return false;
  }
  G.ccwAll = s => G.areaOf(s) < 0 ? s.map(r => r.slice().reverse()) : s;

  // In quante parti consistenti si divide un pezzo assottigliato di metà della larghezza minima per lato
  function split(shape, wall) {
    const rough = shape.map(r => G.simplify(r, .03)), inner = G.offset(rough, -wall / 2, 'round', .05).filter(r => G.area(r) > 0);
    return inner.filter(r => G.area(G.offset([r], wall / 2, 'round', .05)[0] || []) > 6 * wall * wall).length;
  }

  function check(M) {
    const pieces = G.shared(q => split(q.shape, M.wall));
    const { T, parts } = M, qa = { bodies: [], joints: [], clashes: [], blocked: [], thin: [], orphan: [] };
    for (const q of parts) {
      const solid = q.shape.filter(r => G.area(r) > 0); if (solid.length !== 1) qa.bodies.push(q);
      // ponti: assottigliando il pezzo non deve dividersi in più parti consistenti
      if (q.slim) continue;
      q.pieces = pieces(q); if (q.pieces !== 1 && solid.length === 1 && !q.slim) qa.thin.push(q);
    }
    for (const j of M.joints) {
      if (j.missing) { qa.joints.push(j); continue; }
      if (j.type === 'glue') { j.ok = true; continue; }
      const A = M.on(j.a, j.l), B = M.on(j.b, j.l), ia = A.iv(j.a.shape), ib = B.iv(j.b.shape);
      if (j.type === 'finger') {                 // in ogni tratto c'è materiale solo del pezzo a cui spetta; agli angoli può averlo una terza lastra
        const has = (l, t) => l.some(i => i[0] < t && i[1] > t); const held = [0, 0];
        j.ok = j.segs.every(([a, b, own]) => { const t = [.15, .3, .5, .7, .85].map(k => a + (b - a) * k); if (t.some(x => has(own ? ia : ib, x))) held[own]++; return !t.some(x => has(own ? ib : ia, x)); }) && [0, 1].every(o => held[o] || !j.segs.some(s => s[2] === o));
        if (!j.ok) qa.joints.push(j); continue;
      }
      if (j.type === 'lap') {                    // i due fondi delle fessure devono toccarsi, a meno del gioco
        const a = ia.find(i => Math.abs(i[1] - j.s) < M.c + .05), b = ib.find(i => Math.abs(i[0] - j.s) < M.c + .05);
        j.depthA = j.hi - j.s; j.depthB = j.s - j.lo; j.rest = Math.min(j.restA, j.restB);
        j.ok = !!a && !!b && Math.abs((b ? b[0] : 0) - (a ? a[1] : 9)) <= M.c + .05 && Math.min(j.depthA, j.depthB) >= Math.min(T * .6, 1.8) && j.rest >= Math.min(M.wall, 2) * .75;
      } else {                                   // la linguetta riempie il suo foro
        const a = ia.find(i => i[0] < j.t && i[1] > j.t), hole = ib.some(i => Math.abs(i[0] - (j.t + j.h / 2)) < M.c + .05) && ib.some(i => Math.abs(i[1] - (j.t - j.h / 2)) < M.c + .05);
        j.ok = !!a && hole && Math.abs(a[1] - a[0] - j.h) < .1;
      }
      if (!j.ok) qa.joints.push(j);
    }
    if (!M.stack) for (let i = 0; i < parts.length; i++) for (let k = i + 1; k < parts.length; k++) { const w = clash(parts[i], parts[k], T); if (w) qa.clashes.push({ a: parts[i], b: parts[k], w }); }
    // montaggio: ogni pezzo arriva in linea retta senza urtare quelli già montati
    // bench: montato a parte, controllato solo con i pezzi dello stesso gruppo; bring: il gruppo intero arriva al suo posto
    const done = [], bench = {};
    for (const s of M.steps) for (const { part, dir, bench: own, bring, free, near } of s.items) {
      const pool = own ? bench[own] ||= [] : done, group = bring ? bench[bring] : [part];
      for (const q of group) { const o = M.stack || free ? null : pool.find(o => blocked(o, q, T, dir, near)); if (o) { qa.blocked.push({ part: q, by: o }); break; } }
      pool.push(...group);
    }
    qa.missing = parts.filter(q => !done.includes(q));
    // tutto collegato: dagli incastri si raggiunge ogni pezzo
    // set: oggetti separati nello stesso lavoro, ognuno collegato per conto suo
    const todo = parts.filter((q, i) => !i || q.set !== parts[i - 1].set), seen = new Set(todo);
    while (todo.length) { const q = todo.pop(); for (const j of M.joints) if (!j.missing && (j.a === q || j.b === q)) { const o = j.a === q ? j.b : j.a; if (!seen.has(o)) { seen.add(o); todo.push(o); } } }
    qa.orphan = parts.filter(q => !seen.has(q));
    qa.balance = balance(M); return qa;
  }

  // Baricentro e appoggio a terra
  function balance(M) {
    let m = 0, c = [0, 0, 0], low = 1 / 0; const T = M.T;
    for (const q of M.parts) {
      const cut = q.bend ? Array.from({ length: 24 }, (_, i) => { const b = q.box, w = (b[2] - b[0]) / 24; return G.inter(q.shape, [G.rect(b[0] + i * w, b[1] - 1, b[0] + (i + 1) * w, b[3] + 1)]); }).filter(s => s.length) : [q.shape];   // una lastra piegata pesa dove arriva ogni sua striscia
      for (const s of cut) { const a = G.areaOf(s); m += a; c = v3.add(c, v3.mul(at(q, G.centroid(s)), a)); } low = Math.min(low, q.box3[1][0]);
    }
    c = v3.mul(c, 1 / m); const feet = [];
    for (const q of M.parts) { if (q.box3[1][0] > low + .2) continue; for (const r of q.shape) for (const k of q.bend ? r.flatMap((b, i) => { const a = r[(i || r.length) - 1], n = Math.ceil(G.dist(a, b) / 4); return Array.from({ length: n }, (_, j) => G.lerp(a, b, (j + 1) / n)); }) : r) for (const h of [T / 2, -T / 2]) { const p = at(q, k, h); if (p[1] < low + .35) feet.push([p[0], p[2]]); } }
    const h = feet.length > 2 ? G.hull(feet) : [], g = [c[0], c[2]], on = h.length > 2 && G.inside([h], g);
    return { c, low, hull: h, margin: h.length > 2 ? (on ? 1 : -1) * G.toEdge([h], g) : -1 };
  }

  return { Model, v3, blocked, at, to3, to2, clash, check, balance };
})();
