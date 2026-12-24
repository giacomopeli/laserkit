// Sezioni dei pannelli che si chiudono e si riaprono con la freccia. Lo stato è uno solo per tutto il programma e segue il titolo:
// chiusa "Macchina" in una pagina, resta chiusa nelle altre.
const Tendine = (() => {
  const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>';
  let closed = new Set(), save = () => {};
  const init = (names, onChange) => { closed = new Set(Array.isArray(names) ? names : []); save = () => onChange([...closed]); };

  // Titolo di una sezione; con un interruttore la freccia sta accanto, altrimenti fa da pulsante tutto il titolo
  const heading = (title, hint, switchId) => switchId
    ? `<label for="${switchId}">${title}</label><input type="checkbox" class="sw" id="${switchId}"><button type="button" class="fold" title="${hint}" aria-label="${hint}">${ARROW}</button>`
    : `<button type="button" class="fold full"><span>${title}</span>${ARROW}</button>`;
  // Sezioni scritte nella pagina: il titolo diventa un pulsante. Va fatto quando sono ancora in italiano
  function adopt(root) {
    for (const s of root.querySelectorAll('.sec')) { const h = s.querySelector('h2'); s.dataset.s = h.textContent; h.innerHTML = heading(h.textContent); }
  }
  function mark() {
    for (const s of document.querySelectorAll('.sec[data-s]')) { const off = closed.has(s.dataset.s); s.classList.toggle('closed', off); s.querySelector('.fold').setAttribute('aria-expanded', !off); }
  }
  function toggle(name) { if (!closed.delete(name)) closed.add(name); mark(); save(); }
  // accendere l'interruttore di una sezione chiusa la apre
  function reveal(name) { if (closed.delete(name)) { mark(); save(); } }
  document.addEventListener('click', e => { const b = e.target.closest('.fold'); if (b) toggle(b.closest('.sec').dataset.s); });
  return { init, heading, adopt, mark, reveal };
})();
