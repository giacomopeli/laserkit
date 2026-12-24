// Torre per dadi: i dadi cadono su ripiani inclinati alternati, scendono lo scivolo e si fermano nella vaschetta.
Modelli.add((() => {
  const G = Geo, K = Scatole, V = Kit.v3, UP = [0, 1, 0];
  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), W = p.width, Dt = Math.max(p.depth, 1.8 * p.dice), pass = p.dice * 1.35, x0 = -W / 2 - T, x1 = -x0, len = Dt + 3 * T + p.trayD, z0 = -len / 2, zb = z0 + T, zf = zb + Dt, z1 = len / 2, wallH = Math.min(p.trayH, p.height * .4), sl = G.rad(32), tan = Math.tan(sl);
    // il pezzo inclinato: dal punto alto a al punto basso b (piano medio), infilato nei fianchi con le linguette
    const tilt = (id, name, args, a, b) => { const d = G.sub(b, a), L = G.len(d), e = G.unit(d), v = [0, e[1], e[0]], u = [1, 0, 0]; return { L, v, at: V.dot([0, a[1], a[0]], v), q: M.part({ id, name, args, group: 'div', frame: { o: [0, a[1], a[0]], u, v, n: V.cross(u, v) }, shape: [G.rect(x0, 0, x1, L)], ex: [0, .1, .15] }) }; };
    const need = T / 2 / Math.cos(sl), ya = T + need + .2 + Dt * tan + 1, ramp = tilt('ramp', 'Scivolo', [], [zb + T / 2 * Math.sin(sl) + .2, ya - T / 2 * Math.sin(sl) * tan], [zf, T + need + .3]);
    const e = Math.max(T + pass + need * 2, wallH + 2), H = Math.max(p.height, e + Math.max(6 * T, 40)), n0 = p.steps, room = H - 12 - ya - pass, drop = Dt * .62 * tan + T; let n = n0; while (n > 0 && room < n * drop + (n - 1) * pass * .75) n--; if (n < n0) M.notes.push(['Ripiani ridotti a {0}: la torre è bassa per dadi così grandi', n]);
    const S = { x0, x1, z0, z1, y0: 0, tops: { front: wallH, back: H, left: H, right: H }, cornerF: wallH, cornerB: H, profile: [[z0, 0], [z1, 0], [z1, wallH], [zf + T, wallH], [zf + T, H], [z0, H]], names: { front: 'Sponda della vaschetta' } }, B = D.shell(S), sides = [B.left, B.right];
    const face = D.plate({ id: 'face', name: 'Fronte della torre', group: 'wall', ax: 'z', at: zf + T / 2, inn: -1, a: [x0, x1], b: [e, H], ex: [0, .2, .35] }); for (const s of sides) D.join(face, s, 'y', K.fingers(e, H, p));
    const list = [ramp], step = n > 1 ? (room - n * drop) / (n - 1) : 0; for (let i = 0; i < n; i++) { const back = (n - 1 - i) % 2, y = H - 12 - i * (drop + (n > 1 ? step : 0)), run = Dt * .62, g = T / 2 * Math.sin(sl) + .2; list.push(tilt('step' + i, 'Ripiano {0}', [i + 1], back ? [zb + g, y] : [zf - g, y], back ? [zb + g + run, y - run * tan] : [zf - g - run, y - run * tan])); }
    for (const r of list) for (const s of sides) K.share(M, r.q, s, r.v, K.fill(r.at, r.at + r.L, K.tabs([[r.at + r.L * .12, r.at + r.L * .88]], p)));
    if (H > p.height) M.notes.push(['Torre alzata per dadi così grandi']);
    if (p.crown) for (const q of [face, B.back, ...sides]) { const a = q.ax === 'z' ? [x0, x1] : [z0, zf + T], m = Math.max(T + 3, 7), w = a[1] - a[0] - 2 * m, k = Math.max(1, Math.round(w / 18)) * 2 - 1, h = 7; for (let i = 0; i < k; i += 2) q.cuts.push(D.box(q, a[0] + m + w * i / k, a[0] + m + w * (i + 1) / k, H - h, H + 1)); }
    const text = (p.text || '').trim(), z = G.bbox([D.box(face, x0 + T + 3, x1 - T - 3, e + 6, H - (p.crown ? 10 : 3) - p.wall)]); if (text) K.engrave(face, text, z); if (p.pattern !== 'none') for (const q of [...(text ? [] : [face])]) if (!K.pierce(M, q, z, p.pattern, p.motif)) M.notes.push(['Poco spazio: in alcune lastre il traforo è stato tralasciato']);
    const it = (part, ...dir) => ({ part, dir }); M.step('Fondo e fianco', 'Appoggia il fondo sul tavolo e fissa il fianco sinistro.', [it(B.bottom, ...UP), it(B.left, 1, 0, 0)]); M.step('Ripiani', 'Infila scivolo e ripiani nelle fessure del fianco: si alternano, uno dal fronte e uno dal retro.', list.map(r => it(r.q, -1, 0, 0)));
    M.step('Pareti', 'Chiudi retro, fronte della torre e sponda, poi l\'altro fianco: ogni linguetta deve trovare la sua fessura.', [it(B.back, 0, 0, 1), it(face, 0, 0, -1), it(B.front, 0, 0, -1), it(B.right, -1, 0, 0)]);
    return K.close(M, { size: [x1 - x0, H, len], extra: [['Vaschetta', [W, p.trayD - T, wallH - T]], ['Passaggio più stretto', [Math.min(e - T - 2 * need, Dt * .38)]]] });
  }
  return {
    id: 'dadi', page: 'box', ord: 13, name: 'Torre per dadi', file: 'torre_dadi', plate: '', view: [.7, .35], build,
    icon: '<path d="M6 26V4h11v14h9v8zM6 9l8 4M17 13l-8 4M6 19l11 5"/>',
    def: { ...K.FINGER, base: 'no', width: 70, depth: 62, height: 200, trayD: 85, trayH: 28, dice: 22, steps: 2, crown: true, pattern: 'none', motif: 12, text: '' },
    fields: [{ t: 'Dimensioni', f: [{ k: 'dice', l: 'Dado più grande', u: 'mm', a: 10, b: 45, hint: 'I passaggi sono larghi almeno un terzo in più del dado.' }, K.SIZE('width', 'Larghezza interna', 40, 300, 150), K.SIZE('depth', 'Profondità della torre', 30, 200, 120), K.SIZE('height', 'Altezza', 110, 500, 320), K.SIZE('trayD', 'Profondità della vaschetta', 40, 300, 180), K.SIZE('trayH', 'Altezza della vaschetta', 12, 80, 60), { k: 'steps', l: 'Ripiani inclinati', a: 1, b: 5 }] }, K.J2,
      { t: 'Decorazioni', f: [{ k: 'crown', l: 'Merli in cima', sw: 1 }, { k: 'pattern', l: 'Traforo', opts: K.PATTERNS }, { k: 'motif', l: 'Misura del motivo', u: 'mm', a: 5, b: 60, when: p => p.pattern !== 'none' && p.pattern !== 'window' }, { k: 'text', l: 'Scritta incisa', text: 1 }] }]
  };
})());
