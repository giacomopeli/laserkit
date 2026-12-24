// Cerniere flessibili: i tagli stanno nella zona, non si toccano, lasciano il ponte chiesto e la lastra resta un pezzo solo.
// Uso: node tests/flessibile.js
const { Flessibile: F, Geo: G, Modelli, Fogli, Kit } = require('../scripts/sorgenti.js').load(), KERF = .15;
let done = 0, bad = 0; const say = (n, ok) => { done++; if (!ok) { bad++; console.log('KO ' + n); } };

/* ---- Misure ---- */
// aperture: linee chiuse, oppure aperte sul bordo della lastra, con i due capi alla stessa quota. Il loro interno cade
const drops = l => l.length > 2 && Math.abs(l[0][1] - l[l.length - 1][1]) < 1e-6;
// distanza fra due spezzate, 0 se si incrociano
function between(a, b, enough) {
  let m = Infinity; const A = G.bbox([a]), B = G.bbox([b]); if (A[0] - enough > B[2] || B[0] - enough > A[2] || A[1] - enough > B[3] || B[1] - enough > A[3]) return m;
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
    const [p, q, r, s] = [a[i - 1], a[i], b[j - 1], b[j]]; if (side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0) return 0;
    m = Math.min(m, G.segDist(p, r, s), G.segDist(q, r, s), G.segDist(r, p, q), G.segDist(s, p, q));
  }
  return m;
}
const closest = slits => { let m = Infinity; for (let i = 0; i < slits.length; i++) for (let j = i + 1; j < slits.length; j++) m = Math.min(m, between(slits[i], slits[j], 3)); return m; };
// la lastra dopo il taglio: ogni linea si allarga del raggio, i ritagli delle linee chiuse cadono
function after(shape, slits, width) {
  const gone = slits.flatMap(l => [...l.slice(1).map((v, i) => G.bar(l[i], G.unit(G.sub(v, l[i])), -width / 2, G.dist(v, l[i]) + width / 2, width)), ...(drops(l) ? [G.dist(l[0], l[l.length - 1]) < 1e-6 ? l.slice(0, -1) : l] : [])]);
  return G.diff(shape, G.merge(gone)).filter(r => G.area(r) > .05);
}

/* ---- I disegni, su molte misure ---- */
const kinds = F.PATTERNS.map(p => p[0]);
for (const kind of kinds) for (const [w, h] of [[20, 25], [40, 60], [60, 100]]) for (const pitch of [1, 1.5, 2, 3, 5]) for (const bridge of [2, 5]) for (const edge of [false, true]) {
  const name = `${kind} ${w}×${h} passo ${pitch} ponte ${bridge}${edge ? ' bordi interi' : ''}`, zone = { u0: 10, u1: 10 + w, v0: -5, v1: h - 5 }, rows = Math.max(1, Math.round(h / (18 + bridge)));
  const o = { pitch, rows, half: bridge / 2, shut: () => [edge, edge] }, s = F.slits(kind, zone, o), step = F.stepOf(kind, pitch, bridge);
  say(name + ': vuoto', s.length > 0 && s.every(l => l.length > 1 && l.flat().every(Number.isFinite)));
  say(name + ': fuori dalla zona', s.flat().every(v => v[0] >= zone.u0 - 1e-6 && v[0] <= zone.u1 + 1e-6 && v[1] >= zone.v0 - 1e-6 && v[1] <= zone.v1 + 1e-6));
  if (edge) say(name + ': bordo tagliato', s.flat().every(v => v[1] > zone.v0 + .5 && v[1] < zone.v1 - .5));
  // fra due tagli in fila c'è il ponte; di fianco la striscia, più stretta dove il taglio è inclinato o aperto
  const strip = (step - F.opening(kind, pitch) * (kind === 'ellipse' ? .87 : .5)) * (edge ? .7 : .78), need = Math.min(bridge * .85, strip), have = closest(s);
  say(`${name}: tagli troppo vicini ${have.toFixed(2)} < ${need.toFixed(2)}`, have >= need - .02);
  if (pitch >= 1.5 || !F.opening(kind, pitch)) say(name + ': lastra spezzata', after([G.rect(0, zone.v0, w + 20, zone.v1)], s, KERF).length === 1);
  say(name + ': non ripetibile', JSON.stringify(F.slits(kind, zone, o)) === JSON.stringify(s));
}

