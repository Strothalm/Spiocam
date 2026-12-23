// Beispiel-Erweiterung: ein neues Material, eine neue Welt am Sternentor, eine Aufgabe und die englischen Texte dazu.
Addons.add({
  id: 'bernsteinkueste', name: 'Bernsteinküste', d: 'Kleine Beispiel-Erweiterung: eine Welt aus Harz und Meer mit eigenem Material.', standardAus: true,
  start(api) {
    api.material('bernstein', { n: 'Bernstein', r: .5, e: 7, icon: 'gem', c: ['#e08a1e', '#ffe0a0', '#7a3a08'] });
    api.welt('kueste', { n: 'Bernsteinküste', b: 'inseln', lv: 7, kern: 1, res: ['bernstein', 'holz', 'gold'], mobs: ['kaefer', 'garde'], task: { kill: 12 }, d: 'Das Meer rollt träge wie Honig. In jedem Stein schläft etwas Kleines.', sieg: 'Die Bernsteinküste ist sicher.' });
    api.geschichte([{ age: 7, w: 'Dr. Yuna Sato', x: 7, t: ['Ein neues Zeichen auf der Karte, {N}. Es riecht nach Harz. Fragen Sie nicht, wie eine Karte riechen kann.'], g: 'Sichere die Bernsteinküste', need: { g: 'free', w: 'kueste' }, r: 7 }]);
    api.sprache('en', null, { 'Bernsteinküste': 'Amber Coast', 'Kleine Beispiel-Erweiterung: eine Welt aus Harz und Meer mit eigenem Material.': 'Small sample expansion: a world of resin and sea with its own material.', Bernstein: 'Amber', 'Das Meer rollt träge wie Honig. In jedem Stein schläft etwas Kleines.': 'The sea rolls slow as honey. Something small sleeps in every stone.', 'Die Bernsteinküste ist sicher.': 'The Amber Coast is safe.', 'Ein neues Zeichen auf der Karte, {N}. Es riecht nach Harz. Fragen Sie nicht, wie eine Karte riechen kann.': 'A new sign on the map, {N}. It smells of resin. Do not ask how a map can smell.', 'Sichere die Bernsteinküste': 'Secure the Amber Coast' });
  },
});
