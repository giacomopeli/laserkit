// Utilitaria squadrata a pannelli: scocca cava di lastre unite a dita, finestrini aperti, ruote fuori dalle fiancate.
// Il profilo laterale è un poligono: ogni lato è un pannello largo quanto l'auto, chiuso ai due fianchi.
// Proporzioni dal disegno in tre viste: 3408 mm di lunghezza, passo 2159, tetto a 1360 dal suolo, ruote da 13 pollici.
// Coda come il modello a sezioni: portellone dritto, poi lunotto inclinato come il parabrezza.
Modelli.add((() => {
  const G = Geo, K = Scatole, V = Kit.v3, { mix, clamp } = G, UP = [0, 1, 0], loop = r => [...r, r[0]];

  function build(p, withBase) {
    const M = new Kit.Model(p), { T, wall } = p, L = p.length, H = p.height, nd = p.discs;
    const rw = Math.min(p.wheel / 2, H * .3, L * .11), W = p.width - 2 * (nd * T + .6), Z = W / 2;   // Z: faccia esterna delle fiancate
    if (rw < p.wheel / 2 - .01) M.notes.push(['Ruote ridotte a {0} mm per stare sotto i parafanghi', Math.round(2 * rw)]);
    const wb = clamp(p.wheelbase, L * .45, L - 2.3 * rw - 2 * T); if (Math.abs(wb - p.wheelbase) > .5) M.notes.push(['Passo portato a {0} mm: le ruote devono stare nella carrozzeria', Math.round(wb)]);
    const axles = [-wb / 2 + L * .003, wb / 2 + L * .003];
    // assi: barre di traverso sopra il fondo; il fondo scende fin dove lo permettono
    let th = Math.max(2 * T, rw * .34), ys = Math.min(.12 * H, rw - th / 2 - T / 2 - 1.2);
    if (ys < rw * .25) { ys = rw * .25; th = Math.max(1.5 * T, 2 * (rw - ys - T / 2 - 1.2)); }

    /* ---- Profilo: linea media dei pannelli, in senso antiorario dal fondo in coda ---- */
    const xb = -.5 * L + T / 2, yb = .688 * H, belt = .664 * H, xw = .195 * L, yw = .676 * H;
    const prof = [[xb, ys], [.5 * L - T / 2, ys], [.5 * L - T / 2, .585 * H], [xw, yw], [.06 * L, H - T / 2], [xb + .133 * L, H - T / 2], [xb, yb]];
    const names = [['floor', 'Fondo'], ['front', 'Fronte'], ['bonnet', 'Cofano'], ['screen', 'Parabrezza'], ['roof', 'Tetto'], ['hatch', 'Lunotto'], ['rear', 'Portellone']], n = prof.length;
    const turn = i => { const a = G.unit(G.sub(prof[i], prof[(i + n - 1) % n])), b = G.unit(G.sub(prof[(i + 1) % n], prof[i])); return Math.atan2(a[0] * b[1] - a[1] * b[0], G.dot(a, b)); };
    // spigolo sporgente: lastre a quartabuono; rientrante (base del parabrezza): le lastre si incrociano e proseguono nascoste all'interno
    const ext = t => t > 0 ? K.tip(T, Math.abs(Math.cos(t)), Math.sin(t)) : T * (1 + Math.abs(Math.cos(t))) / (2 * Math.abs(Math.sin(t))) + .4;
    const fw = Math.max(2 * wall, 1.6 * T, .045 * H);   // larghezza delle cornici dei vetri

    /* ---- Pannelli ---- */
    const panels = prof.map((a, i) => {
      const b = prof[(i + 1) % n], d = G.unit(G.sub(b, a)), c = G.lerp(a, b, .5), len = G.dist(a, b), t0 = turn(i), t1 = turn((i + 1) % n);
      const e0 = ext(t0), e1 = ext(t1), u = [d[0], d[1], 0], v = [0, 0, 1];
      let s = [G.rect(-len / 2 - e0, -Z, len / 2 + e1, Z)];
      const [id, name] = names[i], q = M.part({ id, name, group: 'body', frame: { o: [c[0], c[1], 0], u, v, n: V.cross(u, v) }, shape: s, ex: [d[1] * .35, -d[0] * .35, 0] });
      q.len = len; q.e = [e0, e1]; q.w = Math.max(...[t0, t1].map(t => T * (1 + Math.abs(Math.cos(t))) / Math.abs(Math.sin(t)))); q.d = d; q.a = a;
      return q;
    });
    const P = Object.fromEntries(panels.map(q => [q.id, q])), on = (q, x, y, z) => Kit.to2(q.frame, [x, y, z]);
    const hole = (q, u0, u1, r) => G.roundRect(u0, -Z + T + fw, u1, Z - T - fw, r);
    // vetri: parabrezza e lunotto interi
    for (const q of [P.screen, P.hatch]) { const m = Math.max(T * .5, q.w) + fw; q.shape = G.diff(q.shape, [hole(q, -q.len / 2 + m, q.len / 2 - m, fw * .5)]); }

    /* ---- Fiancate: profilo ingrossato fino alla faccia esterna dei pannelli, finestrini ---- */
    const outer = G.tidy(G.offset([prof], T / 2, 'miter'));
    // finestrino della porta e finestrino posteriore fisso, più alto, con il bordo dietro più ripido del lunotto
    const pill = [-.117 * L, -.147 * L], yr = y => (-.364 + (y / H - .69) / 5.9) * L;
    const glass = G.inter(G.offset([prof], -(T / 2 + fw), 'miter'), [G.rect(pill[0], belt + fw * .4, L, 2 * H), [[yr(.5 * H), .69 * H + fw * .4], [pill[1], .69 * H + fw * .4], [pill[1], 2 * H], [yr(2 * H), 2 * H]]]);
    const winS = glass.filter(r => G.area(r) > 20).map(r => G.soften([r], Math.min(fw * .5, 3))[0]).filter(Boolean);
    const sides = [-1, 1].map(sd => {
      const mk = [];
      if (p.details) {
        const r = (a, b, c, d, k = .008) => mk.push(loop(G.roundRect(a * L, b * H, c * L, d * H, k * H))), lo = ys + .03 * H;
        mk.push([[.177 * L, belt + fw * .3], [.177 * L, lo], [-.124 * L, lo], [-.13 * L, belt + fw * .3]]);   // porta
        mk.push([[-.5 * L, .612 * H], [.5 * L, .612 * H]]);                                               // spigolo della fiancata
        for (const f of [.413, .436]) mk.push([[-.5 * L, f * H], [.5 * L, f * H]]);                         // fascia protettiva, alla quota dei paraurti
        for (const k of [-1, 1]) mk.push([[k * .455 * L, ys], [k * .455 * L, .425 * H]]);                    // fine dei paraurti sul fianco
        for (const a of axles) mk.push(G.arc([a, rw], rw * 1.22, 0, Math.PI));                              // passaruota
        r(-.13, .565, -.112, .594, .006);                                                                   // maniglia
        r(.19, .366, .206, .394);                                                                           // freccia laterale
        r(-.5, .44, -.48, .612, .004); mk.push([[-.5 * L, .55 * H], [-.48 * L, .55 * H]]);                 // fanale che gira sul fianco
        if (sd < 0) mk.push(loop(G.circle([axles[0] + 1.22 * rw + .05 * L, .52 * H], .022 * H)));          // tappo del serbatoio
      }
      return M.part({ id: sd > 0 ? 'left' : 'right', name: sd > 0 ? 'Fiancata sinistra' : 'Fiancata destra', group: 'side', frame: M.side(sd * (Z - T / 2)), flip: sd < 0, shape: G.diff(outer, winS), marks: mk, ex: [0, 0, sd * .45] });
    });

    /* ---- Incastri a dita: pannello con pannello lungo la larghezza, pannello con le due fiancate ---- */
    panels.forEach((q, i) => K.share(M, q, panels[(i + 1) % n], [0, 0, 1], K.fingers(-Z, Z, p), { miter: turn((i + 1) % n) > 0 ? 1 : 0 }));
    for (const q of panels) {
      const u = q.frame.u, m = V.dot(q.frame.o, u), f = { ...p, finger: Math.max(p.finger, 1.5 * q.w) };
      for (const s of sides) K.share(M, q, s, u, K.fingers(m - q.len / 2 - q.e[0], m + q.len / 2 + q.e[1], f), { ext: 1.5 * q.w });
    }

    /* ---- Incisioni del muso, del cofano e della coda ---- */
    if (p.details) {
      // punto sul piano di un pannello, dato x (o y per i pannelli verticali), l'altezza o la lunghezza si ricava dalla sua retta
      const at = (q, x, y, z) => { const k = Math.abs(q.d[0]) > .3 ? (x - q.a[0]) / q.d[0] : (y - q.a[1]) / q.d[1]; return Kit.to2(q.frame, [q.a[0] + q.d[0] * k, q.a[1] + q.d[1] * k, z]); };
      const w = Z - T, face = q => (a, b, c, d, k = .008) => q.marks.push(loop(G.roundRect(Math.min(a, c) * w, Math.min(b, d) * H, Math.max(a, c) * w, Math.max(b, d) * H, k * H).map(v => at(q, 0, v[1], v[0]))));
      const line = q => (a, b, c, d) => q.marks.push([at(q, 0, b * H, a * w), at(q, 0, d * H, c * w)]);
      const fr = P.front, r = face(fr), l = line(fr);
      r(-.97, ys / H + .02, .97, .425, .02); r(-.42, .23, .42, .33, .004);                                 // paraurti e targa
      for (const k of [1, -1]) { r(k * .66, .3, k * .8, .33, .004); r(k * .52, .43, k * .81, .54, .006); r(k * .84, .44, k * .95, .53, .006); }   // fendinebbia, fari quadrati, frecce
      r(-.49, .43, .49, .53, .004); for (const y of [.455, .48, .505]) for (const k of [1, -1]) l(k * .09, y, k * .47, y);   // mascherina a listelli
      for (let i = 0; i < 5; i++) { const x = -.08 + i * .04; l(x, .445, x + .03, .515); }                // marchio a cinque barre
      const bo = P.bonnet, vx = [.26 * L, .31 * L], vz = [-.04 * w, .3 * w];                              // presa d'aria sul cofano, spostata da un lato
      bo.marks.push(loop([[vx[0], vz[0]], [vx[1], vz[0]], [vx[1], vz[1]], [vx[0], vz[1]]].map(v => at(bo, v[0], 0, v[1]))));
      for (let i = 1; i < 7; i++) { const x = mix(vx[0], vx[1], i / 7); bo.marks.push([at(bo, x, 0, vz[0] + .03 * w), at(bo, x, 0, vz[1] - .03 * w)]); }
      const re = P.rear, rr = face(re), rl = line(re);
      rr(-.97, ys / H + .02, .97, .425, .02); rr(-.38, .25, .38, .38, .004);                               // paraurti e targa
      for (const k of [1, -1]) { rr(k * .75, .435, k * .93, .62, .006); rl(k * .75, .55, k * .93, .55); rl(k * .73, .435, k * .73, .67); }   // fanali e bordi del portellone
      rl(-.6, .54, -.42, .54); rl(.42, .54, .6, .54); re.marks.push(loop(G.circle([0, .49 * H], .012 * H).map(v => at(re, 0, v[1], v[0]))));   // scritte e serratura
    }

    /* ---- Assi e ruote ---- */
    const zw = Z + .6 + T / 2, axs = axles.map((ax, a) => M.part({ id: 'axle' + a, name: a ? 'Asse anteriore' : 'Asse posteriore', group: 'axle', frame: M.across([ax, 0], [0, 1]), shape: [G.rect(-(zw + (nd - 1) * T + T / 2), rw - th / 2, zw + (nd - 1) * T + T / 2, rw + th / 2)], ex: [0, -.3, 0] }));
    axs.forEach(q => sides.forEach((s, i) => M.tab(q, s, UP, rw, th, { side: i ? 1 : -1, trim: false, root: 0 })));
    const N = Math.max(12, Math.round(2 * Math.PI * rw / Math.max(3.2, 1.6 * T, wall * 2.2))), dep = Math.max(.7, Math.min(rw * .07, 2)), wheels = [], wn = ['posteriore destra', 'posteriore sinistra', 'anteriore destra', 'anteriore sinistra'];
    const disc = ax => { const s = [G.circle([ax, rw], rw)], cut = []; for (let i = 0; i < N; i++) { const a = 2 * Math.PI * i / N; cut.push(G.bar([ax + Math.cos(a) * rw, rw + Math.sin(a) * rw], [-Math.cos(a), -Math.sin(a)], -1, dep, Math.PI * rw / N * .9)); } return G.diff(s, G.merge(cut)); };
    axles.forEach((ax, a) => [-1, 1].forEach((sd, b) => {
      for (let k = 0; k < nd; k++) {
        const o = k === nd - 1, mk = o && p.details ? [G.circle([ax, rw], rw * .72), G.circle([ax, rw], Math.hypot(th / 2, T / 2) + wall + .6)].map(loop) : [];
        const q = M.part({ id: 'wheel' + a + b + k, name: nd > 1 ? 'Ruota {0}, disco {1}' : 'Ruota {0}', args: [{ t: wn[a * 2 + b] }, k + 1], group: 'wheel', frame: M.side(sd * (zw + k * T)), flip: sd < 0, shape: disc(ax), marks: mk, ex: [0, -.06, sd * (.55 + .07 * k)], ax, sd });
        M.tab(axs[a], q, UP, rw, th, { side: sd, root: T * 2, trim: !k }); wheels.push(q);
      }
    }));
    let base = null;
    if (withBase) base = Modelli.stand(M, { text: this.plate, box: [-.53 * L, -zw - nd * T - .035 * L, .53 * L, zw + nd * T + .035 * L], feet: wheels.filter(w => Math.abs(Math.abs(w.frame.o[2]) - zw) < .1).map(w => ({ part: w, x: w.ax, h: Math.min(2.4 * T, rw * .7), root: T })) });

    /* ---- Montaggio ---- */
    M.step('Fiancata destra', 'Appoggia la fiancata destra sul tavolo, con l\'incisione verso il basso.', [{ part: sides[0], dir: [0, 0, 1] }]);
    M.step('Scocca', 'Infila i pannelli nella fiancata, dal fondo al tetto: ogni pannello si incastra anche con il precedente. Lascia gli spigoli un po\' aperti e stringili tutti insieme alla fine.', panels.map(part => ({ part, dir: [0, 0, -1], free: true })));
    M.step('Fiancata sinistra', 'Chiudi con la fiancata sinistra, premendo un tratto alla volta. Qualche goccia di colla negli spigoli rende la scocca rigida.', [{ part: sides[1], dir: [0, 0, -1] }]);
    M.step('Assi', 'Fai passare i due assi nei fori quadrati, da una fiancata all\'altra.', axs.map(part => ({ part, dir: [0, 0, -1] })));
    M.step('Ruote', nd > 1 ? 'Infila i dischi delle ruote sulle punte degli assi: prima quelli interni, poi quelli con il cerchio inciso.' : 'Infila le ruote sulle punte degli assi.', wheels.map(part => ({ part, dir: [0, 0, -part.sd] })));
    if (base) M.step('Base', 'Appoggia l\'auto sulla base, infilando le linguette delle ruote nelle fessure.', [{ part: base, dir: UP }]);
    M.unit = L; return M.finish();
  }

  return {
    id: 'pannelli', name: 'Utilitaria a pannelli', file: 'utilitaria_pannelli', plate: 'CITY CAR 1980', build, view: [.7, .28],
    icon: '<path d="M2 21V10l12-.5 4-3.500h9V21h-2M17 21h-6M4 21H2M14 9.500V21M18 6.500v14M2 15h25"/><circle cx="7.500" cy="21" r="3.200"/><circle cx="21.500" cy="21" r="3.200"/>',
    def: { ...Scatole.FINGER, finger: 8, length: 240, width: 112, height: 96, wheelbase: 153, wheel: 40, discs: 2, text: '' },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'length', l: 'Lunghezza', u: 'mm', a: 160, b: 600, sb: 500 }, { k: 'width', l: 'Larghezza', u: 'mm', a: 80, b: p => Math.round(p.length * .62), min: p => Math.max(80, Math.round(p.length * .36)) }, { k: 'height', l: 'Altezza', u: 'mm', a: 64, b: p => Math.round(p.length * .52), min: p => Math.max(64, Math.round(p.length * .34)) }, { k: 'wheelbase', l: 'Passo', u: 'mm', a: 80, b: p => Math.round(p.length * .72), min: p => Math.round(p.length * .5) }] },
      { t: 'Ruote', f: [{ k: 'wheel', l: 'Diametro', u: 'mm', a: 24, b: p => Math.round(p.height * .55), min: p => Math.max(24, Math.round(p.height * .3)) }, { k: 'discs', l: 'Dischi per ruota', a: 1, b: 3 }] },
      { t: 'Incastri', f: [{ k: 'finger', l: 'Larghezza delle dita', u: 'mm', a: 4, b: 30 }] }]
  };
})());
