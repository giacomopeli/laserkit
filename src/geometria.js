// Geometria piana: curve, unioni e differenze, scostamenti, intervalli su una retta.
// Una forma è una lista di anelli [[x,y],...]: contorni antiorari, fori orari. Misure in mm.
const Geo = (() => {
  const K = 10000, CL = ClipperLib, ARC = 0.012;  // unità di Clipper: 0,1 micron; freccia massima degli archi in mm
  const toC = s => s.map(r => r.map(q => ({ X: Math.round(q[0] * K), Y: Math.round(q[1] * K) })));
  const fromC = s => s.map(r => r.map(q => [q.X / K, q.Y / K]));

  /* ---- Vettori ---- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = a => Math.hypot(a[0], a[1]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; }, perp = a => [-a[1], a[0]], lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const rot = (q, a, c = [0, 0]) => { const s = Math.sin(a), k = Math.cos(a), x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rad = g => g * Math.PI / 180;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---- Curve ---- */
  // Spline centripeta per tutti i punti dati; un punto [x,y,1] è uno spigolo vivo
  function spline(pts, closed = false, step = 0.6) {
    if (closed) {
      const k = pts.findIndex(q => q[2]);
      if (k >= 0) { const r = [...pts.slice(k), ...pts.slice(0, k), pts[k]]; return spline(r, false, step).slice(0, -1); }
      const n = pts.length, out = [];
      for (let i = 0; i < n; i++) seg(pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n], out, step);
      return out;
    }
    const out = []; let a = 0;
    for (let b = 1; b < pts.length; b++) if (pts[b][2] || b === pts.length - 1) {
      const r = pts.slice(a, b + 1), n = r.length;
      for (let i = 0; i < n - 1; i++) seg(i ? r[i - 1] : ext(r[0], r[1]), r[i], r[i + 1], i + 2 < n ? r[i + 2] : ext(r[n - 1], r[n - 2]), out, step);
      a = b;
    }
    const e = pts[pts.length - 1]; out.push([e[0], e[1]]); return out;
  }
  const ext = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  function seg(p0, p1, p2, p3, out, step) {
    const d = (a, b) => Math.max(1e-6, Math.sqrt(dist(a, b))), t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    const n = Math.max(2, Math.ceil(dist(p1, p2) / step));
    for (let i = 0; i < n; i++) {
      const t = t1 + (t2 - t1) * i / n, w = (a, b, u, v) => [0, 1].map(k => (a[k] * (v - t) + b[k] * (t - u)) / (v - u));
      const A1 = w(p0, p1, 0, t1), A2 = w(p1, p2, t1, t2), A3 = w(p2, p3, t2, t3), B1 = w(A1, A2, 0, t2), B2 = w(A2, A3, t1, t3);
      out.push(w(B1, B2, t1, t2));
    }
  }
  function circle(c, r, ry = r, tol = ARC) {
    const n = Math.max(12, Math.ceil(Math.PI / Math.acos(1 - Math.min(.5, tol / Math.max(r, ry)))));
    return Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return [c[0] + r * Math.cos(a), c[1] + ry * Math.sin(a)]; });
  }
  function arc(c, r, a0, a1) { const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * r / .5)); return Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; }); }
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const roundRect = (x0, y0, x1, y1, r) => {
    r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2); if (r < .01) return rect(x0, y0, x1, y1); const h = Math.PI / 2;
    return [...arc([x1 - r, y0 + r], r, -h, 0), ...arc([x1 - r, y1 - r], r, 0, h), ...arc([x0 + r, y1 - r], r, h, 2 * h), ...arc([x0 + r, y0 + r], r, 2 * h, 3 * h)];
  };
  // rettangolo orientato: centro della base, asse (unitario), da t0 a t1, largo w
  const bar = (p, ax, t0, t1, w) => { const n = mul(perp(ax), w / 2), a = add(p, mul(ax, t0)), b = add(p, mul(ax, t1)); return [sub(a, n), sub(b, n), add(b, n), add(a, n)]; };

  // Lunghezza progressiva di una linea e punto alla frazione t
  function measure(line) { const s = [0]; for (let i = 1; i < line.length; i++) s.push(s[i - 1] + dist(line[i - 1], line[i])); return s; }
  function at(line, t, cum = measure(line)) {
    const L = cum[cum.length - 1], v = clamp(t, 0, 1) * L; let i = 1; while (i < cum.length - 1 && cum[i] < v) i++;
    const k = (v - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = line[Math.max(0, i - 2)], b = line[Math.min(line.length - 1, i + 1)];
    return { p: lerp(line[i - 1], line[i], k), d: unit(sub(b, a)), L };
  }
  // Nastro di larghezza variabile lungo una linea: w(t) = [sopra, sotto] o mezza larghezza
  function strip(line, w, round = true) {
    if (typeof w === 'number') { const k = w; w = () => k; }
    const c = measure(line), L = c[c.length - 1], up = [], dn = [];
    line.forEach((q, i) => {
      const d = unit(sub(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)])), n = perp(d), v = w(c[i] / L), a = Array.isArray(v) ? v : [v, v];
      up.push(add(q, mul(n, a[0]))); dn.push(sub(q, mul(n, a[1])));
    });
    const s = [[...dn, ...up.reverse()]];
    if (round) for (const e of [0, 1]) { const v = w(e), r = Array.isArray(v) ? Math.min(...v) : v; if (r > .05) s.push(circle(line[e ? line.length - 1 : 0], r)); }
    return union(s);
  }

  /* ---- Operazioni booleane ---- */
  function bool(type, a, b) {
    const c = new CL.Clipper(), out = new CL.Paths();
    c.AddPaths(toC(a), CL.PolyType.ptSubject, true); if (b && b.length) c.AddPaths(toC(b), CL.PolyType.ptClip, true);
    c.Execute(type, out, CL.PolyFillType.pftNonZero, CL.PolyFillType.pftNonZero);
    return fine(fromC(out));
  }
  const fine = s => s.map(r => simplify(r, .005));
  const ccw = s => s.map(r => area(r) < 0 ? r.slice().reverse() : r);
  const union = (...s) => bool(CL.ClipType.ctUnion, s.flat());
  const merge = s => bool(CL.ClipType.ctUnion, ccw(s));     // anelli sciolti di verso qualsiasi, tutti pieni
  const evenOdd = s => { const c = new CL.Clipper(), out = new CL.Paths(); c.AddPaths(toC(s), CL.PolyType.ptSubject, true); c.Execute(CL.ClipType.ctUnion, out, CL.PolyFillType.pftEvenOdd, CL.PolyFillType.pftEvenOdd); return fine(fromC(out)); };
  const diff = (a, b) => b.length ? bool(CL.ClipType.ctDifference, a, b) : a;
  const inter = (a, b) => bool(CL.ClipType.ctIntersection, a, b);
  function offset(s, d, join = 'round', tol = ARC) {
    if (Math.abs(d) < 1e-6) return s;
    const o = new CL.ClipperOffset(join === 'miter' ? 3 : 2, tol * K), out = new CL.Paths();
    o.AddPaths(toC(s), join === 'miter' ? CL.JoinType.jtMiter : CL.JoinType.jtRound, CL.EndType.etClosedPolygon);
    o.Execute(out, d * K); return fine(fromC(out));
  }
  const fillet = (s, r) => offset(offset(s, r, 'round', .02), -r, 'round', .02);        // raccorda gli angoli rientranti
  const soften = (s, r) => offset(offset(s, -r, 'round', .02), r, 'round', .02);        // arrotonda gli spigoli sporgenti
  // Parti delle linee aperte che cadono dentro una forma
  function clipLines(lines, s) {
    const out = [];
    for (const l of lines) {
      let cur = [];
      const flush = () => { if (cur.length > 1) out.push(cur); cur = []; };
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i], d = sub(b, a), L = len(d); if (L < 1e-6) continue;
        const t = [0, 1]; for (const k of cross(s, a, b)) t.push(k); t.sort((x, y) => x - y);
        for (let k = 1; k < t.length; k++) {
          if ((t[k] - t[k - 1]) * L < 1e-5) continue;
          if (!inside(s, lerp(a, b, (t[k] + t[k - 1]) / 2))) { flush(); continue; }
          if (!cur.length) cur.push(lerp(a, b, t[k - 1])); cur.push(lerp(a, b, t[k]));
        }
      }
      flush();
    }
    return out;
  }
  function cross(s, a, b) {
    const t = [], d = sub(b, a);
    for (const r of s) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const p = r[j], e = sub(r[i], p), q = d[0] * e[1] - d[1] * e[0]; if (Math.abs(q) < 1e-12) continue;
      const w = sub(p, a), u = (w[0] * e[1] - w[1] * e[0]) / q, v = (w[0] * d[1] - w[1] * d[0]) / q; if (u > 0 && u < 1 && v >= 0 && v <= 1) t.push(u);
    }
    return t;
  }

  /* ---- Misure ---- */
  function area(r) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; }
  const areaOf = s => s.reduce((t, r) => t + area(r), 0);
  function centroid(s) {
    let a = 0, x = 0, y = 0;
    for (const r of s) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const c = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += c; x += (r[j][0] + r[i][0]) * c; y += (r[j][1] + r[i][1]) * c; }
    return [x / (3 * a), y / (3 * a)];
  }
  function bbox(s) { const b = [1 / 0, 1 / 0, -1 / 0, -1 / 0]; for (const r of s) for (const q of r) { if (q[0] < b[0]) b[0] = q[0]; if (q[1] < b[1]) b[1] = q[1]; if (q[0] > b[2]) b[2] = q[0]; if (q[1] > b[3]) b[3] = q[1]; } return b; }
  function inside(s, q) { let c = false; for (const r of s) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > q[1] !== b[1] > q[1] && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function segDist(q, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l, 0, 1) : 0; return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); }
  const toEdge = (s, q) => { let m = 1 / 0; for (const r of s) for (let i = 0, j = r.length - 1; i < r.length; j = i++) m = Math.min(m, segDist(q, r[j], r[i])); return m; };
  // Tratti della retta p + t·d che cadono dentro la forma: [[t0,t1],...]
  function intervals(s, p, d) {
    const t = [], [px, py] = p, [dx, dy] = d;
    for (const r of s) {
      let a = r[r.length - 1], ha = (a[0] - px) * dy - (a[1] - py) * dx;      // da che parte della retta sta il punto
      for (let i = 0; i < r.length; i++) {
        const b = r[i], hb = (b[0] - px) * dy - (b[1] - py) * dx;
        if (ha > 0 !== hb > 0) {
          const k = ha / (ha - hb);
          t.push((a[0] + (b[0] - a[0]) * k - px) * dx + (a[1] + (b[1] - a[1]) * k - py) * dy);
        }
        a = b; ha = hb;
      }
    }
    if (!t.length) return t;
    t.sort((x, y) => x - y); const o = []; for (let i = 0; i + 1 < t.length; i += 2) if (t[i + 1] - t[i] > 1e-6) o.push([t[i], t[i + 1]]); return o;
  }
  // Toglie i punti superflui: lo scarto massimo è tol
  function simplify(r, tol = .01) {
    if (r.length < 8) return r;
    let far = 0, m = 0; r.forEach((q, i) => { const d = dist(q, r[0]); if (d > m) { m = d; far = i; } });
    const dp = p => {
      const keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1;
      while (st.length) { const [a, b] = st.pop(); let k = 0, w = tol; for (let i = a + 1; i < b; i++) { const d = segDist(p[i], p[a], p[b]); if (d > w) { w = d; k = i; } } if (k) { keep[k] = 1; st.push([a, k], [k, b]); } }
      return p.filter((_, i) => keep[i]);
    };
    return [...dp(r.slice(0, far + 1)).slice(0, -1), ...dp([...r.slice(far), r[0]]).slice(0, -1)];
  }
  const tidy = s => s.map(r => simplify(r)).filter(r => r.length > 2 && Math.abs(area(r)) > .02);
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = q => { const h = []; for (const v of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (v[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (v[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(v); } h.pop(); return h; };
    return [...half(p), ...half(p.reverse())];
  }
  const lineLen = (l, closed) => { let s = closed ? dist(l[0], l[l.length - 1]) : 0; for (let i = 1; i < l.length; i++) s += dist(l[i - 1], l[i]); return s; };
  const move = (s, f) => s.map(r => r.map(f));
  // Pezzi con lo stesso contorno (lamelle, dischi, copie) condividono i calcoli: make si chiama una volta sola per contorno
  function shared(make) {
    const byPart = new Map(), byShape = new Map();
    return q => {
      if (byPart.has(q)) return byPart.get(q);
      const key = (q.flip ? '-' : '+') + JSON.stringify(q.shape);
      if (!byShape.has(key)) byShape.set(key, make(q));
      byPart.set(q, byShape.get(key)); return byPart.get(q);
    };
  }

  return { add, sub, mul, dot, len, dist, unit, perp, lerp, rot, mix, clamp, rad, smooth, spline, circle, arc, rect, roundRect, bar, measure, at, strip, union, merge, evenOdd, diff, inter, offset, fillet, soften, clipLines, area, areaOf, centroid, bbox, inside, toEdge, segDist, intervals, simplify, tidy, hull, lineLen, move, shared };
})();
