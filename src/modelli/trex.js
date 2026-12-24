// T-Rex: scheletro da museo. Le misure delle sagome sono frazioni della lunghezza del modello.
Modelli.add((() => {
  const G = Geo, { mix, clamp, rad, smooth } = G;
  const POSES = { walk: { pitch: 5, neck: 10, stride: 60, crouch: 10 }, hunt: { pitch: -5, neck: -15, stride: 95, crouch: 45 }, roar: { pitch: 20, neck: 32, stride: 30, crouch: 0 } };

  function build(p, withBase) {
    const M = new Kit.Model(p), T = p.T, wall = p.wall, ph = rad(p.pitch);

    /* ---- Linea della colonna, dalla punta della coda alla nuca ---- */
    const tl = .5 * p.tail / 100, cv = rad(p.tailCurve), pts = [];
    for (const t of [1, .84, .66, .48, .3, .14]) pts.push([-tl * t * mix(1, Math.cos(cv), t), .03 + tl * Math.sin(cv) * Math.pow(t, 1.9) - .012 * Math.sin(Math.PI * t)]);
    pts.push([0, .031], [.09, .043], [.175, .044], [.245, .042]);
    const nb = [.285, .054], nk = rad(p.neck); pts.push(nb);
    let q = nb, dirs = [[.026, .030], [.020, .036], [.028, .026]]; dirs.forEach((d, i) => { q = G.add(q, G.rot(d, nk * (i + 1) / 3)); pts.push(q); });
    const skullA = rad(-4 + p.neck * .35) + ph * .35, K1 = .2;
    const spin = v => G.rot(v, ph), snout = G.add(spin(q), G.rot([K1 * 1.01, -.02], skullA)), tip = spin(pts[0]);
    const S = p.length / (snout[0] - tip[0]), K = K1 * S;

    /* ---- Zampe: altezza dell'anca e passo ---- */
    const F = .118, B = .116, A = .078, sole = .0115, st = p.stride / 100 * .13, hip = .268 - p.crouch / 100 * .07 - st * st * 1.1;
    const body = (x, y) => { const v = spin([x, y]); return [v[0] * S, (v[1] + hip) * S]; };
    const up = [-Math.sin(ph), Math.cos(ph)], up3 = [...up, 0], down3 = [-up[0], -up[1], 0];
    const line = G.spline(pts.map(v => body(...v)), false, .8), cum = G.measure(line), Ltot = cum[cum.length - 1];
    const tOf = x => { let b = 0, m = 9e9; const w = body(x, 0), ax = spin([1, 0]); line.forEach((v, i) => { const d = Math.abs(G.dot(G.sub(v, w), ax)); if (d < m) { m = d; b = i; } }); return cum[b] / Ltot; };
    const tHip = tOf(0), tNeck = tOf(nb[0]);
    const half = t => (t < tHip ? mix(Math.max(.0045, T * .45 / S), .025, Math.pow(t / tHip, .85)) : t < tNeck ? mix(.025, .021, (t - tHip) / (tNeck - tHip)) : mix(.021, .019, (t - tNeck) / (1 - tNeck))) * S;

    /* ---- Posizioni dei pezzi trasversali ---- */
    const hx = Math.max(.031, (T * 1.5 + wall * 1.2 + .008 * S) / S), r0 = .083 + Math.max(0, hx - .031), r1 = .262;
    const nMax = Math.max(3, Math.floor((r1 - r0) * S / (T * 2 + wall)) + 1), nR = Math.min(p.ribs, nMax);
    if (nR < p.ribs) M.notes.push(['{0} costole: di più non ci starebbero', nR]);
    const ribX = Array.from({ length: nR }, (_, i) => mix(r0, r1, i / (nR - 1))), girdle = ribX.reduce((b, x, i) => Math.abs(x - .225) < Math.abs(ribX[b] - .225) ? i : b, 0);
    const tA = tOf(-hx - .045), tailT = []; let tB = .1; while (2 * half(tB) < Math.max(2.1 * T, 2.6 * wall) && tB < tA) tB += .01;
    const nT = Math.min(p.tailRibs, Math.max(1, Math.floor((tA - tB) * Ltot / (T * 2 + wall)) + 1)); if (nT < p.tailRibs) M.notes.push(['{0} vertebre di coda: di più non ci starebbero', nT]);
    for (let i = 0; i < nT; i++) tailT.push(nT > 1 ? mix(tA, tB, Math.pow(i / (nT - 1), .95)) : tA);
    const neckT = [.17, .45, .72].slice(0, (1 - tNeck) * Ltot > 5 * (T + wall) ? 3 : 2).map(k => mix(tNeck, 1 - .012 * S * 2 / Ltot, k));

    /* ---- Colonna vertebrale ---- */
    const stations = [...tailT, tOf(-hx), tOf(hx), ...ribX.map(tOf), ...neckT].sort((a, b) => a - b);
    const bumps = [], cuts = [.03, tailT[nT - 1] * .5 + .02, ...stations, neckT.at(-1) + .05], eng = [];
    for (let i = 1; i < cuts.length; i++) {
      const D = (cuts[i] - cuts[i - 1]) * Ltot, m = Math.max(1, Math.round(D / Math.max(.027 * S, 5)));
      for (let k = 0; k < m; k++) {
        const t = mix(cuts[i - 1], cuts[i], (k + .5) / m), { p: c, d } = G.at(line, t, cum), n = G.perp(d), h = half(t), w = Math.min(D / m * .6, .022 * S), f = t / tHip;
        if (t > .985 || D / m < 3) continue;
        const inRibs = t > tOf(r0) && t < tNeck, tall = (t < tHip ? mix(.2, 1, Math.pow(f, .8)) : t < tNeck ? 1 : .62) * .0165 * S, lean = t < tHip ? -.28 : inRibs ? .2 : t < tNeck ? 0 : .05;
        const P = (a, b) => G.add(c, G.add(G.mul(d, a), G.mul(n, b)));
        bumps.push([P(-w * .56, h * .5), P(w * .56, h * .5), P(w * .34 + lean * tall, h + tall), P(-w * .36 + lean * tall, h + tall * .94)]);
        if (t > .18 * tHip && t < tHip * .9 && Math.abs(t - tOf(-hx)) * Ltot > T * 2) { const ch = mix(.15, 1, smooth(.1, .8, f)) * .021 * S; bumps.push([P(-w * .4, -h * .5), P(-w * .4 - ch * .75, -h - ch), P(-w * .12 - ch * .75, -h - ch * 1.02), P(w * .36, -h * .5)]); }
        const e = h * .8; eng.push([P(D / m / 2, -e), P(D / m / 2 - h * .22, 0), P(D / m / 2, e)].reduce((o, v, i, r) => i ? o : G.spline(r, false, .5), 0));
      }
    }
    let spine = G.union(G.strip(line, t => half(t)), G.soften(G.merge(bumps), Math.min(.6, .0022 * S)));
    const bs = v => v.map(k => body(k[0], k[1])), w = k => k * S;
    const pubis = G.strip(G.spline(bs([[.02, -.018], [.026, -.045], [.034, -.07], [.04, -.1]]), false, .8), t => w(mix(.013, .0085, smooth(.1, .7, t))));
    const boot = [G.spline(bs([[.008, -.1], [.022, -.094], [.044, -.09], [.07, -.098], [.066, -.107], [.04, -.11], [.016, -.108]]), true)];
    const isch = G.strip(G.spline(bs([[-.02, -.018], [-.032, -.045], [-.052, -.068], [-.082, -.092]]), false, .8), t => w(mix(.013, .0055, t)));
const pelvisTop = [G.spline(bs([[-.054, -.014], [-.047, -.003], [0, -.0005], [.049, -.003], [.056, -.014], [.05, -.034], [.03, -.044], [0, -.036], [-.03, -.044], [-.048, -.034]]), true)];
    const pelvis = G.diff(G.fillet(G.union(pelvisTop, pubis, G.merge(boot), isch), w(.0045)).filter(r => G.area(r) > 0), G.offset(spine, .7));   // sotto la colonna, senza toccarla
    spine = G.fillet(spine, w(.0035));

    /* ---- Cranio: misure in frazioni della sua lunghezza ---- */
    const so = G.at(line, 1, cum).p, sk = (x, y) => G.add(so, G.rot([(x - .05) * K, (y - .045) * K], skullA)), sv = v => v.map(k => [...sk(k[0], k[1]), k[2] || 0].slice(0, k[2] ? 3 : 2));
    const jo = -rad(p.jaw), jc = [.115, -.185], jw = (x, y) => { const v = G.rot([x, y], jo, jc); return sk(...v); }, jv = v => v.map(k => k[2] ? [...jw(k[0], k[1]), 1] : jw(k[0], k[1]));
    const top = [[.075, -.215], [.035, -.12], [.005, 0], [-.015, .12], [.03, .185], [.12, .188], [.2, .2], [.275, .232], [.34, .222], [.4, .19], [.5, .187], [.62, .18], [.76, .15], [.88, .108], [.965, .045], [1, -.04], [.985, -.115]];
    const gum = [[.9, -.128], [.78, -.162], [.66, -.178], [.54, -.165], [.43, -.135], [.34, -.122], [.25, -.15], [.17, -.2]];
    const cranium = [G.spline(sv([...top, ...gum]), true)];
    const shrink = (r, d) => d ? G.offset([r], -d)[0] : r;
    const holes = [
      [[.185, .02], [.18, .09], [.215, .145], [.275, .155], [.318, .115], [.315, .06], [.285, 0], [.262, -.06], [.232, -.062], [.212, -.02]],          // orbita
      [[.455, -.045], [.452, .03], [.478, .1], [.53, .118], [.6, .1], [.655, .035], [.668, -.03], [.62, -.062], [.53, -.072]],                        // finestra antorbitaria
      [[.085, -.06], [.07, .02], [.072, .095], [.1, .118], [.128, .08], [.135, 0], [.13, -.08], [.108, -.105]],                                      // finestra temporale
      [[.868, .03], [.89, .062], [.932, .045], [.952, 0], [.93, -.028], [.89, -.015]]].map((h, i) => shrink(G.spline(sv(h), true), Math.max(0, wall + .5 - .036 * K, i < 2 ? wall + T / 2 + .5 - .066 * K : 0))).filter(Boolean);                             // narice
    const jawS = [G.spline(jv([[.06, -.19], [.09, -.15], [.15, -.168], [.21, -.142], [.29, -.15], [.36, -.192], [.5, -.205], [.66, -.205], [.8, -.195], [.9, -.18], [.955, -.2], [.955, -.255], [.9, -.31], [.78, -.318], [.6, -.318], [.44, -.335], [.28, -.335], [.16, -.29], [.075, -.24]]), true)];
    jawS[0] = G.offset(jawS, Math.max(0, (Math.max(.055 * K, T * 1.1) + 2 * wall + .8 - .112 * K) / 2))[0];
    const jawHole = G.spline(jv([[.235, -.215], [.28, -.2], [.345, -.225], [.36, -.255], [.3, -.265], [.24, -.25]]), true);
    const teeth = [], roots = [], nU = clamp(Math.round(.5 * K / Math.max(3.1, .052 * K)), 5, 11);
    const tooth = (at, n, len, wd, bend) => { const d = G.perp(n), P = (a, b) => G.add(at, G.add(G.mul(d, a), G.mul(n, b))); teeth.push(G.spline([[...P(-wd / 2, -len * .5), 1], P(-wd / 2, 0), P(-wd * .28 + bend * .5, len * .55), [...P(bend, len), 1], P(wd * .42 + bend * .5, len * .5), P(wd / 2, 0), [...P(wd / 2, -len * .5), 1]], true, .4)); };
    const upG = G.spline(sv([[.975, -.112], ...gum.slice(0, 6)]), false, .3), loG = G.spline(jv([[.93, -.186], [.8, -.197], [.66, -.206], [.5, -.206], [.38, -.2]]), false, .3);
    for (let i = 0; i < nU; i++) {
      const g = (i + .5) / nU, a = G.at(upG, .02 + g * .83), n = G.rot(G.perp(a.d), 0), l = [.07, .08, .1, .118, .105, .118, .098, .09, .075, .06, .05][Math.round(g * 10)] * K, wd = G.measure(upG).at(-1) * .83 / nU * .86;
      tooth(G.add(a.p, G.mul(n, -.004 * K)), n, l, wd, wd * .42); roots.push([G.add(a.p, G.mul(n, -.02 * K)), G.add(a.p, G.mul(n, -.065 * K))]);
      if (i < nU - 1) { const b = G.at(loG, .03 + (i + .5) / (nU - 1) * .85), m = G.mul(G.perp(b.d), -1); tooth(G.add(b.p, G.mul(m, -.004 * K)), m, l * .72, wd * .86, -wd * .3); roots.push([G.add(b.p, G.mul(m, -.02 * K)), G.add(b.p, G.mul(m, -.055 * K))]); }
    }
    const hinge = [G.circle(sk(...jc), .062 * K)];
    const crH = G.diff(cranium, G.merge(holes));
    let face = G.union(crH, jawS, hinge); face = G.diff(G.fillet(face, .012 * K), G.merge([shrink(jawHole, Math.max(0, wall + .5 - .04 * K))].filter(Boolean))); face = G.union(face, G.merge(teeth));
    const crest = G.union(G.offset(crH, -.012 * K), G.strip(G.spline(sv([[.01, .13], [.1, .2], [.22, .215]]), false, .8), .02 * K));
    const col = M.part({ id: 'spine', name: 'Colonna e centro del cranio', group: 'spine', frame: M.side(0), shape: G.fillet(G.union(spine, crest), w(.003)), marks: p.details ? eng : [], ex: [0, .12, 0] });

    const limb = fwd => {                         // articolazioni della zampa, in frazioni della lunghezza
      const ball = [(fwd ? st * .62 : -st * .62) + .052, sole], a = rad(fwd ? 24 - st * 60 : 32 + st * 150), H = spin([0, -.006]); H[1] += hip;
      const ank = [ball[0] - A * Math.sin(a), ball[1] + A * Math.cos(a)], v = G.sub(ank, H), D = Math.min(G.len(v), (F + B) * .992), an = Math.atan2(v[1], v[0]), kn = Math.acos(clamp((F * F + D * D - B * B) / (2 * F * D), -1, 1));
      return { ball, H, ank, knee: G.add(H, [F * Math.cos(an + kn), F * Math.sin(an + kn)]) };
    };
    const kneeX = G.rot(G.sub(limb(true).knee, [0, hip]), -ph)[0];

    /* ---- Bacino: due traverse che reggono zampe e colonna ---- */
    const ribW = x => mix(.038, .0575, smooth(.06, .16, x)) * (1 - .24 * smooth(.2, .275, x)), ribH = x => mix(.072, .148, smooth(.06, .185, x)) * (1 - .2 * smooth(.215, .28, x));
    const zl = Math.max(.066 * S, Math.max(...ribX.filter(x => x < Math.max(.14, kneeX + .06)).map(ribW), .045) * S + Math.max(.0078 * S, wall * .85) + T + 1.5), zo = zl + T / 2 + Math.max(.011 * S, wall + 1);
    const hips = [-1, 1].map((k, i) => {
      const half = [[.016 * S, .037 * S], [zl * .45, .023 * S], [zl * .82, .0215 * S], [zo, .012 * S], [zo, -.016 * S], [zl * .84, -.0225 * S], [zl * .5, -.016 * S], [Math.max(.017 * S, T * 1.5 + wall), -.029 * S]], s = [G.spline([...half, ...half.map(v => [-v[0], v[1]]).reverse()], true)];
      return M.part({ id: 'hip' + i, name: i ? 'Traversa anteriore del bacino' : 'Traversa posteriore del bacino', group: 'hip', frame: M.across(body(k * hx, 0), up), shape: s, ex: [0, 0, 0] });
    });

    const pel = M.part({ id: 'pelvis', name: 'Pube e ischio', group: 'hip', frame: M.side(0), shape: pelvis, ex: [0, -.05, 0] });

    /* ---- Zampe ---- */
    const legs = [1, -1].map(sd => {
      const fwd = sd > 0, { ball, H, ank, knee } = limb(fwd), s = u => [u[0] * S, u[1] * S];
      const bone = (a, b, e0, m, e1, bow = 0) => { const d = G.sub(b, a), n = G.perp(d), c = G.add(G.lerp(a, b, .5), G.mul(n, bow)); return G.strip(G.spline([s(a), s(c), s(b)], false, .8), t => w(m + (e0 - m) * Math.pow(Math.max(0, 1 - t / .36), 1.7) + (e1 - m) * Math.pow(Math.max(0, (t - .68) / .32), 1.6))); };
      const ilium = [G.spline(bs([[.082, .004], [.084, .026], [.06, .045], [.015, .054], [-.035, .05], [-.07, .032], [-.083, .006], [-.068, -.007], [-.05, -.014], [-.03, -.026], [.0, -.03], [.03, -.027], [.05, -.016], [.068, -.009]]), true)];
      const femur = bone(H, knee, .0185, .0115, .0175, .035), tibia = bone(knee, ank, .0175, .0098, .0115, -.02), meta = bone(ank, ball, .012, .0092, .0115);
      const bx = ball[0], toe = (l, h, w0) => G.strip(G.spline([s(ball), s([bx + l * .4, ball[1] + h]), s([bx + l * .74, ball[1] + h * .35 - .0015]), s([bx + l, .0035])], false, .6), t => w(t < .72 ? w0 * (1 - .34 * t) + .0021 * Math.sin(t * 17 + 1.2) : mix(w0 * .8, .0012, (t - .72) / .28)));
      const hal = G.strip(G.spline([s([bx - .012, .02]), s([bx - .028, .014]), s([bx - .036, .004])], false, .6), t => w(mix(.006, .0016, t)));
      const pad = [G.roundRect((bx - .012) * S, 0, (bx + .052) * S, .011 * S, .004 * S)];
      let leg = G.union(ilium, femur, tibia, meta, toe(.088, .0035, .0104), hal, pad);
      leg = G.inter(G.soften(G.fillet(leg, w(.0045)), Math.min(.0022 * S, .8)), [G.rect(-5 * S, 0, 5 * S, 5 * S)]);
      const mk = [], ln = (a, b, t0, t1, o) => { const n = G.unit(G.perp(G.sub(b, a))); mk.push([G.add(G.lerp(a, b, t0), G.mul(n, o)), G.add(G.lerp(a, b, t1), G.mul(n, o * .8))].map(s)); };
      const c = G.circle(s(H), w(.0185), w(.0185), .03); mk.push([...c, c[0]]); ln(H, knee, .3, .74, .004); ln(knee, ank, .22, .85, -.0035); ln(knee, ank, .3, .78, .0045); ln(ank, ball, .22, .8, .003); ln(ank, ball, .22, .8, -.003);
      mk.push(G.spline(bs([[-.066, .016], [-.03, .032], [.02, .036], [.066, .022]]), false, .8)); mk.push([s([bx + .03, .004]), s([bx + .034, .02])]);
      return M.part({ id: fwd ? 'legL' : 'legR', name: fwd ? 'Zampa sinistra' : 'Zampa destra', group: 'leg', frame: M.side(sd * zl), flip: !fwd, shape: leg, marks: p.details ? mk : [], ex: [0, -.02, sd * .2], foot: (bx + .011) * S });
    });

    const zs = Math.max(.033 * S, T * 1.5 + 4);   // distanza dei lati del cranio dalla mezzeria
    /* ---- Costole, vertebre di coda e di collo: scendono sulla colonna ---- */
    const ribs = [], tails = [], necks = [], upOf = (t, lean) => G.rot(G.perp(G.at(line, t, cum).d), -rad(lean));
    const zaRib = ribW(ribX[girdle]) * S, za = Math.max(...ribX.filter(x => x > .1).map(ribW)) * S + Math.max(.0078 * S, wall * .85) + T / 2 + Math.max(2, .006 * S);
    const block = (h, r) => G.roundRect(-r, -h * .8, r, h + Math.max(.0075 * S, wall + .6), r * .7), br = Math.max(.0135 * S, T / 2 + wall + .8);
    ribX.forEach((x, i) => {
      const t = tOf(x), h = half(t), W = ribW(x) * S, H = ribH(x) * S, bw = Math.max(.0078 * S, wall * .85), y0 = Math.max(h + wall * .5 - bw * .6, 0);
      const side = k => G.strip(G.spline([[0, y0], [k * W * .4, y0 - .001 * S], [k * W * .84, -.02 * S], [k * W, -H * .42], [k * W * .9, -H * .72], [k * W * .56, -H * .97]], false, .7), u => mix(bw, bw * .58, smooth(.45, 1, u)));
      const s = G.fillet(G.union(side(1), side(-1), [block(h, br)]), Math.min(w(.006), 3)), d = upOf(t, 13);
      ribs.push(M.part({ id: 'rib' + i, name: i === girdle ? 'Costola {0} con attacco delle braccia' : 'Costola {0}', args: [i + 1], group: 'rib', frame: M.across(G.at(line, t, cum).p, d), shape: s, up: [...d, 0], ex: [0, .12, 0], more: .17 }));
    });
    tailT.forEach((t, i) => {
      const h = half(t), k = i / Math.max(1, nT - 1), W = Math.max(Math.min(mix(.056, .016, Math.pow(k, .85)) * S, t > tOf(-.1) ? zl - T / 2 - 3 - .005 * S : 1e9), br + 1.5), e = Math.max(mix(.0075, .0045, k) * S, wall * .6), d = upOf(t, 0);
      const s = G.fillet(G.union(G.strip(G.spline([[-W, -h * .25], [-W * .5, h * .3], [0, h * .5], [W * .5, h * .3], [W, -h * .25]], false, .7), u => e * (1 + .35 * Math.sin(Math.PI * u))), [block(h, Math.max(br * mix(1, .8, k), T / 2 + wall))]), Math.min(w(.005), 2.5));
      tails.push(M.part({ id: 'tail' + i, name: 'Vertebra di coda {0}', args: [i + 1], group: 'tail', frame: M.across(G.at(line, t, cum).p, d), shape: s, up: [...d, 0], ex: [0, .12, 0], more: .1 }));
    });
    neckT.forEach((t, i) => {
      const h = half(t), d = upOf(t, 4 + 9 * i), e = Math.max(.0065 * S, wall * .7), W = Math.max(br + 1, Math.min(mix(.032, .025, i / 2) * S, i ? zs - T / 2 - 1.2 - e : 1e9));
      const s = G.fillet(G.union(G.strip(G.spline([[-W, -h * .55], [-W * .7, 0], [0, h * .5], [W * .7, 0], [W, -h * .55]], false, .7), e), [block(h, br)]), Math.min(w(.005), 2.5));
      necks.push(M.part({ id: 'neck' + i, name: 'Vertebra del collo {0}', args: [i + 1], group: 'neck', frame: M.across(G.at(line, t, cum).p, d), shape: s, up: [...d, 0], ex: [0, .12, 0], more: .1 }));
    });

    /* ---- Testa ---- */
    const hu = G.rot([0, 1], skullA), hu3 = [...hu, 0], th = (a, b) => Math.max(a * K, T * 1.1, b || 0), headP = [];
    const brace = (id, name, x, y0, y1, w1) => {
      const f = M.across(sk(x, 0), hu), zi = zs - T / 2;
      const s = [G.spline([[-zi - 2, y0 * K], [-zi - 2, y1 * .62 * K], [-zi * w1, y1 * .93 * K], [0, (y1 + .035) * K], [zi * w1, y1 * .93 * K], [zi + 2, y1 * .62 * K], [zi + 2, y0 * K], [zi * .5, (y0 + .02) * K], [-zi * .5, (y0 + .02) * K]], true)];
      const q = M.part({ id, name, group: 'head', frame: f, shape: s, up: hu3, ex: [0, .12, 0], more: .13 }); headP.push(q); return q;
    };
    const b1 = brace('brow', 'Traversa delle orbite', .385, -.02, .215, .72), b2 = brace('snout', 'Traversa del muso', .765, -.075, .16, .66);
    const jd = G.rot([0, 1], skullA + jo), zi = zs - T / 2, jx = .74;
    const chin = M.part({ id: 'chin', name: 'Traversa della mandibola', group: 'head', frame: M.across(jw(jx, -.262), jd), shape: [G.spline([[-zi - 2, -.045 * K], [-zi - 2, .04 * K], [-zi * .4, .012 * K], [zi * .4, .012 * K], [zi + 2, .04 * K], [zi + 2, -.045 * K], [0, -.05 * K]], true)], up: [...jd, 0], ex: [.06, -.02, 0] });
    const mh = [], faces = [1, -1].map(sd => {
      const mk = p.details ? [...roots, (c => [...c, c[0]])(G.offset([holes[0]], .016 * K)[0]), G.spline(sv([[.36, -.085], [.5, -.118], [.68, -.13], [.86, -.09]]), false, .6), G.spline(sv([[.41, .15], [.56, .146], [.72, .118], [.84, .078]]), false, .6), G.spline(jv([[.4, -.268], [.56, -.262], [.7, -.26]]), false, .6), G.spline(sv([[.15, -.12], [.2, -.1], [.3, -.09]]), false, .6)] : mh;
      return M.part({ id: sd > 0 ? 'faceL' : 'faceR', name: sd > 0 ? 'Lato sinistro del cranio' : 'Lato destro del cranio', group: 'head', frame: M.side(sd * zs), flip: sd < 0, shape: face, marks: mk, ex: [.05, .12, sd * .13] });
    });

    /* ---- Braccia ---- */
    const g = ribs[girdle], gp = G.at(line, tOf(ribX[girdle]), cum).p, gd = [g.up[0], g.up[1]], ss = -.043 * S, Q = G.add(gp, G.mul(gd, ss)), rb = v => G.add(Q, G.mul(spin(v), S));
    const arms = [1, -1].map(sd => {
      const R = Math.max(.0165 * S, Math.hypot(Math.max(T * 1.3, .017 * S), T) / 2 + wall + .6), el = sd > 0 ? [-.004, -.046] : [-.012, -.044], wr = G.add(el, sd > 0 ? [.034, -.012] : [.03, -.02]), z = (a, b, f) => G.strip(G.spline(a.map(rb), false, .6), f);
      const claw = (dx, dy) => z([wr, G.add(wr, [dx * .5, dy * .25]), G.add(wr, [dx, dy])], 0, t => w(mix(.0048, .0012, smooth(.3, 1, t))));
      const s = G.fillet(G.union([G.circle(Q, R)], z([[0, 0], [-.04, .024], [-.1, .042]], 0, t => w(mix(.0105, .0115, smooth(.5, 1, t)) - .0032 * Math.sin(Math.PI * t))), z([[0, 0], G.add(G.mul(el, .5), [-.003, 0]), el], 0, t => Math.max(wall * .62, w(.0068 + .0028 * Math.abs(2 * t - 1)))), z([el, wr], 0, t => Math.max(wall * .62, w(.0058 + .0015 * Math.abs(2 * t - 1)))), claw(.023, -.003), claw(.015, -.018)), w(.004));
      const mk = p.details ? [G.spline([[-.03, .018], [-.06, .031], [-.09, .038]].map(rb), false, .6), [G.mul(el, .42), G.mul(el, .85)].map(rb)] : [];
      return M.part({ id: sd > 0 ? 'armL' : 'armR', name: sd > 0 ? 'Braccio sinistro con scapola' : 'Braccio destro con scapola', group: 'arm', frame: M.side(sd * za), flip: sd < 0, shape: s, marks: mk, ex: [0, .12, sd * .12], more: .1 });
    });

    /* ---- Incastri ---- */
    for (const h of hips) { for (const l of legs) M.lap(l, h, up3); M.lap(h, col, up3); M.lap(pel, h, up3); }
    for (const r of [...ribs, ...tails, ...necks]) M.lap(col, r, r.up, { clear: .03 * S });
    M.lap(col, b1, hu3, { f: .45 }); M.lap(col, b2, hu3, { f: .45 });
    faces.forEach((f, i) => { const side = i ? -1 : 1; M.tab(b1, f, hu3, G.dot(G.sub(sk(.385, .055), M.line(b1, f, hu3).p.slice(0, 2)), hu), th(.1), { side }); M.tab(b2, f, hu3, G.dot(G.sub(sk(.765, .0), M.line(b2, f, hu3).p.slice(0, 2)), hu), th(.1), { side }); const jl = M.line(chin, f, [...jd, 0]).p; M.tab(chin, f, [...jd, 0], G.dot(G.sub(jw(jx, -.262), jl.slice(0, 2)), jd), th(.055), { side }); });
    arms.forEach((a, i) => { const l = M.line(g, a, g.up).p; M.tab(g, a, g.up, G.dot(G.sub(Q, l.slice(0, 2)), gd), Math.max(T * 1.3, .017 * S), { side: i ? -1 : 1, root: za - zaRib + .01 * S }); });

    let base = null;
    if (withBase) { const xs = legs.map(l => l.foot), cx = (Math.min(...xs) + Math.max(...xs)) / 2, hw = Math.max((Math.max(...xs) - Math.min(...xs)) / 2 + .1 * S, .2 * S); base = Modelli.stand(M, { text: this.plate, box: [cx - hw, -zl - .06 * S, cx + hw, zl + .035 * S], feet: legs.map(l => ({ part: l, x: l.foot, h: Math.max(.028 * S, T * 2), root: 1 })) }); }

    /* ---- Montaggio ---- */
    const it = (a, d) => a.map(part => ({ part, dir: d || Kit.v3.mul(part.up, -1) }));
    M.step('Bacino', 'Infila le due traverse nelle fessure del pezzo con pube e ischio.', [{ part: pel, dir: up3 }, ...it(hips, down3)]);
    M.step('Zampe', st > .02 ? 'Spingi dal basso le due zampe nelle fessure esterne delle traverse. La sinistra è quella più avanti.' : 'Spingi dal basso le due zampe nelle fessure esterne delle traverse.', it(legs, up3));
    if (base) M.step('Base', 'Infila le linguette dei piedi nelle fessure della base, finché i piedi appoggiano.', [{ part: base, dir: [0, 1, 0] }]);
    M.step('Colonna', 'Cala la colonna dall\'alto nelle fessure centrali delle due traverse.', it([col], down3));
    M.step('Costole', 'Infila le costole dall\'alto, dalla più piccola vicino al bacino alla più avanzata. Quella con i due attacchi laterali regge le braccia.', it(ribs));
    M.step('Coda', 'Infila le vertebre della coda in ordine di grandezza: la più larga va vicino al bacino.', it(tails));
    M.step('Collo', 'Infila le vertebre del collo, partendo dal basso.', it(necks));
    M.step('Cranio', 'Infila le due traverse sul centro del cranio. Poi aggiungi un lato, la traversa della mandibola e infine l\'altro lato.', [...it([b1, b2]), { part: faces[0], dir: [0, 0, -1] }, { part: chin, dir: [0, 0, 1] }, { part: faces[1], dir: [0, 0, 1] }]);
    M.step('Braccia', 'Premi le braccia sugli attacchi laterali, con le dita in avanti. Se entrano larghe, basta una goccia di colla.', arms.map((a, i) => ({ part: a, dir: [0, 0, i ? 1 : -1] })));
    M.unit = S; return M.finish();
  }

  return {
    id: 'trex', name: 'T-Rex', file: 'trex', plate: 'TYRANNOSAURUS REX', build, poses: POSES, view: [.62, .22],
    icon: '<path d="M2 14.500c4 1.500 7 .5 9.500-1.500 2-1.700 4.500-2 6.500-2.500 1.500-.5 1.500-3.500 3-4.500h5l2 1.800-.5 1.200h-3l2 1-.5 1.200h-4c-1 3-2.500 5-5 6M20 14.500l1.500 2M13.500 17.500l1.500 4-2 4h3.500M17 17l-1 4 2.500 4H22M12.500 13v4M15 12v5M17.700 11v5"/>',
    def: { length: 400, ribs: 9, tail: 100, tailCurve: 10, tailRibs: 7, jaw: 26, pitch: 5, neck: 10, stride: 60, crouch: 10, base: 'yes', text: '' },
    fields: [
      { t: 'Dimensioni', f: [{ k: 'length', l: 'Lunghezza', u: 'mm', a: 220, b: 1000, sb: 800 }, { k: 'ribs', l: 'Costole', a: 4, b: 14 }] },
      { t: 'Coda', f: [{ k: 'tail', l: 'Lunghezza della coda', u: '%', a: 75, b: 130 }, { k: 'tailCurve', l: 'Curvatura', u: '°', a: -8, b: 30 }, { k: 'tailRibs', l: 'Vertebre', a: 2, b: 12 }] },
      { t: 'Posa', f: [{ k: 'pose', preset: POSES, names: { walk: 'In cammino', hunt: 'In agguato', roar: 'Ruggito' } }, { k: 'jaw', l: 'Apertura della bocca', u: '°', a: 4, b: 40 }, { k: 'pitch', l: 'Inclinazione del corpo', u: '°', a: -8, b: 24 }, { k: 'neck', l: 'Altezza della testa', u: '°', a: -20, b: 35 },
        { k: 'stride', l: 'Ampiezza del passo', u: '%', a: 0, b: 100 }, { k: 'crouch', l: 'Piegamento delle zampe', u: '%', a: 0, b: 60, hint: 'La posa si sceglie ora: una volta tagliato, il modello resta fermo.' }] }]
  };
})());
