// Passaggio di modelli e fogli fra il Web Worker, che li calcola, e la pagina, che li mostra.
// Un messaggio può contenere solo dati: le funzioni si tolgono prima di spedire e si ricreano all'arrivo.
const Trasferimento = (() => {
  /* ---- Modello ---- */
  function pack(M) {
    const { info, ...model } = M;
    for (const q of M.parts) if (q.curve) { delete q.bend; delete q.fold; }
    return { ...model, id: info.id };
  }
  function unpack(model) {
    for (const q of model.parts) if (q.curve) Scatole.curve(q, q.curve);
    return Object.assign(model, { info: Modelli.get(model.id) });
  }

  /* ---- Fogli: ogni pezzo diventa la sua posizione nell'elenco del modello ---- */
  function packSheets(S, M) {
    const at = new Map(M.parts.map((q, i) => [q, i])), index = l => l.map(q => at.get(q));
    const docs = S.docs.map(d => ({ ...d, items: d.items.map(({ part, ...i }) => i), parts: d.parts.map(p => ({ ...p, part: at.get(p.part) })) }));
    return { ...S, docs, out: index(S.out), big: index(S.big) };
  }
  function unpackSheets(S, M) {
    const parts = l => l.map(i => M.parts[i]);
    for (const d of S.docs) for (const p of d.parts) p.part = M.parts[p.part];
    return Object.assign(S, { out: parts(S.out), big: parts(S.big) });
  }

  /* ---- Ciò che sta fuori dalle impostazioni: immagini dell'utente e modello 3D caricato ---- */
  // Si spedisce solo quando cambia: known è la versione che il Worker ha già
  const version = () => ({ library: Libreria.version, mesh: Fette.version });
  function context(known) {
    const now = version(), o = {};
    if (now.library !== known.library) o.library = Libreria.text();
    if (now.mesh !== known.mesh) o.mesh = Fette.mesh;
    return o;
  }
  function receive(o) {
    if ('library' in o) Libreria.replace(o.library);
    if ('mesh' in o) { if (o.mesh) Fette.set(o.mesh.pos, o.mesh.name); else Fette.clear(); }
  }
  return { pack, unpack, packSheets, unpackSheets, version, context, receive };
})();

/* ---- Dalla parte del Worker ----
   Questo stesso codice gira anche lì. Prima parte il modello, che la pagina mostra subito, poi i fogli;
   fra i due si lascia passare un messaggio: se nel frattempo è arrivata una richiesta nuova, i fogli non servono più. */
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let latest = 0;
  self.onmessage = async ({ data: { id, params, context } }) => {
    latest = id;
    try {
      Trasferimento.receive(context);
      const start = performance.now(), M = Modelli.build(params);
      if (!M) return self.postMessage({ id, model: null });
      Fogli.number(M);
      self.postMessage({ id, model: Trasferimento.pack(M), ms: performance.now() - start });
      await new Promise(go => setTimeout(go));
      if (latest === id) self.postMessage({ id, sheets: Trasferimento.packSheets(Fogli.compose(M), M) });
    } catch (e) { self.postMessage({ id, error: e.stack || String(e) }); }
  };
}
