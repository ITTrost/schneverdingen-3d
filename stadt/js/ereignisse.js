// Kleine Ereignisse zum Entdecken (Easter Eggs): Figuren an bestimmten Orten, die eine kurze Szene spielen, wenn man nahe kommt oder sie anklickt.
// Jedes Ereignis steht in EREIGNISSE: Ort in Szenenkoordinaten, Text für das Info-Feld und 'baue', das die Figuren aufstellt
// und eine Funktion (t in Sekunden) zurückgibt, die sie für diesen Zeitpunkt hinstellt.
import * as THREE from 'three';
import { mensch, kopfschmuck, puppenStoff, FIGUREN } from './menschen.js';

const FEIN = 0.5, SICHTBAR = 260, SPIELT = 48;                     // Meter: ab hier Figuren zeigen, ab hier von selbst losspielen
const stufe = (t, a, b) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const zufall = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/** Blütenregen über der Fläche b x l; Rückgabe: Funktion (t), t < 0 blendet ihn aus. */
function bluetenregen(g, b, l, hoch, dauer) {
  const n = 170, r = zufall(41), F = ['#b765b4', '#cf86c6', '#9a4aa0', '#e6bfe0'], form = new THREE.CircleGeometry(0.034, 5), m = new THREE.InstancedMesh(form, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), n);
  const L = Array.from({ length: n }, () => ({ x: (r() - 0.5) * b, z: (r() - 0.5) * l, ab: r() * (dauer - 3.2), v: 1 + r() * 0.5, w: r() * 6.28, s: 1.5 + r() * 2 })), q = new THREE.Object3D(), c = new THREE.Color();
  L.forEach((_, i) => m.setColorAt(i, c.set(F[i % 4]))); m.frustumCulled = false; m.userData.noAO = true; m.visible = false; g.add(m);
  return (t) => {
    m.visible = t > 0 && t < dauer; if (!m.visible) return;
    L.forEach((p, i) => { const u = t - p.ab, y = hoch - u * p.v; q.position.set(p.x + Math.sin(u * 2 + p.w) * 0.16, Math.max(0.02, y), p.z + Math.cos(u * 1.6 + p.w) * 0.12); q.rotation.set(y > 0.02 ? u * p.s : -1.57, p.w, 0); q.scale.setScalar(u > 0 && t < dauer - 0.4 ? 1 : 0.001); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); m.instanceMatrix.needsUpdate = true;
  };
}

/** Schlichte Teile der Dekoration: Teppich und Blumenbogen aus Heide. */
function festschmuck(g) {
  const teppich = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, 4.6), new THREE.MeshStandardMaterial({ color: '#7a3385', roughness: 1 })); teppich.position.set(0, 0.012, 1.0); teppich.receiveShadow = true; g.add(teppich);
  const r = zufall(9), n = 1300, m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n), q = new THREE.Matrix4(), c = new THREE.Color(), F = ['#b765b4', '#cf86c6', '#9a4aa0', '#dba3d3', '#5f7d45', '#6f8d50'];
  for (let i = 0; i < n; i++) { // zwei Pfosten und ein Halbkreis darüber
    const s = r() * 7.6, a = r() * 6.28, d = Math.sqrt(r()) * 0.15, k = 0.028 + r() * 0.036; let x, y;
    if (s < 1.6) { x = -1.4; y = s; } else if (s > 6) { x = 1.4; y = s - 6; } else { const w = Math.PI * (1 - (s - 1.6) / 4.4); x = Math.cos(w) * 1.4; y = 1.6 + Math.sin(w) * 1.4; }
    q.makeScale(k, k, k).setPosition(x + Math.cos(a) * d, Math.max(0.03, y + Math.sin(a) * d * 0.7), -1.25 + Math.sin(a * 1.7) * d); m.setMatrixAt(i, q); m.setColorAt(i, c.set(F[Math.floor(r() * 6)]));
  }
  m.castShadow = true; g.add(m);
}

