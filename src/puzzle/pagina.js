// Pagina Puzzle: pannello, anteprima, puzzle da immagine, progetti e ricerca della variante migliore.
// Viene da Puzzlaser e ne legge e scrive i progetti. Il motore sta in motore.js (Core). Ha elementi suoi, con prefisso "pz_",
// creati alla prima apertura: con il resto di LaserKit condivide solo barra in alto, lingua, tema e area di lavoro.
const Puzzle = (() => {
const $ = id => document.getElementById('pz_' + id), IDS = ['view', 'side', 'info', 'foot', 'busy'], ROOTS = () => IDS.map($), all = s => ROOTS().flatMap(e => [...e.querySelectorAll(s)]);
let api = null, page = null, on = false;           // on: la pagina è quella in vista
const BODY = `
    <main id="pz_view">
      <canvas id="pz_gl" aria-label="Anteprima 3D del modello" hidden></canvas>
      <canvas id="pz_cv" aria-label="Anteprima del puzzle"></canvas>
      <div id="pz_noGl" class="noGl" hidden>La vista 3D non è disponibile in questo browser. Fogli di taglio ed esportazione funzionano lo stesso.</div>
      <div class="float" id="pz_modes" role="group" aria-label="Vista">
        <button class="btn" data-view="3d">Modello 3D</button><button class="btn" data-view="lines">Tracciati</button><button class="btn" data-view="pieces">Pezzi</button>
      </div>
      <div class="float" id="pz_zoom">
        <button class="btn ico" id="pz_zo" aria-label="Riduci">−</button><span id="pz_zv" class="num"></span><button class="btn ico" id="pz_zi" aria-label="Ingrandisci">+</button>
        <button class="btn" id="pz_fit" title="Tasto F">Adatta</button>
      </div>
      <div class="float" id="pz_looks" role="group" aria-label="Inquadratura">
        <button class="btn v" data-look="3q">Tre quarti</button><button class="btn v" data-look="front">Fronte</button><button class="btn v" data-look="top">Alto</button>
        <button class="btn" id="pz_fit3" title="Tasto F">Adatta</button>
      </div>
      <div class="float player" id="pz_player" role="group" aria-label="Montaggio animato" hidden></div>
      <div class="float" id="pz_tools">
        <button class="btn" id="pz_assemble" title="Mostra come si montano i pezzi, un passo alla volta">Montaggio</button>
        <label><span>Vista esplosa</span><input type="range" id="pz_explode" min="0" max="100" value="0" aria-label="Vista esplosa"></label>
        <label><span>Trasparenza</span><input type="range" id="pz_alpha" min="0" max="85" value="0" aria-label="Trasparenza"></label>
        <label><span>Incisioni</span><input type="checkbox" class="sw" id="pz_marks" checked aria-label="Incisioni"></label>
        <select class="btn" id="pz_skin" aria-label="Aspetto del materiale"></select>
        <button class="btn" id="pz_shot" title="Salva la vista come immagine PNG">Immagine</button>
      </div>
    </main>
    <aside id="pz_side">
      <div class="scroll" id="pz_form"></div>
      <div class="act">
        <button class="btn pri" id="pz_recalc" title="Tasto R"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"><path d="M13.500 2.500V6H10M2.500 13.500V10H6M13 6A5.300 5.300 0 0 0 3.600 4.700M3 10a5.300 5.300 0 0 0 9.400 1.300"/></svg>Ricalcola</button>
        <button class="btn" id="pz_vary" title="Nuovo seme casuale (tasto N)"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.500"><rect x="2" y="2" width="12" height="12" rx="2.500"/><g fill="currentColor" stroke="none"><circle cx="5.500" cy="5.500" r="1.100"/><circle cx="10.500" cy="10.500" r="1.100"/><circle cx="8" cy="8" r="1.100"/></g></svg>Nuova variante</button>
        <button class="btn wide" id="pz_best" title="Prova molte varianti e tiene quella con i controlli migliori (tasto M)">Trova la migliore</button>
        <label>Ricalcolo automatico <input type="checkbox" class="sw" id="pz_auto" checked></label>
      </div>
    </aside>
    <aside id="pz_info">
      <div class="sec"><h2>Risultato</h2><dl class="num" id="pz_res"></dl></div>
      <div class="sec"><h2>Controlli</h2><ul class="chk" id="pz_chk"></ul></div>
      <div class="sec"><h2>Livelli esportati</h2><div class="lay num" id="pz_lay"></div></div>
      <div class="sec"><h2>Lista della spesa</h2><ul class="buy num" id="pz_buy"></ul><button class="btn" id="pz_buyCopy">Copia la lista</button></div>
    </aside>
    <footer id="pz_foot" class="num"><span id="pz_stPos">X – Y –</span><span id="pz_stPc"></span><span id="pz_stMsg" role="status"></span></footer>
    <dialog id="pz_busy" aria-labelledby="pz_busyT" tabindex="-1">
      <h2 id="pz_busyT">Cerco la variante migliore</h2>
      <p><b>Attendi senza toccare nulla: bastano pochi secondi.</b></p>
      <div class="bar" id="pz_busyBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-labelledby="pz_busyT"><i></i></div>
      <p class="num" id="pz_busyN"></p>
      <button class="btn" id="pz_busyStop">Fermati e tieni la migliore</button>
    </dialog>
    <input type="file" id="pz_imgFile" accept="image/*" hidden>`;
// tipi di puzzle: [sigla, nome, disegno]
const TYPES = [
  ['classic', 'Classico', '<path d="M3 3h24v24H3zM15 3v4c-2.500-1.500-4 0-4 1.500s1.500 3 4 1.500v9c2.500-1.500 4 0 4 1.500s-1.500 3-4 1.500V27M3 15h3.500c-1.500 2.500 0 4 1.500 4s3-1.500 1.500-4H15h4.500c-1.500-2.500 0-4 1.500-4s3 1.500 1.500 4H27"/>'],
  ['hex', 'Esagoni', '<path d="M10 3h10l5 9-5 9H10l-5-9zM20 21l3 6M10 21l-3 6M25 12h4M1 12h4"/>'],
  ['circular', 'Cerchio', '<circle cx="15" cy="15" r="12"/><circle cx="15" cy="15" r="4.500"/><path d="M15 3v7.500M15 19.500V27M4.600 9l6.500 3.750M18.900 17.250l6.500 3.750M4.600 21l6.500-3.750M18.900 12.750L25.400 9"/>'],
  ['celtic', 'Celtico', '<path d="M3 10C3 5 8 3 12 7l11 11c4 4 4 9-1 9s-6-4-3-7M27 10c0-5-5-7-9-3l-3 3M12 13l-5 5c-4 4-4 9 1 9 3 0 4-1 7-4l5-5M3 10c0 3 2 5 5 8l1 1M27 10c0 3-2 5-5 8"/>'],
  ['voronoi', 'Voronoi', '<path d="M3 3h24v24H3zM3 11l7 2 4-5-1-5M14 8l7 3 6-3M10 13l1 7-8 3M11 20l6 1 4-10M17 21l2 6M21 11l6 8"/>']];

// api: { lang(), dark(), shared(), setShared({ bedW, bedH, T }), skin(nome), give(blob, nome) }. shared: ciò che vale per tutte le pagine
const init = a => { api = a; };
// prepara la pagina senza mostrarla
function ensure() { if (page) return; document.body.insertAdjacentHTML('beforeend', BODY); for (const id of PANELS) $(id).hidden = true; page = start(); }
const PANELS = ['view', 'side', 'info', 'foot'];
function show(yes) {
  if (!yes && !page) return; ensure(); on = yes; for (const id of PANELS) $(id).hidden = !yes;
  if (yes) { page.shared(); page.view(); }
}
function start() {
const DEF = { type:'classic', w:200, h:150, cols:6, rows:4, diameter:200, rings:3, sectors:6, hub:28, hole:0, adaptive:true, pieces:30, regular:50, band:42, breaks:15, symmetry:true, engrave:true, hexEdge:'trim', hexRegular:false, radius:4, tabStyle:'classic', tabSize:20, jitter:4, seed:42, wall:2, frame:true, frameW:12, base:false, kerfOn:false, kerf:0.15, kerfMode:'single', clearance:0.05, spacing:3, numbers:false, numSize:5, startTabs:false, stCount:'4', stSide:'top', stAlign:'center', stDir:'out', imgOn:false, imgUse:'shape', imgArt:true, imgThr:50, imgInv:false, imgScale:90, imgMargin:3, imgGap:2, imgThin:2, imgSmooth:15, imgMin:35, imgFrame:'shape', imgVoids:'' };
const KEY = 'laserkit-puzzle';
let IMG = null, imgName = '', imgSrc = '', pick = false;       // immagine caricata, nome, scelta dei vuoti in corso
const clean = o => { const { bedW, bedH, T, ...s } = o; return s; };   // area di lavoro e spessore sono di tutto LaserKit, non del progetto
let P = { ...DEF }, ui = { view:'3d', auto:true };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { for (const k in DEF) if (typeof s.P[k] === typeof DEF[k]) P[k] = s.P[k]; Object.assign(ui, s.ui); } } catch {}
Object.assign(P, api.shared());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ P:clean(P), ui })); } catch {} api.setShared({ bedW:P.bedW, bedH:P.bedH, T:P.T }); };

