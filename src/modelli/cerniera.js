// Cerniera flessibile: una lastra con una zona di tagli fitti che la fa piegare, da usare dove serve o come provino.
// Il campione dà più strisce con i tagli sempre più radi: si vede subito quale passo sopporta il proprio materiale.
Modelli.add((() => {
  const G = Geo, K = Scatole, F = Flessibile, DN = [0, -1, 0];

  /* ---- Lastra piegata nel mezzo ----
     s va lungo la larghezza e parte dal centro della piega; l: lunghezza della zona flessibile, angle: piega in radianti.
     pose: 'up' in piedi, vista dall'alto come una U; 'arch' sdraiata ad arco sulle due estremità; 'wing' appoggiata su un'ala */
  K.CURVES.sheet = ({ l, angle, pose }) => {
    // punto e direzione del profilo; h è verso l'interno della piega
    const profile = (turn, s, h) => {
      const f = Math.max(-.5, Math.min(.5, s / l)) * turn, rest = s - Math.max(-l / 2, Math.min(l / 2, s)), r = turn > 1e-6 ? l / turn : 0;
      const x = (r ? r * Math.sin(f) : s - rest) + rest * Math.cos(f), y = (r ? r * (1 - Math.cos(f)) : 0) + rest * Math.sin(f);
      return [x - h * Math.sin(f), y + h * Math.cos(f)];
    };
    const PLACE = {
      up: turn => ([s, v], h) => { const [x, y] = profile(turn, s, h); return [x, v, y]; },
      arch: turn => ([s, v], h) => { const [x, y] = profile(turn, s, -h); return [x, -y, -v]; },
      wing: turn => ([s, v], h) => { const [x, y] = G.rot(profile(turn, s, h), turn / 2); return [x, y, -v]; }
    };
    const fold = open => PLACE[pose](angle * (1 - open));
    return { bend: fold(0), fold };
  };

  // Due ali diritte che si incontrano oltre mezzo giro: la lunghezza massima prima che si tocchino
  const room = (inner, turn) => turn <= Math.PI ? Infinity : inner / Math.tan((turn - Math.PI) / 2) - .5;
  const rowsOf = (height, p) => Math.max(1, Math.round(height / (p.link + p.bridge)));

  function build(p) {
    if (p.sample) return strips(new Kit.Model(p), p);
    // si mostra nella prima posizione in cui sta ferma da sola
    const steady = M => { const b = Kit.balance(M); return b.margin >= Math.max(2, (b.c[1] - b.low) * .07); }; let first = null;
    for (const pose of p.angle < 60 ? ['arch', 'up', 'wing'] : ['up', 'wing', 'arch']) { const M = sheet(new Kit.Model(p), p, pose); if (steady(M)) return M; first ||= M; }
    return first;
  }
  // tagli della zona larga l e alta height, centrata in (cx, cy)
  function cut(M, q, cx, cy, l, height, pitch) {
    const { p } = M, half = Math.min(p.bridge / 2, height / 5);
    q.slits = F.slits(p.flexK, { u0: cx - l / 2, u1: cx + l / 2, v0: cy - height / 2, v1: cy + height / 2 }, { pitch, rows: rowsOf(height, p), half });
  }

  /* ---- La lastra ---- */
  function sheet(M, p, pose) {
    const { T } = M, wing = Math.max(8, p.holes ? p.hole + 2 * Math.max(3, p.wall) : 0), least = 4 * F.stepOf(p.flexK, p.pitch, p.bridge);
    let angle = p.angle; const zone = a => Math.max(least, (p.radius + T / 2) * G.rad(a)), wide = a => Math.max(p.width, zone(a) + 2 * wing);
    // oltre mezzo giro le ali si vengono incontro: si riduce la piega finché non si toccano
    while (angle > 180 && (wide(angle) - zone(angle)) / 2 > room(zone(angle) / G.rad(angle) - T / 2, G.rad(angle))) angle--;
    if (angle < p.angle) M.notes.push(['Piega ridotta a {0} gradi: di più le ali si toccherebbero', angle]);
    const l = zone(angle), W = wide(angle), H = p.height, radius = angle ? l / G.rad(angle) : Infinity;
    if (W > p.width + .01) M.notes.push(['Larghezza portata a {0} mm: la zona flessibile non ci stava', Math.round(W * 10) / 10]);
    const axes = pose === 'up' ? { v: [0, 1, 0], n: [0, 0, 1] } : { v: [0, 0, -1], n: [0, 1, 0] },
      shape = [G.roundRect(-W / 2, -H / 2, W / 2, H / 2, Math.min(p.corner, (W - l) / 2))];
    if (p.holes) for (const x of [-1, 1]) for (const y of holeRows(H, p)) shape.push(G.circle([x * (W / 2 + l / 2) / 2, y], p.hole / 2).reverse());
    const q = M.part({ id: 'sheet', name: 'Lastra flessibile', group: 'plate', frame: { o: [0, 0, 0], u: [1, 0, 0], ...axes }, shape });
    cut(M, q, 0, 0, l, H, p.pitch); K.curve(q, { kind: 'sheet', l, angle: G.rad(angle), pose }); q.open = {};
    const o = { kind: p.flexK, pitch: p.pitch, bridge: p.bridge, T, kerf: p.kerf }, 
      turns = Math.max(1, Math.round(l / F.stepOf(p.flexK, p.pitch, p.bridge)));
    if (angle) M.alerts = [F.alert(o, radius)];
    M.step('Lastra flessibile', 'Spingi fuori i ritagli, poi piega poco alla volta e nei due versi: le fibre si assestano. Se una striscia si rompe, avvicina i tagli o allarga la piega.', [{ part: q, dir: DN }]);
    return finish(M, [W, H, T], [['Zona flessibile', [l]], ['Piega per ogni taglio', angle / turns, '°'], ['Raggio minimo', [F.minRadius(o)]]]);
  }
  // uno o due fori per ala, secondo l'altezza
  const holeRows = (H, p) => H < 2 * p.hole + 6 * Math.max(3, p.wall) ? [0] : [-1, 1].map(s => s * (H / 2 - p.hole / 2 - Math.max(5, 2 * p.wall)));

  /* ---- Il campione ---- */
  function strips(M, p) {
    const { T } = M, n = p.count, H = p.strip, gap = 6, pitches = Array.from({ length: n }, (_, i) => Math.round((p.pitch + i * p.inc) * 10) / 10);
    const l = Math.max(p.long, 4 * F.stepOf(p.flexK, pitches[n - 1], p.bridge)), end = 24, W = l + 2 * end, top = (n - 1) / 2 * (H + gap);
    if (l > p.long) M.notes.push(['Zona flessibile portata a {0} mm per avere almeno quattro tagli', Math.round(l * 10) / 10]);
    const all = pitches.map((pitch, i) => {
      const q = M.part({ id: 'strip' + i, name: 'Striscia, passo {0} mm', args: [String(pitch)], group: 'plate', set: i, noNum: true,
        shape: [G.roundRect(-W / 2, -H / 2, W / 2, H / 2, 3)],
        frame: { o: [0, T / 2, top - i * (H + gap)], u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0] } });
      cut(M, q, 0, 0, l, H, pitch); q.marks = value(String(pitch), -W / 2 + end / 2, Math.min(6, H * .3), end - 7); return q;
    });
    M.step('Campione', 'Piega ogni striscia finché senti che sta per cedere: la più rada che regge la piega che ti serve è il passo giusto per questo materiale.', all.map(part => ({ part, dir: DN })));
    const o = pitch => ({ kind: p.flexK, pitch, bridge: p.bridge, T, kerf: p.kerf }), least = pitches.map(v => F.minRadius(o(v)));
    M.alerts = [['note', 'Raggio minimo di ogni striscia',
      'Da {0} a {1} mm, dalla più fitta alla più rada. È solo geometria: quanto regge il legno lo dice la prova', Math.round(least[0] * 10) / 10,
        Math.round(least[n - 1] * 10) / 10]];
    return finish(M, [W, T, n * H + (n - 1) * gap], [['Zona flessibile', [l]], ['Strisce', n]]);
  }
  // numero inciso, alto h e centrato in (x, 0)
  function value(text, x, h, width) {
    const t = Testo.write(text), k = Math.min(h, width / Math.max(.3, t.w));
    return t.lines.map(s => s.map(v => [x + (v[0] - t.w / 2) * k, (v[1] - .5) * k]));
  }
  function finish(M, size, extra) {
    M.tips = ['Prova sempre su uno scarto dello stesso foglio: il compensato cambia molto da una lastra all\'altra.',
      'La fibra delle facce esterne deve correre nel verso dei tagli: di traverso le strisce si spezzano.',
      'Taglia con aria e potenza sufficienti a passare al primo colpo: le strisce sottili si bruciano con facilità.',
        'Per una piega fissa inumidisci il legno, piegalo attorno a una forma e lascialo asciugare.'];
    return K.close(M, { size, extra });
  }

  const pre = (flexK, o = {}) => ({ flexK, sample: false, width: 160, height: 80, angle: 180, radius: 25, pitch: 2, bridge: 4, link: 22, holes: false,
    ...o });
  const READY = {
    book: pre('lines', { width: 220, height: 120, radius: 20 }), corner: pre('wave', { angle: 90, radius: 30, width: 180, height: 60 }),
      cuff: pre('ellipse', { width: 190, height: 50, angle: 280, radius: 32, pitch: 3, link: 18, bridge: 3 }),
    strap: pre('diamond', { width: 200, height: 40, radius: 30, pitch: 3, link: 16, bridge: 3, holes: true }),
    arch: pre('zigzag', { width: 240, height: 100, angle: 50, radius: 120, pitch: 3 }),
    cloth: pre('cross', { width: 200, height: 120, angle: 120, radius: 50, pitch: 1.5, bridge: 1.8 }),
    test: pre('lines', { sample: true, pitch: 1.5, inc: .5, count: 5, strip: 30, long: 60 })
  };
  const NAMES = { book: 'Dorso di un libro', corner: 'Angolo tondo', cuff: 'Bracciale', strap: 'Fascia con fori', arch: 'Arco dolce',
    cloth: 'Lastra morbida', test: 'Campione di prova' };
  const one = p => !p.sample, many = p => p.sample;
  return {
    id: 'cerniera', page: 'box', ord: 17, name: 'Cerniera flessibile', file: 'cerniera', plate: '', view: [.55, .45], build,
    icon: '<path d="M3 8v14M27 8v14M3 8h6c4 0 2 5 6 5s2-5 6-5h6M3 22h6c4 0 2 5 6 5s2-5 6-5h6M12 11v13M15 13v14M18 11v13"/>',
    def: { ...pre('lines'), base: 'no', corner: 3, hole: 4, count: 5, inc: .5, strip: 30, long: 60 },
    fields: [
      { t: 'Modelli pronti', f: [{ k: 'ready', l: 'Parti da', preset: READY, names: NAMES, menu: 1 }, { k: 'sample', l: 'Campione di prova', sw: 1,
        hint: 'Più strisce con i tagli sempre più radi, ognuna con il suo passo inciso, per scegliere quello giusto per il tuo legno.' }] },
      { t: 'Dimensioni', f: [
        { ...K.SIZE('width', 'Larghezza', 30, 1200, 400), when: one }, { ...K.SIZE('height', 'Altezza', 20, 1200, 300), when: one },
        { k: 'corner', l: 'Raggio degli angoli', u: 'mm', a: 0, b: 60, s: .5, sb: 20, when: one },
        { k: 'count', l: 'Strisce', a: 3, b: 8, when: many }, { k: 'strip', l: 'Altezza delle strisce', u: 'mm', a: 20, b: 80, when: many },
        { k: 'long', l: 'Lunghezza della zona flessibile', u: 'mm', a: 20, b: 200, sb: 120, when: many }] },
      { t: 'Piega', f: [
        { k: 'angle', l: 'Angolo', u: '°', a: 0, b: 360, when: one }, { k: 'radius', l: 'Raggio interno', u: 'mm', a: 5, b: 500, sb: 100, s: .5, when: one,
          hint: 'La zona flessibile è lunga quanto serve per questa piega. Il cursore "Apertura" la distende.' }] },
      { t: 'Tagli', f: [
        F.FIELD, { k: 'pitch', l: 'Distanza fra i tagli', u: 'mm', a: 1, b: 8, s: .1,
          hint: 'Più i tagli sono vicini, più la lastra si piega, ma è anche più fragile.' },
        { k: 'inc', l: 'Aumento da una striscia all\'altra', u: 'mm', a: .1, b: 2, s: .1, when: many },
        { k: 'link', l: 'Lunghezza dei tagli', u: 'mm', a: 8, b: 80, when: p => p.flexK !== 'cross' },
        { k: 'bridge', l: 'Ponte fra due tagli in fila', u: 'mm', a: 1.5, b: 15, s: .5, hint: 'Il legno che tiene insieme le strisce: più è largo, più la piega è robusta e dura.' }] },
      { t: 'Fori alle estremità', sw: 'holes', f: [{ k: 'hole', l: 'Diametro dei fori', u: 'mm', a: 2, b: 20, s: .5, en: 'holes' }] }]
  };
})());
