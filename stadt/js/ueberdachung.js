// Überdachungen (Carports, Terrassen- und Balkondächer): im Katastermodell volle Klötze, hier ein Dach auf Pfosten.
import * as THREE from 'three';
import { Netz, farbe } from './neubau.js';

const M = 0.02, KANTE = 13;                                      // Dachkante in Kacheleinheiten (2 cm)
const FARBEN = ['#e6e4de', '#e6e4de', '#6b5240', '#8a6a4c', '#4a4d50'];

/** ids = Menge der Überdachungen, marken = von Hand gestaltete Gebäude (bleiben unberührt). */
export function ueberdachungen(o, ids, marken, stoff) {
  const g = o.haus.geometry, a = g.attributes, P = a.position.array, N = a.normal.array, C = a.color.array, U = a.uv0.array, S = new Netz();
  for (let v = 0, n = P.length / 4; v < n;) {
    const bi = P[v * 4 + 3], v0 = v; while (v < n && P[v * 4 + 3] === bi) v++;
    const id = o.ids[bi]; if (!ids.has(id) || marken.has(id) && !marken.get(id).ueberdachung) continue;
    const wand = (i) => C[i * 4 + 3] !== 2 && C[i * 4 + 3] !== 3 && Math.abs(N[i * 4 + 1]) < 38, saeule = (i) => Math.round(P[i * 4] / 4) + ',' + Math.round(P[i * 4 + 2] / 4);
    const K = new Map(); let mx = 0, mz = 0;
    for (let i = v0; i < v; i++) if (wand(i)) { const k = saeule(i), s = K.get(k), y = P[i * 4 + 1]; if (s) { s.oben = Math.max(s.oben, y); s.unten = Math.min(s.unten, y); } else K.set(k, { x: P[i * 4], z: P[i * 4 + 2], oben: y, unten: y }); }
    const E = [...K.values()].filter((s) => s.oben - s.unten > 175); if (E.length < 3) continue;   // ab etwa 1,9 m über dem Boden
    for (const s of E) { mx += s.x / E.length; mz += s.z / E.length; }
    const X = E.map((s) => s.x), Z = E.map((s) => s.z), gross = (Math.max(...X) - Math.min(...X)) * (Math.max(...Z) - Math.min(...Z)) * M * M;
    // lange Seiten bekommen Zwischenpfosten
    const pf = [...E];
    for (let i = v0; i < v; i++) { if (!wand(i)) continue; let j = i + 1; while (j < v && wand(j) && N[j * 4] === N[i * 4] && N[j * 4 + 2] === N[i * 4 + 2]) j++;
      const R = [...new Set(Array.from({ length: j - i }, (_, q) => K.get(saeule(i + q))))].filter((s) => s.oben - s.unten > 175).sort((p, q) => (q.x - p.x) * N[i * 4 + 2] - (q.z - p.z) * N[i * 4]);
      for (let q = 1; q < R.length; q++) { const p = R[q - 1], r = R[q], l = Math.hypot(r.x - p.x, r.z - p.z) * M, m = Math.floor(l / (gross > 150 ? 9 : 4.6)); for (let t = 1; t <= m; t++) { const f = t / (m + 1); pf.push({ x: p.x + (r.x - p.x) * f, z: p.z + (r.z - p.z) * f, oben: p.oben + (r.oben - p.oben) * f, unten: p.unten + (r.unten - p.unten) * f }); } }
      i = j - 1; }
    // Wände bis auf die Dachkante kürzen
    for (let i = v0; i < v; i++) if (wand(i)) { const s = K.get(saeule(i)); if (P[i * 4 + 1] < s.oben - KANTE) { U[i * 2 + 1] += (s.oben - KANTE - P[i * 4 + 1]) * 2; P[i * 4 + 1] = s.oben - KANTE; } C.set([222, 220, 213, 1], i * 4); }
    const c = farbe(FARBEN[[...id].reduce((h, x) => (h * 31 + x.charCodeAt(0)) % 9973, 7) % FARBEN.length], 'glatt'), r = gross > 150 ? 0.16 : gross > 45 ? 0.09 : 0.06;
    for (const s of pf) {
      const l = Math.hypot(mx - s.x, mz - s.z) || 1, x = s.x * M + (mx - s.x) / l * 0.16, z = s.z * M + (mz - s.z) / l * 0.16, y0 = s.unten * M, y1 = (s.oben - 4) * M, h = y1 - y0;
      const Q = [[x - r, z - r], [x - r, z + r], [x + r, z + r], [x + r, z - r]];
      Q.forEach(([ax, az], i) => { const [bx, bz] = Q[(i + 1) % 4]; S.flaeche([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [[0, 0], [0.1, 0], [0.1, h], [0, h]], c); });
    }
  }
  if (!S.P.length) return;
  a.position.needsUpdate = a.uv0.needsUpdate = a.color.needsUpdate = true;
  const m = new THREE.Mesh(S.form(), stoff); m.castShadow = m.receiveShadow = true; o.nah.add(m);
}
