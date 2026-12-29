// Rathausplatz: Stadtbrunnen mit Bronzebaum und Sagenfiguren, Freitreppen, Stufenanlage, Lampen und Wappen.
// Wird von ausflug.js eingebunden; Lage und Maße stehen in data/ausflug.json, die Bronze in data/stadtbrunnen.bin (tools/stadtbrunnen.py).
import * as THREE from 'three';

const R_BERG = 3.97, H_BERG = 0.81;
/** Höhe des gepflasterten Hügels über dem Platz, wie in tools/stadtbrunnen.py. */
const berg = (r) => H_BERG * Math.max(0, 1 - (r / R_BERG) ** 1.6);

export function rathausDinge({ Bau, zufall, holz, glatt, klinker }) {
  const STAHL = glatt('#b9bec0'), WEISS = glatt('#eceeec'), GRANIT = glatt('#a3a6a6');
  const ton = (r, g, b, s) => [r / 255 * s, g / 255 * s, b / 255 * s, 3 / 255];
  /** Reihe heller Blockstufen: Oberseite und Stirn aus einzelnen Steinen. */
  const stufe = (b, u0, u1, y, w0, w1, h, z) => { const n = Math.max(1, Math.round((u1 - u0) / 0.42)); for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, e = u0 + (u1 - u0) * (i + 1) / n - 0.012, f = 0.9 + z() * 0.14, c = ton(196, 193, 184, f), d = ton(196, 193, 184, f * 0.86); b.feld([[a, y - h, w1], [e, y - h, w1], [e, y, w1], [a, y, w1]], d); b.feld([[a, y, w1], [e, y, w1], [e, y, w0], [a, y, w0]], c); } b.kasten(u0, u1, y - h - 0.35, y - 0.012, w0, w1 - 0.012, ton(120, 116, 108, 1)); };
  return {
    /** Freitreppe vor einer Wand: b breit, n Stufen von y0 auf h, Podest t tief, Absatz nach 'absatz' Stufen von oben, Wangen aus Klinker mit Granit. */
    freitreppe(b, d) {
      const z = zufall(7), B = d.b / 2, n = d.n, dh = (d.h - d.y0) / n, tr = d.tritt || 0.33, K = klinker(d.farbe || '#a2594b'), P = [[0, d.h]];   // P = Kante der Wange [w, y]
      stufe(b, -B, B, d.h, 0, d.t, dh, z); let w = d.t; for (let i = 1; i < n; i++) { const q = w + tr + (i === d.absatz ? 0.4 : 0); stufe(b, -B, B, d.h - i * dh, w - 0.02, q, dh, z); if (i === d.absatz) P.push([w - 0.1, d.h - i * dh + dh], [q - 0.25, d.h - i * dh + dh * 0.55]); w = q; }
      P.splice(1, 0, [d.t, d.h]); P.push([w + tr * 0.7, d.y0 + 0.12]); const br = 0.3;
      for (const s of d.wangen || [-1, 1]) {
        const u0 = s > 0 ? B : -B - br, u1 = u0 + br; for (let i = 1; i < P.length; i++) {
          const [w0, y0] = P[i - 1], [w1, y1] = P[i]; for (const u of [u0, u1]) b.feld([[u, -0.7, w0], [u, -0.7, w1], [u, y1 + 0.06, w1], [u, y0 + 0.06, w0]], K, w1 - w0, 1.4);
          for (const [a, e, o, c] of [[u0 - 0.04, u1 + 0.04, 0.13, GRANIT]]) { b.feld([[a, y0 + o, w0], [a, y1 + o, w1], [e, y1 + o, w1], [e, y0 + o, w0]], c); for (const u of [a, e]) b.feld([[u, y0 + o - 0.09, w0], [u, y1 + o - 0.09, w1], [u, y1 + o, w1], [u, y0 + o, w0]], c); }
        }
        const [we, ye] = P[P.length - 1]; b.feld([[u0, -0.7, we], [u1, -0.7, we], [u1, ye + 0.06, we], [u0, ye + 0.06, we]], K); b.feld([[u0 - 0.04, ye + 0.04, we], [u1 + 0.04, ye + 0.04, we], [u1 + 0.04, ye + 0.13, we], [u0 - 0.04, ye + 0.13, we]], GRANIT);
        // Handlauf aus Edelstahl auf Pfosten
        const u = (u0 + u1) / 2, H = [[0.15, d.h], ...P.slice(1)], g = (i) => [u, H[i][1] + 0.98, H[i][0]]; for (let i = 1; i < H.length; i++) b.stab(g(i - 1), g(i), 0.05, STAHL, 0.05, 8);
        const L = H.map((p, i) => i ? Math.hypot(p[0] - H[i - 1][0], p[1] - H[i - 1][1]) : 0); H.forEach((p, i) => { b.rund(u, p[0], p[1] + 0.12, p[1] + 0.98, 0.026, 0.026, STAHL, 8); if (i && L[i] > 1.4) { const q = H[i - 1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; b.rund(u, m[0], m[1] + 0.12, m[1] + 0.98, 0.026, 0.026, STAHL, 8); } });
        b.stab(g(H.length - 1), [u, ye + 0.86, we + 0.22], 0.05, STAHL, 0.05, 8);
      }
    },
    /** Podest mit Klinkersockel und Stabgeländer an den Seiten 'zaun' (v vorn, l links, r rechts). */
    podest(b, d) {
      const B = d.b / 2, z = zufall(9); b.kasten(-B, B, -0.7, d.h - 0.16, 0, d.t, klinker(d.farbe || '#9a4d3f')); stufe(b, -B - 0.03, B + 0.03, d.h, 0, d.t + 0.03, 0.16, z);
      const zaun = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 0.13), a = (t, y) => [p[0] + (q[0] - p[0]) * t, d.h + y, p[1] + (q[1] - p[1]) * t]; for (const y of [0.12, 1]) b.stab(a(0, y), a(1, y), 0.045, STAHL); for (let i = 0; i <= n; i++) b.stab(a(i / n, i % 8 ? 0.12 : 0), a(i / n, 1), i % 8 ? 0.016 : 0.045, STAHL); };
      for (const s of d.zaun || []) { if (s[0] === 'v') zaun([s[1], d.t - 0.06], [s[2], d.t - 0.06]); if (s[0] === 'l') zaun([-B + 0.06, 0.1], [-B + 0.06, d.t - 0.06]); if (s[0] === 'r') zaun([B - 0.06, 0.1], [B - 0.06, d.t - 0.06]); }
    },
    /** Weiße Straßenlampe mit Ausleger, Strebe und Glockenschirm. */
    schwanenlampe(b, d) { const h = d.h || 4.2; b.rund(0, 0, 0, 0.3, 0.07, 0.07, glatt('#2f3133'), 10); b.rund(0, 0, 0.3, 1.1, 0.07, 0.07, WEISS, 10); b.rund(0, 0, 1.1, h, 0.05, 0.05, WEISS, 10); b.stab([0, h - 0.62, 0], [0, h - 0.62, 0.62], 0.045, WEISS, 0.045, 6); b.stab([0, h - 0.06, 0], [0, h - 0.55, 0.6], 0.04, WEISS, 0.04, 6); b.rund(0, 0.62, h - 0.82, h - 0.58, 0.075, 0.05, WEISS, 10); b.rund(0, 0.62, h - 0.94, h - 0.82, 0.17, 0.08, WEISS, 14); b.rund(0, 0.62, h - 1.04, h - 0.94, 0.33, 0.17, WEISS, 16); b.rund(0, 0.62, h - 1.1, h - 1.03, 0.09, 0.11, glatt('#fbf6e4'), 10); },
    /** Stadtwappen: Rot mit weißem Balken, darunter eine weiße Blüte. */
    stadtwappen(b, d) { const B = d.b / 2, H = d.h, R = glatt('#d2202c'), W = glatt('#f6f6f3'), w = 0.05, bogen = (k, f) => { const L = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; L.push([Math.cos(a) * B * k, H * 0.34 - Math.sin(a) ** 0.8 * H * 0.34 * k, f]); } return L; };
      b.kasten(-B, B, H * 0.34, H, 0, w, R); b.feld([...bogen(1, w)].reverse(), R); b.feld(bogen(1, 0), R); b.kasten(-B, B, H * 0.6, H * 0.8, 0.01, w + 0.012, W); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + 0.31, u = Math.cos(a) * B * 0.26, y = H * 0.32 + Math.sin(a) * B * 0.26; b.stab([u, y, w], [u, y, w + 0.02], B * 0.42, W, B * 0.42, 9); } b.stab([0, H * 0.32, w], [0, H * 0.32, w + 0.03], B * 0.3, glatt('#e6b92e'), B * 0.3, 9); },
    /** Drahtschmetterling auf dem Vordach. */
    schmetterling(b, d) { const c = glatt(d.farbe || '#7d3b36'), s = d.b || 1.3; for (const v of [-1, 1]) for (const L of [[[0, 0.1], [0.16, 0.62], [0.5, 0.78], [0.56, 0.5], [0.3, 0.26], [0, 0.18]], [[0, 0.18], [0.34, 0.24], [0.42, 0.04], [0.2, -0.02], [0, 0.1]], [[0.02, 0.4], [0.1, 0.7], [0.16, 0.74]]]) for (let i = 1; i < L.length; i++) b.stab([v * L[i - 1][0] * s, L[i - 1][1] * s, 0], [v * L[i][0] * s, L[i][1] * s, 0], 0.045, c, 0.045, 5); b.stab([0, 0, 0], [0, 0.42 * s, 0], 0.07, c, 0.05, 6); },
    /** Hügel des Stadtbrunnens: Kleinpflaster in Ringen, Wasserrinne, Randsteine und Findlinge [Winkel, Abstand, Breite, Höhe, Farbe]. */
    brunnenberg(b, d) {
      const z = zufall(23), s = 0.105, p = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], N = Math.floor(R_BERG / s);
      for (let j = 0; j < N; j++) { const r0 = R_BERG - (j + 1) * s, r1 = r0 + s, m = Math.max(5, Math.round(6.2832 * (r0 + s / 2) / 0.12)), v = z() * 6; if (r1 < 0.35) break; for (let i = 0; i < m; i++) { const a = v + i / m * 6.2832, e = v + (i + 1) / m * 6.2832, nass = 0.8 + 0.2 * (r0 / R_BERG), f = (0.74 + z() * 0.34) * nass, q = z() * 14, c = ton(138 + q, 131 + q * 0.7, 113, f), h = z() * 0.012; b.feld([p(r1, a, berg(r1) + h), p(r1, e, berg(r1) + h), p(r0, e, berg(r0) + h), p(r0, a, berg(r0) + h)], c); } }
      const n = 72, ri = 4.1, ra = 4.27, h = 0.13; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, e = (i + 1) / n * 6.2832, c = ton(150, 146, 136, 0.86 + z() * 0.22), x = a + 0.006; b.feld([p(R_BERG, a, 0.02), p(ri, a, 0.03), p(ri, e, 0.03), p(R_BERG, e, 0.02)], ton(74, 84, 78, 1)); b.feld([p(ri, x, 0), p(ri, x, h), p(ri, e, h), p(ri, e, 0)], c); b.feld([p(ri, x, h), p(ra, x, h), p(ra, e, h), p(ri, e, h)], c); b.feld([p(ra, x, h), p(ra, x, -0.4), p(ra, e, -0.4), p(ra, e, h)], c); }
      d.steine.forEach(([a, r, br, ho, f], i) => { const w = a * Math.PI / 180, q = new Bau(b.S, b.x + Math.sin(w) * r, b.y + berg(r) - 0.05, b.z - Math.cos(w) * r, i * 67); q.stein(0, 0, br, ho + 0.05, br * 0.72, glatt(f), i + 90); });
    },
  };
}

