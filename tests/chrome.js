// Apre pagine di prova in un browser vero (Chrome, Chromium o Edge) senza finestra e ne aspetta l'esito, in tempo reale.
// Una pagina di prova scrive il risultato in un <pre>: qui se ne restituisce il testo appena è completo.
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process'), { pathToFileURL } = require('url');
const PLACES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'];
const browser = PLACES.find(p => p && fs.existsSync(p));
if (!browser) { console.error('Nessun browser trovato: indica il percorso nella variabile CHROME'); process.exit(1); }
process.removeAllListeners('warning');   // WebSocket in Node 22 è ancora segnato come sperimentale
const pause = ms => new Promise(go => setTimeout(go, ms));

const ARGS = ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--no-default-browser-check',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--window-size=1440,900', '--remote-debugging-port=0'];

// Collegamento con la pagina: Chrome scrive la porta scelta nella cartella del profilo
async function connect(profile, alive) {
  const file = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && alive(); i++, await pause(100)) {
    if (!fs.existsSync(file)) continue;
    const port = fs.readFileSync(file, 'utf8').split('\n')[0], pages = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json()).catch(() => []);
    const page = pages.find(p => p.type === 'page' && p.url.startsWith('file:')); if (!page) continue;
    const socket = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok, ko) => { socket.onopen = ok; socket.onerror = () => ko(new Error('collegamento rifiutato')); }); return socket;
  }
  throw new Error('il browser non risponde');
}
// Manda un comando del protocollo e aspetta la risposta; a collegamento caduto la risposta è vuota
function commander(socket) {
  let count = 0; const wait = new Map();
  socket.onmessage = e => { const m = JSON.parse(e.data), f = wait.get(m.id); if (f) { wait.delete(m.id); f(m.result); } };
  socket.onclose = () => { for (const f of wait.values()) f(undefined); wait.clear(); };
  return (method, params = {}) => new Promise(ok => { if (socket.readyState !== 1) return ok(undefined); wait.set(++count, ok); socket.send(JSON.stringify({ id: count, method, params })); });
}

// Un gruppo di pagine: al massimo atOnce browser insieme. ends: testo che segna la fine (vuoto: basta che il <pre> ci sia)
function group(atOnce = 3) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'laserkit-')), queue = []; let free = atOnce;
  const next = () => { while (free && queue.length) { free--; queue.shift()().finally(() => { free++; next(); }); } };
  async function open(name, html, { id = 'OUT', ends = '', seconds = 600 }) {
    const file = path.join(folder, name + '.html'), profile = path.join(folder, name); fs.writeFileSync(file, html);
    let running = true; const child = spawn(browser, [...ARGS, '--user-data-dir=' + profile, pathToFileURL(file).href], { stdio: 'ignore' }), closed = new Promise(ok => child.on('exit', () => { running = false; ok(); }));
    const limit = Date.now() + seconds * 1000, expression = `(e => e && e.textContent)(document.getElementById('${id}'))`; let last = '', send = null;
    try {
      send = commander(await connect(profile, () => running));
      const read = async () => { const r = await send('Runtime.evaluate', { expression, returnByValue: true }); return r && r.result && r.result.value; };
      while (running && Date.now() < limit) { last = await read() || last; if (last && last.includes(ends)) return last; await pause(150); }
      if (last) return last; throw new Error(running ? 'tempo scaduto' : 'browser chiuso');
    } finally {                                  // chiuso con garbo, Chrome libera la cartella del profilo
      if (send) send('Browser.close'); await Promise.race([closed, pause(4000)]); 
      try { if (running) child.kill(); } catch {}   // si stava già chiudendo da solo
    }
  }
  return {
    run: (name, html, o = {}) => new Promise((ok, ko) => { queue.push(() => open(name, html, o).then(ok, ko)); next(); }),
    close() { try { fs.rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {} }
  };
}
module.exports = { group };
