// Pianta dei divisori: si scrivono le quote, si trascinano i divisori, si dividono e si eliminano gli scomparti.
const Pianta = (() => {
  let root, api, M = null, P = null, sel = null, drag = null, past = [], view = null;
  const $ = s => root.querySelector(s), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function init(el, a) {
    root = el; api = a;
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-do]'), q = e.target.closest('[data-q]'), c = e.target.closest('[data-c]');
      if (b) return void act(b.dataset.do); if (q) return edit(q); if (c && !drag) { const [i, j] = c.dataset.c.split(',').map(Number); sel = sel && sel[0] === i && sel[1] === j ? null : [i, j]; draw(); }
    });
    root.addEventListener('keydown', e => { const q = e.target.closest && e.target.closest('[data-q],[data-c]'); if (q && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (q.dataset.q) edit(q); else q.dispatchEvent(new MouseEvent('click', { bubbles: true })); } if (e.key === 'Delete' && sel && e.target.tagName !== 'INPUT') act('del'); });
    root.addEventListener('pointerdown', e => { const h = e.target.closest('[data-h]'); if (!h || e.button) return; e.preventDefault(); close(); const [i, j] = h.dataset.h.split(',').map(Number); drag = { i, j, at: [e.clientX, e.clientY], from: P.grid, cells: M.plan.cells, k: view.k, turn: M.plan.turn }; root.setPointerCapture(e.pointerId); root.classList.add('moving'); });
    root.addEventListener('pointermove', e => {
      if (!drag) return; const u = (e.clientX - drag.at[0]) / drag.k, v = (e.clientY - drag.at[1]) / drag.k, col = drag.j < 0, d = Math.round(col ? (drag.turn ? -v : u) : (drag.turn ? u : v)), g = Griglia.parse(drag.from);
      if (col) Griglia.moveCol(g, drag.i, d, g.map((_, i) => drag.cells.find(c => c.i === i).w)); else Griglia.moveRow(g, drag.i, drag.j, d, drag.cells.filter(c => c.i === drag.i).map(c => c.d));
      const s = Griglia.text(g); if (s !== P.grid && (d || s === drag.from)) api.set(s);
    });
    const end = () => { if (!drag) return; if (P.grid !== drag.from) push(drag.from); const d = drag; root.classList.remove('moving'); setTimeout(() => { if (drag === d) drag = null; draw(); }); };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  }
  const push = s => { past.push(s); if (past.length > 60) past.shift(); };
  function change(f) { const g = (P.grid === M.p.grid ? M.plan.grid : Griglia.parse(P.grid)).map(c => ({ w: c.w, r: c.r.slice() })), old = P.grid; f(g); const s = Griglia.text(g); if (s === old) return draw(); push(old); api.set(s); }
  function act(k) {
    close(); const turn = M.plan.turn; if (k === 'undo') { if (past.length) { sel = null; api.set(past.pop()); } return; } if (k === 'free') return change(Griglia.free); if (!sel) return; const [i, j] = sel;
    if (k === 'del') { sel = null; return change(g => Griglia.remove(g, i, j)); } if ((k === 'v') !== turn) change(g => Griglia.splitCol(g, i)); else change(g => Griglia.splitRow(g, i, j));
  }
  /* ---- Scrittura di una quota ---- */
  function close() { const e = $('input'); if (e) { e.onblur = null; e.remove(); } }
  function edit(q) {
    close(); const [k, i, j] = q.dataset.q.split(','), c = M.plan.cells.find(c => c.i === +i && c.j === +j), e = document.createElement('input'), v = k === 'w' ? c.w : c.d, fixed = k === 'w' ? c.fw : c.fd, r = q.getBoundingClientRect(), o = root.getBoundingClientRect();
    e.type = 'number'; e.step = .5; e.min = Griglia.LEAST; e.value = Math.round(v * 10) / 10; e.setAttribute('aria-label', api.t('Quota in mm, vuota per liberarla')); e.title = api.t('Quota in mm, vuota per liberarla'); e.style.left = r.left - o.left + r.width / 2 - 38 + 'px'; e.style.top = r.top - o.top + r.height / 2 - 15 + 'px'; root.append(e); e.focus(); e.select();
    const ok = () => { const n = parseFloat(e.value), was = e.value; close(); if (was !== '' && (!(n > 0) || (Math.abs(n - v) < .05 && fixed))) return; change(g => k === 'w' ? Griglia.width(g, +i, was === '' ? 0 : n, M.plan.room[0]) : Griglia.depth(g, +i, +j, was === '' ? 0 : n, M.plan.room[1][+i])); };
    e.onblur = ok; e.onkeydown = x => { x.stopPropagation(); if (x.key === 'Enter') ok(); if (x.key === 'Escape') close(); };
  }
  /* ---- Disegno ---- */
  function draw(model, p) {
    if (model) { M = model; P = p; } if (!root || !M || !M.plan || root.hidden) return; close(); const L = M.plan, W = root.clientWidth, H = root.clientHeight; if (!W) return; const [w, d] = L.size, t = api.t, nx = api.nx;
    if (sel && !L.cells.some(c => c.i === sel[0] && c.j === sel[1])) sel = null;
    const top = 108, k = Math.max(.1, Math.min((W - 110) / w, (H - top - 76) / d)), ox = W / 2, oy = top + (H - top - 46) / 2; view = { k };
    const at = (x, z) => L.turn ? [ox + z * k, oy - x * k] : [ox + x * k, oy + z * k], box = (a0, a1, b0, b1) => { const u = at(a0, b0), v = at(a1, b1), x = Math.min(u[0], v[0]), y = Math.min(u[1], v[1]); return { x, y, w: Math.abs(u[0] - v[0]), h: Math.abs(u[1] - v[1]) }; }, R = (b, a) => `<rect x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}" ${a}/>`;
    const dr = { x: ox - w * k / 2, y: oy - d * k / 2, w: w * k, h: d * k }; let s = R(dr, 'class="dr"') + R(box(L.x0, L.x1, L.z0, L.z1), 'class="wd"');
    const line = (x1, y1, x2, y2) => `<path class="ln" d="M${x1} ${y1}L${x2} ${y2}"/>`;
    s += line(dr.x, dr.y - 16, dr.x + dr.w, dr.y - 16) + `<text class="out" x="${ox}" y="${dr.y - 24}">${t('Cassetto')} ${nx(w)} mm</text>` + line(dr.x - 16, dr.y, dr.x - 16, dr.y + dr.h) + `<text class="out" transform="translate(${dr.x - 24} ${oy}) rotate(-90)">${nx(d)} mm</text><text class="out" x="${ox}" y="${dr.y + dr.h + 22}">${t('Fronte')}</text>`;
    for (const c of L.cells) {
      const b = box(c.x0, c.x1, c.z0, c.z1), on = sel && sel[0] === c.i && sel[1] === c.j; s += R(b, `class="ce${on ? ' on' : ''}" data-c="${c.i},${c.j}" tabindex="0" role="button" aria-label="${t('Scomparto')} ${nx(c.w)} × ${nx(c.d)} mm"`);
      // quota orizzontale sullo schermo, poi verticale: con i divisori girati i ruoli si scambiano
      const n = L.grid.length, m = L.grid[c.i].r.length, qs = [['w', c.w, c.fw, n > 1], ['d', c.d, c.fd, m > 1]]; if (L.turn) qs.reverse(); const cx = b.x + b.w / 2, cy = b.y + b.h / 2, big = b.w > 96 && b.h > 74;
      qs.forEach(([q, v, fix, free], i) => {
        const label = nx(Math.round(v * 10) / 10); if (b.w < 30 || b.h < 34) { if (!i && b.w > 22 && b.h > 14 && !big) s += `<text class="tiny" x="${cx}" y="${cy + 4}">…</text>`; return; } const x = big ? (i ? b.x + 17 : cx) : cx, y = big ? (i ? cy + 6 : b.y + 17) : cy + (i ? 11 : -9), rot = big && i;
        if (big) s += i ? line(b.x + 17, b.y + 2, b.x + 17, cy - 22) + line(b.x + 17, cy + 22, b.x + 17, b.y + b.h - 2) : line(b.x + 2, b.y + 17, cx - 24, b.y + 17) + line(cx + 24, b.y + 17, b.x + b.w - 2, b.y + 17);
        s += free ? `<g class="qt${fix ? ' fx' : ''}" data-q="${q},${c.i},${c.j}" tabindex="0" role="button" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${rot ? ' rotate(-90)' : ''}" aria-label="${t(fix ? 'Quota fissata' : 'Quota libera')} ${label} mm"><rect x="-21" y="-9" width="42" height="18" rx="4"/><text y="4">${label}</text></g>` : `<g class="qt no" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${rot ? ' rotate(-90)' : ''}"><text y="4">${label}</text></g>`;
      });
    }
    // maniglie sui divisori, larghe abbastanza da prenderle
    const grab = (b, id, vert) => { const e = Math.max(0, (12 - (vert ? b.w : b.h)) / 2); return R(vert ? { ...b, x: b.x - e, w: b.w + 2 * e } : { ...b, y: b.y - e, h: b.h + 2 * e }, `class="gr ${vert ? 'ew' : 'ns'}" data-h="${id}"`); }, first = i => L.cells.find(c => c.i === i);
    for (let i = 0; i < L.grid.length; i++) { const c = L.cells.filter(c => c.i === i); for (let j = 0; j + 1 < c.length; j++) s += grab(box(c[j].x0, c[j].x1, c[j].z1, c[j + 1].z0), i + ',' + j, L.turn); if (i + 1 < L.grid.length) s += grab(box(first(i).x1, first(i + 1).x0, L.z0, L.z1), i + ',-1', !L.turn); }
    const c = sel && L.cells.find(c => c.i === sel[0] && c.j === sel[1]), room = v => v >= 2 * Griglia.LEAST + L.T, [h, v] = c ? (L.turn ? [c.d, c.w] : [c.w, c.d]) : [0, 0], btn = (a, l, on) => `<button class="btn" data-do="${a}"${on ? '' : ' disabled'}>${t(l)}</button>`, keep = document.activeElement && root.contains(document.activeElement) && document.activeElement.dataset;
    const foc = keep && (keep.do ? `[data-do="${keep.do}"]` : keep.q ? `[data-q="${keep.q}"]` : keep.c ? `[data-c="${keep.c}"]` : '');
    root.innerHTML = `<div class="bar">${btn('v', 'Dividi in larghezza', c && room(h))}${btn('h', 'Dividi in profondità', c && room(v))}${btn('del', 'Elimina scomparto', c && L.cells.length > 1)}${btn('free', 'Libera tutte le quote', L.cells.some(c => c.fw || c.fd))}${btn('undo', 'Annulla', past.length)}</div><p class="hint">${esc(t(c ? 'Scegli come dividere lo scomparto, oppure fai clic su una quota per scriverla.' : 'Fai clic su uno scomparto per dividerlo, su una quota per scriverla. Trascina i divisori per spostarli. In colore le quote fissate.'))}</p><svg width="${W}" height="${H}">${s}</svg>`;
    if (foc) { const e = $(foc); if (e && !e.disabled) e.focus({ preventScroll: true }); }
  }
  return { init, draw, clear: () => { past = []; sel = null; } };
})();
