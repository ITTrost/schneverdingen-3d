// Bausteine für Camp Reinsehlen: Holzpavillons der Lodge, MehrBlick-Häuser, Gasthaus-Pavillon, Zelte, Kletterturm und die
// Kunst auf der Prärie. Wird von ausflug.js eingebunden; Lage und Maße stehen in data/ausflug.json.

export function campDinge({ Bau, zufall, glatt, farbe }) {
  const holz = (h) => [...glatt(h).slice(0, 3), 8 / 255], bretter = (h) => farbe(h, 'bretter');   // 8 = Holz ohne dunklen Spritzwasserrand
  const ORANGE = holz('#a9622f'), BALKEN = holz('#a87a4c'), DECK = holz('#7a4a37'), GRAUHOLZ = holz('#8f887c'), GLAS = glatt('#3c4c56'), GLAS2 = glatt('#5a6d76'), MATT = glatt('#b9c7c1'), WEISS = glatt('#eeefec'), HELL = glatt('#dfe2df'), SCHWARZ = glatt('#25282a'), STAHL = glatt('#9ba3a7'), SEIL = glatt('#33363a'), GUMMI = glatt('#1b1c1e'), MINT = '#ccd5bd';
  /** Rahmen einer Wand: s läuft von außen gesehen nach rechts, o zeigt nach außen. */
  const wand = (b0, d) => { const [a, e] = [d.von, d.bis], l = Math.hypot(e[0] - a[0], e[1] - a[1]), b = new Bau(b0.S, b0.x, b0.y, b0.z); b.e = [(e[0] - a[0]) / l, (e[1] - a[1]) / l]; b.n = [-b.e[1], b.e[0]]; return [b, l]; };
  const zug = (b, L, d, c, n = 4) => { for (let i = 1; i < L.length; i++) b.stab(L[i - 1], L[i], d, c, d, n); };
  /** Fenster mit Holzrahmen in der Wandebene o; k Flügel, die i-te Scheibe dunkel. */
  const fenster = (b, s, y0, w, h, o, k, rahmen, scheibe = GLAS, r = 0.09) => { const v = Math.sign(o) || 1, z = Math.abs(o), K = (s0, s1, a, e, q0, q1, c) => b.kasten(s0, s1, a, e, Math.min(o, o + v * q1), Math.max(o + v * q0, o + v * q1), c); void z; K(s - w / 2, s + w / 2, y0, y0 + h, 0, 0.03, scheibe); for (let i = 0; i <= k; i++) { const q = s - w / 2 + w * i / k; K(q - r / 2, q + r / 2, y0, y0 + h, 0, 0.08, rahmen); } for (const y of [y0, y0 + h - r]) K(s - w / 2 - r / 2, s + w / 2 + r / 2, y, y + r, 0, 0.08, rahmen); };
  /** Holzstuhl mit Armlehnen, Blick nach +o·blick. */
  const stuhl = (b, s, y, o, c, v = 1) => { for (const q of [-0.24, 0.24]) { b.kasten(s + q - 0.03, s + q + 0.03, y, y + 0.62, o + 0.2 * v - 0.03, o + 0.2 * v + 0.03, c); b.kasten(s + q - 0.03, s + q + 0.03, y, y + 0.92, o - 0.24 * v - 0.03, o - 0.24 * v + 0.03, c); b.kasten(s + q - 0.035, s + q + 0.035, y + 0.6, y + 0.64, o - 0.26, o + 0.26, c); } b.kasten(s - 0.26, s + 0.26, y + 0.4, y + 0.45, o - 0.25, o + 0.25, c); b.kasten(s - 0.24, s + 0.24, y + 0.6, y + 0.9, o - 0.27 * v - 0.02, o - 0.27 * v + 0.02, c); };
  const reifen = (b, u, y, w, r, quer) => { const n = 12, P = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; P.push(quer ? [u, y + Math.sin(a) * r, w + Math.cos(a) * r] : [u + Math.cos(a) * r, y + Math.sin(a) * r, w]); } zug(b, P, 0.17, GUMMI, 5); };
  const bohlenstapel = (b, u, w, l, laengsU) => { const c = holz('#857a6c'), t = 0.21; if (laengsU) b.kasten(u - l / 2, u + l / 2, 0.02, 0.46, w - t, w + t, c); else b.kasten(u - t, u + t, 0.02, 0.46, w - l / 2, w + l / 2, c); };

  return {
    /** Hotelpavillon: Wandlinie der Prärieseite. Pult- oder Satteldach auf Sparren, ringsum Holzdeck mit Pfosten; n Zimmer. */
    pavillon(b0, d) {
      const [b, L] = wand(b0, d), T = d.tiefe || 6.6, u = d.ue || 1.5, D = 0.42, satt = d.first, mint = bretter(d.wand || MINT), n = d.zimmer, m = L / n;
      const ho = d.hoch ?? 4.0, ti = d.tief ?? 2.95, H = satt ? (o) => d.first - (d.first - ti) * Math.abs(o + T / 2) / (T / 2 + u) : (o) => ti + (ho - ti) * (o + T + u) / (T + 2 * u);   // Unterkante Dach
      // Deck mit Randbohle und Punktfundamenten
      b.kasten(-u, L + u, D - 0.1, D, -T - u, u, DECK); for (const [o0, o1] of [[u - 0.05, u], [-T - u, -T - u + 0.05]]) b.kasten(-u, L + u, D - 0.26, D, o0, o1, holz('#5d382b')); for (const [s0, s1] of [[-u, -u + 0.05], [L + u - 0.05, L + u]]) b.kasten(s0, s1, D - 0.26, D, -T - u, u, holz('#5d382b'));
      for (let s = -u + 0.4; s < L + u; s += 4.55) for (const o of [u - 0.4, -T - u + 0.4]) b.kasten(s - 0.25, s + 0.25, -0.6, D - 0.2, o - 0.2, o + 0.2, HELL);
      // Wände über dem Klotz aus landmarks.json bis unters Dach
      const top = (s) => { const P = satt ? [[s, 0, 0], [s, 0, -T], [s, H(-T), -T], [s, H(-T / 2), -T / 2], [s, H(0), 0]] : [[s, 0, 0], [s, 0, -T], [s, H(-T), -T], [s, H(0), 0]]; b.S.flaeche(P.map((q) => b.p(...q)), P.map((q) => [q[2], q[1]]), mint); };
      top(-0.02); top(L + 0.02); for (const o of [0.02, -T - 0.02]) b.feld([[0, 0, o], [L, 0, o], [L, H(o), o], [0, H(o), o]], mint);
      // Sparren, Pfetten, Pfosten
      const teile = satt ? [[u, -T / 2], [-T / 2, -T - u]] : [[u, -T - u]];
      for (let s = -u + 0.06; s <= L + u; s += 0.91) for (const [p, q] of teile) b.stab([s, H(p) - 0.1, p], [s, H(q) - 0.1, q], 0.15, BALKEN);
      const st = Math.max(2, Math.round(L / 4.55)); for (const o of [u - 0.22, -T - u + 0.3]) { b.kasten(-u + 0.1, L + u - 0.1, H(o) - 0.38, H(o) - 0.18, o - 0.07, o + 0.07, BALKEN); for (let i = 0; i <= st; i++) { const s = L * i / st; b.kasten(s - 0.09, s + 0.09, D, H(o) - 0.3, o - 0.07, o + 0.07, BALKEN); } for (const s of [-u + 0.25, L + u - 0.25]) b.kasten(s - 0.09, s + 0.09, D, H(o) - 0.3, o - 0.07, o + 0.07, BALKEN); }
      // Dach: Wellblech auf Holzschalung
      const blech = farbe(d.dach || '#b9bec0', 'trapez'), kante = satt ? BALKEN : holz('#8a7a66');
      for (const [p, q] of teile) { const e = [[-u, p], [L + u, p], [L + u, q], [-u, q]]; b.feld(e.map(([s, o]) => [s, H(o), o]), holz('#a8794b')); b.feld(e.map(([s, o]) => [s, H(o) + 0.17, o]), blech, L + 2 * u, Math.abs(p - q)); for (const s of [-u, L + u]) b.feld([[s, H(p), p], [s, H(q), q], [s, H(q) + 0.17, q], [s, H(p) + 0.17, p]], kante); for (const o of [p, q]) if (o !== -T / 2) b.feld([[-u, H(o), o], [L + u, H(o), o], [L + u, H(o) + 0.17, o], [-u, H(o) + 0.17, o]], kante); }
      if (satt) b.kasten(-u, L + u, H(-T / 2) + 0.13, H(-T / 2) + 0.21, -T / 2 - 0.16, -T / 2 + 0.16, glatt('#a8adaf'));
      for (let i = 1; i < n; i += 2) b.stab([m * i, H(-T * 0.72), -T * 0.72], [m * i, H(-T * 0.72) + 0.6, -T * 0.72], 0.12, STAHL, 0.12, 8);
      // Prärieseite: große Verglasung, zwei Stühle; Hofseite: Tür und schmales Fenster, paarweise gespiegelt
      for (let i = 0; i < n; i++) {
        const c = m * (i + 0.5), v = i % 2 ? 1 : -1, y1 = Math.min(H(0) - 0.5, 3.05);
        if (!(d.sauna && i >= n - 2)) { fenster(b, c, D + 0.02, m * 0.68, y1 - D, 0.03, 3, ORANGE, i % 3 ? GLAS : GLAS2, 0.12); b.kasten(c + m * 0.42 - 0.07, c + m * 0.42 + 0.07, 2.2, 2.45, 0.03, 0.16, STAHL); for (const q of [-0.75, 0.6]) stuhl(b, c + q, D, 0.75, holz('#97603a')); b.kasten(c - 0.22, c + 0.2, D + 0.42, D + 0.46, 0.6, 0.98, holz('#97603a')); }
        const t = c + v * m * 0.16, f = c + v * m * 0.36, w = -T - 0.03; b.kasten(t - 0.55, t + 0.55, D, D + 2.22, w - 0.07, w, ORANGE); b.kasten(t - 0.36, t + 0.36, D + 0.15, D + 2.05, w - 0.09, w, MATT); b.kasten(f - 0.36, f + 0.36, D, D + 2.22, w - 0.07, w, ORANGE); b.kasten(f - 0.24, f + 0.24, D + 0.12, D + 2.1, w - 0.09, w, MATT); b.kasten(c - v * m * 0.12 - 0.06, c - v * m * 0.12 + 0.06, 2.1, 2.32, w - 0.13, w, STAHL);
      }
      if (d.sauna) { const s0 = L - 2 * m; b.kasten(s0, L - 0.4, D - 0.1, D, u, u + 2.6, DECK); for (const s of [s0, L - 0.4]) b.kasten(s - 0.05, s + 0.05, 0, 2.3, u, u + 2.6, GRAUHOLZ); fenster(b, s0 + m, D, m * 1.5, 2.3, 0.03, 4, ORANGE); }
      for (const [s, v] of [[-0.03, -1], [L + 0.03, 1]]) { b.kasten(Math.min(s, s + v * 0.07), Math.max(s, s + v * 0.07), D, D + 2.35, -1.7, -0.25, ORANGE); b.kasten(Math.min(s, s + v * 0.09), Math.max(s, s + v * 0.09), D + 0.12, D + 2.22, -1.58, -0.37, GLAS); }
    },
    /** MehrBlick-Haus: Wandlinie der Nordostseite. Zwei Geschosse Lärchenholz, Balkone mit Glasbrüstung, Laubengang, Gründach als Pult. */
    mehrblick(b0, d) {
      const [b, L] = wand(b0, d), T = 7.28, A = 2.35, G = 2.1, n = 10, m = L / n, laerche = bretter('#b5a48f'), GRUEN = glatt('#c3d6cd'), RAHMEN = holz('#a3683a'), R = glatt('#d9dad5'), r = zufall(L * 10 | 0), H = (o) => 6.02 + (7.38 - 6.02) * (o + T + G + 0.5) / (T + G + A + 1), ue = 0.75, OG = 3.02;
      const giebel = (s) => { const P = [[s, 0, 0], [s, 0, -T], [s, H(-T), -T], [s, H(0), 0]]; b.S.flaeche(P.map((q) => b.p(...q)), P.map((q) => [q[2], q[1]]), laerche); }; giebel(-0.02); giebel(L + 0.02); b.feld([[0, 0, 0.02], [L, 0, 0.02], [L, H(0), 0.02], [0, H(0), 0.02]], laerche); b.feld([[0, 0, -T - 0.02], [L, 0, -T - 0.02], [L, H(-T), -T - 0.02], [0, H(-T), -T - 0.02]], laerche);
      // Balkonplatte, Terrasse, Glasbrüstung
      b.kasten(-0.3, L + 0.3, OG - 0.28, OG, 0, A, WEISS); b.kasten(-0.3, L + 0.3, -0.25, 0.12, 0, A - 0.2, holz('#8d7a66')); b.feld([[-0.3, OG - 0.05, A - 0.06], [L + 0.3, OG - 0.05, A - 0.06], [L + 0.3, OG + 1, A - 0.06], [-0.3, OG + 1, A - 0.06]], glatt('#a9bfbd')); b.stab([-0.3, OG + 1.03, A - 0.06], [L + 0.3, OG + 1.03, A - 0.06], 0.05, STAHL); for (let i = 0; i <= n * 2; i++) { const s = -0.27 + (L + 0.54) * i / (n * 2); b.kasten(s - 0.02, s + 0.02, OG - 0.1, OG + 1.03, A - 0.05, A - 0.01, STAHL); }
      for (const s of [-0.28, L + 0.28]) { b.feld([[s, OG, 0], [s, OG, A], [s, OG + 1, A], [s, OG + 1, 0]], glatt('#a9bfbd')); b.stab([s, OG + 1.03, 0], [s, OG + 1.03, A], 0.05, STAHL); }
      for (let i = 0; i < n; i++) for (const y of [0.12, OG]) {
        const c = m * (i + 0.47), h = y > 1 ? 2.45 : 2.4; fenster(b, c, y, m * 0.68, h, 0.03, 3, RAHMEN, GLAS, 0.1); b.kasten(c - m * 0.33, c - m * 0.33 + m * 0.2, y + 0.1, y + h - 0.1, 0.03, 0.075, r() < 0.5 ? glatt('#d6d4cc') : GLAS2);
        const s = m * (i + 0.93); if (i < n - 1) { const P = [[s, y + 0.05, 0.05], [s, y + 0.05, 1.7], [s, y + 1.25, 1.7], [s, y + 2.1, 1.05], [s, y + 2.1, 0.05]]; b.S.flaeche(P.map((q) => b.p(...q)), P.map((q) => [q[2], q[1]]), GRUEN); }
        for (const q of [-0.7, 0.55]) stuhl(b, c + q, y, 0.95, holz('#c08a50')); b.kasten(c - 0.28, c + 0.16, y + 0.62, y + 0.66, 0.75, 1.15, holz('#c08a50'));
      }
      // Laubengang mit Türen auf der Straßenseite
      const w = -T - 0.03; b.kasten(-0.1, L + 0.1, OG - 0.25, OG, -T - G, -T, WEISS); b.kasten(-0.1, L + 0.1, -0.25, 0.1, -T - G, -T, HELL);
      for (let i = 0; i <= n; i++) b.kasten(m * i - 0.07, m * i + 0.07, 0, H(-T - G) - 0.1, -T - G + 0.02, -T - G + 0.16, R); for (const h of [0.2, 0.4, 0.6, 0.8, 1.04]) b.stab([0, OG + h, -T - G + 0.09], [L, OG + h, -T - G + 0.09], h > 1 ? 0.06 : 0.03, STAHL);
      for (let i = 0; i < n; i++) for (const y of [0.1, OG]) { const c = m * (i + 0.5), v = i % 2 ? 1 : -1; b.kasten(c + v * 1.1 - 0.52, c + v * 1.1 + 0.52, y, y + 2.15, w - 0.05, w, glatt('#5d6163')); b.kasten(c - v * 0.5 - 0.4, c - v * 0.5 + 0.4, y + 1.15, y + 2.15, w - 0.05, w, GLAS); b.kasten(c + v * 1.75 - 0.05, c + v * 1.75 + 0.05, y + 1.8, y + 2.05, w - 0.1, w, STAHL); }
      // Pultdach: weiße Sparren und Kante, oben Sedum
      const o0 = A + ue - 0.3, o1 = -T - G - ue + 0.3; for (let s = -ue + 0.1; s <= L + ue; s += 1.12) b.stab([s, H(o0) - 0.12, o0 - 0.08], [s, H(o1) - 0.12, o1 + 0.08], 0.17, R);
      const e = [[-ue, o0], [L + ue, o0], [L + ue, o1], [-ue, o1]]; b.feld(e.map(([s, o]) => [s, H(o) - 0.02, o]), R); e.forEach(([s, o], i) => { const [s2, o2] = e[(i + 1) % 4]; b.feld([[s, H(o) - 0.02, o], [s2, H(o2) - 0.02, o2], [s2, H(o2) + 0.3, o2], [s, H(o) + 0.3, o]], WEISS); });
      const F = ['#94564a', '#8a4d44', '#a0654f', '#8d6a4c', '#7f7a45', '#8b8848', '#9a5d50', '#844a42'].map((h) => glatt(h)), sn = Math.round((L + 2 * ue - 0.5) / 0.8), on = 14, S = (i) => -ue + 0.25 + (L + 2 * ue - 0.5) * i / sn, O = (j) => o1 + 0.25 + (o0 - o1 - 0.5) * j / on; b.feld(e.map(([s, o]) => [s, H(o) + 0.27, o]), WEISS);
      for (let i = 0; i < sn; i++) for (let j = 0; j < on; j++) { const g = Math.sin(i * 0.5) + Math.cos(j * 0.7 + i * 0.23), f = F[Math.min(7, Math.floor(r() * 5) + (g > 0.6 ? 3 : 0))], y = 0.31; b.feld([[S(i), H(O(j)) + y, O(j)], [S(i + 1), H(O(j)) + y, O(j)], [S(i + 1), H(O(j + 1)) + y, O(j + 1)], [S(i), H(O(j + 1)) + y, O(j + 1)]], f); }
    },
    /** Dach und Glasfronten des Gasthaus-Pavillons: quadratisches Zeltdach mit Laterne, a = halbe Dach-, w = halbe Wandbreite. */
    lichtpavillon(b, d) {
      const { a, w } = d, BLECH = farbe('#9fb3bd', 'falz'), y0 = 3.05, y1 = 4.95, l = 2.45, D = glatt('#3a4146'), ring = (r, y) => [[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]];
      const mantel = (P, Q, c) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.feld([P[i], P[j], Q[j], Q[i]], c, 2 * Math.abs(P[0][2]), 5); } };
      mantel(ring(a, y0 + 0.22), ring(l, y1 + 0.02), BLECH); mantel(ring(a, y0), ring(a, y0 + 0.22), D); b.feld(ring(a, y0), glatt('#e3e2dc'));
      mantel(ring(l, y1 - 0.1), ring(l, y1 + 0.85), GLAS2); for (const s of [[1, 0], [0, 1]]) for (const v of [-1, 1]) for (let i = 0; i <= 4; i++) { const q = -l + 2 * l * i / 4, u = s[0] ? q : v * l, z = s[0] ? v * l : q; b.kasten(u - 0.06, u + 0.06, y1 - 0.1, y1 + 0.85, z - 0.06, z + 0.06, D); }
      mantel(ring(l + 0.75, y1 + 0.85), ring(l + 0.75, y1 + 0.99), D); b.feld(ring(l + 0.75, y1 + 0.85), HELL); mantel(ring(l + 0.75, y1 + 0.99), ring(0.02, y1 + 1.95), BLECH);
      // Pfosten vor den beiden Prärieseiten, dunkle Falttüren, einige offen
      for (let i = 0; i < 5; i++) { const q = -a + 0.35 + (2 * a - 0.7) * i / 4; b.stab([q, 0, a - 0.35], [q, y0, a - 0.35], 0.13, D, 0.13, 8); if (i < 4) b.stab([-a + 0.35, 0, q], [-a + 0.35, y0, q], 0.13, D, 0.13, 8); }
      const front = (K) => { K(-w + 1.1, w - 1.1, 2.5, 2.62, 0, 0.1, D); K(-w + 1.1, w - 1.1, 0.05, 2.55, 0, 0.03, GLAS); const n = 10; for (let i = 0; i <= n; i++) { const q = -w + 1.1 + (2 * w - 2.2) * i / n; if (i === 3 || i === 4) continue; K(q - 0.045, q + 0.045, 0.05, 2.55, 0, 0.09, D); } for (const q of [2, 5]) { const s = -w + 1.1 + (2 * w - 2.2) * q / n; K(s - 0.04, s + 0.04, 0.1, 2.5, 0, 0.85, GLAS2); } K(-w + 0.45, -w + 0.6, 1.2, 2.2, 0, 0.1, STAHL); };
      front((q0, q1, h0, h1, t0, t1, c) => b.kasten(q0, q1, h0, h1, w + t0, w + t1, c)); front((q0, q1, h0, h1, t0, t1, c) => b.kasten(-w - t1, -w - t0, h0, h1, q0, q1, c));
    },
    /** Loungezelt: spitzbogige Holzrippen, cremefarbene Plane, Holzboden mit Polstern; offen nach vorn. */
    loungezelt(b, d) {
      const B = d.b || 4.4, T = d.t || 4.6, H = d.h || 3.5, CREME = glatt('#ece3cc'), RIPPE = holz('#6b3c23'), n = 10, Q = (H * H + B * B / 4) / B, w1 = Math.acos((Q - B / 2) / Q), bogen = (o, k, lehn) => [-1, 1].flatMap((v) => Array.from({ length: n + 1 }, (_, i) => { const t = v < 0 ? i / n : 1 - i / n, a = t * w1; return [v * k * (B / 2 - Q + Q * Math.cos(a)), 0.1 + k * Q * Math.sin(a), o + lehn * t * t]; }));
      const R = [bogen(-T / 2, 0.98, -0.7), bogen(-T / 6, 0.84, -0.15), bogen(T / 6, 0.84, 0.15), bogen(T / 2, 1, 0.8)];
      b.kasten(-B / 2, B / 2, 0.05, 0.3, -T / 2, T / 2, holz('#8b5232')); for (let k = 0; k < 3; k++) for (let i = 0; i < R[0].length - 1; i++) b.feld([R[k][i], R[k][i + 1], R[k + 1][i + 1], R[k + 1][i]], CREME);
      for (const k of [0, 3]) zug(b, R[k], 0.24, RIPPE); for (const k of [1, 2]) zug(b, R[k], 0.12, RIPPE); const P = R[0].filter((_, i) => i % 2 === 0); for (let i = 1; i < P.length - 1; i++) b.feld([P[0], P[i], P[i + 1]], CREME);
      const S = glatt('#75695c'); b.kasten(-1.5, 1.5, 0.3, 0.72, -T / 2 + 0.7, -T / 2 + 1.5, S); b.kasten(-1.5, 1.5, 0.3, 1.1, -T / 2 + 0.5, -T / 2 + 0.75, S); b.kasten(-1.5, -0.8, 0.3, 0.72, -T / 2 + 1.5, 0.4, S); for (const [u, w] of [[0.5, 0.4], [0.9, 1.2]]) b.rund(u, w, 0.3, 0.68, 0.33, 0.33, glatt('#8b7f70'), 10);
    },
    /** Stretchzelt: helle Plane über Masten; masten = [[u, w, Höhe], …], Rand hängt durch und ist abgespannt. */
    stretchzelt(b, d) {
      const B = d.b, T = d.t, C = glatt(d.farbe || '#efece1'), HOLZ = holz('#8a5a34'), n = 18, m = 14, M = d.masten, h0 = 2.3;
      const P = (i, j) => { const p = i / n * 2 - 1, q = j / m * 2 - 1, u = p * B / 2 * (1 - 0.13 * (1 - q * q) * p * p), w = q * T / 2 * (1 - 0.13 * (1 - p * p) * q * q); let y = h0 - 0.35 * (p * p + q * q) + 0.2; for (const [mu, mw, mh] of M) y = Math.max(y, h0 + (mh - h0) * Math.max(0, 1 - Math.hypot(u - mu, w - mw) / 4.6) ** 1.7); if (Math.abs(p * q) > 0.72) y += 0.35; return [u, y, w]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.feld([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], C);
      for (const [u, w, h] of M) b.stab([u, -0.1, w], [u, h + 0.15, w], 0.11, HOLZ, 0.09, 7);
      for (const [i, j] of [[0, 0], [n, 0], [n, m], [0, m], [n / 2, 0], [n / 2, m], [0, m / 2], [n, m / 2]]) { const q = P(i, j), k = Math.hypot(q[0], q[2]), v = [q[0] / k, q[2] / k]; b.stab([q[0] + v[0] * 0.2, -0.1, q[2] + v[1] * 0.2], [q[0] + v[0] * 0.05, q[1] + 0.3, q[2] + v[1] * 0.05], 0.09, HOLZ, 0.08, 6); b.stab([q[0], q[1] + 0.1, q[2]], [q[0] + v[0] * 2.1, 0, q[2] + v[1] * 2.1], 0.025, SEIL); }
    },
    /** Hängematte auf gebogenem Holzgestell. */
    haengematte(b) { const H = holz('#7b4a2b'), P = Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return [t * 1.95, 0.08 + 1.25 * Math.abs(t) ** 2.3, 0]; }); zug(b, P, 0.12, H); for (const s of [-1, 1]) b.kasten(s * 0.75 - 0.06, s * 0.75 + 0.06, 0, 0.1, -0.6, 0.6, H); const T = (i) => { const t = i / 8 * 2 - 1; return [t * 1.45, 0.58 + 0.52 * t * t, 0.42 * (1 - t * t * 0.55)]; }; for (let i = 0; i < 8; i++) { const [a, e] = [T(i), T(i + 1)]; b.feld([[a[0], a[1], a[2]], [e[0], e[1], e[2]], [e[0], e[1], -e[2]], [a[0], a[1], -a[2]]], i % 2 ? WEISS : glatt('#c9d2d3')); } for (const s of [-1, 1]) b.stab([s * 1.45, 1.1, 0], [s * 1.95, 1.33, 0], 0.03, SEIL); },
    /** Dunkle Pollerleuchte mit Lichtband. */
    pollerlicht(b, d) { const h = d.h || 0.95; b.rund(0, 0, -0.2, h - 0.2, 0.09, 0.09, glatt('#3f454a'), 8); b.rund(0, 0, h - 0.2, h - 0.08, 0.075, 0.075, glatt('#f3e9c4'), 8); b.rund(0, 0, h - 0.08, h, 0.09, 0.08, glatt('#3f454a'), 8); },
    /** Feuerstelle: Stahlschale (oder Findlingsring), Balkenbänke ringsum, Pflasterkante mit Radius rand. */
    feuerplatz(b, d) {
      const R = d.rand, r = zufall(R * 10 | 0); if (R) for (let i = 0, n = Math.round(R * 6.28 / 0.34); i < n; i++) { const a = i / n * 6.2832, u = Math.sin(a) * R, w = Math.cos(a) * R; b.stab([u - Math.cos(a) * 0.15, 0, w + Math.sin(a) * 0.15], [u + Math.cos(a) * 0.15, 0, w - Math.sin(a) * 0.15], 0.17, glatt(['#a5a199', '#8f8b84', '#b3aea4'][Math.floor(r() * 3)])); }
      if (d.schale) { const S = glatt('#3b2f2a'); [[0.2, 0.45, 0.02, 0.18], [0.45, 0.66, 0.18, 0.42], [0.66, 0.72, 0.42, 0.75]].forEach(([p, q, y0, y1]) => b.rund(0, 0, y0, y1, p, q, S, 18)); b.rund(0, 0, 0.74, 0.76, 0.56, 0.56, glatt('#1a1716'), 18); }
      else { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; b.stein(Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0.42, 0.34, 0.36, glatt('#8e887d'), i + 2); } b.rund(0, 0, 0, 0.06, 0.6, 0.6, glatt('#2b2725'), 10); }
      const n = d.baenke || 4; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832, q = d.abstand || 2.1, u = Math.sin(a) * q, w = Math.cos(a) * q, l = 0.75, c = holz(i % 2 ? '#9b9084' : '#857a6e'); b.stab([u - Math.cos(a) * l, 0.27, w + Math.sin(a) * l], [u + Math.cos(a) * l, 0.27, w - Math.sin(a) * l], 0.46, c); if (i % 2) b.rund(u + Math.cos(a) * 1.15, w - Math.sin(a) * 1.15, 0, 0.5, 0.2, 0.2, holz('#7d7266'), 9); }
    },
    /** Hochseilturm der HöhenwegArena: Außenring aus Baumstämmen, innen Stahlmasten mit Rundgang, dazwischen Übungen. */
    kletterturm(b, d) {
      const R = d.radius, H = d.h, n = 12, k = 6, r = zufall(8), STAMM = holz('#7f6a55'), BRETT = holz('#8d7a63'), ROHR = glatt('#aab1b5'), an = (i, q, m = n) => { const a = (i + 0.5) / m * 6.2832; return [Math.sin(a) * q, Math.cos(a) * q]; }, A = Array.from({ length: n }, (_, i) => an(i, R)), I = Array.from({ length: k }, (_, i) => an(i, R * 0.42, k));
      const EB = [4.6, 8.4, 12.4, 16.2, 19.2], platte = ([u, w], y, g = 0.95) => { b.kasten(u - g, u + g, y - 0.1, y, w - g, w + g, BRETT); for (const s of [-1, 1]) { b.stab([u + s * g * 0.9, y - 0.08, w], [u, y - 1.1, w], 0.09, STAMM); b.stab([u, y - 0.08, w + s * g * 0.9], [u, y - 1.1, w], 0.09, STAMM); } };
      A.forEach((p) => b.stab([p[0], -0.8, p[1]], [p[0], H * (0.97 + r() * 0.06), p[1]], 0.46, STAMM, 0.32, 9)); I.forEach((p) => b.stab([p[0], -0.8, p[1]], [p[0], H + 0.8, p[1]], 0.28, ROHR, 0.28, 9)); b.stab([0, -0.8, 0], [0, d.mast, 0], 0.34, ROHR, 0.2, 9);
      // Rundgang im Kern auf zwei Ebenen
      for (const y of [EB[1], EB[3]]) for (let i = 0; i < k; i++) { const [p, q] = [I[i], I[(i + 1) % k]], z = (v, f) => [v[0] * f, v[1] * f]; const [a, e, c, g] = [z(p, 1.12), z(q, 1.12), z(q, 0.8), z(p, 0.8)]; for (const h of [0, -0.12]) b.feld([[a[0], y + h, a[1]], [e[0], y + h, e[1]], [c[0], y + h, c[1]], [g[0], y + h, g[1]]], BRETT); b.stab([a[0], y - 0.08, a[1]], [e[0], y - 0.08, e[1]], 0.2, ROHR); for (const h of [0.55, 1.05]) b.stab([a[0], y + h, a[1]], [e[0], y + h, e[1]], 0.07, STAMM); }
      for (const y of [EB[0], EB[2], EB[4]]) for (let i = 0; i < k; i++) b.stab([I[i][0], y, I[i][1]], [I[(i + 1) % k][0], y, I[(i + 1) % k][1]], 0.12, ROHR);
      EB.forEach((y, e) => A.forEach((p, i) => {
        if ((i + e) % 7 === 6) return; platte(p, y); const q = A[(i + 1) % n], art = (i * 3 + e * 5) % 7, l = (t, h, s = 0) => [p[0] + (q[0] - p[0]) * t + s * (q[1] - p[1]) * 0.12, h, p[1] + (q[1] - p[1]) * t - s * (q[0] - p[0]) * 0.12];
        b.stab(l(0, y + 1.9), l(1, y + 1.9), 0.035, SEIL);
        if (art === 0 || art === 4) b.stab(l(0.08, y - 0.2), l(0.92, y - 0.2), 0.3, holz('#92785b'), 0.26, 8);                     // Balancierstamm
        else if (art === 1) for (let t = 0.16; t < 0.9; t += 0.115) { b.stab(l(t, y + 1.9), l(t, y - 0.1), 0.02, SEIL); b.stab(l(t, y - 0.15, -1.6), l(t, y - 0.15, 1.6), 0.12, BRETT); }   // Hängebrücke
        else if (art === 2) for (let t = 0.2; t < 0.9; t += 0.2) { b.stab(l(t, y + 1.9), l(t, y + 0.35), 0.025, SEIL); reifen(b, ...l(t, y), 0.34, i % 2); }                          // Reifen
        else if (art === 3) { for (const s of [-1, 1]) b.stab(l(0, y - 0.05, s), l(1, y - 0.05, s), 0.04, SEIL); for (let t = 0.12; t < 0.9; t += 0.08) b.stab(l(t, y + 0.9 + 0.5 * Math.sin(t * 9)), l(t, y - 0.6), 0.13, holz('#a08a6c'), 0.13, 6); }   // hängende Hölzer
        else if (art === 5) { b.stab(l(0, y - 0.05), l(1, y - 0.05), 0.05, SEIL); for (let t = 0.1; t < 0.92; t += 0.1) b.stab(l(t, y + 1.9), l(t, y + 1.35), 0.12, glatt(i % 2 ? '#b8322b' : '#d9d5c8'), 0.12, 5); }
        else for (const s of [-1, 1]) b.stab(l(0, y - 0.05 + (s > 0 ? 1.9 : 0), s * 0.5), l(1, y - 0.05 + (s < 0 ? 1.9 : 0), s * 0.5), 0.05, SEIL);
        if (i % 2 === 0) { const c = I[Math.floor(i / 2)]; b.stab([p[0], y - 0.15, p[1]], [c[0], y - 0.15, c[1]], (i + e) % 4 ? 0.05 : 0.27, (i + e) % 4 ? SEIL : holz('#8a725a'), (i + e) % 4 ? 0.05 : 0.24, 6); b.stab([p[0], y + 1.8, p[1]], [c[0], y + 1.8, c[1]], 0.03, SEIL); }
      }));
      for (let i = 0; i < n; i++) { b.stab([A[i][0], H - 0.3, A[i][1]], [0, d.mast - 0.4, 0], 0.045, SEIL); b.stab([A[i][0], H - 0.3, A[i][1]], [A[(i + 1) % n][0], H - 0.3, A[(i + 1) % n][1]], 0.06, ROHR); if (i % 2) b.stab([A[i][0], H - 0.5, A[i][1]], [...I[(i - 1) / 2].slice(0, 1), H - 0.5, I[(i - 1) / 2][1]], 0.12, ROHR); }
      for (let i = 0; i < 4; i++) { const p = A[i * 3 + 1]; b.stab([p[0], H * 0.95, p[1]], [p[0] * 1.55, 0, p[1] * 1.55], 0.04, SEIL); }
      // Einstieg: Leiter und Holzhaus im Kern
      for (const s of [-0.35, 0.35]) b.stab([A[0][0] + s, 0, A[0][1] + 0.9], [A[0][0] + s, EB[0] + 1, A[0][1] + 0.5], 0.1, STAMM); for (let y = 0.4; y < EB[0]; y += 0.42) b.stab([A[0][0] - 0.35, y, A[0][1] + 0.9 - y * 0.075], [A[0][0] + 0.35, y, A[0][1] + 0.9 - y * 0.075], 0.07, STAMM);
      b.kasten(-2.6, 2.6, 0, 2.3, -2.6, 2.6, holz('#a27a4d')); b.kasten(-0.6, 0.6, 0, 2, 2.6, 2.64, SCHWARZ); b.zelt(6.6, 6.6, 2.3, 4, holz('#75614c'));
    },
    tipi(b, d) { const h = d.h || 4.6, R = d.b ? d.b / 2 : 2.1, n = 12, C = glatt('#eceadf'), P = (i, y, k = 1) => { const a = i / n * 6.2832, q = R * (1 - y / h * 0.93) * k; return [Math.sin(a) * q, y, Math.cos(a) * q]; }; for (let i = 0; i < n; i++) b.feld([P(i, 0), P(i + 1, 0), P(i + 1, h * 0.95), P(i, h * 0.95)], C); for (let i = 0; i < n; i += 2) { const p = P(i, h * 0.8); b.stab(p, [-p[0] * 0.9, h * 1.16, -p[2] * 0.9], 0.07, holz('#a98a5f')); } b.feld([[-0.45, 0, R * 0.975 + 0.05], [0.45, 0, R * 0.975 + 0.05], [0, 1.7, R * 0.62 + 0.08]], glatt('#3b352e')); },
    /** Knickpyramide aus waagerechten Latten: b = Kantenlänge, h = Höhe, Knick bei 55 % der Höhe. */
    knickpyramide(b, d) { const B = d.b / 2, H = d.h, r = zufall(6), n = Math.round(H / 0.13), halb = (y) => { const t = y / H; return t < 0.55 ? B * (1 - 0.36 * t / 0.55) : B * 0.64 * (1 - (t - 0.55) / 0.45); }; for (let i = 0; i < n; i++) { const y = H * i / n, q = Math.max(0.05, halb(y + H / n * 0.4)), f = ['#8b857a', '#7c766c', '#989185', '#847b6e', '#a09a8e'][Math.floor(r() * 5)]; b.kasten(-q, q, y - (i ? 0 : 0.4), y + H / n * 0.74, -q, q, holz(f)); const p = Math.max(0.03, q - 0.1); b.kasten(-p, p, y + H / n * 0.74, y + H / n, -p, p, glatt('#3e3a35')); } },
    /** Figur aus Latten, gut zwei Meter hoch. */
    lattenmensch(b, d, i) { const r = zufall(i + 5), c = holz(['#857c70', '#766d62', '#8f8579'][i % 3]), k = (d.h || 2.05) / 2.05, K = (u0, u1, y0, y1, w0, w1) => b.kasten(u0 * k, u1 * k, y0 * k, y1 * k, w0, w1, c); for (const s of [-1, 1]) { K(s * 0.12 - 0.045, s * 0.12 + 0.045, -0.2, 0.86, -0.04, 0.04); K(s * 0.33 - 0.035, s * 0.33 + 0.035, 0.72 + r() * 0.1, 1.62, -0.03, 0.03); } K(-0.2, 0.2, 0.72, 0.9, -0.09, 0.09); K(-0.07, 0.07, 0.9, 1.6, -0.05, 0.05); for (const y of [1.05, 1.2, 1.36]) K(-0.12 - r() * 0.05, 0.12 + r() * 0.05, y, y + 0.07, -0.08, 0.08); K(-0.37, 0.37, 1.52, 1.72, -0.07, 0.07); K(-0.045, 0.045, 1.7, 1.84, -0.04, 0.04); K(-0.17, 0.17, 1.82, 2.05, -0.07, 0.07); for (const s of [-1, 1]) b.kasten((s * 0.07 - 0.025) * k, (s * 0.07 + 0.025) * k, 1.92 * k, 1.97 * k, 0.07, 0.075, SCHWARZ); },
    /** Ring aus stehenden Bohlen mit Sitzstufe innen, offen nach vorn. */
    bohlenring(b, d) { const R = d.b / 2, r = zufall(12), n = 26; for (let i = 0; i < n; i++) { const a = 0.75 + i / n * 4.78, u = Math.sin(a) * R, w = Math.cos(a) * R, t = [Math.cos(a), -Math.sin(a)], c = holz(['#8d877c', '#7d776d', '#99938a'][i % 3]), l = 0.215, h = 2.05 + r() * 0.12, q = [u - Math.sin(a) * 0.07, w - Math.cos(a) * 0.07], E = (y) => [[u - t[0] * l, y, w - t[1] * l], [u + t[0] * l, y, w + t[1] * l], [q[0] + t[0] * l, y, q[1] + t[1] * l], [q[0] - t[0] * l, y, q[1] - t[1] * l]]; if (i % 9 !== 8) { const [P, Q] = [E(-0.3), E(h)]; b.feld(Q, c); for (let j = 0; j < 4; j++) b.feld([P[j], P[(j + 1) % 4], Q[(j + 1) % 4], Q[j]], c); } const s0 = R - 0.1, s1 = R - 0.62, S = (y, s, v) => [Math.sin(a) * s + t[0] * l * v * s / R, y, Math.cos(a) * s + t[1] * l * v * s / R]; b.feld([S(0.42, s0, -1), S(0.42, s0, 1), S(0.42, s1, 1), S(0.42, s1, -1)], c); b.feld([S(-0.1, s1, -1), S(-0.1, s1, 1), S(0.42, s1, 1), S(0.42, s1, -1)], c); } },
    /** Rostiger Würfelrahmen mit großem V aus Holz. */
    vrahmen(b) { const S = glatt('#5a3426'), q = 1.15, h = 2.35; for (const u of [-q, q]) for (const w of [-q, q]) b.stab([u, -0.2, w], [u, h, w], 0.06, S); for (const y of [0.06, h]) { for (const w of [-q, q]) b.stab([-q, y, w], [q, y, w], 0.06, S); for (const u of [-q, q]) b.stab([u, y, -q], [u, y, q], 0.06, S); } const V = (s, w, c, t) => { for (const z of [w, w + 0.07]) b.feld([[0.02 * s, t, z], [0.02 * s + s * 0.42, t, z], [s * 0.95, 1.95, z], [s * 0.38, 1.95, z]], c); }; V(-1, 0.4, WEISS, 0.3); V(1, 0.4, WEISS, 0.3); V(-1, -0.45, holz('#6a3d28'), 0.2); V(1, -0.45, holz('#6a3d28'), 0.2); b.feld([[-0.6, 1.2, -0.1], [0.6, 1.2, -0.1], [0.45, 2, -0.1], [-0.45, 2, -0.1]], glatt('#3f4c38')); },
    /** Weiße Stühle, zu einem kleinen Berg gestapelt. */
    stuhlberg(b) { for (const [u, y, w] of [[-0.75, 0, 0], [0, 0, 0.1], [0.75, 0, 0], [-0.35, 0.46, 0], [0.38, 0.46, 0.05], [0, 0.92, 0]]) stuhl(b, u, y, w, glatt('#f0f0ed')); },
    /** Weiße Eckbank des Parcours. */
    eckbank(b, d) { const [L, T] = [d.b || 5, d.t || 3.4], W = glatt('#eceae4'); b.kasten(-L / 2, L / 2, -0.3, 0.45, -0.35, 0.35, W); b.kasten(-L / 2, -L / 2 + 0.7, -0.3, 0.45, 0.35, T, W); b.kasten(L / 2 - 0.7, L / 2, -0.3, 0.45, -T * 0.7, -0.35, W); },
    /** Zylinder aus Drahtgeflecht. */
    gitterstele(b, d) { const h = d.h || 1.9, G = glatt('#9aa19f'); b.rund(0, 0, 0, h, 0.33, 0.33, glatt('#8d9391'), 14); for (let y = 0.1; y < h; y += 0.16) b.rund(0, 0, y, y + 0.02, 0.35, 0.35, G, 14); },
    /** Lüftungsschacht oder flacher Kasten mit Deckel. */
    schacht(b, d) { const q = d.b || 1.4; b.kasten(-q / 2, q / 2, -0.2, 0.42, -q * 0.35, q * 0.35, glatt('#a39d91')); b.kasten(-q / 2 - 0.05, q / 2 + 0.05, 0.42, 0.48, -q * 0.35 - 0.05, q * 0.35 + 0.05, glatt('#86aa9b')); },
    /** Trockenes Ziergras als großes Büschel. */
    ziergras(b, d, i) { const r = zufall(i * 3 + 1), h = d.h || 1.9; for (let k = 0; k < 46; k++) { const a = r() * 6.28, l = h * (0.65 + r() * 0.4), q = (0.12 + r() * 0.5) * h * 0.55, u = Math.cos(a), w = Math.sin(a), f = holz(['#c2a56e', '#b3925c', '#cfb684', '#9f8a55'][k % 4]), s = 0.035; b.feld([[u * 0.12 - w * s, 0, w * 0.12 + u * s], [u * 0.12 + w * s, 0, w * 0.12 - u * s], [u * q * 0.55 + w * s, l * 0.7, w * q * 0.55 - u * s], [u * q * 0.55 - w * s, l * 0.7, w * q * 0.55 + u * s]], f); b.feld([[u * q * 0.55 - w * 0.07, l * 0.7, w * q * 0.55 + u * 0.07], [u * q * 0.55 + w * 0.07, l * 0.7, w * q * 0.55 - u * 0.07], [u * q, l, w * q]], k % 3 ? f : glatt('#d8c39a')); } },
    /** Offene Holz-Giebelvorhalle der Rezeption: b breit, t tief, Traufe y0, First y1. */
    vorhalle(b, d) { const B = d.b, T = d.t, [y0, y1] = [d.y0 || 2.75, d.y1 || 4.3], H = holz('#6b4128'); for (const w of [-T / 2 + 0.25, T / 2 - 0.25]) { for (const u of [-B / 2 + 0.7, B / 2 - 0.7]) b.kasten(u - 0.1, u + 0.1, 0, y0 + 0.2, w - 0.1, w + 0.1, H); b.stab([-B / 2 + 0.2, y0 + 0.05, w], [B / 2 - 0.2, y0 + 0.05, w], 0.2, H); b.stab([0, y0, w], [0, y1 - 0.1, w], 0.16, H); for (const s of [-1, 1]) { b.stab([s * B / 2, y0, w], [0, y1 - 0.06, w], 0.18, H); b.stab([s * B / 4, y0 + 0.05, w], [0, (y0 + y1) / 2 + 0.3, w], 0.12, H); } } for (let w = -T / 2 + 0.3; w < T / 2; w += 0.8) for (const s of [-1, 1]) b.stab([s * (B / 2 + 0.1), y0 + 0.02, w], [0, y1, w], 0.1, H); b.dach(B, T, y0 + 0.1, y1 + 0.1, farbe('#b9bec0', 'trapez'), 0.12); b.dach(B, T, y0 + 0.05, y1 + 0.04, holz('#94623b'), 0.1); },
    /** Sonnensegel, dreieckig. */
    segel(b, d) { const B = d.b || 6, c = glatt(d.farbe || '#8fc4d8'); b.feld([[-B / 2, 2.2, 0], [B / 2, 2.5, 0], [0, 3.1, -B * 0.75]], c); for (const [u, y, w] of [[-B / 2, 2.2, 0], [B / 2, 2.5, 0], [0, 3.1, -B * 0.75]]) b.stab([u * 1.05, 0, w * 1.05], [u, y + 0.1, w], 0.1, holz('#94785a')); },
    holzstapel(b, d) { for (let i = 0; i < (d.n || 4); i++) bohlenstapel(b, (i - 1.5) * 1.2, 0, 1, true); },
  };
}

