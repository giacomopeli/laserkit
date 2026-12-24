// Lista della spesa: che cosa serve per realizzare il modello, oltre al laser.
// Fogli, viti e colla si ricavano dal modello; il resto lo dichiara il modello in M.needs = [[nome, valori, quantità]].
// Una riga: { name, values, n, extra }. n vuoto = quanto basta; extra = facoltativo.
const Spesa = (() => {
  const round = v => Math.round(v * 100) / 100, row = (name, values = [], n = null, extra = false) => ({ name, values: values.map(v => typeof v === 'number' ? round(v) : v), n, extra });

  function sheets(M, S) {
    if (!S || !S.docs.length) return [];
    const { p } = M, whole = p.sheetOn ? [p.sheetW, p.sheetH] : [S.area.W, S.area.H];   // si compra il foglio intero, anche se la macchina ne usa una parte
    return [row('Foglio da {0} × {1} mm, spesso {2} mm', [...whole, p.T], S.docs.length)];
  }
  function fixings(M) {
    const b = M.bolt; if (!b || !b.n) return [];
    return [row('Vite {0} × {1} mm', [b.name, b.L], b.n), row('Dado {0}', [b.name], b.n)];
  }
  // la colla è indispensabile dove le lastre sono solo appoggiate; negli incastri è facoltativa
  function glue(M) {
    if (M.ruler || M.lamp && M.lamp.hand || M.parts.length < 2) return [];
    return [row('Colla da legno', [], null, !M.joints.some(j => j.type === 'glue'))];
  }
  function list(M, S) {
    const many = Fogli.many(M), times = r => ({ ...r, n: r.n && r.n * many });
    const own = (M.needs || []).filter(([, , n]) => n !== 0).map(([name, values, n]) => row(name, values, n));
    const wall = M.hang && !M.lamp ? [row('Viti e tasselli per il muro')] : [];
    return [...sheets(M, S), ...[...fixings(M), ...own, ...wall, ...glue(M)].map(times), row('Carta vetrata fine', [], null, true)];
  }
  // Puzzle: un foglio della misura del disegno, colla se c'è il fondo
  function puzzle(doc, p, T) {
    const base = p.frame && p.base; return [row('Foglio di almeno {0} × {1} mm, spesso {2} mm', [Math.ceil(doc.W), Math.ceil(doc.H), T], 1), ...(base ? [row('Colla da legno')] : []), row('Carta vetrata fine', [], null, true)];
  }
  // Testo semplice, da copiare o stampare. t: traduzione, nx: numeri
  const line = (r, t, nx) => `${r.n ? r.n + ' × ' : ''}${t(r.name, ...r.values.map(v => typeof v === 'number' ? nx(v) : v))}${r.extra ? ` (${t('facoltativo')})` : ''}`;
  return { list, puzzle, line };
})();
