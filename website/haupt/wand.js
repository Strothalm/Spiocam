/* Der Hintergrund: eine Wand aus Quadern, auf jeder Seite eine Zeichnung aus Punkten (Raketen, Satelliten, Autos, Planeten).
   Beim Oeffnen blaettern sie schnell durch, dann faehrt die Kamera aus dem T heraus, bis das Logo dasteht.
   punkte.txt enthaelt nur Punkt-Koordinaten (binaer; .txt, damit der Server es komprimiert), die Bilder entstehen erst hier. Alle Zeichnungen sind selbst gemacht. */
{
  const wurzel = document.documentElement, ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, handy = matchMedia('(max-width:820px)').matches;
  const bild = document.getElementById('kosmos'), logo = document.querySelector('.logo'), kopf = document.querySelector('header'), SZENEN = 28, PW = handy ? 384 : 512;
  const gl = bild.getContext('webgl', { alpha: false, antialias: !handy, powerPreference: 'high-performance' });
  /* Gibt die Seite frei. Nach dem Vorspann steht das Logo schon da und muss sich nicht noch einmal zeichnen. */
  const ende = fertig => { if (!wurzel.classList.contains('start')) return; if (fertig) kopf.classList.add('sofort'); wurzel.classList.remove('start'); };

  const eben = `attribute vec4 a,b;attribute vec3 c;uniform float phase,anteil,t,bild,fern;uniform vec3 dreh;uniform vec2 zug,mitte;varying vec2 u;varying vec4 f;varying vec2 s;
mat2 d2(float w){float x=cos(w),y=sin(w);return mat2(x,y,-y,x);}
void main(){float q=phase*(.6+.8*c.z)+c.y*40.,n=floor(q),k=smoothstep(1.-anteil,1.,q-n),g=mod(b.w-n,4.),m=n+(g<.5?0.:1.);
 float nr=mod(c.x*11.+floor(c.x/16.)*5.+mod(m,28.)*9.,${SZENEN}.);u=(vec2(mod(nr,4.),floor(nr/4.))+vec2(.004)+b.xy*.992)*vec2(.25,.140625);
 vec3 p=a.xyz,o=vec3(0.,0.,1.);float w=(n-b.w+k)*1.5708;if(b.w>3.5){o=vec3(sign(p.x),0.,0.);w=(n+k)*1.5708;}
 p.yz=d2(w)*p.yz;o.yz=d2(w)*o.yz;p*=1.-.16*sin(3.1416*k);
 vec2 z=vec2(c.x>.0?mod(c.x,16.):0.,floor(c.x/16.));vec2 F=vec2(16.*1.72,14.*1.02);vec2 l=vec2(z.x*1.72+zug.x*(mod(z.y,2.)<.5?1.:-1.),z.y*1.02+zug.y);l=mod(l,F)-F*.5;
 p.xy+=l;p.z+=.022*l.x*l.x+.012*l.y*l.y-.25*sin(3.1416*k)+(c.y-.5)*.5;
 p.xy=d2(dreh.z)*p.xy;p.xz=d2(dreh.y)*p.xz;o.xz=d2(dreh.y)*o.xz;p.yz=d2(dreh.x)*p.yz;o.yz=d2(dreh.x)*o.yz;
 float tief=fern-p.z;gl_Position=vec4((p.xy*2.1+mitte*tief)/vec2(bild,1.),tief*1.0305-1.218,tief);
 f=vec4(b.xy,b.w>3.5?0.:1.,clamp(o.z*.85+.12+o.y*.25,0.,1.2)*smoothstep(20.,5.,tief)*smoothstep(.4,1.4,tief));}`;
  const maskiert = `uniform sampler2D maske;uniform vec4 wo;uniform float weiss,aussen,mk,rand;vec2 lies(vec2 p){vec2 q=(p-wo.xy)*wo.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec2(0.);vec4 c=texture2D(maske,q);return vec2(smoothstep(.36,.64,c.r),c.g);}`;
  const farbe = `precision highp float;varying vec2 u;varying vec4 f;uniform sampler2D szenen;uniform float hell;uniform vec4 zeiger;uniform vec2 groesse;${maskiert}
void main(){vec2 e=min(f.xy,1.-f.xy)*vec2(1.6,.9);float r=1.-smoothstep(.004,.014,min(e.x,e.y));float p=texture2D(szenen,u).r*f.z;vec2 x=gl_FragCoord.xy;x.y=groesse.y-x.y;
 float m=exp(-dot(x-zeiger.xy,x-zeiger.xy)*zeiger.z)*zeiger.w,v=(.045+p*1.75+r*.2)*f.w*hell;v*=1.+m*1.4;vec2 k=lies(x);v=mix(v,v*mix(aussen,1.,k.x),mk);v=mix(v,1.,k.x*weiss*mk);v=max(v,k.y*mk*rand);gl_FragColor=vec4(vec3(v)+vec3(-.002,0.,.006)*(1.-v),1.);}`;
  const flach = `attribute vec4 a;void main(){gl_Position=vec4(a.xy,.9999,1.);}`, flachfarbe = `precision highp float;uniform vec2 groesse;${maskiert}void main(){vec2 x=gl_FragCoord.xy;x.y=groesse.y-x.y;vec2 k=lies(x);gl_FragColor=vec4(vec3(.022,.022,.026)+max(k.x*mk*max(.12,weiss),k.y*mk*rand),1.);}`;
  function programm(v, f) { const p = gl.createProgram(); for (const [a, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(a); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u, a: n => gl.getAttribLocation(p, n) }; }

  /* Punkte auspacken: je Byte sechs Bit Abstand und zwei Bit Helligkeit, 252 springt weiter, 255 beendet eine Szene */
  function szenen(B) {
    const G = handy || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 ? 2048 : 4096, k = G / 2048, D = new Uint8Array(G * G); let s = 0, p = -1;
    for (const b of B) {
      if (b === 255) { s++; p = -1; continue; } const d = b >> 2; if (d === 63) { p += 63; continue; } p += d + 1;
      const h = 90 + (b & 3) * 55, x = (p % PW) * 512 / PW | 0, y = (p / PW | 0) * 512 / PW | 0, o = (((s >> 2) * 288 + y) * G + (s & 3) * 512 + x) * k; if (k === 1) D[o] = h; else { D[o] = D[o + 1] = D[o + G] = D[o + G + 1] = h; const w = h * .35; for (const j of [o - 1, o + 2, o + G - 1, o + G + 2, o - G, o - G + 1, o + 2 * G, o + 2 * G + 1]) if (j >= 0 && D[j] < w) D[j] = w; }
    }
    return textur(gl.LUMINANCE, G, G, D, true);
  }
  function textur(art, w, h, D, mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, art, w, h, 0, art, gl.UNSIGNED_BYTE, D); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); } gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  /* Das Logo als Schablone, direkt aus dem SVG der Seite: rot die Flaeche, gruen der Rand */
  const [VX, VY, VW, VH] = logo.getAttribute('viewBox').split(' ').map(Number);
  function schablone() {
    const W = 2048, H = 512, male = rand => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(W / VW, 0, 0, H / VH, -VX * W / VW, -VY * H / VH); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 64.4; for (const p of logo.querySelectorAll('.st path')) g.stroke(new Path2D(p.getAttribute('d'))); const w = logo.querySelectorAll('.wort'); for (const p of w) { const q = p.matches('path') ? [p] : p.querySelectorAll('path'); for (const e of q) g.fill(new Path2D(e.getAttribute('d')), 'evenodd'); }
      if (rand) { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 58; for (const p of logo.querySelectorAll('.st path')) { const d = new Path2D(p.getAttribute('d')); g.stroke(d); } g.globalCompositeOperation = 'destination-out'; for (const p of w) for (const e of p.matches('path') ? [p] : p.querySelectorAll('path')) { const d = new Path2D(e.getAttribute('d')); g.save(); g.clip(d, 'evenodd'); g.fill(d, 'evenodd'); g.globalCompositeOperation = 'source-over'; g.lineWidth = 6; g.stroke(d); g.restore(); } } return g.getImageData(0, 0, W, H).data; };
    const a = male(false), b = male(true), D = new Uint8Array(W * H * 4); for (let i = 0; i < D.length; i += 4) { D[i] = a[i + 3]; D[i + 1] = b[i + 3]; D[i + 3] = 255; } return textur(gl.RGBA, W, H, D, false);
  }
  function quader() {
    const L = [], X = .8, Y = .45, Z = .45; let z = 9; const zuf = () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    for (let i = 0; i < 16 * 14; i++) { const r = zuf(), s = zuf(), ecke = (x, y, w, u, v, f) => L.push(x, y, w, 0, u, v, 0, f, i, r, s, 0);
      for (let f = 0; f < 4; f++) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) ecke((u * 2 - 1) * X, (v * 2 - 1) * -Y, Z, u, v, f);
      for (const q of [-1, 1]) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) ecke(q * X, (v * 2 - 1) * Y, (u * 2 - 1) * Z, u, v, 4); }
    return new Float32Array(L);
  }

  function los(B) {
    const P = programm(eben, farbe), Q = programm(flach, flachfarbe), Q3 = quader(), N = Q3.length / 12, puffer = gl.createBuffer(), platte = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, puffer); gl.bufferData(gl.ARRAY_BUFFER, Q3, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, platte); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]), gl.STATIC_DRAW);
    const S = szenen(B); let M = schablone(); gl.enable(gl.DEPTH_TEST);
    let W, H, dpr, guete = 0; const mass = () => { dpr = Math.min(devicePixelRatio || 1, guete ? 1 : handy ? 1.75 : 1.5); W = bild.clientWidth; H = bild.clientHeight; bild.width = Math.round(W * dpr); bild.height = Math.round(H * dpr); gl.viewport(0, 0, bild.width, bild.height); }; mass(); addEventListener('resize', mass);
    const maus = [-1e4, -1e4, 0, 0]; if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { maus[2] = e.clientX; maus[3] = e.clientY; if (maus[0] < -999) { maus[0] = maus[2]; maus[1] = maus[3]; } }, { passive: true });
    const weich = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const FAHRT = 2.1, DA = 4.15, FREI = 4.7; let T = 0, vorspann = !ruhig && scrollY < 60 && wurzel.classList.contains('start'), frei = 0, phase = 3, vor = 0, uhr = 0, takt = 0, sy = scrollY, tempo = 0, zx = 0, zy = 0, lahm = 0, bilder = 0;
    if (!vorspann) { ende(false); T = FREI; }
    const abbruch = e => { if (!vorspann || e.type === 'keydown' && !['Enter', ' ', 'Escape', 'ArrowDown', 'PageDown', 'Tab'].includes(e.key)) return; vorspann = false; T = FREI; ende(false); }; for (const n of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(n, abbruch, { passive: true });
    const setze = (p, n, g, w, o) => { const i = p.a(n); if (i < 0) return; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, g, gl.FLOAT, false, w, o); };
    function mal(ms) {
      if (!ruhig) uhr = requestAnimationFrame(mal); const roh = (ms - takt) / 1000; takt = ms;
      /* Zu langsam? Dann groebere Aufloesung und kein Milchglas */
      if (roh > 0 && roh < 1 && ++bilder) { if (roh > .026) lahm += roh > .06 ? 3 : 1; if (bilder === 50 || lahm > 40) { if (lahm > 25 && guete < 1) { guete = 1; wurzel.classList.add('sparsam'); mass(); } bilder = lahm = 0; } }
      /* Tut sich nichts, reicht die halbe Bildrate: schont Akku und Grafikkarte */
      if (T > FREI + 2 && tempo < .02 && scrollY === sy && Math.abs(maus[2] - maus[0]) + Math.abs(maus[3] - maus[1]) < 1 && ms - vor < 30) return;
      const dt = Math.min(.1, Math.max(0, (ms - vor) / 1000 || 0)); vor = ms; T += dt;
      const v = (scrollY - sy) / Math.max(dt, .008) / H; sy = scrollY; tempo += (Math.min(2.5, Math.abs(v)) - tempo) * Math.min(1, dt * 6); maus[0] += (maus[2] - maus[0]) * Math.min(1, dt * 7) * (maus[2] ? 1 : 0); maus[1] += (maus[3] - maus[1]) * Math.min(1, dt * 7) * (maus[3] ? 1 : 0);
      let rate = .16 + tempo * .55, anteil = .16 + Math.min(.4, tempo * .3), fern = 8.6, dreh = [-.2, .3, .09], hell = 1, weiss = 0, aussen = 0, mk = 0, Z = 1, w = 0; const schmal = W / H < 1;
      if (T < FREI + 1.4 && !ruhig && (vorspann || frei)) {
        const e = weich(FAHRT, DA, T), nah = weich(0, 2.6, T); rate = 2.5 * (1 - weich(3.3, 4.2, T)) + .16; anteil = .55 - .39 * weich(3.6, 4.4, T); hell = weich(0, .35, T) * 1.15; fern = 3.1 + nah * 2.2 + weich(2.2, DA, T) * 3.3; dreh = [-.34 + .14 * nah, .62 - .32 * nah, .2 - .11 * nah]; zx += dt * (1.6 * (1 - weich(1.8, 4, T)));
        const st = logo.getBoundingClientRect(), ein = st.width / VW, Z0 = Math.max(W / 64.4, H / 300) * 1.35 / ein; Z = Math.pow(Z0, 1 - e); w = (Z - 1) / (Z0 - 1); mk = 1 - weich(FREI, FREI + .35, T); weiss = weich(DA - .1, FREI - .1, T);
        const ux = (567 - VX) * ein, uy = (545 - VY) * ein, sx = st.left + ux + (W / 2 - st.left - ux) * w, sY = st.top + uy + (H / 2 - st.top - uy) * w; frei = [sx - ux * Z, sY - uy * Z, 1 / (st.width * Z), 1 / (st.height * Z)];
        const an = weich(FREI, FREI + 1.3, T); if (T >= FREI) { hell = an * .9; if (vorspann) { vorspann = false; ende(true); } }
      }
      const tief = weich(.25, .9, scrollY / H), blass = vorspann || T < FREI ? 1 : (.42 - tief * .13) * (schmal ? 1.2 : 1); phase += dt * rate; zx += dt * .035; zy = scrollY / H * .55 + T * .012;
      const g = [bild.width, bild.height]; gl.clear(gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, M); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S);
      const schab = p => { gl.uniform1i(p.u.maske, 1); gl.uniform2f(p.u.groesse, ...g); const f = frei || [0, 0, 1, 1]; gl.uniform4f(p.u.wo, f[0] * dpr, f[1] * dpr, f[2] / dpr, f[3] / dpr); gl.uniform1f(p.u.weiss, weiss); if (p.u.aussen) gl.uniform1f(p.u.aussen, aussen); gl.uniform1f(p.u.mk, mk); gl.uniform1f(p.u.rand, .85 * Math.min(1, (4 / Z) ** 1.4)); };
      gl.useProgram(P.p); schab(P); gl.bindBuffer(gl.ARRAY_BUFFER, puffer); setze(P, 'a', 4, 48, 0); setze(P, 'b', 4, 48, 16); setze(P, 'c', 3, 48, 32); const U = P.u; gl.uniform1i(U.szenen, 0);
      gl.uniform1f(U.phase, phase); gl.uniform1f(U.anteil, anteil); gl.uniform1f(U.bild, W / H); gl.uniform1f(U.fern, fern * (schmal ? 1.12 : 1)); gl.uniform3f(U.dreh, ...dreh); gl.uniform2f(U.zug, zx, zy); gl.uniform2f(U.mitte, 0, 0); gl.uniform1f(U.hell, hell * blass); gl.uniform4f(U.zeiger, maus[0] * dpr, maus[1] * dpr, 1 / (150 * dpr) ** 2, vorspann ? 0 : 1); gl.drawArrays(gl.TRIANGLES, 0, N);
      gl.useProgram(Q.p); schab(Q); for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, platte); setze(Q, 'a', 4, 16, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (frei && T > FREI + 1.4) frei = 0;
    }
    bild.addEventListener('webglcontextlost', () => { cancelAnimationFrame(uhr); bild.hidden = true; ende(false); });
    const weiter = () => { vor = takt = performance.now(); uhr = requestAnimationFrame(mal); };
    if (ruhig) { mal(performance.now()); addEventListener('resize', () => mal(vor + 40)); } else weiter();
    document.addEventListener('visibilitychange', () => { if (ruhig) return; cancelAnimationFrame(uhr); if (!document.hidden) weiter(); });
    bild.classList.add('an');
  }
  /* Kommen die Punkte nicht rechtzeitig, geht es ohne Vorspann los */
  if (!gl) { bild.hidden = true; ende(false); } else { const spaet = setTimeout(() => ende(false), 2500); if (scrollY >= 60) ende(false); fetch(handy ? 'punkte-klein.txt?v=1' : 'punkte.txt?v=1').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { clearTimeout(spaet); los(new Uint8Array(b)); }).catch(e => { console.error(e); bild.hidden = true; ende(false); }); }
}
