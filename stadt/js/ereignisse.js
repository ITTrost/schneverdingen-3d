// Kleine Ereignisse zum Entdecken (Easter Eggs): Figuren an bestimmten Orten, die eine kurze Szene spielen, wenn man nahe kommt oder sie anklickt.
// Jedes Ereignis steht in EREIGNISSE: Ort in Szenenkoordinaten, Text für das Info-Feld und 'baue', das die Figuren aufstellt
// (drittes Argument: 'boden(x, z)' = Gelände über dem Nullpunkt der Szene, 'hier(x, z)' = dasselbe für Stellen in der gedrehten Szene, 'anteil' = wie voll Zuschauerplätze sind)
// und eine Funktion (t in Sekunden) zurückgibt, die sie für diesen Zeitpunkt hinstellt.
import * as THREE from 'three';
import { mensch, kopfschmuck, puppenStoff, FIGUREN } from './menschen.js';
import { SAGEN } from './sagen.js';

const FEIN = 0.5, SICHTBAR = 260, SPIELT = 48;                     // Meter: ab hier Figuren zeigen, ab hier von selbst losspielen
const stufe = (t, a, b) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const zufall = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/** Blütenregen über der Fläche b x l; Rückgabe: Funktion (t), t < 0 blendet ihn aus. */
function bluetenregen(g, b, l, hoch, dauer) {
  const n = 170, r = zufall(41), F = ['#b765b4', '#cf86c6', '#9a4aa0', '#e6bfe0'], form = new THREE.CircleGeometry(0.034, 5), m = new THREE.InstancedMesh(form, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), n);
  const L = Array.from({ length: n }, () => ({ x: (r() - 0.5) * b, z: (r() - 0.5) * l, ab: r() * (dauer - 3.2), v: 1 + r() * 0.5, w: r() * 6.28, s: 1.5 + r() * 2 })), q = new THREE.Object3D(), c = new THREE.Color();
  L.forEach((_, i) => m.setColorAt(i, c.set(F[i % 4]))); m.frustumCulled = false; m.userData.noAO = true; m.visible = false; g.add(m);
  return (t) => {
    m.visible = t > 0 && t < dauer; if (!m.visible) return;
    L.forEach((p, i) => { const u = t - p.ab, y = hoch - u * p.v; q.position.set(p.x + Math.sin(u * 2 + p.w) * 0.16, Math.max(0.02, y), p.z + Math.cos(u * 1.6 + p.w) * 0.12); q.rotation.set(y > 0.02 ? u * p.s : -1.57, p.w, 0); q.scale.setScalar(u > 0 && t < dauer - 0.4 ? 1 : 0.001); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); m.instanceMatrix.needsUpdate = true;
  };
}

