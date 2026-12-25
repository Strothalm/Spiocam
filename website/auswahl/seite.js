{
  /* Links Strothalm aus lauter Punkten, rechts TheOrbs Welt aus Pixeln (welt.js). Die Grenze folgt der Maus,
     beim Antippen fuellt eine Haelfte den Bildschirm und geht in die Seite der Person ueber. */
  const wurzel = document.documentElement, $ = s => document.querySelector(s), st = $('#st'), orb = $('#orb-seite'), welt = $('#welt'), cv = $('#punkte'), ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  let B, Q, hoch, pos = ruhig ? .5 : 1.12, tempo = 0, ueber = 0, wahl = 0, wahlT = 0, T = 0, mx = 0, my = 0, zx = 0, zy = 0;
  const mass = () => { B = innerWidth; Q = innerHeight; hoch = B <= Q; }; mass();

  /* ---- Die Kante: Pixel loesen sich auf. Schraeg am PC, fast waagerecht auf dem Handy. ---- */
  const BAND = 30, LANG = 128, maske = quer => { const m = document.createElement('canvas'), g = m.getContext('2d'); m.width = quer ? BAND : LANG; m.height = quer ? LANG : BAND; let z = 7; const zuf = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < BAND; i++) for (let k = 0; k < LANG; k++) if (zuf() > (i / BAND) ** .8) g.fillRect(quer ? i : k, quer ? k : i, 1, 1); return m; };
  const MQ = maske(true), MH = maske(false), schraeg = () => hoch ? .05 : .13;
  self.WELT = {
    schnell: false, get grenze() { return pos; },
    nach(c, W, H, S, t) {
      const p = pos, o = t * 7 | 0, r = Math.max(0, Math.min(1, p)); let tx = 0, ty = 0; if (hoch) ty = Math.round(H * r * .7); else tx = Math.round(W * r / 2);
      welt.style.transform = `translate(${tx * S}px,${ty * S}px)`; c.globalCompositeOperation = 'destination-out';
      if (hoch) for (let x = 0; x < W; x++) { const e = H * (p + (x / W - .5) * -schraeg()) + Math.sin(x * .09 + t) * 1.6 - ty | 0; if (e < -BAND) continue; if (e > 12) c.fillRect(x, 0, 1, e - 12); c.drawImage(MH, (x + o) % LANG, 0, 1, BAND, x, e - 12, 1, BAND); }
      else for (let y = 0; y < H; y++) { const e = W * (p + (.5 - y / H) * schraeg()) + Math.sin(y * .07 + t) * 1.8 - tx | 0; if (e < -BAND) continue; if (e > 12) c.fillRect(0, y, e - 12, 1); c.drawImage(MQ, 0, (y + o) % LANG, BAND, 1, e - 12, y, BAND, 1); }
      c.globalCompositeOperation = 'source-over';
    },
  };

  /* ---- Strothalm: tausende Punkte bilden Logo, Drohne und Rakete ---- */
  const gl = cv.getContext('webgl', { alpha: false, antialias: false }); let male = () => { };
  function formen(N) {
    let z = 11; const zuf = () => (z = z * 16807 % 2147483647) / 2147483647, A = [], D = [], R = [];
    // Logo: ein Raster aus dem Zeichen selbst, in fuenf Schichten hintereinander
    { const F = 2, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = 562 / F; c.height = 360 / F; g.setTransform(1 / F, 0, 0, 1 / F, -146 / F, -354 / F); g.lineWidth = 64.4; for (const p of document.querySelectorAll('#st svg path')) g.stroke(new Path2D(p.getAttribute('d'))); const d = g.getImageData(0, 0, c.width, c.height).data, an = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height && d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120; let s = 9.2; for (; ; s *= .97) { A.length = 0; for (let l = 0; l < 5; l++) for (let y = 390 - 32.2 + s / 2 - 4, j = 0; y < 716; y += s, j++) for (let x = 146 + (j % 2) * s / 2; x < 710; x += s) { const u = (x - 146) / F, v = (y - 354) / F; if (!an(u, v)) continue; const rand = !an(u - s / F, v) || !an(u + s / F, v) || !an(u, v - s / F) || !an(u, v + s / F); if (l && l < 4 && !rand) continue; A.push([(x - 427) / 360, -(y - 534) / 360, .1 - l * .05, 0]); } if (A.length > N * .93 || s < 3) break; } while (A.length > N) A.splice(zuf() * A.length | 0, 1); }
    // Drohne: Koerper, Arme, vier Ringe und Propeller (w=1 dreht sich)
    const kasten = (n, x, y, z0, a, b, c) => { for (let i = 0; i < n; i++) { const f = zuf() * 3 | 0, q = [zuf() * 2 - 1, zuf() * 2 - 1, zuf() * 2 - 1]; q[f] = Math.sign(q[f]); D.push([x + q[0] * a, y + q[1] * b, z0 + q[2] * c, 0]); } };
    kasten(N * .1, 0, .02, 0, .15, .055, .27); kasten(N * .06, 0, .125, -.02, .085, .04, .17);
    for (let i = 0; i < N * .04; i++) { const a = zuf() * 6.283, b = Math.acos(zuf() * 2 - 1); D.push([Math.sin(b) * Math.cos(a) * .075, .06 + Math.cos(b) * .075, .3 + Math.sin(b) * Math.sin(a) * .06, 0]); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const X = sx * .56, Z = sz * .46; for (let i = 0; i < N * .04; i++) { const u = zuf(), a = zuf() * 6.283; D.push([X * u + Math.cos(a) * .022, .015 + Math.sin(a) * .022, Z * u + Math.cos(a) * .022, 0]); } for (let i = 0; i < N * .02; i++) { const a = zuf() * 6.283; D.push([X + Math.cos(a) * .045, zuf() * .11, Z + Math.sin(a) * .045, 0]); }
      const n = N * .075 | 0; for (let i = 0; i < n; i++) { const a = i / n * 6.283 * 3, k = i * 3 / n | 0; D.push([X + Math.cos(a) * .36, .06 + k * .035, Z + Math.sin(a) * .36, 0]); } for (let i = 0; i < N * .055; i++) { const k = i % 3, l = .04 + zuf() * .29, a = k * 2.094 + (zuf() - .5) * .16; D.push([X + Math.cos(a) * l, .12 + (zuf() - .5) * .012, Z + Math.sin(a) * l, 1]); }
    }
    // Rakete: Ringe aus Punkten, Fluegel, Fenster, Feuer (w=2 stroemt)
    const prof = y => y > .2 ? .19 * Math.sqrt(Math.max(0, 1 - ((y - .2) / .5) ** 2)) : .19 - Math.max(0, -.25 - y) * .22; for (let j = 0; j < 64; j++) { const y = -.42 + j / 63 * 1.12, r = prof(y), n = Math.max(1, Math.round(r / .19 * N * .0085)); for (let i = 0; i < n; i++) { const a = (i + j % 2 / 2) / n * 6.283; if (Math.hypot(Math.sin(a) * r, y - .24) < .075 && Math.cos(a) > 0) continue; R.push([Math.sin(a) * r, y, Math.cos(a) * r, 0]); } }
    for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; R.push([Math.cos(a) * .085, .24 + Math.sin(a) * .085, .185, 0]); } for (let f = 0; f < 4; f++) for (let i = 0; i < N * .035; i++) { const u = zuf(), v = zuf(), a = f * 1.5708 + .785, l = .15 + u * .22; R.push([Math.sin(a) * l, -.12 - u * .32 - v * .24 * (1 - u * .35), Math.cos(a) * l, 0]); }
    while (R.length < N) { const a = zuf() * 6.283, l = Math.sqrt(zuf()) * .13; R.push([Math.cos(a) * l, -.44, Math.sin(a) * l, 2]); }
    const voll = L => { const n = L.length; while (L.length < N) L.push(L[zuf() * n | 0]); for (let i = N - 1; i > 0; i--) { const j = zuf() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }; voll(A); voll(D); voll(R);
    const F = new Float32Array(N * 16); for (let i = 0; i < N; i++) { F.set(A[i], i * 16); F.set(D[i], i * 16 + 4); F.set(R[i], i * 16 + 8); F.set([zuf(), zuf(), zuf(), zuf()], i * 16 + 12); } return F;
  }
  function punkte() {
    const N = hoch ? 5200 : 8200, G = [120, 44], bau = (v, f) => { const p = gl.createProgram(); for (const [a, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, 'precision mediump float;varying float h;varying float g;void main(){float d=length(gl_PointCoord-.5)*g;gl_FragColor=vec4(vec3(1.),h*clamp(g*.5-d,0.,1.));}']]) { const s = gl.createShader(a); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
    const P = bau(`attribute vec4 a,b,c,r;uniform vec3 von,nach;uniform vec2 bild,mitte,dreh;uniform vec4 maus;uniform float k,t,skala,wirr,zoom,dpr,see;uniform vec2 ziel;varying float h,g;
mat2 d2(float w){float x=cos(w),y=sin(w);return mat2(x,y,-y,x);}
vec3 dro(){vec3 p=b.xyz;if(b.w>.5){vec2 m=sign(p.xz)*vec2(.56,.46);p.xz=m+d2(t*17.*sign(p.x*p.z))*(p.xz-m);}p.y+=sin(t*2.1)*.02;p.yz=d2(.62)*p.yz;return p*1.02;}
vec3 rak(){vec3 p=c.xyz;if(c.w>1.5){float q=fract(r.x+t*1.7);p.xz*=(1.-q*.8);p.y-=q*.42;p.xz+=.02*vec2(sin(t*30.+r.y*40.),cos(t*27.+r.z*40.));}p.xz=d2(t*.7)*p.xz;p.y-=.05;p.xy=d2(-.5)*p.xy;return p*.98;}
vec3 form(vec3 w){vec3 p=a.xyz*w.x;if(w.y>.0)p+=dro()*w.y;if(w.z>.0)p+=rak()*w.z;return p;}
void main(){float e=clamp(k*1.7-r.x*.7,0.,1.);e=e*e*(3.-2.*e);vec3 z=normalize(r.yzw-.5),p=mix(form(von),form(nach),e);float f=sin(3.1416*e);p+=z*f*(.12+r.x*.4);p.xz=d2(f*1.1)*p.xz;
 float q=clamp(wirr*1.6-r.x*.6,0.,1.);q=q*q;p+=z*q*(1.6+r.y*2.6);p.xz=d2(q*2.4)*p.xz;p+=.004*sin(t*vec3(1.3,1.7,1.1)+r.xyz*40.);p.xy-=ziel;
 p.xz=d2(dreh.x)*p.xz;p.yz=d2(dreh.y)*p.yz;float w=3.1/max(.02,3.1-zoom-p.z);vec2 x=p.xy*vec2(1.,-1.)*w*skala;
 vec2 s=mitte+x;vec2 m=s-maus.xy;float n=exp(-dot(m,m)/(maus.z*maus.z))*maus.w;s+=m*n*.75;if(see>0.){s.y=2.*see-s.y;s.y=see+(s.y-see)*.62;s.x+=sin(s.y*.09+t*2.)*(s.y-see)*.05;}
 g=clamp(skala*.0135*w*(1.+n*.5)*(1.+q),1.2,170.)*dpr+1.;h=(.42+.58*smoothstep(-.35,.25,p.z))*(1.-q*.75)*smoothstep(.0,.35,3.1-zoom-p.z);if(see>0.)h*=.2*step(see,s.y)*(1.-smoothstep(0.,skala*.8,s.y-see));
 gl_Position=vec4(s/bild*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=g;}`);
    // Das Meer aus Punkten darunter
    const M = bau(`attribute vec2 i;uniform vec2 bild,mitte;uniform vec4 maus;uniform float t,see,dpr,an;varying float h,g;
void main(){float z=1.+pow(i.y/${G[1]}.,1.7)*15.;float x=(i.x/${G[0]}.-.5)*max(bild.x,1100.)*2.6*sqrt(z)*.62;float l=(bild.y-see)*1.04;
 float w=sin(x*.006+t*.9+z*1.1)*.5+sin(z*1.9-t*1.3+x*.003)*.5;vec2 s=vec2(mitte.x+x/z,see+l/z*(1.-w*.16));vec2 m=(s-maus.xy)*vec2(1.,2.);float n=exp(-dot(m,m)/(maus.z*maus.z*1.6))*maus.w;s.y-=n*14.;
 g=(1.1+(3.2+w*1.7)/pow(z,.62)+n*2.5)*dpr+1.;h=an*(.2+.36*(w*.5+.5)+n*.6)*smoothstep(17.,7.,z);gl_Position=vec4(s/bild*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=g;}`);
    const F = formen(N), I = new Float32Array(G[0] * G[1] * 2); for (let j = 0, n = 0; j < G[1]; j++) for (let i = 0; i < G[0]; i++) { I[n++] = i + j % 2 / 2; I[n++] = j; }
    const pF = gl.createBuffer(), pI = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pF); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, pI); gl.bufferData(gl.ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(.0392, .0392, .0392, 1);
    let dpr, grenze = 2, lahm = 0, zahl = 0; const gr = () => { dpr = Math.min(devicePixelRatio || 1, grenze); cv.width = Math.round(B * dpr); cv.height = Math.round(Q * dpr); gl.viewport(0, 0, cv.width, cv.height); }; gr(); addEventListener('resize', gr);
    const setze = (p, n, g, w, o) => { const i = gl.getAttribLocation(p, n); if (i < 0) return; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, g, gl.FLOAT, false, w, o); };
    /* Logo, Drohne, Logo, Rakete. Wer Strothalm waehlt, sieht wieder das Logo. */
    const FOLGE = [0, 1, 0, 2], DAUER = [5.2, 5, 4.2, 5], eins = i => [0, 1, 2].map(j => +(i === j)), art = i => [[.32, 0], [.7, .1], [.25, .05]][i]; let nr = 0, seit = 1.6, von = 0, nach = 0, k = 1, wd = 0;
    male = (t, dt) => {
      if (!ruhig) { if (wahl && nach) { von = nach; nach = 0; k = 0; nr = 0; } if (!wahl && t - seit > DAUER[nr]) { nr = (nr + 1) % 4; von = nach; nach = FOLGE[nr]; k = 0; seit = t; } k = Math.min(1, k + dt / (wahl ? .55 : 1.5)); }
      const p = clamp(pos), RB = hoch ? B : B * p, RH = hoch ? Q * p : Q, skala = Math.min(RH * .37, RB * .4) * (1 + .06 * (ueber < 0)), cx = hoch ? B / 2 : B * p / 2, cy = hoch ? RH * .54 : Q * .42, see = hoch ? Q * p * .84 : Q * .7, zu = wahl < 0 ? weich(.35, 1.25, wahlT) : 0;
      const e = weich(0, 1, k), a = art(von), b = art(nach); wd = t; const dreh = [Math.sin(wd * .55) * (a[0] + (b[0] - a[0]) * e) * (1 - zu) + zx * .35, a[1] + (b[1] - a[1]) * e + zy * .16 + Math.sin(wd * .4) * .05], wirr = ruhig ? 0 : 1 - weich(.1, 2, t);
      /* Zu langsam? Dann groeber zeichnen. */
      if (!ruhig && grenze > 1 && ++zahl) { if (dt > .03) lahm++; if (zahl > 60) { if (lahm > 30) { grenze = 1; gr(); } zahl = lahm = 0; } }
      gl.clear(gl.COLOR_BUFFER_BIT); const maus = [mausX, mausY, Math.min(B, Q) * .13, mausDa * (1 - zu)];
      gl.useProgram(M.p); gl.bindBuffer(gl.ARRAY_BUFFER, pI); for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); setze(M.p, 'i', 2, 0, 0); let U = M.u; gl.uniform2f(U.bild, B, Q); gl.uniform2f(U.mitte, cx, cy); gl.uniform4f(U.maus, ...maus); gl.uniform1f(U.t, t); gl.uniform1f(U.see, see); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.an, (ruhig ? 1 : weich(.3, 2, t)) * (1 - zu)); gl.drawArrays(gl.POINTS, 0, G[0] * G[1]);
      gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, pF); for (const [i, n] of ['a', 'b', 'c', 'r'].entries()) setze(P.p, n, 4, 64, i * 16); U = P.u; gl.uniform2f(U.bild, B, Q); gl.uniform2f(U.mitte, cx, cy); gl.uniform2f(U.ziel, .39 * zu, .12 * zu); gl.uniform4f(U.maus, ...maus); gl.uniform1f(U.t, t); gl.uniform1f(U.dpr, dpr); gl.uniform3f(U.von, ...eins(von)); gl.uniform3f(U.nach, ...eins(nach)); gl.uniform1f(U.k, k); gl.uniform2f(U.dreh, ...dreh); gl.uniform1f(U.skala, skala); gl.uniform1f(U.wirr, wirr); gl.uniform1f(U.zoom, zu ** 2 * 3.3);
      gl.uniform1f(U.see, see); if (!zu) gl.drawArrays(gl.POINTS, 0, N); gl.uniform1f(U.see, 0); gl.drawArrays(gl.POINTS, 0, N);
    };
    cv.addEventListener('webglcontextlost', () => { male = () => { }; wurzel.classList.add('ohne-gl'); });
  }
  let mausX = -999, mausY = -999, zielX = 0, zielY = 0, mausDa = 0, da = 0;
  if (gl) try { punkte(); } catch (e) { console.error(e); wurzel.classList.add('ohne-gl'); } else wurzel.classList.add('ohne-gl');

  /* ---- Bedienung ---- */
  addEventListener('resize', () => { mass(); if (ruhig) bild(1000); });
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; zielX = e.clientX; zielY = e.clientY; if (!da) { mausX = zielX; mausY = zielY; } da = 1; mx = zielX / B * 2 - 1; my = zielY / Q * 2 - 1; }, { passive: true });
  wurzel.addEventListener('pointerleave', () => { da = 0; ueber = 0; mx = my = 0; });
  for (const [a, s] of [[st, -1], [orb, 1]]) {
    a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ueber = s; }); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) ueber = s; }); a.addEventListener('blur', () => { ueber = 0; });
    a.addEventListener('click', e => { if (ruhig || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); if (wahl) return; wahl = s; wahlT = 0; wurzel.classList.add(s < 0 ? 'zu-st' : 'zu-orb'); setTimeout(() => { location.href = a.href; }, s < 0 ? 1300 : 1150); });
  }
  addEventListener('pageshow', e => { if (e.persisted) { wahl = ueber = 0; wurzel.classList.remove('zu-st', 'zu-orb'); } });

  let vor = 0;
  function bild(ms) {
    if (!ruhig) requestAnimationFrame(bild); const dt = Math.min(.05, (ms - vor) / 1000 || 0); vor = ms; T += dt; if (wahl) wahlT += dt;
    /* Die Grenze haengt an einer Feder */
    if (!ruhig) { const ziel = wahl ? (wahl < 0 ? 1.12 : -.12) : T < 1 ? 1.12 : .5 - ueber * .11 - mx * (hoch ? 0 : .02) + Math.sin(T * .7) * .006, kraft = wahl ? 34 : 26; tempo += ((ziel - pos) * kraft - tempo * (wahl ? 10.5 : 8.2)) * dt; pos += tempo * dt; }
    self.WELT.schnell = Math.abs(tempo) > .015; zx += (mx - zx) * Math.min(1, dt * 4); zy += (my - zy) * Math.min(1, dt * 4); mausX += (zielX - mausX) * Math.min(1, dt * 12); mausY += (zielY - mausY) * Math.min(1, dt * 12); mausDa += (da - mausDa) * Math.min(1, dt * 5);
    wurzel.style.setProperty('--p', clamp(pos).toFixed(4)); if (pos > -.1) male(ruhig ? 3 : T, dt);
  }
  if (ruhig) bild(1000); else requestAnimationFrame(bild);
}
