// Portachiavi a strati: una figura della libreria e un nome, su uno o più strati incollati, con l'anello per le chiavi.
// Come nei quadri, ogni strato contiene tutto ciò che ha davanti: ogni lettera e ogni pezzo sciolto hanno sempre legno sotto.
const Portachiavi = (() => {
  const G = Geo, MOST = 12;
  const solid = s => s.filter(r => G.area(r) > 0), grow = (s, d, tol = .015) => s.length ? G.offset(s, d, 'round', tol) : [], fill = s => s.length ? G.merge(solid(s)) : [], areaOf = s => s.length ? G.areaOf(s) : 0;
  const cut = (a, b) => a.length && b.length ? G.diff(a, b) : a, join = (...l) => { const s = l.flat(); return s.length ? G.union(s) : []; }, meet = (a, b) => a.length && b.length ? G.inter(a, b) : [], thinned = s => s.map(r => G.simplify(r, .012));
  // un contorno solo, senza fori: si chiudono i vuoti fra le parti finché non diventano un pezzo; in ultimo un nastro attorno a tutto
  function whole(s, r) {
    let o = fill(s); if (!o.length) return o; const b = G.bbox(o), far = Math.max(b[2] - b[0], b[3] - b[1]) / 2;
    for (let c = r; ; c = Math.max(c * 1.5, .5)) { const q = fill(grow(fill(grow(o, c)), -c)); if (solid(q).length === 1 || c > far) { o = q; break; } }
    return solid(o).length === 1 ? o : G.merge([G.hull(o.flat())]);
  }

  /* ---- Fondo: forme pronte, lato maggiore = size ---- */
  function plate(p) {
    const k = p.ratio, w = (k >= 1 ? p.size : p.size * k) / 2, h = (k >= 1 ? p.size / k : p.size) / 2;
    if (p.plate === 'round') return [G.circle([0, 0], p.size / 2)]; if (p.plate === 'oval') return [G.circle([0, 0], w, h)];
    if (p.plate === 'rect') return [G.roundRect(-w, -h, w, h, Math.min(w, h) * .32)];
    const r = p.size / 2, c = r * .16, hex = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return [(r + c * .1547) * Math.cos(a), (r + c * .1547) * Math.sin(a)]; }); return G.soften([hex], c);
  }
  // figura della libreria, centrata, alta 1 per la scala data
  const figure = (S, k) => S.levels.reduce((o, s, i) => i ? o : G.move(s, q => [q[0] * k, q[1] * k]), []);
  // la figura più grande che sta dentro un'area convessa
  function inscribe(S, area) { if (!area.length) return 0; const h = G.hull(S.levels[0].flat()); let a = 0, b = 1e3; for (let i = 0; i < 26; i++) { const k = (a + b) / 2; if (h.every(q => G.inside(area, G.mul(q, k)))) a = k; else b = k; } return a; }

  // toglie le parti più sottili di t; quelle tolte finiscono in lost
  function sturdy(s, t, lost, above = []) {
    if (!s.length) return s; const o = G.soften(s, t / 2), small = Math.max(1.2, t * t); if (lost) { const off = cut(cut(s, grow(o, .06, .05)), above).filter(r => G.area(r) > small); lost.push(...off); }
    return o.filter(r => { const a = G.area(r); return a > 0 ? a >= small : -a > .4; });
  }

  // rami, corna, zampe sottili: si ingrossano fino al minimo invece di sparire
  function stout(s, t) { if (!s.length) return s; const slim = cut(s, grow(G.soften(s, t / 2), .04, .05)).filter(r => Math.abs(G.area(r)) > .05); return slim.length ? G.union(s, grow(solid(slim), t * .42)) : s; }

  /* ---- Nome ---- */
  // lettere piene al loro posto; se i tratti sono più sottili del minimo si ingrossano quanto basta
  function letters(p, text, note) {
    const c = Caratteri.shape(text, p.font, { weight: p.bold / 100, spacing: p.space / 100 }); if (c.missing) note('font'); if (!c.rings.length) return null;
    const b = G.bbox(c.rings), at = q => G.add(G.rot([(q[0] - (b[0] + b[2]) / 2) * p.nameH, (q[1] - .5) * p.nameH], G.rad(p.nameR)), [p.nameX / 100 * p.size, p.nameY / 100 * p.size]);
    let s = G.union(c.rings.map(r => r.map(at))); if (p.nameK !== 'engrave') { const all = areaOf(s); for (let d = 0; d <= p.thin / 2 + .01; d += p.thin / 8) { const g = d ? grow(s, d) : s, o = G.soften(g, p.thin / 2); if (areaOf(o) > areaOf(g) * .985 || d + p.thin / 8 > p.thin / 2 + .01) { if (d) note('bold'); s = o; break; } } if (!all) return null; }
    const one = p.font === 'tratto' || c.missing ? Caratteri.lines(text, p.space / 100) : null, w = one && one.lines.length ? G.bbox(one.lines) : null;
    return { solid: thinned(s), lines: one ? one.lines.map(l => l.map(q => at([q[0] - (w[0] + w[2]) / 2 + (b[0] + b[2]) / 2, q[1]]))) : s.map(r => [...r, r[0]]) };
  }
  // lettere traforate: l'interno di a, o, B resta unito al resto con un ponticello
  function stencil(s, w, a) {
    const up = [-Math.sin(a), Math.cos(a)], bars = []; for (const r of s.filter(r => G.area(r) < 0)) { const c = G.centroid([r]), iv = G.intervals(solid(s), c, up).find(i => i[0] < 0 && i[1] > 0); if (iv) bars.push(G.bar(c, up, 0, iv[1] + .1, w)); }
    return bars.length ? G.diff(s, G.merge(bars)) : s;
  }

  /* ---- Anello: legno attorno al foro, unito al bordo con un raccordo ---- */
  function ring(P, p, ang) {
    const b = G.bbox(P), o = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], d = [Math.cos(G.rad(ang)), Math.sin(G.rad(ang))], h = p.hole / 2, R = h + p.ringW, iv = G.intervals(P, o, d), end = iv.length ? iv[iv.length - 1][1] : 0; let c, s;
    for (let e = end + h + p.ringW * .15; ; e -= .5) {   // su una punta si entra di più, finché l'attacco è robusto quanto l'anello
      c = G.add(o, G.mul(d, e)); s = solid(G.fillet(G.union(P, [G.circle(c, R)]), Math.min(4, p.ringW))); const thin = G.offset(s, -p.ringW * .42).filter(r => G.area(r) > .5); if (thin.length === 1 || e < end - R * 2) break;
    }
    return { P: s, c, h, R };
  }

  /* ---- Un portachiavi: strati dal fondo al davanti ---- */
  function design(p, text, note, memo = {}) {   // memo: la figura è la stessa per tutti i nomi
    const n = p.layers, S = p.fig ? Libreria.get(p.fig) : null, lost = [], B = Math.max(p.border, p.thin), W = Math.max(p.line, p.thin); if (p.fig && !S) note('fig');
    const own = p.plate === 'shape', T = text ? letters(p, text, note) : null, pad = p.nameK === 'cut' ? Math.max(p.pad, p.thin * 1.2, 1.5) : p.pad, rim = !own && p.rim && p.style !== 'cut' && n > 1 ? W : 0, step = Math.max(.8, Math.min(1.5, B / 2));
    let F = [], P = own ? [] : plate(p);
    if (memo.F) { F = memo.F; lost.push(...memo.lost); }
    else if (S) { const big = Math.max(1, S.ratio), k0 = own ? Math.max(4, p.size - 2 * B) / big : inscribe(S, grow(P, -(B + rim))) * p.fill / 100, up = own ? 0 : p.figY / 100 * p.size; const draw = (k, bin) => { let s = figure(S, k).map(r => r.map(q => [q[0], q[1] + up])); if (!own && up) s = meet(s, grow(P, -(B + rim))); return sturdy(G.fillet(stout(s, p.thin), .25), p.thin, bin); }; let k = k0;
      if (own) for (let i = 0; i < 2; i++) { const f = draw(k); if (!f.length) break; const b = G.bbox(f), w = Math.max(b[2] - b[0], b[3] - b[1]), want = Math.max(4, p.size - 2 * B); if (Math.abs(w - want) < .05) break; k *= want / w; }   // ingrossando o togliendo dettagli la misura cambia: si corregge la scala
      memo.F = F = draw(k, lost); memo.lost = [...lost]; }   // le fessure di pochi decimi si chiudono
    if (own && F.length) P = whole(grow(F, B), 2.5);
    // il nome allarga il fondo quanto serve
    const back = T ? whole(grow(T.solid, pad), Math.max(1.5, p.nameH * .7)) : [];
    if (T) P = whole(join(P, grow(back, B)), 2); if (!P.length) { note('empty'); P = [G.circle([0, 0], p.size / 2)]; }
    const body = P, holes = [], rings = p.rings === '2' ? [p.ang1, p.ang2] : p.rings === '1' ? [p.ang1] : [];
    for (const a of rings) { const r = ring(P, p, a); if (holes.some(o => G.dist(o.c, r.c) < o.R + r.h + p.thin)) { note('ring'); continue; } P = r.P; holes.push(r); }
    P = thinned(P);

    const L = Array.from({ length: n }, () => null), at = j => n > 1 ? j / (n - 1) : 1; L[0] = P;   // j: 0 fondo, n - 1 davanti
    const edge = own || !rim ? [] : cut(body, grow(plate(p), -rim)), marks = [];
    for (let j = 1; j < n; j++) {
      const t = at(j), inn = (n - 1 - j) * step; let s;
      if (p.style === 'edge') s = join(F.length ? j === n - 1 ? F : meet(fill(grow(F, B * (1 - t))), body) : [], edge);
      else if (p.style === 'cut') s = cut(P, sturdy(grow(F, -inn), p.thin));
      else { const f = F.length ? grow(F, -(W + inn)) : []; s = own ? cut(P, join(cut(fill(F), F), f)) : join(cut(F, f), edge); if (!F.length) s = join(edge, own ? cut(P, grow(body, -(W + inn))) : []); }
      L[j] = sturdy(s, p.thin, lost);
    }
    if (n === 1) { if (p.style === 'cut' && F.length) L[0] = sturdy(cut(P, F), p.thin, lost); else marks.push(...F.map(r => [...r, r[0]]), ...(p.style === 'line' && F.length ? grow(F, -W).map(r => [...r, r[0]]) : [])); }
    // il nome: direttamente sullo strato davanti se lì sotto è libero, altrimenti sopra, con il suo legno sotto
    let tier = -1, text1 = null;
    if (T) {
      const top = n - 1, over = n > 1 && areaOf(meet(back, L[top])) > .5, under = s => p.nameK === 'cut' && !F.length ? P : meet(G.fillet(join(s, back), .8), P);   // senza fessure sottili fra il legno del nome e il resto
      if (p.nameK === 'raise') { if (n > 1 && !over) L[top] = join(L[top], T.solid); else { if (over) for (let j = top; j; j--) L[j] = under(L[j]); L.push(T.solid); } tier = L.length - 1; }
      else if (p.nameK === 'cut') { if (n > 1) { for (let j = top; j; j--) L[j] = under(L[j]); L[top] = sturdy(cut(L[top], stencil(T.solid, Math.max(1, p.thin), G.rad(p.nameR))), Math.min(p.thin, .8)); } else L[0] = sturdy(cut(L[0], stencil(T.solid, Math.max(1, p.thin), G.rad(p.nameR))), Math.min(p.thin, .8)); }
      else { if (over) for (let j = top; j; j--) L[j] = under(L[j]); text1 = { k: over ? top : 0, lines: T.lines }; }
    }
    // dal davanti al fondo: ogni strato comprende quelli sopra; il foro resta libero su tutti
    const drill = holes.map(r => G.circle(r.c, r.h)), clean = s => thinned(s).filter(r => r.length > 2 && (G.area(r) > .8 || G.area(r) < -.2)); let above = [];
    const zone = holes.length ? G.merge(holes.map(r => G.circle(r.c, r.h + p.thin))) : [];
    for (let j = L.length - 1; j >= 0; j--) {
      let s = L[j]; if (j && zone.length) { const near = meet(s, zone); if (areaOf(near) > .01 && areaOf(cut(zone, s)) > .05) s = sturdy(cut(s, zone), p.thin); }   // vicino al foro: o tutto l'anello o niente
      above = L[j] = clean(join(s, above)); if (drill.length) { above = L[j] = clean(cut(above, drill)); }
    }
    return { layers: L.filter(s => s.length), lost, holes, marks: text1 && text1.k ? { [text1.k]: text1.lines, 0: marks } : { 0: [...marks, ...(text1 ? text1.lines : [])] }, tier, box: G.bbox(P) };
  }

  const NOTE = { font: ['Il carattere scelto non c\'è su questo computer: usato il tondo'], bold: ['Lettere ingrossate per non scendere sotto la parte più sottile'], fig: ['La figura non è più nella libreria'], ring: ['Il secondo anello tocca il primo: tralasciato'], empty: ['Scegli una figura o scrivi un nome'], many: ['Troppi nomi: preparati i primi {0}', MOST], hole: ['Legno attorno al foro portato a {0} mm'] };
  function build(p0) {
    const p = { ...p0 }, M = new Kit.Model(p), T = p.T, seen = new Set(), note = k => { if (!seen.has(k)) { seen.add(k); M.notes.push(NOTE[k]); } };
    if (p.rings !== '0' && p.ringW < p.thin) { M.notes.push([NOTE.hole[0], p.thin]); p.ringW = p.thin; }
    let names = p.nameOn ? String(p.names).split(/[,;\n]/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean) : []; if (names.length > MOST) { note('many'); names = names.slice(0, MOST); } if (!names.length) names = [''];
    const memo = {}, all = names.map(s => design(p, s, note, memo)), many = all.length > 1, cols = all.length < 6 ? all.length : Math.ceil(Math.sqrt(all.length * 1.6)), cw = Math.max(...all.map(d => d.box[2] - d.box[0])) + 6, ch = Math.max(...all.map(d => d.box[3] - d.box[1])) + 6, rows = Math.ceil(all.length / cols), high = Math.max(...all.map(d => d.layers.length));
    M.stack = true; M.unit = Math.max(cols * cw, rows * ch); M.size = `${+(all[0].box[2] - all[0].box[0]).toFixed(1)}x${+(all[0].box[3] - all[0].box[1]).toFixed(1)}`; const lost = [], floors = Array.from({ length: high }, () => []); let loose = 0;
    all.forEach((d, set) => {
      const L = d.layers, split = L.map(s => Fette.bodies(s).sort((a, b) => G.areaOf(b) - G.areaOf(a))), mid = [(d.box[0] + d.box[2]) / 2, (d.box[1] + d.box[3]) / 2], name = names[set].replace(/[<>&"]/g, '') || String(set + 1);
      const dx = many ? (set % cols - (cols - 1) / 2) * cw : 0, dy = many ? ((rows - 1) / 2 - Math.floor(set / cols)) * ch : 0; let below = []; lost.push(...d.lost);
      L.forEach((s, k) => {
        const next = L[k + 1], up = next ? grow(next, -.4) : [], free = next ? split[k + 1].filter((b, i) => i || split[k + 1].length > 1 || areaOf(b) < areaOf(s) * .97) : [], guide = p.guide && free.length ? grow(free.flat(), -.4).map(r => [...r, r[0]]) : [], art = d.marks[k] || [];
        const tier = split[k].map((shape, j) => {   // il numero sta sotto lo strato davanti; se non c'è posto, sul rovescio
          const hide = up.length ? G.tidy(grow(meet(shape, up), -.3)) : [], room = hide.length && grow(hide, -2.1).length > 0, mine = art.length ? G.clipLines(art, shape) : [], front = room || mine.length > 0; if (k && split[k].length > 1) loose++;
          const one = split[k].length === 1, q = M.part({ id: `k${set}_${k}_${j}`, name: many ? one ? '{2}, strato {0}' : '{2}, strato {0}, pezzo {1}' : one ? 'Strato {0}' : 'Strato {0}, pezzo {1}', args: [k + 1, j + 1, name], group: 'layer', set, k, frame: { ...M.flat((k + .5) * T), o: [dx - mid[0], (k + .5) * T, mid[1] - dy] }, shape, slim: true, tint: L.length < 2 ? 1 : k === d.tier && d.tier === L.length - 1 && L.length > p.layers ? 1.12 : .46 + .54 * k / Math.max(1, Math.min(p.layers, L.length) - 1), flip: !front, hide: room ? hide : null, noNum: !room && mine.length > 0, marks: front ? [...mine, ...(room || !mine.length ? guide : [])] : [], ex: [0, k * .2, 0] }); return q;
        });
        for (const b of tier) for (const a of below) { const area = areaOf(meet(a.shape, b.shape)); if (area > .4) M.joints.push({ type: 'glue', a, b, area }); } below = tier; floors[k].push(...tier);
      });
    });
    floors.forEach((l, k) => { if (l.length) M.step('Strato {0}', !k ? high === 1 ? 'Il pezzo è uno solo: spingi fuori i ritagli e carteggia leggermente i bordi.' : 'Appoggia lo strato di fondo su un piano, con le incisioni verso l\'alto.' : p.guide ? 'Incolla ogni pezzo dentro il suo contorno inciso. Per allineare gli anelli infila una matita o un tondino nel foro.' : 'Incolla lo strato centrandolo su quello sotto. Per allineare gli anelli infila una matita o un tondino nel foro.', l.map(part => ({ part, dir: [0, -1, 0] })), [k + 1]); });
    M.tips = ['Metti da parte le lettere e i pezzi piccoli appena tagliati: si perdono facilmente fra i ritagli.', 'Vernicia o colora gli strati prima di incollarli: i bordi restano netti.', 'Usa poca colla, stesa con uno stuzzicadenti, e tieni tutto sotto un peso mentre asciuga.', 'Infila l\'anello di metallo solo a colla asciutta.'];
    M.holes = all.map(d => d.holes); M.needs = [['Anello portachiavi', [], M.holes.flat().length]]; M.panel = { lost, area: areaOf(lost), loose, depth: high * T, layers: high }; return M.finish();
  }

  /* ---- Pagina ---- */
  const base = { fig: 'cat', style: 'edge', plate: 'shape', size: 60, ratio: 1.6, fill: 92, figY: 0, rim: true, layers: 2, border: 3, line: 2.5, thin: 1, nameOn: true, names: 'Luna', nameK: 'raise', font: 'tratto', nameH: 11, nameX: 0, nameY: -58, nameR: 0, bold: 3, space: 0, pad: 1.5, rings: '1', ang1: 75, ang2: 270, hole: 4, ringW: 2.5, guide: true };
  const READY = [
    ['luna', 'Gatto con il nome', {}], ['medal', 'Medaglia con cervo', { fig: 'deer', plate: 'round', size: 55, nameOn: false, ang1: 90 }], ['tag', 'Targhetta con il nome', { fig: '', plate: 'rect', size: 70, ratio: 2.6, names: 'Sofia', nameH: 14, nameY: 0, ang1: 180, rim: true }], ['word', 'Solo il nome', { fig: '', names: 'Marco', nameH: 18, nameY: 0, bold: 6, border: 3, ang1: 180 }],
    ['heart', 'Cuore traforato', { fig: 'heart', style: 'line', size: 50, names: 'Anna', nameH: 9, nameY: 6, line: 3, border: 2, ang1: 90 }], ['paw', 'Impronta traforata', { fig: 'paw', style: 'cut', plate: 'hex', size: 55, nameOn: false, layers: 3, ang1: 90 }], ['turtle', 'Tartaruga', { fig: 'turtle', size: 65, layers: 3, nameOn: false, border: 3.5, ang1: 0 }], ['house', 'Chiavi di casa', { fig: 'house', plate: 'round', size: 60, names: 'CASA', nameH: 7, nameY: -24, figY: 9, fill: 66, ang1: 90 }], ['party', 'Segnaposto per una festa', { fig: 'daisy', size: 42, names: 'Emma, Leo, Giulia, Tommaso', nameH: 10, nameY: -62, ang1: 90 }]
  ], ready = {}, NAMES = {}; for (const [k, n, o] of READY) { const { ...q } = { ...base, ...o }; ready[k] = q; NAMES[k] = n; }
  const named = p => p.nameOn, shaped = p => p.plate !== 'shape';
  Modelli.add({
    plainNumbers: true,                          // le lettere si riconoscono da sole: se restano senza numero non è un problema
    id: 'portachiavi', page: 'layer', ord: 3, name: 'Portachiavi a strati', label: 'Portachiavi', file: 'portachiavi', plate: '', view: [.32, 1.02], build, icon: '<circle cx="8" cy="8" r="4.500"/><circle cx="8" cy="8" r="1.500"/><path d="M11 11.500l3-1.500 11 6v9H12v-9z"/><path d="M15.500 20.500h6"/>', def: { ...base, base: 'no' },
    fields: [
      { t: 'Disegno', f: [{ k: 'ready', l: 'Modelli pronti', menu: 1, preset: ready, names: NAMES }, { k: 'fig', l: 'Figura', lib: 1 }, { k: 'style', l: 'Stile', seg: [['edge', 'In rilievo'], ['cut', 'Traforato'], ['line', 'A contorno']], hint: 'In rilievo: la figura è incollata sul fondo. Traforato: la figura è un\'apertura che mostra il fondo. A contorno: restano solo i bordi.' }] },
      { t: 'Forma e misura', f: [{ k: 'plate', l: 'Fondo', seg: [['shape', 'Sagomato'], ['round', 'Tondo'], ['oval', 'Ovale'], ['rect', 'Targhetta'], ['hex', 'Esagono']] }, { k: 'size', l: 'Lato maggiore', u: 'mm', a: 20, b: 200, sb: 120, hint: 'Senza contare l\'anello e il nome che sporge.' }, { k: 'ratio', l: 'Larghezza rispetto all\'altezza', a: .4, b: 4, s: .1, when: p => p.plate === 'oval' || p.plate === 'rect' }, { k: 'fill', l: 'Grandezza della figura', u: '%', a: 30, b: 100, when: p => shaped(p) && !!p.fig }, { k: 'figY', l: 'Figura più in alto o in basso', u: '%', a: -40, b: 40, when: p => shaped(p) && !!p.fig }, { k: 'border', l: 'Bordo attorno alla figura', u: 'mm', a: 1, b: 15, s: .5, sb: 10 }, { k: 'rim', l: 'Bordino rialzato', sw: 1, when: p => shaped(p) && p.style !== 'cut' && p.layers > 1 }, { k: 'line', l: 'Larghezza del contorno', u: 'mm', a: 1, b: 10, s: .5, when: p => p.style === 'line' || shaped(p) && p.rim && p.style !== 'cut' && p.layers > 1 }] },
      { t: 'Strati', f: [{ k: 'layers', l: 'Numero di strati', a: 1, b: 4, hint: 'Un nome in rilievo sopra la figura aggiunge uno strato.' }, { k: 'thin', l: 'Parte più sottile', u: 'mm', a: .5, b: 4, s: .1, hint: 'I dettagli più stretti si romperebbero: vengono tolti.' }, { k: 'guide', l: 'Contorno guida inciso', sw: 1, when: p => p.layers > 1 || p.nameOn && p.nameK === 'raise' }] },
      { t: 'Nome', sw: 'nameOn', f: [{ k: 'names', l: 'Testo', text: 1, max: 120, en: 'nameOn', hint: 'Più nomi separati da virgole: un portachiavi per ciascuno.' }, { k: 'nameK', l: 'Lettere', seg: [['raise', 'In rilievo'], ['cut', 'Traforate'], ['engrave', 'Incise']], en: 'nameOn' }, { k: 'font', l: 'Carattere', fonts: 1, en: 'nameOn' }, { k: 'nameH', l: 'Altezza delle maiuscole', u: 'mm', a: 4, b: 60, s: .5, sb: 30, en: 'nameOn' }, { k: 'nameX', l: 'Spostamento in orizzontale', u: '%', a: -150, b: 150, en: 'nameOn' }, { k: 'nameY', l: 'Spostamento in verticale', u: '%', a: -150, b: 150, en: 'nameOn', hint: 'Zero è il centro. Se il nome esce dalla figura il fondo si allarga da solo.' }, { k: 'nameR', l: 'Rotazione', u: '°', a: -90, b: 90, en: 'nameOn' }, { k: 'bold', l: 'Spessore in più', u: '%', a: 0, b: 20, en: 'nameOn', when: p => p.nameK !== 'engrave' }, { k: 'space', l: 'Spazio fra le lettere', u: '%', a: -30, b: 60, en: 'nameOn', hint: 'Sotto zero le lettere si uniscono in un pezzo solo.' }, { k: 'pad', l: 'Legno attorno al nome', u: 'mm', a: .5, b: 8, s: .5, en: 'nameOn' }] },
      { t: 'Anello', f: [{ k: 'rings', l: 'Quanti', seg: [['0', 'Nessuno'], ['1', 'Uno'], ['2', 'Due']] }, { k: 'ang1', l: 'Posizione', u: '°', a: 0, b: 360, s: 5, when: p => p.rings !== '0', hint: '0 a destra, 90 in alto, 180 a sinistra, 270 in basso.' }, { k: 'ang2', l: 'Posizione del secondo', u: '°', a: 0, b: 360, s: 5, when: p => p.rings === '2' }, { k: 'hole', l: 'Diametro del foro', u: 'mm', a: 1.5, b: 15, s: .5, when: p => p.rings !== '0' }, { k: 'ringW', l: 'Legno attorno al foro', u: 'mm', a: 1.5, b: 8, s: .5, when: p => p.rings !== '0' }] }]
  });
  return { design, plate, whole, letters };
})();
