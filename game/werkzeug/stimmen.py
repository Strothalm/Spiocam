"""Nimmt die Sprechzeilen mit der freien Sprach-KI Supertonic 3 auf und packt sie nach game/stimmen/.

Braucht: pip install sherpa-onnx sherpa-onnx-core numpy soundfile, dazu ffmpeg.
Modell (OpenRAIL-M, Supertone Inc.) und Spracherkennung zum Gegenpruefen:
  github.com/k2-fsa/sherpa-onnx, Release tts-models: sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2
  github.com/k2-fsa/sherpa-onnx, Release asr-models: sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2
Aufruf: python stimmen.py ZEILEN.json MODELLORDNER ERKENNERORDNER ARBEITSORDNER SPRACHE TEIL TEILE   nimmt auf (Teile laufen nebeneinander)
        python stimmen.py packen ZEILEN.json ARBEITSORDNER ZIELORDNER
"""
import difflib, hashlib, json, os, re, struct, subprocess, sys

# Sprecherin (0 bis 4), Tempo, Tonhoehe, Klang
RAUM = 'aecho=0.8:0.5:45|80:0.22|0.12'
WER = {
    'Ura': (2, .9, .93, ''), 'Orla': (1, 1, 1.02, ''), 'Kora': (4, .97, 1, ''), 'Ada': (0, 1.06, 1.03, ''), 'Dr. Yuna Sato': (3, 1, 1, ''),
    'Runa': (4, 1, 1.07, ''), 'Sahira': (0, .93, .94, ''), 'Sato-KI': (3, .96, 1.05, 'aecho=0.8:0.7:12|19:0.3|0.2,highpass=f=180'), 'Hochfürstin Morvath': (2, .88, .84, RAUM),
}
# Name und Ort kann niemand vorher aufnehmen: Gesprochen wird der Satz ohne sie, im Bild steht er mit
ERSATZ = {'de': [('Bau ein Zelt.', 'Baue ein Zelt.'), ('Führe {S}, bis', 'Führe unser Dorf, bis'), ('Kepler-442b, 1.200', 'Kepler vier vier zwei b, zwölfhundert'), ('1.200', 'Zwölfhundert'), ('Typ 1', 'Typ eins')],
          'en': [('Lead {S} until', 'Lead our village until'), ('Kepler-442b, 1,200', 'Kepler four four two b, twelve hundred'), ('1,200', 'Twelve hundred'), ('Type 1', 'Type one')]}


def gesprochen(t, l):
    for a, b in ERSATZ[l]:
        t = t.replace(a, b)
    t = re.sub(r'^\{N\}, (.)', lambda m: m[1].upper(), t)
    t = re.sub(r'([.!?] )\{N\}, (.)', lambda m: m[1] + m[2].upper(), t)
    t = re.sub(r',? \{N\}', '', t)
    t = re.sub('[„“”«»]', '', t).replace('–', ',').replace('? … ', '? ').replace(' … ', '... ')
    assert '{' not in t, t
    return t


def name(l, w, k):
    return hashlib.sha1(f'{l}|{w}|{k}'.encode()).hexdigest()[:16] + '.ogg'


def aufnehmen(zeilen, modell, erkenner, ordner, l, teil, teile):
    import numpy as np, sherpa_onnx as so, soundfile as sf
    c = so.OfflineTtsConfig(); s = c.model.supertonic; c.model.num_threads = 1
    s.duration_predictor, s.text_encoder, s.vector_estimator, s.vocoder = [f'{modell}/{x}.int8.onnx' for x in ('duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder')]
    s.tts_json, s.unicode_indexer, s.voice_style = modell + '/tts.json', modell + '/unicode_indexer.bin', modell + '/voice.bin'
    tts = so.OfflineTts(c)
    ohr = so.OfflineRecognizer.from_transducer(encoder=erkenner + '/encoder.int8.onnx', decoder=erkenner + '/decoder.int8.onnx', joiner=erkenner + '/joiner.int8.onnx', tokens=erkenner + '/tokens.txt', num_threads=1, model_type='nemo_transducer')
    glatt = lambda t: re.sub(r'[^\w ]', '', t.lower().replace('-', ' ')).split()
    for i, (w, k, t) in enumerate(zeilen[l]):
        ziel = f'{ordner}/{name(l, w, k)}'
        if i % teile != teil or os.path.exists(ziel):
            continue
        sid, tempo, ton, klang = WER[w]; text = gesprochen(t, l); best = None
        for versuch in range(7):
            g = so.GenerationConfig(); g.sid = sid; g.speed = tempo / ton * (1 + (versuch + 1) // 2 * (.03 if versuch % 2 else -.03)); g.num_steps = 20 + 2 * versuch; g.extra = {'lang': l}
            a = tts.generate(text, g); x = np.array(a.samples, dtype=np.float32); r = ohr.create_stream(); r.accept_waveform(a.sample_rate, x); ohr.decode_stream(r)
            guete = difflib.SequenceMatcher(None, ''.join(glatt(text)), ''.join(glatt(r.result.text))).ratio()
            if best is None or guete > best[0]:
                best = (guete, x, a.sample_rate, r.result.text)
            if guete > .985:
                break
        roh = ziel + '.wav'; sf.write(roh, best[1], best[2])
        # Tonhoehe aendern (das Tempo wurde oben schon ausgeglichen), Stille kuerzen, Lautheit angleichen
        f = [f'asetrate={int(best[2] * ton)}', 'aresample=48000', 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.03', 'areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.12,areverse', *([klang] if klang else []), 'loudnorm=I=-18:TP=-2:LRA=7', 'aresample=48000']
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', roh, '-af', ','.join(f), '-ac', '1', '-c:a', 'libopus', '-b:a', '36k', '-application', 'voip', ziel], check=True); os.remove(roh)
        print(f'{best[0]:.3f} {l} {w}: {text}' + ('' if best[0] > .985 else f'\n      gehoert: {best[3]}'), flush=True)


def packen(zeilen, ordner, ziel):
    for l in zeilen:
        v, teile, n = {}, [], 0
        for w, k, _ in zeilen[l]:
            if f'{w}|{k}' in v:
                continue
            d = open(f'{ordner}/{name(l, w, k)}', 'rb').read(); v[f'{w}|{k}'] = [n, len(d)]; teile.append(d); n += len(d)
        j = json.dumps(v, ensure_ascii=False, separators=(',', ':')).encode()
        with open(f'{ziel}/{l}.bin', 'wb') as f:
            f.write(struct.pack('<I', len(j)) + j + b''.join(teile))
        print(l, len(v), 'Aufnahmen', n // 1024, 'KB')


if __name__ == '__main__':
    if sys.argv[1] == 'packen':
        packen(json.load(open(sys.argv[2])), *sys.argv[3:5])
    else:
        aufnehmen(json.load(open(sys.argv[1])), *sys.argv[2:6], int(sys.argv[6]), int(sys.argv[7]))
