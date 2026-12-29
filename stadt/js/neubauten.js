// Neubauten, die das amtliche 3D-Modell noch nicht kennt (data/stadt/neubauten.json, tools/stadt_neubauten.py):
// Umriss aus OpenStreetMap, Dachform und Dachfarbe aus dem Luftbild, Wände und Fenster ortsüblich angenommen.
import { neubau, imVieleck, grundrisse } from './neubau.js';

const M = 0.02, STOFF = { p: 'putz', k: 'klinker', g: 'glatt' };
const rund = (x) => Math.round(x * 100) / 100;

/** Ein Haus aus der Kurzform in Bauteile übersetzen; t = [x0, z0, x1, z1, Tiefe, Dachform, Dachfarbe, Türseite]. */
export function teileVon(e) {
  const wand = { material: STOFF[e.m], farbe: e.w }, T = [], zahl = Math.round(Math.abs(e.t[0][0] * 7 + e.t[0][1] * 3)), hell = zahl % 3 > 0, rand = hell ? '#e9e7e1' : '#4b4744', rahmen = zahl % 4 ? '#f1f0ec' : '#3d4246';
  e.t.forEach(([x0, z0, x1, z1, tief, form, farbe, tuer], i) => {
    const zug = [[x0, z0], [x1, z1]], breit = Math.hypot(x1 - x0, z1 - z0), kurz = Math.min(breit, tief), A = breit * tief, seite = 'vhlr', lang = (s) => (s === 'v' || s === 'h' ? breit : tief);
    if (kurz < 1.8) return;
    if (e.g) { // Halle: flach geneigtes Dach, Lichtband unter der Traufe, Tore zur Straße
      const f = [], l = []; for (const s of seite) f.push({ seite: s, y: rund(e.h - 1.5), b: 2.6, h: 0.9, abstand: 5.2, rand: 1, farbe: '#8d9498' });
      if (!i) { const n = Math.max(1, Math.min(4, Math.floor(lang(tuer) / 9))); l.push({ seite: tuer, y: 0.05, b: 3.6, h: Math.min(3.8, e.h - 1.9), anzahl: n, rand: 1.2, farbe: '#b9bec1' }); }
      T.push({ zug, tiefe: tief, traufe: e.h, first: rund(e.h + (form ? Math.min(3, tief * 0.09) : 0.25)), ueberstand: 0.15, wand, dach: { farbe, material: 'glatt', rand: '#5c6166' }, fenster: f, laden: l }); return;
    }
    if (i && (!form || kurz < 3.4)) { // Garage, Carport oder Eingangsvorbau
      const V = [zug[0], zug[1], ...[1, 0].map((k) => { const p = zug[k], nx = (z1 - z0) / breit, nz = -(x1 - x0) / breit; return [p[0] + nx * tief, p[1] + nz * tief]; })];
      T.push({ block: V, hoehe: 2.65, wand, dach: { farbe: '#77797a', rand: '#5b5e61' }, laden: kurz > 2.7 && A > 14 ? [{ seite: 'vrhl'.indexOf(tuer), y: 0.05, b: 2.5, h: 2.1, anzahl: lang(tuer) > 5.8 ? 2 : 1, rand: 0.2, farbe: hell ? '#e4e3de' : '#6a6f73' }] : [] }); return;
    }
    if (!form) { // Flachdach
      const f = [0.95, ...(e.h > 4 ? [3.85] : [])].flatMap((y) => [0, 1, 2, 3].map((s) => ({ seite: s, y, b: 1.4, h: 1.4, abstand: 3.3, rand: 0.8, farbe: rahmen })));
      const V = [zug[0], zug[1], ...[1, 0].map((k) => { const p = zug[k], nx = (z1 - z0) / breit, nz = -(x1 - x0) / breit; return [p[0] + nx * tief, p[1] + nz * tief]; })];
      T.push({ block: V, hoehe: e.h > 4 ? 6.2 : A < 60 ? 2.65 : 3.4, wand, dach: { farbe, rand }, fenster: A < 45 ? [] : f, laden: [{ seite: 'vrhl'.indexOf(tuer), y: 0.05, b: A < 45 ? 2.4 : 1.1, h: 2.15, anzahl: 1, rand: 0.2, farbe: '#6a6f73' }] }); return;
    }
    const walm = form === 3, zwei = e.h > 4.6, neigung = walm ? (zwei ? 0.42 : 0.5) : zwei ? 0.5 : 0.85, traufe = i && !zwei ? e.h - 0.05 : e.h;
    let first = traufe + Math.min(tief / 2 * neigung, zwei ? 3.4 : 5); if (i) first = Math.min(first, T[0].first ? T[0].first - 0.12 : first);
    const f = [], l = [], reihen = zwei ? [0.95, 3.75] : [0.95], wieder = 3.1;
    for (const s of seite) for (const y of reihen) f.push({ seite: s, y, b: s === 'h' && y < 1 ? 1.8 : 1.25, h: 1.35, anzahl: Math.max(1, Math.floor((lang(s) - 1) / wieder)), rand: 0.6, farbe: rahmen });
    if (!walm && first - traufe > 3.2) for (const s of 'lr') f.push({ seite: s, y: rund(traufe + 0.75), b: 1.1, h: 1.3, anzahl: tief > 8 ? 2 : 1, rand: tief * 0.24, farbe: rahmen });
    if (!i) { // Haustür zwischen den Fenstern der Straßenseite
      const n = Math.max(1, Math.floor((lang(tuer) - 1) / wieder)), k = f.findIndex((x) => x.seite === tuer && x.y < 1), br = lang(tuer) - 1.2, U = Array.from({ length: n }, (_, q) => rund(0.6 + br * (q + 0.5) / n)), m = Math.floor(n / 2);
      f[k] = { ...f[k], b: 1.25, u: U.filter((_, q) => q !== m) }; l.push({ seite: tuer, y: 0.05, b: 1.1, h: 2.2, u: [U[m]], farbe: ['#4b4f53', '#e9e7e1', '#5b4a40'][zahl % 3] });
    }
    T.push({ zug, tiefe: tief, traufe, first: rund(first), ...(walm ? { walm: Array(2).fill(rund(Math.min(tief / 2, breit / 2 - 0.05))) } : {}), ueberstand: i ? 0.35 : 0.5, wand, dach: { farbe, rand }, fenster: f, laden: l });
  });
  return T;
}

