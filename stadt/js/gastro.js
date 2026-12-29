// Gastronomie im Freien: Markise, Palettenmöbel, Tischgruppen, Marktschirme, Stehtische, Baumbeete.
// Wird von ausflug.js eingebunden; Lage und Maße stehen in data/ausflug.json.
export function gastroDinge({ Bau, zufall, holz, glatt, klinker }) {
  const ALU = glatt('#b4b7b8'), WEISS = glatt('#ecebe6'), TEAK = holz('#b8652f'), DUNKEL = glatt('#2b2b2c');
  /** Teil-Bau an Punkt (u, w) mit Drehung a gegen das Ding. */
  const teil = (b, u, w, a) => { const [x, y, z] = b.p(u, 0, w), q = new Bau(b.S, x, y, z, 0); const c = Math.cos(a), s = Math.sin(a); q.e = [b.e[0] * c + b.n[0] * s, b.e[1] * c + b.n[1] * s]; q.n = [b.n[0] * c - b.e[0] * s, b.n[1] * c - b.e[1] * s]; return q; };
  /** Armlehnstuhl aus Aluminium mit Latten aus Teak, Blick nach +w. */
  const stuhl = (b) => {
    for (const s of [-1, 1]) { const u = s * 0.26; b.stab([u, 0, 0.24], [u, 0.64, 0.2], 0.032, ALU); b.stab([u, 0, -0.27], [u, 0.88, -0.24], 0.032, ALU); b.kasten(u - 0.028, u + 0.028, 0.63, 0.655, -0.26, 0.25, TEAK); }
    for (let i = 0; i < 5; i++) b.kasten(-0.24, 0.24, 0.43, 0.45, -0.22 + i * 0.09, -0.145 + i * 0.09, TEAK); for (let i = 0; i < 3; i++) b.kasten(-0.24, 0.24, 0.56 + i * 0.11, 0.65 + i * 0.11, -0.275, -0.25, TEAK);
  };
  const bretter = (b, u0, u1, y0, y1, w0, w1, z) => { const n = Math.max(1, Math.round((y1 - y0) / 0.13)); for (let i = 0; i < n; i++) { const f = 0.85 + z() * 0.3, h = (y1 - y0) / n; b.kasten(u0, u1, y0 + i * h, y0 + (i + 1) * h - 0.012, w0, w1, [0.115 * f, 0.07 * f, 0.05 * f, TEAK[3]]); } };
  return {
    /** Ausgefahrene Gelenkarmmarkise: b breit, t Ausfall, Ansatz auf Höhe h, vorn um 'fall' tiefer. */
    markise(b, d) {
      const B = d.b / 2, h = d.h, t = d.t, v = h - (d.fall ?? 0.4), c = glatt(d.farbe || '#e2781c'), n = Math.round(d.b / 0.55);
      b.kasten(-B - 0.06, B + 0.06, h - 0.04, h + 0.12, 0, 0.17, WEISS); for (let i = 0; i < n; i++) { const a = -B + d.b * i / n, e = -B + d.b * (i + 1) / n, f = i % 2 ? 1 : 0.985, q = [c[0] * f, c[1] * f, c[2] * f, c[3]]; b.feld([[a, v, t], [e, v, t], [e, h, 0.14], [a, h, 0.14]], q); b.feld([[a, v - 0.2, t + 0.03], [e, v - 0.2, t + 0.03], [e, v, t + 0.03], [a, v, t + 0.03]], q); }
      b.kasten(-B, B, v - 0.05, v + 0.03, t - 0.05, t + 0.02, WEISS); for (const s of [-1, 1]) { const u = s * (B - 0.5); b.stab([u, h - 0.12, 0.1], [u - s * 0.75, (h + v) / 2 - 0.12, t / 2], 0.05, WEISS); b.stab([u - s * 0.75, (h + v) / 2 - 0.12, t / 2], [u, v - 0.07, t - 0.03], 0.045, WEISS); }
    },
    /** Sofa aus dunklen Palettenbrettern mit Polstern: b breit, Rücken an der Wand, 'seiten' = Seitenwände. */
    palettensofa(b, d, i) {
      const z = zufall(i + 3), B = d.b / 2, t = d.t || 0.85, P = glatt(d.polster || '#a39b78'), n = Math.max(1, Math.round(d.b / 0.75)); bretter(b, -B, B, 0, 0.36, 0.04, t, z); bretter(b, -B, B, 0.36, 0.76, 0, 0.09, z); for (const s of d.seiten || [-1, 1]) bretter(b, s * B - 0.045, s * B + 0.045, 0, 0.62, 0, t + 0.02, z);
      const m = B - 0.06, w = 2 * m / n; for (let k = 0; k < n; k++) { const u = -m + k * w; b.kasten(u + 0.012, u + w - 0.012, 0.36, 0.5, 0.1, t - 0.02, P); b.feld([[u + 0.03, 0.5, 0.34], [u + w - 0.03, 0.5, 0.34], [u + w - 0.03, 0.88, 0.2], [u + 0.03, 0.88, 0.2]], P); b.kasten(u + 0.03, u + w - 0.03, 0.5, 0.87, 0.09, 0.22, P); }
    },
    /** Kistentisch aus denselben Brettern. */
    palettentisch(b, d, i) { const z = zufall(i + 11), B = (d.b || 0.6) / 2; bretter(b, -B, B, 0, 0.4, -B, B, z); b.kasten(-B - 0.02, B + 0.02, 0.4, 0.44, -B - 0.02, B + 0.02, holz('#6b3f28')); },
    /** Tisch mit Holzplatte auf Aluminiumfuß und n Armlehnstühlen (1–4 an den Längsseiten). */
    tischgruppe(b, d, i) {
      const z = zufall(i + 5), B = (d.b || 1.2) / 2; for (let k = 0; k < 6; k++) b.kasten(-B, B, 0.71, 0.74, -0.4 + k * 0.134, -0.275 + k * 0.134, holz(k % 2 ? '#bd6a35' : '#ad5f30')); b.rund(0, 0, 0.04, 0.71, 0.045, 0.045, ALU, 8); for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; b.stab([0, 0.06, 0], [Math.cos(a) * 0.42, 0.02, Math.sin(a) * 0.36], 0.05, ALU); b.stab([0, 0.66, 0], [Math.cos(a) * 0.4, 0.7, Math.sin(a) * 0.3], 0.03, ALU); }
      const L = [[-0.3, 0.72, Math.PI], [0.3, -0.72, 0], [0.3, 0.72, Math.PI], [-0.3, -0.72, 0]].slice(0, d.n ?? 4); for (const [u, w, a] of L) stuhl(teil(b, u * B / 0.6, w * (1 + z() * 0.15), a + (z() - 0.5) * 0.35));
    },
    /** Quadratischer Marktschirm mit Volant. */
    marktschirm(b, d) {
      const s = (d.b || 3) / 2, h = d.h || 2.25, H = h + 0.62, c = glatt(d.farbe || '#efe6d0'), k = [c[0] * 0.93, c[1] * 0.93, c[2] * 0.93, c[3]]; b.kasten(-0.42, 0.42, 0, 0.09, -0.42, 0.42, glatt('#8d8d88')); b.rund(0, 0, 0, H + 0.08, 0.035, 0.03, glatt('#8f7049'), 8); b.rund(0, 0, H, H + 0.14, 0.05, 0.02, c, 8);
      const E = [[-s, -s], [s, -s], [s, s], [-s, s]]; for (let i = 0; i < 4; i++) { const p = E[i], q = E[(i + 1) % 4], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; b.feld([[p[0], h, p[1]], [m[0], h + 0.03, m[1]], [0, H, 0]], c); b.feld([[m[0], h + 0.03, m[1]], [q[0], h, q[1]], [0, H, 0]], i % 2 ? c : k); b.feld([[p[0], h - 0.24, p[1]], [q[0], h - 0.24, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], i % 2 ? c : k); b.stab([0, h - 0.25, 0], [p[0] * 0.55, h + 0.24, p[1] * 0.55], 0.025, WEISS); }
    },
    /** Stehtisch mit runder Platte. */
    stehtisch(b) { b.rund(0, 0, 0, 0.05, 0.33, 0.3, DUNKEL, 16); b.rund(0, 0, 0.05, 1.07, 0.035, 0.035, ALU, 10); b.rund(0, 0, 1.07, 1.1, 0.35, 0.35, ALU, 18); },
    /** Zwei gelbe Tabakblätter vom Schild des La Habana. */
    tabakblatt(b, d) { const c = glatt(d.farbe || '#eab63a'), s = d.b / 2; for (const v of [-1, 1]) { const q = [[0, -0.28], [0.3, -0.36], [0.62, -0.18], [1, 0.3], [0.6, 0.2], [0.42, 0.42], [0.2, 0.12]].map(([u, y]) => [v * u * s, y * s, 0]); b.feld(v > 0 ? q : q.reverse(), c); b.feld([...q].reverse(), c); } },
    /** Offene Glastür: Flügel steht um 'winkel' Grad nach außen. */
    tuerfluegel(b, d) { const q = teil(b, 0, 0, (d.winkel ?? 80) * Math.PI / 180), B = d.b, H = d.h, w = 0.05; for (const [u0, u1, y0, y1] of [[0, 0.1, 0, H], [B - 0.1, B, 0, H], [0, B, 0, 0.16], [0, B, H - 0.1, H]]) q.kasten(u0, u1, y0, y1, 0, w, WEISS); q.kasten(0.1, B - 0.1, 0.16, H - 0.1, 0.015, 0.035, glatt('#4a5a60')); },
  };
}
