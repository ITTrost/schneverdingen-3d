// Bausteine für den Walter-Peters-Park („Südpark“): Pavillons, Schnucken-Golf, Skateanlage, Abenteuerspielplatz, Brücken, Schilf.
// Wird von ausflug.js eingebunden; Lage und Maße stehen in data/ausflug.json. 'linie', 'bis' und 'ecken' sind Szenenkoordinaten,
// solche Dinge haben keine Drehung (r = 0).

export function parkDinge({ Bau, zufall, glatt, farbe }) {
  const holz = (h) => farbe(h, 'holz'), T = Math.PI * 2;
  const STAHL = glatt('#a4aaad'), DUNKEL = holz('#4a3b30'), ROBINIE = holz('#a58a66'), PFOSTEN = holz('#8b7151'), SEIL = glatt('#3c4a5c'), ROT = glatt('#b8432f'), BETON = glatt('#d3d2cb'), BETON2 = glatt('#b9b8b1'), WEISS = glatt('#efeeea'), RASEN = glatt('#566c3c'), KUNSTRASEN = glatt('#5f8a50'), SAUM = glatt('#cfc4ae'), WASSER = glatt('#557680');
  /** Szenenpunkt in örtliche Koordinaten [u, w]; g = Bodenhöhe dort über dem Fuß des Dings. */
  const ortlich = (b, d, y) => { const q = ([x, z]) => [x - d.x, d.z - z], g = (u, w) => y(b.x + u, b.z - w) - b.y; return { q, g }; };
  const kreis = (n, r, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + i / n * T) * r, Math.sin(a0 + i / n * T) * r]);
  const scheibe = (b, u, y, w, r, c, n = 12) => { const K = kreis(n, r); K.forEach((p, i) => { const e = K[(i + 1) % n]; b.feld([[u, y, w], [u + p[0], y, w + p[1]], [u + e[0], y, w + e[1]]], c, r, r); }); };
  /** Spitzes Dach über einem Vieleck. */
  const haube = (b, u, w, n, r, y0, y1, c, a0 = 0, r1 = 0) => { const K = kreis(n, r, a0); K.forEach((p, i) => { const e = K[(i + 1) % n], k = r1 / r; b.feld(r1 ? [[u + p[0], y0, w + p[1]], [u + e[0], y0, w + e[1]], [u + e[0] * k, y1, w + e[1] * k], [u + p[0] * k, y1, w + p[1] * k]] : [[u + p[0], y0, w + p[1]], [u + e[0], y0, w + e[1]], [u, y1, w]], c); }); };
  /** Linie seitlich versetzen; Punkte [u, w]. */
  const neben = (L, o) => L.map((p, i) => { const a = L[Math.max(0, i - 1)], e = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; return [p[0] - (e[1] - a[1]) / l * o, p[1] + (e[0] - a[0]) / l * o]; });
  const seil = (b, a, e, durch, c = SEIL, d = 0.035, n = 8) => { let v = a; for (let i = 1; i <= n; i++) { const t = i / n, q = a.map((x, k) => x + (e[k] - x) * t); q[1] -= durch * 4 * t * (1 - t); b.stab(v, q, d, c, d, 3); v = q; } };
  const flagge = (b, u, y, w, c) => { b.rund(u, w, y, y + 1.15, 0.015, 0.015, WEISS, 4); b.feld([[u, y + 1.15, w], [u, y + 0.88, w], [u + 0.34, y + 1.0, w]], glatt(c)); };

  /** Figuren auf den Golfbahnen, passend zu den Heide-Themen. */
  const THEMA = {
    berg: (b) => { b.stein(0, 0, 1.7, 0.75, 1.4, glatt('#8a5f78'), 3); b.stein(0.5, 0.2, 0.5, 0.95, 0.4, glatt('#6e7d4a'), 4); },
    sau: (b) => { const c = glatt('#eceae4'); b.stein(0, 0, 0.95, 0.6, 0.45, c, 5); b.stein(0.5, 0, 0.36, 0.5, 0.3, c, 6); b.kasten(0.62, 0.74, 0.24, 0.36, -0.06, 0.06, glatt('#d9b9ae')); },
    haus: (b) => { b.kasten(-0.5, 0.5, 0, 0.5, -0.35, 0.35, farbe('#b06a4e', 'klinker')); b.dach(1.1, 0.8, 0.5, 1.0, farbe('#7f776a', 'reet'), 0.1); },
    torte: (b) => { for (const [y, r, c] of [[0, 0.55, '#8a6a50'], [0.16, 0.55, '#f3efe8'], [0.24, 0.55, '#8a6a50'], [0.4, 0.55, '#8c3247'], [0.46, 0.55, '#f3efe8']]) b.rund(0, 0, y, y + (y === 0 || y === 0.24 ? 0.16 : 0.07), r, r, glatt(c), 14); scheibe(b, 0, 0.535, 0, 0.55, glatt('#f3efe8'), 14); },
    kartoffel: (b) => { b.stein(0, 0, 0.9, 0.5, 0.6, glatt('#b98f55'), 8); b.stein(0.75, 0.35, 0.55, 0.32, 0.4, glatt('#c39a5e'), 9); },
    moor: (b) => { for (let i = 0; i < 9; i++) b.kasten(-0.9 + i * 0.2, -0.74 + i * 0.2, 0.05, 0.12, -0.35, 0.35, holz('#b3aa9c')); for (const u of [-0.9, 0.9]) b.rund(u, 0.5, 0, 0.9, 0.05, 0.03, glatt('#d2ccbf'), 5); },
    schnucke: (b) => { const f = glatt('#9a948a'), k = glatt('#2c2a29'); b.stein(0, 0, 0.8, 0.45, 0.42, f, 7); for (const u of [-0.24, 0.24]) for (const w of [-0.11, 0.11]) b.kasten(u - 0.03, u + 0.03, 0, 0.2, w - 0.03, w + 0.03, k); b.stein(0, 0, 0.8, 0.62, 0.42, f, 7); b.kasten(0.38, 0.62, 0.42, 0.64, -0.08, 0.08, k); for (const s of [-1, 1]) b.stab([0.42, 0.64, s * 0.07], [0.3, 0.56, s * 0.2], 0.04, glatt('#b8a88c')); },
    steine: (b) => { b.stein(-0.4, 0.1, 0.6, 0.45, 0.5, glatt('#a39d92'), 11); b.stein(0.35, -0.1, 0.45, 0.32, 0.4, glatt('#c3bdb1'), 12); },
  };

  return {
    /** Offener Pavillon auf Pfosten: n Ecken, helles Blechdach mit kleiner Haube, Sitzbänke an der Rückseite. */
    parkpavillon(b, d) {
      const n = d.n || 8, R = d.radius || 4.2, h = d.h || 2.6, f = d.first || 4.1, a0 = (d.dreh || 0) * T / 360, c = holz(d.holz || '#7a5a40'), D = farbe(d.dach || '#a9bcc4', 'falz'), K = kreis(n, R * 0.86, a0);
      K.forEach((p, i) => { const e = K[(i + 1) % n]; b.rund(...p, -0.6, h, 0.11, 0.1, c, 6); b.stab([p[0], h - 0.1, p[1]], [e[0], h - 0.1, e[1]], 0.18, c); b.stab([p[0], h, p[1]], [0, f - 0.15, 0], 0.12, c);
        for (const [s, t] of [[p, e], [e, p]]) b.stab([s[0], h - 0.8, s[1]], [s[0] + (t[0] - s[0]) * 0.2, h - 0.14, s[1] + (t[1] - s[1]) * 0.2], 0.09, c);
        if (i >= (d.bankAb ?? 1) && i < (d.bankAb ?? 1) + (d.baenke ?? 3)) { const q = (k) => [p[0] * k, e[0] * k, p[1] * k, e[1] * k]; const [u0, u1, w0, w1] = q(0.94), [v0, v1, x0, x1] = q(0.82), H = holz('#9a7450'); b.feld([[u0, 0.46, w0], [u1, 0.46, w1], [v1, 0.46, x1], [v0, 0.46, x0]], H); b.feld([[v0, 0.36, x0], [v1, 0.36, x1], [v1, 0.46, x1], [v0, 0.46, x0]], H); b.feld([[u0, 0.6, w0], [u1, 0.6, w1], [u1, 0.95, w1], [u0, 0.95, w0]], H); for (const m of [0.15, 0.85]) b.rund((u0 + (u1 - u0) * m) * 0.95, (w0 + (w1 - w0) * m) * 0.95, -0.2, 0.4, 0.05, 0.05, DUNKEL, 5); } });
      haube(b, 0, 0, n, R, h - 0.04, f, D, a0, R * 0.1); haube(b, 0, 0, n, R, h - 0.16, h - 0.04, glatt('#8fa2aa'), a0, R); haube(b, 0, 0, n, R * 0.14, f + 0.12, f + 0.45, D, a0); K.forEach((p, i) => { const e = K[(i + 1) % n], k = 0.11; b.feld([[p[0] * k, f - 0.05, p[1] * k], [e[0] * k, f - 0.05, e[1] * k], [e[0] * k, f + 0.14, e[1] * k], [p[0] * k, f + 0.14, p[1] * k]], WEISS); });
    },
    /** Kiosk der Golfanlage: Holzbau unter Zeltdach mit Solarmodulen, Ausgabeklappe zur Bahn, Tür und Fenster zur Terrasse. */
    golfkiosk(b, d) {
      const B = d.b / 2, Q = d.t / 2, ue = 0.7, h = d.h || 2.9, f = d.first || 5.6, c = farbe(d.wand || '#8a6a4b', 'bretter'), gl = glatt('#44545d'), r = holz('#e7e3d8');
      const e = [[-B, Q], [B, Q], [B, -Q], [-B, -Q]].map(([u, w]) => [Math.sign(u) * (Math.abs(u) - ue), Math.sign(w) * (Math.abs(w) - ue)]); e.forEach((p, i) => { const q = e[(i + 1) % 4]; b.feld([[p[0], -0.8, p[1]], [q[0], -0.8, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], c); });
      b.zelt(2 * B, 2 * Q, h - 0.1, f, farbe('#c4cbce', 'falz')); b.kasten(-B, B, h - 0.26, h - 0.08, -Q, Q, glatt('#d9d9d4'));
      for (const [ax, bx] of [[[0, 1], [1, 0]], [[1, 0], [0, -1]], [[0, -1], [-1, 0]]]) { // Module in drei Reihen, nach oben schmaler
        const L = ax[0] ? B : Q, S = ax[0] ? Q : B, p = (s, t, o) => { const k = L * (1 - t); return [ax[0] * k + bx[0] * s, h - 0.1 + (f - h + 0.1) * t + o, ax[1] * k + bx[1] * s]; };
        for (let j = 0; j < 4; j++) { const t0 = 0.1 + j * 0.17, t1 = t0 + 0.145, g = S * (1 - t1) - 0.35, n = Math.floor(2 * g / 1.08); for (let i = 0; i < n; i++) { const s = (i - n / 2) * 1.08; b.feld([p(s + 0.04, t0, 0.07), p(s + 1.02, t0, 0.07), p(s + 1.02, t1, 0.07), p(s + 0.04, t1, 0.07)], farbe('#1d2733', 'solar')); } }
      }
      const W = Q - ue, U = B - ue; b.kasten(-1.6, 1.6, 1.05, 2.15, W, W + 0.03, gl); b.kasten(-1.75, 1.75, 0.95, 1.05, W, W + 0.45, r); b.feld([[-1.7, 2.2, W + 0.03], [1.7, 2.2, W + 0.03], [1.7, 2.75, W + 1.1], [-1.7, 2.75, W + 1.1]], c);
      b.kasten(U, U + 0.04, 0, 2.1, -2.2, -1.2, gl); b.kasten(U, U + 0.04, 0.9, 2.1, -0.4, 2.4, gl); for (const w of [-0.4, 1, 2.4]) b.kasten(U, U + 0.07, 0.86, 2.14, w - 0.04, w + 0.04, r); for (const y of [0.86, 2.1]) b.kasten(U, U + 0.07, y, y + 0.06, -0.4, 2.4, r);
    },
    /** Golfbahn: Kunstrasen zwischen Steinkanten, Loch mit Fahne, Figur zum Thema. 'b' = Breite, am Loch etwas mehr. */
    golfbahn(b, d, i, y) {
      const { q, g } = ortlich(b, d, y), r = zufall(i + 40), L = d.linie.map(q), l = [], B = d.b || 1.5; for (let k = 1; k < L.length; k++) { const n = Math.ceil(Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]) / 0.6); for (let j = k > 1 ? 1 : 0; j <= n; j++) l.push([L[k - 1][0] + (L[k][0] - L[k - 1][0]) * j / n, L[k - 1][1] + (L[k][1] - L[k - 1][1]) * j / n]); }
      const n = l.length - 1, halb = (k) => B / 2 * (1 + 0.45 * Math.max(0, k / n - 0.55) / 0.45), umriss = (o) => { const A = neben(l, 1).map((p, k) => [p[0] - l[k][0], p[1] - l[k][1]]), s = (v) => l.map((p, k) => [p[0] + A[k][0] * v * (halb(k) + o), p[1] + A[k][1] * v * (halb(k) + o)]), bogen = (k, a, m) => Array.from({ length: 7 }, (_, j) => { const w = Math.atan2(A[k][1], A[k][0]) + a - Math.PI * (j + 1) / 8 * m; return [l[k][0] + Math.cos(w) * (halb(k) + o), l[k][1] + Math.sin(w) * (halb(k) + o)]; }); return [...s(1), ...bogen(n, 0, 1), ...s(-1).reverse(), ...bogen(0, Math.PI, 1)]; };
      const I = umriss(0), A = umriss(0.16), h = (p, o) => [p[0], g(...p) + o, p[1]];
      for (let k = 0; k < n; k++) { const s = (v, j) => { const a = neben(l, v * halb(j))[j]; return h(a, 0.08); }; b.feld([s(1, k), s(1, k + 1), s(-1, k + 1), s(-1, k)], KUNSTRASEN); }
      for (const [k, S] of [[n, I.slice(n, n + 9)], [0, [...I.slice(2 * n + 8), I[0]]]]) for (let j = 0; j < S.length - 1; j++) b.feld([h(l[k], 0.08), h(S[j], 0.08), h(S[j + 1], 0.08)], KUNSTRASEN, 1, 1);
      I.forEach((p, k) => { const m = (k + 1) % I.length; b.feld([h(p, 0.17), h(I[m], 0.17), h(A[m], 0.17), h(A[k], 0.17)], SAUM); b.feld([h(p, 0.05), h(I[m], 0.05), h(I[m], 0.17), h(p, 0.17)], SAUM); b.feld([h(A[k], -0.2), h(A[m], -0.2), h(A[m], 0.17), h(A[k], 0.17)], SAUM); });
      const z = l[n]; scheibe(b, z[0], g(...z) + 0.09, z[1], 0.09, glatt('#1c1c1c'), 8); flagge(b, z[0], g(...z) + 0.08, z[1], ['#c23b2e', '#e2b52c', '#8c3f78'][i % 3]);
      for (let k = 0; k < 3; k++) { const p = A[Math.floor(r() * A.length)]; const v = new Bau(b.S, b.x + p[0], b.y + g(...p), b.z - p[1], r() * 360); v.stein(0, 0, 0.35 + r() * 0.3, 0.25 + r() * 0.15, 0.3, glatt('#dedad0'), i + k); }
      if (d.thema) { const m = Math.max(1, Math.round(n * 0.5)), p = neben(l, (d.seite || 1) * (halb(m) + 0.75))[m]; THEMA[d.thema]?.(new Bau(b.S, b.x + p[0], b.y + g(...p), b.z - p[1], d.blick ?? i * 47)); }
    },
    /** Fußgängerbrücke aus Holz von x, z bis 'bis', mit Geländer, leicht gewölbt. */
    parkbruecke(b, d, i, y) {
      const { q, g } = ortlich(b, d, y), e = q(d.bis), l = Math.hypot(...e), B = (d.b || 2) / 2, h1 = g(...e), o = d.hoch || 0.25, k = new Bau(b.S, b.x, b.y, b.z); k.e = [e[0] / l, -e[1] / l]; k.n = [-k.e[1], k.e[0]];
      const h = (s) => h1 * s / l + o + (d.stich ?? l * 0.025) * 4 * (s / l) * (1 - s / l) - (o - 0.05) * Math.max(0, 1 - Math.min(s, l - s) / 1.2), c = holz(d.farbe || '#b5ab9b'), n = Math.round(l / 0.2);
      for (let j = 0; j < n; j++) { const s = (j + 0.5) * l / n; k.kasten(s - l / n / 2 + 0.012, s + l / n / 2 - 0.012, h(s) - 0.06, h(s), -B, B, c); }
      const m = Math.max(2, Math.round(l / 1.8)); for (const w of [-B, B]) for (let j = 0; j <= m; j++) { const s = l * j / m; k.kasten(s - 0.06, s + 0.06, h(s) - 0.4, h(s) + 1.1, w - 0.06, w + 0.06, PFOSTEN); if (j) { const v = l * (j - 1) / m; for (const [u, t] of [[1.08, 0.12], [0.75, 0.07], [0.42, 0.07]]) k.stab([v, h(v) + u, w], [s, h(s) + u, w], t, PFOSTEN); k.stab([v, h(v) - 0.18, w * 0.8], [s, h(s) - 0.18, w * 0.8], 0.22, DUNKEL); } }
      if (l > 8) for (const t of [0.3, 0.7]) for (const w of [-B * 0.8, B * 0.8]) k.rund(l * t, w, -3, h(l * t) - 0.1, 0.12, 0.12, DUNKEL, 7);
    },
    /** Schilfgürtel entlang einer Uferlinie. */
    schilf(b, d, i, y) {
      const { q, g } = ortlich(b, d, y), r = zufall(i + 5), L = d.linie.map(q), F = ['#a8975f', '#8f8d52', '#b9a56e', '#7d8a4b'].map((h) => holz(h)), br = d.breite || 2.2;
      for (let k = 1; k < L.length; k++) { const [p, e] = [L[k - 1], L[k]], l = Math.hypot(e[0] - p[0], e[1] - p[1]), v = [(e[0] - p[0]) / l, (e[1] - p[1]) / l]; for (let j = 0; j < l * br * (d.je || 5); j++) {
        const s = r() * l, o = (r() - 0.5) * br, u = p[0] + v[0] * s - v[1] * o, w = p[1] + v[1] * s + v[0] * o, h = (1.1 + r() * 0.9) * (d.h || 1), a = r() * T, n = r() * 0.35, y0 = g(u, w) - 0.1, c = Math.cos(a), t = Math.sin(a), f = F[Math.floor(r() * 4)];
        b.feld([[u - t * 0.05, y0, w + c * 0.05], [u + t * 0.05, y0, w - c * 0.05], [u + c * n, y0 + h, w + t * n]], f, 0.1, h); if (r() < 0.3) b.stab([u, y0 + h * 0.8, w], [u + c * n * 0.4, y0 + h * 1.12, w + t * n * 0.4], 0.07, glatt('#6b4a35'), 0.03, 4);
      } }
    },
    /** Skatebahn aus Beton: gebogene Quarterpipe entlang der Linie (innen liegt links in Laufrichtung), dahinter Podest und Grasböschung. */
    quarterpipe(b, d, i, y) {
      const { q, g } = ortlich(b, d, y), L = d.linie.map(q), h = d.h || 1.3, R = d.tief || 1.9, s = d.seite || 1, P = [[R, 0.03]]; for (let k = 1; k <= 6; k++) { const a = k / 6 * 1.35; P.push([R - Math.sin(a) / Math.sin(1.35) * R, h * (1 - Math.cos(a)) / (1 - Math.cos(1.35))]); } P.push([-(d.podest || 1.1), h]); if (d.boeschung) P.push([-(d.podest || 1.1) - d.boeschung, -0.15]); else P.push([-(d.podest || 1.1), -0.4]);
      const K = P.map(([o, v]) => neben(L, o * s).map((p) => [p[0], g(...p) + v, p[1]])); for (let k = 0; k < P.length - 1; k++) for (let j = 0; j < L.length - 1; j++) b.feld([K[k][j], K[k][j + 1], K[k + 1][j + 1], K[k + 1][j]], k === P.length - 2 && d.boeschung ? RASEN : k > 5 ? BETON2 : BETON);
      for (let j = 1; j < L.length; j++) b.stab(K[6][j - 1], K[6][j], 0.07, STAHL, 0.07, 6); for (const j of [0, L.length - 1]) { const m = K.map((x) => x[j]); for (let k = 0; k < m.length - 1; k++) b.feld([m[k], m[k + 1], [m[k + 1][0], g(m[k + 1][0], m[k + 1][2]) - 0.2, m[k + 1][2]], [m[k][0], g(m[k][0], m[k][2]) - 0.2, m[k][2]]], d.boeschung && k === P.length - 2 ? RASEN : BETON2); }
    },
    /** Rutschkante, Mauer oder Geländerstange der Skateanlage. */
    skatekante(b, d, i, y) { const { q, g } = ortlich(b, d, y), [a, e] = d.linie.map(q), h = d.h || 0.45; if (d.rohr) { b.stab([a[0], g(...a) + h, a[1]], [e[0], g(...e) + h, e[1]], 0.07, STAHL, 0.07, 6); for (const t of [0.08, 0.5, 0.92]) { const p = [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t]; b.rund(...p, g(...p) - 0.2, g(...p) + h, 0.03, 0.03, STAHL, 5); } return; }
      const l = Math.hypot(e[0] - a[0], e[1] - a[1]), k = new Bau(b.S, b.x + a[0], b.y + g(...a), b.z - a[1]); k.e = [(e[0] - a[0]) / l, -(e[1] - a[1]) / l]; k.n = [-k.e[1], k.e[0]]; const t = (d.t || 0.6) / 2; k.kasten(0, l, -0.5, h, -t, t, BETON2); for (const w of [-t, t]) k.stab([0, h, w], [l, h, w], 0.05, STAHL); },
    /** Seilpyramide: Mast mit vier Abspannseilen zu den Ecken und Kletternetz. */
    seilpyramide(b, d, i, y) {
      const { q, g } = ortlich(b, d, y), h = d.h || 6, E = d.ecken.map(q), s = [0, h - 0.2, 0]; b.rund(0, 0, -0.5, h, 0.1, 0.08, STAHL, 8); b.stein(0, 0, 0.3, h + 0.15, 0.3, ROT, 2);
      const K = E.map((e) => [e[0] * 0.88, g(e[0] * 0.88, e[1] * 0.88) + 0.35, e[1] * 0.88]), p = (k, t) => s.map((v, j) => v + (K[k][j] - v) * t); K.forEach((e, k) => { b.stab(e, s, 0.05, SEIL, 0.05, 4); b.rund(e[0], e[2], e[1] - 0.8, e[1], 0.12, 0.08, STAHL, 6); const m = (k + 1) % K.length; for (let t = 0.2; t < 0.95; t += 0.12) b.stab(p(k, t), p(m, t), 0.035, SEIL, 0.035, 3); for (let v = 1; v < 5; v++) { const a = p(k, 0.92), c = p(m, 0.92), f = a.map((x, j) => x + (c[j] - x) * v / 5); b.stab(f, s, 0.03, SEIL, 0.03, 3); } });
    },
    /** Schaukel aus Robinienstämmen; 'nest' = Korbschaukel statt der beiden Sitze. */
    parkschaukel(b, d) {
      const B = (d.b || 4.6) / 2, h = d.h || 2.6; b.stab([-B - 0.25, h, 0], [B + 0.25, h, 0], 0.18, ROBINIE, 0.16, 8); for (const u of [-B, B]) for (const w of [-1, 1]) b.stab([u, h, 0], [u + Math.sign(u) * 0.25, -0.3, w * 1.15], 0.16, ROBINIE, 0.17, 8);
      if (d.nest) { const n = 14, y = 0.55, K = kreis(n, 0.6); K.forEach((p, i) => { const e = K[(i + 1) % n]; b.stab([p[0], y, p[1]], [e[0], y, e[1]], 0.09, glatt('#2f6c8f'), 0.09, 5); if (i % 2) b.stab([p[0], y, p[1]], [-p[0], y, -p[1]], 0.025, SEIL, 0.025, 3); }); for (const s of [-1, 1]) for (const w of [-0.45, 0.45]) b.stab([s * 0.4, y, w], [s * 0.75, h, 0], 0.025, STAHL, 0.025, 3); return; }
      for (const s of [-0.5, 0.5]) { const u = s * B * 1.05, k = s * 0.4; for (const v of [-0.24, 0.24]) b.stab([u + v, 0.48, k], [u + v, h, 0], 0.025, STAHL, 0.025, 3); b.kasten(u - 0.27, u + 0.27, 0.45, 0.5, k - 0.1, k + 0.1, glatt('#26282b')); }
    },
    /** Seilbahn über einem Sandstreifen: zwei Böcke, Tragseil und Teller. */
    seilbahn(b, d, i, y) {
      const { q, g } = ortlich(b, d, y), e = q(d.bis), l = Math.hypot(...e), v = [e[0] / l, e[1] / l], n = [-v[1], v[0]], bock = (p, h) => { const o = g(...p); b.stab([p[0] - n[0] * 1.5, o + h, p[1] - n[1] * 1.5], [p[0] + n[0] * 1.5, o + h, p[1] + n[1] * 1.5], 0.2, ROBINIE, 0.2, 8); for (const s of [-1, 1]) for (const t of [-1, 1]) b.stab([p[0] + n[0] * 1.2 * s, o + h, p[1] + n[1] * 1.2 * s], [p[0] + n[0] * 1.6 * s + v[0] * 1.2 * t, o - 0.4, p[1] + n[1] * 1.6 * s + v[1] * 1.2 * t], 0.18, ROBINIE, 0.2, 8); return [p[0], o + h - 0.15, p[1]]; };
      const a = bock([0, 0], 3.9), z = bock(e, 3.3); seil(b, a, z, 0.7, STAHL, 0.045, 14); const t = 0.12, p = a.map((x, k) => x + (z[k] - x) * t); p[1] -= 0.3; b.stab(p, [p[0], p[1] - 2.2, p[2]], 0.035, SEIL, 0.035, 4); b.rund(p[0], p[2], p[1] - 2.3, p[1] - 2.2, 0.17, 0.17, glatt('#26282b'), 9);
    },
    /** Hüpftier auf einer Feder. */
    wipptier(b, d) { const c = glatt(d.farbe || '#c04a34'); b.rund(0, 0, -0.1, 0.42, 0.13, 0.11, STAHL, 8); b.stein(0, 0, 0.85, 0.72, 0.3, c, 3); b.stein(0.36, 0, 0.32, 1.02, 0.24, c, 4); b.stab([0.24, 0.85, -0.25], [0.24, 0.85, 0.25], 0.045, DUNKEL); },
    /** Drehscheibe mit Haltebügeln. */
    drehscheibe(b, d) { const r = d.radius || 1.1; b.rund(0, 0, 0.05, 0.22, r, r, glatt(d.farbe || '#9aa0a2'), 16); scheibe(b, 0, 0.225, 0, r, glatt('#6a7072'), 16); for (const [u, w] of kreis(4, r * 0.75, 0.4)) { b.rund(u, w, 0.2, 1.0, 0.025, 0.025, ROT, 5); b.stab([u, 1, w], [0, 1, 0], 0.045, ROT, 0.045, 5); } b.rund(0, 0, 0.2, 1.05, 0.05, 0.05, STAHL, 7); },
    /** Kletterturm aus Robinienholz mit rotem Dach und Rutsche; 'seite' = Rutsche rechts (1) oder links (-1). */
    spielturm(b, d) {
      const a = (d.b || 2) / 2, h = d.h || 1.7, s = d.seite || 1, H = h + 2; for (const u of [-a, a]) for (const w of [-a, a]) b.stab([u, -0.4, w], [u * 1.05, H, w * 0.95], 0.17, ROBINIE, 0.14, 8); b.kasten(-a, a, h - 0.1, h, -a, a, PFOSTEN);
      for (const w of [-a, a]) for (let i = 0; i < 6; i++) { const u = -a + 0.15 + i * (2 * a - 0.3) / 5; b.stab([u, h, w], [u + 0.03, h + 0.85, w], 0.13, ROBINIE, 0.1, 5); } b.zelt(2 * a + 0.7, 2 * a + 0.7, H - 0.1, H + 1.1, farbe('#b5402e', 'glatt'), 0.5);
      for (const w of [-0.27, 0.27]) b.stab([s * a, h + 0.18, w], [s * (a + 2.6), 0.35, w], 0.06, STAHL); b.feld([[s * a, h, -0.27], [s * a, h, 0.27], [s * (a + 2.6), 0.22, 0.27], [s * (a + 2.6), 0.22, -0.27]], glatt('#ccd2d4')); b.feld([[s * (a + 2.6), 0.22, -0.27], [s * (a + 2.6), 0.22, 0.27], [s * (a + 3.3), 0.2, 0.27], [s * (a + 3.3), 0.2, -0.27]], glatt('#ccd2d4'));
      for (const w of [-0.35, 0.35]) b.stab([-s * a, h, w], [-s * (a + 1), -0.1, w], 0.09, ROBINIE); for (let i = 1; i < 6; i++) b.stab([-s * (a + 1 - i / 6), h * i / 6, -0.35], [-s * (a + 1 - i / 6), h * i / 6, 0.35], 0.07, ROBINIE);
    },
    /** Große Spielburg: achteckiger Turm mit hellem Zeltdach und Röhrenrutsche, davor Wehrgang aus Palisaden um einen Hof. u nach Osten, w nach Norden. */
    spielburg(b, d) {
      const h = d.h || 5.2, R = 1.9, [tu, tw] = [2.2, 8.4], K = kreis(8, R, T / 16), c = farbe('#8a6a4b', 'bretter'); K.forEach((p, i) => { const e = K[(i + 1) % 8], q = (k, y) => [tu + k[0], y, tw + k[1]]; b.rund(tu + p[0], tw + p[1], -0.4, h + 2.1, 0.13, 0.11, ROBINIE, 7); for (const [y0, y1] of [[1.9, 2.9], [h, h + 1]]) b.feld([q(p, y0), q(e, y0), q(e, y1), q(p, y1)], c); if (i % 2) b.feld([q(p, 2.9), q(e, 2.9), q(e, h), q(p, h)], c); });
      for (const y of [1.9, h]) K.forEach((p, i) => { const e = K[(i + 1) % 8]; b.feld([[tu, y, tw], [tu + p[0], y, tw + p[1]], [tu + e[0], y, tw + e[1]]], PFOSTEN, 1, 1); }); haube(b, tu, tw, 8, R + 0.65, h + 2, h + 3.8, farbe('#b9c4c8', 'falz'), T / 16);
      let v = null; for (let i = 0; i <= 12; i++) { const t = i / 12, a = 0.35 + t * 1.5, p = [tu + 1.6 + Math.sin(a) * 4.4 - 1.4, h + 0.5 - t * (h + 0.05), tw + 3.6 - Math.cos(a) * 3.4]; if (v) b.stab(v, p, 0.85, glatt('#c9d3d6'), 0.85, 10); v = p; if (i % 4 === 2) b.rund(p[0], p[2], -0.3, p[1] - 0.35, 0.06, 0.06, STAHL, 6); }
      const E = [[-6.4, 5.6], [5.6, 5.6], [5.6, -5.6], [-6.4, -5.6]], g = 1.5; // Wehrgang: Palisaden außen, Bohlen, Ecktürmchen mit Dach
      E.forEach((p, i) => { const e = E[(i + 1) % 4], l = Math.hypot(e[0] - p[0], e[1] - p[1]), n = Math.round(l / 0.27), r = zufall(i + 9), v = [(e[0] - p[0]) / l, (e[1] - p[1]) / l], m = [v[1], -v[0]]; for (let k = 0; k <= n; k++) { const s = l * k / n; if (Math.abs(s - l / 2) < 1.1) continue; b.rund(p[0] + v[0] * s, p[1] + v[1] * s, -0.4, g + 0.75 + r() * 0.25, 0.13, 0.11, k % 3 ? ROBINIE : PFOSTEN, 5); } const f = (s, o) => [p[0] + v[0] * s + m[0] * o, g, p[1] + v[1] * s + m[1] * o]; if (i !== 2) b.feld([f(0, 0), f(l, 0), f(l, 1.3), f(0, 1.3)], PFOSTEN); for (const s of [1.3, l / 2, l - 1.3]) b.rund(f(s, 1.25)[0], f(s, 1.25)[2], -0.3, g + 0.9, 0.09, 0.08, ROBINIE, 6); });
      E.forEach(([u, w], i) => { const U = u - Math.sign(u) * 0.65, W = w - Math.sign(w) * 0.65; for (const s of [-1, 1]) for (const t of [-1, 1]) b.rund(U + s * 0.75, W + t * 0.75, -0.4, 3.5, 0.1, 0.09, ROBINIE, 6); haube(b, U, W, 4, 1.5, 3.4, 4.5, i === 2 ? ROT : c, T / 8); });
      for (const t of [-0.3, 0.3]) b.stab([tu + t, 1.95, tw - R], [tu + t, g + 0.02, 5.4], 0.12, PFOSTEN); for (let k = 0; k < 6; k++) b.kasten(tu - 0.4, tu + 0.4, 1.92 - k * 0.07, 1.98 - k * 0.07, tw - R - 0.2 - k * 0.2, tw - R - 0.02 - k * 0.2, PFOSTEN);
    },
    /** Balancierstrecke: Stämme mit Seilen dazwischen; Punkte in 'linie'. */
    seilparcours(b, d, i, y) { const { q, g } = ortlich(b, d, y), L = d.linie.map(q); L.forEach((p, k) => { const o = g(...p); b.rund(...p, o - 0.4, o + 2, 0.13, 0.1, ROBINIE, 7); if (!k) return; const v = L[k - 1], m = g(...v); seil(b, [v[0], m + 0.45, v[1]], [p[0], o + 0.45, p[1]], 0.08, SEIL, 0.07, 5); seil(b, [v[0], m + 1.7, v[1]], [p[0], o + 1.7, p[1]], 0.15, SEIL, 0.05, 5); if (k % 2) for (let j = 1; j < 6; j++) { const t = j / 6, s = [v[0] + (p[0] - v[0]) * t, v[1] + (p[1] - v[1]) * t], e = m + (o - m) * t; b.stab([s[0], e + 0.42, s[1]], [s[0], e + 1.6, s[1]], 0.03, SEIL, 0.03, 3); } }); },
    /** Kleine offene Spielhütte. */
    spielhuette(b) { for (const u of [-0.95, 0.95]) for (const w of [-0.8, 0.8]) b.kasten(u - 0.06, u + 0.06, -0.3, 1.6, w - 0.06, w + 0.06, ROBINIE); for (const u of [-0.95, 0.95]) b.kasten(u - 0.03, u + 0.03, 0, 1.6, -0.8, 0.8, farbe('#9a7450', 'bretter')); b.kasten(-0.95, 0.95, 0, 1.6, -0.83, -0.77, farbe('#9a7450', 'bretter')); b.dach(2, 1.7, 1.6, 2.3, farbe('#6a5a4c', 'holz'), 0.2); b.kasten(-0.8, 0.8, 0.35, 0.42, -0.7, -0.3, PFOSTEN); },
    /** Bewegungsparcours: 'barren', 'leiter', 'stepper' oder 'rad', dazu eine kleine Tafel. */
    fitness(b, d) {
      const c = glatt('#5b6468'), a = glatt(d.farbe || '#5f9a45'); b.kasten(1.35, 1.75, 0.9, 1.45, -0.8, -0.76, a); b.rund(1.55, -0.78, -0.2, 0.95, 0.03, 0.03, c, 5);
      if (d.geraet === 'barren') for (const w of [-0.3, 0.3]) { for (const u of [-1, 1]) b.rund(u, w, -0.3, 1.25, 0.045, 0.045, c, 7); b.stab([-1.15, 1.25, w], [1.15, 1.25, w], 0.06, a, 0.06, 7); }
      else if (d.geraet === 'leiter') { for (const u of [-1, 1]) for (const w of [-0.4, 0.4]) b.rund(u, w, -0.3, 2.3, 0.05, 0.05, c, 7); for (const w of [-0.4, 0.4]) b.stab([-1, 2.25, w], [1, 2.25, w], 0.07, a); for (let i = 0; i <= 6; i++) b.stab([-1 + i / 3, 2.25, -0.4], [-1 + i / 3, 2.25, 0.4], 0.04, STAHL); }
      else if (d.geraet === 'rad') { b.rund(0, 0, -0.3, 1.5, 0.07, 0.06, c, 8); for (const s of [-1, 1]) { const K = kreis(16, 0.42).map(([p, q]) => [p, 1.25 + q, s * 0.18]); K.forEach((p, i) => b.stab(p, K[(i + 1) % 16], 0.05, a, 0.05, 4)); b.stab(K[0], K[8], 0.035, STAHL); b.stab(K[4], K[12], 0.035, STAHL); } }
      else { b.rund(0, 0, -0.3, 1.45, 0.07, 0.06, c, 8); b.stab([-0.35, 1.4, 0], [0.35, 1.4, 0], 0.05, a); for (const s of [-1, 1]) { b.stab([0, 0.75, 0], [s * 0.4, 0.3, 0.25], 0.06, a); b.kasten(s * 0.4 - 0.12, s * 0.4 + 0.12, 0.26, 0.31, 0.1, 0.45, c); } }
    },
    /** Boulebahn: Kiesfläche liegt als Platz darunter, hier die Einfassung und die Trennbalken. */
    boule(b, d) { const B = d.b / 2, L = d.t / 2, c = PFOSTEN, R = d.rahmen !== false; if (R) for (const u of [-B, 0, B]) b.kasten(u - 0.07, u + 0.07, -0.2, 0.17, -L, L, c); if (R) for (const w of [-L, L]) b.kasten(-B, B, -0.2, 0.17, w - 0.07, w + 0.07, c); const k = glatt('#8f979b'); for (const [u, w] of [[0.8, 1.6], [1.1, 1.9], [0.6, 2.2], [1.3, 1.3]]) b.stein(u, w, 0.12, 0.14, 0.12, k, 2); b.stein(0.95, 1.75, 0.06, 0.1, 0.06, ROT, 2); },
    /** Kneippbecken zum Wassertreten: gemauerter Rand, Wasser, Handlauf in der Mitte und Stufen. */
    kneippbecken(b, d) {
      const B = d.b / 2, Q = d.t / 2, c = glatt('#c6bfb0'), r = 0.4; b.kasten(-B, B, -0.4, 0.3, Q - r, Q, c); b.kasten(-B, B, -0.4, 0.3, -Q, -Q + r, c); b.kasten(-B, -B + r, -0.4, 0.3, -Q, Q, c); b.kasten(B - r, B, -0.4, 0.3, -Q, Q, c); b.feld([[-B + r, 0.17, -Q + r], [B - r, 0.17, -Q + r], [B - r, 0.17, Q - r], [-B + r, 0.17, Q - r]], WASSER);
      const y = 1.15; b.stab([-B + 0.7, y, 0], [B - 1.4, y, 0], 0.05, STAHL, 0.05, 7); for (const u of [-B + 0.7, 0, B - 1.4]) b.rund(u, 0, -0.1, y, 0.025, 0.025, STAHL, 6); for (const w of [-0.7, 0.7]) { b.stab([B - 0.2, 1.15, w], [B - 1.1, 0.9, w], 0.045, STAHL); b.rund(B - 0.2, w, 0.2, 1.15, 0.025, 0.025, STAHL, 6); b.rund(B - 1.1, w, 0, 0.9, 0.025, 0.025, STAHL, 6); } b.kasten(B, B + 0.35, -0.3, 0.15, -0.7, 0.7, c);
    },
  };
}