/** Kulisse: drei bemalte Holzwände mit einer Heidelandschaft, frei erfunden. Jede Wand [Mitte x, Mitte z, Drehung, Breite, Höhe]. */
function kulisse(g) {
  const r = zufall(17), c = Object.assign(document.createElement('canvas'), { width: 2048, height: 512 }), q = c.getContext('2d'), P = Math.PI;
  const grund = q.createLinearGradient(0, 0, 0, 330); grund.addColorStop(0, '#9cc7e2'); grund.addColorStop(1, '#f6e3cf'); q.fillStyle = grund; q.fillRect(0, 0, 2048, 512);
  const fleck = (x, y, a, b, f) => { q.fillStyle = f; q.beginPath(); q.ellipse(x, y, a, b, 0, 0, P * 2); q.fill(); };
  fleck(1490, 120, 46, 46, '#fbe7a1'); for (const [x, y] of [[260, 90], [820, 70], [1180, 130], [1790, 80]]) for (let i = 0; i < 5; i++) fleck(x + (i - 2) * 34, y + (i % 2) * 12, 40, 21, '#fdf8f1');
  const huegel = (y, h, l, v, f) => { q.fillStyle = f; q.beginPath(); q.moveTo(0, 512); for (let x = 0; x <= 2048; x += 16) q.lineTo(x, y + Math.sin(x / l + v) * h + Math.sin(x / l * 2.3 + v) * h * 0.35); q.lineTo(2048, 512); q.fill(); };
  huegel(262, 18, 210, 0.4, '#7f9a86'); huegel(305, 20, 260, 2, '#a987b8'); huegel(350, 22, 190, 4.2, '#a35fa8');
  q.fillStyle = '#e4cfa2'; q.beginPath(); q.moveTo(930, 512); q.bezierCurveTo(960, 440, 1150, 430, 1080, 352); q.lineTo(1100, 352); q.bezierCurveTo(1200, 440, 1090, 450, 1130, 512); q.fill();
  for (let i = 0; i < 2600; i++) { const x = r() * 2048, y = 372 + r() * 140; if (x > 930 + (512 - y) * 0.5 && x < 1150 + (512 - y) * 0.2) continue; fleck(x, y, 3 + r() * 4, 2 + r() * 3, ['#b765b4', '#cf86c6', '#8b3f92', '#dba3d3', '#6f8d50'][Math.floor(r() * 5)]); }
  for (const [x, y, h] of [[120, 400, 84], [205, 420, 110], [700, 392, 70], [1330, 402, 96], [1420, 420, 74], [1960, 410, 104]]) { fleck(x, y - h / 2, h * 0.17, h / 2, '#3f5d45'); fleck(x - h * 0.05, y - h * 0.55, h * 0.1, h * 0.38, '#587a58'); }   // Wacholder
  { const x = 430, y = 395; q.fillStyle = '#b4583f'; q.fillRect(x, y - 92, 210, 92); q.fillStyle = '#8d8a63'; q.beginPath(); q.moveTo(x - 26, y - 86); q.lineTo(x + 36, y - 196); q.lineTo(x + 174, y - 196); q.lineTo(x + 236, y - 86); q.fill(); q.strokeStyle = '#3b2a22'; q.lineWidth = 7; for (let i = 0; i <= 6; i++) { q.beginPath(); q.moveTo(x + i * 35, y - 90); q.lineTo(x + i * 35, y); q.stroke(); } for (const h of [90, 46, 2]) { q.beginPath(); q.moveTo(x, y - h); q.lineTo(x + 210, y - h); q.stroke(); } q.fillStyle = '#35513f'; q.fillRect(x + 76, y - 74, 58, 74); }   // Fachwerkhaus
  for (const x of [1620, 1690, 1850]) { q.fillStyle = '#f2efe6'; q.fillRect(x, 96, 13, 330); q.fillStyle = '#3c3a38'; for (let i = 0; i < 14; i++) q.fillRect(x + (i % 2) * 6, 110 + i * 23, 7, 5); for (let i = 0; i < 46; i++) fleck(x + 6 + (r() - 0.5) * 120, 96 + r() * 130, 13, 8, ['#7f9f4f', '#96b35f', '#6b8b45'][i % 3]); }   // Birken
  for (const [x, y] of [[760, 440], [822, 458], [880, 436], [1250, 452], [1310, 470], [1760, 448]]) { fleck(x, y, 27, 17, '#d9d4c8'); fleck(x + 26, y - 8, 10, 9, '#3a3431'); q.fillStyle = '#3a3431'; for (const u of [-15, -6, 6, 15]) q.fillRect(x + u, y + 12, 4, 15); }   // Heidschnucken
  const bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 8;
  const gemalt = new THREE.MeshStandardMaterial({ map: bild, roughness: 0.95 }), holz = new THREE.MeshStandardMaterial({ color: '#6a4a35', roughness: 0.95 }), W = [[-4.95, 0.5, 0.2, 5, 3.3], [0, 0, 0, 5, 3.9], [4.95, 0.5, -0.2, 5, 3.3]];
  const leiste = (o, x, y, z, a, b, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, d), holz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; o.add(m); };
  W.forEach(([x, z, w, b, h], i) => {
    const o = new THREE.Group(), f = new THREE.PlaneGeometry(b, h), u = f.attributes.uv; o.position.set(x, 0, z); o.rotation.y = w; for (let k = 0; k < u.count; k++) u.setXY(k, (i + u.getX(k)) / 3, u.getY(k) * h / 3.9);
    const m = new THREE.Mesh(f, gemalt); m.position.set(0, h / 2, 0.045); m.receiveShadow = true; o.add(m); leiste(o, 0, h / 2, 0, b, h, 0.08); leiste(o, 0, h, 0.03, b + 0.16, 0.14, 0.16); for (const s of [-1, 1]) leiste(o, s * b / 2, h / 2, 0.03, 0.14, h, 0.16); g.add(o);
  });
}

