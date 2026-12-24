// Colonna di destra: risultato, controlli, livelli esportati, elenco dei pezzi.
const Controlli = (() => {
  const ICONS = {
    ok: '<path d="M3 8.500l3.300 3.300L13 5"/>', warn: '<path d="M8 2l6.500 11.500h-13zM8 6.500v3.500M8 11.900v.01"/>',
    err: '<path d="M4 4l8 8M12 4l-8 8"/>', note: '<circle cx="8" cy="8" r="6"/><path d="M8 7.500v3.500M8 5v.01"/>'
  };
  const numbers = l => l.slice(0, 4).map(q => q.num).join(', ') + (l.length > 4 ? '…' : '');
  const shown = v => typeof v === 'number' ? nx(v) : v, mm = (v, d = 0) => nf(v, d) + ' mm', size = (w, h) => `${nx(w)} × ${nx(h)} mm`;
  const jointsOf = (M, type) => M.joints.filter(j => j.type === type);

  /* ---- Risultato ---- */
  function overall(M) { return [0, 1, 2].map(i => Math.max(...M.parts.map(q => q.box3[i][1])) - Math.min(...M.parts.map(q => q.box3[i][0]))); }
  function measures(M) {
    const [x, y, z] = overall(M);
    if (M.panel) return [['Da incollare a parte', M.panel.loose], ['Larghezza', mm(x)], ['Altezza', mm(z)], ['Spessore totale', mm(y, 1)]];
    const facing = M.box || M.lamp;              // visto di fronte: larghezza e profondità, non lunghezza e larghezza
    return [[facing ? 'Larghezza' : 'Lunghezza', mm(x)], [facing ? 'Profondità' : 'Larghezza', mm(z)], [M.ruler ? 'Spessore' : 'Altezza', mm(y, M.ruler ? 1 : 0)]];
  }
  // voci proprie del modello: [nome, valore o misure, unità]. Le serie di scomparti sono elenchi, le altre misure prodotti
  const isList = name => name === 'Colonne' || name === 'File' || /Larghezza|Altezza interna/.test(name);
  function extra([name, v, unit]) {
    if (Array.isArray(v)) return [name, v.map(n => nx(Math.round(n * 10) / 10)).join(isList(name) ? ', ' : ' × ') + ' mm'];
    return [name, unit ? `${nx(v)} ${t(unit)}` : v];
  }
  function cutting(S) {
    if (!S) return [['Fogli', '…']];
    return [['Fogli', S.docs.length], ['Area usata', nf(S.use * 100, 0) + '%'], ['Taglio', nf(S.cut / 1000, 2) + ' m'], ...(S.eng ? [['Incisione', nf(S.eng / 1000, 2) + ' m']] : [])];
  }
  function results(M, S) {
    const { p } = M, many = Fogli.many(M), A = Fogli.area(p), layers = new Set(M.parts.filter(q => q.group === 'layer').map(q => q.k)).size;
    const rows = [...(M.stack ? [['Strati', layers]] : []), ['Pezzi', M.parts.length + (many > 1 ? ' × ' + many : '')], ...measures(M), ...(M.extra || []).map(extra),
      ['Area di lavoro', size(p.bedW, p.bedH)], ['Foglio', size(A.W, A.H)], ...cutting(S)];
    $('res').innerHTML = rows.map(([name, v]) => `<dt>${t(name)}</dt><dd>${v}</dd>`).join('');
  }

  /* ---- Controlli ----
     Ogni gruppo aggiunge righe con add(esito, titolo, spiegazione, pezzo da mostrare con un clic). */
  const broken = M => [...M.qa.bodies, ...M.qa.orphan, ...M.qa.missing];
  function wholeParts(M, add) {
    const bad = broken(M);
    if (bad.length) add('err', t('Pezzi spezzati o isolati'), t('Pezzi {0}: cambia le misure', numbers(bad)), bad[0]);
    else add('ok', t('Ogni pezzo è intero'), M.parts.length === 1 ? t(M.ruler ? 'Un solo contorno, da tagliare per ultimo' : 'Un pezzo solo, senza parti staccate') : t('{0} pezzi, tutti collegati', M.parts.length));
  }
  function thinParts(M, add) {
    const { thin } = M.qa, least = nx(M.p.wall);
    if (thin.length) add('warn', t('Punti sottili'), t('Meno di {0} mm nei pezzi {1}', least, numbers(thin)), thin[0]);
    else add('ok', t('Materiale sufficiente'), t('Nessun ponte sotto {0} mm', least));
  }
  function ruler(M, add) {
    const { p } = M, { edge, step } = M.ruler; wholeParts(M, add); thinParts(M, add);
    if (edge && p.kerfOn) add('ok', t('Zero sul bordo finito'), t('Il raggio passa {0} mm più in fuori: il bordo tagliato cade sullo zero', nf(p.kerf / 2, 3)));
    else if (edge) add('warn', t('Zero spostato dal taglio'), t('Senza compensazione il raggio consuma il bordo e le misure risultano sbagliate di mezzo kerf'));
    if (!step) return;
    if (step < Math.max(.5, p.kerf * 2.5) - 1e-9) add('warn', t('Tacche molto fitte'), t('Una ogni {0} mm: il segno del raggio può unirle, prova su uno scarto', nx(step)));
    else add('ok', t('Tacche ben distinte'), t('Una ogni {0} mm, incise e non tagliate', nx(step)));
  }
  function stack(M, add) {
    const { p } = M, bad = broken(M), many = M.parts.length > 1;
    if (bad.length) add('err', t('Pezzi senza appoggio'), t(M.panel && M.panel.alone ? 'Pezzi {0}: nello strato sotto non c\'è legno. Rimetti la spunta "anche su strati sottostanti" o avvicinali ad altro' : 'Pezzi {0}: non toccano gli altri strati', numbers(bad)), bad[0]);
    else if (many) add('ok', t('Ogni strato ha il suo appoggio'), t('{0} pezzi, tutti collegati', M.parts.length));
    else add('ok', t('Ogni pezzo è intero'), t('Un pezzo solo, senza parti staccate'));
    const glue = jointsOf(M, 'glue'); if (!glue.length) return;
    const least = glue.reduce((a, b) => b.area < a.area ? b : a);
    if (least.area < Math.max(12, p.wall * p.wall * 3)) add('warn', t('Appoggio di colla ridotto'), t('Pochi mm² fra {0} e {1}', least.a.num, least.b.num), least.b);
    else add('ok', t('Superficie di colla sufficiente'), t('Minimo {0} mm² fra due strati', nf(least.area, 0)));
  }
  const flexible = (M, add) => { if (M.parts.some(q => q.bend)) add('note', t('Pareti flessibili'), t('Piega e incastri curvi non sono verificati: prova su uno scarto')); };
  function assembled(M, add) {
    const { qa } = M, clash = qa.clashes[0], stop = qa.blocked[0]; wholeParts(M, add);
    if (M.parts.length === 1) return;            // niente incastri né montaggio da verificare
    if (qa.joints.length) add('err', t('Incastri da rivedere'), t('{0} fessure troppo corte o senza appoggio', qa.joints.length), qa.joints[0].b);
    else add('ok', t('Gli incastri combaciano'), jointsText(M));
    if (clash) add('err', t('Pezzi che si compenetrano'), t('{0} con {1}: cambia posa o misure', clash.a.num, clash.b.num), clash.b);
    else add('ok', t('Nessuna compenetrazione'), t('I pezzi si toccano solo negli incastri'));
    if (stop) add('err', t('Montaggio impossibile'), t('Il pezzo {0} urta il {1} mentre entra', stop.part.num, stop.by.num), stop.part);
    else add('ok', t('Il montaggio è possibile'), t(assemblyText(M)));
    flexible(M, add);
    if (M.box && M.p.joint === 'flat') add('note', t('Unione liscia'), t('Serve la colla: le lastre sono solo accostate'));
  }
  function jointsText(M) {
    if (M.box) return t('{0} spigoli a incastro, {1} incollati', jointsOf(M, 'finger').length, jointsOf(M, 'glue').filter(j => j.kind === 'glue').length);
    if (M.lamp && M.lamp.hand) return t('{0} punti da legare con fascette o spago', M.lamp.ties);
    const laps = jointsOf(M, 'lap').filter(j => !j.missing).length; return t('{0} a mezza altezza, {1} a linguetta', laps, M.joints.length - laps);
  }
  function assemblyText(M) {
    if (!M.steps.some(s => s.items.some(i => i.free))) return 'Ogni pezzo entra in linea retta';
    return M.lamp ? 'Le facce si legano una alla volta, dal basso' : 'Le pareti si stringono insieme attorno al fondo';
  }
  function details(M, add) {
    const { lost, area } = M.panel, thin = nx(M.p.thin);
    if (lost.length) add('warn', t('Dettagli troppo sottili'), t('Tolti {0} mm² più stretti di {1} mm: ingrandisci gli elementi segnati in rosso', nf(area, 0), thin));
    else add('ok', t('Dettagli abbastanza spessi'), t('Niente di rilevante sotto {0} mm', thin));
  }
  function standing(M, add) {
    const { balance, need } = M.qa; thinParts(M, add); if (M.parts.length === 1 && !M.base) return;
    if (M.lamp && M.lamp.hang) add('note', t('Da appendere'), t('Usa un kit da sospensione certificato, con serracavo adatto al peso'));
    else if (M.hang) add('note', t('Da fissare al muro'), t('Usa viti e tasselli adatti al peso e alla parete'));
    else if (balance.margin >= need) add('ok', M.base ? t('In equilibrio sulla base') : t('Sta in piedi da solo'), t('Baricentro {0} mm dentro l\'appoggio', nf(balance.margin, 0)));
    else add('err', t('Si rovescia'), t(M.lamp ? 'Allarga la parte bassa oppure riduci l\'altezza' : 'Attiva la base d\'appoggio o cambia posa'));
    if (M.autoBase) add('note', t('Base aggiunta'), t('Senza, il modello si rovescerebbe'));
  }
  function sheets(M, S, add) {
    const { p } = M, A = S.area, small = S.out.filter(q => !S.big.includes(q));
    if (S.big.length) add('err', t('Pezzi più grandi della macchina'), t('Non entrano nell\'area di lavoro di {0} × {1} mm: {2}', nx(p.bedW), nx(p.bedH), numbers(S.big)), S.big[0]);
    if (S.out.length && M.ruler && p.split === false) add('note', t('Si può dividere in pezzi'), t('Attiva "Righello lungo" e scrivi quanto è lungo il pezzo più grande che la macchina taglia'));
    if (small.length) add('err', t('Pezzi più grandi del foglio'), t('Non entrano: {0}. Serve un foglio più grande, oppure disattiva la misura del foglio', numbers(small)), small[0]);
    if (!S.out.length) add('ok', t('Tutto entra nei fogli'), (S.docs.length === 1 ? t('Basta un foglio') : t('Servono {0} fogli', S.docs.length)) + ' ' + t('da {0} × {1} mm', nx(A.W), nx(A.H)));
    if (A.cut) add('warn', t('Foglio più grande della macchina'), t('Si taglia solo una parte di {0} × {1} mm', nx(A.W), nx(A.H)));
    else if (A.turn) add('note', t('Foglio da girare'), t('Mettilo sul piano con il lato di {0} mm da sinistra a destra', nx(A.W)));
  }
  function bridges(S, add) {
    const n = S.docs.reduce((s, d) => s + d.bridges.length, 0);
    if (n) add('note', t('{0} ponticelli da rompere', n), t('Tagliali con un cutter e carteggia il punto prima di montare'));
    else add('warn', t('Nessun ponticello'), t('Nessun pezzo è più piccolo della misura scelta'));
  }
  function bolts(M, add) {
    const { p, bolt: b } = M, name = b.name.replace('.', App.ui.lang === 'en' ? '.' : ','), short = b.L < b.need;
    if (b.minT) add('err', t('Lastra troppo sottile per la vite'), t('Con la vite {0} serve uno spessore di almeno {1} mm: le dita restano senza viti', b.name, nx(b.minT)));
    else if (short) add('err', t('Vite troppo corta'), t('{0} mm di lastra, {1} mm davanti al dado e {2} mm di dado: serve una vite lunga almeno {3} mm', nx(p.T), nx(b.back), nx(b.h), nx(b.need)));
    else if (b.back < b.backMin) add('warn', t('Poco materiale davanti al dado'), t('{0} mm: stringendo, il dado può strappare la lastra. Ne servono almeno {1}', nx(b.back), nx(b.backMin)));
    else if (b.n) add('ok', t('Viti e dadi'), t('{0} viti {1} × {2} mm, {3} mm di lastra davanti a ogni dado', b.n, name, nx(b.L), nx(b.back)));
    if (b.skip && !b.minT && !short) add('warn', t('{0} spigoli senza vite', b.skip), t('Troppo corti, o la vite è troppo lunga per la lastra che la riceve: incollali'));
  }
  function labels(M, add) {
    const lost = M.unnumbered;
    if (lost.length) add(M.info.plainNumbers ? 'note' : 'warn', t('{0} pezzi senza numero', lost.length), t('Troppo stretti per cifre leggibili: {0}', numbers(lost)), lost[0]);
    else if (M.small) add('note', t('Tutti i pezzi sono numerati'), t('{0} numeri rimpiccioliti per starci', M.small));
    else add('ok', t('Tutti i pezzi sono numerati'), t('Da 1 a {0}, lontano dai tagli', M.parts.length));
  }
  function checks(M, S) {
    const rows = [], { p } = M;
    const add = (state, title, detail, part) => rows.push(`<li class="${state}"${part ? ` data-p="${part.num}"` : ''}>${icon(ICONS[state], '0 0 16 16', 1.8)}<div><b>${title}</b><span>${detail}</span></div></li>`);
    (M.ruler ? ruler : M.stack ? stack : assembled)(M, add);
    if (M.panel) details(M, add); else if (!M.ruler) standing(M, add);
    if (S) sheets(M, S, add);
    if (S && p.bridges) bridges(S, add);
    if (M.bolt) bolts(M, add);
    if (p.numbers && !M.ruler && M.parts.some(q => !q.noNum)) labels(M, add);
    if (!p.kerfOn && !M.stack && !M.ruler) add('note', t('Kerf non compensato'), t('Gli incastri saranno più laschi'));
    for (const [state, title, detail, ...values] of M.alerts || []) add(state, t(title), t(detail, ...values.map(shown)));   // avvisi propri del modello
    for (const [text, ...values] of M.notes) add('note', t('Misura adattata'), t(text, ...values.map(shown)));
    $('chk').innerHTML = rows.join('');
  }

  /* ---- Livelli e pezzi ---- */
  const LAYERS = [['ENG', 'Incisione'], ['NUM', 'Numeri'], ['INT', 'Taglio interno'], ['EXT', 'Taglio esterno']];
  function countOf(layer, M, S) {
    if (layer !== 'NUM') return S.docs.reduce((n, d) => n + d.items.filter(i => i.layer === layer).length, 0);
    return M.p.numbers ? (M.parts.length - M.unnumbered.length - M.parts.filter(q => q.noNum).length) * Fogli.many(M) : 0;
  }
  function layers(M, S) {
    $('lay').innerHTML = LAYERS.map(([k, name]) => {
      const n = S ? countOf(k, M, S) : 1; if (!n) return '';
      return `<label><input type="checkbox" data-l="${k}" ${Foglio.show[k] ? 'checked' : ''}><i style="background:${Fogli.LAYERS[k].color}"></i>${t(name)}<em>${S ? n : ''}</em></label>`;
    }).join('');
  }
  function shopping(M, S) { $('buy').innerHTML = Spesa.list(M, S).map(r => `<li${r.extra ? ' class="extra"' : ''}>${escapeHtml(Spesa.line(r, t, nx))}</li>`).join(''); }
  const shoppingText = () => Spesa.list(App.model, App.sheets).map(r => '- ' + Spesa.line(r, t, nx)).join('\n');
  function partList(M) { $('pcs').innerHTML = M.parts.map(q => `<button data-p="${q.num}" aria-pressed="${q === Vista.selected}"><em>${q.num}</em>${partName(q)}</button>`).join(''); }

  function draw() {
    const { model: M, sheets: S } = App; if (!M) return;
    results(M, S); checks(M, S); layers(M, S); shopping(M, S); partList(M);
    const section = M.section && M.info.section; $('secCut').hidden = !section; $('cut').innerHTML = section ? section(M.section, t) : '';
  }
  function clear() { for (const id of ['res', 'chk', 'cut', 'lay', 'buy', 'pcs']) $(id).textContent = ''; }
  const failed = () => !!document.querySelector('#chk .err');

  function init() {
    for (const name of ['model', 'sheets', 'language']) App.on(name, draw); App.on('empty', clear);
    $('lay').addEventListener('change', e => { Foglio.show[e.target.dataset.l] = e.target.checked; Foglio.draw(); });
    $('buyCopy').onclick = async () => { if (!App.model) return; try { await navigator.clipboard.writeText(shoppingText()); App.say(t('Lista copiata')); } catch { App.say(t('Il browser non permette di copiare: seleziona il testo a mano'), true); } };
    for (const id of ['chk', 'pcs']) $(id).addEventListener('click', e => {
      const b = e.target.closest('[data-p]'), q = b && App.model.parts[b.dataset.p - 1]; if (q) Viste.select(q === Vista.selected ? null : q);
    });
  }
  return { init, failed };
})();
