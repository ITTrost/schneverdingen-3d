// Fahrmodus: was unter den Rädern liegt und was im Weg steht. Wände entstehen als waagerechter Schnitt
// durch die sichtbaren Netze in Stoßstangenhöhe, deshalb passen sie immer zum gezeichneten Haus.
import { hoeheIn } from './gelaende.js';

const M = 0.02, HOCH = 0.55, Z = 10, RAND = 1.35, HAUS = 128, BAUM = 64;
// Belag in stoffe.js: 0 Gehweg, 1 Asphalt, 2 Zufahrt, 3 Pfad, 4 Feldweg, 5/11 Pflaster, 6 Markierung, 7 Wasser, 8 Schotter, 9 Bordstein, 10 Schiene
const RANG = { 7: 1, 8: 2, 10: 3, 4: 4, 3: 5, 2: 6, 0: 7, 9: 8, 5: 9, 11: 9, 12: 9, 13: 9, 14: 9, 15: 9, 16: 9, 17: 9, 18: 9, 19: 9, 20: 9, 21: 9, 6: 10, 1: 10 };
const FEST = { v: 38, haft: 1, roll: 0.5 }, WEG = { v: 21, haft: 0.72, roll: 1.4, staub: 1 };
export const BELAG = { 0: FEST, 1: FEST, 2: FEST, 5: FEST, 6: FEST, 9: FEST, 11: FEST, 12: FEST, 13: FEST, 15: FEST, 16: FEST, 17: { v: 18, haft: 0.8, roll: 1.4 }, 20: WEG, 21: WEG, 14: WEG, 3: WEG, 4: WEG, 8: { v: 11, haft: 0.6, roll: 2.4, staub: 1 }, 10: { v: 14, haft: 0.7, roll: 2 },
  7: { v: 2.5, haft: 0.5, roll: 7, nass: 1 }, wiese: { v: 15, haft: 0.6, roll: 2, staub: 1 } };
const FARBEN = { grund: [219, 226, 203], baum: [184, 203, 166], haus: [196, 170, 152], 0: [240, 238, 230], 1: [255, 255, 255], 2: [240, 238, 230], 3: [235, 224, 196], 4: [235, 224, 196], 5: [240, 238, 230], 6: [255, 255, 255], 7: [150, 194, 216], 8: [206, 201, 193], 9: [240, 238, 230], 10: [150, 145, 140], 11: [240, 238, 230], 12: [228, 227, 222], 14: [226, 196, 184], 13: [246, 245, 241], 15: [238, 236, 230], 16: [214, 140, 124], 17: [142, 184, 146], 18: [178, 212, 152], 19: [190, 216, 164], 20: [232, 186, 156], 21: [206, 210, 184] };
const LEER = [], schluessel = (i, j) => (i + 50000) * 100000 + j + 50000;

export class Hindernisse {
  constructor(welt) { this.welt = welt; this.kacheln = new Map(); this.zellen = new Map(); this.bau = null; }

  kachel(x, z) { const { x0, z0 } = this.welt.fern, t = this.welt.nach.get(`${Math.floor((x - x0) / 1000)},${Math.floor((z - z0) / 1000)}`); return t && this.kacheln.get(t.k); }
  /** Sind alle Kacheln im Umkreis da und ausgewertet? */
  bereit(x, z, r) { return this.welt.liste.every((t) => Math.abs(t.x - x) > 500 + r || Math.abs(t.z - z) > 500 + r || this.kacheln.get(t.k)?.fertig); }

  /** Je Bild ein kleines Stück auswerten, damit die Fahrt nicht stockt. */
  pflege(x, z, ms = 4) {
    const { welt } = this, ende = performance.now() + ms;
    for (const [k, H] of this.kacheln) if (welt.kacheln.get(k) !== H.o) this.weg(k, H);
    do {
      if (!this.bau) {
        let best = null, nah = 420;
        for (const [k, o] of welt.kacheln) {
          if (!o.gruppe || this.kacheln.has(k)) continue;
          const d = Math.max(Math.abs(o.t.x - x), Math.abs(o.t.z - z)) - 500; if (d < nah) { nah = d; best = o; }
        }
        if (!best) return;
        const H = { o: best, belag: new Uint8Array(1e6), platz: new Set(), fertig: false }; this.kacheln.set(best.t.k, H); this.bau = { H, lauf: this.werte(H) };
      }
      if (this.bau.lauf.next().done) { this.bau.H.fertig = true; this.bau = null; }
    } while (performance.now() < ende);
  }

