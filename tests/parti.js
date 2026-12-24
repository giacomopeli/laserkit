// Divide una serie di prove in processi paralleli. Nel processo principale lancia le parti, somma gli esiti e restituisce null;
// in ogni parte restituisce { mine(i): il caso numero i tocca a questa parte, first: esegue anche i controlli singoli, end(prove, fallite, lento, nome) }.
const { spawn } = require('child_process'), os = require('os');
module.exports = (file, title) => {
  if (process.env.PARTE) { const [i, n] = process.env.PARTE.split('/').map(Number); return { mine: k => k % n === i, first: !i, end(done, bad, slow, name) { process.stdout.write('#' + JSON.stringify([done, bad, slow, name]) + '\n', () => process.exit(bad ? 1 : 0)); } }; }
  const n = Math.max(1, Math.min(4, os.cpus().length >> 1)); let left = n, done = 0, bad = 0, slow = 0, name = '';
  for (let i = 0; i < n; i++) {
    let out = ''; const p = spawn(process.execPath, [file, ...process.argv.slice(2)], { env: { ...process.env, PARTE: i + '/' + n } }); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
    p.on('close', c => {
      const m = out.match(/^#(\[.*\])$/m); process.stdout.write(out.replace(/^#\[.*\]\n?/m, '')); if (m) { const [d, b, s, k] = JSON.parse(m[1]); done += d; bad += b; if (s > slow) { slow = s; name = k; } } else { bad++; console.log(`KO parte ${i + 1} interrotta (codice ${c})`); }
      if (--left) return; console.log(`${title}: ${done} prove, ` + (bad ? `${bad} fallite` : 'tutte superate') + `; la più lenta ${Math.round(slow)} ms, ${name.slice(0, 70)}`); process.exit(bad ? 1 : 0);
    });
  }
  return null;
};
