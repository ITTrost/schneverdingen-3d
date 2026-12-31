// Menschen als kleine Puppen: großer Kopf, runde Formen, einfache Gesichter. Blick nach +z, Füße auf y = 0, Maße in Metern.
// mensch(M, stoff) baut eine Figur aus einer Beschreibung M (siehe FIGUREN) und liefert eine Gruppe mit den Teilen
// 'koerper', 'kopf', 'armL' und 'armR'. Kopf und Arme drehen sich um Hals und Schulter, damit sich die Figur bewegen lässt.
import * as THREE from 'three';

const T = Math.PI * 2;
const zufall = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
  ball([x, y, z], [a, b, c], farbe, { dreh, fein = 14 } = {}) { const g = new THREE.SphereGeometry(1, fein, Math.ceil(fein * 0.7)); g.scale(a, b, c); if (dreh) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...dreh))); g.translate(x, y, z); return this.dazu(g, farbe); }
  /** Winzige Kugel für Blüten: 20 Flächen, rund beleuchtet. */
  perle([x, y, z], r, farbe) { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); g.scale(r, r, r); for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r); g.translate(x, y, z); return this.dazu(g, farbe); }
  /** Weicher Schlauch durch die Punkte; r = Halbmesser oder Funktion von 0…1. */
  schlauch(L, r, farbe, { n = 18, ecken = 10 } = {}) {
    const k = new THREE.CatmullRomCurve3(L.map((p) => V(...p))), g = new THREE.TubeGeometry(k, n, 1, ecken, false), p = g.attributes.position, m = V();
    for (let i = 0; i <= n; i++) { k.getPointAt(i / n, m); const f = typeof r === 'function' ? r(i / n) : r; for (let j = 0; j <= ecken; j++) { const q = i * (ecken + 1) + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * f, m.y + (p.getY(q) - m.y) * f, m.z + (p.getZ(q) - m.z) * f); } }
    return this.dazu(g, farbe);
  }
  /** Stoffbahn um die Hochachse: L = [[y, Halbmesser], …] von oben nach unten, w0…w1 Winkel (0 = vorn), falten = Funktion (w, t) => Zuschlag. */
  stoff(L, farbe, { w0 = 0, w1 = T, falten = () => 0, tief = 1, nach = () => 0, n = 72, m = 30 } = {}) {
    const k = new THREE.SplineCurve(L.map(([y, r]) => new THREE.Vector2(r, y))), P = [], I = [], zu = w1 - w0 > T - 0.01;
    for (let j = 0; j <= m; j++) { const t = j / m, q = k.getPoint(t); for (let i = 0; i <= n; i++) { const w = w0 + (w1 - w0) * i / n, r = q.x + falten(w, t); P.push(Math.sin(w) * r, q.y, Math.cos(w) * r * tief + nach(t)); if (i && j) { const a = j * (n + 1) + i; I.push(a - n - 2, a - 1, a, a - n - 2, a, a - n - 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    if (zu) { const N = g.attributes.normal; for (let j = 0; j <= m; j++) { const a = j * (n + 1), b = a + n, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
    return this.dazu(g, farbe);
  }
  netz(stoff, ort = [0, 0, 0]) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I);
    const m = new THREE.Mesh(g, stoff); m.position.set(...ort); m.castShadow = m.receiveShadow = true; return m;
  }
}

const HALS = 0.93, R = 0.31, SCHULTER = [0.125, 0.845, 0.01];     // Kopf: R = Halbmesser, Mitte R * 0.94 über dem Hals
const BLUETEN = ['#b765b4', '#cf86c6', '#9a4aa0', '#dba3d3'], KRAUT = '#5f7d45';

/** Heide: Rispen aus kleinen Blütenkugeln, von a nach b. */
function rispe(t, a, b, r, z) { const n = 8; t.schlauch([a, a.map((v, i) => (v + b[i]) / 2), b], 0.006, KRAUT, { n: 3, ecken: 4 }); for (let i = 0; i < n; i++) { const s = 0.18 + 0.82 * i / (n - 1), q = r * (1.15 - s * 0.55); t.perle(a.map((v, k) => v + (b[k] - v) * s + (z() - 0.5) * r * 1.1), q, BLUETEN[Math.floor(z() * 4)]); } }

/** Kopf mit Gesicht, Haaren und Kopfschmuck; Nullpunkt im Hals. */
function kopf(M) {
  const t = new Teil(), y = R * 0.94, z = zufall(M.saat || 5);
  t.ball([0, y, 0], [R, R * 0.94, R * 0.95], M.haut, { fein: 36 });
  // auf der Kopfoberfläche: u = Winkel nach rechts, v = Winkel nach oben
  const an = (u, v, r = 1) => [Math.sin(u) * Math.cos(v) * R * r, y + Math.sin(v) * R * 0.94 * r, Math.cos(u) * Math.cos(v) * R * 0.95 * r];
  for (const s of [-1, 1]) {
    t.ball(an(s * 0.4, -0.1, 0.985), [0.034, 0.05, 0.018], M.augen || '#33241f', { dreh: [0.1, s * 0.4, 0], fein: 18 });
    const g = an(s * 0.4, -0.1, 1.04); t.ball([g[0] - 0.01, g[1] + 0.018, g[2]], [0.011, 0.014, 0.008], '#ffffff', { fein: 10 }); t.ball([g[0] + 0.011, g[1] - 0.016, g[2] + 0.001], [0.006, 0.007, 0.006], '#ffffff', { fein: 8 });
    t.schlauch([an(s * 0.27, 0.17, 1.0), an(s * 0.41, 0.215, 1.0), an(s * 0.54, 0.165, 1.0)], (q) => 0.008 * (0.6 + Math.sin(q * Math.PI) * 0.5), M.haar, { n: 8, ecken: 6 });       // Brauen
    t.ball(an(s * 0.66, -0.36, 0.978), [0.046, 0.03, 0.012], M.wangen || '#f0a094', { dreh: [0.36, s * 0.66, 0], fein: 14 });
    t.ball(an(s * 0.17, -0.348, 1.0), [0.0085, 0.0085, 0.0085], M.mund || '#a8433f', { fein: 8 });
    t.ball([s * R * 0.985, y - 0.03, -0.01], [0.03, 0.05, 0.035], M.haut);                                                                                                  // Ohren
  }
  t.ball(an(0, -0.24, 1.0), [0.017, 0.013, 0.014], M.nase || M.haut, { fein: 10 });
  t.schlauch([-0.17, -0.09, 0, 0.09, 0.17].map((u) => an(u, -0.47 + 4.2 * u * u, 1.0)), 0.0075, M.mund || '#a8433f', { n: 12, ecken: 6 });
  if (M.frisur) FRISUREN[M.frisur](t, M, y, z);
  if (M.kopfschmuck) SCHMUCK[M.kopfschmuck](t, M, y, z);
  return t;
}

const FRISUREN = {
  /** Lange Haare: Mittelscheitel, hinten offen bis zur Taille, vorn ein Zopf über der Schulter. */
  zopf(t, M, y) {
    const h = M.haar, d = M.haarDunkel || h, strich = (x, yy, zz) => (Math.sin(Math.atan2(x, zz) * 26 + yy * 7) > 0.45 ? d : h);
    t.ball([0, y + 0.028, -0.052], [R * 1.05, R * 1.02, R * 0.99], strich, { fein: 56 });
    for (const s of [-1, 1]) {                                                                                                                                            // Pony, zur Seite gekämmt
      t.ball([s * 0.115, y + 0.2, 0.175], [0.15, 0.062, 0.085], strich, { dreh: [0.75, s * 0.28, s * -0.55], fein: 22 });
      t.ball([s * 0.248, y + 0.08, 0.115], [0.055, 0.135, 0.075], strich, { dreh: [0.1, 0, s * 0.16], fein: 18 });
    }
    for (const [u, v, w, a, b, c, k] of [[0, -0.02, -0.215, 0.215, 0.32, 0.1, 0], [-0.115, -0.03, -0.2, 0.105, 0.33, 0.085, -0.1], [0.115, -0.03, -0.2, 0.105, 0.33, 0.085, 0.1], [0, -0.09, -0.245, 0.11, 0.3, 0.075, 0]]) t.ball([u, v, w], [a, b, c], strich, { dreh: [0.2, 0, k], fein: 26 });
    const P = new THREE.CatmullRomCurve3([[0.265, y - 0.05, 0.07], [0.255, 0.02, 0.135], [0.165, -0.1, 0.19], [0.14, -0.25, 0.2]].map((p) => V(...p))), n = 13;
    for (let i = 0; i < n; i++) { const q = P.getPointAt(i / (n - 1)), f = 1 - i / n * 0.3, s = i % 2 ? 1 : -1; t.ball([q.x + s * 0.013, q.y, q.z], [0.05 * f, 0.03, 0.043 * f], i % 2 ? h : d, { dreh: [0, 0, s * 0.65], fein: 12 }); }
    const e = P.getPointAt(1); t.ball([e.x, e.y - 0.034, e.z], [0.024, 0.013, 0.024], M.band || '#8a4aa0'); t.ball([e.x, e.y - 0.072, e.z], [0.026, 0.038, 0.024], h);
  },
};
const SCHMUCK = {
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
  t.schlauch([[0, 0.84, 0], [0, 0.9, 0], [0, 0.98, 0]], 0.062, M.haut, { n: 4, ecken: 14 });
  for (const s of [-1, 1]) t.ball([s * 0.085, 0.035, 0.08], [0.055, 0.04, 0.09], M.schuhe || '#ffffff');
  if (k) {
    const saum = k.saum || k.farbe;
    // Rock mit weichen Falten, zum Saum hin tiefer
    t.stoff([[0.64, 0.112], [0.59, 0.16], [0.48, 0.245], [0.28, 0.315], [0.12, 0.36], [0.035, 0.385]], (x, y) => (y < 0.062 ? saum : k.farbe), { tief: 0.94, falten: (w, q) => Math.cos(w * 11) * 0.017 * q * q, n: 132 });
    t.stoff([[0.035, 0.385], [0.02, 0.36], [0.03, 0.2]], k.schatten || k.farbe, { tief: 0.94, m: 4, falten: (w, q) => Math.cos(w * 11) * 0.017 * (1 - q), n: 132 });
    t.stoff([[0.655, 0.118], [0.6, 0.178], [0.52, 0.232], [0.44, 0.262]], k.ueber || k.farbe, { tief: 0.95, falten: (w, q) => q * q * (0.012 + 0.013 * Math.cos(w * 9)), n: 108, m: 14 });
    t.stoff([[0.9, 0.06], [0.885, 0.105], [0.845, 0.14], [0.76, 0.136], [0.68, 0.118], [0.63, 0.12]], k.farbe, { tief: 0.86, m: 16 });
    t.stoff([[0.672, 0.124], [0.655, 0.13], [0.632, 0.126]], k.guertel || k.farbe, { tief: 0.9, m: 6 });
  }
  if (M.umhang) {
    const u = M.umhang, a = 0.98, falten = (w, q) => (0.012 + 0.02 * q) * Math.cos(w * 10) * q, form = [[0.905, 0.1], [0.875, 0.165], [0.78, 0.2], [0.55, 0.29], [0.3, 0.395], [0.1, 0.475], [0.02, 0.52]];
    t.stoff(form, u.farbe, { w0: a, w1: T - a, falten, nach: (q) => -0.012 - 0.09 * q * q, n: 90, m: 34 });
    for (const w of [a, T - a]) t.stoff(form, u.rand || u.farbe, { w0: w - 0.045, w1: w + 0.045, falten: (v, q) => falten(w, q) + 0.007, nach: (q) => -0.012 - 0.09 * q * q, n: 4, m: 34 });
    t.stoff([[0.052, 0.503], [0.018, 0.528]], u.rand || u.farbe, { w0: a, w1: T - a, falten: (w) => falten(w, 0.97) + 0.006, nach: () => -0.094, n: 90, m: 2 });
    t.stoff([[0.915, 0.085], [0.93, 0.115], [0.9, 0.15], [0.868, 0.165]], u.kragen || u.rand || u.farbe, { w0: 0.62, w1: T - 0.62, nach: () => -0.01, m: 8 });
    const s = u.spange || '#e2b64a'; t.schlauch([[-0.085, 0.872, 0.092], [0, 0.843, 0.13], [0.085, 0.872, 0.092]], 0.008, s, { n: 12, ecken: 6 }); for (const q of [-1, 1]) t.ball([q * 0.088, 0.874, 0.092], [0.023, 0.023, 0.014], s);
  }
  return t;
}

/** Arm, Nullpunkt in der Schulter; L = Punkte Schulter, Ellbogen, Hand. */
function arm(M, L, seite) {
  const t = new Teil(), k = M.kleid, h = L[2];
  t.schlauch(L, (q) => 0.047 - q * 0.012, M.haut, { n: 16, ecken: 14 });
  if (k) { t.ball([L[1][0] * 0.16, L[1][1] * 0.16, L[1][2] * 0.16], [0.078, 0.07, 0.074], k.aermel || k.farbe, { fein: 20 }); }
  t.ball(h, [0.045, 0.048, 0.043], M.haut); const e = V(...h).sub(V(...L[1])).normalize();
  t.ball([h[0] - seite * 0.032, h[1] + 0.018, h[2] + 0.022], [0.016, 0.026, 0.017], M.haut, { fein: 10, dreh: [0, 0, seite * 0.7] });
  if (M.armband && seite > 0) t.ball([h[0] - e.x * 0.052, h[1] - e.y * 0.052, h[2] - e.z * 0.052], [0.04, 0.012, 0.04], M.armband, { fein: 14 });
  return t;
}
/** Kleiner Strauß aus Heide um den Punkt p. */
function strauss(t, [x, y, z]) {
  const r = zufall(12); t.schlauch([[x, y - 0.1, z + 0.02], [x, y, z + 0.02], [x, y + 0.05, z + 0.03]], (q) => 0.026 - 0.008 * Math.sin(q * 3.1), KRAUT, { n: 6, ecken: 8 });
  t.ball([x, y + 0.002, z + 0.022], [0.036, 0.018, 0.036], '#f3ead8');
  for (let i = 0; i < 26; i++) { const w = i * 2.4, q = Math.sqrt(i / 26) * 0.105; rispe(t, [x, y + 0.03, z + 0.03], [x + Math.cos(w) * q, y + 0.165 - q * 0.65, z + 0.05 + Math.sin(w) * q * 0.85], 0.019, r); }
}

const HALTUNGEN = {
  steht: { L: [[0, 0, 0], [0.09, -0.15, 0.01], [0.13, -0.29, 0.05]], R: [[0, 0, 0], [-0.09, -0.15, 0.01], [-0.13, -0.29, 0.05]] },
  winkt: { L: [[0, 0, 0], [0.17, -0.055, 0.05], [0.265, 0.1, 0.09]], R: [[0, 0, 0], [-0.095, -0.15, 0.06], [0.03, -0.14, 0.215]] },
};

/** Beschreibungen fertiger Figuren. */
export const FIGUREN = {
  /** Weißes Kleid, Krone aus echter Heide, purpurner Mantel, Heidestrauß: so beschreibt die Stadt ihre Heidekönigin. Frei erfundenes Gesicht. */
  heidekoenigin: {
    haut: '#f8cfb2', haar: '#8a5a34', haarDunkel: '#7a4d2b', frisur: 'zopf', kopfschmuck: 'heidekrone', haltung: 'winkt', haelt: 'strauss', schuhe: '#efe6da', armband: '#e2b64a',
    kleid: { farbe: '#f7f3ee', schatten: '#cfc6c8', saum: '#e3cfe3', guertel: '#b98fc4' }, umhang: { farbe: '#6f2a78', rand: '#b98fc4', kragen: '#8a3f93' },
  },
};

/** Gemeinsamer Stoff aller Figuren. */
export const puppenStoff = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });

export function mensch(M, stoff = puppenStoff()) {
  const g = new THREE.Group(), h = HALTUNGEN[M.haltung || 'steht'], teile = { koerper: koerper(M).netz(stoff), kopf: kopf(M).netz(stoff, [0, HALS, 0.01]) };
  const l = arm(M, h.L, 1), r = arm(M, h.R, -1); if (M.haelt === 'strauss') strauss(r, h.R[2]);
  teile.armL = l.netz(stoff, SCHULTER); teile.armR = r.netz(stoff, [-SCHULTER[0], SCHULTER[1], SCHULTER[2]]);
  for (const [name, m] of Object.entries(teile)) { m.name = name; g.add(m); }
  g.scale.setScalar(M.groesse || 1); g.userData.teile = teile; return g;
}
