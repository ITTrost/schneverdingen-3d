// Bauteile für bekannte Gebäude: Spitzbogenfenster, Tore, Kirchturm mit Ziergiebeln, Giebelpferde.
// Lage und Maße kommen aus dem amtlichen 3D-Modell, die Einstellungen aus data/landmarks.json.
import * as THREE from 'three';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** Umriss einer Öffnung im Einheitsquadrat (Breite 1, Höhe 1, unten bei y = 0). */
function umriss(form, rand = 0) {
  const b = 0.5 - rand, L = [[-b, rand * 0.5], [b, rand * 0.5]], n = 7;
  if (form === 'recht') return [...L, [b, 1 - rand * 0.5], [-b, 1 - rand * 0.5]];
  const a = form === 'spitz' ? 0.66 : 0.8, h = 1 - rand * 0.6 - a;
  if (form === 'spitz') { for (let i = 0; i <= n; i++) { const t = i / n; L.push([b * Math.cos(t * Math.PI / 2) ** 0.8, a + h * Math.sin(t * Math.PI / 2) ** 0.8 * (0.82 + 0.18 * t)]); } for (let i = n - 1; i >= 0; i--) { const t = i / n; L.push([-b * Math.cos(t * Math.PI / 2) ** 0.8, a + h * Math.sin(t * Math.PI / 2) ** 0.8 * (0.82 + 0.18 * t)]); } } else for (let i = 0; i <= n * 2; i++) { const t = i / n / 2 * Math.PI; L.push([b * Math.cos(t), a + h * Math.sin(t)]); }
  return L;
}
class Sammler {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; }
  dazu(g, farbe) { const o = this.P.length / 3, p = g.attributes.position; this.P.push(...p.array); this.N.push(...g.attributes.normal.array); for (let i = 0; i < p.count; i++) this.C.push(...farbe); if (g.index) for (const k of g.index.array) this.I.push(k + o); else for (let i = 0; i < p.count; i++) this.I.push(i + o); return this; }
  form() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); return g; }
}
const platte = (L, z, loch, dick = 0) => { const s = new THREE.Shape(L.map((p) => new THREE.Vector2(...p))); if (loch) s.holes.push(new THREE.Path(loch.map((p) => new THREE.Vector2(...p)))); const g = dick ? new THREE.ExtrudeGeometry(s, { depth: dick, bevelEnabled: false }) : new THREE.ShapeGeometry(s); g.translate(0, 0, z); return g; };
const kasten = (w, h, d, x, y, z) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); return b; };

const formen = {};
function oeffnungsform(form) {
  if (formen[form]) return formen[form];
  const bogen = form === 'schall' ? 'spitz' : form === 'schmal' ? 'recht' : form, S = new Sammler();
  if (form === 'tor') { // zweiflügeliges Dielentor
    S.dazu(platte(umriss('recht'), 0.02, umriss('recht', 0.05), 0.1), [0.45, 0.4, 0.34]).dazu(platte(umriss('recht', 0.05), 0.05), [1, 1, 1]);
    for (let i = -4; i <= 4; i++) S.dazu(kasten(i ? 0.012 : 0.025, 0.95, 0.02, i * 0.1, 0.49, 0.06), [0.35, 0.35, 0.35]);
    for (const y of [0.18, 0.55, 0.84]) S.dazu(kasten(0.88, 0.035, 0.03, 0, y, 0.07), [0.75, 0.75, 0.75]);
    return (formen[form] = { rahmen: S.form() });
  }
  S.dazu(platte(umriss(bogen), 0.01, umriss(bogen, form === 'schmal' ? 0.05 : 0.1), 0.07), [1, 1, 1]);
  if (form === 'schall') { // Schallöffnung mit Lamellen
    S.dazu(platte(umriss(bogen, 0.1), 0.02), [0.05, 0.05, 0.05]);
    for (let i = 0; i < 11; i++) { const y = 0.09 + i * 0.075, w = y > 0.66 ? 0.8 * Math.cos((y - 0.66) / 0.34 * 1.45) : 0.8; const k = new THREE.BoxGeometry(w, 0.012, 0.12); k.rotateX(0.7); k.translate(0, y, 0.05); S.dazu(k, [0.24, 0.2, 0.17]); }
    return (formen[form] = { rahmen: S.form() });
  }
  S.dazu(kasten(0.05, 0.93, 0.04, 0, 0.47, 0.03), [0.9, 0.9, 0.9]); for (let y = 0.2; y < 0.8; y += 0.2) S.dazu(kasten(0.84, 0.012, 0.04, 0, y, 0.03), [0.9, 0.9, 0.9]);
  const glas = platte(umriss(bogen, 0.08), 0.025); glas.deleteAttribute('uv');
  return (formen[form] = { rahmen: S.form(), glas });
}

