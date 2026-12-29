// Bausteine für Gewerbehöfe: Fassadenteile, Lieferwagen, Container, Zäune aus Stabmatten, Schiebetore, Fahnen, Stelen.
// Wird von ausflug.js eingebunden; Lage und Maße stehen in data/ausflug.json.
export function gewerbeDinge({ Bau, zufall, holz, glatt, farbe }) {
  const T = Math.PI * 2, WEISS = glatt('#eceded'), GRAU = glatt('#8f959a'), DUNKEL = glatt('#23262a'), GLAS = glatt('#1f2a33'), GUMMI = glatt('#17181a');
  const stoff = (f, m) => farbe(f || '#d5d7d8', m || 'glatt');
  /** Seitenprofil [w, y] über die Breite ziehen; c(i) = Farbe der Kante i, s = Farbe der Seiten. */
  const zug = (b, P, B, s, c, oben = B) => {
    const h0 = Math.min(...P.map((p) => p[1])), h1 = Math.max(...P.map((p) => p[1])), u = (y) => (B + (oben - B) * Math.max(0, (y - h0) / (h1 - h0) - 0.4) / 0.6) / 2;
    for (const q of [-1, 1]) for (let i = 1; i < P.length - 1; i++) b.feld([P[0], P[i], P[i + 1]].map(([w, y]) => [q * u(y), y, w]), s, 1, 1);
    P.forEach((p, i) => { const n = P[(i + 1) % P.length]; b.feld([[-u(p[1]), p[1], p[0]], [u(p[1]), p[1], p[0]], [u(n[1]), n[1], n[0]], [-u(n[1]), n[1], n[0]]], c(i), 1, 1); });
    return u;
  };
  const rad = (b, u, w, r) => { b.stab([u - 0.11, r, w], [u + 0.11, r, w], r * 2, GUMMI, r * 2, 14); b.stab([u - 0.125, r, w], [u + 0.125, r, w], r * 1.15, glatt('#9aa0a5'), r * 1.15, 10); };
  /** Glasfläche auf einer Schräge des Profils oder auf der Seite. */
  const schraeg = (b, p, q, B, c, o = 0.02) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l * o, -(q[0] - p[0]) / l * o]; const f = (a, u) => [u, a[1] + n[1], a[0] + n[0]]; b.feld([f(p, -B / 2), f(p, B / 2), f(q, B / 2 - 0.08), f(q, -B / 2 + 0.08)], c); };
  const ring = (b, u, y, w, r, c, n = 18) => { for (let i = 0; i < n; i++) { const a = i / n * T, d = 0.028 * r / 0.5, p = (k, s) => [u + Math.cos(a) * k * r - Math.sin(a) * s * d, y + Math.sin(a) * k * r + Math.cos(a) * s * d, w]; b.feld([p(0.7, -1), p(1, -1.5), p(1, 1.5), p(0.7, 1)], c, 0.1, 0.1); } };
  const lampen = (b, B, y, w, c, t = 0.05) => { for (const s of [-1, 1]) b.kasten(s * (B / 2 - 0.2) - 0.17, s * (B / 2 - 0.2) + 0.17, y - 0.09, y + 0.09, w - 0.12, w + t, c); };
  return {
    /** Teile an einer Wand: Linie von links nach rechts von außen gesehen, t = [[links, rechts, unten, oben, vor0, vor1, Farbe, Material], …]. */
    fassade(b0, d) {
      const [a, e] = [d.von, d.bis], l = Math.hypot(e[0] - a[0], e[1] - a[1]), b = new Bau(b0.S, b0.x, b0.y, b0.z); b.e = [-(e[0] - a[0]) / l, -(e[1] - a[1]) / l]; b.n = [b.e[1], -b.e[0]];
      for (const [u0, u1, y0, y1, w0, w1, f, m] of d.t) b.kasten(-u1, -u0, y0, y1, w0, w1, stoff(f, m));
      for (const [u, y, r, f, w] of d.ringe || []) ring(b, -u, y, w, r, glatt(f));
    },
    kiste(b, d) { b.kasten(-d.b / 2, d.b / 2, d.y0 ?? -0.3, d.h, -d.t / 2, d.t / 2, stoff(d.farbe, d.material)); if (d.deckel) b.kasten(-d.b / 2 - 0.08, d.b / 2 + 0.08, d.h, d.h + (d.dick || 0.12), -d.t / 2 - 0.08, d.t / 2 + 0.08, glatt(d.deckel)); },
    /** Lieferwagen, Blick nach vorn (w): hoch und lang wie ein Sprinter oder klein wie ein Vito. */
    transporter(b, d) {
      const k = d.klein ? 1 : 0, L = k ? 4.7 : 5.9, H = k ? 1.88 : 2.62, B = k ? 1.86 : 2.0, f = glatt(d.farbe || '#1c3f73'), u_ = glatt(d.unten || '#3b3f45'), v = L / 2, r = k ? 0.32 : 0.35;
      const P = k ? [[-v, 0.32], [v - 0.1, 0.3], [v, 0.62], [v - 0.12, 0.92], [v - 1.0, 1.12], [v - 1.8, 1.76], [v - 2.3, H], [-v + 0.12, H - 0.03], [-v, 1.5]] : [[-v, 0.36], [v - 0.1, 0.34], [v, 0.72], [v - 0.12, 1.08], [v - 0.85, 1.4], [v - 1.6, 2.28], [v - 2.15, H - 0.05], [-v + 0.12, H], [-v, 2.2]];
      const g = zug(b, P, B, f, (i) => (i === 0 ? GUMMI : f), B - 0.22), y0 = P[4][1], y1 = P[5][1];
      schraeg(b, [P[4][0] - 0.02, y0 + 0.02], [P[5][0] + 0.02, y1 - 0.02], g(y1) * 2 - 0.1, GLAS);
      for (const s of [-1, 1]) {
        const q = (w, y) => [s * (g(y) + 0.012), y, w], fl = (A, c) => b.feld(A.map((p) => q(...p)), c, 1, 1); fl([[P[4][0] - 0.28, y0 + 0.02], [P[4][0] - 1.35, y0 + 0.02], [P[4][0] - 1.35, y1 - 0.1], [P[5][0] - 0.22, y1 - 0.1]], GLAS);
        if (d.fenster) fl([[P[4][0] - 1.5, y0 + 0.02], [P[4][0] - 2.8, y0 + 0.02], [P[4][0] - 2.8, y1 - 0.1], [P[4][0] - 1.5, y1 - 0.1]], GLAS);
        b.kasten(s * (B / 2 + 0.005) - 0.015, s * (B / 2 + 0.005) + 0.015, 0.36, k ? 0.6 : 0.78, -v + 0.05, v - 0.15, u_); b.kasten(s * (B / 2 + 0.17) - 0.1, s * (B / 2 + 0.17) + 0.1, y0 + 0.02, y0 + 0.36, P[4][0] - 0.42, P[4][0] - 0.3, GUMMI);
        for (const w of [v - 0.95, -v + 1.05]) rad(b, s * (B / 2 - 0.08), w, r); b.kasten(s * (B / 2 - 0.1) - 0.06, s * (B / 2 - 0.1) + 0.06, k ? 0.95 : 1.1, k ? 1.4 : 1.6, -v - 0.02, -v + 0.05, glatt('#a3201f'));
      }
      b.kasten(-B / 2 + 0.02, B / 2 - 0.02, 0.32, k ? 0.56 : 0.66, v - 0.2, v + 0.03, u_); b.kasten(-0.42, 0.42, k ? 0.6 : 0.72, k ? 0.8 : 1.0, v - 0.2, v + 0.015, DUNKEL); lampen(b, B, k ? 0.78 : 0.95, v - 0.08, glatt('#dfe6ea')); b.kasten(-0.26, 0.26, 0.42, 0.53, v, v + 0.045, WEISS);
      for (const s of [-1, 1]) b.feld([[s * 0.06, k ? 1.15 : 1.45, -v - 0.012], [s * (B / 2 - 0.2), k ? 1.15 : 1.45, -v - 0.012], [s * (B / 2 - 0.24), k ? 1.6 : 2.15, -v + 0.01], [s * 0.06, k ? 1.6 : 2.15, -v + 0.01]], GLAS);
      if (d.traeger) { for (const w of [-2, -0.6, 0.7]) b.kasten(-B / 2 + 0.15, B / 2 - 0.15, H + 0.08, H + 0.13, w - 0.04, w + 0.04, GRAU); for (const u of [-0.5, 0.1]) b.kasten(u, u + 0.4, H + 0.13, H + 0.2, -2.6, 0.9, glatt('#b9bdc0')); }
    },
    /** Pkw: Kombi oder Limousine. */
    pkw(b, d) {
      const f = glatt(d.farbe || '#eef0f0'), v = 2.28, B = 1.82, P = [[-v + 0.06, 0.34], [v - 0.12, 0.26], [v, 0.48], [v - 0.05, 0.7], [v - 0.3, 0.83], [1.05, 0.97], [-1.95, 1.02], [-v, 0.88]]; zug(b, P, B, f, (i) => (i ? f : GUMMI));
      const h = d.kombi ? [[-1.45, 1.42], [-2.12, 1.0]] : [[-0.75, 1.4], [-1.72, 1.0]], K = [[1.18, 0.94], [0.38, 1.36], [-0.12, 1.45], ...h], g = zug(b, K, 1.66, f, () => f, 1.3); schraeg(b, K[0], K[1], 1.42, GLAS); schraeg(b, K[3], K[4], 1.4, GLAS);
      for (const s of [-1, 1]) {
        const q = ([w, y]) => [s * (g(y) + 0.012), y, w]; b.feld([[0.86, 1.02], [0.3, 1.31], [-0.12, 1.38], [h[0][0] + 0.06, 1.35], [h[1][0] + 0.4, 1.04]].map(q), GLAS, 1, 1); b.feld([[-0.3, 1.02], [-0.37, 1.02], [-0.37, 1.38], [-0.3, 1.38]].map(q).map((p) => [p[0] + s * 0.004, p[1], p[2]]), f, 1, 1);
        for (const w of [1.4, -1.38]) { rad(b, s * (B / 2 - 0.07), w, 0.33); const V = Array.from({ length: 9 }, (_, i) => [s * (B / 2 + 0.006), 0.33 + Math.sin(i / 8 * Math.PI) * 0.4, w + Math.cos(i / 8 * Math.PI) * 0.4]); b.feld(V, DUNKEL, 1, 1); }
        b.kasten(s * 0.98 - 0.09, s * 0.98 + 0.09, 0.98, 1.1, 0.72, 0.84, f); b.kasten(s * 0.7 - 0.18, s * 0.7 + 0.18, 0.78, 0.9, -v - 0.01, -v + 0.12, glatt('#a3201f')); b.kasten(s * (B / 2), s * (B / 2 + 0.01), 0.28, 0.36, -0.95, 0.95, DUNKEL);
      }
      b.kasten(-0.42, 0.42, 0.46, 0.66, v - 0.15, v + 0.01, DUNKEL); lampen(b, B, 0.68, v - 0.16, glatt('#dfe6ea')); b.kasten(-0.26, 0.26, 0.36, 0.46, v - 0.1, v + 0.015, WEISS); b.kasten(-0.26, 0.26, 0.55, 0.66, -v - 0.02, -v + 0.05, WEISS);
    },
    /** Kofferanhänger mit Doppelachse, Türen hinten (Vorderseite des Dings). */
    koffer(b, d) { const c = glatt(d.farbe || '#1c1e21'), l = glatt('#b8bcc0'), v = 2.1; b.kasten(-1.05, 1.05, 0.62, 2.75, -v, v, c); for (const s of [-1, 1]) { for (const y of [0.62, 2.7]) b.kasten(s * 1.05 - 0.03, s * 1.05 + 0.03, y, y + 0.09, -v, v, l); for (const w of [-v, v]) b.kasten(s * 1.05 - 0.04, s * 1.05 + 0.04, 0.6, 2.8, w - 0.04, w + 0.04, l); b.kasten(s * 0.75 - 0.18, s * 0.75 + 0.18, 0.5, 0.62, v - 0.05, v + 0.03, glatt('#b3221f')); for (const w of [-0.4, 0.35]) rad(b, s * 0.98, w, 0.33); }
      for (const y of [0.6, 2.72]) b.kasten(-1.05, 1.05, y, y + 0.08, v - 0.02, v + 0.04, l); b.kasten(-0.03, 0.03, 0.65, 2.72, v, v + 0.03, l); b.stab([-0.6, 0.55, -v], [0, 0.5, -v - 1.3], 0.09, GRAU); b.stab([0.6, 0.55, -v], [0, 0.5, -v - 1.3], 0.09, GRAU); },
    /** Seecontainer, 6 oder 12 m, Türen vorn. */
    container(b, d) { const l = d.l || 6.06, B = 2.44, H = d.h || 2.59, c = stoff(d.farbe || '#1f4a86', 'trapez'), k = glatt(d.farbe || '#1f4a86'), v = l / 2, u = B / 2; for (const s of [-1, 1]) { b.feld([[s * (u - 0.03), 0.12, -s * v], [s * (u - 0.03), 0.12, s * v], [s * (u - 0.03), H - 0.1, s * v], [s * (u - 0.03), H - 0.1, -s * v]], c); for (const w of [-v, v]) b.kasten(s * u - 0.08, s * u + 0.08, -0.15, H, w - 0.08, w + 0.08, k); for (const y of [0, H - 0.12]) b.kasten(s * u - 0.05, s * u + 0.05, y, y + 0.14, -v, v, k); b.kasten(s * 0.6 - 0.56, s * 0.6 + 0.56, 0.12, H - 0.12, v - 0.06, v - 0.01, k); for (const q of [0.3, 0.85]) b.stab([s * q, 0.15, v + 0.03], [s * q, H - 0.15, v + 0.03], 0.04, glatt('#c3c8cc')); }
      b.feld([[-u, 0.12, -v + 0.03], [u, 0.12, -v + 0.03], [u, H - 0.1, -v + 0.03], [-u, H - 0.1, -v + 0.03]], c); for (const w of [-v, v]) for (const y of [0, H - 0.12]) b.kasten(-u, u, y, y + 0.14, w - 0.06, w + 0.06, k); b.kasten(-u, u, H - 0.05, H - 0.02, -v, v, k); if (d.auf) { b.kasten(-0.8, 0.8, H, H + 0.14, -1.6, 0.4, holz('#a98a62')); b.kasten(-0.7, 0.7, H + 0.14, H + 0.8, -1.5, 0.3, glatt('#7e878d')); } },
    /** Offene Mulde für Schrott und Abfall. */
    mulde(b, d) { const c = glatt(d.farbe || '#7d4a35'), l = d.l || 3.2, h = d.h || 1.3, r = zufall(d.saat || 3), v = l / 2, u = 0.9; for (const s of [-1, 1]) { b.feld([[s * u * 0.92, 0.1, -v * 0.8], [s * u * 0.92, 0.1, v * 0.8], [s * u, h, v], [s * u, h, -v]], c); b.feld([[-u * 0.92, 0.1, s * v * 0.8], [u * 0.92, 0.1, s * v * 0.8], [u, h, s * v], [-u, h, s * v]], c); b.kasten(s * u - 0.05, s * u + 0.05, h - 0.12, h, -v, v, glatt(d.rand || d.farbe || '#8a5540')); b.kasten(-u, u, h - 0.12, h, s * v - 0.05, s * v + 0.05, glatt(d.rand || d.farbe || '#8a5540')); }
      b.feld([[-u, h * 0.75, -v], [u, h * 0.75, -v], [u, h * 0.75, v], [-u, h * 0.75, v]], glatt('#6b6055')); for (let i = 0; i < 12; i++) b.stein((r() - 0.5) * 1.3, (r() - 0.5) * l * 0.8, 0.5 + r() * 0.4, h * 0.75 + 0.15 + r() * 0.3, 0.4 + r() * 0.4, glatt(['#a9a49a', '#8c7a62', '#c2bfb6', '#5f6a70'][i % 4]), i); },
    palette(b, d) { const r = zufall(d.saat || 5), n = d.n || 3; for (let i = 0; i < n; i++) { const y = i * 0.145; for (const u of [-0.5, 0, 0.5]) b.kasten(u - 0.07, u + 0.07, y, y + 0.1, -0.4, 0.4, holz('#8a7150')); for (let k = 0; k < 5; k++) b.kasten(-0.6, 0.6, y + 0.1, y + 0.13, -0.4 + k * 0.17, -0.27 + k * 0.17, holz('#a98d65')); } if (d.last) b.kasten(-0.55, 0.55, n * 0.145, n * 0.145 + d.last, -0.38, 0.38, glatt(d.farbe || '#c9ced1')); r(); },
    /** Tank im Gitterkorb. */
    tank(b) { b.kasten(-0.6, 0.6, 0, 0.14, -0.5, 0.5, holz('#8a7150')); b.kasten(-0.55, 0.55, 0.16, 1.1, -0.45, 0.45, glatt('#e4e6e2')); for (const y of [0.3, 0.6, 0.9, 1.12]) for (const s of [-1, 1]) { b.kasten(-0.58, 0.58, y, y + 0.025, s * 0.48 - 0.012, s * 0.48 + 0.012, GRAU); b.kasten(s * 0.58 - 0.012, s * 0.58 + 0.012, y, y + 0.025, -0.48, 0.48, GRAU); } for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.kasten(-0.58 + i * 0.23, -0.555 + i * 0.23, 0.14, 1.14, s * 0.48 - 0.012, s * 0.48 + 0.012, GRAU); },
    /** Fahnenmast mit hängender Hochformatfahne; das Tuch zeigt nach links (von vorn gesehen nach rechts). */
    fahne(b, d) {
      const H = d.h || 8, B = d.b || 1.05, l = d.l || 4.75, c = glatt(d.farbe || '#24478f'), o = H - 0.35, n = 9, m = 6; b.rund(0, 0, -0.3, H, 0.055, 0.04, glatt('#d5d9db'), 8); b.rund(0, 0, H, H + 0.09, 0.07, 0.03, glatt('#eef0f0'), 8);
      const p = (i, j) => { const s = i / m, t = j / n; return [-(0.06 + B * s * (1 - 0.1 * t)), o - s * 0.5 * (1 - t * 0.6) - t * l, Math.sin(s * 5.2 + t * 2.2) * 0.09 * s]; };
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) b.feld([p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)], c, 0.2, 0.4);
    },
    mast(b, d) { b.rund(0, 0, -0.3, d.h || 7, 0.06, 0.045, glatt(d.farbe || '#c9cdd0'), 8); },
    /** Werbestele mit schräger Oberkante und Farbfeld, dessen untere Kante schräg läuft. */
    stele(b, d) {
      const B = d.b || 1.25, H = d.h || 3.1, t = 0.17, c = glatt(d.farbe || '#dfe3e6'), f = glatt(d.feld || '#1d3f94'), u = B / 2, h2 = H - 0.12;
      for (const s of [-1, 1]) { b.feld([[-u, -0.2, s * t], [u, -0.2, s * t], [u, H, s * t], [-u, h2, s * t]], c); b.feld([[s * u, -0.2, -t], [s * u, -0.2, t], [s * u, s > 0 ? H : h2, t], [s * u, s > 0 ? H : h2, -t]], c); const v = s * (t + 0.012), q = 0.09; b.feld([[(u - q) * s, 1.32, v], [(-u + q) * s, 1.98, v], [(-u + q) * s, H - 0.24, v], [(u - q) * s, H - 0.24, v]], f); b.kasten(-u + 0.18, u - 0.18, H - 0.76, H - 0.745, Math.min(0, v + s * 0.006), Math.max(0, v + s * 0.006), WEISS); }
      b.feld([[-u, h2, -t], [u, H, -t], [u, H, t], [-u, h2, t]], c); b.kasten(-u - 0.06, u + 0.06, -0.3, 0.08, -t - 0.06, t + 0.06, glatt('#8d9296'));
      ring(b, u - 0.36, 1.78, t + 0.02, 0.2, WEISS); ring(b, -u + 0.36, 1.78, -t - 0.02, 0.2, WEISS);
    },
    strahlenring(b, d) { ring(b, 0, 0, 0, d.radius || 0.4, glatt(d.farbe || '#5fc4cf')); },
    /** Straßenlampe mit flachem Kopf. */
    peitsche(b, d) { const H = d.h || 5.2, c = glatt('#9aa1a5'); b.rund(0, 0, -0.3, H * 0.35, 0.075, 0.07, c, 8); b.rund(0, 0, H * 0.35, H, 0.05, 0.04, c, 8); b.stab([0, H - 0.05, 0], [0, H + 0.03, 0.45], 0.06, c); b.kasten(-0.14, 0.14, H - 0.02, H + 0.08, 0.35, 0.95, glatt('#4d5357')); b.kasten(-0.1, 0.1, H - 0.035, H - 0.02, 0.42, 0.9, glatt('#f4efda')); },
    /** Schiebetor aus Stahl, d.b = Länge; links (von vorn) läuft es schräg aus. */
    schiebetor(b, d) {
      const l = d.b || 8, c = glatt(d.farbe || '#1f55b5'), v = l / 2, H = d.h || 1.75, k = d.schwanz ?? 1.6; b.kasten(-v, v, 0.12, 0.26, -0.06, 0.06, c); b.kasten(-v, v - k, H - 0.07, H, -0.04, 0.04, c); b.stab([v - k, H - 0.04, 0], [v - 0.05, 0.2, 0], 0.08, c);
      for (let u = -v; u <= v - k + 0.01; u += (l - k) / 4) b.kasten(u - 0.04, u + 0.04, 0.2, H, -0.04, 0.04, c); for (let u = -v + 0.12; u < v - k; u += 0.12) b.kasten(u - 0.011, u + 0.011, 0.24, H - 0.04, -0.011, 0.011, c);
      if (d.pfosten !== 0) for (const u of [-v - 0.02, -v + 0.55]) for (const w of [-0.16, 0.16]) b.kasten(u - 0.06, u + 0.06, -0.3, H + 0.12, w - 0.05, w + 0.05, c);
    },
    /** Torpfosten mit Gegenhalter, Briefkasten auf Wunsch. */
    torpfosten(b, d) { const c = glatt(d.farbe || '#1f55b5'); for (const u of [-0.28, 0.28]) b.kasten(u - 0.07, u + 0.07, -0.3, 1.95, -0.07, 0.07, c); b.kasten(-0.28, 0.28, 1.84, 1.95, -0.05, 0.05, c); if (d.briefkasten) { b.kasten(-0.2, 0.2, 0.95, 1.3, 0.02, 0.3, c); b.kasten(-0.16, 0.16, 1.17, 1.2, 0.3, 0.31, DUNKEL); } },
    /** Rundes Silo mit Leiter und hellem Kranz. */
    silo(b, d) { const R = d.radius, H = d.h, c = glatt(d.farbe || '#d9c89c'), n = 28; b.rund(0, 0, -0.5, H - 1.1, R, R, c, n); b.rund(0, 0, H - 1.1, H - 1.0, R + 0.12, R + 0.12, glatt('#b9a67a'), n); b.rund(0, 0, H - 1.0, H, R + 0.05, R + 0.05, glatt('#efeeea'), n); const w = R + 0.35; for (const u of [-0.25, 0.25]) b.stab([u, 2.4, w], [u, H + 0.5, w], 0.05, GRAU); for (let y = 2.6; y < H; y += 0.4) b.stab([-0.25, y, w], [0.25, y, w], 0.03, GRAU); for (let y = 4.5; y < H; y += 1.2) { b.stab([-0.25, y, w], [-0.4, y, w + 0.5], 0.03, GRAU); b.stab([-0.4, y, w + 0.5], [0.4, y, w + 0.5], 0.03, GRAU); b.stab([0.4, y, w + 0.5], [0.25, y, w], 0.03, GRAU); } b.kasten(-0.5, 0.3, H * 0.72, H * 0.72 + 0.9, R - 0.1, R + 0.5, c); b.stab([R + 0.35, 0, 0], [R + 0.35, H - 0.6, 0], 0.14, GRAU, 0.14, 8); },
    /** Dachlaterne: weißer Kranz mit gläsernem Zeltdach. */
    laterne(b, d) { const s = d.b / 2; b.kasten(-s, s, 0, d.h0, -s, s, WEISS); b.kasten(-s - 0.1, s + 0.1, d.h0 - 0.08, d.h0, -s - 0.1, s + 0.1, glatt('#dcdfe0')); b.zelt(d.b + 0.1, d.b + 0.1, d.h0, d.h, glatt('#3c4a5b')); const c = glatt('#c9ced1'), o = d.h + 0.02; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.stab([x * s, d.h0 + 0.03, z * s], [0, o, 0], 0.06, c); for (const [x, z] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) b.stab([x * s, d.h0 + 0.03, z * s], [0, o, 0], 0.035, c); },
    lichtkuppel(b, d) { b.kasten(-d.b / 2, d.b / 2, -0.2, 0.42, -d.t / 2, d.t / 2, glatt('#c8c5bd')); b.zelt(d.b - 0.1, d.t - 0.1, 0.42, 0.62, glatt('#dfe6e8'), d.b * 0.6); },
    /** Sitzbank aus groben Bohlen. */
    bohlensitz(b) { const c = holz('#6e6258'); for (const u of [-0.75, 0.75]) { b.kasten(u - 0.1, u + 0.1, -0.1, 0.4, -0.25, 0.25, c); b.stab([u, 0.35, -0.2], [u, 0.92, -0.34], 0.12, c); } b.kasten(-1.1, 1.1, 0.4, 0.49, -0.26, 0.24, c); b.stab([-1.12, 0.78, -0.32], [1.12, 0.8, -0.32], 0.24, c); },
    muelleimer(b) { b.rund(0, 0, 0, 0.72, 0.19, 0.2, glatt('#3d4145'), 12); b.rund(0, 0, 0.72, 0.8, 0.21, 0.17, glatt('#2b2e31'), 12); },
    halteverbot(b, d) { b.stab([0, -0.3, 0], [0, 2.75, 0], 0.06, GRAU, 0.06, 6); const s = (r, w, c) => { for (let i = 0; i < 20; i++) { const a = i / 20 * T, e = (i + 1) / 20 * T; b.feld([[0, 2.5, w], [Math.cos(a) * r, 2.5 + Math.sin(a) * r, w], [Math.cos(e) * r, 2.5 + Math.sin(e) * r, w]], c, 1, 1); } }; s(0.3, 0.04, glatt('#c1272d')); s(0.24, 0.045, glatt('#1f4fa3')); for (const q of [-1, 1]) b.feld([[-0.2, 2.5 - q * 0.2 + 0.03, 0.05], [-0.17, 2.5 - q * 0.2 - 0.03, 0.05], [0.2, 2.5 + q * 0.2 - 0.03, 0.05], [0.17, 2.5 + q * 0.2 + 0.03, 0.05]], glatt('#c1272d')); if (d.zusatz) b.kasten(-0.2, 0.2, 1.75, 2.12, 0.03, 0.045, WEISS); },
  };
}

