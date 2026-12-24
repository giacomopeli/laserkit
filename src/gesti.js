// Puntatore su una tela: trascinare, pizzicare, rotella, clic, passaggio. Le azioni ricevono punti in pixel dentro la tela.
// actions: drag(dx, dy, alternativo), pinch(fattore, x, y, dx, dy), wheel(e, punto), tap(punto), hover(punto)
function gestures(el, actions) {
  const fingers = new Map(); let spread = 0, travel = 0, other = false;
  const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('wheel', e => { e.preventDefault(); actions.wheel(e, at(e)); }, { passive: false });
  el.addEventListener('pointerdown', e => {
    try { el.setPointerCapture(e.pointerId); } catch {}
    if (!fingers.size) { travel = 0; other = e.button > 0 || e.shiftKey; }
    fingers.set(e.pointerId, at(e)); el.classList.add('drag');
  });
  el.addEventListener('pointermove', e => {
    const now = at(e), before = fingers.get(e.pointerId); if (!before) return actions.hover && actions.hover(now);
    const dx = now[0] - before[0], dy = now[1] - before[1]; travel += Math.abs(dx) + Math.abs(dy); fingers.set(e.pointerId, now);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (spread) actions.pinch(d / spread, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dx / 2, dy / 2); spread = d;
    } else if (travel > 3) actions.drag(dx, dy, other);
  });
  const release = e => {
    if (e.type === 'pointerup' && fingers.has(e.pointerId) && fingers.size === 1 && travel < 5) actions.tap(at(e));
    fingers.delete(e.pointerId); spread = 0; if (!fingers.size) el.classList.remove('drag');
  };
  el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
}

// Cursore da 0 a 100 che comanda un valore da 0 a 1
function dial(e, f) {
  const fill = () => e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%');
  e.addEventListener('input', () => { fill(); f(e.value / 100); }); fill();
}