/** Einzeln beschriebene Öffnungen: { richtung, form, b, h, y, abstand|anzahl, versatz, farbe }. */
export function oeffnungen(liste, { waende, an, passt, neu, o, stoffe, fronten = [] }) {
  for (const x of liste) {
    const f = oeffnungsform(x.form || 'recht'), L = [], c = (rgb(x.farbe || '#e9e4d8')).map((q) => q * 255);
    for (const w of waende) {
      const r = (Math.atan2(w.nx, -w.nz) * 180 / Math.PI + 360) % 360; if (x.richtung !== undefined && Math.abs(((r - x.richtung + 540) % 360) - 180) > 14) continue;
      const br = w.u1 - w.u0; if (br < (x.ab || x.b + 0.5)) continue;
      if (x.mitte) { if (!L.length) L.push(an(w, w.drin(w.u0 + 0.3, x.h * 2) ? w.u0 : w.u1, x.y, x.b, x.h, c)); continue; }      // Giebel aus zwei Hälften: in die Mitte
      const n = x.anzahl || Math.max(1, Math.floor((br - 0.6) / (x.abstand || x.b * 2.4)));
      for (let i = 0; i < n; i++) { const u = w.u0 + br * (i + 0.5) / n + (x.versatz || 0); if (passt(w, u, x.y, x.b, x.h)) L.push(an(w, u, x.y, x.b, x.h, c)); }
    }
    neu(o.nah, f.rahmen, L, stoffe.rahmen); if (f.glas) neu(o.glas, f.glas, L, stoffe.glas);
  }
}

