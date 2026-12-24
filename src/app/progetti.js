// Progetti: nuovo, apri, salva, salva con nome. Ogni modello, e la pagina Puzzle, ha il suo documento con nome e file.
// Qui arrivano anche i file trascinati: progetti, modelli 3D, immagini, librerie.
const Progetti = (() => {
  const PUZZLE = 'puzzle', files = new Map();    // file aperto o salvato per ogni documento: { name, handle, state }

  /* ---- Documenti ---- */
  // Tutto ciò che serve sapere di un documento, anche se non è quello sullo schermo
  function documentOf(key) {
    if (key === PUZZLE) return { key, ext: '.puzzlaser', label: 'Puzzle', text: () => Puzzle.text(), name: () => Puzzle.fileName(), state: Puzzle.state(), untouched: Puzzle.untouched() };
    const p = key === App.p.model ? App.p : App.recall(key), info = Modelli.get(key), mesh = info.empty ? Fette.version : 0;
    const state = JSON.stringify([p, mesh]), untouched = App.isDefault(p) && !(info.empty && Fette.mesh);
    return { key, ext: Progetto.EXT, label: info.name, text: () => Progetto.text(p), name: () => (p === App.p ? Esporta.fileName() : 'laserkit_' + info.file) + Progetto.EXT, state, untouched };
  }
  const current = () => documentOf(App.ui.puzzle ? PUZZLE : App.p.model);
  // senza file, un documento è modificato se non è più quello iniziale
  const changed = d => { const f = files.get(d.key); return f ? f.state !== d.state : !d.untouched; };
  const say = (text, bad) => App.ui.puzzle ? Puzzle.say(text, bad) : App.say(text, bad);
  const remember = (key, name, handle) => { files.set(key, { name, handle, state: documentOf(key).state }); title(); };

  function title() {
    const d = current(), f = files.get(d.key), name = f ? f.name : t('Senza nome'), star = changed(d);
    $('docName').textContent = name + (star ? ' •' : ''); $('docName').title = star ? t('Modifiche non salvate') : ''; document.title = f ? `${f.name} – LaserKit` : 'LaserKit';
  }

  /* ---- Salvare ---- */
  // Vero se il documento è stato scritto. as: salva con nome
  function save(as = false, d = current()) {
    const f = files.get(d.key), done = r => { if (!r) return false; files.set(d.key, { ...r, state: d.state }); title(); say(t('Progetto salvato: {0}', r.name)); return true; };
    const r = Archivio.write(d.text(), { name: f ? f.name : d.name(), ext: d.ext, handle: f && f.handle }, as);
    return r instanceof Promise ? r.then(done) : done(r);
  }
  // Prima di sostituire un documento con modifiche si chiede che farne. Falso: si resta dove si è
  async function release(key) {
    if (waiting === key) { flush(); await writing; }
    const d = documentOf(key); if (!changed(d)) return true;
    const answer = await Dialogo.ask(t('Salvare le modifiche?'), t('"{0}" ha modifiche non salvate: andrebbero perse.', t(d.label)), [['stay', t('Annulla|finestra')], ['no', t('Non salvare')], ['yes', t('Salva'), true]]);
    return answer === 'no' || answer === 'yes' && save(false, d);
  }

  /* ---- Salvataggio automatico ---- */
  // Dopo una pausa nelle modifiche si riscrive il file collegato al documento. Le scritture vanno una alla volta;
  // se una fallisce il file si considera perso e torna a chiedere dove salvare
  const PAUSE = 1200; let timer = 0, waiting = null, writing = Promise.resolve();
  const linked = key => { const f = files.get(key); return !!(f && f.handle); };
  function autosave() {
    const { key } = current(); if (waiting && waiting !== key) flush();
    if (!App.ui.autosave || !linked(key) || !changed(current())) return;
    waiting = key; clearTimeout(timer); timer = setTimeout(flush, PAUSE);
  }
  function flush() {
    clearTimeout(timer); const key = waiting; waiting = null; if (!key || !linked(key)) return;
    const d = documentOf(key), { name, handle } = files.get(key), text = d.text();
    writing = writing.then(() => Archivio.rewrite(handle, text)).then(ok => { if (ok && files.get(key) && files.get(key).handle === handle) { files.set(key, { name, handle, state: d.state }); title(); } })
      .catch(e => { console.warn(e.message); files.set(key, { name, handle: null, state: '' }); title(); say(t('Salvataggio automatico non riuscito: salva di nuovo il progetto'), true); });
  }
  function setAutosave(on) { App.ui.autosave = on; App.save(); }
  // Ripristina cambierebbe anche il file: prima si chiede
  async function mayReset() {
    const { key } = current(); if (!App.ui.autosave || !linked(key)) return true;
    return await Dialogo.ask(t('Ripristinare i valori iniziali?'), t('Il salvataggio automatico è attivo: anche il file "{0}" tornerà ai valori iniziali.', escapeHtml(files.get(key).name)), [['no', t('Annulla|finestra')], ['yes', t('Ripristina'), true]]) === 'yes';
  }

  /* ---- Nuovo e apri ---- */
  async function create(id, puzzleType) {
    const key = puzzleType ? PUZZLE : id; if (puzzleType) Puzzle.prepare();
    if (!await release(key)) return;
    files.delete(key); Pagine.puzzle(!!puzzleType);
    if (puzzleType) Puzzle.create(puzzleType); else { if (Modelli.get(id).empty) Fette.clear(); Pagine.enter(App.fresh(id)); }
    title();
  }
  const open = () => { if (!Puzzle.busy()) Archivio.pick([Progetto.EXT, '.puzzlaser'], load); };
  async function openProject(file, handle) {
    const d = Progetto.read(await file.text()); if (d.error) return say(t(d.error), true);
    const { settings: p, mesh, images } = d; if (!await release(p.model)) return;
    Pagine.puzzle(false); App.save(); const kept = Composizione.adopt(images);
    if (Modelli.get(p.model).empty) { if (mesh) Fette.set(mesh.pos, mesh.name); else Fette.clear(); }
    Foglio.restart(true);
    Pagine.enter(p, kept ? [t('Progetto aperto: {0}', file.name)] : [t('Progetto aperto, ma la memoria del browser è piena: le sue immagini spariranno alla chiusura'), true]);
    remember(p.model, file.name, handle);
  }
  async function openPuzzle(file, handle) {
    Pagine.puzzle(true); if (!await release(PUZZLE)) return;
    if (await Puzzle.open(await file.text(), file.name)) remember(PUZZLE, file.name, handle);
  }

  /* ---- Solido a fette ---- */
  function solid() {
    if (App.page() !== 'solid') Pagine.open(App.last.solid);
    Object.assign(App.p, { axis: 'z', flip: false, height: Fette.natural('z', false) });
    App.reframe = true; Foglio.restart(true); Vista.select(null); Pagine.refresh();
  }
  function sample() { Fette.example(); solid(); }
  async function mesh(file) {
    let good = false; try { good = Fette.parse(await file.arrayBuffer(), file.name); } catch (e) { console.error(e); }
    if (good) solid(); else App.say(t('File non riconosciuto: serve un modello STL oppure OBJ'), true);
  }

  /* ---- Immagini ---- */
  // Vanno al modello aperto se le usa come figura, altrimenti alla composizione dei quadri
  function image(file) { if (!App.figureField()) composition(); return Immagine.open(file); }
  function composition() { if (App.ownView() !== 'comp') Pagine.open('quadro'); else if (App.ui.view !== 'comp') { Viste.adapt(); Viste.show(); } }

  // Un file qualsiasi. handle: il file su disco, se il browser permette di riscriverlo
  async function load(file, handle = null) {
    if (!file || Puzzle.busy()) return; const name = file.name.toLowerCase();
    if (name.endsWith(Progetto.EXT)) return openProject(file, handle);
    if (name.endsWith('.puzzlaser')) return openPuzzle(file, handle);
    if (App.ui.puzzle) return Puzzle.image(file);
    if (/^image\//.test(file.type)) return image(file);
    if (App.page() === 'layer' && name.endsWith('.json')) { composition(); return Composizione.openLibrary(file); }
    return mesh(file);
  }
  async function dropped(data) {
    const file = data.files[0], item = [...data.items].find(i => i.kind === 'file'), link = item && item.getAsFileSystemHandle && item.getAsFileSystemHandle();   // va chiesto subito, prima di ogni attesa
    const handle = link ? await link.catch(() => null) : null; load(file, handle);
  }

  function init() {
    for (const id of ['prj', 'file']) $(id).onchange = e => { load(e.target.files[0]); e.target.value = ''; };
    $('pick').onclick = () => $('file').click(); $('sample').onclick = sample;
    for (const name of ['dragover', 'drop', 'dragleave']) document.addEventListener(name, e => {
      e.preventDefault(); document.body.classList.toggle('drop', name === 'dragover' && [...e.dataTransfer.types].includes('Files'));
      if (name === 'drop') dropped(e.dataTransfer);
    });
    for (const name of ['saved', 'language', 'page']) App.on(name, title);
    App.on('saved', autosave); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });   // chiudendo la pagina non si perde l'ultima modifica
  }
  return { init, save, saveAs: () => save(true), open, create, sample, setAutosave, mayReset };
})();
