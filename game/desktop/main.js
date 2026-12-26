'use strict';
/* Demiurge als Programm. Das Spiel laeuft unter app://spiel, damit Spielstaende immer am selben Ort liegen,
   egal wohin die EXE verschoben wird. Eigene Erweiterungen: Ordner "addons" neben der EXE. */
const { app, BrowserWindow, protocol, ipcMain, Menu, shell } = require('electron'), fs = require('fs'), path = require('path');
const DEV = !!require('./package.json').entwickler, ROOT = path.join(__dirname, 'spiel'), OUT = path.join(process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(app.getPath('exe')), 'addons');
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
app.setName(DEV ? 'Demiurge Entwickler' : 'Demiurge'); app.setPath('userData', process.env.DEMIURGE_DATEN || path.join(app.getPath('appData'), DEV ? 'Demiurge Entwickler' : 'Demiurge'));
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
let win = null; const klein = path.join(app.getPath('userData'), 'fenster.json');
const lies = () => { try { return JSON.parse(fs.readFileSync(klein, 'utf8')); } catch { return {}; } };
// Ordner addons/<name>/addon.js neben der EXE, dazu die mitgelieferten
function erweiterungen() {
  const L = []; try { const s = fs.readFileSync(path.join(ROOT, 'addons', 'liste.js'), 'utf8'), m = s.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').match(/\[([\s\S]*?)\]/); if (m) for (const q of m[1].matchAll(/['"]([^'"]+)['"]/g)) L.push(q[1]); } catch { /* ohne Liste geht es auch */ }
  try { for (const d of fs.readdirSync(OUT, { withFileTypes: true })) if (d.isDirectory() && fs.existsSync(path.join(OUT, d.name, 'addon.js'))) L.push('eigene/' + encodeURIComponent(d.name) + '/addon.js'); } catch { /* kein Ordner */ }
  return L;
}
function datei(url) {
  const u = new URL(url); let p = decodeURIComponent(u.pathname).replace(/^\/+/, '') || (DEV ? 'dev.html' : 'index.html'), base = ROOT; if (p.startsWith('eigene/')) { base = OUT; p = p.slice(7); }
  const f = path.resolve(base, p); return f === base || f.startsWith(base + path.sep) ? f : null;
}
function fenster() {
  const g = lies(); win = new BrowserWindow({ width: g.w || 1280, height: g.h || 760, minWidth: 640, minHeight: 480, show: false, backgroundColor: '#1a0c0a', title: app.getName(), autoHideMenuBar: true, fullscreen: !!g.voll, icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  if (g.max && !g.voll) win.maximize(); const zeig = () => { if (win && !win.isVisible()) win.show(); }; win.once('ready-to-show', zeig); ipcMain.once('bereit', zeig); setTimeout(zeig, 4000);
  win.on('page-title-updated', e => e.preventDefault()); win.on('close', () => { const [w, h] = win.getNormalBounds ? [win.getNormalBounds().width, win.getNormalBounds().height] : win.getSize(); try { fs.writeFileSync(klein, JSON.stringify({ w, h, max: win.isMaximized(), voll: win.isFullScreen() })); } catch { /* egal */ } }); win.on('closed', () => { win = null; });
  win.webContents.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11' || (k.alt && k.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } if (DEV && k.key === 'F12') win.webContents.toggleDevTools(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('app://spiel/')) e.preventDefault(); });
  win.webContents.on('render-process-gone', () => { if (win) win.reload(); }); win.loadURL('app://spiel/' + (DEV ? 'dev.html' : 'index.html'));
}
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } }); Menu.setApplicationMenu(null); ipcMain.on('addons', e => { e.returnValue = erweiterungen(); }); ipcMain.on('ende', () => { if (win) win.close(); else app.quit(); });
  app.whenReady().then(() => { protocol.handle('app', async r => { const f = datei(r.url); if (!f) return new Response('', { status: 403 }); try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': TYP[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' } }); } catch { return new Response('', { status: 404 }); } }); fenster(); });
  app.on('window-all-closed', () => app.quit());
}
