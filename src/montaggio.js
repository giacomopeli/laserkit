// Montaggio animato: dai passi delle istruzioni a una linea del tempo. Dice, a ogni istante, dove si trova ogni pezzo.
// Un pezzo arriva lungo la sua direzione; i gruppi montati a parte si formano accanto al modello e poi vanno al loro posto.
const Montaggio = (() => {
  const V = Kit.v3, ONE = .9, CROWD = 3.6, REST = .45;   // secondi: un pezzo, un passo con tanti pezzi, pausa fra due passi
  const ease = k => k * k * (3 - 2 * k), HOME = [0, 0, 0];

  function timeline(M) {
    const far = M.unit * .6, asides = places(M), legs = new Map(M.parts.map(q => [q, []])), steps = []; let clock = 0;
    const add = (q, start, end, path) => legs.get(q).push({ start, end, path });
    const groups = {};                           // pezzi già montati a parte, per gruppo
    for (const s of M.steps) {
      const n = s.items.length, every = Math.min(ONE, (CROWD + n * .04) / n), begin = clock; let end = clock;
      s.items.forEach((item, i) => {
        const { part, dir, bench, bring, near } = item, start = begin + i * every, away = V.mul(dir, -far);
        let path = [away, HOME], long = ONE, moving = [part];
        if (bench) { const side = asides[bench]; path = [V.add(side, V.mul(away, .5)), side]; (groups[bench] ||= []).push(part); }
        else if (bring) { path = [asides[bring], away, HOME]; long = ONE * 2; moving = groups[bring] || [part]; }
        else if (near) { const inside = V.mul(dir, -near); path = [V.add(inside, [0, far, 0]), inside, HOME]; long = ONE * 1.6; }   // prima cala dentro, poi si allarga
        for (const q of moving) add(q, start, start + long, path); end = Math.max(end, start + long);
      });
      steps.push({ title: s.title, args: s.args, text: s.text, start: begin, end }); clock = end + REST;
    }
    return { steps, length: steps.length ? steps[steps.length - 1].end : 0, legs, stage: stage(M, asides) };
  }

  // Posto di ogni gruppo montato a parte: a destra del modello, a terra, in file profonde quanto il modello o poco più
  function places(M) {
    const names = {}, all = extent(M.parts), gap = M.unit * .15, out = {}, room = Math.max(M.unit * 1.2, all[2][1] - all[2][0]); let left = all[0][1] + gap, depth = 0, wide = 0;
    for (const s of M.steps) for (const i of s.items) if (i.bench) (names[i.bench] ||= []).push(i.part);
    for (const k in names) {
      const b = extent(names[k]), deep = b[2][1] - b[2][0]; if (depth && depth + deep > room) { left += wide + gap; depth = wide = 0; }
      out[k] = [left - b[0][0], all[1][0] - b[1][0], all[2][1] - b[2][1] - depth]; depth += deep + gap; wide = Math.max(wide, b[0][1] - b[0][0]);
    }
    return out;
  }
  const extent = parts => [0, 1, 2].map(i => [Math.min(...parts.map(q => q.box3[i][0])), Math.max(...parts.map(q => q.box3[i][1]))]);
  // spazio da inquadrare: il modello finito e i gruppi a parte
  function stage(M, asides) {
    const boxes = [extent(M.parts)];
    for (const s of M.steps) for (const { part, bench } of s.items) if (bench) boxes.push(part.box3.map((b, i) => b.map(v => v + asides[bench][i])));
    return boxes;
  }

  // Dove si trova il pezzo all'istante t: null se non è ancora comparso, altrimenti { move, moving }
  function where(line, q, t) {
    const l = line.legs.get(q); let now = null; for (const leg of l) if (leg.start <= t) now = leg; if (!now) return null;
    const k = Math.min(1, (t - now.start) / (now.end - now.start)), n = now.path.length - 1, i = Math.min(n - 1, Math.floor(k * n)), u = ease(k * n - i);
    return { move: V.add(V.mul(now.path[i], 1 - u), V.mul(now.path[i + 1], u)), moving: k < 1 };
  }
  // passo in corso all'istante t
  const stepAt = (line, t) => { let n = 0; line.steps.forEach((s, i) => { if (s.start <= t + 1e-6) n = i; }); return n; };
  return { timeline, where, stepAt };
})();
