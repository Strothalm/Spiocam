'use strict';
// Verbindet sich mit der laufenden EXE: Lauf 1 beginnt ein Spiel, Lauf 2 prueft, ob der Spielstand noch da ist.
const [port, lauf, bild] = process.argv.slice(2), zz = m => new Promise(r => setTimeout(r, m));
(async () => {
  let l = null; for (let i = 0; i < 45 && !l; i++) { await zz(1000); try { l = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x => x.type === 'page'); } catch { /* startet noch */ } }
  if (!l) throw new Error('keine Verbindung zum Spiel'); await zz(2500);
  const w = new WebSocket(l.webSocketDebuggerUrl), o = {}; let n = 0; await new Promise((r, j) => { w.onopen = r; w.onerror = () => j(new Error('Verbindung abgelehnt')); });
  w.onmessage = m => { const d = JSON.parse(m.data); if (o[d.id]) o[d.id](d); }; const c = (method, params) => new Promise(r => { o[++n] = r; w.send(JSON.stringify({ id: n, method, params })); });
  const ev = async x => { const r = (await c('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
  const s = await ev('({ort:location.href,titel:document.title,programm:typeof demiurge,staende:Slots.all().filter(Boolean).length,erweiterungen:Addons.all().map(a=>a.name+(a.fehler||"")),breite:innerWidth,hoehe:innerHeight})'); console.log(JSON.stringify(s));
  if (s.programm !== 'object') throw new Error('Verbindung zum Programm fehlt');
  if (lauf === '1') { await ev("[...document.querySelectorAll('button')].find(b=>/Neues Spiel|New game/.test(b.textContent)).click()"); await zz(400); await ev("UI.kit.A['m-go'](),1"); await zz(9000); console.log('Bilder je Sekunde', await ev('new Promise(r=>{let n=0;const t=performance.now(),f=()=>{n++;performance.now()-t<3000?requestAnimationFrame(f):r(Math.round(n/3))};requestAnimationFrame(f)})')); }
  else if (s.staende < 1) throw new Error('Spielstand ist weg');
  const r = await c('Page.captureScreenshot', { format: 'png' }); require('fs').writeFileSync(bild, Buffer.from(r.result.data, 'base64')); process.exit(0);
})().catch(e => { console.log('FEHLER', e.message); process.exit(1); });
