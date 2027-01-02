// Versteckte Sagen: sechs Geschichten aus und um Schneverdingen als kleine Szenen. Zu sehen ist zunächst nur eine unscheinbare Spur,
// die Szene spielt erst, wenn man sie anklickt. Ablauf und Aufbau wie in ereignisse.js, das diese Liste einbindet. Zusätzliche Angaben:
// still = nicht von selbst losspielen, sichtbar = Sichtweite in Metern, bild = Zeitpunkt des Standbilds bei reduzierter Bewegung,
// nachts = nur im Dunkeln da, nah = Abstand der Kamera nach dem Klick. baue(g, stoff, { hier }): hier(x, z) ist die Geländehöhe in der Szene.
import * as THREE from 'three';
import { mensch } from './menschen.js';

const FEIN = 0.5, T = Math.PI * 2;
const stufe = (t, a, b) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const fenster = (t, a, b, c, d) => stufe(t, a, b) * (1 - stufe(t, c, d));
const zufall = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const zeige = (o, k) => { o.visible = k > 0.01; if (o.visible) o.scale.setScalar(k * (o.userData.gross || 1)); };
const ERFUNDEN = 'Figuren, Spuren und der genaue Platz sind frei erfunden.';

/** Sammelt einfache Formen mit Eckenfarben zu einem Netz. */
class Form {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; }
  dazu(g, farbe, ort = [0, 0, 0], dreh = [0, 0, 0], rau = 0) {
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...ort), new THREE.Quaternion().setFromEuler(new THREE.Euler(...dreh)), new THREE.Vector3(1, 1, 1)));
    const o = this.P.length / 3, p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(farbe), r = zufall(o + 7);
    for (let i = 0; i < p.count; i++) { const f = 1 + (r() - 0.5) * rau; this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.C.push(c.r * f, c.g * f, c.b * f); }
    for (const k of g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i)) this.I.push(k + o);
    g.dispose(); return this;
  }
  ei(ort, [a, b, c], farbe, dreh, rau = 0) { const g = new THREE.SphereGeometry(1, 14, 10); g.scale(a, b, c); g.computeVertexNormals(); return this.dazu(g, farbe, ort, dreh, rau); }
  quader(ort, [a, b, c], farbe, dreh) { return this.dazu(new THREE.BoxGeometry(a, b, c), farbe, ort, dreh); }
  walze(ort, r0, r1, h, farbe, dreh, n = 12, offen = false) { return this.dazu(new THREE.CylinderGeometry(r1, r0, h, n, 1, offen), farbe, ort, dreh); }
  /** Schlauch durch die Punkte, r am Anfang und Ende. */
  zug(L, r0, r1, farbe) {
    const k = new THREE.CatmullRomCurve3(L.map((p) => new THREE.Vector3(...p))), n = 14, e = 7, g = new THREE.TubeGeometry(k, n, 1, e, false), p = g.attributes.position, m = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { k.getPointAt(i / n, m); const f = r0 + (r1 - r0) * i / n; for (let j = 0; j <= e; j++) { const q = i * (e + 1) + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * f, m.y + (p.getY(q) - m.y) * f, m.z + (p.getZ(q) - m.z) * f); } }
    return this.dazu(g, farbe);
  }
  /** Rundlicher Findling, Mitte am Ort. */
  stein([x, y, z], [a, b, c], farbe, saat = 1) {
    const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, s = saat * 1.7;
    for (let i = 0; i < p.count; i++) { const [u, v, w] = [p.getX(i), p.getY(i), p.getZ(i)], f = 1 + 0.09 * Math.sin(u * 3.1 + s) * Math.cos(w * 2.7 - s) + 0.05 * Math.sin(v * 6 + u * 5 + s); p.setXYZ(i, u * f * a, v * f * b, w * f * c); }
    g.deleteAttribute('uv'); g.computeVertexNormals(); const n = g.attributes.normal;                                       // weich: Normalen gleicher Ecken mitteln
    const M = new Map(), k = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < p.count; i++) { const q = k(i), v = M.get(q) || M.set(q, new THREE.Vector3()).get(q); v.add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i))); }
    for (let i = 0; i < p.count; i++) { const v = M.get(k(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return this.dazu(g, farbe, [x, y, z], [0, saat, 0], 0.16);
  }
  netz(stoff, schatten = true) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I);
    const m = new THREE.Mesh(g, stoff); m.castShadow = schatten; m.receiveShadow = true; return m;
  }
}

/** Flache Flecken, die dem Boden folgen: L = [x, z, Halbmesser quer, Halbmesser längs, Richtung, Farbe]. */
function flecken(L, boden, stoff, hoch = 0.035) {
  const f = new Form();
  for (const [x, z, a, b, w, farbe] of L) { const g = new THREE.CircleGeometry(1, 10); g.scale(a, b, 1); g.rotateX(-Math.PI / 2); g.rotateY(w); g.translate(x, 0, z); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, boden(p.getX(i), p.getZ(i)) + hoch); f.dazu(g, farbe); }
  return f.netz(stoff, false);
}

/** Wolke aus kleinen Kugeln: wo(i, t) => [x, y, z, Größe]. */
function wolke(g, n, farben, wo, deckt = 1) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 1, transparent: deckt < 1, opacity: deckt, depthWrite: deckt === 1 }), n), q = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) m.setColorAt(i, c.set(farben[i % farben.length])); m.frustumCulled = false; g.add(m);
  return (t) => { let da = false; for (let i = 0; i < n; i++) { const [x, y, z, s] = wo(i, t); da ||= s > 0.002; q.makeScale(Math.max(s, 1e-4), Math.max(s, 1e-4), Math.max(s, 1e-4)).setPosition(x, y, z); m.setMatrixAt(i, q); } m.visible = da; m.instanceMatrix.needsUpdate = true; };
}