/* ---- Il modello ---- */
const make = o => Modelli.build({ ...Modelli.defaults('cerniera'), ...o }), info = Modelli.get('cerniera'), READY = info.fields[0].f[0].preset;
function look(name, o, strict) {
  let M; try { M = make(o); } catch (e) { return say(name + ' ' + e.stack.split('\n').slice(0, 2).join(' '), false); }
  const q = M.qa, wrong = ['bodies', 'orphan', 'missing', 'clashes', 'blocked', 'joints', 'thin'].filter(k => q[k].length); say(`${name}: ${wrong}`, !wrong.length);
  say(`${name}: sta in piedi ${q.balance.margin.toFixed(1)}`, q.balance.margin >= q.need);
  const S = Fogli.compose(M); if (strict) say(name + ': misure ritoccate o fuori foglio', !M.notes.length && !S.out.length && !M.alerts.some(a => a[0] === 'warn'));
  say(name + ': tagli nei fogli', !!S.out.length || S.docs.reduce((n, d) => n + d.items.filter(i => i.layer === 'INT' && !i.closed).length, 0) === M.parts.reduce((n, p) => n + p.slits.length, 0));
  for (const p of M.parts) {
    say(name + ': tagli fuori dalla lastra', p.slits.flat().every(v => v[0] > p.box[0] + 3 && v[0] < p.box[2] - 3)); if (p.slits.length < 900) say(name + ': pezzo spezzato', after(p.shape, p.slits, KERF).length === 1);
    if (!p.bend) continue;
    // la piega non allunga la lastra a metà spessore, e le due ali non si toccano
    const y = (p.box[1] + p.box[3]) / 2, n = 240, at = i => p.box[0] + (p.box[2] - p.box[0]) * i / n;
    for (const f of [p.bend, p.fold(0), p.fold(.5), p.fold(1)]) {
      const l = Array.from({ length: n + 1 }, (_, i) => f([at(i), y], 0)); let long = 0, near = Infinity; for (let i = 1; i <= n; i++) long += Math.hypot(...l[i].map((v, k) => v - l[i - 1][k]));
      say(`${name}: lunghezza ${long.toFixed(2)}`, Math.abs(long / (p.box[2] - p.box[0]) - 1) < .003);
      for (let i = 0; i <= n; i += 3) for (let j = i + 1; j <= n; j += 3) if (at(j) - at(i) > 4 * M.T + 4) near = Math.min(near, Math.hypot(...l[i].map((v, k) => v - l[j][k]))); say(`${name}: ali a ${near.toFixed(1)} mm`, near > M.T);
    }
    const flat = p.fold(1), a = flat(p.box.slice(0, 2), 0), b = flat(p.box.slice(2), 0); say(name + ': distesa', Math.abs(Math.hypot(...a.map((v, k) => v - b[k])) - Math.hypot(p.box[2] - p.box[0], p.box[3] - p.box[1])) < 1e-6);
  }
}
look('iniziale', {}, true); for (const k in READY) look(k, READY[k], true);
for (const flexK of kinds) for (const angle of [0, 1, 45, 90, 180, 200, 270, 330, 360]) look(`${flexK} ${angle}°`, { flexK, angle });
for (const o of [{ width: 30, height: 20 }, { width: 1200, height: 1200 }, { radius: 5 }, { radius: 500, angle: 180 }, { pitch: 1 }, { pitch: 8 }, { bridge: 15, link: 8 }, { link: 80 }, { T: 1.5 }, { T: 8 }, { kerf: 0 }, { corner: 60 }, { holes: true, hole: 20 }, { holes: true, height: 20 }]) for (const flexK of kinds) look(JSON.stringify({ ...o, flexK }), { ...o, flexK, bedW: 3000, bedH: 2000, sheetW: 3000, sheetH: 2000 });
for (const flexK of kinds) for (const o of [{}, { count: 8, inc: 2 }, { count: 3, strip: 20, long: 20 }, { pitch: 1, inc: .1 }]) look('campione ' + JSON.stringify({ flexK, ...o }), { sample: true, flexK, ...o, bedW: 2000, bedH: 1500, sheetW: 2000, sheetH: 1500 });
{ const M = make({ sample: true }); say('ogni striscia ha il suo passo', new Set(M.parts.map(p => JSON.stringify(p.slits))).size === M.parts.length && M.parts.every(p => p.marks.length)); }