/** Holzkübel mit blühender Heide an den Stellen L = [[x, z], …]. */
function heidekuebel(g, L) {
  const r = zufall(9), je = 210, n = L.length * je, rund = new THREE.IcosahedronGeometry(1, 0), m = new THREE.InstancedMesh(rund, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n), k = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.27, 0.22, 0.34, 12), new THREE.MeshStandardMaterial({ color: '#7a5a42', roughness: 0.95 }), L.length), q = new THREE.Matrix4(), c = new THREE.Color(), F = ['#b765b4', '#cf86c6', '#9a4aa0', '#dba3d3', '#5f7d45'];
  rund.attributes.normal.copy(rund.attributes.position);               // rund beleuchtet
  L.forEach(([x, z], j) => { k.setMatrixAt(j, q.makeTranslation(x, 0.17, z)); for (let i = 0; i < je; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.33, s = 0.018 + r() * 0.02; q.makeScale(s, s * 1.5, s).setPosition(x + Math.cos(a) * d, 0.36 + (0.33 - d) * 0.75 + r() * 0.06, z + Math.sin(a) * d); m.setMatrixAt(j * je + i, q); m.setColorAt(j * je + i, c.set(F[Math.floor(r() * 5)])); } });
  for (const o of [m, k]) { o.castShadow = o.receiveShadow = true; g.add(o); }
}

