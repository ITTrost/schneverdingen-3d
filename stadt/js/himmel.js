// Himmel, Sonne, Umgebungslicht und Schatten in Abhängigkeit von der Uhrzeit.
import * as THREE from 'three';
import { sunPosition } from '../../js/sun.js';

const LON = 9.79, LAT = 53.118;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Himmel {
  constructor(renderer, scene) {
    this.scene = scene;
    this.richtung = new THREE.Vector3(0, 1, 0);
    this.nacht = 0;
    this.u = {
      s: { value: this.richtung }, oben: { value: new THREE.Color() }, rand: { value: new THREE.Color() },
      glut: { value: new THREE.Color() }, boden: { value: new THREE.Color() }, wolke: { value: new THREE.Color() }, nacht: { value: 0 },
    };
    this.kuppel = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform vec3 s,oben,rand,glut,boden,wolke;uniform float nacht;
        float H(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
        float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 n=normalize(d);float h=n.y;vec3 c=mix(rand,oben,pow(clamp(h,0.,1.),.5));
          vec2 q=n.xz/(max(h,0.)+.12)*1.1;float k=0.,a=.5;for(int i=0;i<5;i++){k+=a*N(q);q=q*2.1+3.;a*=.5;}
          c=mix(c,wolke,smoothstep(.5,.8,k)*smoothstep(.02,.22,h)*.8);
          float g=max(dot(n,s),0.);c+=glut*(pow(g,8.)*.25+pow(g,400.)*3.);
          if(nacht>.4){vec2 z=n.xz/(h+1.)*190.;float r=H(floor(z));c+=vec3(.8,.85,1.)*step(.994,r)*smoothstep(.45,.0,length(fract(z)-.5))*smoothstep(.05,.4,h)*(nacht-.4)*1.4*step(k,.56);}
          c=mix(c,boden,smoothstep(-.01,-.25,h));gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.kuppel.frustumCulled = false;
    this.kuppel.renderOrder = -10;
    this.kuppel.userData.noAO = true;
    scene.add(this.kuppel);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.probe = new THREE.Scene();
    this.probeKuppel = new THREE.Mesh(this.kuppel.geometry, this.kuppel.material);
    this.probeKuppel.scale.setScalar(50);
    this.probeKuppel.frustumCulled = false;
    this.probe.add(this.probeKuppel);
    this.sonne = new THREE.DirectionalLight(0xffffff, 4);
    this.sonne.castShadow = true;
    this.sonne.shadow.bias = -0.0002;
    this.sonne.shadow.autoUpdate = false;
    scene.add(this.sonne, this.sonne.target);
    scene.fog = new THREE.Fog(0xffffff, 1000, 9000);
    this.mitte = new THREE.Vector3(1e9, 0, 0);
    this.radius = 0;
  }

  /** Uhrzeit setzen: Stunde an einem Sommertag (20. Juni) oder ein echter Zeitpunkt. */
  uhrzeit(stunde, zeitpunkt) {
    const datum = zeitpunkt || new Date(Date.UTC(2026, 5, 20, 0, 0) + (stunde - 2) * 3600e3);
    const { altitude, azimuth } = sunPosition(datum, LAT, LON);
    const nacht = 1 - smooth(-8, 1, altitude), gold = 1 - smooth(3, 24, altitude);
    this.nacht = nacht;
    const mond = nacht > 0.5;
    const el = THREE.MathUtils.degToRad(mond ? 42 : Math.max(altitude, 5)), az = THREE.MathUtils.degToRad(mond ? 150 : azimuth);
    this.richtung.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    const setz = (u, tag, abend, dunkel) => u.value.setRGB(...mix(mix(tag, abend, gold), dunkel, nacht));
    setz(this.u.oben, [0.20, 0.42, 0.80], [0.24, 0.36, 0.62], [0.006, 0.011, 0.030]);
    setz(this.u.rand, [0.78, 0.88, 0.97], [1.0, 0.70, 0.45], [0.025, 0.035, 0.065]);
    setz(this.u.glut, [1.1, 0.95, 0.7], [1.5, 0.75, 0.3], [0.10, 0.11, 0.14]);
    setz(this.u.boden, [0.30, 0.32, 0.24], [0.30, 0.25, 0.19], [0.012, 0.014, 0.018]);
    setz(this.u.wolke, [1.05, 1.03, 1.0], [1.15, 0.72, 0.52], [0.03, 0.036, 0.055]);
    this.u.nacht.value = nacht;
    this.sonne.color.setRGB(...mix(mix([1, 0.86, 0.68], [1, 0.56, 0.28], gold), [0.45, 0.58, 1], nacht));
    this.sonne.intensity = mond ? 0.35 * smooth(0.5, 1, nacht) : (4.3 + 2 * gold) * smooth(-1, 7, altitude);
    const nebel = this.u.rand.value.clone().lerp(this.u.oben.value, 0.25).multiplyScalar(0.86);
    this.scene.fog.color.copy(nebel);
    this.scene.environmentIntensity = 0.68 + gold * (1 - nacht) * 0.6 + nacht * 1.1;
    this.umgebung?.dispose();
    this.umgebung = this.pmrem.fromScene(this.probe, 0, 0.1, 100);
    this.scene.environment = this.umgebung.texture;
    this.mitte.x = 1e9;                                     // Schatten neu ausrichten
  }

  schattenGroesse(n) {
    this.sonne.castShadow = n > 0;
    if (n && this.sonne.shadow.mapSize.x !== n) {
      this.sonne.shadow.mapSize.set(n, n);
      this.sonne.shadow.map?.dispose();
      this.sonne.shadow.map = null;
    }
    this.mitte.x = 1e9;
  }

  /** Schattenkarte nur neu zeichnen, wenn der Blick sie verlässt oder Kacheln dazukommen. */
  schatten(ziel, abstand, erzwingen) {
    const r = THREE.MathUtils.clamp(abstand * 1.15, 110, 900);
    if (!erzwingen && ziel.distanceTo(this.mitte) < this.radius * 0.22 && r < this.radius * 1.12 && r > this.radius * 0.55) return;
    this.radius = r * 1.1;
    this.mitte.copy(ziel);
    const { sonne } = this, c = sonne.shadow.camera;
    sonne.target.position.copy(ziel);
    sonne.position.copy(this.richtung).multiplyScalar(1500).add(ziel);
    Object.assign(c, { left: -this.radius, right: this.radius, top: this.radius, bottom: -this.radius, near: 200, far: 3000 });
    c.updateProjectionMatrix();
    sonne.shadow.normalBias = 0.08 + this.radius / 2200;
    sonne.shadow.needsUpdate = true;
  }
}
