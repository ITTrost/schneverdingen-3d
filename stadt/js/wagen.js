// Der Wagen des Fahrmodus: Karosserie aus Formen, dazu Staub, Reifenspuren und Schatten.
import * as THREE from 'three';

const RAD = 0.32, ACHSE = [1.3, -1.28], SPUR = 0.76;

/** Glatte Normalen, an Kanten über `winkel` bleibt es scharf. */
function glatt(g, winkel = 0.6) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, F = [], N = new Float32Array(n * 3), nach = new Map(), v = [0, 1, 2].map(() => new THREE.Vector3()), k = (i) => [0, 1, 2].map((a) => Math.round(p.array[i * 3 + a] * 2000)).join();
  for (let i = 0; i < n; i += 3) {
    v.forEach((q, j) => q.fromBufferAttribute(p, i + j)); const f = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])); F.push(f);
    for (let j = 0; j < 3; j++) { const s = k(i + j); if (!nach.has(s)) nach.set(s, []); nach.get(s).push(f); }
  }
  const c = Math.cos(winkel), e = F.map((f) => f.clone().normalize()), index = new Map(F.map((f, i) => [f, e[i]]));
  for (let i = 0; i < n; i++) { const m = e[Math.floor(i / 3)], s = new THREE.Vector3(); for (const f of nach.get(k(i))) if (index.get(f).dot(m) > c) s.add(f); s.normalize().toArray(N, i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
const linie = (P, weit = 0.18) => P.flatMap(([a, b], i) => { const [c, d] = P[(i + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / weit)); return Array.from({ length: n }, (_, k) => new THREE.Vector2(a + (c - a) * k / n, b + (d - b) * k / n)); });
/** Seitenriss [z, y] quer zur Fahrtrichtung ausziehen; breite(z, y) = halbe Wagenbreite an dieser Stelle. */
function riss(P, breite, rund = 0.06) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: 2 - 2 * rund, bevelEnabled: true, bevelThickness: rund, bevelSize: rund, bevelOffset: -rund, bevelSegments: 3, steps: 1, curveSegments: 1 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i), x = -(p.getZ(i) - (1 - rund)); p.setXYZ(i, x * breite(z, y), y, z); }
  g.deleteAttribute('uv'); return g;
}

const bauch = (z, y) => 0.87 * (1 - 0.13 * Math.max(0, (Math.abs(z) - 1.05) / 1.05) ** 2) * (1 - 0.07 * Math.max(0, (y - 0.6) / 0.38) ** 2);
const kabine = (z, y) => 0.83 - 0.2 * Math.max(0, (y - 0.88) / 0.56);

