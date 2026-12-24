// Automobili: la carrozzeria è una superficie continua, tagliata da sezioni per il lungo e di traverso.
// Ogni modello dà il suo aspetto (look): profili in frazioni di lunghezza (u, da -0,5 coda a +0,5 muso) e di altezza.
//  roof, belt, floor, plan: tetto, linea di cintura (è anche il cofano), fondo, mezza larghezza in pianta
//  wc(u): mezza larghezza dell'abitacolo, in frazioni della mezza larghezza; cabin(t): salita dei vetri laterali, t = distanza dalla mezzeria / wc
//  sideK: quanto sono squadrati i fianchi; fenders: parafanghi gonfi sopra le ruote; axle: spostamento in avanti degli assi
//  ends: spazio minimo davanti e dietro alle ruote, in raggi del passaruota; bumper: [dietro, davanti] quanto sporgono i paraurti dalla carrozzeria
//  arch: raggio dei passaruota delle fiancate, in raggi della ruota (se più largo del normale)
//  windows(c): finestrini delle fiancate [[da, a, f], ...] in mm, f(x, z) = limite alto facoltativo (senza, le fiancate restano piene); wheel: 'sport' (razze) o 'steel' (disco in lamiera)
//  sideMarks(c), faceMarks(c): incisioni di fiancate, muso e coda
const Carrozzeria = (() => {
  const G = Geo, { mix, clamp, smooth } = G;
  const curve = pts => { const l = G.spline(pts, false, .004); return x => { if (x <= l[0][0]) return l[0][1]; let a = 0, b = l.length - 1; if (x >= l[b][0]) return l[b][1]; while (b - a > 1) { const m = (a + b) >> 1; if (l[m][0] <= x) a = m; else b = m; } return mix(l[a][1], l[b][1], (x - l[a][0]) / (l[b][0] - l[a][0] || 1)); }; };
  const loop = r => [...r, r[0]];

  function build(p, withBase, look, plate) {
    const { roof, belt, floor, plan } = look, M = new Kit.Model(p), { T, wall, length: L } = p, W = p.width / 2, H = p.height, rw = Math.min(p.wheel / 2, H * .37, L * .105), m = wall + 1.2;
    if (rw < p.wheel / 2) M.notes.push(['Ruote ridotte a {0} mm per stare sotto i parafanghi', Math.round(2 * rw)]);
    const ra = rw + Math.max(1.6, rw * .09), ro = Math.max(ra, rw * (look.arch || 0)), strip = Math.max(wall + 1.4, rw * .17), wb = clamp(p.wheelbase, L * .5, L - (look.ends || 4.6) * ra);
    if (wb < p.wheelbase - .5 || wb > p.wheelbase + .5) M.notes.push(['Passo portato a {0} mm: le ruote devono stare nella carrozzeria', Math.round(wb)]);
    const xf = wb / 2 + L * look.axle, xr = -wb / 2 + L * look.axle, axles = [xr, xf];
    const nd = p.discs, zw = W - .6 - nd * T, zin = zw - 1.2;        // faccia interna delle ruote e fianco interno del vano
    const wc = u => W * look.wc(u), K = look.sideK;

    const zo = W * .97 - T / 2 - wall - .9, zq = Math.min(zin, zo - T / 2 - .2);   // mezzeria delle fiancate; da zq in fuori il parafango è intero

    /* ---- Superficie della carrozzeria ---- */
    const half = x => plan(x / L) * W;
    const top = (x, z, plain) => {
      const u = x / L, az = Math.abs(z), w = half(x), yb = floor(u) * H, k = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, az / w), K)), 1 / K);
      let y = yb + (belt(u) * H - yb) * k;
      const c = wc(u), r = roof(u) * H, b = belt(u) * H; if (r > b && az < c) y = Math.max(y, b * look.sill + (r - b * look.sill) * look.cabin(az / c));
      if (look.fenders && !plain && az > zq - W * .12) for (const a of axles) { const R = ra + strip, dx = Math.abs(x - a); if (dx < R) y = Math.max(y, mix(y, rw + Math.sqrt(R * R - dx * dx), smooth(zq - W * .12, zq, az))); }
      return y;
    };
    const bottom = (x, z) => { const u = x / L, yb = floor(u) * H, k = Math.min(1, Math.abs(z) / half(x)); return yb + H * .075 * Math.pow(k, 5); };
    const span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(mix(a, b, i / n)));

    /* ---- Posizione delle sezioni ---- */
    const nL = p.long, zs = Array.from({ length: nL }, (_, i) => zo * (-1 + 2 * i / (nL - 1)));
    const bp = look.bumper || [0, 0], tip = k => bp[k] ? bp[k] * L + T / 2 + wall + 1 : 0;   // le sezioni di testa stanno dietro ai paraurti
    const edge = ro + T / 2 + wall + .8, ends = [[-.5 * L + Math.max(.028 * L, T + wall, tip(0)), xr - edge], [xr + edge, xf - edge], [xf + edge, .5 * L - Math.max(.034 * L, T + wall, tip(1))]];
    const gap = 2 * T + wall, cap = ends.map(e => e[1] - e[0] < 0 ? 0 : Math.floor((e[1] - e[0]) / gap) + 1), cnt = cap.map(c => Math.min(1, c));
    let left = p.cross - 2 - cnt.reduce((a, b) => a + b, 0);
    while (left > 0) { let b = -1, v = 0; ends.forEach((e, i) => { const g = cnt[i] < cap[i] ? (e[1] - e[0] + (i === 1 ? 0 : gap)) / (cnt[i] + (i === 1 ? .6 : 0)) : 0; if (g > v) { v = g; b = i; } }); if (b < 0) break; cnt[b]++; left--; }
    if (left > 0) M.notes.push(['{0} sezioni trasversali: di più non ci starebbero', p.cross - left]);
    const xs = [...axles.map(x => ({ x, axle: true }))];
    ends.forEach((e, i) => { for (let k = 0; k < cnt[i]; k++) xs.push({ x: cnt[i] > 1 ? mix(e[0], e[1], k / (cnt[i] - 1)) : i === 0 ? e[0] : i === 2 ? e[1] : (e[0] + e[1]) / 2 }); });
    xs.sort((a, b) => a.x - b.x);

    const has = (x, z) => half(x) >= Math.abs(z) + T / 2 + wall + .6;      // la sezione trasversale arriva fino alla longitudinale

    const on = (x, z) => [-1, 1].every(k => has(x + k * (T / 2 + wall + .8), z));   // e c'è materiale ai due lati della fessura

    const run = (v, ok) => { let a = v.length >> 1, b = a; while (a > 0 && ok(v[a - 1])) a--; while (b < v.length - 1 && ok(v[b + 1])) b++; return v.slice(a, b + 1); };   // tratto continuo attorno al centro

    /* ---- Finestrini: aperture fra una sezione e l'altra, o dove li vuole il modello ---- */
    const pane = (a, b, lo, hi, out) => {
      const ok = v => hi(v) - lo(v) > 3.5, pt = span(a, b, 60, v => v).filter(ok); if (pt.length < 8 || pt[pt.length - 1] - pt[0] < 4) return;
      const s = G.soften([[...pt.map(v => [v, lo(v)]), ...pt.slice().reverse().map(v => [v, hi(v)])]], Math.min(2, (b - a) / 5)); s.forEach(r => { if (G.area(r) > 18) out.push(r); });
    };
    const glass = (list, lo, hi) => {
      const out = []; const pil = T / 2 + wall + 1;
      for (let i = 1; i < list.length; i++) { const a = list[i - 1] + pil, b = list[i] - pil; if (b - a >= 4) pane(a, b, lo, hi, out); }
      return out;
    };
    const beltIn = x => belt(x / L) * H + m * .5, xl = xs.map(s => s.x);
    const under = (x, z) => Math.min(top(x - m, z), top(x, z), top(x + m, z)) - m;   // bordo alto dei vetri: anche dove il tetto scende ripido resta una cornice larga circa m

    /* ---- Alettone: due sezioni interne si alzano e attraversano l'ala ---- */
    let wing = null; const inner = zs.filter(z => Math.abs(z) < zo - 1);
    if (p.wing) {
      const g = [-.5 * L + 1, ...xl.filter(x => x < -.2 * L)], sw = Math.max(2.6 * T, .042 * L), c = g.map((a, i) => [a, g[i + 1] ?? -.15 * L]).filter(([a, b]) => b - a > sw + T + 1.6).map(([a, b]) => clamp(-.405 * L, a + sw / 2 + T / 2 + .8, b - sw / 2 - T / 2 - .8)).sort((a, b) => Math.abs(a + .405 * L) - Math.abs(b + .405 * L))[0];
      const pos = inner.filter(z => z > 1).sort((a, b) => Math.abs(a - .55 * zo) - Math.abs(b - .55 * zo))[0];
      if (c !== undefined && pos) { const y = Math.max(top(c, pos), top(c + sw, pos)) + Math.max(.11 * H, 4); wing = { x: c, w: sw, z: pos, y }; } else M.notes.push(['Alettone tralasciato: non c\'è posto fra le sezioni']);
    }
    const C = { L, H, W, T, wall, m, top, bottom, xr, xf, ra: ro, rw, axles, beltIn, p }, sideWin = look.windows ? look.windows(C) : [];

    /* ---- Sezioni per il lungo ---- */
    const longs = zs.map((z, i) => {
      const az = Math.abs(z), out = i === 0 || i === nL - 1, okX = x => has(x, z) && top(x, z) - bottom(x, z) > wall && !xs.some(s => !s.axle && !on(s.x, z) && Math.abs(s.x - x) < T / 2 + 1), rg = run(span(-.5 * L, .5 * L, 420, x => x), okX);
      let s = [[...rg.map(x => [x, bottom(x, z)]), ...rg.slice().reverse().map(x => [x, top(x, z)])]];
      if (out) s = G.diff(s, axles.map(a => G.circle([a, rw], ro)));
      s = G.soften(s, Math.min(1.5, H * .02)); if (out) s = [s.reduce((a, b) => G.area(b) > G.area(a) ? b : a)];   // via i monconi davanti alle ruote
      let win = [];
      if (!out) win = glass(xl, beltIn, x => under(x, z));
      else for (const [a, b, f] of sideWin) pane(a, b, beltIn, f ? x => Math.min(under(x, z), f(x, z)) : x => under(x, z), win);
      if (win.length) s = G.diff(s, win);
      if (wing && Math.abs(az - wing.z) < .5) s = G.union(s, [[[wing.x - wing.w / 2, top(wing.x, z) - 5], [wing.x + wing.w / 2, top(wing.x, z) - 5], [wing.x + wing.w / 2 - 0, wing.y + T], [wing.x - wing.w / 2, wing.y + T]]]);
      const marks = p.details && out ? look.sideMarks({ ...C, z }) : [];
      return M.part({ id: 'long' + i, name: i === 0 ? 'Fiancata destra' : i === nL - 1 ? 'Fiancata sinistra' : 'Sezione longitudinale {0}', args: [i], group: out ? 'side' : 'long', frame: M.side(z), flip: z < -.1, shape: s, marks, ex: [0, -.06, z / W * .3] });
    });

    /* ---- Sezioni di traverso; quelle degli assi portano le ruote ---- */
    const first = xs.length - 1, crosses = xs.map(({ x, axle }, i) => {
      const w = axle ? Math.min(half(x) - .05, zw - .4, zo - T / 2 - .8) : half(x) - .05, zz = span(-w, w, 160, z => z);
      let s = [[...zz.map(z => [z, bottom(x, z)]), ...zz.slice().reverse().map(z => [z, top(x, z, axle)])]];
      if (axle) s = G.union(s, [G.rect(-zw + 2, rw - T * 1.4, zw - 2, rw + T * 1.4)]);
      s = G.soften(s, Math.min(1.5, H * .02));
      if (roof(x / L) > belt(x / L) + .1) { const g = glass(zs, () => beltIn(x), z => top(x, z) - m); if (g.length) s = G.diff(s, g); }
      const zt = zo - T / 2 - .3;                // dietro un finestrino della fiancata la sezione si ferma al suo fianco interno
      if (sideWin.some(([a, b]) => x > a - T && x < b + T)) s = G.diff(s, [G.rect(zt, beltIn(x), 2 * W, 2 * H), G.rect(-2 * W, beltIn(x), -zt, 2 * H)]);
      const marks = p.details && (i === 0 || i === first) ? look.faceMarks({ ...C, x, w, front: i === first, y0: bottom(x, 0), y1: top(x, 0) }) : [];
      return M.part({ id: 'cross' + i, name: axle ? 'Sezione trasversale {0}, porta le ruote' : 'Sezione trasversale {0}', args: [i + 1], group: axle ? 'axle' : 'cross', frame: M.across([x, 0], [0, 1]), flip: i === first, shape: s, marks, ex: [0, .24, 0] });
    });
    const up = [0, 1, 0];
    longs.forEach((l, i) => crosses.forEach((c, k) => {
      const { x, axle } = xs[k], az = Math.abs(zs[i]); if (!on(x, az) || (axle && (i === 0 || i === nL - 1))) return;
      if (i === 0 || i === nL - 1) M.lap(c, l, up, { f: .36 }); else M.lap(l, c, up);   // le fiancate scavalcano gli assi: entrano per ultime, dall'alto
    }));

    /* ---- Ruote: dischi fissi, infilati sulle linguette degli assi ---- */
    const th = Math.max(2 * T, rw * .34), hub = Math.hypot(th / 2, T / 2) + wall + .4, rim = Math.max(rw * .8, hub + 2), N = p.spokes, wheels = [];
    const disc = () => {
      const s = [G.circle([0, 0], rw)], win = [], sw = Math.max(wall, rw * .105);
      if (look.wheel === 'steel') {              // cerchio in lamiera: fori tondi fra mozzo e canale
        const rr = (rim + hub) / 2, d = Math.min((rim - hub) / 2 - wall / 2, Math.PI * rr / N - wall / 2, rw * .13);
        if (N && d > 1) for (let i = 0; i < N; i++) { const a = (i + .5) * 2 * Math.PI / N; win.push(G.circle([rr * Math.cos(a), rr * Math.sin(a)], d)); }
      } else if (rim - hub > 3) for (let i = 0; i < N; i++) {
        const a = (i + .5) * 2 * Math.PI / N, h = Math.PI / N, sec = [...G.arc([0, 0], rim, a - h, a + h), ...G.arc([0, 0], hub, a + h, a - h)];
        const cut = [-1, 1].map(k => { const d = [Math.cos(a + k * h), Math.sin(a + k * h)]; return G.bar([0, 0], d, 0, rw, mix(1, 1.35, .5) * sw); });
        win.push(...G.soften(G.diff([sec], cut), Math.min(1.2, rw * .06)).filter(r => G.area(r) > 4));
      }
      return win.length ? G.diff(s, win) : s;
    };
    const names = ['posteriore destra', 'posteriore sinistra', 'anteriore destra', 'anteriore sinistra'];
    axles.forEach((ax, a) => [-1, 1].forEach((sd, b) => {
      const c = crosses[xs.findIndex(s => s.axle && s.x === ax)];
      for (let k = 0; k < nd; k++) {
        const z = sd * (zw + T / 2 + k * T), o = k === nd - 1, mk = [G.circle([ax, rw], rim + Math.max(.8, (rw - rim) * .3)), G.circle([ax, rw], (hub + .2))].map(loop);
        if (look.wheel === 'steel') for (let b = 0; b < 4; b++) { const a = b * Math.PI / 2 + Math.PI / 4, r = (hub + .2 + rim) / 2; mk.push(loop(G.circle([ax + r * Math.cos(a), rw + r * Math.sin(a)], Math.max(.5, rw * .045)))); }
        const q = M.part({ id: 'wheel' + a + b + k, name: nd > 1 ? 'Ruota {0}, disco {1}' : 'Ruota {0}', args: [{ t: names[a * 2 + b] }, k + 1], group: 'wheel', frame: M.side(z), flip: sd < 0, shape: G.move(disc(), v => [v[0] + ax, v[1] + rw]), marks: o && p.details ? mk : [], ex: [0, -.06, sd * (.42 + .07 * k)], ax, sd });
        M.tab(c, q, up, rw, th, { side: sd, root: T * 2, trim: !k }); wheels.push(q);
      }
    }));

    let ala = null;
    if (wing) {
      const ch = Math.max(.088 * L, wing.w + 2 * wall + 2), sp = W * .84, x = wing.x - .008 * L, e = (a, b) => [a, b];
      const s = [G.spline([e(x - ch * .62, -sp), e(x - ch * .5, -sp * .5), e(x - ch * .5, sp * .5), e(x - ch * .62, sp), e(x + ch * .2, sp * 1.0), e(x + ch * .52, sp * .62), e(x + ch * .6, 0), e(x + ch * .52, -sp * .62), e(x + ch * .2, -sp * 1.0)], true)];
      ala = M.part({ id: 'wing', name: 'Alettone', group: 'wing', frame: M.flat(wing.y + T / 2), shape: s, marks: p.details ? [G.spline([[x - ch * .36, -sp * .9], [x - ch * .3, 0], [x - ch * .36, sp * .9]], false, 1)] : [], ex: [0, .42, 0] });
      for (const l of longs) if (Math.abs(Math.abs(l.frame.o[2]) - wing.z) < .5) M.tab(l, ala, [1, 0, 0], wing.x, wing.w - 2.4, { side: 1, root: T, span: wing.w / 2 + .2 });
    }
    let base = null;
    if (withBase) base = Modelli.stand(M, { text: plate, box: [-.5 * L - .03 * L, -W - .035 * L, .53 * L, W + .035 * L], feet: wheels.filter(w => Math.abs(Math.abs(w.frame.o[2]) - zw - T / 2) < .1).map(w => ({ part: w, x: w.ax, h: Math.min(2.4 * T, rw * .7), root: T })) });

    const dn = [0, -1, 0], mid = crosses.map((c, i) => [c, i]).sort((a, b) => Math.abs(a[1] - crosses.length / 2) - Math.abs(b[1] - crosses.length / 2)).map(a => a[0]);
    M.step('Sezioni longitudinali', 'Disponi le sezioni longitudinali interne una accanto all\'altra, in ordine di numero, con le fessure verso l\'alto e il muso dalla stessa parte.', longs.slice(1, -1).map(part => ({ part, dir: up })));
    M.step('Sezioni trasversali', 'Cala le sezioni trasversali dall\'alto, cominciando da quelle centrali. Ognuna entra in tutte le longitudinali: premi poco per volta, da un lato all\'altro.', mid.map(part => ({ part, dir: dn })));
    M.step('Fiancate', 'Cala le due fiancate dall\'alto: i parafanghi scavalcano le linguette degli assi. L\'incisione resta verso l\'esterno.', [longs[0], longs[nL - 1]].map(part => ({ part, dir: dn })));
    if (ala) M.step('Alettone', 'Infila l\'alettone sulle due linguette che sporgono in coda.', [{ part: ala, dir: dn }]);
    M.step('Ruote', nd > 1 ? 'Infila i dischi delle ruote sulle linguette degli assi: prima quelli interni, poi quelli con il bordo inciso. Le ruote restano ferme.' : 'Infila le ruote sulle linguette degli assi. Le ruote restano ferme.', wheels.map(part => ({ part, dir: [0, 0, -part.sd] })));
    if (base) M.step('Base', 'Appoggia l\'auto sulla base, infilando le linguette delle ruote nelle fessure.', [{ part: base, dir: up }]);
    M.unit = L; return M.finish();
  }
  return { build, curve, loop };
})();
