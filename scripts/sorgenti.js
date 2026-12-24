// Elenco ordinato dei sorgenti: serve alla build e ai test, così il codice provato è quello pubblicato.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'src'), read = (...p) => fs.readFileSync(path.join(src, ...p), 'utf8');
const models = fs.readdirSync(path.join(src, 'modelli')).filter(f => f.endsWith('.js') && f !== 'base.js').sort((a, b) => (b === 'trex.js') - (a === 'trex.js') || a.localeCompare(b));
const shapes = fs.readdirSync(path.join(src, 'sagome')).filter(f => f.endsWith('.js')).sort();
const CORE = ['librerie/clipper.min.js', 'geometria.js', 'testo.js', 'incastri.js', 'modelli/base.js', 'flessibile.js', 'scatole.js', 'carrozzeria.js', 'quadrupedi.js', 'monumenti.js', 'lampade.js', 'libreria.js', 'caratteri.js', ...shapes.map(f => 'sagome/' + f), 'tracciato.js', ...models.map(m => 'modelli/' + m), 'progetto.js', 'ponticelli.js', 'fogli.js', 'spesa.js', 'solidi.js', 'montaggio.js', 'trasferimento.js', 'puzzle/motore.js', 'puzzle/solido.js'];
// Interfaccia: ogni modulo usa quelli elencati prima, e gli altri solo dopo l'avvio
const APP = ['stato', 'lingua', 'pannello', 'figure', 'ricalcolo', 'controlli', 'foglio', 'viste', 'dialogo', 'archivio', 'esporta', 'pagine', 'progetti', 'menu', 'avvio'].map(f => `app/${f}.js`);
// Motore utilizzabile da Node, senza interfaccia
function load() {
  const code = CORE.filter(f => fs.existsSync(path.join(src, f))).map(f => read(f)).join('\n');
  return new Function('self', 'navigator', code + '\n;return { Montaggio, Flessibile: typeof Flessibile === "undefined" ? null : Flessibile, Ponticelli: typeof Ponticelli === "undefined" ? null : Ponticelli, Spesa: typeof Spesa === "undefined" ? null : Spesa, PuzzleSolido, Progetto, Trasferimento, Geo, Testo, Kit, Modelli, Scatole, Griglia, Fette, Libreria, Tracciato, Quadro, Mandala, Lampade: typeof Lampade === "undefined" ? null : Lampade, Caratteri: typeof Caratteri === "undefined" ? null : Caratteri, Core, Fogli: typeof Fogli === "undefined" ? null : Fogli, Solidi: typeof Solidi === "undefined" ? null : Solidi };')(globalThis, { userAgent: 'node' });
}
module.exports = { CORE, APP, read, load };
