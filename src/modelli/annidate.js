// Scatole una dentro l'altra: ognuna con il suo coperchio appoggiato, sempre più piccole.
Modelli.add((() => {
  const G = Geo, K = Scatole, UP = [0, 1, 0], DN = [0, -1, 0];
  function build(p) {
    const M = new Kit.Model(p), T = M.T, g = Math.max(.5, p.space), e = Math.max(.1, p.play), shut = p.cap, sets = []; let W = p.width, Z = p.depth, H = p.height, n = 0;   // misure esterne della più grande
    const total = [W, H, Z];
    for (; n < p.count; n++) { if (Math.min(W, Z) < 6 * T + 12 || H < 4 * T + 4) break; sets.push([W, H, Z]); W -= 2 * T + 2 * g; Z -= 2 * T + 2 * g; H -= shut ? 3 * T + g : T + g; }
    if (!sets.length) sets.push([Math.max(W, 6 * T + 12), Math.max(H, 4 * T + 4), Math.max(Z, 6 * T + 12)]); if (sets.length < p.count) M.notes.push(['Solo {0} scatole: le altre sarebbero troppo piccole', sets.length]);
    let shift = 0; const text = [...(p.text || '').trim()], big = Math.max(...total); sets.forEach(([w, h, z], i) => {
      const y = i * T, u = 'b' + (i + 1) + '_', D = K.desk(M, K.moved([0, y, 0]), u), body = h - (shut ? T : 0), t = { front: body, back: body, left: body, right: body }, nm = { bottom: 'Scatola {0}, fondo', front: 'Scatola {0}, fronte', back: 'Scatola {0}, retro', left: 'Scatola {0}, lato sinistro', right: 'Scatola {0}, lato destro' };
      const B = D.shell({ x0: -w / 2, x1: w / 2, z0: -z / 2, z1: z / 2, y0: 0, tops: t, names: nm }), all = Object.values(B), caps = [];
      if (shut) { const a = D.plate({ id: 'lid', name: 'Scatola {0}, coperchio', group: 'lid', ax: 'y', at: body + T / 2, inn: -1, a: [-w / 2, w / 2], b: [-z / 2, z / 2] }), b = D.plate({ id: 'rim', name: 'Scatola {0}, bordo del coperchio', group: 'lid', ax: 'y', at: body - T / 2, inn: -1, a: [-w / 2 + T + e, w / 2 - T - e], b: [-z / 2 + T + e, z / 2 - T - e] }); K.glue(M, a, b); K.glue(M, b, B.back, 'rest'); caps.push(a, b); if (p.pattern !== 'none') { const m = 2 * T + 5, q = G.bbox([D.box(a, -w / 2, w / 2, -z / 2, z / 2)]); if (K.pierce(M, a, [q[0] + m, q[1] + m, q[2] - m, q[3] - m], p.pattern, p.motif) && w > 4 * m && z > 4 * m) b.cuts.push(D.round(b, -w / 2 + m - 1, w / 2 - m + 1, -z / 2 + m - 1, z / 2 - m + 1, 2)); } }
      if (text.length) K.engrave(B.front, text.length === 1 ? text[0] : p.text.trim(), G.bbox([D.box(B.front, -w / 2 + T, w / 2 - T, T, body - T)]));
      // con "Apertura" le scatole escono in fila, ognuna col coperchio sollevato
      for (const q of [...all, ...caps]) { q.args = [i + 1]; q.ex = Kit.v3.mul(q.ex, .5); q.ex[1] += i * .55 + (caps.includes(q) ? .3 : 0); q.open = { m: [shift / big, (caps.includes(q) ? .22 * h - y : -y) / big, 0] }; } shift += w / 2 + (sets[i + 1] ? sets[i + 1][0] / 2 : 0) + 12;
      if (i) K.glue(M, sets[i - 1].B.bottom, B.bottom, 'rest'); sets[i].B = B; sets[i].D = D; sets[i].caps = caps;
    });
    sets.forEach((s, i) => { const key = 'b' + i; M.step('Scatola {0}', 'Monta il fondo e le quattro pareti: il numero resta all\'interno.', [{ part: s.B.bottom, dir: UP, bench: key }, ...s.D.walls(s.B, key)], [i + 1]); });
    if (shut) M.step('Coperchi', 'Incolla ogni bordo sotto il suo coperchio, ben centrato.', sets.flatMap((s, i) => s.caps.map(part => ({ part, dir: UP, bench: 'c' + i }))));
    M.step('Una dentro l\'altra', shut ? 'Parti dalla più grande: metti dentro la successiva e chiudi, dalla più piccola alla più grande.' : 'Parti dalla più grande e metti dentro le altre.', [...sets.map((s, i) => ({ part: s.B.bottom, dir: DN, bring: 'b' + i })), ...(shut ? sets.map((s, i) => ({ part: s.caps[0], dir: DN, bring: 'c' + i })).reverse() : [])]);
    return K.close(M, { size: sets[0].slice(0, 3), extra: [['Scatole', sets.length], ['Interno della più grande', [sets[0][0] - 2 * T, sets[0][2] - 2 * T, sets[0][1] - T * (shut ? 3 : 1)]], ['Interno della più piccola', (s => [s[0] - 2 * T, s[2] - 2 * T, s[1] - T * (shut ? 3 : 1)])(sets[sets.length - 1])]] });
  }
  return {
    id: 'annidate', page: 'box', ord: 15, name: 'Una nell\'altra', file: 'annidate', plate: '', view: [.6, .45], build,
    icon: '<path d="M3 5h24v20H3zM7 9h16v12H7zM11 13h8v4h-8z"/>',
    def: { ...K.FINGER, base: 'no', width: 160, depth: 160, height: 110, count: 4, space: 3, cap: true, play: .4, pattern: 'none', motif: 14, text: '' },
    fields: [{ t: 'Dimensioni esterne', f: [K.SIZE('width', 'Larghezza', 40, 1000, 400), K.SIZE('depth', 'Profondità', 40, 1000, 400), K.SIZE('height', 'Altezza', 25, 800, 300)] }, { t: 'Serie', f: [{ k: 'count', l: 'Numero di scatole', a: 2, b: 8 }, { k: 'space', l: 'Spazio fra una e l\'altra', u: 'mm', a: .5, b: 20, s: .5 }, { k: 'cap', l: 'Con coperchio', sw: 1 }, { k: 'play', l: 'Gioco del coperchio', u: 'mm', a: .1, b: 2, s: .05, when: p => p.cap }] }, K.J2,
      { t: 'Decorazioni', f: [{ k: 'pattern', l: 'Traforo dei coperchi', opts: K.PATTERNS, when: p => p.cap }, { k: 'motif', l: 'Misura del motivo', u: 'mm', a: 5, b: 60, when: p => p.cap && p.pattern !== 'none' && p.pattern !== 'window' }, { k: 'text', l: 'Scritta incisa', text: 1 }] }]
  };
})());