  weg(k, H) {
    if (this.bau?.H === H) this.bau = null;
    this.kacheln.delete(k); H.karte?.remove();
    for (const s of H.platz) { const l = (this.zellen.get(s) || LEER).filter((q) => q.H !== H); if (l.length) this.zellen.set(s, l); else this.zellen.delete(s); }
  }

  merke(H, q, x0, z0, x1, z1) {
    q.H = H; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 8));
    for (let k = 0; k < n; k++) {
      const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n, c = z0 + (z1 - z0) * k / n, d = z0 + (z1 - z0) * (k + 1) / n;
      for (let j = Math.floor((Math.min(c, d) - RAND) / Z); j <= Math.floor((Math.max(c, d) + RAND) / Z); j++) for (let i = Math.floor((Math.min(a, b) - RAND) / Z); i <= Math.floor((Math.max(a, b) + RAND) / Z); i++) {
        const s = schluessel(i, j); let l = this.zellen.get(s); if (!l) this.zellen.set(s, l = []); if (l[l.length - 1] !== q) l.push(q); H.platz.add(s);
      }
    }
  }
  bei(x, z) { return this.zellen.get(schluessel(Math.floor(x / Z), Math.floor(z / Z))) || LEER; }

  /** Geländehöhe genau auf den gezeichneten Dreiecken. */
  boden(x, z) {
    const o = this.kachel(x, z)?.o; if (!o) return this.welt.hoehe(x, z);
    return o.yref + hoeheIn(o, x - o.t.x, z - o.t.z);
  }
  art(x, z) {
    const H = this.kachel(x, z); if (!H) return 1;
    const v = H.belag[Math.min(999, Math.floor(z - H.o.t.z + 500)) * 1000 + Math.min(999, Math.floor(x - H.o.t.x + 500))] & 31; return v ? v - 1 : -1;
  }
  belag(x, z) { return BELAG[this.art(x, z)] || BELAG.wiese; }

  * werte(H) {
    const { o } = H, { belag } = H, X = o.t.x, Y = o.t.z, netze = [];
    const dazu = (m) => { const g = m.geometry; if (m.isMesh && !m.isInstancedMesh && !g.isInstancedBufferGeometry && m !== o.boden && m !== o.hecken) netze.push(m); };
    o.gruppe.children.forEach(dazu); o.zusatz?.children.forEach(dazu); o.nah.children.forEach(dazu);
    const male = (ax, az, bx, bz, cx, cz, setze) => {   // Dreieck auf das 1-m-Raster
      const f = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (!f) return;
      const s = Math.sign(f), i0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), i1 = Math.min(999, Math.floor(Math.max(ax, bx, cx))), j0 = Math.max(0, Math.floor(Math.min(az, bz, cz))), j1 = Math.min(999, Math.floor(Math.max(az, bz, cz)));
      const kante = (px, pz, qx, qz, x, z) => s * ((qx - px) * (z - pz) - (qz - pz) * (x - px)) >= -0.35 * (Math.abs(qx - px) + Math.abs(qz - pz));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i + 0.5, z = j + 0.5; if (kante(ax, az, bx, bz, x, z) && kante(bx, bz, cx, cz, x, z) && kante(cx, cz, ax, az, x, z)) setze(j * 1000 + i); }
    };
    let zahl = 0;
    for (const m of netze) {
      const g = m.geometry, p = g.attributes.position, typ = g.attributes.typ, A = p.array || p.data.array, w = p.data?.stride || p.itemSize, J = g.index?.array, n = J ? J.length : p.count, s = m.scale.x, { x: mx, y: my, z: mz } = m.position;
      for (let i = 0; i < n; i += 3) {
        if (++zahl % 1500 === 0) yield;
        const a = (J ? J[i] : i) * w, b = (J ? J[i + 1] : i + 1) * w, c = (J ? J[i + 2] : i + 2) * w;
        const ax = A[a] * s + mx, ay = A[a + 1] * s + my, az = A[a + 2] * s + mz, bx = A[b] * s + mx, by = A[b + 1] * s + my, bz = A[b + 2] * s + mz, cx = A[c] * s + mx, cy = A[c + 1] * s + my, cz = A[c + 2] * s + mz;
        if (typ) {
          const t = typ.getX(J ? J[i] : i), r = RANG[t] || 0;
          male(ax + 500, az + 500, bx + 500, bz + 500, cx + 500, cz + 500, (q) => { const v = belag[q] & 31; if (!v || RANG[v - 1] <= r) belag[q] = (belag[q] & 224) | (t + 1); }); continue;
        }
        const h = hoeheIn(o, (ax + bx + cx) / 3, (az + bz + cz) / 3) + HOCH, unten = Math.min(ay, by, cy), oben = Math.max(ay, by, cy);
        if (unten > h) { if (unten > h + 1 && Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) > 0.3) male(ax + 500, az + 500, bx + 500, bz + 500, cx + 500, cz + 500, (q) => { belag[q] |= HAUS; }); continue; }
        if (oben < h) continue;
        const S = []; const schnitt = (x0, y0, z0, x1, y1, z1) => { if ((y0 > h) !== (y1 > h)) { const t = (h - y0) / (y1 - y0); S.push(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); } };
        schnitt(ax, ay, az, bx, by, bz); schnitt(bx, by, bz, cx, cy, cz); schnitt(cx, cy, cz, ax, ay, az);
        if (S.length < 4 || Math.hypot(S[2] - S[0], S[3] - S[1]) < 0.02) continue;
        const q = { a: 'wand', x0: S[0] + X, z0: S[1] + Y, x1: S[2] + X, z1: S[3] + Y }; this.merke(H, q, q.x0, q.z0, q.x1, q.z1);
      }
    }
    yield;
    for (const c of o.zellen) for (const t of c.teile) for (let i = 0; i < t.n; i++) {
      const x = t.P[i * 4] * M, z = t.P[i * 4 + 2] * M, h = t.D[i * 4] / 8, r = Math.min(0.45, 0.1 + h * 0.018), f = Math.round(Math.min(3, t.D[i * 4 + 1] / 30));
      this.merke(H, { a: 'baum', x: x + X, z: z + Y, r }, x + X, z + Y, x + X, z + Y);
      for (let j = -f; j <= f; j++) for (let k = -f; k <= f; k++) { const u = Math.floor(x + 500) + k, v = Math.floor(z + 500) + j; if (j * j + k * k <= f * f + 1 && u >= 0 && v >= 0 && u < 1000 && v < 1000) belag[v * 1000 + u] |= BAUM; }
      if (++zahl % 1500 === 0) yield;
    }
    o.laternen && Array.from({ length: o.laternen.P.length / 4 }, (_, i) => { if (o.laternen.P[i * 4 + 1] < -30000) return; /* durch 'raus' entfernt */ const x = o.laternen.P[i * 4] * M + X, z = o.laternen.P[i * 4 + 2] * M + Y; this.merke(H, { a: 'laterne', x, z, r: 0.12, i, o }, x, z, x, z); });
    for (const [x, z] of o.herde || []) this.merke(H, { a: 'schaf', x, z, r: 0.45 }, x, z, x, z);
    yield;
    H.autos = (o.autos?.liste || []).map((w, i) => ({ ...w, i, vx: 0, vz: 0, dreh: 0, wach: false, o }));
    yield* this.zeichneKarte(H);
    if (o.hecken) this.hecken(H);
  }

  /** Hecken kommen manchmal nach den Häusern an. */
  hecken(H) { if (H.hatHecken || !H.o.heckenLage) return; H.hatHecken = true; for (const [x0, z0, x1, z1, h, o0, n] of H.o.heckenLage) this.merke(H, { a: 'hecke', x0, z0, x1, z1, h, o0, n, platt: new Uint8Array(n + 1) }, x0, z0, x1, z1); }

  * zeichneKarte(H) {
    const c = document.createElement('canvas'); c.width = c.height = 1000; const g = c.getContext('2d'), B = g.createImageData(1000, 1000), D = B.data;
    for (let q = 0; q < 1e6; q++) {
      const v = H.belag[q], t = v & 31, f = v & HAUS ? FARBEN.haus : t ? FARBEN[t - 1] || FARBEN.grund : v & BAUM ? FARBEN.baum : FARBEN.grund;
      D[q * 4] = f[0]; D[q * 4 + 1] = f[1]; D[q * 4 + 2] = f[2]; D[q * 4 + 3] = 255;
      if (q % 100000 === 99999) yield;
    }
    g.putImageData(B, 0, 0); H.karte = c;
  }
}