export function campLinien({ Bau, zufall, holz, glatt }) {
  const welt = (S) => { const b = new Bau(S, 0, 0, 0); b.e = [1, 0]; b.n = [0, 1]; return b; };
  const schritt = (L, d, f) => { for (let i = 1; i < L.length; i++) { const [a, e] = [L[i - 1], L[i]], l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(l / d)); for (let k = 0; k < n; k++) f([a[0] + (e[0] - a[0]) * k / n, a[1] + (e[1] - a[1]) * k / n], [a[0] + (e[0] - a[0]) * (k + 1) / n, a[1] + (e[1] - a[1]) * (k + 1) / n], k, (e[0] - a[0]) / l, (e[1] - a[1]) / l); } };
  return {
    /** Steg aus Querbohlen auf Höhe h über dem Boden, breit d.breite. */
    steg(S, L, y, d) { const b = welt(S), B = (d.breite || 1.6) / 2, h = d.h ?? 0.4, r = zufall(L.length * 7), F = d.farben || ['#8c8479', '#7f776c', '#989085']; schritt(L, 0.32, (p, q, k, ex, ez) => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], g = d.y0 ?? y(...m), c = holz(F[Math.floor(r() * F.length)]), e = 0.148, P = [[-e, -B], [e, -B], [e, B], [-e, B]].map(([s, t]) => [m[0] + ex * s - ez * t, m[1] + ez * s + ex * t]); b.feld(P.map(([x, z]) => [x, g + h, z]), c); for (const [i, j] of [[3, 2], [0, 1]]) b.feld([[P[i][0], g + h - 0.16, P[i][1]], [P[j][0], g + h - 0.16, P[j][1]], [P[j][0], g + h, P[j][1]], [P[i][0], g + h, P[i][1]]], c); if (k % 6 === 0) for (const t of [-B + 0.15, B - 0.15]) b.kasten(m[0] - ez * t - 0.09, m[0] - ez * t + 0.09, g - 0.4, g + h - 0.05, m[1] + ex * t - 0.09, m[1] + ex * t + 0.09, holz('#6a5e50')); }); },
    /** Gelbe Rohrbügel am Beckenrand. */
    gelbbuegel(S, L, y, d) { const c = glatt('#e0b01f'), b = welt(S); schritt(L, 2.7, (p, q, k, ex, ez) => { const a = [p[0] + ex * 0.4, p[1] + ez * 0.4], e = [p[0] + ex * 2.2, p[1] + ez * 2.2], g = d.oben ?? y(...a), f = d.oben ?? y(...e); b.stab([a[0], g - 0.3, a[1]], [a[0], g + 0.95, a[1]], 0.09, c, 0.09, 6); b.stab([e[0], f - 0.3, e[1]], [e[0], f + 0.95, e[1]], 0.09, c, 0.09, 6); b.stab([a[0], g + 0.95, a[1]], [e[0], f + 0.95, e[1]], 0.09, c, 0.09, 6); }); },
    /** Schräge Betonwand eines Wasserbeckens mit Rippen; Linie = Oberkante, Becken rechts der Laufrichtung, wasser = Höhe des Spiegels. */
    beckenwand(S, L, y, d) {   // Betonkragen in Geländehöhe, davor die schräge Wand bis ins Wasser und die Rippen
      const b = welt(S), C = glatt('#a5a096'), D = glatt('#8f8a80'), t = d.tief || 2.3, k0 = 2.7, g = d.oben, w = d.wasser - 0.15;
      const nor = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(p[1] - q[1]) / l * -k0, (q[0] - p[0]) / l * -k0]; }, N = L.length - 1;
      for (let i = 0; i < N; i++) { const v = L[i], m = nor(L[(i + N - 1) % N], v), n = nor(v, L[i + 1]), P = (a, c) => [v[0] + a[0] + c[0], g, v[1] + a[1] + c[1]], o = [0, 0]; b.feld([P(m, o), P(m, n), P(o, n), P(o, o)], C); }   // Ecken des Kragens
      schritt(L, 3.2, (p, q, k, ex, ez) => {
        const n = [-ez, ex], P = (v, o, h) => [v[0] + n[0] * o, h, v[1] + n[1] * o];
        b.feld([P(p, -k0, g), P(q, -k0, g), P(q, 0, g), P(p, 0, g)], C); b.feld([P(p, -k0, g - 0.5), P(q, -k0, g - 0.5), P(q, -k0, g), P(p, -k0, g)], C);
        b.feld([P(p, 0, g), P(q, 0, g), P(q, 0.1, g - 0.3), P(p, 0.1, g - 0.3)], C); b.feld([P(p, 0.1, g - 0.3), P(q, 0.1, g - 0.3), P(q, t, w), P(p, t, w)], D); b.stab(P(p, 0.1, g - 0.2), P(p, t * 0.9, w + 0.25), 0.34, C);
      });
    },
  };
}
