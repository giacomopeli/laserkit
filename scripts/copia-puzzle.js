// Copia il motore dei puzzle da Puzzlaser, che resta l'originale: src/puzzle/motore.js non si modifica mai a mano.
// Uso: node scripts/copia-puzzle.js "cartella di Puzzlaser"
const fs = require('fs'), path = require('path'), from = process.argv[2];
if (!from) { console.error('Indica la cartella di Puzzlaser'); process.exit(1); }
const code = fs.readFileSync(path.join(from, 'src', 'core.js'), 'utf8').replace(/\r\n/g, '\n'), { version } = JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8')), to = path.join(__dirname, '..', 'src', 'puzzle', 'motore.js');
const head = `// Motore di Puzzlaser ${version}, copiato da scripts/copia-puzzle.js: le correzioni si fanno là, non qui.\n`, same = fs.existsSync(to) && fs.readFileSync(to, 'utf8') === head + code;
fs.writeFileSync(to, head + code); console.log(same ? `Motore di Puzzlaser ${version}: già aggiornato` : `Motore di Puzzlaser ${version} copiato: esegui la build e le prove`);
