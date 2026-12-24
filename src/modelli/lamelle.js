// Lampade a lamelle: lastre verticali a raggiera infilate di lato in due o più anelli.
// "Lamelle radiali" ha un solo guscio, "Doppio guscio" alterna lamelle interne ed esterne sugli stessi anelli.
(() => {
  const G = Geo, L = Lampade, V = Kit.v3, { TAU } = L, { clamp, mix } = G;

  function build(p0) {
    const p = { ...p0 }, two = p.shell !== undefined, T = p.T, wall = p.wall, w = Math.max(p.width, 3 * T, 2 * wall + 6), c = p.gap;
    const rest = Math.max(wall + 1, .34 * w), ov = clamp(.6 * w, Math.max(8, 2.5 * T), 18), free = L.reach(p), notes = [], step = T + c + wall + .2;
    // il fondo delle fessure e il mozzo della luce decidono quanto può essere stretto un anello; la luce quanto spazio serve dentro
    const tight = n => Math.max(n * step / TAU, L.hub(p) + Math.max(4, 2 * wall)) + ov / 2 + rest;
    let R0 = p.diam / 2; const close = free + rest + ov + .5, least = Math.max(tight(6), close) * 1.06; if (R0 < least) { R0 = least; p.diam = Math.ceil(2 * R0); R0 = p.diam / 2; notes.push(['Diametro portato a {0} mm: serve spazio per la luce e gli incastri', p.diam]); }
    let n = two ? p.ribs + p.ribs % 2 : p.ribs; const most = Math.max(6, Math.floor(TAU * (Math.max(R0 * .72, least / 1.06) - rest - ov / 2) / step)); if (n > most) { n = two ? most - most % 2 : most; notes.push(['Lamelle ridotte a {0}: di più non lascerebbero legno fra le fessure', n]); }
    const M = L.start(p), hang = M.lamp.hang; M.notes.push(...notes);

    /* ---- Altezze: la corona accorcia alcune lamelle, gli anelli stanno sotto la più corta ---- */
    const edge = Math.max(3 * T, .055 * p.height, wall * 2 + T), low = hang ? edge : Math.max(edge, p.under + T / 2), high = (two ? p.inner / 100 : 1) * (1 - p.crown / 100), lift = p.bulbH > 60 ? 70 : 30, needH = (low + Math.max(lift, 8 * T) + edge) / high;
    if (p.height < needH) { p.height = Math.ceil(needH); M.notes.push(['Altezza portata a {0} mm: serve spazio per la luce', p.height]); M.size = `${+p.diam.toFixed(1)}x${p.height}`; M.unit = Math.max(p.height, p.diam); }
    const H = p.height, f = L.profile(p), floor = Math.max(tight(n), close), levels = [low, H * high - edge], ribs = [];
    const mids = Math.min(p.mids, Math.floor((levels[1] - levels[0]) / (6 * T + 12)) - 1); for (let i = 1; i <= mids; i++) levels.splice(i, 0, mix(low, H * high - edge, i / (mids + 1)));
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, inner = two && i % 2 === 0, tip = H * (inner ? p.inner / 100 : 1) * (1 - p.crown / 100 * (.5 - .5 * Math.cos(p.crownN * a)));
      const R = y => { const t = clamp(y / H, 0, 1), k = 1 - p.wave / 100 * (.5 - .5 * Math.sin(p.lobes * a + p.turns * TAU * t)); return L.atLeast(R0 * f(t) * k - (inner ? p.shell * (.4 + .6 * Math.sin(Math.PI * t)) : 0), floor); }; ribs.push({ a, tip, R, inner });
    }
    const rings = levels.map(y => Math.min(...ribs.map(r => r.R(y))) - rest), pad = T / 2 + Math.max(wall, 3) + 2, top = levels.length - 1, at = hang ? top : 0;

    /* ---- Lamelle: nastro lungo il profilo, con un tallone che arriva a ogni anello ---- */
    const width = t => w * (.68 + .32 * Math.sin(Math.PI * clamp(t, 0, 1)));
    const fins = ribs.map(({ a, tip, R, inner }, i) => {
      const N = 84, line = []; for (let k = -6; k <= N + 6; k++) { const y = tip * k / N; line.push([R(y), y]); }
      let s = G.strip(line, t => [width((t * (N + 12) - 6) / N), 0], false); s = G.inter(s, [G.rect(Math.max(free, n * (T + .6) / TAU), 0, 2 * R0 + w, tip)]);
      s = G.soften(s.filter(r => G.area(r) > 0), Math.min(w * .3, 7));
      const heel = levels.map((y, k) => { const r0 = rings[k] - ov, r1 = R(y) - w * .3, g = Math.max(0, r1 - r0 - w) * .16; return [[r0, y - pad], [r1, y - pad - g], [r1, y + pad + g], [r0, y + pad]]; });
      s = G.inter(G.fillet(G.union(s, heel), Math.min(9, w * .5)), [G.rect(0, 0, 2 * R0 + w, tip)]); const main = s.reduce((m, r) => G.area(r) > G.area(m) ? r : m); s = [main];
      const cuts = p.win === 'none' ? [] : pierced(line, width, tip, i); if (cuts.length) s = G.diff(s, G.soften(G.inter(cuts.flatMap(r => G.merge([r]).filter(r => G.area(r) > 0)), G.diff(G.offset(s, -(wall + .4), 'round', .05), levels.map(y => G.rect(0, y - T / 2 - wall - 1, 3 * R0, y + T / 2 + wall + 1)))), .8).filter(r => G.area(r) > 6));
      const d = L.round(a), q = M.part({ id: 'rib' + i, name: two ? inner ? 'Lamella interna {0}' : 'Lamella esterna {0}' : 'Lamella {0}', args: [two ? (i >> 1) + 1 : i + 1], group: 'rib', frame: { o: [0, 0, 0], u: d, v: L.UP, n: V.cross(d, L.UP) }, shape: s, ex: V.mul(d, inner ? .2 : .34) }); q.out = d; return q;
    });
    // finestre lungo il nastro, lontane dagli anelli; una lamella sì e una no sono sfalsate
    function pierced(line, width, tip, i) {
      const out = [], m = p.winN, gap = Math.max(wall * 1.6, 4), y0 = edge * .6, y1 = tip - edge * .6, st = (y1 - y0) / m;
      for (let k = -1; k <= m; k++) {
        const c = y0 + (k + .5 + (i % 2 ? .25 : -.25)) * st, h = p.win === 'dot' ? 0 : st - gap; if (h < 5 && p.win !== 'dot') continue; let a = Math.max(c - h / 2, y0), b = Math.min(c + h / 2, y1);
        for (const y of levels) { const z = pad + wall + 1; if (a < y + z && b > y - z) { if (y > (a + b) / 2) b = Math.min(b, y - z); else a = Math.max(a, y + z); } } if (b - a < (p.win === 'dot' ? -1 : 9)) continue;
        const mid = line.map((v, j) => { const d = G.unit(G.sub(line[Math.min(line.length - 1, j + 1)], line[Math.max(0, j - 1)])); return G.add(v, G.mul(G.perp(d), width(v[1] / tip) / 2)); }), ww = t => Math.max(0, width(t) / 2 - Math.max(wall + .6, w * .25)), big = ww((a + b) / 2 / tip); if (big < 1.2) continue;
        if (p.win === 'slot') { a += big; b -= big; } const seg = mid.filter(v => v[1] >= a && v[1] <= b); if (p.win === 'dot') { const v = mid.reduce((q, r) => Math.abs(r[1] - c) < Math.abs(q[1] - c) ? r : q); if (levels.every(y => Math.abs(y - v[1]) > pad + big + wall)) out.push(G.circle(v, big)); continue; }
        if (seg.length < 4) continue; const run = G.measure(seg), l = Array.from({ length: 29 }, (_, j) => G.at(seg, p.win === 'slot' ? .04 + .92 * j / 28 : j / 28, run).p); out.push(...G.strip(l, t => p.win === 'slot' ? big : p.win === 'leaf' ? big * Math.sin(Math.PI * clamp(t, .02, .98)) + .1 : big * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, .01, .99), i % 2 ? 1.9 : .55)), .9) + .1, p.win === 'slot').filter(r => G.area(r) > 0));
      }
      return out;
    }

    /* ---- Anelli: quello della luce è pieno, con le razze; gli altri lasciano passare la lampadina ---- */
    let open = 1 / 0; const discs = levels.map((y, k) => {
      const R = rings[k], s = R - ov / 2, rim = s - Math.max(4, 2 * wall), main = k === at, S = [G.circle([0, 0], R)], q = M.part({ id: 'ring' + k, name: main ? 'Piano della luce' : 'Anello {0}', args: [k + 1], group: 'ring', frame: M.flat(y), flip: true, shape: main ? G.diff(L.drill(S, p), L.windows(L.hub(p), rim, clamp(Math.round(rim / 14), 3, 6), Math.max(6, 3 * wall))) : G.diff(S, [G.circle([0, 0], rim)]), ex: [0, (k - top / 2) * .12, 0] });
      if (!main) open = Math.min(open, 2 * rim); q.s = s; return q;
    });
    for (const d of discs) for (const q of fins) { const l = M.line(d, q, q.out), a = M.on(d, l).iv(d.shape).find(i => i[1] > d.s), b = M.on(q, l).iv(q.shape).find(i => i[1] > d.s); if (!a || !b) { M.lap(d, q, q.out); continue; } const lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]); M.lap(d, q, q.out, { f: (d.s - lo) / (hi - lo) }); }

    /* ---- Montaggio ---- */
    const first = fins[0]; M.step('Prima lamella', 'Appoggia una lamella sul tavolo: farà da guida per gli anelli.', [{ part: first, dir: [0, 0, 1] }]);
    M.step('Anelli', 'Infila gli anelli nelle fessure della lamella, fino in fondo. Il piano della luce ha il foro per il portalampada.', discs.map(part => ({ part, dir: first.out })));
    const others = fins.slice(1).sort((a, b) => V.dot(a.out, first.out) - V.dot(b.out, first.out)), put = l => l.map(part => ({ part, dir: V.mul(part.out, -1) }));
    if (two) { M.step('Lamelle interne', 'Infila di lato le lamelle interne, cominciando da quella opposta alla prima.', put(others.filter(q => ribs[+q.id.slice(3)].inner))); M.step('Lamelle esterne', 'Infila le lamelle esterne negli spazi rimasti, una ogni due.', put(others.filter(q => !ribs[+q.id.slice(3)].inner))); }
    else M.step('Lamelle', 'Infila le altre lamelle di lato, una alla volta, cominciando da quella opposta alla prima: ognuna entra in tutti gli anelli insieme.', put(others));
    M.extra.push(['Lamelle', n], ['Apertura', Math.floor(open), 'mm']); return L.finish(M, { carrier: discs[at], open });
  }

  /* ---- Pagina ---- */
  const e14 = L.SOURCES.e14, base = { ...L.def, form: 'egg', curve: 100, belly: 50, ribs: 24, width: 20, mids: 0, wave: 0, lobes: 3, turns: 0, crown: 0, crownN: 3, win: 'none', winN: 5 };
  const LINES = two => [{ k: 'ribs', l: 'Numero di lamelle', a: 6, b: 60, sb: 48, s: two ? 2 : 1 }, { k: 'width', l: 'Larghezza delle lamelle', u: 'mm', a: 10, b: 60, sb: 45 }, { k: 'mids', l: 'Anelli intermedi', a: 0, b: 3 }];
  const RHYTHM = { t: 'Movimento', f: [{ k: 'wave', l: 'Profondità delle onde', u: '%', a: 0, b: 40 }, { k: 'lobes', l: 'Onde lungo il giro', a: 1, b: 8, when: p => p.wave > 0 }, { k: 'turns', l: 'Torsione delle onde', a: -2, b: 2, s: .05, when: p => p.wave > 0, hint: 'Giri delle onde dal basso in alto: le lamelle restano dritte, ma la forma sembra avvitarsi.' }, { k: 'crown', l: 'Corona mossa', u: '%', a: 0, b: 40 }, { k: 'crownN', l: 'Punte della corona', a: 1, b: 8, when: p => p.crown > 0 }] };
  const WIN = { t: 'Finestre nelle lamelle', f: [{ k: 'win', l: 'Forma delle finestre', opts: [['none', 'Nessuna'], ['slot', 'Asole'], ['leaf', 'Foglie'], ['drop', 'Gocce'], ['dot', 'Fori tondi']] }, { k: 'winN', l: 'Finestre per lamella', a: 2, b: 14, when: p => p.win !== 'none' }] };
  const page = (ready, names, two) => [{ t: 'Lampada', f: [{ k: 'ready', l: 'Modelli pronti', menu: 1, preset: ready, names }, L.MODE, { k: 'height', l: 'Altezza', u: 'mm', a: 80, b: 900, sb: 500 }, { k: 'diam', l: 'Diametro', u: 'mm', a: 90, b: 900, sb: 500 }] }, { t: 'Forma', f: L.FORM }, { t: 'Lamelle', f: [...LINES(two), ...(two ? [{ k: 'shell', l: 'Distanza fra i gusci', u: 'mm', a: 8, b: 80, sb: 50 }, { k: 'inner', l: 'Altezza del guscio interno', u: '%', a: 60, b: 100 }] : [])] }, RHYTHM, WIN, L.LIGHT];
  const set = (d, l) => { const ready = {}, names = {}; for (const [k, name, o] of l) { ready[k] = { ...d, ...o }; delete ready[k].base; names[k] = name; } return [ready, names]; };
  const ONE = set(base, [
    ['cocoon', 'Bozzolo', {}], ['spiral', 'Spirale', { form: 'ball', height: 300, diam: 250, ribs: 32, wave: 24, lobes: 3, turns: .7, width: 22 }], ['pine', 'Pigna', { form: 'pear', height: 300, diam: 230, ribs: 28, width: 30, win: 'leaf', winN: 7 }],
    ['meringue', 'Meringa', { form: 'dome', height: 230, diam: 260, ribs: 36, wave: 18, lobes: 6, turns: .35, width: 20 }], ['crocus', 'Croco', { form: 'tulip', height: 290, diam: 260, ribs: 30, crown: 26, crownN: 5, width: 22 }],
    ['column', 'Colonnina', { form: 'straight', height: 380, diam: 170, ribs: 24, width: 20, wave: 20, lobes: 2, turns: 1, mids: 1 }], ['nest', 'Nido sospeso', { mode: 'hang', form: 'egg', height: 300, diam: 340, ribs: 40, width: 34, wave: 14, lobes: 5, turns: -.4 }],
    ['bluebell', 'Campanula', { mode: 'hang', form: 'bell', height: 260, diam: 300, ribs: 30, width: 26, win: 'drop', winN: 4 }], ['bedside', 'Comodino', { ...e14, form: 'lamp', height: 210, diam: 160, ribs: 18, width: 18, win: 'dot', winN: 6 }]]);
  const TWO = set({ ...base, shell: 26, inner: 100 }, [
    ['corolla', 'Corolla', { form: 'tulip', height: 280, diam: 300, ribs: 28, width: 24, shell: 30, inner: 82, crown: 16, crownN: 7 }], ['shellfish', 'Conchiglia', { form: 'ball', height: 250, diam: 290, ribs: 32, width: 22, shell: 34, wave: 12, lobes: 4, turns: .5 }],
    ['artichoke', 'Carciofo', { mode: 'hang', form: 'egg', height: 300, diam: 360, ribs: 32, width: 34, shell: 42, inner: 88, crown: 20, crownN: 8, win: 'leaf', winN: 5 }], ['facets', 'Sfaccettata', { form: 'top', height: 290, diam: 300, ribs: 28, width: 24, shell: 28 }],
    ['veil', 'Velo', { mode: 'hang', form: 'dome', height: 240, diam: 380, ribs: 36, width: 28, shell: 36, wave: 16, lobes: 6, turns: .25 }]]);
  Modelli.add({ id: 'lamelle', page: 'lamp', ord: 0, name: 'Lamelle radiali', file: 'lampada_lamelle', plate: '', view: [.5, .24], build, icon: '<path d="M10 4C5 10 5 19 9 26M20 4c5 6 5 15 1 22M12.500 4c-2 7-2 15 0 22M17.500 4c2 7 2 15 0 22M15 4v22M8 8h14M8 22h14"/>', def: { ...base }, fields: page(...ONE, false) });
  Modelli.add({ id: 'guscio', page: 'lamp', ord: 1, name: 'Doppio guscio', file: 'lampada_doppio_guscio', plate: '', view: [.5, .3], build, icon: '<path d="M11 6c-3 5-3 12 0 18M19 6c3 5 3 12 0 18M15 6v18M8 3C1 9 2 20 9 27M22 3c7 6 6 17-1 24M9 24h12M10 7h10"/>', def: { ...base, ...TWO[0].corolla }, fields: page(...TWO, true) });
})();
