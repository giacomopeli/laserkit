// Vista dei fogli di taglio: griglia, righelli, pezzi e tracciati, uno per volta.
const Foglio = (() => {
  const canvas = $('cv'), c = canvas.getContext('2d'), RULER = 22, SCREEN = 96 / 25.4;   // punti per mm allo zoom 100%
  const show = { ENG: true, NUM: true, INT: true, EXT: true };                           // livelli visibili ed esportati
  const WOOD = { plain: '#f3e8d2', hover: '#d6ebe6', chosen: '#8ed0c6' };
  const BRIDGE = '#e0861a';
  let shown = null;                              // fogli disegnati: restano i vecchi finché non arrivano i nuovi, così la vista non lampeggia
  let page = 0, zoom = 1, x0 = 0, y0 = 0, W = 0, H = 0, ratio = 1;
  let fitted = true, refit = true, queued = false, hover = null, css = {};
  const sheet = () => shown && shown.docs[page], visible = () => App.ui.view === 'sheet';

  /* ---- Inquadratura ---- */
  function fit() {
    const d = sheet(); if (!d) return; const margin = 26, top = 40, bottom = 24;
    zoom = Math.max(.02, Math.min((W - RULER - 2 * margin) / d.W, (H - RULER - 2 * margin - top - bottom) / d.H));
    x0 = RULER + (W - RULER - d.W * zoom) / 2; y0 = RULER + top + (H - RULER - top - bottom - d.H * zoom) / 2; fitted = true;
  }
  function zoomAt(k, x = W / 2, y = H / 2) {
    const z = Math.min(400, Math.max(.05, zoom * k)); x0 = x - (x - x0) * z / zoom; y0 = y - (y - y0) * z / zoom; zoom = z; fitted = false; draw();
  }
  const toSheet = ([x, y]) => [(x - x0) / zoom, (y - y0) / zoom];

  /* ---- Disegno ---- */
  const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500];
  // posizioni sullo schermo delle linee ogni step mm, fino a end: f(pixel, numero)
  function ticks(origin, step, end, f) { for (let n = Math.ceil((RULER - origin) / zoom / step); origin + n * step * zoom < end; n++) f(Math.round(origin + n * step * zoom) + .5, n); }
  function grid(step) {
    c.strokeStyle = css.grid; c.lineWidth = 1; c.beginPath();
    ticks(x0, step, W, x => { c.moveTo(x, 0); c.lineTo(x, H); }); ticks(y0, step, H, y => { c.moveTo(0, y); c.lineTo(W, y); }); c.stroke();
  }
  function paper(d) { c.save(); c.shadowColor = '#0004'; c.shadowBlur = 18; c.shadowOffsetY = 4; c.fillStyle = css.paper; c.fillRect(x0, y0, d.W * zoom, d.H * zoom); c.restore(); }
  function drawing(d) {
    c.setTransform(ratio * zoom, 0, 0, ratio * zoom, ratio * x0, ratio * y0); c.lineCap = c.lineJoin = 'round';
    for (const p of d.parts) { c.fillStyle = p.part === Vista.selected ? WOOD.chosen : p.part === hover ? WOOD.hover : WOOD.plain; c.fill(p.path, 'evenodd'); }
    for (const i of d.items) if (show[i.layer]) { c.strokeStyle = Fogli.LAYERS[i.layer].color; c.lineWidth = (i.layer === 'EXT' || i.layer === 'INT' ? 1.35 : 1.1) / zoom; c.stroke(i.path); }
    c.fillStyle = BRIDGE; for (const [x, y] of d.bridges) { c.beginPath(); c.arc(x, y, 3.2 / zoom, 0, 2 * Math.PI); c.fill(); }   // ponticelli, più grandi del vero per vederli
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function rulers(step) {
    c.fillStyle = css.panel; c.fillRect(0, 0, W, RULER); c.fillRect(0, 0, RULER, H);
    c.strokeStyle = css.line; c.beginPath(); c.moveTo(0, RULER + .5); c.lineTo(W, RULER + .5); c.moveTo(RULER + .5, 0); c.lineTo(RULER + .5, H); c.stroke();
    c.fillStyle = c.strokeStyle = css.mute; c.font = '10px "Segoe UI",system-ui,sans-serif'; c.textBaseline = 'top'; c.beginPath();
    const small = step / 5, label = n => String(Math.round(n * small)), long = n => n % 5 === 0, tick = n => RULER - (long(n) ? 9 : 4);
    ticks(x0, small, W, (x, n) => { c.moveTo(x, RULER); c.lineTo(x, tick(n)); if (long(n)) c.fillText(label(n), x + 3, 3); });
    ticks(y0, small, H, (y, n) => { c.moveTo(RULER, y); c.lineTo(tick(n), y); if (!long(n)) return; c.save(); c.translate(3, y - 3); c.rotate(-Math.PI / 2); c.fillText(label(n), 0, 0); c.restore(); });
    c.stroke(); c.fillStyle = css.panel; c.fillRect(0, 0, RULER, RULER);
  }
  function paint() {
    if (!W || !visible()) return; const d = sheet();
    c.setTransform(ratio, 0, 0, ratio, 0, 0); c.fillStyle = css.bg; c.fillRect(0, 0, W, H); if (!d) return;
    if (refit) { fit(); refit = false; }
    const step = STEPS.find(s => s * zoom >= 48) || 1000; grid(step); paper(d); drawing(d); rulers(step);
    $('zv').textContent = Math.round(zoom / SCREEN * 100) + '%';
  }
  function draw() { if (!queued && visible()) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } }

  /* ---- Fogli ---- */
  function prepare(S) {
    for (const d of S.docs) {
      for (const i of d.items) i.path = new Path2D(Fogli.pathData(i));
      for (const p of d.parts) p.path = new Path2D(p.rings.map(r => 'M' + r.map(v => v[0] + ' ' + v[1]).join('L') + 'Z').join(''));
    }
    shown = S; page = Math.min(page, Math.max(0, S.docs.length - 1)); if (fitted) refit = true; title(); draw();
  }
  function title() { $('sv').textContent = shown ? t('Foglio {0} di {1}', Math.min(page + 1, shown.docs.length), shown.docs.length) : ''; }
  function go(n) { page = n; if (fitted) refit = true; title(); draw(); }
  function turn(d) { if (shown) go((page + d + shown.docs.length) % shown.docs.length); }
  // il foglio su cui si trova un pezzo
  function reveal(q) { const i = shown ? shown.docs.findIndex(d => d.parts.some(p => p.part === q)) : -1; if (i >= 0 && i !== page) go(i); }
  // si ricomincia dal primo foglio; whole: anche con l'inquadratura intera
  function restart(whole) { page = 0; if (whole) fitted = true; }
  function resize(w, h, dpr) { W = w; H = h; ratio = dpr; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); if (fitted) refit = true; paint(); }
  function theme() { const s = getComputedStyle(document.documentElement); for (const k of ['bg', 'grid', 'paper', 'panel', 'line', 'mute', 'acc']) css[k] = s.getPropertyValue('--' + k).trim(); draw(); }

  const under = at => { const d = sheet(), v = toSheet(at), p = d && d.parts.find(p => Geo.inside(p.rings, v)); return p ? p.part : null; };
  function init() {
    gestures(canvas, {
      drag: (dx, dy) => { x0 += dx; y0 += dy; fitted = false; draw(); },
      pinch: (k, x, y) => zoomAt(k, x, y),
      wheel: (e, [x, y]) => zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0013)), x, y),
      tap: at => Viste.select(under(at)),
      hover(at) {
        if (!sheet()) return; const [x, y] = toSheet(at), q = under(at); $('stPos').textContent = `X ${nf(x)}  Y ${nf(y)} mm`;
        if (q !== hover) { hover = q; draw(); }
      }
    });
    App.on('sheets', prepare); App.on('empty', () => { shown = null; title(); }); App.on('language', title); App.on('theme', theme);
    $('sp').onclick = () => turn(-1); $('sn').onclick = () => turn(1);
    $('fit').onclick = () => { fit(); draw(); }; $('zi').onclick = () => zoomAt(1.3); $('zo').onclick = () => zoomAt(1 / 1.3);
  }
  return { init, show, draw, reveal, restart, resize };
})();
