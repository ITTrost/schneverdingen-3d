// Lädt die 1-km-Kacheln rund um den Blickpunkt und baut daraus Gelände, Häuser, Wege und Bäume.
import * as THREE from 'three';
import { baumFormen, kaesten } from './stoffe.js';
import { Heide } from './heide.js';
import { Hecken } from './hecken.js';
import { Ausflug } from './ausflug.js';

const M = 0.02;                                    // gespeicherte Einheit: 2 cm
const F = 0.07, F2 = 0.035;
const V = new URL(import.meta.url).searchParams.get('v') || 'dev';
const DATEN = new URL('../../data/stadt/', import.meta.url).href;
export const url = (n) => `${DATEN}${n}?v=${V}`;

async function hole(n) {
  const r = await fetch(url(n));
  if (!r.ok) throw new Error(`${n}: HTTP ${r.status}`);
  return r;
}
async function entpacke(n) {
  const r = await hole(n);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
const ARTEN = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, u4: Uint32Array };

/** Liefert eine Prüfung: Steht ein Stamm mitten auf der Fahrbahn (ringsum 1,3 m Asphalt)? Das Luftbild sieht nur die Krone über der Straße. */
function mittenAufStrasse(g) {
  if (!g) return () => false;
  const A = g.attributes.position.data.array, J = g.index.array, Z = new Map(), W = 400;          // Zellen von 8 m
  for (let i = 0; i < J.length; i += 3) {
    const a = J[i] * 4, b = J[i + 1] * 4, c = J[i + 2] * 4; if (A[a + 3] !== 1) continue;
    const t = [A[a], A[a + 2], A[b], A[b + 2], A[c], A[c + 2]];
    for (let u = Math.floor(Math.min(t[0], t[2], t[4]) / W); u <= Math.floor(Math.max(t[0], t[2], t[4]) / W); u++) for (let v = Math.floor(Math.min(t[1], t[3], t[5]) / W); v <= Math.floor(Math.max(t[1], t[3], t[5]) / W); v++) { const k = u * 1000 + v; if (!Z.has(k)) Z.set(k, []); Z.get(k).push(t); }
  }
  const auf = (x, z) => (Z.get(Math.floor(x / W) * 1000 + Math.floor(z / W)) || []).some((t) => {
    const s = (i, j) => (t[j] - t[i]) * (z - t[i + 1]) - (t[j + 1] - t[i + 1]) * (x - t[i]), a = s(0, 2), b = s(2, 4), c = s(4, 0); return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0);
  });
  return (x, z) => auf(x, z) && auf(x + 65, z) && auf(x - 65, z) && auf(x, z + 65) && auf(x, z - 65);
}