/* ---- Le scatole ---- */
for (const flexK of kinds) for (const [id, o] of [['sagome', { shape: 'round', wallK: 'flex' }], ['sagome', { shape: 'rrect', wallK: 'flex', cap: 'closed' }], ['sagome', { shape: 'heart', wallK: 'flex' }], ['avvolta', {}], ['avvolta', { front: 'finger' }]]) {
  const name = `${id} ${JSON.stringify(o)} ${flexK}`, M = Modelli.build({ ...Modelli.defaults(id), ...o, flexK, pitch: 2.5 }), q = M.qa, bent = M.parts.filter(p => p.slits && p.slits.length);
  say(name + ': senza tagli', bent.length > 0); say(name + ': controlli', !['bodies', 'orphan', 'missing', 'clashes', 'blocked', 'joints'].some(k => q[k].length));
  for (const p of bent) { say(name + ': tagli vicini ' + closest(p.slits).toFixed(2), closest(p.slits) > .6); say(name + ': parete spezzata', after(p.shape, p.slits, KERF).length === 1); }
}

/* ---- Raggio minimo e controlli che devono scattare ---- */
const base = { kind: 'lines', pitch: 2, bridge: 4, T: 3, kerf: .15 }, R = o => F.minRadius({ ...base, ...o });
say('raggio minimo: passo 2, spessore 3, kerf 0,15', Math.abs(R({}) - 20) < 1e-9); say('più fitto, più stretto', R({ pitch: 1 }) < R({})); say('più spesso, più largo', R({ T: 6 }) > R({})); say('le aperture aiutano', R({ kind: 'diamond' }) < R({}));
say('piega stretta segnalata', make({ radius: 8 }).alerts[0][0] === 'warn'); say('piega larga accettata', make({ radius: 60 }).alerts[0][0] === 'ok');
say('scatola con piega stretta', Modelli.build({ ...Modelli.defaults('avvolta'), pitch: 5 }).alerts.some(a => a[1] === 'Piega molto stretta')); say('scatola con piega larga', !(Modelli.build({ ...Modelli.defaults('avvolta'), radius: 40, bend: 40, height: 100 }).alerts || []).length);
say('giro completo ridotto', make({ angle: 360 }).notes.some(n => /ali/.test(n[0])));
{ const s = F.slits('lines', { u0: 0, u1: 20, v0: 0, v1: 40 }, { pitch: 2, rows: 2, half: 2 }), cut = [...s, [[10, 0], [10, 40]]]; say('un taglio da parte a parte si vede', after([G.rect(-5, 0, 25, 40)], cut, KERF).length === 2); say('due tagli che si toccano si vedono', closest([...s, [[0, 5], [6, 5]]]) === 0); }
console.log(`Cerniere flessibili: ${done} prove, ` + (bad ? bad + ' fallite' : 'tutte superate')); process.exit(bad ? 1 : 0);