/** Zaun aus Stabmatten: Pfosten alle 2,5 m, dazwischen Drahtgitter. */
export function gewerbeLinien({ Bau, glatt }) {
  return {
    stabmatte(S, L, y, d) {
      const c = glatt(d.farbe || '#1f55b5'), H = d.h || 1.7, b = new Bau(S, 0, 0, 0), up = (p, h) => [p[0], p[1] + h, p[2]]; b.e = [1, 0]; b.n = [0, 1]; const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (let i = 1; i < L.length; i++) {
        const [a, e] = [L[i - 1], L[i]], l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(l / 2.5)), t = [(e[0] - a[0]) / l, (e[1] - a[1]) / l], q = (s) => { const x = a[0] + t[0] * s, z = a[1] + t[1] * s; return [x, y(x, z), z]; };
        for (let k = i > 1 ? 1 : 0; k <= n; k++) { const p = q(l * k / n); b.kasten(p[0] - 0.035, p[0] + 0.035, p[1] - 0.4, p[1] + H + 0.08, p[2] - 0.035, p[2] + 0.035, c); }
        for (let k = 0; k < n; k++) for (let j = 0; j <= 8; j++) { const p = q(l * k / n), r = q(l * (k + 1) / n), h = 0.06 + (H - 0.06) * j / 8; S.flaeche([up(p, h), up(r, h), up(r, h + 0.016), up(p, h + 0.016)], uv, c); }
        for (let s = 0.1; s < l; s += d.dicht || 0.15) { const p = q(s), o = 0.0055; S.flaeche([[p[0] - t[0] * o, p[1] + 0.05, p[2] - t[1] * o], [p[0] + t[0] * o, p[1] + 0.05, p[2] + t[1] * o], [p[0] + t[0] * o, p[1] + H + 0.03, p[2] + t[1] * o], [p[0] - t[0] * o, p[1] + H + 0.03, p[2] - t[1] * o]], uv, c); }
      }
    },
  };
}
