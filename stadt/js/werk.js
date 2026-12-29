// Bausteine für Industriewerke: Portalkrane, Kranbahnen, Zementsilos, Förderband, Funkmasten, Baumaschinen, Halden und
// das Plattenlager des Betonwerks BRESPA. Wird von ausflug.js eingebunden; Lage und Maße stehen in data/ausflug.json.
import * as THREE from 'three';

export function werkDinge({ Bau, zufall, holz, glatt, farbe }) {
  const GUMMI = glatt('#1b1c1e'), GRAU = glatt('#8c9296'), HELL = glatt('#c4c8c9'), DUNKEL = glatt('#2a2d30'), GLAS = glatt('#26333c'), SEIL = glatt('#3a3c3e'), BETON = glatt('#c6c3ba'), WEISS = glatt('#eceded'), BLAU = glatt('#23509c');
  const rad = (b, u, w, r, t = 0.5, c = GRAU) => { b.stab([u - t / 2, r, w], [u + t / 2, r, w], r * 2, GUMMI, r * 2, 16); b.stab([u - t / 2 - 0.02, r, w], [u + t / 2 + 0.02, r, w], r * 1.05, c, r * 1.05, 10); };
  const kante = (b, L, d, c, n = 4) => { for (let i = 1; i < L.length; i++) b.stab(L[i - 1], L[i], d, c, d, n); };
  /** Geländer entlang einer Linie auf Höhe y, Punkte [u, w]. */
  const gelaender = (b, L, y, c, zu = false) => {
    const P = zu ? [...L, L[0]] : L; for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.3)); for (const h of [0.55, 1.05]) b.stab([p[0], y + h, p[1]], [q[0], y + h, q[1]], 0.045, c); for (let k = 0; k < n; k++) b.stab([p[0] + (q[0] - p[0]) * k / n, y, p[1] + (q[1] - p[1]) * k / n], [p[0] + (q[0] - p[0]) * k / n, y + 1.05, p[1] + (q[1] - p[1]) * k / n], 0.045, c); }
  };
  const leiter = (b, u, w, y0, y1, c, korb = true, s = 1) => { for (const q of [-0.22, 0.22]) b.stab([u + q, y0, w], [u + q, y1 + 1, w], 0.05, c); for (let y = y0 + 0.3; y < y1; y += 0.35) b.stab([u - 0.22, y, w], [u + 0.22, y, w], 0.03, c); if (korb) for (let y = y0 + 2.4; y < y1 + 1; y += 1.1) kante(b, [[u - 0.22, y, w], [u - 0.38, y, w + 0.35 * s], [u, y, w + 0.7 * s], [u + 0.38, y, w + 0.35 * s], [u + 0.22, y, w]], 0.035, c); };
  /** Fachwerkträger mit rechteckigem Querschnitt von w0 bis w1; B breit, H hoch, Unterkante y. */
  const traeger = (b, w0, w1, y, B, H, c, feld = 2.5) => {
    const n = Math.max(2, Math.round((w1 - w0) / feld)), s = (w1 - w0) / n, u = B / 2;
    for (const q of [-u, u]) { b.stab([q, y, w0], [q, y, w1], 0.26, c); b.stab([q, y + H, w0], [q, y + H, w1], 0.2, c); }
    for (let i = 0; i <= n; i++) { const w = w0 + i * s; for (const q of [-u, u]) b.stab([q, y, w], [q, y + H, w], 0.09, c); for (const h of [y, y + H]) b.stab([-u, h, w], [u, h, w], 0.09, c); if (i < n) { for (const q of [-u, u]) b.stab([q, i % 2 ? y : y + H, w], [q, i % 2 ? y + H : y, w + s], 0.12, c); b.stab([i % 2 ? u : -u, y + H, w], [i % 2 ? -u : u, y + H, w + s], 0.07, c); } }
  };
  /** Haufwerk: unregelmäßiger Kegel. */
  const haufen = (b, u, w, ru, rw, h, c, saat, y0 = -0.4) => {
    const r = zufall(saat), n = 40, m = 12, V = [], ph = [r() * 6.28, r() * 6.28, r() * 6.28], welle = (a, t) => 1 + 0.1 * Math.sin(2 * a + ph[0]) + 0.07 * Math.sin(3 * a + ph[1] + t * 2) + 0.04 * Math.sin(7 * a + ph[2] - t * 3);
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, t = 1 - j / m, k = t * welle(a, t) * (0.985 + r() * 0.03); V.push([u + Math.cos(a) * ru * k, y0 + (h - y0) * (1 - Math.pow(t, 1.25)) * (0.985 + r() * 0.03), w + Math.sin(a) * rw * k]); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, s = 0.95 + r() * 0.08; b.feld([V[j * n + i], V[j * n + k], V[j * n + n + k], V[j * n + n + i]], [c[0] * s, c[1] * s, c[2] * s, c[3]], 1, 1); }
  };
  /** Deckenplatte als Quader entlang w (oder u) mit blauen Verschlusskappen an beiden Enden. */
  const platte = (b, u, y, w, l, laengsU) => { const x = l / 2, q = 0.6, d = 0.26, c = glatt('#dcdad4'); if (laengsU) b.kasten(u - x, u + x, y, y + d, w - q, w + q, c); else b.kasten(u - q, u + q, y, y + d, w - x, w + x, c); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = -0.5 + i * 0.2; if (laengsU) b.kasten(u + s * x - 0.01, u + s * x + 0.01, y + 0.05, y + 0.21, w + t - 0.065, w + t + 0.065, BLAU); else b.kasten(u + t - 0.065, u + t + 0.065, y + 0.05, y + 0.21, w + s * x - 0.01, w + s * x + 0.01, BLAU); } };

  return {
    /** Portalkran. Bezugspunkt = Mitte der einen Schiene; u läuft die Schiene entlang, w quer dazu über das Lager. */
    portalkran(b, d) {
      const c = glatt(d.farbe), H = d.h, B = 2.2, T = 2.1, R = d.radstand / 2, [a0, a1] = d.arm, spuren = [0, d.spur];
      traeger(b, a0, a1, H, B, T, c);
      for (const w of [a0, a1]) { b.kasten(-1.6, 1.6, H - 0.1, H, w - 0.6, w + 0.6, c); gelaender(b, [[-1.6, w - 0.6], [-1.6, w + 0.6], [1.6, w + 0.6], [1.6, w - 0.6]], H, c); }
      // Laufsteg neben dem Träger
      b.kasten(B / 2 + 0.05, B / 2 + 0.85, H + 0.02, H + 0.08, a0, a1, GRAU); gelaender(b, [[B / 2 + 0.85, a0], [B / 2 + 0.85, a1]], H + 0.05, c);
      spuren.forEach((w, i) => {
        const oben = d.portal ? d.portal : H, k = d.portal ? R * 0.62 : 1.3;
        for (const s of [-1, 1]) {
          b.kasten(s * R - 1.7, s * R + 1.7, 0.55, 1.15, w - 0.28, w + 0.28, c); for (const q of [-1.1, 1.1]) { b.stab([s * R + q, 0.45, w - 0.14], [s * R + q, 0.45, w + 0.14], 0.7, DUNKEL, 0.7, 14); } b.kasten(s * R + s * 1.7, s * R + s * 1.95, 0.6, 0.95, w - 0.12, w + 0.12, GUMMI);
          if (d.portal) { // Rahmen, der über den Träger hinausragt: an jedem Fuß eine steile und eine schräge Stütze
            for (const q of [-0.9, 0.9]) { b.stab([s * R, 1.1, w], [s * (R - 1.4), oben, w + q], 0.42, c, 0.32); b.stab([s * R, 1.1, w], [s * k * 0.42, oben, w + q], 0.3, c, 0.24); }
            for (const y of [0.36, 0.66]) { const t = y, u1 = R - 1.4 * t, u2 = R - (R - k * 0.42) * t, h = 1.1 + (oben - 1.1) * t; b.stab([s * u1, h, w + 0.9 * t], [s * u2, h, w + 0.9 * t], 0.14, c); b.stab([s * u1, h, w - 0.9 * t], [s * u2, h, w - 0.9 * t], 0.14, c); }
            b.stab([s * (B / 2), H + T, w], [s * k * 0.42, oben, w], 0.2, c); b.stab([s * (B / 2), H, w], [s * (R - 1.4 * (H - 1.1) / (oben - 1.1)), H, w], 0.34, c);
          } else { // A-Bock, am festen Ende als breiter Rahmen
            const f = i ? 0 : 1.5; for (const q of f ? [-1, 1] : [0]) b.stab([s * R, 1.1, w + q * 0.2], [s * k, H, w + q * f], 0.55, c, 0.42);
            if (f) { b.stab([s * R, 1.1, w], [-s * k * 0.4, H, w], 0.26, c); b.stab([s * (R + k) / 2, (H + 1.1) / 2, w - f / 2], [s * (R + k) / 2, (H + 1.1) / 2, w + f / 2], 0.2, c); }
          }
        }
        if (d.portal) { for (const q of [-0.9, 0.9]) b.stab([-R + 1.4, oben, w + q], [R - 1.4, oben, w + q], 0.34, c); for (const u of [-R + 1.4, 0, R - 1.4]) b.stab([u, oben, w - 0.9], [u, oben, w + 0.9], 0.2, c); }
        else { b.kasten(-1.9, 1.9, H - 0.35, H, w - 1.7, w + 1.7, c); if (!i) { b.kasten(-1.6, 1.6, H - 3.1, H - 0.35, w - 1.4, w + 1.4, glatt(d.haus || d.farbe)); for (const s of [-1, 1]) b.kasten(s * 1.6 - 0.02, s * 1.6 + 0.02, H - 2.2, H - 1.1, w - 0.9, w + 0.9, GLAS); gelaender(b, [[-2.1, w - 1.9], [2.1, w - 1.9], [2.1, w + 1.9], [-2.1, w + 1.9]], H - 3.1, c, true); b.kasten(-2.1, 2.1, H - 3.18, H - 3.1, w - 1.9, w + 1.9, GRAU); } }
        if (i === 0) { leiter(b, R - 0.9, w - 0.5, 1.2, H * 0.45, c, false); }
      });
      // Laufkatzen: Rahmen unter dem Träger, Seile, Traverse, darunter eine Deckenplatte
      for (const z of d.katzen) {
        const w = z.w, y = H - 0.55; b.kasten(-1.9, 1.9, y, y + 0.35, w - 1.7, w - 1.35, c); b.kasten(-1.9, 1.9, y, y + 0.35, w + 1.35, w + 1.7, c); for (const s of [-1, 1]) { b.kasten(s * 1.75 - 0.18, s * 1.75 + 0.18, y, y + 0.35, w - 1.7, w + 1.7, c); for (const q of [-1.5, 1.5]) b.stab([s * 1.1, y + 0.55, w + q - 0.2], [s * 1.1, y + 0.55, w + q + 0.2], 0.4, DUNKEL, 0.4, 10); }
        for (const q of [-0.7, 0.7]) b.stab([-0.7, y + 0.1, w + q], [0.7, y + 0.1, w + q], 0.55, GRAU, 0.55, 12);
        if (z.kabine) { const k = glatt(z.kabine), u = -3.1; b.stab([u, y + 0.2, w - 1], [-1.7, y + 0.2, w - 1], 0.16, c); b.stab([u, y + 0.2, w + 1], [-1.7, y + 0.2, w + 1], 0.16, c); for (const q of [-0.9, 0.9]) b.stab([u, y + 0.2, w + q], [u, y - 0.4, w + q], 0.12, k); b.kasten(u - 1, u + 1, y - 2.9, y - 2.6, w - 1.1, w + 1.1, k); b.kasten(u - 1, u + 1, y - 0.55, y - 0.35, w - 1.15, w + 1.15, k); b.kasten(u - 0.94, u + 0.94, y - 2.6, y - 0.55, w - 1.04, w + 1.04, GLAS); for (const s of [-1, 1]) for (const q of [-1, 1]) b.kasten(u + s * 0.95 - 0.07, u + s * 0.95 + 0.07, y - 2.6, y - 0.5, w + q * 1.05 - 0.07, w + q * 1.05 + 0.07, k); b.kasten(u - 1.02, u + 1.02, y - 2.6, y - 2.15, w - 1.12, w + 1.12, k); gelaender(b, [[u + 1.7, w - 1], [u + 1.7, w + 1]], y - 2.9, k); b.kasten(u + 1, u + 1.7, y - 2.96, y - 2.9, w - 1, w + 1, GRAU); }
        const yT = z.last, la = z.laenge || 9, P = (l, q) => (z.quer ? [q, l] : [l, q]), K = (l0, l1, y0, y1, q0, q1, f) => (z.quer ? b.kasten(q0, q1, y0, y1, l0, l1, f) : b.kasten(l0, l1, y0, y1, q0, q1, f)), G = glatt(z.traverse || '#dd9a1f');
        const gu = z.quer ? 0 : 0, gw = w, S = (l, y0, q) => { const [u, v] = P(l, q); return [gu + u, y0, gw + v]; };
        for (const l of [-0.8, 0.8]) { for (const q of [-0.12, 0.12]) b.stab(S(l, y + 0.1, q), S(l, yT + 2.1, q), 0.035, SEIL); { const [u, v] = P(l, 0); b.kasten(u - 0.17, u + 0.17, yT + 1.75, yT + 2.15, gw + v - 0.17, gw + v + 0.17, glatt('#f0b51d')); } b.stab(S(l, yT + 1.8, 0), S(l, yT + 1.35, 0), 0.06, DUNKEL); }
        const off = (l0, l1, y0, y1, q0, q1, f) => { const [u0, w0] = P(l0, q0), [u1, w1] = P(l1, q1); b.kasten(Math.min(u0, u1), Math.max(u0, u1), y0, y1, gw + Math.min(w0, w1), gw + Math.max(w0, w1), f); };
        off(-2.1, 2.1, yT + 0.95, yT + 1.35, -0.18, 0.18, G); off(-2.4, 2.4, yT + 0.28, yT + 0.46, -0.66, -0.5, G); off(-2.4, 2.4, yT + 0.28, yT + 0.46, 0.5, 0.66, G); for (const l of [-1.8, 0, 1.8]) for (const q of [-0.58, 0.58]) b.stab(S(l, yT + 1, 0), S(l, yT + 0.4, q), 0.09, G);
        if (!z.leer) platte(b, 0, yT, gw, la, !z.quer); K;
      }
      // Stromkabel in Schlaufen am Träger
      const n = Math.round((a1 - a0) / 5); for (let i = 0; i < n; i++) { const w = a0 + (i + 0.5) * (a1 - a0) / n, s = (a1 - a0) / n / 2; let p = null; for (let k = 0; k <= 6; k++) { const t = -1 + k / 3, q = [-B / 2 - 0.25, H - 0.1 - 0.9 * (1 - t * t), w + t * s]; if (p) b.stab(p, q, 0.05, DUNKEL); p = q; } }
      if (d.schild) b.kasten(B / 2 + 0.95, B / 2 + 1, H + 0.35, H + 1.35, d.schild - 2.4, d.schild + 2.4, WEISS);
    },
    /** Kranschiene auf dunklem Schotterstreifen von (x, z) nach 'bis', mit Prellböcken. */
    kranbahn(b, d, i, y) {
      const X = d.bis[0] - d.x, Z = d.bis[1] - d.z, l = Math.hypot(X, Z), n = Math.round(l / 5), ux = X / l, uz = Z / l, x0 = b.x, z0 = b.z, st = glatt(d.farbe || '#8d897f'), sch = glatt('#4c4744'), be = glatt('#a9a59b');
      const P = (s, q, h) => { const x = x0 + ux * s - uz * q, z = z0 + uz * s + ux * q; return [x - b.x, y(x0 + ux * s, z0 + uz * s) + h - b.y, z - b.z]; }, k = new Bau(b.S, b.x, b.y, b.z); k.e = [1, 0]; k.n = [0, 1];
      const F = (a, c) => k.feld(a.map(([u, h, w]) => [u, h, w]), c);
      for (let j = 0; j < n; j++) { const s = l * j / n, e = l * (j + 1) / n; F([P(s, -1.1, 0.14), P(e, -1.1, 0.14), P(e, 1.1, 0.14), P(s, 1.1, 0.14)], st); F([P(s, -1.1, -0.4), P(e, -1.1, -0.4), P(e, -1.1, 0.14), P(s, -1.1, 0.14)], st); F([P(s, 1.1, -0.4), P(e, 1.1, -0.4), P(e, 1.1, 0.14), P(s, 1.1, 0.14)], st); F([P(s, -0.3, 0.17), P(e, -0.3, 0.17), P(e, 0.3, 0.17), P(s, 0.3, 0.17)], be); k.stab(P(s, 0, 0.24), P(e, 0, 0.24), 0.12, sch); }
      for (const s of [0.6, l - 0.6]) { const a = P(s, 0, 0.2), g = glatt('#d9b23a'); k.stab(a, [a[0], a[1] + 1.1, a[2]], 0.35, g); }
    },
    /** Freie Rundsilos mit Kegel: teile = [[x, z, Radius, oben, Zylinder unten, Kegel unten, Rostband?], …] in Szenenmetern. */
    zementsilos(b, d) {
      const O = d.teile, W = glatt('#e3e2dc'), W2 = glatt('#d3d1c8'), ROST = glatt('#b0612f'), ST = glatt('#2f5f9e'), U = (x) => x - d.x, V = (z) => d.z - z, r = zufall(4);
      for (const [x, z, R, h, zu, ku, rost] of O) {
        const u = U(x), w = V(z); b.rund(u, w, ku, zu, 0.28, R, W2, 24); b.rund(u, w, zu, h, R, R, W, 28); for (let y = zu + 2.4; y < h; y += 2.4) b.rund(u, w, y - 0.03, y + 0.03, R + 0.025, R + 0.025, W2, 28); b.rund(u, w, h, h + 0.35, R, R * 0.35, W2, 24); b.rund(u, w, ku - 0.7, ku, 0.24, 0.28, GRAU, 12);
        if (rost) b.rund(u, w, rost[0], rost[1], R + 0.035, R + 0.035, ROST, 28);
        for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + r() * 0.3, l = 2 + r() * (h - zu) * 0.55, q = 0.07 + r() * 0.16, k = R * 1.012, A = [Math.cos(a) * k, Math.sin(a) * k], t = [-Math.sin(a) * q, Math.cos(a) * q]; b.feld([[u + A[0] - t[0], h - l, w + A[1] - t[1]], [u + A[0] + t[0], h - l, w + A[1] + t[1]], [u + A[0] + t[0] * 1.4, h - 0.05, w + A[1] + t[1] * 1.4], [u + A[0] - t[0] * 1.4, h - 0.05, w + A[1] - t[1] * 1.4]], glatt(['#b9b5a9', '#c5c1b5', '#a9a598'][i % 3])); }
        for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; b.stab([u + Math.cos(a) * R * 0.96, d.boden, w + Math.sin(a) * R * 0.96], [u + Math.cos(a) * R * 0.96, zu + 0.6, w + Math.sin(a) * R * 0.96], 0.22, ST); const c = a + Math.PI / 2; b.stab([u + Math.cos(a) * R * 0.96, d.boden + 0.2, w + Math.sin(a) * R * 0.96], [u + Math.cos(c) * R * 0.96, zu, w + Math.sin(c) * R * 0.96], 0.09, ST); }
      }
      for (const [x0, x1, z0, z1, y, dicke] of d.buehnen) { const u0 = U(x0), u1 = U(x1), w0 = V(z1), w1 = V(z0); b.kasten(u0, u1, y - (dicke || 0.12), y, w0, w1, dicke ? ST : GRAU); gelaender(b, [[u0, w0], [u1, w0], [u1, w1], [u0, w1]], y, dicke ? ST : HELL, true); }
      for (const [x, z, y0, y1, s] of d.leitern || []) leiter(b, U(x), V(z), y0, y1, HELL, true, s || 1);
      for (const [x, z, q, y0, y1, f] of d.filter || []) { const u = U(x), w = V(z); b.kasten(u - q, u + q, y0, y1, w - q, w + q, glatt(f || '#c9cccb')); b.rund(u, w, y1, y1 + 0.35, 0.16, 0.16, GRAU, 8); }
      for (const [x, z, y0, y1] of d.rohre || []) b.stab([U(x), y0, V(z)], [U(x), y1, V(z)], 0.13, HELL, 0.13, 8);
    },
    /** Stahltreppe im Zickzack: l = Lauflänge, n Läufe bis zur Höhe h. */
    treppenturm(b, d) {
      const c = glatt(d.farbe || '#2f5f9e'), l = d.l || 3.2, n = d.n || 4, s = d.h / n, B = 0.9;
      for (const u of [-l / 2 - 0.9, l / 2 + 0.9]) for (const w of [0, 2 * B + 0.15]) b.stab([u, -0.3, w], [u, d.h + 1.05, w], 0.14, c);
      for (let i = 0; i < n; i++) { const v = i % 2, w0 = v ? B + 0.15 : 0, a = v ? l / 2 : -l / 2, e = -a, y = i * s; for (const w of [w0, w0 + B]) { b.stab([a, y, w], [e, y + s, w], 0.16, c); b.stab([a, y + 1, w], [e, y + s + 1, w], 0.045, c); for (let k = 0; k <= 3; k++) b.stab([a + (e - a) * k / 3, y + s * k / 3, w], [a + (e - a) * k / 3, y + s * k / 3 + 1, w], 0.04, c); } const m = Math.round(s / 0.2); for (let k = 0; k < m; k++) { const u = a + (e - a) * (k + 0.5) / m, h = y + s * (k + 1) / m; b.kasten(u - 0.14, u + 0.14, h - 0.04, h, w0, w0 + B, GRAU); }
        const q = Math.sign(e); b.kasten(Math.min(e, e + q * 0.9), Math.max(e, e + q * 0.9), y + s - 0.08, y + s, 0, 2 * B + 0.15, GRAU); gelaender(b, [[e, 0], [e + q * 0.9, 0], [e + q * 0.9, 2 * B + 0.15], [e, 2 * B + 0.15]], y + s, c); }
    },
    /** Schräges Förderband von (x, z) nach 'bis' [x, z, Höhe], mit Gitterträger, Haube und Böcken. */
    foerderband(b, d) {
      const X = d.bis[0] - d.x, Z = d.bis[1] - d.z, l = Math.hypot(X, Z), k = new Bau(b.S, b.x, b.y, b.z); k.n = [X / l, Z / l]; k.e = [-k.n[1], k.n[0]]; const h0 = d.h0 ?? 0.8, H = d.bis[2], y = (w) => h0 + (H - h0) * w / l, c = glatt(d.farbe || '#6d5a4d'), g = glatt(d.gestell || '#7b7f80'), n = Math.round(l / 2.2), B = 0.6;
      for (const s of [-1, 1]) { k.stab([s * B, y(0), 0], [s * B, H, l], 0.14, g); k.stab([s * B, y(0) + 1.1, 0], [s * B, H + 1.1, l], 0.1, g); }
      for (let i = 0; i <= n; i++) { const w = l * i / n, v = l * (i + 1) / n; for (const s of [-1, 1]) { k.stab([s * B, y(w), w], [s * B, y(w) + 1.1, w], 0.07, g); if (i < n) k.stab([s * B, y(w) + (i % 2 ? 1.1 : 0), w], [s * B, y(v) + (i % 2 ? 0 : 1.1), v], 0.06, g); } if (i < n) { k.feld([[-0.5, y(w) + 0.25, w], [0.5, y(w) + 0.25, w], [0.5, y(v) + 0.25, v], [-0.5, y(v) + 0.25, v]], GUMMI, 1, 1);
          const D = [[-0.62, 0.5], [-0.45, 1.05], [0, 1.28], [0.45, 1.05], [0.62, 0.5]]; for (let j = 1; j < 5; j++) k.feld([[D[j - 1][0], y(w) + D[j - 1][1], w], [D[j][0], y(w) + D[j][1], w], [D[j][0], y(v) + D[j][1], v], [D[j - 1][0], y(v) + D[j - 1][1], v]], c, 1, 1); } }
      for (const w of d.boecke || []) { const q = 0.9 + y(w) * 0.13; for (const s of [-1, 1]) { k.stab([s * q, -0.5, w], [s * B, y(w), w], 0.24, g); k.stab([s * q, -0.5, w + 1.6], [s * B, y(w + 1.6), w + 1.6], 0.24, g); for (let j = 1; j < 4; j++) { const t = j / 4, u = q + (B - q) * t; k.stab([s * u, y(w) * t, w], [s * u, y(w) * t, w + 1.6], 0.1, g); if (s > 0) { k.stab([-u, y(w) * t, w], [u, y(w) * t, w], 0.12, g); const t2 = (j - 1) / 4, u2 = q + (B - q) * t2; k.stab([-u2, y(w) * t2, w], [u, y(w) * t, w], 0.08, g); } } } }
      k.kasten(-1.1, 1.1, H - 0.4, H + 1.8, l - 1.2, l + 1, g);
      // Aufgabetrichter am unteren Ende
      k.kasten(-1.9, 1.9, -0.4, 1.0, -3.4, 0.6, glatt('#a8a39a')); for (const [p, q] of [[[-1.9, -3.4], [-1.9, 0.6]], [[-1.9, 0.6], [1.9, 0.6]], [[1.9, 0.6], [1.9, -3.4]], [[1.9, -3.4], [-1.9, -3.4]]]) { const m = (a) => [a[0] * 1.25, 2.4, -1.4 + (a[1] + 1.4) * 1.25]; k.feld([[p[0], 1, p[1]], [q[0], 1, q[1]], m(q), m(p)], c, 2, 1); } haufen(k, 0, -1.4, 2, 2, 2.7, glatt('#b9ab90'), 5, 1.6);
    },
    /** Freistehender Gittermast mit Antennen. */
    gittermast(b, d) {
      const H = d.h, c = glatt(d.farbe || '#8f8a86'), n = Math.round(H / 2.4), br = (y) => (d.b0 || 1.7) + ((d.b1 || 0.7) - (d.b0 || 1.7)) * y / H, E = [[1, 1], [1, -1], [-1, -1], [-1, 1]], p = (i, y) => [E[i % 4][0] * br(y) / 2, y, E[i % 4][1] * br(y) / 2];
      for (let j = 0; j < n; j++) { const y = H * j / n, v = H * (j + 1) / n; for (let i = 0; i < 4; i++) { b.stab(p(i, y), p(i, v), 0.12, c); b.stab(p(i, y), p(i + 1, v), 0.06, c); b.stab(p(i, v), p(i + 1, v), 0.06, c); } }
      b.kasten(-1.2, 1.2, -0.4, 0.3, -1.2, 1.2, BETON); for (const y of d.buehnen || [H - 6]) { b.kasten(-1.3, 1.3, y - 0.06, y, -1.3, 1.3, GRAU); gelaender(b, [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]], y, c, true); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.stab([Math.cos(a) * 1.5, y + 0.1, Math.sin(a) * 1.5], [Math.cos(a) * 1.5, y + 2.3, Math.sin(a) * 1.5], 0.28, HELL); } }
      b.stab([0.9, H * 0.72, 0], [1.15, H * 0.72, 0.1], 1.2, WEISS, 1.2, 14); b.stab([0, H, 0], [0, H + 3.5, 0], 0.1, c); b.stab([0.3, H, 0.3], [0.3, H + 2, 0.3], 0.06, HELL);
    },
    /** Dünner Stahlschornstein auf dem Dach. */
    schlot(b, d) { const c = glatt(d.farbe || '#6a4a3d'), R = d.radius || 0.45; b.rund(0, 0, 0, d.h, R, R, c, 16); for (let y = 4; y < d.h; y += 5) b.rund(0, 0, y, y + 0.12, R + 0.06, R + 0.06, glatt('#54392f'), 16); b.kasten(-0.9, 0.9, -0.1, 0.5, -0.9, 0.9, GRAU); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.stab([0, d.h * 0.62, 0], [Math.cos(a) * 9, 0, Math.sin(a) * 9], 0.03, SEIL); } },
    /** Radlader, Schaufel vorn. */
    radlader(b, d) {
      const g = glatt(d.farbe || '#e5a823'); for (const w of [-1.65, 1.65]) for (const s of [-1, 1]) rad(b, s * 1.05, w, 0.82, 0.62, g);
      b.kasten(-0.75, 0.75, 0.75, 1.3, -2.7, 1.9, DUNKEL); b.kasten(-1.1, 1.1, 1.3, 2.15, -3.3, -0.9, g); b.kasten(-1.15, 1.15, 0.95, 1.5, -3.5, -2.8, g); b.kasten(-0.85, 0.85, 1.55, 2.0, -3.32, -3.28, DUNKEL); b.kasten(-0.75, 0.75, 1.3, 1.7, 0.5, 2.0, g);
      b.kasten(-0.75, 0.75, 1.5, 1.95, -0.9, 0.5, g); b.kasten(-0.72, 0.72, 1.95, 3.2, -0.85, 0.45, GLAS); for (const s of [-1, 1]) for (const w of [-0.85, 0.45]) b.kasten(s * 0.72 - 0.05, s * 0.72 + 0.05, 1.9, 3.2, w - 0.05, w + 0.05, DUNKEL); b.kasten(-0.85, 0.85, 3.2, 3.33, -1, 0.6, g);
      for (const s of [-1, 1]) { b.stab([s * 0.5, 1.75, 1.0], [s * 0.5, 0.75, 3.2], 0.26, g); b.stab([s * 0.95, 0.95, -1.3], [s * 0.95, 1.55, -1.3], 0.08, DUNKEL); } b.stab([0, 1.6, 1.2], [0, 1.2, 3.1], 0.14, HELL);
      const P = [[3.1, 1.35], [3.05, 0.35], [3.35, 0.08], [4.35, 0.05]]; for (let i = 1; i < 4; i++) b.feld([[-1.45, P[i - 1][1], P[i - 1][0]], [1.45, P[i - 1][1], P[i - 1][0]], [1.45, P[i][1], P[i][0]], [-1.45, P[i][1], P[i][0]]], g); for (const s of [-1.45, 1.45]) b.feld([[s, 1.35, 3.1], [s, 0.35, 3.05], [s, 0.08, 3.35], [s, 0.05, 4.35]], g); if (d.voll) haufen(b, 0, 3.6, 1.35, 0.7, 1.3, glatt('#b9ab90'), 8, 0.2);
    },
    /** Gabelstapler; gross = Schwerlaststapler mit Platten auf der Gabel. */
    stapler(b, d) {
      const s = d.gross ? 1.75 : 1, g = glatt(d.farbe || '#c5282b'), k = glatt(d.bock || '#2b2e31'), S = (v) => v.map((q) => q * s), K = (a, c) => b.kasten(...S(a), c); for (const q of [-1, 1]) { rad(b, q * 0.55 * s, 0.85 * s, 0.36 * s, 0.28 * s, g); rad(b, q * 0.5 * s, -0.8 * s, 0.3 * s, 0.24 * s, g); }
      K([-0.6, 0.6, 0.3, 0.95, -1.2, 0.65], g); K([-0.55, 0.55, 0.45, 1.2, -1.45, -0.75], k); for (const q of [-0.52, 0.52]) { b.stab(S([q, 0.95, 0.6]), S([q, 2.15, 0.35]), 0.08 * s, k); b.stab(S([q, 1.2, -0.95]), S([q, 2.15, -0.7]), 0.08 * s, k); } K([-0.6, 0.6, 2.13, 2.2, -0.8, 0.45], k); K([-0.25, 0.25, 1, 1.45, -0.5, -0.1], DUNKEL); if (d.gross) K([-0.5, 0.5, 0.95, 2.1, -0.65, 0.35], GLAS);
      for (const q of [-0.32, 0.32]) K([q - 0.06, q + 0.06, 0.1, d.gross ? 2.4 : 2.7, 1.1, 1.22], k); for (const y of [0.35, 1.3, 2.3]) K([-0.36, 0.36, y, y + 0.08, 1.12, 1.2], k); const f = d.hub ?? 0.12; for (const q of [-0.28, 0.28]) K([q - 0.06, q + 0.06, f, f + 0.05, 1.22, 2.3], DUNKEL);
      if (d.last) for (let i = 0; i < d.last; i++) platte(b, 0, (f + 0.05) * s + i * 0.31, 1.85 * s, d.laenge || 9, true);
    },
    /** Lkw mit Abrollmulde. */
    abroller(b, d) {
      const g = glatt(d.farbe || '#e2701f'), m = glatt(d.mulde || '#c24a22'); for (const w of [2.6, -1.4, -2.75]) for (const s of [-1, 1]) rad(b, s * 1.02, w, 0.5, w > 0 ? 0.32 : 0.55, HELL); b.kasten(-0.45, 0.45, 0.6, 0.95, -3.9, 3.4, DUNKEL); b.kasten(-1.2, 1.2, 0.55, 1.75, 1.85, 3.85, g); b.kasten(-1.18, 1.18, 1.75, 2.75, 1.85, 3.7, GLAS); b.kasten(-1.2, 1.2, 2.75, 2.95, 1.85, 3.75, g); for (const s of [-1, 1]) { b.kasten(s * 1.16 - 0.05, s * 1.16 + 0.05, 1.75, 2.8, 1.85, 2.15, g); b.kasten(s * 1.12 - 0.05, s * 1.12 + 0.05, 1.75, 2.8, 3.6, 3.75, g); b.kasten(s * 1.0 - 0.18, s * 1.0 + 0.18, 0.85, 1.05, 3.85, 3.88, WEISS); } b.kasten(-0.9, 0.9, 1.15, 1.6, 3.85, 3.88, DUNKEL);
      if (d.leer) { b.stab([0, 1.1, -2.6], [0, 1.5, 0.6], 0.3, DUNKEL); b.stab([0, 1.5, 0.6], [0, 2.7, 1.3], 0.25, DUNKEL); } else { for (const s of [-1, 1]) b.kasten(s * 1.18 - 0.05, s * 1.18 + 0.05, 1.15, 2.35, -4, 1.5, m); b.kasten(-1.2, 1.2, 1.1, 1.2, -4, 1.5, m); for (const w of [-4, 1.45]) b.kasten(-1.2, 1.2, 1.15, 2.35, w, w + 0.07, m); for (let w = -3.6; w < 1.4; w += 0.9) for (const s of [-1, 1]) b.kasten(s * 1.26 - 0.04, s * 1.26 + 0.04, 1.2, 2.35, w - 0.05, w + 0.05, m); }
    },
    /** Offener Abrollcontainer. */
    abrollmulde(b, d) { const m = glatt(d.farbe || '#c24a22'), l = (d.l || 5.6) / 2, h = d.h || 1.25; b.kasten(-1.2, 1.2, 0.12, 0.25, -l, l, m); for (const s of [-1, 1]) { b.kasten(s * 1.18 - 0.05, s * 1.18 + 0.05, 0.2, h, -l, l, m); b.kasten(s * 1.2 - 0.09, s * 1.2 + 0.09, h - 0.1, h, -l, l, m); for (let w = -l + 0.1; w <= l; w += (2 * l - 0.2) / 6) b.kasten(s * 1.26 - 0.05, s * 1.26 + 0.05, 0.2, h, w - 0.05, w + 0.05, m); b.kasten(-1.2, 1.2, 0.2, h, s * l - 0.04, s * l + 0.04, m); b.stab([-0.9, 0.12, s * l * 0.8], [0.9, 0.12, s * l * 0.8], 0.24, DUNKEL, 0.24, 8); } if (d.voll) haufen(b, 0, 0, 1.1, l * 0.92, h + 0.35, glatt(d.fuellung || '#b7b3a9'), d.saat || 3, 0.4); },
    /** Gelbe Stahltraversen, nebeneinander auf Hölzern gelagert. */
    traversen(b, d) { const g = glatt(d.farbe || '#dba02a'), n = d.n || 3, l = (d.l || 7) / 2; for (const u of [-l * 0.7, l * 0.7]) b.kasten(u - 0.1, u + 0.1, -0.1, 0.16, -n * 0.45, n * 0.45, holz('#7c6a55')); for (let i = 0; i < n; i++) { const w = (i - (n - 1) / 2) * 0.9; for (const y of [0.16, 0.46]) b.kasten(-l, l, y, y + 0.07, w - 0.15, w + 0.15, g); b.kasten(-l, l, 0.2, 0.5, w - 0.03, w + 0.03, g); for (const u of [-l * 0.85, 0, l * 0.85]) { b.kasten(u - 0.08, u + 0.08, 0.16, 0.95, w - 0.3, w + 0.3, g); } } },
    halde(b, d) { haufen(b, 0, 0, d.rx, d.rz, d.h, glatt(d.farbe || '#b9ab90'), d.saat || 1, d.y0 ?? -0.6); const r = zufall(d.saat || 1); for (let i = 0; i < (d.brocken || 0); i++) { const a = r() * 6.28, k = 0.75 + r() * 0.4, s = 0.3 + r() * 0.8; b.stein(Math.cos(a) * d.rx * k, Math.sin(a) * d.rz * k, s * 1.4, s * 0.6, s, glatt(['#c9c6bd', '#b8b4aa', '#d6d4cc'][i % 3]), i); } },
    /** Bruch: ausgemusterte Deckenplatten, kreuz und quer entlang der Linie 'bis' gekippt. */
    bruch(b, d, i, y) {
      const r = zufall(d.saat || 9), X = d.bis[0] - d.x, Z = d.bis[1] - d.z, l = Math.hypot(X, Z), c = [['#d9d7d0', '#c9c6bd', '#e2e0da', '#bdb9af'].map(glatt)][0];
      for (let j = 0; j < d.n; j++) { const s = r() * l, q = (r() - 0.5) * d.b, x = b.x + X / l * s - Z / l * q, z = b.z + Z / l * s + X / l * q, h = y(x, z), k = new Bau(b.S, x, h + r() * d.hoch * (1 - Math.abs(q) / d.b * 1.4), z, r() * 360), L = 1.2 + r() * 3.4, t = (r() - 0.35) * 0.9, B = 0.35 + r() * 0.28, D = 0.2, e = [Math.cos(t), Math.sin(t)], p = (u, v, w) => [w * B, u * e[1] + v * e[0] + 0.15, u * e[0] - v * e[1]], f = c[j % 4];
        const Q = [[-L / 2, -1], [L / 2, -1], [L / 2, 1], [-L / 2, 1]]; k.feld(Q.map(([u, w]) => p(u, D, w)), f); for (let m = 0; m < 4; m++) { const [a, e2] = [Q[m], Q[(m + 1) % 4]]; k.feld([p(a[0], 0, a[1]), p(e2[0], 0, e2[1]), p(e2[0], D, e2[1]), p(a[0], D, a[1])], f); } if (j % 5 === 0) for (let m = 0; m < 3; m++) k.stab(p(L / 2, 0.1, -0.6 + m * 0.6), p(L / 2 + 0.5 + r() * 0.5, 0.1 + r() * 0.3, -0.6 + m * 0.6), 0.03, glatt('#7a4a35')); }
    },
    /** Liegender Tank mit gewölbten Enden auf Betonfüßen, Achse in w. */
    liegetank(b, d) { const R = d.radius || 1.45, L = d.l / 2, y = R + 0.45, c = glatt(d.farbe || '#dfe0dc'); b.stab([0, y, -L + 0.7], [0, y, L - 0.7], R * 2, c, R * 2, 28); for (const s of [-1, 1]) for (const [a, r0, e, r1] of [[0.7, 1, 0.3, 0.84], [0.3, 0.84, 0.08, 0.55], [0.08, 0.55, 0, 0.15]]) b.stab([0, y, s * (L - a)], [0, y, s * (L - e)], R * 2 * r0, c, R * 2 * r1, 28); for (const w of [-L * 0.6, L * 0.6]) b.kasten(-R * 0.85, R * 0.85, -0.3, 0.95, w - 0.3, w + 0.3, BETON); for (const w of [-L * 0.5, 0, L * 0.5]) b.rund(0, w, y + R - 0.1, y + R + 0.35, 0.3, 0.3, GRAU, 12); gelaender(b, [[0.45, -L + 1], [0.45, L - 1]], y + R - 0.1, GRAU); for (const s of [-1, 1]) if (d.band) b.kasten(s * R - 0.02, s * R + 0.02, y - 0.3, y + 0.3, d.band - 2.2, d.band + 2.2, glatt('#e9e9e6')); },
    /** Blauer achteckiger Kunststofftank mit Zapfschrank, daneben die überdachte Zapfsäule. */
    tankstelle(b) { const c = glatt('#1f5fb4'), k = glatt('#e8e2c4'), h = glatt('#d8d2b0'); b.rund(0, 0, -0.2, 3.0, 1.55, 1.55, c, 8); for (const y of [0.9, 1.7, 2.5]) b.rund(0, 0, y, y + 0.06, 1.58, 1.58, glatt('#1a529e'), 8); b.rund(0, 0, 3.0, 3.35, 1.55, 0.7, c, 8); b.kasten(-0.55, 0.55, 1.2, 2.5, 1.45, 1.75, c); b.kasten(-0.42, 0.42, 1.35, 2.35, 1.74, 1.77, k);
      const U = -5.2, V = 1.5; for (const u of [U - 2.4, U + 2.4]) { for (const w of [V - 1, V + 1]) b.stab([u, -0.2, w], [u, 2.9, w], 0.09, GRAU); b.kasten(u - 0.02, u + 0.02, 0.35, 2.75, V - 0.95, V + 0.95, h); } b.kasten(U - 2.4, U + 2.4, 0.35, 2.75, V - 1.02, V - 0.98, h); b.kasten(U - 2.6, U + 2.6, 2.85, 2.95, V - 1.2, V + 1.3, glatt('#d9dcd9')); for (const [u, f] of [[U - 1.2, '#3b3f42'], [U + 0.6, '#a9adae']]) { b.kasten(u - 0.42, u + 0.42, 0, 1.95, V - 0.7, V - 0.1, glatt(f)); b.kasten(u - 0.3, u + 0.3, 1.25, 1.7, V - 0.1, V - 0.08, WEISS); kante(b, [[u + 0.42, 1.2, V - 0.3], [u + 0.65, 0.5, V], [u + 0.55, 0.25, V + 0.1], [u + 0.48, 1.0, V - 0.2]], 0.05, GUMMI); } b.kasten(U + 1.2, U + 2.1, 0, 0.75, V - 0.6, V + 0.1, glatt('#3f7a4a')); b.kasten(U - 1.45, U - 0.95, 0.6, 1.05, V - 0.1, V - 0.07, glatt('#c22b2b')); },
    /** Hohe Straßenlampe mit geschwungenem Mast. */
    bogenlampe(b, d) { const H = d.h || 9, c = glatt('#8e9597'); let p = [0, H * 0.72, 0]; b.rund(0, 0, -0.3, H * 0.72, 0.11, 0.07, c, 10); for (let i = 1; i <= 8; i++) { const a = i / 8 * 1.45, q = [0, H * 0.72 + Math.sin(a) * H * 0.28, (1 - Math.cos(a)) * H * 0.3]; b.stab(p, q, 0.12, c); p = q; } b.kasten(-0.16, 0.16, p[1] - 0.05, p[1] + 0.1, p[2] - 0.05, p[2] + 0.85, glatt('#6d7376')); b.kasten(-0.12, 0.12, p[1] - 0.07, p[1] - 0.05, p[2] + 0.1, p[2] + 0.75, glatt('#f1ecd8')); },
    /** Flutlichtmast mit vier Strahlern. */
    flutlicht(b, d) { const H = d.h || 16; b.rund(0, 0, -0.3, H, 0.16, 0.08, HELL, 10); b.stab([-1.1, H, 0], [1.1, H, 0], 0.09, HELL); for (const u of [-1, -0.4, 0.4, 1]) { b.stab([u, H, 0], [u, H + 0.25, 0.1], 0.06, HELL); b.kasten(u - 0.24, u + 0.24, H + 0.15, H + 0.5, 0.1, 0.3, GRAU); b.kasten(u - 0.2, u + 0.2, H + 0.18, H + 0.46, 0.3, 0.31, glatt('#f3efdf')); } },
    /** Lagerplatznummern auf weißen Pfosten (Ziffern aus sieben Strichen). */
    nummern(b, d, i, y) {
      const X = d.bis[0] - d.x, Z = d.bis[1] - d.z, S7 = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'], F = [[-1, 1, 2, 0], [-1, 1, 1, 1], [1, 1, 1, 1], [-1, 0, 2, 0], [-1, 0, 1, 1], [1, 0, 1, 1], [-1, -1, 2, 0]];
      for (let j = 0; j < d.n; j++) { const x = b.x + X * j / (d.n - 1), z = b.z + Z * j / (d.n - 1), k = new Bau(b.S, x, y(x, z), z, d.r || 0); k.kasten(-0.07, 0.07, -0.3, 1.55, -0.05, 0.05, WEISS); k.kasten(-0.2, 0.2, 1.3, 1.75, -0.02, 0.02, WEISS); const t = String(d.von + j * d.schritt);
        for (const s of [-1, 1]) [...t].forEach((q, m) => { const u0 = ((m - (t.length - 1) / 2) * 0.17), v = s * 0.024; [...S7[+q]].forEach((an, g) => { if (an !== '1') return; const [a, h, L, steht] = F[g], u = u0 + a * 0.05, yy = 1.525 + h * 0.13; const [l, r2, o, e] = steht ? [u - 0.013, u + 0.013, yy - 0.13, yy] : [u0 - 0.05, u0 + 0.05, yy - 0.013, yy + 0.013]; k.feld([[-l * s, o, v], [-r2 * s, o, v], [-r2 * s, e, v], [-l * s, e, v]], DUNKEL); }); }); }
    },
    /** Farbige Bodenmarkierung, die dem Gelände folgt: b quer, t tief, weißer Rand. */
    bodenfeld(b, d, i, y) { const n = Math.ceil(d.b / 1.25), m = Math.ceil(d.t / 1.25), c = glatt(d.farbe), H = (u, w, h) => { const p = b.p(u, 0, w); return [u, y(p[0], p[2]) - b.y + h, w]; }; const F = (u0, u1, w0, w1, f, h) => b.feld([H(u0, w1, h), H(u1, w1, h), H(u1, w0, h), H(u0, w0, h)], f, 1, 1);
      for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) F(-d.b / 2 + d.b * j / n, -d.b / 2 + d.b * (j + 1) / n, -d.t / 2 + d.t * k / m, -d.t / 2 + d.t * (k + 1) / m, c, 0.19); for (let j = 0; j < n; j++) for (const s of [-1, 1]) F(-d.b / 2 + d.b * j / n, -d.b / 2 + d.b * (j + 1) / n, s * d.t / 2 - 0.06, s * d.t / 2 + 0.06, WEISS, 0.2); for (let k = 0; k < m; k++) for (const s of [-1, 0, 1]) F(s * d.b / 2 - 0.06, s * d.b / 2 + 0.06, -d.t / 2 + d.t * k / m, -d.t / 2 + d.t * (k + 1) / m, WEISS, 0.2); },
    /** Schüttgutbox aus Betonwänden, nach vorn offen. */
    box(b, d) { const u = d.b / 2, t = d.t / 2; for (const s of d.waende || [-1, 1]) b.kasten(s * u - 0.2, s * u + 0.2, -0.4, d.h, -t, t, BETON); b.kasten(-u, u, -0.4, d.h, -t - 0.2, -t + 0.2, BETON); if (d.voll) haufen(b, 0, -t * 0.25, u * 0.95, t * 1.0, d.voll, glatt(d.farbe || '#b3a78f'), d.saat || 2); },
    /** Werkstor-Schild: weiße Tafel auf zwei Pfosten. */
    wegtafel(b, d) { for (const u of [-0.62, 0.62]) b.kasten(u - 0.07, u + 0.07, -0.3, 3.1, -0.07, 0.07, WEISS); b.kasten(-0.62, 0.62, 1.1, 3.1, -0.05, 0.05, WEISS); b.kasten(-0.42, 0.42, 1.5, 1.52, 0.05, 0.06, GRAU); for (const [u, f] of [[-0.25, '#8b9196'], [0.25, '#50606e']]) b.kasten(u - 0.12, u + 0.12, 1.95, 2.2, 0.05, 0.06, glatt(f)); void d; },
  };
}

