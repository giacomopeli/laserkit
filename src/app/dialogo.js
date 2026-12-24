// Finestre brevi: una domanda con le sue risposte, o un nome da scrivere. Restituiscono una promessa; chiudere vale null.
const Dialogo = (() => {
  function open(html, answer) {
    const d = $('ask'); d.innerHTML = html;
    return new Promise(done => {
      let result = null;
      d.onclick = e => { const b = e.target.closest('[data-answer]'); if (b) { result = answer(b.dataset.answer); d.close(); } };
      d.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); d.querySelector('.pri').click(); } };
      d.onclose = () => { d.innerHTML = ''; done(result); };
      d.showModal(); (d.querySelector('input') || d.querySelector('.pri')).focus();
    });
  }
  const buttons = list => `<div class="ft">${list.map(([v, name, main]) => `<button type="button" class="btn${main ? ' pri' : ''}" data-answer="${v}">${name}</button>`).join('')}</div>`;
  // answers: [[valore, testo, principale]]
  const ask = (title, text, answers) => open(`<h2>${title}</h2><p>${text}</p>${buttons(answers)}`, v => v || null);
  function name(title, value) {
    const html = `<h2>${title}</h2><label class="nm">${t('Nome del file')}<input type="text" id="askName" maxlength="120" autocomplete="off" spellcheck="false" value="${escapeHtml(value)}"></label>`;
    return open(html + buttons([['', t('Annulla|finestra')], ['ok', t('Salva'), true]]), v => v ? $('askName').value.trim() || value : null);
  }
  return { ask, name };
})();
