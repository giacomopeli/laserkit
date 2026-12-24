// Avvio: collega i moduli, tema, lingua, tasti rapidi, e chiede il primo calcolo.
{
  const { ui } = App, dark = matchMedia('(prefers-color-scheme: dark)');
  function theme() {
    const name = document.documentElement.dataset.theme = ui.theme || (dark.matches ? 'dark' : 'light');
    Vista.theme(name === 'dark'); App.emit('theme'); Puzzle.theme();
  }
  function language() {
    Lingua.apply(); Puzzle.lang(); Pannello.build(); Pannello.sync(); App.emit('language');
    App.say(Ricalcolo.pending ? t('Modifiche in sospeso: premi Ricalcola') : '');
  }

  /* ---- Tasti ---- */
  const dialogOpen = () => ['dlg', 'imp', 'ask', 'create'].some(id => $(id).open);
  const typing = e => /INPUT/.test(e.target.tagName) && /number|text/.test(e.target.type);
  function keys(e) {
    const ctrl = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
    const file = ctrl && !e.altKey && { s: e.shiftKey ? Progetti.saveAs : () => Progetti.save(), o: !e.shiftKey && Progetti.open }[key];
    if (file) { e.preventDefault(); if (!Puzzle.busy() && !dialogOpen()) file(); return; }
    if (ui.puzzle || ctrl || e.altKey || dialogOpen() || typing(e)) return;
    if (key === ' ' && Viste.player.active && e.target.tagName !== 'BUTTON') { e.preventDefault(); return Viste.player.toggle(); }
    const act = { f: () => $(ui.view === '3d' ? 'fit3' : 'fit').click(), r: () => Ricalcolo.now(), escape: () => Viste.player.active ? Viste.player.close() : Viste.select(null) }[key];
    if (act) { e.preventDefault(); act(); }
  }

  /* ---- Composizione dei quadri e pianta dei divisori ---- */
  const desk = {
    t, msg: App.say, give: Esporta.give, take: Figure.take, takes: () => !!App.figureField(), again: () => Ricalcolo.now(),
    set(scene) { App.p.scene = scene; Ricalcolo.changed(); }
  };
  function setPlan(text) {
    const { p } = App, g = Griglia.parse(text), most = 12;
    Object.assign(p, { grid: text, cols: Math.min(most, g.length), rows: Math.min(most, Math.max(...g.map(c => c.r.length))) });
    Ricalcolo.apply();
  }

  Tendine.init(ui.closed, names => { ui.closed = names; App.save(); }); Tendine.adopt($('info'));
  for (const m of [Menu, Pannello, Figure, Pagine, Progetti, Esporta, Controlli, Foglio, Viste]) m.init();
  Pianta.init($('plan'), { t, nx, set: setPlan }); Composizione.init($('comp'), desk); Immagine.init($('imp'), desk);

  $('recalc').onclick = () => Ricalcolo.now(); $('auto').onchange = e => Ricalcolo.setAuto(e.target.checked);
  $('lang').onchange = e => { ui.lang = e.target.value; App.save(); language(); };
  $('theme').onclick = () => { ui.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; App.save(); theme(); };
  dark.addEventListener('change', theme); $('help').onclick = () => $('dlg').showModal(); document.addEventListener('keydown', keys);

  const puzzle = !!ui.puzzle; ui.puzzle = false;
  language(); theme(); Viste.resize(); Viste.show(); Ricalcolo.now(); if (puzzle) Pagine.puzzle(true);
}
