// Gebäude anklicken, hervorheben und einzeln gestalten (data/landmarks.json, Bearbeitungsmodus).
// Bietet dieselbe Schnittstelle wie js/buildings.js, damit js/editor.js unverändert läuft.
import * as THREE from 'three';
import { grad } from './geo.js';
import { oeffnungen, turm, giebelpferde } from './wahrzeichen.js';
import { ueberdachungen } from './ueberdachung.js';
import { parken } from './parken.js';
import { neubauten, teileVon } from './neubauten.js';
import { neubau, anbauten, wandstuecke, plaetze, grundrisse, imVieleck } from './neubau.js';

const M = 0.02, STOFF = { klinker: 0, putz: 1, holz: 4, feldstein: 5, fachwerk: 6 };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function initGebaeude({ welt, stoffe, kamera, leinwand, url, scene, neuZeichnen }) {
  let marken = new Map(), platzListe = []; const platzStoff = stoffe.weg.clone(); platzStoff.onBeforeCompile = stoffe.weg.onBeforeCompile; platzStoff.polygonOffsetFactor = -1; platzStoff.polygonOffsetUnits = -2;
  const akten = new Map(), alt = new Map(), strahl = new THREE.Raycaster();
  const kachelVon = (k) => { const o = welt.kacheln.get(k); return o?.gruppe && o.haus ? o : null; };

  let daecher = {}, neue = {}; const umbau = new Map(), eintrag = (id) => marken.get(id) || umbau.get(id);   // umbau: falsche Flachdächer, siehe neubauten.js
  const dachListe = fetch(url('dach.json')).then((r) => r.json()).then((d) => { daecher = d; }).catch((e) => console.warn('dach.json nicht geladen', e));
  let parkListe = [];
  const parkDaten = fetch(url('parken.json')).then((r) => r.json()).then((d) => { parkListe = d.plaetze; }).catch((e) => console.warn('parken.json nicht geladen', e));
  const neueListe = fetch(url('neubauten.json')).then((r) => r.json()).then((d) => { neue = d; for (const e of Object.values(d).flat()) if (e.id) umbau.set(e.id, { neubau: teileVon(e).map(({ wand, ...t }) => t), wand: { material: { p: 'putz', k: 'klinker' }[e.m] || 'glatt', farbe: e.w }, laden: { markise: false } }); }).catch((e) => console.warn('neubauten.json nicht geladen', e));
  const ready = fetch(url('../landmarks.json')).then((r) => r.json()).then((d) => { marken = new Map(d.gebaeude.map((g) => [g.id, g])); platzListe = d.plaetze || []; })
    .catch((e) => console.warn('landmarks.json nicht geladen', e)).then(() => Promise.all([dachListe, neueListe, parkDaten]));

  /** Sachdaten (Adresse, Funktion, Dachform, Höhe) einer Kachel. */
  function akte(k) {
    if (!akten.has(k)) akten.set(k, fetch(url(`../lod2/${k}.json`)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((l) => new Map(l.map((x) => [x.id, x]))).catch(() => { akten.delete(k); return new Map(); }));
    return akten.get(k);
  }

  // ---------------------------------------------------------------- Auswahl
  function triff(x, y) {
    const r = leinwand.getBoundingClientRect();
    strahl.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), kamera);
    return strahl.intersectObjects([...welt.kacheln.values()].filter((o) => o.haus && o.gruppe.visible && welt.sicht.haus).flatMap((o) => [o.haus, ...(o.zusatz ? o.zusatz.children : [])]), false)[0];
  }
  async function finde(x, y) {
    const t = triff(x, y); if (!t) return null;
    const o = [...welt.kacheln.values()].find((q) => q.gruppe && (q.haus === t.object || q.zusatz === t.object.parent));
    const bi = t.object === o.haus ? o.haus.geometry.attributes.position.array[t.face.a * 4 + 3] : t.object.userData.bi;
    return fund(o, bi);
  }
  async function fund(o, bi) {
    const id = o.ids[bi], rec = (await akte(o.t.k)).get(id) || { id, f: 'Gebäude', h: null };
    const b = bereich(o, bi), P = o.haus.geometry.attributes.position.array; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = b.v0; i < b.v1; i++) { x0 = Math.min(x0, P[i * 4]); x1 = Math.max(x1, P[i * 4]); z0 = Math.min(z0, P[i * 4 + 2]); z1 = Math.max(z1, P[i * 4 + 2]); }
    const x = o.t.x + (x0 + x1) / 2 * M, z = o.t.z + (z0 + z1) / 2 * M;
    return { record: rec, o, bi, x, z, lngLat: grad(x, z) };
  }
  /** Gebäude an einer Stelle in der Szene (für Suchtreffer): kleinstes, dessen Umriss den Punkt enthält, sonst das nächste bis 25 m. */
  function bei(x, z) {
    for (const o of welt.kacheln.values()) {
      if (!o.haus || Math.abs(x - o.t.x) > 500 || Math.abs(z - o.t.z) > 500) continue;
      const P = o.haus.geometry.attributes.position.array, k = new Map(), u = (x - o.t.x) / M, w = (z - o.t.z) / M;
      for (let i = 0; i < P.length; i += 4) { let b = k.get(P[i + 3]); if (!b) k.set(P[i + 3], b = [1e9, -1e9, 1e9, -1e9]); b[0] = Math.min(b[0], P[i]); b[1] = Math.max(b[1], P[i]); b[2] = Math.min(b[2], P[i + 2]); b[3] = Math.max(b[3], P[i + 2]); }
      let best = null, g = 1e18;
      for (const [bi, b] of k) { const d = Math.hypot(Math.max(0, b[0] - u, u - b[1]), Math.max(0, b[2] - w, w - b[3])); const s = d * 1e6 + (b[1] - b[0]) * (b[3] - b[2]) * 1e-3; if (d * M < 25 && s < g) { g = s; best = bi; } }
      return best === null ? null : fund(o, best);
    }
    return null;
  }
  let glanz = null;
  const glanzStoff = () => new THREE.MeshBasicMaterial({ color: 0xb23fae, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  function select(f) {
    if (glanz) { glanz.parent?.remove(glanz); if (!glanz.userData.fremd) glanz.geometry.index = null; glanz = null; }
    const eigen = f?.o?.gruppe && eintrag(f.o.ids[f.bi])?.neubau && f.o.zusatz?.children.find((m) => m.userData.bi === f.bi && m.material === stoffe.haus);
    if (eigen) {
      glanz = new THREE.Mesh(eigen.geometry, glanzStoff()); glanz.renderOrder = 4; glanz.userData.noAO = glanz.userData.fremd = true; f.o.gruppe.add(glanz);
    } else if (f?.o?.gruppe) {
      const b = bereich(f.o, f.bi), g = new THREE.BufferGeometry(), q = f.o.haus.geometry;
      g.setAttribute('position', q.attributes.position); g.setIndex(new THREE.BufferAttribute(q.index.array.slice(b.i0, b.i1), 1)); g.boundingSphere = q.boundingSphere;
      glanz = new THREE.Mesh(g, glanzStoff());
      glanz.scale.setScalar(M); glanz.renderOrder = 4; glanz.userData.noAO = true; f.o.gruppe.add(glanz);
    }
    neuZeichnen();
  }

  // ---------------------------------------------------------------- Aufbau eines Gebäudes aus den Kacheldaten lesen
  function bereich(o, bi) {
    o.bereiche ||= new Map(); if (o.bereiche.has(bi)) return o.bereiche.get(bi);
    const g = o.haus.geometry, P = g.attributes.position.array, I = g.index.array; let v0 = 0, i0 = 0;
    while (v0 < P.length / 4 && P[v0 * 4 + 3] !== bi) v0++;
    let v1 = v0; while (v1 < P.length / 4 && P[v1 * 4 + 3] === bi) v1++;
    while (i0 < I.length && (I[i0] < v0 || I[i0] >= v1)) i0++;
    let i1 = i0; while (i1 < I.length && I[i1] >= v0 && I[i1] < v1) i1++;
    const r = { v0, v1, i0, i1 }; o.bereiche.set(bi, r); return r;
  }
  /** Zusammenhängende Flächen: Wände, Dachflächen, Traufbretter, Schornstein. */
  function flaechen(o, b) {
    const a = o.haus.geometry.attributes, P = a.position.array, N = a.normal.array, U = a.uv0.array, C = a.color.array, I = o.haus.geometry.index.array, L = [];
    for (let v = b.v0; v < b.v1; v++) {
      const l = L[L.length - 1], n = [N[v * 4], N[v * 4 + 1], N[v * 4 + 2]], m = C[v * 4 + 3];
      // Fußpunkt der Wand (u = 0): gleiche Richtung, aber versetzte Ebene ist eine andere Wand
      const s = Math.hypot(n[0], n[2]) || 1, u = U[v * 2] / 100, bx = P[v * 4] * M - n[2] / s * u, bz = P[v * 4 + 2] * M + n[0] / s * u;
      const versetzt = l && m !== 2 && m !== 3 && Math.abs(n[1]) < 38 && Math.hypot(bx - l.bx, bz - l.bz) > 0.4 + 0.012 * Math.abs(u - l.bu);
      if (l && l.m === m && !versetzt && n.every((q, i) => q === l.n[i])) l.v1 = v + 1; else L.push({ v0: v, v1: v + 1, n, m, bx, bz, bu: u, dreiecke: [] });
    }
    // Kein Dreieck darf über zwei Flächen reichen
    for (let i = b.i0; i < b.i1; i += 3) { const t0 = Math.min(I[i], I[i + 1], I[i + 2]), t1 = Math.max(I[i], I[i + 1], I[i + 2]), k = L.findIndex((l) => t0 < l.v1); while (k >= 0 && t1 >= L[k].v1 && k < L.length - 1) { L[k].v1 = L[k + 1].v1; L.splice(k + 1, 1); } }
    for (let i = b.i0, k = 0; i < b.i1; i += 3) { while (k < L.length - 1 && I[i] >= L[k].v1) k++; while (k && I[i] < L[k].v0) k--; L[k].dreiecke.push([I[i], I[i + 1], I[i + 2]]); }
    for (const f of L) {
      const s = Math.hypot(f.n[0], f.n[2]) || 1; f.nx = f.n[0] / s; f.nz = f.n[2] / s; f.steil = Math.abs(f.n[1]) < 38; f.dx = f.nz; f.dz = -f.nx;
      if (f.steil) { // Die gespeicherte Richtung ist auf ganze Stufen gerundet: an langen Wänden zählen die Ecken
        let a = f.v0, z = f.v0; for (let v = f.v0; v < f.v1; v++) { if (U[v * 2] < U[a * 2]) a = v; if (U[v * 2] > U[z * 2]) z = v; }
        const l = (U[z * 2] - U[a * 2]) / 100, dx = (P[z * 4] - P[a * 4]) * M / l, dz = (P[z * 4 + 2] - P[a * 4 + 2]) * M / l, h = Math.hypot(dx, dz);
        if (l > 2 && Math.abs(h - 1) < 0.02 && (dx * f.dx + dz * f.dz) / h > 0.995) { f.dx = dx / h; f.dz = dz / h; f.nx = -f.dz; f.nz = f.dx; }
      }
      let t = f.v0; f.u0 = 1e9; f.u1 = -1e9; f.unten = 1e9; f.oben = -1e9;
      for (let v = f.v0; v < f.v1; v++) { const u = U[v * 2] / 100, h = U[v * 2 + 1] / 100; f.u0 = Math.min(f.u0, u); f.u1 = Math.max(f.u1, u); f.unten = Math.min(f.unten, h); if (h > f.oben) { f.oben = h; t = v; } }
      const u = U[t * 2] / 100; f.x0 = P[t * 4] * M - f.dx * u; f.z0 = P[t * 4 + 2] * M - f.dz * u; f.grund = P[t * 4 + 1] * M - f.oben;
      f.wand = f.steil && f.m !== 2 && f.m !== 3 && !(f.u1 - f.u0 < 0.8 && f.unten > 0.9); f.dach = !f.steil && (f.m === 2 || f.m === 3); f.traufe = f.steil && f.m === 3;
      f.drin = (x, y) => f.dreiecke.some((d) => { const q = d.map((v) => [U[v * 2] / 100, U[v * 2 + 1] / 100]), z = (i, j) => (q[j][0] - q[i][0]) * (y - q[i][1]) - (q[j][1] - q[i][1]) * (x - q[i][0]), a1 = z(0, 1), b1 = z(1, 2), c1 = z(2, 0); return (a1 >= -1e-6 && b1 >= -1e-6 && c1 >= -1e-6) || (a1 <= 1e-6 && b1 <= 1e-6 && c1 <= 1e-6); });
    }
    return L;
  }
  const gehoert = (F, x, z) => F.find((f) => f.wand && Math.abs((x - f.x0) * f.nx + (z - f.z0) * f.nz) < 0.2 && (x - f.x0) * f.dx + (z - f.z0) * f.dz > f.u0 - 0.2 && (x - f.x0) * f.dx + (z - f.z0) * f.dz < f.u1 + 0.2);

  // ---------------------------------------------------------------- Aussehen anwenden
  function zuruecksetzen(o, bi) {
    const s = alt.get(o)?.get(bi); if (!s) return;
    for (const [arr, von, kopie] of s.kopien.reverse()) arr.set(kopie, von);
    for (const m of s.netze) { m.parent?.remove(m); m.geometry.dispose(); if (m.userData.eigenesMaterial) { stoffe.schilder.delete(m.material); m.material.map?.dispose(); m.material.dispose(); } }
    alt.get(o).delete(bi);
  }
  function wendeAn(o, bi, e) {
    zuruecksetzen(o, bi);
    const g = o.haus.geometry, a = g.attributes, b = bereich(o, bi);
    const fertig = () => { a.position.needsUpdate = a.color.needsUpdate = true; for (const t of Object.values(o.teile)) for (const n of t.netze) { n.geometry.attributes.iD.needsUpdate = true; n.geometry.attributes.iC.needsUpdate = true; } welt.neu = true; };
    if (!e) { fertig(); return; }
    const s = { kopien: [], netze: [] }; if (!alt.has(o)) alt.set(o, new Map()); alt.get(o).set(bi, s);
    const merke = (arr, von, bis) => s.kopien.push([arr, von, arr.slice(von, bis)]);
    const P = a.position.array, C = a.color.array, F = flaechen(o, b), walm = e.dach?.form === 'walm', bis = walm ? e.wand?.bis ?? 3.5 : Infinity;
    merke(P, b.v0 * 4, b.v1 * 4); merke(C, b.v0 * 4, b.v1 * 4);
    const male = (f, farbe, m) => { const c = farbe && rgb(farbe); for (let v = f.v0; v < f.v1; v++) { if (c) C.set(c, v * 4); if (m !== undefined) C[v * 4 + 3] = m; } };
    for (const f of F) {
      if (f.wand) { let w = e.wand; for (const t of e.teile || []) if (f.oben > (t.ab ?? t.abHoehe - 8)) w = t.wand; male(f, w?.farbe, STOFF[w?.material]); }
      if (f.dach && f.m === 2) male(f, e.dach?.farbe, { reet: 7, holz: 8, glatt: 3 }[e.dach?.material]); else if (f.dach && (e.dach?.flach || e.dach?.farbe)) male(f, e.dach.flach || e.dach.farbe);
      if (f.steil && f.m === 2 && e.dach?.helm) male(f, e.dach.helm);
      if (f.traufe && (e.dach?.traufe || e.dach?.farbe)) male(f, e.dach.traufe || e.dach.farbe);
      if (walm) for (let v = f.v0; v < f.v1; v++) { if (f.wand) P[v * 4 + 1] = Math.min(P[v * 4 + 1], (f.grund + bis) / M); else P.copyWithin(v * 4, f.v0 * 4, f.v0 * 4 + 3); }
    }
    const spitzen = []; for (const f of F) if (f.m === 2 && !f.steil) for (let v = f.v0; v < f.v1; v++) spitzen.push([P[v * 4] * M, P[v * 4 + 1] * M, P[v * 4 + 2] * M]);
    const U0 = (v, k) => a.uv0.array[v * 2 + k] / 100, waende = F.filter((f) => f.wand && f.u1 - f.u0 > 0.8), y0 = Math.min(...waende.map((f) => f.grund));
    if (!waende.length) { fertig(); return; }

    // Wand über Blickrichtung und einen Punkt in ihrer Mitte finden
    const wandBei = (w) => { const nah = (f) => Math.hypot(f.x0 + f.dx * (f.u0 + f.u1) / 2 + o.t.x - w.bei[0], f.z0 + f.dz * (f.u0 + f.u1) / 2 + o.t.z - w.bei[1]), dreh = (f) => Math.abs(((Math.atan2(f.nx, -f.nz) * 180 / Math.PI - w.richtung + 540) % 360 + 360) % 360 - 180), f = waende.filter((x) => dreh(x) < 15).sort((x, y) => nah(x) - nah(y))[0]; return f && nah(f) < 3 ? f : null; };
    // eingebaute Fenster, Türen, Läden dieses Gebäudes einsammeln
    const mein = {}, suche = e.neubau || e.weg ? F.filter((f) => f.steil).map((f) => ({ ...f, wand: true })) : waende;
    for (const [n, t] of Object.entries(o.teile)) if (n !== 'markise') { mein[n] = []; for (let i = 0; i < t.P.length / 4; i++) { const f = gehoert(suche, t.P[i * 4] * M, t.P[i * 4 + 2] * M); if (f && t.P[i * 4 + 1] * M > f.grund - 1 && t.P[i * 4 + 1] * M < f.grund + f.oben) mein[n].push(i); } }
    // Fenster knapp neben der alten Wand oder an zusammengefassten Wandstücken: über die echten Dreiecke zuordnen, Blickrichtung muss passen
    if (e.neubau || e.weg) {
      const D3 = suche.flatMap((f) => f.dreiecke.map((d) => { const q = d.map((v) => [P[v * 4] * M, P[v * 4 + 2] * M]), l = q.map(([x, z]) => x * f.dx + z * f.dz); return { nx: f.nx, nz: f.nz, dx: f.dx, dz: f.dz, c: q[0][0] * f.nx + q[0][1] * f.nz, a: Math.min(...l) - 0.2, b: Math.max(...l) + 0.2 }; }));
      for (const [n, L] of Object.entries(mein)) { const A = o.teile[n].P, da = new Set(L); for (let i = 0; i < A.length / 4; i++) if (!da.has(i)) { const x = A[i * 4] * M, z = A[i * 4 + 2] * M, w = A[i * 4 + 3] / 32767 * Math.PI, wx = Math.sin(w), wz = Math.cos(w); if (D3.some((t) => { const u = x * t.dx + z * t.dz; return u > t.a && u < t.b && Math.abs(x * t.nx + z * t.nz - t.c) < 0.6 && wx * t.nx + wz * t.nz > 0.95; })) L.push(i); } }
    }
    if (e.neubau) for (const V of grundrisse(e.neubau)) for (const [n, t] of Object.entries(o.teile)) if (n !== 'markise') for (let i = 0; i < t.P.length / 4; i++) if (!mein[n].includes(i) && imVieleck(V, t.P[i * 4] * M + o.t.x, t.P[i * 4 + 2] * M + o.t.z, 0.6)) mein[n].push(i);
    const weg = (n, i) => { const t = o.teile[n]; merke(t.D, i * 4, i * 4 + 4); t.D[i * 4] = t.D[i * 4 + 1] = 0; };
    const markiseWeg = () => { const t = o.teile.markise; t?.index.forEach((q, j) => { if (mein.laden?.includes(q)) { merke(t.D, j * 4, j * 4 + 4); t.D[j * 4] = t.D[j * 4 + 1] = 0; } }); };
    const neu = (gruppe, form, l, mat, wirft) => {
      if (!l.length) return;
      const Q = new Int16Array(l.length * 4), D = new Uint8Array(l.length * 4), K = new Uint8Array(l.length * 4).fill(255);
      l.forEach((x, i) => { Q.set([x.x / M, x.y / M, x.z / M, x.w0 / Math.PI * 32767], i * 4); D.set([Math.min(255, x.b * 40), Math.min(255, x.h * 40)], i * 4); K.set(x.c, i * 4); });
      const m = o.instanzen(form, Q, D, K, mat, { wirft }); m.userData.noAO = true; gruppe.add(m); s.netze.push(m);
    };
    const an = (f, u, y, breite, h, c) => ({ x: f.x0 + f.dx * u, y: f.grund + y, z: f.z0 + f.dz * u, w0: Math.atan2(f.nx, f.nz), b: breite, h, c });
    const passt = (f, u, y, w, h) => y + h <= Math.min(f.oben, bis) + 0.01 && [-1, 0, 1].every((i) => [0, 0.5, 1].every((j) => f.drin(u + i * w / 2, y + j * h)));

    if (!o.zusatz) { o.zusatz = new THREE.Group(); o.gruppe.add(o.zusatz); }
    const dazu = (m) => { m.userData.bi = bi; m.castShadow = m.receiveShadow = true; o.zusatz.add(m); s.netze.push(m); };
    let flaechenFuerSchilder = waende, extra = [];
    // Neu gebaut oder entfallen: amtliche Form samt Fenstern unter den Boden schieben (Umriss bleibt für Suche und Auswahl)
    if (e.neubau || e.weg) {
      markiseWeg(); for (const [n, L] of Object.entries(mein)) L.forEach((i) => weg(n, i));
      for (let v = b.v0; v < b.v1; v++) P[v * 4 + 1] -= 3000;
      if (e.weg) { fertig(); return; }
      flaechenFuerSchilder = neubau(e, y0, { X: o.t.x, Z: o.t.z, dazu, neu, an, o, stoffe, welt }); schilder([]); if (e.anbau) anbauten(e.anbau, flaechenFuerSchilder, y0, { dazu, stoffe, X: o.t.x, Z: o.t.z }); fertig(); return;
    }

    // Gebäudeteile innerhalb eines Vielecks: eigene Dach- und Wandfarbe, auf Wunsch ohne Fenster
    for (const b of e.bereiche || []) {
      for (const f of F) { let x = 0, z = 0; for (let v = f.v0; v < f.v1; v++) { x += P[v * 4]; z += P[v * 4 + 2]; } const n = f.v1 - f.v0; if (!imVieleck(b.flaeche, x / n * M + o.t.x, z / n * M + o.t.z, 0.3)) continue; if (f.wand && b.wand) male(f, b.wand.farbe, STOFF[b.wand.material]); if ((f.dach || f.traufe) && b.dach) male(f, b.dach.farbe, f.dach ? { pfannen: 2, glatt: 3 }[b.dach.material] : undefined); }
      if (b.ohneFenster) for (const [n, t] of Object.entries(o.teile)) if (n !== 'markise') for (let i = 0; i < t.P.length / 4; i++) { if (imVieleck(b.flaeche, t.P[i * 4] * M + o.t.x, t.P[i * 4 + 2] * M + o.t.z, 0.6)) weg(n, i); }
    }

    // Läden
    const l = e.laden || {}, fe = typeof e.fenster === 'object' ? e.fenster : { art: e.oeffnungen && e.fenster === 'kirche' ? 'keine' : e.fenster }, rahmen = fe.rahmen ? rgb(fe.rahmen) : [237, 237, 232];
    let fronten = (mein.laden || []).map((i) => { const t = o.teile.laden; return { x: t.P[i * 4] * M, y: t.P[i * 4 + 1] * M, z: t.P[i * 4 + 2] * M, w0: t.P[i * 4 + 3] / 32767 * Math.PI, b: t.D[i * 4] / 40, h: t.D[i * 4 + 1] / 40, c: rahmen, D: t.D[i * 4 + 2] }; });
    if (l.modus === 'aus' || l.modus === 'rundum') { markiseWeg(); (mein.laden || []).forEach((i) => weg('laden', i)); fronten = []; }
    if (l.modus === 'rundum') {
      const hoch = Math.min(2.75, bis - 0.3);
      for (const f of waende) { const br = f.u1 - f.u0; if (f.unten > 0.5 || br < 1.6) continue; const m = Math.max(1, Math.floor((br - 0.4) / 2.6)), w = (br - 0.4) / m - 0.16; for (let i = 0; i < m; i++) { const u = f.u0 + 0.2 + (br - 0.4) * (i + 0.5) / m; if (passt(f, u, 0.3, w * 0.9, hoch - 0.4)) fronten.push(an(f, u, 0.12, Math.min(w, 6.3), hoch, rahmen)); } }
      neu(o.nah, welt.front, fronten, stoffe.rahmen, true); neu(o.glas, welt.scheibe, fronten, stoffe.glas);
    }
    if (l.markise === false) markiseWeg();
    if (l.rahmen) for (const i of mein.laden || []) { const t = o.teile.laden; merke(t.C, i * 4, i * 4 + 4); t.C.set(rgb(l.rahmen), i * 4); }
    if (l.markise && fronten.length && l.modus !== 'aus') { if (l.modus !== 'rundum') markiseWeg(); neu(o.nah, l.streifen === false ? welt.markise : gestreift(welt), fronten.map((x) => ({ ...x, c: rgb(l.markise) })), stoffe.stein, true); }

    // Einzelne Hausseiten: eigene Farbe, Verkleidung ab einer Höhe, Fenster und Türen an festen Stellen
    const einzeln = new Set(), stueck = [];
    for (const w of e.waende || []) {
      const f = wandBei(w); if (!f) continue;
      if (w.wand) male(f, w.wand.farbe, STOFF[w.wand.material]);
      for (const t of w.flaechen || []) stueck.push([f, t]);
      if (!w.fenster && !w.laden && !w.tueren) continue;
      // Giebel und Wand darunter sind im Katastermodell oft zwei Flächen übereinander: beide gelten als gestaltet
      const mitte = (x) => (x.u0 + x.u1) / 2; for (const x of waende) if (x === f || x.nx * f.nx + x.nz * f.nz > 0.99 && Math.hypot(x.x0 + x.dx * mitte(x) - f.x0 - f.dx * mitte(f), x.z0 + x.dz * mitte(x) - f.z0 - f.dz * mitte(f)) < 0.4) einzeln.add(x);
      for (const n of ['fen', 'tuer', 'laden']) for (const i of mein[n] || []) { const t = o.teile[n]; if (gehoert([f], t.P[i * 4] * M, t.P[i * 4 + 2] * M)) weg(n, i); }
      if ((mein.laden || []).length) markiseWeg();
      for (const [L, form, wirft] of [[w.fenster, welt.fenster], [w.tueren, welt.tuer], [w.laden, welt.front, true]]) { const liste = (L || []).flatMap((x) => x.u.map((u) => an(f, f.u0 + u, x.y ?? 0.1, x.b, x.h, x.farbe ? rgb(x.farbe) : rahmen))); neu(o.nah, form, liste, stoffe.rahmen, wirft); if (form !== welt.tuer) neu(o.glas, welt.scheibe, liste, stoffe.glas); }
    }
    const ohne = (f) => (e.bereiche || []).find((b) => b.ohneFenster && imVieleck(b.flaeche, f.x0 + f.dx * (f.u0 + f.u1) / 2 + o.t.x, f.z0 + f.dz * (f.u0 + f.u1) / 2 + o.t.z, 0.3));
    if (stueck.length) wandstuecke(stueck, (f, v) => [U0(v, 0), U0(v, 1)], { dazu, stoffe });

    // Fenster
    const eigen = fe.art !== 'keine' && fe.abstand || fe.breite || fe.art === 'lichtband' || fe.art === 'kirche' && !(mein.fen || []).length || l.modus === 'aus' && mein.laden?.length || walm;
    if (fe.art === 'keine' || eigen) { (mein.fen || []).forEach((i) => weg('fen', i)); if (l.modus === 'rundum' || fe.art === 'keine') (mein.tuer || []).forEach((i) => weg('tuer', i)); } else if (fe.rahmen) for (const i of mein.fen || []) { const t = o.teile.fen; merke(t.C, i * 4, i * 4 + 4); t.C.set(rahmen, i * 4); }
    if (eigen && fe.art !== 'keine') {
      const art = { kirche: [4.2, 1.2, 3.4, 2.2, 99], lichtband: [3.4, 3, 0.9, 2.4, 99] }[fe.art] || [{ eng: 1.35, weit: 5.4 }[fe.abstand] || 2.7, 0, 1.3, 0.95, 2.8], liste = [], ab = fronten.length ? 3.5 : 0;
      const breite = art[1] || Math.min(art[0] * (fe.breite || 0.42), 6.2);
      for (const f of waende) { if (einzeln.has(f)) continue; const leer = ohne(f); if (leer) { const n = Math.floor((f.u1 - f.u0 - 1) / 3.2); if (leer.lichtband && f.oben > 5) for (let i = 0; i < n; i++) { const u = f.u0 + (f.u1 - f.u0) * (i + 0.5) / n; if (passt(f, u, f.oben - 1.7, 2.7, 1)) liste.push(an(f, u, f.oben - 1.7, 2.7, 0.95, rahmen)); } continue; } const br = f.u1 - f.u0, m = Math.floor((br - 0.5) / art[0]) || (br > breite + 0.8 ? 1 : 0); for (let y = ab + art[3]; y < f.oben; y += art[4]) for (let i = 0; i < m; i++) { const u = f.u0 + br * (i + 0.5) / m; if (y > f.unten && passt(f, u, y, breite + 0.3, art[2] + 0.2)) liste.push(an(f, u, y, breite, art[2], rahmen)); } }
      neu(o.nah, welt.fenster, liste, stoffe.rahmen); neu(o.glas, welt.scheibe, liste, stoffe.glas);
    }

    // Walmdach, Schilder, Schriftbogen
    if (walm) dazu(new THREE.Mesh(walmdach(waende, y0 + bis, e.dach), stoffe.haus));
    function richtung(r, nr = 0, teil) {
      const waende = teil === undefined ? flaechenFuerSchilder : [...extra, ...flaechenFuerSchilder].filter((f) => f.teil === teil); if (r != null) { const w = (f) => Math.abs(((Math.atan2(f.nx, -f.nz) * 180 / Math.PI - r + 540) % 360 + 360) % 360 - 180); return waende.slice().sort((p, q) => Math.round(w(p) / 10) - Math.round(w(q) / 10) || (q.u1 - q.u0) - (p.u1 - p.u0))[nr]; }
      const L = e.neubau ? [] : waende.filter((f) => fronten.some((x) => gehoert([f], x.x, x.z))); return (L.length ? L : waende).slice().sort((p, q) => (q.u1 - q.u0) - (p.u1 - p.u0))[0];
    }
    // Zusätzliche Bauteile am unveränderten Haus: Gauben, Zwerchgiebel, Pylone
    if (e.ergaenzt) extra = neubau({ ...e, neubau: e.ergaenzt }, y0, { X: o.t.x, Z: o.t.z, dazu, neu, an, o, stoffe, welt });
    schilder(l.schild ? [{ text: l.schild, farbe: l.schildFarbe, textFarbe: l.textFarbe, richtung: l.richtung }] : []);
    function schilder(vorweg) { for (const t of [...vorweg, ...(e.schilder || [])]) {
      const f = (t.bei && wandBei(t)) || richtung(t.richtung, t.nr, t.teil), w = t.breite || Math.min((f.u1 - f.u0) * 0.85, 0.6 + t.text.length * 0.3), h = t.hoehe2 || 0.42;
      const k = t.farbe === 'ohne' ? new THREE.PlaneGeometry(w, h) : new THREE.BoxGeometry(w, h, 0.06), u = (f.u0 + f.u1) / 2 + (t.versatz || 0), ab = (t.abstand ?? 0.1) + (walm ? (e.dach.ueberstand ?? 0.5) : 0) * (t.hoehe > bis ? 1 : 0);
      k.rotateY(Math.atan2(f.nx, f.nz)); k.translate(f.x0 + f.dx * u + f.nx * ab, y0 + (t.hoehe ?? (e.laden?.markise ? 3.3 : 3.05)), f.z0 + f.dz * u + f.nz * ab);
      dazu(schildNetz(k, t.text, t.farbe || '#2b2b2b', t.textFarbe || '#ffffff', w / h));
    } }
    if (e.anbau) anbauten(e.anbau, waende, y0, { dazu, stoffe, X: o.t.x, Z: o.t.z });
    if (e.oeffnungen) oeffnungen(e.oeffnungen, { waende, an, passt, neu, o, stoffe });
    if (e.turm) turm(e.turm, { grund: y0, x: e.turm.x - o.t.x, z: e.turm.z - o.t.z, dazu, neu, o, stoffe, schild: (g, bild) => schildNetz(g, '', '#000', '#fff', 1, bild) });
    if (e.giebelpferde && spitzen.length) { const h = Math.max(...spitzen.map((p) => p[1])), L = spitzen.filter((p) => p[1] > h - 0.15); let b = null; for (const p of L) for (const q of L) { const d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (!b || d > b[0]) b = [d, p, q]; } if (b[0] > 1) giebelpferde([b[1], b[2]], { dazu }); }
    if (e.bogen) { const f = richtung(e.bogen.richtung); for (const m of bogen(f, y0, e.bogen, walm ? e.dach.ueberstand ?? 0.5 : 0)) dazu(m); }
    fertig();
  }

  // ---------------------------------------------------------------- Formen
  function schildNetz(g, text, bg, fg, verhaeltnis, bild) {
    const H = 128, c = bild || document.createElement('canvas'); if (!bild) schreibe();
    function schreibe() { const x = c.getContext('2d'); c.height = H; c.width = Math.min(2048, Math.max(64, Math.round(H * verhaeltnis)));
    const hoch = verhaeltnis < 0.5 && text; if (hoch) { c.width = H; c.height = Math.min(1024, Math.round(H / verhaeltnis)); }
    if (bg !== 'ohne') { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
    if (hoch) { const s = Math.min(H * 0.8, c.height / text.length * 0.92); x.font = `700 ${s}px Bitter, Georgia, serif`; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; [...text].forEach((z, i) => x.fillText(z, H / 2, c.height * (i + 0.55) / text.length)); } else if (text) { let s = H * 0.68; do { x.font = `700 ${s}px Bitter, Georgia, serif`; s *= 0.94; } while (x.measureText(text).width > c.width * 0.9 && s > 9); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, H * 0.54); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: stoffe.u.nacht.value * 0.8, roughness: 0.6, side: THREE.DoubleSide, alphaTest: bg === 'ohne' ? 0.4 : 0 }));
    m.userData.eigenesMaterial = true; m.userData.noAO = true; stoffe.schilder.add(m.material); return m;
  }
  function bogen(f, y0, b, ueber) {
    const B = b.breite || 4, R = b.stich || 1, band = b.band || 0.55, yb = y0 + (b.unten ?? 3.5), um = (f.u0 + f.u1) / 2 + (b.versatz || 0), ab = (b.abstand ?? 0.35) + ueber, N = 32;
    const ort = (u, y) => [f.x0 + f.dx * (um + u) + f.nx * ab, y, f.z0 + f.dz * (um + u) + f.nz * ab], P = [], U = [], I = [];
    for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N); P.push(...ort(Math.cos(t) * B / 2, yb + Math.sin(t) * R + band / 2), ...ort(Math.cos(t) * (B / 2 - band), yb + Math.sin(t) * (R - band * 0.6))); U.push(i / N, 1, i / N, 0); if (i < N) I.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const st = [-1, 1].map((q) => { const h = band / 2 + (b.stuetze ?? 0.5), k = new THREE.BoxGeometry(0.12, h, 0.12), p = ort(q * (B / 2 - band / 2), yb + band / 2 - h / 2); k.rotateY(Math.atan2(f.nx, f.nz)); k.translate(...p); return schildNetz(k, '', b.farbe || '#f4f1ea', '#000', 1); });
    return [schildNetz(g, b.text || '', b.farbe || '#f4f1ea', b.textFarbe || '#b3261e', Math.PI * (B / 2 + R) / 2 / band), ...st];
  }
  function walmdach(waende, y, d) {
    let pts = waende.flatMap((f) => [[f.x0 + f.dx * f.u0, f.z0 + f.dz * f.u0], [f.x0 + f.dx * f.u1, f.z0 + f.dz * f.u1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const kreuz = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
    const halb = (l) => { const h = []; for (const p of l) { while (h.length > 1 && kreuz(h[h.length - 2], h[h.length - 1], p) <= 1e-4) h.pop(); h.push(p); } h.pop(); return h; };
    let H = [...halb(pts), ...halb(pts.slice().reverse())]; const c = H.reduce((s, p) => [s[0] + p[0] / H.length, s[1] + p[1] / H.length], [0, 0]), ue = d.ueberstand ?? 0.5;
    H = H.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]) || 1; return [x + (x - c[0]) / l * ue * 1.3, z + (z - c[1]) / l * ue * 1.3]; });
    let best = null;
    H.forEach(([x1, z1], i) => { const [x2, z2] = H[(i + 1) % H.length], l = Math.hypot(x2 - x1, z2 - z1); if (l < 0.05) return; const ax = [(x2 - x1) / l, (z2 - z1) / l], az = [-ax[1], ax[0]], us = H.map((p) => p[0] * ax[0] + p[1] * ax[1]), vs = H.map((p) => p[0] * az[0] + p[1] * az[1]), r = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)], F = (r[1] - r[0]) * (r[3] - r[2]); if (!best || F < best.F) best = { F, ax, az, r }; });
    let { ax, az, r: [u0, u1, v0, v1] } = best; if (v1 - v0 > u1 - u0) { [ax, az] = [az, [-ax[0], -ax[1]]]; [u0, u1, v0, v1] = [v0, v1, -u1, -u0]; }
    const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, hf = (u1 - u0 - (v1 - v0)) / 2, tan = Math.tan((d.neigung ?? 38) * Math.PI / 180), yF = y + (v1 - v0) / 2 * tan;
    const first = ([x, z]) => { const u = Math.max(um - hf, Math.min(um + hf, x * ax[0] + z * ax[1])); return [ax[0] * u + az[0] * vm, yF, ax[1] * u + az[1] * vm]; };
    const P = [], U = [], C = [], I = [], farbe = (h, m) => [...rgb(h).map((x) => x / 255), m / 255], fd = farbe(d.farbe || '#4e443b', 2), ft = farbe(d.traufe || d.farbe || '#f3f0ea', 3), viereck = (q, uv, f) => { const o = P.length / 3; q.forEach((p, i) => { P.push(...p); U.push(uv[i][0] * 100, uv[i][1] * 100); C.push(...f); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    H.forEach((p, i) => {
      const q = H[(i + 1) % H.length], a = [p[0], y, p[1]], b = [q[0], y, q[1]], ra = first(p), rb = first(q), l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], uv = (r) => { const s = (r[0] - p[0]) * e[0] + (r[2] - p[1]) * e[1], t = Math.abs(-(r[0] - p[0]) * e[1] + (r[2] - p[1]) * e[0]); return [s, -Math.hypot(t, r[1] - y)]; };
      viereck([a, b, rb, ra], [a, b, rb, ra].map(uv), fd);
      viereck([[p[0], y - 0.36, p[1]], [q[0], y - 0.36, q[1]], b, a], [[0, 0], [l, 0], [l, 0.3], [0, 0.3]], ft);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv0', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals();
    // Vierecke nach außen drehen, egal wie herum die Hülle läuft (Eckenfolge und Normale müssen zusammenpassen, sonst bleibt die Fläche schwarz)
    const N = g.attributes.normal, J = g.index.array;
    for (let k = 0; k < J.length; k += 6) { const i = J[k], x = P[i * 3] - c[0], z = P[i * 3 + 2] - c[1], ny = N.getY(i); if (ny < -0.05 || (Math.abs(ny) <= 0.05 && N.getX(i) * x + N.getZ(i) * z < 0)) { for (let t = k; t < k + 6; t += 3) [J[t], J[t + 1]] = [J[t + 1], J[t]]; } }
    g.computeVertexNormals();
    return g;
  }
  let streifen = null;
  function gestreift(w) {
    if (streifen) return streifen;
    const n = 9, P = [], N = [], C = [], I = [];
    for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(1.08 / n, 0.012, 1.5); b.translate(0, 0, 0.75); b.rotateX(0.3); b.translate(-0.54 + 1.08 * (i + 0.5) / n, 1.07, 0.1); const o = P.length / 3; P.push(...b.attributes.position.array); N.push(...b.attributes.normal.array); for (let j = 0; j < 24; j++) C.push(...(i % 2 ? [3, 3, 3] : [1, 1, 1])); for (const k of b.index.array) I.push(k + o); }
    streifen = new THREE.BufferGeometry(); streifen.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); streifen.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); streifen.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); streifen.setIndex(I); return streifen;
  }

  // ---------------------------------------------------------------- Schnittstelle
  // Bäume, die in den Messdaten noch auf dem Bauplatz stehen
  const platzFrei = (o, V) => plaetze((V || []).map((flaeche) => ({ flaeche, art: 'frei', ohneBaeume: true })), o, welt, platzStoff);
  welt.beiKachel = (o) => { if (neue[o.t.k]) platzFrei(o, neubauten(o, neue[o.t.k].filter((e) => !e.id), welt, stoffe)); plaetze(platzListe, o, welt, platzStoff); parken(parkListe, o, welt); if (!o.haus) return; if (daecher[o.t.k]) ueberdachungen(o, new Set(daecher[o.t.k]), marken, stoffe.haus); for (const [id, e] of marken) { const bi = o.ids.indexOf(id); if (bi >= 0) try { wendeAn(o, bi, e); } catch (x) { console.error('Gestaltung', id, x); } }
    for (const e of neue[o.t.k] || []) if (e.id && !marken.has(e.id)) { const bi = o.ids.indexOf(e.id); if (bi >= 0) try { wendeAn(o, bi, umbau.get(e.id)); } catch (x) { console.error('Umbau', e.id, x); } } };
  welt.beiEntladen = (o) => { alt.delete(o); if (glanz && glanz.parent === o.gruppe) glanz = null; };
  let letzter = null;
  return {
    ready, finde, bei, select, akte,
    pick: () => letzter, merkePick: (f) => { letzter = f; },
    umgebaut: (id) => umbau.has(id),
    landmark: (id) => marken.get(id), landmarks: () => marken, plaetze: () => platzListe,
    setLandmark(id, e) {
      if (e) marken.set(id, e); else marken.delete(id);
      for (const o of welt.kacheln.values()) { const bi = o.haus ? o.ids.indexOf(id) : -1; if (bi >= 0) { wendeAn(o, bi, umbau.has(id) ? { ...umbau.get(id), ...e } : e); neuZeichnen(); } }
    },
  };
}