/** Alle Neubauten einer Kachel als ein Netz. */
export function neubauten(o, liste, welt, stoffe) {
  const teile = [], flaechen = [];
  for (const e of liste) {
    const T = teileVon(e), V = grundrisse(T); flaechen.push(...V);
    const H = V[0].map(([x, z]) => welt.hoehe(x, z)), grund = (H.reduce((s, h) => s + h, 0) / H.length + Math.max(...H)) / 2 - o.gruppe.position.y + 0.05;
    for (const t of T) teile.push({ ...t, grund });
  }
  if (!teile.length) return;
  const neu = (gruppe, form, l, mat, wirft) => {
    if (!l.length) return;
    const Q = new Int16Array(l.length * 4), D = new Uint8Array(l.length * 4), K = new Uint8Array(l.length * 4).fill(255);
    l.forEach((x, i) => { Q.set([x.x / M, x.y / M, x.z / M, x.w0 / Math.PI * 32767], i * 4); D.set([Math.min(255, x.b * 40), Math.min(255, x.h * 40)], i * 4); K.set(x.c, i * 4); });
    const m = o.instanzen(form, Q, D, K, mat, { wirft }); m.userData.noAO = true; gruppe.add(m);
  };
  const an = (f, u, y, breite, h, c) => ({ x: f.x0 + f.dx * u, y: f.grund + y, z: f.z0 + f.dz * u, w0: Math.atan2(f.nx, f.nz), b: breite, h, c });
  neubau({ neubau: teile }, 0, { X: o.t.x, Z: o.t.z, dazu: (m) => { m.castShadow = m.receiveShadow = true; o.gruppe.add(m); }, neu, an, o, stoffe, welt });
  return flaechen;
}
