// Stato dell'interfaccia: impostazioni del modello, scelte dell'utente, ultimo risultato. È l'unico punto che i moduli condividono.
// Quando qualcosa cambia si avvisa con emit; chi è interessato ascolta con on.
const $ = id => document.getElementById(id);
const each = (selector, f) => document.querySelectorAll(selector).forEach(f);

const App = (() => {
  const KEY = 'laserkit-1';
  // macchina, materiale e simili: passando a un altro modello restano quelli
  const SHARED = ['T', 'gap', 'wall', 'kerfOn', 'kerf', 'bedW', 'bedH', 'sheetOn', 'sheetW', 'sheetH', 'spacing', 'bridges', 'bridgeW', 'bridgeStep', 'bridgeSmall', 'bridgeHoles', 'numbers', 'numSize', 'details', 'plaque'];
  let saved = {};

  const app = {
    p: Modelli.defaults('trex'),                 // impostazioni del modello aperto
    ui: { view: '3d', auto: true, autosave: true, theme: null, closed: [] },   // vista, ricalcolo e salvataggio automatici, tema, lingua, pagina Puzzle, materiale, sezioni chiuse
    last: { kit: 'trex', box: 'scatola', solid: 'fette', layer: 'quadro', ruler: 'righello', lamp: 'lamelle' },   // ultimo modello di ogni pagina
    model: null, sheets: null,                   // risultato del motore
    reframe: true                                // il prossimo modello si inquadra da capo
  };

  /* ---- Modelli ---- */
  app.info = () => Modelli.get(app.p.model);
  app.pageOf = id => Modelli.get(id).page || 'kit';
  app.page = () => app.pageOf(app.p.model);
  app.modelsOf = page => Modelli.list.filter(m => (m.page || 'kit') === page).sort((a, b) => (a.ord || 0) - (b.ord || 0));
  // vista in più che alcuni modelli hanno: la pianta dei divisori, la composizione dei quadri
  app.ownView = (m = app.info()) => m.plan ? 'plan' : m.comp ? 'comp' : '';
  app.isEmpty = () => { const m = app.info(); return !!m.empty && m.empty(); };
  // il campo con cui il modello sceglie una figura della libreria, se ce l'ha
  app.figureField = () => app.info().fields.flatMap(s => s.f).find(f => f.lib);

  /* ---- Memoria del browser ---- */
  function restore(id, from) {
    const p = Modelli.defaults(id);
    for (const k in p) if (from && typeof from[k] === typeof p[k]) p[k] = from[k];
    return { ...p, model: id };
  }
  app.recall = id => { const p = restore(id, saved[id]); for (const k of SHARED) p[k] = app.p[k]; return p; };
  // Un modello nuovo: valori iniziali, ma macchina e materiale restano quelli in uso
  app.fresh = id => { const p = Modelli.defaults(id); for (const k of SHARED) p[k] = app.p[k]; return p; };
  app.isDefault = p => { const d = Modelli.defaults(p.model); return Object.keys(d).every(k => SHARED.includes(k) || p[k] === d[k]); };
  app.save = () => {
    saved[app.p.model] = { ...app.p };
    try { localStorage.setItem(KEY, JSON.stringify({ model: app.p.model, saved, ui: { ...app.ui, last: app.last } })); } catch {}
    app.emit('saved');
  };
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY)); if (!s) return;
      saved = s.saved || {}; Object.assign(app.ui, s.ui); Object.assign(app.last, app.ui.last);
      if (Modelli.list.some(m => m.id === s.model)) app.p = restore(s.model, saved[s.model]);
    } catch {}
  }
  load(); app.last[app.page()] = app.p.model;

  /* ---- Avvisi fra moduli ---- */
  // model, sheets, empty: risultati del motore; saved: impostazioni cambiate; language, theme, page: scelte dell'utente
  const ears = {};
  app.on = (name, f) => (ears[name] ||= []).push(f);
  app.emit = (name, ...args) => (ears[name] || []).forEach(f => f(...args));

  // messaggio nella barra in basso
  app.say = (text, bad) => { $('stMsg').textContent = text; $('stMsg').classList.toggle('bad', !!bad); };
  return app;
})();