/* ---------------- Lingue ----------------
   Le frasi proprie dei puzzle stanno in EN_PUZZLE, le altre sono quelle comuni. */
const t = (k, ...v) => {
  let s = k;
  if (api.lang() === 'en') { if (k in EN_PUZZLE) s = EN_PUZZLE[k]; else if (k in EN) s = EN[k]; else console.warn('Traduzione mancante: ' + k); }
  return s.replace(/\{(\d)\}/g, (_, i) => v[i]).replace(/ mm/g, '\u00a0mm');
};
const loc2 = () => api.lang() === 'en' ? 'en-GB' : 'it-IT';
const FIXED = new Map();                         // testi e attributi scritti nella pagina
function applyLang() {
  if (!FIXED.size) {
    for (const e of ROOTS()) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) {
      const n = w.currentNode, k = n.data.trim();
      if (/\p{L}{3}/u.test(k) && !n.parentNode.closest('#pz_h__kerf,#pz_h__conc,#pz_h__start,#pz_h__img,#pz_h__noshape,#pz_busyN,#pz_res,#pz_chk,#pz_lay,#pz_buy,#pz_player,#pz_skin,#pz_foot')) FIXED.set(n, n.data);
    } }
    ROOTS().flatMap(e => [e, ...e.querySelectorAll('[title],[aria-label]')]).forEach(e => ['title', 'aria-label'].forEach(a => { if (e.hasAttribute(a)) FIXED.set({ e, a }, e.getAttribute(a)); }));
  }
  for (const [n, k] of FIXED) { const v = k.replace(k.trim(), () => t(k.trim())); if (n.e) n.e.setAttribute(n.a, v); else n.data = v; }
}
const nf = (v, d = 1) => v.toLocaleString(loc2(), { minimumFractionDigits: d, maximumFractionDigits: d });
const nx = v => v.toLocaleString(loc2(), { maximumFractionDigits: 2 });

