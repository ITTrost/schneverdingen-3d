// Ausflugsziele in der Heide: Blumenuhr und Beete des Heidegartens, Bohlenwege im Pietzmoor, Aussichtsturm, Sonnenuhr,
// Bienenzaun und allerlei Kleines (Bänke, Findlinge, Wegweiser). Lage und Art stehen in data/ausflug.json.
import * as THREE from 'three';
import { Netz, farbe, imVieleck } from './neubau.js';
import { url } from './welt.js';
import { hoeheIn } from './gelaende.js';
import { hofDinge, hofLinien } from './hof.js';
import { gewerbeDinge, gewerbeLinien } from './gewerbe.js';
import { gastroDinge } from './gastro.js';
import { werkDinge, werkLinien, plattenlager } from './werk.js';
import { campDinge, campLinien } from './camp.js';
import { schulDinge, schulLinien } from './schule.js';
import { sportDinge, sportLinien, feldlinien } from './sport.js';
import { kreuzungsDinge, kreuzungsLinien } from './kreuzung.js';
import { kirchenDinge } from './kirche.js';
import { parkDinge } from './park.js';
import { rathausDinge, rathausLinien, stadtbrunnen } from './brunnen.js';

const M = 0.02, RAD = Math.PI / 180;
const zufall = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Gras (links) und Wollgras (rechts) als Bild für die Büschel im Moor. */
export function grasBild() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), r = zufall(11);
  for (const teil of [0, 1]) for (let i = 0; i < (teil ? 60 : 90); i++) {
    const x = teil * 128 + 64 + (r() - 0.5) * 50, h = 50 + r() * 74, nx = x + (x - teil * 128 - 64) * 0.9 + (r() - 0.5) * 16, a = 120 + r() * 110;
    g.strokeStyle = `rgb(${a * 0.96},${a},${a * 0.68})`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - h * 0.6, Math.min(teil * 128 + 124, Math.max(teil * 128 + 4, nx)), 128 - h); g.stroke();
    if (teil && i % 3 === 0) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(Math.min(249, Math.max(135, nx)), 128 - h, 5.5, 6.5, 0, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function bueschel(u0, u1) {
  const P = [], N = [], U = [], C = [], I = [];
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, x = Math.cos(a) / 2, z = Math.sin(a) / 2, q = k * 4; P.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); U.push(u0, 0, u1, 0, u1, 1, u0, 1); C.push(...Array(6).fill(0.5), ...Array(6).fill(1)); I.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  return netz(P, C, I, { normal: N, uv: U });
}
function netz(P, C, I, mehr = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  if (mehr.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(mehr.uv, 2)); if (mehr.normal) g.setAttribute('normal', new THREE.Float32BufferAttribute(mehr.normal, 3)); else g.computeVertexNormals(); return g;
}
const bohle = (() => { const g = new THREE.BoxGeometry(1, 0.05, 0.152); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(72).fill(1), 3)); return g; })();

/** Baukasten: Quader, Balken, Säulen und Steine in örtlichen Koordinaten. u quer, y hoch, w nach vorn; Blickrichtung r wie auf dem Kompass. */
class Bau {
  constructor(S, x, y, z, r = 0) { Object.assign(this, { S, x, y, z }); this.n = [Math.sin(r * RAD), -Math.cos(r * RAD)]; this.e = [-this.n[1], this.n[0]]; }
  p(u, y, w) { return [this.x + this.e[0] * u + this.n[0] * w, this.y + y, this.z + this.e[1] * u + this.n[1] * w]; }
  feld(Q, c, b, h) { b ??= Math.hypot(...Q[0].map((v, i) => v - Q[1][i])); h ??= Math.hypot(...Q[1].map((v, i) => v - Q[2][i])); this.S.flaeche(Q.map((q) => this.p(...q)), Q.length > 4 ? Q.map((q) => [q[0], q[1]]) : [[0, 0], [b, 0], [b, h], [0, h]].slice(0, Q.length), c); }
  kasten(u0, u1, y0, y1, w0, w1, c) {
    this.feld([[u0, y0, w1], [u1, y0, w1], [u1, y1, w1], [u0, y1, w1]], c); this.feld([[u1, y0, w0], [u0, y0, w0], [u0, y1, w0], [u1, y1, w0]], c); this.feld([[u0, y0, w0], [u0, y0, w1], [u0, y1, w1], [u0, y1, w0]], c);
    this.feld([[u1, y0, w1], [u1, y0, w0], [u1, y1, w0], [u1, y1, w1]], c); this.feld([[u0, y1, w1], [u1, y1, w1], [u1, y1, w0], [u0, y1, w0]], c); this.feld([[u0, y0, w0], [u1, y0, w0], [u1, y0, w1], [u0, y0, w1]], c);
  }
  /** Balken oder Stange von a nach b, d0 und d1 Dicke an den Enden, n Ecken. */
  stab(a, b, d0, c, d1 = d0, n = 4) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), t = B.clone().sub(A).normalize(), s = new THREE.Vector3(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0).cross(t).normalize(), v = t.clone().cross(s), l = A.distanceTo(B), k = n === 4 ? 0.7071 : 0.5;
    const R = (O, d) => Array.from({ length: n }, (_, i) => { const w = (i + 0.5) / n * 6.2832; return O.clone().addScaledVector(s, Math.cos(w) * d * k).addScaledVector(v, Math.sin(w) * d * k).toArray(); }), P = R(A, d0), Q = R(B, d1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.feld([P[i], P[j], Q[j], Q[i]], c, d0, l); } this.S.flaeche(Q.map((q) => this.p(...q)), Q.map(() => [0, 0]), c); this.S.flaeche(P.reverse().map((q) => this.p(...q)), P.map(() => [0, 0]), c);
  }
  rund(u, w, y0, y1, r0, r1, c, n = 12) { this.stab([u, y0, w], [u, y1, w], r0 * 2, c, r1 * 2, n); }
  dach(b, t, y0, y1, c, ue = 0.25) { const u = b / 2 + ue, w = t / 2 + ue, y = y0 - ue * (y1 - y0) / (t / 2); for (const s of [1, -1]) this.feld([[-u * s, y, w * s], [u * s, y, w * s], [u * s, y1, 0], [-u * s, y1, 0]], c); }
  zelt(b, t, y0, y1, c, first = 0) { const q = [[-b / 2, y0, t / 2], [b / 2, y0, t / 2], [b / 2, y0, -t / 2], [-b / 2, y0, -t / 2]], f = [[-first / 2, y1, 0], [first / 2, y1, 0]]; this.feld([q[0], q[1], f[1], f[0]], c); this.feld([q[2], q[3], f[0], f[1]], c); this.feld([q[1], q[2], f[1]], c); this.feld([q[3], q[0], f[0]], c); }
  /** Rundlicher, unregelmäßiger Findling. */
  stein(u, w, b, h, t, c, saat = 1) {
    const r = zufall(saat), V = [], n = 9, m = 5; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) / n * 6.2832, v = j / m * 1.62 - 0.12, k = Math.pow(Math.max(0, Math.cos(v)), 0.7) * (0.86 + r() * 0.28); V.push(j === m ? [u, h * 0.98, w] : [u + Math.cos(a) * b / 2 * k, Math.sin(v) * h * (0.93 + r() * 0.12), w + Math.sin(a) * t / 2 * k]); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, s = 0.86 + r() * 0.24, cc = [c[0] * s, c[1] * s, c[2] * s, c[3]]; const [A, B, C, D] = [V[j * n + i], V[j * n + k], V[j * n + n + k], V[j * n + n + i]]; if (j % 2) { this.feld([A, B, C], cc, 0.3, 0.3); this.feld([A, C, D], cc, 0.3, 0.3); } else { this.feld([A, B, D], cc, 0.3, 0.3); this.feld([B, C, D], cc, 0.3, 0.3); } }
  }
}

const holz = (h) => farbe(h, 'holz'), glatt = (h) => farbe(h, 'glatt'), GRAU = holz('#b3aa9c'), BRAUN = holz('#7d5a40'), DUNKEL = holz('#3d3029'), STEIN = glatt('#8f8a80'), EISEN = glatt('#2f3a36');