/** Stellt eine Figur entlang eines Wegs auf; s = 0…1. Blickt in Laufrichtung und hüpft leicht. */
function geht(f, W, s, boden, takt = 0) {
  const n = W.length - 1, u = Math.min(n - 1e-4, Math.max(0, s * n)), i = Math.floor(u), a = W[i], b = W[i + 1], x = a[0] + (b[0] - a[0]) * (u - i), z = a[1] + (b[1] - a[1]) * (u - i);
  f.position.set(x, boden(x, z) + Math.abs(Math.sin(takt)) * 0.09, z); f.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), Math.sin(takt) * 0.05);
}

const LEUTE = {
  maedchen: { haut: '#f8cfb2', haar: '#c9924f', haarDunkel: '#b57f40', frisur: 'zoepfe', haltung: 'strauss', schuhe: '#4a3628', groesse: 0.72, kopfgroesse: 1.16, band: '#a8433a', kleid: { farbe: '#5f7f9a', schatten: '#46607a', saum: '#e8e0d0', guertel: '#e8e0d0', eng: 0.07 } },
  raeuber: { haut: '#e7b592', haar: '#33251e', haarDunkel: '#261b16', frisur: 'kurz', haltung: 'steht', schuhe: '#2c221c', hose: { farbe: '#4b3d30', weste: '#5c3a2c', hemd: '#8d8069', struempfe: '#3c332b' }, schleife: '#7d2f28' },
  buerger: { haut: '#f2c5a4', haar: '#8a6a48', haarDunkel: '#775a3c', frisur: 'kurz', haltung: 'steht', schuhe: '#3a2a20', hose: { farbe: '#3f4a56', weste: '#6b6a4a', hemd: '#efe8da', struempfe: '#cfc7b6' }, schleife: '#3f4a56' },
  kaufmann: { haut: '#f6c9ab', haar: '#9a9086', haarDunkel: '#857b72', frisur: 'kurz', haltung: 'steht', schuhe: '#f6c9ab', kleid: { farbe: '#f1ede3', schatten: '#cbc5b8', saum: '#e2dccf', eng: 0.1 } },
  teufel: { haut: '#b5382c', wangen: '#8f2018', haar: '#2a1714', haarDunkel: '#1d0f0d', frisur: 'kurz', augen: '#e2b032', haltung: 'steht', schuhe: '#1f1512', hose: { farbe: '#3a1a17', weste: '#4a1d1a', hemd: '#a83428', struempfe: '#3a1a17' }, schleife: '#3a1a17' },
  sleefmakersche: { haut: '#f2c3a2', wangen: '#e07060', haar: '#8d8780', haarDunkel: '#76706a', frisur: 'knoten', haltung: 'steht', schuhe: '#3a2a20', kleid: { farbe: '#54705a', schatten: '#3d5443', saum: '#e9e2d2', guertel: '#e9e2d2', eng: 0.1 } },
};
const figur = (M, g, stoff) => { const f = mensch(M, stoff, FEIN); f.userData.gross = M.groesse || 1; g.add(f); return f; };
/** Forke in der rechten Hand. */
const forke = (stoff) => { const f = new Form().walze([0, 0.1, 0], 0.014, 0.014, 1.5, '#8a6b48', undefined, 7).quader([0, 0.85, 0], [0.2, 0.02, 0.02], '#55585a'); for (const x of [-0.09, 0, 0.09]) f.walze([x, 0.98, 0], 0.009, 0.004, 0.26, '#55585a', undefined, 6); return f.netz(stoff); };
/** Schlapphut, passt auf den Kopf einer Figur. */
const hut = (stoff, farbe) => { const m = new Form().walze([0, 0.19, -0.01], 0.235, 0.225, 0.018, farbe, [-0.08, 0, 0], 22).walze([0, 0.26, -0.012], 0.15, 0.115, 0.14, farbe, [-0.08, 0, 0], 18).netz(stoff); return m; };

