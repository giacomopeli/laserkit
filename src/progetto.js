// Progetti salvati (.laserkit): un testo JSON con modello, impostazioni e tutto ciò che serve per riaprirli altrove,
// cioè le immagini dell'utente usate nel lavoro e il modello 3D del solido a fette. I puzzle hanno il loro formato, quello di Puzzlaser.
const Progetto = (() => {
  const EXT = '.laserkit', FORMAT = 1;

  /* ---- Coordinate del modello 3D: 32 bit se bastano senza perdere nulla, altrimenti 64 ---- */
  function encode(pos) {
    const small = pos.every(v => Math.fround(v) === v), b = new Uint8Array((small ? Float32Array.from(pos) : Float64Array.from(pos)).buffer); let s = '';
    for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return { bits: small ? 32 : 64, data: btoa(s) };
  }
  function decode(o) {
    try { const s = atob(o.data), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const pos = Float64Array.from(o.bits === 64 ? new Float64Array(b.buffer) : new Float32Array(b.buffer)); return pos.length >= 36 && pos.length % 9 === 0 && pos.every(Number.isFinite) ? pos : null; } catch { return null; }
  }

  // Immagini dell'utente che compaiono nel lavoro
  const used = p => { const ids = new Set([...(p.scene ? Quadro.parse(p.scene).map(o => o.s) : []), p.fig]); return Libreria.list('mine').filter(e => ids.has(e.id)).map(({ id, name, levels }) => ({ id, name, levels })); };
  function text(p) {
    const { model, ...settings } = p, images = used(p), mesh = model === 'fette' ? Fette.mesh : null;
    return JSON.stringify({ app: 'LaserKit', format: FORMAT, model, settings, ...(images.length ? { images } : {}), ...(mesh ? { mesh: { name: mesh.name, ...encode(mesh.pos) } } : {}) });
  }

  // Impostazioni lette da un file: si tengono solo quelle del modello, del tipo giusto e fra le scelte possibili.
  // I limiti dei numeri li applica poi il pannello, perché dipendono dalle altre misure
  function settings(id, from) {
    const m = Modelli.get(id), d = Modelli.defaults(id), F = {}; for (const f of m.fields.flatMap(s => s.f)) if (!f.menu && !f.preset) F[f.k] = f;
    for (const k in d) {
      const v = from[k], f = F[k] || {}; if (k === 'model' || typeof v !== typeof d[k]) continue;
      if (typeof v === 'number') { if (Number.isFinite(v)) d[k] = f.a !== undefined && !f.u && (!f.s || f.s >= 1) ? Math.round(v) : v; }   // solo i conteggi sono interi: i millimetri possono avere decimali
      else if (typeof v !== 'string') d[k] = v;
      else if (f.opts || f.seg) { if ((f.opts || f.seg).some(x => x[0] === v)) d[k] = v; }
      else if (f.text || k === 'text') d[k] = v.slice(0, f.max || 40);
      else if (k === 'scene' || k === 'grid' || /^[\w.+-]{0,60}$/.test(v)) d[k] = v;
    }
    return d;
  }
  // Restituisce { settings, images, mesh } oppure { error }
  function read(s) {
    let o = null; try { o = JSON.parse(s.replace(/^\uFEFF/, '')); } catch {}
    if (!o || o.app !== 'LaserKit' || !o.settings || typeof o.settings !== 'object') return { error: 'Questo file non è un progetto di LaserKit' };
    if (!(o.format <= FORMAT) || !Modelli.list.some(m => m.id === o.model)) return { error: 'Il progetto viene da una versione più recente di LaserKit' };
    const pos = o.mesh && decode(o.mesh); if (o.mesh && !pos) return { error: 'Il progetto è rovinato: il modello 3D non si legge' };
    return { settings: settings(o.model, o.settings), images: (Array.isArray(o.images) ? o.images : []).filter(Libreria.valid), mesh: pos ? { name: String(o.mesh.name || '').slice(0, 200), pos } : null };
  }
  return { EXT, text, read };
})();