// ---------------------------------------------------------------- Dinge: je Art eine Bauvorschrift
const DINGE = {
  findling: (b, d, i) => b.stein(0, 0, d.b || 0.9, d.h || 0.6, d.t || (d.b || 0.9) * 0.75, d.farbe ? glatt(d.farbe) : STEIN, i + 3),
  bank(b, d) { const c = holz(d.farbe || '#7d5b3e'); for (const u of [-0.7, 0.7]) { b.kasten(u - 0.05, u + 0.05, -0.2, 0.42, -0.2, 0.2, DUNKEL); b.stab([u, 0.4, -0.18], [u, 0.92, -0.3], 0.08, DUNKEL); } for (const w of [-0.12, 0.02, 0.16]) b.kasten(-0.95, 0.95, 0.42, 0.47, w - 0.06, w + 0.06, c); for (const y of [0.62, 0.8]) b.kasten(-0.95, 0.95, y, y + 0.12, -0.29, -0.24, c); },
  klotzbank(b) { for (const u of [-0.75, 0.75]) b.stab([u, 0.14, -0.35], [u, 0.14, 0.35], 0.34, BRAUN, 0.34, 8); b.kasten(-1.1, 1.1, 0.3, 0.42, -0.2, 0.25, holz('#c08c5a')); for (const u of [-0.8, 0.8]) b.stab([u, 0.35, -0.2], [u, 0.95, -0.36], 0.1, BRAUN); b.kasten(-1.1, 1.1, 0.68, 0.94, -0.37, -0.3, holz('#c08c5a')); },
  tisch(b) { for (const u of [-0.7, 0.7]) b.kasten(u - 0.06, u + 0.06, -0.2, 0.7, -0.3, 0.3, BRAUN); b.kasten(-1, 1, 0.7, 0.77, -0.42, 0.42, holz('#8f6643')); for (const s of [-1, 1]) { for (const u of [-0.7, 0.7]) b.kasten(u - 0.05, u + 0.05, -0.2, 0.4, s * 0.85 - 0.12, s * 0.85 + 0.12, BRAUN); b.kasten(-1, 1, 0.4, 0.46, s * 0.85 - 0.16, s * 0.85 + 0.16, holz('#8f6643')); } },
  bierbank(b) { const g = glatt('#1f5a49'); for (const [w, y, t] of [[0, 0.75, 0.26], [0.68, 0.45, 0.13], [-0.68, 0.45, 0.13]]) { b.kasten(-1.1, 1.1, y, y + 0.04, w - t, w + t, holz('#4c3325')); for (const u of [-0.85, 0.85]) for (const s of [-1, 1]) b.stab([u, -0.1, w + s * t * 0.8], [u, y, w + s * t * 0.8], 0.04, g); } },
  schirm(b, d) { const c = glatt(d.farbe || '#d8261f'); b.kasten(-0.3, 0.3, 0, 0.08, -0.3, 0.3, glatt('#8b8b86')); b.rund(0, 0, 0, 3, 0.035, 0.035, glatt('#eeeeea'), 6); if (d.offen) b.zelt(3, 3, 2.3, 2.95, c); else { b.rund(0, 0, 0.75, 2.6, 0.3, 0.17, c, 8); b.rund(0, 0, 2.6, 2.95, 0.17, 0.02, c, 8); } },
  trog(b) { b.stab([-1, 0.5, 0], [1, 0.5, 0], 0.55, holz('#8a7355'), 0.55, 10); for (const u of [-0.75, 0.75]) b.stab([u, 0.13, -0.35], [u, 0.13, 0.35], 0.27, BRAUN, 0.27, 8); const r = zufall(5); for (let i = 0; i < 12; i++) b.stein(-0.8 + i * 0.145, (r() - 0.5) * 0.15, 0.24, 0.92, 0.22, glatt(['#d9d3c0', '#5f7a45', '#b4567a', '#6d8a4c'][i % 4]), i); },
  blumen(b, d) { const r = zufall(d.saat || 9), F = d.farben || ['#c4537f', '#e2b52c', '#8c5a9c', '#6f8a4a']; for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()); b.stein(Math.cos(a) * q * (d.b || 2) / 2, Math.sin(a) * q * (d.t || 1) / 2, 0.34, 0.24 + r() * 0.16, 0.34, glatt(F[i % F.length]), i); } for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; b.stein(Math.cos(a) * ((d.b || 2) / 2 + 0.2), Math.sin(a) * ((d.t || 1) / 2 + 0.2), 0.36, 0.16, 0.24, glatt('#6f665c'), i + 40); } },
  /** Ziehbrunnen: runder Trog mit Eisenring, dahinter Gabelstamm und Schwingbaum. */
  brunnen(b) {
    const c = farbe('#8c8a72', 'glatt'), n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, e = (i + 1) / n * 6.2832, k = (w, r, y) => [Math.cos(w) * r, y, Math.sin(w) * r]; b.feld([k(a, 0.85, -0.3), k(e, 0.85, -0.3), k(e, 0.8, 0.95), k(a, 0.8, 0.95)], c); b.feld([k(a, 0.68, 0.2), k(e, 0.68, 0.2), k(e, 0.68, 0.95), k(a, 0.68, 0.95)], c); b.feld([k(a, 0.68, 0.95), k(e, 0.68, 0.95), k(e, 0.8, 0.95), k(a, 0.8, 0.95)], c); b.feld([k(a, 0.86, 0.6), k(e, 0.86, 0.6), k(e, 0.86, 0.68), k(a, 0.86, 0.68)], glatt('#5a4434')); b.feld([[0, 0.45, 0], k(a, 0.7, 0.45), k(e, 0.7, 0.45)], glatt('#26332f')); }
    b.stab([2.6, -0.3, 0], [2.6, 2.7, 0], 0.24, BRAUN, 0.2, 7); for (const s of [-1, 1]) b.stab([2.6, 2.5, 0], [2.6, 3.2, s * 0.3], 0.13, BRAUN, 0.1, 6); b.stab([4.9, 0.5, 0], [0.05, 5.3, 0], 0.2, BRAUN, 0.1, 7); b.stab([0.05, 5.3, 0], [0.05, 0.9, 0], 0.035, DUNKEL);
  },
  leuchte(b) { const c = glatt('#1f5b4c'); b.rund(0, 0, 0, 0.5, 0.08, 0.06, c, 8); b.rund(0, 0, 0.5, 3.3, 0.04, 0.035, c, 8); let v = [0, 3.3, 0]; for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI, q = [0, 3.3 + Math.sin(a) * 0.32, 0.32 - Math.cos(a) * 0.32]; b.stab(v, q, 0.045, c); v = q; } b.rund(0, 0.64, 3.08, 3.3, 0.24, 0.07, c, 10); b.rund(0, 0.64, 2.98, 3.09, 0.1, 0.13, glatt('#f4eedb'), 8); },
  /** Geschnitzter Hermann Löns auf seiner Bank. */
  loens(b) { const c = holz('#94694b'); DINGE.bank(b, { farbe: '#5a4030' }); b.kasten(-0.24, 0.24, 0.47, 1.12, -0.16, 0.14, c); for (const s of [-1, 1]) { b.kasten(s * 0.14 - 0.09, s * 0.14 + 0.09, 0.42, 0.62, 0, 0.5, c); b.kasten(s * 0.14 - 0.08, s * 0.14 + 0.08, 0, 0.5, 0.36, 0.54, c); b.stab([s * 0.29, 1.05, 0], [s * 0.2, 0.68, 0.28], 0.13, c); } b.rund(0, 0, 1.12, 1.42, 0.13, 0.12, c, 8); b.rund(0, 0, 1.4, 1.43, 0.26, 0.26, c, 10); b.rund(0, 0, 1.43, 1.6, 0.15, 0.12, c, 8); },
  /** Offener Unterstand auf Pfosten; mit 'schnucken' stehen geschnitzte Schafe darunter. */
  unterstand(b, d) {
    const B = d.b || 4, T = d.t || 2, h = d.h || 2.2, f = h + (d.first ?? T * 0.42), c = holz(d.holz || '#a87a4c'), D = farbe(d.dach || '#8a5640', d.material || 'pfannen');
    const n = Math.max(1, Math.round(B / 3.6)); for (let i = 0; i <= n; i++) for (const w of [-1, 1]) { const u = -B / 2 + B * i / n; b.kasten(u - 0.08, u + 0.08, -0.5, h, w * T / 2 - 0.08, w * T / 2 + 0.08, c); if (i < n) b.stab([u, h - 0.7, w * T / 2], [u + 0.65, h - 0.05, w * T / 2], 0.1, c); if (i) b.stab([u, h - 0.7, w * T / 2], [u - 0.65, h - 0.05, w * T / 2], 0.1, c); }
    for (const w of [-1, 1]) b.kasten(-B / 2 - 0.2, B / 2 + 0.2, h - 0.1, h + 0.06, w * T / 2 - 0.08, w * T / 2 + 0.08, c); for (const u of [-1, 1]) { b.kasten(u * B / 2 - 0.07, u * B / 2 + 0.07, h - 0.1, h + 0.04, -T / 2, T / 2, c); b.feld([[u * B / 2, h, -T / 2], [u * B / 2, h, T / 2], [u * B / 2, f - 0.06, 0]], holz(d.giebel || '#6b4a34')); } b.dach(B, T, h + 0.06, f, D, d.ue ?? 0.35);
    if (d.schnucken) { const s = holz('#8a5f44'); for (let i = 0; i < 4; i++) { const u = -0.7 + i * 0.75; b.stein(u, 0, 0.65, 0.35, 0.34, s, i); b.kasten(u - 0.24, u + 0.24, 0.35, 0.75, -0.14, 0.14, s); for (const q of [-0.18, 0.18]) b.kasten(u + q - 0.04, u + q + 0.04, 0, 0.4, -0.1, 0.1, s); b.stab([u + 0.2, 0.7, 0], [u + 0.48, 0.92, 0], 0.17, s, 0.12, 6); } b.rund(-1.55, 0.2, 0, 1.35, 0.28, 0.17, s, 8); b.rund(-1.55, 0.2, 1.35, 1.62, 0.12, 0.11, s, 8); b.rund(-1.55, 0.2, 1.6, 1.66, 0.27, 0.27, s, 9); b.stab([-1.2, 0, 0.35], [-1.2, 1.8, 0.35], 0.05, s); }
    if (d.fuhre) for (let i = 0; i < n; i++) if (i % 2 === 0) { const u = -B / 2 + B * (i + 0.5) / n, s = holz('#6f5138'); b.kasten(u - 0.6, u + 0.6, 0.75, 1.2, -T * 0.32, T * 0.32, s); for (const q of [-0.7, 0.7]) for (const w of [-T * 0.22, T * 0.22]) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28, e = (k + 1) / 10 * 6.28; b.stab([u + q, 0.5 + Math.sin(a) * 0.48, w + Math.cos(a) * 0.48], [u + q, 0.5 + Math.sin(e) * 0.48, w + Math.cos(e) * 0.48], 0.07, DUNKEL); if (k % 2) b.stab([u + q, 0.5, w], [u + q, 0.5 + Math.sin(a) * 0.46, w + Math.cos(a) * 0.46], 0.05, DUNKEL); } }
  },
  /** Bienenzaun: Regal mit zwei Reihen Strohkörben unter einem Pultdach. */
  bienenzaun(b) {
    const B = 5.4, c = DUNKEL, korb = glatt('#8c7656'), ring = glatt('#766145'); for (const u of [-B / 2, 0, B / 2]) for (const w of [-0.45, 0.45]) { b.kasten(u - 0.07, u + 0.07, 0, w > 0 ? 2.1 : 1.85, w - 0.07, w + 0.07, holz('#5a4a3d')); b.stein(u, w, 0.34, 0.14, 0.34, STEIN, 7); }
    for (const y of [0.28, 1.1]) b.kasten(-B / 2, B / 2, y, y + 0.06, -0.45, 0.45, holz('#5a4a3d')); b.kasten(-B / 2, B / 2, 0.2, 1.9, -0.52, -0.46, c); for (const u of [-1, 1]) b.kasten(u * B / 2 - 0.03, u * B / 2 + 0.03, 0.2, 1.9, -0.45, 0.4, c); b.kasten(-B / 2, B / 2, 2.0, 2.12, 0.4, 0.5, holz('#5a4a3d'));
    b.feld([[-B / 2 - 0.35, 2.12, 0.9], [B / 2 + 0.35, 2.12, 0.9], [B / 2 + 0.35, 1.84, -0.75], [-B / 2 - 0.35, 1.84, -0.75]], farbe('#6e4a3b', 'pfannen')); b.kasten(-B / 2 - 0.35, B / 2 + 0.35, 2.0, 2.1, 0.84, 0.9, c);
    for (const y of [0.34, 1.16]) for (let i = 0; i < 10; i++) { const u = -B / 2 + 0.32 + i * 0.5 + (i > 4 ? 0.26 : 0); for (let k = 0; k < 4; k++) b.rund(u, 0.12, y + k * 0.1, y + k * 0.1 + 0.1, 0.2 + (k < 3 ? 0.012 * (1 - k % 2) : 0), k === 3 ? 0.13 : 0.2, k % 2 ? ring : korb, 10); b.kasten(u - 0.06, u + 0.06, y + 0.24, y + 0.3, 0.3, 0.33, c); }
  },
  wegweiser(b, d) { b.kasten(-0.07, 0.07, -0.3, 2.65, -0.07, 0.07, GRAU); (d.arme || [0, 120]).forEach((a, i) => { const t = new Bau(b.S, b.x, b.y, b.z, a), y = 2.36 - i * 0.2; t.kasten(-0.02, 0.02, y, y + 0.17, 0.07, 0.95, glatt('#14493a')); t.kasten(-0.03, 0.03, y + 0.17, y + 0.2, 0.05, 1, holz('#5c4433')); }); },
  /** Schräges Pult mit Infotafel (die Beschriftung liegt als Tafel darüber). */
  pult(b, d) { const c = glatt(d.farbe || '#c9d6a4'), B = d.b || 1.5; for (const u of [-B * 0.42, B * 0.42]) b.stab([u, -0.3, 0], [u, 0.85, 0], 0.06, glatt('#a9adab')); b.feld([[-B / 2, 0.74, 0.27], [B / 2, 0.74, 0.27], [B / 2, 1.06, -0.24], [-B / 2, 1.06, -0.24]], c); b.feld([[-B / 2, 0.72, 0.27], [B / 2, 0.72, 0.27], [B / 2, 1.04, -0.24], [-B / 2, 1.04, -0.24]], glatt('#6f7a55')); },
  tafelwand(b, d) { const B = d.b || 1.6; for (const u of [-B / 2, B / 2]) b.kasten(u - 0.06, u + 0.06, -0.3, 2.2, -0.06, 0.06, BRAUN); b.kasten(-B / 2, B / 2, 0.85, 1.95, -0.03, 0.03, glatt('#e6e2d2')); b.dach(B + 0.3, 0.5, 2.15, 2.4, BRAUN, 0.05); },
  /** Aussichtsplattform am Heidegarten: Bohlendeck auf Pfosten mit Brüstung und Treppe. */
  turm(b, d) {
    const B = d.b || 4.6, T = d.t || 5.6, h = d.h || 3.4, c = holz('#6d4c35'), P = [-1, 0, 1]; for (const u of P) for (const w of P) if (u || w) b.kasten(u * B / 2 - 0.12, u * B / 2 + 0.12, -0.8, h + 1.15, w * T / 2 - 0.12, w * T / 2 + 0.12, c);
    b.kasten(-B / 2, B / 2, h - 0.12, h, -T / 2, T / 2, holz('#77706a')); for (const w of [-1, 0, 1]) b.kasten(-B / 2 - 0.2, B / 2 + 0.2, h - 0.36, h - 0.12, w * T / 2 - 0.08, w * T / 2 + 0.08, c); for (const u of [-1, 1]) b.kasten(u * B / 2 - 0.08, u * B / 2 + 0.08, h - 0.36, h - 0.12, -T / 2, T / 2, c);
    for (const u of [-1, 1]) for (const s of [-1, 1]) b.stab([u * B / 2, 0.2, s * T / 2], [u * B / 2, h - 0.4, 0], 0.13, c); for (const s of [-1, 1]) b.stab([s * B / 2, 0.2, -T / 2], [0, h - 0.4, -T / 2], 0.13, c);
    const zaun = (u0, w0, u1, w1) => { const l = Math.hypot(u1 - u0, w1 - w0), n = Math.round(l / 0.16), q = (t) => [u0 + (u1 - u0) * t, w0 + (w1 - w0) * t]; for (let i = 0; i <= n; i++) { const [u, w] = q(i / n); b.kasten(u - 0.025, u + 0.025, h + 0.08, h + 1, w - 0.025, w + 0.025, c); } b.stab([u0, h + 1.05, w0], [u1, h + 1.05, w1], 0.13, c); b.stab([u0, h + 0.1, w0], [u1, h + 0.1, w1], 0.08, c); };
    zaun(-B / 2, -T / 2, B / 2, -T / 2); zaun(-B / 2, -T / 2, -B / 2, T / 2); zaun(B / 2, -T / 2, B / 2, T / 2); zaun(-B / 2 + 1.3, T / 2, B / 2, T / 2);
    const n = Math.round(h / 0.19), l = n * 0.27, u = -B / 2 + 0.65; for (let i = 0; i < n; i++) b.kasten(u - 0.55, u + 0.55, h * (1 - (i + 1) / n), h * (1 - (i + 1) / n) + 0.05, T / 2 + i * 0.27, T / 2 + i * 0.27 + 0.3, holz('#7b6a5b')); for (const s of [-0.58, 0.58]) { b.stab([u + s, h - 0.05, T / 2], [u + s, -0.1, T / 2 + l], 0.16, c); b.stab([u + s, h + 1, T / 2], [u + s, 0.95, T / 2 + l], 0.09, c); for (const t of [0.35, 0.7, 1]) b.stab([u + s, h * (1 - t) - 0.1, T / 2 + l * t], [u + s, h * (1 - t) + 0.97, T / 2 + l * t], 0.09, c); }
  },
  /** Riesige Sonnenuhr: schräger Mast zum Polarstern, Findlinge an den Stundenlinien. */
  sonnenuhr(b, d, i, y) {
    const R = d.radius, phi = 53.1 * RAD, L = 9; b.stab([0, -0.3, -L * 0.3], [0, L * Math.sin(phi), -L * 0.3 + L * Math.cos(phi)], 0.24, holz('#8c7a66'), 0.12, 8); b.stab([0, -0.3, 1.6], [0, 4.1, 0.35], 0.14, BRAUN); for (const s of [-1, 1]) b.stab([s * 1.3, -0.3, 0.6], [0, 3.2, -0.3], 0.12, BRAUN);
    const kies = glatt('#b9ad97'), ring = (a, r) => { const q = b.p(Math.sin(a) * r, 0, Math.cos(a) * r); q[1] = y(q[0], q[2]) + 0.05; return q; }; for (let k = 0; k < 72; k++) { const a = k / 72 * 6.2832, e = (k + 1) / 72 * 6.2832; b.S.flaeche([ring(a, R - 0.5), ring(e, R - 0.5), ring(e, R + 0.5), ring(a, R + 0.5)], [[0, 0], [1, 0], [1, 1], [0, 1]], kies); }
    for (let h = 4; h <= 20; h++) { const w = (h - 12) * 15 * RAD, a = Math.atan2(Math.sin(w) * Math.sin(phi), Math.cos(w)), u = Math.sin(a) * R, v = Math.cos(a) * R, g = h % 3 === 0; const s = new Bau(b.S, ...b.p(u, 0, v)); s.y = y(s.x, s.z); s.stein(0, 0, g ? 1.3 : 0.85, g ? 1 : 0.6, g ? 1 : 0.7, STEIN, h); }
  },
  /** Giebelseite des Treppenspeichers: vorgezogenes Dach auf Ständern, Laube und Außentreppe. */
  speichertreppe(b, d) {
    const B = d.b, h = d.h, f = d.first, T = 1.3, c = holz('#7d7062'), D = farbe('#7f776a', 'reet'), ue = 0.5, y0 = h - ue * (f - h) / (B / 2);
    for (const s of [1, -1]) { b.feld([[s * (B / 2 + ue), y0, 0], [s * (B / 2 + ue), y0, T + 0.35], [0, f, T + 0.35], [0, f, 0]], D); b.feld([[s * (B / 2 + ue), y0 - 0.26, T + 0.35], [s * (B / 2 + ue), y0, T + 0.35], [0, f, T + 0.35], [0, f - 0.3, T + 0.35]], D); b.kasten(s * (B / 2 - 0.1) - 0.1, s * (B / 2 - 0.1) + 0.1, 0, h, T - 0.2, T, c); b.kasten(s * (B / 2 - 0.1) - 0.08, s * (B / 2 - 0.1) + 0.08, h - 0.16, h, 0, T, c); }
    b.kasten(-B / 2, B / 2, h - 0.05, h + 0.13, T - 0.2, T, holz('#a39a8c')); const m = h + (f - h) * 0.5; b.kasten(-B * 0.24, B * 0.24, m, m + 0.13, T - 0.15, T - 0.02, c);
    b.kasten(0.05, 0.95, 1.85, h + 0.55, 0, 0.05, DUNKEL); b.kasten(-0.15, 1.15, 1.72, 1.84, 0, 0.85, c); for (const u of [-0.1, 0.5, 1.1]) b.kasten(u - 0.04, u + 0.04, 1.8, 2.75, 0.77, 0.85, c); b.kasten(-0.15, 1.15, 2.67, 2.76, 0.76, 0.86, c); for (const u of [0.1, 0.3, 0.7, 0.9]) b.kasten(u - 0.03, u + 0.03, 1.84, 2.7, 0.79, 0.83, c); for (const u of [0, 1]) b.stab([u, 1, 0], [u, 1.74, 0.75], 0.11, c);
    for (const w of [0.15, 0.8]) { b.stab([-0.15, 1.75, w], [-2.25, 0, w], 0.17, holz('#5d4b3d')); } b.stab([-0.1, 2.7, 0.84], [-2.25, 0.95, 0.84], 0.07, c); b.kasten(-2.29, -2.21, 0, 0.98, 0.8, 0.88, c); for (let i = 1; i < 9; i++) b.kasten(-0.15 - i * 0.235 - 0.13, -0.15 - i * 0.235 + 0.13, 1.8 - i * 0.2 - 0.03, 1.8 - i * 0.2 + 0.02, 0.15, 0.8, holz('#6f5b49'));
    b.kasten(-2.1, -0.6, 0, 1.6, 0, 0.04, holz('#5b4638'));
  },
  /** Mühlstein, an die Wand gelehnt. */
  muehlstein(b) { const k = (r, w) => Array.from({ length: 18 }, (_, i) => [Math.cos(i / 18 * 6.2832) * r, 0.62 + Math.sin(i / 18 * 6.2832) * r, w]), A = k(0.62, 0.2), B = k(0.62, 0); for (let i = 0; i < 18; i++) { const j = (i + 1) % 18; b.feld([A[i], A[j], B[j], B[i]], STEIN); b.feld([[0, 0.62, 0.2], A[i], A[j]], glatt('#9d978b')); } b.kasten(-0.08, 0.08, 0.54, 0.7, 0.2, 0.21, DUNKEL); },
  /** Holzdeck mit Geländer auf drei Seiten. */
  deck(b, d) { const B = d.b, T = d.t, h = d.h || 0.5, c = holz('#7a5238'); b.kasten(-B / 2, B / 2, h - 0.14, h, -T / 2, T / 2, holz('#8d857b')); for (const u of [-1, 0, 1]) for (const w of [-1, 0, 1]) b.kasten(u * (B / 2 - 0.1) - 0.08, u * (B / 2 - 0.1) + 0.08, -1, h, w * (T / 2 - 0.1) - 0.08, w * (T / 2 - 0.1) + 0.08, c); const seite = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.7)); for (let i = 0; i <= n; i++) { const u = p[0] + (q[0] - p[0]) * i / n, w = p[1] + (q[1] - p[1]) * i / n; b.kasten(u - 0.06, u + 0.06, h, h + 1.05, w - 0.06, w + 0.06, c); } for (const y of [0.55, 1]) b.stab([p[0], h + y, p[1]], [q[0], h + y, q[1]], 0.1, c); }, e = B / 2 - 0.08, f = T / 2 - 0.08; seite([-e, f], [e, f]); seite([e, f], [e, -f]); if (!d.offen) seite([-e, f], [-e, -f]); },
  /** Festzelt mit Fensterwänden. */
  festzelt(b, d) { const B = d.b || 9, T = d.t || 5, c = glatt(d.farbe || '#2c7f7c'), p = glatt('#24696a'); for (let i = 0; i <= 4; i++) for (const w of [-1, 1]) b.kasten(-B / 2 + B * i / 4 - 0.05, -B / 2 + B * i / 4 + 0.05, -0.4, 2.2, w * T / 2 - 0.05, w * T / 2 + 0.05, p); b.dach(B, T, 2.2, 3.3, c, 0.1); for (const w of [-1, 1]) b.feld([[-B / 2, 1.95, w * T / 2 + w * 0.12], [B / 2, 1.95, w * T / 2 + w * 0.12], [B / 2, 2.2, w * T / 2 + w * 0.12], [-B / 2, 2.2, w * T / 2 + w * 0.12]], c); for (const u of [-1, 1]) b.feld([[u * B / 2, 2.2, -T / 2], [u * B / 2, 2.2, T / 2], [u * B / 2, 3.3, 0]], c); b.feld([[-B / 2, 0, -T / 2], [B / 2, 0, -T / 2], [B / 2, 2.2, -T / 2], [-B / 2, 2.2, -T / 2]], glatt('#dfe6e2')); },
  mauer(b, d) { const l = d.b || 6, c = glatt(d.farbe || '#efeeea'); b.kasten(-l / 2, l / 2, -0.8, d.h || 0.5, -(d.t || 0.5) / 2, (d.t || 0.5) / 2, c); },
  /** Abgestorbene Birke im Wasser, h = Höhe über dem Grund, n = Neigung in Grad. */
  totholz(b, d, i) { const r = zufall(i + 70), h = d.h, n = (d.n || 0) * RAD, c = glatt(['#b9b2a4', '#8b8071', '#d2ccbf', '#6f6355'][i % 4]), s = [Math.sin(n) * h, Math.cos(n) * h, 0]; b.stab([0, -0.5, 0], s, 0.1 + h * 0.015, c, 0.05, 6); if (h > 2.4) for (let k = 0; k < 3; k++) { const t = 0.5 + r() * 0.4, a = r() * 6.28, l = 0.4 + r() * 0.7; b.stab([s[0] * t, s[1] * t, 0], [s[0] * t + Math.cos(a) * l, s[1] * t + 0.3 + r() * 0.4, Math.sin(a) * l], 0.05, c, 0.02); } },
};
/** Dinge entlang einer Linie. */
const LINIEN = {
  zaun(S, L, y, d) { const c = holz(d.farbe || '#6b5a49'); for (let i = 1; i < L.length; i++) { const [a, e] = [L[i - 1], L[i]], l = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(l / 2.2)), q = (k) => { const x = a[0] + (e[0] - a[0]) * k / n, z = a[1] + (e[1] - a[1]) * k / n; return [x, y(x, z), z]; }; for (let k = 0; k <= n; k++) { const p = q(k); new Bau(S, ...p).kasten(-0.07, 0.07, -0.4, 1.15, -0.07, 0.07, c); if (k) { const v = q(k - 1), b = new Bau(S, 0, 0, 0); b.e = [1, 0]; b.n = [0, 1]; for (const h of [0.45, 0.95]) b.stab([v[0], v[1] + h, v[2]], [p[0], p[1] + h, p[2]], 0.1, c); } } } },
  /** Zuschauerbänke am Hang: 'linie' ist die vorderste Reihe, dahinter folgen 'reihen' Bänke im Abstand 'abstand' (rechts der Linie, negativ = links); 'gang' = [von, bis] bleibt als Gang frei. */
  bankreihen(S, L, y, d) {
    const [a, e] = L, l = Math.hypot(e[0] - a[0], e[1] - a[1]), u = [(e[0] - a[0]) / l, (e[1] - a[1]) / l], v = [-u[1], u[0]], sitz = holz(d.farbe || '#a58c6c'), b = new Bau(S, 0, 0, 0); b.e = [1, 0]; b.n = [0, 1];
    for (let r = 0; r < d.reihen; r++) for (const [s0, s1] of [[0, d.gang[0]], [d.gang[1], l]]) {
      const n = Math.max(1, Math.round((s1 - s0) / 2.2)), q = (k) => { const s = s0 + 0.1 + (s1 - s0 - 0.2) * k / n, x = a[0] + u[0] * s + v[0] * r * d.abstand, z = a[1] + u[1] * s + v[1] * r * d.abstand; return [x, y(x, z), z]; };
      for (let k = 0; k <= n; k++) { const p = q(k); b.stab([p[0], p[1] - 0.4, p[2]], [p[0], p[1] + 0.4, p[2]], 0.13, BRAUN); if (k) { const o = q(k - 1); for (const w of [-0.1, 0.1]) b.stab([o[0] + v[0] * w, o[1] + 0.42, o[2] + v[1] * w], [p[0] + v[0] * w, p[1] + 0.42, p[2] + v[1] * w], 0.17, sitz); } }
    }
  },
  /** Waagerechter Steinrand auf fester Höhe (d.y0), von der Linie aus 'breite' Meter nach innen. */
  buehnenrand(S, L, y, d) {
    const c = glatt(d.farbe || '#cfc6b8'), b = new Bau(S, 0, 0, 0), o = d.y0; b.e = [1, 0]; b.n = [0, 1];
    const N = L.map((p, i) => { const [a, e] = [L[Math.max(0, i - 1)], L[Math.min(L.length - 1, i + 1)]], l = Math.hypot(e[0] - a[0], e[1] - a[1]); return [p[0] + (e[1] - a[1]) / l * d.breite, p[1] - (e[0] - a[0]) / l * d.breite]; });
    for (let i = 1; i < L.length; i++) { const [a, e, ia, ie] = [L[i - 1], L[i], N[i - 1], N[i]]; b.feld([[a[0], o, a[1]], [e[0], o, e[1]], [ie[0], o, ie[1]], [ia[0], o, ia[1]]], c); b.feld([[a[0], o - 1.6, a[1]], [e[0], o - 1.6, e[1]], [e[0], o, e[1]], [a[0], o, a[1]]], c); }
  },
  steinwall(S, L, y, d) { let i = 0; const r = zufall(21); for (let k = 1; k < L.length; k++) { const [a, e] = [L[k - 1], L[k]], l = Math.hypot(e[0] - a[0], e[1] - a[1]); for (let s = 0; s < l; s += 0.62) for (const h of [0, 0.38]) { const x = a[0] + (e[0] - a[0]) * s / l + (r() - 0.5) * 0.2, z = a[1] + (e[1] - a[1]) * s / l + (r() - 0.5) * 0.2; new Bau(S, x, y(x, z) + h, z, r() * 360).stein(0, 0, 0.8, 0.5, 0.65, glatt(['#8f897d', '#7d766b', '#a19a8d'][i % 3]), i++); } } },
};

