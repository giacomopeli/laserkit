// Lettore del montaggio animato: barra sotto la vista 3D con riproduzione, passi e cursore.
// view: una vista di createView; root: elemento in cui disegnare la barra; t: traduzione; on(aperto): avviso a chi lo ospita
function createPlayer({ view, root, t, on }) {
  const SPEEDS = [.5, 1, 2, 4], ICONS = {
    prev: '<path d="M4 3v10M13 3L6 8l7 5z"/>', next: '<path d="M12 3v10M3 3l7 5-7 5z"/>', play: '<path d="M4 3l9 5-9 5z"/>',
    pause: '<path d="M5 3v10M11 3v10"/>', close: '<path d="M4 4l8 8M12 4l-8 8"/>'
  };
  let line = null, model = null, time = 0, playing = false, last = 0, speed = 1, step = -1;
  const el = k => root.querySelector(`[data-p="${k}"]`), svg = k => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${ICONS[k]}</svg>`;
  const button = (k, name) => `<button type="button" class="btn ico" data-p="${k}" title="${t(name)}" aria-label="${t(name)}">${svg(k)}</button>`;

  function draw() {
    root.innerHTML = `<div class="row">${button('prev', 'Passo precedente')}${button('play', 'Riproduci o ferma')}${button('next', 'Passo successivo')}` +
      `<input type="range" data-p="bar" min="0" max="1000" value="0" aria-label="${t('Avanzamento del montaggio')}">` +
      `<button type="button" class="btn" data-p="speed" title="${t('Velocità')}"></button>${button('close', 'Chiudi il montaggio')}</div><p data-p="text" aria-live="polite"></p>`;
    step = -1;
  }
  // porta la vista all'istante scelto e aggiorna la barra
  function show() {
    view.animate(q => Montaggio.where(line, q, time));
    const bar = el('bar'); bar.value = line.length ? time / line.length * 1000 : 0; bar.style.setProperty('--p', bar.value / 10 + '%');
    const now = Montaggio.stepAt(line, time); if (now === step) return; step = now; const s = line.steps[now];
    el('text').innerHTML = `<b>${t('Passo {0} di {1}', now + 1, line.steps.length)}: ${t(s.title, ...s.args)}</b> ${t(s.text)}`;
  }
  function tick(now) {
    if (!playing || !line) return;
    time = Math.min(line.length, time + (now - last) / 1000 * speed); last = now; show();
    if (time >= line.length) play(false); else requestAnimationFrame(tick);
  }
  function play(yes) {
    playing = yes; el('play').innerHTML = svg(yes ? 'pause' : 'play'); if (!yes) return;
    if (time >= line.length) time = 0; last = performance.now(); requestAnimationFrame(tick);
  }
  function seek(s) { time = Math.min(line.length, Math.max(0, s)); show(); }
  // avanti: finisce il passo in corso, o il prossimo; indietro: torna a com'era alla fine di quello prima
  function jump(d) {
    const ends = [0, ...line.steps.map(s => s.end)], near = .01; play(false);
    seek(d > 0 ? ends.find(e => e > time + near) ?? line.length : ends.filter(e => e < time - near).pop() ?? 0);
  }

  function open(M) {
    model = M; line = Montaggio.timeline(M); time = 0; draw(); el('speed').textContent = speed + '×'; root.hidden = false; on(true); view.stage(line.stage); show(); play(true);
  }
  function close() { if (!line) return; playing = false; line = model = null; root.hidden = true; view.animate(null); on(false); }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !line) return;
    if (b.dataset.p === 'speed') { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; b.textContent = speed + '×'; return; }
    ({ prev: () => jump(-1), next: () => jump(1), play: () => play(!playing), close })[b.dataset.p]();
  });
  root.addEventListener('input', e => { if (line) { play(false); seek(e.target.value / 1000 * line.length); } });
  root.hidden = true;
  return {
    open, close, get active() { return !!line; }, toggle: () => play(!playing),
    // si può animare solo ciò che ha almeno due pezzi e dei passi
    can: M => !!M && M.parts.length > 1 && !!M.steps && M.steps.length > 0,
    language() { if (line) { draw(); el('speed').textContent = speed + '×'; el('play').innerHTML = svg(playing ? 'pause' : 'play'); show(); } }
  };
}