/** Linien: hoher Maschendrahtzaun mit dunklen Pfosten und Übersteigschutz. */
export function werkLinien({ Bau, glatt }) {
  return {
    maschendraht(S, L, y, d) {
      const c = glatt(d.farbe || '#4a4b49'), g = glatt(d.draht || '#8f9691'), H = d.h || 2, b = new Bau(S, 0, 0, 0); b.e = [1, 0]; b.n = [0, 1];
      for (let i = 1; i < L.length; i++) { const [a, e] = [L[i - 1], L[i]], l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(l / 3)), q = (t, h) => { const x = a[0] + (e[0] - a[0]) * t, z = a[1] + (e[1] - a[1]) * t; return [x, y(x, z) + h, z]; };
        for (let k = 0; k < n; k++) { const t = k / n, u = (k + 1) / n; b.stab(q(t, -0.4), q(t, H + 0.12), 0.09, c); for (const h of [0.08, H * 0.5, H]) b.stab(q(t, h), q(u, h), 0.022, g); for (let j = 0; j < 6; j++) { const v = t + (u - t) * j / 6, w = t + (u - t) * (j + 1) / 6; b.stab(q(v, 0.08), q(w, H), 0.012, g); b.stab(q(w, 0.08), q(v, H), 0.012, g); } } b.stab(q(1, -0.4), q(1, H + 0.12), 0.09, c); }
    },
  };
}

