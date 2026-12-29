// Bausteine für das Sportzentrum Osterwald: Tore, Überdachung am Spielfeld, Unterstände, Wurfkäfig, Netze, Körbe, Geländer
// und die aufgemalten Feldlinien. Wird von ausflug.js eingebunden; Lage und Maße stehen in data/ausflug.json.
import * as THREE from 'three';

const rng = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

export function sportDinge({ Bau, glatt, holz, farbe, zufall }) {
  const WEISS = glatt('#eef0ee'), STAHL = glatt('#a7aeb1'), DUNKEL = glatt('#3f4548'), NETZ = glatt('#d5dad8'), HELL = glatt('#c9ced0'), BRAUN = holz('#8a6547');
  const faden = (b, a, e, c = NETZ, d = 0.014) => b.stab(a, e, d, c, d, 3);
  /** Netz als Gitter zwischen vier Ecken (unten links, unten rechts, oben rechts, oben links). */
  const gitter = (b, [A, B, C, D], m, c, d) => {
    const mitte = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), w = Math.hypot(...A.map((v, i) => v - B[i])), h = Math.hypot(...A.map((v, i) => v - D[i]));
    for (const t of rng(0, 1, Math.max(1, Math.round(w / m)))) faden(b, mitte(A, B, t), mitte(D, C, t), c, d); for (const t of rng(0, 1, Math.max(1, Math.round(h / m)))) faden(b, mitte(A, D, t), mitte(B, C, t), c, d);
  };
  return {
    /** Fußballtor, Torlinie auf der u-Achse; das Netz hängt nach außen (+w). */
    tor(b, d) {
      const B = (d.b || 7.32) / 2, H = d.h || 2.44, T = d.t || 1.7, k = d.k || 0.7, c = d.farbe ? glatt(d.farbe) : WEISS, r = 0.11;
      for (const s of [-B, B]) { b.kasten(s - r / 2, s + r / 2, -0.2, H, -r / 2, r / 2, c); b.stab([s, H, 0], [s, H, k], 0.05, STAHL); b.stab([s, H, k], [s, 0.04, T], 0.05, STAHL); b.stab([s, 0.04, 0], [s, 0.04, T], 0.06, STAHL); gitter(b, [[s, 0.05, 0], [s, 0.05, T], [s, H, k], [s, H, 0]], 0.5); }
      b.kasten(-B - r / 2, B + r / 2, H - r / 2, H + r / 2, -r / 2, r / 2, c); b.stab([-B, 0.04, T], [B, 0.04, T], 0.06, STAHL); b.stab([-B, H, k], [B, H, k], 0.04, STAHL);
      gitter(b, [[-B, 0.05, T], [B, 0.05, T], [B, H, k], [-B, H, k]], 0.36); gitter(b, [[-B, H, 0], [B, H, 0], [B, H, k], [-B, H, k]], 0.4);
    },
    /** Eckfahne: gelber Stab, rotes Tuch. */
    eckfahne(b) { b.rund(0, 0, -0.2, 1.55, 0.022, 0.02, glatt('#e8c02e'), 6); b.feld([[0, 1.05, 0], [0.42, 1.28, 0.05], [0, 1.52, 0]], glatt('#d2302a'), 0.4, 0.4); b.feld([[0, 1.52, 0], [0.42, 1.28, 0.05], [0, 1.05, 0]], glatt('#d2302a'), 0.4, 0.4); },
    /** Überdachte Sitzreihen am Spielfeldrand, offen nach vorn (+w), mit Werbeblende. */
    platztribuene(b, d) {
      const B = d.b / 2, T = d.t || 3.6, H = d.h || 2.6, n = Math.round(d.b / 4.4), blech = farbe('#4a4f4d', 'trapez');
      b.kasten(-B, B, -1.4, 0.12, -T, 0.2, glatt('#a5a298')); for (const [i, w] of [-0.9, -1.8, -2.7].entries()) { b.kasten(-B + 0.1, B - 0.1, 0.12, 0.2 + i * 0.32, -T + 0.1, w + 0.42, glatt('#8d8b83')); b.kasten(-B + 0.2, B - 0.2, 0.55 + i * 0.32, 0.61 + i * 0.32, w - 0.16, w + 0.16, BRAUN); for (const u of rng(-B + 0.6, B - 0.6, n * 2)) b.kasten(u - 0.04, u + 0.04, 0.1, 0.55 + i * 0.32, w - 0.05, w + 0.05, DUNKEL); }
      b.kasten(-B, B, 0, H, -T, -T + 0.08, blech); for (const s of [-1, 1]) b.kasten(s * B - 0.04, s * B + 0.04, 0, H, -T, -0.9, blech);
      for (const u of rng(-B + 0.15, B - 0.15, n)) { b.kasten(u - 0.06, u + 0.06, 0, H, -0.35, -0.23, STAHL); b.stab([u, H - 0.06, -T], [u, H - 0.06, 0.4], 0.12, STAHL); }
      b.kasten(-B - 0.15, B + 0.15, H, H + 0.12, -T - 0.2, 0.45, farbe('#7f8583', 'trapez')); const F = d.farben || ['#e7cf3a', '#eceeec', '#eceeec', '#2f4f9a', '#eceeec', '#e7cf3a'], m = (d.b + 0.3) / F.length;
      F.forEach((f, i) => { const u = -B - 0.15 + m * i; b.kasten(u + 0.02, u + m - 0.02, H + 0.02, H + 0.85, 0.45, 0.51, glatt(f)); });
    },
    /** Trainerbank unter einer gebogenen Haube aus hellem Kunststoff. */
    trainerbank(b, d) {
      const B = (d.b || 4) / 2, c = glatt(d.farbe || '#b3c0c4');
      const Q = [[-1.05, 0], [-1.05, 0.95], [-0.95, 1.45], [-0.68, 1.82], [-0.3, 2.02], [0.15, 2.08]];
      for (let i = 1; i < Q.length; i++) { const [a, e] = [Q[i - 1], Q[i]]; b.feld([[-B, a[1], a[0]], [B, a[1], a[0]], [B, e[1], e[0]], [-B, e[1], e[0]]], c); b.feld([[B, a[1], a[0]], [-B, a[1], a[0]], [-B, e[1], e[0]], [B, e[1], e[0]]], c); for (const u of rng(-B, B, 3)) b.stab([u, a[1], a[0]], [u, e[1], e[0]], 0.06, STAHL); }
      for (const s of [-B, B]) { b.feld([[s, 0, 0.1], ...Q.slice().reverse().map(([w, y]) => [s, y, w])], c, 1, 1); b.feld([...Q.map(([w, y]) => [s, y, w]), [s, 0, 0.1]], c, 1, 1); }
      for (const u of rng(-B + 0.35, B - 0.35, Math.round(d.b / 0.6) || 6)) { b.kasten(u - 0.2, u + 0.2, 0.42, 0.47, -0.8, -0.4, WEISS); b.kasten(u - 0.2, u + 0.2, 0.47, 0.8, -0.84, -0.79, WEISS); } b.kasten(-B + 0.1, B - 0.1, 0.32, 0.42, -0.65, -0.55, DUNKEL);
    },
    /** Verzinkter Unterstand am Kunstrasen: Rückwand aus Trapezblech, gelbliche Seitentafeln, lange Bank. */
    platzunterstand(b, d) {
      const B = d.b / 2, T = d.t / 2, H = d.h || 2.2, gelb = glatt('#b3a873'); b.kasten(-B, B, 0.05, H, -T, -T + 0.06, farbe('#9ba4a7', 'trapez'));
      for (const s of [-1, 1]) { b.kasten(s * B - 0.03, s * B + 0.03, 0.2, H - 0.2, -T + 0.15, T - 0.55, gelb); for (const w of [-T, T - 0.45]) b.kasten(s * B - 0.08, s * B + 0.08, -0.3, H, w - 0.05, w + 0.08, STAHL); }
      b.kasten(-0.05, 0.05, 0, H, -T, -T + 0.3, STAHL); b.feld([[-B - 0.2, H + 0.22, T + 0.35], [B + 0.2, H + 0.22, T + 0.35], [B + 0.2, H, -T - 0.1], [-B - 0.2, H, -T - 0.1]], farbe('#c9cfd1', 'trapez')); b.feld([[-B - 0.2, H - 0.02, -T - 0.1], [B + 0.2, H - 0.02, -T - 0.1], [B + 0.2, H + 0.2, T + 0.35], [-B - 0.2, H + 0.2, T + 0.35]], HELL);
      b.kasten(-B - 0.2, B + 0.2, H + 0.02, H + 0.26, T + 0.3, T + 0.38, STAHL); for (const [a, e] of [[-B + 0.3, -0.2], [0.2, B - 0.3]]) { b.kasten(a, e, 0.45, 0.5, -T + 0.25, -T + 0.6, BRAUN); b.kasten(a, e, 0.8, 0.98, -T + 0.12, -T + 0.16, BRAUN); for (const u of rng(a + 0.2, e - 0.2, 2)) b.kasten(u - 0.03, u + 0.03, 0, 0.46, -T + 0.35, -T + 0.5, DUNKEL); }
    },
    /** Schutzgitter um den Hammerwurfkreis, offen nach +w. */
    wurfkaefig(b, d) {
      const R = d.radius || 4.2, H = d.h || 5.4, c = glatt('#4d6b5a'), n = 9, P = rng(0, 1, n).map((t) => { const a = Math.PI / 2 + 0.62 + t * (Math.PI * 2 - 1.24); return [Math.cos(a) * R, Math.sin(a) * R]; });
      P.forEach(([u, w], i) => { b.rund(u, w, -0.3, H, 0.07, 0.06, c, 7); if (!i) return; const [x, z] = P[i - 1]; b.stab([x, H, z], [u, H, w], 0.05, c); gitter(b, [[x, 0.05, z], [u, 0.05, w], [u, H, w], [x, H, z]], 0.45, glatt('#6f8a7c')); });
      b.rund(0, 0, -0.1, 0.05, 1.12, 1.12, glatt('#b9b7ae'), 20);
    },
    /** Kreis aus Beton zum Kugelstoßen, mit weißem Balken nach +w. */
    stosskreis(b) { b.rund(0, 0, -0.15, 0.05, 1.12, 1.12, glatt('#c3c0b6'), 20); b.kasten(-0.6, 0.6, 0, 0.14, 1.08, 1.2, WEISS); },
    /** Netz zwischen zwei Pfosten: Tennis (h 1.0), Beachvolleyball (y0 1.45, h 2.43), Faustball ('band': nur eine Leine). */
    spielnetz(b, d) {
      const B = d.b / 2, H = d.h || 1, y0 = d.y0 || 0.05, c = glatt(d.farbe || '#41504a'); for (const s of [-B, B]) b.rund(s, 0, -0.3, H + 0.08, 0.05, 0.05, d.band ? glatt('#d9d6cf') : c, 8);
      if (d.band) { const m = rng(-B, B, Math.round(d.b)); for (let i = 1; i < m.length; i++) b.kasten(m[i - 1], m[i], H - 0.06, H, -0.01, 0.01, i % 2 ? glatt('#d2302a') : WEISS); return; }
      gitter(b, [[-B, y0, 0], [B, y0, 0], [B, H, 0], [-B, H, 0]], 0.2, glatt('#4a524f'), 0.012); b.kasten(-B, B, H - 0.07, H, -0.015, 0.015, WEISS); if (H < 1.5) b.kasten(-0.03, 0.03, 0, H, -0.02, 0.02, WEISS); else b.kasten(-B, B, y0, y0 + 0.06, -0.015, 0.015, WEISS);
    },
    /** Schiedsrichterstuhl am Netz. */
    schiristuhl(b) { const c = WEISS; for (const u of [-0.32, 0.32]) { b.stab([u, 0, -0.45], [u * 0.8, 1.75, -0.05], 0.05, c); b.stab([u, 0, 0.55], [u * 0.8, 1.75, 0.1], 0.05, c); b.stab([u * 0.8, 1.75, -0.2], [u * 0.8, 2.4, -0.28], 0.05, c); for (const y of [0.4, 0.8, 1.2]) b.stab([-0.3, y, 0.55 - y * 0.25], [0.3, y, 0.55 - y * 0.25], 0.04, c); } b.kasten(-0.3, 0.3, 1.7, 1.76, -0.25, 0.25, c); b.kasten(-0.3, 0.3, 1.95, 2.4, -0.29, -0.25, c); b.kasten(-0.42, 0.42, 1.98, 2.02, -0.2, 0.2, c); },
    /** Basketballkorb auf einem Mast, Brett zeigt nach +w. */
    korb(b) { b.rund(0, 0, -0.3, 2.9, 0.08, 0.07, STAHL, 8); b.stab([0, 2.85, 0], [0, 3.35, 0.95], 0.1, STAHL); b.kasten(-0.9, 0.9, 2.9, 3.95, 0.95, 1.0, WEISS); b.kasten(-0.3, 0.3, 3.1, 3.55, 1.0, 1.01, glatt('#c8432f')); b.kasten(-0.25, 0.25, 3.15, 3.5, 1.005, 1.015, WEISS); const k = (i) => [Math.cos(i * 0.6283) * 0.23, 3.05, 1.3 + Math.sin(i * 0.6283) * 0.23]; for (let i = 0; i < 10; i++) { b.stab(k(i), k(i + 1), 0.03, glatt('#d2582a')); faden(b, k(i), [k(i + 0.5)[0] * 0.6, 2.65, 1.3 + (k(i + 0.5)[2] - 1.3) * 0.6], WEISS); } },
    /** Trainingsgerüst im Freien: orange Pfosten, dunkle Stangen, Leiter und Barren. */
    trainingsgeruest(b, d) {
      const o = glatt('#d8532b'), s = glatt('#3b4044'), P = [[-2.4, -1.3], [-2.4, 1.3], [0, -1.3], [0, 1.3], [2.4, -1.3], [2.4, 1.3]]; for (const [u, w] of P) { b.rund(u, w, -0.3, 2.65, 0.08, 0.08, o, 10); b.rund(u, w, 2.65, 2.72, 0.09, 0.09, s, 10); }
      for (const w of [-1.3, 1.3]) for (const y of [2.45, w > 0 ? 1.2 : 2.45]) b.stab([-2.4, y, w], [2.4, y, w], 0.05, s, 0.05, 6); for (const u of [-2.4, 0, 2.4]) b.stab([u, 2.35, -1.3], [u, 2.35, 1.3], 0.05, s, 0.05, 6); for (const u of rng(-2.1, -0.3, 6)) b.stab([u, 2.45, -1.3], [u, 2.45, 1.3], 0.035, s, 0.035, 5); for (const y of rng(0.35, 2.1, 6)) b.stab([2.4, y, -1.3], [2.4, y, 1.3], 0.035, s, 0.035, 5);
      if (d.barren) for (const w of [2.6, 3.2]) { b.stab([-1, 1.15, w], [1, 1.15, w], 0.05, s, 0.05, 6); for (const u of [-0.8, 0.8]) b.stab([u, -0.2, w], [u, 1.15, w], 0.05, s, 0.05, 6); }
    },
    /** Schräge Streben auf einer Wand: S = [[links, y, rechts, y], …]. */
    streben(b0, d) { const [p, q] = [d.von, d.bis], l = Math.hypot(q[0] - p[0], q[1] - p[1]), b = new Bau(b0.S, b0.x, b0.y, b0.z); b.e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; b.n = [-b.e[1], b.e[0]]; for (const [s0, y0, s1, y1] of d.S) b.stab([s0, y0, d.o || 0.02], [s1, y1, d.o || 0.02], d.d || 0.14, holz(d.farbe || '#8a5a34')); },
    /** Rundholz-Einfassung um einen Baum. */
    palisade(b, d) { const n = Math.round(d.radius * 6.2832 / 0.24), r = zufall(d.radius * 9 | 0); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; b.rund(Math.cos(a) * d.radius, Math.sin(a) * d.radius * (d.flach || 1), -0.3, 0.42 + r() * 0.03, 0.12, 0.12, holz(i % 3 ? '#a8714a' : '#96633f'), 6); } b.rund(0, 0, 0.1, 0.3, d.radius - 0.05, d.radius - 0.05, glatt('#4d3b2c'), 12); },
  };
}