const EREIGNISSE = [{
  id: 'kroenung', x: 806.5, z: -1735.4, r: 12, umkreis: [3.2, 3.2, 2.6], dauer: 12.5,
  titel: 'Krönung der Heidekönigin',
  text: 'Beim Heideblütenfest Ende August wird hier auf der Freilichtbühne im Höpental die neue Heidekönigin gekrönt: Ihre Vorgängerin setzt ihr die Krone aus echter Heide auf. Zur Königin gehören auch der purpurne Mantel, vier Ehrendamen und zwei Pagen.',
  quelle: 'https://www.schneverdingen.de/desktopdefault.aspx/tabid-9593/', quellname: 'Stadt Schneverdingen',
  baue(g, stoff) {
    const setze = (M, x, z, r) => { const f = mensch(M, stoff, FEIN); f.position.set(x, 0, z); f.rotation.y = r; g.add(f); return f; };
    festschmuck(g);
    const D = FIGUREN.ehrendame, P = FIGUREN.page;
    const neu = setze({ ...FIGUREN.heidekoenigin, kopfschmuck: null }, 0, 0.3, 0), alt = setze(FIGUREN.vorgaengerin, -0.5, -0.02, Math.atan2(0.5, 0.32));
    const damen = [setze(D, -1.35, -0.3, 0.35), setze({ ...D, haar: '#cf9d55', haarDunkel: '#bd8a45', frisur: 'knoten', augen: '#4f7a5c' }, -2.15, 0.15, 0.55), setze({ ...D, haut: '#c98f66', haar: '#2c1c17', haarDunkel: '#231511', frisur: 'zopf' }, 1.35, -0.3, -0.35), setze({ ...D, haar: '#a4522f', haarDunkel: '#8f4427', frisur: 'offen', augen: '#5a7f6a' }, 2.15, 0.15, -0.55)];
    const pagen = [setze(P, -1.35, 1.15, 0.75), setze({ ...P, haut: '#eebf9b', haar: '#c98a4a', haarDunkel: '#b67a3e', frisur: 'zoepfe', haelt: 'strauss', haltung: 'strauss' }, 1.35, 1.15, -0.75)];
    const krone = kopfschmuck('heidekrone', stoff, FEIN), K = neu.userData.teile, A = alt.userData.teile; K.kopf.add(krone);
    const regen = bluetenregen(g, 6, 4.4, 4.2, 7);
    return (t) => {
      const setzt = stufe(t, 1, 2.6), los = stufe(t, 2.8, 3.8), auf = stufe(t, 3.3, 4.8), froh = stufe(t, 4.8, 5.4) * (1 - stufe(t, 11.4, 12.4)), winkt = stufe(t, 4.8, 5.6);
      neu.position.y = -0.24 * (1 - auf);                          // im Knicks, das Kleid verdeckt die Beine
      K.kopf.rotation.x = 0.16 * (1 - auf); K.kopf.rotation.z = froh * 0.05 * Math.sin(t * 2.2); krone.position.y = 0.13 * (1 - setzt);
      K.armL.rotation.z = -0.75 * (1 - winkt) + froh * (0.12 + 0.24 * Math.sin(t * 8)); K.armL.rotation.x = 0.35 * (1 - winkt);
      alt.rotation.x = 0; alt.position.set(-0.5 - los * 0.2, 0, -0.02 - los * 0.12); A.kopf.rotation.x = 0.2 * (1 - los);
      for (const a of [A.armL, A.armR]) a.rotation.x = setzt * 0.3 + los * 1.05;
      damen.forEach((d, i) => { d.position.y = froh * 0.07 * Math.abs(Math.sin(t * 3.4 + i * 0.8)); d.userData.teile.kopf.rotation.z = froh * 0.06 * Math.sin(t * 2 + i); });
      pagen.forEach((p, i) => { p.position.y = froh * 0.13 * Math.abs(Math.sin(t * 4.6 + i * 1.3)); });
      regen(t - 4.6);
    };
  },
}];

/** Schaut bei jedem Bild, ob ein Ereignis in der Nähe ist. */
export class Ereignisse {
  constructor({ scene, welt, kamera, leinwand, ruhig, beiNeu }) { Object.assign(this, { scene, welt, kamera, leinwand, ruhig, beiNeu, liste: EREIGNISSE.map((e) => ({ e, t: 0, spielt: false, gesehen: false })), strahl: new THREE.Raycaster() }); }

  stelleAuf(q) {
    const { e } = q, o = [...this.welt.kacheln.values()].find((k) => k.gruppe && Math.abs(e.x - k.t.x) <= 500 && Math.abs(e.z - k.t.z) <= 500); if (!o) return;
    const h = this.welt.hoehe(e.x, e.z), g = q.g = new THREE.Group();
    this.scene.updateMatrixWorld(); this.strahl.set(new THREE.Vector3(e.x, h + 40, e.z), new THREE.Vector3(0, -1, 0));
    const t = o.haus && this.strahl.intersectObject(o.haus)[0];                                   // steht auf der Bühne, wenn dort eine ist
    g.position.set(e.x, Math.max(h, t ? t.point.y : h), e.z); g.rotation.y = e.r * Math.PI / 180;
    q.stelle = e.baue(g, this.stoff ||= puppenStoff()); g.traverse((m) => { m.userData.noAO = true; });
    const [a, b, c] = e.umkreis; q.kasten = new THREE.Box3(new THREE.Vector3(-a, 0, -c), new THREE.Vector3(a, b, c));
    if (this.ruhig) { q.t = e.dauer; q.gesehen = true; } q.stelle(q.t); this.scene.add(g); this.beiNeu();
  }

  /** true, solange sich etwas bewegt und neu gezeichnet werden muss. */
  schritt(jetzt) {
    const p = this.kamera.position; let lebt = false; const dt = Math.min(0.1, (jetzt - (this.zuletzt || jetzt)) / 1000); this.zuletzt = jetzt;
    for (const q of this.liste) {
      const d = Math.hypot(p.x - q.e.x, p.z - q.e.z, p.y - (q.g ? q.g.position.y : this.welt.hoehe(q.e.x, q.e.z))), da = d < SICHTBAR && this.welt.sicht.haus;
      if (da && !q.g) this.stelleAuf(q); if (!q.g) continue;
      if (q.g.visible !== da) { q.g.visible = da; this.beiNeu(); }
      if (da && !q.gesehen && d < SPIELT && !this.welt.laden) this.spiele(q);
      if (!q.spielt || !da) continue;
      q.t = Math.min(q.e.dauer, q.t + dt); q.stelle(q.t); lebt = true; if (q.t >= q.e.dauer) { q.spielt = false; this.beiNeu(); }
    }
    return lebt;
  }

  /** Liegt die Stelle an einem Ereignis? */
  an(x, z) { return this.liste.some((q) => q.g?.visible && Math.hypot(x - q.e.x, z - q.e.z) < 12); }

  spiele(q) { q.gesehen = true; if (this.ruhig) return; q.t = 0; q.spielt = true; }

  /** Ereignis unter dem Mauszeiger oder Finger. */
  bei(x, y) {
    const r = this.leinwand.getBoundingClientRect(); this.strahl.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), this.kamera);
    return this.liste.find((q) => { if (!q.g?.visible) return false; q.g.updateWorldMatrix(true, false); return this.strahl.ray.clone().applyMatrix4(q.g.matrixWorld.clone().invert()).intersectsBox(q.kasten); });
  }
}
