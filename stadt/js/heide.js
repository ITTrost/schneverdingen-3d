// Heide aus der Nähe: blühende Büsche rund um die Kamera und zwei Herden Heidschnucken.
// Wo Heide wächst, steht als Raster (2,5 m) in den Kacheln; Wege und Gehölze sind ausgespart.
import * as THREE from 'three';

const M = 0.02, Z = 20, N = 50;                    // Zellen von 20 m, 50 je Kachelseite
// Weideplätze in Szenenkoordinaten (frei gewählt, zur Belebung)
const HERDEN = [[3185, 955, 38], [905, -1960, 30], [2022, -3182, 60]];

const zufall = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Bild eines Heidebuschs: dunkles Kraut unten, Blütenrispen oben. */
export function buschBild() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), r = zufall(3);
  for (let i = 0; i < 150; i++) {
    const x = 128 + (r() + r() - 1) * 96, h = (0.45 + r() * 0.5) * 122 * (1 - Math.abs(x - 128) / 190), nx = x + (x - 128) * 0.22 + (r() - 0.5) * 16;
    g.strokeStyle = `rgb(${62 + r() * 30},${66 + r() * 30},${44 + r() * 16})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - h * 0.5, nx, 128 - h); g.stroke();
    for (let k = 0; k < 17; k++) { const t = 0.42 + r() * 0.58, a = 150 + r() * 95; g.fillStyle = r() < 0.2 ? `rgb(${a * 0.5},${a * 0.52},${a * 0.36})` : `rgb(${a},${a * 0.66},${a * 0.86})`; g.beginPath(); g.arc(x + (nx - x) * t * t + (r() - 0.5) * 8, 128 - h * t, 1.6 + r() * 1.9, 0, 6.3); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function buschForm() {
  const P = [], U = [], I = [], C = [], NN = [];
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, x = Math.cos(a) / 2, z = Math.sin(a) / 2, o = k * 4; P.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z); U.push(0, 0, 1, 0, 1, 1, 0, 1); C.push(...Array(6).fill(0.5), ...Array(6).fill(1)); NN.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  return form(P, NN, U, C, I);
}
function form(P, NN, U, C, I) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
/** Heidschnucke, Blick nach +z: graues Vlies, schwarzer Kopf und schwarze Beine, Hörner. */
function schnuckeForm() {
  const P = [], NN = [], U = [], C = [], I = [], r = zufall(8);
  const dazu = (g, farbe, rau = 0) => {
    const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const f = 1 + (r() - 0.5) * rau; P.push(p.getX(i), p.getY(i), p.getZ(i)); NN.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(0, 0); C.push(...farbe.map((q) => q * f)); }
    if (g.index) for (const k of g.index.array) I.push(k + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
  };
  const vlies = [0.36, 0.345, 0.32], schwarz = [0.05, 0.045, 0.04], horn = [0.3, 0.26, 0.2];
  const ball = (x, y, z, a, b, c, f, rau) => { const g = new THREE.SphereGeometry(1, 9, 7); g.scale(a, b, c); g.translate(x, y, z); g.computeVertexNormals(); dazu(g, f, rau); };
  ball(0, 0.6, -0.02, 0.27, 0.27, 0.47, vlies, 0.35); ball(0, 0.68, 0.36, 0.17, 0.2, 0.2, [0.2, 0.19, 0.175], 0.3);
  const kopf = new THREE.SphereGeometry(1, 8, 6); kopf.scale(0.085, 0.1, 0.17); kopf.rotateX(0.5); kopf.translate(0, 0.8, 0.6); dazu(kopf, schwarz);
  for (const x of [-0.13, 0.13]) for (const z of [-0.28, 0.27]) { const b = new THREE.BoxGeometry(0.06, 0.42, 0.06); b.translate(x, 0.2, z); dazu(b, schwarz); }
  for (const s of [-1, 1]) { const h = new THREE.TorusGeometry(0.1, 0.022, 4, 8, 4.2); h.rotateY(Math.PI / 2 + s * 0.5); h.translate(s * 0.1, 0.87, 0.5); dazu(h, horn); }
  return form(P, NN, U, C, I);
}

export class Heide {
  constructor(welt, stoffe) {
    Object.assign(this, { welt, stoffe, busch: buschForm(), schaf: schnuckeForm(), zuletzt: new THREE.Vector3(1e9, 0, 0) });
  }

  /** Beim Laden einer Kachel: Herden aufstellen. */
  kachel(o) {
    o.heideZellen = new Map();
    for (const [i, [x, z, n]] of HERDEN.entries()) {
      if (Math.abs(x - o.t.x) > 500 || Math.abs(z - o.t.z) > 500) continue;
      const r = zufall(i + 40), P = [], D = [], C = [], blick = r() * 6.28; o.herde ||= [];
      for (let k = 0; k < n; k++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * 15, px = x - o.t.x + Math.cos(a) * d * 1.5, pz = z - o.t.z + Math.sin(a) * d, w = blick + (r() - 0.5) * 2.2, s = 36 + r() * 9 - (k % 5 === 0 ? 11 : 0), f = 200 + r() * 55;
        P.push(px / M, (this.welt.hoehe(px + o.t.x, pz + o.t.z) - o.yref) / M, pz / M, Math.atan2(Math.sin(w), Math.cos(w)) / Math.PI * 32767); o.herde.push([px + o.t.x, pz + o.t.z]); D.push(s, s, 0, 0); C.push(f, f, f, 255);
      }
      const m = o.instanzen(this.schaf, new Int16Array(P), new Uint8Array(D), new Uint8Array(C), this.stoffe.stein, { wirft: true }); m.userData.noAO = true; o.nah.add(m);
    }
  }

  /** Büsche in Reichweite aufbauen, ferne abräumen. */
  aktualisiere(p) {
    const weit = this.stoffe.u.krautWeit.value, hoch = p.y - this.welt.hoehe(p.x, p.z);
    if (this.zuletzt.distanceTo(p) < 5 && !this.welt.neu) return;
    this.zuletzt.copy(p);
    for (const o of this.welt.kacheln.values()) {
      if (!o.heideZellen || !o.heide) continue;
      const soll = new Set();
      if (this.welt.sicht.baum && hoch < weit) {
        const u = p.x - o.t.x + 500, w = p.z - o.t.z + 500, q = Math.sqrt(weit * weit - hoch * hoch) + Z * 0.7;
        for (let j = Math.max(0, Math.floor((w - q) / Z)); j <= Math.min(N - 1, Math.floor((w + q) / Z)); j++) for (let i = Math.max(0, Math.floor((u - q) / Z)); i <= Math.min(N - 1, Math.floor((u + q) / Z)); i++) if (Math.hypot((i + 0.5) * Z - u, (j + 0.5) * Z - w) < q) soll.add(j * N + i);
      }
      for (const [k, m] of o.heideZellen) if (!soll.has(k)) { if (m) { o.gruppe.remove(m); m.geometry.dispose(); } o.heideZellen.delete(k); }
      for (const k of soll) if (!o.heideZellen.has(k)) { const m = this.zelle(o, k % N, Math.floor(k / N)); if (m) o.gruppe.add(m); o.heideZellen.set(k, m); }
    }
  }

  zelle(o, ci, cj) {
    const r = zufall((o.t.x * 31 + o.t.z) * 2500 + cj * N + ci), P = [], D = [], C = [], je = this.welt.stufe.busch;
    let y = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const v = o.heide[(cj * 8 + j) * 400 + ci * 8 + i]; if (!v) continue;
      for (let n = je * v / 255 + r() * 0.99; n >= 1; n--) {
        const x = ci * Z + (i + r()) * 2.5 - 500, z = cj * Z + (j + r()) * 2.5 - 500, s = 0.75 + r() * 0.6, alt = r();
        y = this.welt.hoehe(x + o.t.x, z + o.t.z) - o.yref;
        P.push(x / M, y / M - 3, z / M, (r() * 2 - 1) * 32767); D.push(s * 50, s * (17 + r() * 11), 0, 0);
        const f = 0.74 + r() * 0.3; C.push(...(alt < 0.16 ? [150, 160, 105] : alt < 0.26 ? [176, 188, 158] : [212, 180, 202]).map((q) => Math.min(255, q * f)), 255);
      }
    }
    if (!P.length) return null;
    const m = o.instanzen(this.busch, new Int16Array(P), new Uint8Array(D), new Uint8Array(C), this.stoffe.kraut, { sph: new THREE.Sphere(new THREE.Vector3(ci * Z - 490, y, cj * Z - 490), 20) });
    m.userData.noAO = true; return m;
  }
}
