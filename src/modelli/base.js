// Elenco dei modelli e parti comuni. Per aggiungere un modello basta un file in questa cartella
// che chiami Modelli.add({ id, name, icon, def, fields, build }); la build lo include da sola.
const Modelli = (() => {
  const list = [], G = Geo;
  const COMMON = { T: 3, gap: .05, wall: 2, kerfOn: true, kerf: .15, bedW: 600, bedH: 400, sheetOn: true, sheetW: 600, sheetH: 400, spacing: 3, bridges: false, bridgeW: .6, bridgeStep: 90, bridgeSmall: 0, bridgeHoles: false, copies: 1, numbers: true, numSize: 4, details: true, base: 'auto', plaque: true };
  const add = m => list.push(m), get = id => list.find(m => m.id === id) || list[0];
  const defaults = id => ({ model: get(id).id, ...COMMON, ...get(id).def });

  function build(p) {
    const m = get(p.model), q = { ...defaults(p.model), ...p };
    let M = m.build(q, q.base === 'yes'); if (!M) return null; M.base = m.based || q.base === 'yes';   // based: la base fa parte del modello
    // senza appoggio sufficiente il modello riceve da solo la base
    if (q.base === 'auto' && !m.based) { const b = Kit.balance(M); if (b.margin < need(M, b)) { M = m.build({ ...q, base: 'yes' }, true); M.base = M.autoBase = true; } }
    M.p = q; M.info = m; M.qa = Kit.check(M); M.qa.need = need(M, M.qa.balance); return M;
  }
  // margine richiesto fra baricentro e bordo dell'appoggio: regge un'inclinazione di circa 4 gradi
  const need = (M, b) => Math.max(2, (b.c[1] - b.low) * .07);

  /* Base orizzontale con targhetta: feet = [{ part, x, h }], box = ingombro da coprire [x0,z0,x1,z1] */
  function stand(M, o) {
    const { p, T } = M, text = (p.text || o.text || '').trim(), plate = p.plaque && text;
    let [x0, z0, x1, z1] = o.box; const H = G.clamp((x1 - x0) * .032, 3.5, 12), room = plate ? H * 3 : 0; z1 += room;
    const s = [G.roundRect(x0, -z1, x1, -z0, Math.min(x1 - x0, z1 - z0) * .16)];
    const marks = [];
    if (plate) {
      const t = Testo.write(text), k = Math.min(H, (x1 - x0) * .72 / t.w), cx = (x0 + x1) / 2, y = -z1 + H * 1.15 + (H - k) / 2;
      t.lines.forEach(l => marks.push(l.map(q => [cx + (q[0] - t.w / 2) * k, y + q[1] * k])));
      const b = G.roundRect(cx - t.w * k / 2 - H * .9, y - k * .62, cx + t.w * k / 2 + H * .9, y + k * 1.62, H * .5); marks.push([...b, b[0]]);
    }
    const b = M.part({ id: 'base', name: 'Base', group: 'base', shape: s, frame: M.flat(-T / 2), marks: p.details || plate ? marks : [], ex: [0, -.14, 0] });
    for (const f of o.feet) { M.tab(f.part, b, [1, 0, 0], f.x, f.h, { side: -1, root: f.root ?? T }); }
    return b;
  }
  return { add, get, list, build, defaults, stand, COMMON };
})();