export function rathausLinien({ Bau, zufall, klinker }) {
  return {
    /** Streifen aus hellen Platten, die dem Boden folgen. */
    plattenband(S, L, y, d) { const [p, q] = L, l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 0.9), z = zufall(41), G = 3, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], b = new Bau(S, 0, 0, 0), o = d.breite / 2; b.e = [1, 0]; b.n = [0, 1]; for (let i = 0; i < n; i++) { const f = 0.9 + z() * 0.12, P = (t, s) => { const x = p[0] + e[0] * t - e[1] * s, w = p[1] + e[1] * t + e[0] * s; return [x, y(x, w) + 0.125, w]; }, a = l * i / n, c = l * (i + 1) / n - 0.015; for (let g = 0; g < G; g++) { const t = a + (c - a) * g / G, u = a + (c - a) * (g + 1) / G; b.feld([P(t, -o), P(u, -o), P(u, o), P(t, o)], [0.86 * f, 0.85 * f, 0.81 * f, 3 / 255]); } } },
    /** Breite Stufen entlang der Oberkante: je Stufe ein Streifen heller Blöcke und ein Streifen Klinker. fest = Höhe der Oberkante über dem Boden bei 'bei'. */
    stufenband(S, L, y, d) {
      const n = d.n, t = d.tritt || 0.62, dh = d.h / n, z = zufall(31), K = klinker('#b0705a'), y0 = d.y0, b = new Bau(S, 0, 0, 0); b.e = [1, 0]; b.n = [0, 1];
      const ab = (o) => L.map((p, i) => { const a = L[Math.max(0, i - 1)], c = L[Math.min(L.length - 1, i + 1)], N = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; }, m = i ? N(a, p) : N(p, c), q = i < L.length - 1 ? N(p, c) : m, k = 1 + m[0] * q[0] + m[1] * q[1]; return [p[0] + (m[0] + q[0]) / k * o, p[1] + (m[1] + q[1]) / k * o]; });
      for (let k = 0; k < n; k++) {
        const A = ab(k * t), M = ab(k * t + 0.2), B = ab((k + 1) * t), V = ab(k * t + (k ? 0 : -0.5)), h = y0 - k * dh;
        for (let i = 1; i < L.length; i++) {
          const l = Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]), m = Math.max(1, Math.round(l / 0.5)), e = (Q, s) => [Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * s, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * s], P = (q, v) => [q[0], v, q[1]];
          b.feld([P(e(V, 0), h - 0.004), P(e(M, 0), h - 0.004), P(e(M, 1), h - 0.004), P(e(V, 1), h - 0.004)], K, l, 0.2);
          for (let j = 0; j < m; j++) { const s0 = j / m, s1 = (j + 1) / m - 0.012 / l, f = 0.92 + z() * 0.13, c = [0.74 * f, 0.73 * f, 0.7 * f, 3 / 255], g = [0.62 * f, 0.61 * f, 0.58 * f, 3 / 255]; b.feld([P(e(M, s0), h), P(e(B, s0), h), P(e(B, s1), h), P(e(M, s1), h)], c); b.feld([P(e(B, s0), h), P(e(B, s0), h - dh - 0.35), P(e(B, s1), h - dh - 0.35), P(e(B, s1), h)], g); }
        }
        for (const i of [0, L.length - 1]) b.feld([[A[i][0], h, A[i][1]], [B[i][0], h, B[i][1]], [B[i][0], h - 1.2, B[i][1]], [A[i][0], h - 1.2, A[i][1]]], [0.62, 0.61, 0.58, 3 / 255]);
      }
    },
  };
}

