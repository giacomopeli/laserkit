// Quadro a strati: sagome della libreria disposte su più strati di legno, dal fondo verso chi guarda.
// Di norma ogni strato contiene anche tutto ciò che ha davanti: da fuori non si vede, ma ogni pezzo sciolto ha sempre legno su cui incollarsi.
// Un elemento può restare solo sul suo strato (u = 0): allora il legno sotto è soltanto quello degli altri elementi.
const Quadro = (() => {
  const G = Geo, FAR = 60, KEYS = ['s', 'l', 'x', 'y', 'h', 'r', 'f', 'k'];
  // Elemento: s sagoma, l strato (1 = il più lontano), x y centro in frazioni di larghezza e altezza dal centro del quadro,
  // h altezza in frazioni di quella del quadro, r gradi, f 1 o -1 specchiato, k stiramento in larghezza,
  // u 0 se non va ripetuto sugli strati sottostanti (nel testo si scrive solo in quel caso)
  const LIM = { l: [1, 12], x: [-3, 3], y: [-3, 3], h: [.01, 8], r: [-360, 360], k: [.05, 40] };
  function parse(text) {
    let a; try { a = JSON.parse(text); } catch { return []; } if (!Array.isArray(a)) return [];
    return a.filter(q => Array.isArray(q) && typeof q[0] === 'string' && q.slice(1, 8).length === 7 && q.slice(1, 8).every(Number.isFinite)).slice(0, 200).map(q => { const o = {}; KEYS.forEach((k, i) => o[k] = LIM[k] ? G.clamp(q[i], ...LIM[k]) : q[i]); o.l = Math.round(o.l); o.f = o.f < 0 ? -1 : 1; o.u = q[8] === 0 ? 0 : 1; return o; });
  }
  const R = (v, n = 1e4) => Math.round(v * n) / n, text = l => JSON.stringify(l.map(o => [o.s, o.l, R(o.x), R(o.y), R(o.h), R(o.r, 10), o.f, R(o.k), ...(o.u === 0 ? [0] : [])]));
  // Terreni: diritti proseguono in basso, così non resta mai un vuoto sotto
  const deep = (S, o) => S.ground && !o.r;
  function level(S, i, o) { const s = S.levels[i]; return deep(S, o) ? G.union(s, [G.rect(-S.ratio / 2, -FAR, S.ratio / 2, -.49)]) : s; }
  // posizione di un punto della sagoma (alta 1, centrata) sul quadro, in mm
  const map = (o, W, H) => { const h = o.h * H, a = o.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return q => { const x = q[0] * h * o.k * o.f, y = q[1] * h; return [o.x * W + x * c - y * s, o.y * H + x * s + y * c]; }; };
  function place(o, p) { const S = Libreria.get(o.s); if (!S) return []; const m = map(o, p.width, p.height); return S.levels.map((_, i) => { const s = G.move(level(S, i, o), m); return o.f < 0 ? s.map(r => r.reverse()) : s; }); }
  /* ---- Palline di Natale: corpo, cappuccio e anello col foro per il nastro, tutto dentro larghezza e altezza ---- */
  const half = p => { const s = G.spline(p, false, .01); return [...s, ...s.slice(1, -1).map(q => [-q[0], q[1]]).reverse()]; };
  // metà destra di ogni corpo dal basso verso l'alto; poi quanto il cappuccio scende nel corpo, quanto sta più in basso della cima (frazioni dell'altezza), se è stretto
  const BODY = {
    olive: [() => G.circle([0, 0], 1, 1.35, .0004)], drop: [() => half([[0, -1.5, 1], [.16, -1], [.62, -.48], [.95, .1], [.92, .6], [.55, .94], [0, 1.05]])],
    onion: [() => half([[0, -1, 1], [.12, -.8], [.62, -.62], [1, -.12], [.86, .36], [.4, .62], [.17, .86], [.13, 1.1, 1], [0, 1.1]])],
    spire: [() => half([[0, -2.1, 1], [.09, -1.5], [.2, -1.02], [.62, -.72], [.95, -.2], [.9, .28], [.5, .6], [.24, .76], [.42, .98], [.3, 1.24], [0, 1.34]])],
    bell: [() => half([[0, -1.12], [.2, -1.06], [.26, -.92, 1], [.98, -.9, 1], [1, -.78], [.8, -.5], [.7, .1], [.5, .72], [.2, .98], [0, 1.02]])],
    star: [() => Array.from({ length: 10 }, (_, i) => { const a = (90 + i * 36) * Math.PI / 180, r = i % 2 ? .56 : 1; return [r * Math.cos(a), r * Math.sin(a)]; }), .12, 0, 1],
    heart: [() => half([[0, -1, 1], [.5, -.5], [.93, .05], [.98, .52], [.7, .85], [.3, .82], [0, .56, 1]]), .2, .13],
    tree: [() => { const r = [[0, -1.1], [.2, -1.1], [.2, -.86], [1, -.86], [.52, -.28], [.74, -.28], [.34, .3], [.52, .3], [0, 1.1]]; return [...r, ...r.slice(1, -1).map(q => [-q[0], q[1]]).reverse()]; }, .1, 0, 1]
  };
  const hangs = p => p.shape === 'ball' || p.shape in BODY;
  // cappuccio: mezza larghezza c, altezza a; anello: raggio r, foro h
  const hook = p => { const [, low = .06, sink = 0, slim] = BODY[p.shape] || [], h = p.hole / 2, r = h + Math.max(2.5, p.width * .025), a = slim ? 2 : G.clamp(p.width * .07, 3.5, 12); return { c: slim ? r : G.clamp(p.width * .11, 4, 18), a, r, h, low, sink, top: a + r * 1.6 }; };
  const tall = p => Math.min(p.height, (p.height - hook(p).top) / (1 - hook(p).sink));   // altezza del solo corpo: nel cuore i lobi possono superare l'anello
  // la pallina tonda ha un diametro solo: l'altezza viene di conseguenza
  const fit = p => p.shape === 'ball' ? { ...p, height: p.width + hook(p).top } : p;
  function body(p) {
    if (!hangs(p)) return outline(p); const w = p.width / 2, h = p.height / 2, y1 = tall(p) - h;
    if (p.shape === 'ball') return [G.circle([0, y1 - w], w)]; const s = BODY[p.shape][0](), b = G.bbox([s]), t = (y1 + h) / (b[3] - b[1]);
    return G.union([s.map(q => [q[0] * p.width / (b[2] - b[0]), (q[1] - b[1]) * t - h])]).map(r => G.simplify(r, .02));
  }
  function outline(p) {
    const w = p.width / 2, h = p.height / 2;
    if (hangs(p)) { const B = body(p), k = hook(p), y1 = tall(p) * (1 - k.sink) - h, low = Math.max(k.a, tall(p) * k.low), y = y1 + k.top - k.r; return G.diff(G.union(B, [G.roundRect(-k.c, y1 - low, k.c, y1 + k.a, Math.min(1, k.a / 3))], [G.circle([0, y], k.r)]), [G.circle([0, y], k.h)]); }
    if (p.shape === 'oval') return [G.circle([0, 0], w, h)]; if (p.shape === 'round') return [G.roundRect(-w, -h, w, h, Math.min(p.radius, w, h))];
    if (p.shape === 'arch') { const b = Math.min(w, h * 1.6), n = 72; return [[[-w, -h], [w, -h], ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [w * Math.cos(a), h - b + b * Math.sin(a)]; })]]; }
    return [G.rect(-w, -h, w, h)];
  }
  const inner = (p, o = outline(p)) => p.frameOn ? G.offset(hangs(p) ? body(p) : o, -p.frame, 'miter') : o;

  function build(p0) {
    const p = fit(p0);
    const M = new Kit.Model(p), T = p.T, n = p.layers, O = outline(p), I = inner(p, O), ring = p.frameOn ? G.diff(O, I) : [], r = p.thin / 2, small = Math.max(3, p.thin * p.thin * 1.5), ob = G.bbox(O);
    const raw = Array.from({ length: n }, () => []), down = Array.from({ length: n }, () => []), alone = Array(n).fill(false), items = parse(p.scene); const hang = hangs(p); let gone = 0, tiny = 0; M.stack = true; M.unit = Math.max(p.width, p.height); M.size = `${+p.width.toFixed(1)}x${+p.height.toFixed(1)}`;
    for (const o of items) { const s = place(o, p); if (!s.length) gone++; s.forEach((s, i) => { const k = Math.min(n, Math.min(n, o.l) + i) - 1, q = G.inter(s, O); raw[k].push(...q); if (o.u) down[k].push(...q); else alone[k] = true; }); }
    // dal davanti al fondo: si tolgono le parti più sottili del minimo, poi si aggiunge ciò che scende dagli strati sopra
    const lost = [], L = []; let above = [];
    for (let k = n - 1; k >= 0; k--) {
      let s = ring; if (raw[k].length) {
        const own = G.union(raw[k], ring), open = G.soften(own, r), near = G.offset(open, .05, 'round', .05);
        const off = G.diff(own, near).filter(q => G.area(q) > small * .9), cover = off.length && above.length ? G.diff(off, above) : off; lost.push(...cover.filter(q => G.area(q) > small * .9));
        s = G.union(open, ring).filter(q => { const a = G.area(q); if (a > 0 && a < Math.max(6, small)) { tiny++; return false; } return a > 0 || -a > small; });
      }
      const clean = s => s.map(q => G.simplify(q, .02)).filter(q => q.length > 2 && Math.abs(G.area(q)) > .5), own = alone[k] ? G.inter(s, G.union(down[k], ring)).filter(q => G.area(q) < 0 || G.area(q) > small) : null, over = above;
      above = L[k] = G.union(s, above).map(q => G.simplify(q, .02)).filter(q => q.length > 2 && Math.abs(G.area(q)) > .5);
      if (hang && above.length) above = L[k] = G.inter(above, O);   // il foro resta libero su ogni strato
      if (own) above = clean(G.union(own, over));   // agli strati sotto passa solo ciò che deve scendere
    }
    const back = p.back || !L[0].length || hang && !p.frameOn, tiers = [], shade = k => .46 + .54 * (k + 1) / n, frameOf = b => p.frameOn && G.bbox([b[0]]).every((v, i) => Math.abs(v - ob[i]) < .1);
    const stack = [...(back ? [{ s: O, k: -1 }] : []), ...L.map((s, k) => ({ s, k }))].filter(t => t.s.length); let loose = 0;
    const split = stack.map(t => t.k < 0 ? [t.s] : Fette.bodies(t.s).sort((a, b) => frameOf(b) - frameOf(a) || G.areaOf(b) - G.areaOf(a)));
    stack.forEach(({ k }, i) => {
      const up = stack[i + 1] ? G.offset(stack[i + 1].s, -.4) : [], free = stack[i + 1] ? split[i + 1].filter(b => !frameOf(b)) : [], guide = p.guide && free.length ? G.offset(free.flat(), -.4) : [], one = split[i].length === 1;
      tiers.push(split[i].map((shape, j) => {     // il numero sta dove lo strato davanti lo copre; se non c'è posto, sul rovescio
        const hide = up.length ? G.tidy(G.offset(G.inter(shape, up), -.3)) : [], room = hide.length && G.offset(hide, -2.1).length > 0, fr = frameOf(shape); if (k >= 0 && !fr) loose++;
        return M.part({ id: 'layer' + k + '_' + j, name: k < 0 ? 'Fondo del quadro' : fr ? (j || !one ? 'Strato {0}, cornice' : 'Strato {0}') : 'Strato {0}, pezzo {1}', args: [k + 1, p.frameOn ? j : j + 1], group: 'layer', frame: M.flat((i + .5) * T), shape, slim: true, tint: k < 0 ? .38 : shade(k), flip: !room, hide: room ? hide : null, marks: room ? guide.map(q => [...q, q[0]]) : [], ex: [0, i * .2, 0], k });
      }));
      if (i) for (const b of tiers[i]) for (const a of tiers[i - 1]) { const x = G.inter(a.shape, b.shape), area = x.length ? G.areaOf(x) : 0; if (area > .5) M.joints.push({ type: 'glue', a, b, area }); }
      M.step(k < 0 ? 'Fondo del quadro' : 'Strato {0}', k < 0 ? 'Appoggia il fondo su un piano, con le incisioni verso l\'alto.' : tiers[i].some(q => !frameOf(q.shape)) && p.frameOn ? 'Incolla la cornice allineando i bordi, poi i pezzi sciolti dentro i contorni incisi sullo strato sotto.' : p.frameOn ? 'Incolla lo strato allineando i bordi a quello sotto.' : 'Incolla ogni pezzo dentro il suo contorno inciso sullo strato sotto.', tiers[i].map(part => ({ part, dir: [0, -1, 0] })), [k + 1]);
    });
    if (gone) M.notes.push(['{0} elementi usano immagini che non sono più nella libreria', gone]); if (tiny) M.notes.push(['{0} frammenti troppo piccoli tralasciati', tiny]);
    if (hang) M.needs = [['Nastro per appendere', [], 1]];
    M.panel = { alone: alone.some(Boolean), lost, area: G.areaOf(lost), loose, depth: stack.length * T, layers: stack.length }; return M.finish();
  }

  /* ---- Composizioni pronte ---- */
  const put = (s, l, x, foot, h, o = {}) => ({ s, l, x, y: foot + h / 2, h, r: 0, f: 1, k: 1, ...o });
  // terreno largo quanto il quadro: h è l'altezza, ratio larghezza su altezza del quadro
  const wide = (s, l, h, ratio = 1, o = {}) => ({ ...put(s, l, 0, -.5, h), k: 1.03 * ratio / (h * Libreria.get(s).ratio), ...o });
  const SCENES = {
    forest: [190, 190, 5, () => [put('disc', 1, .13, .06, .3), wide('mountains', 1, .56), wide('hills', 2, .42), put('firs', 3, -.2, -.26, .36), put('firs', 3, .3, -.3, .28), wide('slope', 3, .3), put('firtall', 4, .36, -.42, .74), put('firtall', 4, -.37, -.44, .84), put('deer', 4, .02, -.37, .5), wide('grass', 4, .2), wide('grass', 5, .13, 1, { f: -1 })]],
    sea: [240, 180, 5, () => [put('sun', 1, -.2, .02, .4), put('cloud', 1, .07, .06, .14), put('gulls', 2, .1, .25, .21), wide('sea', 2, .36, 4 / 3), put('sail', 3, -.14, -.24, .5), wide('sea', 3, .28, 4 / 3, { f: -1 }), put('rocks', 4, .3, -.36, .22), put('lighthouse', 4, .3, -.2, .6), wide('waves', 4, .27, 4 / 3), wide('waves', 5, .17, 4 / 3, { x: .03, k: 1.1 * 4 / 3 / (.17 * Libreria.get('waves').ratio) })]],
    winter: [190, 190, 5, () => [put('moon', 1, .22, .18, .2), put('stars', 1, 0, .1, .32), wide('alps', 1, .5), put('church', 2, .2, -.2, .42), wide('hills', 2, .36), put('house', 3, -.16, -.26, .34), wide('slope', 3, .28), put('xmas', 4, .25, -.42, .56), put('fir', 4, -.37, -.42, .5), wide('valley', 4, .2), put('flake', 5, -.27, .14, .27), wide('fence', 5, .15)]],
    savanna: [260, 180, 5, () => [put('disc', 1, .16, -.12, .46), wide('hills', 2, .34, 13 / 9), put('pine', 2, -.3, -.26, .52), wide('valley', 3, .26, 13 / 9), put('giraffe', 3, .28, -.33, .68), put('elephant', 4, -.1, -.4, .5), wide('slope', 4, .17, 13 / 9), wide('grass', 5, .16, 13 / 9)]],
    spooky: [180, 240, 5, () => [put('disc', 1, .06, .1, .32), put('witch', 2, -.2, .3, .09), put('witch', 2, .24, .22, .07), put('castle', 2, .04, -.18, .5), wide('hills', 2, .42, .75), put('bareold', 3, -.33, -.3, .4), wide('slope', 3, .28, .75), put('bare', 4, .35, -.42, .5, { f: -1 }), wide('hills', 4, .17, .75, { f: -1 }), put('pumpkin', 5, -.2, -.45, .16), wide('grass', 5, .1, .75)]],
    meadow: [190, 190, 4, () => [put('sun', 1, .2, .12, .3), wide('hills', 1, .44), put('oak', 2, -.2, -.24, .56), wide('slope', 2, .3), put('fox', 3, .14, -.36, .28), wide('valley', 3, .2), put('tulip', 4, -.35, -.42, .26), put('tulip', 4, -.24, -.44, .22, { f: -1 }), put('mushroom', 4, .33, -.42, .19), put('butterfly', 4, .21, .12, .21, { r: -18 }), wide('grass', 4, .14)]]
  };
  // palline: larghezza e altezza del corpo, strati, elementi; le misure delle scene sono in frazioni del riquadro, anello compreso
  const flat = (s, l, h, foot = -.5, o = {}) => ({ ...put(s, l, 0, foot, h), k: 1.06 / (h * Libreria.get(s).ratio) * .86, ...o });
  const BALLS = {
    ballfirs: ['ball', 90, 0, 4, () => [put('moon', 1, .2, .06, .2), put('stars', 1, -.1, .02, .26), flat('snowhills', 2, .32), put('firs', 2, .04, -.24, .36), flat('slope', 3, .26), put('fir', 3, -.24, -.3, .5), put('firplain', 4, .24, -.36, .38), flat('snowhills', 4, .17)]],
    balldeer: ['ball', 90, 0, 4, () => [put('disc', 1, .1, -.04, .38), flat('mountains', 2, .4), put('firthin', 2, -.3, -.2, .44), put('reindeer', 3, .02, -.3, .5), flat('snowhills', 3, .24), put('firplain', 4, .31, -.34, .32), flat('snowhills', 4, .14, -.5, { f: -1 })]],
    ballvillage: ['ball', 100, 0, 4, () => [put('disc', 1, -.17, .06, .17), flat('alps', 1, .44), put('church', 2, .03, -.24, .46), flat('hills', 2, .34), put('barn', 3, -.18, -.32, .24), flat('snowhills', 3, .24), put('snowman', 4, .16, -.34, .36), flat('snowhills', 4, .18, -.5, { f: -1 })]],
    ballnativity: ['ball', 100, 0, 4, () => [put('bethlehem', 1, 0, -.04, .4), flat('dunes', 1, .36), put('stable', 2, 0, -.3, .5), flat('snowhills', 2, .24), put('holyfamily', 3, 0, -.29, .26), flat('valley', 3, .22), put('palm', 4, -.31, -.36, .42), put('sheep', 4, .2, -.36, .14), flat('snowhills', 4, .16)]],
    balldrop: ['drop', 80, 130, 3, () => [put('bethlehem', 1, 0, .04, .28), put('angel', 2, 0, -.19, .36), flat('hills', 2, .3), flat('snowhills', 3, .34)]],
    ballsnow: ['star', 110, 120, 3, () => [put('flakefern', 1, 0, -.34, .56), put('flakesimple', 2, 0, -.23, .34), put('star5', 3, 0, -.12, .12)]],
    ballbell: ['bell', 90, 110, 3, () => [put('stars', 1, 0, 0, .24), flat('snowhills', 1, .4), put('church', 2, .02, -.22, .4), flat('hills', 2, .32), put('firplain', 3, -.17, -.3, .3), put('firplain', 3, .2, -.3, .22), flat('snowhills', 3, .26)]],
    balltree: ['tree', 90, 125, 3, () => [put('star5', 3, 0, .13, .1), put('flakesimple', 1, 0, -.12, .23), put('teddy', 2, -.13, -.35, .2), flat('snowhills', 2, .2), put('gift', 3, .13, -.36, .15), flat('snowhills', 3, .13)]],
    ballheart: ['heart', 100, 108, 3, () => [put('house', 2, .02, -.18, .32), flat('snowhills', 2, .4), put('firplain', 3, -.17, -.2, .28), put('teddy', 3, .16, -.2, .18), flat('snowhills', 3, .32)]]
  };
  const NAMES = { forest: 'Cervo nel bosco', meadow: 'Volpe nel prato', winter: 'Paese d\'inverno', sea: 'Faro sul mare', savanna: 'Savana', spooky: 'Castello nella notte', ballfirs: 'Pallina: abeti sotto la luna', balldeer: 'Pallina: renna', ballvillage: 'Pallina: paese innevato', ballnativity: 'Pallina: presepe', balldrop: 'Goccia: angelo', ballsnow: 'Stella: fiocchi di neve', ballbell: 'Campana: chiesetta', balltree: 'Alberello: regalo', ballheart: 'Cuore: casetta', empty: 'Quadro vuoto' }, ready = {};
  for (const k in SCENES) { const [width, height, layers, f] = SCENES[k]; ready[k] = { width, height, layers, shape: k === 'spooky' ? 'arch' : 'rect', scene: text(f()) }; } const plain = { frame: 8, frameOn: true, thin: 1.5 }; for (const k in ready) Object.assign(ready[k], plain);
  for (const k in BALLS) { const [shape, width, h, layers, f] = BALLS[k], q = { width, height: h, layers, shape, hole: 4, frame: 4, frameOn: true, back: true, thin: 1 }; ready[k] = { ...q, height: +(fit(q).height).toFixed(1), scene: text(f()) }; } ready.empty = { scene: '[]' };

  Modelli.add({
    id: 'quadro', page: 'layer', comp: true, label: 'Composizione', icon: '<path d="M4 5h22v20H4zM8 21l5-7 4 5 3-3 4 5z"/><circle cx="20" cy="10" r="2"/>', name: 'Quadro a strati', file: 'quadro', plate: '', view: [.32, 1.02], build, empty: () => false,
    def: { width: 190, height: 190, shape: 'rect', radius: 15, hole: 4, layers: 5, back: true, frameOn: true, frame: 8, thin: 1.5, guide: true, scene: ready.forest.scene, base: 'no' },
    fields: [
      { t: 'Composizione', f: [{ k: 'ready', l: 'Composizioni pronte', menu: 1, preset: ready, names: NAMES, hint: 'Sostituisce elementi e misure del quadro. Annulla riporta gli elementi di prima.' }] },
      { t: 'Quadro', f: [{ k: 'shape', l: 'Forma', seg: [['rect', 'Dritto'], ['round', 'Smussato'], ['oval', 'Ovale'], ['arch', 'Ad arco'], [null, 'Palline di Natale'], ['ball', 'Tonda'], ['olive', 'Allungata'], ['drop', 'Goccia'], ['onion', 'Cipolla'], ['spire', 'Puntale'], ['bell', 'Campana'], ['star', 'Stella'], ['heart', 'Cuore'], ['tree', 'Alberello']] }, { k: 'width', l: 'Larghezza', u: 'mm', a: 50, b: 1200, sb: 500 }, { k: 'height', l: 'Altezza', u: 'mm', a: 50, b: 1200, sb: 500, hint: 'Nelle palline comprende l\'anello.', when: p => p.shape !== 'ball' }, { k: 'radius', l: 'Raggio degli angoli', u: 'mm', a: 2, b: 200, sb: 60, when: p => p.shape === 'round' }, { k: 'hole', l: 'Foro per il nastro', u: 'mm', a: 2, b: 12, s: .5, when: hangs }] },
      { t: 'Strati', f: [{ k: 'layers', l: 'Numero di strati', a: 1, b: 10 }, { k: 'back', l: 'Fondo pieno', sw: 1, hint: 'Il fondo si aggiunge agli strati. Più strati danno più profondità, ma anche più taglio.' }, { k: 'thin', l: 'Parte più sottile', u: 'mm', a: .5, b: 6, s: .1, hint: 'I dettagli più stretti si romperebbero: vengono tolti e segnati in rosso nella composizione.' }] },
      { t: 'Cornice', sw: 'frameOn', f: [{ k: 'frame', l: 'Larghezza della cornice', u: 'mm', a: 3, b: 60, s: .5, sb: 30, min: 3, en: 'frameOn' }] },
      { t: 'Incollaggio', f: [{ k: 'guide', l: 'Contorno guida inciso', sw: 1, hint: 'Sullo strato sotto è inciso dove va ogni pezzo sciolto. La linea resta coperta dopo l\'incollaggio.' }] }]
  });
  return { parse, text, map, deep, level, place, outline, inner, fit, FAR };
})();
