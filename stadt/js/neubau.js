// Häuser, deren Form im amtlichen Modell zu grob ist, aus Bauteilen neu aufbauen (data/landmarks.json, Feld 'neubau').
// 'zug'   = Flügel mit Dach entlang einer Linie (auch um die Ecke), 'block' = Baukörper mit Flachdach über einem Vieleck.
// Linien laufen von außen gesehen von links nach rechts. Seiten: v vorn, h hinten, l und r die Enden; beim Block 0, 1, 2 …
// 'netz'  = freie Flächen [[x, z, Höhe], …] für Dächer, die weder Flügel noch Flachdach sind; die unterste Kante zuerst.
import * as THREE from 'three';

const M = { klinker: 0, putz: 1, pfannen: 2, glatt: 3, holz: 4, feldstein: 5, fachwerk: 6, reet: 7, trapez: 9, falz: 10, solar: 11, paneel: 12, lamelle: 13, bretter: 14 };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), rgb255 = (h) => rgb(h).map((x) => x * 255);
export const farbe = (h, m) => [...rgb(h), M[m] / 255];

export class Netz {
  constructor() { this.P = []; this.U = []; this.C = []; this.I = []; }
  /** Ebenes, konvexes Vieleck. */
  flaeche(pts, uv, c) { const q = this.P.length / 3; pts.forEach((p, i) => { this.P.push(...p); this.U.push(uv[i][0] * 100, uv[i][1] * 100); this.C.push(...c); }); for (let i = 1; i < pts.length - 1; i++) this.I.push(q, q + i, q + i + 1); }
  form() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv0', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 4)); g.setIndex(this.I); g.computeVertexNormals(); return g;
  }
}
/** Teil eines Wandumrisses über (s = 1) oder unter (s = -1) der Höhe h. */
const ueberHoehe = (L, h, s) => { const R = []; L.forEach((p, i) => { const q = L[(i + 1) % L.length], a = (p[1] - h) * s >= 0, b = (q[1] - h) * s >= 0; if (a) R.push(p); if (a !== b) { const t = (h - p[1]) / (q[1] - p[1]); R.push([p[0] + (q[0] - p[0]) * t, h]); } }); return R; };
/** Linie um 'o' Meter nach innen versetzen (Gehrung an den Ecken). */
function versetzt(L, o, zu) {
  const n = L.length, N = []; for (let i = 0; i < (zu ? n : n - 1); i++) { const [a, b] = [L[i], L[(i + 1) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); N.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); }
  return L.map((p, i) => { const a = N[zu ? (i + n - 1) % n : Math.max(0, i - 1)], b = N[zu ? i : Math.min(n - 2, i)], k = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] - (a[0] + b[0]) / k * o, p[1] - (a[1] + b[1]) / k * o]; });
}

/** Liegt der Punkt im Vieleck oder höchstens 'rand' Meter daneben? */
export function imVieleck(L, x, z, rand = 0) {
  let d = 1e9, innen = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const [ax, az] = L[i], [bx, bz] = L[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) innen = !innen;
    if (rand) { const l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az))); }
  }
  return innen || d < rand;
}
/** Grundrisse aller Bauteile als Vielecke. */
export const grundrisse = (teile) => teile.filter((t) => !t.netz).map((t) => t.block || [...t.zug, ...versetzt(t.zug, t.tiefe).reverse()]);