export function sportLinien({ Bau, glatt }) {
  return {
    /** Geländer am Spielfeld: ein Rohr auf Pfosten; 'tafeln' = farbige Werbebanden darunter. */
    platzgelaender(S, L, y, d) {
      const c = glatt(d.farbe || '#b6bcbe'), H = d.h || 1.05, b = new Bau(S, 0, 0, 0); b.e = [1, 0]; b.n = [0, 1]; let k = 0;
      for (let i = 1; i < L.length; i++) { const [a, e] = [L[i - 1], L[i]], l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(l / 2.5)), q = (t, h) => { const x = a[0] + (e[0] - a[0]) * t, z = a[1] + (e[1] - a[1]) * t; return [x, y(x, z) + h, z]; };
        for (let j = 0; j < n; j++, k++) { const [t, u] = [j / n, (j + 1) / n]; b.stab(q(t, -0.3), q(t, H), 0.06, c, 0.06, 6); b.stab(q(t, H), q(u, H), 0.075, c, 0.075, 6);
          if (d.tafeln) { const f = glatt(d.tafeln[k % d.tafeln.length]), o = [-(e[1] - a[1]) / l * 0.06, (e[0] - a[0]) / l * 0.06], P = (v, h, s) => { const p = q(v, h); return [p[0] + o[0] * s, p[1], p[2] + o[1] * s]; }, m = 0.03 / l; for (const s of [1, -1]) { const E = [P(t + m, 0.12, s), P(u - m, 0.12, s), P(u - m, 0.92, s), P(t + m, 0.92, s)]; b.feld(s > 0 ? E : E.reverse(), s > 0 ? f : glatt('#c7c9c6')); } } }
        b.stab(q(1, -0.3), q(1, H), 0.06, c, 0.06, 6); }
    },
  };
}