/** Straßen dem Gelände anlegen: Kanten, über denen das Gelände liegt, werden geteilt und angehoben, damit kein Gras durch den Asphalt stößt. */
function anlegen(P, I, hoehe) {
  const h = (x, z) => { const u = Math.min(99.999, Math.max(0, (x * M + 500) / 10)), w = Math.min(99.999, Math.max(0, (z * M + 500) / 10)), i = u | 0, j = w | 0, a = u - i, b = w - j, q = j * 101 + i; return a + b <= 1 ? hoehe[q] + (hoehe[q + 1] - hoehe[q]) * a + (hoehe[q + 101] - hoehe[q]) * b : hoehe[q + 102] + (hoehe[q + 101] - hoehe[q + 102]) * (1 - a) + (hoehe[q + 1] - hoehe[q + 102]) * (1 - b); };
  const V = Array.from(P), LUFT = 2; let T = Array.from(I);
  for (let i = 0; i < V.length; i += 4) V[i + 1] = Math.max(V[i + 1], Math.round(h(V[i], V[i + 2])) + LUFT / 2);
  for (let runde = 0; runde < 5; runde++) {
    const K = new Map(), N = []; let neu = false;
    const punkt = (x, y, z, t) => { V.push(Math.round(x), Math.round(Math.max(y, h(x, z) + LUFT)), Math.round(z), t); return V.length / 4 - 1; };
    const mitte = (a, b) => {
      if (a > b) [a, b] = [b, a]; const k = a * 1048576 + b; let m = K.get(k); if (m !== undefined) return m; m = -1; a *= 4; b *= 4; const l = Math.hypot(V[a] - V[b], V[a + 2] - V[b + 2]) * M;
      if (l > 1.6) for (let i = 1, n = Math.min(10, Math.ceil(l / 2)); i < n + 1 && m < 0; i++) { const t = i / (n + 1); if (h(V[a] + (V[b] - V[a]) * t, V[a + 2] + (V[b + 2] - V[a + 2]) * t) > V[a + 1] + (V[b + 1] - V[a + 1]) * t) { m = punkt((V[a] + V[b]) / 2, (V[a + 1] + V[b + 1]) / 2, (V[a + 2] + V[b + 2]) / 2, V[a + 3]); neu = true; } }
      K.set(k, m); return m;
    };
    for (let i = 0; i < T.length; i += 3) {
      let [a, b, c] = [T[i], T[i + 1], T[i + 2]], ab = mitte(a, b), bc = mitte(b, c), ca = mitte(c, a); const n = (ab >= 0) + (bc >= 0) + (ca >= 0);
      if (!n) { const x = (V[a * 4] + V[b * 4] + V[c * 4]) / 3, y = (V[a * 4 + 1] + V[b * 4 + 1] + V[c * 4 + 1]) / 3, z = (V[a * 4 + 2] + V[b * 4 + 2] + V[c * 4 + 2]) / 3; if (h(x, z) > y + 1) { const m = punkt(x, y, z, V[a * 4 + 3]); N.push(a, b, m, b, c, m, c, a, m); neu = true; } else N.push(a, b, c); continue; }
      if (n === 3) { N.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); continue; }
      while (n === 1 ? ab < 0 : ca >= 0) [a, b, c, ab, bc, ca] = [b, c, a, bc, ca, ab];
      if (n === 1) N.push(a, ab, c, ab, b, c); else N.push(ab, b, bc, a, ab, bc, a, bc, c);
    }
    T = N; if (!neu) break;
  }
  return [new Int16Array(V), V.length / 4 > 65535 ? new Uint32Array(T) : new Uint16Array(T)];
}

