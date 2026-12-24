// Composizione del quadro a strati: tavolo su cui si trascinano gli elementi, elenco degli strati, libreria e nuove immagini.
const Composizione = (() => {
  const G = Geo, KEY = 'laserkit-libreria', $ = s => root.querySelector(s), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  let root, api, M = null, P = null, items = [], sel = -1, layer = 0, past = [], known = null, drag = null, view = null, cat = 'tree', find = '', built = '';
  const t = (...a) => api.t(...a), tone = k => k <= 0 ? 'hsl(33 57% 27%)' : `hsl(${33} ${58}% ${46 + 38 * (P.layers < 2 ? 1 : (k - 1) / (P.layers - 1))}%)`;

  /* ---- Memoria del browser ---- */
  const load = () => { try { const s = localStorage.getItem(KEY); if (s) Libreria.read(s); } catch {} };
  const store = () => { try { localStorage.setItem(KEY, Libreria.text()); return true; } catch { return false; } };
  // un'altra finestra può aver aggiunto immagini: si rileggono prima di scrivere
  function keep(e) { load(); if (!Libreria.put(e)) return false; if (store()) return true; Libreria.drop(e.id); return false; }

  /* ---- Modifiche ---- */
  const commit = () => { const s = Quadro.text(items); if (s !== P.scene) { past.push(P.scene); if (past.length > 80) past.shift(); known = s; api.set(s); } draw(); };
  const clear = () => { past = []; sel = -1; known = null; layer = 0; };
  function insert(id, at) {
    const S = Libreria.get(id); if (!S) return; const o = { s: id, l: Math.min(P.layers, Math.max(1, layer || Math.ceil(P.layers / 2))), x: 0, y: 0, h: S.size, r: 0, f: 1, k: 1 }, R = P.width / P.height;
    if (S.ground) { o.k = Math.max(1, 1.03 * R / (o.h * S.ratio)); o.y = -.5 + o.h / 2; } else { o.h = Math.min(o.h, .86 * R / S.ratio); if (S.y !== undefined) o.y = S.y - .5; }
    if (S.levels.length > 1) o.l = Math.min(o.l, Math.max(1, P.layers - S.levels.length + 1));
    if (at) { o.x = at[0]; if (!S.ground) o.y = at[1]; } items.push(o); sel = items.length - 1; layer = o.l; commit(); root.focus({ preventScroll: true });
  }
  function act(k) {
    const o = items[sel], n = P.layers;
    if (k === 'undo') { if (past.length) { const s = past.pop(); sel = -1; known = s; items = Quadro.parse(s); api.set(s); draw(); } return; }
    if (k === 'add') return $('#pic').click(); if (k === 'save') return api.give(new Blob([Libreria.text()], { type: 'application/json' }), 'laserkit_libreria.json'); if (k === 'open') return $('#lib').click();
    if (!o) return;
    if (k === 'del') { items.splice(sel, 1); sel = -1; } if (k === 'dup') { items.push({ ...o, x: o.x + .05, y: Libreria.get(o.s).ground ? o.y : o.y - .03 }); sel = items.length - 1; } if (k === 'flip') { o.f *= -1; }
    if (k === 'front' || k === 'rear') { o.l = G.clamp(Math.min(n, o.l) + (k === 'front' ? 1 : -1), 1, n); layer = o.l; }
    if (k === 'fill') { const S = Libreria.get(o.s), R = P.width / P.height; o.x = o.y = o.r = 0; o.k = 1; o.h = Math.max(1, R / S.ratio); }
    commit();
  }
  function swap(a, b) { if (b < 1 || b > P.layers) return; for (const o of items) { const l = Math.min(P.layers, o.l); o.l = l === a ? b : l === b ? a : l; } layer = b; commit(); }

  /* ---- Avvio: un solo gestore per tutta la zona ---- */
  function init(el, a) {
    root = el; api = a; load();
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-do],[data-cat],[data-add],[data-gone],[data-l],[data-pick],[data-swap]'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.do) act(d.do); else if (d.gone) gone(d.gone); else if (d.cat) { cat = d.cat; find = ''; shelf(true); } else if (d.add) insert(d.add); else if (d.pick) { sel = +d.pick; layer = Math.min(P.layers, items[sel].l); draw(); } else if (d.swap) swap(layer, layer + +d.swap); else if (d.l) { layer = layer === +d.l ? 0 : +d.l; draw(); }
    });
    root.addEventListener('input', e => { if (e.target.id === 'seek') { find = e.target.value; shelf(); } });
    root.addEventListener('change', async e => { const u = e.target.dataset.under; if (u !== undefined) { items[u].u = e.target.checked ? 1 : 0; commit(); const n = $(`[data-under="${u}"]`); if (n) n.focus({ preventScroll: true }); return; } const f = e.target.files && e.target.files[0]; if (!f) return; const id = e.target.id; e.target.value = ''; id === 'lib' ? await openLibrary(f) : await Immagine.open(f); });
    root.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') { e.stopPropagation(); return; } const o = items[sel], step = e.shiftKey ? 10 : 1, mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; let hit = true;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') act('undo'); else if (!o) hit = false; else if (mv && !e.target.closest('.shelf,.lays')) { o.x += mv[0] * step / P.width; o.y += mv[1] * step / P.height; commit(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') act('del'); else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') act('dup'); else if (e.key === 'PageUp') act('front'); else if (e.key === 'PageDown') act('rear'); else if (e.key === 'Escape') { sel = -1; draw(); } else hit = false;
      if (hit) { e.preventDefault(); e.stopPropagation(); }
    });
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
    const up = () => { if (!drag) return; const d = drag; drag = null; root.classList.remove('moving'); if (d.on) commit(); else draw(); }; root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('dragstart', e => { const b = e.target.closest('[data-add]'); if (b) { e.dataTransfer.setData('text/plain', 'laserkit:' + b.dataset.add); e.dataTransfer.effectAllowed = 'copy'; } });
    root.addEventListener('drop', e => { const s = e.dataTransfer.getData('text/plain'); if (!s.startsWith('laserkit:') || !view) return; e.preventDefault(); const q = mm(e); insert(s.slice(9), Math.abs(q[0]) < P.width / 2 && Math.abs(q[1]) < P.height / 2 ? [q[0] / P.width, q[1] / P.height] : null); });
  }
  const mm = e => { const r = $('.table').getBoundingClientRect(); return [(e.clientX - r.left - view.ox) / view.k, (view.oy - e.clientY + r.top) / view.k]; };
  function down(e) {
    if (e.button || !view || !e.target.closest('.table')) return; const h = e.target.closest('[data-h]'), i = e.target.closest('[data-i]'); if (!h && !i) { if (sel >= 0) { sel = -1; draw(); } return; }
    e.preventDefault(); root.focus({ preventScroll: true }); if (i) { sel = +i.dataset.i; layer = Math.min(P.layers, items[sel].l); draw(); }
    drag = { how: h ? h.dataset.h : 'move', at: mm(e), o: { ...items[sel] }, on: false }; try { root.setPointerCapture(e.pointerId); } catch {}
  }
  function move(e) {
    if (!drag) return; const o = items[sel], a = drag.o, q = mm(e), dx = q[0] - drag.at[0], dy = q[1] - drag.at[1]; if (!drag.on && Math.hypot(dx, dy) * view.k < 3) return; drag.on = true; root.classList.add('moving');
    const c = [a.x * P.width, a.y * P.height], S = Libreria.get(a.s), loc = p => G.rot([p[0] - c[0], p[1] - c[1]], -a.r * Math.PI / 180);
    if (drag.how === 'move') { o.x = G.clamp(a.x + dx / P.width, -1.5, 1.5); o.y = G.clamp(a.y + dy / P.height, -1.5, 1.5); }
    else if (drag.how === 'size') o.h = G.clamp(a.h * Math.hypot(q[0] - c[0], q[1] - c[1]) / Math.max(1, Math.hypot(drag.at[0] - c[0], drag.at[1] - c[1])), .02, 6);
    else if (drag.how === 'wide') o.k = G.clamp(Math.abs(loc(q)[0]) / (a.h * P.height * S.ratio / 2), .1, 30);
    else { let r = Math.atan2(q[1] - c[1], q[0] - c[0]) * 180 / Math.PI - 90; if (e.shiftKey) r = Math.round(r / 15) * 15; r = ((r + 180) % 360 + 360) % 360 - 180; o.r = Math.abs(r) < 2.5 ? 0 : r; }
    table();
  }

  /* ---- Disegno ---- */
  const D = s => s.map(r => 'M' + r.map(q => q[0].toFixed(4) + ' ' + q[1].toFixed(4)).join('L') + 'Z').join(''), paths = new Map();
  function data(S, i, o) { const deep = Quadro.deep(S, o), k = S.id + i + deep, c = paths.get(k); if (c && c.S === S) return c.d; const d = D(Quadro.level(S, i, o)); paths.set(k, { S, d }); return d; }
  const flat = s => s.map(r => 'M' + r.map(q => q[0].toFixed(2) + ' ' + (-q[1]).toFixed(2)).join('L') + 'Z').join('');
  function table() {
    const box = $('.table'), W = box.clientWidth, H = box.clientHeight; if (W < 40 || H < 40) return; const w = P.width, h = P.height, k = Math.min((W - 60) / w, (H - 44) / h), ox = W / 2, oy = H / 2, n = P.layers; view = { k, ox, oy };
    const O = Quadro.outline(P), I = Quadro.inner(P, O), by = Array.from({ length: n + 1 }, () => ''), tf = o => `translate(${(o.x * w).toFixed(3)} ${(-o.y * h).toFixed(3)}) rotate(${-o.r}) scale(${(o.h * h * o.k * o.f).toFixed(5)} ${(-o.h * h).toFixed(5)})`;
    items.forEach((o, i) => { const S = Libreria.get(o.s); if (S) S.levels.forEach((_, j) => { const l = Math.min(n, Math.min(n, o.l) + j); by[l] += `<path data-i="${i}" fill="${tone(l)}" d="${data(S, j, o)}" transform="${tf(o)}"/>`; }); });
    let s = `<defs><clipPath id="cpO"><path d="${flat(O)}"/></clipPath></defs><g transform="translate(${ox} ${oy}) scale(${k})"><g clip-path="url(#cpO)"><path fill="${tone(0)}" d="${flat(O)}"/>`;
    for (let l = 1; l <= n; l++) if (by[l]) s += `<g class="ly${layer && layer !== l ? ' dim' : ''}">${by[l]}</g>`;
    if (P.frameOn) s += `<path class="fr" fill="${tone(n)}" fill-rule="evenodd" d="${flat(O)}${flat(I)}"/>`; if (!drag && M && M.panel && P.scene === M.p.scene) s += `<path class="lost" d="${flat(M.panel.lost)}"/>`; s += '</g></g>';
    const o = items[sel], S = o && Libreria.get(o.s); if (S) {
      const a = o.h * h * S.ratio * o.k * k / 2, b = o.h * h * k / 2, q = (x, y, d, t) => `<circle data-h="${d}" cx="${x}" cy="${y}" r="6"><title>${esc(t)}</title></circle>`;
      s += `<g class="hs" transform="translate(${ox + o.x * w * k} ${oy - o.y * h * k}) rotate(${-o.r})"><rect x="${-a}" y="${-b}" width="${2 * a}" height="${2 * b}"/><path d="M0 ${-b}v-22"/>${[[-a, -b], [a, -b], [a, b], [-a, b]].map(c => q(...c, 'size', t('Ridimensiona'))).join('')}${q(a, 0, 'wide', t('Allarga'))}${q(-a, 0, 'wide', t('Allarga'))}${q(0, -b - 22, 'turn', t('Ruota: con Maiusc a scatti di 15 gradi'))}</g>`;
    }
    box.innerHTML = `<svg width="${W}" height="${H}">${s}</svg>`;
  }
  const label = id => { const S = Libreria.get(id); return !S ? t('Immagine mancante') : S.mine ? S.name : t(S.name); };
  function draw(model, p) {
    if (model) { M = model; P = p.scene === undefined ? p : Quadro.fit(p); } if (!root || !P || root.hidden || P.scene === undefined) return;
    if (known !== P.scene) { if (known !== null && model) past.push(known); known = P.scene; items = Quadro.parse(P.scene); if (sel >= items.length) sel = -1; } if (layer > P.layers) layer = P.layers;
    shell(); const o = items[sel], n = P.layers, btn = (a, l, on, tip = '') => `<button class="btn" data-do="${a}"${on ? '' : ' disabled'}${tip ? ` title="${esc(t(tip))}"` : ''}>${t(l)}</button>`, keepDo = document.activeElement && $('.bar').contains(document.activeElement) && document.activeElement.dataset.do;
    $('.bar').innerHTML = btn('front', 'Porta avanti', o && Math.min(n, o.l) < n, 'Tasto Pag su') + btn('rear', 'Porta indietro', o && o.l > 1, 'Tasto Pag giù') + btn('flip', 'Specchia', o) + btn('dup', 'Duplica', o, 'Ctrl+D') + btn('fill', 'Riempi il quadro', o) + btn('del', 'Elimina', o, 'Tasto Canc') + btn('undo', 'Annulla', past.length, 'Ctrl+Z');
    if (keepDo) { const e = $(`.bar [data-do="${keepDo}"]`); if (e && !e.disabled) e.focus({ preventScroll: true }); else root.focus({ preventScroll: true }); }
    let h = `<h3>${t('Strati')}</h3>`; for (let l = n; l >= 1; l--) {
      const on = layer === l, mine = items.map((o, i) => [o, i]).filter(([o]) => Math.min(n, o.l) === l);
      h += `<div class="lay1${on ? ' on' : ''}"><button data-l="${l}" aria-pressed="${on}"><i style="background:${tone(l)}"></i>${t('Strato {0}', l)}${l === n ? `<em>${t('davanti')}</em>` : ''}</button>${on ? `<span class="mv"><button data-swap="1"${l < n ? '' : ' disabled'} aria-label="${t('Sposta lo strato in avanti')}" title="${t('Sposta lo strato in avanti')}">▲</button><button data-swap="-1"${l > 1 ? '' : ' disabled'} aria-label="${t('Sposta lo strato indietro')}" title="${t('Sposta lo strato indietro')}">▼</button></span>` : ''}${mine.length ? `<div class="its">${mine.map(([o, i]) => `<button data-pick="${i}" aria-pressed="${i === sel}">${esc(label(o.s))}</button>${l > 1 ? `<label class="un" title="${esc(t('Se la togli, l\'oggetto resta solo sul suo strato e si incolla dove trova legno sotto.'))}"><input type="checkbox" data-under="${i}"${o.u === 0 ? '' : ' checked'}>${t('anche su strati sottostanti')}</label>` : ''}`).join('')}</div>` : ''}</div>`;
    }
    if (P.back) h += `<div class="lay1"><span class="bk"><i style="background:${tone(0)}"></i>${t('Fondo pieno')}</span></div>`; const y = $('.lays').scrollTop; $('.lays').innerHTML = h; $('.lays').scrollTop = y;
    $('.tip').textContent = items.length ? o ? t('{0}: trascina per spostare, usa i cerchi per ridimensionare, allargare e ruotare.', label(o.s)) : t('Fai clic su un elemento per modificarlo. I nuovi elementi vanno sullo strato scelto a destra.') : t('Scegli una sagoma dalla libreria qui sotto, oppure aggiungi una tua immagine.'); table();
  }
  // Impalcatura: si rifà solo al primo disegno e al cambio di lingua
  function shell() {
    const k = document.documentElement.lang; if (built === k) return; built = k;
    root.innerHTML = `<div class="bar"></div><div class="mid"><div class="table"></div><div class="lays"></div></div><p class="tip"></p><div class="shelf"><div class="cats"></div><div class="things"></div></div><input type="file" id="pic" accept="image/*" hidden aria-label="${t('Aggiungi un\'immagine')}"><input type="file" id="lib" accept=".json,application/json" hidden aria-label="${t('Apri una libreria')}">`; shelf(true);
  }
  function shelf(top) {
    if (!built) return; if (top) $('.cats').innerHTML = Libreria.CATS.map(([k, n]) => `<button data-cat="${k}" aria-pressed="${k === cat}">${t(n)}</button>`).join('') + `<input type="text" id="seek" placeholder="${t('Cerca')}" aria-label="${t('Cerca nella libreria')}" autocomplete="off" spellcheck="false" value="${esc(find)}">`;
    const q = find.trim().toLowerCase(), all = q ? [...Libreria.list(), ...Libreria.list('mine')].filter(e => label(e.id).toLowerCase().includes(q)) : Libreria.list(cat), mine = !q && cat === 'mine';
    const thumb = e => { const S = Libreria.get(e.id); return `<div class="th"><button data-add="${esc(e.id)}" draggable="true" title="${esc(label(e.id))}">${picture(e.id)}<span>${esc(label(e.id))}</span></button>${S.mine ? `<button class="rm" data-gone="${esc(e.id)}" aria-label="${esc(t('Elimina {0} dalla libreria', label(e.id)))}" title="${t('Elimina dalla libreria')}">×</button>` : ''}</div>`; };
    $('.things').innerHTML = (mine ? `<div class="own"><button class="btn pri" data-do="add">${t('Aggiungi un\'immagine')}</button><button class="btn" data-do="open">${t('Apri una libreria')}</button><button class="btn" data-do="save"${all.length ? '' : ' disabled'}>${t('Salva la libreria')}</button></div>` : '') + all.map(thumb).join('') + (all.length ? '' : `<p class="none">${mine ? t('Le immagini che aggiungi restano qui, nella memoria di questo browser. Salva la libreria in un file per averne una copia o portarla su un altro computer.') : t('Nessuna sagoma con questo nome')}</p>`); if (top) $('.things').scrollTop = 0;
  }
  function gone(id) {
    const used = items.some(o => o.s === id); if (!confirm(t(used ? 'Eliminare "{0}" dalla libreria? È usata in questo quadro e sparirà anche da qui.' : 'Eliminare "{0}" dalla libreria?', label(id)))) return;
    load(); Libreria.drop(id); store(); if (used) { items = items.filter(o => o.s !== id); sel = -1; commit(); } shelf();
  }
  async function openLibrary(f) { const n = Libreria.read(await f.text()); if (n < 0) return api.msg(t('File non riconosciuto: serve una libreria salvata da LaserKit'), true); const ok = store(); cat = 'mine'; find = ''; shelf(true); api.msg(ok ? t('{0} immagini aggiunte alla libreria', n) : t('Memoria del browser piena: elimina qualche immagine dalla libreria'), !ok); api.again(); }
  // Immagine nuova: nella libreria e, se richiesto, nel quadro
  function added(e, use) { if (!keep(e)) return false; cat = 'mine'; find = ''; shelf(true); if (use && !(api.take && api.take(e.id))) insert(e.id); return true; }
  // immagini arrivate con un progetto: false se la memoria del browser è piena (restano comunque fino alla chiusura)
  function adopt(l) { load(); const add = l.filter(e => !Libreria.has(e.id)); add.forEach(Libreria.put); shelf(true); return !add.length || store(); }
  // miniatura di una sagoma, usata anche fuori dal quadro
  const picture = id => { const S = Libreria.get(id), w = Math.max(1, S.ratio), n = S.levels.length; return `<svg viewBox="${-w * .54} ${-w * .54} ${w * 1.08} ${w * 1.08}" preserveAspectRatio="xMidYMid">${S.levels.map((s, i) => `<path d="${D(s)}" transform="scale(1 -1)"${n > 1 ? ` style="opacity:${.3 + .7 * i / (n - 1)}"` : ''}/>`).join('')}</svg>`; };
  return { init, draw, clear, added, adopt, openLibrary, picture, label };
})();

