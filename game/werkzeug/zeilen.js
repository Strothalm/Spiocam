// Sammelt alle Saetze, die eine der sprechenden Figuren sagt. Aufruf: node game/werkzeug/zeilen.js > zeilen.json (braucht Playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), G = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + G + '/index.html'); await p.waitForFunction(() => typeof STORY !== 'undefined' && document.querySelector('#start button'));
  const films = fs.readFileSync(G + '/js/films.js', 'utf8'), season = fs.readFileSync(G + '/js/season.js', 'utf8'), L = [];
  for (const m of films.matchAll(/wer: '([^']+)'[^\n]*?sub: (\[\[.*?\]\]),\n/g)) for (const [t, x] of eval(m[2])) if (x) L.push([m[1], x]);
  for (const m of season.matchAll(/tell\(\d+, '[^']+', (\[[^\]]*\])/g)) for (const x of eval(m[1])) L.push(['Ura', x]);
  for (const [w, x] of await p.evaluate(() => [...STORY, ...GSTORY].filter(q => Stimme.WER[q.w]).flatMap(q => q.t.map(x => [q.w, x])))) L.push([w, x]);
  L.push(['Orla', 'Ich bin Orla, Uras Enkelin. Schön, dass du da bist.']);
  const out = {}; for (const l of ['de', 'en']) { await p.evaluate(l => { Opt.set('lang', l); Lang.use(l); }, l); out[l] = await p.evaluate(L => L.map(([w, x]) => [w, x, tr(x)]), L); }
  console.log(JSON.stringify(out)); await b.close();
})();