/* ---------------- Pannello parametri ---------------- */
const is = (...t) => p => t.includes(p.type);
const grid = is('classic', 'hex', 'celtic'), rect = p => p.type !== 'circular', tabs = p => p.tabStyle !== 'none';
const canShape = p => ['classic', 'hex', 'voronoi'].includes(p.type), shaped = p => p.imgOn && !!IMG && p.imgUse === 'shape' && canShape(p), pic = p => p.imgOn && !!IMG;
const svgI = (d, vb = '0 0 30 30', w = 1.4) => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
const TABS = [['classic', 'Classico', '<path d="M1 16h13c2 0-2-5 0-9s10-4 12 0-2 9 0 9h13"/>'], ['dovetail', 'Coda', '<path d="M1 16h14l-4-12h18l-4 12h14"/>'], ['arrow', 'Freccia', '<path d="M1 18h16v-6h-5l8-10 8 10h-5v6h16"/>'], ['none', 'Dritto', '<path d="M1 12h38"/>']];
const SECT = [
  { t:'Tipo di puzzle', f:[{ k:'type', types:1 }] },
  { t:'Macchina', f:[{ k:'bedW', l:'Larghezza dell\'area di lavoro', u:'mm', a:50, b:3000, sb:1500 }, { k:'bedH', l:'Profondità dell\'area di lavoro', u:'mm', a:50, b:3000, sb:1500, hint:'Vale per tutte le pagine di LaserKit.' }, { k:'T', l:'Spessore del materiale', u:'mm', a:1.5, b:10, sb:6, s:.05, hint:'Nei puzzle serve alla vista 3D e ai file 3D: il taglio non cambia.' }] },
  { t:'Immagine', sw:'imgOn', f:[
    { k:'_img', show:p => p.imgOn, html:'<div class="pair"><button class="btn" id="pz_imgPick">Scegli immagine</button></div>' },
    { k:'imgUse', l:'Uso', seg:[['shape', 'Sagoma'], ['engrave', 'Solo incisione']], show:pic }, { k:'_noshape', show:p => pic(p) && !canShape(p) },
    { k:'imgThr', l:'Soglia del nero', u:'%', a:5, b:95, show:pic }, { k:'imgInv', l:'Inverti i colori', sw:1, show:pic },
    { k:'imgArt', l:'Incidi il disegno', sw:1, show:shaped }, { k:'imgScale', l:'Grandezza del disegno', u:'%', a:10, b:200, show:p => pic(p) && !shaped(p) },
    { k:'imgMargin', l:'Margine attorno', u:'mm', a:0, b:30, s:.5, show:shaped }, { k:'imgGap', l:'Chiudi le fessure', u:'mm', a:0, b:15, s:.5, show:shaped },
    { k:'imgThin', l:'Togli le parti sottili', u:'mm', a:0, b:15, s:.5, show:shaped }, { k:'imgSmooth', l:'Morbidezza del contorno', u:'%', a:0, b:100, show:shaped },
    { k:'imgMin', l:'Pezzo minimo', u:'%', a:0, b:80, show:shaped, hint:'I ritagli più piccoli si uniscono al pezzo vicino. In percentuale di un pezzo intero.' },
    { k:'_void', show:shaped, hint:'Le zone chiuse fanno parte della sagoma. Se una è vuota, premi il pulsante e cliccala nell\'anteprima; un altro clic la riempie di nuovo.',
      html:'<div class="pair"><button class="btn" id="pz_voidPick" aria-pressed="false">Segna un vuoto</button><button class="btn" id="pz_voidClear">Togli i vuoti</button></div>' }] },
  { t:'Dimensioni del puzzle', f:[
    { k:'w', l:'Larghezza', u:'mm', a:30, b:1500, sb:600, show:rect }, { k:'h', l:'Altezza', u:'mm', a:30, b:1500, sb:600, show:rect },
    { k:'diameter', l:'Diametro', u:'mm', a:40, b:1500, sb:600, show:is('circular') },
    { k:'radius', l:'Raccordo angoli', u:'mm', a:0, b:60, s:.5, show:p => shaped(p) ? p.frame && p.imgFrame === 'rect' : rect(p) && !(p.type === 'hex' && p.hexEdge === 'natural' && !p.frame) }] },
  { t:'Suddivisione', f:[
    { k:'cols', l:'Colonne', a:1, b:p => p.type === 'celtic' ? 14 : 40, min:p => p.type === 'celtic' ? 2 : 1, show:grid }, { k:'rows', l:'Righe', a:1, b:p => p.type === 'celtic' ? 14 : 40, min:p => p.type === 'celtic' ? 2 : 1, show:grid },
    { k:'hexEdge', l:'Bordo', seg:[['trim', 'Rettilineo'], ['natural', 'A nido d\'ape']], show:p => p.type === 'hex' && !shaped(p) },
    { k:'hexRegular', l:'Esagoni regolari', sw:1, show:p => p.type === 'hex' && !shaped(p), hint:'Se attivo, le misure si adattano per non deformarli.' },
    { k:'rings', l:'Anelli', a:1, b:12, show:is('circular') }, { k:'sectors', l:'Spicchi interni', a:3, b:24, show:is('circular') },
    { k:'adaptive', l:'Più spicchi verso l\'esterno', sw:1, show:is('circular') },
    { k:'hub', l:'Disco centrale', u:'%', a:12, b:60, show:is('circular') }, { k:'hole', l:'Foro centrale', u:'mm', a:0, b:60, s:.5, show:is('circular') },
    { k:'pieces', l:'Numero di pezzi', a:2, b:500, sb:200, show:is('voronoi') }, { k:'regular', l:'Uniformità', u:'%', a:0, b:100, s:10, show:is('voronoi') },
    { k:'band', l:'Larghezza nastro', u:'%', a:25, b:55, show:is('celtic') }, { k:'breaks', l:'Deviazioni del nodo', u:'%', a:0, b:50, show:is('celtic') },
    { k:'symmetry', l:'Disegno simmetrico', sw:1, show:is('celtic') }, { k:'engrave', l:'Filetti incisi sui nastri', sw:1, show:is('celtic') }] },
  { t:'Incastri', f:[{ k:'tabStyle', tabs:1 }, { k:'tabSize', l:'Dimensione', u:'%', a:10, b:30, show:p => tabs(p) || p.startTabs }, { k:'jitter', l:'Irregolarità', u:'%', a:0, b:13, s:.5, show:tabs },
    { k:'wall', l:'Spessore minimo', u:'mm', a:.5, b:6, s:.1, show:p => tabs(p) || p.startTabs, hint:'Gli incastri che lascerebbero meno materiale vengono ridotti.' }] },
  { t:'Numeri sui pezzi', sw:'numbers', f:[{ k:'numSize', l:'Altezza cifre', u:'mm', a:2, b:20, s:.5, en:'numbers', hint:'Livello verde da incidere. Nei pezzi piccoli le cifre si riducono da sole.' }] },
  { t:'Cornice', sw:'frame', f:[{ k:'frameW', l:'Spessore', u:'mm', a:3, b:60, s:.5, en:'frame' }, { k:'base', l:'Aggiungi fondo d\'appoggio', sw:1, en:'frame' }, { k:'imgFrame', l:'Forma della cornice', seg:[['shape', 'Segue la figura'], ['rect', 'Rettangolare']], en:'frame', show:shaped }, { k:'_conc' }] },
  { t:'Tasselli di partenza', sw:'startTabs', f:[{ k:'stCount', l:'Numero di tasselli', seg:[['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], en:'startTabs' },
    { k:'stSide', l:'Lato', seg:[['top', 'Alto'], ['right', 'Destra'], ['bottom', 'Basso'], ['left', 'Sinistra']], en:'startTabs', show:p => p.stCount !== '4' },
    { k:'stAlign', l:'Posizione sul lato', seg:[['start', 'Inizio'], ['center', 'Centro'], ['end', 'Fine']], en:'startTabs', show:rect },
    { k:'stDir', l:'Direzione', seg:[['out', 'Esterno'], ['in', 'Interno'], ['alt', 'Alternati']], en:'startTabs' }, { k:'_start' }] },
  { t:'Compensazione kerf', sw:'kerfOn', f:[{ k:'kerf', l:'Larghezza del raggio', u:'mm', a:0, b:.6, s:.01, en:'kerfOn' },
    { k:'kerfMode', l:'Metodo', seg:[['single', 'Linea unica'], ['separate', 'Pezzi separati']], en:'kerfOn' }, { k:'_kerf' },
    { k:'clearance', l:'Gioco desiderato', u:'mm', a:0, b:.4, s:.01, show:p => p.kerfOn && p.kerfMode === 'separate' },
    { k:'spacing', l:'Distanza fra i pezzi', u:'mm', a:1, b:20, s:.5, show:p => (p.kerfOn && p.kerfMode === 'separate') || (p.frame && p.base) }] },
  { t:'Variante', f:[{ k:'seed', l:'Seme', a:1, b:99999, noSlider:1, hint:'Lo stesso seme ridà sempre lo stesso puzzle.' }] }];
const val = (x, p) => typeof x === 'function' ? x(p) : x;
const FIELDS = [];
(function buildForm() {
  let h = '';
  SECT.forEach((s, i) => {
    h += `<section class="sec" data-s="${s.t}"><h2>${Tendine.heading(s.t, 'Riduci o espandi', s.sw && 'pz_f_' + s.sw)}</h2>`;
    for (const f of s.f) {
      FIELDS.push(f); const id = 'pz_f_' + f.k;
      h += `<div class="f" id="pz_w_${f.k}">`;
      if (f.html) h += f.html;
      else if (f.types) h += `<div class="types" role="radiogroup" aria-label="Tipo">${TYPES.map(([v, l, d]) => `<button role="radio" data-k="type" data-v="${v}">${svgI(d)}${l}</button>`).join('')}</div>`;
      else if (f.tabs) h += `<div class="seg" role="radiogroup" aria-label="Forma">${TABS.map(([v, l, d]) => `<button role="radio" data-k="tabStyle" data-v="${v}">${svgI(d, '0 0 40 20', 1.600)}${l}</button>`).join('')}</div>`;
      else if (f.seg) h += `<div>${f.l}</div><div class="seg" role="radiogroup" aria-label="${f.l}">${f.seg.map(([v, l]) => `<button role="radio" data-k="${f.k}" data-v="${v}">${l}</button>`).join('')}</div>`;
      else if (f.sw) h += `<div class="r"><label for="${id}">${f.l}</label><input type="checkbox" class="sw" id="${id}"></div>`;
      else if (f.l) h += `<div class="r"><label for="${id}">${f.l}</label><div class="n"><input type="number" id="${id}" step="${f.s || 1}"><span class="u">${f.u || ''}</span></div></div>` + (f.noSlider ? '' : `<input type="range" id="pz_s_${f.k}" step="${f.s || 1}" aria-label="${f.l}">`);
      if (f.hint || f.k[0] === '_') h += `<p class="hint num" id="pz_h_${f.k}">${f.hint || ''}</p>`;
      h += '</div>';
    }
    h += '</section>';
  });
  $('form').innerHTML = h;
})();
const SW = ['imgOn', 'frame', 'startTabs', 'kerfOn', 'numbers', ...FIELDS.filter(f => f.sw).map(f => f.k)], NUM = FIELDS.filter(f => f.a !== undefined);
const lo = f => val(f.min ?? f.a, P), hi = f => val(f.b, P);

const cv0 = $('cv');
function sync(skip) {                            // dai parametri ai controlli
  for (const f of NUM) {
    const n = $('f_' + f.k), s = $('s_' + f.k); P[f.k] = Math.min(hi(f), Math.max(lo(f), P[f.k]));
    n.min = lo(f); n.max = hi(f);
    if (n !== skip) { n.value = P[f.k]; n.parentNode.classList.remove('bad'); }
    if (s) { s.min = lo(f); s.max = Math.max(f.sb || hi(f), P[f.k]); s.value = P[f.k]; s.style.setProperty('--p', (s.value - s.min) / (s.max - s.min) * 100 + '%'); }
  }
  for (const k of SW) $('f_' + k).checked = P[k];
  all('[data-k]').forEach(b => b.setAttribute('aria-checked', P[b.dataset.k] === b.dataset.v));
  for (const f of FIELDS) {
    const w = $('w_' + f.k); if (f.show) w.hidden = !f.show(P);
    if (f.en) { const off = !P[f.en]; w.classList.toggle('off', off); w.querySelectorAll('input,button').forEach(e => e.disabled = off); }
  }
  $('h__kerf').textContent = !P.kerfOn ? t('Disattivata: le linee sono esportate alla misura nominale.') : P.kerfMode === 'single' ? t('Corregge i bordi esterni. Fra i pezzi resta un gioco pari al kerf.') : t('Ogni pezzo è allargato di metà kerf e disposto da solo sul foglio.');
  $('h__img').textContent = !P.imgOn ? '' : !IMG ? t('Formati: PNG, JPG, WebP, SVG. Puoi anche trascinarla qui. Resta sul tuo computer.') : imgName;
  $('h__noshape').textContent = t('Con Cerchio e Celtico non è possibile creare la sagoma: l\'immagine viene solo incisa. Per la sagoma scegli Classico, Esagoni o Voronoi.'); $('h__noshape').classList.add('alert');
  all('[data-k=imgUse]').forEach(b => { const on = canShape(P); b.disabled = !on && b.dataset.v === 'shape'; if (!on) b.setAttribute('aria-checked', b.dataset.v === 'engrave'); });
  if (!shaped(P)) pick = false;
  $('voidPick').setAttribute('aria-pressed', pick); $('voidClear').disabled = !P.imgVoids; cv0.classList.toggle('pick', pick);
  $('h__start').textContent = P.frame ? t('Agganciano alcuni pezzi di bordo alla cornice: sono quelli da cui iniziare. La misura è quella degli incastri.') : t('Senza cornice sporgono dal puzzle o ne incavano il bordo.');
  all('[data-view]').forEach(b => b.setAttribute('aria-pressed', ui.view === b.dataset.view));
  $('auto').checked = ui.auto;
}

/* ---------------- Calcolo ---------------- */
let job = null;                                  // ricerca della variante migliore in corso
let model, doc, ms = 0, timer = 0, pending = false, fitNext = true, lastSize = '';
const show = { ART:true, ENG:true, NUM:true, INT:true, EXT:true };
function compute() {
  clearTimeout(timer); timer = 0;
  const t0 = performance.now();
  try {
    const m = Core.generate(clean(P), IMG), d = Core.compose(m); model = m; doc = d;
  } catch (e) { console.error(e); msg(t('Errore di calcolo: prova a cambiare i parametri'), true); return false; }
  ms = performance.now() - t0; pending = false; $('side').classList.remove('pending');
  for (const i of doc.items) if (i.layer !== 'ART') i.path = new Path2D(Core.pathData(i));
  doc.art = new Path2D(doc.items.filter(i => i.layer === 'ART').map(Core.pathData).join(''));
  doc.pieces.forEach(p => { p.bb = Core.bbox(p.poly); p.path = new Path2D('M' + p.poly.map(q => q[0] + ' ' + q[1]).join('L') + 'Z' + (p.holes || []).map(segs => Core.pathData({ segs, closed:true })).join('')); });
  hover = -1;
  const size = doc.W.toFixed(2) + 'x' + doc.H.toFixed(2); if (size !== lastSize && autoFit) fitNext = true; lastSize = size;
  report(); msg(t('Calcolato in {0} ms', Math.round(ms))); draw(); solid(); return true;
}
function changed(skip) {
  if (job) job.stop = true;
  sync(skip); save();
  if (!ui.auto) { pending = true; $('side').classList.add('pending'); msg(t('Modifiche in sospeso: premi Ricalcola')); return; }
  clearTimeout(timer); timer = setTimeout(compute, ms > 60 ? 160 : 12);
}
const msg = (t, bad) => { $('stMsg').textContent = t; $('stMsg').classList.toggle('bad', !!bad); };

const IC = { ok:'<path d="M3 8.500l3.300 3.300L13 5"/>', warn:'<path d="M8 2l6.500 11.500h-13zM8 6.500v3.500M8 11.900v.01"/>', err:'<path d="M4 4l8 8M12 4l-8 8"/>', note:'<circle cx="8" cy="8" r="6"/><path d="M8 7.500v3.500M8 5v.01"/>' };
function report() {
  const q = model.qa, p = model.p, sep = p.kerfOn && p.kerfMode === 'separate';
  const f = model.faces, areas = f.map(x => x.area), mean = Math.sqrt(areas.reduce((a, b) => a + b, 0) / f.length);
  const o = model.outline;
  $('res').innerHTML = [[t('Pezzi'), f.length], [t('Puzzle'), o.kind === 'circle' ? `Ø ${nx(2 * o.R)} mm` : `${nx(o.w)} × ${nx(o.h)} mm`], [t('Foglio'), `${nx(doc.W)} × ${nx(doc.H)} mm`], [t('Lato medio'), nf(mean) + ' mm'], [t('Taglio'), nf(doc.cut / 1000, 2) + ' m'], ...(doc.eng ? [[t('Incisione'), nf(doc.eng / 1000, 2) + ' m']] : []), [t('Tracciati'), doc.items.length]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  const C = [], add = (s, t, d) => C.push(`<li class="${s}">${svgI(IC[s], '0 0 16 16', 1.800)}<div><b>${t}</b><span>${d}</span></div></li>`);
  add(q.duplicates ? 'err' : 'ok', q.duplicates ? t('Linee doppie') : t('Nessuna linea doppia'), q.duplicates ? t('{0} tratti sovrapposti', q.duplicates) : sep ? t('Ogni pezzo ha il suo contorno') : t('Ogni bordo condiviso è tagliato una volta'));
  const cr = q.crossings + (q.badOffsets || 0); add(cr ? 'err' : 'ok', cr ? t('Tagli che si incrociano') : t('Nessun incrocio'), cr ? t('{0} incroci: riduci gli incastri', cr) : t('I tagli si toccano solo nei vertici'));
  const cl = q.components === 1 && !q.slits && q.areaError < 1e-4 && (!q.expect || q.expect === f.length);
  add(cl ? 'ok' : 'err', cl ? t('Tutti i pezzi si staccano') : t('Pezzi non chiusi'), cl ? t('{0} contorni chiusi', f.length) : t('Cambia seme o suddivisione'));
  if (q.tabs) {
    const play = sep ? p.clearance : p.kerf, good = q.undercut > play;
    add(good ? 'ok' : 'warn', good ? t('Gli incastri tengono') : t('Tenuta debole'), t('Aggancio minimo {0} mm, gioco {1} mm', nf(q.undercut, 2), nf(play, 2)));
    if (q.reduced) add('note', t('{0} incastri ridotti', q.reduced), t('Per lasciare almeno {0} mm di materiale', nf(model.wall)));
  } else add('note', t('Nessun incastro'), t('I pezzi sono solo accostati'));
  if (q.imageFailed) add('err', t('Sagoma non trovata'), t('Cambia la soglia o inverti i colori'));
  if (q.parts) add('warn', t('{0} parti staccate escluse', q.parts), t('Aumenta il margine o chiudi le fessure per unirle'));
  if (q.merged) add('note', t('{0} ritagli uniti', q.merged), t('Da soli sarebbero troppo piccoli o senza incastri'));
  if (q.loose) add('warn', t('{0} pezzi senza incastri', q.loose), t('Riduci i pezzi o aumenta il margine'));
  if (q.dropped) add('warn', t('{0} lati senza incastro', q.dropped), t('Troppo corti per un incastro resistente'));
  if (q.startWanted) {
    const play = sep ? p.clearance : p.kerf, all = q.start === q.startWanted;
    add(all && q.startUndercut > play ? 'ok' : 'warn', t('{0} tasselli di partenza su {1}', q.start, q.startWanted), all ? t('Aggancio minimo {0} mm', nf(q.startUndercut, 2)) : p.type === 'hex' && p.hexEdge === 'natural' && !model.shape ? t('A nido d\'ape si possono mettere solo in alto e in basso') : model.shape ? t('Il bordo è troppo irregolare lì, oppure manca spazio nella cornice') : t('Manca spazio: allarga la cornice o riduci gli incastri'));
  }
  if (p.numbers) {
    if (q.numMissing) add('warn', t('{0} pezzi senza numero', q.numMissing), t('Troppo stretti per cifre leggibili'));
    else add(q.numSmall ? 'note' : 'ok', t('Tutti i pezzi sono numerati'), q.numSmall ? t('{0} numeri rimpiccioliti per starci', q.numSmall) : t('Da 1 a {0}, lontano dai tagli', f.length));
  }
  if (q.radiusLimited !== null) add('note', t('Raccordo limitato a {0} mm', nx(q.radiusLimited)), t('Di più taglierebbe i pezzi vicini'));
  const fits = (w, h) => doc.W <= w + 1e-6 && doc.H <= h + 1e-6, flat = fits(P.bedW, P.bedH), turned = !flat && fits(P.bedH, P.bedW), bed = `${nx(P.bedW)} × ${nx(P.bedH)} mm`;
  add(flat ? 'ok' : turned ? 'note' : 'warn', flat ? t('Entra nella macchina') : turned ? t('Entra nella macchina girato') : t('Più grande della macchina'), turned ? t('Ruota il disegno di 90 gradi prima di tagliare') : flat ? t('Area di lavoro {0}', bed) : t('Area di lavoro {0}: riduci le misure o cambia macchina', bed));
  $('chk').innerHTML = C.join('');
  $('buy').innerHTML = shopping().map(r => `<li${r.extra ? ' class="extra"' : ''}>${Spesa.line(r, t, nx)}</li>`).join('');
  const fr = doc.frame;
  $('h__conc').textContent = !fr ? '' : fr.follows ? t('Cornice a spessore costante attorno alla figura.') : fr.free ? t('Raccordo esterno {0} mm. Il bordo interno segue la figura.', nx(fr.outer)) : fr.circle ? t('Cerchi concentrici: raggio interno {0}, esterno {1} mm.', nx(fr.inner), nx(fr.outer)) : fr.inner === null ? t('Raccordo esterno {0} mm. Il bordo interno segue gli esagoni.', nx(fr.outer)) : t('Raccordi concentrici: interno {0} + {1} = esterno {2} mm.', nx(fr.inner), nx(p.frameW), nx(fr.outer));
  $('lay').innerHTML = [['ART', t('Disegno')], ['ENG', t('Incisione')], ['NUM', t('Numeri')], ['INT', t('Taglio interno')], ['EXT', t('Bordo e cornice')]].map(([k, n]) => { const c = k === 'NUM' ? (p.numbers ? f.length - q.numMissing : 0) : doc.items.filter(i => i.layer === k).length; return c ? `<label><input type="checkbox" data-l="${k}" ${show[k] ? 'checked' : ''}><i style="background:${Core.LAYERS[k].color}"></i>${n}<em>${c}</em></label>` : ''; }).join('');
}

const shopping = () => Spesa.puzzle(doc, P, P.T);
$('buyCopy').onclick = async () => { try { await navigator.clipboard.writeText(shopping().map(r => '- ' + Spesa.line(r, t, nx)).join('\n')); msg(t('Lista copiata')); } catch { msg(t('Il browser non permette di copiare: seleziona il testo a mano'), true); } };

/* ---------------- Anteprima ---------------- */
const cv = $('cv'), cx = cv.getContext('2d'), RU = 22;
let Z = 1, ox = 0, oy = 0, VW = 0, VH = 0, dpr = 1, hover = -1, autoFit = true, queued = false, css = {};
const WOOD = ['#e8d3ae', '#dfc497', '#efdfc2', '#d6b885', '#e4cba0', '#f2e6cf', '#dbbf90'];
function readCss() { const s = getComputedStyle(document.documentElement); for (const k of ['bg', 'grid', 'paper', 'panel', 'line', 'mute', 'acc']) css[k] = s.getPropertyValue('--' + k).trim(); }
function fit() { const m = 30, top = VW > 500 ? 34 : 44; Z = Math.min((VW - RU - 2 * m) / doc.W, (VH - RU - 2 * m - top) / doc.H); Z = Math.max(0.02, Z); ox = RU + (VW - RU - doc.W * Z) / 2; oy = RU + top + (VH - RU - top - doc.H * Z) / 2; autoFit = true; }
function zoomAt(k, x, y) { const n = Math.min(400, Math.max(0.05, Z * k)); ox = x - (x - ox) * n / Z; oy = y - (y - oy) * n / Z; Z = n; autoFit = false; draw(); }
const draw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } };
function paint() {
  if (!doc || !VW) return;
  if (fitNext) { fit(); fitNext = false; }
  const c = cx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = css.bg; c.fillRect(0, 0, VW, VH);
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(s => s * Z >= 48) || 1000;
  c.strokeStyle = css.grid; c.lineWidth = 1; c.beginPath();
  for (let v = Math.ceil((RU - ox) / Z / step) * step; ox + v * Z < VW; v += step) { const x = Math.round(ox + v * Z) + .5; c.moveTo(x, 0); c.lineTo(x, VH); }
  for (let v = Math.ceil((RU - oy) / Z / step) * step; oy + v * Z < VH; v += step) { const y = Math.round(oy + v * Z) + .5; c.moveTo(0, y); c.lineTo(VW, y); }
  c.stroke();
  c.save(); c.shadowColor = '#0004'; c.shadowBlur = 18; c.shadowOffsetY = 4; c.fillStyle = css.paper; const m = 6;
  c.fillRect(ox - m, oy - m, doc.W * Z + 2 * m, doc.H * Z + 2 * m); c.restore();
  c.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * ox, dpr * oy); c.lineCap = c.lineJoin = 'round';
  const pcs = ui.view === 'pieces';
  if (pcs) {
    const ring = doc.items.find(i => i.role === 'outer'), inn = doc.items.find(i => i.role === 'inner'), bs = doc.items.find(i => i.role === 'base');
    if (ring && inn) { const r = new Path2D(ring.path); r.addPath(inn.path); c.fillStyle = '#b98f5c'; c.fill(r, 'evenodd'); }
    if (bs) { c.fillStyle = '#c9a26f'; c.fill(bs.path); }
    doc.pieces.forEach(p => { c.fillStyle = WOOD[p.tone]; c.fill(p.path, 'evenodd'); });
  }
  if (show.ART) { c.fillStyle = pcs ? '#5b3a1c' : Core.LAYERS.ART.color; c.fill(doc.art, 'evenodd'); }
  if (doc.pieces[hover]) { c.fillStyle = css.acc; c.globalAlpha = .22; c.fill(doc.pieces[hover].path, 'evenodd'); c.globalAlpha = 1; }
  for (const i of doc.items) {
    if (!show[i.layer] || i.layer === 'ART') continue;
    c.strokeStyle = pcs ? (i.layer === 'ENG' ? '#7a5a35' : i.layer === 'NUM' ? '#0b6b2a' : '#4a3116') : Core.LAYERS[i.layer].color; c.lineWidth = (i.layer === 'EXT' ? 1.6 : i.layer === 'ENG' ? 1 : i.layer === 'NUM' ? 1.5 : 1.25) / Z; c.stroke(i.path);
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = css.panel; c.fillRect(0, 0, VW, RU); c.fillRect(0, 0, RU, VH);
  c.strokeStyle = css.line; c.beginPath(); c.moveTo(0, RU + .5); c.lineTo(VW, RU + .5); c.moveTo(RU + .5, 0); c.lineTo(RU + .5, VH); c.stroke();
  c.fillStyle = css.mute; c.strokeStyle = css.mute; c.font = '10px "Segoe UI",system-ui,sans-serif'; c.textBaseline = 'top'; c.beginPath();
  const sub = step / 5;
  for (let n = Math.ceil((RU - ox) / Z / sub); ox + n * sub * Z < VW; n++) { const x = Math.round(ox + n * sub * Z) + .5, M = n % 5 === 0; c.moveTo(x, RU); c.lineTo(x, RU - (M ? 9 : 4)); if (M) c.fillText(String(Math.round(n * sub)), x + 3, 3); }
  for (let n = Math.ceil((RU - oy) / Z / sub); oy + n * sub * Z < VH; n++) { const y = Math.round(oy + n * sub * Z) + .5, M = n % 5 === 0; c.moveTo(RU, y); c.lineTo(RU - (M ? 9 : 4), y); if (M) { c.save(); c.translate(3, y - 3); c.rotate(-Math.PI / 2); c.fillText(String(Math.round(n * sub)), 0, 0); c.restore(); } }
  c.stroke(); c.fillStyle = css.panel; c.fillRect(0, 0, RU, RU);
  $('zv').textContent = Math.round(Z / (96 / 25.4) * 100) + '%';
}
function resize() { const r = $('view').getBoundingClientRect(); if (!r.width) return; VW = r.width; VH = r.height; dpr = window.devicePixelRatio || 1; cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr); if (autoFit) fitNext = true; paint(); if (view3) view3.resize(VW, VH, dpr); }
new ResizeObserver(resize).observe($('view'));

const ptr = new Map(); let pinch = 0, from = null;
const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), ...loc(e)); }, { passive:false });
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, loc(e)); from = loc(e); cv.classList.add('drag'); });
cv.addEventListener('pointermove', e => {
  const q = loc(e), o = ptr.get(e.pointerId);
  if (o) {
    ptr.set(e.pointerId, q);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; }
    else { ox += q[0] - o[0]; oy += q[1] - o[1]; autoFit = false; draw(); }
    return;
  }
  if (!doc) return;
  const x = (q[0] - ox) / Z, y = (q[1] - oy) / Z; $('stPos').textContent = `X ${nf(x)}  Y ${nf(y)} mm`;
  const h = doc.pieces.findIndex(p => x >= p.bb[0] && x <= p.bb[2] && y >= p.bb[1] && y <= p.bb[3] && Core.inPoly(p.poly, [x, y]));
  if (h !== hover) { hover = h; const p = doc.pieces[h]; $('stPc').textContent = p ? t('Pezzo{0}: {1} × {2} mm, {3} cm²', p.num ? ' ' + p.num : '', nf(p.bb[2] - p.bb[0]), nf(p.bb[3] - p.bb[1]), nf(p.area / 100)) : ''; draw(); }
});
const up = e => { ptr.delete(e.pointerId); pinch = 0; if (!ptr.size) cv.classList.remove('drag'); };
cv.addEventListener('pointerup', e => { const q = loc(e); if (pick && from && ptr.size === 1 && Math.hypot(q[0] - from[0], q[1] - from[1]) < 5) markVoid((q[0] - ox) / Z, (q[1] - oy) / Z); up(e); }); cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => { if (hover >= 0) { hover = -1; $('stPc').textContent = ''; draw(); } });

