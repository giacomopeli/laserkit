// Zona centrale: quale vista si mostra, pezzo scelto, comandi dell'anteprima 3D, foglio di montaggio.
const Viste = (() => {
  const { ui } = App;
  let written = null;                            // fogli per cui sono già scritte le istruzioni

  /* ---- Cambio di vista ---- */
  // elementi che accompagnano ogni vista
  const TOOLS = { views: '3d', tools: '3d', zoom: 'sheet', sheetNav: 'sheet', print: 'doc' };
  function show() {
    if (player && (ui.view !== '3d' || !$('empty').hidden)) player.close();
    const empty = !$('empty').hidden, own = App.ownView(), view = ui.view, is = v => !empty && view === v;
    document.body.dataset.mode = empty ? '3d' : view; $('modes').hidden = empty;
    $('gl').hidden = !is('3d') || !Vista.ready; $('noGl').hidden = !is('3d') || Vista.ready;
    for (const [id, v] of [['cv', 'sheet'], ['plan', 'plan'], ['comp', 'comp'], ['doc', 'doc'], ...Object.entries(TOOLS)]) $(id).hidden = !is(v);
    if (player && player.active) $('tools').hidden = true;
    $('asPlan').hidden = own !== 'plan'; $('asComp').hidden = own !== 'comp'; $('stPos').textContent = '';
    each('#modes [data-view]', b => b.setAttribute('aria-pressed', view === b.dataset.view));
    drawOwn(); instructions(); tag(); Foglio.draw(); if (is('3d') && App.model && Vista.state.auto) Vista.frame();
  }
  function open(view) { ui.view = view; App.save(); show(); }
  // la vista scelta deve esistere anche per il modello che si apre
  function adapt() { const own = App.ownView(); if (own) ui.view = own; else if (ui.view === 'plan' || ui.view === 'comp') ui.view = '3d'; }
  function drawOwn() {
    if (!App.model) return;
    if (ui.view === 'plan') Pianta.draw(App.model, App.p);
    if (ui.view === 'comp') Composizione.draw(App.model, App.p);
  }
  function resize() {
    const { width: w, height: h } = $('view').getBoundingClientRect(); if (!w) return; const dpr = window.devicePixelRatio || 1;
    Foglio.resize(w, h, dpr); Vista.resize(w, h, dpr); Pianta.draw(); Composizione.draw();
  }

  /* ---- Istruzioni ---- */
  function instructions() {
    if (ui.view !== 'doc' || !App.sheets || written === App.sheets) return;
    written = App.sheets; $('doc').innerHTML = Istruzioni.html(App.model, App.sheets, t, partName, nf, nx);
  }
  // la stampa non aspetta: se il calcolo è a metà lo si finisce qui
  function beforePrint() {
    if (ui.puzzle || App.isEmpty()) return;
    if (App.sheets && !Calcolo.busy) { const { view } = ui; ui.view = 'doc'; instructions(); ui.view = view; return; }
    const r = Calcolo.now({ ...App.p }); if (!r) return; Vista.show(r.model); $('doc').innerHTML = Istruzioni.html(r.model, r.sheets, t, partName, nf, nx); written = null;
  }

  /* ---- Pezzo scelto ---- */
  const dimensions = q => `${nf(q.box[2] - q.box[0])} × ${nf(q.box[3] - q.box[1])} mm`;
  // quiet: senza cambiare foglio, quando il modello è stato solo ricalcolato
  function select(q, quiet) {
    Vista.select(q); each('#pcs button', b => b.setAttribute('aria-pressed', !!q && +b.dataset.p === q.num));
    $('stPc').textContent = q ? `${q.num}. ${partName(q)}: ${dimensions(q)}` : '';
    if (q && !quiet) Foglio.reveal(q); tag(); Foglio.draw();
  }
  // etichetta accanto al pezzo nella vista 3D, senza uscire dal riquadro
  function tag() {
    const q = Vista.selected, e = $('tag'), at = q && ui.view === '3d' && Vista.ready && Vista.project(q); e.hidden = !at;
    if (!at) { e.textContent = ''; return; }
    e.innerHTML = `<b>${q.num}. ${partName(q)}</b><span class="num">${dimensions(q)}</span>`;
    const r = $('view').getBoundingClientRect(), inside = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v)));
    e.style.transform = `translate(${inside(at[0] + 16, 8, r.width - e.offsetWidth - 8)}px,${inside(at[1] - e.offsetHeight - 14, 52, r.height - e.offsetHeight - 56)}px)`;
  }

  /* ---- Montaggio animato ---- */
  let player = null;
  // la barra del lettore prende il posto dei comandi della vista
  function assembling(on) { $('tools').hidden = on || ui.view !== '3d'; if (on) { select(null); for (const id of ['explode', 'open']) reset(id); } }
  function assemble() { if (player.can(App.model)) player.open(App.model); }

  /* ---- Comandi dell'anteprima 3D ---- */
  const HALF = Math.PI / 2, SIDE = [0, 0], FRONT = [HALF, 0], TOP = [0, HALF - .001];
  function look(name) {
    const M = App.model, facing = M.box || M.front || M.lamp;   // chi ha il fronte verso z lo mostra di fronte
    const angles = M.panel ? { side: FRONT, front: TOP, top: SIDE } : facing ? { side: FRONT, front: SIDE, top: TOP } : { side: SIDE, front: FRONT, top: TOP };
    Vista.look(...(angles[name] || M.info.view));
  }
  function reset(id) { $(id).value = 0; $(id).dispatchEvent(new Event('input')); }
  const closeLid = () => reset('open');
  // aspetto del materiale, in comune con la vista dei puzzle: con un nome lo cambia
  function skin(name) { if (name) { ui.skin = name; App.save(); skins(); } return SKINS[ui.skin] ? ui.skin : 'birch'; }
  function skins() {
    $('skin').innerHTML = Object.entries(SKINS).map(([k, name]) => `<option value="${k}">${t(name)}</option>`).join('');
    $('skin').value = skin(); Vista.material(skin());
  }

  /* ---- Risultati del motore ---- */
  function onModel(M) {
    player.close(); $('assemble').hidden = !player.can(M);
    const chosen = Vista.selected && Vista.selected.id, was = $('empty').hidden; $('empty').hidden = true;
    Vista.show(M, App.reframe); select(M.parts.find(q => q.id === chosen) || null, true);
    $('openBox').hidden = !M.parts.some(q => q.open); $('litBox').hidden = !M.light;
    $('explode').parentNode.hidden = !!M.ruler && M.parts.length === 1;
    if (was) drawOwn(); else show();
  }
  function onEmpty() { player.close(); Vista.show(null); for (const id of ['doc', 'stPc']) $(id).textContent = ''; written = null; $('empty').hidden = false; show(); }

  function init() {
    Vista.init($('gl'), tag); player = createPlayer({ view: Vista, root: $('player'), t, on: assembling }); $('assemble').onclick = assemble;
    gestures($('gl'), {
      drag: (dx, dy, other) => other ? Vista.pan(dx, dy) : Vista.orbit(dx, dy),
      pinch: (k, x, y, dx, dy) => { Vista.zoom(k); Vista.pan(dx, dy); },
      wheel: e => Vista.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0013))),
      tap: at => select(Vista.pick(...at))
    });
    $('modes').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) open(b.dataset.view); });
    $('views').addEventListener('click', e => { const b = e.target.closest('[data-look]'); if (b && App.model) look(b.dataset.look); });
    dial($('explode'), v => Vista.set({ explode: v })); dial($('open'), v => Vista.set({ open: v })); dial($('alpha'), v => Vista.set({ alpha: 1 - v }));
    $('marks').onchange = e => Vista.set({ marks: e.target.checked }); $('lit').onchange = e => Vista.set({ lit: e.target.checked });
    $('skin').onchange = e => skin(e.target.value);
    $('fit3').onclick = () => Vista.frame(); $('doPrint').onclick = () => window.print(); window.addEventListener('beforeprint', beforePrint);
    App.on('model', onModel); App.on('sheets', instructions); App.on('empty', onEmpty);
    App.on('language', () => { player.language(); skins(); written = null; drawOwn(); select(Vista.selected, true); instructions(); });
    if (['plan', 'comp'].includes(ui.view) && ui.view !== App.ownView()) ui.view = '3d';
    new ResizeObserver(resize).observe($('view'));
  }
  return { init, show, adapt, resize, select, closeLid, skin, get player() { return player; } };
})();
