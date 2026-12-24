// Ponticelli: brevi interruzioni del taglio che tengono il pezzo attaccato al foglio, così non cade e non si muove.
// Un contorno chiuso diventa una serie di linee aperte. I ponticelli stanno nei tratti dritti, lontano dagli angoli,
// dove si rompono puliti e si carteggiano facilmente.
const Ponticelli = (() => {
  const G = Geo, CLEAR = 2;                      // mm dritti da ogni lato del ponticello

  // ring: contorno; o: { width: legno che resta, kerf, step: distanza fra due ponticelli, least: quanti almeno }
  // Restituisce { lines, points }: i tratti da tagliare e il centro di ogni ponticello
  function split(ring, { width, kerf = 0, step, least = 2 }) {
    const line = [...ring, ring[0]], at = G.measure(line), total = at[at.length - 1], gap = width + kerf;   // il raggio mangia metà kerf per parte
    const count = Math.min(Math.max(least, Math.round(total / step)), Math.floor(total / (gap + 2 * CLEAR)));
    if (count < 1) return { lines: [], points: [], whole: true };
    const flat = straights(line, at, gap + 2 * CLEAR), middles = Array.from({ length: count }, (_, i) => nearest(flat, (i + .5) * total / count, total / count * .45, total));
    const cuts = middles.map(m => [m - gap / 2, m + gap / 2]).sort((a, b) => a[0] - b[0]);
    const lines = cuts.map(([, end], i) => { const next = cuts[(i + 1) % count][0]; return piece(line, at, end, i + 1 < count ? next : next + total); });
    return { lines, points: middles.map(m => point(line, at, m).p) };
  }
  // tratti dritti abbastanza lunghi: [inizio, fine] utili per il centro di un ponticello
  function straights(line, at, need) {
    const out = [];
    for (let i = 1, from = 0; i < line.length; i++) {
      const last = i === line.length - 1, turn = last ? 1 : angle(line[i - 1], line[i], line[i + 1]);
      if (turn < .02) continue;                  // quasi in linea: il tratto prosegue
      if (at[i] - at[from] >= need) out.push([at[from] + need / 2, at[i] - need / 2]); from = i;
    }
    return out;
  }
  const angle = (a, b, c) => { const u = G.unit(G.sub(b, a)), v = G.unit(G.sub(c, b)); return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], G.dot(u, v))); };
  // il punto dritto più vicino a quello ideale; nelle curve, dove non ce n'è, resta quello ideale
  function nearest(flat, ideal, reach) {
    let best = ideal, far = reach;
    for (const [a, b] of flat) { const m = G.clamp(ideal, a, b), d = Math.abs(m - ideal); if (d < far) { far = d; best = m; } }
    return best;
  }
  function point(line, at, s) { let i = 1; while (i < at.length - 1 && at[i] < s) i++; return { p: G.lerp(line[i - 1], line[i], (s - at[i - 1]) / (at[i] - at[i - 1] || 1)), i }; }
  // tratto del contorno fra due distanze; oltre la fine si ricomincia dall'inizio
  function piece(line, at, a, b) {
    const total = at[at.length - 1]; if (a >= total) return piece(line, at, a - total, b - total);
    if (b > total) return [...piece(line, at, a, total), ...piece(line, at, 0, b - total).slice(1)];
    const from = point(line, at, Math.max(0, a)), to = point(line, at, b), out = [from.p, ...line.slice(from.i, to.i), to.p];
    return out.filter((v, i) => !i || G.dist(v, out[i - 1]) > 1e-6);
  }

  // Il pezzo ne ha bisogno? small: solo i pezzi con il lato maggiore sotto questa misura, 0 = tutti
  const wanted = (box, small) => !small || Math.max(box[2] - box[0], box[3] - box[1]) <= small;
  return { split, wanted };
})();
