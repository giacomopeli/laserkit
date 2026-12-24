// Da un'immagine a una sagoma: campo di toni, sfocatura, soglia, contorni. Nessuna dipendenza dal browser:
// riceve i pixel { width, height, data: RGBA } e restituisce forme con y in alto, lato maggiore 100.
const Tracciato = (() => {
  const G = Geo, clamp = G.clamp;
  // o: { src: 'dark' | 'light' | 'bg' | 'alpha' }: quanto ogni punto appartiene al disegno, da 0 a 1
  function field(img, src) {
    const { width: w, height: h, data: d } = img, n = w * h, f = new Float32Array(n);
    if (src === 'bg') {                          // distanza dal colore più comune lungo il bordo
      const e = [[], [], []], see = i => { if (d[i * 4 + 3] > 127) for (let k = 0; k < 3; k++) e[k].push(d[i * 4 + k]); };
      for (let x = 0; x < w; x++) { see(x); see((h - 1) * w + x); } for (let y = 0; y < h; y++) { see(y * w); see(y * w + w - 1); }
      const c = e.map(l => l.length ? l.sort((a, b) => a - b)[l.length >> 1] : 255);
      for (let i = 0; i < n; i++) f[i] = Math.min(1, Math.hypot(d[i * 4] - c[0], d[i * 4 + 1] - c[1], d[i * 4 + 2] - c[2]) / 200) * d[i * 4 + 3] / 255; return f;
    }
    for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; if (src === 'alpha') { f[i] = a; continue; } const l = (.299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]) / 255; f[i] = (src === 'light' ? l : 1 - l) * a; }
    return f;
  }
  const clear = img => { let n = 0; for (let i = 3; i < img.data.length; i += 4) if (img.data[i] < 128) n++; return n > img.data.length / 4 * .01; };   // l'immagine ha zone trasparenti
  // tre medie mobili in fila: quasi una sfocatura gaussiana di raggio r
  function blur(f, w, h, r) {
    r = Math.round(r); if (r < 1) return f; let a = f, b = new Float32Array(f.length);
    const pass = (s, o, n, m, step, jump) => { for (let j = 0; j < m; j++) { const at = i => s[j * jump + clamp(i, 0, n - 1) * step]; let t = 0; for (let i = -r; i <= r; i++) t += at(i); for (let i = 0; i < n; i++) { o[j * jump + i * step] = t / (2 * r + 1); t += at(i + r + 1) - at(i - r); } } };
    for (let k = 0; k < 3; k++) { pass(a, b, w, h, 1, w); if (a === f) a = new Float32Array(f.length); pass(b, a, h, w, w, 1); } return a;
  }
  // Soglie che separano i toni in k + 1 gruppi (medie mobili sui 256 livelli)
  // Contano solo i punti uguali ai vicini, se sono la maggioranza: le sfumature dei bordi non sono toni.
  function split(f, k, w) {
    let H = new Float64Array(256), n = 0; for (let i = 0; i + w < f.length; i++) if (Math.abs(f[i] - f[i + 1]) < .015 && Math.abs(f[i] - f[i + w]) < .015) { H[Math.round(clamp(f[i], 0, 1) * 255)]++; n++; }
    if (n < f.length / 2) { H = new Float64Array(256); for (const v of f) H[Math.round(clamp(v, 0, 1) * 255)]++; n = f.length; }
    let lo = 0, hi = 255; while (lo < 255 && !H[lo]) lo++; while (hi > 0 && !H[hi]) hi--; if (hi <= lo) return [];
    let c = Array.from({ length: k + 1 }, (_, i) => lo + (hi - lo) * i / k);
    for (let j = 0; j < 60; j++) { const s = c.map(() => 0), m = c.map(() => 0); for (let v = 0, g = 0; v < 256; v++) { while (g < c.length - 1 && Math.abs(c[g + 1] - v) < Math.abs(c[g] - v)) g++; s[g] += H[v] * v; m[g] += H[v]; } const e = c.map((v, i) => m[i] ? s[i] / m[i] : v); if (j === 59 || e.every((v, i) => Math.abs(v - c[i]) < .01)) { const all = c.filter((_, i) => m[i] > n * .002); c = all.length > 1 ? all : c.filter((_, i) => m[i]); break; } c = e; }
    return c.slice(1).map((v, i) => (v + c[i]) / 510);
  }
  // Contorni del campo alla quota t, con il punto di passaggio interpolato: fuori antiorari, fori orari
  function contours(f, w, h, t) {
    const W = w + 2, V = (x, y) => x < 1 || y < 1 || x > w || y > h ? Math.min(0, t - .5) : f[(y - 1) * w + x - 1], next = new Map(), pt = new Map();
    const SEG = { 1: 'LT', 2: 'TR', 4: 'RB', 8: 'BL', 3: 'LR', 6: 'TB', 12: 'RL', 9: 'BT', 7: 'LB', 14: 'TL', 13: 'RT', 11: 'BR', 5: 'LTRB', 10: 'TRBL' };
    for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
      const a = V(x, y), b = V(x + 1, y), c = V(x + 1, y + 1), d = V(x, y + 1), s = SEG[(a >= t) | (b >= t) << 1 | (c >= t) << 2 | (d >= t) << 3]; if (!s) continue;
      const id = k => { const k2 = (k === 'T' ? y * W + x : k === 'B' ? (y + 1) * W + x : k === 'L' ? y * W + x : y * W + x + 1) * 2 + (k === 'L' || k === 'R' ? 1 : 0); if (!pt.has(k2)) { const z = (p, q) => clamp((t - p) / (q - p), .001, .999); pt.set(k2, k === 'T' ? [x + z(a, b), y] : k === 'B' ? [x + z(d, c), y + 1] : k === 'L' ? [x, y + z(a, d)] : [x + 1, y + z(b, c)]); } return k2; };
      for (let i = 0; i < s.length; i += 2) next.set(id(s[i]), id(s[i + 1]));
    }
    const out = []; for (const k0 of [...next.keys()]) { if (!next.has(k0)) continue; const r = []; let k = k0; while (next.has(k)) { const q = pt.get(k), n = next.get(k); next.delete(k); r.push([q[0] - .5, h - (q[1] - .5)]); k = n; } if (r.length > 2) out.push(r); }
    return out;
  }
  // o: { kind: 'cut' (un livello) | 'relief' (più toni), src, t: soglia 0..1 o null = automatica, levels, smooth: 0..10, detail: 0..10, fill }
  function trace(img, o) {
    const { width: w, height: h } = img, S = Math.max(w, h), k = 100 / S, raw = field(img, o.src), f = blur(raw, w, h, (o.smooth || 0) / 10 * S * .012), relief = o.kind === 'relief';
    const cuts = relief ? split(raw, o.levels, w) : [o.t ?? (split(raw, 1, w)[0] ?? .5)], least = .02 + Math.pow((o.detail || 0) / 10, 2) * 12, levels = [];
    for (const t of cuts) {
      let r = contours(f, w, h, clamp(t, .004, .999)).map(r => r.map(q => [q[0] * k, q[1] * k])).filter(r => { const a = G.area(r); return Math.abs(a) >= least && (a > 0 || !o.fill); });
      let tol = .05, s = r.map(r => G.simplify(r, tol)); while (s.reduce((n, r) => n + r.length, 0) > 5000 && tol < .6) { tol *= 1.5; s = r.map(r => G.simplify(r, tol)); }
      s = G.union(s.filter(r => r.length > 2)).map(r => r.map(q => q.map(v => Math.round(v * 100) / 100))).filter(r => r.length > 2 && Math.abs(G.area(r)) > .01); if (s.some(r => G.area(r) > 0)) levels.push(s);
    }
    return { levels, t: cuts[0] };
  }
  return { trace, contours, field, split, blur, clear };
})();