/** 'raus': Fahrbahn, Gehwege, Striche und Laternen aus den Kartendaten im Vieleck entfernen, weil die Kreuzung eigens nachgezeichnet ist. */
function schneide(V, o) {
  const X = o.t.x, Z = o.t.z, K = V.map(([x, z]) => [(x - X) * 50, (z - Z) * 50]), s = (k, f) => f(...K.map((p) => p[k])), [x0, x1, z0, z1] = [s(0, Math.min), s(0, Math.max), s(1, Math.min), s(1, Math.max)]; if (x1 < -25000 || x0 > 25000 || z1 < -25000 || z0 > 25000) return;
  const rand = (x, z) => { let d = 1e9; for (let i = 0, j = K.length - 1; i < K.length; j = i++) { const [ax, az] = K[i], [bx, bz] = K[j], l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az))); } return d; };
  if (o.laternen) { const { P } = o.laternen; for (let i = 0; i < P.length; i += 4) if (imVieleck(K, P[i], P[i + 2])) P[i + 1] = -32000; }
  if (!o.weg) return; const g = o.weg.geometry, A = g.attributes.position.data.array, J = g.index.array, neu = [], I = [], n = A.length / 4, C = (k) => (k < n ? [A[k * 4], A[k * 4 + 1], A[k * 4 + 2], A[k * 4 + 3]] : neu[k - n]);
  const teile = (a, b, c) => { // Dreiecke am Rand halbieren, bis sie kleiner als einen halben Meter sind
    const p = [a, b, c].map(C), mx = (p[0][0] + p[1][0] + p[2][0]) / 3, mz = (p[0][2] + p[1][2] + p[2][2]) / 3, r = Math.max(...p.map((q) => Math.hypot(q[0] - mx, q[2] - mz)));
    if (mx + r < x0 || mx - r > x1 || mz + r < z0 || mz - r > z1) { I.push(a, b, c); return; } if (r < 16 || rand(mx, mz) > r) { if (!imVieleck(K, mx, mz)) I.push(a, b, c); return; }
    const l = [0, 1, 2].map((i) => Math.hypot(p[i][0] - p[(i + 1) % 3][0], p[i][2] - p[(i + 1) % 3][2])), k = l.indexOf(Math.max(...l)), q = [a, b, c], [u, v, w] = [q[k], q[(k + 1) % 3], q[(k + 2) % 3]], [pu, pv] = [C(u), C(v)], m = n + neu.length; neu.push([(pu[0] + pv[0]) / 2, (pu[1] + pv[1]) / 2, (pu[2] + pv[2]) / 2, pu[3]].map(Math.round)); teile(u, m, w); teile(m, v, w);
  };
  for (let i = 0; i < J.length; i += 3) if (J[i] !== J[i + 1]) teile(J[i], J[i + 1], J[i + 2]);
  const F = new A.constructor(A.length + neu.length * 4); F.set(A); neu.forEach((q, i) => F.set(q, A.length + i * 4)); const b = new THREE.InterleavedBuffer(F, 4);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('typ', new THREE.InterleavedBufferAttribute(b, 1, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
}

/** Pflasterflächen (data/landmarks.json, Feld 'plaetze'): Rasen zwischen Häusern und Gehweg durch Klinkerpflaster ersetzen. */
export function plaetze(liste, o, welt, stoff) {
  for (const { flaeche: V, art, ohneBaeume, ganz, ohneWege, fein: F = 1, aus } of liste) {
    // Bäume, die es laut Fotos dort nicht gibt, aus den Messdaten nehmen
    if (ohneBaeume) for (const c of o.zellen || []) for (const q of c.teile) {
      const bleibt = []; for (let i = 0; i < q.n; i++) if (!imVieleck(V, q.P[i * 4] * 0.02 + o.t.x, q.P[i * 4 + 2] * 0.02 + o.t.z)) bleibt.push(i);
      if (bleibt.length < q.n) { for (const k of ['P', 'D', 'C']) { const r = new q[k].constructor(bleibt.length * 4); bleibt.forEach((i, j) => r.set(q[k].subarray(i * 4, i * 4 + 4), j * 4)); q[k] = r; } q.n = bleibt.length; }
    }
    if (art === 'frei' && !ohneWege) continue;
    if (art === 'raus') { schneide(V, o); continue; }
    const typ = art === 'grau' ? 2 : art === 'sand' ? 3 : art === 'asphalt' ? 1 : art === 'beton' ? 12 : art === 'hof' ? 13 : art === 'rotkies' ? 14 : art === 'platten' ? 15 : { tartan: 16, kunstrasen: 17, rasen: 18, spielrasen: 19, tennis: 20, altrasen: 21 }[art] || 11;
    const X = V.map((p) => p[0]), Z = V.map((p) => p[1]), [x0, x1, z0, z1] = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)];
    const u0 = Math.max(x0, o.t.x - 500), u1 = Math.min(x1, o.t.x + 500), w0 = Math.max(z0, o.t.z - 500), w1 = Math.min(z1, o.t.z + 500); if (u0 >= u1 || w0 >= w1) continue;
    // 'fahrbahn': Asphalt in der Fläche wird graues Pflaster (Eintrag ans Ende der Liste, damit andere Flächen die Fahrbahn noch erkennen)
    if (art === 'fahrbahn') { if (o.weg) { const b = o.weg.geometry.attributes.position.data, A = b.array, J = o.weg.geometry.index.array; for (let i = 0; i < J.length; i += 3) { const t = [J[i] * 4, J[i + 1] * 4, J[i + 2] * 4]; if (t.every((k) => [1, 2, 6].includes(A[k + 3])) && imVieleck(V, t.reduce((n, k) => n + A[k], 0) / 150 + o.t.x, t.reduce((n, k) => n + A[k + 2], 0) / 150 + o.t.z)) for (const k of t) A[k + 3] = 2; } b.needsUpdate = true; } continue; }
    // Gehwege und Fußwege in der Fläche bekommen dasselbe Pflaster
    if (o.weg && ([1, 11, 13].includes(typ) || ganz)) { const b = o.weg.geometry.attributes.position.data, A = b.array; for (let i = 0; i < A.length; i += 4) if ((typ === 1 || typ === 13 || ganz ? [0, 2, 3, 4, 5] : [0, 3, 5]).includes(A[i + 3]) && imVieleck(V, A[i] * 0.02 + o.t.x, A[i + 2] * 0.02 + o.t.z)) A[i + 3] = typ; b.needsUpdate = true; }
    // 'ohneWege': Fußwege aus den Kartendaten entfallen, wo Pflaster, Stufen und Platten eigens gebaut sind
    if (o.weg && ohneWege) { const A = o.weg.geometry.attributes.position.data.array, x = o.weg.geometry.index, J = x.array; for (let i = 0; i < J.length; i += 3) { const q = [J[i] * 4, J[i + 1] * 4, J[i + 2] * 4]; if (![0, 3, 5, 11].includes(A[q[0] + 3])) continue; const m = q.reduce((n, k) => n + A[k], 0) / 150 + o.t.x, w = q.reduce((n, k) => n + A[k + 2], 0) / 150 + o.t.z; if (imVieleck(V, m, w)) J[i + 1] = J[i + 2] = J[i]; } x.needsUpdate = true; }
    if (art === 'frei') continue;
    // Fahrbahn aussparen: Zellen, die ganz auf Asphalt liegen, entfallen
    const strasse = new Map(); if (o.weg) { const A = o.weg.geometry.attributes.position.data.array, J = o.weg.geometry.index.array; for (let i = 0; i < J.length; i += 3) { const t = [J[i] * 4, J[i + 1] * 4, J[i + 2] * 4]; if (![1, 6].includes(A[t[0] + 3])) continue; const T = t.map((k) => [A[k] * 0.02 + o.t.x, A[k + 2] * 0.02 + o.t.z]), g = (k, f) => Math.floor(f(...T.map((p) => p[k])) / 8); if (g(0, Math.max) * 8 < u0 - 8 || g(0, Math.min) * 8 > u1 || g(1, Math.max) * 8 < w0 - 8 || g(1, Math.min) * 8 > w1) continue; for (let x = g(0, Math.min); x <= g(0, Math.max); x++) for (let z = g(1, Math.min); z <= g(1, Math.max); z++) { const n = x + ',' + z; if (!strasse.has(n)) strasse.set(n, []); strasse.get(n).push(T); } } }
    const aufStrasse = ([x, z]) => (strasse.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []).some((T) => imVieleck(T, x, z));
    // Fläche in 1-m-Zellen (oder 'fein') schneiden, damit sie dem Gelände folgt; 'aus' = Vieleck ohne Pflaster, etwa unter Stufen
    const P = [], I = [], kappe = (L, a, k, s) => { const R = []; L.forEach((p, i) => { const q = L[(i + 1) % L.length], pi = (p[a] - k) * s >= 0, qi = (q[a] - k) * s >= 0; if (pi) R.push(p); if (pi !== qi) { const t = (k - p[a]) / (q[a] - p[a]); R.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return R; };
    for (const d of THREE.ShapeUtils.triangulateShape(V.map((p) => new THREE.Vector2(...p)), [])) {
      const D = d.map((i) => V[i]), dx0 = Math.max(u0, Math.min(...D.map((p) => p[0]))), dx1 = Math.min(u1, Math.max(...D.map((p) => p[0])));
      for (let x = F > 1 ? Math.floor(dx0 / F) * F : Math.floor(dx0); x < dx1; x += F) {
        const S = kappe(kappe(D, 0, Math.max(x, u0), 1), 0, Math.min(x + F, u1), -1); if (S.length < 3) continue; const s0 = Math.max(w0, Math.min(...S.map((p) => p[1]))), s1 = Math.min(w1, Math.max(...S.map((p) => p[1])));
        for (let z = F > 1 ? Math.floor(s0 / F) * F : Math.floor(s0); z < s1; z += F) { const T = kappe(kappe(S, 1, Math.max(z, w0), 1), 1, Math.min(z + F, w1), -1); if (T.length < 3 || T.every(aufStrasse) || (aus && T.every(([a, b]) => imVieleck(aus, a, b)))) continue; const q = P.length / 3; for (const [a, b] of T) P.push(a - o.t.x, welt.hoehe(a, b) - o.gruppe.position.y + (F < 1 ? 0.04 : 0.025), b - o.t.z); for (let i = 1; i < T.length - 1; i++) I.push(q, q + i + 1, q + i); }
      }
    }
    if (!I.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('typ', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3).fill(typ), 1)); g.setIndex(I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, stoff); m.receiveShadow = true; m.renderOrder = 0; m.userData.noAO = true; o.gruppe.add(m);
  }
}

/** Alles, was an einer Wandlinie hängt: Vordach, Bänder, Pfeiler, Arkaden. L = Punkte [x,z], y0 = Bodenhöhe. */
function anbau(S, L, y0, a) {
  if (a.bereich) { const [p, q] = L, l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = (u) => [p[0] + (q[0] - p[0]) * u / l, p[1] + (q[1] - p[1]) * u / l]; L = [e(a.bereich[0]), e(Math.min(l, a.bereich[1]))]; }  // nur ein Stück der Wand, Meter von links
  const c = farbe(a.farbe || '#e9e7e2', a.material || 'glatt'), teile = L.slice(0, -1).map((p, i) => [p, L[i + 1], i]).filter(([, , i]) => !a.teil || a.teil.includes(i));
  const leiste = (prof, cc) => { // Querschnitt [Abstand nach außen, Höhe] entlang der Linie ziehen
    const K = prof.map(([o, y]) => versetzt(L, -o).map((p) => [p[0], y0 + y, p[1]]));
    for (const [, , i] of teile) for (let k = 0; k < prof.length; k++) { const m = (k + 1) % prof.length, l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]), t = Math.hypot(prof[m][0] - prof[k][0], prof[m][1] - prof[k][1]); S.flaeche([K[k][i], K[k][i + 1], K[m][i + 1], K[m][i]], [[0, 0], [l, 0], [l, -t], [0, -t]], cc); }
    for (const [i, r] of [[teile[0][2], 0], [teile[teile.length - 1][2] + 1, 1]]) S.flaeche((r ? K : K.slice().reverse()).map((q) => q[i]), prof.map(([o, y]) => [o, y]), cc);
  };
  const quader = (p, q, u, b, von, bis, vor, cc) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-d[1], d[0]], e = (s, t, y) => [p[0] + d[0] * (u + s * b / 2) + n[0] * t, y0 + y, p[1] + d[1] * (u + s * b / 2) + n[1] * t], r = [[0, von], [b, von], [b, bis], [0, bis]], s = [[0, von], [vor[1] - vor[0], von], [vor[1] - vor[0], bis], [0, bis]];
    S.flaeche([e(-1, vor[1], von), e(1, vor[1], von), e(1, vor[1], bis), e(-1, vor[1], bis)], r, cc); S.flaeche([e(1, vor[1], von), e(1, vor[0], von), e(1, vor[0], bis), e(1, vor[1], bis)], s, cc); S.flaeche([e(-1, vor[0], von), e(-1, vor[1], von), e(-1, vor[1], bis), e(-1, vor[0], bis)], s, cc); };
  if (a.art === 'vordach') { const t = a.tiefe || 1.5, f = a.fall || 0, d = a.dicke || 0.12; leiste([[0, a.y - d], [t, a.y - f - d], [t, a.y - f], [0, a.y]], c); }
  if (a.art === 'band') leiste([[0, a.von], [a.vor || 0.12, a.von], [a.vor || 0.12, a.bis], [0, a.bis]], c);
  if (a.art === 'balkon') { // Platte mit Brüstung, durchgehend oder mit 'bereich' einzeln
    const t = a.tiefe || 1.4, h = a.bruestung || 0.95, cb = farbe(a.bruestungFarbe || a.farbe || '#8b8f92', a.bruestungMaterial || 'glatt'); leiste([[0, a.y - 0.22], [t, a.y - 0.22], [t, a.y], [0, a.y]], c); leiste([[t - 0.07, a.y + 0.1], [t, a.y + 0.1], [t, a.y + h - 0.12], [t - 0.07, a.y + h - 0.12]], cb); leiste([[t - 0.07, a.y + h - 0.04], [t, a.y + h - 0.04], [t, a.y + h], [t - 0.07, a.y + h]], c);
    const [p, q] = [L[0], L[1]], [r, s] = [L[L.length - 2], L[L.length - 1]]; quader(p, q, 0.04, 0.07, a.y + 0.1, a.y + h - 0.12, [0, t], cb); quader(r, s, Math.hypot(s[0] - r[0], s[1] - r[1]) - 0.04, 0.07, a.y + 0.1, a.y + h - 0.12, [0, t], cb);
  }
  if (a.art === 'gelaender') { leiste([[-0.1, a.y + 0.95], [-0.04, a.y + 0.95], [-0.04, a.y + 1], [-0.1, a.y + 1]], c); leiste([[-0.1, a.y + 0.5], [-0.06, a.y + 0.5], [-0.06, a.y + 0.54], [-0.1, a.y + 0.54]], c); }
  if (a.art === 'pfeiler' || a.art === 'gelaender') for (const [p, q] of teile) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / (a.abstand || 1.2))); for (let i = a.innen ? 1 : 0; i <= n - (a.innen ? 1 : 0); i++) { const b = a.b || 0.05, u = Math.max(b / 2, Math.min(l - b / 2, l * i / n)); quader(p, q, u, b, a.von ?? a.y, a.bis ?? a.y + 0.95, a.art === 'pfeiler' ? [a.weg || 0, (a.weg || 0) + (a.vor || 0.1)] : [-0.1, -0.05], c); } }
  if (a.art === 'arkade') for (const [p, q] of teile) { // Bogenreihe vor der Wand
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / (a.abstand || 4))), w = l / n, pf = a.pfeiler || 0.6, d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], nn = [-d[1], d[0]], vor = a.vor || 0.45, stich = a.stich || 0.6, kaempfer = a.hoehe - stich - (a.sturz || 0.35);
    const e = (u, y, t) => [p[0] + d[0] * u + nn[0] * t, y0 + y, p[1] + d[1] * u + nn[1] * t], N = 10;
    for (let i = 0; i < n; i++) {
      for (const u of [i * w + pf / 4, (i + 1) * w - pf / 4]) quader(p, q, u, pf / 2, -1.5, kaempfer, [0, vor], c);
      for (let k = 0; k < N; k++) { const f = (j) => { const s = -1 + 2 * j / N; return [i * w + pf / 2 + (w - pf) * j / N, kaempfer + stich * Math.sqrt(Math.max(0, 1 - s * s * 0.94))]; }, A = f(k), B = f(k + 1);
        S.flaeche([e(A[0], A[1], vor), e(B[0], B[1], vor), e(B[0], a.hoehe, vor), e(A[0], a.hoehe, vor)], [A, B, [B[0], a.hoehe], [A[0], a.hoehe]], c); S.flaeche([e(A[0], A[1], 0), e(B[0], B[1], 0), e(B[0], B[1], vor), e(A[0], A[1], vor)], [[0, 0], [0.4, 0], [0.4, vor], [0, vor]], c); }
      for (const u of [i * w + pf / 4, (i + 1) * w - pf / 4]) quader(p, q, u, pf / 2, kaempfer, a.hoehe, [0, vor], c);
    }
    S.flaeche([e(0, a.hoehe, vor), e(l, a.hoehe, vor), e(l, a.hoehe, 0), e(0, a.hoehe, 0)], [[0, 0], [l, 0], [l, vor], [0, vor]], c);
  }
}