/* ---------------- Vista 3D ----------------
   Si prepara alla prima apertura; il solido si rifà solo se il puzzle è cambiato da quando è stato disegnato. */
let view3 = null, shown = null, shownT = 0, player = null;
function open3d() {
  view3 = createView(); if (!view3.init($('gl'))) return;
  gestures($('gl'), {
    drag: (dx, dy, other) => other ? view3.pan(dx, dy) : view3.orbit(dx, dy),
    pinch: (k, x, y, dx, dy) => { view3.zoom(k); view3.pan(dx, dy); },
    wheel: e => view3.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0013))),
    tap: at => choose(view3.pick(...at))
  });
  dial($('explode'), v => view3.set({ explode:v })); dial($('alpha'), v => view3.set({ alpha:1 - v }));
  view3.theme(api.dark()); view3.material(api.skin()); resize();
  player = createPlayer({ view:view3, root:$('player'), t, on: yes => { $('tools').hidden = yes || ui.view !== '3d'; if (yes) { $('explode').value = 0; $('explode').dispatchEvent(new Event('input')); choose(null); } } });
}
$('assemble').onclick = () => { if (solidModel && player.can(solidModel)) player.open(solidModel); };
let solidModel = null;                           // puzzle mostrato in 3D
const assembled = () => PuzzleSolido.build(model, P.T);
function solid() {
  if (ui.view !== '3d' || !model || !on) return; if (!view3) open3d();
  $('gl').hidden = !view3.ready; $('noGl').hidden = view3.ready; if (!view3.ready || (shown === model && shownT === P.T)) return;
  const first = !shown; shown = model; shownT = P.T; player.close(); solidModel = assembled(); view3.show(solidModel, first); choose(null);
}
function choose(q) {
  view3.select(q); const name = q && t(q.name, ...q.args);
  $('stPc').textContent = q ? `${name}: ${nf(q.box[2] - q.box[0])} × ${nf(q.box[3] - q.box[1])} × ${nx(P.T)} mm` : '';
}
const ANGLES = { front:[0, 0], top:[0, Math.PI / 2 - .001] };
$('looks').addEventListener('click', e => { const b = e.target.closest('[data-look]'); if (b && view3) view3.look(...(ANGLES[b.dataset.look] || [.45, .85])); });
$('fit3').onclick = () => view3 && view3.frame(); $('marks').onchange = e => view3 && view3.set({ marks:e.target.checked });
$('skin').onchange = e => { api.skin(e.target.value); if (view3) view3.material(e.target.value); };
$('shot').onclick = () => view3 && view3.picture(b => b && api.give(b, 'laserkit_puzzle.png'));
function skins() { $('skin').innerHTML = Object.entries(SKINS).map(([k, n]) => `<option value="${k}">${t(n)}</option>`).join(''); $('skin').value = api.skin(); }
// comandi secondo la vista scelta
function setView(v) {
  if (v) ui.view = v; const is3d = ui.view === '3d'; if (!is3d && player) player.close();
  $('view').dataset.mode = is3d ? '3d' : 'sheet'; for (const [id, off] of [['cv', is3d], ['zoom', is3d], ['gl', !is3d], ['looks', !is3d], ['tools', !is3d]]) $(id).hidden = off;
  if (!is3d) $('noGl').hidden = true; else pick = false; sync(); save(); draw(); solid();
}

