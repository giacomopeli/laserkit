// Calcolo in un Web Worker: la pagina resta libera mentre il motore lavora.
// Il Worker è fatto con lo stesso codice del motore già presente nella pagina, quindi il programma resta un solo file.
// Se il browser non lo permette si calcola qui, come senza Worker.
const Calcolo = (() => {
  const PATIENCE = 400;                          // ms concessi a un calcolo ormai superato prima di interromperlo
  const NOTHING = { library: 0, mesh: 0 };       // un Worker appena nato non ha immagini né modelli 3D
  let worker = null, address = '', local = typeof Worker === 'undefined';
  let known = NOTHING, count = 0, killer = 0;
  let job = null, next = null;                   // lavoro in corso e l'unico in attesa: { id, params, on, start }

  /* ---- Vita del Worker ---- */
  function open() {
    if (worker || local) return;
    try {
      address ||= URL.createObjectURL(new Blob([document.getElementById('motore').textContent], { type: 'text/javascript' }));
      worker = new Worker(address);
      worker.onmessage = e => receive(e.data);
      worker.onerror = e => { e.preventDefault(); giveUp(); };
      known = NOTHING;
    } catch { giveUp(); }
  }
  function close() { if (worker) worker.terminate(); worker = null; }
  // il Worker non parte: si passa al calcolo nella pagina, a cominciare dal lavoro rimasto a metà
  function giveUp() {
    const left = next || job; close(); clearTimeout(killer); local = true; job = next = null;
    if (left) begin(left);
  }
  function restart() { close(); done(); }

  /* ---- Lavori ---- */
  // on: { model(M, ms), sheets(S), empty(), fail(errore) }. Conta solo l'ultima richiesta: di quelle superate non si sa più nulla
  function run(params, on) {
    const request = { id: ++count, params, on };
    if (!job) return begin(request);
    next = request; clearTimeout(killer);
    if (!local) killer = setTimeout(restart, Math.max(0, PATIENCE - (performance.now() - job.start)));
  }
  function begin(request) {
    job = request; job.start = performance.now(); open();
    if (local) return here(job);
    const context = Trasferimento.context(known); known = Trasferimento.version();
    worker.postMessage({ id: job.id, params: job.params, context });
  }
  function done() {
    clearTimeout(killer); job = null;
    if (next) { const request = next; next = null; begin(request); }
  }
  function receive({ id, model, ms, sheets, error }) {
    if (!job || id !== job.id) return;
    if (next) return done();                     // superato: si passa subito al successivo
    if (error) { const { on } = job; done(); on.fail(error); }
    else if (sheets) { const { on, result } = job; done(); on.sheets(Trasferimento.unpackSheets(sheets, result)); }
    else if (!model) { const { on } = job; done(); on.empty(); }
    else { job.result = Trasferimento.unpack(model); job.on.model(job.result, ms); }
  }

  /* ---- Calcolo nella pagina ---- */
  // Le pause lasciano disegnare lo schermo fra il modello e i fogli
  async function here(mine) {
    const pause = ms => new Promise(go => setTimeout(go, ms)), stale = () => job !== mine || next;
    await pause(0); if (stale()) return job === mine && done();
    try {
      const start = performance.now(), M = build(mine.params);
      if (!M) { done(); return mine.on.empty(); }
      mine.on.model(M, performance.now() - start);
      await pause(60); if (stale()) return job === mine && done();
      const S = Fogli.compose(M); done(); mine.on.sheets(S);
    } catch (e) { if (job === mine) done(); mine.on.fail(e.stack || String(e)); }
  }
  function build(params) { const M = Modelli.build(params); if (M) Fogli.number(M); return M; }
  // Subito e senza Worker, per chi non può aspettare (la stampa)
  function now(params) { const M = build(params); return M && { model: M, sheets: Fogli.compose(M) }; }

  return { run, now, get busy() { return !!job; }, get local() { return local; } };
})();
