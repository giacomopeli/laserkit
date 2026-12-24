// Anteprima 3D: ogni pezzo è la lastra vera, con il suo spessore.
// createView crea una vista indipendente: una serve ai modelli (Vista), un'altra alla pagina Puzzle.
const createView = () => {
  const G = Geo, V = Kit.v3, TH = THREE;
  let gl, scene, cam, sun, root, ground, M = null, items = [], canvas, W = 0, H = 0, queued = false, faceMap, sel = null, dark = false, onPaint = () => {};
  const S = { yaw: .7, pitch: .3, dist: 600, target: [0, 0, 0], explode: 0, open: 0, alpha: 1, marks: true, auto: true, lit: false, pose: null };   // pose: montaggio animato, dà la posizione di ogni pezzo
  // materiali: tinte delle lastre, bordo tagliato, linee, venatura, trasparenza
  const SKIN = { birch: [[0xeed9b2, 0xe8d0a4, 0xf2e2c0, 0xe4ca9b, 0xecd6ad], 0xa97c4c, 0x54351a, 1, 1], mdf: [[0xc9a577, 0xc4a071, 0xcdaa7d], 0x7a5730, 0x3f2a14, 0, 1], walnut: [[0x7d5538, 0x754e33, 0x855c3e], 0x452b19, 0x1f110a, 1, 1], bamboo: [[0xe9cf8c, 0xe3c881, 0xeed697], 0xb08b45, 0x5f4518, 1, 1], card: [[0xc49a6c, 0xbf9566, 0xc99f72], 0x9b7448, 0x4d3317, 0, 1], black: [[0x35373a, 0x303235, 0x3a3c40], 0x1b1c1e, 0xd8dcdc, 0, 1], acrylic: [[0xbfe3ee, 0xb7dfec, 0xc7e7f1], 0x5fb0c9, 0x2a6f86, 0, .42] };
  let skin = SKIN.birch, still = false, day = [], floor, glow = null;   // glow: lampadina, cavo e luce delle lampade

  function init(cv, paint) {
    canvas = cv; onPaint = paint || onPaint;
    try { gl = new TH.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { gl = null; return false; }
    gl.shadowMap.enabled = true; gl.shadowMap.type = TH.PCFShadowMap; gl.toneMapping = TH.NeutralToneMapping; gl.toneMappingExposure = 1.14;
    scene = new TH.Scene(); cam = new TH.PerspectiveCamera(28, 1, 1, 10000);
    const sky = new TH.HemisphereLight(0xffffff, 0xc9b79c, 1.75); scene.add(sky);
    sun = new TH.DirectionalLight(0xfff3df, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; scene.add(sun, sun.target);
    const fill = new TH.DirectionalLight(0xdfeaff, .7); fill.position.set(-1, .5, -1); scene.add(fill); day = [[sky, 1.75], [sun, 2.5], [fill, .7]];
    ground = new TH.Mesh(new TH.PlaneGeometry(1, 1), new TH.ShadowMaterial({ opacity: .2 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    floor = { day: ground.material, night: new TH.MeshStandardMaterial({ color: 0x8d8378, roughness: 1 }) }; faceMap = wood(); root = new TH.Group(); scene.add(root); return true;
  }
  // Venatura leggera, disegnata al momento
  function wood() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { const y = r() * 512, a = r() * .07 + .012, w = r() * 2.4 + .4; x.strokeStyle = `rgba(120,78,30,${a})`; x.lineWidth = w; for (const d of [-512, 0, 512]) { x.beginPath(); for (let k = 0; k <= 512; k += 16) x.lineTo(k, y + d + Math.sin(k / 512 * 2 * Math.PI + i) * 5 + Math.sin(k / 256 * 2 * Math.PI + i * 2) * 2); x.stroke(); } }
    const t = new TH.CanvasTexture(c); t.wrapS = t.wrapT = TH.RepeatWrapping; t.colorSpace = TH.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const buf = (g, n, a, k = 3) => g.setAttribute(n, new TH.Float32BufferAttribute(a, k));

  // Parete curva: si divide in strisce, così la lastra segue la piega
  function strips(q) { const b = G.bbox(q.shape), n = Math.ceil((b[2] - b[0]) / 3), o = []; for (let i = 0; i < n; i++) { const x = b[0] + (b[2] - b[0]) * i / n; o.push(...G.inter(q.shape, [G.rect(x, b[1] - 1, x + (b[2] - b[0]) / n, b[3] + 1)])); } return o.filter(r => G.area(r) > 0); }
  const dense = r => r.flatMap((b, j) => { const a = r[(j || r.length) - 1], n = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / 3)); return Array.from({ length: n }, (_, k) => G.lerp(a, b, (k + 1) / n)); });
  function plate(q, T, i) {
    const f = q.frame, rings = q.bend ? q.shape.map(dense) : q.shape.map(r => G.simplify(r, .03)), outer = rings.find(r => G.area(r) > 0), holes = rings.filter(r => G.area(r) < 0), TO = (v, h) => Kit.at(q, v, h);
    const slope = (v, n) => { if (!q.bend) return n; const d = V.sub(TO([v[0] + .05, v[1]], 0), TO([v[0] - .05, v[1]], 0)), u = V.unit(d), w = V.cross(u, f.v); const a = V.dot(n, f.u), b = V.dot(n, f.v), c = V.dot(n, f.n); return f.u.map((_, k) => u[k] * a + f.v[k] * b + w[k] * c); };
    const P2 = [outer, ...holes].map(r => r.map(v => new TH.Vector2(v[0], v[1]))), tri = TH.ShapeUtils.triangulateShape(P2[0], P2.slice(1)), all = [outer, ...holes].flat();
    const pos = [], uv = [], nor = [], put = (v, h, n) => { const p = TO(v, h); pos.push(...p); nor.push(...slope(v, n)); uv.push(v[0] / 90 + i * .37, v[1] / 90 + i * .21); };
    const back = V.mul(f.n, -1); if (q.bend) for (const s of strips(q)) { const t2 = TH.ShapeUtils.triangulateShape(s.map(v => new TH.Vector2(v[0], v[1])), []); for (const t of t2) { for (const k of t) put(s[k], T / 2, f.n); for (const k of [t[0], t[2], t[1]]) put(s[k], -T / 2, back); } } else for (const t of tri) { for (const k of t) put(all[k], T / 2, f.n); for (const k of [t[0], t[2], t[1]]) put(all[k], -T / 2, back); }
    const nf = pos.length / 3;
    for (const r of [outer, ...holes]) r.forEach((b, j) => {
      const a = r[(j || r.length) - 1], d = G.unit(G.sub(b, a)), n = [0, 1, 2].map(k => f.u[k] * d[1] - f.v[k] * d[0]);
      for (const [v, h] of [[a, -T / 2], [b, -T / 2], [b, T / 2], [a, -T / 2], [b, T / 2], [a, T / 2]]) put(v, h, n);
    });
    const g = new TH.BufferGeometry(); buf(g, 'position', pos); buf(g, 'normal', nor); buf(g, 'uv', uv, 2); g.addGroup(0, nf, 0); g.addGroup(nf, pos.length / 3 - nf, 1);
    const mats = [new TH.MeshStandardMaterial({ map: faceMap, roughness: .82 }), new TH.MeshStandardMaterial({ roughness: .9 })];
    const mesh = new TH.Mesh(g, mats); mesh.castShadow = mesh.receiveShadow = true;
    const e = []; for (const r of [outer, ...holes]) r.forEach((b, j) => { const a = r[(j || r.length) - 1]; for (const h of [T / 2 + .03, -T / 2 - .03]) e.push(...TO(a, h), ...TO(b, h)); });
    const eg = new TH.BufferGeometry(); buf(eg, 'position', e); const edges = new TH.LineSegments(eg, new TH.LineBasicMaterial({ color: 0x5b3a1b, transparent: true, opacity: .55 })); mesh.add(edges);
    const marks = new TH.LineSegments(new TH.BufferGeometry(), new TH.LineBasicMaterial({ color: 0x54351a, transparent: true, opacity: .95 })); mesh.add(marks);
    const paint = q.paint && q.paint.length ? painted(q, T) : null; if (paint) mesh.add(paint);
    return { q, i, mesh, mats, edges, marks, paint, T };
  }
  // Zone incise a riempimento sulla faccia di sopra: q.paint = [{ outer, holes }]
  function painted(q, T) {
    const pos = [], points = r => r.map(v => new TH.Vector2(v[0], v[1]));
    for (const { outer, holes } of q.paint) { const all = [outer, ...holes].flat(); for (const t of TH.ShapeUtils.triangulateShape(points(outer), holes.map(points))) for (const k of t) pos.push(...Kit.to3(q.frame, all[k], T / 2 + .04)); }
    const g = new TH.BufferGeometry(); buf(g, 'position', pos); buf(g, 'normal', pos.map((_, i) => q.frame.n[i % 3])); return new TH.Mesh(g, new TH.MeshStandardMaterial({ color: skin[2], roughness: .95 }));
  }
  function drawMarks(o) {
    const { q, T } = o, h = (q.flip ? -1 : 1) * (T / 2 + .05), a = [], line = l => { for (let i = 1; i < l.length; i++) a.push(...Kit.at(q, l[i - 1], h), ...Kit.at(q, l[i], h)); };
    q.marks.forEach(line); for (const l of q.slits || []) for (const k of [h, -h]) for (let i = 1; i < l.length; i++) a.push(...Kit.at(q, l[i - 1], k), ...Kit.at(q, l[i], k)); if (q.label) q.label.lines.forEach(line);
    o.marks.geometry.dispose(); o.marks.geometry = new TH.BufferGeometry(); buf(o.marks.geometry, 'position', a);
  }
  /* ---- Lampade: lampadina nel suo ingombro, cavo della sospensione, luce accesa ---- */
  // La copia ridotta di three.js non esporta la luce puntiforme, ma il suo motore la conosce: si ricava dalle classi di base
  function point(color) {
    const Light = Object.getPrototypeOf(TH.HemisphereLight), Shadow = Object.getPrototypeOf(sun.shadow.constructor), l = new Light(color, 0); l.isPointLight = true; l.type = 'PointLight'; l.distance = 0; l.decay = 2;
    l.shadow = new Shadow(new TH.PerspectiveCamera(90, 1, 2, M.unit * 12)); l.shadow.isPointLightShadow = true; return l;
  }
  // Solido di rotazione attorno all'asse y: p = [[raggio, altezza]...]
  function lathe(p, n = 40) {
    const pos = [], nor = [], v = (i, a) => [p[i][0] * Math.cos(a), p[i][1], p[i][0] * Math.sin(a)], g = new TH.BufferGeometry();
    for (let i = 1; i < p.length; i++) { const d = G.unit(G.sub(p[i], p[i - 1])); for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, b = (k + 1) * 2 * Math.PI / n, N = a => [d[1] * Math.cos(a), -d[0], d[1] * Math.sin(a)]; for (const [j, c] of [[i - 1, a], [i, a], [i, b], [i - 1, a], [i, b], [i - 1, b]]) { pos.push(...v(j, c)); nor.push(...N(c)); } } }
    buf(g, 'position', pos); buf(g, 'normal', nor); return g;
  }
  function bulb() {
    if (glow) { root.remove(glow.g); glow.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.dispose) o.dispose(); }); glow = null; } if (!M || !M.light) return;
    const { y0, y1, r } = M.light, h = y1 - y0, up = M.lamp && M.lamp.hang, g = new TH.Group(), P = [], n = 24, tip = Math.min(r, h / 2);
    // dal portalampada alla punta: collo, raccordo, calotta; se è bassa e larga è un modulo a disco
    if (h > 1.2 * r) { const nk = r * .42; P.push([0, 0], [nk, 0], [nk, h * .12]); for (let i = 1; i <= 8; i++) P.push([nk + (r - nk) * G.smooth(0, 1, i / 8), h * .12 + Math.max(0, h - tip - h * .12) * i / 8]); for (let i = 1; i <= n; i++) P.push([r * Math.cos(i / n * Math.PI / 2), h - tip + tip * Math.sin(i / n * Math.PI / 2)]); }
    else { const e = Math.min(r, h) * .3; P.push([0, 0], [r, 0], [r, h - e]); for (let i = 1; i <= 8; i++) P.push([r - e + e * Math.cos(i / 8 * Math.PI / 2), h - e + e * Math.sin(i / 8 * Math.PI / 2)]); P.push([0, h]); }
    const pts = P.map(([x, y]) => [Math.max(0, x), up ? y1 - y : y0 + y]); if (up) pts.reverse();
    const mat = new TH.MeshStandardMaterial({ color: 0xfff6e2, emissive: 0xffd9a0, roughness: .35, side: TH.DoubleSide }), body = new TH.Mesh(lathe(pts), mat); g.add(body);
    if (up) { const l = M.unit * .8, c = new TH.Mesh(lathe([[1.8, 0], [1.8, l]], 12), new TH.MeshStandardMaterial({ color: 0x25282a, roughness: .7 })); c.position.y = y1; g.add(c); }
    const lamp = point(0xffc98a); lamp.position.y = up ? y1 - h * .6 : y0 + h * .6; lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.radius = 3; lamp.shadow.normalBias = .6; g.add(lamp); root.add(g); glow = { g, mat, lamp };
  }
  // Di notte resta solo la lampada: luci di scena quasi spente, pavimento vero che riceve ombre e chiarore
  function light() {
    const on = !!(glow && S.lit && !still); day.forEach(([l, k]) => l.intensity = on ? k * .17 : k); sun.castShadow = !on; ground.material = on ? floor.night : floor.day; scene.background = on ? new TH.Color(0x101214) : null; scene.fog = on ? { isFog: true, color: new TH.Color(0x101214), near: S.dist + M.unit, far: S.dist + M.unit * 5 } : null;
    if (glow) { glow.g.visible = !still; glow.mat.emissiveIntensity = on ? 2.2 : .12; glow.lamp.intensity = on ? M.unit * M.unit * 1.5 : 0; glow.lamp.visible = on; }
  }
  const free = o => { root.remove(o.mesh); o.mesh.geometry.dispose(); o.edges.geometry.dispose(); o.marks.geometry.dispose(); if (o.paint) { o.paint.geometry.dispose(); o.paint.material.dispose(); } [...o.mats, o.edges.material, o.marks.material].forEach(m => m.dispose()); };

  function show(model, reset) {
    M = model; if (!gl) return; items.forEach(free); items = []; const id = sel && sel.id; if (!M) { sel = null; bulb(); return; }
    items = M.parts.map((q, i) => plate(q, M.T, i));
    // pila di scatole uguali: le copie sopra la prima sono solo da guardare
    for (let k = 1; k < (M.pile || 1); k++) M.parts.forEach((q, i) => { const o = plate(q, M.T, i); o.ghost = true; o.shift = [0, k * M.pileStep, 0]; items.push(o); }); bulb();
    items.forEach(o => { drawMarks(o); root.add(o.mesh); }); sel = M.parts.find(q => q.id === id) || null;
    const b = size(); if (reset || S.auto) frame(reset);
    const r = Math.max(b.r, 10); sun.position.set(b.c[0] + r * 1.1, b.c[1] + r * 2.6, b.c[2] + r * 1.5); sun.target.position.set(...b.c); const c = sun.shadow.camera; c.left = c.bottom = -r * 1.9; c.right = c.top = r * 1.9; c.near = 1; c.far = r * 7; c.updateProjectionMatrix(); sun.shadow.normalBias = .4; sun.shadow.bias = -.0004;
    ground.scale.setScalar(r * 12); ground.position.set(b.c[0], b.lo[1] - (M.lamp && M.lamp.hang ? M.unit * .45 : .02), b.c[2]); style(); draw();
  }
  function marks() { if (gl) { items.forEach(drawMarks); draw(); } }
  function size(list = items, off = offset) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const o of list) { const m = off(o); box(o).forEach((b, i) => { lo[i] = Math.min(lo[i], b[0] + m[i]); hi[i] = Math.max(hi[i], b[1] + m[i]); }); }
    return { lo, hi, c: lo.map((v, i) => (v + hi[i]) / 2), r: V.len(V.sub(hi, lo)) / 2 };
  }
  // Coperchi, ante e cassetti: giro attorno a un asse { p, d, a } oppure spostamento { m }
  // Coperchi pieghevoli: la lastra cambia curva con l'apertura, quindi il solido si ricalcola
  function flex(o) {
    const a = still ? 0 : S.open; if (!o.q.fold || (o.fold || 0) === a) return; o.fold = a; const q = o.q, was = q.bend; q.bend = q.fold(a);
    const n = plate(q, o.T, o.i); o.mesh.geometry.dispose(); o.mesh.geometry = n.mesh.geometry; o.edges.geometry.dispose(); o.edges.geometry = n.edges.geometry; n.marks.geometry.dispose(); [...n.mats, n.edges.material, n.marks.material].forEach(m => m.dispose()); drawMarks(o); q.bend = was;
    const b = q.box, pts = []; for (let i = 0; i <= 40; i++) for (const v of [b[1], b[3]]) pts.push(q.fold(a)([b[0] + (b[2] - b[0]) * i / 40, v], 0)); o.bounds = [0, 1, 2].map(i => [Math.min(...pts.map(p => p[i])) - o.T / 2, Math.max(...pts.map(p => p[i])) + o.T / 2]);
  }
  const spin = o => { const k = o.q.open; return k && k.d && S.open && !still ? { p: k.p, d: k.d, a: k.a * S.open } : null; };
  const swing = (o, v) => { const r = spin(o); if (!r) return v; const w = V.sub(v, r.p), c = Math.cos(r.a); return V.add(r.p, V.add(V.add(V.mul(w, c), V.mul(V.cross(r.d, w), Math.sin(r.a))), V.mul(r.d, V.dot(r.d, w) * (1 - c)))); };
  function box(o) { flex(o); const b = o.bounds || o.q.box3; if (!spin(o)) return b; const c = Array.from({ length: 8 }, (_, i) => swing(o, [0, 1, 2].map(j => b[j][i >> j & 1]))); return [0, 1, 2].map(j => [Math.min(...c.map(v => v[j])), Math.max(...c.map(v => v[j]))]); }
  const opened = o => o.q.open && o.q.open.m ? V.mul(o.q.open.m, M.unit * S.open) : [0, 0, 0];
  const tone = o => skin[0][o.i % skin[0].length];
  const offset = o => V.add(o.shift ? V.add(opened(o), o.shift) : opened(o), V.mul(V.add(o.q.ex, o.q.up && o.q.more ? V.mul(o.q.up, o.q.more) : [0, 0, 0]), M.unit * S.explode));
  function frame(reset) { const b = size(); S.target = b.c; if (reset && M.info.view) { S.yaw = M.info.view[0]; S.pitch = M.info.view[1]; } S.dist = fitDist(items, offset, b, W / H, S.yaw, S.pitch) * 1.06; S.auto = true; }
  const axes = (yaw, pitch) => { const f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], r = [Math.cos(yaw), 0, -Math.sin(yaw)]; return { f, r, u: V.cross(f, r) }; };
  // distanza a cui tutti gli spigoli degli ingombri entrano nell'inquadratura
  function fitDist(list, off, b, ratio, yaw, pitch) {
    const a = axes(yaw, pitch), ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * ratio; let d = 10;
    for (const o of list) { const m = off(o), k = box(o); for (let i = 0; i < 8; i++) { const p = V.sub([0, 1, 2].map(j => k[j][i >> j & 1] + m[j]), b.c), z = V.dot(p, a.f); d = Math.max(d, z + Math.abs(V.dot(p, a.r)) / tx, z + Math.abs(V.dot(p, a.u)) / ty); } }
    return d * 1.04;
  }
  function aim(c, dist, yaw, pitch, ratio) { const a = axes(yaw, pitch); cam.aspect = ratio; cam.near = Math.max(1, dist * .05); cam.far = dist * 12; cam.position.set(...V.add(c, V.mul(a.f, dist))); cam.up.set(0, Math.cos(pitch) < 0 ? -1 : 1, 0); cam.lookAt(...c); cam.updateProjectionMatrix(); }

  function style() {
    for (const o of items) {
      o.hot = null;
      flex(o); const on = o.q === sel, a = on ? 1 : S.alpha * skin[4], r = spin(o); if (r) { const k = Math.sin(r.a / 2); o.mesh.quaternion.set(r.d[0] * k, r.d[1] * k, r.d[2] * k, Math.cos(r.a / 2)); } else o.mesh.quaternion.set(0, 0, 0, 1); o.mesh.position.set(...V.add(offset(o), r ? swing(o, [0, 0, 0]) : [0, 0, 0])); o.mesh.visible = true;
      o.mats.forEach((m, i) => { m.transparent = a < 1; m.opacity = a; m.depthWrite = a > .6; m.color.setHex(on ? (i ? 0x0a564f : 0x2fa899) : i ? skin[1] : tone(o)); if (!on && o.q.tint) m.color.multiplyScalar(o.q.tint); m.map = !i && skin[3] ? faceMap : null; m.needsUpdate = true; }); o.edges.material.color.setHex(skin === SKIN.black ? 0x0c0d0e : 0x5b3a1b); o.marks.material.color.setHex(skin[2]);
      o.edges.material.opacity = a < 1 ? .8 : .55; o.marks.visible = S.marks; if (o.paint) { o.paint.visible = S.marks; o.paint.material.color.setHex(skin[2]); } o.mesh.castShadow = a > .6;
    }
    floor.day.opacity = dark ? .45 : .2; if (S.pose) for (const o of items) place(o, !o.ghost && S.pose(o.q));
  }
  /* ---- Montaggio animato ---- */
  // pose(pezzo): null se non è ancora comparso, altrimenti { move, moving }. I pezzi in arrivo sono colorati; null spegne l'animazione
  function animate(pose) {
    const was = S.pose; S.pose = pose; if (!gl || !M) return;
    if (!pose) { if (was) { style(); if (S.auto) frame(); } } else for (const o of items) place(o, !o.ghost && pose(o.q));
    draw();
  }
  function place(o, at) {
    o.mesh.visible = !!at; if (!at) return; o.mesh.quaternion.set(0, 0, 0, 1); o.mesh.position.set(...at.move); if (o.hot === at.moving) return;
    o.hot = at.moving; o.mats.forEach((m, i) => { m.color.setHex(at.moving ? i ? 0x8a5a10 : 0xf0a83a : i ? skin[1] : tone(o)); if (!at.moving && o.q.tint) m.color.multiplyScalar(o.q.tint); });
  }
  // inquadra una serie di ingombri: il modello e i gruppi montati a parte
  function stage(boxes) {
    if (!gl) return; S.explode = S.open = 0; style(); const list = boxes.map(bounds => ({ q: {}, bounds })), b = size(list, () => [0, 0, 0]);
    S.target = b.c; S.dist = fitDist(list, () => [0, 0, 0], b, W / H, S.yaw, S.pitch) * 1.12; draw();
  }
  function draw() { if (!gl || queued) return; queued = true; requestAnimationFrame(() => { queued = false; paint(); }); }
  function paint() { if (!gl || !M || !W) return; light(); aim(S.target, S.dist, S.yaw, S.pitch, W / H); gl.render(scene, cam); onPaint(); }
  function resize(w, h, dpr) { if (!gl || !w) return; W = w; H = h; gl.setPixelRatio(Math.min(2, dpr)); gl.setSize(w, h, false); if (M && S.auto) frame(); paint(); }
  function pick(x, y) { if (!gl || !M) return null; const r = new TH.Raycaster(); r.setFromCamera(new TH.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const h = r.intersectObjects(items.map(o => o.mesh), false)[0]; return h ? items.find(o => o.mesh === h.object).q : null; }
  function select(q) { sel = q; if (gl) { style(); draw(); } }
  function set(o) { Object.assign(S, o); if (gl && M) { style(); if (('explode' in o || 'open' in o) && S.auto) frame(); draw(); } }
  function orbit(dx, dy) { S.yaw -= dx * .008; S.pitch = Math.max(-1.45, Math.min(1.5, S.pitch + dy * .008)); draw(); }
  function pan(dx, dy) { const a = axes(S.yaw, S.pitch), k = 2 * S.dist * Math.tan(cam.fov * Math.PI / 360) / H; S.target = V.add(S.target, V.add(V.mul(a.r, -dx * k), V.mul(a.u, dy * k))); S.auto = false; draw(); }
  function zoom(k) { S.dist = Math.max(20, Math.min(9000, S.dist / k)); S.auto = false; draw(); }
  function look(yaw, pitch) { S.yaw = yaw; S.pitch = pitch; frame(); draw(); }
  // Dove si trova un punto del pezzo sullo schermo, per l'etichetta
  function project(q) { const o = items.find(o => o.q === q); if (!o) return null; const s = offset(o), b = swing(o, q.box3.map(k => (k[0] + k[1]) / 2)).map((k, i) => k + s[i]), v = new TH.Vector3(...b).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }

  // Figura di un passaggio: i pezzi già montati più chiari, quelli nuovi colorati e un po' staccati
  function snapshot(done, fresh, w, h, plain) {
    if (!gl) return ''; still = true; light(); const keep = { W, H, pr: gl.getPixelRatio(), sel, g: ground.material.opacity };
    const list = items.filter(o => !o.ghost && done.includes(o.q) || !o.ghost && fresh.some(f => f.part === o.q)), gap = o => { const f = fresh.find(f => f.part === o.q); return f ? V.mul(f.dir, -M.unit * (f.gap ?? .1)) : [0, 0, 0]; };
    for (const o of items) { flex(o); const f = fresh.some(f => f.part === o.q); o.mesh.visible = list.includes(o); o.mesh.quaternion.set(0, 0, 0, 1); o.mesh.position.set(...gap(o)); o.mats.forEach((m, i) => { m.transparent = false; m.opacity = 1; m.depthWrite = true; m.color.setHex(f ? (i ? 0x8a5a10 : 0xf0a83a) : plain ? (i ? skin[1] : tone(o)) : (i ? 0xb9a58a : 0xf3ebdc)); if (plain && o.q.tint) m.color.multiplyScalar(o.q.tint); m.needsUpdate = true; }); o.mesh.castShadow = true; o.marks.visible = true; }
    ground.material.opacity = .12; const b = size(list, gap), v = M.info.view; gl.setPixelRatio(1); gl.setSize(w, h, false);
    aim(b.c, fitDist(list, gap, b, w / h, v[0], v[1]) * 1.05, v[0], v[1], w / h); gl.setClearColor(0xffffff, 1); gl.render(scene, cam); const url = canvas.toDataURL('image/jpeg', .9);
    still = false; gl.setClearColor(0, 0); gl.setPixelRatio(keep.pr); gl.setSize(keep.W || 300, keep.H || 150, false); style(); paint(); return url;
  }
  // Immagine della vista così com'è, su fondo bianco
  function picture(done) { if (!gl || !M) return; aim(S.target, S.dist, S.yaw, S.pitch, W / H); gl.setClearColor(0xffffff, 1); gl.render(scene, cam); canvas.toBlob(b => { gl.setClearColor(0, 0); paint(); done(b); }, 'image/png'); }
  const material = k => { skin = SKIN[k] || SKIN.birch; if (gl && M) { style(); draw(); } };
  return { init, picture, material, show, marks, select, set, orbit, pan, zoom, look, animate, stage, frame: () => { frame(); draw(); }, resize, pick, project, snapshot, state: S, theme: d => { dark = d; if (gl && M) { style(); draw(); } }, get ready() { return !!gl; }, get selected() { return sel; } };
};
const SKINS = { birch: 'Betulla', mdf: 'MDF', walnut: 'Noce', bamboo: 'Bambù', card: 'Cartone', black: 'Nero opaco', acrylic: 'Acrilico' };
const Vista = createView();
