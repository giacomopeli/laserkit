// Cerniere flessibili: disegni di tagli che permettono a una lastra di legno di piegarsi.
// La zona è un rettangolo u0..u1 × v0..v1 che si piega lungo u; i tagli corrono lungo v, in colonne sfalsate a mattone.
// Ogni taglio è una linea [[u, v], ...]; se è chiusa ripete il primo punto e il ritaglio al suo interno cade.
const Flessibile = (() => {
  const G = Geo;
  const PATTERNS = [['lines', 'Tratti'], ['wave', 'Onde'], ['zigzag', 'Zigzag'], ['diamond', 'Rombi'], ['ellipse', 'Ellissi'], ['cross', 'Incrociati']];
  const OPEN = { diamond: .8, ellipse: .6 };     // larghezza delle aperture rispetto alla distanza fra i tagli
  const STRIP = 1;                               // legno che resta comunque fra due aperture, in mm

  /* ---- Misure di un disegno ---- */
  const opening = (kind, pitch) => OPEN[kind] ? Math.max(.2, Math.min(OPEN[kind] * pitch, 2 * (pitch - STRIP))) : 0;
  // passo della griglia dei tagli incrociati: fra la punta di uno e il fianco dell'altro resta il ponte chiesto
  const grid = (pitch, bridge) => Math.max(3 * pitch, 2.5 * bridge);
  // quanto un taglio sporge di lato dalla sua colonna; row: altezza di una fila
  function reach(kind, pitch, row) {
    if (kind === 'wave') return Math.min(.11 * row, 1.4 * pitch);
    if (kind === 'zigzag') return Math.min(.17 * row, 1.4 * pitch);
    return opening(kind, pitch) / 2;
  }

  /* ---- Tratti pieni di una colonna ---- */
  // Nelle colonne dispari i tagli stanno dentro le file; nelle pari sono sfalsati di mezza fila e arrivano ai bordi,
  // tranne dove shut dice che il bordo va lasciato intero (sotto una linguetta)
  function spans(odd, v0, v1, rows, half, shut) {
    const H = v1 - v0, out = [];
    if (odd) { for (let j = 0; j < rows; j++) out.push([v0 + H * j / rows + half, v0 + H * (j + 1) / rows - half]); return out; }
    const c = [v0 + (shut[0] ? half : 0)];
    for (let j = 0; j < rows; j++) { const y = v0 + H * (j + .5) / rows; c.push(y - half, y + half); }
    c.push(v1 - (shut[1] ? half : 0));
    for (let j = 0; j < c.length; j += 2) if (c[j + 1] - c[j] > 1) out.push([c[j], c[j + 1]]);
    return out;
  }

  /* ---- Forma di un taglio lungo un tratto [a, b] della colonna u ---- */
  const steps = (a, b, step) => { const n = Math.max(1, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
  const DRAW = {
    lines: (u, [a, b]) => [[u, a], [u, b]],
    wave: (u, [a, b], z) => steps(a, b, z.row / 24).map(v => [u + z.side * Math.sin(2 * Math.PI * (v - z.v0) / z.row), v]),
    // le punte dello zigzag cadono a un quarto e a tre quarti di ogni fila
    zigzag(u, [a, b], z) {
      const tips = []; for (let v = z.v0 + z.row / 4; v < b; v += z.row / 2) if (v > a + 1e-6 && v < b - 1e-6) tips.push(v);
      const side = v => { const t = (((v - z.v0) / z.row + .25) % 1 + 1) % 1; return z.side * (t < .5 ? 4 * t - 1 : 3 - 4 * t); };
      return [a, ...tips, b].map(v => [u + side(v), v]);
    },
    diamond: (u, span, z) => lens(u, span, z, [0, 1], x => 1 - x),
    ellipse: (u, span, z) => lens(u, span, z, Array.from({ length: 13 }, (_, i) => Math.sin(Math.PI * i / 24)), x => Math.sqrt(Math.max(0, 1 - x * x)))
  };
  // Apertura allungata: xs va dal centro (0) alla punta (1), width(x) è la mezza larghezza in proporzione.
  // Se il tratto parte dal bordo della lastra ne resta metà, aperta verso fuori; altrimenti è una linea chiusa
  function lens(u, [a, b], z, xs, width) {
    const half = (from, to, s) => xs.map(x => [u + s * z.side * width(x), from + x * (to - from)]);
    const cap = (from, to) => [...half(from, to, -1), ...half(from, to, 1).reverse().slice(1)];   // da un fianco alla punta e ritorno
    if (a <= z.v0 + 1e-9) return cap(a, b); if (b >= z.v1 - 1e-9) return cap(b, a);
    const mid = (a + b) / 2, up = cap(mid, b), down = cap(mid, a).reverse(); return [...up, ...down.slice(1)];
  }

  /* ---- Tagli incrociati: quadretti che ruotano, la lastra si piega in tutti e due i versi ---- */
  function crossed({ u0, u1, v0, v1 }, { pitch, half, shut }) {
    const c = grid(pitch, 2 * half), nu = Math.max(1, Math.floor((u1 - u0) / c + 1e-6)), nv = Math.max(2, Math.floor((v1 - v0) / c + 1e-6));
    const cu = (u1 - u0) / nu, cv = (v1 - v0) / nv, bridge = 2 * half, out = [];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u = u0 + (i + .5) * cu, v = v0 + (j + .5) * cv;
      if ((i + j) % 2) { const a = Math.max(u0, u - cu + bridge), b = Math.min(u1, u + cu - bridge); if (b - a > 1) out.push([[a, v], [b, v]]); continue; }
      const [low, high] = shut(u, u), a = Math.max(v0 + (low ? bridge : 0), v - cv + bridge), b = Math.min(v1 - (high ? bridge : 0), v + cv - bridge);
      if (b - a > 1) out.push([[u, a], [u, b]]);
    }
    return out;
  }

  /* ---- Disegno completo ---- */
  const NEVER = () => [false, false];
  // Colonne a distanza pitch che riempiono la zona, lasciando ai lati lo spazio per ciò che sporge
  function columns(kind, { u0, u1, v0, v1 }, { pitch, rows }) {
    const side = Math.min(reach(kind, pitch, (v1 - v0) / rows), (u1 - u0) / 4), a = u0 + side, b = u1 - side, m = Math.max(1,
      Math.floor((b - a) / pitch + 1e-9));
    return Array.from({ length: m + 1 }, (_, i) => a + (b - a) * i / m);
  }
  // o: { pitch: distanza fra i tagli, rows: file in altezza, half: metà del ponte fra due tagli in fila,
  //      at: colonne già scelte, first: numero della prima, shut(uMin, uMax): [bordo basso intero, bordo alto intero] }
  function slits(kind, zone, o) {
    const { v0, v1 } = zone, { pitch, rows, half, at = columns(kind, zone, o), first = 0, shut = NEVER } = o;
    if (kind === 'cross') return crossed(zone, { pitch, half, shut });
    const row = (v1 - v0) / rows, side = Math.min(reach(kind, pitch, row), kind === 'lines' ? 0 : (zone.u1 - zone.u0) / 4),
      draw = DRAW[kind] || DRAW.lines, z = { v0, v1, row, side };
    return at.flatMap((u, i) => spans((first + i) % 2, v0, v1, rows, half, shut(u - side, u + side)).map(s => draw(u, s, z)));
  }

  /* ---- Fin dove si può piegare ----
     Fra un taglio e l'altro la lastra è rigida: quando gira, dalla parte interna le strisce si avvicinano di spessore × angolo / 2
     e a un certo punto si toccano. È solo geometria: non dice nulla sulla resistenza del legno. */
  const gap = (kind, pitch, kerf) => Math.max(.01, kerf + opening(kind, pitch) / 2);
  const stepOf = (kind, pitch, bridge) => kind === 'cross' ? grid(pitch, bridge) : pitch;
  // raggio più piccolo, misurato a metà spessore
  const minRadius = ({ kind, pitch, bridge, T, kerf }) => stepOf(kind, pitch, bridge) * T / (2 * gap(kind, pitch, kerf));
  // Avviso per i controlli. soft: nelle scatole si parla solo se il raggio è davvero stretto
  function alert(o, radius, soft) {
    const least = minRadius(o), r = v => Math.round(v * 10) / 10;
    if (radius >= least) return soft ? null : ['ok', 'La piega ci sta',
      'Raggio {0} mm: le strisce si toccherebbero sotto {1} mm. È solo geometria: la resistenza dipende dal legno, prova su uno scarto', r(radius),
        r(least)];
    if (soft && radius >= least * .75) return null;
    return ['warn', 'Piega molto stretta', 'Raggio {0} mm: sotto {1} mm le strisce si toccano dalla parte interna. Avvicina i tagli o allarga la piega. È solo geometria, non la resistenza del legno', r(radius), r(least)];
  }
  const FIELD = { k: 'flexK', l: 'Disegno della cerniera', opts: PATTERNS };
  return { PATTERNS, FIELD, slits, columns, reach, opening, stepOf, gap, minRadius, alert };
})();