/** Achteckiger Turmaufsatz nach dem Vorbild der Peter-und-Paul-Kirche. Maße in Metern über dem Boden. */
export function turm(t, { grund, x, z, dazu, neu, o, stoffe, schild }) {
  const R = t.radius, S = R * Math.tan(Math.PI / 8) * 2, hell = [0.72, 0.66, 0.55, 3 / 255], stein = [...rgb(t.farbe), 0], P = [], U = [], C = [], I = [];
  const drehe = (k, u, y, d) => { const w = k * Math.PI / 4, n = [Math.sin(w), Math.cos(w)]; return [x + n[0] * d + n[1] * u, grund + y, z + n[1] * d - n[0] * u]; };
  const flaeche = (pts, uv, c) => { const q = P.length / 3; for (let i = 0; i < pts.length; i++) { P.push(...pts[i]); U.push(uv[i][0] * 100, uv[i][1] * 100); C.push(...c); } for (let i = 1; i < pts.length - 1; i++) I.push(q, q + i, q + i + 1); };
  const quader = (k, b, h, d0, d1, y, c, u = 0) => {
    const e = (a, v, d) => drehe(k, u + a * b / 2, v, d), v = [[0, 0], [b, 0], [b, h], [0, h]], s = [[0, 0], [d1 - d0, 0], [d1 - d0, h], [0, h]];
    flaeche([e(-1, y, d1), e(1, y, d1), e(1, y + h, d1), e(-1, y + h, d1)], v, c); flaeche([e(1, y, d1), e(1, y, d0), e(1, y + h, d0), e(1, y + h, d1)], s, c); flaeche([e(-1, y, d0), e(-1, y, d1), e(-1, y + h, d1), e(-1, y + h, d0)], s, c); flaeche([e(-1, y + h, d1), e(1, y + h, d1), e(1, y + h, d0), e(-1, y + h, d0)], v, c);
  };
  const an = (k, y, b, h, c, d = R) => { const p = drehe(k, 0, y, d); return { x: p[0], y: p[1], z: p[2], w0: Math.atan2(Math.sin(k * Math.PI / 4), Math.cos(k * Math.PI / 4)), b, h, c }; };
  for (let k = 0; k < 8; k++) {
    quader(k, S + 0.25, 0.32, R - 0.3, R + 0.16, t.giebelAb - 0.45, hell); quader(k, S + 0.2, 0.28, R - 0.3, R + 0.13, t.achteckAb - 0.1, hell);
    // Ziergiebel: gemauertes Dreieck mit hellem Rand
    const h = t.giebelHoehe, b = S * 0.98, y = t.giebelAb - 0.15;
    for (const d of [R + 0.1, R - 0.35]) flaeche([drehe(k, -b / 2, y, d), drehe(k, b / 2, y, d), drehe(k, 0, y + h, d)], [[0, 0], [b, 0], [b / 2, h]], stein);
    for (const s of [-1, 1]) { const e = (q, v, d) => drehe(k, s * (b / 2 + 0.07) * (1 - q), y + h * q + v, d); flaeche([e(0, 0, R + 0.18), e(1, 0.1, R + 0.18), e(1, 0.1, R - 0.42), e(0, 0, R - 0.42)], [[0, 0], [h, 0], [h, 0.6], [0, 0.6]], hell); flaeche([e(0, -0.22, R + 0.18), e(1, -0.14, R + 0.18), e(1, 0.1, R + 0.18), e(0, 0, R + 0.18)], [[0, 0], [h, 0], [h, 0.2], [0, 0.2]], hell); }
    // Fialen an den Ecken
    const w = (k + 0.5) * Math.PI / 4, ex = x + Math.sin(w) * R * 1.07, ez = z + Math.cos(w) * R * 1.07, m = 0.24, yf = grund + t.giebelAb - 0.5, hf = h * 0.62, E = [[-m, -m], [m, -m], [m, m], [-m, m]].map(([a, q]) => [ex + a, ez + q]);
    E.forEach((p, i) => { const q = E[(i + 1) % 4]; flaeche([[p[0], yf, p[1]], [q[0], yf, q[1]], [q[0], yf + hf, q[1]], [p[0], yf + hf, p[1]]], [[0, 0], [2 * m, 0], [2 * m, hf], [0, hf]], stein); flaeche([[p[0], yf + hf, p[1]], [q[0], yf + hf, q[1]], [ex, yf + hf + 1.1, ez]], [[0, 0], [0.5, 0], [0.25, 1.1]], hell); });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv0', new THREE.Float32BufferAttribute(U.map((v, i) => (i % 2 ? v + 300 : v)), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals();
  dazu(new THREE.Mesh(g, stoffe.haus));
  const farbe = [205, 188, 160], alle = [0, 1, 2, 3, 4, 5, 6, 7];
  neu(o.nah, oeffnungsform('schall').rahmen, alle.map((k) => an(k, t.schallAb, 1.35, t.schallHoehe, farbe)), stoffe.rahmen);
  const blende = oeffnungsform('spitz'), klein = alle.map((k) => an(k, t.giebelAb + 0.35, 0.5, 1.15, farbe, R + 0.1)); neu(o.nah, blende.rahmen, klein, stoffe.rahmen); neu(o.glas, blende.glas, klein, stoffe.glas);
  // Zifferblätter auf den vier Hauptseiten
  if (t.uhrBei) for (const k of [0, 2, 4, 6]) { const u = new THREE.CircleGeometry(t.uhrRadius || 0.95, 40); u.rotateY(k * Math.PI / 4); u.translate(...drehe(k, 0, t.uhrBei, R + 0.07)); dazu(schild(u, uhrBild())); }
  // Kugel, Stange und goldener Hahn
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0ac3a, metalness: 0.75, roughness: 0.3, side: THREE.DoubleSide }), ys = grund + t.spitze, S2 = new Sammler();
  const kugel = new THREE.SphereGeometry(0.3, 14, 10); kugel.translate(x, ys + 0.1, z); S2.dazu(kugel, [1, 1, 1]).dazu(kasten(0.07, 1.6, 0.07, x, ys + 0.8, z), [1, 1, 1]);
  const hahn = platte([[-0.5, 0.35], [-0.62, 0.75], [-0.42, 0.86], [-0.2, 0.52], [0.12, 0.5], [0.24, 0.85], [0.34, 0.95], [0.46, 0.84], [0.6, 0.76], [0.44, 0.7], [0.36, 0.3], [0.08, 0.08], [-0.24, 0.12]], -0.03, null, 0.06); hahn.translate(x, ys + 1.45, z); S2.dazu(hahn, [1, 1, 1]);
  const m = new THREE.Mesh(S2.form(), gold); m.userData.eigenesMaterial = true; m.userData.noAO = true; dazu(m);
}
function uhrBild() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#1b2430'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = g.fillStyle = '#e2b54a';
  g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 119, 0, 6.3); g.stroke();
  for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); if (i % 5) g.fillRect(-1.5, -110, 3, 8); else g.fillRect(-5, -110, 10, 28); g.restore(); }
  for (const [w, l, b] of [[305, 62, 12], [60, 96, 8]]) { g.save(); g.rotate(w * Math.PI / 180); g.fillRect(-b / 2, -l, b, l + 14); g.restore(); }
  return c;
}

/** Gekreuzte Pferdeköpfe an beiden Firstenden, wie an niedersächsischen Hallenhäusern. */
export function giebelpferde(first, { dazu }) {
  const S = new Sammler(), [a, b] = first, r = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...r), w = Math.atan2(r[0], r[1]);
  const kopf = [[-0.09, -0.5], [0.09, -0.5], [0.09, 0.62], [0.36, 0.7], [0.4, 0.86], [0.12, 1.02], [0.02, 1.16], [-0.09, 1]];
  for (const [p, s] of [[a, -1], [b, 1]]) for (const q of [-1, 1]) { const g = platte(kopf.map(([u, v]) => [u * q, v]), -0.03, null, 0.06); g.rotateZ(-q * 0.62); g.rotateY(w); g.translate(p[0] + r[0] / l * s * 0.12, p[1] + 0.1, p[2] + r[1] / l * s * 0.12); S.dazu(g, [0.3, 0.24, 0.18]); }
  const m = new THREE.Mesh(S.form(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); m.userData.eigenesMaterial = true; m.userData.noAO = true; dazu(m);
}
