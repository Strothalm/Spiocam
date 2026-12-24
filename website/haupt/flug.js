// Der Flug im Hintergrund. Ein Shader malt Himmel, Berge, Fluss und Tore und bricht das Bild unter jeder Glasflaeche.
const Flug = (() => {
  const cv = document.getElementById('flug'), gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  const MAXG = 8, MAXT = 6, ruhig = matchMedia('(prefers-reduced-motion:reduce)');
  const st = { x: 0, y: 0, zx: 0, zy: 0, an: !ruhig.matches, roll: 0 };
  const pfad = z => Math.sin(z * .045) * 5 + Math.sin(z * .019 + 1) * 8;
  if (!gl) { document.documentElement.classList.add('ohne-gl'); return { st, pfad, male() { }, gl: false }; }
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R;uniform float T,Z,S,N,W;uniform vec3 C;uniform vec2 V;uniform vec4 G[${MAXT}];uniform vec4 P[${MAXG}];uniform float Q[${MAXG}];
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y*37.);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float pf(float z){return sin(z*.045)*5.+sin(z*.019+1.)*8.;}
vec3 himmel(vec2 p,float w){
  float t=max(p.y,0.);
  vec3 glut=mix(vec3(1.,.56,.36),vec3(.42,.17,.17),N),mitte=mix(vec3(.62,.27,.27),vec3(.07,.16,.2),N),oben=mix(vec3(.035,.17,.2),vec3(.012,.05,.062),N);
  vec3 c=mix(glut,mitte,smoothstep(0.,.17,t));c=mix(c,oben,smoothstep(.09,.52,t));
  float s=length(p-vec2(.12,.05+.02*(1.-N)-N*.16));
  c+=vec3(1.,.62,.38)*exp(-s*5.)*.55*(1.-N*.8);c=mix(c,vec3(1.,.9,.74),smoothstep(.062,.058,s)*(1.-N)*(1.-w));
  float wo=n2(vec2(p.x*3.+T*.01,p.y*17.))*.6+n2(vec2(p.x*8.,p.y*38.))*.4;c+=glut*smoothstep(.55,.9,wo)*.3*exp(-t*5.)*(1.-w);
  return c;}
vec3 bild(vec2 p,float w){
  float cr=cos(C.z),sr=sin(C.z);p=vec2(cr*p.x-sr*p.y,sr*p.x+cr*p.y)-V;p.y+=C.y*.05;
  vec3 c=himmel(p,w),dunst=mix(vec3(.72,.34,.27),vec3(.08,.14,.17),N);
  if(p.y>0.){
    if(w<.5){vec2 g=(p+vec2(C.x*.002,0.))*55.;vec2 i=floor(g);float r=h2(i);vec2 o=fract(g)-.5-(vec2(h2(i+7.),h2(i+3.))-.5)*.7;
      c+=vec3(.85,1.,.96)*step(.9,r)*smoothstep(.11,.0,length(o))*smoothstep(.1,.45,p.y)*(.3+.7*N)*(.65+.35*sin(T*2.+r*90.));}
    for(int k=0;k<4;k++){float f=float(k),x=p.x*(1.6+f*1.3)+C.x*(.004+f*.007)+f*17.;
      float b=(n1(x*1.5)*.6+n1(x*3.7)*.28+n1(x*9.)*.08*(1.-w)+n1(x*26.)*.03*f*(1.-w))*(.2-f*.034)-f*.012;
      vec3 bc=mix(mix(vec3(.55,.25,.25),vec3(.05,.11,.13),N),vec3(.015,.07,.08),f/3.2);
      c=mix(c,bc,smoothstep(.0025+w*.012,-.0015-w*.012,p.y-b));}
  }else{
    float d=-p.y,z=.8/(d+.004),wz=z+Z,wx=p.x*z*1.0+C.x,nah=exp(-z*.019);
    float fe=n2(vec2(wx*.55,wz*.4)),gr=n2(vec2(wx,wz)*.13);
    vec3 b=mix(vec3(.018,.085,.085),vec3(.045,.15,.125),fe*.6+gr*.5);b*=mix(1.,.55,N);
    float ba=smoothstep(.56,.7,n2(vec2(wx,wz)*.9))*smoothstep(.35,.6,gr);b=mix(b,vec3(.008,.04,.042),ba*.85*(1.-w*.5));
    float fl=abs(wx-pf(wz)*1.-sin(wz*.16)*.5),br=.95+n1(wz*.22)*.55,k=smoothstep(br+.12+z*.012+w*.3,br-.12-w*.2,fl);
    vec3 sp=himmel(vec2(p.x,d*.62+.015*sin(wz*3.+wx*2.)*(1.-w)),1.)*(.78+.34*n2(vec2(wx*.7+T*.1,wz*2.2-T*.5))*exp(-z*.05));sp+=vec3(1.,.66,.4)*exp(-pow((p.x-.12)/(.05+d*.16),2.))*(.1+.5*smoothstep(.35,.85,n2(vec2(wx*1.3,wz*3.-T*.8))))*exp(-d*3.2)*(1.-N);
    b=mix(b,sp,k*.94);b+=vec3(1.,.75,.55)*smoothstep(.17,.0,abs(fl-br))*.13*(1.-N*.6);
    if(w<.5){vec2 g=vec2(wx,wz)*.42,i=floor(g);float r=h2(i+5.);vec2 o=(fract(g)-.5);o.y*=.35;
      b+=vec3(1.,.72,.4)*step(.86,r)*(1.-k)*smoothstep(.16,.0,length(o))*(.35+N*1.5)*smoothstep(3.,9.,z);}
    c=mix(dunst*.8,b,clamp(nah,0.,1.));}
  for(int k=${MAXT - 1};k>=0;k--){vec4 g=G[k];if(g.z<.25)continue;vec2 q=p-(g.xy-vec2(C.x,C.y))/g.z;float ra=1.55/g.z,d=abs(length(q)-ra),di=.085/g.z,far=exp(-g.z*.035);
    vec3 li=mix(vec3(.78,1.,.94),vec3(1.,.6,.38),g.w);float an=atan(q.y,q.x);float seg=.72+.28*step(.5,fract(an*2.546+T*.5));
    float ein=smoothstep(.25,.9,g.z);
    c=mix(c,li*seg,smoothstep(di+.0012+w*.012,di*.55,d)*far*ein*(1.-w*.35));c+=li*exp(-d*g.z*2.6)*.24*far*ein;}
  return c;}
float kasten(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y*S-gl_FragCoord.y)/S;float w=0.,kante=0.,tief=0.;vec2 weg=vec2(0.);
  for(int i=0;i<${MAXG};i++){vec4 g=P[i];if(g.z<=0.)continue;vec2 b=g.zw*.5,m=g.xy+b,q=px-m;float r=min(Q[i],min(b.x,b.y)),d=kasten(q,b,r);
    if(d<0.){float br=min(34.,min(b.x,b.y)),k=clamp(1.+d/br,0.,1.);vec2 e=vec2(1.,0.);
      vec2 n=normalize(vec2(kasten(q+e.xy,b,r)-kasten(q-e.xy,b,r),kasten(q+e.yx,b,r)-kasten(q-e.yx,b,r))+1e-5);
      float s=1.-sqrt(max(0.,1.-k*k));weg=-n*s*br*2.1;kante=k*k*k;w=min(b.y,b.x)>60.?1.:.35;tief=min(b.y,b.x)>60.?1.:0.;break;}}
  vec2 u=(px+weg-R*.5)/R.y;u.y=-u.y;vec3 c;
  if(kante>.02){vec2 a=weg/R.y*.09;a.y=-a.y;float v=w*(1.-kante);c=bild(u,v);c.r=mix(c.r,bild(u+a,v).r,.8);}else c=bild(u,w);
  if(w>0.){c=mix(c,vec3(.014,.075,.082),tief*.5*(1.-kante*.8));c+=kante*.05;}
  else{vec2 f=gl_FragCoord.xy/(R*S)-.5;c*=1.-dot(f,f)*.55;c*=1.-W*.3;}
  gl_FragColor=vec4(c+(h2(gl_FragCoord.xy)-.5)*.012,1.);}`;
  const teil = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
  let pr, u = {};
  function baue() {
    pr = gl.createProgram(); gl.attachShader(pr, teil(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, teil(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['R', 'T', 'Z', 'S', 'N', 'W', 'C', 'V', 'G', 'P', 'Q']) u[n] = gl.getUniformLocation(pr, n);
  }
  try { baue(); } catch (e) { console.warn(e); document.documentElement.classList.add('ohne-gl'); cv.hidden = true; return { st, pfad, male() { }, gl: false }; }
  let guete = .8, z = 4, t = 0, letzt = 0, lang = 0, lauf = 0, weg = false; const tore = []; let naechst = 16;
  const p4 = new Float32Array(MAXG * 4), q1 = new Float32Array(MAXG), g4 = new Float32Array(MAXT * 4);
  const glaeser = [...document.querySelectorAll('.glas')];
  function groesse() { const w = Math.round(innerWidth * guete), h = Math.round(cv.clientHeight * guete); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } }
  function male(dt = 0) {
    if (weg) return; groesse(); const H = cv.clientHeight, B = innerWidth, scroll = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    t += dt; const v = 7.5; z += v * dt; const f = 1 - Math.exp(-dt * 3.2); st.x += (st.zx - st.x) * f; st.y += (st.zy - st.y) * f;
    const kurve = pfad(z + 5) - pfad(z), cx = pfad(z + 2) + st.x * 2.6, cy = st.y * 1.7; st.roll = -kurve * .035 - (st.zx - st.x) * .16 - st.x * .1;
    while (tore.length < MAXT) { tore.push({ x: pfad(naechst + 2) + Math.sin(naechst * 1.7) * 1.5, y: Math.sin(naechst * .9) * .9 + .25, z: naechst, h: 0 }); naechst += 19; }
    for (const g of tore) if (!g.p && g.z - z < .6) { g.p = 1; if (Math.hypot(g.x - cx, g.y - cy) < 1.55) g.h = 1; }
    while (tore[0] && tore[0].z - z < .2) tore.shift();
    g4.fill(0); tore.forEach((g, i) => g4.set([g.x, g.y, g.z - z, g.h], i * 4));
    p4.fill(0); let n = 0; for (const e of glaeser) { if (n >= MAXG) break; const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || !r.width) continue; p4.set([r.left, r.top, r.width, r.height], n * 4); q1[n++] = e._r ??= Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) * (getComputedStyle(e).borderTopLeftRadius.includes('%') ? 99 : 1) || 0, 999); }
    const breit = B > 860, oben = Math.max(0, 1 - scrollY / (H * .8));
    gl.uniform2f(u.R, B, H); gl.uniform1f(u.S, cv.height / H); gl.uniform1f(u.T, t % 600); gl.uniform1f(u.Z, z); gl.uniform1f(u.N, Math.min(1, scroll * 1.25)); gl.uniform1f(u.W, 1 - oben);
    gl.uniform3f(u.C, cx, cy, st.roll); gl.uniform2f(u.V, breit ? .32 * oben * Math.min(1.4, B / H / 1.6) : 0, breit ? .02 : .13 * oben); gl.uniform4fv(u.G, g4); gl.uniform4fv(u.P, p4); gl.uniform1fv(u.Q, q1); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Wird es zu langsam, malt der Flug groeber. Wird es gar nicht schnell genug, steht er still.
  function bild(jetzt) {
    lauf = 0; const d = jetzt - letzt; letzt = jetzt; const dt = Math.min(.05, d / 1000); male(dt); if (st.takt) st.takt();
    if (d < 250) { lang = lang * .95 + d * .05; if (lang > 27 && guete > .3) { guete = Math.max(.3, guete * .8); lang = 16; } }
    if (st.an && !document.hidden) lauf = requestAnimationFrame(bild);
  }
  function weiter() { if (st.an && !lauf && !document.hidden) { letzt = performance.now(); lang = 16; lauf = requestAnimationFrame(bild); } }
  const einmal = () => { if (!st.an) requestAnimationFrame(() => male(0)); };
  addEventListener('scroll', einmal, { passive: true }); addEventListener('resize', () => { for (const e of glaeser) e._r = undefined; einmal(); }); document.addEventListener('visibilitychange', weiter); addEventListener('load', einmal);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); weg = true; }); cv.addEventListener('webglcontextrestored', () => { baue(); weg = false; einmal(); });
  male(0); weiter();
  return { st, pfad, gl: true, stelle(an) { st.an = an; if (an) weiter(); }, dazu(e) { glaeser.push(e); einmal(); }, get guete() { return guete; }, male };
})();
