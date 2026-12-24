// Scatola inclinata: piano superiore in pendenza, chiuso su tutti i lati. Leggio, cruscotto, contenitore per comandi.
Modelli.add((() => {
  const G = Geo, K = Scatole, V = Kit.v3, UP = [0, 1, 0], DN = [0, -1, 0];
  function build(p) {
    const M = new Kit.Model(p), T = M.T, D = K.desk(M), out = p.measure === 'out' ? 2 * T : 0, W = p.width - out, Z = p.depth - out, x0 = -W / 2 - T, x1 = -x0, z0 = -Z / 2 - T, z1 = -z0, b = G.rad(p.slope), s = Math.sin(b), c = Math.cos(b), tan = s / c;
    // f: quota del piano medio del coperchio sul piano medio del fronte; il coperchio sale verso il retro
    const zf = z1 - T / 2, hin = Math.max(p.height, 4 * T), f = out ? hin + T / 2 * tan - T / 2 / c : T + Math.max(p.height, 2 * T) + T / 2 / c - T / 2 * tan, mid = z => f + (zf - z) * tan, tip = K.tip(T, s, c), yF = f + tip, yB = mid(z0 + T / 2) + tip, ow = T * (1 + s) / c;
    const pts = [[z0, 0], [z1, 0], [z1, mid(z1) + T / 2 / c], [z0, mid(z0) + T / 2 / c]], B = D.shell({ x0, x1, z0, z1, y0: 0, tops: { front: yF, back: yB, left: 9e3, right: 9e3 }, profile: pts });
    // coperchio: v risale la pendenza, dal fronte al retro
    const v = [0, s, -c], n = [0, c, s], L = (z1 - z0 - T) / c, o = [0, mid(zf), zf], top = M.part({ id: 'top', name: 'Piano inclinato', group: 'wall', frame: { o, u: [1, 0, 0], v, n }, shape: [G.rect(x0, -tip, x1, L + tip)], ex: [0, .4, .1], flip: true });
    const at = V.dot(o, v), fz = { ...p, finger: Math.max(p.finger, ow) }; for (const w of [B.left, B.right]) K.share(M, w, top, v, K.fingers(at - T / 2 * tan, at + L, p).map(([a, e, k]) => [a, e, 1 - k]), { ext: 3 * T });
    for (const w of [B.front, B.back]) K.share(M, w, top, [1, 0, 0], K.fingers(x0, x1, fz), { ext: 2 * ow, miter: 1 });
    // apertura nel piano, fori per pulsanti, passaggio del cavo
    const e = T + ow + p.wall, zone = [x0 + T + e, e, x1 - T - e, L - e]; let low = zone[1] + (p.ledge ? Math.max(0, Math.max(e, 8) + T / 2 + 6 - zone[1]) : 0);
    if (p.keys) { const r = p.keyD / 2, w = zone[2] - zone[0], n = Math.max(1, Math.min(p.keyN, Math.floor((w + p.wall) / (2 * r + p.wall)))), y = low + r; if (n < p.keyN || y + r > zone[3]) M.notes.push(['Fori per i pulsanti ridotti allo spazio disponibile']); if (y + r <= zone[3]) for (let i = 0; i < n; i++) top.cuts.push(G.circle([w * ((i + .5) / n - .5), y], r)); low += 2 * r + Math.max(8, p.wall * 2); }
    if (p.window) { const w = Math.min(p.winW, zone[2] - zone[0]), h = Math.min(p.winH, zone[3] - low); if (h > 6) { const y = low + (zone[3] - low - h) / 2; top.cuts.push(G.roundRect(-w / 2, y, w / 2, y + h, 1.5)); } else M.notes.push(['Non c\'è posto per l\'apertura nel piano']); }
    if (p.ledge) { const h = p.ledgeH, lip = M.part({ id: 'lip', name: 'Listello d\'appoggio', group: 'wall', frame: { o: V.add(o, V.add(V.mul(v, Math.max(e, 8)), V.mul(n, T / 2 + h / 2))), u: [1, 0, 0], v: V.mul(n, -1), n: v }, shape: [G.rect(x0 + 4, -h / 2, x1 - 4, h / 2)], ex: [0, .6, .2] }); K.glue(M, top, lip); M.lip = lip; }
    if (p.cable) { const r = Math.min(p.cableD / 2, (yB - T) / 3); B.back.cuts.push(D.disc(B.back, 0, T + r + p.wall + 2, r)); }
    const text = (p.text || '').trim(); if (text) K.engrave(B.front, text, G.bbox([D.box(B.front, x0 + 2 * T, x1 - 2 * T, T + 1, f - T)]));
    M.step('Fondo', 'Appoggia il fondo sul tavolo, con il numero verso l\'alto.', [{ part: B.bottom, dir: UP }]); M.step('Pareti', 'Chiudi le quattro pareti: il numero resta all\'interno. Controlla che gli angoli siano a squadra prima che la colla asciughi.', D.walls(B));
    M.step('Piano inclinato', 'Cala il piano dall\'alto, perpendicolare alla pendenza, premendo le dita su tutti i lati.', [{ part: top, dir: V.mul(n, -1), free: true }]); if (M.lip) M.step('Listello', 'Incolla il listello in basso sul piano: ferma libri e fogli.', [{ part: M.lip, dir: V.mul(n, -1) }]);
    return K.close(M, { size: [W + 2 * T, mid(z0) + T / 2 / c, Z + 2 * T], extra: [['Interno', [W, Z]], ['Piano utile', [W, L]], ['Altezza dietro', [mid(z0) + T / 2 / c]]] });
  }
  const pre = (width, depth, height, slope, o = {}) => ({ measure: 'in', width, depth, height, slope, window: false, keys: false, ledge: false, cable: false, ...o });
  const PRE = { book: pre(300, 220, 25, 25, { ledge: true }), control: pre(180, 110, 30, 20, { window: true, winW: 72, winH: 25, keys: true, keyN: 4, keyD: 12, cable: true }), arcade: pre(400, 220, 50, 10, { keys: true, keyN: 8, keyD: 30, cable: true }), tablet: pre(260, 150, 15, 40, { ledge: true }) };
  return {
    id: 'leggio', page: 'box', ord: 12, name: 'Inclinata', file: 'inclinata', plate: 'MENU', view: [.6, .42], build,
    icon: '<path d="M3 24V17L20 7h7v17zM3 17h17M20 7v17"/>',
    def: { ...K.FINGER, base: 'no', measure: 'in', width: 180, depth: 120, height: 30, slope: 20, ledge: false, ledgeH: 12, window: false, winW: 70, winH: 40, keys: false, keyN: 4, keyD: 12, cable: false, cableD: 10, text: '' },
    fields: [
      { t: 'Modelli pronti', f: [{ k: 'ready', l: 'Parti da', preset: PRE, names: { book: 'Leggio', control: 'Scatola con schermo e pulsanti', arcade: 'Pulsantiera', tablet: 'Appoggio per tablet' }, menu: 1 }] },
      { t: 'Dimensioni', f: [{ k: 'measure', l: 'Le misure sono', seg: [['in', 'Interne'], ['out', 'Esterne']] }, K.SIZE('width', 'Larghezza', 50, 1000, 450), K.SIZE('depth', 'Profondità', 50, 800, 350), K.SIZE('height', 'Altezza davanti', 10, 400, 150), { k: 'slope', l: 'Pendenza', u: '°', a: 5, b: 45 }] },
      { t: 'Piano inclinato', f: [{ k: 'ledge', l: 'Listello per libri', sw: 1 }, { k: 'ledgeH', l: 'Altezza del listello', u: 'mm', a: 5, b: 40, when: p => p.ledge }, { k: 'window', l: 'Apertura per uno schermo', sw: 1 }, { k: 'winW', l: 'Larghezza dell\'apertura', u: 'mm', a: 10, b: 400, when: p => p.window }, { k: 'winH', l: 'Altezza dell\'apertura', u: 'mm', a: 8, b: 300, when: p => p.window }, { k: 'keys', l: 'Fori per pulsanti', sw: 1 }, { k: 'keyN', l: 'Numero di fori', a: 1, b: 12, when: p => p.keys }, { k: 'keyD', l: 'Diametro del foro', u: 'mm', a: 4, b: 60, s: .5, when: p => p.keys }] },
      { t: 'Dettagli', f: [{ k: 'cable', l: 'Foro per il cavo dietro', sw: 1 }, { k: 'cableD', l: 'Diametro del foro', u: 'mm', a: 4, b: 40, s: .5, when: p => p.cable }, { k: 'text', l: 'Scritta incisa', text: 1 }] }, K.J2]
  };
})());
