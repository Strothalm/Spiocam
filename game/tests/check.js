// node game/tests/check.js : prueft, dass jedes Material, jeder Zweig und jede Quest wirklich erreichbar ist.
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['data', 'story', 'world', 'worlds'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const out = vm.runInContext(src + `;(() => {
  const err = [], has = new Set(), line = { sied: 0, natur: 0, berg: 0, hand: 0, wiss: 0, ener: -1, raum: -1 }, lv = {}, gear = { tool: 0, weapon: 0, armor: 0 }, seen = {};
  for (const e in MATS) for (const r in MATS[e]) if (!RES[r]) err.push('unbekannt ' + r);
  const ok = c => Object.keys(c).every(r => has.has(r)); let ch = true, rounds = 0;
  while (ch && rounds++ < 6000) { ch = false; const alter = zeitVon(line), mx = l => Math.min(line[l], alter); const add = r => { if (!has.has(r)) { has.add(r); ch = true; } };
    ['baum', 'stein', 'busch', 'schilf', 'lehm', 'sand', 'kalk', 'quarz', 'oelq', 'rune'].forEach(k => gear.tool >= NODES[k].tier && add(NODES[k].res)); add('feuerstein'); add('fell');
    DEPTH.forEach(d => d && gear.tool >= d.tier && Object.keys(d.ores).forEach(add));
    for (const d in DEST) { const D = DEST[d]; if (!seen[d] && (lv[D.via] || 0) >= D.pl && ok(fuelCost(d)) && (D.via === 'tor' || [0, 1, 2].every(i => ok(partCost(d, i))))) { seen[d] = 1; ch = true; } if (seen[d]) D.res.forEach(r => gear.tool >= NODES[r].tier && add(r)); }
    for (const r in RECIPES) if (lv[REFINER[r]] && RES[r].e <= Math.max(2, Math.min(line.hand, alter)) && ok(RECIPES[r])) add(r);
    for (const t in BUILD) if (t !== 'zentrum' && mx(BUILD[t].line) >= BUILD[t].u && (lv[t] || 0) < maxLevel(t, mx(BUILD[t].line)) && ok(levelCost(t, (lv[t] || 0) + 1))) { lv[t] = (lv[t] || 0) + 1; ch = true; }
    for (const g in gear) if (lv.werkstatt && gear[g] < 12 && gear[g] <= Math.min(line.hand, alter) && ok(gearCost(g, gear[g] + 1))) { gear[g]++; ch = true; }
    for (const l in line) { const s = line[l]; if (s >= 11 || !ok(lineCost(l, s))) continue; if (s < 0) { if (Object.entries(LINES[l].need).every(([k, v]) => line[k] >= v)) { line[l] = LINES[l].start; ch = true; } continue; }
      if (s > zeitVon(line)) continue; const mastered = l === 'hand' ? gear.tool > s : l === 'berg' && s === 0 ? gear.tool > 0 : Object.keys(BUILD).some(t => BUILD[t].line === l && t !== 'zentrum' && !BUILD[t].maxL && BUILD[t].u <= s && (lv[t] || 0) >= (s - BUILD[t].u) * LV + 3); if (mastered) { line[l]++; ch = true; } } }
  { const w = Object.values(line).filter(s => s >= 0); if (zeitVon(line) !== 11) err.push('Letztes Zeitalter nie erreicht: ' + zeitVon(line)); }
  for (const r in RES) if (!has.has(r) && r !== 'relikt' && r !== 'sonnenerz' && !Object.values(WELT).some(w => w.res.includes(r))) err.push('Material nie erreichbar: ' + r); for (const l in line) if (line[l] < 11) err.push('Zweig haengt: ' + l + ' ' + line[l]);
  for (const t in BUILD) if (t !== 'zentrum' && (lv[t] || 0) < maxLevel(t, 11)) err.push('Gebaeude haengt: ' + t + ' ' + lv[t]); for (const g in gear) if (gear[g] < 12) err.push('Ausruestung haengt: ' + g); for (const d in DEST) if (!seen[d]) err.push('Ziel nie erreichbar: ' + d);
  STORY.forEach((q, i) => { const n = q.need; if (n.b && n.l > maxLevel(n.b, 11)) err.push('Quest ' + i); if (n.line && n.l < 0) err.push('Quest ' + i); });
  // Welten: alle Rohstoffe und Hoehlen muessen vorkommen
  for (const s of [1, 77, 4242, 99999, 123456789, 1999999999]) { const m = genEarth(s), c = {}; m.o.forEach(n => n && (c[n.k] = (c[n.k] || 0) + 1)); for (const k of ['baum', 'stein', 'busch', 'schilf', 'lehm', 'sand', 'kalk', 'quarz', 'oelq', 'rune']) if ((c[k] || 0) < 8) err.push('Welt ' + s + ': nur ' + (c[k] || 0) + ' ' + k); const caves = m.f.filter(f => f.t === 'cave').length; if (caves < 6) err.push('Welt ' + s + ': nur ' + caves + ' Hoehlen'); for (const d in DEST) { const p = genPlanet(s, d); for (const r of DEST[d].res) if (p.o.filter(n => n && n.k === r).length < 15) err.push('Welt ' + s + ' ' + d + ': zu wenig ' + r); } }
  // Fremde Welten, Sektoren, Torgeschichte: jede Angabe muss es wirklich geben
  for (const id in WELT) { const w = WELT[id]; for (const r of w.res) if (!RES[r]) err.push('Welt ' + id + ': Material ' + r); for (const k of [].concat(w.mobs, w.boss || [], w.mini || [])) if (!MOBINFO[k]) err.push('Welt ' + id + ': Gegner ' + k); if (!BIOM[w.b]) err.push('Welt ' + id + ': Landschaft ' + w.b);
    for (const s of [3, 4711, 88888888]) { const m = genWelt(s, id, {}, []), G0 = [m.gx, m.gy + 3], see = new Set([G0[1] * m.w + G0[0]]), q = [G0]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = Y * m.w + X; if (X < 0 || Y < 0 || X >= m.w || Y >= m.h || see.has(k) || SOLID.has(m.g[k])) continue; see.add(k); q.push([X, Y]); } } if (!m.o.some(o => o && o.k === 'sonnenerz')) err.push('Welt ' + id + ': kein Sonnenerz'); if (see.size < 1500) err.push('Welt ' + id + ' ' + s + ': nur ' + see.size + ' Felder vom Tor aus erreichbar'); } }
  for (const q of GSTORY) if (q.need.w && !WELT[q.need.w] && !ROOMS[q.need.w] && !SECTORS.some(x => x.id === q.need.w)) err.push('Torgeschichte: Ziel ' + q.need.w); for (const x of SECTORS) for (const k of [x.w, x.w2]) if (k && typeof k === 'string' && !SHIPS[k] && !MOBINFO[k]) err.push('Sektor ' + x.id + ': ' + k);
  return { err, info: Object.keys(WELT).length + ' Welten, ' + SECTORS.length + ' Sektoren, ' + Object.keys(RES).length + ' Materialien, ' + Object.keys(BUILD).length + ' Gebaeude, ' + STORY.length + ' Quests' };
})()`, vm.createContext({ Math, console }));
console.log(out.info); if (out.err.length) { console.error(out.err.join('\n')); process.exit(1); } console.log('Alles erreichbar.');
