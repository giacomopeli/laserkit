// Unisce librerie, motore e interfaccia in un'unica pagina: LaserKit.html
// La versione sta solo in package.json: da qui arriva a pagina, exe e README.
const fs = require('fs'), path = require('path'), { CORE, APP, read } = require('./sorgenti.js');
const root = path.join(__dirname, '..'), file = (...p) => path.join(root, ...p);
const version = JSON.parse(fs.readFileSync(file('package.json'), 'utf8')).version;

const page = read('interfaccia.html'), parts = {
  '/*__STILE__*/': read('stile.css'), '/*__TRE__*/': read('librerie', 'three.min.js'),
  '/*__MOTORE__*/': CORE.map(f => read(f)).join('\n'), '/*__VISTA__*/': read('gesti.js') + read('tendine.js') + read('calcolo.js') + read('vista3d.js') + read('lettore.js') + read('istruzioni.js') + read('pianta.js') + read('composizione.js') + read('puzzle', 'pagina.js'),
  '/*__LINGUE__*/': read('lingue.js'), '/*__APP__*/': `(() => {\n'use strict';\n${APP.map(f => read(f)).join('\n')}\n})();`, '__LICENZE__': read('librerie', 'LICENZE.txt').replace(/&/g, '&amp;').replace(/</g, '&lt;')
};
let out = page.replaceAll('__VERSIONE__', version);
for (const [k, v] of Object.entries(parts)) { if (!out.includes(k)) throw new Error(`Segnaposto ${k} assente in interfaccia.html`); out = out.replace(k, () => k.startsWith('/*') ? v.replace(/<\/script/gi, '<\\/script') : v); }
fs.writeFileSync(file('LaserKit.html'), out.replace(/\r\n/g, '\n'));

fs.writeFileSync(file('windows', 'versione.txt'), version + '\n');
fs.writeFileSync(file('windows', 'Versione.cs'), `[assembly: System.Reflection.AssemblyVersion("${version}.0")]\n`);
fs.writeFileSync(file('README.md'), fs.readFileSync(file('README.md'), 'utf8').replace(/LaserKit-\d+\.\d+\.\d+\.(exe|html)/g, `LaserKit-${version}.$1`));
console.log(`LaserKit ${version}: creato LaserKit.html (${Math.round(fs.statSync(file('LaserKit.html')).size / 1024)} KB)`);
