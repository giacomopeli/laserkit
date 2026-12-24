// Mandala: aperture disegnate da codice e ripetute attorno al centro, in un pezzo solo oppure su più strati incollati.
// Regola unica: ogni apertura è semplice, senza isole, e dista almeno "thin" da tutte le altre e dal bordo. Così il legno resta un pezzo solo.
const Mandala = (() => {
  const G = Geo, TAU = 2 * Math.PI, FAR = 4000;
  const pt = (r, a) => [r * Math.sin(a), r * Math.cos(a)];        // angolo 0 in alto, in senso orario
  const ang = q => Math.atan2(q[0], q[1]), rad = q => Math.hypot(q[0], q[1]), wrap = a => a - TAU * Math.round(a / TAU);
  const turn = (r, a) => { const s = Math.sin(a), c = Math.cos(a); return r.map(q => [q[0] * c + q[1] * s, q[1] * c - q[0] * s]); };
  const flip = r => r.map(q => [-q[0], q[1]]).reverse();              // speculare rispetto all'asse verticale
  const ccw = r => G.area(r) < 0 ? r.slice().reverse() : r;
  // Numeri a caso sempre uguali a parità di seme
  function dice(seed) { let a = (seed * 2654435761) >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f(); return { f, of: l => l[Math.floor(f() * l.length)], in: (x, y) => x + (y - x) * f(), yes: p => f() < p }; }

  /* ---- Motivi: metà destra, [mezza larghezza, altezza] dalla base alla punta ---- */
  const curve = p => { const s = G.spline(p, false, .035); return s.map(q => [Math.max(0, q[0]), G.clamp(q[1], 0, 1)]); };
  const SHAPES = {
    petal: curve([[0, 0], [.58, .2], [.93, .55], [.68, .85], [0, 1]]), lotus: curve([[0, 0], [.6, .16], [.95, .46], [.66, .75], [.2, .93], [0, 1]]), leaf: curve([[0, 0], [.5, .24], [.74, .5], [.5, .76], [0, 1]]),
    drop: curve([[0, 0], [.3, .34], [.74, .68], [.62, .92], [.25, 1], [0, 1]]), spike: curve([[.9, 0], [.52, .28], [.24, .62], [0, 1]]), flame: curve([[.3, 0], [.86, .24], [.5, .55], [.16, .8], [0, 1]]),
    dome: curve([[.9, 0], [.9, .3], [.74, .72], [.4, .95], [0, 1]]), lancet: curve([[.84, 0, 1], [.84, .42, 1], [.74, .64], [.45, .85], [0, 1]]), ogee: curve([[.5, 0], [.9, .27], [.74, .55], [.24, .8], [0, 1]]),
    fan: curve([[.12, 0], [.55, .42], [.92, .78], [.66, .97], [0, 1]]), kite: [[0, 0], [.92, .36], [0, 1]], rhomb: [[0, 0], [.92, .5], [0, 1]], tri: [[.95, 0], [0, 1]], arrow: [[0, .0], [.95, .62], [0, 1]], block: [[.8, 0], [.8, 1]], gem: [[.5, 0], [.92, .45], [.42, 1]]
  };
  const STRAIGHT = new Set(['kite', 'rhomb', 'tri', 'arrow', 'block', 'gem']);
  const motif = (name, r0, r1, axis, half) => { const p = SHAPES[name], at = (h, t) => pt(r0 + (r1 - r0) * t, axis + h * half); return ccw([...p.map(q => at(q[0], q[1])), ...p.slice().reverse().filter(q => q[0] > 1e-6).map(q => at(-q[0], q[1]))]); };

  /* ---- Contorni: polari, con m lobi e una punta in alto ---- */
  const EDGE = { round: 0, petal: .1, lotus: .16, star: .3, flame: .34 };
  const lobes = (kind, n) => kind === 'star' || kind === 'flame' ? (n < 5 ? 2 * n : n) : n < 8 ? 2 * n : n;
  const lean = kind => kind === 'flame' ? .95 : 0;   // la fiamma si piega: la base sta indietro di tanto, così la punta resta in alto
  function edge(kind, R, n, phase = 0, depth = 1) {
    if (kind === 'round') return G.circle([0, 0], R); const m = lobes(kind, n), d = EDGE[kind] * depth * (kind === 'petal' ? G.clamp(12 / m, .5, 1.3) : kind === 'lotus' ? G.clamp(13 / m, .6, 1.2) : 1), out = [], N = 26, h = Math.PI / m;
    for (let i = 0; i < m; i++) for (let j = 0; j < N; j++) {
      const x = 2 * j / N - 1, u = Math.abs(x); let f, tw = 0;
      if (kind === 'petal') f = Math.sqrt(1 - u * u * .96) - 1; else if (kind === 'lotus') f = -(.62 * Math.pow(u, .72) + .38 * u * u * u * u); else f = -Math.pow(u, .9);
      if (kind === 'flame') { f = -Math.pow(u, .72); tw = .95 * Math.pow(1 + f, 1.7); }
      out.push(pt(R * (1 + d * f), (i * 2 + phase + x + tw - lean(kind)) * h));
    }
    return ccw(out);
  }
  const valley = r => Math.min(...r.map(rad));

  /* ---- Campo: le aperture già messe tengono lontane le successive ---- */
  class Field {
    constructor(n, line, min, area, T) { this.n = n; this.L = line; this.w = min; this.area = area; this.T = T; this.near = []; this.gens = []; this.chiral = false; this.tol = .025; this.one = []; this.least = Math.max(3.5, min * min * 3.2); }
    hit(b) { return this.near.filter(c => c.b[0] < b[2] && c.b[2] > b[0] && c.b[1] < b[3] && c.b[3] > b[1]).map(c => c.o); }
    block(rings) { for (const o of rings) this.near.push({ o, b: G.bbox([o]) }); }
    strip(a, w = this.L, r0 = -1, r1 = FAR) { const d = pt(1, a); return ccw(G.bar([0, 0], d, r0, r1, w)); }
    wedge(a, m) { if (m < 3) return null; const h = Math.PI / m, k = this.L * .51 / Math.sin(h), o = pt(k, a), q = b => G.add(o, pt(FAR, b)); return ccw([o, q(a - h), q(a + h)]); }
    // Da una forma qualsiasi ad aperture tagliabili: niente strozzature, niente isole, distanza minima fra le parti
    settle(s, axis, deep = 0) {
      const out = []; if (!s.length) return out; s = G.soften(s, this.w / 2);
      const holes = s.filter(r => G.area(r) < 0), solid = s.filter(r => G.area(r) > this.least).sort((a, b) => G.area(b) - G.area(a));
      for (let r of solid) {
        const isle = holes.filter(h => G.inside([r], h[0]));
        if (isle.length) { if (deep < 2) for (const q of this.settle(G.diff([r, ...isle], [this.strip(axis ?? ang(G.centroid([r])))]), axis, deep + 1)) out.push(q); continue; }
        const b = G.bbox([r]), hit = out.filter(o => { const c = o.bb ||= G.bbox([o]); return c[0] < b[2] + this.L && c[2] > b[0] - this.L && c[1] < b[3] + this.L && c[3] > b[1] - this.L; });
        if (hit.length) { const c = G.diff([r], G.offset(hit, this.L * 1.02, 'round', .02)), q = c.filter(x => G.area(x) > 0).sort((x, y) => G.area(y) - G.area(x)); if (!q.length) continue; if (G.area(q[0]) < G.area(r) - .02) { r = G.soften([q[0]], this.w / 2).sort((x, y) => G.area(y) - G.area(x))[0]; if (!r || G.area(r) < this.least) continue; } }
        const c = G.fillet([r], this.L / 2).sort((x, y) => G.area(y) - G.area(x))[0]; if (c && G.area(c) > this.least) out.push(G.simplify(c, this.tol));
      }
      return out;
    }
    carve(s, axis, m = this.n) {
      s = G.inter(s, this.area); const v = this.wedge(axis, m); if (v && s.length) s = G.inter(s, [v]); if (!s.length) return [];
      const h = this.hit(G.bbox(s)); if (h.length) s = G.diff(s, h); return this.settle(s, axis);
    }
    // Parti di una sagoma che sta a cavallo di un asse: quelle sull'asse diventano speculari, delle coppie si tiene la destra (two: va anche specchiata)
    even(l, a) {
      if (this.chiral) return l.map(r => ({ r, two: false })); const h = Math.PI / this.n, e = Math.round(a / h) * h, out = [];
      for (const r of l) {
        const c = G.centroid([r]), off = Math.sin(wrap(ang(c) - e)) * rad(c); if (Math.abs(off) < .25) { const q = G.inter([r], [turn(flip(turn(r, -e)), e)]).filter(x => G.area(x) > this.least * .95).sort((x, y) => G.area(y) - G.area(x))[0]; if (q) out.push({ r: q, two: false }); }
        else if (off > 0) { const near = r.some(v => Math.sin(wrap(ang(v) - e)) * rad(v) < this.L * .51); for (const q of near ? this.settle(G.diff([r], [this.strip(e, this.L * 1.02)]), ang(c)) : [r]) if (Math.sin(wrap(ang(G.centroid([q])) - e)) > 0) out.push({ r: q, two: true }); }
      }
      return out;
    }
    // Una sagoma e tutte le sue copie; dentro la sagoma, il disegno. Il mandala è anche speculare: si lavora solo in mezzo spicchio
    put(s, axis, m, deco) {
      s = [ccw(s[0]), ...s.slice(1)]; const h = Math.PI / this.n, c0 = G.centroid(s); let a = ang(c0), two = false;
      if (!this.chiral) {
        a -= 2 * h * Math.round(a / (2 * h)); const off = Math.min(Math.abs(a), h - Math.abs(a)) * rad(c0);
        if (off > .02) { if (a < 0) return; two = true; const k = this.L * .51, o = pt(k / Math.sin(h / 2), h / 2), at = Math.round(ang(c0) / (2 * h)) * 2 * h; s = G.inter(s, [turn(ccw([o, G.add(o, pt(FAR, 0)), G.add(o, pt(FAR, h))]), at)]); }
        else { const e = Math.round(ang(c0) / h) * h; s = G.inter(s, s.map(r => turn(flip(turn(r, -e)), e))); }
      }
      const sides = l => two ? l.map(r => ({ r, two })) : this.even(l, ang(c0));
      for (const { r, two: t2 } of sides(this.carve(s, axis, m))) {
        const o = G.offset([r], this.L * 1.01, 'round', .02).filter(x => G.area(x) > 0); for (let i = 0; i < this.n; i++) { const l = o.map(x => turn(x, i * TAU / this.n)); this.block(l); if (t2) this.block(l.map(flip)); }
        const c = G.centroid([r]), own = Math.abs(wrap(ang(c) - axis)) * rad(c) < .25, a = own ? axis : ang(c), cells = this.settle(this.deco([r], a, own ? deco : deco && ['inset'], 0), a); for (const q of t2 ? (cells.length ? cells : [r]).map(r => ({ r, two: t2 })) : this.even(cells.length ? cells : [r], ang(c0))) this.gens.push({ ...q, a });
      }
    }
    copies(q) { const r = q.r; return Array.from({ length: this.n }, (_, i) => i ? turn(r, i * TAU / this.n) : r).flatMap(x => q.two ? [x, flip(x)] : [x]); }
    center(r) { const c = G.circle([0, 0], r); this.one.push(c); this.block([G.circle([0, 0], r + this.L)]); }
    size(s) { return 2 * G.areaOf(s) / s.reduce((t, r) => t + G.lineLen(r, true), 0); }
    deco(s, axis, kinds, i) {
      const L = this.L, k = kinds && kinds[Math.min(i, kinds.length - 1)]; if (!k || !s.length || i > 3) return s; const z = this.size(s); if (z < this.T) return s;
      const go = q => this.deco(q, axis, kinds, i + 1), bar = this.strip(axis), inner = d => G.offset(s, -d, 'round', .02).filter(r => G.area(r) > 0);
      const on = G.intervals(s, [0, 0], pt(1, axis))[0]; if (!on) return s; const [b0, b1] = on, H = b1 - b0;
      if (k === 'vein') return G.diff(s, [bar]);
      if (k === 'inset') return inner(Math.min(z * .3, L * .9));
      if (k === 'shell' || k === 'cup') { const a = Math.max(this.w * 1.15, z * .34), core = inner(a), hole = inner(a + L); if (!hole.length) return G.diff(s, [bar]); return [...G.diff(s, [...core, k === 'cup' ? this.strip(axis, L * 2, -1, b0 + H * .5) : this.strip(axis, L * 1.3)]), ...go(hole)]; }
      if (k === 'rays') { const d = Math.max(3, Math.min(9, Math.round(this.size(s) * 3.4 / (this.T + L)) | 1)), o = pt(b0 - H * .18, axis), sp = Math.atan2(z * 2.2, H) * 2.1, cut = Array.from({ length: d - 1 }, (_, j) => ccw(G.bar(o, pt(1, axis + sp * ((j + 1) / d - .5)), -1, H * 3, L))); return G.diff(s, [...cut, G.circle(pt(b0, axis), H * .2)]); }
      if (k === 'ribs') { const st = this.T * 1.5 + L, cut = [bar]; for (let x = b0 + st * .4; x < b1 + H * .2; x += st) for (const e of [-1, 1]) cut.push(ccw(G.bar(pt(x, axis), pt(1, axis + e * .85), -1, H * 2, L))); return G.diff(s, cut); }
      if (k === 'beads') { const l = []; let x = b0, S = s[0]; for (let g = 0; g < 9 && x < b1; g++) { let best = null; for (let j = 0; j <= 24; j++) { const c = x + (b1 - x) * j / 24, d = Math.min(G.toEdge([S], pt(c, axis)), c - x); if (d > (best ? best.d * 1.02 : this.w * .7) && G.inside([S], pt(c, axis))) best = { c, d }; if (best && c > best.c + best.d * 1.2) break; } if (!best) break; l.push(G.circle(pt(best.c, axis), best.d * (l.length ? .94 : .98))); x = best.c + best.d + L; } return l.length ? l : s; }
      if (k === 'foil') { const c = pt(b0 + H * .5, axis), q = Math.min(G.toEdge(s, c), H / 2); return G.merge([0, 1, 2, 3].map(j => G.circle(G.add(c, pt(q * .46, axis + j * TAU / 4)), q * .5))); }
      return s;
    }
    // Riempie con aperture ciò che resta di una corona circolare: si lavora su poco più di uno spicchio e si tengono le parti che hanno lì il centro
    fill(r0, r1, o = {}) {
      const n = this.n, A = TAU / n * 1.15, A0 = this.chiral ? A : TAU / n * .65, g = o.gon ? TAU / o.gon : 0, vs = r => { const l = []; if (g) { const k = Math.PI / o.gon * (o.turn || 0); for (let a = Math.ceil((-A0 - k) / g) * g + k; a <= A; a += g) l.push(pt(r / Math.cos(0), a)); } else { const N = Math.max(12, Math.ceil((A + A0) * Math.max(r, 1) / 1.5)); for (let i = 0; i <= N; i++) l.push(pt(r, -A0 + (A + A0) * i / N)); } return l; };
      let s = [ccw([...(r0 > .01 ? vs(r0) : [[0, 0]]), ...vs(r1).reverse()])]; s = G.inter(s, this.area); const cut = []; for (const [m, ph] of o.cuts || []) for (let i = -2 * m; i <= 2 * m; i++) { const a = (i + ph / 2) * TAU / m; if (a >= -A0 - .01 && a <= A + .01) cut.push(this.strip(a)); }
      if (o.lines) cut.push(...o.lines); if (cut.length) s = G.diff(s, G.merge(cut)); if (!s.length) return; const h = this.hit(G.bbox(s)); if (h.length) s = G.diff(s, h); if (!s.length) return;
      const parts = G.soften(s, this.w / 2), outer = parts.filter(r => G.area(r) > this.least * (o.least || 1));
      const wide = r => r.some(q => rad(q) > .5 && (ang(q) > A - .02 || ang(q) < .02 - A0)); if (o.m && !o.again && outer.some(r => wide(r) && r.some(q => Math.abs(ang(q)) < .01))) return this.fill(r0, r1, { ...o, again: true, cuts: [...o.cuts || [], [o.m, o.ph]] });   // corona mai interrotta: si taglia sulle punte
      for (const r of outer) { if (wide(r)) continue; const a = ang(G.centroid([r])), h = Math.PI / n; if (a < (this.chiral ? -h + 1e-3 : -1e-3) || a > h + 1e-3) continue; this.put([r, ...parts.filter(q => G.area(q) < 0 && G.inside([r], q[0]))], a, n, o.deco); }
    }
    // tutte le aperture, girate attorno al centro
    all() { return [...this.one, ...this.gens.flatMap(q => this.copies(q))]; }
  }

  /* ---- Stili ---- */
  // big: motivi delle corone larghe [davanti, dietro, rapporto larghezza/altezza, sporgenza]; small: corone strette; deco: disegni dentro le aperture grandi
  const STYLES = {
    floral: { name: 'Floreale', big: [['petal', 'petal', .72, .2], ['lotus', 'leaf', .74, .22], ['petal', 'lotus', .64, .28], ['drop', 'petal', .6, .12]], small: ['beads', 'drops', 'none'], deco: [['cup', 'inset'], ['shell', 'vein'], ['vein'], ['cup', 'beads'], ['ribs']], sep: .35, less: .5 },
    geo: { name: 'Geometrico', big: [['kite', 'tri', .85, .14], ['rhomb', 'rhomb', .8, .1], ['tri', 'arrow', .95, .05], ['arrow', 'kite', .8, .16]], small: ['zigzag', 'blocks', 'rhombs'], deco: [['shell', 'inset'], ['shell', 'shell', 'inset'], ['vein'], ['cup', 'inset']], sep: 1, less: .8, gon: 1 },
    spikes: { name: 'A punte', big: [['spike', 'spike', .5, .5], ['flame', 'spike', .5, .4], ['ogee', 'spike', .55, .36], ['spike', 'leaf', .48, .42]], small: ['zigzag', 'drops', 'none'], deco: [['vein'], ['cup', 'vein'], ['shell', 'inset'], ['inset']], sep: .25, less: .3 },
    lace: { name: 'Pizzo', big: [['dome', 'drop', 1.15, .06], ['fan', 'drop', 1, .05], ['dome', 'fan', .95, .08], ['petal', 'drop', .8, .1]], small: ['beads', 'beads2', 'beads', 'loops'], deco: [['rays'], ['shell', 'rays'], ['cup', 'beads'], ['rays', 'beads']], sep: 1, less: 1 },
    gothic: { name: 'Gotico', big: [['arches'], ['rose'], ['arches'], ['lancet', 'ogee', .56, .04]], small: ['foils', 'blocks', 'none'], deco: [['shell', 'vein'], ['cup', 'inset'], ['vein']], sep: 1, less: .35 },
    snow: { name: 'Fiocco di neve', snow: true, big: [], small: [], deco: [['inset']], sep: 0, less: 0 },
    curls: { name: 'Riccioli', big: [['curls'], ['lotus', 'leaf', .74, .2], ['curls'], ['ogee', 'petal', .72, .22]], small: ['beads', 'drops', 'none'], deco: [['cup', 'inset'], ['shell', 'inset'], ['cup', 'beads']], sep: .5, less: .5 }
  };

  // Virgola: goccia che si arriccia, disegnata alle misure vere attorno al punto c; e = verso, z = grandezza
  function comma(c, axis, z, e) {
    const N = 34, l = [], up = [], dn = [], d = pt(1, axis), x = [d[1], -d[0]];
    for (let i = 0; i <= N; i++) { const t = i / N, a = -1.9 + t * 4.7, q = .5 - .3 * t; l.push([.04 - q * Math.cos(a) * .86, q * Math.sin(a) + .02]); }
    for (let i = 0; i <= N; i++) { const n = G.perp(G.unit(G.sub(l[Math.min(N, i + 1)], l[Math.max(0, i - 1)]))), t = i / N, k = .012 + .118 * Math.pow(t, .8) * (t > .9 ? Math.sqrt(Math.max(0, 1 - ((t - .9) / .1) ** 2)) : 1); up.push(G.add(l[i], G.mul(n, k))); dn.push(G.sub(l[i], G.mul(n, k))); }
    return ccw([...up, ...dn.reverse()].map(q => G.add(c, G.add(G.mul(x, q[0] * z * e), G.mul(d, q[1] * z)))));
  }

  /* ---- Disegno di una corona a..b, dal centro verso fuori ---- */
  function compose(F, S, D, a, b, count, o = {}) {
    const { n, L, w, T } = F, axes = (m, ph) => Array.from({ length: m / n }, (_, j) => wrap((j + ph / 2) * TAU / m));
    const fit = (want, rin) => { let m = n, best = n, e = 1e9; for (const k of [1, 2, 4, 8]) { const v = Math.abs(Math.log(want / (n * k))); if (v < e && TAU * rin / (n * k) > L + w * 1.4) { e = v; best = n * k; } } return best; };
    const each = (m, ph, f) => axes(m, ph).forEach(f), dotted = (r, q, m, ph) => each(m, ph, x => F.put([G.circle(pt(r, x), q)], x, m));
    if (S.snow) return snow(F, D, a, b, count, o);
    const seq = [], small = w => { const k = D.of(S.small); return { s: k, w: k === 'none' ? .08 : w }; }; for (let i = 0; i < count; i++) { if (i && D.yes(S.less) || !i && a > .1 && D.yes(S.less * .4)) seq.push(small(.3)); seq.push({ s: 0, w: D.in(.85, 1.25) * (1 + i * .1) }); }
    let r = a; const start = n * (L + w * 1.8) / TAU;
    if (a < .1) {                                // centro: foro tondo, e una rosetta se gli spicchi sono pochi
      const free = Math.max(start, b * D.in(.09, .13)), hub = Math.max(w * 1.1, 1.15, free - L * 1.4 > T * 2.6 ? Math.min(free - L * 1.4, b * .1) : free - L); F.center(hub); r = Math.max(hub + L * 1.4, start * .92);
    }
    const tot = seq.reduce((t, q) => t + q.w, 0), span = b - r; let ph = o.phase ?? 0, prev = 0; if (span < w * 2) return;
    const decoA = D.of(S.deco), decoB = D.of(S.deco), kindA = D.of(S.big), kindB = D.of(S.big);   // due famiglie che si alternano: il disegno resta unitario
    let bigs = 0;
    seq.forEach((q, i) => {
      const r0 = r, r1 = i === seq.length - 1 ? b : r + span * q.w / tot, h = r1 - r0, rm = (r0 + r1) / 2; r = r1; const lo = r0 + (i || a > .1 ? L * .6 : 0), hi = r1 - (i === seq.length - 1 && !o.open ? 0 : L * .6), H = hi - lo; if (H < w * 1.2) return;
      if (q.s) {
        const k = q.s, m = fit(TAU * rm / (H * 1.25 + L), rm);
        if (k === 'beads' || k === 'beads2' && H < 3 * w + L) dotted(rm, Math.min(H / 2, (TAU * rm / m - L) / 2), m, ph = 1 - ph); else if (k === 'beads2') { const z = (H - L) / 4, m2 = fit(TAU * rm / (z * 2 + L), rm); dotted(lo + z, Math.min(z, (TAU * lo / m2 - L) / 2), m2, 0); dotted(hi - z, Math.min(z, (TAU * lo / m2 - L) / 2), m2, 1); }
        else if (k === 'drops' || k === 'rhombs') { each(m, ph, x => F.put([motif(k === 'drops' ? 'drop' : 'rhomb', lo, hi, x, Math.PI / m)], x, m)); if (k === 'rhombs') F.fill(lo, hi, { m, ph }); }
        else if (k === 'zigzag') { each(m, ph, x => F.put([motif('tri', lo, hi, x, Math.PI / m * 1.05)], x, m)); F.fill(lo, hi, { m, ph }); } else if (k === 'blocks') F.fill(lo, hi, { cuts: [[fit(TAU * rm / (H * 1.9), rm), 1]] });
        else if (k === 'loops') { each(m, ph, x => F.put([motif('dome', lo, hi, x, Math.PI / m)], x, m)); F.fill(lo, hi, { m, ph }); }
        else if (k === 'foils') each(m, ph, x => F.put(G.merge([0, 1, 2, 3].map(j => G.circle(G.add(pt(rm, x), pt(H * .22, x + j * TAU / 4)), H * .27))), x, m));
        return;
      }
      const [f, back, ratio, over] = bigs % 2 ? kindB : kindA, deco = bigs % 2 ? decoB : decoA, last = i === seq.length - 1; bigs++;
      const m = Math.max(prev && !D.yes(.3) ? Math.min(prev, fit(prev, lo)) : 0, fit(TAU * rm / ((ratio || .8) * h * 1.15), Math.max(lo, rm * .6))), top = last ? hi : Math.min(b, hi + h * (over || 0)); prev = m; const half = Math.PI / m, gon = S.gon && D.yes(.6) ? { gon: m, turn: 1 - ph } : {};
      if (f === 'arches') {                      // bifora: due lancette e un occhio sotto un arco grande
        each(m, ph, x => { const wd = half * rm * .84, eye = Math.min(wd * .42, H * .17), top2 = hi - H * .06, cy = hi - H * .3; if (eye > w * 1.1 && H > 4 * T) { F.put(G.merge([0, 1, 2, 3].map(j => G.circle(G.add(pt(cy, x), pt(eye * .5, x + j * TAU / 4)), eye * .58))), x, m); for (const e of [-1, 1]) F.put([motif('lancet', lo, cy - eye * .1, x + e * half * .43, half * .46)], x + e * half * .43, 2 * m); } else F.put([motif('lancet', lo, top2, x, half)], x, m, deco); });
      } else if (f === 'rose') {                 // cerchi con petali, come in un rosone
        const mm = fit(TAU * rm / (H + L), rm); each(mm, ph, x => { const R = Math.min(H / 2, Math.PI * rm / mm - L / 2), c = pt(rm, x); if (R < T * 1.7) return F.put([G.circle(c, R)], x, mm); const k = R > T * 3.4 ? 6 : 4; for (let j = 0; j < k; j++) { const y = x + j * TAU / k, d = pt(1, y), p = SHAPES.drop.map(v => [v[0] * R * (k === 6 ? .52 : .72), v[1] * R * .8 + R * .2]), nrm = G.perp(d); F.put([ccw([...p, ...p.slice().reverse().map(v => [-v[0], v[1]])].map(v => G.add(c, G.add(G.mul(d, v[1]), G.mul(nrm, v[0])))))], x, mm); } });
      } else if (f === 'curls') {                // coppie di virgole specchiate
        const mm = fit(TAU * rm / (H * 1.9), rm), z = Math.min(H * 1.02, Math.PI * rm / mm * 1.02), q = Math.PI / mm; each(mm, ph, x => { for (const e of [1, -1]) { const y = x + e * q * .5; F.put([comma(pt(rm, y), y, z, -e)], y, 2 * mm); } });
        each(mm, ph, x => F.put([motif('leaf', lo, hi, x, q * .5)], x, mm, ['inset'])); each(mm, ph + 1, x => F.put([motif('drop', lo, hi, x, q * .5)], x, mm, ['inset']));
      } else {
        each(m, ph, x => F.put([motif(f, lo, top, x, half)], x, m, deco));
        if (back) each(m, ph + 1, x => F.put([motif(back, lo, STRAIGHT.has(back) ? hi : Math.min(b, hi + (top - hi) * .5), x, half)], x, m, D.yes(.5) ? deco : ['inset']));
      }
      F.fill(lo, hi, { ...gon, m, ph, least: f === 'curls' ? 1.6 : 1, cuts: f === 'arches' || last && o.edge ? [[m, ph + 1]] : [] }); ph = f === 'arches' || f === 'rose' ? ph : 1 - ph;
    });
  }

  // Fiocco di neve: qui si disegna il legno, cioè i rami; le aperture sono ciò che resta
  function snow(F, D, a, b, count, o) {
    const { n, L, w, T } = F, A = TAU / n * 1.6, lines = [], W = L * 1.25, tilt = n <= 8 ? Math.PI / 3 : Math.PI / 3.4, arm = (x, main) => {
      lines.push(F.strip(x, main ? W * 1.25 : W, main ? 0 : 2 * n * (W + w * 2) / TAU, FAR)); const k = main ? count + 2 : count + 1, r0 = Math.max(a, b * .16), h = Math.PI / n; for (let i = 1; i <= k; i++) { const r = r0 + (b - r0) * (i - .35) / (k + .2), len = Math.min(r * Math.sin(h) * .9, (b - r0) * (main ? .3 : .2) * pat[i % pat.length]); for (const e of [-1, 1]) lines.push(ccw(G.bar(pt(r, x), pt(1, x + e * tilt), 0, len, W))); }
    }, pat = Array.from({ length: 4 }, () => D.in(.55, 1.25)), sides = 2 * n, ring = r => { for (let i = -sides; i < sides; i++) { const x = i * TAU / sides, y = x + TAU / sides; if (Math.abs(x) > A + .5) continue; const f = i % 2 ? .88 : 1, g = i % 2 ? 1 : .88, p = pt(r * f, x), q = pt(r * g, y), d = G.unit(G.sub(q, p)); lines.push(ccw(G.bar(p, d, -W * .3, G.dist(p, q) + W * .3, W))); } };
    if (a < .1) { const c = Math.max(n * (W * 1.25 + w) / TAU, b * .07); F.center(c - L); a = c; }
    for (let i = -2; i <= 2; i++) { arm(i * TAU / n, true); arm((i + .5) * TAU / n, false); }
    const k = Math.max(1, Math.round(count * .6)); for (let i = 1; i <= k; i++) ring(a + (b - a) * (i - D.in(.25, .5)) / k);
    F.fill(a, b, { lines, deco: ['inset'] });
  }

  /* ---- Contorno, lobi, appendino ---- */
  const TONE = [.027, .021, .016, .0125, .0095], fine = p => G.clamp(p.diam / 9000, .02, .06), line = p => p.thin + .01 + 2 * fine(p);
  function field(p, area) { const F = new Field(p.n, line(p), G.clamp(p.thin * .6, .7, 1.5), area, Math.max(p.diam * TONE[p.density - 1], p.thin * 1.1)); F.chiral = p.edge === 'flame'; F.tol = fine(p); return F; }
  const CROWN = { floral: [['cup', 'shell', 'inset'], ['ribs'], ['cup', 'vein'], ['shell', 'beads']], geo: [['shell', 'shell', 'inset'], ['shell', 'vein'], ['shell', 'inset']], spikes: [['ribs'], ['cup', 'vein'], ['shell', 'inset']], lace: [['shell', 'beads'], ['cup', 'rays'], ['rays']], gothic: [['shell', 'foil'], ['shell', 'vein'], ['cup', 'shell', 'inset']], snow: [['ribs'], ['shell', 'ribs']], curls: [['cup', 'beads'], ['cup', 'shell', 'inset'], ['shell', 'beads']] };
  // un petalo dentro ogni lobo del contorno, disegnato per primo: le corone gli girano attorno
  function crown(F, D, p, v, from = 0) { const m = lobes(p.edge, p.n), k = D.of(CROWN[p.style] || CROWN.floral), r0 = Math.max(from, v * D.in(.6, .74)); for (let j = 0; j < m / p.n; j++) { const a = (j - lean(p.edge) * .32) * TAU / m; F.put([motif('lotus', r0, p.diam / 2, a, Math.PI / m * .92)], a, m, k); } }
  // foro o anello: c centro, q raggio del legno attorno, h raggio del foro
  function hook(p, O) {
    if (p.hang === 'no') return null; const h = p.hole / 2, R = p.diam / 2, L = Math.max(2.5, p.thin * 1.2);
    if (p.hang === 'ring') { const q = h + Math.max(L, p.diam * .012); return { y: p.edge === 'round' || p.edge === 'petal' ? R + h + 1 : R, q, h, ring: true }; }
    const q = h + L; let y = R - q; while (y > R * .3 && (G.toEdge([O], [0, y]) < q || !G.inside([O], [0, y]))) y -= .25; return { y, q, h };
  }
  function pierce(F, O, holes, k, whole = true) {
    if (!k) return [O, ...holes.map(r => r.slice().reverse())]; const disc = G.circle([0, k.y], k.q), b = G.bbox([disc]), hit = r => { const c = G.bbox([r]); return c[0] < b[2] && c[2] > b[0] && c[1] < b[3] && c[3] > b[1]; };
    const out = whole ? holes.flatMap(r => hit(r) ? F.settle(G.diff([r], [G.offset([disc], F.L * .02 + .01)[0]]), ang(G.centroid([r]))) : [r]) : holes; const edge = whole && k.ring ? G.union([O], [disc]).filter(r => G.area(r) > 0) : [O];
    return [...edge, ...out.map(r => r.slice().reverse()), ...(whole ? [G.circle([0, k.y], k.h).reverse()] : [])];
  }

  /* ---- Gli strati, dal davanti al fondo: ognuno è un pezzo solo ---- */
  function design(p) {
    const S = STYLES[p.style] || STYLES.floral, D = dice(p.seed), R = p.diam / 2, L = line(p), O = edge(p.edge, R, p.n), rim = p.frameOn ? Math.max(p.frame, L) : L * 1.4, area = G.offset([O], -rim, 'round', .02).filter(r => G.area(r) > 0), F = field(p, area), k = hook(p, O), n = p.layers || 1, deep = p.layers ? p.depth : 'cut';
    const v = area.length ? valley(area[0]) : 0, lobed = p.edge !== 'round', inside = p.edge === 'round' ? D.of(['petal', 'lotus']) : p.edge === 'star' || p.edge === 'flame' ? 'lotus' : p.edge;
    const full = (F, v) => { if (lobed) crown(F, D, p, v); compose(F, S, D, 0, v, p.rings); if (lobed) F.fill(Math.max(1, v), R, { cuts: [[lobes(p.edge, p.n), 1 - lean(p.edge)]], deco: ['cup', 'inset'] }); };
    if (deep === 'cut' || !area.length || v < 4 * L) {
      if (area.length && v > 4 * L) full(F, v); const out = [pierce(F, O, F.all(), k)];
      // dietro, ogni apertura si stringe di un gradino per strato: le piccole di meno, così si vede ogni strato
      for (let j = 1; j < n; j++) out.push(pierce(F, O, [...F.one.flatMap(r => { const c = Math.max(...r.map(rad)) - j * Math.min(p.step, G.bbox([r])[2] * .8 / (n - .6)); return c > F.w ? [G.circle([0, 0], c)] : []; }), ...F.gens.flatMap(q => { const d = j * Math.max(.45, Math.min(p.step, F.size([q.r]) * .95 / (n - .6))); const l = F.settle(G.offset([q.r], -d, 'round', .02).filter(r => G.area(r) > 0), q.a); return (q.two ? l.map(r => ({ r, two: true })) : F.even(l, ang(G.centroid([q.r])))).flatMap(x => F.copies(x)); })], k));
      return { layers: out, holes: F.all().length };
    }
    const top = Math.min(v * .84, k ? k.y - k.q - L : 1e9), low = Math.max(v * .24, L * 5), at = i => n < 3 ? (top + low) / 2 : top + (low - top) * i / (n - 2), rings = [], out = []; let count = 0; const share = Math.max(1, Math.round(p.rings / n));
    const pad = (r, d) => G.offset([r], d, 'round', .02).filter(x => G.area(x) > 0);
    // ogni bordo sta dentro quello prima: girato di mezzo petalo se ci sta, altrimenti nello stesso verso
    for (let i = 0; i < n - 1; i++) { const q = i ? pad(rings[i - 1].line, -.4) : area, fits = l => !G.diff([l], q).some(r => Math.abs(G.area(r)) > .05), make = (r, turned) => { const l = edge(inside, r, p.n, turned ? 1 : 0, 1.15); return deep === 'bowl' ? G.simplify(G.fillet([l], L / 2)[0], fine(p)) : l; }; let r = at(i), turned = p.twist && i % 2 === 1, l = make(r, turned); if (!fits(l) && turned) { l = make(r * .93, true); if (!fits(l)) l = make(r, turned = false); else r *= .93; } while (!fits(l) && r > L) l = make(r *= .96, turned); rings.push({ line: l, turned }); }
    for (let i = 0; i < n; i++) {
      // conca: il bordo del vuoto centrale scende verso il fondo; cupola: ogni strato davanti è più piccolo
      const bowl = deep === 'bowl', I = i < n - 1 ? rings[i].line : null, E = i ? rings[i - 1].line : null, clip = E ? G.inter(area, pad(E, bowl ? -L * .8 : -L * 1.4)) : area, f = field(p, clip); if (!clip.length) { out.push([O]); continue; }
      const ph = i < n - 1 && rings[i].turned ? 1 : 0; if (I) { f.block(pad(I, bowl ? L * 1.4 : L * .8)); } const outer = i ? Math.max(...clip.flat().map(rad)) : lobed ? v : valley(area[0]);
      if (!i && lobed) crown(f, D, p, v, Math.min(I ? Math.max(...I.map(rad)) * .97 + L : 0, R * .8)); compose(f, S, D, I ? valley(I) + L * .5 : 0, outer, i === n - 1 ? Math.max(1, share) : share, { phase: ph, open: true }); if (!i && lobed) f.fill(v, R, { cuts: [[lobes(p.edge, p.n), 1 - lean(p.edge)]], deco: ['cup', 'inset'] });
      const holes = f.all(); count += holes.length; if (bowl && I) holes.push(I); out.push(bowl || !i ? pierce(f, O, holes, k) : pierce(f, E, holes, k, false));
    }
    return { layers: deep === 'dome' ? out.reverse() : out, holes: count, dome: deep === 'dome', back: pierce(F, O, [], k) };
  }

  function build(p) {
    const M = new Kit.Model(p), T = p.T, many = !!p.layers, d = design(p), stack = d.layers.map((s, i) => ({ s, k: d.layers.length - 1 - i })).reverse(), O = edge(p.edge, p.diam / 2, p.n); M.stack = true; M.unit = p.diam; M.size = String(+p.diam.toFixed(1));
    if (many && p.back) stack.unshift({ s: pierce(null, O, [], hook(p, O)), k: -1 }); const tiers = [], lines = [], shade = k => .46 + .54 * (k + 1) / (p.layers || 1);
    // i numeri vanno sul rovescio, dove il legno è più largo; nel rilievo stanno sotto lo strato davanti, insieme al contorno guida
    stack.forEach(({ s, k }, i) => {
      const next = stack[i + 1], hide = next && d.dome ? G.tidy(G.offset(G.inter(next.s, [G.rect(-p.diam * .18, -p.diam, p.diam * .18, 0)]), -.7)) : [], room = hide.length && G.offset(hide, -2.1).length > 0, guide = d.dome && next ? G.offset([next.s[0]], -.4) : [];
      const q = M.part({ id: 'layer' + k, name: !many ? 'Mandala' : k < 0 ? 'Fondo del mandala' : 'Strato {0}', args: many && k >= 0 ? [k + 1] : [], group: 'layer', frame: M.flat((i + .5) * T), shape: s, slim: true, tint: many ? k < 0 ? .38 : shade(k) : 1, flip: !room, hide: room ? hide : null, noNum: !many, ex: [0, i * .2, 0], k });
      if (guide.length) lines.push([q, guide.map(r => [...r, r[0]])]);   // già lontano dalle aperture: non serve ritagliarlo
      tiers.push(q); if (i) M.joints.push({ type: 'glue', a: tiers[i - 1], b: q, area: G.areaOf(q.shape) });
      M.step(q.name, !many ? 'Il pezzo è uno solo: spingi fuori i ritagli dalle aperture e carteggia leggermente il rovescio.' : !i ? 'Appoggia questo strato su un piano: è il più lontano da chi guarda.' : d.dome ? 'Incolla lo strato al centro di quello sotto, dentro il contorno inciso.' : 'Incolla lo strato allineando i bordi a quello sotto.', [{ part: q, dir: [0, -1, 0] }], q.args);
    });
    if (!many) M.tips = ['Fai uscire i ritagli piccoli con uno stuzzicadenti, dal davanti verso il rovescio.', 'I ponticelli sono sottili: tieni il pezzo in piano e non piegarlo.', 'Per dare colore, incolla dietro un cartoncino o un secondo pannello.'];
    if (p.hang !== 'no') M.needs = [['Nastro per appendere', [], 1]];
    M.extra = [['Aperture', d.holes]]; M.panel = { lost: [], area: 0, loose: 0, depth: stack.length * T, layers: stack.length }; M.finish(); for (const [q, m] of lines) q.marks = m; return M;
  }

  /* ---- Pagina ---- */
  const icon = { one: '<circle cx="15" cy="15" r="12"/><path d="M15 15C11 11 12 7 15 4c3 3 4 7 0 11zM15 15c4-4 8-3 11 0-3 3-7 4-11 0zM15 15c4 4 3 8 0 11-3-3-4-7 0-11zM15 15c-4 4-8 3-11 0 3-3 7-4 11 0z"/>', many: '<path d="M15 3l12 6-12 6L3 9zM3 15l12 6 12-6M3 21l12 6 12-6"/><circle cx="15" cy="9" r="2"/>' };
  const styles = Object.entries(STYLES).map(([k, s]) => [k, s.name]), EDGES = [['round', 'Tondo'], ['petal', 'Petali'], ['lotus', 'Loto'], ['star', 'Stella'], ['flame', 'Fiamme']];
  const fields = (ready, names, more = []) => [
    { t: 'Disegno', f: [{ k: 'ready', l: 'Disegni pronti', menu: 1, preset: ready, names }, { k: 'style', l: 'Stile', opts: styles }, { k: 'seed', l: 'Numero del disegno', a: 1, b: 9999, hint: 'Lo stesso numero, con le stesse misure, dà sempre lo stesso mandala.' }, { k: '_dice', act: 'dice', al: 'Nuovo disegno' }] },
    { t: 'Simmetria', f: [{ k: 'n', l: 'Spicchi', a: 4, b: 24 }, { k: 'rings', l: 'Anelli', a: 1, b: 10 }, { k: 'density', l: 'Densità dei dettagli', a: 1, b: 5 }] }, ...more,
    { t: 'Misure e contorno', f: [{ k: 'diam', l: 'Diametro', u: 'mm', a: 60, b: 1200, sb: 500 }, { k: 'edge', l: 'Contorno', seg: EDGES }, { k: 'thin', l: 'Ponticello più sottile', u: 'mm', a: .8, b: 6, s: .1, sb: 4, hint: 'Il legno fra due aperture non scende mai sotto questa misura.' }] },
    { t: 'Cornice', sw: 'frameOn', f: [{ k: 'frame', l: 'Larghezza della cornice', u: 'mm', a: 3, b: p => Math.max(6, Math.round(p.diam * .15)), s: .5, en: 'frameOn' }] },
    { t: 'Per appenderlo', f: [{ k: 'hang', l: 'Appendino', seg: [['no', 'Nessuno'], ['hole', 'Foro'], ['ring', 'Anello']] }, { k: 'hole', l: 'Diametro del foro', u: 'mm', a: 2, b: 12, s: .5, when: p => p.hang !== 'no', hint: 'L\'anello sporge oltre il diametro.' }] }];
  const base = { diam: 200, style: 'floral', seed: 1, n: 12, rings: 4, density: 3, thin: 1.6, edge: 'lotus', frameOn: false, frame: 6, hang: 'no', hole: 4, base: 'no' };
  const set = (l, extra) => { const ready = {}, names = {}; for (const [k, name, style, seed, n, rings, density, edge, o = {}] of l) { ready[k] = { style, seed, n, rings, density, edge, ...extra, ...o }; names[k] = name; } return [ready, names]; };
  const ONE = set([
    ['lotus', 'Loto', 'floral', 2, 6, 3, 3, 'lotus'], ['rosette', 'Rosone', 'gothic', 1, 12, 4, 3, 'round'], ['doily', 'Centrino di pizzo', 'lace', 3, 12, 4, 3, 'petal'], ['ray', 'Raggiera', 'spikes', 1, 12, 4, 3, 'star'], ['tiles', 'Piastrella', 'geo', 1, 8, 4, 3, 'round'], ['frost', 'Cristallo di neve', 'snow', 2, 6, 4, 3, 'star'], ['scroll', 'Volute', 'curls', 2, 8, 3, 3, 'lotus']], { frameOn: false });
  const MANY = set([
    ['lotus', 'Loto profondo', 'floral', 2, 8, 3, 2, 'lotus', { depth: 'cut', layers: 5 }], ['well', 'Pozzo di petali', 'floral', 3, 12, 4, 3, 'round', { depth: 'bowl', layers: 6 }], ['dahlia', 'Dalia', 'floral', 4, 12, 4, 3, 'lotus', { depth: 'dome', layers: 6 }], ['star', 'Stella a rilievo', 'geo', 2, 8, 4, 3, 'star', { depth: 'dome', layers: 5 }], ['window', 'Rosone profondo', 'gothic', 1, 12, 3, 2, 'round', { depth: 'cut', layers: 5 }], ['sun', 'Sole', 'curls', 2, 12, 3, 2, 'flame', { depth: 'cut', layers: 5 }]], { frameOn: false, twist: true });
  Modelli.add({ id: 'mandala', page: 'layer', ord: 1, icon: icon.one, name: 'Mandala', file: 'mandala', plate: '', view: [.32, 1.02], build, def: { ...base }, fields: fields(...ONE) });
  Modelli.add({ id: 'mandalastrati', page: 'layer', ord: 2, icon: icon.many, name: 'Mandala a strati', file: 'mandala_strati', plate: '', view: [.32, 1.02], build, def: { ...base, ...MANY[0].lotus, step: 2, back: true },
    fields: fields(...MANY, [{ t: 'Strati', f: [{ k: 'layers', l: 'Numero di strati', a: 2, b: 10 }, { k: 'depth', l: 'Profondità', seg: [['cut', 'A intaglio'], ['bowl', 'Conca'], ['dome', 'Rilievo']], hint: 'A intaglio: le aperture si stringono verso il fondo. Conca: il centro è il punto più lontano. Rilievo: gli strati davanti sono più piccoli e il centro sporge.' }, { k: 'step', l: 'Gradino fra gli strati', u: 'mm', a: .5, b: 10, s: .1, sb: 6, when: p => p.depth === 'cut', hint: 'Nelle aperture piccole il gradino si riduce da solo.' }, { k: 'twist', l: 'Strati girati di mezzo petalo', sw: 1, when: p => p.depth !== 'cut' }, { k: 'back', l: 'Fondo pieno', sw: 1 }] }]) });
  return { STYLES, EDGE, design, edge, turn, flip, lobes };
})();
