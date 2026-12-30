'use strict';
// Packt das ganze Spiel in eine einzige HTML-Datei, die per Doppelklick im Browser laeuft.
// Aufruf: node game/desktop/eine-datei.js ZIEL.html [dev]
const fs = require('fs'), path = require('path'), G = path.join(__dirname, '..'), lies = f => fs.readFileSync(path.join(G, f), 'utf8');
const css = lies('style.css').replace(/url\((['"]?)([^)'"]+)\1\)/g, (a, _, u) => /^data:/.test(u) ? a : `url(data:font/woff2;base64,${fs.readFileSync(path.join(G, u)).toString('base64')})`);
// Mitgelieferte Erweiterungen stecken als Datenadresse in der Liste
const liste = lies('addons/liste.js').replace(/'(addons\/[^']+\.js)'/g, (_, f) => `'data:text/javascript;base64,${fs.readFileSync(path.join(G, f)).toString('base64')}'`);
let h = lies(process.argv[3] === 'dev' ? 'dev.html' : 'index.html');
h = h.replace(/<link[^>]*rel="?stylesheet"?[^>]*>/, () => `<style>${css}</style>`).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>${(f === 'addons/liste.js' ? liste : lies(f)).replace(/<\/script/gi, '<\\/script')}</script>`);
if (/(src|href)="(?!data:|#)[^"]+\.(js|css|png|woff2)"/.test(h.replace(/<script>[\s\S]*?<\/script>/g, ''))) throw new Error('Es ist noch eine Datei von aussen eingebunden');
fs.writeFileSync(process.argv[2], h); console.log(process.argv[2], (h.length / 1024 | 0) + ' KB');