export class Welt {
  constructor(scene, renderer, stoffe, stufe) {
    Object.assign(this, { scene, renderer, stoffe, stufe });
    this.kacheln = new Map();
    this.laden = 0;
    this.neu = false;                              // es kam etwas dazu: neu zeichnen, Schatten erneuern
    this.formen = baumFormen();
    this.fenster = kaesten([[1, F, .09, 0, F / 2, .02], [1, F, .09, 0, 1 - F / 2, .02], [F, 1, .09, -.5 + F / 2, .5, .02], [F, 1, .09, .5 - F / 2, .5, .02], [.05, 1, .07, 0, .5, .02], [1, .04, .07, 0, .7, .02], [1.16, .06, .2, 0, -.03, .06, [.7, .68, .64]]]);
    this.fensterSchlicht = kaesten([[1, F, .09, 0, F / 2, .02], [1, F, .09, 0, 1 - F / 2, .02], [F, 1, .09, -.5 + F / 2, .5, .02], [F, 1, .09, .5 - F / 2, .5, .02]]);   // eine Scheibe, keine Sprossen
    this.tuer = kaesten([[1, 1, .08, 0, .5, .03], [1.35, .05, .7, 0, -.02, .35, [.6, .6, .6]], [1.5, .03, .8, 0, 1.13, .4, [.5, .5, .5]]]);
    this.front = kaesten([[1, F2, .12, 0, F2 / 2, .03], [1, F2 * 1.6, .12, 0, 1 - F2, .03], [F2, 1, .12, -.5 + F2 / 2, .5, .03], [F2, 1, .12, .5 - F2 / 2, .5, .03], [.018, 1, .08, 0, .5, .03], [1.12, .17, .2, 0, 1.1, .06]]);
    this.scheibe = new THREE.PlaneGeometry(1, 1); this.scheibe.translate(0, .5, .025);
    const m = new THREE.BoxGeometry(1.08, .012, 1.5); m.translate(0, 0, .75); m.rotateX(.3); m.translate(0, 1.07, .1);
    m.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3));
    this.markise = m;
    this.laterne = kaesten([[.12, 6, .12, 0, 3, 0, [.3, .33, .34]], [.1, .08, 1.3, 0, 6, .6, [.3, .33, .34]]]);
    this.lampenkopf = kaesten([[.24, .1, .55, 0, 5.95, 1.2]]);
    const k = new THREE.CircleGeometry(9.5, 22); k.rotateX(-Math.PI / 2); k.translate(0, .5, 1.2);
    k.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: k.attributes.position.count }, (_, i) => (i ? [0, 0, 0] : [1, 1, 1])).flat(), 3));
    this.lichtkreis = k;
    this.sicht = { haus: true, baum: true };
    this.beiKachel = null;
    this.heide = new Heide(this, stoffe); this.hecken = new Hecken(this, stoffe.hecke); this.ausflug = new Ausflug(this, stoffe); stoffe.u.krautWeit.value = stufe.kraut; stoffe.u.fernAb.value = stufe.baumfern;
  }

  async start() {
    const [idx, gel, bild] = await Promise.all([hole('index.json').then((r) => r.json()), entpacke('gelaende.bin'),
      new THREE.TextureLoader().loadAsync(url('uebersicht.jpg'))]);
    this.idx = idx;
    const [ox, oy] = idx.ursprung, [gx, gy, S, n] = idx.uebersicht;
    this.fern = { h: new Int16Array(gel), n, x0: gx - ox, z0: oy - gy - S, S };
    this.liste = idx.kacheln.map((t) => { const [e, r] = t.k.split('_').map(Number); return { ...t, x: e * 1000 + 500 - ox, z: oy - r * 1000 - 500 }; });
    this.nach = new Map(this.liste.map((t) => [`${Math.floor((t.x - this.fern.x0) / 1000)},${Math.floor((t.z - this.fern.z0) / 1000)}`, t]));
    const [bx0, by0, bx1, by1] = idx.bounds;
    this.grenzen = { x0: bx0 - ox, x1: bx1 - ox, z0: oy - by1, z1: oy - by0 };
    // Ferne: ein Netz mit dem Übersichtsbild; geladene Kacheln werden darin ausgeblendet
    bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 8; this.stoffe.u.fernbild.value = bild;
    this.maskeDaten = new Uint8Array(26 * 26);
    this.maske = new THREE.DataTexture(this.maskeDaten, 26, 26, THREE.RedFormat); this.maske.flipY = false; this.maske.unpackAlignment = 1;
    this.maske.needsUpdate = true;
    const g = new THREE.PlaneGeometry(S, S, n - 1, n - 1); g.rotateX(-Math.PI / 2); g.translate(this.fern.x0 + S / 2, 0, this.fern.z0 + S / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, this.fern.h[i] * M);
    g.computeVertexNormals();
    this.ferne = new THREE.Mesh(g, this.stoffe.ferne(bild, this.maske)); this.ferne.userData.noAO = true;
    this.scene.add(this.ferne);
    // ringsum weiter bis zum Horizont
    const rand = new THREE.Mesh(new THREE.RingGeometry(S * .49, S * 2.2, 48), new THREE.MeshStandardMaterial({ color: 0x4c5638, roughness: 1 }));
    rand.rotation.x = -Math.PI / 2; rand.position.set(this.fern.x0 + S / 2, -20, this.fern.z0 + S / 2); rand.userData.noAO = true; this.scene.add(rand);
  }

  /** Geländehöhe an einer Stelle (fein, wenn die Kachel geladen ist). */
  hoehe(x, z) {
    const { x0, z0, S, h, n } = this.fern;
    const kx = Math.floor((x - x0) / 1000), kz = Math.floor((z - z0) / 1000);
    const t = this.nach.get(`${kx},${kz}`), k = t && this.kacheln.get(t.k);
    let f, u, w, m, y = 0;
    if (k?.hoehe) { f = k.hoehe; m = 101; u = (x - t.x + 500) / 10; w = (z - t.z + 500) / 10; y = k.yref; } else { f = h; m = n; u = (x - x0) / S * (n - 1); w = (z - z0) / S * (n - 1); }
    u = Math.min(m - 1.001, Math.max(0, u)); w = Math.min(m - 1.001, Math.max(0, w));
    const i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, q = j * m + i;
    return y + M * ((f[q] * (1 - a) + f[q + 1] * a) * (1 - b) + (f[q + m] * (1 - a) + f[q + m + 1] * a) * b);
  }

  /** Bei jeder Bewegung: Kacheln laden/entladen und Detailstufen wählen. */
  aktualisiere(kamera, ziel) {
    const s = this.stufe, p = kamera.position;
    const vorn = (t) => Math.min(Math.hypot(Math.max(0, Math.abs(t.x - ziel.x) - 500), Math.max(0, Math.abs(t.z - ziel.z) - 500)),
      Math.hypot(Math.max(0, Math.abs(t.x - p.x) - 500), Math.max(0, Math.abs(t.z - p.z) - 500)));
    const bx = ziel.x - p.x, bz = ziel.z - p.z, bl = Math.hypot(bx, bz) || 1;
    for (const t of this.liste) { t.d = vorn(t); t.rang = t.d + Math.max(0, -((t.x - p.x) * bx + (t.z - p.z) * bz) / bl - 700) * 3; }   // hinter der Kamera zuletzt
    const soll = this.liste.filter((t) => t.d < s.reichweite && !this.kacheln.has(t.k)).sort((a, b) => a.rang - b.rang);
    this.offen = soll.length;
    for (const t of soll) { if (this.laden >= 4) break; this.lade(t); }
    for (const [k, o] of this.kacheln) if (o.gruppe && o.t.d > s.reichweite + 700) this.entlade(k);
    for (const o of this.kacheln.values()) if (o.gruppe) this.detail(o, p);
    this.heide.aktualisiere(p); this.ausflug.aktualisiere(p);
  }

  async lade(t) {
    const o = { t }; this.kacheln.set(t.k, o); this.laden++;
    try {
      const klein = t.d > this.stufe.bildnah;
      const [buf, bild] = await Promise.all([entpacke(`${t.k}.bin`), this.bodenbild(t, klein)]);
      const L = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, L)));
      const A = (name) => { const e = meta[name]; return e ? new ARTEN[e[2]](buf, 4 + L + e[0], e[1]) : null; };
      this.baue(o, meta, A, bild, klein);
      this.neu = true;
    } catch (e) {
      console.warn('Kachel', t.k, e);
      o.fehler = (t.fehler = (t.fehler || 0) + 1);
      if (t.fehler < 4) setTimeout(() => { this.kacheln.delete(t.k); this.neu = true; }, 3000 * t.fehler);
    } finally { this.laden--; this.fertig = (this.fertig || 0) + 1; this.neu = true; }
  }

  async bodenbild(t, klein) {
    const b = await (await hole(`${t.k}.webp`)).blob(), n = klein ? 512 : this.stufe.bild;
    const im = await createImageBitmap(b, { imageOrientation: 'flipY', resizeWidth: n, resizeHeight: n, resizeQuality: 'medium' });
    const tx = new THREE.Texture(im);
    Object.assign(tx, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: klein ? 4 : 12, needsUpdate: true });
    tx.onUpdate = () => { im.close(); tx.onUpdate = null; };
    return tx;
  }

  baue(o, meta, A, bild, klein) {
    const { t } = o, st = this.stoffe, G = o.gruppe = new THREE.Group();
    G.position.set(t.x, meta.yref, t.z); o.yref = meta.yref; o.ids = meta.ids; o.klein = klein;
    o.hoehe = A('hoehe').slice();
    // Gelände mit Schürze gegen Ritzen zum Nachbarn
    {
      const n = 103, P = new Float32Array(n * n * 3), U = new Float32Array(n * n * 2), I = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const a = Math.min(100, Math.max(0, i - 1)), b = Math.min(100, Math.max(0, j - 1)), rand = a !== i - 1 || b !== j - 1, q = j * n + i;
        P.set([a * 10 - 500, o.hoehe[b * 101 + a] * M - (rand ? 6 : 0), b * 10 - 500], q * 3); U.set([a / 100, 1 - b / 100], q * 2);
        if (i < n - 1 && j < n - 1) I.push(q, q + n, q + 1, q + 1, q + n, q + n + 1);
      }
      const N = new Float32Array(n * n * 3), v = new THREE.Vector3(), H = (a, b) => o.hoehe[Math.min(100, Math.max(0, b)) * 101 + Math.min(100, Math.max(0, a))] * M;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { v.set(H(i - 2, j - 1) - H(i, j - 1), 20, H(i - 1, j - 2) - H(i - 1, j)).normalize(); N.set([v.x, v.y, v.z], (j * n + i) * 3); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
      o.boden = new THREE.Mesh(g, st.boden(bild)); o.boden.receiveShadow = true; G.add(o.boden);
    }
    const kugel = new THREE.Sphere(new THREE.Vector3(0, 15, 0), 760);
    if (A('pos')) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(A('pos'), 4)); g.setAttribute('normal', new THREE.BufferAttribute(A('nor'), 4, true));
      g.setAttribute('uv0', new THREE.BufferAttribute(A('uv'), 2)); g.setAttribute('color', new THREE.BufferAttribute(A('col'), 4, true));
      g.setIndex(new THREE.BufferAttribute(A('idx'), 1)); g.computeBoundingSphere();
      const m = o.haus = new THREE.Mesh(g, st.haus); m.scale.setScalar(M); m.castShadow = m.receiveShadow = true; G.add(m);
    }
    if (A('fpos')) {
      const [weg, ecken] = anlegen(A('fpos'), A('fidx'), o.hoehe), b = new THREE.InterleavedBuffer(weg, 4), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('typ', new THREE.InterleavedBufferAttribute(b, 1, 3));
      g.setIndex(new THREE.BufferAttribute(ecken, 1)); g.computeBoundingSphere();
      const m = o.weg = new THREE.Mesh(g, st.weg); m.scale.setScalar(M); m.receiveShadow = true; m.renderOrder = 1; m.userData.noAO = true; G.add(m);
    }
    const instanzen = (form, P, D, C, mat, { wirft = false, von = 0, bis = P.length / 4, sph = kugel } = {}) => {
      const g = new THREE.InstancedBufferGeometry(); g.index = form.index; for (const k in form.attributes) g.setAttribute(k, form.attributes[k]);
      g.setAttribute('iP', new THREE.InstancedBufferAttribute(P.subarray(von * 4, bis * 4), 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(D.subarray(von * 4, bis * 4), 4));
      g.setAttribute('iC', new THREE.InstancedBufferAttribute(C.subarray(von * 4, bis * 4), 4, true)); g.instanceCount = bis - von; g.boundingSphere = sph;
      const m = new THREE.Mesh(g, mat); m.castShadow = wirft; m.receiveShadow = true; if (wirft) m.customDepthMaterial = st.bauTiefe; return m;
    };
    o.instanzen = instanzen; o.teile = {};
    o.nah = new THREE.Group(); o.glas = new THREE.Group(); G.add(o.nah, o.glas); o.nah.visible = false;
    for (const [name, form] of [['fen', this.fenster], ['tuer', this.tuer], ['laden', this.front]]) {
      const P = A(name + 'P'); if (!P) continue; const D = A(name + 'D'), C = A(name + 'C');
      const m = instanzen(form, P, D, C, st.rahmen, { wirft: name !== 'fen' }); m.userData.noAO = true; o.nah.add(m);
      const teil = o.teile[name] = { P, D, C, netze: [m] };
      if (name !== 'tuer') { const s = instanzen(this.scheibe, P, D, C, st.glas); s.userData.noAO = true; o.glas.add(s); teil.netze.push(s); }
      if (name === 'laden') {
        const farben = [[143, 47, 43], [47, 90, 74], [217, 207, 184], [51, 71, 94]], i = []; for (let q = 0; q < P.length / 4; q++) if (D[q * 4 + 2]) i.push(q);
        if (i.length) {
          const w = (a) => { const r = new a.constructor(i.length * 4); i.forEach((q, j) => r.set(a.subarray(q * 4, q * 4 + 4), j * 4)); return r; };
          const c = w(C); i.forEach((q, j) => c.set(farben[(D[q * 4 + 2] - 1) % 4], j * 4));
          const mk = instanzen(this.markise, w(P), w(D), c, st.stein, { wirft: true }); mk.userData.noAO = true; o.nah.add(mk); o.teile.markise = { index: i, D: mk.geometry.attributes.iD.array, netze: [mk] };
        }
      }
    }
    const LP = A('lampen');
    if (LP) { const n = LP.length / 4, D = new Uint8Array(n * 4).fill(40), C = new Uint8Array(n * 4).fill(255), m = instanzen(this.laterne, LP, D, C, st.rahmen, { wirft: true }); m.userData.noAO = true; o.nah.add(m); o.laternen = { P: LP, D, netze: [m] };
      o.licht = new THREE.Group(); for (const [f, s] of [[this.lampenkopf, st.kopf], [this.lichtkreis, st.kreis]]) { const l = instanzen(f, LP, D, C, s); l.receiveShadow = false; l.renderOrder = 3; l.userData.noAO = true; o.licht.add(l); o.laternen.netze.push(l); } G.add(o.licht); }
    // Bäume in 250-m-Zellen mit drei Detailstufen
    o.zellen = [];
    const BP = A('baumP');
    if (BP) {
      const BD = A('baumD'), BC = A('baumC'), wahl = (l, a) => { const r = new a.constructor(l.length * 4); l.forEach((q, j) => r.set(a.subarray(q * 4, q * 4 + 4), j * 4)); return r; };
      const mitten = mittenAufStrasse(o.weg?.geometry);
      for (let z = 0; z < 16; z++) {
        const a = meta.zellen[z], b = meta.zellen[z + 1]; if (a === b) continue;
        const l = [[], []]; for (let i = a; i < b; i++) if (!mitten(BP[i * 4], BP[i * 4 + 2])) l[BD[i * 4 + 2] ? 1 : 0].push(i);
        const mx = -375 + (z % 4) * 250, mz = -375 + Math.floor(z / 4) * 250, my = BP[a * 4 + 1] * M;
        o.zellen.push({ m: new THREE.Vector3(mx, my, mz), sph: new THREE.Sphere(new THREE.Vector3(mx, my + 10, mz), 200), teile: l.filter((q) => q.length).map((q) => ({ nadel: q === l[1], P: wahl(q, BP), D: wahl(q, BD), C: wahl(q, BC), n: q.length })), stufe: -1, g: null });
      }
    }
    o.heide = A('heide'); this.heide.kachel(o); this.hecken.kachel(o); this.ausflug.baeume(o); this.ausflug.kachel(o);
    this.scene.add(G);
    this.beiKachel?.(o);
    this.maskiere(t, 255);
  }

  maskiere(t, w) {
    const i = Math.floor((t.x - this.fern.x0) / 1000), j = Math.floor((t.z - this.fern.z0) / 1000);
    this.maskeDaten[(25 - j) * 26 + i] = w; this.maske.needsUpdate = true;     // v läuft von Süden nach Norden
  }

  detail(o, p) {
    const s = this.stufe, st = this.stoffe, d = Math.hypot(o.t.d, Math.max(0, p.y - o.yref) * .8);
    const nah = d < s.fenster && this.sicht.haus; if (o.nah.visible !== nah) { o.nah.visible = nah; this.neu = true; }
    o.glas.visible = d < s.scheiben && this.sicht.haus; if (o.haus) o.haus.visible = this.sicht.haus; if (o.zusatz) o.zusatz.visible = this.sicht.haus;
    if (o.hecken) { const h = d < s.fenster && this.sicht.baum; if (o.hecken.visible !== h) { o.hecken.visible = h; this.neu = true; } }
    if (o.licht) o.licht.visible = st.u.nacht.value > 0.05 && d < s.scheiben;
    if (o.klein && o.t.d < s.bildnah * .8 && !o.holt) {
      o.holt = true;
      this.bodenbild(o.t, false).then((b) => { const alt = o.boden.material; o.boden.material = st.boden(b); alt.map.dispose(); alt.dispose(); o.klein = false; this.neu = true; }).catch(() => {}).finally(() => { o.holt = false; });
    }
    for (const z of o.zellen) {
      const e = Math.hypot(p.x - o.t.x - z.m.x, p.y - o.yref - z.m.y, p.z - o.t.z - z.m.z) - 130, h = z.stufe;
      const f = (g, k) => g * (h >= 0 && h <= k ? 1.1 : 1);                                  // Hysterese gegen Flackern
      const n = !this.sicht.baum ? 3 : e < f(s.baumnah, 0) ? 0 : e < f(s.baummittel, 1) ? 1 : e < f(s.baumfern, 2) ? 2 : 3;
      if (n === h) continue;
      if (z.g) { o.gruppe.remove(z.g); z.g.children.forEach((m) => m.geometry.dispose()); z.g = null; }
      z.stufe = n; this.neu = true;
      if (n === 3) continue;
      z.g = new THREE.Group();
      for (const q of z.teile) {
        const dazu = (form, von, bis, m, tiefe) => { if (bis <= von) return; const x = o.instanzen(form, q.P, q.D, q.C, m, { wirft: n < 2, von, bis, sph: z.sph }); if (tiefe) x.customDepthMaterial = tiefe; x.userData.noAO = true; z.g.add(x); };
        if (n === 0) { if (q.nadel) dazu(this.formen.nadel, 0, q.n, st.laub, st.laubTiefe); else { const k = q.n >> 1; dazu(this.formen.laub[0], 0, k, st.laub, st.laubTiefe); dazu(this.formen.laub[1], k, q.n, st.laub, st.laubTiefe); } }
        else if (n === 1) dazu(this.formen.mittel[+q.nadel], 0, q.n, st.kugel[0], st.kugelTiefe);
        else dazu(this.formen.fern[+q.nadel], 0, Math.ceil(q.n / s.duenn), st.kugel[1], null);
      }
      o.gruppe.add(z.g);
    }
  }

  entlade(k) {
    const o = this.kacheln.get(k); this.beiEntladen?.(o); this.kacheln.delete(k); this.scene.remove(o.gruppe); this.maskiere(o.t, 0);
    o.boden.material.map.dispose(); o.boden.material.dispose();
    o.gruppe.traverse((m) => m.geometry?.dispose()); this.neu = true;
  }
}
