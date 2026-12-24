// Crea la cartella site/ per GitHub Pages: l'applicazione con i tag per i motori
// di ricerca, le pagine di presentazione, l'immagine di anteprima e la sitemap.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'site'), BASE = 'https://giacomopeli.github.io/laserkit/';
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const write = (p, s) => { const f = path.join(out, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('Testo atteso una volta sola: ' + a); return s.replace(a, () => b); };

let app = read('LaserKit.html');
const icon = app.match(/<link rel="icon"[^\n]*>/)[0];
app = swap(app, '<title>LaserKit</title>', '<title>LaserKit: free generator of boxes, models and lamps for laser cutting (SVG, DXF)</title>\n' + read('sito', 'head.html').trim());
app = swap(app, '<h3>Credits</h3>', '<h3>About</h3>\n  <p><a href="about/">What LaserKit does</a></p>\n  <h3>Credits</h3>');
app = swap(app, '<h3>Crediti</h3>', '<h3>Informazioni</h3>\n  <p><a href="info/">Che cosa fa LaserKit</a></p>\n  <h3>Crediti</h3>');
app = swap(app, '<body data-mode="3d">', '<body data-mode="3d">\n<noscript><p>LaserKit needs JavaScript. <a href="about/">About LaserKit</a> · <a href="info/">Informazioni in italiano</a></p></noscript>');
write('index.html', app);

const pages = [
  { path: 'about/', file: 'about.html', lang: 'en', otherPath: 'info/', otherLang: 'it', otherName: 'Italiano', title: 'Free generator of laser-cut boxes, models and lamps | LaserKit',
    description: 'Design boxes, slot-together models, lamps, layered pictures, rulers and puzzles for your laser cutter. Free online tool with 3D preview and SVG or DXF export.' },
  { path: 'info/', file: 'info.html', lang: 'it', otherPath: 'about/', otherLang: 'en', otherName: 'English', title: 'Generatore gratuito di scatole, modellini e lampade per taglio laser | LaserKit',
    description: 'Progetta scatole, modellini a incastro, lampade, quadri a strati, righelli e puzzle per il taglio laser. Gratuito e online, con anteprima 3D ed esportazione SVG o DXF.' }];
for (const p of pages) {
  const v = { ...p, base: BASE, icon, content: read('sito', p.file).trim() };
  write(p.path + 'index.html', read('sito', 'pagina.html').replace(/\{\{(\w+)\}\}/g, (_, k) => v[k]));
}
fs.copyFileSync(path.join(root, 'sito', 'preview.png'), path.join(out, 'preview.png'));
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  ['', ...pages.map(p => p.path)].map(p => `  <url><loc>${BASE}${p}</loc></url>\n`).join('') + '</urlset>\n');
console.log('Sito creato in site/');
