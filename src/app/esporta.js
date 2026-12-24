// File esportati: fogli SVG e DXF, modello montato in 3D, immagine della vista.
const Esporta = (() => {
  const { give } = Archivio;
  const ENGLISH = { ENG: 'ENGRAVING', NUM: 'NUMBERS', INT: 'INNER_CUT', EXT: 'OUTER_CUT' };   // nomi dei livelli
  // nome dei file senza estensione: modello e misura
  function fileName() {
    const M = App.model, info = App.info(); if (!M) return 'laserkit_' + info.file;
    return `laserkit_${(info.fileName && info.fileName()) || info.file}_${M.size || M.p.length || M.p.height}mm`;
  }
  const refuse = text => App.say(t(text), true);
  // esegue f a calcolo finito, se c'è un modello
  function whenReady(f) { if (App.isEmpty()) refuse('Carica prima un modello 3D'); else Ricalcolo.ready(f); }

  /* ---- Fogli ---- */
  function sheets(ext) {
    if (App.ui.puzzle) return Puzzle.download(ext);
    whenReady(() => {
      const { model: M, sheets: S } = App, { show } = Foglio;
      if (S.big.length) return refuse('Alcuni pezzi sono più grandi dell\'area di lavoro della macchina');
      if (S.out.length) return refuse('Alcuni pezzi non entrano nel foglio: ingrandiscilo prima di esportare');
      if (!S.docs.some(d => d.items.some(i => show[i.layer]))) return refuse('Attiva almeno un livello da esportare');
      const files = drawings(M, S, ext), many = files.length > 1, name = many ? `${fileName()}_${ext}.zip` : files[0].name;
      give(new Blob(many ? Fogli.zip(files) : [files[0].text], { type: many ? 'application/zip' : ext === 'svg' ? 'image/svg+xml' : 'application/dxf' }), name);
      const doubt = Controlli.failed(); App.say(t(doubt ? 'Esportato {0}, ma ci sono controlli non superati' : 'Esportato {0}', name), doubt);
    });
  }
  function drawings(M, S, ext) {
    const english = App.ui.lang === 'en', names = english ? ENGLISH : undefined, n = S.docs.length, base = fileName();
    const note = i => `LaserKit, ${i + 1}/${n}, ${JSON.stringify(M.p).replace(/"/g, '')}`, part = i => n > 1 ? `_${english ? 'sheet' : 'foglio'}${i + 1}` : '';
    return S.docs.map((d, i) => ({ name: `${base}${part(i)}.${ext}`, text: ext === 'svg' ? Fogli.toSVG(d, Foglio.show, note(i), names) : Fogli.toDXF(d, Foglio.show, names) }));
  }

  /* ---- Modello montato ---- */
  const SOLID = {
    stl: { type: 'model/stl', write: (M, name) => Solidi.stl(M, name) },
    scad: { type: 'text/plain', write: (M, name, title) => Solidi.scad(M, name, title) },
    step: { type: 'model/step', write: (M, name, title) => Solidi.step(M, name, title) }
  };
  const isSolid = format => format in SOLID;
  function solid(kind) {
    const file = (M, base) => {
      const { type, write } = SOLID[kind], name = `${base}.${kind}`;
      give(new Blob([write(M, q => `${q.num}. ${t(q.name, ...q.args.map(a => a && a.t ? t(a.t) : a))}`, `LaserKit ${t(M.info.name)}`)], { type }), name); return t('Esportato {0}', name);
    };
    if (App.ui.puzzle) return Puzzle.say(file(Puzzle.solid(), 'laserkit_' + Puzzle.fileName().replace(/\.\w+$/, '')));
    whenReady(() => App.say(file(App.model, fileName())));
  }
  // esporta in uno dei formati del menu
  const as = format => isSolid(format) ? solid(format) : sheets(format);

  function init() {
    $('shot').onclick = () => Vista.picture(b => b && give(b, `laserkit_${App.info().file}.png`));
  }
  return { init, as, give, fileName };
})();
