// Colosseo (80 d.C.): ellisse di 188 × 156 m, 48 di altezza, tre ordini di arcate e un attico con finestrelle; arena di 83 × 48 m.
// Setti a raggiera con le gradinate, infilati di lato negli anelli; attorno, i tratti di facciata si innestano sulle linguette degli anelli.
Modelli.add((() => {
  const G = Geo, K = Monumenti, V = Kit.v3, { mix } = G, { DETAIL, line, loop } = K;

  function build(p) {
    const M = K.start(p, L => L, (T, w) => 19 * T + 76 + 26 * w, 'length'), { T, wall } = M, L = M.H, f = L / 188, R = M.rich, m = wall + .3; M.H = 0;
    const A = 94 * f, B = 78 * f, n = [20, 24, 28][R], h1 = 12.2 * f, H = 48.5 * f;
    /* ---- Poligono: vertici a distanze uguali lungo l'ellisse ---- */
    const fine = Array.from({ length: 1441 }, (_, i) => { const a = i / 1440 * 2 * Math.PI; return [A * Math.cos(a), B * Math.sin(a)]; }), cum = G.measure(fine), P = Array.from({ length: n }, (_, i) => G.at(fine, i / n, cum).p);   // (x, -z)
    const sp = v => [v[0], 0, -v[1]], side = Array.from({ length: n }, (_, i) => { const a = P[i], b = P[(i + 1) % n], d = G.unit(G.sub(b, a)); return { a, b, d, w: G.dist(a, b), c: G.lerp(a, b, .5), m: [d[1], -d[0]] }; });
    const bend = i => { const d0 = side[(i + n - 1) % n].d, d1 = side[i % n].d; return Math.acos(G.clamp(G.dot(d0, d1), -1, 1)); };
    // parte ancora alta: poco più di metà giro, dal retro alla sinistra di chi guarda
    const tall = side.map(q => { if (!p.ruin) return true; const a = Math.atan2(q.c[1] / B, q.c[0] / A), d = Math.atan2(Math.sin(a - 2.05), Math.cos(a - 2.05)); return Math.abs(d) < 1.72; }), high = i => tall[i % n] || tall[(i + n - 1) % n];
    const base = K.ground(M, { a: A + 1, b: B + 1, text: this.plate, m: .7 });

    /* ---- Setti con la gradinata ---- */
    const cut = i => T / Math.cos(bend(i) / 2) + T / 2 * Math.tan(bend(i) / 2) + .12, deep = 50 * f, seat = [6, 8, 11][R], y0 = 4.5 * f, yt = 35 * f, lip = Math.max(9 * f, 2.4 * wall + T);
    const depthAt = y => mix(deep, lip, G.clamp((y - y0) / (yt - y0), 0, 1));
    const yk = [h1, 2 * h1, 3 * h1], fins = P.map((v, i) => {
      const w = G.unit(G.add(side[i].m, side[(i + n - 1) % n].m)), u = sp(w), up = high(i), r0 = -cut(i), stairs = []; for (let k = 0; k < seat; k++) { const y = mix(y0, yt, k / seat), y2 = mix(y0, yt, (k + 1) / seat), d = depthAt(y); stairs.push([-d, k ? y : 0], [-d, y2]); }
      let s = [[[r0, 0], [r0, up ? 46.5 * f : 40 * f], [-lip, up ? 46.5 * f : 40 * f], [-lip, yt], ...stairs.reverse()]]; if (G.area(s[0]) < 0) s[0].reverse();
      if (!up) s = G.inter(s, [G.rect(-999, 0, 0, yk[1] + T / 2 + Math.max(wall + .8, 2.6 * f))]);
      if (p.vaults) { const hole = [], a = -deep * .74, b = r0 - m; for (const [y, h, x0] of [[1.2 * f + m, h1 - T / 2 - 1.2 * f - 2 * m, a]]) { const c = R > 1 ? 3 : 2, W = (b - x0) / c; for (let k = 0; k < c; k++) { const x = x0 + (k + .5) * W, hh = Math.min(h, (yt - y0) * (deep + x - W / 2) / (deep - lip) + y0 - y - m); if (hh > 4 && W - m > 3) hole.push(K.arch(x, y, W - m, hh)); } } s = G.diff(s, G.merge(hole)); }
      const q = M.part({ id: 'fin' + i, name: 'Setto {0}', args: [i + 1], group: 'wall', frame: { o: sp(v), u, v: K.UP, n: V.cross(u, K.UP) }, shape: s, ex: V.mul(u, .18) }); q.out = u; q.r0 = r0; q.up = up; return q;
    });

    /* ---- Anelli: il terzo segue solo la parte alta ---- */
    const rings = yk.map((y, k) => {
      const d = depthAt(y), sol = G.offset([P], -d, 'miter'); let s = G.diff([P], sol);
      if (k === 2 && p.ruin) { const keep = side.filter((_, i) => tall[i]).map(q => [[0, 0], G.mul(q.a, 1.5), G.mul(q.b, 1.5)]); s = G.inter(s, G.merge(keep)); }
      const q = M.part({ id: 'ring' + k, name: 'Anello {0}', args: [k + 1], group: 'floor', flip: true, frame: M.flat(y), shape: s, ex: [0, .1 + k * .16, 0] }); return q;
    });
    // al bordo della parte alta l'anello finisce sulla mezzeria del setto: gli si dà un po' di appoggio oltre
    rings.forEach((r, k) => { if (k === 2 && p.ruin) { const e = P.map((_, i) => i).filter(i => high(i) && tall[i] !== tall[(i + n - 1) % n]); r.shape = G.inter(G.union(r.shape, G.merge(e.map(i => { const w = G.unit(G.add(side[i].m, side[(i + n - 1) % n].m)); return G.bar(P[i], G.mul(w, -1), 0, depthAt(yk[2]), T + 2 * wall + 1); }))), [P]); } });
    rings.forEach((r, k) => fins.forEach(q => { if (k < 2 || q.up) M.lap(r, q, q.out); }));

    /* ---- Facciata: un tratto per lato del poligono ---- */
    const per = Math.max(1, Math.min([2, 3, 3][R], Math.floor((side[0].w - 2 * T * .13 - wall) / (wall + 3.2)))), panels = side.map((q, i) => {
      const t0 = T * Math.tan(bend(i) / 2) + .06, t1 = T * Math.tan(bend(i + 1) / 2) + .06, x0 = -q.w / 2 + t0, x1 = q.w / 2 - t1, full = tall[i], marks = [], holes = [], gaps = [], W = Math.min(-x0, x1), step = 2 * W / per, aw = Math.min(step - wall - .4, 4.6 * f);
      const next = tall[(i + 1) % n], prev = tall[(i + n - 1) % n], hl = 2 * h1 + T / 2 + Math.max(wall + .6, 2.2 * f), top = full ? [H, H] : [hl, hl];
      let shape = [[x0, 0], [x1, 0], [x1, top[1]], [x0, top[0]]];
      if (full && p.ruin && (!next || !prev)) { const s = next ? -1 : 1, e = s > 0 ? x1 : x0, o = s > 0 ? x0 : x1, a = 3 * h1 + T / 2 + wall + .8; shape = [[o, 0], [e, 0], [e, a], [mix(e, o, .55), H], [o, H]]; if (s < 0) shape.reverse(); }   // sperone obliquo dove la facciata si interrompe
      const u = V.cross(K.UP, sp(q.m)), o = V.sub(sp(q.c), V.mul(sp(q.m), T / 2));
      const pt = M.part({ id: 'wall' + i, name: 'Facciata, tratto {0}', args: [i + 1], group: 'wall', frame: { o, u, v: K.UP, n: sp(q.m) }, shape: [shape], ex: V.mul(sp(q.m), .42) });
      const lv = full ? 3 : 2; for (let j = 0; j < lv; j++) {
        const y = j * h1, lo = j ? y + T / 2 + m : 0, hi = y + h1 - T / 2 - m; K.row(per, W, x => (j ? holes : gaps).push(K.arch(x, j ? lo : -5, aw, hi - lo + (j ? 0 : 5)))); marks.push(line(x0 + .5, y + h1 + T / 2 + .2, x1 - .5, y + h1 + T / 2 + .2));
        if (R) for (let k = 0; k <= per; k++) { const x = -W + k * step; if (Math.abs(x) < W - .6) marks.push(line(x, lo + (j ? 0 : .8), x, y + h1 - T / 2 - m + .2)); }
      }
      if (full) { const y = 3 * h1 + T / 2, c = (y + H) / 2 + .6 * f, w = Math.max(1.5, 1.7 * f); K.row(per, W, (x, k) => { if ((k + i) % 2 || per < 2) holes.push(G.rect(x - w / 2, c - w * .7, x + w / 2, c + w * .7)); }); marks.push(line(x0 + .5, H - 1.7 * f, x1 - .5, H - 1.7 * f)); }
      pt.H = H; pt.lo = 0; K.dress(M, pt, { holes, gaps, marks }); pt.q = q; pt.band = h1 - T / 2 - m + .1; return pt;
    });
    // linguette degli anelli dentro la facciata: due per tratto e per anello
    panels.forEach((pt, i) => rings.forEach((r, k) => { if (k === 2 && !tall[i]) return; const q = side[i], w = Math.min(q.w * .2, 14); for (const s of [-1, 1]) { const at = G.sub(G.add(q.c, G.mul(q.d, s * q.w * .25)), G.mul(q.m, T / 2)); K.peg(M, r, pt, 0, w, 1, { dir: sp(q.d), at: [at[0], yk[k], -at[1]], root: .5 }); } }));
    for (const q of fins) { const a = -deep, b = q.r0, w = (b - a) * .16; for (const k of [.3, .72]) K.peg(M, q, base, mix(a, b, k), w, -1); }
    if (p.details) {                              // arena con i corridoi sotterranei
      const a = (41 - 1.5) * f, b = (24 - 1.5) * f; base.marks.push(loop(G.circle([0, 0], a, b))); const c = [3, 5, 7][R]; for (let i = 0; i < c; i++) { const y = b * .8 * ((i + .5) / c * 2 - 1), x = a * Math.sqrt(1 - (y / b) ** 2) - 1.5 * f; base.marks.push(line(-x, y, x, y)); }
    }

    const first = fins.find(q => q.up && fins.indexOf(q) > 0) || fins[0], rest = fins.filter(q => q !== first);
    M.step('Primo setto', 'Appoggia uno dei setti alti sul tavolo: farà da guida per gli anelli.', [{ part: first, dir: [0, 0, 1] }]);
    M.step('Anelli', p.ruin ? 'Infila i tre anelli nelle fessure del setto. Quello interrotto va in alto.' : 'Infila i tre anelli nelle fessure del setto, il più largo in basso.', rings.map(part => ({ part, dir: first.out })));
    M.step('Setti', 'Infila gli altri setti di lato, uno alla volta, cominciando da quello opposto al primo.', rest.sort((a, b) => V.dot(a.out, first.out) - V.dot(b.out, first.out)).map(part => ({ part, dir: V.mul(part.out, -1) })));
    M.step('Base', 'Infila la base da sotto, sulle linguette dei setti.', [{ part: base, dir: K.UP }]);
    M.step('Facciata', 'Premi i tratti di facciata sulle linguette degli anelli, uno accanto all\'altro.', panels.map(part => ({ part, dir: V.mul(sp(part.q.m), -1) })));
    return K.finish(M);
  }

  return {
    id: 'colosseo', name: 'Colosseo', file: 'colosseo', plate: 'COLOSSEVM', ord: 8, based: true, build, view: [.35, .5],
    icon: '<path d="M2 23V8.500C5 6 10 5 15 5l4 5.500c4 .3 7 1.200 9 2.500v10C25 25 20 26 15 26S5 25 2 23zM2 13c4 2.500 9 3 13 3s10-.5 13-3M2 18c4 2.500 9 3 13 3s10-.5 13-3M6 12.500V10M10 13.500V11M14 14v-2.500M6 17.500v-2M11 18.500v-2M16 19v-2M21 18.500v-2M25 17.500v-2M6 23v-2.500M11 24v-2.500M16 24.500V22M21 24v-2.500M25 23v-2.500"/>',
    def: { length: 280, rich: 'mid', ruin: true, vaults: true, text: '' },
    fields: [{ t: 'Dimensioni', f: [{ k: 'length', l: 'Lunghezza', u: 'mm', a: 180, b: 900, sb: 600 }] }, { t: 'Dettagli', f: [DETAIL, { k: 'ruin', l: 'Com\'è oggi, con la parte crollata', sw: 1 }, { k: 'vaults', l: 'Archi nei setti', sw: 1 }] }]
  };
})());
