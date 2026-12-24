// Pagine e modelli: passaggio dall'uno all'altro, pagina Puzzle, ripristino.
const Pagine = (() => {
  const LIST = [['kit', 'Modelli a incastro'], ['box', 'Scatole'], ['solid', 'Solido a fette'], ['layer', 'Quadri a strati'], ['ruler', 'Righelli'], ['lamp', 'Lampade'], ['puzzle', 'Puzzle']];

  // Apre un modello con impostazioni già pronte. note: messaggio al posto del tempo di calcolo
  function enter(p, note) {
    App.p = p; App.last[App.page()] = p.model; App.reframe = true;
    Vista.select(null); Viste.closeLid(); Foglio.restart(); Pianta.clear(); Composizione.clear(); Viste.adapt();
    refresh(note); Viste.show();
  }
  // stesso modello, pannello da rifare: dopo un file nuovo, un ripristino, un progetto
  function refresh(note) { Pannello.build(); Ricalcolo.apply(note); }
  function open(id) { if (id === App.p.model) return; App.save(); enter(App.recall(id)); }
  async function reset() {
    if (!await Progetti.mayReset()) return;
    if (App.ui.puzzle) return Puzzle.reset();
    Pianta.clear(); if (App.ownView() !== 'comp') Composizione.clear();   // nella composizione Annulla riporta anche gli elementi tolti dal ripristino
    App.p = Modelli.defaults(App.p.model); App.reframe = true; Foglio.restart(true); refresh();
  }

  /* ---- Pagina Puzzle ---- */
  // Ha pannelli e anteprima suoi: qui si nascondono gli altri. Area di lavoro e spessore sono gli stessi
  const OTHERS = ['side', 'view', 'info', 'foot'], shared = () => (({ bedW, bedH, T }) => ({ bedW, bedH, T }))(App.p), state = () => JSON.stringify(shared());
  let shown = false, before = '';
  function puzzle(on) {
    if (shown === on) return;
    shown = App.ui.puzzle = on; for (const id of OTHERS) $(id).hidden = on; Puzzle.show(on); mark(); App.save(); App.emit('page');
    if (on) { before = state(); return; }
    Viste.resize(); if (state() !== before) Ricalcolo.apply();
  }
  function mark() { $('page').value = shown ? 'puzzle' : App.page(); }
  function go(page) { puzzle(page === 'puzzle'); if (page !== 'puzzle' && page !== App.page()) open(App.last[page]); }
  function names() { $('page').innerHTML = LIST.map(([page, name]) => `<option value="${page}">${t(name)}</option>`).join(''); mark(); }

  function init() {
    $('page').onchange = e => go(e.target.value); App.on('language', names);
    $('reset').onclick = reset;
    Puzzle.init({
      lang: () => App.ui.lang, dark: () => document.documentElement.dataset.theme === 'dark', give: Esporta.give, skin: Viste.skin, shared,
      setShared(s) { Object.assign(App.p, s); App.save(); }
    });
  }
  return { LIST, init, enter, refresh, open, puzzle, mark };
})();