/** Anbauten an vorhandene Wände des amtlichen Modells: { art, richtung, … }. */
export function anbauten(liste, waende, y0, { dazu, stoffe, X, Z }) {
  const S = new Netz();
  for (const a of liste) if (a.linie) anbau(S, a.linie.map(([x, z]) => [x - X, z - Z]), y0, a);  // feste Linie statt Wandrichtung
  for (const a of liste) if (!a.linie) for (const f of waende) {
    if (a.teil !== undefined && !Array.isArray(a.teil) && f.teil !== a.teil) continue;
    const r = Math.atan2(f.nx, -f.nz) * 180 / Math.PI; if (a.richtung !== undefined && Math.abs(((r - a.richtung + 540) % 360 + 360) % 360 - 180) > 12) continue; if (f.unten > 1.5 || f.u1 - f.u0 < (a.ab || 3)) continue;
    const p = (u) => [f.x0 + f.dx * u, f.z0 + f.dz * u]; anbau(S, [p(f.u0), p(f.u1)], y0, a);
  }
  if (S.P.length) dazu(new THREE.Mesh(S.form(), stoffe.haus));
}

/** Verkleidung auf amtlichen Wänden: Stück zwischen den Höhen 'ab' und 'bis' in eigenem Material, z. B. Holz im Giebel. */
export function wandstuecke(liste, uv, { dazu, stoffe }) {
  const S = new Netz(), kappe = (L, k, a, s) => { const R = []; L.forEach((p, i) => { const q = L[(i + 1) % L.length], pi = (p[a] - k) * s >= 0, qi = (q[a] - k) * s >= 0; if (pi) R.push(p); if (pi !== qi) { const t = (k - p[a]) / (q[a] - p[a]); R.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return R; };
  for (const [f, w] of liste) for (const d of f.dreiecke) {
    let L = d.map((v) => uv(f, v)); L = kappe(L, w.ab ?? -9, 1, 1); L = kappe(L, w.bis ?? 99, 1, -1); if (w.bereich) { L = kappe(L, f.u0 + w.bereich[0], 0, 1); L = kappe(L, f.u0 + w.bereich[1], 0, -1); } if (L.length < 3) continue;
    const F = L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (F < 0) L.reverse(); const o = w.vor ?? 0.02;
    S.flaeche(L.map(([u, y]) => [f.x0 + f.dx * u + f.nx * o, f.grund + y, f.z0 + f.dz * u + f.nz * o]), L, farbe(w.farbe, w.material || 'holz'));
  }
  if (S.P.length) dazu(new THREE.Mesh(S.form(), stoffe.haus));
}

/** Baut alle Teile und gibt die Wände zurück (für Schilder). X, Z = Kachelmitte, y0 = Bodenhöhe. */
export function neubau(e, y0, { X, Z, dazu, neu, an, o, stoffe, welt }) {
  // Teile ohne eigene Farbe nehmen die des Hauses, so wirkt auch der Bearbeitungsmodus
  let yb = y0;                                                      // Boden des Teils: 'grund', das Gelände an den Punkten 'boden' oder der des Hauses
  const teile = e.neubau.map((t) => ({ ...t, wand: { material: 'putz', farbe: '#e5e2da', ...e.wand, ...t.wand }, dach: { ...t.dach, farbe: t.dach?.farbe || e.dach?.farbe } }));
  const S = new Netz(), alle = [], fen = [], schl = [], lad = [];
  const wand = (seite, a, b, umriss, teil) => { // umriss = [[u, y], …] gegen den Uhrzeigersinn, unten beginnend
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, w = { ...teil.wand, ...(teil.seiten || {})[seite] }, von = teil.von || 0;
    const e = ([u, y]) => [a[0] + dx * u, yb + y, a[1] + dz * u], unten = von ? von : -2, oben = Math.max(...umriss.map((p) => p[1]));
    const U = umriss.map(([u, y]) => [u, y <= von + 1e-6 ? unten : y]), so = teil.sockel;
    if (so && !von) { S.flaeche([[0, unten], [l, unten], [l, so.bis], [0, so.bis]].map(e), [[0, unten], [l, unten], [l, so.bis], [0, so.bis]], farbe(so.farbe, so.material)); const V = U.map(([u, y]) => [u, y === unten ? so.bis : y]); S.flaeche(V.map(e), V, farbe(w.farbe, w.material)); } else if (w.ab) { for (const [s, c] of [[-1, teil.wand], [1, w]]) { const V = ueberHoehe(U, w.ab, s); if (V.length > 2) S.flaeche(V.map(e), V, farbe(c.farbe, c.material)); } } else S.flaeche(U.map(e), U, farbe(w.farbe, w.material));
    const drin = (x, y) => umriss.every((p, i) => { const q = umriss[(i + 1) % umriss.length]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= -1e-3; });
    const f = { x0: a[0], z0: a[1], dx, dz, nx: -dz, nz: dx, u0: 0, u1: l, unten: von, oben, grund: yb, drin, seite, teil: teile.indexOf(teil), wand: true }; alle.push(f);
    for (const [liste, ziel, vor] of [[teil.fenster, fen, 'Fenster'], [teil.laden, lad, 'Läden']]) for (const x of liste || []) {
      if (x.seite !== undefined && ![].concat(x.seite).some((s) => String(s) === String(seite))) continue;
      const rand = x.rand ?? 0.5, br = l - 2 * rand, n = x.u ? x.u.length : x.anzahl || Math.floor((br + 0.05) / x.abstand) || (br > x.b ? 1 : 0), g = x.voll ? br / n - 0.12 : x.b;
      for (const y of [].concat(x.y ?? 0.12)) for (let i = 0; i < n; i++) { const u = x.u ? x.u[i] : rand + br * (i + 0.5) / n; if (!x.voll && ![-1, 1].every((s) => [0, 1].every((t) => drin(u + s * (g / 2 + 0.1), y + t * x.h)))) continue; (x.schlicht ? schl : ziel).push(an(f, u, y, Math.min(g, 6.3), x.h, rgb255(x.farbe || '#f1f0ec'))); }
    }
    return f;
  };
  const hoehe = (y) => yb + y;
  for (const t of teile) {
    yb = t.grund ?? (t.boden ? t.boden.reduce((s, p) => s + welt.hoehe(...p), 0) / t.boden.length - o.gruppe.position.y : y0);
    const dm = t.dach?.material || (t.first ? 'pfannen' : 'glatt'), dc = farbe(t.dach?.farbe || '#6a6a68', dm), rc = farbe(t.dach?.rand || '#e8e6e0', 'glatt'), rh = t.dach?.randHoehe || 0.22, von = t.von || 0;
    let linien = {};
    if (t.netz) { // Muster läuft waagerecht entlang der ersten Kante und die Schräge hinauf
      for (const { p, farbe: f, material, dreh } of t.netz) {
        const Q = p.map(([x, z, h]) => new THREE.Vector3(x - X, hoehe(h), z - Z)), n = new THREE.Vector3(); Q.forEach((q, i) => { const r = Q[(i + 1) % Q.length]; n.x += (q.y - r.y) * (q.z + r.z); n.y += (q.z - r.z) * (q.x + r.x); n.z += (q.x - r.x) * (q.y + r.y); }); n.normalize();
        const e = Math.abs(n.y) > 0.999 ? Q[1].clone().sub(Q[0]).normalize() : new THREE.Vector3(n.z, 0, -n.x).normalize(), v = n.clone().cross(e), uv = Q.map((q) => { const d = q.clone().sub(Q[0]), w = [d.dot(e), d.dot(v)]; return dreh ? w.reverse() : w; });
        S.flaeche(Q.map((q) => q.toArray()), uv, farbe(f, material || 'glatt'));
      }
      continue;
    }
    if (t.block) {
      let L = t.block.map(([x, z]) => [x - X, z - Z]); const F = L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (F > 0) L = L.reverse();
      L.forEach((p, i) => { const q = L[(i + 1) % L.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); wand(i, p, q, [[0, von], [l, von], [l, t.hoehe], [0, t.hoehe]], t); linien[i] = [p, q]; });
      const K = L.map((p) => new THREE.Vector2(...p)), k = S.P.length / 3; for (const p of L) { S.P.push(p[0], hoehe(t.hoehe), p[1]); S.U.push(p[0] * 100, p[1] * 100); S.C.push(...dc); } for (const d of THREE.ShapeUtils.triangulateShape(K, [])) S.I.push(...d.map((x) => x + k));
      linien.rundum = [...L, L[0]]; if (t.dach?.rand) { const A = versetzt(L, -0.1, true), B = versetzt(L, 0.25, true); L.forEach((p, i) => { const j = (i + 1) % L.length, h0 = hoehe(t.hoehe - 0.3), h1 = hoehe(t.hoehe + 0.18), l = 1, uv = [[0, 0], [l, 0], [l, 1], [0, 1]]; S.flaeche([[A[i][0], h0, A[i][1]], [A[j][0], h0, A[j][1]], [A[j][0], h1, A[j][1]], [A[i][0], h1, A[i][1]]], uv, rc); S.flaeche([[A[i][0], h1, A[i][1]], [A[j][0], h1, A[j][1]], [B[j][0], h1, B[j][1]], [B[i][0], h1, B[i][1]]], uv, rc); S.flaeche([[B[i][0], h1, B[i][1]], [B[j][0], h1, B[j][1]], [B[j][0], h0, B[j][1]], [B[i][0], h0, B[i][1]]], uv, rc); }); }
    } else {
      const L = t.zug.map(([x, z]) => [x - X, z - Z]), n = L.length, tief = t.tiefe, th = t.traufeHinten ?? t.traufe, fb = t.firstBei ?? tief / 2, B = versetzt(L, tief), ue = t.ueberstand ?? 0.45, ug = t.ueberstandGiebel ?? ue;
      const f1 = (t.first - t.traufe) / fb, f2 = (t.first - th) / (tief - fb), seg = L.slice(0, -1).map((p, i) => Math.hypot(L[i + 1][0] - p[0], L[i + 1][1] - p[1]));
      for (let i = 0; i < n - 1; i++) { wand('v', L[i], L[i + 1], [[0, von], [seg[i], von], [seg[i], t.traufe], [0, t.traufe]], t); const l = Math.hypot(B[i + 1][0] - B[i][0], B[i + 1][1] - B[i][1]); wand('h', B[i + 1], B[i], [[0, von], [l, von], [l, th], [0, th]], t); }
      const w = t.walm || [0, 0], hk = t.walmAb ?? Math.min(t.traufe, th), oV = (h) => (h - t.traufe) / f1, oH = (h) => tief - (h - th) / f2;
      const giebel = (walm) => (walm ? [[oH(hk), hk], [oV(hk), hk]] : [[fb, t.first]]);
      wand('l', B[0], L[0], [[0, von], [tief, von], [tief, t.traufe], ...giebel(w[0]).map(([x, y]) => [tief - x, y]).reverse(), [0, th]].filter((p, i, A) => !i || p[0] !== A[i - 1][0] || p[1] !== A[i - 1][1]), t);
      wand('r', L[n - 1], B[n - 1], [[0, von], [tief, von], [tief, th], ...giebel(w[1]), [0, t.traufe]].filter((p, i, A) => !i || p[0] !== A[i - 1][0] || p[1] !== A[i - 1][1]), t);
      // Dachflächen: vorn und hinten, an den Enden mit Überstand oder Walm
      const d0 = [(L[1][0] - L[0][0]) / seg[0], (L[1][1] - L[0][1]) / seg[0]], d1 = [(L[n - 1][0] - L[n - 2][0]) / seg[n - 2], (L[n - 1][1] - L[n - 2][1]) / seg[n - 2]];
      const punkt = (o, y, i, schub = 0) => { const p = versetzt(L, o)[i], d = i ? d1 : d0; return [p[0] + d[0] * schub, hoehe(y), p[1] + d[1] * schub]; };
      for (const vorn of [true, false]) for (let i = 0; i < n - 1; i++) {
        const aus = vorn ? [-ue, t.traufe - ue * f1] : [tief + ue, th - ue * f2], P = [], links = i === 0, rechts = i === n - 2, wl = links && w[0], wr = rechts && w[1], ok = vorn ? oV(hk) : oH(hk);
        P.push(punkt(...aus, i, links ? -ug : 0), punkt(...aus, i + 1, rechts ? ug : 0));
        if (wr) P.push(punkt(ok, hk, i + 1, ug)); P.push(punkt(fb, t.first, i + 1, rechts ? (wr ? -w[1] : ug) : 0), punkt(fb, t.first, i, links ? (wl ? w[0] : -ug) : 0)); if (wl) P.push(punkt(ok, hk, i, -ug));
        const e = [P[1][0] - P[0][0], P[1][2] - P[0][2]], l = Math.hypot(...e), uv = P.map((p) => { const s = ((p[0] - P[0][0]) * e[0] + (p[2] - P[0][2]) * e[1]) / l; return [s, -Math.hypot(p[0] - P[0][0] - e[0] / l * s, p[1] - P[0][1], p[2] - P[0][2] - e[1] / l * s)]; });
        S.flaeche(vorn ? P : P.slice().reverse(), vorn ? uv : uv.slice().reverse(), dc);
        const q = [P[0], P[1]].map((p) => [p[0], p[1] - 0.2, p[2]]); S.flaeche([q[0], q[1], P[1], P[0]], [[0, 0], [l, 0], [l, 0.2], [0, 0.2]], rc);  // Traufbrett
      }
      for (const [i, wa, s] of [[0, w[0], -1], [n - 1, w[1], 1]]) if (wa) { const P = [punkt(oV(hk) - (hk <= t.traufe ? ue : 0), hk - (hk <= t.traufe ? ue * f1 : 0), i, s * ug), punkt(oH(hk) + (hk <= t.traufe ? ue : 0), hk - (hk <= t.traufe ? ue * f1 : 0), i, s * ug), punkt(fb, t.first, i, -s * wa)], l = Math.hypot(P[1][0] - P[0][0], P[1][2] - P[0][2]); S.flaeche(P, [[0, 0], [l, 0], [l / 2, -Math.hypot(wa, t.first - hk)]], dc); }
      else for (const [o1, y1, o2, y2] of [[-ue, t.traufe - ue * f1, fb, t.first], [tief + ue, th - ue * f2, fb, t.first]]) { const a = punkt(o1, y1, i, s * ug), b = punkt(o2, y2, i, s * ug), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); S.flaeche([[a[0], a[1] - rh, a[2]], [b[0], b[1] - rh, b[2]], b, a], [[0, 0], [l, 0], [l, 0.2], [0, 0.2]], rc); } // Ortgang
      linien = { v: L, h: B.slice().reverse(), l: [B[0], L[0]], r: [L[n - 1], B[n - 1]] };
    }
    for (const a of t.anbau || []) for (const s of [].concat(a.seite ?? (t.block ? 'rundum' : 'v'))) if (linien[s]) anbau(S, linien[s], yb, a);
  }
  // Normalen: Material ist beidseitig, deshalb genügt die Reihenfolge der Ecken
  dazu(new THREE.Mesh(S.form(), stoffe.haus));
  neu(o.nah, welt.fenster, fen, stoffe.rahmen); neu(o.glas, welt.scheibe, fen, stoffe.glas);
  neu(o.nah, welt.fensterSchlicht, schl, stoffe.rahmen); neu(o.glas, welt.scheibe, schl, stoffe.glas);
  neu(o.nah, welt.front, lad, stoffe.rahmen, true); neu(o.glas, welt.scheibe, lad, stoffe.glas);
  return alle;
}