export const SAGEN = [{
  id: 'riesen', x: -315.6, z: 2532.8, r: 0, still: true, sichtbar: 220, umkreis: [3.4, 2.2, 2.4], dauer: 7, bild: 7, nah: 15,
  titel: 'Die Riesen von Schülern und Hohenwilsede',
  text: 'In Schülern und am Wilseder Berg, der früher Hohenwilsede hieß, hausten zwei Riesen, die sich nicht leiden konnten. Der eine warf Findlinge, der andere wirbelte Sand auf. Die Steine flogen zu kurz und landeten hier bei Steinbeck, den Sand trieb der Sturm bei Ehrhorn zu Dünen zusammen. Auf einem Stein sieht man noch, wo der Riese zugepackt hat.',
  quelle: 'https://www.erlebniswelt-lueneburger-heide.de/news/3/1045953/firmennachrichten/warum-der-stadtbrunnen-in-schneverdingen-auch-m%C3%A4rchenbrunnen-hei%C3%9Ft.html', quellname: 'Sagen am Stadtbrunnen', hinweis: ERFUNDEN,
  baue(g, stoff, { hier: boden }) {
    const f = new Form(), y = (x, z, h) => boden(x, z) + h;
    f.stein([-1.7, y(-1.7, -0.5, 0.35), -0.5], [1.15, 0.85, 0.95], '#8b867c', 1); f.stein([2.3, y(2.3, 0.4, 0.15), 0.4], [0.7, 0.5, 0.6], '#9a9182', 2); f.stein([-3, y(-3, 1, 0.08), 1], [0.45, 0.32, 0.4], '#827c74', 3);
    // Griff des Riesen: fünf Mulden in der Vorderseite des großen Steins
    for (const [u, v, l, w] of [[-0.42, 0.52, 0.17, 0.25], [-0.2, 0.64, 0.2, 0.1], [0.03, 0.66, 0.2, -0.04], [0.25, 0.58, 0.18, -0.2], [0.5, 0.25, 0.13, -0.9]]) { const q = Math.sqrt(Math.max(0, 1 - (u / 1.15) ** 2 - ((v - 0.1) / 0.85) ** 2)) * 0.95; f.ei([-1.7 + u, y(-1.7, -0.5, 0.25 + v), -0.5 + q * 0.97], [0.1, l * 1.15, 0.09], '#4f4a43', [-0.55, 0, w]); }
    g.add(f.netz(stoff));
    const brocken = new Form().stein([0, 0, 0], [0.95, 0.75, 0.85], '#8f897f', 5).netz(stoff), klein = new Form().stein([0, 0, 0], [0.34, 0.27, 0.3], '#a0988a', 6).netz(stoff); g.add(brocken, klein);
    const ziel = [0.55, -0.4], r = zufall(23), S = Array.from({ length: 46 }, () => ({ w: r() * T, v: 1 + r() * 2.2, h: 0.5 + r() * 1.4, s: 0.1 + r() * 0.22 }));
    const staub = wolke(g, 46, ['#a8987c', '#8f8068', '#b9aa8e'], (i, t) => { const p = S[i], u = t - 2; if (u < 0 || u > 2.4) return [0, 0, 0, 0]; const q = 1 - Math.exp(-u * 1.8), x = ziel[0] + Math.cos(p.w) * p.v * q, z = ziel[1] + Math.sin(p.w) * p.v * q; return [x, boden(x, z) + p.h * q * 0.7, z, p.s * Math.sin(Math.min(1, u / 2.4) * Math.PI) ** 0.6]; }, 0.5);
    // Wurf: aus der Ferne vom Wilseder Berg, rückwärts aus dem Ziel gerechnet
    const wurf = (m, t, ab, an, [x, z], ruht) => { const q = Math.min(1, Math.max(0, (t - ab) / (an - ab))), u = 1 - q, n = Math.max(0, t - an), hopp = Math.max(0, Math.sin(Math.min(1, n / 0.5) * Math.PI)) * 0.22; m.visible = t > ab; const px = x + u * 34, pz = z - u * 46; m.position.set(px, boden(x, z) + ruht + hopp + u * 9 + Math.sin(q * Math.PI) * 16, pz); m.rotation.set(-u * 9, u * 3, 0); };
    return (t) => { wurf(brocken, t, 0.15, 2, ziel, 0.32); wurf(klein, t, 2.6, 4, [1.25, 1.3], 0.13); staub(t); };
  },
}, {
  id: 'sleefmakersche', x: -5784.2, z: 2003.6, r: -20, still: true, sichtbar: 160, umkreis: [4.4, 1, 4.4], dauer: 13, bild: 5, nah: 12,
  titel: 'De Sleefmakersche und der Teufel',
  text: 'Die Frau des Löffelmachers aus Schwalingen schimpfte so viel, dass ihr Mann sie zum Teufel wünschte. Der kam prompt, steckte sie in die Kiepe und trug sie auf den Lünzener Berg. Als er sich ausruhte, machte sie ihm einen Knoten in den Schwanz. Er rannte um den Schafstall, kam nicht los und musste sie am Ende wieder nach Hause tragen. Seitdem wollte er nichts mehr mit ihr zu tun haben.',
  quelle: 'https://www.cittaslow.it/project/tale-spoonmakers-wife', quellname: 'Cittaslow Schneverdingen (englisch)', hinweis: ERFUNDEN,
  baue(g, stoff, { hier: boden }) {
    const R = 3.1, L = [], r = zufall(31);
    for (let i = 0; i < 46; i++) { const w = i / 46 * T, q = R + (i % 2 ? 0.14 : -0.14) + (r() - 0.5) * 0.1, x = Math.sin(w) * q, z = Math.cos(w) * q; for (const s of [-1, 1]) L.push([x + Math.sin(w) * s * 0.032, z + Math.cos(w) * s * 0.032, 0.026, 0.065, w + Math.PI / 2, '#3b3026']); }
    g.add(flecken(L, boden, stoff));
    // Ecksteine des verschwundenen Schafstalls, ein Holzlöffel im Gras
    const f = new Form(); for (const [x, z, s] of [[-1.5, -1, 1], [1.5, -1, 2], [-1.5, 1, 3], [1.5, 1, 4], [0.1, -1.05, 5]]) f.stein([x, boden(x, z) + 0.05, z], [0.24, 0.17, 0.2], '#8f897e', s);
    f.zug([[0.5, 0.06, 0], [0.7, 0.07, 0.08], [0.9, 0.06, 0.13]].map(([x, h, z]) => [x, boden(x, z) + h, z]), 0.016, 0.02, '#c19a63').ei([0.97, boden(0.97, 0.16) + 0.06, 0.16], [0.075, 0.025, 0.055], '#c19a63', [0, -0.4, 0]); g.add(f.netz(stoff));
    // Teufel mit Kiepe auf dem Rücken, darin die Frau
    const teufel = figur(LEUTE.teufel, g, stoff), D = teufel.userData.teile;
    const h = new Form(); for (const s of [-1, 1]) h.zug([[s * 0.075, 0.25, 0.03], [s * 0.125, 0.33, 0.045], [s * 0.115, 0.42, 0.02]], 0.026, 0.005, '#e6d9bd'); D.kopf.add(h.netz(stoff));
    const kiepe = new THREE.Group(); kiepe.position.set(0, 0.62, -0.36); teufel.add(kiepe);
    const k = new Form().walze([0, 0.24, 0], 0.17, 0.27, 0.62, '#a98250', undefined, 18, true); for (const y of [-0.04, 0.14, 0.34, 0.53]) k.dazu(new THREE.TorusGeometry(0.185 + (y + 0.06) * 0.15, 0.014, 6, 20), '#7d5c36', [0, y, 0], [Math.PI / 2, 0, 0]); kiepe.add(k.netz(stoff));
    const frau = mensch({ ...LEUTE.sleefmakersche, groesse: 0.8 }, stoff, FEIN), F = frau.userData.teile; frau.position.set(0, -0.28, 0); frau.rotation.y = Math.PI * 0.94; kiepe.add(frau); frau.updateMatrix();
    for (const q of ['koerper']) { const n = F[q].geometry.attributes.position; for (let i = 0; i < n.count; i++) { const w = Math.hypot(n.getX(i), n.getZ(i)), v = n.getY(i); if (v < 0.86 && w > 0.19) { n.setX(i, n.getX(i) * 0.19 / w); n.setZ(i, n.getZ(i) * 0.19 / w); } if (v < 0.35) n.setY(i, 0.35); } }   // Rock passt in die Kiepe
    // Schwanz mit Knoten über dem Kiepenrand
    teufel.add(new Form().zug([[0, 0.86, -0.09], [0.2, 0.62, -0.2], [0.34, 0.86, -0.36], [0.26, 1.16, -0.46]], 0.022, 0.016, '#8f2018').ei([0.25, 1.2, -0.47], [0.045, 0.04, 0.045], '#a3281e').dazu(new THREE.TorusGeometry(0.04, 0.014, 6, 12), '#8f2018', [0.25, 1.2, -0.47], [0.6, 0.5, 0]).walze([0.22, 1.29, -0.5], 0.035, 0.002, 0.1, '#5c1410', [0, 0, 0.5], 8).netz(stoff));
    const P = Array.from({ length: 40 }, () => [r() * T, r() * 0.5, 0.5 + r() * 1.1, 0.2 + r() * 0.24]);
    const ort = (t) => { const w = Math.PI * 0.2 + (stufe(t, 1.2, 2.4) * 0.5 + Math.max(0, Math.min(t, 10.6) - 2)) * 1.45; return [Math.sin(w) * R, Math.cos(w) * R, w]; };
    const rauch = wolke(g, 40, ['#5b5550', '#77706a', '#8d4a3a'], (i, t) => { const [w, q, v, s] = P[i], an = t < 6 ? 0.1 : 10.9, u = (t - an) / 1.7, [x, z] = ort(an); return u < 0 || u > 1 ? [0, 0, 0, 0] : [x + Math.cos(w) * (q + u * 0.7), boden(x, z) + 0.2 + v * (0.3 + u), z + Math.sin(w) * (q + u * 0.7), s * Math.sin(u * Math.PI)]; }, 0.45);
    return (t) => {
      zeige(teufel, fenster(t, 0.4, 0.9, 11.1, 11.6)); const [x, z, w] = ort(t), lauf = fenster(t, 1.4, 2.2, 10, 10.8);
      teufel.position.set(x, boden(x, z) + Math.abs(Math.sin(t * 9)) * 0.14 * lauf, z); teufel.rotation.set(0, w + Math.PI / 2, Math.sin(t * 9) * 0.07 * lauf); D.koerper.rotation.x = 0;
      D.armL.rotation.x = Math.sin(t * 9) * 0.9 * lauf; D.armR.rotation.x = -Math.sin(t * 9) * 0.9 * lauf; D.kopf.rotation.y = Math.sin(t * 2.1) * 0.5;
      kiepe.rotation.z = Math.sin(t * 9 + 0.7) * 0.09 * lauf; F.armR.rotation.set(-2.1 + Math.sin(t * 7) * 0.45, 0, 0); F.armL.rotation.set(-1.2, 0, 0.4); F.kopf.rotation.x = Math.sin(t * 7) * 0.12; rauch(t);
    };
  },
}, {
  id: 'raeuber', x: 4200.4, z: -3206.4, r: 300, still: true, sichtbar: 130, umkreis: [2.6, 1.7, 3.2], dauer: 15, bild: 11, nah: 12,
  titel: 'Die Räuber im Möhrengrund',
  text: 'Ein Mädchen aus Haverbeck wurde auf dem Weg nach Schneverdingen von Räubern gefangen und musste ihnen in ihrer Höhle den Haushalt führen. Als sie Mehl holen sollte, stach ein Mann aus der Stadt heimlich ein Loch in ihren Sack. Der weißen Spur folgten die Schneverdinger mit Äxten und Forken bis zur Höhle, sperrten die Räuber ein und brachten das Mädchen nach Hause.',
  quelle: 'https://dam.destination.one/767137/24420cfd6dccd8cd2b22946b8d7a5617d0404b6e0d3260500f39f13f89f76bcc/erl-uterungen-zum-stadtbrunnen.pdf', quellname: 'Erläuterungen zum Stadtbrunnen (PDF)',
  hinweis: 'Wo der Möhrengrund liegt, ist in den Quellen nicht beschrieben; der Platz ist geschätzt. Die Figuren sind frei erfunden.',
  baue(g, stoff, { hier: boden }) {
    const r = zufall(17), W = [[5.2, 9.5], [3.6, 7], [3.2, 4.6], [1.8, 2.8], [0.3, 1.7], [0, 0.2]], k = new THREE.CatmullRomCurve3(W.map(([x, z]) => new THREE.Vector3(x, 0, z))), L = [];
    for (let i = 0; i < 150; i++) { const p = k.getPointAt(i / 150), s = 0.014 + r() * 0.03; L.push([p.x + (r() - 0.5) * 0.17, p.z + (r() - 0.5) * 0.17, s, s * (1 + r()), r() * T, r() < 0.5 ? '#f4efe4' : '#e4ddcd']); }
    g.add(flecken(L, boden, stoff));
    // Höhle: Erdhügel mit dunklem Loch, Balken und schwachem Feuerschein
    const h0 = boden(0, -1.2), f = new Form(); f.stein([0, h0 + 0.1, -2.1], [2.5, 1.5, 1.6], '#5b5a3c', 4).stein([-1.75, h0, -1.3], [0.9, 0.7, 0.8], '#656340', 7).stein([1.75, h0, -1.35], [0.85, 0.8, 0.8], '#5f5b3e', 8);
    for (const s of [-1, 1]) f.walze([s * 0.5, h0 + 0.55, -0.16], 0.07, 0.06, 1.3, '#5d4633', [0, 0, s * 0.05], 8); f.walze([0, h0 + 1.2, -0.14], 0.075, 0.075, 1.3, '#5d4633', [0, 0, Math.PI / 2 + 0.04], 8);
    for (let i = 0; i < 9; i++) f.stein([-1.5 + r() * 3, h0 + 0.02, 0.1 + r() * 0.5 - 0.5], [0.12 + r() * 0.1, 0.09, 0.11], '#7c776c', i + 1); g.add(f.netz(stoff));
    const loch = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.2), new THREE.MeshBasicMaterial({ color: '#0d0907' })); loch.position.set(0, h0 + 0.58, -0.2); g.add(loch);
    const glut = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), new THREE.MeshBasicMaterial({ color: '#7a2f0c' })); glut.scale.y = 0.5; glut.position.set(0.14, h0 + 0.17, -0.19); g.add(glut);
    const kind = figur(LEUTE.maedchen, g, stoff), sack = new Form().ei([0, 0, 0], [0.13, 0.17, 0.11], '#e9e1cf').walze([0, 0.17, 0], 0.035, 0.06, 0.07, '#dcd2bb').netz(stoff); sack.position.set(0, 0.98, 0.25); kind.add(sack);
    const raub = [[-0.62, 0.55, '#3a2b22'], [0.66, 0.45, '#54402c']].map(([x, z, c], i) => { const q = figur(i ? { ...LEUTE.raeuber, haar: '#7b3d22', haarDunkel: '#66301a' } : LEUTE.raeuber, g, stoff); q.userData.teile.kopf.add(hut(stoff, c)); q.userData.ziel = [x, z]; return q; });
    const leute = [[[3.6, 2.6], [1.9, 2.1]], [[3.3, 4.4], [1.3, 3.1]], [[-3.6, 2.8], [-1.9, 2.2]]].map((q, i) => { const p = figur({ ...LEUTE.buerger, haar: ['#8a6a48', '#c9a468', '#4d3a2c'][i], hose: { ...LEUTE.buerger.hose, weste: ['#6b6a4a', '#7a4a3c', '#48606b'][i] } }, g, stoff), a = forke(stoff); a.position.set(-0.11, -0.4, 0.09); p.userData.teile.armR.add(a); p.userData.weg = q; return p; });
    const kopfUeber = (p) => { p.userData.teile.armL.rotation.x = p.userData.teile.armR.rotation.x = 0; };
    const mehl = wolke(g, 18, ['#f7f3ea'], (i, t) => { const s = stufe(t, 0.3, 5), u = (t * 1.6 + i / 18) % 1; if (t < 0.5 || t > 5) return [0, 0, 0, 0]; const p = k.getPointAt(Math.min(1, s * 0.86)); return [p.x + 0.1, boden(p.x, p.z) + 0.6 * (1 - u), p.z, 0.014]; });
    return (t) => {
      const ende = 1 - stufe(t, 13.8, 14.6), s = stufe(t, 0.3, 5), p = k.getPointAt(s * 0.86), q = k.getTangentAt(Math.min(0.99, s * 0.86));
      zeige(kind, stufe(t, 0.1, 0.5) * ende); const froh = stufe(t, 9.2, 9.8); kind.position.set(p.x, boden(p.x, p.z) + Math.abs(Math.sin(t * 7)) * (t < 5 ? 0.05 : froh * 0.12), p.z); kind.rotation.y = Math.atan2(q.x, q.z) + stufe(t, 7, 7.8) * 2.7;
      raub.forEach((m, i) => { const a = 3.2 + i * 0.7, u = stufe(t, a, a + 1), [x, z] = m.userData.ziel, hoch = stufe(t, 8.2, 8.7), M = m.userData.teile; zeige(m, stufe(t, a, a + 0.5) * ende); m.position.set(x * u, boden(x * u, z * u) + hoch * 0.03 * Math.abs(Math.sin(t * 11)), -0.1 + (z + 0.1) * u); m.rotation.y = (i ? -0.5 : 0.5) * (1 - hoch) + (i ? 0.5 : -0.1) * hoch; kopfUeber(m); M.armL.rotation.z = hoch * 2.5; M.armR.rotation.z = -hoch * 2.5; });
      leute.forEach((m, i) => { const a = 6 + i * 0.35, u = stufe(t, a, a + 2); zeige(m, stufe(t, a, a + 0.5) * ende); geht(m, m.userData.weg, u, boden, u < 1 ? t * 8 : 0); m.rotation.y = Math.atan2(-m.position.x, -m.position.z); m.userData.teile.armR.rotation.x = -0.7 * u - 0.12 * Math.sin(t * 6 + i) * u; });
      mehl(t); glut.scale.x = 1 + Math.sin(t * 9) * 0.1;
    };
  },
}, {
  id: 'scharrl', x: 7848.4, z: 3402.5, r: -35, still: true, sichtbar: 130, umkreis: [3.6, 0.9, 1.2], dauer: 9, bild: 4.4, nah: 11,
  titel: 'Die Räuberherberge in Scharrl',
  text: 'Ein Kaufmann aus Soltau übernachtete im Winter im Gasthaus in Scharrl. Nachts hörte er die Wirtsleute flüstern, wen sie am Morgen schlachten wollten. Er sprang aus dem Fenster und lief barfuß durch den Schnee bis nach Heber. Die Bauern rückten mit Dreschflegeln und Forken an und fanden: ein Schwein. Nur um das war es gegangen.',
  quelle: 'https://heber-nett.de/Archiv/ART006/index.html', quellname: 'Ingrid Cammann, 1956, im Archiv von heber-nett.de',
  hinweis: 'Dass das Schwein hinterherläuft, ist unsere Erfindung, ebenso die Spuren und der genaue Platz.',
  baue(g, stoff, { hier: boden }) {
    const L = []; for (let i = 0; i < 17; i++) { const x = 2.7 - i * 0.42, s = i % 2 ? 1 : -1, z = s * 0.1 + Math.sin(i * 0.5) * 0.08, c = '#4c3f31'; L.push([x, z, 0.04, 0.085, Math.PI / 2, c]); for (let k = 0; k < 4; k++) L.push([x - 0.11 + Math.abs(k - 1.4) * 0.012, z + (k - 1.5) * 0.023, 0.011, 0.013, 0, c]); }
    g.add(flecken(L, boden, stoff, 0.075));
    for (const [x, z, w, um] of [[3.15, 0.14, 0.3, 0], [3.3, -0.25, -0.5, 1]]) { const y = boden(x, z), a = new THREE.Group(); const b = new Form().ei([0, 0.045, 0.07], [0.05, 0.045, 0.12], '#35261c').walze([0, 0.19, 0], 0.045, 0.06, 0.3, '#3f2d21', undefined, 12).walze([0, 0.33, 0], 0.066, 0.066, 0.05, '#6b4d36', undefined, 12).netz(stoff); a.add(b); a.position.set(x, y + (um ? 0.05 : 0), z); a.rotation.set(um ? 1.5 : 0, w, 0); g.add(a); }
    const mann = figur(LEUTE.kaufmann, g, stoff), M = mann.userData.teile, N = M.koerper.geometry.attributes.position, W = [[3, 0], [-9, 0.15]];
    M.kopf.add(new Form().zug([[0, 0.2, -0.02], [0, 0.33, -0.05], [0.07, 0.38, -0.14], [0.13, 0.27, -0.2]], 0.15, 0.02, '#e9e4d8').ei([0.14, 0.25, -0.2], [0.035, 0.035, 0.035], '#a8433a').netz(stoff));
    for (let i = 0; i < N.count; i++) if (N.getY(i) < 0.86) N.setY(i, 0.86 - (0.86 - N.getY(i)) * 0.55);                     // Nachthemd kürzen, darunter nackte Beine
    const haxen = [-1, 1].map((q) => { const b = new Form().walze([0, -0.27, 0], 0.03, 0.042, 0.56, '#f6c9ab', undefined, 10).ei([0, -0.55, 0.05], [0.034, 0.028, 0.085], '#f6c9ab').netz(stoff); b.position.set(q * 0.07, 0.6, 0); mann.add(b); return b; });
    const schwein = new THREE.Group(), s = new Form(), rosa = '#dd9c8d', dunkel = '#c67f70'; s.ei([0, 0.42, 0], [0.22, 0.23, 0.42], rosa).ei([0, 0.5, 0.43], [0.16, 0.16, 0.18], rosa).walze([0, 0.47, 0.61], 0.075, 0.07, 0.08, dunkel, [Math.PI / 2, 0, 0], 14);
    for (const q of [-1, 1]) s.ei([q * 0.075, 0.56, 0.575], [0.018, 0.02, 0.012], '#201512').ei([q * 0.03, 0.475, 0.655], [0.012, 0.017, 0.006], '#7a4036').ei([q * 0.11, 0.65, 0.42], [0.055, 0.075, 0.02], dunkel, [0.5, 0, q * -0.5]); s.zug([[0, 0.5, -0.4], [0.05, 0.57, -0.46], [-0.02, 0.6, -0.47], [0.03, 0.53, -0.51]], 0.014, 0.008, dunkel); schwein.add(s.netz(stoff));
    const beine = [[-0.12, 0.24], [0.12, 0.24], [-0.12, -0.24], [0.12, -0.24]].map(([x, z]) => { const b = new Form().walze([0, -0.13, 0], 0.035, 0.055, 0.28, rosa, undefined, 9).walze([0, -0.26, 0], 0.037, 0.037, 0.04, '#6d463c', undefined, 9).netz(stoff); b.position.set(x, 0.28, z); schwein.add(b); return b; }); g.add(schwein);
    return (t) => {
      const a = stufe(t, 0.9, 1.3), lauf = Math.max(0, Math.min(1, (t - 1.3) / 5.4)); zeige(mann, fenster(t, 0.1, 0.5, 6.2, 6.8)); geht(mann, W, lauf, boden, t > 1.3 ? t * 10 : 0); mann.rotation.x = 0;
      if (t < 1.3) mann.rotation.y = (1 - a) * 0.3 - a * Math.PI / 2; for (const [q, v] of [[M.armL, 1], [M.armR, -1]]) { q.rotation.z = v * (2.3 * a + Math.sin(t * 13 + v) * 0.2 * a); q.rotation.x = -0.3 * a; } haxen.forEach((b, i) => { b.rotation.x = t > 1.3 ? Math.sin(t * 10 + i * Math.PI) * 0.75 : 0; }); M.kopf.rotation.y = fenster(t, 2.6, 2.9, 3.6, 3.9) * 1.1;
      const u = Math.max(0, Math.min(1, (t - 2) / 5.6)); zeige(schwein, fenster(t, 1.6, 2, 8.1, 8.7)); geht(schwein, [[3.6, 0.1], [-4.6, 0.5]], stufe(u, 0, 1), boden, u > 0 && u < 1 ? t * 9 : 0); beine.forEach((b, i) => { b.rotation.x = u > 0 && u < 1 ? Math.sin(t * 15 + (i % 3 ? Math.PI : 0)) * 0.6 : 0; });
    };
  },
}, {
  id: 'kuckuck', x: -1196.1, z: 3674.4, r: -20, still: true, sichtbar: 150, umkreis: [1.3, 1.5, 1.3], dauer: 10, bild: 4.2, nah: 8,
  titel: 'Der Kuckuck von Schülern',
  text: 'Um 1850 trieb in Schülern ein Dieb sein Unwesen, den alle nur den Kuckuck nannten. Mit seinem Kumpan Isenpeter stahl er Schafe, Honig, Puten und sogar den Kuchenteig aus dem Backhaus. Die Beute steckte Isenpeter in ein Loch in der Brunnenwand. Am Ende kam ihnen der Landreiter auf die Schliche, und der Kuckuck saß in Rotenburg im Gefängnis.',
  quelle: 'https://xn--schlern-schneverdingen-ulc.de/der-kuckuck/', quellname: 'Dorf Schülern',
  hinweis: 'Der Brunnen, sein Platz und die Figur sind erfunden. Warum der Dieb Kuckuck hieß, weiß niemand mehr; mit dem Vogel hat der Name nichts zu tun.',
  baue(g, stoff, { hier: boden }) {
    const f = new Form(), r = zufall(13), h = boden(0, 0), F = ['#8d887c', '#7f7a70', '#9b9486', '#87806f'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 14; i++) { const w = (i + (j % 2) / 2) / 14 * T; if (j === 3 && i === 0) continue; f.stein([Math.sin(w) * 0.72, h + 0.03 + j * 0.17, Math.cos(w) * 0.72], [0.175, 0.1, 0.13], F[Math.floor(r() * 4)], 0); }
    const schacht = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.9, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#3b372f', side: THREE.BackSide, roughness: 1 })); schacht.position.set(0, h + 0.36, 0); g.add(schacht);
    const wasser = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), new THREE.MeshStandardMaterial({ color: '#141c1c', roughness: 0.15 })); wasser.rotation.x = -Math.PI / 2; wasser.position.y = h + 0.1; g.add(wasser);
    // Versteck in der Brunnenwand mit Silberlöffeln; davor ein lockerer Stein
    const w0 = 0.5 / 14 * T, vx = Math.sin(w0) * 0.72, vz = Math.cos(w0) * 0.72, vy = h + 0.54; f.ei([vx * 0.97, vy, vz * 0.97], [0.13, 0.075, 0.07], '#16120e', [0, w0, 0]); g.add(f.netz(stoff));
    const silber = new THREE.MeshStandardMaterial({ color: '#d9dde0', roughness: 0.25, metalness: 0.6, emissive: '#3c4044' }), schatz = new THREE.Group(); for (const [u, w] of [[-0.05, 0.3], [0, -0.1], [0.05, 0.15]]) { const a = new Form().walze([0, 0, 0.06], 0.007, 0.006, 0.16, '#ffffff', [Math.PI / 2, 0, 0], 6).ei([0, 0, 0.155], [0.025, 0.009, 0.036], '#ffffff').netz(silber); a.position.x = u; a.rotation.y = w; schatz.add(a); } schatz.position.set(vx * 0.97, vy - 0.02, vz * 0.97); schatz.rotation.y = w0; g.add(schatz);
    const stein = new Form().stein([0, 0, 0], [0.16, 0.095, 0.1], '#a39a86', 0).netz(stoff); g.add(stein);
    const dieb = figur({ ...LEUTE.raeuber, haar: '#6d4a2c', haarDunkel: '#5a3b22', groesse: 0.92 }, g, stoff), D = dieb.userData.teile; D.kopf.add(hut(stoff, '#3d4a3a'));
    return (t) => {
      const auf = stufe(t, 0.2, 1.1) * (1 - stufe(t, 8.6, 9.4)); stein.position.set(vx * 1.03 + auf * 0.28, vy - Math.min(auf * 2.2, 1) * 0.0 - auf * auf * 0.42, vz * 1.03 + auf * 0.22); stein.rotation.set(auf * 1.2, w0, 0);
      schatz.position.set(vx * (0.86 + auf * 0.14), vy - 0.02, vz * (0.86 + auf * 0.14));
      const da = fenster(t, 1.6, 2.5, 7.2, 7.6); dieb.visible = da > 0.01; dieb.position.set(0, h - 0.95 * 1.25 - 0.2 + da * 1.16, 0); D.armL.rotation.set(-1.1, 0, 0); D.armR.rotation.set(-1.1, 0, 0); D.armL.visible = D.armR.visible = da > 0.8;
      D.kopf.rotation.y = fenster(t, 2.9, 3.4, 4.2, 4.9) * 0.95 - fenster(t, 4.5, 5.2, 5.9, 6.4) * 0.95; D.kopf.rotation.x = -fenster(t, 6.4, 6.7, 7, 7.3) * 0.2;
    };
  },
}, {
  id: 'hund', x: 844.9, z: -6727.7, r: 0, still: true, nachts: true, sichtbar: 170, umkreis: [0.9, 1.3, 1.2], dauer: 9, bild: 5, nah: 7,
  titel: 'De grode schwadde Hund',
  text: 'In Wintermoor erzählte man sich von einem großen schwarzen Hund mit glühenden Augen: „Dee grode schwadde Hund mit dee gleunigen Ogen“. Mehr als dieser Name ist im Dorfarchiv nicht überliefert. Dafür weiß man dort, dass viele stumme Gestalten am nächtlichen Wegrand am Ende doch nur Wacholderbüsche waren.',
  quelle: 'https://archiv-wintermoor.de/allgemein/spukgeschichten', quellname: 'Archiv Wintermoor',
  hinweis: 'Dass er eigentlich ganz lieb ist, haben wir uns ausgedacht. Der genaue Platz auch.',
  baue(g, stoff, { hier: boden }) {
    const fell = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: '#15161f' }), hund = new THREE.Group(), kopf = new THREE.Group(), schwanz = new THREE.Group(), s = '#17161a', s2 = '#232127', h = boden(0, 0); hund.add(kopf, schwanz); g.add(hund);
    // sitzend, Blick nach vorn; das Fell ist zottig
    const f = new Form().ei([0, 0.42, -0.16], [0.27, 0.34, 0.33], s, [-0.5, 0, 0], 0.3).ei([0, 0.66, 0.06], [0.21, 0.32, 0.2], s2, [-0.15, 0, 0], 0.3), r = zufall(19);
    for (const q of [-1, 1]) f.walze([q * 0.11, 0.25, 0.17], 0.052, 0.07, 0.52, s, undefined, 9).ei([q * 0.11, 0.035, 0.22], [0.065, 0.045, 0.1], s2).ei([q * 0.23, 0.17, -0.12], [0.12, 0.18, 0.24], s).ei([q * 0.25, 0.04, 0.06], [0.06, 0.045, 0.12], s2);
    for (let i = 0; i < 90; i++) { const w = r() * T, y = 0.3 + r() * 0.62, q = 0.2 + (0.62 - Math.abs(y - 0.42)) * 0.1; f.dazu(new THREE.ConeGeometry(0.035, 0.13, 4), r() < 0.5 ? s : s2, [Math.sin(w) * q, y, Math.cos(w) * q * 1.1 - 0.06 - (0.7 - y) * 0.2], [Math.cos(w) * 2.5, 0, -Math.sin(w) * 2.5]); } hund.add(f.netz(fell));
    const k = new Form().ei([0, 0.06, 0.02], [0.19, 0.18, 0.2], s).ei([0, 0.0, 0.22], [0.095, 0.08, 0.15], s2).ei([0, 0.045, 0.36], [0.036, 0.028, 0.025], '#3c3a40'); for (const q of [-1, 1]) k.ei([q * 0.18, 0.06, -0.01], [0.05, 0.15, 0.085], s2, [0, 0, q * 0.3]); kopf.add(k.netz(fell)); kopf.position.set(0, 0.99, 0.13);
    const zunge = new Form().ei([0, -0.085, 0.29], [0.038, 0.012, 0.075], '#c9525a', [0.5, 0, 0]).netz(stoff); kopf.add(zunge);
    schwanz.add(new Form().zug([[0, 0, 0], [0, 0.03, -0.2], [0, 0.17, -0.36], [0, 0.34, -0.4]], 0.06, 0.03, s2).netz(fell)); schwanz.position.set(0, 0.16, -0.4);
    const glut = new THREE.MeshBasicMaterial({ color: '#ff6a1c', toneMapped: false }), augen = new THREE.Group(); for (const q of [-1, 1]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), glut); a.position.set(q * 0.08, 0.1, 0.19); augen.add(a); } kopf.add(augen);
    const koerper = hund.children.filter((m) => m.isMesh).concat(schwanz, kopf.children.filter((m) => m !== augen && m !== zunge));
    return (t) => {
      const da = fenster(t, 0.3, 0.5, 8.4, 8.6), vor = stufe(t, 0.5, 2) * (1 - stufe(t, 7, 8.4)), lieb = fenster(t, 2.6, 3, 6.4, 6.9), z = -1.6 + vor * 1.7; koerper.forEach((m) => { m.visible = da > 0.5; }); zunge.visible = lieb > 0.5;
      hund.position.set(0, boden(0, z) + Math.abs(Math.sin(vor * 12)) * 0.05, z); kopf.rotation.z = fenster(t, 3.2, 3.6, 5.4, 5.8) * 0.38; schwanz.rotation.y = Math.sin(t * 13) * 0.7 * lieb; augen.scale.y = (t > 2.3 && t < 2.42) || (t > 6 && t < 6.12) ? 0.1 : 1;
    };
  },
}];