/** Zuschauer: stark vereinfachte sitzende Puppen auf den Plätzen L = [[x, y, z], …], Bänke in Richtung 'blick' (Bogenmaß), alle etwas zur Bühne im Nullpunkt gedreht. Rückgabe: Funktion (t, jubel 0…1). */
function publikum(g, L, blick) {
  const r = zufall(77), n = L.length, farbig = (f, c) => { const a = new Float32Array(f.attributes.position.count * 3), q = new THREE.Color(c); for (let i = 0; i < a.length; i += 3) q.toArray(a, i); f.setAttribute('color', new THREE.BufferAttribute(a, 3)); return f; };
  const eins = (...F) => { const q = F.map((f) => (f.index ? f.toNonIndexed() : f)), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) if (q[0].attributes[k]) g.setAttribute(k, new THREE.Float32BufferAttribute(q.flatMap((f) => [...f.attributes[k].array]), 3)); return g; }, rohr = (a, b, d, k = 6) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), f = new THREE.CylinderGeometry(d * 0.85, d, A.distanceTo(B), k); f.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); return f.translate(...A.add(B).multiplyScalar(0.5).toArray()); };
  const kugel = (x, y, z, a, b, c, k = 10) => new THREE.SphereGeometry(1, k, Math.ceil(k * 0.7)).scale(a, b, c).translate(x, y, z), weiss = '#ffffff';
  const teil = {
    rumpf: farbig(eins(new THREE.CylinderGeometry(0.1, 0.135, 0.44, 9).scale(1, 1, 0.78).translate(0, 0.25, 0), kugel(0, 0.47, 0, 0.125, 0.06, 0.09, 8)), weiss),
    beine: farbig(eins(...[-1, 1].flatMap((s) => [rohr([s * 0.07, 0.06, 0], [s * 0.08, 0.07, 0.36], 0.062), rohr([s * 0.08, -0.38, 0.38], [s * 0.08, 0.08, 0.36], 0.046)])), weiss),
    kopf: eins(farbig(kugel(0, 0.69, 0.01, 0.125, 0.14, 0.13, 10), weiss), farbig(rohr([0, 0.48, 0], [0, 0.6, 0], 0.042), weiss), ...[-1, 1].map((s) => farbig(kugel(s * 0.048, 0.685, 0.133, 0.014, 0.018, 0.009, 6), '#2a1c18'))),
    haar: farbig(eins(new THREE.SphereGeometry(1, 9, 5, 0, 6.2832, 0, 1.75).scale(0.138, 0.15, 0.142).rotateX(-0.42).translate(0, 0.705, -0.008)), weiss),
    arme: farbig(eins(...[-1, 1].flatMap((s) => [rohr([s * 0.13, 0, 0], [s * 0.15, -0.14, 0.15], 0.036), rohr([s * 0.15, -0.14, 0.15], [s * 0.03, -0.1, 0.32], 0.028), kugel(s * 0.025, -0.09, 0.33, 0.032, 0.035, 0.035, 5)])), weiss),
  };
  const KLEID = ['#c8553d', '#3f6f94', '#e0b04a', '#f1ece2', '#7d9a5b', '#8a4f96', '#d98aa5', '#4a5b6c', '#5aa0a0', '#b9c4cf', '#a33f52', '#e9d8b4'], HOSE = ['#3b4a63', '#55606d', '#8a7a66', '#2f2c33', '#b9a98c', '#6a5148'], HAUT = ['#f8cfb2', '#f2c19b', '#eebf9b', '#c98f66', '#8d5c41'], HAAR = ['#5a3824', '#8a5a34', '#d9ab62', '#2c1c17', '#a4522f', '#b9b3aa', '#e7dfd0', '#6d4a30'];
  const wahl = (F) => F[Math.floor(r() * F.length)], wer = L.map((p) => ({ p, s: r() < 0.22 ? 0.72 + r() * 0.12 : 0.94 + r() * 0.12, w: blick + 0.6 * (Math.atan2(-p[0], -p[2]) - blick) + (r() - 0.5) * 0.3, a: r() * 6.28, v: 7 + r() * 3, hoch: r() < 0.3, kleid: wahl(KLEID), hose: wahl(HOSE), haut: HAUT[Math.floor(r() ** 1.6 * 5)], haar: wahl(HAAR) }));
  const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), c = new THREE.Color(), M = {};
  for (const [name, f] of Object.entries(teil)) { const m = M[name] = new THREE.InstancedMesh(f, stoff, n); m.castShadow = name === 'rumpf' || name === 'kopf'; m.receiveShadow = true; m.frustumCulled = false; wer.forEach((p, i) => m.setColorAt(i, c.set({ rumpf: p.kleid, beine: p.hose, kopf: p.haut, haar: p.haar, arme: p.haut }[name]))); g.add(m); }
  const q = new THREE.Object3D(), arm = new THREE.Object3D(); q.add(arm); q.rotation.order = 'YXZ';
  return (t, jubel) => {
    wer.forEach((p, i) => {
      q.position.set(p.p[0], p.p[1] + jubel * 0.05 * Math.abs(Math.sin(t * p.v * 0.5 + p.a)), p.p[2]); q.rotation.set(0.03 * Math.sin(t * 0.9 + p.a), p.w, 0.035 * Math.sin(t * 1.1 + p.a * 2)); q.scale.setScalar(p.s); q.updateMatrix();
      for (const k of ['rumpf', 'beine', 'kopf', 'haar']) M[k].setMatrixAt(i, q.matrix);
      arm.position.set(0, 0.44, 0); arm.rotation.x = jubel * (p.hoch ? -1.9 + 0.25 * Math.sin(t * p.v + p.a) : -0.35); arm.scale.set(1 + jubel * (p.hoch ? 0.1 : 0.22 * Math.sin(t * p.v * 2 + p.a)), 1, 1); arm.updateMatrix(); M.arme.setMatrixAt(i, arm.matrix.premultiply(q.matrix));
    });
    for (const m of Object.values(M)) m.instanceMatrix.needsUpdate = true;
  };
}

