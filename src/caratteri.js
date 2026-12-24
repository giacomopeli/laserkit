// Lettere piene da tagliare: un alfabeto nostro a tratto tondo, con le minuscole, e i caratteri installati sul computer, ricalcati.
// Misure in altezze di maiuscola: linea di base a y = 0, maiuscole alte 1, minuscole senza asta alte X.
const Caratteri = (() => {
  const G = Geo, P = Math.PI, K = 40, X = .66, STROKE = .085, GAP = .13;   // K: scala di lavoro, perché le unioni arrotondano ai centesimi
  const a = (x, y, r, a0, a1, ry = r) => { const n = Math.max(5, Math.ceil(Math.abs(a1 - a0) / .16)); return Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [x + r * Math.cos(t), y + ry * Math.sin(t)]; }); };
  const l = (...v) => { const o = []; for (let i = 0; i < v.length; i += 2) o.push([v[i], v[i + 1]]); return o; };

  /* ---- Minuscole: [larghezza, tratti...] ---- */
  const bowl = a(.25, .33, .25, 0, 2 * P, .33), stem = (x, y0, y1) => l(x, y0, x, y1), arch = (x, r) => [[x, 0], [x, X - r], ...a(x + r, X - r, r, P, 0), [x + 2 * r, 0]], dot = x => [[x, .93], [x + .001, .93]];
  const LOW = {
    a: [.5, bowl, stem(.5, X, 0)], b: [.5, stem(0, 1, 0), bowl], c: [.45, a(.25, .33, .25, .75, 2 * P - .75, .33)], d: [.5, bowl, stem(.5, 1, 0)], e: [.5, [[.02, .36], [.5, .36], ...a(.25, .33, .25, .1, 2 * P - .7, .33)]],
    f: [.36, [...a(.31, .8, .19, 1.25, P), [.12, 0]], l(-.02, X - .02, .32, X - .02)], g: [.5, bowl, [[.5, X], [.5, -.1], ...a(.25, -.1, .25, 0, -P + .5, .23)]], h: [.46, stem(0, 1, 0), arch(0, .23)], i: [0, stem(0, X, 0), dot(0)],
    j: [.16, [[.16, X], [.16, -.14], ...a(-.02, -.14, .18, 0, -P * .6)], dot(.16)], k: [.44, stem(0, 1, 0), l(.4, X, .01, .26), l(.15, .39, .44, 0)], l: [.16, [[0, 1], [0, .16], ...a(.16, .16, .16, P, 1.5 * P)]], m: [.76, arch(0, .19), arch(.38, .19)], n: [.46, stem(0, X, 0), arch(0, .23)],
    o: [.52, a(.26, .33, .26, 0, 2 * P, .33)], p: [.5, stem(0, X, -.33), bowl], q: [.5, stem(.5, X, -.33), bowl], r: [.32, stem(0, X, 0), [[0, .4], ...a(.24, .4, .24, P, 1.1, .26)]], s: [.4, [...a(.205, .495, .175, .55, 1.5 * P, .165), ...a(.2, .165, .19, P / 2, -P + .5, .165)]],
    t: [.34, [[.12, .92], [.12, .16], ...a(.28, .16, .16, P, 1.62 * P)], l(-.03, X - .02, .32, X - .02)], u: [.46, [[0, X], [0, .23], ...a(.23, .23, .23, P, 2 * P), [.46, X]], stem(.46, X, 0)], v: [.5, l(0, X, .25, 0, .5, X)], w: [.74, l(0, X, .18, 0, .37, .56, .56, 0, .74, X)],
    x: [.46, l(0, 0, .46, X), l(0, X, .46, 0)], y: [.5, l(0, X, .25, .02), [[.5, X], [.21, -.12], ...a(.02, -.05, .22, -.45, -P / 2 + .1, .27)]], z: [.44, l(0, X, .44, X, 0, 0, .44, 0)], 'ß': [.5, [[0, 0], [0, .76], ...a(.22, .76, .22, P, -.6, .24), [.26, .56], ...a(.27, .28, .23, P / 2 - .1, -P + .75, .28)]]
  };
  // accenti: distanza dalla cima della lettera; la cediglia sta sotto
  const ACC = { '\u0300': (w, y) => [l(w / 2 - .13, y + .42, w / 2 + .07, y + .27)], '\u0301': (w, y) => [l(w / 2 + .13, y + .42, w / 2 - .07, y + .27)], '\u0302': (w, y) => [l(w / 2 - .16, y + .27, w / 2, y + .42, w / 2 + .16, y + .27)], '\u0308': (w, y) => [-1, 1].map(s => l(w / 2 + s * .15, y + .3, w / 2 + s * .15 + .001, y + .3)), '\u0303': (w, y) => [l(w / 2 - .19, y + .28, w / 2 - .06, y + .37, w / 2 + .06, y + .28, w / 2 + .19, y + .37)],
    '\u030C': (w, y) => [l(w / 2 - .16, y + .42, w / 2, y + .27, w / 2 + .16, y + .42)], '\u030A': (w, y) => [a(w / 2, y + .36, .1, 0, 2 * P)], '\u0327': w => [l(w / 2, 0, w / 2 + .06, -.14, w / 2 - .08, -.23)] };
  // tratti di una scritta: [{ x, w, lines }], una voce per lettera, con x già progressiva; h: mezza larghezza del tratto
  function strokes(text, h, space) {
    const out = []; let x = h;
    for (const ch of String(text).normalize('NFD')) {
      const last = out[out.length - 1];
      if (ACC[ch]) { if (!last || last.blank) continue; if (last.lower && 'ij'.includes(last.ch)) last.lines = last.lines.slice(0, 1); last.lines = [...last.lines, ...ACC[ch](last.w, last.lower ? 'bdfhklt'.includes(last.ch) ? 1 : X : 1)]; continue; }
      if (/[\u0300-\u036f]/.test(ch)) continue;
      const low = LOW[ch], up = low ? null : Testo.write(ch === '’' ? "'" : ch), w = low ? low[0] : ch === ' ' ? .3 : up.w;
      out.push({ ch, x, w, lines: ch === ' ' ? [] : low ? low.slice(1) : up.lines, lower: !!low, blank: ch === ' ' }); x += w + 2 * h + GAP + space;
    }
    return { glyphs: out, w: out.length ? x - h - GAP - space : 0 };
  }
  // tratto pieno con estremità tonde, come lo lascia un pennarello
  const inked = new Map();
  function ink(g, h) {
    const key = g.ch + JSON.stringify(g.lines.length) + g.lines.map(q => q[0]) + '|' + h; if (inked.has(key)) return inked.get(key); if (inked.size > 600) inked.clear();
    const r = h * K, o = []; for (const s of g.lines) s.forEach((q, i) => { const b = G.mul(q, K); o.push(G.circle(b, r, r, .02)); if (i) { const c = G.mul(s[i - 1], K), d = G.dist(c, b); if (d > 1e-6) o.push(G.bar(c, G.unit(G.sub(b, c)), 0, d, 2 * r)); } });
    const s = o.length ? G.merge(o) : []; inked.set(key, s); return s;
  }
  function own(text, weight, space) {
    const h = Math.max(.02, STROKE + weight / 2), { glyphs, w } = strokes(text, h, space), all = glyphs.flatMap(g => ink(g, h).map(r => r.map(q => [q[0] + g.x * K, q[1]])));
    return { rings: all.length ? G.union(all).map(r => r.map(q => [q[0] / K, q[1] / K])) : [], w };
  }

  /* ---- Caratteri del computer: [sigla, famiglia, nome da mostrare, stile] ---- */
  const FONTS = [['tratto', '', 'Tondo LaserKit', ''], ...[
    ['Cooper Black'], ['Arial Rounded MT Bold'], ['Arial Black'], ['Segoe UI Black'], ['Impact'], ['Franklin Gothic Medium'], ['Bahnschrift', 'bold'], ['Trebuchet MS', 'bold'], ['Verdana', 'bold'], ['Comic Sans MS', 'bold'], ['Georgia', 'bold'], ['Palatino Linotype', 'bold'], ['Rockwell', 'bold'], ['Courier New', 'bold'],
    ['Segoe Script', 'bold'], ['Segoe Print', 'bold'], ['Ink Free', 'bold'], ['Gabriola', 'bold'], ['Brush Script MT', 'italic'], ['Lucida Handwriting', 'italic'], ['Monotype Corsiva', 'italic'], ['Mistral'], ['Forte'], ['Script MT Bold'], ['Kristen ITC'], ['Harlow Solid Italic', 'italic'], ['Old English Text MT'],
    ['Snell Roundhand', 'bold'], ['Savoye LET'], ['Chalkboard SE', 'bold'], ['Noteworthy', 'bold'], ['Marker Felt'], ['Avenir Next', 'bold'], ['DejaVu Sans', 'bold'], ['DejaVu Serif', 'bold'], ['Ubuntu', 'bold'], ['Noto Serif', 'bold'], ['URW Chancery L', 'italic'], ['Z003', 'italic']
  ].map(([f, s = '']) => [f.toLowerCase().replace(/[^a-z0-9]+/g, '-'), `"${f}"`, f, s])];
  const sheet = () => typeof document !== 'undefined' ? document.createElement('canvas') : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : null;
  const css = (f, px = 200) => `${f[3] ? f[3] + ' ' : ''}${px}px ${f[1]}`, traced = new Map(); let ready = null;
  // un carattere c'è se la larghezza non dipende da quello di riserva
  function available() {
    if (ready) return ready; const s = sheet(), c = s && s.getContext('2d'); if (!c) return [FONTS[0]];
    return ready = FONTS.filter(f => { if (!f[1]) return true; const w = s => { c.font = css(f, 72) + ', ' + s; return c.measureText('mmmiWQgl10').width; }; return Math.abs(w('monospace') - w('serif')) < .01; });
  }
  // disegna la scritta su un foglio trasparente; cap e base servono a riportarla alla misura giusta, in punti dall'alto
  function canvas(text, font) {
    const c = sheet(), x = c.getContext('2d', { willReadFrequently: true }); if (!x) return null;
    const set = px => { x.font = font.replace(/[\d.]+px/, px + 'px'); x.textBaseline = 'alphabetic'; return x.measureText(text); }; let px = 200, m = set(px), wide = Math.max(m.width, m.actualBoundingBoxRight + m.actualBoundingBoxLeft);
    if (wide > 2600) { px = Math.max(40, px * 2600 / wide); m = set(px); } const pad = 8, left = Math.ceil(m.actualBoundingBoxLeft) + pad, base = Math.ceil(m.actualBoundingBoxAscent) + pad;
    c.width = Math.ceil(left + m.actualBoundingBoxRight) + pad; c.height = Math.ceil(base + m.actualBoundingBoxDescent) + pad; if (c.width < 3 || c.height < 3) return null; set(px); x.fillStyle = '#000'; x.fillText(text, left, base);
    const d = x.getImageData(0, 0, c.width, c.height); return { width: d.width, height: d.height, data: d.data, base, cap: x.measureText('H').actualBoundingBoxAscent || px * .7 };
  }
  // una lettera o una parola ricalcata, con la linea di base a zero
  function trace(text, f) {
    const key = f[0] + '|' + text; if (traced.has(key)) return traced.get(key); if (traced.size > 200) traced.clear();
    let o = null; const img = api.provider(text, css(f)); if (img) { const k = Math.max(img.width, img.height) / 100, cap = img.cap || img.height, base = img.base ?? img.height, s = Tracciato.trace(img, { kind: 'cut', src: 'alpha', t: .5, smooth: 0, detail: 0 }).levels[0]; if (s) o = s.map(r => r.map(q => [q[0] * k / cap, (q[1] * k - (img.height - base)) / cap])); }
    traced.set(key, o); return o;
  }
  // con una spaziatura diversa da zero le lettere si ricalcano una per una
  function system(text, f, weight, space) {
    let all = [];
    if (Math.abs(space) < 1e-6) all = trace(text, f); else { let x = 0; for (const ch of String(text).normalize('NFC')) { if (ch === ' ') { x += .35 + space; continue; } const s = trace(ch, f); if (!s) return null; const b = G.bbox(s); all.push(...s.map(r => r.map(q => [q[0] - b[0] + x, q[1]]))); x += b[2] - b[0] + .09 + space; } }
    if (!all || !all.length) return null; let s = G.union(all.map(r => r.map(q => [q[0] * K, q[1] * K]))); if (Math.abs(weight) > 1e-4) s = G.offset(s, weight * K / 2, 'round', .02).filter(r => r.length > 2);
    const b = G.bbox(s); return s.length ? { rings: s.map(r => r.map(q => [(q[0] - b[0]) / K, q[1] / K])), w: (b[2] - b[0]) / K } : null;
  }

  // o: { weight: spessore in più, spacing: spazio in più fra le lettere }, in altezze di maiuscola. missing: carattere non trovato, usato il nostro
  function shape(text, font = 'tratto', o = {}) {
    const weight = o.weight || 0, space = o.spacing || 0, f = FONTS.find(f => f[0] === font); let s = null;
    if (font !== 'tratto' && f && api.provider && String(text).trim() && (!sheet() || available().includes(f))) s = system(text, f, weight, space);
    return s || { ...own(text, weight, space), missing: font !== 'tratto' };
  }
  // scritta a tratto singolo, da incidere
  function lines(text, spacing = 0) { const { glyphs, w } = strokes(text, .04, spacing); return { lines: glyphs.flatMap(g => g.lines.map(s => s.map(q => [q[0] + g.x, q[1]]))).filter(s => G.lineLen(s) > .01), w }; }
  const known = c => c === ' ' || c.normalize('NFD').split('').every(k => LOW[k] || ACC[k] || Testo.known(k));
  const api = { FONTS, provider: sheet() ? canvas : null, available, shape, lines, known }; return api;
})();
