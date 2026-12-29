// Materialien: Hauswände und Dächer, Boden, Wege, Fenster, Bäume.
// Die Kacheldaten sind ganzzahlig gepackt; die Shader rechnen sie in Meter um.
import * as THREE from 'three';
import { buschBild } from './heide.js';
import { grasBild } from './ausflug.js';

let saat = 7;
const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
const N = 512;

function leinwand(n, f) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  f(c.getContext('2d', { willReadFrequently: true }), n);
  return c.getContext('2d').getImageData(0, 0, n, n).data;
}
const grau = (v) => `rgb(${v},${v},${v})`;

// Je Wandstoff ein Bild für die Farbe und eines für die Höhe (Relief)
const BILDER = [
  (g, n, h) => { // Klinker, Kachel 1 m
    g.fillStyle = h ? grau(60) : '#cfc8bd'; g.fillRect(0, 0, n, n);
    const H = n / 13, W = n / 4;
    for (let y = 0; y < 13; y++) for (let x = -1; x < 5; x++) { const v = h ? 215 + zufall() * 40 : 185 + zufall() * 70; g.fillStyle = grau(v); g.fillRect(x * W + (y % 2) * W / 2 + 3, y * H + 3, W - 6, H - 6); }
  },
  (g, n) => { const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 230 + zufall() * 25; d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); }, // Putz
  (g, n, h) => { // Dachpfannen
    const k = 8, s = n / k;
    for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) {
      const t = h ? 0 : zufall() * 34 - 17;
      for (let i = 0; i < s; i++) { const a = Math.sin(i / s * Math.PI); g.fillStyle = grau((h ? 70 + 170 * a : 176 + 58 * a) + t); g.fillRect(x * s + i, y * s, 1, s); }
      g.fillStyle = h ? grau(30) : 'rgba(0,0,0,.38)'; g.fillRect(x * s, y * s + s - 6, s, 6);
    }
  },
  (g, n) => { g.fillStyle = grau(235); g.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { g.fillStyle = grau(205 + zufall() * 50); g.fillRect(zufall() * n, zufall() * n, 3, 3); } }, // glatt / Kies
  (g, n, h) => { // Holzschalung
    for (let x = 0; x < 8; x++) { const v = h ? 220 : 185 + zufall() * 60; g.fillStyle = grau(v); g.fillRect(x * n / 8, 0, n / 8, n); g.fillStyle = grau(h ? 40 : 90); g.fillRect(x * n / 8, 0, 5, n); for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(0,0,0,${zufall() * 0.12})`; g.fillRect(x * n / 8 + zufall() * 58, 0, 2, n); } }
  },
  (g, n, h) => { // Feldstein: unregelmäßige Findlinge in hellem Mörtel
    const K = [], d = g.createImageData(n, n), ton = [[1, .97, .93], [.93, .86, .8], [.86, .9, .95], [1, .93, .8], [.78, .77, .78]];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) K.push([(x + .5 + (y % 2) * .5 + (zufall() - .5) * .62) / 6, (y + .5 + (zufall() - .5) * .62) / 8, 130 + zufall() * 95, ton[Math.floor(zufall() * 5)]]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let a = 9, b = 9, k = K[0];
      for (const q of K) { let u = Math.abs(x / n - q[0]) % 1, v = Math.abs(y / n - q[1]) % 1; u = Math.min(u, 1 - u); v = Math.min(v, 1 - v) * 1.15; const e = u * u + v * v; if (e < a) { b = a; a = e; k = q; } else if (e < b) b = e; }
      const r = Math.sqrt(b) - Math.sqrt(a), t = Math.min(1, Math.max(0, (r - .012) / .03)), z = zufall() * 16 - 8;
      const c = h ? [1, 1, 1].map(() => 40 + 200 * Math.min(1, r / .07)) : k[3].map((w) => 188 * (1 - t) + (k[2] * w + z) * t);
      d.data.set([...c, 255], (y * n + x) * 4);
    }
    g.putImageData(d, 0, 0);
  },
  (g, n, h) => { // Fachwerk mit Klinkergefachen, Kachel 3 m
    BILDER[0](g, n, h); const s = n / 2;
    g.drawImage(g.canvas, 0, 0, n, n, 0, 0, s, s); g.drawImage(g.canvas, 0, 0, s, s, s, 0, s, s); g.drawImage(g.canvas, 0, 0, n, s, 0, s, n, s);
    g.fillStyle = h ? grau(255) : '#4a3a30'; for (const p of [0, 0.5]) { g.fillRect(p * n, 0, 34, n); g.fillRect(0, p * n, n, 34); }
  },
  (g, n, h) => { // Reet, Kachel 2 m
    g.fillStyle = grau(h ? 120 : 200); g.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { g.fillStyle = grau((h ? 60 : 150) + zufall() * (h ? 190 : 100)); const x = zufall() * n, y = zufall() * n, l = 14 + zufall() * 40; g.fillRect(x, y, 2, l); g.fillRect(x, y - n, 2, l); }
  },
];

function stoffTextur(maxAniso) {
  const data = new Uint8Array(N * N * 4 * BILDER.length);
  BILDER.forEach((f, k) => {
    saat = 11 + k; const a = leinwand(N, (g, n) => f(g, n, false));
    saat = 11 + k; const b = leinwand(N, (g, n) => f(g, n, true));
    const o = k * N * N * 4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { // Zeile 0 = unten
      const q = ((N - 1 - y) * N + x) * 4, z = o + (y * N + x) * 4;
      data[z] = a[q]; data[z + 1] = a[q + 1]; data[z + 2] = a[q + 2]; data[z + 3] = b[q];
    }
  });
  const t = new THREE.DataArrayTexture(data, N, N, BILDER.length);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: maxAniso, needsUpdate: true });
  return t;
}

const RELIEF = `
vec3 relief(vec3 p, vec3 n, float h){
  vec3 sx=dFdx(p),sy=dFdy(p);vec3 r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);
}`;
const RAUSCH = `
float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float rs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;

/** Mehrere Ersetzungen im Shader; meldet, wenn eine Stelle fehlt. */
function ersetze(src, paare) {
  for (const [a, b] of paare) {
    if (!src.includes(a)) console.error('Shaderstelle fehlt:', a);
    src = src.replace(a, b);
  }
  return src;
}

export function stoffe(renderer) {
  const leer = new THREE.DataTexture(new Uint8Array(4), 1, 1); leer.needsUpdate = true;
  const u = { nacht: { value: 0 }, maske: { value: leer }, flaechen: { value: new THREE.Vector3() }, linien: { value: 0 }, krautWeit: { value: 90 }, fernbild: { value: leer }, fernAb: { value: 3000 }, stoff: { value: stoffTextur(Math.min(8, renderer.capabilities.getMaxAnisotropy())) } };

  // Ebenen „Heide“, „Wald“, „Moor“ färben Boden, Wege und Bäume; Ausdehnung wie das Übersichtsbild
  const EBENEN = `uniform sampler2D ebMaske;uniform vec3 flaechen;
    vec3 ebene(vec3 c,vec2 p){if(flaechen==vec3(0.))return c;vec3 m=smoothstep(.35,.65,texture2D(ebMaske,vec2((p.x+13700.)/26000.,(12000.-p.y)/26000.)).rgb)*flaechen;
      float l=.35+1.6*dot(c,vec3(.3,.6,.1));c=mix(c,vec3(.50,.12,.46)*l,m.r*.72);c=mix(c,vec3(.04,.36,.11)*l,m.g*.7);return mix(c,vec3(.05,.27,.52)*l,m.b*.75);}`;
  const mitEbenen = (s) => { s.uniforms.ebMaske = u.maske; s.uniforms.flaechen = u.flaechen; s.uniforms.linien = u.linien; };

  // --- Häuser
  const haus = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  haus.onBeforeCompile = (s) => {
    s.uniforms.stoff = u.stoff;
    s.vertexShader = ersetze(s.vertexShader, [
      ['#include <common>', '#include <common>\nattribute vec2 uv0;varying vec2 vM;flat varying int vMat;'],
      ['#include <uv_vertex>', '#include <uv_vertex>\nvM=uv0*.01;vMat=int(color.a*255.+.5);'],
    ]);
    s.fragmentShader = ersetze(s.fragmentShader, [
      ['#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray stoff;varying vec2 vM;flat varying int vMat;float hoeh;${RELIEF}
        // Fuge der Breite b im Abstand p; in der Ferne verläuft sie, statt zu flimmern
        float fuge(float x,float p,float b){float q=x/p,w=fwidth(q),h=b/p*.5;return (1.-smoothstep(h,h+w,abs(fract(q+.5)-.5)))*mix(1.,h*2.,smoothstep(.15,.6,w));}
        float wurf(float n){return fract(sin(n*12.9898)*43758.5453);}
        // Bleche, Fassadenplatten, Solarmodule und Lamellen
        vec3 blech(vec3 c){
          if(vMat==9){float q=vM.x/.25,w=fwidth(q),r=abs(fract(q)-.5)*2.;return c*mix(.74+.34*smoothstep(.3,.55,r),.95,smoothstep(.2,.7,w));}
          if(vMat==10)return c*(.97+.06*wurf(floor(vM.x/.52+.5)))*(1.-.42*fuge(vM.x,.52,.03));
          if(vMat==11){float z=max(fuge(vM.x,.1667,.007),fuge(vM.y,.165,.007));return mix(mix(c,c*1.7+.01,z*.55),vec3(.32,.34,.36),max(fuge(vM.x,1.,.035),fuge(vM.y,1.65,.035)));}
          if(vMat==12){float r=floor(vM.y/.34);return c*(.95+.1*wurf(r*3.1+floor((vM.x+wurf(r)*2.6)/2.6)))*(1.-.5*max(fuge(vM.y,.34,.014),fuge(vM.x+wurf(r)*2.6,2.6,.014)));}
          if(vMat==14){float r=floor(vM.y/.16);return c*(.92+.13*wurf(r*3.1+floor((vM.x+wurf(r)*3.7)/3.7)))*(1.-.42*fuge(vM.y,.16,.014));}   // waagerechte Bretter
          return c*(1.-.45*fuge(vM.y,.085,.035));}`],
      ['#include <color_fragment>', `
        float mass=vMat==0?1.:vMat==1?.7:vMat==2?.42:vMat==3?.5:vMat==4||vMat==8?1.:vMat==5||vMat==7?.5:.33;
        vec4 tx=texture(stoff,vec3(vM*mass,float(vMat==8?4:vMat)));hoeh=tx.a;
        // Heller Klinker ist gleichmäßiger gebrannt: ruhigeres Muster, Farbe bleibt satt
        float hell=vMat==0?smoothstep(.56,.76,dot(vColor.rgb,vec3(.3,.6,.1))):0.;
        if(hell>0.){vec3 mitte=textureLod(stoff,vec3(vM,0.),9.).rgb;float tg=dot(tx.rgb,vec3(.3,.6,.1)),mg=dot(mitte,vec3(.3,.6,.1));tx.rgb=mix(tx.rgb,vec3(mix(mg,tg,.35))*1.06,hell);}
        vec3 c=pow(vColor.rgb,vec3(2.2))*pow(tx.rgb,vec3(2.2));
        if(vMat!=2&&vMat!=3&&vMat<7){c*=mix(.8,1.,smoothstep(0.,2.,vM.y));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,vMat==0||vMat==6?mix(.64,.95,hell):.85)*1.12;if(vM.y<.42)c=mix(c,vec3(.13,.12,.11),.75);}
        if(vMat>8){c=blech(pow(vColor.rgb,vec3(2.2)));hoeh=0.;}
        diffuseColor=vec4(c,1.);`],
      ['#include <normal_fragment_maps>', 'normal=relief(-vViewPosition,normal,hoeh*(vMat==2?.045:vMat==7?.03:vMat==1||vMat==3?.0:.014));'],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor=vMat==2?.76:vMat==11?.3:vMat>8?.6:.92;'],
    ]);
  };

  // --- Boden (Luftbild mit feiner Körnung)
  const bodenShader = (maske) => (s) => {
    if (maske) s.uniforms.maske = maske; else { s.uniforms.fernbild = u.fernbild; s.uniforms.fernAb = u.fernAb; }
    mitEbenen(s);
    s.vertexShader = ersetze(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vW;'], ['#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;']]);
    s.fragmentShader = ersetze(s.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying vec3 vW;${maske ? 'uniform sampler2D maske;' : 'uniform sampler2D fernbild;uniform float fernAb;'}uniform float linien;${EBENEN}${RAUSCH}`],
      ['#include <map_fragment>', `#include <map_fragment>
        ${maske ? 'if(texture2D(maske,vMapUv).r>.5)discard;' : ''}
        float dn=length(vViewPosition);
        ${maske ? '' : '// Wo keine Bäume mehr gezeichnet werden, zeigt der Boden wieder die Kronen aus dem Luftbild\n        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(fernbild,vec2((vW.x+13700.)/26000.,(12000.-vW.z)/26000.)).rgb,smoothstep(fernAb*.62,fernAb*1.02,dn));'}
        ${maske ? '' : `// Befestigte Höfe und Parkplätze: im Luftbild hell und voll verwischter Autos. Nah geglättet, mit feinem Belag.
        {vec3 m=textureLod(map,vMapUv,3.6).rgb;float hi=max(m.r,max(m.g,m.b)),lo=min(m.r,min(m.g,m.b));
          float bef=smoothstep(.34,.18,(hi-lo)/max(hi,.01))*smoothstep(.13,.24,dot(m,vec3(.3,.6,.1)))*(1.-smoothstep(500.,1300.,dn));
          diffuseColor.rgb=mix(diffuseColor.rgb,m*(.93+.14*rs(vW.xz*.35)),bef*.86);}`}
        {float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));if(l>.18)diffuseColor.rgb*=(.18+(l-.18)*.4)/l;}
        diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,1.12);
        if(dn<260.){float g=rs(vW.xz*5.)*.5+rs(vW.xz*21.)*.5;float gr=clamp((diffuseColor.g-max(diffuseColor.r,diffuseColor.b))*14.,0.,1.);
          diffuseColor.rgb*=1.+(g-.5)*(.3+.55*gr)*(1.-smoothstep(60.,260.,dn));}
        diffuseColor.rgb=ebene(diffuseColor.rgb,vW.xz);
        if(linien>0.){float q=vW.y/10.,w=fwidth(q);float a=(1.-smoothstep(w,w*2.,abs(fract(q+.5)-.5)))*.55;q/=5.;w=fwidth(q);a=max(a,(1.-smoothstep(w*1.5,w*2.8,abs(fract(q+.5)-.5)))*.95);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.13,.04),a*(1.-smoothstep(.2,.5,w*5.)));}`],
    ]);
  };
  const boden = (map) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 1 }); m.onBeforeCompile = bodenShader(null); m.customProgramCacheKey = () => 'boden'; return m; };
  const ferne = (map, maske) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 1 }); m.onBeforeCompile = bodenShader({ value: maske }); m.customProgramCacheKey = () => 'ferne'; return m; };

  // --- Wege und Wasser
  const weg = new THREE.MeshStandardMaterial({ roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  weg.onBeforeCompile = (s) => {
    s.uniforms.nacht = u.nacht;
    s.vertexShader = ersetze(s.vertexShader, [
      ['#include <common>', '#include <common>\nattribute float typ;flat varying int vT;varying vec3 vW;'],
      ['#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'],
      ['#include <fog_vertex>', '#include <fog_vertex>\nvT=int(typ+.5);vW=(modelMatrix*vec4(transformed,1.)).xyz;'],
    ]);
    s.fragmentShader = ersetze(s.fragmentShader, [
      ['#include <common>', `#include <common>\nflat varying int vT;varying vec3 vW;${RAUSCH}`],
      ['#include <color_fragment>', `
        float dn=length(vViewPosition),nah=1.-smoothstep(40.,220.,dn);vec2 p=vW.xz;
        float g=rs(p*18.),gr=rs(p*.35);vec3 c;
        if(vT==0){c=vec3(.33,.27,.235);vec2 q=fract(vec2(p.x+p.y,p.x-p.y)*3.2);float f=step(.08,q.x)*step(.08,q.y);c*=mix(1.,.72+.32*f,nah);}
        else if(vT==1)c=vec3(.085,.087,.092);else if(vT==2)c=vec3(.19,.175,.16);
        else if(vT==3)c=vec3(.30,.255,.19);else if(vT==4)c=vec3(.25,.21,.145);
        else if(vT==5){c=vec3(.36,.24,.185);vec2 q=fract(p*vec2(4.,8.)+vec2(floor(p.y*8.)*.5,0.));c*=mix(1.,.74+.3*step(.07,q.x)*step(.1,q.y),nah);}
        else if(vT==11){c=vec3(.27,.122,.09);vec2 q=fract(p*vec2(4.,8.)+vec2(floor(p.y*8.)*.5,0.));c*=mix(1.,.72+.32*step(.07,q.x)*step(.1,q.y),nah);}
        else if(vT==12){c=vec3(.41,.395,.365)*(.8+.36*rs(p*.09))*(.93+.12*rs(p*1.7));vec2 q=abs(fract(p/6.)-.5);c*=mix(1.,1.-.3*step(.494,max(q.x,q.y)),nah);}else if(vT==13)c=vec3(.205,.204,.202)*(.78+.42*rs(p*.07));else if(vT==14)c=vec3(.40,.275,.245)*(.84+.26*rs(p*.35))*(.9+.2*rs(p*4.));
        else if(vT==15){vec2 e=vec2(.846,.533),q=vec2(dot(p,e),dot(p,vec2(-e.y,e.x)))/vec2(.75,.75);q.x+=mod(floor(q.y),2.)*.5;vec2 z=floor(q),f=abs(fract(q)-.5);float r=fract(sin(dot(z,vec2(12.99,78.23)))*43758.5);c=vec3(.30,.285,.25)*(.82+.32*rs(p*.16))*mix(1.,.9+.2*r,nah);c=mix(c,vec3(.13,.13,.10),step(.482,max(f.x,f.y))*nah*.75);}
        // Sportbeläge: 16 Kunststoffbahn, 17 Kunstrasen, 18 und 19 gemähter Rasen (Stadion, übrige Plätze), 20 Tennissand, 21 besandeter Altbelag
        else if(vT==16)c=vec3(.25,.073,.058)*(.86+.24*rs(p*.12))*(.94+.12*rs(p*2.));
        else if(vT>16&&vT<20){vec2 e=vT==18?vec2(-.5385,.8426):vec2(-.244,.97);float s=dot(p,e)/(vT==17?3.8:5.5),w=fwidth(s)*2.,k=mix(smoothstep(-w,w,sin(s*6.2832)),.5,clamp(w*2.,0.,1.));
          c=vT==17?vec3(.043,.118,.056)*(.93+.14*k)*(.9+.2*rs(p*.2)):vec3(.072,.165,.042)*(.9+.2*k)*(.74+.5*rs(p*.11));if(vT!=17)c=mix(c,vec3(.17,.17,.075),smoothstep(.62,.95,rs(p*.06+9.))*.45);c*=1.+(g-.5)*.5*nah;}
        else if(vT==20)c=vec3(.42,.185,.11)*(.88+.22*rs(p*.22))*(.95+.1*rs(p*3.));else if(vT==21)c=vec3(.34,.35,.27)*(.85+.28*rs(p*.18));
        else if(vT==6)c=vec3(.72);else if(vT==7)c=mix(vec3(.018,.035,.035),vec3(.03,.05,.04),gr);
        else if(vT==8)c=vec3(.20,.175,.155)*(.7+.6*rs(p*9.));else if(vT==9)c=vec3(.42,.41,.39);else c=vec3(.16,.13,.11);
        if(vT<6||(vT>10&&vT!=12))c*=(.86+.28*gr)*(1.+(g-.5)*.35*nah);diffuseColor=vec4(c,1.);`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor=vT==7?.07:vT==10?.4:.95;'],
      ['#include <normal_fragment_maps>', 'if(vT==7){vec2 q=vW.xz*.9;normal=normalize(normal+.045*(viewMatrix*vec4(rs(q)-.5,0.,rs(q+7.)-.5,0.)).xyz);}'],
    ]);
  };

  // --- Bauteile je Fenster, Tür, Laden: Lage (xyz, Drehung) und Maß stecken in den Instanzdaten
  const instanz = (m, { glas = false, baum = 0, tiefe = false, kraut = false } = {}) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { nacht: u.nacht }); mitEbenen(s);
      const kopf = baum
        ? 'attribute vec4 iP,iD;attribute vec4 iC;attribute vec4 art;varying vec3 vF;varying vec2 vB;varying vec2 vL;varying float vS;varying vec3 vO;\nmat2 dr(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}'
        : 'attribute vec4 iP,iD;attribute vec4 iC;varying vec4 vI;varying vec2 vG;\nmat2 dr(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}';
      const lage = baum ? `
        float hh=iD.x/8.,rr=iD.y/30.,sd=iP.w,kf=step(.5,iD.z)*step(9.,hh)*step(mod(sd,10.),5.5);
        float tr=iD.z>.5?mix(.08,.45,kf):min(.28,1.9/hh);vec3 q=position;q.xz=dr(sd)*q.xz;
        ${baum === 3 ? 'rr=min(rr*1.55,hh*.5);' : ''}
        float bk=step(.5,iD.w);tr=mix(tr,max(tr,.3),bk);   // bk = Birke: weißer Stamm, lichte, hängende Krone
        if(art.a<.5)q*=vec3(mix(.021,.0165,bk)*hh,mix(.62,.8,bk)*hh,mix(.021,.0165,bk)*hh);else{q.xz*=rr*(1.+.12*sin(sd*3.));q.y=hh*(tr+(1.-tr)*.5)+q.y*hh*(1.-tr)*.5;q.y-=bk*.09*hh*dot(position.xz,position.xz);}
        vec3 transformed=q+iP.xyz*.02;vL=uv;vS=art.a-.25*bk;vO=position;
        vF=pow(iC.rgb,vec3(2.2));vB=(modelMatrix*vec4(iP.xyz*.02,1.)).xz;` : `
        float an=iP.w/32767.*PI;vec3 q=position*vec3(iD.x/40.,iD.y/40.,1.);q.xz=dr(-an)*q.xz;vec3 transformed=q+iP.xyz*.02;
        vI=vec4(iC.rgb,fract(iP.x*.0137+iP.y*.031+iP.z*.0071));vG=position.xy;
        ${kraut ? 'float kd=distance((modelMatrix*vec4(iP.xyz*.02,1.)).xyz,cameraPosition);transformed=iP.xyz*.02+q*(1.-smoothstep(krautWeit*.55,krautWeit,kd));' : ''}`;
      if (kraut) { s.uniforms.krautWeit = u.krautWeit; }
      s.vertexShader = ersetze(s.vertexShader, [['#include <common>', '#include <common>\n' + (kraut ? 'uniform float krautWeit;' : '') + kopf], ['#include <begin_vertex>', lage]]);
      if (!tiefe) {
        s.vertexShader = ersetze(s.vertexShader, [['#include <beginnormal_vertex>', baum
          ? 'vec3 objectNormal=normal;objectNormal.xz=dr(iP.w)*objectNormal.xz;'
          : 'vec3 objectNormal=normal;objectNormal.xz=dr(-iP.w/32767.*PI)*objectNormal.xz;']]);
      }
      if (baum) {
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vF;varying vec2 vB;varying vec2 vL;varying float vS;varying vec3 vO;uniform sampler2D blatt;uniform float nacht;' + EBENEN + RAUSCH + '\nvoid main() {' + (baum === 1 ? 'if(vS>.5&&texture2D(blatt,vL).a<.45)discard;' : ''));
        if (baum === 1) s.uniforms.blatt = { value: m.userData.blatt };
        if (!tiefe && m.isMeshStandardMaterial) {
          s.fragmentShader = ersetze(s.fragmentShader, [
            ['#include <color_fragment>', `vec3 f=vF;float mx=max(max(f.r,f.g),max(f.b,.004));bool rot=f.r>f.g*1.25;
              f/=mx;if(!rot)f=vec3(f.r*.5+f.g*.27,f.g*.95,f.b*.42+f.g*.12);f*=.155+.16*mx;
              ${baum === 1 ? 'f*=pow(texture2D(blatt,vL).rgb,vec3(2.2))*vColor.r*1.55;' : 'f*=(.18+1.1*(rs(vO.xz*6.+3.)*.34+rs(vO.xy*7.)*.33+rs(vO.zy*7.+9.)*.33))*vColor.r*1.02;'}
              if(vS<.5){f=vec3(.10,.07,.05);if(vS<-.1){float bd=rs(vec2(vO.y*52.,atan(vO.x,vO.z)*1.6));f=mix(vec3(.50,.49,.45),vec3(.045,.04,.038),max(smoothstep(.72,.8,bd)*.9,1.-smoothstep(.02,.1,vO.y)));}}diffuseColor.rgb=ebene(f,vB);`],
            ['#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*${baum === 1 ? '.42' : '.12'}*(1.-nacht);`],
            ['#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')],
          ]);
        }
      } else if (tiefe) { /* nur die Lage zählt */ } else if (glas) {
        s.fragmentShader = ersetze(s.fragmentShader, [
          ['#include <common>', '#include <common>\nvarying vec4 vI;varying vec2 vG;uniform float nacht;'],
          ['#include <emissivemap_fragment>', 'float an=step(.62,fract(vI.a*7.31));totalEmissiveRadiance+=mix(vec3(1.,.62,.28),vec3(1.,.8,.55),fract(vI.a*3.7))*an*nacht*nacht*(.55+.6*fract(vI.a*5.3));'],
        ]);
      } else {
        s.fragmentShader = ersetze(s.fragmentShader, [
          ['#include <common>', '#include <common>\nvarying vec4 vI;varying vec2 vG;uniform float nacht;'],
          ['#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=pow(vI.rgb,vec3(2.2));'],
        ]);
        if (kraut) s.fragmentShader = ersetze(s.fragmentShader, [['#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')]]);
      }
    };
    m.customProgramCacheKey = () => `inst${+glas}${baum}${+tiefe}${+kraut}${m.type}`;
    return m;
  };
  const rahmen = instanz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
  const glas = instanz(new THREE.MeshStandardMaterial({ color: 0x2a3640, roughness: 0.06, metalness: 0.55, envMapIntensity: 1.5 }), { glas: true });
  const stein = instanz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));

  const kraut = instanz(new THREE.MeshStandardMaterial({ map: buschBild(), alphaTest: 0.35, vertexColors: true, roughness: 1, side: THREE.DoubleSide }), { kraut: true });
  const gras = instanz(new THREE.MeshStandardMaterial({ map: grasBild(), alphaTest: 0.35, vertexColors: true, roughness: 1, side: THREE.DoubleSide }), { kraut: true });

  const bauTiefe = instanz(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { tiefe: true });

  // Laternen: leuchtender Kopf und warmer Lichtkreis auf dem Boden, nur nachts
  const kopf = instanz(new THREE.MeshStandardMaterial({ color: 0xddddcc, emissive: 0xffc27a, emissiveIntensity: 0 }));
  const kreis = instanz(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -30 }));
  const schilder = new Set();
  const nachtLicht = (n) => {
    u.nacht.value = n; kopf.emissiveIntensity = n * 6; kreis.color.setRGB(0.55 * n, 0.34 * n, 0.15 * n);
    for (const m of schilder) m.emissiveIntensity = n * 0.8;
  };

  // --- Bäume
  saat = 5;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 330; i++) { const a = zufall() * 6.28, r = Math.sqrt(zufall()) * 113; g.fillStyle = grau(165 + zufall() * 90); g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(zufall() * 6.28); g.beginPath(); g.ellipse(0, 0, 9, 4.6, 0, 0, 6.3); g.fill(); g.restore(); }
  const blatt = new THREE.CanvasTexture(c); blatt.anisotropy = 4;
  const mitBlatt = (m) => { m.userData.blatt = blatt; return m; };
  const laub = instanz(mitBlatt(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, vertexColors: true, envMapIntensity: 2.6 })), { baum: 1 });
  const laubTiefe = instanz(mitBlatt(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })), { baum: 1, tiefe: true });
  const kugel = [2, 3].map((b) => instanz(new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true, envMapIntensity: 1.9 }), { baum: b }));
  const kugelTiefe = instanz(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { baum: 2, tiefe: true });
  // --- Hecken: dichtes kleines Laub als Rauschen in Farbe und Relief
  const hecke = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  hecke.onBeforeCompile = (s) => {
    mitEbenen(s);
    s.vertexShader = ersetze(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vW;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;']]);
    s.fragmentShader = ersetze(s.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying vec3 vW;${EBENEN}${RAUSCH}\nfloat blaetter(vec3 p){return rs(p.xz*13.+p.y*5.)*.45+rs(p.xy*17.+p.z*7.)*.3+rs(p.zy*17.+p.x*7.)*.25;}`],
      ['#include <color_fragment>', `#include <color_fragment>
        float hn=smoothstep(70.,12.,distance(vW,cameraPosition)),bl=blaetter(vW);
        diffuseColor.rgb*=mix(.92,.3+1.35*bl,.35+.65*hn)*(.8+.4*rs(vW.xz*.6));diffuseColor.rgb=ebene(diffuseColor.rgb,vW.xz);`],
      ['#include <normal_fragment_maps>', 'vec3 bn=vec3(blaetter(vW+vec3(.05,0,0)),blaetter(vW+vec3(0,.05,0)),blaetter(vW+vec3(0,0,.05)))-bl;normal=normalize(normal-(viewMatrix*vec4(bn,0.)).xyz*2.2*hn);'],
    ]);
  };
  // Normalen für die Umgebungsverdeckung
  const nBasis = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  nBasis.blending = THREE.NoBlending;
  return { u, kopf, kreis, schilder, nachtLicht, bauTiefe, kraut, gras, haus, boden, ferne, weg, rahmen, glas, stein, laub, laubTiefe, kugel, kugelTiefe, hecke, nBasis };
}

// ------------------------------------------------------------------ Grundformen
export function kaesten(liste) {
  const P = [], NN = [], C = [], I = [];
  for (const [w, h, d, x, y, z, c] of liste) {
    const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z);
    const o = P.length / 3;
    P.push(...b.attributes.position.array); NN.push(...b.attributes.normal.array);
    for (let i = 0; i < 24; i++) C.push(...(c || [1, 1, 1]));
    for (const k of b.index.array) I.push(k + o);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}

export function baumFormen() {
  saat = 99;
  const fertig = (P, NN, U, C, A, I) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('art', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); return g;
  };
  const stamm = (P, NN, U, C, A, I) => {
    const o = P.length / 3;
    for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.2832, x = Math.cos(a), z = Math.sin(a); for (const [y, r] of [[-0.02, 1.1], [1, 0.6]]) { P.push(x * r, y, z * r); NN.push(x, 0, z); U.push(0, 0); C.push(1, 1, 1); A.push(0, 0, 0, 0); } }
    for (let i = 0; i < 6; i++) I.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2);
  };
  const krone = (nadel, n) => {
    const P = [], NN = [], U = [], C = [], A = [], I = [], q = new THREE.Quaternion(), v = new THREE.Vector3(), ball = [];
    for (let i = 0; i < 7; i++) { const t = zufall() * 6.28, p = zufall() * 1.7 - 0.55, w = Math.sqrt(1 - p * p * 0.4); ball.push([Math.cos(t) * 0.52 * w, p * 0.55, Math.sin(t) * 0.52 * w, 0.42 + zufall() * 0.2]); }
    for (let i = 0; i < n; i++) {
      let x, y, z, s;
      if (nadel) { const h = zufall() ** 0.8, t = zufall() * 6.28, r = (1 - h) * 0.95 * (0.55 + zufall() * 0.45); x = Math.cos(t) * r; z = Math.sin(t) * r; y = h * 2 - 1; s = 0.34 * (1 - h * 0.55); }
      else { const l = ball[i % 7]; v.set(zufall() - 0.5, zufall() - 0.42, zufall() - 0.5).normalize().multiplyScalar(l[3] * (0.8 + zufall() * 0.2)); x = l[0] + v.x; y = l[1] + v.y; z = l[2] + v.z; s = 0.2 + zufall() * 0.1; }
      q.setFromEuler(new THREE.Euler(zufall() * 3, zufall() * 6.28, zufall() * 3));
      const o = P.length / 3, nn = v.set(x, y * 0.8 + 0.25, z).normalize().clone(), sh = (0.5 + 0.5 * Math.min(1, Math.hypot(x, y, z))) * (0.72 + 0.28 * (y * 0.5 + 0.5));
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((a - 0.5) * 2 * s, (b - 0.5) * 2 * s, 0).applyQuaternion(q); P.push(x + v.x, y + v.y, z + v.z); NN.push(nn.x, nn.y, nn.z); U.push(a, b); C.push(sh, sh, sh); A.push(0, 0, 0, 1); }
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    stamm(P, NN, U, C, A, I);
    return fertig(P, NN, U, C, A, I);
  };
  const kugel = (detail, nadel, mitStamm) => {
    const b = new THREE.IcosahedronGeometry(1, detail), p = b.attributes.position, P = [], NN = [], U = [], C = [], A = [], I = [], v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const w = detail ? 0.86 + 0.2 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 4 + 2) * Math.sin(v.z * 6) : 0.92, n = v.clone().normalize();
      if (nadel) { const h = (v.y + 1) / 2; v.x *= 1 - h * 0.85; v.z *= 1 - h * 0.85; n.y = 0.5; n.normalize(); }
      v.multiplyScalar(w * (detail && !nadel ? 0.93 + 0.14 * Math.sin(v.x * 9 + v.z * 7) * Math.cos(v.y * 8) : 1)); P.push(v.x, v.y, v.z); NN.push(n.x, n.y, n.z); U.push(0, 0); const s = 0.62 + 0.38 * (v.y * 0.5 + 0.5); C.push(s, s, s); A.push(0, 0, 0, 1); I.push(i);
    }
    if (mitStamm) stamm(P, NN, U, C, A, I);
    return fertig(P, NN, U, C, A, I);
  };
  return { laub: [krone(false, 230), krone(false, 230)], nadel: krone(true, 170), mittel: [kugel(1, false, true), kugel(1, true, true)], fern: [kugel(0, false, false), kugel(0, true, false)] };
}
