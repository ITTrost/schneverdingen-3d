// Menschen als zierliche Puppen: etwas größerer Kopf (knapp fünf Kopfhöhen), schlanker Körper, freundliche Gesichter. Blick nach +z, Füße auf y = 0, Maße in Metern.
// mensch(M, stoff) baut eine Figur aus einer Beschreibung M (siehe FIGUREN) und liefert eine Gruppe mit den Teilen
// 'koerper', 'kopf', 'armL', 'armR' und, falls vorhanden, 'umhang'. Kopf und Arme drehen sich um Hals und Schulter, damit sich die Figur bewegen lässt.
import * as THREE from 'three';

const T = Math.PI * 2;
const zufall = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let FEIN = 1;                                                     // Feinheit der Rundungen; in der Karte genügt weniger als in der Nahansicht
const stufen = (n, min) => Math.max(min, Math.round(n * FEIN));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Sammelt Formen mit Eckenfarben zu einem einzigen Netz. */
class Teil {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; }
  /** farbe: '#rrggbb' oder Funktion (x, y, z) => '#rrggbb'. */
  dazu(g, farbe) {
    const o = this.P.length / 3, p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; c.set(typeof farbe === 'function' ? farbe(...q) : farbe); this.P.push(...q); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.C.push(c.r, c.g, c.b); }
    if (g.index) for (const k of g.index.array) this.I.push(k + o); else for (let i = 0; i < p.count; i++) this.I.push(i + o);
    g.dispose(); return this;
  }
  /** Ellipsoid um (x, y, z) mit den Halbachsen a, b, c; dreh = Drehung [x, y, z]. */
  ball([x, y, z], [a, b, c], farbe, { dreh, fein = 14 } = {}) { fein = stufen(fein, 6); const g = new THREE.SphereGeometry(1, fein, Math.ceil(fein * 0.7)); g.scale(a, b, c); if (dreh) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...dreh))); g.translate(x, y, z); return this.dazu(g, farbe); }
  /** Winzige Kugel für Blüten: 20 Flächen, rund beleuchtet. */
  perle([x, y, z], r, farbe) { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); g.scale(r, r, r); for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r); g.translate(x, y, z); return this.dazu(g, farbe); }
  /** Weicher Schlauch durch die Punkte; r = Halbmesser oder Funktion von 0…1. */
  schlauch(L, r, farbe, { n = 18, ecken = 10 } = {}) {
    n = stufen(n, 3); ecken = stufen(ecken, 4);
    const k = new THREE.CatmullRomCurve3(L.map((p) => V(...p))), g = new THREE.TubeGeometry(k, n, 1, ecken, false), p = g.attributes.position, m = V();
    for (let i = 0; i <= n; i++) { k.getPointAt(i / n, m); const f = typeof r === 'function' ? r(i / n) : r; for (let j = 0; j <= ecken; j++) { const q = i * (ecken + 1) + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * f, m.y + (p.getY(q) - m.y) * f, m.z + (p.getZ(q) - m.z) * f); } }
    return this.dazu(g, farbe);
  }
  /** Stoffbahn um die Hochachse: L = [[y, Halbmesser], …] von oben nach unten, w0…w1 Winkel (0 = vorn), falten = Funktion (w, t) => Zuschlag, offen = Anteil der Winkel um hinten je Höhe. */
  stoff(L, farbe, { w0 = 0, w1 = T, falten = () => 0, tief = 1, nach = () => 0, offen = () => 1, n = 72, m = 30 } = {}) {
    n = stufen(n, 4); m = stufen(m, 2);
    const k = new THREE.SplineCurve(L.map(([y, r]) => new THREE.Vector2(r, y))), P = [], I = [], zu = w1 - w0 > T - 0.01;
    for (let j = 0; j <= m; j++) { const t = j / m, q = k.getPoint(t); for (let i = 0; i <= n; i++) { const v = w0 + (w1 - w0) * i / n, r = q.x + falten(v, t), w = Math.PI + (v - Math.PI) * offen(t); P.push(Math.sin(w) * r, q.y, Math.cos(w) * r * tief + nach(t)); if (i && j) { const a = j * (n + 1) + i; I.push(a - n - 2, a - 1, a, a - n - 2, a, a - n - 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    if (zu) { const N = g.attributes.normal; for (let j = 0; j <= m; j++) { const a = j * (n + 1), b = a + n, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
    return this.dazu(g, farbe);
  }
  netz(stoff, ort = [0, 0, 0]) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I);
    const m = new THREE.Mesh(g, stoff); m.position.set(...ort); m.castShadow = m.receiveShadow = true; return m;
  }
}

const HALS = 1.285, R = 0.31, SCHULTER = [0.128, 1.185, 0];       // Kopf: gebaut mit Halbmesser R, dann auf KOPF verkleinert
const KOPF = [0.455, 0.525, 0.5];
const BLUETEN = ['#b765b4', '#cf86c6', '#9a4aa0', '#dba3d3'], KRAUT = '#5f7d45';

/** Heide: Rispen aus kleinen Blütenkugeln, von a nach b. */
function rispe(t, a, b, r, z) { const n = 8; t.schlauch([a, a.map((v, i) => (v + b[i]) / 2), b], 0.006, KRAUT, { n: 3, ecken: 4 }); for (let i = 0; i < n; i++) { const s = 0.18 + 0.82 * i / (n - 1), q = r * (1.15 - s * 0.55); t.perle(a.map((v, k) => v + (b[k] - v) * s + (z() - 0.5) * r * 1.1), q, BLUETEN[Math.floor(z() * 4)]); } }

const aufKopf = (t) => { for (let i = 0; i < t.P.length; i++) { t.P[i] *= KOPF[i % 3]; t.N[i] /= KOPF[i % 3]; } return t; };
/** Einzelner Kopfschmuck, sitzt richtig, wenn er am Teil 'kopf' hängt. */
export function kopfschmuck(name, stoff, fein = 1) { FEIN = fein; const t = new Teil(); SCHMUCK[name](t, {}, R * 0.94, zufall(5)); FEIN = 1; return aufKopf(t).netz(stoff); }
/** Kopf mit Gesicht, Haaren und Kopfschmuck; Nullpunkt im Hals. */
function kopf(M) {
  const t = new Teil(), y = R * 0.94, z = zufall(M.saat || 5);
  // auf der Kopfoberfläche: u = Winkel nach rechts, v = Winkel nach oben
  const an = (u, v, r = 1) => [Math.sin(u) * Math.cos(v) * R * r, y + Math.sin(v) * R * 0.94 * r, Math.cos(u) * Math.cos(v) * R * 0.95 * r];
  const haut = new THREE.Color(M.haut), rot = new THREE.Color(M.wangen || '#ee9d8d'), W = [-1, 1].map((q) => an(q * 0.62, -0.3));
  t.ball([0, y, 0], [R, R * 0.94, R * 0.95], (...p) => '#' + haut.clone().lerp(rot, 0.6 * Math.max(...W.map((w) => Math.exp(-((Math.hypot(p[0] - w[0], (p[1] - w[1]) * 1.2, p[2] - w[2]) / 0.06) ** 2))))).getHexString(), { fein: 80 });
  for (const s of [-1, 1]) {
    const auge = (u, v, r, a, b, c, f, fein = 18) => t.ball(an(s * 0.4 + u, -0.06 + v, r), [a, b, c], f, { dreh: [0.06, s * 0.4 + u, 0], fein });
    auge(0, 0, 0.984, 0.05, 0.043, 0.017, '#fffaf5', 22); auge(-s * 0.012, -0.004, 1.004, 0.033, 0.038, 0.012, M.augen || '#6b4326'); auge(-s * 0.012, -0.004, 1.026, 0.018, 0.023, 0.007, '#1d1411');
    t.ball(an(s * 0.4 - 0.05, 0.0, 1.05), [0.0085, 0.0095, 0.005], '#ffffff', { fein: 10 });
    t.schlauch([an(s * 0.4 - s * 0.165, -0.04, 1.02), an(s * 0.4 - s * 0.08, 0.065, 1.035), an(s * 0.4 + s * 0.04, 0.085, 1.035), an(s * 0.4 + s * 0.15, 0.025, 1.025), an(s * 0.4 + s * 0.21, 0.055, 1.02)], (q) => 0.0045 + 0.005 * Math.sin(q * 2.6), '#38231a', { n: 16, ecken: 7 });       // Wimpern
    t.schlauch([an(s * 0.25, 0.2, 1.0), an(s * 0.4, 0.255, 1.0), an(s * 0.57, 0.205, 1.0)], (q) => 0.0065 * (0.45 + Math.sin(q * Math.PI) * 0.6), M.haarDunkel || M.haar, { n: 10, ecken: 6 });       // Brauen
    t.ball([s * R * 0.985, y - 0.03, -0.01], [0.022, 0.05, 0.033], M.haut);                                                                                                  // Ohren
  }
  t.ball(an(0, -0.24, 0.99), [0.02, 0.018, 0.024], M.haut, { fein: 14 });
  const lippe = M.mund || '#c4615f'; t.schlauch([-0.17, -0.09, 0, 0.09, 0.17].map((u) => an(u, -0.5 + 2.6 * u * u, 1.0)), (q) => 0.0035 + 0.0085 * Math.sin(q * Math.PI), lippe, { n: 16, ecken: 8 });
  if (M.frisur) FRISUREN[M.frisur](t, M, y, z);
  // Gesicht zum Kinn hin schmaler, dann alles auf Kopfgröße
  for (let i = 0; i < t.P.length; i += 3) { const q = Math.max(0, Math.min(1, (y - t.P[i + 1]) / R)), f = 1 - 0.24 * q * q; t.P[i] *= f; t.P[i + 2] *= 1 - 0.1 * q * q; }
  if (M.kopfschmuck) SCHMUCK[M.kopfschmuck](t, M, y, z);
  return aufKopf(t);
}

const strichFarbe = (M) => (x, yy, zz) => (Math.sin(Math.atan2(x, zz) * 26 + yy * 7) > 0.45 ? M.haarDunkel || M.haar : M.haar);
/** Haare auf dem Kopf mit Mittelscheitel und zur Seite gekämmtem Pony. */
function schopf(t, M, y) {
  const f = strichFarbe(M); t.ball([0, y + 0.028, -0.052], [R * 1.05, R * 1.02, R * 0.99], f, { fein: 56 });
  for (const s of [-1, 1]) {
    t.ball([s * 0.115, y + 0.2, 0.175], [0.15, 0.062, 0.085], f, { dreh: [0.75, s * 0.28, s * -0.55], fein: 22 });
    t.ball([s * 0.248, y + 0.08, 0.115], [0.055, 0.135, 0.075], f, { dreh: [0.1, 0, s * 0.16], fein: 18 });
  }
}
/** Offene Haare über den Rücken; l = Länge gegenüber der Taille, z = Abstand nach hinten (mit Umhang weiter). */
function lang(t, M, l = 1, z = 0) { for (const [u, v, w, a, b, c, k] of [[0, -0.13, -0.33, 0.22, 0.5, 0.1, 0], [-0.13, -0.17, -0.325, 0.12, 0.52, 0.09, -0.04], [0.13, -0.17, -0.325, 0.12, 0.52, 0.09, 0.04], [0, -0.23, -0.36, 0.13, 0.5, 0.08, 0]]) t.ball([u, 0.35 + (v - 0.35) * l, w + z], [a, b * l, c], strichFarbe(M), { dreh: [z ? 0.1 : 0.24, 0, k], fein: 30 }); }
/** Geflochtener Zopf vor der Schulter; s = Seite. */
function flechte(t, M, y, s) {
  const h = M.haar, d = M.haarDunkel || h, P = new THREE.CatmullRomCurve3([[0.27, y - 0.06, 0.04], [0.285, 0.02, 0.08], [0.24, -0.16, 0.15], [0.215, -0.36, 0.24], [0.2, -0.52, 0.235]].map((p) => V(p[0] * s, p[1], p[2]))), n = 24;
  for (let i = 0; i < n; i++) { const q = P.getPointAt(i / (n - 1)), f = 1 - i / n * 0.3, k = i % 2 ? 1 : -1; t.ball([q.x + k * 0.013, q.y, q.z], [0.052 * f, 0.036, 0.046 * f], i % 2 ? h : d, { dreh: [0, 0, k * 0.65], fein: 12 }); }
  const e = P.getPointAt(1); t.ball([e.x, e.y - 0.034, e.z], [0.024, 0.013, 0.024], M.band || '#8a4aa0'); t.ball([e.x, e.y - 0.072, e.z], [0.026, 0.038, 0.024], h);
}
const FRISUREN = {
  zopf(t, M, y) { schopf(t, M, y); lang(t, M); flechte(t, M, y, 1); },
  zoepfe(t, M, y) { schopf(t, M, y); flechte(t, M, y, 1); flechte(t, M, y, -1); },
  offen(t, M, y) { schopf(t, M, y); lang(t, M, 0.85, 0.08); },
  /** Hochgesteckt mit Knoten. */
  knoten(t, M, y) { schopf(t, M, y); t.ball([0, y + 0.13, -0.36], [0.15, 0.14, 0.12], strichFarbe(M), { fein: 24 }); t.schlauch(Array.from({ length: 13 }, (_, i) => [Math.sin(i / 12 * T) * 0.125, y + 0.13 + Math.cos(i / 12 * T) * 0.115, -0.31]), 0.034, M.haarDunkel || M.haar, { n: 24, ecken: 8 }); },
  kurz(t, M, y) {
    const f = strichFarbe(M); t.ball([0, y + 0.05, -0.05], [R * 1.06, R * 1.0, R * 1.0], f, { fein: 44 });
    for (const [u, v, w, q] of [[-0.17, 0.2, 0.17, 0.5], [-0.06, 0.235, 0.21, 0.3], [0.06, 0.23, 0.215, 0.1], [0.17, 0.2, 0.17, -0.45]]) t.ball([u, y + v, w], [0.095, 0.06, 0.07], f, { dreh: [0.7, 0, q], fein: 16 });
  },
};
const SCHMUCK = {
  /** Schmaler Haarkranz aus Heide. */
  kranz(t, M, y, z) { for (let i = 0; i < 90; i++) { const w = i / 90 * T, r = 0.016 + z() * 0.012; t.perle([Math.sin(w) * 0.252 + (z() - 0.5) * 0.02, y + 0.215 + Math.cos(w) * 0.03 + (z() - 0.5) * 0.03, -0.035 + Math.cos(w) * 0.243], r, i % 5 === 0 ? '#7f9c5c' : BLUETEN[Math.floor(z() * 4)]); } },
  /** Krone aus blühender Heide. */
  heidekrone(t, M, y, z) {
    const n = 34, rx = 0.232, rz = 0.222, neigung = -0.16, m = [0, y + 0.232, -0.03], p = (w, r, h) => { const x = Math.sin(w) * rx * r, b = Math.cos(w) * rz * r; return [m[0] + x, m[1] + h * Math.cos(neigung) - b * Math.sin(-neigung) * -1, m[2] + b * Math.cos(neigung) + h * Math.sin(neigung)]; };
    t.schlauch(Array.from({ length: 25 }, (_, i) => p(i / 24 * T, 1, 0)), 0.026, KRAUT, { n: 48, ecken: 8 });
    for (let i = 0; i < n; i++) { const w = i / n * T, vorn = Math.max(0, Math.cos(w)), h = 0.055 + vorn ** 2 * 0.055 + z() * 0.012; rispe(t, p(w, 1, 0), p(w + (z() - 0.5) * 0.12, 1.07, h), 0.019, z); }
    for (let i = 0; i < 110; i++) { const w = z() * T, a = z() * T, q = p(w, 1 + Math.cos(a) * 0.1, Math.sin(a) * 0.026), r = 0.013 + z() * 0.008; t.perle(q, r, z() < 0.16 ? '#7f9c5c' : BLUETEN[Math.floor(z() * 4)]); }
  },
};

/** Körper: Kleid oder andere Kleidung, dazu Umhang. */
function koerper(M) {
  const t = new Teil(), k = M.kleid;
  t.schlauch([[0, 1.2, -0.005], [0, 1.26, 0], [0, 1.35, 0.005]], 0.036, M.haut, { n: 4, ecken: 16 });
  t.stoff([[1.255, 0.034], [1.235, 0.06], [1.21, 0.1], [1.16, 0.112]], M.haut, { tief: 0.72, m: 12 });
  for (const s of [-1, 1]) t.ball([s * 0.06, 0.03, 0.09], [0.036, 0.032, 0.09], M.schuhe || '#ffffff');
  if (k) {
    const saum = k.saum || k.farbe, eng = k.eng || 0;
    // Rock mit weichen Falten, zum Saum hin tiefer
    t.stoff([[0.965, 0.084], [0.9, 0.125], [0.76, 0.182], [0.5, 0.242], [0.22, 0.3], [0.03, 0.345]], (x, y) => (y < 0.055 ? saum : k.farbe), { tief: 0.92, falten: (w, q) => Math.cos(w * 13) * 0.016 * q * q - eng * q, n: 130 });
    t.stoff([[0.03, 0.345], [0.02, 0.32], [0.03, 0.2]], k.schatten || k.farbe, { tief: 0.92, m: 4, falten: (w, q) => Math.cos(w * 13) * 0.016 * (1 - q) - eng * (1 - q), n: 130 });
    t.stoff([[0.97, 0.088], [0.91, 0.135], [0.8, 0.183], [0.66, 0.225]], k.ueber || k.farbe, { tief: 0.93, falten: (w, q) => q * q * (0.01 + 0.011 * Math.cos(w * 11)) - eng * 0.45 * q, n: 110, m: 16 });
    // Oberteil mit rundem Ausschnitt
    t.stoff([[1.2, 0.108], [1.165, 0.127], [1.11, 0.126], [1.04, 0.1], [0.98, 0.083], [0.95, 0.09]], k.farbe, { tief: 0.76, m: 18 });
    t.stoff([[1.207, 0.105], [1.2, 0.115], [1.19, 0.117]], saum, { tief: 0.76, m: 4 });
    t.stoff([[0.99, 0.087], [0.972, 0.093], [0.952, 0.092]], k.guertel || k.farbe, { tief: 0.83, m: 6 });
  }
  if (M.hose) {
    // Pagen: Kniehose, Strümpfe, Hemd und Weste
    const h = M.hose, w = h.weste || h.farbe;
    for (const s of [-1, 1]) { t.schlauch([[s * 0.058, 0.9, 0], [s * 0.066, 0.68, 0], [s * 0.066, 0.46, 0]], (q) => 0.075 - q * 0.017, h.farbe, { n: 10, ecken: 16 }); t.schlauch([[s * 0.066, 0.49, 0], [s * 0.066, 0.3, -0.006], [s * 0.066, 0.06, 0]], (q) => 0.043 - q * 0.011, h.struempfe || '#ffffff', { n: 8, ecken: 14 }); t.ball([s * 0.066, 0.455, 0], [0.056, 0.022, 0.056], w); }
    t.stoff([[1.2, 0.108], [1.165, 0.127], [1.1, 0.127], [0.98, 0.112], [0.86, 0.118], [0.8, 0.1]], (x, y, z) => (z > 0 && Math.abs(x) < 0.012 + Math.max(0, y - 1.02) * 0.38 ? h.hemd || '#fbf7f0' : w), { tief: 0.76, m: 24 });
    for (const y of [1.0, 0.94, 0.88]) t.ball([0.024, y, 0.088], [0.007, 0.007, 0.005], '#e2b64a', { fein: 8 });
    for (const s of [-1, 1]) t.ball([s * 0.034, 1.205, 0.078], [0.036, 0.021, 0.014], M.schleife || '#8a3f93', { dreh: [0, 0, s * 0.35], fein: 12 }); t.ball([0, 1.205, 0.084], [0.012, 0.014, 0.012], M.schleife || '#8a3f93', { fein: 10 });
  }
  return t;
}

/** Umhang als eigenes Teil, damit er die Trägerin wechseln kann. */
function umhang(M) {
  const t = new Teil();
  // Umhang: an den Schultern hinter den Armen, zum Saum hin weiter nach vorn
  const u = M.umhang, a = 1.05, offen = (q) => 0.7 + 0.3 * Math.min(1, Math.max(0, (q - 0.25) / 0.7)) ** 1.2, falten = (w, q) => (0.01 + 0.018 * q) * Math.cos(w * 11) * q, nach = (q) => -0.018 - 0.1 * q * q, form = [[1.232, 0.08], [1.21, 0.135], [1.12, 0.158], [0.85, 0.205], [0.5, 0.295], [0.15, 0.4], [0.018, 0.45]];
  t.stoff(form, u.farbe, { w0: a, w1: T - a, falten, nach, offen, tief: 0.95, n: 96, m: 38 });
  for (const w of [a, T - a]) t.stoff(form, u.rand || u.farbe, { w0: w - 0.045, w1: w + 0.045, falten: (v, q) => falten(w, q) + 0.005, nach, offen, tief: 0.95, n: 4, m: 38 });
  t.stoff([[0.05, 0.437], [0.016, 0.456]], u.rand || u.farbe, { w0: a, w1: T - a, falten: (w) => falten(w, 0.97) + 0.005, nach: () => -0.112, tief: 0.95, n: 96, m: 2 });
  t.stoff([[1.245, 0.06], [1.252, 0.085], [1.228, 0.12], [1.195, 0.14]], u.kragen || u.rand || u.farbe, { w0: 0.85, w1: T - 0.85, tief: 0.85, nach: () => -0.01, m: 8 });
  const s = u.spange || '#e2b64a'; t.schlauch([[-0.088, 1.212, 0.062], [0, 1.178, 0.1], [0.088, 1.212, 0.062]], 0.0045, s, { n: 14, ecken: 6 }); for (const q of [-1, 1]) t.ball([q * 0.09, 1.213, 0.062], [0.015, 0.015, 0.01], s);
  return t;
}

/** Arm, Nullpunkt in der Schulter; L = Punkte Schulter, Ellbogen, Hand. */
function arm(M, L, seite) {
  const t = new Teil(), k = M.kleid, h = L[2];
  t.schlauch(L, (q) => 0.03 - q * 0.0105, M.haut, { n: 22, ecken: 14 });
  if (M.hose) t.schlauch([L[0], L[1], L[1].map((v, i) => v + (h[i] - v) * 0.78)], (q) => 0.04 - q * 0.008, M.hose.hemd || '#fbf7f0', { n: 16, ecken: 14 });
  if (k) { t.ball([L[1][0] * 0.12, L[1][1] * 0.12, L[1][2] * 0.12], [0.046, 0.05, 0.047], k.aermel || k.farbe, { fein: 20 }); }
  t.ball(h, [0.024, 0.034, 0.019], M.haut, { fein: 18 }); const e = V(...h).sub(V(...L[1])).normalize();
  t.ball([h[0] - seite * 0.021, h[1] + 0.008, h[2] + 0.009], [0.008, 0.02, 0.009], M.haut, { fein: 10, dreh: [0, 0, seite * 0.7] });
  if (M.armband && seite > 0) t.ball([h[0] - e.x * 0.045, h[1] - e.y * 0.045, h[2] - e.z * 0.045], [0.026, 0.007, 0.026], M.armband, { fein: 14 });
  return t;
}
/** Kleiner Strauß aus Heide um den Punkt p. */
function strauss(t, [x, y, z]) {
  const r = zufall(12); t.schlauch([[x, y - 0.1, z + 0.02], [x, y, z + 0.02], [x, y + 0.05, z + 0.03]], (q) => 0.015 - 0.005 * Math.sin(q * 3.1), KRAUT, { n: 6, ecken: 8 });
  t.ball([x, y + 0.002, z + 0.022], [0.022, 0.013, 0.022], '#f3ead8');
  for (let i = 0; i < 26; i++) { const w = i * 2.4, q = Math.sqrt(i / 26) * 0.075; rispe(t, [x, y + 0.03, z + 0.03], [x + Math.cos(w) * q, y + 0.135 - q * 0.65, z + 0.05 + Math.sin(w) * q * 0.85], 0.0145, r); }
}

/** Kissen auf beiden Händen. */
function kissen(t, [x, y, z]) { t.ball([x + 0.1, y + 0.035, z + 0.05], [0.15, 0.035, 0.1], '#7a3385', { fein: 26 }); for (const u of [-1, 1]) for (const w of [-1, 1]) t.ball([x + 0.1 + u * 0.115, y + 0.03, z + 0.05 + w * 0.072], [0.014, 0.014, 0.014], '#e2b64a', { fein: 8 }); }

const HALTUNGEN = {
  strauss: { L: [[0, 0, 0], [0.07, -0.205, 0.02], [-0.09, -0.19, 0.175]], R: [[0, 0, 0], [-0.075, -0.205, 0.02], [0.1, -0.17, 0.185]] },
  kissen: { L: [[0, 0, 0], [0.05, -0.21, 0.0], [-0.02, -0.2, 0.2]], R: [[0, 0, 0], [-0.05, -0.21, 0.0], [0.02, -0.2, 0.2]] },
  /** Beide Arme nach vorn oben, die Hände halten die Krone. */
  kroent: { L: [[0, 0, 0], [0.055, 0.03, 0.22], [-0.015, 0.2, 0.42]], R: [[0, 0, 0], [-0.055, 0.03, 0.22], [0.015, 0.2, 0.42]] },
  steht: { L: [[0, 0, 0], [0.06, -0.22, 0], [0.1, -0.43, 0.06]], R: [[0, 0, 0], [-0.06, -0.22, 0], [-0.1, -0.43, 0.06]] },
  winkt: { L: [[0, 0, 0], [0.095, -0.2, 0.03], [0.2, -0.01, 0.1]], R: [[0, 0, 0], [-0.075, -0.205, 0.02], [0.03, -0.15, 0.185]] },
};

/** Beschreibungen fertiger Figuren. */
export const FIGUREN = {
  /** Weißes Kleid, Krone aus echter Heide, purpurner Mantel, Heidestrauß: so beschreibt die Stadt ihre Heidekönigin. Frei erfundenes Gesicht. */
  heidekoenigin: {
    haut: '#f8cfb2', haar: '#8a5a34', haarDunkel: '#7a4d2b', frisur: 'zopf', kopfschmuck: 'heidekrone', haltung: 'winkt', haelt: 'strauss', schuhe: '#efe6da', armband: '#e2b64a',
    kleid: { farbe: '#f7f3ee', schatten: '#cfc6c8', saum: '#e3cfe3', guertel: '#b98fc4' }, umhang: { farbe: '#6f2a78', rand: '#b98fc4', kragen: '#8a3f93' },
  },
  vorgaengerin: { haut: '#f6cbaa', haar: '#d9ab62', haarDunkel: '#c69650', augen: '#4c7391', frisur: 'knoten', haltung: 'kroent', schuhe: '#efe6da', armband: '#e2b64a', kleid: { farbe: '#f7f3ee', schatten: '#cfc6c8', saum: '#d9bfe0', guertel: '#8a3f93', eng: 0.07 } },
  ehrendame: { haut: '#f8cfb2', haar: '#5a3824', haarDunkel: '#4c2e1d', frisur: 'offen', kopfschmuck: 'kranz', haltung: 'strauss', haelt: 'strauss', schuhe: '#efe6da', kleid: { farbe: '#d9b8df', schatten: '#a98bb2', saum: '#f1e3f2', guertel: '#8a4f96', eng: 0.05 } },
  page: { haut: '#f8cfb2', haar: '#a8743f', haarDunkel: '#966535', frisur: 'kurz', haltung: 'kissen', haelt: 'kissen', schuhe: '#3a2a24', groesse: 0.74, kopfgroesse: 1.18, hose: { farbe: '#4a2a52', weste: '#8a4f96' } },
};

/** Gemeinsamer Stoff aller Figuren. */
export const puppenStoff = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });

/** fein = Feinheit der Rundungen (1 = Nahansicht, 0.5 = in der Karte). */
export function mensch(M, stoff = puppenStoff(), fein = 1) {
  FEIN = fein; const g = new THREE.Group(), h = HALTUNGEN[M.haltung || 'steht'], teile = { koerper: koerper(M).netz(stoff), kopf: kopf(M).netz(stoff, [0, HALS, 0.01]) };
  const l = arm(M, h.L, 1), r = arm(M, h.R, -1); if (M.haelt === 'strauss') strauss(r, h.R[2]); if (M.haelt === 'kissen') kissen(r, h.R[2]);
  teile.armL = l.netz(stoff, SCHULTER); teile.armR = r.netz(stoff, [-SCHULTER[0], SCHULTER[1], SCHULTER[2]]);
  if (M.umhang) teile.umhang = umhang(M).netz(stoff);
  for (const [name, m] of Object.entries(teile)) { m.name = name; g.add(m); }
  FEIN = 1; if (M.kopfgroesse) teile.kopf.scale.setScalar(M.kopfgroesse); g.scale.setScalar(M.groesse || 1); g.userData.teile = teile; return g;
}
