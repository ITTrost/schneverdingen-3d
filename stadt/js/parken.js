// Parkplätze (data/stadt/parken.json): Stellplatzlinien und geparkte Autos in den Reihen, die das Luftbild zeigt.
import * as THREE from 'three';

const BREIT = 2.5, TIEF = 4.8, BELEGT = 0.68;
const LACK = ['#1d1f23', '#2b2f36', '#8d9299', '#b9bcbf', '#e6e6e2', '#e6e6e2', '#5c6168', '#23395c', '#7d1f22', '#8d9299', '#3b4a42', '#15171a'];
const zufall = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

let form = null, linie = null, lack = null;

/** Ein einfacher Kompaktwagen, 4,2 m lang, Blick nach +z; Lack weiß (Farbe je Auto), Glas und Räder dunkel. */
function auto() {
  if (form) return form;
  const P = [], C = [];
  const eck = (a, b, c, f) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(f, f, f); };
  const vier = (a, b, c, d, f) => { eck(a, b, c, f); eck(a, c, d, f); };
  // Profil [z, y] rundum gegen den Uhrzeigersinn von rechts gesehen, halbe Breite unten/oben, Helligkeit je Kante
  const koerper = (prof, breite, seite, kante) => {
    const v = (i, s) => [s * breite(prof[i][1]), prof[i][1], prof[i][0]], n = prof.length;
    for (let i = 1; i < n - 1; i++) { eck(v(0, 1), v(i + 1, 1), v(i, 1), seite); eck(v(0, -1), v(i, -1), v(i + 1, -1), seite); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; vier(v(i, -1), v(i, 1), v(j, 1), v(j, -1), kante(i)); }
  };
  koerper([[-2.05, 0.28], [2.02, 0.28], [2.1, 0.62], [1.95, 0.8], [0.95, 0.96], [-1.75, 1.0], [-2.08, 0.9]], (y) => (y < 0.5 ? 0.82 : 0.88), 1, () => 1);
  koerper([[1.0, 0.94], [0.22, 1.42], [-1.15, 1.47], [-1.9, 0.98]], (y) => (y < 1.2 ? 0.8 : 0.62), 0.05, (i) => (i === 1 ? 1 : 0.05));
  for (const [z, s] of [[1.32, 1], [1.32, -1], [-1.3, 1], [-1.3, -1]]) for (let i = 0; i < 8; i++) {
    const p = (k) => { const w = k * Math.PI / 4; return [0.31 + Math.sin(w) * 0.31, z + Math.cos(w) * 0.31]; }, [y0, z0] = p(i), [y1, z1] = p(i + 1), x = s * 0.9;
    if (s > 0) eck([x, 0.31, z], [x, y1, z1], [x, y0, z0], 0.02); else eck([x, 0.31, z], [x, y0, z0], [x, y1, z1], 0.02);
  }
  form = new THREE.BufferGeometry(); form.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); form.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); form.computeVertexNormals();
  return form;
}

/** Geparktes Auto i auf das Gelände stellen; w = Blickrichtung (0 = nach Süden). */
export function stelle(o, i, { x, z, w }, welt) {
  const V = (...a) => new THREE.Vector3(...a), h = (a, b) => welt.hoehe(a, b), vx = Math.sin(w), vz = Math.cos(w);
  const vor = V(vx, (h(x + vx, z + vz) - h(x - vx, z - vz)) / 2, vz).normalize(), seit = V(vz, (h(x + vz, z - vx) - h(x - vz, z + vx)) / 2, -vx).normalize(), hoch = V().crossVectors(vor, seit).normalize();
  o.autos.netz.setMatrixAt(i, new THREE.Matrix4().makeBasis(seit.crossVectors(hoch, vor), hoch, vor).setPosition(x - o.t.x, h(x, z) - o.gruppe.position.y + 0.03, z - o.t.z));
}

export function parken(liste, o, welt) {
  const W = [], L = [], hoehe = (x, z) => welt.hoehe(x, z) - o.gruppe.position.y;
  const imFeld = (x, z) => Math.abs(x - o.t.x) <= 500 && Math.abs(z - o.t.z) <= 500;
  const staemme = []; for (const c of o.zellen || []) for (const q of c.teile) for (let i = 0; i < q.n; i++) staemme.push([q.P[i * 4] * 0.02 + o.t.x, q.P[i * 4 + 2] * 0.02 + o.t.z]);
  for (const { reihen, ohneLinien } of liste) for (const [x0, z0, x1, z1] of reihen) {
    if (!imFeld(x0, z0) && !imFeld(x1, z1)) continue;
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / BREIT)), dx = (x1 - x0) / l, dz = (z1 - z0) / l, b = l / n;
    for (let i = 0; i <= n; i++) {
      const x = x0 + dx * i * b, z = z0 + dz * i * b; if (!imFeld(x, z)) continue;
      // Linie quer zur Reihe, in vier Stücken dem Gelände nach
      if (!ohneLinien) for (let k = 0; k < 4; k++) { const q = [-0.5 + k / 4, -0.25 + k / 4].map((t) => [[-0.05, t], [0.05, t]].map(([s, u]) => { const a = x + dx * s - dz * u * TIEF, c = z + dz * s + dx * u * TIEF; return [a - o.t.x, hoehe(a, c) + 0.045, c - o.t.z]; })); L.push(...q[0][0], ...q[1][1], ...q[0][1], ...q[0][0], ...q[1][0], ...q[1][1]); }
      if (i === n) continue;
      const mx = x + dx * b / 2, mz = z + dz * b / 2, w = zufall(mx, mz); if (w > BELEGT || staemme.some(([a, c]) => Math.hypot(a - mx, c - mz) < 1.9)) continue;
      const v = (zufall(mz, mx) - 0.5), r = zufall(mx + 7, mz) < 0.5 ? 1 : -1; W.push([mx - dz * v * 0.5, mz + dx * v * 0.5, -dz * r, dx * r, w / BELEGT]);
    }
  }
  if (L.length) {
    linie ||= new THREE.MeshStandardMaterial({ color: '#c9c9c4', roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.Mesh(g, linie); m.receiveShadow = true; m.userData.noAO = true; o.nah.add(m);
  }
  if (!W.length) return;
  lack ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.15 });
  const m = new THREE.InstancedMesh(auto(), lack, W.length), farbe = new THREE.Color(), lage = W.map(([x, z, vx, vz]) => ({ x, z, w: Math.atan2(vx, vz) }));
  o.autos = { netz: m, liste: lage };
  W.forEach(([, , , , w], i) => { stelle(o, i, lage[i], welt); m.setColorAt(i, farbe.set(LACK[Math.floor(w * LACK.length) % LACK.length])); });
  m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; o.nah.add(m);
}
