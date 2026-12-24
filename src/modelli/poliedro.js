// Lampada poliedrica: facce traforate accostate spigolo contro spigolo e legate con fascette o cordino.
// La faccia orizzontale regge la luce, quella opposta resta aperta per arrivare alla lampadina.
(() => {
  const G = Geo, L = Lampade, V = Kit.v3, { TAU } = L, { clamp, mix } = G, F = (1 + Math.sqrt(5)) / 2;
  const cyc = l => l.flatMap(([a, b, c]) => [[a, b, c], [c, a, b], [b, c, a]]), sg = l => { const o = new Map(); for (const v of l) for (let i = 0; i < 8; i++) { const q = v.map((x, k) => i >> k & 1 ? -x : x).map(x => x || 0); o.set(q.map(x => x.toFixed(6)).join(), q); } return [...o.values()]; };
  const SOLIDS = {
    icosa: ['Icosaedro, 20 triangoli', sg(cyc([[0, 1, F]]))], dodeca: ['Dodecaedro, 12 pentagoni', sg([[1, 1, 1], ...cyc([[0, 1 / F, F]])])], octa: ['Ottaedro, 8 triangoli', sg(cyc([[1, 0, 0]]))],
    cubocta: ['Cubottaedro, quadrati e triangoli', sg(cyc([[1, 1, 0]]))], icosidodeca: ['Icosidodecaedro, pentagoni e triangoli', sg([...cyc([[0, 0, F]]), ...cyc([[.5, F / 2, F * F / 2]])])]
  }, memo = {};
  // Facce del solido: piani per tre vertici che lasciano tutti gli altri da una parte
  function faces(k) {
    if (memo[k]) return memo[k]; const P = SOLIDS[k][1], N = P.length, seen = new Set(), out = [];
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) for (let c = b + 1; c < N; c++) {
      let n = V.cross(V.sub(P[b], P[a]), V.sub(P[c], P[a])); if (V.len(n) < 1e-6) continue; n = V.unit(n); let h = V.dot(n, P[a]); if (h < 0) { n = V.mul(n, -1); h = -h; } if (h < 1e-6 || P.some(q => V.dot(n, q) > h + 1e-6)) continue;
      const on = P.map((_, i) => i).filter(i => V.dot(n, P[i]) > h - 1e-6), key = on.join(); if (seen.has(key)) continue; seen.add(key);
      const m = V.mul(n, h), u = V.unit(V.sub(P[on[0]], m)), v = V.cross(n, u); on.sort((i, j) => { const f = q => { const d = V.sub(P[q], m); return Math.atan2(V.dot(d, v), V.dot(d, u)); }; return f(i) - f(j); }); out.push({ n, h, on });
    }
    return memo[k] = { P, out };
  }

  function build(p0) {
    const p = { ...p0 }, T = p.T, wall = p.wall, hang = p.mode === 'hang', { P, out } = faces(SOLIDS[p.solid] ? p.solid : 'icosa'), tie = p.tie, inset = wall + tie / 2 + .3, rim = Math.max(p.rim, 2 * inset);
    // la faccia più grande va in orizzontale
    const flat = out.reduce((a, f) => f.on.length > a.on.length ? f : a), y = V.mul(flat.n, -1), x = V.unit(V.sub(P[flat.on[0]], V.mul(flat.n, flat.h))), z = V.cross(x, y), spin = q => [V.dot(q, x), V.dot(q, y), V.dot(q, z)];
    const feet = !hang && p.under > 2 * T, y0 = feet ? p.under : 0, inr = V.len(V.sub(V.mul(V.add(P[flat.on[0]], P[flat.on[1]]), .5), V.mul(flat.n, flat.h))) / (2 * flat.h);   // raggio inscritto della faccia, per ogni mm di altezza
    const least = Math.ceil((L.hub(p) + rim + T) / inr + y0); let H = p.height; if (H < least) H = least;
    // la luce deve stare lontana dalle facce inclinate: distanza dei piani dal cilindro che la contiene
    const slope = out.filter(f => Math.abs(V.dot(f.n, flat.n)) < .999).map(f => [V.dot(f.n, y), f.h]), roomy = H => { const k = (H - y0) / (2 * flat.h), c = flat.h * k, a = hang ? Math.max(T, 2 * c - T - p.bulbH) : T, b = hang ? 2 * c - T : Math.min(2 * c - T, T + p.bulbH); return (p.bulbH + 2 * T + L.air(p) < 2 * c || inr * (H - y0) - 2 * T - rim > L.reach(p)) && slope.every(([s, h]) => h * k - T - Math.sqrt(1 - s * s) * p.bulbD / 2 - Math.max(s * (a - c), s * (b - c)) >= L.air(p) + .5); };
    while (!roomy(H) && H < 2500) H = Math.ceil(H * 1.02); p.height = H; const k = (H - y0) / (2 * flat.h), wide = Math.max(...P.map(q => V.len(q))) * 2 * k; p.diam = Math.round(wide);
    const M = L.start(p); M.size = String(+H.toFixed(1)); M.lamp.hand = true; if (H !== p0.height) M.notes.push(['Altezza portata a {0} mm: serve spazio per la luce', H]);
    const Q = P.map(q => V.add(V.mul(spin(q), k), [0, y0 + flat.h * k, 0])), list = out.map(f => ({ on: f.on, n: spin(f.n) })), mid = f => V.mul(f.on.reduce((s, i) => V.add(s, Q[i]), [0, 0, 0]), 1 / f.on.length); list.forEach(f => f.c = mid(f));
    list.sort((a, b) => Math.round(a.c[1] - b.c[1]) || Math.atan2(a.c[2], a.c[0]) - Math.atan2(b.c[2], b.c[0]));
    const carry = hang ? list.length - 1 : 0, bare = hang ? 0 : list.length - 1; let open = 0;

    // facce che si toccano solo in un vertice: la punta si accorcia quanto basta perché gli spessori non si incontrino
    const trim = (f, fr, ring, s) => { f.on.forEach((v, j) => { const to = V.unit(V.sub(f.c, Q[v])); let d = 0; for (const g of list) if (g !== f && g.on.includes(v) && g.on.filter(k => f.on.includes(k)).length === 1) d = Math.max(d, T / Math.tan(Math.acos(clamp(V.dot(to, V.unit(V.sub(g.c, Q[v]))), -1, 1)) / 2) + .15); if (!d) return; const a = ring[j], e = G.unit(G.mul(a, -1)), n = G.perp(e), b = G.add(a, G.mul(e, d)), W = 4 * H; s = G.inter(s, [[G.add(b, G.mul(n, W)), G.add(b, G.mul(n, -W)), G.add(G.add(b, G.mul(n, -W)), G.mul(e, W)), G.add(G.add(b, G.mul(n, W)), G.mul(e, W))]].map(r => G.area(r) < 0 ? r.reverse() : r)); }); return s; };
    L.coarse(M, 3.2 * (H - y0) ** 2);
    const parts = list.map((f, i) => {
      const u = V.unit(V.sub(Q[f.on[1]], Q[f.on[0]])), fr = { o: V.sub(f.c, V.mul(f.n, T / 2)), u, v: V.cross(f.n, u), n: f.n }, ring = f.on.map(j => Kit.to2(fr, Q[j])), m = f.on.length;
      // gli spigoli interni delle lastre vicine si toccano appena: dipende dall'angolo fra le due facce
      const mate = f.on.map((a, j) => list.find(g => g !== f && g.on.includes(a) && g.on.includes(f.on[(j + 1) % m]))), back = T / Math.tan((Math.PI - Math.acos(clamp(V.dot(f.n, mate[0].n), -1, 1))) / 2) + .15, s = trim(f, fr, ring, G.offset([ring], -back, 'miter')), ir = G.toEdge(s, [0, 0]);
      let shape = s; if (i === carry) shape = G.diff(L.drill(s, p), L.windows(L.hub(p), ir - rim, m, Math.max(feet ? T + 2 * wall + 3 : 6, 3 * wall), Math.atan2(ring[0][1], ring[0][0]))); else { const I = G.offset(s, -rim, 'miter').filter(r => G.area(r) > 0); shape = L.pierce(s, I, p, i % 3, i === bare ? 'open' : p.pattern); if (i === bare) open = 2 * (ir - rim); }
      const holes = []; ring.forEach((a, j) => { const b = ring[(j + 1) % m], d = G.unit(G.sub(b, a)), e = G.perp(d), l = G.dist(a, b), at = l - 2 * back / Math.tan(Math.PI * (m - 2) / m / 2) > 45 ? [-.24 * l, .24 * l] : [0]; f.ties = at.length; for (const t of at) holes.push(G.circle(G.add(G.lerp(a, b, .5), G.add(G.mul(d, t), G.mul(e, back + inset))), tie / 2)); });
      f.mate = mate; f.ir = ir; f.turn = ring; return f.q = M.part({ id: 'face' + i, name: i === carry ? 'Piano della luce' : i === bare ? 'Faccia aperta' : 'Faccia {0}', args: [i + 1], group: 'wall', flip: true, frame: fr, shape: G.diff(shape, holes), slim: i !== carry && i !== bare && L.fine(p), ex: V.mul(f.n, .28) });
    });
    const seen = new Set(); for (const f of list) for (const g of f.mate) { const key = [f.q.id, g.q.id].sort().join(); if (seen.has(key)) continue; seen.add(key); M.joints.push({ type: 'glue', kind: 'tie', a: f.q, b: g.q, area: 1 }); M.lamp.ties += f.ties; }
    let stand = []; if (feet) {
      const f = list[0], q = f.q, r0 = L.hub(p) - 2, r1 = f.ir - rim, w = clamp((r1 - r0) * .55, 7, 24), d0 = V.unit(V.sub(Q[f.on[0]], f.c)), a0 = Math.atan2(-d0[2], d0[0]), m = f.on.length;
      stand = L.legs(M, q, { r: Math.max(r0 + wall + w / 2, mix(r0, r1, .5)), w, out: Math.max(f.ir * 1.35, r0 + w + 3 * T), y: y0 + T / 2, n: m, a0 });
    }

    const rows = []; for (const f of list) { const r = rows[rows.length - 1]; if (r && Math.abs(r[0].c[1] - f.c[1]) < 1) r.push(f); else rows.push([f]); }
    rows.forEach((r, i) => { const items = r.map(f => ({ part: f.q, dir: V.mul(f.n, -1), free: true })); if (!i) M.step('Prima faccia', stand.length ? 'Infila le zampe nel piano della luce, da sotto, e rimettilo in piedi.' : 'Appoggia la prima faccia sul tavolo, con il numero verso l\'interno.', [...items, ...stand.map(part => ({ part, dir: L.UP }))]);
      else if (i === rows.length - 1) M.step('Ultima faccia', hang ? 'Lega per ultima la faccia che regge la luce, poi stringi tutte le fascette.' : 'Lega la faccia aperta da un solo lato: farà da sportello per cambiare la lampadina.', items);
      else M.step('Giro {0}', 'Accosta le facce spigolo contro spigolo e legale fra loro attraverso i fori, senza stringere del tutto.', items, [i]); });
    M.extra.push(['Punti da legare', M.lamp.ties], ['Apertura', Math.floor(open), 'mm']); return L.finish(M, { carrier: parts[carry], open, hand: true, pierced: true });
  }

  const S = L.SOURCES, base = { ...L.def, mode: 'hang', solid: 'icosa', height: 280, rim: 12, tie: 3, pattern: 'open', cell: 18, thin: 2, seed: 1 }, ready = {}, names = {}; delete base.diam;
  for (const [k, name, o] of [['crystal', 'Cristallo', {}], ['geode', 'Geode', { solid: 'dodeca', pattern: 'cells', cell: 20, height: 280, seed: 5 }], ['snowball', 'Fiocco di neve', { solid: 'icosa', pattern: 'star', cell: 20, height: 300 }], ['bee', 'Favo', { mode: 'table', ...S.e14, solid: 'cubocta', pattern: 'hex', cell: 14, height: 270 }], ['bubble', 'Bolla', { solid: 'icosidodeca', pattern: 'bubbles', cell: 20, height: 340, seed: 2 }], ['gem', 'Gemma', { mode: 'table', ...S.disc, solid: 'octa', pattern: 'rhomb', cell: 16, height: 170 }]]) { ready[k] = { ...base, ...o }; delete ready[k].base; names[k] = name; }
  Modelli.add({
    id: 'poliedro', page: 'lamp', ord: 4, name: 'Poliedro', file: 'lampada_poliedro', plate: '', view: [.45, .2], build, icon: '<path d="M15 3l11 6.500v11L15 27 4 20.500v-11zM15 3L8.500 13.500h13zM8.500 13.500L15 24l6.500-10.500M4 9.500l4.500 4M26 9.500l-4.500 4M4 20.500l11 3.500 11-3.500M15 24v3M4 20.500l4.500-7M26 20.500l-4.500-7"/>', def: { ...base },
    fields: [{ t: 'Lampada', f: [{ k: 'ready', l: 'Modelli pronti', menu: 1, preset: ready, names }, L.MODE, { k: 'solid', l: 'Solido', opts: Object.entries(SOLIDS).map(([k, v]) => [k, v[0]]) }, { k: 'height', l: 'Altezza', u: 'mm', a: 100, b: 900, sb: 500, hint: 'Fra due facce opposte, zampe comprese.' }] },
      { t: 'Facce', f: [...L.PIERCE, { k: 'rim', l: 'Bordo delle facce', u: 'mm', a: 6, b: 40, s: .5 }, { k: 'tie', l: 'Fori per fascette o cordino', u: 'mm', a: 1.5, b: 6, s: .5, hint: 'Per una fascetta larga 2,5 mm bastano fori da 3.' }] }, L.LIGHT]
  });
})();