let bronze = null;   // Netz nur einmal laden
/** Bronzebaum, Figuren und Wasserstrahlen. d = { x, z }, y = Platzhöhe in Kachelkoordinaten. */
export async function stadtbrunnen(o, d, y, url, da) {
  bronze ||= fetch(url('../stadtbrunnen.bin')).then((r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).then((b) => {
    const [n, f] = new Uint32Array(b, 0, 2), q = 8 + n * 6, k = q + (-q & 3), P = Float32Array.from(new Int16Array(b, 8, n * 3), (v) => v / 4000), T = new Uint8Array(b, k, n * 4), I = new Uint16Array(b, k + n * 4, f * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = T[i * 4 + 3] / 255; for (let j = 0; j < 3; j++) { N[i * 3 + j] = (T[i * 4 + j] << 24 >> 24) / 127; C[i * 3 + j] = [0.1, 0.125, 0.102][j] * (0.45 + 1.5 * t); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
    return { form: g, stoff: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.5, envMapIntensity: 1.25 }), wasser: wasser(d.strahlen), nass: new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.15, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 1.6 }) };
  }).catch((e) => { console.warn('Stadtbrunnen', e); bronze = null; });
  const B = await bronze; if (!B || !da()) return;
  const m = new THREE.Mesh(B.form.clone(), B.stoff), w = new THREE.Mesh(B.wasser.clone(), B.nass); m.castShadow = m.receiveShadow = true; w.renderOrder = 4; w.userData.noAO = true; w.userData.weich = true;
  for (const q of [m, w]) { q.position.set(d.x - o.t.x, y, d.z - o.t.z); o.gruppe.add(q); }
}

