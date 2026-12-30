// Bausteine für die Kooperative Gesamtschule: Betonfassade der 1970er, Fensterbänder mit Farbtafeln, Glasbogen des Neubaus,
// schräger Kopfbau, Fahrradständer, Sportkäfig. Wird von ausflug.js eingebunden; Lage und Maße stehen in data/ausflug.json.

export function schulDinge({ Bau, zufall, glatt, farbe }) {
  const holz = (h) => [...glatt(h).slice(0, 3), 8 / 255], stoff = (f, m) => (m === 'balken' ? holz(f) : farbe(f, m || 'glatt'));
  const GLAS = glatt('#44545d'), GLAS2 = glatt('#5d717a'), BETON = glatt('#cfcdc5'), BETON2 = glatt('#bdbbb3'), RAHMEN = glatt('#b3b7b5'), TAFEL = glatt('#a7acab'), STAHL = glatt('#a4aaad'), DUNKEL = glatt('#4b5054'), WEISS = glatt('#eeefec'), SCHWARZ = glatt('#24272a');
  /** Rahmen einer Wand: s läuft von außen gesehen nach rechts, o zeigt nach außen. */
  const wand = (b0, a, e) => { const l = Math.hypot(e[0] - a[0], e[1] - a[1]), b = new Bau(b0.S, b0.x, b0.y, b0.z); b.e = [(e[0] - a[0]) / l, (e[1] - a[1]) / l]; b.n = [-b.e[1], b.e[0]]; return [b, l]; };
  const rng = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  /** Ring aus flachen Stücken, senkrecht über der u-Achse. */
  const rad = (b, u, y, w, r, c, d = 0.045, n = 14) => { for (let i = 0; i < n; i++) { const p = (k, q) => [u + Math.cos(k / n * 6.2832) * q, y + Math.sin(k / n * 6.2832) * q, w]; b.feld([p(i, r - d), p(i + 1, r - d), p(i + 1, r), p(i, r)], c, 0.1, 0.1); } };
  const FAHRRAD = ['#2f5f8f', '#26282b', '#8f2f2c', '#3b6b4a', '#c9ccce', '#26282b', '#6a4a86', '#d08a2c'];
  /** Fahrrad längs der u-Achse, Vorderrad bei +u. */
  const fahrrad = (b, u, w, k) => {
    const c = glatt(FAHRRAD[k % FAHRRAD.length]), r = 0.34, s = (a, e, d, f = c) => b.stab([u + a[0], a[1], w], [u + e[0], e[1], w], d, f, d, 3), T = [0.02, 0.29], L = [0.42, 0.86], S = [-0.16, 0.8];
    for (const q of [-0.52, 0.54]) { rad(b, u + q, r, w, r, SCHWARZ); b.stab([u + q, r - 0.02, w], [u + q, r + 0.02, w], 0.08, STAHL); rad(b, u + q, r, w, 0.12, STAHL, 0.02, 6); }
    s(T, S, 0.035); s(T, L, 0.04); s([-0.14, 0.72], L, 0.035); s(T, [-0.52, r], 0.025); s([-0.14, 0.7], [-0.52, r], 0.022); s(L, [0.54, r], 0.035); s(L, [0.4, 1.0], 0.03, SCHWARZ);
    b.stab([u + 0.4, 1.0, w - 0.28], [u + 0.4, 1.0, w + 0.28], 0.035, SCHWARZ); b.kasten(u - 0.3, u - 0.04, 0.88, 0.95, w - 0.07, w + 0.07, SCHWARZ); if (k % 3 === 0) b.kasten(u - 0.78, u - 0.4, 0.7, 0.72, w - 0.07, w + 0.07, SCHWARZ);
  };
  /** Feld eines Fensterbands: Glas mit n Flügeln oder geschlossene Tafel. */
  const band = (b, [s0, s1, y0, y1, was, mat], o, r, d) => {
    const v = o, R = d.r || 0.07;
    if (typeof was === 'string') { b.kasten(s0, s1, y0, y1, v - 0.02, v + (mat ? 0.12 : 0.05), stoff(was, mat)); if (mat === 'lamelle') for (const s of [s0, s1]) b.kasten(s - 0.03, s + 0.03, y0, y1, v, v + 0.14, r); return; }
    b.kasten(s0, s1, y0, y1, v - 0.02, v + 0.015, d.glas ? glatt(d.glas) : (Math.round(s0 * 7) % 3 ? GLAS : GLAS2));
    for (const s of rng(s0, s1, was)) b.kasten(Math.max(s0, s - R / 2), Math.min(s1, s + R / 2), y0, y1, v, v + 0.07, r);
    for (const y of [y0, y1 - R]) b.kasten(s0, s1, y, y + R, v, v + 0.07, r); for (const q of d.sprossen || []) b.kasten(s0, s1, y0 + q - 0.03, y0 + q + 0.03, v, v + 0.06, r);
  };

  return {
    /** Zweigeschossige Betonfassade: Fensterreihe oben, vorspringende Brüstung mit schräger Oberkante, zurückgesetztes Erdgeschoss.
     *  unten = [[links, rechts, Art], …] mit Art f (Fenster), t (Tafel), z (Ziegel), e (Eingang), n (nichts). */
    schulwand(b0, d) {
      const [b, L] = wand(b0, d.von, d.bis), m = Math.max(1, Math.round((L - 0.5) / 1.22)), t = d.tief ?? 1.1, X = d.x0 || 0, Y = L - (d.x1 || 0), K = (s0, s1, y0, y1, o0, o1, c) => b.kasten(s0, s1, y0, y1, o0, o1, c);
      const g = (L - 0.5) / m, von = d.oben?.[0] ?? X, bis = d.oben?.[1] ?? Y;
      // Obergeschoss: Tafeln, Flügel mit Oberlicht, Betonfries, dunkle Traufbretter
      K(von + 0.2, bis - 0.2, 4.05, 4.72, 0.0, 0.04, TAFEL); K(von + 0.2, bis - 0.2, 4.72, 6.2, 0, 0.02, GLAS);
      for (let i = 0; i <= m; i++) { const s = 0.25 + g * i; if (s < von || s > bis) continue; K(s - 0.07, s + 0.07, 4.05, 6.24, 0.02, 0.1, RAHMEN); if (i < m && s + g <= bis) { K(s + 0.07, s + 0.13, 4.76, 6.2, 0.02, 0.07, RAHMEN); K(s + g - 0.13, s + g - 0.07, 4.76, 6.2, 0.02, 0.07, RAHMEN); if ((i * 7 + m) % 5 === 0) K(s + 0.13, s + g - 0.13, 5.0, 5.7, 0.02, 0.03, GLAS2); } }
      for (const [y, h] of [[4.68, 0.09], [5.66, 0.08], [6.17, 0.08], [4.03, 0.06]]) K(von + 0.2, bis - 0.2, y, y + h, 0.02, 0.09, RAHMEN);
      K(X - 0.12, Y + 0.12, 6.24, 6.95, -0.05, 0.14, BETON); K(X - 0.2, Y + 0.2, 6.95, 7.12, -0.05, 0.34, glatt('#4a3528'));
      // Brüstungsband
      K(X - 0.32, Y + 0.32, 2.72, 3.72, -0.1, 0.34, BETON); b.feld([[X - 0.32, 3.72, 0.34], [Y + 0.32, 3.72, 0.34], [Y + 0.12, 4.04, 0.02], [X - 0.12, 4.04, 0.02]], BETON2);
      for (const s of [X - 0.32, Y + 0.32]) { const q = s < X ? X - 0.12 : Y + 0.12; b.feld([[s, 3.72, 0.34], [q, 4.04, 0.02], [q, 4.04, -0.1], [s, 3.72, -0.1]], BETON2); }
      for (let s = X + 9.76; s < Y - 3; s += 9.76) { K(s - 0.02, s + 0.02, 2.72, 3.73, 0.33, 0.35, DUNKEL); K(s - 0.02, s + 0.02, 6.24, 6.95, 0.13, 0.15, DUNKEL); }
      // Stützen und Erdgeschoss
      if (t) for (let s = X + 0.2; s < Y; s += 4.88) if (!(d.unten || []).some(([a, e, w]) => 'en'.includes(w) && s > a + 0.3 && s < e - 0.3)) K(s, s + 0.34, -0.6, 2.72, -0.36, -0.02, BETON2);
      for (const [a, e, w] of d.unten || [[X + 0.2, Y - 0.2, 'f']]) {
        const n = Math.max(1, Math.round((e - a) / 1.22)), k = (e - a) / n, o = -t;
        if (w === 'f' || w === 't') { K(a, e, 0, 1.0, o, o + 0.05, TAFEL); K(a, e, 1.0, 2.62, o, o + 0.02, w === 'f' ? GLAS : TAFEL); for (let i = 0; i <= n; i++) K(a + k * i - 0.06, a + k * i + 0.06, 0, 2.66, o, o + 0.1, RAHMEN); for (const y of w === 'f' ? [0.96, 1.95, 2.58] : [0.96, 2.58]) K(a, e, y, y + 0.08, o, o + 0.09, RAHMEN); }
        if (w === 'z') K(a, e, -0.6, 2.72, o - 0.1, o + 0.3, farbe('#ba7263', 'klinker'));
        if (w === 'e') { // verglaster Eingang, tief zurückgesetzt, zwei runde Leuchten
          const q = -2.9; K(a, e, 0, 2.72, q - 0.05, q, GLAS); const f = glatt('#7f8583'), M = [a, a + (e - a) * 0.33, a + (e - a) * 0.5, a + (e - a) * 0.67, e]; for (const s of M) K(s - 0.06, s + 0.06, 0, 2.72, q, q + 0.1, f); for (const y of [0, 2.14, 2.62]) K(a, e, y, y + 0.1, q, q + 0.1, f); K(M[0], M[1], 0.86, 0.95, q, q + 0.09, f); K(M[3], M[4], 0, 0.9, q, q + 0.05, f); K(M[1] + 0.1, M[3] - 0.1, 1.0, 1.05, q + 0.1, q + 0.16, STAHL);
          for (const s of [a, e]) K(s - 0.12, s + 0.12, -0.6, 2.72, q, -0.4, farbe('#ba7263', 'klinker')); for (const s of [M[1] + 0.2, M[3] - 0.2]) b.rund(s, -1.9, 2.52, 2.7, 0.12, 0.3, glatt('#fbe9b8'), 12); K(e + 0.2, e + 0.5, 0.75, 1.55, -0.35, -0.15, STAHL); K(a + 0.12, e - 0.12, -0.02, 0.03, q, 0.4, glatt('#b9b6ae'));
        }
      }
    },
    /** Fensterbänder und Tafeln in einer Wand: felder = [[links, rechts, unten, oben, Flügelzahl oder Farbe, Material?], …]. */
    fensterband(b0, d) { const [b] = wand(b0, d.von, d.bis), r = glatt(d.rahmen || '#a7acb2'); for (const f of d.felder) band(b, f, d.o || 0.03, r, d); for (const [s0, s1, y0, y1, o0, o1, f, m] of d.t || []) b.kasten(s0, s1, y0, y1, o0, o1, stoff(f, m)); },
    /** Gebogene Pfosten-Riegel-Fassade entlang einer Punktfolge. */
    glasbogen(b0, d) {
      const n = d.linie.length - 1; for (let i = 0; i < n; i++) { const p = d.linie[i], q = d.linie[i + 1], b1 = new Bau(b0.S, b0.x + p[0] - d.linie[0][0], b0.y, b0.z + p[1] - d.linie[0][1]), [b, l] = wand(b1, p, q), c = glatt(i % 3 ? '#4f7480' : '#5f8a95');
        b.kasten(0, l, d.y0, d.y1, 0.02, 0.08, c); b.kasten(-0.04, 0.04, d.y0, d.y1, 0.06, 0.2, RAHMEN); if (i === n - 1) b.kasten(l - 0.04, l + 0.04, d.y0, d.y1, 0.06, 0.2, RAHMEN); for (const t of [0, 0.36, 0.68, 1]) b.kasten(0, l, d.y0 + (d.y1 - d.y0) * t - 0.04, d.y0 + (d.y1 - d.y0) * t + 0.04, 0.06, 0.16, RAHMEN); }
    },
    /** Kopfbau: dunkler Klinkerkasten, dessen Stirn sich nach oben hinausneigt; darüber ragt das Dach auf Rundstützen weiter. */
    kopfbau(b0, d) {
      const [b, L] = wand(b0, d.von, d.bis), k = farbe(d.farbe || '#5c5d64', 'klinker'), { y0, y1, kipp = 1.1, tiefe: T = 6 } = d, sb = glatt('#8e8d80');
      b.feld([[0, y0, 0], [L, y0, 0], [L, y1, kipp], [0, y1, kipp]], k); for (const s of [0, L]) b.feld([[s, y0, -T], [s, y0, 0], [s, y1, kipp], [s, y1, -T]], k); b.feld([[0, y0, 0], [L, y0, 0], [L, y0, -T], [0, y0, -T]], glatt('#77777a'));
      const o = (y) => (y - y0) / (y1 - y0) * kipp + 0.03, f0 = y0 + (y1 - y0) * 0.42, f1 = y0 + (y1 - y0) * 0.76, a = L * 0.07, e = L * 0.9; b.feld([[a, f0, o(f0)], [e, f0, o(f0)], [e, f1, o(f1)], [a, f1, o(f1)]], GLAS);
      for (const s of rng(a, e, 4)) b.stab([s, f0, o(f0)], [s, f1, o(f1)], 0.09, STAHL); for (const y of [f0, f1]) b.stab([a, y, o(y)], [e, y, o(y)], 0.09, STAHL);
      for (const [s, w] of d.stuetzen || []) b.rund(s, w, d.unten ?? -3, y1 + 0.1, 0.17, 0.17, sb, 10);
    },
    /** Gerade Stahltreppe an einer Wand: von oben (s=0, Höhe h) nach rechts unten, mit Zwischenpodest. */
    stahltreppe(b0, d) {
      const [b] = wand(b0, d.von, d.bis), c = glatt('#4d5357'), w0 = 0.1, w1 = d.breit || 1.4, lauf = (s0, y0, s1, y1) => { const n = Math.max(2, Math.round(Math.abs(y0 - y1) / 0.18)); for (const o of [w0, w1]) { b.stab([s0, y0 - 0.12, o], [s1, y1 - 0.12, o], 0.16, c); b.stab([s0, y0 + 1, o], [s1, y1 + 1, o], 0.05, c); for (let i = 0; i <= n; i++) { const t = i / n, s = s0 + (s1 - s0) * t, y = y0 + (y1 - y0) * t; b.kasten(s - 0.015, s + 0.015, y, y + 1, o - 0.015, o + 0.015, c); } } for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.kasten(s0 + (s1 - s0) * t - 0.14, s0 + (s1 - s0) * t + 0.14, y0 + (y1 - y0) * t - 0.03, y0 + (y1 - y0) * t + 0.01, w0, w1, c); } };
      const { h, u = 0 } = d, m = (h + u) / 2, v = d.v || 1, q = Math.abs(h - m) * 1.55; lauf(1.3 * v, h, (1.3 + q) * v, m); lauf((2.6 + q) * v, m, (2.6 + 2 * q) * v, u);
      for (const [s0, s1, y] of [[0, 1.3, h], [1.3 + q, 2.6 + q, m]]) { const [a, e] = [s0 * v, s1 * v].sort((x, z) => x - z); b.kasten(a, e, y - 0.14, y, w0, w1, c); b.stab([a, y + 1, w1], [e, y + 1, w1], 0.05, c); for (const s of rng(a, e, 8)) b.kasten(s - 0.015, s + 0.015, y, y + 1, w1 - 0.03, w1, c); for (const s of [a + 0.1, e - 0.1]) b.rund(s, w1 - 0.1, u - 0.4, y, 0.05, 0.05, c, 6); }
    },
    /** Turnhallenwand: Waschbetonattika, Betonstützen, Klinkerfelder, dunkle Fensterfelder an den Stellen 'fenster'. */
    turnhalle(b0, d) {
      const [b, L] = wand(b0, d.von, d.bis), n = d.felder, m = L / n, H = d.h, A = d.attika || 1.75, dk = glatt('#3a3431'), c = glatt('#c4c1b8');
      b.kasten(-0.18, L + 0.18, H - A, H, -0.2, 0.2, c); for (let i = 1; i < n; i++) b.kasten(m * i - 0.02, m * i + 0.02, H - A, H, 0.19, 0.21, glatt('#8f8d85')); b.kasten(-0.2, L + 0.2, H, H + 0.08, -0.2, 0.24, glatt('#55524d'));
      for (let i = 0; i <= n; i++) b.kasten(m * i - 0.2, m * i + 0.2, -1.5, H - A, -0.1, 0.16, c);
      for (const i of d.fenster || []) { const a = m * i + 0.25, e = m * (i + 1) - 0.25, y0 = d.y0 ?? 3.1, y1 = H - A, w = e - a; b.kasten(a, e, y0, y1, 0, 0.06, dk); const G = (s0, s1, p, q) => b.kasten(a + w * s0, a + w * s1, y0 + (y1 - y0) * p, y0 + (y1 - y0) * q, 0.05, 0.09, GLAS2); for (const [p, q] of [[0.3, 0.52], [0.55, 0.78]]) { G(0.05, 0.22, p, q); G(0.28, 0.49, p, q); G(0.51, 0.72, p, q); G(0.78, 0.95, p, q); } for (const s of [0.05, 0.28, 0.51, 0.78]) G(s, s + 0.17, 0.04, 0.25); }
      if (d.tuer !== undefined) { const s = d.tuer; b.kasten(s, s + 1.1, 1.7, 3.8, 0.01, 0.08, dk); b.kasten(s - 0.4, s + 1.7, 1.5, 1.68, 0, 1.5, c); for (let i = 0; i < 9; i++) b.kasten(s - 0.4 - (i + 1) * 0.29, s - 0.4 - i * 0.29, 1.68 - (i + 1) * 0.186 - 0.16, 1.68 - (i + 1) * 0.186, 0.15, 1.5, c); b.stab([s - 0.4, 2.6, 1.45], [s - 3, 0.95, 1.45], 0.05, STAHL); b.stab([s - 0.4, 2.6, 1.45], [s + 1.7, 2.6, 1.45], 0.05, STAHL); for (let i = 0; i <= 28; i++) { const q = s + 1.7 - i * 0.168, y = q > s - 0.4 ? 1.68 : 1.68 - (s - 0.4 - q) * 0.64; b.kasten(q - 0.012, q + 0.012, y, y + 0.94, 1.44, 1.46, STAHL); } }
    },
    /** Reihe Bügelständer (quer zur u-Achse eingestellt), k Räder zufällig verteilt. */
    fahrradstaender(b, d, i) {
      const r = zufall(d.saat || i + 5), n = Math.round(d.l / 0.42), c = glatt('#a9adae'); for (const w of [-0.3, 0.3]) b.kasten(-d.l / 2, d.l / 2, 0.02, 0.07, w - 0.03, w + 0.03, STAHL);
      for (let k = 0; k <= n; k++) { const u = -d.l / 2 + k * d.l / n, s = k % 2 ? 1 : -1, h = 0.42 + (k % 2) * 0.12; b.stab([u, 0.05, -0.3 * s], [u, h, 0.05 * s], 0.025, c, 0.025, 3); b.stab([u, h, 0.05 * s], [u, h - 0.06, 0.22 * s], 0.025, c, 0.025, 3); b.stab([u, h - 0.06, 0.22 * s], [u, 0.05, 0.3 * s], 0.025, c, 0.025, 3); }
      const frei = Array.from({ length: n }, (_, k) => k); for (let k = 0; k < (d.raeder || 0) && frei.length; k++) { const p = frei.splice(Math.floor(r() * frei.length), 1)[0], s = d.einseitig || p % 2 ? 1 : -1, q = new Bau(b.S, ...b.p(-d.l / 2 + (p + 0.5) * d.l / n, 0, 0.55 * s)); q.e = [-b.n[0] * s, -b.n[1] * s]; q.n = [-q.e[1], q.e[0]]; fahrrad(q, 0, 0, Math.floor(r() * 97)); }
    },
    /** Überdachter Fahrradstand mit Solardach. */
    solardach(b, d) {
      const B = d.b / 2, T = d.t / 2, h0 = d.h || 2.5, h1 = h0 + (d.fall || 0.7), H = (w) => h0 + (h1 - h0) * (w + T) / (2 * T), c = glatt('#8f9698');
      for (const u of rng(-B + 0.4, B - 0.4, Math.round(d.b / 4.7))) { for (const w of [-T + 0.5, T - 0.5]) b.kasten(u - 0.07, u + 0.07, -0.4, H(w) - 0.1, w - 0.07, w + 0.07, c); b.stab([u, H(-T) - 0.15, -T], [u, H(T) - 0.15, T], 0.16, c); }
      b.feld([[-B, H(T), T], [B, H(T), T], [B, H(-T), -T], [-B, H(-T), -T]], glatt('#c5c9ca')); b.feld([[-B + 0.15, H(-T + 0.15) + 0.09, -T + 0.15], [B - 0.15, H(-T + 0.15) + 0.09, -T + 0.15], [B - 0.15, H(T - 0.15) + 0.09, T - 0.15], [-B + 0.15, H(T - 0.15) + 0.09, T - 0.15]], farbe('#2c3a4c', 'solar')); for (const w of [-T, T]) b.kasten(-B, B, H(w) - 0.14, H(w) + 0.1, w - 0.05, w + 0.05, c);
    },
    /** Kleinspielfeld im Ballfangkäfig. */
    sportkaefig(b, d) {
      const B = d.b / 2, T = d.t / 2, f = glatt(d.farbe || '#4668a8'), g = glatt('#59626a'), li = (u0, u1, w0, w1) => b.kasten(u0, u1, 0.1, 0.112, w0, w1, WEISS);
      b.kasten(-B - 0.5, B + 0.5, -1.2, 0.05, -T - 0.5, T + 0.5, glatt('#b7b3aa')); b.kasten(-B, B, 0, 0.1, -T, T, f);
      for (const w of [-T + 0.5, T - 0.55]) li(-B + 0.5, B - 0.5, w, w + 0.06); for (const u of [-B + 0.5, 0, B - 0.55]) li(u, u + 0.06, -T + 0.5, T - 0.5); for (const s of [-1, 1]) { li(s * (B - 3) - 0.03, s * (B - 3) + 0.03, -2.4, 2.4); for (const w of [-2.4, 2.4]) li(Math.min(s * (B - 3), s * (B - 0.5)), Math.max(s * (B - 3), s * (B - 0.5)), w - 0.03, w + 0.03); }
      const zaun = (p, q, h, lu) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.45), P = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 0; i <= n; i++) { const [u, w] = P(i / n); b.kasten(u - 0.04, u + 0.04, 0, h, w - 0.04, w + 0.04, g); } for (let y = 0.15; y <= h; y += y < 1.05 ? 0.15 : 0.4) b.stab([...[P(0)[0], y, P(0)[1]]], [P(1)[0], y, P(1)[1]], 0.022, g, 0.022, 3); const k = Math.round(l / 0.5); for (let i = 0; i <= k; i++) { const t = i / k, [u, w] = P(t); if (lu && Math.abs(t - 0.5) * l < 1.5) continue; b.kasten(u - 0.008, u + 0.008, 0.05, h, w - 0.008, w + 0.008, g); } };
      zaun([-B, -T], [B, -T], 3, false); zaun([-B, T], [B, T], 3, false); zaun([-B, -T], [-B, T], 4, true); zaun([B, -T], [B, T], 4, true);
      for (const s of [-1, 1]) { const u = s * (B - 0.12); for (const w of [-1.5, 1.5]) b.kasten(u - 0.05, u + 0.05, 0.1, 2.1, w - 0.05, w + 0.05, WEISS); b.kasten(u - 0.05, u + 0.05, 2.0, 2.1, -1.5, 1.5, WEISS); b.kasten(u - s * 0.45 - 0.03, u - s * 0.45 + 0.03, 2.95, 3.85, -0.75, 0.75, WEISS); b.stab([u, 3.3, 0], [u - s * 0.45, 3.3, 0], 0.09, g); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, e = (i + 1) / 10 * 6.2832, m = u - s * 0.75; b.stab([m + Math.cos(a) * 0.23, 3.1, Math.sin(a) * 0.23], [m + Math.cos(e) * 0.23, 3.1, Math.sin(e) * 0.23], 0.03, glatt('#d2582a')); } }
    },
    /** Sechseckige Holzbank rund um einen Baum. */
    baumbank(b, d) { const c = holz('#8d8172'), R = d.radius || 1.35, r = R - 0.55, k = (i, q, y) => [Math.cos(i * 1.0472) * q, y, Math.sin(i * 1.0472) * q]; for (let i = 0; i < 6; i++) { b.feld([k(i, r, 0.46), k(i + 1, r, 0.46), k(i + 1, R, 0.46), k(i, R, 0.46)], c); for (const q of [r, R]) b.feld([k(i, q, 0.38), k(i + 1, q, 0.38), k(i + 1, q, 0.46), k(i, q, 0.46)], c); const [u, , w] = k(i, (r + R) / 2, 0); b.rund(u, w, -0.2, 0.4, 0.12, 0.12, holz('#6c6154'), 7); } },
    /** Dreibock um einen frisch gepflanzten Baum. */
    baumbock(b) { const c = holz('#b18f62'), P = [0, 1, 2].map((i) => [Math.cos(i * 2.094) * 0.55, Math.sin(i * 2.094) * 0.55]); P.forEach(([u, w], i) => { b.rund(u, w, -0.3, 1.75, 0.045, 0.04, c, 6); const [x, z] = P[(i + 1) % 3]; b.stab([u, 1.62, w], [x, 1.62, z], 0.07, c); }); },
    /** Hofleuchte: schlanker grauer Mast, flacher Kopf. */
    mastleuchte(b, d) { const c = glatt('#565b60'), h = d.h || 4.6; b.rund(0, 0, -0.3, h, 0.06, 0.05, c, 8); b.kasten(-0.09, 0.09, h - 0.02, h + 0.07, -0.1, 0.62, c); b.kasten(-0.07, 0.07, h - 0.035, h - 0.015, 0.15, 0.58, glatt('#f3eed8')); },
    /** Liegender oder schräg stehender Kletterstamm. */
    kletterstamm(b, d) { const l = d.l || 3.5, n = (d.n ?? 35) * Math.PI / 180; b.stab([0, -0.3, 0], [Math.cos(n) * l, Math.sin(n) * l + 0.2, 0], 0.62, holz('#8f8474'), 0.5, 9); if (d.stumpf) b.rund(-0.9, 0.7, -0.2, 0.55, 0.33, 0.3, holz('#7d705f'), 9); },
    /** Zweifarbige Kletterwand oder Reckstangen. */
    reck(b) { for (const [u, h] of [[-1.7, 1.1], [0, 1.45], [1.7, 1.8]]) b.rund(u, 0, -0.3, h, 0.06, 0.06, STAHL, 7); b.stab([-1.7, 1.0, 0], [0, 1.0, 0], 0.045, STAHL, 0.045, 6); b.stab([0, 1.38, 0], [1.7, 1.38, 0], 0.045, STAHL, 0.045, 6); },
    /** Halbrund aus Steinstufen für den Unterricht im Freien, offen nach vorn. */
    sitzrund(b, d) { const R = d.radius || 2.6, c = glatt('#b9b3a6'), k = glatt('#a09a8d'), n = 14; for (const [r0, r1, h] of [[R, R + 0.45, 0.4], [R - 0.75, R - 0.3, 0.2]]) for (let i = 0; i < n; i++) { const p = (j, r, y) => { const a = (-20 - 220 * j / n) * Math.PI / 180; return [Math.cos(a) * r, y, Math.sin(a) * r]; }; b.feld([p(i, r0, h), p(i + 1, r0, h), p(i + 1, r1, h), p(i, r1, h)], c, 0.5, 0.45); for (const r of [r0, r1]) b.feld([p(i, r, -0.4), p(i + 1, r, -0.4), p(i + 1, r, h), p(i, r, h)], i % 2 ? k : c, 0.5, h); } },
    /** Windrose als Bild im Pflaster. */
    kompassbild(b, d) { const s = d.b / 2, y = 0.05, r = glatt(d.farbe || '#a4463c'), h = glatt('#e9e4d8'); b.kasten(-s, s, -0.3, y, -s, s, r); const K = (q, c, o, m = 24) => { for (let i = 0; i < m; i++) { const p = (j) => [Math.cos(j / m * 6.2832) * q, y + o, Math.sin(j / m * 6.2832) * q]; b.feld([[0, y + o, 0], p(i), p(i + 1)], c); } }; K(s * 0.8, h, 0.006); K(s * 0.7, glatt('#b9b1a4'), 0.012); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = s * (i % 2 ? 0.42 : 0.68), p = (w, l) => [Math.cos(w) * l, y + 0.018, Math.sin(w) * l]; b.feld([[0, y + 0.018, 0], p(a - 0.4, s * 0.2), p(a, q)], r); b.feld([[0, y + 0.018, 0], p(a, q), p(a + 0.4, s * 0.2)], glatt('#cfc6b6')); } },
    /** Kletterbogen: zwei gebogene Rohre mit Sprossen. */
    kletterbogen(b, d) { const L = (d.l || 4.5) / 2, h = d.h || 2.1, B = (d.b || 1.6) / 2, c = glatt(d.farbe || '#2f6cae'), n = 14, p = (i, w) => { const a = Math.PI * i / n; return [-Math.cos(a) * L, Math.sin(a) * h - 0.1, w]; }; for (let i = 0; i <= n; i++) { if (i < n) for (const w of [-B, B]) b.stab(p(i, w), p(i + 1, w), 0.07, c, 0.07, 5); if (i && i < n) b.stab(p(i, -B), p(i, B), 0.05, c, 0.05, 5); } },
    /** Runder Treppenturm aus Klinker mit schmalem Fensterschlitz. */
    rundturm(b, d) { const r = d.radius || 1.5, h = d.h || 7, k = farbe(d.wand || '#9a5a46', 'klinker'), n = 18, p = (i, y, q = r) => [Math.sin(i / n * 6.2832) * q, y, Math.cos(i / n * 6.2832) * q]; for (let i = 0; i < n; i++) { b.feld([p(i, -1.5), p(i + 1, -1.5), p(i + 1, h), p(i, h)], k); b.feld([p(i, h, r + 0.12), p(i + 1, h, r + 0.12), [0, h + 0.5, 0]], glatt('#a9afb1')); b.feld([p(i, h - 0.18, r + 0.12), p(i + 1, h - 0.18, r + 0.12), p(i + 1, h, r + 0.12), p(i, h, r + 0.12)], glatt('#8f9698')); } b.kasten(-0.36, 0.36, 0.9, h - 0.8, r - 0.25, r + 0.03, glatt(d.rahmen || '#2d97a0')); for (let y = 1; y < h - 1.6; y += 1.15) b.kasten(-0.27, 0.27, y, y + 1.02, r, r + 0.06, GLAS2); },
    /** Runde Sitzkante aus Beton um einen Baum. */
    steinring(b, d) { const r = d.radius || 2.4, c = glatt('#bdb8ab'), n = 20, p = (i, q, y) => [Math.cos(i / n * 6.2832) * q, y, Math.sin(i / n * 6.2832) * q]; for (let i = 0; i < n; i++) { b.feld([p(i, r - 0.35, 0.4), p(i + 1, r - 0.35, 0.4), p(i + 1, r, 0.4), p(i, r, 0.4)], c, 0.7, 0.35); for (const q of [r - 0.35, r]) b.feld([p(i, q, -0.4), p(i + 1, q, -0.4), p(i + 1, q, 0.4), p(i, q, 0.4)], c, 0.7, 0.8); } },
    /** Stehende Holzstämme, zur Mitte hin höher. */
    stammpyramide(b) { const c = holz('#94785a'), e = holz('#c2a57e'); for (const [u, w, h] of [[0, 0, 1.3], [0.42, 0.1, 0.95], [-0.4, 0.14, 1.0], [0.08, 0.42, 0.75], [-0.1, -0.42, 0.85], [0.5, -0.33, 0.55], [-0.52, -0.3, 0.6], [0.5, 0.5, 0.4], [-0.38, 0.55, 0.45]]) { b.rund(u, w, -0.3, h, 0.2, 0.2, c, 8); b.rund(u, w, h, h + 0.02, 0.19, 0.19, e, 8); } },
    /** Sechseckiges Klettergerüst: Pfosten, Querrohre und Seilnetze. */
    kletternetz(b, d) { const R = d.radius || 2.6, c = glatt('#8a6a48'), s = glatt('#3f5f8f'), h = [2.2, 1.7, 2.4, 1.8, 2.3, 1.6], p = (i, y) => [Math.cos(i * 1.0472) * R, y, Math.sin(i * 1.0472) * R]; for (let i = 0; i < 6; i++) { const [u, , w] = p(i, 0), H = Math.min(h[i], h[(i + 1) % 6]) - 0.1; b.rund(u, w, -0.3, h[i], 0.08, 0.08, c, 7); b.stab(p(i, H), p(i + 1, H), 0.07, STAHL, 0.07, 5); if (i % 3 === 2) continue; for (let k = 1; k < 5; k++) { const t = k / 5, a = p(i, 0), e = p(i + 1, 0), q = (y) => [a[0] + (e[0] - a[0]) * t, y, a[2] + (e[2] - a[2]) * t]; b.stab(q(0.2), q(H), 0.03, s, 0.03, 3); } for (const y of [0.3, 0.7, 1.1]) b.stab(p(i, y), p(i + 1, y), 0.03, s, 0.03, 3); } },
    /** Kleines Bolztor aus Metallrohr. */
    bolztor(b, d) { const c = glatt('#e4e6e5'), B = (d.b || 3) / 2, h = d.h || 2; for (const u of [-B, B]) { b.kasten(u - 0.05, u + 0.05, -0.3, h, -0.05, 0.05, c); b.stab([u, h - 0.05, 0], [u, 0, -0.9], 0.05, c); } b.kasten(-B, B, h - 0.1, h, -0.05, 0.05, c); b.stab([-B, 0.05, -0.9], [B, 0.05, -0.9], 0.05, c); },
    /** Mülltonne in Grün auf einem Pfosten. */
    hofeimer(b) { b.rund(0.22, 0, -0.2, 1.25, 0.035, 0.035, STAHL, 6); b.rund(0, 0, 0.45, 1.0, 0.17, 0.2, glatt('#2f7a55'), 10); b.rund(0, 0, 1.0, 1.18, 0.2, 0.1, glatt('#2f7a55'), 10); },
  };
}
/** Sitzmauer oder Stützmauer entlang einer Linie; y0 = fester Bezug, sonst folgt sie dem Boden. */
export function schulLinien({ Bau, glatt }) {
  return {
    betonkante(S, L, y, d) { const c = glatt(d.farbe || '#c9c6bd'), t = (d.t || 0.45) / 2; for (let i = 1; i < L.length; i++) { const [a, e] = [L[i - 1], L[i]], l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.ceil(l / 2.5)); for (let k = 0; k < n; k++) { const q = [0, 1].map((j) => [a[0] + (e[0] - a[0]) * (k + j) / n, a[1] + (e[1] - a[1]) * (k + j) / n]), m = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], b = new Bau(S, m[0], d.y0 ?? y(...m), m[1]); b.e = [(e[0] - a[0]) / l, (e[1] - a[1]) / l]; b.n = [-b.e[1], b.e[0]]; b.kasten(-l / n / 2 - t * 0.6, l / n / 2 + t * 0.6, d.u ?? -1.2, d.h || 0.45, -t, t, c); } } },
  };
}