export class Wagen {
  constructor() {
    const G = this.gruppe = new THREE.Group(), K = this.karosse = new THREE.Group(); G.add(K);
    const S = this.stoff = {
      lack: new THREE.MeshStandardMaterial({ color: '#7b2f78', roughness: 0.24, metalness: 0.4 }), glas: new THREE.MeshStandardMaterial({ color: '#0b0f13', roughness: 0.06, metalness: 0.2 }),
      dunkel: new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.75 }), chrom: new THREE.MeshStandardMaterial({ color: '#c3c7ca', roughness: 0.3, metalness: 0.75 }),
      vorn: new THREE.MeshStandardMaterial({ color: '#e9eef0', roughness: 0.15, emissive: '#fff3d6', emissiveIntensity: 0.15 }), hinten: new THREE.MeshStandardMaterial({ color: '#8e1214', roughness: 0.3, emissive: '#ff1a10', emissiveIntensity: 0.12 }),
    };
    const dazu = (g, m, e = K) => { const n = new THREE.Mesh(g, m); n.receiveShadow = true; e.add(n); return n; };
    const kiste = (b, h, t, x, y, z, m, dreh) => { const n = dazu(new THREE.BoxGeometry(b, h, t), m); n.position.set(x, y, z); if (dreh) n.rotation.set(...dreh); return n; };

    // Unterbau mit Radhäusern
    const bogen = (m) => Array.from({ length: 13 }, (_, i) => { const w = Math.PI * (1 - i / 12); return [m + Math.cos(w) * 0.385, 0.3 + Math.sin(w) * 0.385]; });
    const U = [[-1.98, 0.24], ...bogen(ACHSE[1]), ...bogen(ACHSE[0]), [1.98, 0.24], [2.07, 0.42], [2.06, 0.62], [1.96, 0.76], [1.5, 0.86], [1.02, 0.93], [0, 0.96], [-1.7, 0.99], [-2.02, 0.95], [-2.07, 0.7], [-2.05, 0.4]];
    dazu(glatt(riss(linie(U), bauch)), S.lack);
    kiste(1.5, 0.5, 0.9, 0, 0.45, ACHSE[0], S.dunkel); kiste(1.5, 0.5, 0.9, 0, 0.45, ACHSE[1], S.dunkel);
    // Kabine: dunkles Glas, darüber Dach und Säulen in Wagenfarbe
    dazu(glatt(riss(linie([[-1.88, 0.9], [1.08, 0.88], [0.34, 1.4], [-0.3, 1.465], [-1.15, 1.45], [-1.62, 1.22]]), kabine, 0.05)), S.glas);
    dazu(glatt(riss(linie([[-1.24, 1.42], [0.28, 1.41], [0.2, 1.45], [-0.3, 1.49], [-1.12, 1.475], [-1.34, 1.43]], 0.12), (z, y) => kabine(z, y) + 0.015, 0.025)), S.lack);
    const flaeche = (P) => { const a = []; for (const s of [1, -1]) for (let i = 1; i < P.length - 1; i++) { const t = [P[0], P[i], P[i + 1]].map(([z, y]) => [s * (kabine(z, y) + 0.012), y, z]); a.push(...(s > 0 ? t : t.reverse()).flat()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
    S.blech = S.lack.clone(); S.blech.side = THREE.DoubleSide;
    for (const P of [[[1.1, 0.9], [1.0, 0.9], [0.28, 1.41], [0.38, 1.41]], [[-0.24, 0.92], [-0.34, 0.92], [-0.36, 1.43], [-0.26, 1.43]], [[-1.2, 0.92], [-1.9, 0.92], [-1.64, 1.24], [-1.2, 1.45], [-1.02, 1.45]], [[1.1, 0.89], [-1.9, 0.89], [-1.9, 0.945], [1.05, 0.93]]]) dazu(flaeche(P), S.blech);
    // Schweller, Stoßfänger, Grill, Leuchten, Kennzeichen, Spiegel, Türfugen
    kiste(1.62, 0.1, 1.72, 0, 0.23, 0.01, S.dunkel); kiste(1.36, 0.17, 0.1, 0, 0.36, 2.03, S.dunkel); kiste(1.36, 0.17, 0.1, 0, 0.36, -2.03, S.dunkel); kiste(0.78, 0.09, 0.08, 0, 0.62, 2.04, S.dunkel);
    for (const s of [1, -1]) {
      const l = dazu(new THREE.SphereGeometry(1, 14, 10), S.vorn); l.scale.set(0.2, 0.085, 0.13); l.position.set(s * 0.6, 0.66, 1.94); l.rotation.y = s * 0.25;
      kiste(0.2, 0.24, 0.12, s * 0.64, 0.79, -2.03, S.hinten, [0, s * 0.16, 0]);
      const sp = dazu(new THREE.SphereGeometry(1, 10, 8), S.lack); sp.scale.set(0.11, 0.075, 0.06); sp.position.set(s * 0.95, 0.98, 0.78);
      for (const z of [0.9, -0.3, -1.05]) kiste(0.012, 0.5, 0.012, s * 0.872, 0.66, z, S.dunkel);
      for (const z of [-0.14, -0.9]) kiste(0.02, 0.028, 0.15, s * 0.868, 0.82, z, S.chrom);
    }
    const schild = document.createElement('canvas'); schild.width = 260; schild.height = 56; const c = schild.getContext('2d');
    c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 260, 56); c.fillStyle = '#1d3f94'; c.fillRect(0, 0, 24, 56); c.fillStyle = '#111'; c.font = '700 42px "Arial Narrow", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HK · SV 3D', 142, 30);
    const bild = new THREE.CanvasTexture(schild); bild.colorSpace = THREE.SRGBColorSpace; const ks = new THREE.MeshStandardMaterial({ map: bild, roughness: 0.6 });
    for (const s of [1, -1]) { const k = dazu(new THREE.PlaneGeometry(0.52, 0.112), ks); k.position.set(0, s > 0 ? 0.47 : 0.58, s * 2.095); if (s < 0) k.rotation.y = Math.PI; }

    // Räder
    this.raeder = [];
    const reifen = new THREE.CylinderGeometry(RAD, RAD, 0.2, 26); reifen.rotateZ(Math.PI / 2); const felge = new THREE.CylinderGeometry(0.205, 0.205, 0.206, 20); felge.rotateZ(Math.PI / 2);
    for (const z of ACHSE) for (const s of [1, -1]) {
      const h = new THREE.Group(), d = new THREE.Group(); h.position.set(s * SPUR, RAD, z); h.add(d); G.add(h); dazu(reifen, S.dunkel, d); dazu(felge, S.dunkel, d);
      for (let i = 0; i < 5; i++) { const sp = dazu(new THREE.BoxGeometry(0.215, 0.055, 0.2), S.chrom, d), w = i * Math.PI * 0.4; sp.position.set(0, Math.cos(w) * 0.1, Math.sin(w) * 0.1); sp.rotation.x = w + Math.PI / 2; }
      const r = dazu(new THREE.TorusGeometry(0.2, 0.014, 6, 24), S.chrom, d); r.rotation.y = Math.PI / 2; r.position.x = s * 0.1;
      this.raeder.push({ h, d, lenkt: z > 0 });
    }

    // Schatten: Umriss des Wagens in Sonnenrichtung auf den Boden gelegt, dazu ein weicher Fleck
    this.ecken = [[0.85, 0.3, 2.0], [0.85, 0.9, 1.0], [0.85, 0.96, -1.9], [0.85, 0.3, -2.03], [0.62, 1.44, 0.25], [0.62, 1.47, -1.2]].flatMap(([x, y, z]) => [[x, y, z], [-x, y, z]]).map((p) => new THREE.Vector3(...p));
    const boden = (o) => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10, ...o });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3)); sg.setIndex(Array.from({ length: 12 }, (_, i) => [0, i + 1, i + 2]).flat());
    this.wurf = new THREE.Mesh(sg, boden({ opacity: 0.45, side: THREE.DoubleSide }));
    const f = document.createElement('canvas'); f.width = f.height = 64; const q = f.getContext('2d'), v = q.createRadialGradient(32, 32, 6, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(0.55, '#999'); v.addColorStop(1, '#000'); q.fillStyle = v; q.fillRect(0, 0, 64, 64);
    const fg = new THREE.PlaneGeometry(2.5, 5); fg.rotateX(-Math.PI / 2); this.fleck = new THREE.Mesh(fg, boden({ opacity: 0.62, alphaMap: new THREE.CanvasTexture(f) }));
    for (const m of [this.wurf, this.fleck]) { m.renderOrder = 2; m.frustumCulled = false; m.userData.noAO = true; }
  }

  /** Bodenschatten nachführen; boden(x, z) liefert die Höhe, licht zeigt zur Sonne. */
  schatten(boden, licht, stark, hoch) {
    const G = this.gruppe, g0 = boden(G.position.x, G.position.z), v = new THREE.Vector3(), P = [], t = Math.min(2.6, 1 / Math.max(0.05, licht.y));
    for (const e of this.ecken) { v.copy(e).applyMatrix4(G.matrixWorld); const l = Math.max(0, v.y - g0) * t; P.push([v.x - licht.x * l, v.z - licht.z * l]); }
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const halb = (L) => { const h = []; for (const p of L) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const H = [...halb(P), ...halb([...P].reverse())], a = this.wurf.geometry.attributes.position; H.forEach(([x, z], i) => a.setXYZ(i, x, boden(x, z) + 0.075, z)); a.needsUpdate = true;
    this.wurf.geometry.setDrawRange(0, Math.max(0, H.length - 2) * 3); this.wurf.material.opacity = 0.5 * stark; this.wurf.visible = stark > 0.02;
    this.fleck.position.set(G.position.x, g0 + 0.07, G.position.z); this.fleck.quaternion.copy(G.quaternion); this.fleck.material.opacity = 0.62 * Math.max(0, 1 - hoch * 0.7);
  }

  weg() { for (const w of [this.gruppe, this.wurf, this.fleck]) { w.parent?.remove(w); w.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.alphaMap?.dispose(); m.material?.dispose(); }); } }
}

