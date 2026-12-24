// Pannello dei parametri: si costruisce dai campi dichiarati dal modello, più quelli comuni.
// Campi: { k: parametro, l: etichetta, hint } e il tipo: a, b (numero), sw, seg, opts, text, menu/preset, act, lib, fonts.
// when(p) decide se si vede, en: parametro che lo abilita, u: unità, s: passo, sb: fine del cursore, min: minimo variabile.
const Pannello = (() => {
  /* ---- Sezioni comuni ---- */
  const MACHINE = [
    { t: 'Macchina', f: [
      { k: 'bedW', l: 'Larghezza dell\'area di lavoro', u: 'mm', a: 50, b: 3000, sb: 1500 },
      { k: 'bedH', l: 'Profondità dell\'area di lavoro', u: 'mm', a: 50, b: 3000, sb: 1500, hint: 'La parte del piano che il raggio raggiunge davvero, per esempio 300 × 300 o 400 × 400 mm.' }] },
    { t: 'Foglio di taglio', sw: 'sheetOn', f: [
      { k: 'sheetW', l: 'Larghezza', u: 'mm', a: 50, b: 3000, sb: 1500, en: 'sheetOn' },
      { k: 'sheetH', l: 'Altezza', u: 'mm', a: 50, b: 3000, sb: 1500, en: 'sheetOn' },
      { k: '_sheet' },
      { k: 'spacing', l: 'Distanza fra i pezzi', u: 'mm', a: 1, b: 20, s: .5 },
      { k: 'copies', l: 'Copie da tagliare', a: 1, b: 20 }] },
    { t: 'Ponticelli', sw: 'bridges', f: [
      { k: 'bridgeW', l: 'Legno che resta', u: 'mm', a: .2, b: 3, s: .1, en: 'bridges', hint: 'Piccole parti non tagliate che tengono i pezzi nel foglio: poi si rompono a mano e si carteggiano.' },
      { k: 'bridgeStep', l: 'Distanza fra i ponticelli', u: 'mm', a: 20, b: 400, s: 5, sb: 200, en: 'bridges' },
      { k: 'bridgeSmall', l: 'Solo sui pezzi più piccoli di', u: 'mm', a: 0, b: 1000, s: 5, sb: 200, en: 'bridges', hint: 'Conta il lato maggiore. A zero, su tutti i pezzi.' },
      { k: 'bridgeHoles', l: 'Anche nei ritagli interni', sw: 1, en: 'bridges' }] }];
  // only: pagine in cui la sezione o il campo ha senso; not: pagine in cui non ce l'ha
  const COMMON = [
    { t: 'Base e dettagli', only: ['kit', 'solid'], f: [
      { k: 'base', l: 'Base d\'appoggio', seg: [['auto', 'Se serve'], ['yes', 'Sempre'], ['no', 'Mai']], when: p => !Modelli.get(p.model).based },
      { k: 'plaque', l: 'Targhetta incisa', sw: 1 },
      { k: 'text', l: 'Testo della targhetta', text: 1, en: 'plaque' },
      { k: 'details', l: 'Dettagli incisi', sw: 1, not: ['solid'] }] },
    { t: 'Materiale', f: [
      { k: 'T', l: 'Spessore', u: 'mm', a: 1.5, b: 10, sb: 6, s: .05 },
      { k: 'gap', l: 'Gioco negli incastri', u: 'mm', a: 0, b: .4, s: .01, not: ['solid', 'layer', 'ruler'] },
      { k: 'wall', l: 'Larghezza minima', u: 'mm', a: 1, b: 5, s: .1, not: ['layer', 'ruler'], hint: 'Spessore vero, misurato con il calibro. La larghezza minima è il materiale lasciato attorno alle fessure.' }] },
    { t: 'Compensazione kerf', sw: 'kerfOn', f: [{ k: 'kerf', l: 'Larghezza del raggio', u: 'mm', a: 0, b: .6, s: .01, en: 'kerfOn' }, { k: '_kerf' }] },
    { t: 'Numeri sui pezzi', sw: 'numbers', not: ['ruler'], f: [   // un numero rovinerebbe il righello
      { k: 'numSize', l: 'Altezza cifre', u: 'mm', a: 2, b: 10, s: .5, en: 'numbers', hint: 'Livello verde da incidere. Nei pezzi piccoli le cifre si riducono da sole.' }] }];
  const fits = (x, page) => !(x.only && !x.only.includes(page)) && !(x.not && x.not.includes(page));

  /* ---- Costruzione ---- */
  let fields = [], byKey = {};
  const kindOf = f => ['menu', 'lib', 'fonts', 'opts', 'act', 'preset', 'seg', 'sw', 'text'].find(k => f[k]) || (f.l ? 'number' : 'note');
  const option = (value, name) => `<option value="${value}">${name}</option>`;
  const select = (f, options) => `<label for="f_${f.k}">${t(f.l)}</label><select id="f_${f.k}">${options.join('')}</select>`;
  const HTML = {
    menu: f => select(f, [option('', t('Scegli…')), ...Object.keys(f.preset).map(k => option(k, t(f.names[k])))]),
    opts: f => select(f, f.opts.map(([v, n]) => option(v, t(n)))),
    fonts: f => select(f, fontNames(App.p[f.k]).map(([v, n]) => option(v, n))),
    lib: f => Figure.html(f),
    act: f => `<button class="btn" data-act="${f.act}">${t(f.al)}</button>`,
    preset: f => `<div class="seg" role="group" aria-label="${t('Posa')}">${Object.keys(f.preset).map(k => `<button data-preset="${f.k}" data-v="${k}">${t(f.names[k])}</button>`).join('')}</div>`,
    // una voce con valore null divide le scelte in gruppi con un titolo
    seg: f => `<div>${t(f.l)}</div><div class="seg" role="radiogroup" aria-label="${t(f.l)}">${f.seg.map(([v, n]) => v === null
      ? `</div><div class="sub">${t(n)}</div><div class="seg wrap" role="radiogroup" aria-label="${t(n)}">`
      : `<button role="radio" data-k="${f.k}" data-v="${v}">${t(n)}</button>`).join('')}</div>`,
    sw: f => `<div class="r"><label for="f_${f.k}">${t(f.l)}</label><input type="checkbox" class="sw" id="f_${f.k}"></div>`,
    text: f => `<label for="f_${f.k}">${t(f.l)}</label><input type="text" id="f_${f.k}" maxlength="${f.max || 40}" autocomplete="off" spellcheck="false">`,
    number: f => `<div class="r"><label for="f_${f.k}">${t(f.l)}</label><div class="n"><input type="number" id="f_${f.k}" step="${f.s || 1}"><span class="u">${f.u || ''}</span></div></div>` +
      `<input type="range" id="s_${f.k}" step="${f.s || 1}" aria-label="${t(f.l)}">`,
    note: () => ''
  };
  // caratteri installati; quello scelto resta in elenco anche se su questo computer manca
  function fontNames(current) {
    const list = Caratteri.available().map(([id, , name]) => [id, id === 'tratto' ? t(name) : name]);
    if (list.some(f => f[0] === current)) return list;
    const lost = Caratteri.FONTS.find(f => f[0] === current); return [...list, [current, t('{0} (non installato)', lost ? lost[2] : current)]];
  }
  function fieldHtml(f) {
    fields.push(f); byKey[f.k] = f; const hint = f.hint || (f.k[0] === '_' && !f.act);
    return `<div class="f" id="w_${f.k}" data-f="${f.k}">${HTML[kindOf(f)](f)}${hint ? `<p class="hint num" id="h_${f.k}">${f.hint ? t(f.hint) : ''}</p>` : ''}</div>`;
  }
  const section = (name, inside, switchId) => `<section class="sec" data-s="${name}"><h2>${Tendine.heading(t(name), t('Riduci o espandi'), switchId)}</h2>${inside}</section>`;
  function sectionHtml(s, page) {
    if (s.sw) byKey[s.sw] = fields[fields.push({ k: s.sw, sw: 1 }) - 1];
    return section(s.t, s.f.filter(f => fits(f, page)).map(fieldHtml).join(''), s.sw && 'f_' + s.sw);
  }
  function modelsHtml(page) {
    const group = (list, name) => `<div class="types" role="radiogroup" aria-label="${t(name)}">${list.map(m =>
      `<button role="radio" data-model="${m.id}" aria-checked="${m.id === App.p.model}">${icon(m.icon)}${t(m.label || m.name)}</button>`).join('')}</div>`;
    const all = App.modelsOf(page), plain = all.filter(m => !m.based), based = all.filter(m => m.based), wide = s => s.replace('class="types"', 'class="types many"');
    const show = (list, name) => list.length > 2 ? wide(group(list, name)) : group(list, name);
    return section('Modello', show(plain, 'Modello') + (based.length ? `<h3>${t('Monumenti')}</h3>${show(based, 'Monumenti')}` : ''));
  }
  // solido a fette: al posto della scelta del modello c'è il file caricato
  function fileHtml() {
    const mesh = Fette.mesh, name = mesh && escapeHtml(mesh.name || t('Vaso di esempio'));
    const loaded = mesh ? `<div class="file num"><b title="${name}">${name}</b><span>${t('{0} triangoli', Lingua.whole(mesh.n))}</span></div>` : '';
    return section('File 3D', `${loaded}<div class="two"><button class="btn" data-act="file">${t(mesh ? 'Cambia file' : 'Scegli il file')}</button><button class="btn" data-act="sample">${t('Esempio')}</button></div>`);
  }
  function build() {
    fields = []; byKey = {}; const page = App.page();
    const sections = [...MACHINE, ...App.info().fields, ...COMMON].filter(s => fits(s, page));
    $('form').innerHTML = (page === 'solid' ? fileHtml() : modelsHtml(page)) + sections.map(s => sectionHtml(s, page)).join('');
    Figure.fill(); Tendine.mark();
  }

  /* ---- Dai parametri ai controlli ---- */
  const value = x => typeof x === 'function' ? x(App.p) : x;
  const low = f => value(f.min ?? f.a), high = f => value(f.b), clamp = (f, v) => Math.min(high(f), Math.max(low(f), v));
  const isInteger = f => !f.s || f.s >= 1;
  const chosen = f => Object.keys(f.preset).find(k => Object.entries(f.preset[k]).every(([key, v]) => App.p[key] === v)) || '';
  const SHOW = {
    number(f, typing) {
      const { p } = App, box = $('f_' + f.k), bar = $('s_' + f.k); p[f.k] = clamp(f, p[f.k]); box.min = low(f); box.max = high(f);
      if (box !== typing) { box.value = p[f.k]; box.parentNode.classList.remove('bad'); }
      bar.min = low(f); bar.max = Math.max(Math.min(f.sb || Infinity, high(f)), p[f.k]); bar.value = p[f.k];
      bar.style.setProperty('--p', (bar.value - bar.min) / (bar.max - bar.min) * 100 + '%');
    },
    sw: f => { $('f_' + f.k).checked = App.p[f.k]; },
    text(f) { const e = $('f_' + f.k); if (document.activeElement !== e) e.value = App.p[f.k]; e.placeholder = f.ph || App.info().plate; },
    menu: f => { $('f_' + f.k).value = chosen(f); },
    opts: f => { $('f_' + f.k).value = App.p[f.k]; },
    fonts: f => { $('f_' + f.k).value = App.p[f.k]; },
    seg: f => each(`#form [data-k="${f.k}"]`, b => b.setAttribute('aria-checked', App.p[f.k] === b.dataset.v)),
    preset: f => each(`#form [data-preset="${f.k}"]`, b => b.setAttribute('aria-pressed', chosen(f) === b.dataset.v)),
    lib: () => Figure.mark()
  };
  // typing: la casella in cui si sta scrivendo, da non toccare
  function sync(typing) {
    const { p } = App;
    for (const f of fields) { const show = SHOW[kindOf(f)]; if (show) show(f, typing); }
    for (const f of fields) if (f.en) { const w = $('w_' + f.k), off = !p[f.en]; w.classList.toggle('off', off); w.querySelectorAll('input,button').forEach(e => { e.disabled = off; }); }
    for (const f of fields) { const w = $('w_' + f.k); if (w) w.hidden = !!f.when && !f.when(p); }
    each('#form .sec', s => { const inside = [...s.querySelectorAll('[data-f]')]; s.hidden = inside.length > 0 && inside.every(w => w.hidden); });
    $('h__kerf').textContent = p.kerfOn ? t('I contorni si allargano e le fessure si stringono di {0} mm.', nf(p.kerf / 2, 3)) : t('Disattivata: le linee sono esportate alla misura nominale. Il kerf va impostato sul software di taglio.');
    $('h__sheet').textContent = sheetNote(); $('auto').checked = App.ui.auto; Pagine.mark();
  }
  function sheetNote() {
    const A = Fogli.area(App.p);
    if (!App.p.sheetOn) return t('Disattivata: ogni foglio è grande quanto l\'area di lavoro, {0} × {1} mm.', nx(A.W), nx(A.H));
    if (A.cut) return t('Il foglio supera l\'area di lavoro: si usano {0} × {1} mm.', nx(A.W), nx(A.H));
    return A.turn ? t('Il foglio va messo girato sul piano.') : '';
  }

  /* ---- Dai controlli ai parametri ---- */
  function put(f, v) {
    if (App.p[f.k] === v) return;
    App.p[f.k] = v; if (f.on) { f.on(App.p); Pianta.clear(); }
  }
  const fieldOf = e => /^[fs]_/.test(e.id) ? byKey[e.id.slice(2)] : null;
  function onInput(e) {
    const f = fieldOf(e.target); if (!f) return;
    if (kindOf(f) === 'text') { put(f, e.target.value); return Ricalcolo.changed(); }
    if (kindOf(f) !== 'number') return;
    const v = parseFloat(e.target.value); if (e.target.type === 'range') { put(f, v); return Ricalcolo.changed(); }
    const good = v >= low(f) && v <= high(f) && (!isInteger(f) || Number.isInteger(v));
    e.target.parentNode.classList.toggle('bad', !good); if (good) { put(f, v); Ricalcolo.changed(e.target); }
  }
  const TAKE = {
    number(f, e) { if (e.type === 'range') return; const v = parseFloat(e.value); put(f, clamp(f, !Number.isFinite(v) ? App.p[f.k] : isInteger(f) ? Math.round(v) : v)); },
    sw(f, e) { put(f, e.checked); if (e.checked) Tendine.reveal(e.closest('.sec').dataset.s); },
    opts(f, e) { put(f, e.value); },
    fonts(f, e) { put(f, e.value); },
    menu(f, e) { if (e.value) { Object.assign(App.p, f.preset[e.value]); App.reframe = true; } }
  };
  function onChange(e) { const f = fieldOf(e.target), take = f && TAKE[kindOf(f)]; if (take) { take(f, e.target); Ricalcolo.changed(); } }

  const ACTIONS = {
    file: () => $('file').click(), sample: () => Progetti.sample(), image: () => Figure.addImage(),
    dice() { const { p } = App; let v; do v = 1 + Math.floor(Math.random() * 999); while (v === p.seed); p.seed = v; Ricalcolo.changed(); }
  };
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.act) return ACTIONS[d.act]();
    if (d.model) return Pagine.open(d.model);
    if (d.fig !== undefined) App.p[App.figureField().k] = d.fig;
    else if (d.preset) Object.assign(App.p, byKey[d.preset].preset[d.v]);
    else if (d.k) App.p[d.k] = d.v; else return;
    Ricalcolo.changed();
  }
  // frecce fra le scelte di un gruppo
  function onKey(e) {
    const b = e.target.closest('[role=radio]'), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!b || !step) return;
    e.preventDefault(); const l = [...b.parentNode.children], n = l[(l.indexOf(b) + step + l.length) % l.length], id = n.dataset.model;
    n.focus(); n.click(); if (id) document.querySelector(`[data-model="${id}"]`).focus();   // il pannello è stato rifatto
  }
  function init() { const form = $('form'); for (const [name, f] of [['input', onInput], ['change', onChange], ['click', onClick], ['keydown', onKey]]) form.addEventListener(name, f); }
  return { init, build, sync };
})();
