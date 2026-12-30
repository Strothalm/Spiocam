'use strict';
// Apogäum-Server: liefert das Spiel aus, gleicht Projekte live ab und speichert sie als JSON-Dateien.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const WebSocket = require('ws');
const PORT = +(process.env.PORT || 3040), HOST = process.env.HOST || '127.0.0.1', DATA = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data')), PUB = path.join(__dirname, 'public');
const PD = path.join(DATA, 'projekte'), UD = path.join(DATA, 'spieler'); fs.mkdirSync(PD, { recursive: true }); fs.mkdirSync(UD, { recursive: true });
const MAX_PROJECTS = 2000, MAX_USERS = 20000, MAX_MEMBERS = 4, ROLES = ['engine', 'tanks', 'path', 'landing'];
const TASKS = { s1: 'FG F v h', s2: 'tb v1 h1 tF', s3: 've2 mp2 dv1 mp1', s4: 'r vK dv tb T', s5: 'a dv1 tT phi dv2', s6: 'a hZ vZ tb mT', s7: 'B A vE s hZ hO', base: 'mTL hZ vK dvT phi dvB mT3 dv2 mT2 mT1 F1 tb1' };
const TROLE = { s1: 'tanks engine path landing', s2: 'engine path tanks landing', s3: 'engine tanks path tanks', s4: 'path path tanks engine landing', s5: 'tanks engine path path landing', s6: 'engine landing path engine tanks', s7: 'engine tanks path path landing landing', base: 'landing landing path path path path tanks engine tanks tanks engine engine' };
for (const k in TASKS) { TASKS[k] = TASKS[k].split(' '); TROLE[k] = TROLE[k].split(' '); }

/* ── Speicher ── */
const projects = new Map(), users = new Map(), dirty = new Set();
const file = (d, id) => path.join(d, id + '.json');
for (const f of fs.readdirSync(PD)) if (/^[A-Z2-9]{6}\.json$/.test(f)) { try { const p = JSON.parse(fs.readFileSync(path.join(PD, f), 'utf8')); projects.set(p.code, p); } catch (e) { console.error('Projekt unlesbar, wird übersprungen:', f); } }
for (const f of fs.readdirSync(UD)) if (/^[a-f0-9]{64}\.json$/.test(f)) { try { users.set(f.slice(0, 64), JSON.parse(fs.readFileSync(path.join(UD, f), 'utf8'))); } catch (e) { console.error('Spielstand unlesbar, wird übersprungen:', f); } }
function write(f, o) { const t = f + '.tmp', h = fs.openSync(t, 'w', 0o600); try { fs.writeSync(h, JSON.stringify(o)); fs.fsyncSync(h); } finally { fs.closeSync(h); } fs.renameSync(t, f); }
function flush() { for (const k of [...dirty]) { const id = k.slice(2), p = k[0] === 'p'; const o = (p ? projects : users).get(id); try { if (o) write(file(p ? PD : UD, id), o); dirty.delete(k); } catch (e) { console.error('Speichern fehlgeschlagen:', e.message); } } }
setInterval(flush, 700);
const hash = t => crypto.createHash('sha256').update(t).digest('hex'), AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rid = n => [...crypto.randomBytes(n)].map(b => AB[b % 32]).join('');
const pid = uid => uid.slice(0, 12); // öffentliche Kennung, verrät den Spielstand-Code nicht

/* ── Dateien ausliefern ── */
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json' }, cache = new Map();
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
const server = http.createServer((q, r) => {
  let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch (e) { r.writeHead(400); return r.end(); }
  if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405); return r.end(); }
  if (u === '/health') { r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end(JSON.stringify({ ok: true, online: wss.clients.size, projekte: projects.size })); }
  if (u === '/') u = '/index.html'; const f = path.normalize(path.join(PUB, u)), ext = path.extname(f).slice(1);
  if (!f.startsWith(PUB + path.sep) || !MIME[ext] || u.includes('\0')) { r.writeHead(404); return r.end('Nicht gefunden'); }
  let c = cache.get(f); const send = () => { const gz = c.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || ''), H = { 'Content-Type': MIME[ext], 'ETag': c.tag, 'Cache-Control': /jpg|woff2/.test(ext) ? 'public, max-age=604800' : 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': CSP, 'Vary': 'Accept-Encoding' }; if (q.headers['if-none-match'] === c.tag) { r.writeHead(304, H); return r.end(); } const b = gz ? c.gz : c.raw; if (gz) H['Content-Encoding'] = 'gzip'; H['Content-Length'] = b.length; r.writeHead(200, H); r.end(q.method === 'HEAD' ? undefined : b); };
  if (c) return send(); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end('Nicht gefunden'); } c = { raw: b, tag: '"' + hash(b).slice(0, 20) + '"', gz: /jpg|woff2/.test(ext) ? null : zlib.gzipSync(b, { level: 9 }) }; cache.set(f, c); send(); });
});