/** Sitzplätze auf den Bänken der Freilichtbühne; Maße wie 'bankreihen' in data/ausflug.json. */
function plaetze(anteil) {
  const r = zufall(5), a = [795.8, -1724.3], e = [810.5, -1711.2], l = Math.hypot(e[0] - a[0], e[1] - a[1]), u = [(e[0] - a[0]) / l, (e[1] - a[1]) / l], L = [];
  for (let k = 0; k < 17; k++) for (let s = 0.5; s < l - 0.3; s += 0.64) { if (s > 8.3 && s < 10.9) continue; if (r() > anteil * (1 - k * 0.012)) continue; const w = s + (r() - 0.5) * 0.14; L.push([a[0] + u[0] * w - u[1] * k * 0.98, a[1] + u[1] * w + u[0] * k * 0.98]); }
  return { L, blick: Math.atan2(u[1], -u[0]) };
}

const EREIGNISSE = [{
  id: 'kroenung', x: 806.9, z: -1735.6, r: 8, umkreis: [5, 3.2, 2.6], dauer: 20,
  titel: 'Krönung der Heidekönigin',
  text: 'Beim Heideblütenfest Ende August wird hier auf der Freilichtbühne im Höpental die neue Heidekönigin gekrönt: Ihre Vorgängerin übergibt ihr den Mantel und setzt ihr die Krone aus echter Heide auf. Zur Königin gehören auch vier Ehrendamen und zwei Pagen.',
  quelle: 'https://www.schneverdingen.de/desktopdefault.aspx/tabid-9593/', quellname: 'Stadt Schneverdingen',
  baue(g, stoff, { boden, anteil }) {
    const setze = (M, x, z, r) => { const f = mensch(M, stoff, FEIN); f.position.set(x, 0, z); f.rotation.y = r; g.add(f); return f; }, zwischen = THREE.MathUtils.lerp;
    const norden = new THREE.Group(), wand = new THREE.Group(); norden.rotation.y = -this.r * Math.PI / 180; g.add(norden);          // Achsen wie in der Karte, Nullpunkt in der Szene
    wand.position.set(806.4 - this.x, 0, -1740.0 - this.z); wand.rotation.y = 0.404; norden.add(wand); kulisse(wand);
    heidekuebel(g, [[-4.6, 0.2], [-3.9, 1.5], [-2.7, 2.5], [2.7, 2.5], [3.9, 1.5], [4.6, 0.2], [-1.3, 3.1], [1.3, 3.1]]);
    const P0 = plaetze(anteil), jubelt = publikum(norden, P0.L.map(([x, z]) => [x - this.x, boden(x, z) + 0.5, z - this.z]), P0.blick);
    const D = FIGUREN.ehrendame, P = FIGUREN.page;
    const neu = setze({ ...FIGUREN.heidekoenigin, kopfschmuck: null, umhang: null }, 6, 0, 0), alt = setze({ ...FIGUREN.vorgaengerin, umhang: FIGUREN.heidekoenigin.umhang }, -0.36, 0, 0);
    const damen = [setze(D, -1.75, -0.35, 0.25), setze({ ...D, haar: '#cf9d55', haarDunkel: '#bd8a45', frisur: 'knoten', augen: '#4f7a5c' }, -2.6, 0.1, 0.4), setze({ ...D, haut: '#c98f66', haar: '#2c1c17', haarDunkel: '#231511', frisur: 'zopf' }, 1.75, -0.35, -0.25), setze({ ...D, haar: '#a4522f', haarDunkel: '#8f4427', frisur: 'offen', augen: '#5a7f6a' }, 2.6, 0.1, -0.4)];
    const pagen = [setze(P, -1.3, 0.75, 0.45), setze({ ...P, haut: '#eebf9b', haar: '#c98a4a', haarDunkel: '#b67a3e', frisur: 'zoepfe', haelt: 'strauss', haltung: 'strauss' }, 1.3, 0.75, -0.45)];
    const krone = kopfschmuck('heidekrone', stoff, FEIN), K = neu.userData.teile, A = alt.userData.teile, mantel = A.umhang, a = new THREE.Vector3(), b = new THREE.Vector3(), regen = bluetenregen(g, 9, 5, 4.4, 8);
    /** Ding wandert von einem Träger zum anderen (q 0…1), dazwischen in einem Bogen der Höhe h. */
    const reiche = (m, von, zu, rv, rz, q, h) => {
      const o = q <= 0 ? von : q >= 1 ? zu : g; if (m.parent !== o) o.add(m); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); if (o !== g) return;
      g.updateWorldMatrix(true, true); g.worldToLocal(von.getWorldPosition(a)); g.worldToLocal(zu.getWorldPosition(b)); m.position.lerpVectors(a, b, q); m.position.y += Math.sin(q * Math.PI) * h; m.rotation.y = zwischen(rv, rz, q);
    };
    return (t) => {
      const ein = stufe(t, 0.3, 4.2), umh = stufe(t, 5, 6.9), knie = stufe(t, 7, 7.8) * (1 - stufe(t, 10.4, 11.4)), kr = stufe(t, 8, 9.9), vor = stufe(t, 11.2, 12.6), froh = stufe(t, 12.4, 13) * (1 - stufe(t, 18.6, 19.8)), seite = Math.PI / 2;
      // Die Neue kommt von rechts, steht dann der Vorgängerin gegenüber und dreht sich am Ende zum Publikum.
      neu.position.set(zwischen(zwischen(6.4, 0.36, ein), 0.1, vor), -0.24 * knie + (ein > 0 && ein < 1 ? 0.018 * Math.abs(Math.sin(t * 6)) : 0), zwischen(1.9 * (1 - ein), 0.55, vor)); neu.rotation.y = zwischen(-seite, 0, vor);
      alt.position.set(zwischen(-0.36, -0.75, vor), 0, zwischen(0, -0.2, vor)); alt.rotation.y = zwischen(zwischen(0.35, seite, stufe(t, 2.6, 4)), 0.25, vor);
      reiche(mantel, alt, neu, alt.rotation.y, neu.rotation.y, umh, 0.3); reiche(krone, A.kopf, K.kopf, alt.rotation.y, neu.rotation.y, kr, 0.1);
      K.kopf.rotation.x = 0.16 * knie; K.kopf.rotation.z = froh * 0.05 * Math.sin(t * 2.2);
      K.armL.rotation.z = -0.75 * (1 - froh) + froh * (0.12 + 0.24 * Math.sin(t * 8)); K.armL.rotation.x = 0.35 * (1 - froh);
      const reicht = Math.max(stufe(t, 4.5, 5.2) * (1 - stufe(t, 6.7, 7.4)), stufe(t, 7.7, 8.2) * (1 - stufe(t, 10, 10.8))); for (const m of [A.armL, A.armR]) m.rotation.x = 1.35 * (1 - reicht); A.kopf.rotation.x = 0.16 * reicht;
      damen.forEach((d, i) => { d.position.y = froh * 0.06 * Math.abs(Math.sin(t * 3.4 + i * 0.8)); d.userData.teile.kopf.rotation.z = froh * 0.06 * Math.sin(t * 2 + i); });
      pagen.forEach((p, i) => { p.position.y = froh * 0.12 * Math.abs(Math.sin(t * 4.6 + i * 1.3)); });
      jubelt(t, froh); regen(t - 12);
    };
  },
}];

