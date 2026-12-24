// Testi in italiano e in inglese, numeri nel formato della lingua. Le frasi italiane fanno da chiave in lingue.js.
const Lingua = (() => {
  const { ui } = App;
  if (ui.lang !== 'it' && ui.lang !== 'en') ui.lang = /^it/i.test(navigator.language) ? 'it' : 'en';

  // Una parola con due significati si distingue con una nota dopo la barra, che non si mostra: 'Annulla|finestra'
  function t(key, ...values) {
    let s = key;
    if (ui.lang === 'en') { if (key in EN) s = EN[key]; else console.warn('Traduzione mancante: ' + key); }
    return s.split('|')[0].replace(/\{(\d)\}/g, (_, i) => values[i]).replace(/ mm/g, '\u00a0mm');
  }
  const locale = () => ui.lang === 'en' ? 'en-GB' : 'it-IT';
  const nf = (v, d = 1) => v.toLocaleString(locale(), { minimumFractionDigits: d, maximumFractionDigits: d });   // decimali fissi
  const nx = v => v.toLocaleString(locale(), { maximumFractionDigits: 2 });                                     // solo quelli che servono
  const whole = v => v.toLocaleString(locale());
  const partName = q => t(q.name, ...q.args.map(a => a && a.t ? t(a.t) : a));

  /* ---- Testi scritti nella pagina ---- */
  // Zone riempite dai moduli, che traducono da sé
  const LIVE = '#form,#res,#chk,#cut,#lay,#buy,#pcs,#doc,#tag,#sv,#comp,#imp,#player,.menu,footer';
  const fixed = [];                              // { frase, scrivi }: raccolti una volta sola, quando sono ancora in italiano
  function collect() {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode, key = n.data.trim();
      if (!/\p{L}{3}/u.test(key) || key === 'LaserKit' || n.parentNode.closest('script,style,option,div[lang],details,' + LIVE)) continue;
      const [before, after] = n.data.split(key); fixed.push({ key, write: s => { n.data = before + s + after; } });
    }
    each('[title],[aria-label]', e => !e.closest('.menu') && ['title', 'aria-label'].forEach(a => { if (e.hasAttribute(a)) fixed.push({ key: e.getAttribute(a), write: s => e.setAttribute(a, s) }); }));
  }
  function apply() {
    document.documentElement.lang = ui.lang; $('lang').value = ui.lang;
    if (!fixed.length) collect();
    for (const f of fixed) f.write(t(f.key));
    each('#dlg > div[lang]', d => { d.hidden = d.lang !== ui.lang; });
  }
  return { t, nf, nx, whole, partName, apply };
})();
const { t, nf, nx, partName } = Lingua;

// testo dell'utente dentro l'HTML
const escapeHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const icon = (path, box = '0 0 30 30', width = 1.4) => `<svg viewBox="${box}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${path}</svg>`;