/* ── Live-Verbindung ── */
const wss = new WebSocket.Server({ noServer: true, maxPayload: 16 * 1024 });
server.on('upgrade', (q, s, h) => { let ok = false; try { ok = new URL(q.headers.origin).host === q.headers.host; } catch (e) { } if (q.url !== '/ws' || !ok || wss.clients.size > 300) { s.write('HTTP/1.1 403 Forbidden\r\n\r\n'); return s.destroy(); } wss.handleUpgrade(q, s, h, w => wss.emit('connection', w, q)); });
const str = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n) : '';
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const online = (p, m) => { for (const w of wss.clients) if (w.uid === m && w.code === p.code && w.readyState === 1) return true; return false; };
const view = p => ({ code: p.code, name: p.name, mission: p.mission, rank: p.rank, seed: p.seed, rev: p.rev, members: p.members.map(m => ({ id: pid(m.uid), name: m.name, on: online(p, m.uid) })), roles: ROLES.reduce((o, r) => { o[r] = p.roles[r] ? pid(p.roles[r]) : null; return o; }, {}), ans: p.ans, ok: p.ok, chat: p.chat, flights: p.flights });
const send = (w, o) => { if (w.readyState === 1) w.send(JSON.stringify(o)); };
function push(p, save) { if (save !== false) { p.rev++; p.changed = Date.now(); dirty.add('p:' + p.code); } const v = JSON.stringify({ t: 'project', p: view(p) }); for (const w of wss.clients) if (w.code === p.code && w.readyState === 1) w.send(v); }
const mine = uid => [...projects.values()].filter(p => p.members.some(m => m.uid === uid)).sort((a, b) => b.changed - a.changed).slice(0, 50).map(p => ({ code: p.code, name: p.name, mission: p.mission, rank: p.rank, changed: p.changed, members: p.members.map(m => m.name), flights: p.flights.length, done: p.flights.some(f => f.ok), filled: Object.keys(p.ans).length, total: TASKS[p.mission].length }));
const say = (p, text) => { p.chat.push({ sys: 1, text, at: Date.now() }); p.chat = p.chat.slice(-60); };
const made = new Map(); // Erstell-Bremse je Spieler und Adresse
function throttle(k, n, ms) { const now = Date.now(), a = (made.get(k) || []).filter(t => now - t < ms); if (a.length >= n) return false; a.push(now); made.set(k, a); if (made.size > 5000) made.clear(); return true; }

