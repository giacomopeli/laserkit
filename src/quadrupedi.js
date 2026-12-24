// Dinosauri a quattro zampe: colonna di lato, costole e vertebre di traverso, quattro zampe infilate in due cinture.
// Ogni animale dà le sue proporzioni (A), in frazioni della lunghezza del modello; la testa la costruisce lui (A.head).
// Coordinate locali: x avanti dall'anca, y in alto; la retta x è quella che unisce anca e spalla.
const Quadrupedi = (() => {
  const G = Geo, { mix, clamp, rad, smooth } = G;
  const loop = r => [...r, r[0]];

  function build(p, withBase, A, plate) {
    const M = new Kit.Model(p), T = p.T, wall = p.wall, cr = p.crouch / 100, st = p.stride / 100 * A.step, { hind: HL, fore: FL, xs, j } = A;

    /* ---- Altezze di anca e spalla dalle zampe, inclinazione del corpo ---- */
    const height = (L, c) => { const D = (L.F + L.B) * (.965 - c * .2); return L.pad + Math.sqrt(Math.max(1e-6, D * D - st * st)); };
    const hipY = height(HL, cr * (A.hindCrouch ?? 1)), shY = height(FL, cr), ph = Math.asin(clamp((shY - hipY) / xs, -.45, .45)), spin = v => G.rot(v, ph), world = v => { const w = spin(v); return [w[0], w[1] + hipY]; };

    /* ---- Linea della colonna, dalla punta della coda alla nuca ---- */
    const tl = A.tail * p.tail / 100, tailPts = cv => [1, .84, .66, .48, .3, .14].map(t => G.rot([-tl * t * mix(1, Math.cos(cv), t), j + tl * Math.sin(cv) * Math.pow(t, 1.7) - A.droop * tl * Math.sin(Math.PI * t)], -ph * (A.tailLevel || 0) * Math.min(1, t * 1.6), [0, j]));   // la coda può restare più orizzontale del dorso
    let cv = rad(p.tailCurve); while (Math.min(...tailPts(cv).map(v => world(v)[1])) < A.tailLow && cv < rad(45)) cv += rad(1);   // la coda non tocca terra
    if (cv > rad(p.tailCurve) + .01) M.notes.push(['Coda alzata a {0}°: altrimenti toccherebbe terra', Math.round(cv * 180 / Math.PI)]);
    const pts = [...tailPts(cv), [0, j], ...A.back, [xs, A.js]], nb = [xs + A.nb[0], A.js + A.nb[1]], KU = A.K; pts.push(nb);
    const neckOf = nk => { let q = nb; const out = A.neckDirs.map((d, i, a) => (q = G.add(q, G.rot(d, nk * (i + 1) / a.length)))); return { out, q, skullA: rad(A.skull0) + nk * A.headK + ph }; };
    const lowHead = ({ q, skullA }) => Math.min(...A.lowPts.map(v => G.add(world(q), G.rot([(v[0] - A.o[0]) * KU, (v[1] - A.o[1]) * KU], skullA))[1]));
    let nk = rad(p.neck); while (lowHead(neckOf(nk)) < A.headLow && nk < rad(40)) nk += rad(1);   // il cranio non tocca terra
    if (nk > rad(p.neck) + .01) M.notes.push(['Testa alzata a {0}°: altrimenti toccherebbe terra', Math.round(nk * 180 / Math.PI)]);
    const NK = neckOf(nk), q = NK.q, skullA = NK.skullA; pts.push(...NK.out);
    const snoutU = G.add(world(q), G.rot([(A.snout[0] - A.o[0]) * KU, (A.snout[1] - A.o[1]) * KU], skullA)), S = p.length / (snoutU[0] - world(pts[0])[0]), K = KU * S;
    const body = (x, y) => G.mul(world([x, y]), S), bs = v => v.map(k => body(k[0], k[1])), w = k => k * S;
    const line = G.spline(pts.map(v => body(...v)), false, .8), cum = G.measure(line), Ltot = cum[cum.length - 1];
    const tOf = x => { let b = 0, m = 9e9; const c = body(x, j), ax = spin([1, 0]); line.forEach((v, i) => { const d = Math.abs(G.dot(G.sub(v, c), ax)); if (d < m) { m = d; b = i; } }); return cum[b] / Ltot; };
    const tHip = tOf(0), tNeck = tOf(nb[0]), tLo = tOf(-.12), tHi = tOf(xs + .12);
    const tAt = xw => { let b = 0, m = 9e9; line.forEach((v, i) => { const t = cum[i] / Ltot; if (t < tLo || t > tHi) return; const d = Math.abs(v[0] - xw); if (d < m) { m = d; b = i; } }); return cum[b] / Ltot; };   // punto della colonna sopra una x del mondo
    const half = t => (t < tHip ? mix(Math.max(.0045, T * .45 / S), A.thick, Math.pow(t / tHip, .8)) : t < tNeck ? A.thick : mix(A.thick, A.neckThick, (t - tNeck) / (1 - tNeck))) * S;

    /* ---- Cinture, costole, vertebre ---- */
    const hx = Math.max(.026, (T * 1.5 + wall * 1.2 + .008 * S) / S), gap = T + wall + 2 + .012 * S, r0 = body(hx, 0)[0] + gap, r1 = body(xs - hx, 0)[0] - gap;   // costole fra le cinture, in x del mondo
    const nMax = Math.max(2, Math.floor((r1 - r0) / (T * 2 + wall)) + 1), nR = Math.min(p.ribs, nMax);
    if (nR < p.ribs) M.notes.push(['{0} costole: di più non ci starebbero', nR]);
    const x0w = body(0, 0)[0], x1w = body(xs, 0)[0], ribXw = Array.from({ length: nR }, (_, i) => mix(r0, r1, nR > 1 ? i / (nR - 1) : .5)), ribX = ribXw.map(x => (x - x0w) / (x1w - x0w) * xs);
    const bw = Math.max(.0078 * S, wall * .85), ribW = x => A.ribW(x / xs) * S, zl = Math.max(...ribX.map(ribW)) + bw + T / 2 + Math.max(2, .006 * S);
    let tA = tOf(-hx - .04); const gx = body(-hx, 0)[0], tailT = [];
    for (let k = 0; k < 60; k++) { const { p: c, d } = G.at(line, tA, cum), n = G.perp(d), ext = half(tA) + Math.max(.0075 * S, wall + .6) + 1; if (gx - c[0] - T - Math.abs(n[0]) * ext > 1) break; tA -= .004; }   // la prima vertebra inclinata non tocca la cintura
    let tB = .08; while (2 * half(tB) < Math.max(2.1 * T, 2.6 * wall) && tB < tA) tB += .01;
    const nT = Math.min(p.tailRibs, Math.max(1, Math.floor((tA - tB) * Ltot / (T * 2 + wall)) + 1)); if (nT < p.tailRibs) M.notes.push(['{0} vertebre di coda: di più non ci starebbero', nT]);
    for (let i = 0; i < nT; i++) tailT.push(nT > 1 ? mix(tA, tB, Math.pow(i / (nT - 1), .95)) : tA);
    const n0 = tOf(xs + hx + .035), neckT = (1 - n0) * Ltot > 6 * (T + wall) ? [.12, .45, .78].map(k => mix(n0, 1 - .02 * S / Ltot, k)) : [mix(n0, 1, .5)];
    const zs = Math.max(A.zs * S, T * 1.5 + 4);       // distanza dei lati del cranio dalla mezzeria

    /* ---- Testa: centro del cranio nella colonna, il resto lo aggiunge l'animale ---- */
    const so = G.at(line, 1, cum).p, sk = (x, y) => G.add(so, G.rot([(x - A.o[0]) * K, (y - A.o[1]) * K], skullA)), sv = v => v.map(k => sk(k[0], k[1]));
    const hu = G.rot([0, 1], skullA), C = { M, p, S, K, T, wall, sk, sv, hu, hu3: [...hu, 0], zs, skullA, line, cum, body, w, loop, tHip, tNeck };
    const head = A.head(C);

    /* ---- Colonna vertebrale ---- */
    const upOf = (t, lean) => G.rot(G.perp(G.at(line, t, cum).d), -rad(lean));
    const tops = [...(A.ribsBelow ? [] : ribXw.map(x => ({ t: tAt(x), d: [0, 1] }))), ...tailT.map(t => ({ t, d: upOf(t, 0) })), ...neckT.map((t, i) => ({ t, d: upOf(t, 4 + 9 * i) }))];
    let spine = G.union(G.strip(line, t => half(t)), head.center);
    if (A.back3) {                                // ornamenti sul dorso, lontani dalle fessure dall'alto
      const orn = A.back3({ ...C, half, Ltot, tops, tOf, xs }); if (orn.length) {
        const band = ({ t, d }) => { const c = G.at(line, t, cum).p, n = G.perp(d), r = T / 2 + p.gap + 1.2; return [G.add(c, G.add(G.mul(n, -r), G.mul(d, -w(.3)))), G.add(c, G.add(G.mul(n, r), G.mul(d, -w(.3)))), G.add(c, G.add(G.mul(n, r), G.mul(d, w(.4)))), G.add(c, G.add(G.mul(n, -r), G.mul(d, w(.4))))]; };
        const cut = G.diff(orn, G.merge(tops.map(band)).map(r => G.area(r) < 0 ? r.slice().reverse() : r)), core = G.offset(G.strip(line, t => half(t)), .3);
        spine = G.union(spine, cut.filter(r => G.area(r) > 0 && G.areaOf(G.inter([r], core)) > .5));
      }
    }
    spine = G.fillet(spine, w(.003));
    const col = M.part({ id: 'spine', name: 'Colonna e centro del cranio', group: 'spine', frame: M.side(0), shape: spine, marks: p.details ? head.centerMarks || [] : [], ex: [0, .12, 0] });

    /* ---- Cinture: due traverse dietro e due davanti, reggono zampe e colonna ---- */
    const gb = Math.max(.017 * S, T + wall), br = Math.max(.0135 * S, T / 2 + wall + .8), zo = zl + T / 2 + Math.max(wall + 1.5, .012 * S);
    const girdle = (x, id, name) => {
      const P = body(x, 0), tg = tAt(P[0]), sp = G.at(line, tg, cum).p, top = sp[1] - P[1] + half(tg) + Math.max(.008 * S, wall + .6);
      const s = G.fillet(G.union([G.roundRect(-zo, -gb, zo, gb, gb * .8)], [G.roundRect(-br, -gb, br, top, br * .7)], G.merge([[[-zo * .75, 0], [zo * .75, 0], [br, Math.min(top * .8, gb * 2.4)], [-br, Math.min(top * .8, gb * 2.4)]]])), Math.min(w(.006), 3));
      return M.part({ id, name, group: 'hip', frame: M.across(P, [0, 1]), shape: s, ex: [0, 0, 0] });
    };
    const girdles = [girdle(-hx, 'hip0', 'Traversa posteriore del bacino'), girdle(hx, 'hip1', 'Traversa anteriore del bacino'), girdle(xs - hx, 'sh0', 'Traversa posteriore delle spalle'), girdle(xs + hx, 'sh1', 'Traversa anteriore delle spalle')];

    /* ---- Zampe: anca o spalla, due ossa e il piede; il ginocchio va avanti, il gomito indietro ---- */
    const s2 = u => [u[0] * S, u[1] * S], legs = [];
    const leg = (L, x0, fwd, sd, back) => {
      const J = world([x0, 0]), foot = [J[0] + (fwd ? st : -st), L.pad], v = G.sub(foot, J), D = Math.min(G.len(v), (L.F + L.B) * .995), an = Math.atan2(v[1], v[0]);
      const kn = Math.acos(clamp((L.F * L.F + D * D - L.B * L.B) / (2 * L.F * D), -1, 1)), knee = G.add(J, [L.F * Math.cos(an + (back ? -kn : kn)), L.F * Math.sin(an + (back ? -kn : kn))]), ank = G.add(J, G.mul(G.unit(v), D)).map((c, i) => i ? Math.max(c, L.pad) : c);
      const bone = (a, b, e0, m, e1, bow = 0) => { const n = G.perp(G.sub(b, a)), c = G.add(G.lerp(a, b, .5), G.mul(n, bow)); return G.strip(G.spline([s2(a), s2(c), s2(b)], false, .8), t => w(m + (e0 - m) * Math.pow(Math.max(0, 1 - t / .36), 1.7) + (e1 - m) * Math.pow(Math.max(0, (t - .68) / .32), 1.6))); };
      const gm = Math.max(.012, (wall + T) / S), top = G.merge([G.spline(bs([[x0 - hx - gm, -.034], [x0 - hx - gm * 1.1, .016], [x0 - hx * .4, L.blade], [x0 + hx * .4, L.blade], [x0 + hx + gm * 1.1, .016], [x0 + hx + gm, -.034], [x0, -.05]]), true)]);
      const [w0, wm, w1] = L.w, upper = bone(J, knee, w0, wm, w1, back ? -.012 : .012), lower = bone(knee, ank, w1, wm * .9, w1 * .9);
      const fx = ank[0], pad = [G.roundRect((fx - L.toe * .45) * S, 0, (fx + L.toe * .55) * S, (L.pad + w1 * .4) * S, L.pad * .5 * S)];
      const toes = [0, 1, 2].map(i => G.circle(s2([fx + L.toe * (.38 + i * .06), L.pad * (.35 + i * .12)]), w(L.pad * .45)));
      let s = G.union(top, upper, lower, pad, G.merge(toes)); s = G.inter(G.soften(G.fillet(s, w(.005)), Math.min(.0022 * S, .8)), [G.rect(-5 * S, 0, 5 * S, 5 * S)]);
      const mk = [], ln = (a, b, t0, t1, o) => { const n = G.unit(G.perp(G.sub(b, a))); mk.push([G.add(G.lerp(a, b, t0), G.mul(n, o)), G.add(G.lerp(a, b, t1), G.mul(n, o * .8))].map(s2)); };
      mk.push(loop(G.circle(s2(J), w(w0 * .9), w(w0 * .9), .03))); ln(J, knee, .3, .74, w0 * .25); ln(knee, ank, .25, .8, -wm * .25); ln(knee, ank, .25, .8, wm * .3);
      for (let i = 0; i < 3; i++) mk.push([s2([fx + L.toe * (.05 + i * .16), L.pad * 1.1]), s2([fx + L.toe * (.15 + i * .16), L.pad * .25])]);
      const names = back ? ['Zampa anteriore sinistra', 'Zampa anteriore destra'] : ['Zampa posteriore sinistra', 'Zampa posteriore destra'];
      const q = M.part({ id: (back ? 'fore' : 'hind') + (sd > 0 ? 'L' : 'R'), name: names[sd > 0 ? 0 : 1], group: 'leg', frame: M.side(sd * zl), flip: sd < 0, shape: s, marks: p.details ? mk : [], ex: [0, -.02, sd * .2], foot: fx * S, sd });
      legs.push(q); return q;
    };
    const hindL = [leg(HL, 0, true, 1, false), leg(HL, 0, false, -1, false)], foreL = [leg(FL, xs, false, 1, true), leg(FL, xs, true, -1, true)];

    /* ---- Costole, vertebre di coda e di collo ---- */
    const ribs = [], tails = [], necks = [], block = (h, r) => G.roundRect(-r, -h * .8, r, h + Math.max(.0075 * S, wall + .6), r * .7), under = (h, r) => G.roundRect(-r, -h - Math.max(.0075 * S, wall + .6), r, h * .9, r * .7);
    const ground = t => G.at(line, t, cum).p[1] - Math.max(.035 * S, (FL.pad + .02) * S);
    ribX.forEach((x, i) => {
      const t = tAt(ribXw[i]), c = G.at(line, t, cum).p, h = half(t), W = ribW(x), H = Math.min(A.ribH(x / xs) * S, ground(t)), y0 = Math.max(h + wall * .5 - bw * .6, 0);
      const side = k => G.strip(G.spline([[0, y0], [k * W * .45, y0 - .002 * S], [k * W * .88, -.02 * S], [k * W, -H * .45], [k * W * .9, -H * .75], [k * W * .55, -H * .97]], false, .7), u => mix(bw, bw * .58, smooth(.45, 1, u)));
      const s = G.fillet(G.union(side(1), side(-1), [A.ribsBelow ? under(h, br) : block(h, br)]), Math.min(w(.006), 3));
      ribs.push(M.part({ id: 'rib' + i, name: 'Costola {0}', args: [i + 1], group: 'rib', frame: M.across(c, [0, 1]), shape: s, up: [0, 1, 0], ex: [0, .12, 0], more: .17 }));
    });
    tailT.forEach((t, i) => {
      const h = half(t), k = i / Math.max(1, nT - 1), W = Math.max(Math.min(mix(A.tailW, .016, Math.pow(k, .85)) * S, zl - T / 2 - 3 - .005 * S), br + 1.5), e = Math.max(mix(.0075, .0045, k) * S, wall * .6), d = upOf(t, 0);
      let s = G.fillet(G.union(G.strip(G.spline([[-W, -h * .25], [-W * .5, h * .3], [0, h * .5], [W * .5, h * .3], [W, -h * .25]], false, .7), u => e * (1 + .35 * Math.sin(Math.PI * u))), [block(h, Math.max(br * mix(1, .8, k), T / 2 + wall))]), Math.min(w(.005), 2.5));
      const last = i === nT - 1 && A.tailEnd; if (last) s = A.tailEnd({ ...C, h, W, e, block: block(h, Math.max(br * .8, T / 2 + wall)) });
      tails.push(M.part({ id: 'tail' + i, name: last ? A.tailEndName : 'Vertebra di coda {0}', args: [i + 1], group: 'tail', frame: M.across(G.at(line, t, cum).p, d), shape: s, up: [...d, 0], ex: [0, .12, 0], more: .1 }));
    });
    neckT.forEach((t, i) => {
      const h = half(t), d = upOf(t, 4 + 9 * i), e = Math.max(.0065 * S, wall * .7), W = Math.max(br + 1, Math.min(mix(A.neckW, A.neckW * .7, i / 2) * S, zl - T / 2 - 3, i ? zs - T / 2 - 1.2 - e : 1e9));
      const s = G.fillet(G.union(G.strip(G.spline([[-W, -h * .55], [-W * .7, 0], [0, h * .5], [W * .7, 0], [W, -h * .55]], false, .7), e), [block(h, br)]), Math.min(w(.005), 2.5));
      necks.push(M.part({ id: 'neck' + i, name: 'Vertebra del collo {0}', args: [i + 1], group: 'neck', frame: M.across(G.at(line, t, cum).p, d), shape: s, up: [...d, 0], ex: [0, .12, 0], more: .1 }));
    });

    /* ---- Incastri ---- */
    const up3 = [0, 1, 0], down3 = [0, -1, 0];
    girdles.forEach((g, i) => { for (const l of i < 2 ? hindL : foreL) M.lap(l, g, up3); M.lap(g, col, up3); });
    for (const r of A.ribsBelow ? ribs : []) M.lap(r, col, up3);
    for (const r of [...(A.ribsBelow ? [] : ribs), ...tails, ...necks]) M.lap(col, r, r.up, { clear: .03 * S });
    const headSteps = head.parts(col);

    let base = null;
    if (withBase) { const xs2 = legs.map(l => l.foot), cx = (Math.min(...xs2) + Math.max(...xs2)) / 2, hw = Math.max((Math.max(...xs2) - Math.min(...xs2)) / 2 + .1 * S, .2 * S); base = Modelli.stand(M, { text: plate, box: [cx - hw, -zl - .06 * S, cx + hw, zl + .035 * S], feet: legs.map(l => ({ part: l, x: l.foot, h: Math.max(.028 * S, T * 2), root: 1 })) }); }

    /* ---- Montaggio ---- */
    const it = (a, d) => a.map(part => ({ part, dir: d || Kit.v3.mul(part.up, -1) }));
    M.step('Cinture', 'Tieni in piedi le quattro traverse: due sotto il bacino e due sotto le spalle.', it(girdles, down3));
    M.step('Zampe', 'Spingi dal basso le zampe nelle fessure esterne delle traverse: le posteriori dietro, le anteriori davanti.', it(legs, up3));
    M.step('Colonna', 'Cala la colonna dall\'alto nelle fessure centrali delle quattro traverse.', it([col], down3));
    M.step('Costole', A.ribsBelow ? 'Spingi le costole dal basso sulla colonna, fra le zampe, in ordine di numero.' : 'Infila le costole dall\'alto, in ordine di numero.', A.ribsBelow ? it(ribs, up3) : it(ribs));
    if (base) M.step('Base', 'Infila le linguette dei piedi nelle fessure della base, finché i piedi appoggiano.', [{ part: base, dir: [0, 1, 0] }]);
    M.step('Coda', 'Infila le vertebre della coda in ordine di grandezza: la più larga va vicino al bacino.', it(tails));
    M.step('Collo', 'Infila le vertebre del collo, partendo dal basso.', it(necks));
    for (const s of headSteps) M.step(s.title, s.text, s.items);
    M.unit = S; return M.finish();
  }
  return { build };
})();