// ---------------------------------------------------------------- Plattenlager
/** Stirnseite einer Spannbeton-Hohlplatte: rauer Beton, ovale Löcher mit blauen Verschlusskappen. */
function stirnbild(zufall) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'), r = zufall(3); g.fillStyle = '#cfccc4'; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 900; i++) { const v = 150 + r() * 90; g.fillStyle = `rgb(${v},${v * 0.97},${v * 0.9})`; g.fillRect(r() * 512, r() * 128, 1 + r() * 4, 1 + r() * 3); }
  for (let i = 0; i < 7; i++) { const x = 44 + i * 70.7, y = 62; g.fillStyle = '#17336f'; g.beginPath(); g.ellipse(x, y, 25, 40, 0, 0, 7); g.fill(); g.strokeStyle = '#1d55c4'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#1b4cae'; g.beginPath(); g.ellipse(x, y + 4, 15, 26, 0, 0, 7); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(x - 24, y); g.lineTo(x + 24, y); g.moveTo(x, y - 39); g.lineTo(x, y - 20); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let stirn = null;
/** Alle Stapel einer Kachel in drei Netzen: Platten, Stirnseiten, Lagerhölzer. L = [[x, z, Länge, Platten nebeneinander, Winkel, Lagen, Dicke in cm], …]. */
export function plattenlager(o, L, y, { Netz, zufall, glatt, holz, haus }) {
  const S = new Netz(), H = new Netz(), P = [], N = [], U = [], I = []; stirn ||= new THREE.MeshStandardMaterial({ map: stirnbild(zufall), roughness: 0.92 });
  L.forEach(([gx, gz, l, breit, w, lagen, dick], nr) => {
    const x = gx - o.t.x, z = gz - o.t.z, a = w * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), r = zufall(nr * 131 + 7), d = dick / 100, y0 = Math.max(y(x, z), y(x + c * l * 0.45, z + s * l * 0.45), y(x - c * l * 0.45, z - s * l * 0.45)), B = 1.2, ton = 0.92 + r() * 0.1;
    const p = (u, h, v) => [x + u * c - v * s, y0 + h, z + u * s + v * c], uv = (a1, b1) => [[0, 0], [a1, 0], [a1, b1], [0, b1]];
    for (let n = 0; n < breit; n++) { const v0 = (n - (breit - 1) / 2) * (B + 0.05), hier = Math.max(1, lagen - (breit > 1 && r() < 0.25 ? 1 : 0)); let h = 0.12;
      for (let k = 0; k < hier; k++) {
        const e = l / 2 - (k ? r() * 0.25 : 0), q = (r() - 0.5) * 0.1, u0 = -e + q, u1 = e + q, v1 = v0 - B / 2 + (r() - 0.5) * 0.05, v2 = v1 + B, h1 = h + d, f = ton * (0.94 + r() * 0.1), C = glatt('#dad8d1').map((m, i) => (i < 3 ? m * f : m)), D = C.map((m, i) => (i < 3 ? m * 0.93 : m));
        S.flaeche([p(u0, h, v2), p(u1, h, v2), p(u1, h1, v2), p(u0, h1, v2)], uv(l, d), D); S.flaeche([p(u1, h, v1), p(u0, h, v1), p(u0, h1, v1), p(u1, h1, v1)], uv(l, d), D); S.flaeche([p(u0, h1, v2), p(u1, h1, v2), p(u1, h1, v1), p(u0, h1, v1)], uv(l, B), C);
        for (const [Q, sn] of [[[p(u1, h, v2), p(u1, h, v1), p(u1, h1, v1), p(u1, h1, v2)], 1], [[p(u0, h, v1), p(u0, h, v2), p(u0, h1, v2), p(u0, h1, v1)], -1]]) { const j = P.length / 3; Q.forEach((m, i) => { P.push(...m); N.push(sn * c, 0, sn * s); U.push([0, 1, 1, 0][i], [0, 0, 1, 1][i]); }); I.push(j, j + 1, j + 2, j, j + 2, j + 3); }
        const hf = holz('#8d7a62'), t0 = k ? h - 0.06 : -0.15; for (const u of [-l * 0.36, l * 0.36]) for (const v of [v1, v2]) H.flaeche([p(u - 0.06, t0, v), p(u + 0.06, t0, v), p(u + 0.06, h, v), p(u - 0.06, h, v)], uv(0.12, 0.06), hf);
        h = h1 + 0.06;
      } }
  });
  if (!S.P.length) return; const m = new THREE.Mesh(S.form(), haus); m.castShadow = m.receiveShadow = true; o.gruppe.add(m);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const e = new THREE.Mesh(g, stirn); e.receiveShadow = true; o.gruppe.add(e);
  const t = new THREE.Mesh(H.form(), haus); t.receiveShadow = true; o.nah.add(t);
}
