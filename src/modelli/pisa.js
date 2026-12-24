// Torre di Pisa (1372): 56 m, 15,5 di diametro alla base, sei logge fra il pianterreno e la cella campanaria, inclinata di circa 4 gradi.
// Lame verticali disposte a raggiera, ognuna con le sue colonne, infilate di lato nei solai rotondi.
Modelli.add((() => {
  const G = Geo, K = Monumenti, V = Kit.v3, { mix } = G, { DETAIL, HEIGHT } = K;

  function build(p) {
    const M = K.start(p, H => H, (T, w) => 36 * T + 38 * w), { T, wall, H } = M, f = H / 56, R = M.rich, m = wall + .3, tilt = G.rad(p.lean), s = Math.sin(tilt), c = Math.cos(tilt);
    const turn = ([x, y, z]) => [x * c + y * s, -x * s + y * c, z];   // la torre pende verso destra, guardandola di fronte
    const out = 7.7 * f, rim = out + Math.max(.45 * f, .8), cw = Math.max(1.15 * f, wall + .15), bellR = 5.7 * f, most = Math.floor(2 * Math.PI * 4 * f / (T + wall + .4)), n = Math.min([13, 17, 21][R], most - 1 + most % 2), ri = Math.max(2.9 * f, n * (T + .8) / (2 * Math.PI));
    // lame in numero dispari: dietro ogni vuoto c'è una lama, e la torre non resta trasparente
    const floors = [11, ...Array.from({ length: 6 }, (_, i) => 11 + 6 * (i + 1))].map(v => v * f), top = 55.2 * f - T, levels = [...floors, top];

    /* ---- Lame ---- */
    const holes = [], loggia = (y0, y1, a, b) => holes.push(K.arch((a + b) / 2, y0 + T / 2 + m, b - a, y1 - y0 - T - 2 * m, .8));
    floors.slice(0, -1).forEach((y, i) => loggia(y, floors[i + 1], Math.max(5.2 * f, ri + m + 1), out - cw)); loggia(floors[6], top, ri + m + .5, bellR - Math.max(cw, m));
    const door = K.arch(mix(ri, out, .56), 2.2 * f, (out - ri) * .4, 6.8 * f), y6 = floors[6] + T / 2, body = [[ri, -out * s - 6], [out, -out * s - 6], [out, y6], [bellR, y6], [bellR, top + T / 2 + 1.2 * f], [ri, top + T / 2 + 1.2 * f]], foot = G.rect(out - 1, -out * s - 6, out + .5 * f, 1.1 * f);
    // alle quote dei solai la lama sporge fino al bordo, così la cornice non resta interrotta
    const shape = G.diff(G.merge([body, foot, ...floors.map(y => G.rect(out - 1, y - T / 2, rim, y + T / 2)), G.rect(bellR - 1, top - T / 2, bellR + rim - out, top + T / 2)]), [...holes, door]);
    const fins = Array.from({ length: n }, (_, i) => { const a = (i + .5) * 2 * Math.PI / n, d = [Math.cos(a), 0, Math.sin(a)], u = turn(d), v = turn([0, 1, 0]), q = M.part({ id: 'fin' + i, name: 'Lama {0}', args: [i + 1], group: 'wall', frame: { o: [0, 0, 0], u, v, n: V.cross(u, v) }, shape, ex: V.mul(d, .35) }); q.out = u; return q; });
    const discs = levels.map((y, i) => { const last = i === levels.length - 1, r = last ? bellR + rim - out : rim, o = turn([0, y, 0]); const q = M.part({ id: 'disc' + i, name: last ? 'Tetto della cella' : 'Solaio {0}', args: [i + 1], group: 'floor', flip: true, frame: { o, u: turn([1, 0, 0]), v: [0, 0, -1], n: turn([0, 1, 0]) }, shape: [G.circle([0, 0], r)], ex: [0, y / H * .5, 0] }); return q; });
    // sotto la cella le lame rientrano: lì la fessura della lama è più corta, per lasciare legno a sufficienza
    discs.forEach((d, i) => { for (const q of fins) M.lap(d, q, q.out, { f: i === 6 ? (mix(ri, bellR, .4) - ri) / (rim - ri) : .5 }); });

    /* ---- Base: le lame vi entrano in verticale ---- */
    const text = this.plate, base = K.ground(M, { a: out + Math.max(H * s * .12, 1) + 1.5 * f, b: out + 1.5 * f, text, m: 1.4 }), ped = (ri + out) / 2, w = (out - ri) * .5;
    for (const q of fins) { const t = (-T / 2 - q.frame.u[1] * ped) / q.frame.v[1], hit = Kit.to3(q.frame, [ped, t]); K.peg(M, q, base, 0, w, -1, { dir: V.unit([q.frame.u[0], 0, q.frame.u[2]]), at: hit }); }
    base.ex = [0, -.15, 0];

    M.step('Prima lama', 'Appoggia una lama sul tavolo: farà da guida per tutti i solai.', [{ part: fins[0], dir: [0, 0, 1] }]);
    M.step('Solai', 'Infila gli otto solai nelle fessure della lama, tutti fino in fondo. Il più piccolo va in cima.', discs.map(part => ({ part, dir: fins[0].out })));
    M.step('Lame', 'Infila le altre lame di lato, una alla volta, cominciando da quella opposta alla prima: ognuna entra in tutti i solai insieme.', [...fins.slice(1)].sort((a, b) => V.dot(a.out, fins[0].out) - V.dot(b.out, fins[0].out)).map(part => ({ part, dir: V.mul(part.out, -1) })));
    M.step('Base', 'Capovolgi la torre e infila la base sulle linguette. Rimessa in piedi, la torre pende dalla parte giusta.', [{ part: base, dir: K.UP }]);
    return K.finish(M);
  }

  return {
    id: 'pisa', name: 'Torre di Pisa', file: 'torre_di_pisa', plate: 'TORRE DI PISA', ord: 9, based: true, build, view: [.25, .14],
    icon: '<g transform="rotate(7 15 25)"><path d="M10.500 25V7h9v18M9.500 21h11M9.500 17.500h11M9.500 14h11M9.500 10.500h11M9.500 7h11M12 7V3h6v4M11.500 3h7M13.500 21v-3.500M16.500 21v-3.500M13.500 17.500V14M16.500 17.500V14M13.500 14v-3.500M16.500 14v-3.500M13.500 10.500V7M16.500 10.500V7"/></g><path d="M5 26h20"/>',
    def: { height: 280, lean: 4, rich: 'mid', text: '' },
    fields: [{ t: 'Dimensioni', f: [HEIGHT(150, 800, 600), { k: 'lean', l: 'Inclinazione della torre', u: '°', a: 0, b: 8, s: .5, hint: 'La torre vera pende di circa 4 gradi.' }] }, { t: 'Dettagli', f: [DETAIL] }]
  };
})());