const H = {
  hello(w, m) {
    let tok = str(m.token, 40).toUpperCase().replace(/[^A-Z2-9]/g, ''), uid = tok.length === 16 ? hash(tok) : null, u = uid && users.get(uid);
    if (m.load && !u) return send(w, { t: 'error', text: 'Diesen Spielstand-Code gibt es nicht.', load: 1 });
    if (!u) { if (users.size >= MAX_USERS || !throttle('u' + w.ip, 60, 36e5)) return send(w, { t: 'error', text: 'Gerade können keine neuen Spielstände angelegt werden.' }); if (!uid || users.has(uid)) { tok = rid(16); uid = hash(tok); } u = { name: '', stars: {}, made: Date.now() }; users.set(uid, u); }
    leave(w); w.uid = uid; const n = str(m.name, 20); if (n && !m.load) u.name = n; if (m.stars && !m.load) merge(u, m.stars); dirty.add('u:' + uid); send(w, { t: 'welcome', token: tok, id: pid(uid), name: u.name, stars: u.stars, list: mine(uid) });
  },
  name(w, m) { const u = users.get(w.uid), n = str(m.name, 20); if (!n) return; u.name = n; dirty.add('u:' + w.uid); for (const p of projects.values()) { const x = p.members.find(q => q.uid === w.uid); if (x && x.name !== n) { x.name = n; push(p); } } },
  stars(w, m) { merge(users.get(w.uid), m.stars); dirty.add('u:' + w.uid); },
  list(w) { send(w, { t: 'list', list: mine(w.uid) }); },
  create(w, m) {
    if (!own(TASKS, m.mission)) return; if (projects.size >= MAX_PROJECTS) return send(w, { t: 'error', text: 'Der Server hat die Höchstzahl an Projekten erreicht.' }); if (!throttle('p' + w.uid, 20, 36e5) || !throttle('q' + w.ip, 60, 36e5)) return send(w, { t: 'error', text: 'Zu viele neue Projekte. Warte ein bisschen.' });
    let code; do code = rid(6); while (projects.has(code)); const u = users.get(w.uid); const p = { code, name: str(m.name, 40) || 'Unser Projekt', mission: m.mission, rank: [1, 2, 3].includes(m.rank) ? m.rank : 1, seed: crypto.randomBytes(4).readUInt32LE(0), rev: 0, members: [{ uid: w.uid, name: u.name || 'Gast' }], roles: {}, ans: {}, ok: {}, chat: [], flights: [], made: Date.now(), changed: Date.now() }; projects.set(code, p); say(p, (u.name || 'Gast') + ' hat das Projekt angelegt.'); leave(w); w.code = code; push(p);
  },
  join(w, m) {
    const p = projects.get(str(m.code, 12).toUpperCase().replace(/[^A-Z2-9]/g, '')); if (!p) { if (!throttle('j' + w.ip, 40, 6e5)) { w.close(); return; } return send(w, { t: 'error', text: 'Diesen Projektcode gibt es nicht.', join: 1 }); }
    const u = users.get(w.uid); if (!p.members.some(x => x.uid === w.uid)) { if (p.members.length >= MAX_MEMBERS) return send(w, { t: 'error', text: 'Das Projekt ist mit 4 Personen voll.', join: 1 }); p.members.push({ uid: w.uid, name: u.name || 'Gast' }); say(p, (u.name || 'Gast') + ' ist dabei.'); leave(w); w.code = p.code; push(p); } else { leave(w); w.code = p.code; push(p, false); }
  },
  leave(w) { leave(w); send(w, { t: 'left', list: mine(w.uid) }); },
  quit(w) { const p = cur(w); if (!p) return; const me = p.members.find(x => x.uid === w.uid); p.members = p.members.filter(x => x.uid !== w.uid); for (const r of ROLES) if (p.roles[r] === w.uid) delete p.roles[r]; if (!p.members.length) { projects.delete(p.code); dirty.delete('p:' + p.code); try { fs.unlinkSync(file(PD, p.code)); } catch (e) { } } else say(p, me.name + ' hat das Projekt verlassen.'); for (const x of wss.clients) if (x.uid === w.uid && x.code === p.code) x.code = null; if (p.members.length) push(p); send(w, { t: 'left', list: mine(w.uid) }); },
  role(w, m) { const p = cur(w); if (!p || !ROLES.includes(m.role)) return; const h = p.roles[m.role]; if (h === w.uid) delete p.roles[m.role]; else if (!h || !online(p, h)) p.roles[m.role] = w.uid; else return send(w, { t: 'error', text: 'Diese Rolle ist schon vergeben.' }); push(p); },
  set(w, m) { const p = cur(w); if (!p) return; const i = TASKS[p.mission].indexOf(m.task); if (i < 0) return; if (p.roles[TROLE[p.mission][i]] !== w.uid) return send(w, { t: 'error', text: 'Dieses Feld gehört zu einer anderen Rolle.' }); const raw = str(m.raw, 300); if ((p.ans[m.task] || {}).raw === raw) return; if (raw) p.ans[m.task] = { raw, by: pid(w.uid) }; else delete p.ans[m.task]; delete p.ok[m.task]; push(p); },
  ok(w, m) { const p = cur(w); if (!p || !TASKS[p.mission].includes(m.task) || !p.ans[m.task]) return; if (p.ok[m.task] && m.off) { delete p.ok[m.task]; return push(p); } if (typeof m.val !== 'number' || !isFinite(m.val)) return; const others = p.members.some(x => x.uid !== w.uid && online(p, x.uid)); if (others && p.ans[m.task].by === pid(w.uid)) return send(w, { t: 'error', text: 'Deine eigene Rechnung muss jemand anderes freigeben.' }); p.ok[m.task] = { by: pid(w.uid), val: m.val }; push(p); },
  chat(w, m) { const p = cur(w), text = str(m.text, 400); if (!p || !text) return; p.chat.push({ by: pid(w.uid), name: users.get(w.uid).name || 'Gast', text, at: Date.now() }); p.chat = p.chat.slice(-60); push(p); },
  launch(w) { const p = cur(w); if (!p || p.launching > Date.now()) return; if (!TASKS[p.mission].every(t => p.ans[t] && p.ok[t])) return send(w, { t: 'error', text: 'Vor dem Start müssen alle Werte freigegeben sein.' }); p.launching = Date.now() + 5000; const ans = {}; for (const t of TASKS[p.mission]) ans[t] = p.ans[t].raw; const n = (p.flights.length ? p.flights[p.flights.length - 1].n : 0) + 1; p.flights.push({ n, at: Date.now(), by: users.get(w.uid).name || 'Gast', ans, seed: p.seed, ok: null, title: '' }); p.flights = p.flights.slice(-12); say(p, 'Start Nummer ' + n + '.'); push(p); for (const x of wss.clients) if (x.code === p.code) send(x, { t: 'launch', n, ans, seed: p.seed, wait: 3600 }); },
  result(w, m) { const p = cur(w), f = p && p.flights.find(x => x.n === m.n); if (!f || f.ok !== null) return; f.ok = m.ok === true; f.title = str(m.title, 60); say(p, 'Ergebnis: ' + f.title + '.'); push(p); },
  reset(w, m) { const p = cur(w); if (!p) return; p.ans = {}; p.ok = {}; p.seed = crypto.randomBytes(4).readUInt32LE(0); if ([1, 2, 3].includes(m.rank)) p.rank = m.rank; say(p, (users.get(w.uid).name || 'Gast') + ' hat neue Zahlen geholt.'); push(p); },
};
const cur = w => { const p = w.code && projects.get(w.code); return p && p.members.some(x => x.uid === w.uid) ? p : null; };
function leave(w) { const p = w.code && projects.get(w.code); w.code = null; if (p) push(p, false); }
function merge(u, s) { if (!s || typeof s !== 'object') return; for (const k in TASKS) if (own(s, k) && Array.isArray(s[k])) { const a = u.stars[k] || [0, 0, 0]; u.stars[k] = a.map((x, i) => x || (s[k][i] ? 1 : 0)); } }
wss.on('connection', (w, q) => {
  w.ip = String(q.headers['x-real-ip'] || q.socket.remoteAddress).slice(0, 60); w.alive = true; w.tok = 40; w.last = Date.now(); w.on('pong', () => { w.alive = true; });
  w.on('message', d => { const now = Date.now(); w.tok = Math.min(40, w.tok + (now - w.last) * .015); w.last = now; if (--w.tok < 0) return w.close(1008, 'zu viele Nachrichten'); let m; try { m = JSON.parse(d.toString()); } catch (e) { return; } if (!m || typeof m !== 'object' || typeof m.t !== 'string' || !own(H, m.t)) return; if (m.t !== 'hello' && !w.uid) return; try { H[m.t](w, m); } catch (e) { console.error('Fehler bei', m.t, e); } });
  w.on('close', () => leave(w)); w.on('error', () => { });
});
setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 25000);
function stop() { flush(); process.exit(dirty.size ? 1 : 0); } process.on('SIGTERM', stop); process.on('SIGINT', stop);
server.listen(PORT, HOST, () => console.log('Apogäum läuft auf http://' + HOST + ':' + PORT + ' – Daten in ' + DATA));
