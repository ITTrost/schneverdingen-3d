// Hecken an Gartengrenzen: Lage, Länge und Farbton aus dem Luftbild erkannt (tools/stadt_hecken.py), Höhe grob geschätzt.
import * as THREE from 'three';
import { imVieleck } from './neubau.js';
import { url } from './welt.js';

const zufall = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// Querschnitt von links unten über die Oberkante nach rechts unten: [quer, Höhe als Anteil, Normale quer, Normale hoch, Helligkeit]
const FORM = [[-0.38, -0.12, -1, 0, 0.5], [-0.45, 0.5, -1, 0.1, 0.82], [-0.36, 0.95, -0.7, 0.7, 1], [0, 1.02, 0, 1, 1.12], [0.36, 0.95, 0.7, 0.7, 1], [0.45, 0.5, 1, 0.1, 0.82], [0.38, -0.12, 1, 0, 0.5]];
const K = FORM.length;

export class Hecken {
  constructor(welt, stoff) {
    Object.assign(this, { welt, stoff });
    this.daten = fetch(url('hecken.json')).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  }

  /** Beim Laden einer Kachel: alle Hecken darin als ein Netz. */
  async kachel(o) {
    const A = await this.welt.ausflug.daten, eigene = (A?.hecken || []).filter(([x, z]) => Math.abs(x - o.t.x) < 500 && Math.abs(z - o.t.z) < 500);   // Hecken nachgebauter Höfe: [x0, z0, x1, z1, Höhe, r, g, b]
    const D = [...((await this.daten)[o.t.k] || []), ...eigene.flatMap((h) => h.map((v, i) => (i < 5 ? v * 10 : v)))], nEigen = D.length - eigene.length * 8; if (!D.length || this.welt.kacheln.get(o.t.k) !== o) return;
    const frei = A?.heckenfrei || [];   // nachgebaute Höfe, in denen die erkannten Hecken nicht stimmen
    const P = [], NN = [], C = [], I = [], f = new THREE.Color(), lage = [];
    for (let i = 0; i < D.length; i += 8) {
      const x0 = D[i] / 10, z0 = D[i + 1] / 10, x1 = D[i + 2] / 10, z1 = D[i + 3] / 10, h = D[i + 4] / 10, l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(3, Math.ceil(l / 0.9)), r = zufall(1 + Math.abs(D[i] * 31 + D[i + 1]) % 99991);
      if (i < nEigen && frei.some((V) => imVieleck(V, (x0 + x1) / 2, (z0 + z1) / 2))) continue;
      const ux = (x1 - x0) / l, uz = (z1 - z0) / l, b = 0.85 + h * 0.12, o0 = P.length / 3; lage.push([x0, z0, x1, z1, h, o0, n]);
      f.setRGB(D[i + 5] / 255, D[i + 6] / 255, D[i + 7] / 255, THREE.SRGBColorSpace);
      const hell = 0.075 + 0.35 * Math.min(0.16, f.g), rot = f.r > f.g * 1.2;      // Buchen und Berberitzen bleiben rötlich
      const c = rot ? [hell * 1.05, hell * 0.66, hell * 0.5] : [hell * (0.5 + 0.25 * Math.min(1, f.r / f.g)), hell, hell * 0.34];
      for (let j = 0; j <= n; j++) {
        const u = l * j / n, x = x0 + ux * u, z = z0 + uz * u, y = this.welt.hoehe(x, z) - o.yref, ende = j === 0 || j === n ? 0.72 : 1;
        for (const [q, e, nq, nh, s] of FORM) {
          const w = q * b * ende + (r() - 0.5) * 0.12, d = j && j < n ? (r() - 0.5) * 0.2 : 0;
          P.push(x - uz * w + ux * d - o.t.x, y + e * h * (e > 0 ? (ende < 1 ? 0.94 : 1) * (1 + (r() - 0.5) * 0.07) : 1), z + ux * w + uz * d - o.t.z);
          const a = j === 0 ? -0.6 : j === n ? 0.6 : 0; NN.push(-uz * nq + ux * a, nh, ux * nq + uz * a);
          C.push(c[0] * s, c[1] * s, c[2] * s);
        }
        if (j) for (let k = 0; k < K - 1; k++) { const p = o0 + (j - 1) * K + k, q = p + K; I.push(p, p + 1, q, p + 1, q + 1, q); }
      }
      for (const [p, w] of [[o0, 1], [o0 + n * K, 0]]) for (let k = 1; k < K - 1; k++) I.push(p, ...(w ? [p + k + 1, p + k] : [p + k, p + k + 1]));
    }
    const g = new THREE.BufferGeometry();
    for (const [name, a] of [['position', P], ['normal', NN], ['color', C]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
    g.setIndex(P.length / 3 < 65536 ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1));
    const m = new THREE.Mesh(g, this.stoff); m.castShadow = m.receiveShadow = true; m.userData.noAO = true; m.matrixAutoUpdate = false;
    m.visible = false; o.hecken = m; o.heckenLage = lage; o.gruppe.add(m); this.welt.neu = true;
  }
}
