// Prove del motore delle lampade: modelli pronti, estremi di ogni misura, combinazioni a caso, controlli che devono fallire.
// Uso: node tests/lampade.js [modello] [v = mostra tutto]
const part = require('./parti.js')(__filename, 'Lampade'); if (!part) return;
const { Geo: G, Kit, Modelli, Fogli, Lampade } = require('../scripts/sorgenti.js').load(), V = Kit.v3;
const args = process.argv.slice(2), verbose = args.includes('v'), only = args.find(a => a !== 'v'); let good = 0, bad = 0, slow = [0, ''], turn = 0;
const say = (name, err) => { if (err.length) { bad++; console.log('KO ' + name + '\n     ' + err.slice(0, 6).join('\n     ')); } else { good++; if (verbose) console.log('ok ' + name); } };
const ids = l => l.slice(0, 5).map(q => q.id).join(' '), LIST = Modelli.list.filter(m => m.page === 'lamp' && (!only || m.id === only)), menus = m => m.fields.flatMap(s => s.f).filter(f => f.menu), numbers = m => m.fields.flatMap(s => s.f).filter(f => f.a !== undefined);

/* ---- Controlli su un modello costruito ---- */
function look(M, p, strict) {
  const e = [], q = M.qa, no = (c, s) => { if (c) e.push(s); };
  for (const k of ['bodies', 'orphan', 'missing', 'thin']) no(q[k].length, k + ': ' + ids(q[k]));
  no(q.joints.length, 'incastri: ' + q.joints.length + ' ' + q.joints.slice(0, 2).map(j => j.a.id + '/' + j.b.id + ' ' + [j.depthA, j.depthB, j.rest].map(x => x && x.toFixed(2)))); no(q.clashes.length, 'urti: ' + q.clashes.slice(0, 3).map(c => c.a.id + '/' + c.b.id + ' ' + c.w.toFixed(2)));
  no(q.blocked.length, 'montaggio: ' + q.blocked.slice(0, 3).map(c => c.part.id + ' da ' + c.by.id)); no(!M.lamp || !M.light || !M.alerts || !M.tips || !M.unit || !M.size, 'dati per la pagina');
  no(!(M.light.y1 > M.light.y0 && M.light.r === p.bulbD / 2), 'luce'); no(JSON.stringify([M.size, M.extra, M.alerts, M.notes]).match(/null|NaN|undefined|Infinity/), 'valori vuoti ' + JSON.stringify([M.size, M.extra, M.alerts, M.notes]).slice(0, 300));
  no(M.parts.some(o => !o.area || o.shape.some(r => r.length < 3 || r.some(v => !isFinite(v[0] + v[1])))), 'contorni');
  no(!M.lamp.hang && Math.abs(Math.min(...M.parts.map(o => o.box3[1][0]))) > .05, 'non poggia a terra'); no(!M.lamp.hang && !(q.balance.margin > 0), 'appoggio ' + q.balance.margin);
  no(M.air < Lampade.air(p) - .01, 'luce a ' + M.air + ' mm dal legno');
  // la luce passa davvero libera: controllo per altra via, con un prisma di otto lati attorno alla lampadina
  const L = M.light, r = L.r, hull = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return { frame: { o: [r * Math.cos(a), 0, r * Math.sin(a)], u: [-Math.sin(a), 0, Math.cos(a)], v: [0, 1, 0], n: V.cross([-Math.sin(a), 0, Math.cos(a)], [0, 1, 0]) }, shape: [G.rect(-r * .35, L.y0 + 1, r * .35, L.y1 - 1)] }; });
  for (const h of hull) { h.box = G.bbox(h.shape); for (const o of M.parts) for (const w of o.shape) for (const v of w) { const c = Kit.to3(o.frame, v, 0); if (c[1] > L.y0 + 1 && c[1] < L.y1 - 1 && Math.hypot(c[0], c[2]) < r) { e.push('legno dentro la luce: ' + o.id); return e; } } }
  if (strict) { no(q.balance.margin < q.need && !M.lamp.hang, 'equilibrio ' + q.balance.margin.toFixed(1) + ' < ' + q.need.toFixed(1)); no(M.notes.length, 'misure ritoccate: ' + M.notes); no(M.alerts.some(a => a[0] !== 'ok' && a[0] !== 'note'), 'avvisi: ' + M.alerts.filter(a => a[0] === 'warn').map(a => a[1])); }
  return e;
}
function sheets(M) { const D = Fogli.compose(M), e = []; if (D.out.length || D.big.length) e.push('fuori dal foglio: ' + ids([...D.out, ...D.big])); if (M.parts.some(o => !o.cut || !o.cut.length || o.cut.filter(r => G.area(r) > 0).length !== 1)) e.push('contorni di taglio: ' + ids(M.parts.filter(o => !o.cut || o.cut.filter(r => G.area(r) > 0).length !== 1))); return e; }
function test(name, id, o = {}, strict = false) {
  if (!part.mine(turn++)) return;
  const p = { ...Modelli.defaults(id), ...o }; let err; try { const t = process.cpuUsage().user, M = Modelli.build(p), ms = (process.cpuUsage().user - t) / 1000; if (ms > slow[0]) slow = [ms, name]; err = look(M, M.p, strict); if (strict) err.push(...sheets(M)); } catch (x) { err = [x.stack.split('\n').slice(0, 4).join(' | ')]; } say(name, err);
}