/** Schaut bei jedem Bild, ob ein Ereignis in der Nähe ist. */
export class Ereignisse {
  constructor({ scene, welt, kamera, leinwand, ruhig, beiNeu, himmel, anteil = 0.7 }) { Object.assign(this, { scene, welt, kamera, leinwand, ruhig, beiNeu, himmel, anteil, liste: [...EREIGNISSE, ...SAGEN].map((e) => ({ e, t: 0, spielt: false, gesehen: false })), strahl: new THREE.Raycaster() }); }

  stelleAuf(q) {
    const { e } = q, o = [...this.welt.kacheln.values()].find((k) => k.gruppe && Math.abs(e.x - k.t.x) <= 500 && Math.abs(e.z - k.t.z) <= 500); if (!o) return;
    const h = this.welt.hoehe(e.x, e.z), g = q.g = new THREE.Group();
    this.scene.updateMatrixWorld(); this.strahl.set(new THREE.Vector3(e.x, h + 40, e.z), new THREE.Vector3(0, -1, 0));
    const t = o.haus && this.strahl.intersectObject(o.haus)[0];                                   // steht auf der Bühne, wenn dort eine ist
    g.position.set(e.x, Math.max(h, t ? t.point.y : h), e.z); g.rotation.y = e.r * Math.PI / 180;
    const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y), boden = (x, z) => this.welt.hoehe(x, z) - g.position.y, hier = (x, z) => boden(e.x + x * cos + z * sin, e.z - x * sin + z * cos);
    q.stelle = e.baue(g, this.stoff ||= puppenStoff(), { boden, hier, anteil: this.anteil }); g.traverse((m) => { m.userData.noAO = true; });
    const [a, b, c] = e.umkreis; q.kasten = new THREE.Box3(new THREE.Vector3(-a, 0, -c), new THREE.Vector3(a, b, c));
    if (this.ruhig && !e.still) { q.t = e.dauer; q.gesehen = true; } q.stelle(q.t); this.scene.add(g); this.beiNeu();
  }

  /** true, solange sich etwas bewegt und neu gezeichnet werden muss. */
  schritt(jetzt) {
    const p = this.kamera.position; let lebt = false; const dt = Math.min(0.1, (jetzt - (this.zuletzt || jetzt)) / 1000); this.zuletzt = jetzt;
    for (const q of this.liste) {
      const d = Math.hypot(p.x - q.e.x, p.z - q.e.z, p.y - (q.g ? q.g.position.y : this.welt.hoehe(q.e.x, q.e.z))), da = d < (q.e.sichtbar || SICHTBAR) && this.welt.sicht.haus && !(q.e.nachts && this.himmel.nacht < 0.5);
      if (da && !q.g) this.stelleAuf(q); if (!q.g) continue;
      if (q.g.visible !== da) { q.g.visible = da; this.beiNeu(); }
      if (da && !q.gesehen && !q.e.still && d < SPIELT && !this.welt.laden) this.spiele(q);
      if (!q.spielt || !da) continue;
      q.t = Math.min(q.e.dauer, q.t + dt); q.stelle(q.t); lebt = true; if (q.t >= q.e.dauer) { q.spielt = false; this.beiNeu(); }
    }
    return lebt;
  }

  /** Liegt die Stelle an einem Ereignis? */
  an(x, z) { return this.liste.some((q) => q.g?.visible && Math.hypot(x - q.e.x, z - q.e.z) < 12); }

  spiele(q) { q.gesehen = true; if (this.ruhig) { if (q.e.still) { q.t = q.e.bild; q.stelle(q.t); this.beiNeu(); } return; } q.t = 0; q.spielt = true; }

  /** Ereignis unter dem Mauszeiger oder Finger. */
  bei(x, y) {
    const r = this.leinwand.getBoundingClientRect(); this.strahl.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), this.kamera);
    return this.liste.find((q) => { if (!q.g?.visible) return false; q.g.updateWorldMatrix(true, false); return this.strahl.ray.clone().applyMatrix4(q.g.matrixWorld.clone().invert()).intersectsBox(q.kasten); });
  }
}
