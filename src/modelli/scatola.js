// Scatola rettangolare: divisori, coperchi di ogni tipo, piedini, aperture, trafori.
Modelli.add((() => {
  const G = Geo, K = Scatole, DN = [0, -1, 0], UP = [0, 1, 0], R2 = Math.SQRT2;
  const LIDS = [['none', 'Nessuno'], ['closed', 'Chiuso a incastro'], ['inset', 'A filo su listelli'], ['rest', 'Appoggiato con bordo'], ['slip', 'A calzare'], ['slide', 'Scorrevole'], ['pin', 'Ribaltabile su perni'], ['doors', 'Due ante su perni'], ['book', 'A libro, su perni di lato'], ['hinge', 'Con cerniere a occhiello'], ['chest', 'Bombato con cerniere'], ['dome', 'Bombato appoggiato']];
  const SHELL = { bottom: 'Coperchio', front: 'Coperchio, retro', back: 'Coperchio, fronte', left: 'Coperchio, lato sinistro', right: 'Coperchio, lato destro' };
  const tall = p => ['slip', 'hinge', 'chest', 'dome'].includes(p.lid), pulls = p => ['rest', 'slip', 'slide', 'pin', 'doors', 'book', 'inset', 'hinge'].includes(p.lid), leafy = k => k === 'doors' || k === 'book';
  // interni che restano raggiungibili solo se il coperchio si toglie o si ribalta
  const wide = p => ['none', 'rest', 'slip', 'dome', 'chest', 'pin'].includes(p.lid) && !p.slope, inside3 = p => p.inner === 'tray' && wide(p) ? 'tray' : p.inner === 'pockets' && wide(p) ? 'pockets' : p.inner === 'cradle' ? 'cradle' : 'none';

  function build(p0) {
    const inn = inside3(p0), p = inn === 'cradle' ? { ...p0, cols: p0.cradles + 1, rows: 1, per: '', colW: '', divFix: 'fixed', divBase: true } : p0;
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), pl = p.play, kind = p.lid, rail = Math.max(5, p.wall * 2), hole = (R2 * T + .3) / 2;
    /* ---- Misure ---- */
    const high = T / 2 + hole + Math.max(2.5, p.wall), above = { none: 0, closed: T, rest: 2 * T, slip: T, slide: 2 * rail + T + pl, pin: high, doors: high, book: high, inset: T, hinge: T, chest: 0, dome: 0 }[kind];
    const nr = K.perCol(p.cols, p.rows, p.per), mr = Math.max(...nr); let W = p.width, H = p.height, Z = p.depth;
    if (p.measure === 'out') { W -= 2 * T; Z -= 2 * T; H -= T + above; } else if (p.measure === 'cell') { W = p.cols * W + (p.cols - 1) * T; Z = mr * Z + (mr - 1) * T; }
    const least = [Math.max(16, p.cols * (6 + T)), Math.max(16, mr * (6 + T)), kind === 'hinge' ? 4 * T + 12 : kind === 'chest' ? 16 : 8];
    if (W < least[0] || Z < least[1] || H < least[2]) { W = Math.max(W, least[0]); Z = Math.max(Z, least[1]); H = Math.max(H, least[2]); M.notes.push(['Misure troppo piccole per lo spessore: ingrandite']); }
    const x0 = -W / 2 - T, x1 = -x0, z0 = -Z / 2 - T, z1 = -z0, yt = T + H, slope = kind === 'none' ? Math.tan(G.rad(p.slope)) : 0;
    const lh = G.clamp(p.lidH, kind === 'slip' ? T + 6 : 2 * T + 6, kind === 'hinge' ? Math.max(2 * T + 6, H * .6) : kind === 'slip' ? yt + T : 1e9), seam = kind === 'hinge' ? yt + T - lh : yt;
    const top = z => yt + (z1 - z) * slope, yl = yt + T / 2, feet = p.feet ? p.feetH : 0;
    const tops = { front: yt, back: yt, left: yt, right: yt }, S = { x0, x1, z0, z1, y0: 0, yb: -feet, tops };
    if (kind === 'closed') S.lid = yt;
    if (kind === 'closed' || kind === 'rest' || kind === 'inset') for (const k in tops) tops[k] = yt + T;
    if (kind === 'slide') { tops.back = tops.left = tops.right = yt + above; tops.front = yt + rail; }
    if (kind === 'pin') { tops.left = tops.right = yt + above; tops.back = yt + T; }
    if (leafy(kind)) { tops.front = tops.back = yt + above; tops.left = tops.right = yt + T; }
    if (kind === 'hinge') for (const k in tops) tops[k] = seam;
    if (slope) { S.profile = [[z0, -feet], [z1, -feet], [z1, yt], [z0, top(z0)]]; tops.back = top(z0 + T); tops.left = tops.right = top(z0); S.cornerF = yt; S.cornerB = top(z0 + T); }
    const B = D.shell(S), { front, back, left, right, bottom } = B, low = Math.min(tops.front, seam);
    if (feet) for (const q of [front, back, left, right]) { const a = q.ax === 'z' ? [x0, x1] : [z0, z1], w = Math.min((a[1] - a[0]) * .22, Math.max(3 * T, 18)), s = feet * .6; q.trims.push(D.poly(q, [[a[0] + w, -feet - 1], [a[1] - w, -feet - 1], [a[1] - w, -feet], [a[1] - w - s, -.01], [a[0] + w + s, -.01], [a[0] + w, -feet]])); }

    /* ---- Divisori ---- */
    const cw = K.cells(M, p.cols, p.colW, W), rd = nr.map(n => K.cells(M, n, n === mr ? p.rowD : '', Z)), many = p.cols > 1 || mr > 1, loose = p.divFix === 'loose' && ['none', 'rest', 'slip', 'dome'].includes(kind) && (inn === 'none' || inn === 'cradle');
    if (p.divFix === 'loose' && !loose && many) M.notes.push([inn === 'none' ? 'Con questo coperchio i divisori sono fissi' : 'Con vassoietto o lastra forata i divisori sono fissi']);
    const ledgeY = leafy(kind) || kind === 'inset' ? 6 : 0; if (p.inner !== 'none' && inn === 'none') M.notes.push(['Con questo coperchio l\'interno scelto non si può usare']);
    // vassoietto o lastra forata: stanno in alto, su due listelli incollati ai fianchi; i divisori si fermano sotto
    const LH = 8, shelfH = inn === 'tray' ? G.clamp(p.trayH, 2 * T + 4, H * .6) : 0, floorIn = inn === 'tray' ? yt - shelfH - .5 : inn === 'pockets' ? T + G.clamp(H * p.plateY / 100, LH, H - T) : 0, inUse = inn === 'tray' || inn === 'pockets';
    const ceil = inUse ? floorIn - LH : Math.min(yt, seam) - ledgeY, part = loose || slope ? 1 : p.divH / 100, cradleH = inn === 'cradle' && Math.min(H - 2, Math.max(p.bottle * .35, 4 * T)), dtop = z => cradleH ? T + cradleH : slope ? top(z) : T + (ceil - T) * part;
    const div = many ? D.dividers(S, B, cw, rd, { top: dtop, fixed: !loose, base: !loose && p.divBase, wall: { front: tops.front, back: tops.back, left: slope ? undefined : tops.left, right: slope ? undefined : tops.right } }) : [], xs = div.filter(q => q.id.startsWith('col')).map(q => q.at);
    if (inn === 'cradle') {                                             // traverse con incavi tondi: reggono le bottiglie coricate
      const r = p.bottle / 2 + .5, n = Math.max(1, Math.min(p.bottles, Math.floor((Z - 6) / (2 * r + 4)))), low = T + Math.max(3, 1.2 * T), c = Math.max(low + r, T + cradleH - r * .35); if (n < p.bottles || 2 * r + 6 > Z) M.notes.push(['Posto per {0} bottiglie affiancate', n]);
      for (const q of div) { q.name = 'Culla {0}'; for (let i = 0; i < n; i++) q.cuts.push(D.disc(q, Z * ((i + .5) / n - .5), c, Math.min(r, Z / 2 - 2))); }
    }

    /* ---- Coperchi ---- */
    const add = o => D.plate({ group: 'lid', ...o }), lid = [], size = [x1 - x0, yt + above + feet, z1 - z0], turn = (q, c, d, a) => { q.open = { p: c, d, a }; }, lift = (q, m) => { if (q) q.open = { m }; };
    let cover = null, zone = null, inner = null, rod = null, grip = null, upper = null, held = null; const eyes = [], leaves = [], glued = [];
    const busy = (c, w, a, r) => ({ c, w, lo: a - r, hi: a + r });   // ingombro di una presa o di un incavo: centro e mezza larghezza in x, da-a nell'altra direzione
    // presa sul coperchio: foro, pomello o maniglia con due linguette
    function pull(q, x, z, y) {
      if (p.pull === 'hole') { const r = Math.min(10, W * .2, Z * .2); q.cuts.push(D.disc(q, x, z, r)); held = busy(x, r, z, r); }
      else if (p.pull === 'knob') { q.cuts.push(D.disc(q, x, z, p.knob / 2)); held = busy(x, p.knob / 2, z, p.knob / 2); }
      else if (p.pull === 'handle' && y) {
        const w = G.clamp(W * .4, 30, 100), h = 26, e = Math.max(8, 2.5 * T), r = 10, a = x - w / 2, b = x + w / 2, H2 = Math.PI / 2;
        const g = add({ id: 'grip', name: 'Maniglia', ax: 'z', at: z, inn: -1, pts: [[a, y - T], [b, y - T], ...G.arc([b - r, y + h - r], r, 0, H2), ...G.arc([a + r, y + h - r], r, H2, 2 * H2)], ex: [0, .62, 0] });
        g.cuts.push(D.round(g, a + e, b - e, y + Math.max(3, T), y + h - 8, 5)); D.join(g, q, 'x', K.fill(a, b, [[a, a + e], [b - e, b]]), { ext: .01 }); held = busy(x, w / 2, z, T / 2 + M.c); return g;
      }
      return null;
    }
    if (kind === 'closed') { cover = B.top; zone = [x0, z0, x1, z1]; }
    if (kind === 'rest') {
      cover = add({ id: 'lid', name: 'Coperchio', ax: 'y', at: yt + 1.5 * T, inn: -1, a: [x0, x1], b: [z0, z1], ex: [0, .42, 0] }); inner = add({ id: 'lidIn', name: 'Bordo del coperchio', ax: 'y', at: yt + T / 2, inn: -1, a: [x0 + T + pl, x1 - T - pl], b: [z0 + T + pl, z1 - T - pl], ex: [0, .26, 0] });
      K.glue(M, cover, inner); K.glue(M, inner, back, 'rest'); grip = pull(cover, 0, 0, yt + 2 * T); if (grip) size[1] += 26; zone = [x0 + T, z0 + T, x1 - T, z1 - T]; for (const q of [cover, inner, grip]) lift(q, [0, .45, 0]);
    }
    if (kind === 'inset') {                                             // lastra fra le pareti, a filo in alto
      const g = Math.max(.2, pl); cover = add({ id: 'lid', name: 'Coperchio', ax: 'y', at: yl, inn: -1, a: [x0 + T + g, x1 - T - g], b: [z0 + T + g, z1 - T - g], ex: [0, .42, 0] }); grip = pull(cover, 0, 0, yt + T); if (grip) size[1] += 26; zone = [x0 + T + 6, z0 + T, x1 - T - 6, z1 - T]; for (const q of [cover, grip]) lift(q, [0, .45, 0]);
      for (const [s, e, nm] of [[left, 1, 'Appoggio sinistro'], [right, -1, 'Appoggio destro']]) { const q = add({ id: e > 0 ? 'ledgeL' : 'ledgeR', name: nm, ax: 'x', at: s.at + e * T, inn: e, a: [z0 + T, z1 - T], b: [yt - 6, yt], ex: [-.14 * e, 0, 0] }); K.glue(M, s, q); glued.push([q, s, e]); } K.glue(M, glued[0][0], cover, 'rest');
    }
    if (kind === 'slip' || kind === 'hinge') {                        // una scatola capovolta, senza fondo
      const c = kind === 'slip' ? pl + T : 0, h = lh, C = K.desk(M, K.upside([0, yt + T, 0]), 'lid_'); upper = C.shell({ x0: x0 - c, x1: x1 + c, z0: z0 - c, z1: z1 + c, y0: 0, tops: { front: h, back: h, left: h, right: h }, group: 'lid', names: SHELL });
      cover = upper.bottom; zone = [x0, z0, x1, z1]; grip = pull(cover, 0, 0, yt + T); if (grip) size[1] += 26; lid.push(...Object.values(upper)); upper.rear = upper.front;
      upper.order = [[upper.bottom, UP], [upper.front, [0, 0, 1]], [upper.back, [0, 0, -1]], [upper.left, [1, 0, 0]], [upper.right, [-1, 0, 0]]];
      if (kind === 'slip') { K.glue(M, cover, back, 'rest'); size[0] += 2 * c; size[2] += 2 * c; for (const q of [...lid, grip]) if (q) { q.ex = [0, .5, 0]; lift(q, [0, .6, 0]); } }
    }
    if (kind === 'slide') {
      const y1 = yt + rail, y2 = y1 + T + pl;
      for (const [s, e, n] of [[left, 1, 'L'], [right, -1, 'R']]) for (const [a, b, id, nm] of [[yt, y1, 'lo', 'Binario inferiore {0}'], [y2, y2 + rail, 'up', 'Binario superiore {0}']]) {
        const q = add({ id: 'rail' + id + n, name: nm, args: [{ t: e > 0 ? 'sinistro' : 'destro' }], ax: 'x', at: s.at + e * T, inn: e, a: [z0 + T, id === 'up' ? z1 : z1 - T], b: [a, b], ex: [-.16 * e, 0, 0] }); K.glue(M, s, q); glued.push([q, s, e]);
      }
      cover = add({ id: 'lid', name: 'Coperchio', ax: 'y', at: y1 + (T + pl) / 2, inn: -1, a: [x0 + T + pl, x1 - T - pl], b: [z0 + T + pl, z1], ex: [0, 0, .75] }); K.glue(M, cover, glued[0][0], 'rest'); lift(cover, [0, 0, .7 * (z1 - z0) / Math.max(...size)]);
      if (p.pull === 'knob') pull(cover, 0, z1 - 14); else if (p.pull !== 'none') { const r = Math.min(9, W * .2); cover.cuts.push(D.disc(cover, 0, z1 - 14, r)); held = busy(0, r, z1 - 14, r); } zone = [x0 + 2 * T + pl, z0 + T + pl, x1 - 2 * T - pl, z1 - (p.pull === 'none' ? 0 : 26)];
    }
    if (kind === 'pin') {                                              // due perni quadrati, ricavati nel coperchio, girano in fori tondi
      const zp = z0 + T + hole + .3, g = Math.max(.3, pl), lip = 5, lw = Math.min(40, W * .4);
      cover = add({ id: 'lid', name: 'Coperchio', ax: 'y', at: yl, inn: -1, a: [x0 + T + g, x1 - T - g], b: [zp - T / 2, z1], ex: [0, .42, 0] });
      cover.tabs.push(D.box(cover, x0, x1, zp - T / 2, zp + T / 2), D.round(cover, -lw / 2, lw / 2, z1 - 10, z1 + lip, 3)); for (const s of [left, right]) { s.cuts.push(D.disc(s, zp, yl, hole)); K.glue(M, s, cover, 'pivot'); }
      zone = [x0 + T + g, zp + T / 2, x1 - T - g, z1]; turn(cover, [0, yl, zp], [1, 0, 0], -Math.PI * .57); size[2] += lip; if (p.pull === 'knob' || p.pull === 'hole') pull(cover, 0, z1 - 16);
    }
    if (leafy(kind)) {
      const g = Math.max(.3, pl), xp = x1 - T - hole - .3, r = Math.min(9, W * .15), m = p.pull === 'none' ? 4 : r + 4;
      const one = kind === 'book', far = W / 2 - g; for (const [e, id, nm] of one ? [[-1, 'doorL', 'Coperchio']] : [[-1, 'doorL', 'Anta sinistra'], [1, 'doorR', 'Anta destra']]) {
        const q = add({ id, name: nm, ax: 'y', at: yl, inn: -1, a: one ? [-xp - T / 2, far] : [e < 0 ? -xp - T / 2 : g / 2, e < 0 ? -g / 2 : xp + T / 2], b: [z0 + T + g, z1 - T - g], ex: [.12 * e, .42, 0] }); q.tabs.push(D.box(q, e * xp - T / 2, e * xp + T / 2, z0, z1));
        for (const s of [front, back]) { s.cuts.push(D.disc(s, e * xp, yl, hole)); K.glue(M, s, q, 'pivot'); } if (p.pull !== 'none') q.cuts.push(p.pull === 'knob' ? D.disc(q, one ? far - 14 : e * 14, 0, p.knob / 2) : D.disc(q, one ? far : 0, 0, r)); turn(q, [e * xp, yl, 0], [0, 0, 1], -e * Math.PI * .57); leaves.push(q);
      }
      for (const [s, e, nm] of [[back, 1, 'Appoggio posteriore'], [front, -1, 'Appoggio anteriore']]) { const q = add({ id: e > 0 ? 'ledgeB' : 'ledgeF', name: nm, ax: 'z', at: s.at + e * T, inn: e, a: [x0 + T, x1 - T], b: [yt - 6, yt], ex: [0, 0, -.14 * e] }); K.glue(M, s, q); glued.push([q, s, e]); }
      leaves.zones = one ? [[-xp + T, z0 + T + g, far - m, z1 - T - g]] : [[-xp + T, z0 + T + g, -m, z1 - T - g], [m, z0 + T + g, xp - T, z1 - T - g]];
    }
    if (kind === 'chest' || kind === 'dome') { upper = vault(M, add, { x0, x1, z0, z1, seam, lh, n: p.staves }); lid.push(...upper.all); size[1] = upper.high + feet; if (kind === 'dome') { for (const q of lid) { q.ex = [0, .5, 0]; lift(q, [0, .6, 0]); } K.glue(M, upper.rear, back, 'rest'); } }
    if (kind === 'hinge' || kind === 'chest') {                       // occhielli alternati su un'asta quadrata che gira nei fori tondi
      const R = hole + Math.max(p.wall, 2) + .4, zc = z0 - R - .4, ha = Math.min(22, (seam - T) * .6, (kind === 'hinge' ? lh - T : lh) - 1.5), sets = Math.max(2, Math.min(p.hinges, Math.floor(W / (6 * T + 8)))), span = x1 - x0 - 4 * T - 6.6, used = [];
      for (let i = 0; i < sets; i++) {
        const inv = i >= sets / 2 ? 1 : 0; let x = x0 + 1.5 * T + 3 + span * i / (sets - 1); for (let k = 0; k < 4; k++) if (xs.some(c => Math.abs(c - x - T / 2) < 1.5 * T + 1)) x += (inv ? -1 : 1) * (T + 1);
        for (const j of [0, 1]) {
          const body = j === inv, e = body ? -1 : 1, w = body ? back : upper.rear, x2 = x + j * (T + .6), y0 = Math.min(seam + e * .4, seam + e * ha), y1 = Math.max(seam + e * .4, seam + e * ha);
          const q = add({ id: (body ? 'eyeB' : 'eyeL') + i, name: body ? 'Occhiello della scatola' : 'Occhiello del coperchio', ax: 'x', at: x2, inn: 1, pts: G.hull([...G.circle([zc, seam], R), [z0, y0], [z0, y1]]), ex: [0, 0, -.5] }), m = M.wall;
          q.tabs.push(D.box(q, z0 - 1, z0 + T, y0, y1)); q.cuts.push(D.disc(q, zc, seam, hole)); D.join(q, w, 'y', K.fill(y0, y1, [[y0 + (body ? 1 : m), y1 - (body ? m : 1)]])); eyes.push({ q, body }); used.push(x2); if (!body) lid.push(q);
        }
      }
      rod = add({ id: 'rod', slim: true, name: 'Asta della cerniera', ax: 'z', at: zc, inn: 1, a: [Math.min(...used) - T / 2 - 2, Math.max(...used) + T / 2 + 2], b: [seam - T / 2, seam + T / 2], ex: [.4, 0, -.5] }); for (const h of eyes) K.glue(M, rod, h.q, 'pivot');
      for (const q of [...lid, grip]) if (q) { q.ex = [0, .5, q.id.startsWith('eye') ? -.14 : 0]; turn(q, [0, seam, zc], [1, 0, 0], -Math.PI * .58); } size[2] += 2 * R + .4;
    }

    /* ---- Vassoietto estraibile e lastra forata ---- */
    const shelf = [], trayB = []; if (inUse) {
      for (const [s, e, nm] of [[left, 1, 'Listello sinistro'], [right, -1, 'Listello destro']]) { const q = D.plate({ id: e > 0 ? 'railL' : 'railR', name: nm, group: 'div', ax: 'x', at: s.at + e * T, inn: e, a: [z0 + T, z1 - T], b: [floorIn - LH, floorIn], ex: [-.16 * e, 0, 0] }); K.glue(M, s, q); glued.push([q, s, e]); shelf.push(q); }
      const g = Math.max(.4, pl);
      if (inn === 'tray') {
        const C = K.desk(M, K.moved([0, floorIn, 0]), 'tray_'), w = W / 2 - g, half = p.traySize === 'half' ? 0 : Z / 2 - g, S2 = { x0: -w, x1: w, z0: -Z / 2 + g, z1: half, y0: 0, tops: { front: shelfH, back: shelfH, left: shelfH, right: shelfH }, group: 'drawer', names: { bottom: 'Vassoietto, fondo', front: 'Vassoietto, fronte', back: 'Vassoietto, retro', left: 'Vassoietto, lato sinistro', right: 'Vassoietto, lato destro' } }, O = C.shell(S2), span = S2.z1 - S2.z0;
        const n = Math.max(1, Math.min(p.trayN, Math.floor((2 * w - T) / (T + 12)))), dd = n > 1 ? C.dividers(S2, O, K.cells(M, n, '', 2 * w - 2 * T), Array.from({ length: n }, () => [span - 2 * T]), { top: () => shelfH, fixed: true, base: true, wall: S2.tops }) : []; for (const q of dd) q.name = 'Vassoietto, divisorio {0}';
        const r = Math.min(9, span * .2, (shelfH - T) * .6); if (r > 3) for (const q of [O.left, O.right]) q.cuts.push(C.disc(q, (S2.z0 + S2.z1) / 2, shelfH, r)); trayB.push(...Object.values(O), ...dd); trayB.C = C; trayB.O = O; trayB.dd = dd; for (const q of trayB) { q.ex = [q.ex[0] * .4, .75 + q.ex[1] * .3, q.ex[2] * .4]; q.open = { m: [0, ['rest', 'slip', 'dome'].includes(kind) ? .3 : .12, 0] }; } K.glue(M, shelf[0], O.bottom, 'rest');
      } else {
        const q = D.plate({ id: 'plate', name: 'Lastra forata', group: 'div', ax: 'y', at: floorIn + T / 2, inn: 1, a: [-W / 2 + g, W / 2 - g], b: [-Z / 2 + g, Z / 2 - g], ex: [0, .3, 0] }), m = Math.max(p.wall, 3), fit = (len, k) => (len - 2 * m) / k - Math.max(p.wall, 2); let r = Math.min(p.holeD, fit(W, p.holesX), fit(Z, p.holesZ)) / 2; if (r < p.holeD / 2 - .01) M.notes.push(['Fori ridotti a {0} mm per starci tutti', Math.floor(r * 20) / 10]);
        for (let i = 0; r > 1 && i < p.holesX; i++) for (let j = 0; j < p.holesZ; j++) { const x = (W - 2 * m) * ((i + .5) / p.holesX - .5), z = (Z - 2 * m) * ((j + .5) / p.holesZ - .5); q.cuts.push(p.holeK === 'square' ? D.round(q, x - r, x + r, z - r, z + r, Math.min(2, r / 3)) : D.disc(q, x, z, r)); } K.glue(M, shelf[0], q, 'rest'); shelf.push(q);
      }
    }

    /* ---- Aperture, trafori e scritte: per ultimi, così evitano ogni incastro ---- */
    const m = T + p.wall + 2, flat = (q, a0, a1, b0, b1, e) => { const r = G.bbox([D.box(q, a0, a1, b0, b1)]); return [r[0] + e, r[1] + e, r[2] - e, r[3] - e]; }, face = q => flat(q, ...(q.ax === 'z' ? [x0, x1] : [z0, z1]), 0, Math.min(yt, low) - ledgeY, m);
    // aperture nelle pareti: stanno fra un divisorio e l'altro, il più vicino possibile al centro
    const gap = (cuts, half, want) => {
      const e = T / 2 + p.wall + 1, at = [-half, ...cuts.flatMap(c => [c - e, c + e]), half]; let best = null;
      for (let i = 0; i < at.length; i += 2) { const w = Math.min(want, at[i + 1] - at[i]); if (w <= 0) continue; const c = G.clamp(0, at[i] + w / 2, at[i + 1] - w / 2); if (!best || w > best.w + 1 || (w > best.w - 1 && Math.abs(c) < Math.abs(best.c))) best = { c, w }; } return best || { c: 0, w: 0 };
    }, rowsAt = q => many ? div.plan.at[q === left ? 0 : cw.length - 1] : [], back2 = p.notch2 && kind !== 'hinge' && kind !== 'chest'; let dent = null;
    if (p.notch) { const g = gap(xs, W / 2 - p.wall, 2 * Math.min(p.notchR, W * .4, (low - T) * (kind === 'closed' || kind === 'inset' ? .3 : .75))), r = g.w / 2; for (const q of back2 ? [front, back] : [front]) { const y = q === front ? low : Math.min(tops.back, seam); const yc = kind === 'closed' ? yt - r - p.wall - 1 : kind === 'inset' ? yt - r - p.wall - 1 : leafy(kind) ? yt - 6 - r - p.wall : y; q.cuts.push(D.disc(q, g.c, yc, r)); if (q === front) dent = busy(g.c, r, yc, r); } }
    if (p.grips) { let full = true; for (const q of [left, right]) { const g = gap(rowsAt(q), Z / 2 - 3, Math.min(p.gripW, Z * .6)), w = g.w, h = Math.min(24, w * .45), y = Math.min(yt, seam) - h / 2 - Math.max(9, m); if (y - h / 2 > T + 4 && w > 12) q.cuts.push(D.round(q, g.c - w / 2, g.c + w / 2, y - h / 2, y + h / 2, h / 2)); else full = false; } if (!full) M.notes.push(['Fianchi troppo bassi per le maniglie']); }
    if (p.slot) {
      const on = p.slotOn === 'lid' && cover, q = on ? cover : front, s = on ? { c: 0, w: Math.min(p.slotW, W * .8) } : gap(xs, W / 2 - p.wall - M.c - .5, Math.min(p.slotW, W * .8)), w = s.w;
      let h = Math.min(p.slotH, (on ? Z : low - T) * .4), y = on ? 0 : T + (Math.min(low, yt) - T) * .72;
      // la feritoia gira attorno a ciò che c'è già: sul coperchio la presa, sul fronte l'incavo in alto
      const b = on ? held : dent, e = p.wall + 1;
      if (b && Math.abs(b.c - s.c) < w / 2 + b.w + e && y + h / 2 > b.lo - e && y - h / 2 < b.hi + e) {
        const room = (on ? [[zone[1] + m, b.lo - e], [b.hi + e, zone[3] - m]] : [[2 * T + p.wall, b.lo - e]]).map(([a, c]) => [a, c, c - a]).sort((u, v) => v[2] - u[2])[0];
        h = Math.min(h, room[2]); y = (room[0] + room[1]) / 2;
      }
      if (h >= 3) for (const k of on && inner ? [cover, inner] : [q]) k.cuts.push(D.round(k, s.c - w / 2, s.c + w / 2, y - h / 2, y + h / 2, Math.min(2, h / 2 - .01)));
      else M.notes.push(['Non c\'è posto per la feritoia accanto a presa o incavo: tolta']);
    }
    const text = (p.text || '').trim(), onLid = !!text && p.textOn === 'lid' && !!cover; let none = false; const deco = (q, z) => { if (!K.pierce(M, q, z, p.pattern, p.motif)) none = true; };
    if (p.pattern !== 'none') {
      if (p.patternOn !== 'walls') {
        if (cover && !onLid) { deco(cover, flat(cover, zone[0], zone[2], zone[1], zone[3], inner ? Math.max(8, 2 * T) + pl + 1 : m)); if (inner) { const f = T + pl + Math.max(7, 2 * T); if (W > 2 * f + 4 && Z > 2 * f + 4) inner.cuts.push(D.round(inner, x0 + f, x1 - f, z0 + f, z1 - f, 2)); } }
        leaves.forEach((q, i) => { const z = leaves.zones[i]; deco(q, flat(q, z[0], z[2], z[1], z[3], 4)); });
        if (!cover && !leaves.length && p.patternOn === 'lid') M.notes.push(['Questo coperchio non si può traforare']);
      }
      if (p.patternOn !== 'lid') for (const q of [front, back, left, right]) if (q !== front || !text || onLid) deco(q, face(q));
      if (none) M.notes.push(['Poco spazio: in alcune lastre il traforo è stato tralasciato']);
    }
    if (text) onLid ? K.engrave(cover, text, flat(cover, zone[0], zone[2], zone[1], zone[3], 3), -1) : K.engrave(front, text, face(front));

    /* ---- Montaggio ---- */
    const W4 = D.walls(B), late = loose && many, hosts = [...new Set(glued.map(g => g[1]))], item = n => { const i = W4.find(i => i.part === B[n]), k = hosts.indexOf(B[n]); return k < 0 ? i : { ...i, bring: 'g' + k }; }, inside = div.map(part => ({ part, dir: DN }));
    if (glued.length) M.step(kind === 'slide' ? 'Binari' : inUse ? 'Listelli' : 'Appoggi', inUse ? 'Incolla i listelli all\'interno dei fianchi, tutti e due alla stessa altezza: reggono quello che sta sopra.' : kind === 'inset' ? 'Incolla gli appoggi all\'interno dei fianchi, uno spessore sotto il bordo: reggono il coperchio.' : kind === 'slide' ? 'Incolla i binari all\'interno dei fianchi, a filo con il retro. Fra i due deve scorrere il coperchio: prova prima che la colla asciughi.' : 'Incolla gli appoggi all\'interno di fronte e retro: reggono le ante chiuse.', hosts.flatMap((s, i) => [{ part: s, dir: s.ax === 'x' ? [1, 0, 0] : [0, 0, 1], bench: 'g' + i }, ...glued.filter(g => g[1] === s).map(([q, , e]) => ({ part: q, dir: q.ax === 'x' ? [-e, 0, 0] : [0, 0, -e], bench: 'g' + i }))]));
    M.step(late || !many ? 'Fondo' : 'Fondo e divisori', late || !many ? 'Appoggia il fondo sul tavolo, con il numero verso l\'alto.' : 'Appoggia il fondo sul tavolo. Infila dall\'alto prima i divisori con la fessura in su, poi le traverse.', [{ part: bottom, dir: UP }, ...(late ? [] : inside)]);
    if (kind === 'pin') M.step('Pareti e coperchio', 'Monta fianco sinistro, fronte e retro. Infila un perno del coperchio nel foro, poi chiudi con il fianco destro. Il coperchio non va incollato.', [item('left'), item('front'), item('back'), { part: cover, dir: [-1, 0, 0] }, item('right')]);
    else if (kind === 'book') M.step('Pareti e coperchio', 'Monta il retro e i fianchi. Infila il perno del coperchio nel foro del retro, poi chiudi con il fronte. Il coperchio non va incollato.', [item('back'), item('left'), item('right'), { part: leaves[0], dir: [0, 0, -1] }, item('front')]);
    else if (kind === 'doors') M.step('Pareti e ante', 'Monta il retro e i fianchi. Infila i perni delle ante nei fori del retro, poi chiudi con il fronte. Le ante non vanno incollate.', [item('back'), item('left'), item('right'), ...leaves.map(part => ({ part, dir: [0, 0, -1] })), item('front')]);
    else M.step('Pareti', 'Chiudi le quattro pareti: il numero resta all\'interno. Controlla che gli angoli siano a squadra prima che la colla asciughi.', ['back', 'front', 'left', 'right'].map(item));
    if (late) M.step('Divisori', 'Infila i divisori nelle fessure dall\'alto, poi le traverse. Restano estraibili.', inside);
    if (trayB.O) M.step('Vassoietto', 'Monta il vassoietto a parte.', [{ part: trayB.O.bottom, dir: UP, bench: 'tray' }, ...trayB.dd.map(part => ({ part, dir: DN, bench: 'tray' })), ...trayB.C.walls(trayB.O, 'tray')]);
    if (trayB.O) M.step('Vassoietto al suo posto', 'Appoggia il vassoietto sui listelli: si toglie per arrivare sotto.', [{ part: trayB.O.bottom, dir: DN, bring: 'tray', free: kind === 'pin' }]);
    if (inn === 'pockets') M.step('Lastra forata', 'Appoggia la lastra forata sui listelli.', [{ part: shelf[2], dir: DN, free: kind === 'pin' }]);
    const bench = grip ? [{ part: grip, dir: DN, bench: 'lid' }] : [];
    if (kind === 'closed') M.step('Coperchio', 'Premi il coperchio sulle dita delle pareti.', [{ part: cover, dir: DN }]);
    if (kind === 'inset' && grip) M.step('Presa', 'Incolla la presa nel coperchio.', [{ part: cover, dir: UP, bench: 'lid' }, ...bench]);
    if (kind === 'inset') M.step('Coperchio', 'Appoggia il coperchio sui listelli: resta a filo con le pareti.', [{ part: cover, dir: DN, ...(grip ? { bring: 'lid' } : {}) }]);
    if (kind === 'slide') M.step('Coperchio', 'Infila il coperchio dal fronte, fra i binari. Non va incollato.', [{ part: cover, dir: [0, 0, -1] }]);
    if (kind === 'rest') M.step('Coperchio', 'Incolla il bordo sotto il coperchio, ben centrato: serve a tenerlo in posizione.', [{ part: cover, dir: UP, bench: 'lid' }, { part: inner, dir: UP, bench: 'lid' }, ...bench]);
    if (upper) M.step('Coperchio', kind === 'slip' || kind === 'hinge' ? 'Monta il coperchio a parte, come una scatola senza fondo.' : 'Monta il coperchio a parte: infila pareti e doghe in una testata, poi chiudi con l\'altra.', [...upper.order.map(([part, dir]) => ({ part, dir, bench: 'lid' })), ...bench]);
    if (rod) M.step('Occhielli', 'Infila e incolla gli occhielli nelle fessure del retro: metà sulla scatola, metà sul coperchio.', eyes.map(h => ({ part: h.q, dir: [0, 0, 1], ...(h.body ? {} : { bench: 'lid' }) })));
    if (kind === 'rest' || kind === 'slip' || kind === 'dome') M.step('Chiusura', 'Appoggia il coperchio sulla scatola.', [{ part: cover || upper.front, dir: DN, bring: 'lid' }]);
    if (rod) M.step('Cerniera', 'Appoggia il coperchio e allinea gli occhielli, poi infila l\'asta di lato. Se serve, arrotonda gli spigoli dell\'asta con la carta vetrata. Non incollarla agli occhielli.', [{ part: cover || upper.front, dir: DN, bring: 'lid' }, { part: rod, dir: [-1, 0, 0] }]);

    return K.close(M, { size, extra: [['Interno', [W, Z, H]], ['Volume', W * Z * H / 1e6, 'litri'], ...(div.length ? [['Scomparti', nr.reduce((a, b) => a + b, 0)], ['Colonne', cw], ...(new Set(nr).size === 1 && mr > 1 ? [['File', rd[0]]] : [])] : [])] });
  }

  // Coperchio bombato: due testate ad arco e doghe piane fra l'una e l'altra. path: profilo esterno (z, y) dal fronte al retro
  function vault(M, add, o) {
    const T = M.T, V = Kit.v3, { x0, x1, z0, z1, seam, lh, n } = o, y1 = seam + lh, a = (z1 - z0) / 2, b = a * .62, path = [[z1, seam]]; for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; path.push([a * Math.cos(t), y1 + b * Math.sin(t)]); } path.push([z0, seam]);
    const heads = [['headL', 'Testata sinistra', x0 + T / 2, 1], ['headR', 'Testata destra', x1 - T / 2, -1]].map(([id, name, at, inn]) => add({ id, name, ax: 'x', at, inn, pts: path })), N = path.length - 1, parts = [];
    const ang = i => { if (i < 1 || i >= N) return 0; const u = G.unit(G.sub(path[i], path[i - 1])), v = G.unit(G.sub(path[i + 1], path[i])); return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], G.dot(u, v))); };
    for (let i = 0; i < N; i++) {
      const A = path[i], C = path[i + 1], d = G.unit(G.sub(C, A)), k = G.perp(d), c = G.add(G.lerp(A, C, .5), G.mul(k, T / 2)), L = G.dist(A, C), tA = T * Math.tan(ang(i) / 2) + (i ? .05 : 0), tC = T * Math.tan(ang(i + 1) / 2) + (i < N - 1 ? .05 : 0), v = [0, d[1], d[0]], n3 = [0, k[1], k[0]];
      const q = M.part({ id: 'lid_' + (!i ? 'front' : i === N - 1 ? 'rear' : 'stave' + i), name: !i ? 'Coperchio, fronte' : i === N - 1 ? 'Coperchio, retro' : 'Doga {0}', args: [i], group: 'lid', frame: { o: [0, c[1], c[0]], u: V.cross(v, n3), v, n: n3 }, shape: [G.rect(x0, -L / 2 + tA, x1, L / 2 - tC)] });
      const m = V.dot([0, c[1], c[0]], v), lo = m - L / 2 + tA, hi = m + L / 2 - tC, w = hi - lo; let s = K.fingers(lo, hi, M.p); if (s.length < 3) s = [[lo, lo + w * .28, 1], [lo + w * .28, hi - w * .28, 0], [hi - w * .28, hi, 1]];
      for (const h of heads) K.share(M, h, q, v, s, { ext: T }); parts.push(q);
    }
    return { front: parts[0], rear: parts[N - 1], all: [...heads, ...parts], high: y1 + b, order: [[heads[0], [1, 0, 0]], ...parts.map(q => [q, [-1, 0, 0]]), [heads[1], [-1, 0, 0]]] };
  }

  const preset = (w, h, d, o = {}) => ({ measure: 'in', width: w, height: h, depth: d, cols: 1, rows: 1, per: '', colW: '', rowD: '', lid: 'none', inner: 'none', notch: false, grips: false, feet: false, slope: 0, pattern: 'none', patternOn: 'lid', slot: false, ...o });
  const PRE = { cards: preset(95, 25, 70, { lid: 'slip', lidH: 12 }), giftS: preset(120, 60, 80, { lid: 'slip', lidH: 25 }), giftM: preset(200, 80, 150, { lid: 'rest' }), giftL: preset(300, 100, 200, { lid: 'rest' }), jewel: preset(150, 60, 100, { lid: 'pin', cols: 3, rows: 2, pattern: 'heart' }), pens: preset(220, 45, 80, { cols: 4 }), orgS: preset(200, 50, 150, { cols: 3, rows: 2 }), orgM: preset(300, 60, 200, { cols: 4, rows: 3 }), tools: preset(350, 80, 250, { cols: 3, per: '1 2 3', grips: true }), wine: preset(100, 380, 100, { lid: 'slide' }), crate: preset(300, 160, 220, { grips: true, pattern: 'slats', patternOn: 'walls' }), chest: preset(200, 70, 130, { lid: 'chest', lidH: 25 }), post: preset(220, 260, 110, { lid: 'pin', slot: true, slotOn: 'front', slotW: 160, slotH: 10 }), bottle: preset(330, 90, 95, { lid: 'slide', inner: 'cradle', cradles: 2, bottles: 1, bottle: 76 }), sewing: preset(240, 100, 170, { lid: 'chest', lidH: 20, cols: 2, inner: 'tray', trayH: 30, trayN: 4 }), spice: preset(200, 90, 120, { inner: 'pockets', holesX: 4, holesZ: 2, holeD: 42, plateY: 60 }) };
  const NAMES = { cards: 'Mazzo di carte', giftS: 'Regalo piccola', giftM: 'Regalo media', giftL: 'Regalo grande', jewel: 'Portagioie', pens: 'Portapenne', orgS: 'Organizzatore piccolo', orgM: 'Organizzatore medio', tools: 'Cassetta attrezzi', wine: 'Bottiglia di vino', crate: 'Cassa a listelli', chest: 'Baule', post: 'Cassetta delle lettere', bottle: 'Bottiglia coricata', sewing: 'Cucito, con vassoietto', spice: 'Portaspezie' };
  const many = p => p.cols > 1 || p.rows > 1 || K.list(p.per).some(v => v > 1);
  return {
    id: 'scatola', page: 'box', ord: 1, name: 'Rettangolare', file: 'scatola', plate: 'GRAZIE', view: [.5, .42], build,
    icon: '<path d="M4 11l11-5 11 5v9l-11 5-11-5zM4 11l11 5 11-5M15 16v9"/>',
    def: { ...K.FINGER, base: 'no', measure: 'in', width: 150, height: 60, depth: 100, cols: 1, rows: 1, per: '', colW: '', rowD: '', divFix: 'fixed', divBase: true, divH: 100, lid: 'none', inner: 'none', trayH: 25, traySize: 'full', trayN: 3, plateY: 70, holesX: 4, holesZ: 3, holeD: 24, holeK: 'round', cradles: 2, bottles: 1, bottle: 76, lidH: 25, play: .4, pull: 'none', knob: 4, hinges: 2, staves: 7, slope: 0, feet: false, feetH: 10, grips: false, gripW: 80, notch: false, notch2: false, notchR: 15, slot: false, slotOn: 'front', slotW: 80, slotH: 5, pattern: 'none', patternOn: 'lid', motif: 14, text: '', textOn: 'front' },
    fields: [
      { t: 'Modelli pronti', f: [{ k: 'ready', l: 'Parti da', preset: PRE, names: NAMES, menu: 1 }] },
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['in', 'Interne'], ['out', 'Esterne'], ['cell', 'Scomparto']] }, K.SIZE('width', 'Larghezza', 10, 1500, 500), K.SIZE('depth', 'Profondità', 10, 1500, 500), K.SIZE('height', 'Altezza', 8, 1500, 400), { k: 'slope', l: 'Bordo inclinato', u: '°', a: 0, b: 30, when: p => p.lid === 'none', hint: 'Il fronte resta all\'altezza scelta, il retro sale.' }] },
      { t: 'Coperchio', f: [{ k: 'lid', l: 'Tipo', opts: LIDS }, { k: 'lidH', l: 'Altezza del coperchio', u: 'mm', a: 8, b: 200, sb: 100, when: tall }, { k: 'staves', l: 'Doghe', a: 4, b: 16, when: p => p.lid === 'chest' || p.lid === 'dome' }, { k: 'hinges', l: 'Cerniere', a: 2, b: 5, when: p => p.lid === 'hinge' || p.lid === 'chest' }, { k: 'play', l: 'Gioco del coperchio', u: 'mm', a: 0, b: 2, s: .05, when: p => ['rest', 'slip', 'slide', 'pin', 'doors', 'book', 'inset'].includes(p.lid) }, { k: 'pull', l: 'Presa', seg: [['none', 'No'], ['hole', 'Foro'], ['knob', 'Pomello'], ['handle', 'Maniglia']], when: pulls }, { k: 'knob', l: 'Foro del pomello', u: 'mm', a: 2, b: 12, s: .5, when: p => p.pull === 'knob' && pulls(p) }] },
      { t: 'Interno', f: [{ k: 'inner', l: 'Dentro la scatola', opts: [['none', 'Niente'], ['tray', 'Vassoietto estraibile'], ['pockets', 'Lastra forata'], ['cradle', 'Culle per bottiglie']], hint: 'Vassoietto e lastra forata richiedono un coperchio che lascia libera tutta la bocca.' }, { k: 'trayH', l: 'Altezza del vassoietto', u: 'mm', a: 10, b: 150, when: p => p.inner === 'tray' }, { k: 'traySize', l: 'Profondità del vassoietto', seg: [['full', 'Intera'], ['half', 'Metà']], when: p => p.inner === 'tray' }, { k: 'trayN', l: 'Scomparti del vassoietto', a: 1, b: 8, when: p => p.inner === 'tray' },
        { k: 'plateY', l: 'Altezza della lastra', u: '%', a: 20, b: 95, when: p => p.inner === 'pockets' }, { k: 'holeK', l: 'Fori', seg: [['round', 'Tondi'], ['square', 'Quadrati']], when: p => p.inner === 'pockets' }, { k: 'holeD', l: 'Larghezza dei fori', u: 'mm', a: 4, b: 150, s: .5, when: p => p.inner === 'pockets' }, { k: 'holesX', l: 'Fori in larghezza', a: 1, b: 16, when: p => p.inner === 'pockets' }, { k: 'holesZ', l: 'Fori in profondità', a: 1, b: 16, when: p => p.inner === 'pockets' },
        { k: 'bottle', l: 'Diametro della bottiglia', u: 'mm', a: 20, b: 130, when: p => p.inner === 'cradle' }, { k: 'bottles', l: 'Bottiglie affiancate', a: 1, b: 6, when: p => p.inner === 'cradle' }, { k: 'cradles', l: 'Culle', a: 2, b: 6, when: p => p.inner === 'cradle' }] },
      { t: 'Divisori', f: [{ k: 'cols', l: 'Colonne', a: 1, b: 12 }, { k: 'rows', l: 'File', a: 1, b: 12 }, { k: 'per', l: 'Scomparti per colonna', text: 1, ph: '1 2 3', when: p => p.cols > 1, hint: 'Vuoto: tutte uguali. Altrimenti un numero per colonna.' }, { k: 'colW', l: 'Larghezze delle colonne', text: 1, ph: '40 60 *', when: p => p.cols > 1 && p.measure !== 'cell' }, { k: 'rowD', l: 'Profondità delle file', text: 1, ph: '40 60 *', when: p => many(p) && (p.rows > 1 || !!p.per) && p.measure !== 'cell', hint: 'In mm, separate da spazi. L\'asterisco divide lo spazio che resta.' }, { k: 'divFix', l: 'Montaggio dei divisori', seg: [['fixed', 'Fissi'], ['loose', 'Estraibili']], when: many }, { k: 'divBase', l: 'Linguette nel fondo', sw: 1, when: p => many(p) && p.divFix === 'fixed' }, { k: 'divH', l: 'Altezza dei divisori', u: '%', a: 30, b: 100, when: p => many(p) && p.divFix === 'fixed' && !p.slope }] },
      K.J,
      { t: 'Piedini e aperture', f: [{ k: 'feet', l: 'Piedini', sw: 1 }, { k: 'feetH', l: 'Altezza dei piedini', u: 'mm', a: 4, b: 40, when: p => p.feet }, { k: 'grips', l: 'Maniglie nei fianchi', sw: 1 }, { k: 'gripW', l: 'Larghezza delle maniglie', u: 'mm', a: 20, b: 150, when: p => p.grips }, { k: 'notch', l: 'Incavo per le dita nel fronte', sw: 1 }, { k: 'notchR', l: 'Raggio dell\'incavo', u: 'mm', a: 5, b: 60, when: p => p.notch }, { k: 'notch2', l: 'Incavo anche nel retro', sw: 1, when: p => p.notch && p.lid !== 'hinge' && p.lid !== 'chest' }, { k: 'slot', l: 'Feritoia', sw: 1 }, { k: 'slotOn', l: 'Posizione della feritoia', seg: [['front', 'Fronte'], ['lid', 'Coperchio']], when: p => p.slot }, { k: 'slotW', l: 'Larghezza della feritoia', u: 'mm', a: 10, b: 400, sb: 250, when: p => p.slot }, { k: 'slotH', l: 'Altezza della feritoia', u: 'mm', a: 2, b: 50, s: .5, when: p => p.slot }] },
      { t: 'Decorazioni', f: [{ k: 'pattern', l: 'Traforo', opts: K.PATTERNS }, { k: 'patternOn', l: 'Dove', seg: [['lid', 'Coperchio'], ['walls', 'Pareti'], ['all', 'Ovunque']], when: p => p.pattern !== 'none' }, { k: 'motif', l: 'Misura del motivo', u: 'mm', a: 5, b: 60, when: p => p.pattern !== 'none' && p.pattern !== 'window' }, { k: 'text', l: 'Scritta incisa', text: 1 }, { k: 'textOn', l: 'Dove inciderla', seg: [['front', 'Fronte'], ['lid', 'Coperchio']], when: p => !!p.text }] }]
  };
})());
