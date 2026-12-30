# Punktbilder für die Wand

Hier entstehen `haupt/punkte.txt` und `haupt/punkte-klein.txt`. Der Server lädt diesen Ordner nicht.

1. `szenen.js` baut die 28 Modelle mit three.js 0.170 (`maske.txt` sind die Umrisse der Kontinente, Natural Earth, gemeinfrei).
2. `node gib.js TEIL VON` gibt sie als GLB nach `bl-ein/`.
3. `python blender.py TEIL VON` rendert sie mit Blender (`pip install bpy==4.5.18`, Python 3.11) nach `bl-aus/`.
4. `python punkte.py` und `python punkte.py klein` machen daraus die Punkte (braucht OpenEXR, numpy, pillow, scipy).

Danach in `index.html` und `wand.js` die Zahl hinter `?v=` erhöhen.
