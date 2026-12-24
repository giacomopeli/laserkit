// Lettura e scrittura dei file. Chrome ed Edge permettono di riscrivere lo stesso file; altrove si scarica una copia.
const Archivio = (() => {
  const TYPE = 'application/json', cancelled = e => e.name === 'AbortError';
  const types = extensions => [{ description: 'LaserKit', accept: { [TYPE]: extensions } }];
  function give(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  async function put(handle, text) { const w = await handle.createWritable(); await w.write(text); await w.close(); }

  // file: { name, ext, handle }. as: chiede sempre nome e posizione.
  // Restituisce { name, handle } del file scritto, null se si rinuncia; senza domande da fare la risposta è immediata
  function write(text, { name, ext, handle }, as) {
    const copy = as => { give(new Blob([text], { type: TYPE }), as); return { name: as, handle: null }; };
    if (window.showSaveFilePicker) return direct(text, { name, ext, handle }, as, copy);
    if (!as) return copy(name);
    return Dialogo.name(t('Salva con nome'), name).then(n => n && copy(n.toLowerCase().endsWith(ext) ? n : n + ext));
  }
  async function direct(text, { name, ext, handle }, as, copy) {
    try {
      const target = handle && !as ? handle : await window.showSaveFilePicker({ suggestedName: name, types: types([ext]) });
      await put(target, text); return { name: target.name, handle: target };
    } catch (e) { return cancelled(e) ? null : copy(name); }   // permesso negato o file non raggiungibile: se ne scarica una copia
  }
  // Riscrive un file già scelto senza chiedere nulla: solo se il browser ne ha già il permesso. Falso se non si può
  async function rewrite(handle, text) {
    if (handle.queryPermission && await handle.queryPermission({ mode: 'readwrite' }) !== 'granted') return false;
    await put(handle, text); return true;
  }
  const canRewrite = () => !!window.showSaveFilePicker;
  // Chiede un progetto da aprire e lo passa a f(file, handle)
  async function pick(extensions, f) {
    if (!window.showOpenFilePicker) return $('prj').click();
    try { const [handle] = await window.showOpenFilePicker({ types: types(extensions) }); f(await handle.getFile(), handle); }
    catch (e) { if (!cancelled(e)) $('prj').click(); }
  }
  return { give, write, rewrite, canRewrite, pick };
})();
