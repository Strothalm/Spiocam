// Himmel, Planeten und Atmosphäre: alles pro Pixel per Strahlverfolgung, vom Boden bis zum Mond nahtlos.
import * as THREE from '../vendor/three.module.js';
export const SUN = 18;
const FRAG = /* glsl */`
precision highp float; precision highp int;
in vec2 vP; out vec4 outC;
uniform mat3 uCam; uniform vec2 uTan, uShift; uniform float uPix;
uniform vec3 uO; uniform float uH, uR; uniform int uBody, uOther; uniform mat3 uRot, uInert; uniform vec3 uSun;
uniform vec3 uOPos; uniform float uOR; uniform mat3 uORot; uniform float uSiteX, uSite, uTime; uniform int uSteps;
uniform sampler2D tDay, tNight, tBRC, tMoon;
const float PI = 3.14159265, SUNI = ${SUN.toFixed(1)};
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
const mat2 M2 = mat2(.8,.6,-.6,.8);
// fbm mit Ausblenden zu feiner Oktaven (fw = Pixelgröße in Einheiten von p)
float fbm(vec2 p, int n, float fw){ float a = .5, s = 0., w = 0.; for (int i=0;i<n;i++){ float k = clamp(1.5 - fw*2., 0., 1.); s += a*mix(.5, vn(p), k); w += a; p = M2*p*2.03 + 17.1; fw *= 2.03; a *= .5; } return s/w; }
float at2(float x, float y){ float a = x/y; return y > 0. && abs(a) < .08 ? a*(1. - a*a*(1./3. - a*a*.2)) : atan(x, y); }
float asn(float a){ return abs(a) < .08 ? a*(1. + a*a*(1./6. + a*a*.075)) : asin(clamp(a,-1.,1.)); }
vec2 uvOf(vec3 b){ return vec2(atan(-b.z, b.x)/(2.*PI) + .5, asin(clamp(b.y,-1.,1.))/PI + .5); }
vec4 texS(sampler2D s, vec3 b, vec2 dx, vec2 dy){ return textureGrad(s, uvOf(b), dx, dy); }
void grads(vec2 uv, out vec2 dx, out vec2 dy){ dx = dFdx(uv); dy = dFdy(uv); dx.x -= round(dx.x); dy.x -= round(dy.x); dx = clamp(dx,-.02,.02); dy = clamp(dy,-.02,.02); }
vec2 crater(vec2 p, float s, float dens, float fw){ // Neigung (Gradient) durch Krater der Größe s
  float k = clamp(1.4 - fw/s*7., 0., 1.); if (k <= 0.) return vec2(0.); p /= s; vec2 i = floor(p), g = vec2(0.);
  for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++){ vec2 c = i + vec2(x,y); vec2 r = h22(c + s*13.7); if (h21(c*1.7 + s) > dens) continue; float R = .12 + .33*r.x*r.x; vec2 d = p - c - .25 - .5*r; float q = length(d)/R; if (q > 1.7) continue;
    float sl = q < 1. ? q*1.25 - .12 : -1.5*exp(-(q-1.)*4.5); g += d/max(length(d),1e-4)*sl*smoothstep(1.7,1.3,q); }
  return g*k; }
vec3 moonCol(vec3 b, vec2 p, vec2 dx, vec2 dy, float fw, inout vec3 n, vec3 T, vec3 B){
  float c = texS(tMoon, b, dx, dy).r; c = pow(c, 1.6)*.42 + .035;
  if (fw < 6.) { vec2 g = crater(p, 23., .5, fw)*.5 + crater(p+3.1, 7., .55, fw)*.55 + crater(p+9.7, 2.1, .6, fw)*.55 + crater(p*1.01, .63, .65, fw)*.5 + crater(p+1.3, .19, .7, fw)*.45 + crater(p+.7, .055, .7, fw)*.4;
    float e = max(fw,.004); float n0 = fbm(p*2.2,7,fw*2.2); g += .9*vec2(fbm(p*2.2+vec2(.12,0.),6,fw*2.2)-n0, fbm(p*2.2+vec2(0.,.12),6,fw*2.2)-n0);
    n = normalize(n - (T*g.x + B*g.y)*.55*smoothstep(6.,1.5,fw)); c *= mix(1., .72 + .56*n0, smoothstep(6.,1.,fw)); }
  return vec3(c)*vec3(1.03,1.,.95); }
vec3 marsCol(vec3 b, vec2 p, float fw, inout vec3 n, vec3 T, vec3 B){
  float a = fbm(p*.012+4., 6, fw*.012), c = fbm(p*.4, 7, fw*.4), d = fbm(p*9., 5, fw*9.);
  vec3 col = mix(vec3(.30,.115,.05), vec3(.52,.27,.14), smoothstep(.3,.7,a*.6+c*.4)); col *= .72 + .56*d;
  vec2 g = crater(p, 19., .4, fw)*.4 + crater(p+5., 4.7, .35, fw)*.4 + crater(p+2., 1.1, .3, fw)*.35 + crater(p+2.7, .21, .25, fw)*.3;
  float w = p.x*21. + 5.*vn(p*3.); g.x += .16*cos(w*6.28)*clamp(1.4 - fw*60.,0.,1.)*smoothstep(.45,.6,c);
  n = normalize(n - (T*g.x + B*g.y)*.45); return col; }
// Startplatz in Florida-ähnlicher Küstenlandschaft; x = Ost, y = Süd, in km
float coastX(float z){ return 1.15 + 1.6*(vn(vec2(z*.16, 3.)) - .5) + .22*(vn(vec2(z*1.1, 9.)) - .5) + .02*z; }
vec3 siteCol(vec2 p, float fw, out float sea){
  float cx = coastX(p.y), dx = p.x - cx; float lag = fbm(p*.42 + 21., 6, fw*.42), inl = smoothstep(.60,.612, lag)*smoothstep(-.25,-.6,dx)*smoothstep(.7,1.3,length(p));
  sea = max(smoothstep(0.,.012 + fw, dx), inl);
  float n1 = fbm(p*2.6, 7, fw*2.6), n2 = fbm(p*31. + 5., 5, fw*31.), n3 = fbm(p*260., 3, fw*260.);
  vec3 scrub = mix(vec3(.045,.062,.022), vec3(.12,.115,.055), smoothstep(.35,.68, n1*.65 + n2*.35)); scrub *= .6 + .8*mix(n2, n3, .5);
  vec3 sand = vec3(.52,.45,.33)*(.85 + .3*n2); vec3 land = mix(scrub, sand, smoothstep(-.075,-.03, dx + .03*n2));
  land = mix(land, sand*.55, smoothstep(.575,.6, lag)*.45*step(length(p),40.));
  // Straßen und Nachbar-Startplätze
  float rw = max(.007, fw*.6), ro = 0.; vec2 q = p; float ra = abs(q.x + .55 + .06*sin(q.y*.9)); ro = max(ro, smoothstep(rw*1.6, rw, ra)); ro = max(ro, smoothstep(rw*2.6, rw*2., abs(q.y - .02))*step(q.x, 0.)*step(-6., q.x));
  ro = max(ro, smoothstep(rw*1.4, rw, abs(q.y + .45*q.x - 3.2))*step(q.x,-.5)); ro *= clamp(.03/fw,0.,1.);
  for (int i=0;i<4;i++){ float zz = (i<2 ? float(i) - 2. : float(i) - 1.)*2.7; vec2 c = vec2(coastX(zz) - .75, zz); float r = length(p - c); land = mix(land, vec3(.36,.35,.33), smoothstep(.16 + fw, .15, r)*(.6 + .4*step(.09, r))); }
  land = mix(land, vec3(.27,.26,.25), ro*(1.-inl)*.85); return land; }
vec3 ocean(vec2 p, vec3 n, vec3 d, vec3 T, vec3 B, float fw, vec3 tS, float shallow){
  float w1 = clamp(1.5 - fw*9.,0.,1.); vec2 g = vec2(0.); float t = uTime*.02;
  g += w1*.11*(vec2(vn(p*23.+t*6.), vn(p*23.+7.-t*5.)) - .5); g += clamp(1.5 - fw*60.,0.,1.)*.13*(vec2(vn(p*110.+t*19.), vn(p*110.+31.-t*17.)) - .5); g += .05*(vec2(vn(p*1.3), vn(p*1.3+9.)) - .5);
  vec3 m = normalize(n + T*g.x + B*g.y); float nv = max(dot(m,-d), .02); float F = .02 + .98*pow(1.-nv, 5.);
  vec3 h = normalize(uSun - d); float a2 = mix(.022, .004, w1); float nh = max(dot(m,h),0.), D = a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)); float nl = max(dot(n,uSun),0.);
  vec3 deep = mix(vec3(.004,.018,.032), vec3(.012,.062,.07), shallow);
  return (deep*nl/PI*SUNI*tS*1.6 + tS*SUNI*min(D*F*.25/max(nv,.12),6.)*nl) + F*vec3(.16,.27,.45)*SUNI*.09*smoothstep(-.1,.3,nl)*.7; }

struct Atm { vec3 bR; float hR; vec3 bM; float hM; vec3 bO; float top; float g; float mAbs; };
Atm atmOf(int b){ if (b==0) return Atm(vec3(5.8e-3,13.5e-3,33.1e-3), 8., vec3(2.6e-3), 1.3, vec3(.65e-3,1.88e-3,.085e-3), 95., .78, 1.1); return Atm(vec3(7.5e-3,4.6e-3,2.6e-3)*.95, 11., vec3(9.0e-3,6.6e-3,4.4e-3)*.8, 11., vec3(0.), 90., .62, 1.18); }
vec2 sph(vec3 o, vec3 d, float R, float c){ float b = dot(o,d), q = b*b - c; if (q < 0.) return vec2(1e9,-1e9); q = sqrt(q); float k = -b - sign(b)*q; if (b == 0.) k = -q; float t0 = k, t1 = c/k; return vec2(min(t0,t1), max(t0,t1)); }
vec3 dens(Atm A, float h){ h = max(h, 0.); return vec3(exp(-h/A.hR), exp(-h/A.hM), max(0., 1. - abs(h-25.)/15.)); }
vec3 sunT(Atm A, vec3 p, float R){ // Durchlässigkeit zur Sonne
  float r = length(p), h = r - R, mu = dot(p, uSun)/r; float c = (r-R-A.top)*(r+R+A.top); float b = r*mu; float tm = -b + sqrt(max(b*b - c, 0.));
  float hor = -sqrt(max(1. - (R/r)*(R/r), 0.)); float vis = smoothstep(hor - .012, hor + .012, mu); if (vis <= 0.) return vec3(0.);
  vec3 od = vec3(0.); float pr = 0.; for (int i=1;i<=6;i++){ float x = float(i)/6.; x *= x; float t = x*tm, m = .5*(t+pr); od += dens(A, length(p + uSun*m) - R)*(t-pr); pr = t; }
  return vis*exp(-(A.bR*od.x + A.bM*A.mAbs*od.y + A.bO*od.z)); }
vec3 scatter(Atm A, vec3 o, vec3 d, float t0, float t1, float R, out vec3 Tr, float dith){
  float mu = dot(d,uSun), pR = 3./(16.*PI)*(1.+mu*mu), g = A.g, pM = 3./(8.*PI)*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  vec3 od = vec3(0.), S = vec3(0.); float L = t1 - t0, pr = 0.; int n = uSteps; float ex = uH < A.top ? 2.2 : 1.; 
  for (int i=0;i<n;i++){ float x = pow((float(i)+1.)/float(n), ex)*L, m = mix(pr, x, .35+.3*dith), ds = x - pr; pr = x; vec3 p = o + d*(t0+m); vec3 de = dens(A, length(p) - R)*ds; od += de*.5;
    vec3 T = exp(-(A.bR*od.x + A.bM*A.mAbs*od.y + A.bO*od.z)); vec3 sT = sunT(A, p, R); 
    S += T*(sT*(A.bR*de.x*pR + A.bM*de.y*pM) + (A.bR*de.x + A.bM*de.y)*.028*smoothstep(-.2,.35,dot(normalize(p),uSun))); od += de*.5; }
  Tr = exp(-(A.bR*od.x + A.bM*A.mAbs*od.y + A.bO*od.z)); return S*SUNI; }
vec3 stars(vec3 d){ d = uInert*d; vec3 c = vec3(0.); for (int k=0;k<2;k++){ float s = k==0 ? 90. : 210.; vec3 p = d*s, i = floor(p); float r = h31(i + float(k)*7.); if (r > (k==0 ? .985 : .975)) { vec3 q = i + .3 + .4*vec3(h31(i+1.),h31(i+2.),h31(i+3.)); float dd = length(cross(normalize(q), d))*s; float px = uPix*s; float m = pow(h31(i+5.), 5.)*2.4 + .10; float sz = max(.035, px*.9); c += m*mix(vec3(1.,.82,.62), vec3(.7,.82,1.), h31(i+9.))*smoothstep(sz, 0., dd)*min(1., .035*2.2/sz); } }
  float mw = exp(-pow(dot(d, normalize(vec3(.35,.5,.8)))*3.6, 2.)); vec2 mp = vec2(atan(d.z,d.x)*4., d.y*5.); c += mw*.022*vec3(.75,.8,1.)*smoothstep(.3,.8, fbm(mp*2.,5,0.)); return c*1.3; }
void main(){
  vec3 d = normalize(uCam*vec3(vP*uTan + uShift, -1.)); float dith = h21(gl_FragCoord.xy + fract(uTime)*61.);
  vec3 col = stars(d)*mix(1., .0, (uBody==1 ? 0. : exp(-uH/16.))*smoothstep(-.25,.02,uSun.y));
  float cs = dot(d,uSun); { float a = acos(clamp(cs,-1.,1.)); col += SUNI*(60.*smoothstep(.0052,.0045,a) + .5*exp(-a*95.) + .035*exp(-a*17.)); }
  // zweiter Himmelskörper
  if (uOther >= 0) { float b = dot(uOPos,d); vec3 l = uOPos - b*d; float q = uOR*uOR - dot(l,l); vec2 uvd = vec2(0.); 
    if (b > 0. && q > 0.) { vec3 n = normalize(d*(b - sqrt(q)) - uOPos), m = uORot*n; float nl = max(dot(n,uSun),0.), e = smoothstep(0., uPix*b*3., uOR - length(l));
      vec3 c; if (uOther == 1) c = vec3(pow(textureLod(tMoon, uvOf(m), 0.).r,1.6)*.42+.035)*nl; else { vec3 D = textureLod(tDay, uvOf(m), 1.).rgb; float cl = textureLod(tBRC, uvOf(m), 1.).b; c = mix(D*D*.9, vec3(.75), smoothstep(.15,.9,cl))*smoothstep(-.05,1.,nl) + vec3(.1,.25,.6)*pow(1.-max(dot(n,-d),0.),3.)*nl*1.4; }
      col = mix(col, c*SUNI/PI, e); } 
    else if (uOther == 0 && b > 0.) { float r = length(l)/uOR; col += vec3(.12,.3,.75)*exp(-(r-1.)*55.)*SUNI*.10*smoothstep(-.3,.5,dot(normalize(-uOPos+d*b),uSun)); } }
  float c0 = uH*(2.*uR + uH) + dot(uO.xz,uO.xz); vec2 hit = sph(uO, d, uR, c0); bool gr = hit.x > 0. && hit.x < 1e8; float t = hit.x;
  vec3 pw = uO + d*t, n = normalize(pw), b = uRot*n; vec2 uv = uvOf(b), gx, gy; grads(uv, gx, gy); if (!gr) { gx = vec2(.001,0.); gy = vec2(0.,.001); }
  vec2 lp = vec2(uSiteX + uR*at2(pw.x, pw.y), uR*asn(pw.z/uR));
  float fw = gr ? t*uPix/max(sqrt(max(-dot(n,d),.02)),.14) : 1.; Atm A = atmOf(uBody); bool air = uBody != 1;
  vec3 T = normalize(vec3(n.y,-n.x,0.)), B = cross(T, n);
  if (gr) {
    float nl = dot(n,uSun); vec3 tS = air ? sunT(A, n*(uR+.002), uR) : vec3(1.); 
    if (uBody == 0) {
      vec3 day = texS(tDay,b,gx,gy).rgb; day = pow(day, vec3(1.75))*1.05; vec4 brc = texS(tBRC,b,gx,gy); float sea = 1. - smoothstep(.25,.6, brc.g);
      float dt = fbm(lp*.05, 6, fw*.05); day *= mix(1., .65 + .7*dt, smoothstep(3.,.4,fw)*(1.-sea));
      vec3 land = day; float sh = 0.; float ds = length(lp), w = uSite*smoothstep(75., 28., ds)*smoothstep(160.,50.,uH);
      if (w > 0.) { float s2; vec3 l2 = siteCol(lp, fw, s2); land = mix(land, l2, w); sea = mix(sea, s2, w); { float ox = lp.x - coastX(lp.y); sh = w*(ox > -.05 ? exp(-max(ox,0.)*3.5) : .35); } }
      vec3 amb = vec3(.25,.42,.75)*.055*SUNI*smoothstep(-.12,.4,nl);
      vec3 c = land*(max(nl,0.)/PI*SUNI*tS + amb); if (sea > .003) c = mix(c, ocean(lp, n, d, T, B, fw, tS, sh), sea);
      if (w > 0.) { float cx = lp.x - coastX(lp.y); float foam = smoothstep(.02,.0,abs(cx - .012 - .012*vn(vec2(lp.y*14., uTime*.12))))*vn(lp*90.)*clamp(.05/fw,0.,1.); c += w*foam*.35*SUNI/PI*max(nl,0.)*tS; }
      vec3 ni = texS(tNight,b,gx,gy).rgb; c += pow(ni, vec3(2.2))*vec3(1.,.8,.5)*1.6*smoothstep(.08,-.12,nl); col = c;
    } else if (uBody == 1) { vec3 N = n, a = moonCol(b, lp, gx, gy, fw, N, T, B); float l = max(dot(N,uSun),0.)*smoothstep(-.03,.05,nl); col = a*SUNI/PI*l*mix(1., 1.35, pow(max(dot(-d,uSun),0.),6.)); }
    else { vec3 N = n, a = marsCol(b, lp, fw, N, T, B); col = a*(max(dot(N,uSun),0.)/PI*SUNI*tS + vec3(.5,.36,.26)*.045*SUNI); }
  }
  if (air) {
    float t1 = gr ? t : 0., t0 = 0.; vec2 sh = sph(uO, d, uR + A.top, (uH - A.top)*(2.*uR + uH + A.top) + dot(uO.xz,uO.xz)); bool in2 = sh.y > 0. && sh.x < 1e8; t0 = max(0., sh.x); if (!gr) t1 = sh.y;
    if (uBody == 0) { // Wolkenschicht
      float hc = 6.5; vec2 ch = sph(uO, d, uR + hc, (uH - hc)*(2.*uR + uH + hc) + dot(uO.xz,uO.xz)); float tc = uH < hc ? ch.y : ch.x; bool vis = tc > 0. && tc < 1e8 && (!gr || tc < t);
      if (vis) { vec3 cp = uO + d*tc, cn = normalize(cp), cb = uRot*cn; vec2 lc = vec2(uSiteX + uR*at2(cp.x,cp.y), uR*asn(cp.z/uR)); float cf = tc*uPix/max(sqrt(abs(dot(cn,d))),.15);
        vec2 cu = uvOf(cb), a1, a2; grads(cu, a1, a2); float ct = textureGrad(tBRC, cu, a1, a2).b; vec2 wq = lc*.035 + uTime*.0006; float wrp = fbm(wq*1.7+8.,4,cf*.06); float f1 = fbm(wq + wrp*1.4, 8, cf*.035), f2 = fbm(lc*vec2(.22,.5) + wrp*3., 6, cf*.35); float nearK = smoothstep(4., .6, cf);
        float al = smoothstep(.12,.85, ct); float loc = smoothstep(.5,.74, f1*.72 + f2*.28 + (ct-.25)*.22); al = mix(al, loc*.85, nearK*.8); al = clamp(al + nearK*al*(f2-.5)*.8, 0., 1.); al *= smoothstep(.0,.9,abs(uH - hc))*mix(1.,.75,smoothstep(.12,.0,abs(dot(cn,d))));
        float cl = dot(cn,uSun); vec3 cT = sunT(A, cn*(uR+hc), uR); vec3 cc = vec3(.86)*(smoothstep(-.05,1.,cl)*.95/PI*SUNI*cT*(uH < hc ? .75 : 1.)*(.8+.4*f2) + vec3(.35,.5,.8)*.05*SUNI*smoothstep(-.1,.4,cl));
        col = mix(col, cc, al); if (!gr && uH < hc) {} else if (!gr) {} } }
    if (in2 && t1 > t0) { vec3 Tr, S = scatter(A, uO, d, t0, t1, uR, Tr, dith); col = col*Tr + S; }
  }
  outC = vec4(max(col, 0.), 1.);
}`;
export class Space {
  constructor(quality) {
    const L = new THREE.TextureLoader(), tx = (f, aniso = 8) => { const t = L.load('tex/' + f); t.wrapS = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = THREE.NoColorSpace; return t; };
    this.u = { uCam: { value: new THREE.Matrix3() }, uTan: { value: new THREE.Vector2() }, uShift: { value: new THREE.Vector2() }, uPix: { value: .001 }, uO: { value: new THREE.Vector3() }, uH: { value: 1 }, uR: { value: 6371 }, uBody: { value: 0 }, uOther: { value: -1 }, uRot: { value: new THREE.Matrix3() }, uInert: { value: new THREE.Matrix3() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uOPos: { value: new THREE.Vector3() }, uOR: { value: 1 }, uORot: { value: new THREE.Matrix3() }, uSiteX: { value: 0 }, uSite: { value: 0 }, uTime: { value: 0 }, uSteps: { value: quality > 1 ? 18 : quality ? 13 : 9 }, tDay: { value: tx('earth_day_4096.jpg') }, tNight: { value: tx('earth_night_4096.jpg') }, tBRC: { value: tx('earth_bump_roughness_clouds_4096.jpg') }, tMoon: { value: tx('moon_1024.jpg') } };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, vertexShader: 'out vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: FRAG, depthTest: false, depthWrite: false });
    this.scene = new THREE.Scene(); const q = new THREE.Mesh(g, m); q.frustumCulled = false; this.scene.add(q); this.cam = new THREE.Camera();
  }
}
