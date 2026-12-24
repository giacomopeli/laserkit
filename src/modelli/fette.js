// Solido a fette: un modello 3D caricato dall'utente diventa una pila di strati alti quanto il materiale, da incollare.
const Fette = (() => {
  const MAX = 300;                               // strati al massimo
  let mesh = null, version = 0;                  // { name, pos: 9 numeri per triangolo, n }; version cambia a ogni file

  /* ---- Lettura del file: STL binario, STL testuale, OBJ ---- */
  function parse(buffer, name) {
    const v = new DataView(buffer), n = v.byteLength >= 84 ? v.getUint32(80, true) : 0, text = () => new TextDecoder().decode(buffer); let pos = null;
    if (/\.obj$/i.test(name)) pos = obj(text());
    else if (n && v.byteLength >= 84 + n * 50 && (v.byteLength === 84 + n * 50 || !/^\s*solid/.test(new TextDecoder().decode(new Uint8Array(buffer, 0, 80))))) {
      pos = new Float64Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) pos[i * 9 + k] = v.getFloat32(96 + i * 50 + k * 4, true);
    } else { const a = []; for (const m of text().matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)) a.push(+m[1], +m[2], +m[3]); pos = Float64Array.from(a.slice(0, a.length - a.length % 9)); }
    if (!pos || pos.length < 36 || pos.some(x => !Number.isFinite(x))) return false;
    const h = [0, 1, 2].map(k => { let a = 1 / 0, b = -1 / 0; for (let i = k; i < pos.length; i += 3) { if (pos[i] < a) a = pos[i]; if (pos[i] > b) b = pos[i]; } return b - a; }); if (Math.min(...h) <= 0) return false;
    set(pos, name); return true;
  }
  function obj(text) {
    const p = [], a = [];
    for (const l of text.split(/\r?\n/)) {
      if (/^v\s/.test(l)) p.push(l.trim().split(/\s+/).slice(1, 4).map(Number));
      else if (/^f\s/.test(l)) { const f = l.trim().split(/\s+/).slice(1).map(w => { const i = parseInt(w, 10); return p[i < 0 ? p.length + i : i - 1]; }); if (f.every(Boolean)) for (let i = 2; i < f.length; i++) a.push(...f[0], ...f[i - 1], ...f[i]); }
    }
    return Float64Array.from(a);
  }
  function set(pos, name) {                      // volume negativo: facce rivoltate, si raddrizzano
    let vol = 0; for (let i = 0; i < pos.length; i += 9) vol += pos[i] * (pos[i + 4] * pos[i + 8] - pos[i + 5] * pos[i + 7]) - pos[i + 1] * (pos[i + 3] * pos[i + 8] - pos[i + 5] * pos[i + 6]) + pos[i + 2] * (pos[i + 3] * pos[i + 7] - pos[i + 4] * pos[i + 6]);
    if (vol < 0) for (let i = 0; i < pos.length; i += 9) for (let k = 3; k < 6; k++) { const t = pos[i + k]; pos[i + k] = pos[i + k + 3]; pos[i + k + 3] = t; }
    mesh = { name, pos, n: pos.length / 9 }; version++;
  }
  // Esempio incorporato: un vaso a stella ritorto, calcolato al momento
  function example() {
    const N = 120, H = 60, a = [], tri = (...p) => p.forEach(q => a.push(...q));
    const pt = (i, j) => { const h = j / H, t = i % N / N * 2 * Math.PI, r = (32 + 13 * Math.sin(h * 4.1 + .5) + 3 * h) * (1 + .13 * Math.cos(6 * t)), w = t + h * 1.1; return [r * Math.cos(w), r * Math.sin(w), h * 105]; };
    for (let i = 0; i < N; i++) { for (let j = 0; j < H; j++) { const p = pt(i, j), q = pt(i + 1, j), r = pt(i + 1, j + 1), s = pt(i, j + 1); tri(p, q, r); tri(p, r, s); } tri([0, 0, 0], pt(i + 1, 0), pt(i, 0)); tri([0, 0, 105], pt(i, H), pt(i + 1, H)); }
    set(Float64Array.from(a), '');
  }

  const TURN = { z: (x, y, z) => [x, y, z], y: (x, y, z) => [x, -z, y], x: (x, y, z) => [y, z, x] };
  function oriented(axis, flip) {
    const s = mesh.pos, o = new Float64Array(s.length), lo = [1 / 0, 1 / 0, 1 / 0], hi = [-1 / 0, -1 / 0, -1 / 0], f = TURN[axis] || TURN.z;
    for (let i = 0; i < s.length; i += 3) { let q = f(s[i], s[i + 1], s[i + 2]); if (flip) q = [q[0], -q[1], -q[2]]; for (let k = 0; k < 3; k++) { o[i + k] = q[k]; if (q[k] < lo[k]) lo[k] = q[k]; if (q[k] > hi[k]) hi[k] = q[k]; } }
    return { pos: o, lo, hi };
  }

  /* ---- Contorni a ogni quota ----
     Un lato comune a due triangoli è percorso sempre nello stesso verso, quindi dà lo stesso punto in entrambi. */
  function slice(g, zs, sc, cx, cy) {
    const { pos } = g, n = pos.length / 9, L = zs.map(() => []);
    const first = z => { let a = 0, b = zs.length; while (a < b) { const m = (a + b) >> 1; if (zs[m] <= z) a = m + 1; else b = m; } return a; };
    const after = (a, b) => { for (let k = 0; k < 3; k++) if (pos[a + k] !== pos[b + k]) return pos[a + k] > pos[b + k]; return false; };
    const cross = (a, b, z) => { if (after(a, b)) { const t = a; a = b; b = t; } const k = (z - pos[a + 2]) / (pos[b + 2] - pos[a + 2]); return [(pos[a] + (pos[b] - pos[a]) * k - cx) * sc, (pos[a + 1] + (pos[b + 1] - pos[a + 1]) * k - cy) * sc]; };
    for (let i = 0; i < n; i++) {
      const a = i * 9, b = a + 3, c = a + 6, za = pos[a + 2], zb = pos[b + 2], zc = pos[c + 2], hi = Math.max(za, zb, zc);
      for (let k = first(Math.min(za, zb, zc)); k < zs.length && zs[k] <= hi; k++) {
        const z = zs[k], ua = za >= z, ub = zb >= z, uc = zc >= z; if (ua === ub && ub === uc) continue; let down, up;
        for (const [p, q, x, y] of [[a, b, ua, ub], [b, c, ub, uc], [c, a, uc, ua]]) if (x !== y) { if (x) down = cross(p, q, z); else up = cross(p, q, z); }
        L[k].push([down, up]);                   // materiale a sinistra del verso di percorrenza
      }
    }
    return L;
  }
  function loops(segs) {
    const key = q => Math.round(q[0] * 2000) + ',' + Math.round(q[1] * 2000), at = new Map(), out = []; let odd = false, open = 0;
    segs = segs.filter(s => key(s[0]) !== key(s[1])); const used = new Uint8Array(segs.length);
    segs.forEach((s, i) => { for (const e of [0, 1]) { const k = key(s[e]), l = at.get(k); if (l) l.push(i * 2 + e); else at.set(k, [i * 2 + e]); } });
    for (let i = 0; i < segs.length; i++) {
      if (used[i]) continue; used[i] = 1; let pts = [segs[i][0], segs[i][1]], start = key(segs[i][0]), k = key(segs[i][1]), closed = k === start, back = false;
      while (!closed) {
        const l = (at.get(k) || []).filter(e => !used[e >> 1]);
        if (!l.length) { if (back) break; back = true; pts.reverse(); const s = start; start = k; k = s; continue; }   // contorno aperto: si prosegue dall'altro capo
        const e = l.find(e => (e & 1) === +back) ?? l[0]; if ((e & 1) !== +back) odd = true; used[e >> 1] = 1; const q = segs[e >> 1][1 - (e & 1)]; pts.push(q); k = key(q); closed = k === start;
      }
      if (back) pts.reverse(); if (closed) pts.pop(); else open++; if (pts.length > 2) out.push({ pts, closed });
    }
    // superfici bucate: un contorno quasi chiuso si completa, gli altri si scartano
    return { rings: out.filter(o => o.closed || Geo.dist(o.pts[0], o.pts[o.pts.length - 1]) < .4 * Geo.lineLen(o.pts)).map(o => o.pts), odd, open };
  }
  function bodies(s) {                           // ogni contorno con i propri fori
    const outs = s.filter(r => Geo.area(r) > 0).map(r => ({ r, a: Geo.area(r), holes: [] })).sort((a, b) => a.a - b.a);
    for (const h of s) if (Geo.area(h) < 0) { const o = outs.find(o => o.a > -Geo.area(h) && Geo.inside([o.r], h[0])); if (o) o.holes.push(h); }
    return outs.map(o => [o.r, ...o.holes]);
  }
  const ringed = s => s.map(r => [...r, r[0]]);

  function build(p) {
    if (!mesh) return null;
    const G = Geo, M = new Kit.Model(p), T = p.T, g = oriented(p.axis, p.flip), size = g.hi.map((v, i) => v - g.lo[i]), sc = p.height / size[2];
    const n = Math.max(1, Math.min(MAX, Math.round(p.height / T))), zs = Array.from({ length: n }, (_, k) => g.lo[2] + (k + .5) / n * size[2]), cx = (g.lo[0] + g.hi[0]) / 2, cy = (g.lo[1] + g.hi[1]) / 2;
    if (p.height / T > MAX + .5) M.notes.push(['Al massimo {0} strati: riduci l\'altezza', MAX]);
    let open = 0, lost = 0; const least = Math.max(6, p.wall * p.wall * 1.5);
    let layers = slice(g, zs, sc, cx, cy).map(segs => {
      const l = loops(segs), s = G.tidy(l.odd ? G.evenOdd(l.rings) : G.union(l.rings)); if (l.open) open++;
      return bodies(s).filter(b => { const ok = G.areaOf(b) >= least; if (!ok) lost++; return ok; });
    });
    // Vaso: come la stampa in modalità vaso, conta solo il contorno esterno; sopra il fondo pieno ogni strato diventa
    // una parete dello spessore scelto. Dove lo strato è più stretto di due pareti resta pieno.
    if (p.vase) layers = layers.map((l, k) => k < p.floor ? l : l.map(b => {
      const o = [b[0]], inner = G.tidy(G.offset(o, -p.shell)).filter(r => G.area(r) > least);
      return inner.length ? G.tidy(G.diff(o, inner)) : o;
    }));
    if (open) M.notes.push(['Il file ha superfici aperte in {0} strati: controlla i contorni', open]);
    if (lost) M.notes.push(['{0} frammenti troppo piccoli tralasciati', lost]);
    const all = layers.map(l => l.flat()), tiers = []; M.stack = true; M.unit = Math.max(...size) * sc;
    layers.forEach((l, k) => {
      const above = all[k + 1] && all[k + 1].length ? G.offset(all[k + 1], -.4) : [];
      tiers.push(l.map((shape, i) => {           // numero e guida stanno dove lo strato superiore li copre; se non c'è, sotto il pezzo
        const over = above.length ? G.inter(shape, above) : [], hide = over.length ? G.tidy(G.offset(over, -.3)) : [], room = G.areaOf(hide) > 8;
        return M.part({ id: 'layer' + k + '_' + i, name: l.length > 1 ? 'Strato {0}, pezzo {1}' : 'Strato {0}', args: [k + 1, i + 1], group: 'layer', frame: M.flat((k + .5) * T), shape, flip: !over.length, hide: room ? hide : null, marks: p.guide && over.length ? ringed(above) : [], ex: [0, k / n * .9, 0], k });
      }));
      if (k) for (const b of tiers[k]) for (const a of tiers[k - 1]) { const area = G.areaOf(G.inter(a.shape, b.shape)); if (area > .5) M.joints.push({ type: 'glue', a, b, area }); }
    });
    if (!M.parts.length) return null;
    if (p.base === 'yes' && tiers[0].length) {
      const b = G.bbox(all[0]), m = Math.max(8, .07 * M.unit), c = centre(M), z0 = Math.min(-b[3], c[1] - m), z1 = Math.max(-b[1], c[1] + m);
      const q = Modelli.stand(M, { text: '', box: [Math.min(b[0], c[0] - m) - m, z0 - m, Math.max(b[2], c[0] + m) + m, z1 + m], feet: [] }); q.ex = [0, -.1, 0];
      if (p.guide) q.marks = [...q.marks, ...ringed(G.offset(all[0], -.4))]; const h = G.tidy(G.offset(all[0], -.8)); q.hide = h.length ? h : null;
      for (const a of tiers[0]) M.joints.push({ type: 'glue', a: q, b: a, area: G.areaOf(a.shape) }); tiers.unshift([q]);
    }
    const full = tiers.filter(t => t.length), per = Math.max(6, Math.ceil(full.length / 12)), id = t => t[0].group === 'base' ? 0 : t[0].k + 1;
    for (let i = 0; i < full.length; i += per) {
      const s = full.slice(i, i + per), x = Math.max(1, id(s[0])), y = id(s[s.length - 1]);
      M.step(y > x ? 'Strati da {0} a {1}' : 'Strato {0}', i ? 'Continua allo stesso modo. Ogni tanto controlla di lato che la pila sia diritta.' : p.guide ? 'Stendi un velo di colla e appoggia ogni strato dentro il contorno inciso su quello sotto. Premi finché la colla non fa presa.' : 'Stendi un velo di colla, sovrapponi gli strati in ordine e allinea i bordi. Premi finché la colla non fa presa.', s.flat().map(part => ({ part, dir: [0, -1, 0] })), [x, y]);
    }
    return M.finish();
  }
  function centre(M) { let m = 0, x = 0, z = 0; for (const q of M.parts) { const a = Geo.areaOf(q.shape), c = Geo.centroid(q.shape); m += a; x += a * c[0]; z -= a * c[1]; } return [x / m, z / m]; }
  // Altezza del file così com'è, se plausibile in millimetri
  const natural = (axis, flip) => { const g = oriented(axis, flip), h = g.hi[2] - g.lo[2]; return h >= 10 && h <= 600 ? Math.round(h) : 100; };

  Modelli.add({
    id: 'fette', page: 'solid', name: 'Solido a fette', file: 'fette', plate: '', view: [.7, .42], build: p => build(p), empty: () => !mesh,
    // il file esportato prende il nome di quello caricato
    fileName: () => mesh && mesh.name.replace(/\.\w+$/, '').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40),
    def: { height: 100, axis: 'z', flip: false, vase: false, shell: 6, floor: 1, guide: true, base: 'auto', text: '' },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'height', l: 'Altezza', u: 'mm', a: 10, b: 900, sb: 300, hint: 'Le proporzioni restano quelle del file.' }] },
      { t: 'Orientamento', f: [{ k: 'axis', l: 'Asse verticale nel file', seg: [['z', 'Z'], ['y', 'Y'], ['x', 'X']] }, { k: 'flip', l: 'Capovolgi', sw: 1 }] },
      { t: 'Vaso', f: [{ k: 'vase', l: 'Svuota come un vaso', sw: 1, hint: 'Per i file pensati per la stampa in modalità vaso: il solido pieno diventa una parete, chiusa sul fondo e aperta in cima.' }, { k: 'shell', l: 'Spessore della parete', u: 'mm', a: 1, b: 40, s: .5, min: p => Math.max(1, p.wall), when: p => p.vase, hint: 'Con pareti sottili i numeri dei pezzi possono non trovare posto dove restano nascosti: il contorno guida inciso indica comunque l\'ordine.' }, { k: 'floor', l: 'Strati pieni sul fondo', a: 0, b: 20, when: p => p.vase, hint: 'Con 0 il vaso è aperto anche sotto.' }] },
      { t: 'Incollaggio', f: [{ k: 'guide', l: 'Contorno guida inciso', sw: 1, hint: 'Su ogni strato è inciso dove appoggiare il successivo. Contorno e numero restano nascosti dopo l\'incollaggio.' }] }]
  });
  return { parse, example, natural, set, bodies, clear: () => { mesh = null; version++; }, get mesh() { return mesh; }, get version() { return version; } };
})();
