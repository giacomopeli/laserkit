// Scelta di una figura della libreria dentro il pannello: categoria, ricerca, miniature, immagini dell'utente.
const Figure = (() => {
  let category = 'animal', search = '';
  const html = f => `<div class="lib"><div class="two"><select id="libCat" aria-label="${t('Categoria')}">${Libreria.CATS.map(([v, n]) => `<option value="${v}">${t(n)}</option>`).join('')}</select>` +
    `<input type="text" id="libSeek" placeholder="${t('Cerca')}" aria-label="${t('Cerca nella libreria')}" autocomplete="off" spellcheck="false"></div><div class="grid"></div>` +
    `<div class="two"><button class="btn" data-act="image">${t('Aggiungi un\'immagine')}</button><button class="btn" data-fig="">${t('Nessuna figura')}</button></div></div>`;
  const thumb = s => { const name = escapeHtml(Composizione.label(s.id)); return `<button data-fig="${escapeHtml(s.id)}" title="${name}" aria-label="${name}">${Composizione.picture(s.id)}</button>`; };

  function found() {
    const q = search.trim().toLowerCase(); if (!q) return Libreria.list(category);
    return [...Libreria.list(), ...Libreria.list('mine')].filter(s => Composizione.label(s.id).toLowerCase().includes(q));
  }
  function fill() {
    const grid = document.querySelector('.lib .grid'); if (!grid) return;
    $('libCat').value = category; if ($('libSeek').value !== search) $('libSeek').value = search;
    grid.innerHTML = found().map(thumb).join('') || `<p class="hint">${t(search ? 'Nessuna sagoma con questo nome' : 'Qui compaiono le immagini che aggiungi.')}</p>`;
    mark();
  }
  const mark = () => { const f = App.figureField(); if (f) each('[data-fig]', b => b.setAttribute('aria-pressed', b.dataset.fig === App.p[f.k])); };

  function addImage() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = () => i.files[0] && Immagine.open(i.files[0]); i.click();
  }
  // Immagine appena salvata in libreria: vero se il modello aperto la usa come figura
  function take(id) {
    const f = App.figureField(); if (!f) return false;
    App.p[f.k] = id; category = 'mine'; search = ''; fill(); Ricalcolo.apply(); return true;
  }
  function init() {
    $('form').addEventListener('input', e => { if (e.target.id === 'libSeek') { search = e.target.value; fill(); } });
    $('form').addEventListener('change', e => { if (e.target.id === 'libCat') { category = e.target.value; search = ''; fill(); } });
  }
  return { init, html, fill, mark, addImage, take };
})();