/* ---------------- Immagine ---------------- */
/* Un clic svuota la zona chiusa sotto il puntatore; dentro un vuoto, lo riempie */
function markVoid(x, y) {
  const s = model.shape; if (!s) return;
  if (P.kerfOn && P.kerfMode === 'separate') { msg(t('Passa a Linea unica per segnare i vuoti'), true); return; }
  const at = [x - doc.ox, y - doc.oy], { place } = s, old = P.imgVoids, count = () => model.shape ? model.shape.holes.length : 0, n = count();
  const list = old.split(';').filter(Boolean), mm = v => { const [a, b] = v.split(',').map(Number); return [(a * IMG.w - .5) * place.s + place.x, (b * IMG.h - .5) * place.s + place.y]; };
  const zone = [...s.holes, ...s.filled].find(h => Core.inPoly(h, at)), left = zone ? list.filter(v => !Core.inPoly(zone, mm(v))) : list;
  // un vuoto trovato da solo si riempie con "+"; tolto il segno, torna vuoto
  if (!zone || (s.holes.includes(zone) && left.length === list.length)) left.push((zone ? '+' : '') + [((at[0] - place.x) / place.s + .5) / IMG.w, ((at[1] - place.y) / place.s + .5) / IMG.h].map(v => v.toFixed(4)).join(','));
  P.imgVoids = left.join(';'); compute();
  if (count() === n) { P.imgVoids = old; compute(); msg(t('Qui non c\'è una zona bianca chiusa abbastanza grande'), true); }
  sync(); save();
}
function keepImage() { try { localStorage.setItem(KEY + '-img', JSON.stringify({ name:imgName, src:imgSrc })); } catch { try { localStorage.removeItem(KEY + '-img'); } catch {} } }
function readImage(src, name, fresh) {
  return new Promise(ok => {
    const im = new Image();
    im.onerror = () => { msg(t('Immagine non leggibile'), true); ok(false); };
    im.onload = () => {
      const w0 = im.naturalWidth || 1000, h0 = im.naturalHeight || 1000, vec = /^data:image\/svg/.test(src), k = vec ? 1400 / Math.max(w0, h0) : Math.min(1, 1400 / Math.max(w0, h0));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
      const g = c.getContext('2d', { willReadFrequently:true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
      IMG = Core.imageFromRGBA(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height); imgName = name;
      imgSrc = fresh ? c.toDataURL('image/png') : src;
      if (fresh) {
        let s = 0, n = 0; for (let x = 0; x < IMG.w; x++) { s += IMG.g[x] + IMG.g[(IMG.h - 1) * IMG.w + x]; n += 2; }
        P.imgOn = true; P.imgVoids = ''; P.imgInv = !IMG.a && s / n < 110;   // disegno chiaro su fondo scuro
        keepImage();
      }
      ok(true);
    };
    im.src = src;
  });
}
/* ---------------- Progetto ----------------
   File di testo JSON: impostazioni e, se usata, l'immagine. */
const FORMAT = 1;
const fileName = () => `puzzle_${t(TYPES.find(x => x[0] === P.type)[1]).toLowerCase()}_${P.seed}`;
const projectText = () => JSON.stringify({ app:'Puzzlaser', format:FORMAT, version:'LaserKit', settings:clean(P), image: IMG && imgSrc ? { name:imgName, src:imgSrc } : null }, null, 1);
// vero se il progetto è stato aperto
async function openProject(text, name) {
  let d = null; try { d = JSON.parse(text.replace(/^\uFEFF/, '')); } catch {}
  if (!d || d.app !== 'Puzzlaser' || !d.settings || typeof d.settings !== 'object') { msg(t('Questo file non è un progetto di Puzzlaser'), true); return false; }
  if (!(d.format <= FORMAT)) { msg(t('Il progetto viene da una versione più recente di Puzzlaser'), true); return false; }
  const next = { ...DEF, ...api.shared() }, picks = { type:TYPES.map(x => x[0]), tabStyle:TABS.map(x => x[0]) }; for (const f of FIELDS) if (f.seg) picks[f.k] = f.seg.map(x => x[0]);
  for (const k in DEF) { const v = d.settings[k]; if (typeof v === typeof DEF[k] && (!picks[k] || picks[k].includes(v))) next[k] = v; }
  for (const f of NUM) if (!f.s || f.s >= 1) next[f.k] = Math.round(next[f.k]);
  const pic = d.image && /^data:image\//.test(d.image.src) ? d.image : null;
  if (pic) { if (!await readImage(pic.src, String(pic.name || ''), false)) return false; } else { IMG = null; imgName = imgSrc = ''; }
  if (job) job.stop = true;
  P = next; pick = false; autoFit = true; if (IMG) keepImage(); else try { localStorage.removeItem(KEY + '-img'); } catch {}
  sync(); save(); if (compute()) msg(t('Progetto aperto: {0}', name)); return true;
}
// un puzzle nuovo del tipo scelto, con i valori iniziali
function create(type) {
  if (job) job.stop = true; P = { ...DEF, ...api.shared(), type }; IMG = null; imgName = imgSrc = ''; pick = false; autoFit = true; shown = null;
  try { localStorage.removeItem(KEY + '-img'); } catch {} sync(); save(); compute();
}
function openFile(f) {
  if (!f || job) return; const r = new FileReader();
  r.onload = async () => { if (await readImage(r.result, f.name, true)) { autoFit = true; sync(); save(); compute(); } };
  r.onerror = () => msg(t('Immagine non leggibile'), true); r.readAsDataURL(f);
}
$('imgPick').onclick = () => $('imgFile').click();
$('imgFile').onchange = e => { openFile(e.target.files[0]); e.target.value = ''; };
$('voidPick').onclick = () => { pick = !pick; if (pick && ui.view === '3d') { setView('lines'); pick = true; } sync(); msg(pick ? t('Clicca nell\'anteprima la zona da svuotare') : ''); };
$('voidClear').onclick = () => { P.imgVoids = ''; changed(); };

/* ---------------- Eventi ---------------- */
for (const f of NUM) {
  const n = $('f_' + f.k), s = $('s_' + f.k), int = !f.s || f.s >= 1;
  n.addEventListener('input', () => { const v = parseFloat(n.value), ok = v >= lo(f) && v <= hi(f) && (!int || Number.isInteger(v)); n.parentNode.classList.toggle('bad', !ok); if (ok) { P[f.k] = v; changed(n); } });
  n.addEventListener('change', () => { let v = parseFloat(n.value); if (!Number.isFinite(v)) v = P[f.k]; P[f.k] = Math.min(hi(f), Math.max(lo(f), int ? Math.round(v) : v)); changed(); });
  if (s) s.addEventListener('input', () => { P[f.k] = parseFloat(s.value); changed(); });
}
for (const k of SW) $('f_' + k).addEventListener('change', e => { P[k] = e.target.checked; if (P[k]) Tendine.reveal(e.target.closest('.sec').dataset.s); changed(); });
$('form').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) { P[b.dataset.k] = b.dataset.v; changed(); } });
$('form').addEventListener('keydown', e => {
  const b = e.target.closest('[role=radio]'), d = { ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1 }[e.key]; if (!b || !d) return;
  e.preventDefault(); const l = [...b.parentNode.children], n = l[(l.indexOf(b) + d + l.length) % l.length]; n.focus(); n.click();
});
$('lay').addEventListener('change', e => { show[e.target.dataset.l] = e.target.checked; draw(); });
$('modes').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
const vary = () => { if (job) job.stop = true; P.seed = 1 + Math.floor(Math.random() * 99999); sync(); save(); compute(); };
$('recalc').onclick = compute; $('vary').onclick = vary;
/* Prova semi casuali per qualche secondo e tiene il migliore: il puzzle non può peggiorare */
async function findBest() {
  if (job || !compute()) return;
  const me = job = { stop:false, keep:false }, p = clean(P), full = p.numbers || (p.kerfOn && p.kerfMode === 'separate'), box = $('busy'), bar = $('busyBar'), MAX = 120, TIME = 8000, t0 = performance.now();
  let top = Core.score(model), seed = p.seed, n = 0;
  const step = () => {                           // conta ciò che finirà prima: numero di prove o tempo
    const v = Math.min(100, Math.round(100 * Math.max(n / MAX, Math.min(n / 8, (performance.now() - t0) / TIME))));
    bar.firstElementChild.style.width = v + '%'; bar.setAttribute('aria-valuenow', v); $('busyN').textContent = t('{0} varianti provate', n);
  };
  step(); box.showModal(); box.focus();          // finestra modale: il resto del programma è bloccato
  await new Promise(r => setTimeout(r, 30));
  while (!me.stop && n < MAX && (n < 8 || performance.now() - t0 < TIME)) {
    const s = 1 + Math.floor(Math.random() * 99999); n++;
    try { const m = Core.generate({ ...p, seed:s }, IMG); if (full) Core.compose(m); const q = Core.score(m); if (Core.better(q, top)) { top = q; seed = s; } } catch (e) { console.error(e); }
    step(); await new Promise(r => setTimeout(r));
  }
  job = null; box.close();
  if (me.stop && !me.keep) return;               // nel frattempo sono cambiate le impostazioni
  if (seed !== p.seed) { P.seed = seed; sync(); save(); compute(); msg(t('Trovata una variante migliore fra {0}', n)); }
  else msg(t('Fra {0} varianti nessuna è migliore di questa', n));
}
$('best').onclick = findBest;
const enough = () => { if (job) job.stop = job.keep = true; };
$('busyStop').onclick = enough; $('busy').addEventListener('cancel', e => { e.preventDefault(); enough(); });
$('auto').onchange = e => { ui.auto = e.target.checked; save(); if (ui.auto ? pending : timer) compute(); };
$('fit').onclick = () => { fit(); draw(); };
$('zi').onclick = () => zoomAt(1.3, VW / 2, VH / 2); $('zo').onclick = () => zoomAt(1 / 1.3, VW / 2, VH / 2);
const reset = () => { if (job) job.stop = true; P = { ...DEF, ...api.shared() }; pick = false; autoFit = true; sync(); save(); compute(); };
const applyTheme = () => { readCss(); draw(); if (view3) view3.theme(api.dark()); };
const applyLanguage = () => { applyLang(); skins(); if (player) player.language(); sync(); if (model) report(); msg(pending ? t('Modifiche in sospeso: premi Ricalcola') : ''); };
document.addEventListener('keydown', e => {
  if (!on) return; const guide = document.getElementById('dlg').open;
  if (job) return;
  if (player && player.active && (e.key === ' ' && e.target.tagName !== 'BUTTON' || e.key === 'Escape')) { e.preventDefault(); return e.key === ' ' ? player.toggle() : player.close(); }
  if (e.ctrlKey || e.metaKey || e.altKey || guide || /INPUT/.test(e.target.tagName) && e.target.type === 'number') return;
  const a = { f:() => $(ui.view === '3d' ? 'fit3' : 'fit').click(), r:compute, n:vary, m:findBest }[e.key.toLowerCase()]; if (a) { e.preventDefault(); a(); }
});
function give(text, file, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = file;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function download(ext) {
  if (pending && !compute()) return;
  if (!doc.items.some(i => show[i.layer])) { msg(t('Attiva almeno un livello da esportare'), true); return; }
  const p = model.p, name = t({ classic:'Classico', hex:'Esagoni', circular:'Cerchio', celtic:'Celtico', voronoi:'Voronoi' }[p.type]).toLowerCase();
  const note = `LaserKit, puzzle, ${JSON.stringify(p).replace(/"/g, '')}`;
  const names = api.lang() === 'en' ? { ART:'DRAWING', ENG:'ENGRAVING', NUM:'NUMBERS', INT:'INNER_CUT', EXT:'OUTER_CUT' } : undefined;
  const text = ext === 'svg' ? Core.toSVG(doc, show, note, names) : Core.toDXF(doc, show, names);
  const file = `laserkit_puzzle_${name}_${Math.round(doc.W)}x${Math.round(doc.H)}mm_${p.seed}.${ext}`;
  give(text, file, ext === 'svg' ? 'image/svg+xml' : 'application/dxf');
  msg(t('Esportato {0}', file));
}

Tendine.adopt($('info')); Tendine.mark(); applyLang(); applyTheme(); skins(); setView();
let kept = null; try { kept = JSON.parse(localStorage.getItem(KEY + '-img')); } catch {}
if (kept && kept.src) readImage(kept.src, kept.name || '', false).then(() => { sync(); compute(); }); else { sync(); compute(); }
return { download, reset, say:msg, busy: () => !!job, image:openFile, open:openProject, create, text:projectText, fileName, solid:assembled,
  state: () => JSON.stringify([clean(P), imgName, imgSrc.length]), untouched: () => !IMG && JSON.stringify(clean(P)) === JSON.stringify({ ...DEF, type:P.type }), lang:applyLanguage, theme:applyTheme, view: () => { resize(); setView(); }, shared: () => { const s = api.shared(); if (Object.keys(s).every(k => s[k] === P[k])) return; Object.assign(P, s); sync(); if (model) { report(); solid(); } } };
}
return {
  TYPES, init, show, download: k => page.download(k), reset: () => page.reset(), say: (s, bad) => page.say(s, bad), busy: () => !!page && page.busy(),
  lang: () => page && page.lang(), theme: () => page && page.theme(), image: f => page.image(f), solid: () => page.solid(), fileName: () => page.fileName() + '.puzzlaser',
  // documento: testo del progetto, stato per capire se è cambiato, apertura, puzzle nuovo. prima di usarlo a pagina chiusa: prepare
  prepare: ensure, text: () => page.text(), state: () => page ? page.state() : '', untouched: () => !page || page.untouched(), open: (text, name) => page.open(text, name), create: type => page.create(type)
};
})();
