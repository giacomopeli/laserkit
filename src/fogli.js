// Dai pezzi ai fogli di taglio: numeri, kerf, disposizione, SVG e DXF.
const Fogli = (() => {
  const G = Geo;
  const LAYERS = { ENG: { name: 'INCISIONE', color: '#000000', aci: 7 }, NUM: { name: 'NUMERAZIONE', color: '#00E000', aci: 3 }, INT: { name: 'TAGLIO_INTERNO', color: '#FF0000', aci: 1 }, EXT: { name: 'TAGLIO_ESTERNO', color: '#0000FF', aci: 5 } };

  // Pezzo visto dalla faccia incisa: x a destra, y in alto
  const face = q => v => q.flip ? [-v[0], v[1]] : v;

  /* ---- Numero: nel punto più largo, lontano da tagli e incisioni ---- */
  // Distanza di un punto dal tratto più vicino. Punti vicini hanno di solito lo stesso tratto più vicino, quindi si parte
  // dall'ultimo trovato; si smette appena la distanza scende a floor, perché quel punto non serve più.
  function nearest(seg) {
    let last = 0;
    return (v, floor = -1) => {
      let m = G.segDist(v, seg[last][0], seg[last][1]);
      for (let i = 0; i < seg.length && m > floor; i++) { const d = G.segDist(v, seg[i][0], seg[i][1]); if (d < m) { m = d; last = i; } }
      return m;
    };
  }
  // Tratti da cui il numero deve stare lontano: contorni, incisioni e tagli
  function obstacles(q, shape, f) {
    const seg = [];
    for (const r of shape) r.forEach((v, i) => seg.push([r[(i || r.length) - 1], v]));
    if (!q.hide) for (const m of q.marks) {
      const l = m.map(f);
      for (let i = 1; i < l.length; i++) if (G.dist(l[0], l[i]) > 1 || i === l.length - 1) seg.push([l[i - 1], l[i]]);
    }
    for (const l of q.slits || []) for (let i = 1; i < l.length; i++) seg.push([f(l[i - 1]), f(l[i])]);
    return seg;
  }
  // Fra i punti di una griglia: il più vicino al baricentro con spazio a sufficienza (ok), altrimenti il più largo (best)
  function roomiest(shape, dist, want) {
    const b = G.bbox(shape), c = G.centroid(shape), step = Math.max(1, Math.sqrt((b[2] - b[0]) * (b[3] - b[1]) / 500));
    let best = null, ok = null;
    for (let y = b[1] + step / 2; y < b[3]; y += step) for (const i of G.intervals(shape, [0, y], [1, 0])) {
      for (let x = i[0] + Math.min(step, i[1] - i[0]) / 2; x < i[1]; x += step) {
        const v = [x, y], far = G.dist(v, c); if (ok && far >= ok.far) continue;
        const d = dist(v, best ? Math.min(best.d, want - 1e-9) : -1);
        if (!best || d > best.d) best = { v, d };
        if (d >= want) ok = { v, far };
      }
    }
    return { best, ok, step };
  }
  // Sposta il punto a passi sempre più piccoli verso dove c'è più spazio
  function climb(shape, dist, { v, d }, step) {
    for (let s = step / 2; s > .04; s /= 1.6) for (let k = 0; k < 8; k++) {
      const w = [v[0] + s * Math.cos(k * Math.PI / 4), v[1] + s * Math.sin(k * Math.PI / 4)]; if (!G.inside(shape, w)) continue;
      const e = dist(w, d); if (e > d) { v = w; d = e; }
    }
    return { v, d };
  }
  function label(q, size) {
    const f = face(q), shape = (q.hide || q.shape).map(r => G.simplify(r, .12)).map(r => r.map(f)), dist = nearest(obstacles(q, shape, f));
    const t = Testo.number(q.num), hh = 1 - t.y0, rad = Math.hypot(t.w, hh) / 2, clear = .7;
    const { best, ok, step } = roomiest(shape, dist, size * rad + clear); if (!best) return null;
    const { v, d } = ok || climb(shape, dist, best, step), h = ok ? size : Math.min(size, (d - clear) / rad); if (h < 1.3) return null;
    return { h, lines: t.lines.map(l => l.map(p => f([v[0] + (p[0] - t.w / 2) * h, v[1] + (p[1] - t.y0 - hh / 2) * h]))) };
  }
  function number(M) { const on = M.p.numbers; M.unnumbered = []; M.small = 0; for (const q of M.parts) { if (q.noNum) { q.label = null; continue; } q.label = on ? label(q, M.p.numSize) : null; if (on && !q.label) M.unnumbered.push(q); else if (on && q.label.h < M.p.numSize - .01) M.small++; } }

  // copie da tagliare: quelle chieste, per il numero di scatole della pila
  const many = M => (M.p.copies || 1) * (M.pile || 1);

  /* ---- Area di taglio: il foglio, se c'è, limitato all'area di lavoro della macchina ---- */
  // Il foglio può stare sul piano in due versi: si sceglie quello che lascia più area utile.
  function area(p) {
    const bw = p.bedW || p.sheetW, bh = p.bedH || p.sheetH; if (p.sheetOn === false) return { W: bw, H: bh, bed: true, turn: false, cut: false };
    const a = [Math.min(p.sheetW, bw), Math.min(p.sheetH, bh)], b = [Math.min(p.sheetH, bw), Math.min(p.sheetW, bh)], turn = p.sheetW !== p.sheetH && b[0] * b[1] > a[0] * a[1] + 1e-6, [W, H] = turn ? b : a;
    return { W, H, bed: false, turn, cut: W * H < p.sheetW * p.sheetH - 1e-6 };
  }

  // Allarga un pezzo di d. Con moltissimi fori si va un contorno alla volta: allargando, i fori si stringono e non si incontrano mai
  function grow(s, d, join, tol) {
    if (s.length >= 40 && G.areaOf(s) < 0) s = s.map(r => r.slice().reverse());   // pezzo visto dal rovescio
    if (s.length < 40 || s.filter(r => G.area(r) > 0).length !== 1) return G.offset(s, d, join, tol);
    return s.flatMap(r => G.area(r) > 0 ? G.offset([r], d, join, tol).filter(r => G.area(r) > 0) : G.offset([r.slice().reverse()], -d, join, tol).map(r => r.reverse()));
  }

  /* ---- Disposizione: i pezzi sono ridotti a una griglia e calati nel primo posto libero ---- */
  const turn = (s, a) => s.map(r => r.map(v => G.rot(v, a)));

  // Orientamenti: i quattro retti e, per i pezzi lunghi e storti, quelli di minimo ingombro
  function orient(s) {
    const hull = [G.hull(s.flat())], size = a => { const b = G.bbox(turn(hull, a)); return (b[2] - b[0]) * (b[3] - b[1]); }, area = size(0);
    let best = 0, least = area;
    for (let g = 5; g < 90; g += 5) { const v = size(G.rad(g)); if (v < least * .999) { least = v; best = g; } }
    const rots = [0, 90, 180, 270]; if (best && least < area * .86) rots.push(best, best + 90, best + 180, best + 270);
    return { rots, area };
  }

  // Pezzo ruotato di g gradi e allargato, ridotto a caselle: per ogni riga i tratti occupati [da, a). null se non entra nel foglio
  function raster(s, g, grid) {
    const { cell, cols, rows, grow: d } = grid, big = grow(turn(s, G.rad(g)), d, 'round', .08), b = G.bbox(big);
    const w = Math.ceil((b[2] - b[0]) / cell) + 1, h = Math.ceil((b[3] - b[1]) / cell) + 1; if (w > cols || h > rows) return null;
    const m = new Uint8Array(w * h), set = (x, y) => { m[Math.max(0, y) * w + Math.max(0, x)] = 1; };   // l'arrotondamento può dare -1 sul bordo
    for (const r of big) r.forEach((v, i) => {
      const u = r[(i || r.length) - 1], n = Math.ceil(G.dist(u, v) / (cell * .24)) || 1;
      for (let j = 0; j <= n; j++) set(Math.floor((u[0] + (v[0] - u[0]) * j / n - b[0]) / cell), Math.floor((u[1] + (v[1] - u[1]) * j / n - b[1]) / cell));
    });
    for (let y = 0; y < h; y++) for (const i of G.intervals(big, [b[0], b[1] + (y + .5) * cell], [1, 0])) for (let x = Math.ceil(i[0] / cell); x < Math.floor(i[1] / cell); x++) set(x, y);
    const runs = Array.from({ length: h }, (_, y) => {
      const o = []; for (let x = 0; x < w; x++) if (m[y * w + x]) { const from = x; while (x < w && m[y * w + x]) x++; o.push([from, x]); } return o;
    });
    return { g, b, w, h, runs, tried: [] };
  }

  // Foglio: per ogni riga e colonna, la prima casella occupata da lì in poi (cols + 1 = nessuna)
  function blank({ cols, rows }) { return Array.from({ length: rows }, () => new Int32Array(cols + 1).fill(cols + 1)); }
  function occupy(sheet, o, x, y) {
    o.runs.forEach((runs, r) => {
      const next = sheet[y + r];
      for (const [a, b] of runs) {
        for (let c = x + a; c < x + b; c++) next[c] = c;
        for (let c = x + a - 1; c >= 0 && next[c] > x + a; c--) next[c] = x + a;
      }
    });
  }
  // Prima colonna da x in poi in cui una riga del pezzo non tocca niente
  function clearOf(runs, next, x) {
    for (let i = 0; i < runs.length;) { const [a, b] = runs[i], hit = next[x + a]; if (hit < x + b) { x = hit - a + 1; i = 0; if (x + b > next.length) return Infinity; } else i++; }
    return x;
  }
  // Primo posto libero, dal basso e da sinistra. Un foglio si può solo riempire: i posti già scartati per lo stesso contorno
  // restano scartati, quindi si riprende da dove ci si era fermati (tried)
  function place(sheet, si, o, limit, { cols, rows }) {
    let hot = 0; const from = o.tried[si] || { x: 0, y: 0 };
    for (let y = from.y; y + o.h <= rows; y++) {
      if (y + o.h >= limit) { o.tried[si] = { x: y === from.y ? from.x : 0, y }; return null; }
      for (let x = y === from.y ? from.x : 0; x + o.w <= cols;) {
        let to = clearOf(o.runs[hot], sheet[y + hot], x);              // di solito urta ancora la riga dell'ultimo urto
        for (let r = 0; r < o.h && to === x; r++) { to = clearOf(o.runs[r], sheet[y + r], x); if (to !== x) hot = r; }
        if (to === x) { o.tried[si] = { x, y }; return { x, y }; }
        x = to;
      }
    }
    o.tried[si] = { x: 0, y: rows }; return null;
  }

  // A = area di taglio; list = pezzi da disporre (di norma tutti, con le copie)
  function nest(M, A = area(M.p), list) {
    const { W, H } = A, sp = M.p.spacing, k = M.p.kerfOn ? M.p.kerf : 0, cell = Math.max(1, Math.max(W, H) / 340), pad = sp / 2, ox = sp - pad;
    const grid = { cell, cols: Math.floor((W - 2 * ox) / cell), rows: Math.floor((H - 2 * ox) / cell), grow: k / 2 + pad + cell * .1 };
    // i fori che la distanza fra i pezzi chiude del tutto non contano: nei mandala sono centinaia
    const tiny = r => { if (G.area(r) > 0) return false; const b = G.bbox([r]); return Math.min(b[2] - b[0], b[3] - b[1]) <= k + 2 * pad; };
    const prepare = G.shared(q => {
      const f = face(q), s = q.shape.filter(r => r.length && !tiny(r)).map(r => G.simplify(r, .08).map(f)), o = orient(s); let masks = null;
      return { area: o.area, get masks() { return masks ||= o.rots.map(g => raster(s, g, grid)).filter(Boolean); } };
    });
    const items = (list || Array.from({ length: many(M) }, () => M.parts).flat()).map(q => ({ q, form: prepare(q) })).sort((a, b) => b.form.area - a.form.area);
    const sheets = [], placed = [], out = [];
    for (const { q, form } of items) {
      if (!form.masks.length) { if (!out.includes(q)) out.push(q); continue; }
      let best = null, si = -1;
      while (!best) {
        if (++si === sheets.length) sheets.push(blank(grid));
        for (const o of form.masks) { const at = place(sheets[si], si, o, best ? best.y + best.o.h : 1e9, grid); if (at) best = { ...at, o }; }
      }
      const { o, x, y } = best, a = G.rad(o.g), dx = ox + x * cell - o.b[0], dy = ox + y * cell - o.b[1], f = face(q);
      occupy(sheets[si], o, x, y);
      placed.push({ part: q, sheet: si, angle: o.g, map: v => { const r = G.rot(f(v), a); return [r[0] + dx, H - (r[1] + dy)]; } });
    }
    return { placed, out, count: sheets.length };
  }

  /* ---- Tracciati di ogni foglio ---- */
  function compose(M) {
    number(M); const p = M.p, A = area(p), n = nest(M, A), k = p.kerfOn ? p.kerf : 0, docs = Array.from({ length: n.count }, (_, i) => ({ W: A.W, H: A.H, items: [], parts: [], bridges: [], n: i + 1, cut: 0, eng: 0 }));
    // ogni pezzo è separato: il contorno si allarga e i fori si stringono di metà kerf
    const widen = G.shared(q => k ? grow(q.shape, k / 2, 'miter').map(r => G.simplify(r, .006)) : q.shape);
    // ponticelli: il contorno, e se richiesto i fori, diventa una serie di tratti interrotti. Null = contorno intero
    function bridged(q, ring) {
      const hole = G.area(ring) < 0, box = G.bbox([ring]); if (!p.bridges || hole && !p.bridgeHoles || !Ponticelli.wanted(hole ? box : q.box, p.bridgeSmall)) return null;
      const b = Ponticelli.split(ring, { width: p.bridgeW, kerf: k, step: p.bridgeStep, least: hole ? 1 : 2 }); return b.whole ? null : b;
    }
    // i pezzi fuori dal foglio: entrerebbero almeno nell'area di lavoro della macchina?
    const big = !n.out.length ? [] : A.bed ? n.out : nest(M, { W: p.bedW, H: p.bedH }, n.out).out;
    for (const pl of n.placed.sort((a, b) => a.part.num - b.part.num)) {
      const q = pl.part, d = docs[pl.sheet], isCut = layer => layer === 'INT' || layer === 'EXT';
      const put = (layer, pts, closed) => { const it = { layer, pts: pts.map(pl.map), closed, part: q }; it.len = G.lineLen(it.pts, closed); d.items.push(it); if (isCut(layer)) d.cut += it.len; else d.eng += it.len; };
      const outline = r => { const layer = G.area(r) > 0 ? 'EXT' : 'INT', b = bridged(q, r); if (!b) return put(layer, r, true); b.lines.forEach(l => put(layer, l, false)); d.bridges.push(...b.points.map(pl.map)); };
      q.marks.forEach(m => put('ENG', m, false)); if (q.label) q.label.lines.forEach(l => put('NUM', l, false));
      q.cut = widen(q);
      (q.slits || []).forEach(l => put('INT', l, false)); q.cut.filter(r => G.area(r) < 0).forEach(outline); q.cut.filter(r => G.area(r) > 0).forEach(outline);
      d.parts.push({ part: q, rings: q.shape.map(r => r.map(pl.map)), angle: pl.angle });
    }
    const rank = { ENG: 0, NUM: 1, INT: 2, EXT: 3 }; docs.forEach(d => d.items.sort((a, b) => rank[a.layer] - rank[b.layer]));
    return { docs, out: n.out, big, area: A, cut: docs.reduce((s, d) => s + d.cut, 0), eng: docs.reduce((s, d) => s + d.eng, 0), use: many(M) * M.parts.reduce((s, q) => s + q.area, 0) / (A.W * A.H * Math.max(1, n.count)) };
  }

  /* ---- Esportazione ---- */
  const F = n => { const s = n.toFixed(4).replace(/\.?0+$/, ''); return s === '-0' ? '0' : s; };
  const pathData = i => 'M' + i.pts.map(q => F(q[0]) + ' ' + F(q[1])).join('L') + (i.closed ? 'Z' : '');
  const ALL = { ENG: 1, NUM: 1, INT: 1, EXT: 1 };
  function toSVG(doc, show = ALL, note = '', names = {}) {
    const g = Object.keys(LAYERS).map(l => {
      const it = doc.items.filter(i => i.layer === l); if (!it.length || !show[l]) return ''; const n = names[l] || LAYERS[l].name;
      return `  <g id="${n}" inkscape:groupmode="layer" inkscape:label="${n}" fill="none" stroke="${LAYERS[l].color}" stroke-width="0.01">\n` + it.map(i => `    <path d="${pathData(i)}"/>`).join('\n') + '\n  </g>\n';
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" version="1.1" width="${F(doc.W)}mm" height="${F(doc.H)}mm" viewBox="0 0 ${F(doc.W)} ${F(doc.H)}">\n` + (note ? `  <desc>${note.replace(/[<&>]/g, '')}</desc>\n` : '') + g + '</svg>\n';
  }
  // DXF R12, unità in millimetri
  function toDXF(doc, show = ALL, names = {}) {
    const o = [], w = (...a) => { for (let i = 0; i < a.length; i += 2) o.push(String(a[i]), String(a[i + 1])); }, n = v => v.toFixed(5);
    w(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, 4, 9, '$EXTMIN', 10, '0.0', 20, '0.0', 30, '0.0', 9, '$EXTMAX', 10, n(doc.W), 20, n(doc.H), 30, '0.0', 0, 'ENDSEC',
      0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, '0.0', 0, 'ENDTAB', 0, 'TABLE', 2, 'LAYER', 70, 5, 0, 'LAYER', 2, '0', 70, 0, 62, 7, 6, 'CONTINUOUS');
    for (const l of Object.keys(LAYERS)) w(0, 'LAYER', 2, names[l] || LAYERS[l].name, 70, 0, 62, LAYERS[l].aci, 6, 'CONTINUOUS');
    w(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
    for (const it of doc.items) {
      if (!show[it.layer]) continue; const ly = names[it.layer] || LAYERS[it.layer].name;
      w(0, 'POLYLINE', 8, ly, 66, 1, 10, '0.0', 20, '0.0', 30, '0.0', 70, it.closed ? 1 : 0);
      for (const q of it.pts) w(0, 'VERTEX', 8, ly, 10, n(q[0]), 20, n(doc.H - q[1]), 30, '0.0');
      w(0, 'SEQEND', 8, ly);
    }
    w(0, 'ENDSEC', 0, 'EOF'); return o.join('\r\n') + '\r\n';
  }
  // Archivio ZIP senza compressione, per più fogli in un solo file: files = [{ name, text }]
  function zip(files) {
    const enc = new TextEncoder(), T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    const crc = b => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; }, parts = [], dir = []; let at = 0;
    const rec = f => { const v = new DataView(new ArrayBuffer(f.reduce((s, x) => s + x[0], 0))); let o = 0; for (const [n, x] of f) { n === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += n; } return new Uint8Array(v.buffer); };
    for (const f of files) {
      const name = enc.encode(f.name), data = enc.encode(f.text), c = crc(data), common = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, c], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
      const h = rec([[4, 0x04034b50], ...common]); parts.push(h, name, data); dir.push(rec([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), name); at += h.length + name.length + data.length;
    }
    const size = dir.reduce((s, d) => s + d.length, 0); return [...parts, ...dir, rec([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])];
  }
  return { compose, area, many, number, toSVG, toDXF, zip, pathData, LAYERS, face };
})();
