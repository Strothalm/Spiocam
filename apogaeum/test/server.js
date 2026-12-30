// Servertest: Rechte, Speicherung, Schutz. Aufruf: node test/server.js
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), W = require('../spiel/node_modules/ws'), A = require('assert');
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'apo-')), PORT = 3999; let P; const nap = t => new Promise(r => setTimeout(r, t));
const up = async () => { P = spawn(process.execPath, [path.join(__dirname, '../spiel/server.js')], { env: { ...process.env, PORT, DATA_DIR: D }, stdio: 'inherit' }); await nap(500); }, down = async () => { P.kill('SIGTERM'); await new Promise(r => P.on('exit', r)); };
function cl(token, name, origin = 'http://127.0.0.1:' + PORT) { return new Promise((res, rej) => { const w = new W('ws://127.0.0.1:' + PORT + '/ws', { origin }), c = { w, log: [], s: (t, o = {}) => { w.send(JSON.stringify({ t, ...o })); return nap(60); } }; w.on('error', rej); w.on('open', () => w.send(JSON.stringify({ t: 'hello', token, name }))); w.on('message', d => { const m = JSON.parse(d); c.log.push(m); if (m.t === 'project') c.p = m.p; if (m.t === 'error') c.e = m.text; if (m.t === 'welcome') { c.me = m; res(c); } }); }); }
(async () => {
  await up(); await A.rejects(cl('', 'x', 'https://boese.example')); let a = await cl('', 'Ann'), b = await cl('', 'Bob'), z = await cl('', 'Zoe');
  await a.s('create', { mission: 's1', name: 'T', rank: 1 }); const code = a.p.code; await b.s('join', { code }); await a.s('role', { role: 'tanks' }); await b.s('role', { role: 'engine' });
  await b.s('role', { role: 'tanks' }); A(/vergeben/.test(b.e)); await b.s('set', { task: 'FG', raw: '1' }); A(/anderen Rolle/.test(b.e)); A(!a.p.ans.FG);
  await a.s('set', { task: 'FG', raw: 'm*g' }); await a.s('ok', { task: 'FG', val: 1 }); A(/jemand anderes/.test(a.e)); await b.s('ok', { task: 'FG', val: 1 }); A(a.p.ok.FG); await a.s('set', { task: 'FG', raw: 'm*g*1' }); A(!a.p.ok.FG);
  await a.s('launch'); A(/freigegeben/.test(a.e)); await a.s('set', { task: '__proto__', raw: '1' }); await a.s('role', { role: '__proto__' }); await z.s('set', { task: 'FG', raw: '9' }); A.equal(a.p.ans.FG.raw, 'm*g*1');
  a.w.send('kein json'); a.w.send('[]'); a.w.send('{"t":"constructor"}'); await nap(100); A.equal(a.w.readyState, 1); A(!JSON.stringify(b.p).includes(a.me.token));
  await b.s('stars', { stars: { s1: [1, 0, 0], boese: [1] } }); await a.s('chat', { text: 'x'.repeat(900) }); A.equal(b.p.chat.pop().text.length, 400);
  for (const u of ['/../server.js', '/%2e%2e/server.js', '/..%2fserver.js', '/package.json']) { const st = await new Promise(r => require('http').get({ host: '127.0.0.1', port: PORT, path: u }, x => { x.resume(); r(x.statusCode); })); A.equal(st, 404, u); }
  await down(); await up(); const c = await cl(a.me.token, ''), d = await cl(b.me.token, ''); A.equal(c.me.name, 'Ann'); A.equal(c.me.list[0].code, code); A.deepEqual(d.me.stars, { s1: [1, 0, 0] }); await c.s('join', { code }); A.equal(c.p.ans.FG.raw, 'm*g*1');
  for (let i = 0; i < 200; i++) c.w.send('{"t":"list"}'); await nap(300); A.notEqual(c.w.readyState, 1); await down(); (fs.rmSync || fs.rmdirSync)(D, { recursive: true }); console.log('Servertest bestanden'); process.exit(0);
})().catch(e => { console.error(e); P && P.kill(); process.exit(1); });
