// Geländehöhe einer Kachel: 10-m-Gitter (o.hoehe) und darauf, nur entlang der Straßen, die 2,5-m-Abweichung der
// geglätteten Fahrbahn (o.fein, 2-mm-Schritte, tools/stadt_fahrbahn.py). Netz, Wege und Räder rechnen alle hiermit.
import * as THREE from 'three';
const M = 0.02, FEIN = 0.002;

/** Höhe über yref genau auf den gezeichneten Dreiecken; x, z in Metern ab Kachelmitte. */
export function hoeheIn(o, x, z) {
  const f = o.hoehe, u = Math.min(99.999, Math.max(0, (x + 500) / 10)), w = Math.min(99.999, Math.max(0, (z + 500) / 10)), i = u | 0, j = w | 0, a = u - i, b = w - j, q = j * 101 + i;
  const y = M * (a + b <= 1 ? f[q] + (f[q + 1] - f[q]) * a + (f[q + 101] - f[q]) * b : f[q + 102] + (f[q + 101] - f[q + 102]) * (1 - a) + (f[q + 1] - f[q + 102]) * (1 - b));
  if (!o.aktiv || !o.aktiv[j * 100 + i]) return y;
  const g = o.fein, U = u * 4, W = w * 4, k = U | 0, l = W | 0, c = U - k, d = W - l, p = l * 401 + k;
  return y + FEIN * (c + d <= 1 ? g[p] + (g[p + 1] - g[p]) * c + (g[p + 401] - g[p]) * d : g[p + 402] + (g[p + 401] - g[p + 402]) * (1 - c) + (g[p + 1] - g[p + 402]) * (1 - d));
}

/** Merkt sich, welche 10-m-Zellen fein aufgelöst sind. */
export function feineZellen(o) {
  if (!o.fein) return;
  const A = o.aktiv = new Uint8Array(1e4), g = o.fein;
  for (let j = 0; j < 401; j++) for (let i = 0; i < 401; i++) if (g[j * 401 + i]) for (const b of j % 4 ? [j >> 2] : [(j >> 2) - 1, j >> 2]) for (const a of i % 4 ? [i >> 2] : [(i >> 2) - 1, i >> 2]) if (a >= 0 && b >= 0 && a < 100 && b < 100) A[b * 100 + a] = 1;
}

/** Bodennetz der Kachel mit Schürze gegen Ritzen zum Nachbarn. Am Rand der feinen Zellen ist die Abweichung 0, deshalb klafft nichts. */
export function bodenNetz(o) {
  const n = 103, P = [], N = [], U = [], I = [], h = o.hoehe, g = o.fein, A = o.aktiv, klemm = (v, m) => Math.min(m, Math.max(0, v));
  const H = (a, b) => h[klemm(b, 100) * 101 + klemm(a, 100)] * M, nx = (a, b) => H(a - 1, b) - H(a + 1, b), nz = (a, b) => H(a, b - 1) - H(a, b + 1);
  const normale = (x, z) => { const l = Math.hypot(x, 20, z); N.push(x / l, 20 / l, z / l); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = klemm(i - 1, 100), b = klemm(j - 1, 100), rand = a !== i - 1 || b !== j - 1, q = j * n + i, d = g ? g[b * 4 * 401 + a * 4] * FEIN : 0;
    P.push(a * 10 - 500, H(a, b) + d - (rand ? 6 : 0), b * 10 - 500); U.push(a / 100, 1 - b / 100); normale(nx(i - 1, j - 1), nz(i - 1, j - 1));
    if (i < n - 1 && j < n - 1 && !(A && i && j && i < n - 2 && j < n - 2 && A[(j - 1) * 100 + i - 1])) I.push(q, q + n, q + 1, q + 1, q + n, q + n + 1);
  }
  if (A) {
    const nr = new Int32Array(401 * 401).fill(-1), D = (k, l) => g[klemm(l, 400) * 401 + klemm(k, 400)] * FEIN;
    const punkt = (k, l) => {
      const s = l * 401 + k; if (nr[s] >= 0) return nr[s];
      const x = k * 2.5 - 500, z = l * 2.5 - 500, i = Math.min(99, k >> 2), j = Math.min(99, l >> 2), a = k / 4 - i, b = l / 4 - j, m = (f) => (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b;
      P.push(x, hoeheIn(o, x, z), z); U.push(k / 400, 1 - l / 400); normale(m(nx) + (D(k - 2, l) - D(k + 2, l)) * 2, m(nz) + (D(k, l - 2) - D(k, l + 2)) * 2);
      return nr[s] = P.length / 3 - 1;
    };
    // Wo der Boden eben genug ist, reicht ein Fächer von 10 oder 5 m Breite statt der feinen Dreiecke. Punkte, die ein feinerer Nachbar
    // am Rand benutzt, nimmt der Fächer mit, so entstehen keine Ritzen.
    const Y = new Float32Array(401 * 401), genutzt = new Uint8Array(401 * 401), eben = [], fein = [];
    for (let c = 0; c < 1e4; c++) if (A[c]) for (let l = Math.floor(c / 100) * 4, z = l; z <= l + 4; z++) for (let k = c % 100 * 4, x = k; x <= k + 4; x++) if (!Y[z * 401 + x]) Y[z * 401 + x] = hoeheIn(o, x * 2.5 - 500, z * 2.5 - 500);
    const flach = (k, l, n) => {
      const e = (a, b) => Y[(l + b) * 401 + k + a], m = n / 2, y = e(m, m);
      for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) {
        const u = (a - m) / m, w = (b - m) / m, q = Math.max(Math.abs(u), Math.abs(w)); if (!q) continue;
        const t = (Math.abs(u) >= Math.abs(w) ? w / q : u / q) / 2 + 0.5, [p, r] = Math.abs(u) >= Math.abs(w) ? (u > 0 ? [e(n, 0), e(n, n)] : [e(0, 0), e(0, n)]) : w > 0 ? [e(0, n), e(n, n)] : [e(0, 0), e(n, 0)];
        const d = y + (p + (r - p) * t - y) * q - e(a, b); if (d > 0.015 || d < -0.08) return false;          // kaum höher, sonst stieße Gras durch den Asphalt
      }
      return true;
    };
    const teile = (k, l, n) => {
      if (n > 1 && flach(k, l, n)) { eben.push([k, l, n]); for (const a of [0, n]) for (const b of [0, n]) genutzt[(l + b) * 401 + k + a] = 1; } else if (n > 2) for (const a of [0, 2]) for (const b of [0, 2]) teile(k + a, l + b, 2);
      else { fein.push([k, l]); for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) genutzt[(l + b) * 401 + k + a] = 1; }
    };
    for (let c = 0; c < 1e4; c++) if (A[c]) teile(c % 100 * 4, Math.floor(c / 100) * 4, 4);
    for (const [u, w] of fein) for (let l = w; l < w + 2; l++) for (let k = u; k < u + 2; k++) { const q = punkt(k, l), r = punkt(k + 1, l), s = punkt(k, l + 1), t = punkt(k + 1, l + 1); I.push(q, s, r, r, s, t); }
    for (const [k, l, n] of eben) {
      const m = punkt(k + n / 2, l + n / 2), R = []; for (const [a, b, da, db] of [[0, 0, 0, 1], [0, n, 1, 0], [n, n, 0, -1], [n, 0, -1, 0]]) for (let i = 0; i < n; i++) if (genutzt[(l + b + db * i) * 401 + k + a + da * i]) R.push(punkt(k + a + da * i, l + b + db * i));
      R.forEach((p, i) => I.push(m, p, R[(i + 1) % R.length]));
    }
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I);
  return G;
}