/** Staub, Reifenrauch, Blätter und Splitter: ein Punktfeld, das im Kreis überschrieben wird. */
export class Wolke {
  constructor(n = 260) {
    this.n = n; this.i = 0; this.T = Array.from({ length: n }, () => ({ t: 1, d: 1 }));
    const g = new THREE.BufferGeometry(); for (const [k, z] of [['position', 3], ['farbe', 4], ['gross', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * z), z).setUsage(THREE.DynamicDrawUsage));
    this.stoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { hoch: { value: 800 }, hell: { value: 1 } },
      vertexShader: 'attribute vec4 farbe;attribute float gross;varying vec4 vF;uniform float hoch;void main(){vF=farbe;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=gross*hoch/max(.5,-p.z);}',
      fragmentShader: 'varying vec4 vF;uniform float hell;void main(){float d=length(gl_PointCoord-.5)*2.;float a=vF.a*(1.-smoothstep(vF.a>.95?.7:.1,1.,d));if(a<.01)discard;gl_FragColor=vec4(vF.rgb*hell,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.netz = new THREE.Points(g, this.stoff); this.netz.frustumCulled = false; this.netz.userData.noAO = true; this.netz.renderOrder = 5;
  }
  /** art: 'staub' | 'rauch' | 'blatt' | 'splitter' */
  neu(art, x, y, z, vx = 0, vy = 0, vz = 0) {
    const r = Math.random, fest = art === 'blatt' || art === 'splitter', q = this.T[this.i]; this.i = (this.i + 1) % this.n;
    Object.assign(q, { t: 0, d: fest ? 1.1 + r() * 0.7 : 0.7 + r() * 0.6, x, y, z, vx: vx + (r() - 0.5) * (fest ? 4 : 1.2), vy: vy + r() * (fest ? 4 : 0.9), vz: vz + (r() - 0.5) * (fest ? 4 : 1.2), fest,
      g: art === 'blatt' ? 0.09 + r() * 0.08 : fest ? 0.05 + r() * 0.05 : 0.5 + r() * 0.4, f: art === 'blatt' ? [0.06 + r() * 0.05, 0.14 + r() * 0.08, 0.03] : fest ? [0.5, 0.48, 0.44] : art === 'staub' ? [0.4, 0.33, 0.24] : [0.62, 0.62, 0.64], a: fest ? 1 : art === 'staub' ? 0.3 : 0.36 });
  }
  schritt(dt, hell, hoch) {
    const A = this.netz.geometry.attributes; this.stoff.uniforms.hell.value = hell; this.stoff.uniforms.hoch.value = hoch; let da = false;
    this.T.forEach((q, i) => {
      if (q.t >= q.d) { A.gross.array[i] = 0; return; } da = true; q.t += dt; const k = Math.min(1, q.t / q.d);
      if (q.fest) q.vy -= 9.8 * dt; else { q.vx *= 1 - 2 * dt; q.vz *= 1 - 2 * dt; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; A.position.setXYZ(i, q.x, q.y, q.z); A.farbe.setXYZW(i, ...q.f, q.fest ? (k < 0.9 ? 1 : 0) : q.a * (1 - k)); A.gross.array[i] = q.g * (q.fest ? 1 : 1 + k * 2.4);
    });
    this.netz.visible = da; for (const k in A) A[k].needsUpdate = true; return da;
  }
}

/** Reifenspuren als Band kurzer Vierecke. */
export class Spuren {
  constructor(n = 900) {
    this.n = n; this.i = 0; this.alt = [null, null]; const g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p);
    g.setIndex(Array.from({ length: n }, (_, i) => [0, 2, 1, 1, 2, 3].map((k) => i * 4 + k)).flat());
    this.netz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    this.netz.frustumCulled = false; this.netz.userData.noAO = true; this.netz.renderOrder = 2;
  }
  /** rad 0/1; links und rechts sind die Kanten der Lauffläche [x, y, z]; null beendet die Spur. */
  zieh(rad, l, r) {
    const a = this.alt[rad]; if (!l) { this.alt[rad] = null; return; }
    if (a && Math.hypot(l[0] - a[0][0], l[2] - a[0][2]) < 0.25) return;
    if (a) { this.p.array.set([...a[0], ...a[1], ...l, ...r], this.i * 12); this.p.needsUpdate = true; this.i = (this.i + 1) % this.n; }
    this.alt[rad] = [l, r];
  }
}