// Finestra che trasforma un'immagine in sagoma o in rilievo a più toni
const Immagine = (() => {
  let dlg, api, img = null, url = '', o = null, out = null, name = '', timer = 0; const $ = s => dlg.querySelector(s), t = (...a) => api.t(...a), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  function init(el, a) {
    dlg = el; api = a;
    dlg.addEventListener('click', e => { const b = e.target.closest('[data-o],[data-go]'); if (!b) return; if (b.dataset.go) return go(b.dataset.go); o[b.dataset.o] = b.dataset.v; if (b.dataset.o !== 'kind' || o.kind === 'relief') o.t = null; if (o.kind === 'relief' && o.src !== 'light') o.src = 'dark'; form(); work(); });
    dlg.addEventListener('input', e => { const k = e.target.dataset.n; if (k === 'name') { name = e.target.value; return; } if (k === 'fill') o.fill = e.target.checked; else if (k === 't') o.t = e.target.value / 100; else if (k) o[k] = +e.target.value; else return; clearTimeout(timer); timer = setTimeout(work, 90); });
    dlg.addEventListener('close', () => { clearTimeout(timer); img = out = null; if (url) URL.revokeObjectURL(url); url = ''; });
  }
  async function open(file) {
    const u = URL.createObjectURL(file), e = new Image(); try { e.src = u; await e.decode(); } catch { URL.revokeObjectURL(u); return api.msg(t('Immagine non riconosciuta: usa PNG, JPEG, WebP o SVG'), true); }
    const w = e.naturalWidth || 800, h = e.naturalHeight || 800, k = (/svg/.test(file.type) ? 800 : Math.min(800, Math.max(w, h))) / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(h * k)); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(e, 0, 0, c.width, c.height);
    let px; try { px = x.getImageData(0, 0, c.width, c.height); } catch { URL.revokeObjectURL(u); return api.msg(t('Immagine non riconosciuta: usa PNG, JPEG, WebP o SVG'), true); }
    if (url) URL.revokeObjectURL(url); url = u; img = px; const a = Tracciato.clear(img); name = file.name.replace(/\.\w+$/, '').slice(0, 40); o = { kind: 'cut', src: a ? 'alpha' : 'dark', t: null, levels: 4, smooth: 1, detail: 2, fill: false }; form(); dlg.showModal(); work();
  }
  function form() {
    const seg = (k, l) => `<div class="seg" role="group">${l.map(([v, n]) => `<button type="button" data-o="${k}" data-v="${v}" aria-pressed="${o[k] === v}">${t(n)}</button>`).join('')}</div>`, bar = (k, l, a, b, v, h) => `<label class="ln"><span>${t(l)}</span><input type="range" data-n="${k}" min="${a}" max="${b}" value="${v}"></label>${h ? `<p class="hint">${t(h)}</p>` : ''}`, relief = o.kind === 'relief';
    dlg.innerHTML = `<h2>${t('Nuova immagine')}</h2><div class="im"><div class="see"><img alt="${t('Immagine originale')}" src="${url}"><div class="res"></div></div><div class="opt"><label class="nm">${t('Nome')}<input type="text" data-n="name" maxlength="40" value="${esc(name)}" autocomplete="off"></label>
      <h3>${t('Che cosa diventa')}</h3>${seg('kind', [['cut', 'Sagoma'], ['relief', 'Rilievo a più toni']])}<p class="hint">${t(relief ? 'Ogni tono occupa uno strato: adatto a loghi e disegni a tinte piatte. Una foto va prima semplificata.' : 'Una figura piena su un solo strato, come quelle della libreria.')}</p>
      <h3>${t(relief ? 'Che cosa sta davanti' : 'Che cosa tenere')}</h3>${seg('src', relief ? [['dark', 'Parti scure'], ['light', 'Parti chiare']] : [['dark', 'Parti scure'], ['light', 'Parti chiare'], ['bg', 'Tutto tranne lo sfondo'], ...(Tracciato.clear(img) ? [['alpha', 'Parti non trasparenti']] : [])])}
      ${relief ? bar('levels', 'Numero di toni', 2, 8, o.levels) : bar('t', 'Soglia', 1, 99, Math.round((o.t ?? .5) * 100))}${bar('smooth', 'Morbidezza', 0, 10, o.smooth)}${bar('detail', 'Togli i dettagli piccoli', 0, 10, o.detail)}<label class="ln"><span>${t('Riempi i buchi')}</span><input type="checkbox" class="sw" data-n="fill"${o.fill ? ' checked' : ''}></label><p class="hint num" data-info role="status"></p></div></div>
      <div class="ft"><button type="button" class="btn" data-go="no">${t('Chiudi')}</button><button type="button" class="btn" data-go="keep">${t('Solo nella libreria')}</button><button type="button" class="btn pri" data-go="use">${t(api.takes && api.takes() ? 'Salva e usa' : 'Salva e metti nel quadro')}</button></div>`;
  }
  function work() {
    if (!img) return; const r = Tracciato.trace(img, o), w = img.width, h = img.height, k = 100 / Math.max(w, h), n = r.levels.length; out = n && Libreria.valid({ id: 'u0', name: '', levels: r.levels }) ? r.levels : null;
    const s = $('[data-n=t]'); if (s && o.t === null) s.value = Math.round(r.t * 100);
    $('.res').innerHTML = `<svg viewBox="0 0 ${(w * k).toFixed(2)} ${(h * k).toFixed(2)}">${r.levels.map((s, i) => `<path fill="hsl(33 58% ${n > 1 ? 38 + 44 * i / (n - 1) : 34}%)" d="${s.map(r => 'M' + r.map(q => q[0] + ' ' + (h * k - q[1]).toFixed(2)).join('L') + 'Z').join('')}"/>`).join('')}</svg>`;
    $('[data-info]').textContent = out ? t(n > 1 ? '{0} toni, {1} contorni' : '{1} contorni', n, r.levels.reduce((a, s) => a + s.length, 0)) : t('Con questi valori non resta nulla: cambia la soglia o che cosa tenere.'); for (const b of dlg.querySelectorAll('[data-go=keep],[data-go=use]')) b.disabled = !out;
  }
  function go(k) {
    if (k === 'no') return dlg.close(); clearTimeout(timer); work(); if (!out) return; const e = { id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim() || t('Immagine'), levels: out };
    if (Composizione.added(e, k === 'use')) dlg.close(); else $('[data-info]').textContent = t('Memoria del browser piena: elimina qualche immagine dalla libreria');
  }
  return { init, open };
})();
