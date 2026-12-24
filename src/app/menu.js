// Menu File e finestra Nuovo.
const Menu = (() => {
  const FORMATS = [['svg', 'SVG', 'Fogli di taglio'], ['dxf', 'DXF', 'Fogli di taglio'], ['stl', 'STL', 'Modello montato'], ['scad', 'OpenSCAD', 'Modello montato'], ['step', 'STEP', 'Modello montato']];
  const COMMANDS = [['new', 'Nuovo…', ''], ['open', 'Apri…', 'Ctrl+O'], ['save', 'Salva', 'Ctrl+S'], ['saveAs', 'Salva con nome…', 'Ctrl+Maiusc+S'], ['autosave', 'Salvataggio automatico', ''], ['export', 'Esporta', '']];
  const ACT = { new: choose, open: () => Progetti.open(), save: () => Progetti.save(), saveAs: () => Progetti.saveAs(), autosave: () => Progetti.setAutosave(!App.ui.autosave) };
  const button = $('fileMenu'), list = $('fileList');

  /* ---- Menu ---- */
  function draw() {
    const formats = FORMATS.map(([v, name, what]) => `<button role="menuitem" data-format="${v}"><span>${name}</span><kbd>${t(what)}</kbd></button>`).join('');
    list.innerHTML = COMMANDS.map(([v, name, keys]) => v === 'autosave' ? autosave(name) : v === 'export'
      ? `<div class="line"></div><button role="menuitem" data-do="export" aria-haspopup="true" aria-expanded="false"><span>${t(name)}</span><kbd>▸</kbd></button><div class="formats" role="group" aria-label="${t(name)}" hidden>${formats}</div>`
      : `<button role="menuitem" data-do="${v}"><span>${t(name)}</span><kbd>${keys && t(keys)}</kbd></button>`).join('');
  }
  // interruttore; dove il browser non può riscrivere un file resta spento e lo dice
  function autosave(name) {
    const able = Archivio.canRewrite(), on = able && App.ui.autosave;
    return `<button role="menuitemcheckbox" data-do="autosave" aria-checked="${on}"${able ? '' : ' disabled'}><span>${t(name)}</span><kbd>${able ? on ? '✓' : '' : t('solo Chrome ed Edge')}</kbd></button>`;
  }
  function toggle(open) { list.hidden = !open; button.setAttribute('aria-expanded', open); if (open) { draw(); list.querySelector('button').focus(); } }
  function formats(open) {
    const group = list.querySelector('.formats'), b = list.querySelector('[data-do=export]'); group.hidden = !open; b.setAttribute('aria-expanded', open);
    if (open) group.querySelector('button').focus();
  }
  function run(b) {
    if (b.dataset.do === 'export') return formats(list.querySelector('.formats').hidden);
    toggle(false); button.focus(); if (b.dataset.format) Esporta.as(b.dataset.format); else ACT[b.dataset.do]();
  }
  function keys(e) {
    const visible = [...list.querySelectorAll('button')].filter(b => !b.disabled && !b.closest('[hidden]')), i = visible.indexOf(document.activeElement), last = visible.length - 1;
    const go = { ArrowDown: i < last ? i + 1 : 0, ArrowUp: i > 0 ? i - 1 : last, Home: 0, End: last }[e.key];
    if (go !== undefined) visible[go].focus();
    else if (e.key === 'ArrowRight' && document.activeElement.dataset.do === 'export') formats(true);
    else if (e.key === 'ArrowLeft' && document.activeElement.dataset.format) { formats(false); list.querySelector('[data-do=export]').focus(); }
    else if (e.key === 'Escape') { toggle(false); button.focus(); } else return;
    e.preventDefault(); e.stopPropagation();
  }

  /* ---- Nuovo ---- */
  // tutti i modelli, pagina per pagina, e i tipi di puzzle
  function choose() {
    const card = (attr, drawing, name) => `<button type="button" ${attr}>${icon(drawing)}${t(name)}</button>`;
    const pages = Pagine.LIST.map(([page, name]) => {
      const cards = page === 'puzzle' ? Puzzle.TYPES.map(([type, label, drawing]) => card(`data-puzzle="${type}"`, drawing, label)) : App.modelsOf(page).map(m => card(`data-new="${m.id}"`, m.icon || SOLID, m.label || m.name));
      return `<h3>${t(name)}</h3><div class="types">${cards.join('')}</div>`;
    }).join('');
    $('create').innerHTML = `<h2>${t('Che cosa vuoi creare?')}</h2><div class="kinds">${pages}</div><form method="dialog"><button class="btn">${t('Annulla|finestra')}</button></form>`; $('create').showModal();
  }
  const SOLID = '<path d="M15 4l11 4.500L15 13 4 8.500zM4 14.500l11 4.500 11-4.500M4 20.500l11 4.500 11-4.500"/>';

  function init() {
    button.onclick = e => { e.stopPropagation(); toggle(list.hidden); };
    list.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (b) run(b); }); list.addEventListener('keydown', keys);
    document.addEventListener('click', () => { if (!list.hidden) toggle(false); });
    $('create').addEventListener('click', e => { const b = e.target.closest('[data-new],[data-puzzle]'); if (b) { $('create').close(); Progetti.create(b.dataset.new, b.dataset.puzzle); } });
  }
  return { init, choose };
})();