/** Wasserstrahlen als Wurfbögen [x, y, z, vx, vy, vz, Dicke]: oben ein geschlossener Strahl, weiter unten einzelne Tropfen. */
function wasser(L) {
  const P = [], I = [], z = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), G = 9.81;
  const stueck = (a, b, r) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), s = new THREE.Vector3(0.3, 0.2, 1).cross(d).normalize(), t = d.clone().cross(s), q = P.length / 3; for (const [p, k] of [[a, r], [b, r * 0.8]]) for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2, c = Math.cos(w) * k, e = Math.sin(w) * k; P.push(p[0] + s.x * c + t.x * e, p[1] + s.y * c + t.y * e, p[2] + s.z * c + t.z * e); } for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(q + i, q + j, q + 4 + j, q + i, q + 4 + j, q + 4 + i); } };
  for (const [x, y, zz, vx, vy, vz, r] of L) {
    const ort = (t) => [x + vx * t, y + vy * t - G / 2 * t * t, zz + vz * t]; let t = 0; for (let i = 0; i < 90; i++) { const dt = 0.026, a = ort(t), b = ort(t + dt), rad = Math.hypot(b[0], b[2]); if (b[1] < berg(rad) - 0.02) { for (let k = 0; k < 14; k++) { const w = z() * 6.28, h = z() * 0.2, c = [b[0] + Math.cos(w) * h, berg(rad) + z() * z() * 0.16, b[2] + Math.sin(w) * h]; stueck(c, [c[0], c[1] + 0.016, c[2]], 0.004 + z() * 0.007); } break; }
      const zu = t / (0.5 * vy / G + 0.42), tr = 0.015 * Math.max(0, zu - 0.7), j = () => (z() - 0.5) * tr * 3; if (zu < 0.9) stueck(a, b, r * (1 + zu * 0.3)); else for (let k = 0; k < 2; k++) { const s = z(), p = ort(t + dt * s), q = ort(t + dt * (s + 0.45)), e = [j(), j(), j()]; stueck(p.map((v, n) => v + e[n]), q.map((v, n) => v + e[n]), r * (0.55 + z() * 0.5)); } t += dt; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