{ const k = { Bau, zufall, holz, glatt, putz: (h) => farbe(h, 'putz'), klinker: (h) => farbe(h, 'klinker'), pfannen: (h) => farbe(h, 'pfannen') }; Object.assign(DINGE, hofDinge(k), gewerbeDinge({ ...k, farbe }), rathausDinge(k), gastroDinge(k), werkDinge({ ...k, farbe }), campDinge({ ...k, farbe }), schulDinge({ ...k, farbe }), sportDinge({ ...k, farbe }), kreuzungsDinge({ ...k, farbe }), kirchenDinge({ ...k, farbe }), parkDinge({ ...k, farbe })); Object.assign(LINIEN, hofLinien(k), gewerbeLinien(k), rathausLinien(k), werkLinien(k), campLinien(k), schulLinien(k), sportLinien(k), kreuzungsLinien(k)); }

export class Ausflug {
  constructor(welt, stoffe) {
    Object.assign(this, { welt, stoffe, gras: bueschel(0.01, 0.49), wolle: bueschel(0.51, 0.99), brocken: new Set() });
    this.daten = fetch(url('../ausflug.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  }

  async kachel(o) {
    const D = await this.daten; if (!D || this.welt.kacheln.get(o.t.k) !== o) return;
    const X = o.t.x, Z = o.t.z, drin = (x, z) => Math.abs(x - X) <= 500 && Math.abs(z - Z) <= 500, y = eigen(o), quer = (L) => L.some((p) => p[0] > X - 500) && L.some((p) => p[0] < X + 500) && L.some((p) => p[1] > Z - 500) && L.some((p) => p[1] < Z + 500);   // über Kachelgrenzen hinweg baut jede Kachel ihren Teil
    const S = new Netz();
    (D.dinge || []).forEach((d, i) => { if (!drin(d.x, d.z)) return; const x = d.x - X, z = d.z - Z; DINGE[d.art]?.(new Bau(S, x, d.y ?? (d.bei ? y(d.bei[0] - X, d.bei[1] - Z) : y(x, z)) + (d.hoch || 0), z, d.r || 0), d, i, y); });
    for (const d of D.linien || []) if (drin(...d.linie[0])) LINIEN[d.art]?.(S, d.linie.map(([x, z]) => [x - X, z - Z]), y, d.bei ? { ...d, y0: y(d.bei[0] - X, d.bei[1] - Z) + (d.hoch || 0) } : d);
    this.wege = (D.bohlen || []).map((w) => w.linie); for (const w of D.bohlen || []) this.bohlenweg(o, S, w, y, drin);
    if (S.P.length) { const m = new THREE.Mesh(S.form(), this.stoffe.haus); m.castShadow = m.receiveShadow = true; o.gruppe.add(m); }
    const lager = (D.platten || []).filter(([x, z]) => drin(x, z)); if (lager.length) plattenlager(o, lager, y, { Netz, zufall, glatt, holz, haus: this.stoffe.haus });
    if (D.feldlinien) feldlinien(o, D.feldlinien, y);
    this.tafeln(o, (D.tafeln || []), drin, y);
    if (D.uhr && quer([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [D.uhr.x + a * D.uhr.radius, D.uhr.z + b * D.uhr.radius]))) this.uhr(o, D.uhr, y);
    (D.beete || []).forEach((b, i) => { if (quer(b.flaeche)) this.beet(o, b, i, y); });
    this.straeucher(o, (D.straeucher || []).filter(([x, z]) => drin(x, z)), y);
    (D.wiesen || []).forEach((w, i) => { if (quer(w.flaeche)) this.wiese(o, w, i, y); });
    for (const k of D.ringe || []) if (drin(k.x, k.z)) this.ringe(o, k, y);
    if (D.stadtbrunnen && drin(D.stadtbrunnen.x, D.stadtbrunnen.z)) stadtbrunnen(o, D.stadtbrunnen, y(D.stadtbrunnen.x - X, D.stadtbrunnen.z - Z), url, () => this.welt.kacheln.get(o.t.k) === o).then(() => { this.welt.neu = true; });
    this.welt.neu = true;
  }

  // ---------------------------------------------------------------- Pflanzen
  polster(o, P, C, I) {
    I = I.filter((_, i) => { const t = i - i % 3, m = (k) => (P[I[t] * 3 + k] + P[I[t + 1] * 3 + k] + P[I[t + 2] * 3 + k]) / 3; return innen(m(0), m(2)); }); if (!I.length) return; const m = new THREE.Mesh(netz(P, C, I), this.stoffe.hecke); m.receiveShadow = true; m.userData.noAO = true; m.userData.weich = true; o.gruppe.add(m); }

  /** Büschel in Haufen von etwa 25 m, damit ferne Haufen gar nicht erst gezeichnet werden. */
  buesche(o, form, stoff, L) {
    const H = new Map(); for (const b of L) { if (!innen(b[0], b[2])) continue; const k = Math.floor(b[0] / 25) + ',' + Math.floor(b[2] / 25); (H.get(k) || H.set(k, []).get(k)).push(b); }
    const r = zufall(L.length);
    for (const l of H.values()) {
      const P = new Int16Array(l.length * 4), D = new Uint8Array(l.length * 4), C = new Uint8Array(l.length * 4), m = [0, 0, 0];
      l.forEach(([x, y, z, b, h, c], i) => { P.set([x / M, y / M, z / M, (r() * 2 - 1) * 32767], i * 4); D.set([b * 40, h * 40, 0, 0], i * 4); C.set([...c.map((v) => Math.max(0, Math.min(255, v))), 255], i * 4); m[0] += x / l.length; m[1] += y / l.length; m[2] += z / l.length; });
      const n = o.instanzen(form, P, D, C, stoff, { sph: new THREE.Sphere(new THREE.Vector3(...m), 24) }); n.userData.noAO = true; n.visible = false; o.gruppe.add(n); this.brocken.add({ o, n, x: m[0] + o.t.x, y: m[1] + o.yref, z: m[2] + o.t.z });
    }
  }
  aktualisiere(p) {
    const weit = this.stoffe.u.krautWeit.value + 24, da = this.welt.sicht.baum;
    for (const b of this.brocken) { if (this.welt.kacheln.get(b.o.t.k) !== b.o) { this.brocken.delete(b); continue; } const v = da && Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z) < weit; if (b.n.visible !== v) { b.n.visible = v; this.welt.neu = true; } }
  }
  get dichte() { return this.welt.stufe.busch / 15; }

  /** Helligkeit des Polsters unter den Blüten: helle Sorten bleiben hell, die übrigen treten zurück. */
  ton(h) { const [a, b, c] = rgb(h), m = Math.min(a, b, c) / 255; return 0.4 + 0.5 * m * m; }
  /** Blütenfarbe für das Heidebild, das selbst schon rosa ist. */
  bluete(h, f = 1) { const [a, b, c] = rgb(h); const g = (a + b + c) / 3, e = (v) => (v + (g - v) * 0.16) * f + 18; return [e(a) * 1.25, e(b) * 1.75, e(c) * 1.4]; }

  /** Blumenuhr: Scheibe, zwölf Felder, Stundenstreifen, Ziffernring mit weißen Ziffern und Zeiger. */
  uhr(o, d, y) {
    const cx = d.x - o.t.x, cz = d.z - o.t.z, R = d.radius, r1 = R * 0.24, r2 = R * 0.83, L = [], z = zufall(17);
    const ziffern = { 0: 'XII', 3: 'III', 6: 'VI', 9: 'IX' }, B = { X: [[-0.5, 0, 0.5, 1], [0.5, 0, -0.5, 1]], I: [[0, 0, 0, 1]], V: [[-0.45, 1, 0, 0], [0.45, 1, 0, 0]] };
    const strich = (q, w, a, b, c, e, h) => { const l = (c - a) ** 2 + (e - b) ** 2, t = Math.max(0, Math.min(1, ((q - a) * (c - a) + (w - b) * (e - b)) / l)); return Math.hypot(q - a - t * (c - a), w - b - t * (e - b)) < h; };
    const weiss = (u, w, h) => { // u quer zur Stunde, w nach außen
      const y0 = R * 0.865, hh = R * 0.105; if (!ziffern[h]) return Math.abs(u) < 0.34 && w > y0 && w < y0 + hh; const t = ziffern[h], br = [...t].map((q) => (q === 'I' ? 0.75 : 1.75)), ges = br.reduce((a, b) => a + b); let s = -ges / 2;
      for (let i = 0; i < t.length; i++) { const m = s + br[i] / 2; s += br[i]; if (B[t[i]].some(([a, b, c, e]) => strich(u, w, m + a * 1.3, y0 + b * hh, m + c * 1.3, y0 + e * hh, 0.27))) return true; } return false; };
    const art = (a, r) => { // Farbe an der Stelle Winkel a (ab XII im Uhrzeigersinn), Abstand r
      const s = a / (Math.PI / 6), h = Math.round(s) % 12, u = r * Math.sin(a - Math.round(s) * Math.PI / 6), w = r * Math.cos(a - Math.round(s) * Math.PI / 6);
      if (r < r1) return z() < 0.6 ? '#c9cfbd' : '#7f8a6c'; if (weiss(u, w, h)) return '#f2f0ea';
      const zg = d.zeiger / 12 * 2 * Math.PI, zu = r * Math.sin(a - zg), zw = r * Math.cos(a - zg); if (Math.abs(zu) < 0.3 && zw > R * 0.74 && zw < R * 0.97) return '#f6f5f1';
      if (r > r2) return d.ring[Math.abs(a - Math.PI) < 1.7 ? 1 : 0]; return Math.abs(u) < 1.2 ? d.streifen[h] : d.felder[Math.floor(s) % 12]; };
    const hoch = (r) => (r > R - 0.2 ? 0.05 : 0.26) + 0.04 * Math.sin(r * 9);
    for (const [ra, rb, nr, na] of [[0, r2, 32, 288], [r2, R, 26, 840]]) {
      const P = [], C = [], I = []; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const r = ra + (rb - ra) * j / nr, a = i / na * 2 * Math.PI, w = a + d.dreh * RAD, x = cx + Math.sin(w) * r, zz = cz - Math.cos(w) * r, h = art(a % (2 * Math.PI), Math.min(rb, Math.max(ra + 0.01, r + (j ? 0 : 0.01)))), f = this.ton(h) * (0.85 + z() * 0.3), c = lin(h); P.push(x, y(x, zz) + hoch(r) + z() * 0.04, zz); C.push(c[0] * f, c[1] * f, c[2] * f); if (j && i) { const q = j * (na + 1) + i; I.push(q, q - 1, q - na - 1, q - 1, q - na - 2, q - na - 1); } }
      this.polster(o, P, C, I);
    }
    const n = 5200 * this.dichte; for (let i = 0; i < n; i++) { const r = R * 0.985 * Math.sqrt(z()), a = z() * 2 * Math.PI, w = a + d.dreh * RAD, x = cx + Math.sin(w) * r, zz = cz - Math.cos(w) * r; L.push([x, y(x, zz) + 0.06, zz, 0.62 + z() * 0.25, 0.42 + z() * 0.14, this.bluete(art(a, r), 0.85 + z() * 0.3)]); }
    this.buesche(o, this.welt.heide.busch, this.stoffe.kraut, L);
  }

  /** Beet mit Flecken verschiedener Heidesorten. */
  beet(o, d, nr, y) {
    const V = d.flaeche.map(([x, z]) => [x - o.t.x, z - o.t.z]), xs = V.map((p) => p[0]), zs = V.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), r = zufall(nr * 97 + 5), s = 0.6;
    const F = d.farben, K = []; for (let i = 0, n = Math.max(4, (x1 - x0) * (z1 - z0) / 9); i < n; i++) K.push([x0 + r() * (x1 - x0), z0 + r() * (z1 - z0), F[Math.floor(r() * F.length)], 0.12 + r() * 0.26, 0.6 + r() * 0.9]);
    const art = (x, z) => { let b = null, d0 = 1e9; for (const k of K) { const q = Math.hypot(x - k[0], (z - k[1]) * 1.25) * k[4]; if (q < d0) { d0 = q; b = k; } } return b; };
    const rand = (x, z) => { let d0 = 1e9, q = null; for (let i = 0, j = V.length - 1; i < V.length; j = i++) { const [ax, az] = V[i], [bx, bz] = V[j], l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)), p = [ax + t * (bx - ax), az + t * (bz - az)], e = Math.hypot(x - p[0], z - p[1]); if (e < d0) { d0 = e; q = p; } } return [d0, q]; };
    const P = [], C = [], I = [], nr_ = new Map(), nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s);
    const ecke = (i, j) => { const k = j * 10000 + i; if (nr_.has(k)) return nr_.get(k); let x = x0 + i * s, z = z0 + j * s; const innen = imVieleck(V, x, z), [e, q] = rand(x, z); if (!innen) { if (e > s * 1.5) { nr_.set(k, -1); return -1; } [x, z] = q; } const a = art(x, z), c = lin(a[2]), f = this.ton(a[2]) * (0.85 + r() * 0.35), n = P.length / 3; P.push(x, y(x, z) + (innen ? Math.min(1, e / 0.5) * (a[3] + r() * 0.1) : 0) + 0.06, z); C.push(c[0] * f, c[1] * f, c[2] * f); nr_.set(k, n); return n; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (!imVieleck(V, x0 + (i + 0.5) * s, z0 + (j + 0.5) * s, 0.3)) continue; const q = [ecke(i, j), ecke(i, j + 1), ecke(i + 1, j + 1), ecke(i + 1, j)]; if (q[0] >= 0 && q[1] >= 0 && q[2] >= 0) I.push(q[0], q[1], q[2]); if (q[0] >= 0 && q[2] >= 0 && q[3] >= 0) I.push(q[0], q[2], q[3]); }
    this.polster(o, P, C, I);
    const L = [], n = (x1 - x0) * (z1 - z0) * 2.6 * this.dichte; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (!imVieleck(V, x, z) || rand(x, z)[0] < 0.25) continue; const a = art(x, z); L.push([x, y(x, z) + 0.05, z, 0.6 + r() * 0.35, a[3] + 0.2 + r() * 0.16, this.bluete(a[2], 0.85 + r() * 0.3)]); }
    this.buesche(o, this.welt.heide.busch, this.stoffe.kraut, L);
  }

  /** Geschnittene Kugeln und Büsche: [x, z, Radius, Höhe, Farbe, Bodenabstand]; ohne Bodenabstand Halbkugeln auf dem Boden. */
  straeucher(o, L, y) {
    if (!L.length) return; const P = [], C = [], I = [], r = zufall(77), n = 14, m = 8;
    for (const [gx, gz, R, H, f, ab] of L) {
      const x = gx - o.t.x, z = gz - o.t.z, b = y(x, z), c = lin(f || '#4c6a3c'), q = P.length / 3, a0 = ab === undefined ? 0 : -Math.PI / 2;
      for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const v = a0 + (Math.PI / 2 - a0) * j / m, w = i / n * 6.2832, k = ab === undefined ? 0.93 + r() * 0.14 : 0.97 + r() * 0.06, s = (0.55 + 0.5 * (Math.sin(v) * 0.5 + 0.5)) * (0.82 + r() * 0.36); P.push(x + Math.cos(w) * Math.cos(v) * R * k, b + (ab === undefined ? (j ? 0 : -0.15) + Math.sin(v) * H * k : ab + H / 2 + Math.sin(v) * H / 2 * k), z + Math.sin(w) * Math.cos(v) * R * k); C.push(c[0] * s, c[1] * s, c[2] * s); if (j) { const u = q + j * n + i, e = q + j * n + (i + 1) % n; I.push(u - n, u, e, u - n, e, e - n); } }
    }
    this.polster(o, P, C, I); const g = o.gruppe.children[o.gruppe.children.length - 1]; if (g) g.castShadow = true;
  }

  /** Trockenrasen: hohe Halme in Horsten, dazwischen Schafgarbe und Johanniskraut; je = Büschel je Quadratmeter, ohne = ausgesparte Flächen. */
  wiese(o, d, nr, y) {
    const X = o.t.x, Z = o.t.z, xs = d.flaeche.map((p) => p[0]), zs = d.flaeche.map((p) => p[1]), x0 = Math.max(X - 500, Math.min(...xs)), x1 = Math.min(X + 500, Math.max(...xs)), z0 = Math.max(Z - 500, Math.min(...zs)), z1 = Math.min(Z + 500, Math.max(...zs)), r = zufall(400 + nr * 17), G = [], W = [];
    const n = Math.round((x1 - x0) * (z1 - z0) * (d.je || 0.5) * this.dichte), T = d.farben || [[232, 208, 166], [222, 194, 148], [206, 190, 146], [178, 178, 128]];
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), t = r(), h = Math.sin(x * 0.11 + nr) + Math.cos(z * 0.13 + x * 0.05), f = 0.8 + r() * 0.35, a = r(), b = r(); if (h < -1.1 && t < 0.6 || !imVieleck(d.flaeche, x, z) || (d.ohne || []).some((v) => imVieleck(v, x, z))) continue;
      const c = T[Math.min(T.length - 1, Math.floor(a * a * T.length + (h > 0.9 ? 0.8 : 0)))], g = y(x - X, z - Z) - 0.03;
      if (d.blumen && b < d.blumen) W.push([x - X, g, z - Z, 0.32 + t * 0.2, 0.45 + t * 0.2, a < 0.6 ? [240, 238, 226] : [236, 200, 70]]); else G.push([x - X, g, z - Z, 0.5 + t * 0.6, (0.32 + b * 0.38) * (d.hoch || 1), c.map((v) => v * f)]);
    }
    this.buesche(o, this.gras, this.stoffe.gras, G); if (W.length) this.buesche(o, this.wolle, this.stoffe.gras, W);
  }

  /** Labyrinth aus Lavendelreihen: Kreise mit Durchlässen. */
  ringe(o, d, y) {
    const cx = d.x - o.t.x, cz = d.z - o.t.z, r = zufall(3), L = []; const P = [], C = [], I = [], c = lin(d.farbe);
    for (let k = 0; k < d.zahl; k++) { const R = d.innen + (d.aussen - d.innen) * k / (d.zahl - 1), n = Math.round(R * 7), luecke = (k * 2.4) % 6.28; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, auf = Math.abs(Math.atan2(Math.sin(a - luecke), Math.cos(a - luecke))) * R < 0.6; const q = P.length / 3; for (const [w, h] of [[-0.24, 0], [0, 0.42], [0.24, 0]]) { const x = cx + Math.sin(a) * (R + w), z = cz - Math.cos(a) * (R + w), f = 0.7 + r() * 0.4; P.push(x, y(x, z) + (auf ? -0.1 : h * (0.9 + r() * 0.2)), z); C.push(c[0] * f, c[1] * f, c[2] * f); } if (i) I.push(q - 3, q - 2, q, q - 2, q + 1, q, q - 2, q - 1, q + 1, q - 1, q + 2, q + 1); if (!auf && r() < this.dichte) { const x = cx + Math.sin(a) * R, z = cz - Math.cos(a) * R; L.push([x, y(x, z), z, 0.55, 0.62, this.bluete(d.farbe, 1)]); } } }
    this.polster(o, P, C, I); this.buesche(o, this.welt.heide.busch, this.stoffe.kraut, L);
  }

  // ---------------------------------------------------------------- Moor
  /** Bohlenweg: einzelne Querbohlen auf Längsbalken, an Kreuzungen und am Wasser mit Geländer, ringsum Gras und Wollgras. */
  bohlenweg(o, S, d, y, drin) {
    const X = o.t.x, Z = o.t.z, B = d.breite || 1.6, H = 0.42, r = zufall(Math.round(d.linie[0][0])), P = [], D = [], C = [], G = [], W = [], abst = 0.165, m = [0, 0, 0]; let s0 = 0;
    const ges = d.linie.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - d.linie[i][0], p[1] - d.linie[i][1]), 0), nass = (s, seite) => +(d.wasser?.[Math.min(d.wasser.length - 1, Math.floor(s / ges * d.wasser.length))] || 0) & seite;
    for (let i = 1; i < d.linie.length; i++) {
      const [ax, az] = d.linie[i - 1], [bx, bz] = d.linie[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, w = Math.atan2(ux, uz);
      const an = (s) => [ax + ux * s, az + uz * s], hoch = (x, z) => { let h = 0; for (const t of [-6, -3, 0, 3, 6]) h += y(x - X + ux * t, z - Z + uz * t) / 5; return h + H; };   // geglättet, damit der Weg nicht jede Delle mitmacht
      for (let s = abst / 2; s < l; s += abst) { const [x, z] = an(s); if (!drin(x, z)) continue; const g = 0.72 + r() * 0.3, gr = r() * 12; P.push((x - X) / M, hoch(x, z) / M, (z - Z) / M, Math.atan2(Math.sin(w + (r() - 0.5) * 0.025), Math.cos(w)) / Math.PI * 32767); D.push((B + (r() - 0.5) * 0.06) * 40, 40, 0, 0); C.push(176 * g, (168 + gr / 3) * g, 152 * g + gr / 2, 255); }
      const b = new Bau(S, 0, 0, 0); b.e = [1, 0]; b.n = [0, 1];
      const punkt = (s, q, h) => { const [x, z] = an(s); return [x - X - uz * q, hoch(x, z) + h, z - Z + ux * q]; };
      for (let s = 0; s < l; s += 3) { const e = Math.min(l, s + 3), [x, z] = an((s + e) / 2); if (!drin(x, z)) continue; for (const q of [-B / 2 + 0.15, B / 2 - 0.15]) { b.stab(punkt(s, q, -0.12), punkt(e, q, -0.12), 0.15, DUNKEL); b.stab(punkt(s + 0.2, q, -1.1), punkt(s + 0.2, q, -0.1), 0.14, DUNKEL); } }
      // Geländer nahe an Knoten
      for (const [k0, k1, seite] of d.gelaender || []) { const a = Math.max(k0 - s0, 0), e = Math.min(k1 - s0, l); if (e - a < 0.5) continue; const q = seite * (B / 2 + 0.06), n = Math.max(1, Math.round((e - a) / 2)); for (let k = 0; k <= n; k++) { const s = a + (e - a) * k / n, [x, z] = an(s); if (!drin(x, z)) continue; b.stab(punkt(s, q, -0.9), punkt(s, q, 1.05), 0.13, GRAU); if (k) { const v = a + (e - a) * (k - 1) / n; b.stab(punkt(v, q, 1), punkt(s, q, 1), 0.13, GRAU); b.stab(punkt(v, q, 0.52), punkt(s, q, 0.52), 0.09, GRAU); } } }
      // Bulten, Pfeifengras und Wollgras zu beiden Seiten
      for (let s = 0; s < l; s += 1 / (7 * this.dichte)) for (const seite of [1, 2]) { const [x, z] = an(s), am = nass(s0 + s, seite), q = (seite === 1 ? 1 : -1) * (B / 2 + 0.2 + (am ? r() * 1.3 : r() ** 1.5 * 9)), px = x + uz * q, pz = z - ux * q; if (!drin(px, pz) || this.wege.some((L) => aufLinie(L, px, pz, B / 2 + 0.3))) continue; const f = 0.75 + r() * 0.4, t = r(), g = Math.sin(px * 0.07) + Math.cos(pz * 0.09 + px * 0.03); if (g > 0.75 && r() < 0.6) W.push([px - X, y(px - X, pz - Z), pz - Z, 0.7 + r() * 0.4, 0.5 + r() * 0.25, [235 * f, 240 * f, 225 * f]]); else G.push([px - X, y(px - X, pz - Z) - 0.03, pz - Z, 0.8 + r() * 0.8, 0.45 + r() * 0.65, t < 0.4 ? [225 * f, 200 * f, 150 * f] : t < 0.75 ? [185 * f, 185 * f, 130 * f] : [145 * f, 165 * f, 110 * f]]); }
      s0 += l;
    }
    if (!P.length) return;
    for (let i = 0; i < P.length; i += 4) for (let k = 0; k < 3; k++) m[k] += P[i + k] * M / (P.length / 4);
    const n = o.instanzen(bohle, new Int16Array(P), new Uint8Array(D), new Uint8Array(C), this.stoffe.stein, { wirft: true, sph: new THREE.Sphere(new THREE.Vector3(...m), 600) }); n.userData.noAO = true; o.gruppe.add(n);
    this.buesche(o, this.gras, this.stoffe.gras, G); this.buesche(o, this.wolle, this.stoffe.gras, W);
    // Wo Bohlen liegen, entfällt der gezeichnete Sandweg; Bäume auf dem Weg ebenso
    const nah = (x, z, q) => aufLinie(d.linie, x, z, q);
    if (o.weg) { const A = o.weg.geometry.attributes.position.data.array, J = o.weg.geometry.index, j = J.array; for (let i = 0; i < j.length; i += 3) { const t = [j[i] * 4, j[i + 1] * 4, j[i + 2] * 4]; if ([0, 3, 5].includes(A[t[0] + 3]) && t.every((k) => nah(A[k] * M + X, A[k + 2] * M + Z, 2.2))) j[i + 1] = j[i + 2] = j[i]; } J.needsUpdate = true; }
    raeume(o, (x, z) => nah(x, z, 1.9));
  }

  // ---------------------------------------------------------------- Beschriftung
  tafeln(o, L, drin, y) {
    if (!this.schild) { // alle Tafeln in einem Bild, je 256 × 128 Punkte
      const c = document.createElement('canvas'); c.width = 1024; c.height = 128 * Math.max(1, Math.ceil(L.length / 4)); const g = c.getContext('2d'); this.bild = c;
      L.forEach((t, i) => { g.save(); g.translate(i % 4 * 256, Math.floor(i / 4) * 128); g.beginPath(); g.rect(0, 0, 256, 128); g.clip(); if (t.farbe) { g.fillStyle = t.farbe; g.fillRect(0, 0, 256, 128); } g.fillStyle = t.textFarbe || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const Z = t.text.split('\n'), h = 128 / (Z.length + 0.35), v = (t.b / t.h) / 2; Z.forEach((q, k) => { let p = Math.min(h * 0.8, 92); g.font = `${t.schrift || '600'} ${p}px ${t.fraktur ? 'UnifrakturCook, "Old English Text MT", serif' : t.serif ? 'Rockwell, "Roboto Slab", "Bookman Old Style", Georgia, serif' : 'system-ui, sans-serif'}`; const w = g.measureText(q).width / v; g.save(); g.translate(128, h * (k + 0.68)); g.scale(Math.min(1, 238 / w) / v, Math.min(1, 238 / w) ** 0.5); if (t.umriss) { g.strokeStyle = t.umriss; g.lineWidth = p * 0.22; g.lineJoin = 'round'; g.strokeText(q, 0, 0); } if (t.bunt) { g.textAlign = 'left'; const W = g.measureText(q).width; let s = -W / 2; [...q].forEach((z, j) => { const l = g.measureText(z).width, m = (s + l / 2) / (W / 2); g.save(); g.translate(s, (m * m - 0.5) * (t.bogen || 0) * 128); g.fillStyle = t.bunt[j % t.bunt.length]; g.fillText(z, 0, 0); g.restore(); s += l; }); } else g.fillText(q, 0, 0); g.restore(); }); g.restore(); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.schild = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    }
    const P = [], U = [], I = [], n = Math.ceil(L.length / 4);
    L.forEach((t, i) => { if (!drin(t.x, t.z)) return; const x = t.x - o.t.x, z = t.z - o.t.z, b = new Bau(null, x, (t.bei ? y(t.bei[0] - o.t.x, t.bei[1] - o.t.z) : y(x, z)) + t.y, z, t.r || 0), q = (t.neigung || 0) * RAD, k = P.length / 3, u = i % 4 / 4, v = 1 - (Math.floor(i / 4) + 1) / n;
      for (const [s, h, a, e] of [[-1, 0, 1, 0], [1, 0, 0, 0], [1, 1, 0, 1], [-1, 1, 1, 1]]) { P.push(...b.p(s * t.b / 2, h * t.h * Math.cos(q), (t.vor || 0) - h * t.h * Math.sin(q))); U.push(u + (0.004 + a * 0.992) / 4, v + (0.01 + e * 0.98) / n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
    if (!I.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.schild); m.userData.noAO = true; m.userData.weich = true; m.renderOrder = 2; o.nah.add(m);
  }

  /** Beim Laden der Kachel, noch vor dem Zeichnen der Bäume: Beete frei räumen, Wacholder und Einzelbäume setzen. */
  async baeume(o) {
    const D = await this.daten; if (!D || this.welt.kacheln.get(o.t.k) !== o) return; const nah = (x, z) => Math.abs(x - o.t.x) < 540 && Math.abs(z - o.t.z) < 540;
    const V = [...(D.beete || []).map((b) => b.flaeche), ...(D.frei || [])].filter((v) => v.some((p) => nah(...p))), u = D.uhr && nah(D.uhr.x, D.uhr.z) ? D.uhr : null;
    const weg = (x, z) => (u && Math.hypot(x - u.x, z - u.z) < u.radius + 3) || V.some((v) => imVieleck(v, x, z));
    if (V.length || u) { raeume(o, weg); if (o.heide) for (let i = 0; i < 160000; i++) if (o.heide[i] && weg(o.t.x - 500 + (i % 400 + 0.5) * 2.5, o.t.z - 500 + (Math.floor(i / 400) + 0.5) * 2.5)) o.heide[i] = 0; }
    const L = (D.baeume || []).filter(([x, z]) => Math.abs(x - o.t.x) < 500 && Math.abs(z - o.t.z) < 500); if (!L.length) return;
    for (const [x, z, h, b, c, laub] of L) {
      const i = Math.min(3, Math.floor((z - o.t.z + 500) / 250)) * 4 + Math.min(3, Math.floor((x - o.t.x + 500) / 250)), m = [-375 + (i % 4) * 250, -375 + Math.floor(i / 4) * 250]; let q = o.zellen.find((k) => k.m.x === m[0] && k.m.z === m[1]); const y = this.welt.hoehe(x, z) - o.yref;
      if (!q) o.zellen.push(q = { m: new THREE.Vector3(m[0], y, m[1]), sph: new THREE.Sphere(new THREE.Vector3(m[0], y + 10, m[1]), 200), teile: [], stufe: -1, g: null });
      let t = q.teile.find((k) => k.nadel === !laub); if (!t) q.teile.push(t = { nadel: !laub, P: new Int16Array(0), D: new Uint8Array(0), C: new Uint8Array(0), n: 0 });
      const dazu = (a, w) => { const r = new a.constructor(a.length + 4); r.set(a); r.set(w, a.length); return r; }, f = rgb(c || '#4a6a44'); t.P = dazu(t.P, [(x - o.t.x) / M, y / M, (z - o.t.z) / M, Math.round(x * 7) % 5]); t.D = dazu(t.D, [h * 8, b * 30, laub ? 0 : 1, laub === 2 ? 1 : 0]); t.C = dazu(t.C, [...f, 255]); t.n++;
      if (q.g) { o.gruppe.remove(q.g); q.g = null; } q.stufe = -1;
    }
  }
}
const aufLinie = (L, x, z, q) => { for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], l = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < q) return true; } return false; };
const innen = (x, z) => Math.abs(x) <= 500 && Math.abs(z) <= 500;
/** Höhe aus dem Raster der eigenen Kachel, damit die Nachbarn nicht geladen sein müssen. */
const eigen = (o) => (x, z) => hoeheIn(o, x, z);
/** Bäume entfernen, für die 'weg' gilt. */
function raeume(o, weg) {
  for (const c of o.zellen || []) { let neu = false; for (const q of c.teile) { const b = []; for (let i = 0; i < q.n; i++) if (!weg(q.P[i * 4] * M + o.t.x, q.P[i * 4 + 2] * M + o.t.z)) b.push(i); if (b.length === q.n) continue; for (const k of ['P', 'D', 'C']) { const r = new q[k].constructor(b.length * 4); b.forEach((i, j) => r.set(q[k].subarray(i * 4, i * 4 + 4), j * 4)); q[k] = r; } q.n = b.length; neu = true; } if (neu && c.g) { o.gruppe.remove(c.g); c.g = null; c.stufe = -1; } }
}