let stoff = null;
/** Aufgemalte Linien: [{ b: Breite, farbe, L: [[x, z], …] }, …]; jedes Stück folgt dem Boden, die Kachel mit der Stückmitte zeichnet es. */
export function feldlinien(o, liste, y) {
  const P = [], C = [], I = [], X = o.t.x, Z = o.t.z, f = new THREE.Color();
  for (const { b, b2 = b, farbe, L } of liste) { f.set(farbe || '#eceee9');
    for (let i = 1; i < L.length; i++) {
      const [a, e] = [L[i - 1], L[i]], l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (l < 1e-6) continue; const n = Math.max(1, Math.ceil(l / 2.5)), nx = -(e[1] - a[1]) / l / 2, nz = (e[0] - a[0]) / l / 2;
      for (let k = 0; k < n; k++) {
        const m = (k + 0.5) / n; if (Math.abs(a[0] + (e[0] - a[0]) * m - X) > 500 || Math.abs(a[1] + (e[1] - a[1]) * m - Z) > 500) continue; const q = P.length / 3;
        for (const t of [k / n, (k + 1) / n]) for (const s of [-1, 1]) { const w = (b + (b2 - b) * t) * s, x = a[0] + (e[0] - a[0]) * t + nx * w - X, z = a[1] + (e[1] - a[1]) * t + nz * w - Z; P.push(x, y(x, z) + 0.035, z); C.push(f.r, f.g, f.b); } I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
      }
    } }
  if (!I.length) return;
  stoff ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, stoff); m.receiveShadow = true; m.renderOrder = 1; m.userData.noAO = true; o.gruppe.add(m);
}