/* ---- Modelli pronti e campi ---- */
for (const m of LIST) {
  const def = Modelli.defaults(m.id), F = m.fields.flatMap(s => s.f), miss = F.filter(f => !f.menu && !f.act && def[f.k] === undefined).map(f => f.k), menuKeys = menus(m).flatMap(f => Object.values(f.preset).flatMap(o => Object.keys(o).filter(k => def[k] === undefined || typeof def[k] !== typeof o[k])));
  if (part.first) say(m.id + ' campi', [...(miss.length ? ['senza valore iniziale: ' + miss] : []), ...(menuKeys.length ? ['chiavi sconosciute: ' + [...new Set(menuKeys)]] : []), ...F.filter(f => f.a !== undefined && !(def[f.k] >= f.a && def[f.k] <= f.b)).map(f => 'fuori scala ' + f.k), ...menus(m).flatMap(f => Object.entries(f.preset).flatMap(([k, o]) => [...(f.names[k] ? [] : ['nome ' + k]), ...numbers(m).filter(n => o[n.k] < n.a || o[n.k] > n.b).map(n => k + ' fuori scala ' + n.k)]))]);
  test(m.id + ' iniziale', m.id, {}, true); for (const [k, o] of Object.entries(F[0].preset)) test(m.id + ' ' + k, m.id, o, true);
  /* ---- Estremi: ogni misura al minimo e al massimo, ogni scelta, nei due formati ---- */
  for (const mode of ['table', 'hang']) {
    for (const [k, o] of Object.entries(Lampade.SOURCES)) test(`${m.id} ${mode} luce ${k}`, m.id, { ...o, mode });
    for (const f of F.filter(f => f.a !== undefined)) for (const v of [f.a, f.b]) test(`${m.id} ${mode} ${f.k} ${v}`, m.id, { mode, [f.k]: v, ...(f.k === 'lobes' || f.k === 'turns' ? { wave: 25 } : f.k === 'crownN' ? { crown: 30 } : f.k === 'winN' ? { win: 'leaf' } : {}) });
    for (const f of F.filter(f => (f.opts || f.seg) && f.k !== 'mode')) for (const [v] of f.opts || f.seg) test(`${m.id} ${mode} ${f.k} ${v}`, m.id, { mode, [f.k]: v });
    for (const T of [1.5, 2, 4, 6, 9]) test(`${m.id} ${mode} spessore ${T}`, m.id, { mode, T }); for (const wall of [1, 4]) test(`${m.id} ${mode} minimo ${wall}`, m.id, { mode, wall }); test(`${m.id} ${mode} gioco`, m.id, { mode, gap: .3 });
  }
  /* ---- Combinazioni a caso, sempre le stesse ---- */
  let s = 77; const q = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) { const o = {}; for (const f of F) { if (f.menu || f.act) continue; if (f.a !== undefined) { const st = f.s || 1, b = f.sb || f.b; o[f.k] = +(f.a + Math.round(q() * (b - f.a) / st) * st).toFixed(3); } else if (f.sw) o[f.k] = q() < .5; else if (f.opts || f.seg) { const l = f.opts || f.seg; o[f.k] = l[Math.floor(q() * l.length)][0]; } } const L = Object.values(Lampade.SOURCES); Object.assign(o, L[Math.floor(q() * L.length)], { T: [2, 3, 4, 5][Math.floor(q() * 4)] }); test(`${m.id} a caso ${i} ${JSON.stringify(o)}`, m.id, o); }
}

/* ---- Controlli che devono scattare ---- */
if (!only && part.first) {
  const must = (name, c) => say('deve fallire: ' + name, c ? [] : ['non se ne accorge']), make = (id, o) => { const M = Modelli.build({ ...Modelli.defaults(id), ...o }); return M; };
  { const M = make('lamelle', {}); const L = { ...M.light, r: 80 }; must('luce troppo larga', Lampade.clearance(M, L, M.parts.find(q => q.name === 'Piano della luce')) < 10); }
  { const M = make('lamelle', { height: 120, bulbH: 200 }); must('luce che sporge', M.alerts.some(a => a[1] === 'La luce sporge')); }
  { const M = make('lampstrati', {}); M.steps.forEach(s => s.items.forEach(i => delete i.near)); must('montanti infilati da lontano', Kit.check(M).blocked.length); }
  { const M = make('lampstrati', {}); M.steps[2].items.forEach(i => i.dir = V.mul(i.dir, -1)); must('montanti spinti al contrario', Kit.check(M).blocked.length); }
  { const M = make('lanterna', {}); M.steps.reverse(); must('pannelli dopo il tetto', Kit.check(M).blocked.length); }
  { const M = make('poliedro', {}); M.joints = M.joints.filter(j => j.a !== M.parts[3] && j.b !== M.parts[3]); must('faccia slegata', Kit.check(M).orphan.length === 1); }
  { const M = make('poliedro', {}); M.parts[2].shape = G.offset(M.parts[2].shape, 3, 'miter'); must('facce troppo grandi', Kit.check(M).clashes.length); }
  { const M = make('lamelle', { mode: 'hang', ...Lampade.SOURCES.candle }); must('lumino sospeso', M.alerts.some(a => a[1] === 'Lumino in sospensione')); }
}
part.end(good + bad, bad, slow[0], slow[1]);
