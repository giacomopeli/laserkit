// Dalle impostazioni al risultato: decide quando ricalcolare, chiede a Calcolo e avvisa gli altri moduli.
const Ricalcolo = (() => {
  const DELAY = 60;                              // ms di quiete prima di ricalcolare, mentre si muove un cursore
  let timer = 0, slow = 0, pending = false;      // pending: ricalcolo automatico spento e modifiche in attesa
  let good = false, waiting = [];                // l'ultimo calcolo è riuscito; chi aspetta la fine
  const mark = (name, on) => document.body.classList.toggle(name, on);

  // note: messaggio da mostrare a calcolo finito al posto del tempo impiegato
  function now(note) {
    clearTimeout(timer); clearTimeout(slow); timer = 0; pending = false; mark('pending', false); mark('busy', true);
    slow = setTimeout(() => App.say(t('Calcolo in corso…')), 300);
    Calcolo.run({ ...App.p }, {
      model(M, ms) {
        clearTimeout(slow); App.model = M; App.sheets = null; App.emit('model', M); App.reframe = false;
        App.say(...(note || [t('Calcolato in {0} ms', Math.round(ms))]));
      },
      sheets(S) { App.sheets = S; App.emit('sheets', S); finish(true); },
      empty() { clearTimeout(slow); App.model = App.sheets = null; App.emit('empty'); App.say(...emptyNote(note)); finish(false); },
      fail(error) { clearTimeout(slow); console.error(error); App.say(t('Errore di calcolo: prova a cambiare i parametri'), true); finish(false); }
    });
  }
  // nessun modello: manca il file da caricare, oppure le impostazioni non lasciano nulla
  const emptyNote = note => App.isEmpty() ? note || [''] : [t('Nessuno strato utilizzabile: aumenta l\'altezza o cambia orientamento'), true];
  function finish(ok) { good = ok; mark('busy', false); const l = waiting; waiting = []; l.forEach(f => f(ok)); }

  // Dopo una modifica dell'utente. typing: casella in cui sta scrivendo
  function changed(typing) {
    Pannello.sync(typing); App.save();
    if (!App.ui.auto) { pending = true; mark('pending', true); App.say(t('Modifiche in sospeso: premi Ricalcola')); return; }
    clearTimeout(timer); timer = setTimeout(now, DELAY);
  }
  // Impostazioni cambiate dal programma e non da un cursore: si aggiorna tutto subito
  function apply(note) { Pannello.sync(); App.save(); now(note); }
  // Esegue f quando modello e fogli corrispondono alle impostazioni sullo schermo; subito, se è già così
  function ready(f) {
    if (pending || timer) now();
    if (Calcolo.busy) waiting.push(ok => ok && f()); else if (good) f();
  }
  function setAuto(on) { App.ui.auto = on; App.save(); if (on ? pending : timer) now(); }
  return { now, apply, changed, ready, setAuto, get pending() { return pending; } };
})();
