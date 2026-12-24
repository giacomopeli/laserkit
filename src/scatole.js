// Parti comuni delle scatole: lastre ad angolo, dita, divisori, viti, trafori.
// Regola unica: dove due lastre si incontrano, lo spigolo è diviso in tratti e ogni tratto appartiene a una sola delle due.
// Misure nel sistema della scatola: x a destra, y in alto, z verso chi guarda. Un banco può essere ruotato e spostato (cassetti, coperchi).
const Scatole = (() => {
  const G = Geo, V = Kit.v3, AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  const FINGER = { finger: 9, joint: 'finger', screw: 'M3', screwL: 12, nutBack: 3, press: 0 };
  // d: diametro; nut: dado, chiave fra le facce; h: altezza del dado, con un decimo di agio
  const SCREWS = { M2: { d: 2, nut: 4, h: 1.7 }, 'M2.5': { d: 2.5, nut: 5, h: 2.1 }, M3: { d: 3, nut: 5.5, h: 2.5 }, M4: { d: 4, nut: 7, h: 3.3 }, M5: { d: 5, nut: 8, h: 4.8 } };
  const place = (dir, t) => ({ dir, t, pt: p => V.add(dir(p), t) });
  const here = place(p => p, [0, 0, 0]), moved = t => place(p => p, t), upside = t => place(([x, y, z]) => [x, -y, -z], t);

  /* ---- Tratti lungo uno spigolo: [da, a, 1 se è della prima lastra] ---- */
  // Dita alternate in numero dispari: le estremità sono della prima lastra
  function fingers(lo, hi, p) {
    const L = hi - lo; let n = Math.max(3, 2 * Math.round((L / p.finger - 1) / 2) + 1); while (n > 3 && L / n < Math.max(1.3 * p.T, p.T + p.wall + .3)) n -= 2;   // il dito d'angolo resta attaccato alla parete
    if (p.joint === 'flat' || L / n < Math.max(1.5, .7 * p.T)) n = 1;
    return Array.from({ length: n }, (_, i) => [lo + L * i / n, lo + L * (i + 1) / n, 1 - i % 2]);
  }
  // Linguette della prima lastra, il resto è della seconda
  function fill(lo, hi, tabs) { const o = []; let a = lo; for (const [x, y] of tabs) { if (x > a) o.push([a, x, 0]); o.push([x, y, 1]); a = y; } if (hi > a) o.push([a, hi, 0]); return o; }
  // Una linguetta al centro di ogni tratto libero, o più se il tratto è lungo
  function tabs(spans, p) {
    const o = []; for (const [a, b] of spans) { const L = b - a; if (L < 3 * p.T && L < 9) continue; const n = Math.max(1, Math.round(L / 90)), w = Math.min(Math.max(p.finger, 2 * p.T), L / n * .5); for (let i = 0; i < n; i++) { const c = a + L * (i + .5) / n; o.push([c - w / 2, c + w / 2]); } }
    return o;
  }

  // Intaglio; con le creste a pressione i fianchi stringono di poco il dito
  function notch(p, d, a, b, w, e0, e1) {
    const n = G.perp(d), P = (t, h) => G.add(G.add(p, G.mul(d, t)), G.mul(n, h)), k = w / 2, s = w * .22;
    const r = [P(a, k), ...(e0 ? [P(a, s), P(a + e0, 0), P(a, -s)] : []), P(a, -k), P(b, -k), ...(e1 ? [P(b, -s), P(b - e1, 0), P(b, s)] : []), P(b, k)]; return r;
  }
  // Divide lo spigolo comune di A e B, percorso lungo d; le quote dei tratti sono misurate nello spazio lungo d
  // miter: le due lastre finiscono in quello spigolo, con un angolo qualsiasi. Il dito si ferma a filo della faccia esterna dell'altra
  // (sporge di tip oltre la linea media) e l'intaglio arretra solo fin dove quel dito arriva davvero.
  const inward = (M, q, l) => { const L = M.on(q, l); let e = G.perp(L.d); if (G.dot(G.sub(G.centroid(q.shape), L.p), e) < 0) e = G.mul(e, -1); return { p: L.p, d: L.d, e, v: V.add(V.mul(q.frame.u, e[0]), V.mul(q.frame.v, e[1])) }; };
  const tip = (T, k, s) => T * (1 - k) / (2 * s);
  function share(M, A, B, d, segs, o = {}) {
    const l = M.line(A, B, d), T = M.T, ia = o.miter && inward(M, A, l), ib = o.miter && inward(M, B, l), cos = o.miter ? V.dot(ia.v, ib.v) : 0, k = Math.abs(cos), back = cos < 0 ? tip(T, k, l.s) * k + T / 2 * l.s : T * (1 + k) / (2 * l.s), c = M.c / 4, z = (M.p.press || 0) / 2; segs = segs.filter(s => s[1] - s[0] > 1e-6);
    segs.forEach(([a, b, own], i) => { const q = own ? B : A, L = o.miter ? (own ? ib : ia) : M.on(q, l), far = 3 * l.w, w0 = o.miter ? back + M.c / 2 + far : l.w, p0 = o.miter ? G.add(L.p, G.mul(L.e, (back + M.c / 2 - far) / 2)) : L.p, first = !i, last = i === segs.length - 1, g = o.ext || 0; q.cuts.push(notch(p0, L.d, a - c - (first ? g : 0), b + c + (last ? g : 0), w0, first ? 0 : z, last ? 0 : z)); const w = own ? A : B, N = M.on(w, l); (w.guard ||= []).push(notch(N.p, N.d, a, b, l.w, 0, 0)); });   // guard: dove il pezzo regge l'altro, i trafori non passano
    M.joints.push({ type: 'finger', a: A, b: B, l, segs, out: o.miter && V.mul(ib.v, -1) }); if (o.bolt && M.p.joint === 'bolt') bolt(M, A, B, l, segs); return l;
  }
  const glue = (M, a, b, kind = 'glue') => M.joints.push({ type: 'glue', kind, a, b });
  // Vite e dado: foro nel dito centrale di A, scanalatura a T in B
  // attorno al foro devono restare almeno 0,8 mm di lastra per parte
  const boltMin = s => Math.round((s.d + 1.8) * 10) / 10;
  // Lungo la vite, dalla faccia interna di A: back mm di lastra che reggono il dado, poi il dado, poi la punta.
  // La vite (lunghezza sotto la testa) attraversa A e deve arrivare almeno in fondo al dado.
  const screwOf = p => SCREWS[p.screw] || SCREWS.M3, boltNeed = (p, T) => { const s = screwOf(p); return Math.ceil((T + p.nutBack + s.h) * 10) / 10; };
  // materiale davanti al dado consigliato: almeno il diametro della vite e la larghezza minima
  const backMin = p => Math.max(screwOf(p).d, p.wall);
  function bolt(M, A, B, l, segs) {
    const s = screwOf(M.p), back = M.p.nutBack, L = M.p.screwL; if (M.T < boltMin(s) || L < boltNeed(M.p, M.T)) return; const mid = (segs[0][0] + segs[segs.length - 1][1]) / 2, ok = segs.filter(x => x[2] && x[1] - x[0] >= s.d + 2 * M.wall && (segs.length < 4 || (x !== segs[0] && x !== segs[segs.length - 1])));
    if (!ok.length) { M.noBolt = (M.noBolt || 0) + 1; return; } ok.sort((a, b) => Math.abs((a[0] + a[1]) / 2 - mid) - Math.abs((b[0] + b[1]) / 2 - mid));
    const t = (ok[0][0] + ok[0][1]) / 2, a = M.on(A, l), b = M.on(B, l), p = G.add(b.p, G.mul(b.d, t)); let e = G.perp(b.d); if (G.dot(G.sub(G.centroid(B.shape), p), e) < 0) e = G.mul(e, -1);
    // p sta sul piano medio di A: la faccia interna di A è a T/2, la punta della vite a L - T/2
    const deep = L - M.T / 2 + .5, n0 = M.T / 2 + back, n1 = n0 + s.h;
    // scanalatura e tasca, con attorno la larghezza minima, stanno dentro B oltre la fascia degli incastri (larga T dal bordo),
    // lontano dagli altri tagli e dalle altre viti di B
    const zone = G.bar(p, e, M.T, Math.max(deep, n1) + M.wall, s.nut + .2 + 2 * M.wall), near = [...(B.boltZones || []), ...B.cuts.filter(c => c.length > 2)];
    const Z = G.merge([zone]); if (Math.abs(G.areaOf(G.diff(Z, G.offset(B.shape, -(M.T + M.c), 'miter')))) > .01 || near.length && Math.abs(G.areaOf(G.inter(Z, G.merge(near)))) > .01) { M.noBolt = (M.noBolt || 0) + 1; return; }
    (B.boltZones ||= []).push(zone);
    const hole = G.circle(G.add(a.p, G.mul(a.d, t)), s.d / 2 + .1), slot = [G.bar(p, e, 0, deep, s.d + .2), G.bar(p, e, n0, n1, s.nut + .2)];
    A.cuts.push(hole); B.cuts.push(...slot); (M.boltList ||= []).push({ A, B, hole, slot, Z, at: B.cuts.length, ring: G.circle(G.add(a.p, G.mul(a.d, t)), s.d / 2 + .1 + M.wall), atA: A.cuts.length }); M.bolts = (M.bolts || 0) + 1;
  }
  // A scatola finita: una vite incrociata da un taglio venuto dopo (fessure dei divisori) si toglie, e lo spigolo resta incollato
  function boltsLast(M) {
    const mine = new Set((M.boltList || []).flatMap(b => [b.hole, ...b.slot])), drop = new Set();
    for (const b of M.boltList || []) {
      const later = b.B.cuts.slice(b.at).filter(c => c.length > 2 && !mine.has(c)); const near = b.A.cuts.slice(b.atA).filter(c => c.length > 2 && !mine.has(c)), hit = (z, l) => l.length && Math.abs(G.areaOf(G.inter(z, G.merge(l)))) > .01; if (!hit(b.Z, later) && !hit([b.ring], near)) continue;
      drop.add(b.hole); b.slot.forEach(c => drop.add(c)); M.bolts--; M.noBolt = (M.noBolt || 0) + 1;
    }
    if (drop.size) for (const q of M.parts) q.cuts = q.cuts.filter(c => !drop.has(c));   // gli indici restano validi fino a qui
  }

  /* ---- Banco: le lastre di una scatola, con le loro misure locali ---- */
  // Nel piano della lastra le due coordinate sono (z,y) se è un fianco, (x,y) se è un fronte, (x,z) se è orizzontale
  function desk(M, X = here, unit = '') {
    const T = M.T, loc = (q, a, b) => q.ax === 'x' ? [q.at, b, a] : q.ax === 'z' ? [a, b, q.at] : [a, q.at, b];
    const p2 = (q, a, b) => Kit.to2(q.frame, X.pt(loc(q, a, b)));
    const poly = (q, pts) => { const r = pts.map(v => p2(q, ...v)); return G.area(r) < 0 ? r.reverse() : r; };
    const box = (q, a0, a1, b0, b1) => poly(q, G.rect(a0, b0, a1, b1)), disc = (q, a, b, r) => G.circle(p2(q, a, b), r);
    const round = (q, a0, a1, b0, b1, r) => poly(q, G.roundRect(a0, b0, a1, b1, r));
    // inn: verso della faccia interna, quella che porta il numero
    function plate(o) {
      const { ax, at, inn = 1, a, b, pts, ex = [0, 0, 0], ...rest } = o, f = ax === 'z' ? [[0, 0, at], [inn, 0, 0], AX.y] : ax === 'x' ? [[at, 0, 0], [0, 0, -inn], AX.y] : [[0, at, 0], AX.x, [0, 0, -inn]];
      const u = X.dir(f[1]), v = X.dir(f[2]), q = M.part({ ...rest, id: unit + o.id, unit, frame: { o: X.pt(f[0]), u, v, n: V.cross(u, v) }, shape: [], ex: X.dir(ex) });
      q.ax = ax; q.at = at; q.shape = [pts ? poly(q, pts) : box(q, ...a, ...b)]; return q;
    }
    const join = (A, B, ax, segs, o) => { const d = X.dir(AX[ax]), k = V.dot(X.t, d); return share(M, A, B, d, segs.map(([a, b, w]) => [a + k, b + k, w]), o); };
    const dir = d => X.dir(d);

    // Fondo e quattro pareti. y0: sotto del fondo; yb: piede delle pareti; tops: quota di ogni parete; lid: quota della lastra di chiusura
    function shell(S) {
      const { x0, x1, z0, z1, y0, yb = y0, tops } = S, n = S.names || {}, g = S.group || 'wall', E = S.ex ?? 1, p = M.p, edge = { bolt: 1 };
      const bottom = plate({ id: 'bottom', name: n.bottom || 'Fondo', group: g, ax: 'y', at: y0 + T / 2, inn: 1, a: [x0, x1], b: [z0, z1], ex: [0, -.22 * E, 0] });
      const front = plate({ id: 'front', name: n.front || 'Fronte', group: g, ax: 'z', at: z1 - T / 2, inn: -1, a: [x0, x1], b: [yb, tops.front], ex: [0, 0, .3 * E] });
      const back = plate({ id: 'back', name: n.back || 'Retro', group: g, ax: 'z', at: z0 + T / 2, inn: 1, a: [x0, x1], b: [yb, tops.back], ex: [0, 0, -.3 * E] });
      const side = (id, name, at, inn, e, top) => plate({ id, name, group: g, ax: 'x', at, inn, a: [z0, z1], b: [yb, top], pts: S.profile, ex: [e * E, 0, 0] });
      const left = side('left', n.left || 'Fianco sinistro', x0 + T / 2, 1, -.3, tops.left), right = side('right', n.right || 'Fianco destro', x1 - T / 2, -1, .3, tops.right), o = { bottom, front, back, left, right };
      for (const s of ['left', 'right']) { join(front, o[s], 'y', fingers(yb, Math.min(tops.front, S.cornerF ?? tops[s]), p), edge); join(back, o[s], 'y', fingers(yb, Math.min(tops.back, S.cornerB ?? tops[s]), p), edge); }
      const close = q => { join(front, q, 'x', fingers(x0, x1, p), edge); join(back, q, 'x', fingers(x0, x1, p), edge); join(left, q, 'z', fingers(z0, z1, p), edge); join(right, q, 'z', fingers(z0, z1, p), edge); };
      close(bottom);
      if (S.lid !== undefined) { o.top = plate({ id: 'top', name: n.top || 'Coperchio', group: g, ax: 'y', at: S.lid + T / 2, inn: -1, a: [x0, x1], b: [z0, z1], ex: [0, .4 * E, 0] }); close(o.top); }
      return o;
    }
    const walls = (o, key) => [['back', [0, 0, 1]], ['front', [0, 0, -1]], ['left', [1, 0, 0]], ['right', [-1, 0, 0]]].map(([k, d]) => ({ part: o[k], dir: dir(d), ...(key ? { bench: key } : {}) }));

    /* Divisori. cols: larghezze delle colonne; rows: per ogni colonna le profondità degli scomparti, dal retro al fronte.
       Le colonne vanno da fronte a retro con la fessura in alto; le traverse vi scendono sopra. */
    function dividers(S, B, cols, rows, o) {
      const p = M.p, zi0 = S.zi ?? S.z0 + T, zi1 = S.ze ?? S.z1 - T, xi0 = S.xi ?? S.x0 + T, xi1 = S.xe ?? S.x1 - T, yF = S.y0 + T, top = o.top, y0 = o.base ? yF - T : yF, xs = [], out = [];
      let x = xi0; cols.slice(0, -1).forEach(w => { x += w + T; xs.push(x - T / 2); });
      const zs = rows.map(r => { let z = zi0; return r.slice(0, -1).map(d => { z += d + T; return z - T / 2; }); });
      // due traverse quasi allineate non lasciano materiale fra le fessure: diventano una sola
      const all = zs.flat().sort((a, b) => a - b); let ref = null; const snap = new Map(); for (const z of all) { if (ref !== null && z - ref < T + M.wall + 1) { if (z - ref > .01) M.aligned = true; snap.set(z, ref); } else { ref = z; snap.set(z, z); } }
      const at = zs.map(l => l.map(z => snap.get(z))), lines = [...new Set(at.flat())].sort((a, b) => a - b), low = z => Math.min(top(z - T / 2), top(z + T / 2)), E = 5;
      const wallJoin = (w, q, wallTop, qTop) => {                     // parete e testa del divisore; una parete può mancare
        if (!w) return;
        const hi = Math.min(wallTop, qTop); let s;
        if (o.fixed) s = fingers(yF, hi, { ...p, joint: 'finger' }); else { const m = yF + (hi - yF) / 2; s = [[yF, m, 1], [m, wallTop + E, 0]]; }
        if (s.length === 1 && o.fixed) s = fill(yF, hi, [[yF + (hi - yF) * .3, yF + (hi - yF) * .7]]).map(([a, b, k]) => [a, b, 1 - k]);
        join(w, q, 'y', o.base ? [[y0, yF, 1], ...s] : s);
      };
      const col = xs.map((c, i) => {
        const near = [...new Set([...at[i], ...at[i + 1]])].sort((a, b) => a - b), zz = [S.z0, ...(o.knots || []), S.z1];
        const q = plate({ id: 'col' + i, name: 'Divisorio {0}', args: [i + 1], group: 'div', ax: 'x', at: c, a: [S.z0, S.z1], pts: [[S.z0, y0], [S.z1, y0], ...zz.slice().reverse().map(z => [z, top(z)])], ex: [0, .55, 0] });
        wallJoin(B.front, q, o.wall.front, top(S.z1)); wallJoin(B.back, q, o.wall.back, top(S.z0 + T));
        if (o.base) { const k = [zi0 - T / 2, ...near, zi1 + T / 2]; join(q, B.bottom, 'z', fill(S.z0, S.z1, tabs(k.slice(1).map((z, j) => [k[j] + T / 2, z - T / 2]), p))); }
        out.push(q); return q;
      });
      let n = 0;
      for (const z of lines) for (let i = 0; i < cols.length; i++) {
        if (!at[i].includes(z)) continue; let j = i; while (j + 1 < cols.length && at[j + 1].includes(z)) j++;
        const a = i ? xs[i - 1] - T / 2 : S.x0, b = j < cols.length - 1 ? xs[j] + T / 2 : S.x1, hi = low(z), cross = []; for (let k = i - 1; k <= j; k++) if (k >= 0 && k < xs.length) cross.push(k);
        const q = plate({ id: 'row' + n, name: 'Traversa {0}', args: [++n], group: 'div', ax: 'z', at: z, a: [a, b], b: [y0, hi], ex: [0, .85, 0] });
        for (const k of cross) { const m = yF + (hi - yF) / 2; join(col[k], q, 'y', [[y0, m, 1], [m, Math.max(top(z - T / 2), top(z + T / 2)) + 1, 0]]); }
        if (!i) wallJoin(B.left, q, o.wall.left ?? top(z), hi); if (j === cols.length - 1) wallJoin(B.right, q, o.wall.right ?? top(z), hi);
        if (o.base) { const k = [...(i ? [] : [xi0 - T / 2]), ...cross.map(c => xs[c]), ...(j === cols.length - 1 ? [xi1 + T / 2] : [])]; join(q, B.bottom, 'x', fill(a, b, tabs(k.slice(1).map((v, h) => [k[h] + T / 2, v - T / 2]), p))); }
        out.push(q); i = j;
      }
      out.plan = { xs, at: at.map(l => [...new Set(l)]) }; return out;
    }
    return { plate, join, shell, walls, dividers, poly, box, disc, round, p2, dir, X };
  }

  /* ---- Misure degli scomparti scritte a mano: "40 60 *" ---- */
  const list = s => Array.isArray(s) ? s : String(s || '').trim().split(/[;/\s]+/).flatMap(t => /^\d+,\d$/.test(t) ? [t.replace(',', '.')] : t.split(',')).filter(Boolean).map(t => { const v = parseFloat(t); return v > 0 ? v : null; });
  function cells(M, n, spec, total) {
    const room = total - (n - 1) * M.T, v = list(spec).slice(0, n), given = v.some(Boolean); while (v.length < n) v.push(null);
    let fix = v.reduce((s, x) => s + (x || 0), 0); const free = v.filter(x => !x).length, least = Math.min(10, room / n);
    if (given && (fix + free * least > room + .01 || (!free && fix < room - .01))) { const k = (room - free * least) / fix; for (let i = 0; i < n; i++) if (v[i]) v[i] *= k; fix *= k; M.notes.push(['Scomparti adattati allo spazio disponibile']); }
    return v.map(x => x || (room - fix) / free);
  }
  // Scomparti di ogni colonna: "1 2 3", altrimenti uguali per tutte
  const perCol = (n, rows, spec) => { const v = list(spec).map(x => Math.max(1, Math.min(12, Math.round(x || rows)))); return Array.from({ length: n }, (_, i) => v[i] ?? (v.length ? v[v.length - 1] : rows)); };

  /* ---- Trafori: motivi ripetuti dentro una zona, lontano dagli intagli ---- */
  const MOTIFS = {
    circle: r => G.circle([0, 0], r), hex: r => Array.from({ length: 6 }, (_, i) => G.rot([0, r], i * Math.PI / 3)), diamond: r => [[r, 0], [0, r], [-r, 0], [0, -r]],
    star: r => Array.from({ length: 10 }, (_, i) => G.rot([0, i % 2 ? r * .46 : r], i * Math.PI / 5)), heart: r => heart(80).map(v => [v[0] * r * .95, v[1] * r * .95])
  };
  function heart(n) { const o = []; for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n, s = Math.sin(t); o.push([s ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 16]); } return G.area(o) < 0 ? o.reverse() : o; }
  // zone: rettangolo [x0,y0,x1,y1] nel piano del pezzo
  function pierce(M, q, zone, kind, size) {
    if (kind === 'none' || zone[2] - zone[0] < 6 || zone[3] - zone[1] < 6) return 0; const gap = Math.max(M.wall, size * .18), hold = [...q.cuts, ...(q.guard || [])], keep = hold.length ? G.offset(G.merge(hold), M.wall + .5) : [], w = zone[2] - zone[0], h = zone[3] - zone[1]; let n = 0;
    if (kind === 'window') { const s = keep.length ? G.diff([G.rect(...zone)], keep) : [G.rect(...zone)]; for (const r of s) if (G.area(r) > 60 && s.every(o => o === r || G.area(o) > 0)) { q.cuts.push(...G.soften([r], Math.min(2, w / 8, h / 8))); n++; } return n; }
    const put = r => { if (keep.length && G.areaOf(G.inter([r], keep)) > .01) return; q.cuts.push(r); n++; };
    if (kind === 'slats') { const b = Math.max(3, size * .4), m = Math.max(1, Math.floor((w + gap * 1.6) / (b + gap * 1.6))), step = m > 1 ? (w - b) / (m - 1) : 0; for (let i = 0; i < m; i++) { const x = m > 1 ? zone[0] + i * step : (zone[0] + zone[2] - b) / 2; put(G.roundRect(x, zone[1], x + b, zone[3], b / 2)); } return n; }
    const shape = MOTIFS[kind](size / 2), bb = G.bbox([shape]), sw = bb[2] - bb[0], sh = bb[3] - bb[1], hex = kind === 'hex' || kind === 'circle', dx = sw + gap, dy = kind === 'diamond' ? (sh + gap * 1.45) / 2 : hex ? dx * .8661 : sh + gap, stag = hex || kind === 'diamond';
    const ny = Math.floor((h - sh) / dy) + 1; if (ny < 1) return 0; const y0 = (zone[1] + zone[3]) / 2 - (ny - 1) * dy / 2, ex = kind === 'diamond' ? dx + gap * .45 : dx, nx = Math.floor((w - sw) / ex) + 1;
    for (let j = 0; j < ny; j++) { const odd = stag && j % 2, k = odd ? nx - 1 : nx; for (let i = 0; i < k; i++) { const c = [(zone[0] + zone[2]) / 2 + (i - (k - 1) / 2) * ex, y0 + j * dy]; put(shape.map(v => [v[0] - (bb[0] + bb[2]) / 2 + c[0], v[1] - (bb[1] + bb[3]) / 2 + c[1]])); } }
    return n;
  }
  // Scritta incisa sulla faccia esterna del pezzo, che per questo non porta il numero
  function engrave(q, text, zone, turn = 1) {
    const t = Testo.write(text.trim()); if (!t.lines.length) return; const w = zone[2] - zone[0], h = zone[3] - zone[1], k = Math.min(h * .4, 24, w * .8 / Math.max(.3, t.w)), cx = (zone[0] + zone[2]) / 2, cy = (zone[1] + zone[3]) / 2, s = q.flip ? 1 : -1;
    q.flip = !q.flip; q.noNum = true; q.marks.push(...t.lines.map(l => l.map(v => [cx + s * turn * (v[0] - t.w / 2) * k, cy + turn * (v[1] - .5) * k])));
  }

  /* ---- Lastre piegate ---- */
  // La piega è descritta da dati (q.curve) e non da una funzione, così il pezzo può passare dal Worker alla pagina.
  // CURVES dà, per ogni tipo, le funzioni: bend = punto del pezzo nello spazio, fold(apertura) = piega a un'apertura data
  const CURVES = {
    ribbon(c) {
      const at = along(c), end = c.dev[c.dev.length - 1];
      return { bend: (v, h) => { const a = at(end - v[0]), p = G.add(a.p, G.mul(G.perp(a.d), h)); return [p[0], v[1], -p[1]]; } };
    }
  };
  const curve = (q, data) => { q.curve = data; return Object.assign(q, CURVES[data.kind](data)); };
  // Punto e direzione alla distanza s lungo un percorso; dev: distanze in sviluppo, soft: tratti flessibili
  function along({ path, dev, soft }) {
    const straight = i => G.unit(G.sub(path[i], path[i - 1]));
    const tangent = j => G.unit(G.sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]));
    return s => {
      let i = 1; while (i < dev.length - 1 && dev[i] < s) i++;
      const k = (s - dev[i - 1]) / (dev[i] - dev[i - 1]), curved = soft.some(z => s >= z[0] - .01 && s <= z[1] + .01);
      return { p: G.lerp(path[i - 1], path[i], k), d: curved ? G.unit(G.lerp(tangent(i - 1), tangent(i), G.clamp(k, 0, 1))) : straight(i) };
    };
  }

  /* ---- Parete continua, anche curva. path: punti in pianta (x, -z) ---- */
  // Restituisce un pezzo piano in sviluppo; nelle zone curve i tagli lo rendono flessibile
  function ribbon(M, o) {
    const { path, y0, y1, plates, stretch = 0, pitch = 2 } = o, T = M.T, turn = path.map((v, i) => i && i < path.length - 1 ? G.unit(G.sub(path[i + 1], v)) : null), bent = path.map((v, i) => { if (!turn[i]) return 0; const a = G.unit(G.sub(v, path[i - 1])); return Math.abs(Math.atan2(a[0] * turn[i][1] - a[1] * turn[i][0], G.dot(a, turn[i]))); });
    const cum = [0], dev = [0], soft = []; for (let i = 1; i < path.length; i++) { const L = G.dist(path[i - 1], path[i]), c = L < 12 && (bent[i - 1] > .004 || bent[i] > .004); cum.push(cum[i - 1] + L); dev.push(dev[i - 1] + L * (c ? 1 + stretch / 100 : 1)); if (c) { const s = soft[soft.length - 1]; if (s && Math.abs(s[1] - dev[i - 1]) < 1e-6) s[1] = dev[i]; else soft.push([dev[i - 1], dev[i]]); } }
    const e0 = o.trim[0], e1 = dev[dev.length - 1] - o.trim[1];
    const at = along({ path, dev, soft });
    // sviluppo percorso al contrario, così la faccia col numero è quella interna
    const LEN = dev[dev.length - 1];
    const q = M.part({ id: o.id, name: o.name, args: o.args || [], group: 'wall', frame: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, shape: [G.rect(LEN - e1, y0, LEN - e0, y1)], ex: o.ex || [0, 0, 0] }); curve(q, { kind: 'ribbon', path, dev, soft });
    const L = e1 - e0, [g0, g1] = o.grip || [e0, e1], w = Math.min(Math.max(2.2 * T, 5), L * .5), n = Math.max(1, Math.round((g1 - g0) / Math.max(o.every || 0, 3.2 * w))), tb = Array.from({ length: n }, (_, i) => { const c = g0 + (g1 - g0) * (i + .5) / n; return [c - w / 2, c + w / 2]; });
    for (const { part, lo, hi } of plates) {
      const shape = []; for (const [a, b] of tb) {
        const A = at(a).p, B = at(b).p, m = at((a + b) / 2).p, c = G.lerp(A, B, .5), sag = G.dist(m, c), d = G.unit(G.sub(B, A)), k = G.dist(A, B); shape.push(G.rect(LEN - b, lo - .5, LEN - a, hi + .5).map(v => [v[0], G.clamp(v[1], lo < y0 ? lo : lo - .5, hi > y1 ? hi : hi + .5)]));
        part.cuts.push(G.bar(G.lerp(c, m, .5), d, -k / 2 - M.c / 2, k / 2 + M.c / 2, T + M.c + sag));
      }
      q.tabs.push(...shape); glue(M, q, part, 'slot');
    }
    // sotto le linguette il bordo resta intero: lì i tagli si fermano prima
    const rows = hingeRows(y1 - y0), half = hingeBridge(T), kind = o.kind || 'lines', near = (lo, hi) => tb.some(([a, b]) => hi > LEN - b - .6 && lo < LEN - a + .6);
    const shut = (lo, hi) => near(lo, hi) ? [true, plates.length > 1] : [false, false]; let first = 0; q.slits = [];
    for (const z of soft) {
      const a = Math.max(z[0], e0 + pitch), b = Math.min(z[1], e1 - pitch), side = kind === 'lines' ? 0 : Math.min(Flessibile.reach(kind, pitch, (y1 - y0) / rows), (b - a) / 4);
      if (kind === 'cross' && b - a < pitch) continue;
      const from = a + side, to = b - side, m = Math.max(1, Math.floor((to - from) / pitch)), at = Array.from({ length: m + 1 }, (_, i) => LEN - (from + (to - from) * i / m));
      q.slits.push(...Flessibile.slits(kind, { u0: LEN - b, u1: LEN - a, v0: y0, v1: y1 }, { pitch, rows, half, at, first, shut })); first += m + 1;
    }
    tight(M, kind, pitch, Math.min(...path.map((v, i) => bent[i] > .004 ? (G.dist(path[i - 1], v) + G.dist(v, path[i + 1])) / 2 / bent[i] : Infinity)));
    return q;
  }

  // Tagli sfalsati che rendono pieghevole la fascia fra u0 e u1 di una lastra larga da v0 a v1, piegata attorno alla direzione v
  function hinge(q, u0, u1, v0, v1, pitch, T, kind = 'lines') {
    const zone = { u0, u1, v0, v1 }, rows = hingeRows(v1 - v0), half = hingeBridge(T), least = Math.max(2, Math.floor((u1 - u0) / pitch));
    const at = kind === 'lines' ? Array.from({ length: least + 1 }, (_, i) => u0 + (u1 - u0) * i / least) : undefined;
    (q.slits ||= []).push(...Flessibile.slits(kind, zone, { pitch, rows, half, at }));
  }
  const hingeRows = H => Math.max(1, Math.round(H / 26)), hingeBridge = T => Math.max(2, T * .8);   // file di tagli e mezzo ponte fra due tagli in fila
  // Segnala la piega più stretta della scatola, se le strisce arrivano a toccarsi
  function tight(M, kind, pitch, radius) {
    if (!Number.isFinite(radius) || radius >= (M.tightest || Infinity)) return; M.tightest = radius;
    const o = { kind, pitch, bridge: 2 * hingeBridge(M.T), T: M.T, kerf: M.p.kerf }, warn = Flessibile.alert(o, radius, true);
    M.alerts = [...(M.alerts || []).filter(x => x[1] !== 'Piega molto stretta'), ...(warn ? [warn] : [])];
  }
  // Asola a goccia: la testa della vite entra nel tondo grande e scende in quella stretta, che sale verso l'alto
  const keyhole = (D, q, a, b, r = 4.5, s = 2.2) => { const h = r + 6, c = []; for (let i = 0; i <= 12; i++) { const t = Math.PI * i / 12; c.push([a + s * Math.cos(t), b + h + s * Math.sin(t)]); } q.cuts.push(D.disc(q, a, b, r), D.poly(q, [[a - s, b], [a + s, b], ...c])); };

  const bolted = p => p.joint === 'bolt';
  const J = { t: 'Incastri', f: [{ k: 'joint', l: 'Tipo di unione', seg: [['finger', 'Dita'], ['flat', 'Lisci'], ['bolt', 'Viti']] }, { k: 'finger', l: 'Larghezza delle dita', u: 'mm', a: 3, b: 50, s: .5, when: p => p.joint !== 'flat' },
    { k: 'screw', l: 'Vite', seg: [['M2', 'M2'], ['M2.5', 'M2,5'], ['M3', 'M3'], ['M4', 'M4'], ['M5', 'M5']], when: bolted, hint: 'Servono viti e dadi: il foro è nel dito centrale, il dado entra nella scanalatura a T. Spessore minimo della lastra: 3,8 mm per M2, 4,3 per M2,5, 4,8 per M3, 5,8 per M4, 6,8 per M5.' },
    { k: 'screwL', l: 'Lunghezza della vite', u: 'mm', a: 4, b: 60, sb: 40, when: bolted, hint: 'Sotto la testa. Deve attraversare la lastra, il materiale davanti al dado e tutto il dado.' },
    { k: 'nutBack', l: 'Materiale davanti al dado', u: 'mm', a: .5, b: 20, sb: 10, s: .5, when: bolted, hint: 'Lastra fra il dado e il pezzo da stringere: se è poca, stringendo la vite il dado la strappa. Almeno quanto il diametro della vite.' }, { k: 'press', l: 'Creste a pressione', u: 'mm', a: 0, b: .1, s: .01, when: p => p.joint !== 'flat', hint: 'Piccole sporgenze sui fianchi delle dita: la scatola sta insieme senza colla. A zero sono tolte.' }] };
  const J2 = { ...J, f: J.f.filter(f => !['screw', 'screwL', 'nutBack'].includes(f.k)).map(f => f.k === 'joint' ? { ...f, seg: f.seg.slice(0, 2) } : f) };   // senza viti
  const PATTERNS = [['none', 'Nessuno'], ['window', 'Finestra'], ['circle', 'Cerchi'], ['hex', 'Esagoni'], ['diamond', 'Rombi'], ['star', 'Stelle'], ['heart', 'Cuori'], ['slats', 'Listelli']];
  const SIZE = (k, l, a, b, sb) => ({ k, l, u: 'mm', a, b, sb, s: .5 });
  // Dati comuni a tutte le scatole, dopo il montaggio dei pezzi
  function close(M, o) {
    boltsLast(M); M.box = true; M.unit = Math.max(...o.size); M.size = o.size.map(v => Math.round(v)).join('x'); M.extra = o.extra || [];
    if (M.aligned) M.notes.push(['Divisori quasi allineati uniti in un solo pezzo']); if (bolted(M.p)) { const p = M.p, s = screwOf(p); M.bolt = { name: p.screw, L: p.screwL, back: p.nutBack, n: M.bolts || 0, skip: M.noBolt || 0, minT: M.T < boltMin(s) && boltMin(s), need: boltNeed(p, M.T), backMin: backMin(p), h: s.h }; } return M.finish();
  }
  return { AX, FINGER, SCREWS, desk, here, moved, upside, place, fingers, fill, tabs, share, tip, glue, cells, perCol, list, pierce, engrave, ribbon, hinge, keyhole, heart, close, J, J2, PATTERNS, SIZE, curve, CURVES, tight };
})();
