// Kartenebenen: einfärbbare Flächen, Linien über dem Gelände und die Schalter im Panel.
import * as THREE from 'three';
import { BBOX, overpass } from './../../js/config.js';
import { ort } from './geo.js';

const linienMaterial = (u, farbe, px, strich) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { farbe: { value: new THREE.Color(farbe) }, px: { value: px }, strich: { value: strich }, k: u },
  vertexShader: `attribute vec3 seite;uniform float px,k;varying float vL,vK;
    void main(){vec4 w=vec4(position,1.);float d=length(cameraPosition-w.xyz);w.xz+=seite.xy*max(1.2,px*.5*d*k);
      vec4 m=viewMatrix*w;m.xyz*=1.-min(.35,.045+4./d);vL=seite.z;vK=d*k;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform vec3 farbe;uniform float strich;varying float vL,vK;
    void main(){if(strich>0.&&fract(vL/max(18.,vK*22.))>strich)discard;gl_FragColor=vec4(farbe,.92);
      #include <colorspace_fragment>
    }`,
});

export class Ebenen {
  constructor({ scene, welt, stoffe, namen, daten, url, neuZeichnen }) {
    Object.assign(this, { scene, welt, stoffe, namen, daten, url, neuZeichnen });
    this.k = { value: 0.001 };                             // Meter je Bildpunkt und Meter Abstand
    this.netze = new Map();
  }

  /** Linienzüge (flache Differenzlisten in Metern) als Bänder über dem Gelände. */
  band(listen, farbe, px, strich = 0) {
    const P = [], S = [], I = [];
    for (const l of listen) {
      let x = 0, z = 0; const pt = [];
      for (let i = 0; i < l.length; i += 2) {
        const nx = x + l[i], nz = z + l[i + 1];
        if (i) { const m = Math.ceil(Math.hypot(l[i], l[i + 1]) / 30); for (let j = 1; j < m; j++) pt.push([x + l[i] * j / m, z + l[i + 1] * j / m]); }
        pt.push([nx, nz]); x = nx; z = nz;
      }
      let laenge = 0;
      pt.forEach(([a, b], i) => {
        const v = pt[Math.max(0, i - 1)], n = pt[Math.min(pt.length - 1, i + 1)], dx = n[0] - v[0], dz = n[1] - v[1], q = Math.hypot(dx, dz) || 1, y = this.welt.hoehe(a, b) + 1;
        if (i) laenge += Math.hypot(a - v[0], b - v[1]);
        const o = P.length / 3; P.push(a, y, b, a, y, b); S.push(-dz / q, dx / q, laenge, dz / q, -dx / q, laenge);
        if (i) I.push(o - 2, o - 1, o, o - 1, o + 1, o);
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('seite', new THREE.Float32BufferAttribute(S, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, linienMaterial(this.k, farbe, px, strich)); m.frustumCulled = false; m.renderOrder = 5; m.userData.noAO = true;
    return m;
  }

  linien(id, bauen, an) {
    let n = this.netze.get(id);
    if (an && !n) { n = new THREE.Group(); n.add(...bauen()); this.netze.set(id, n); this.scene.add(n); }
    if (n) n.visible = an;
  }

  async flaeche(kanal, an) {
    const u = this.stoffe.u;
    if (an && !this.maske) {
      this.maske = new THREE.TextureLoader().loadAsync(this.url('ebenen.png'));
      const t = await this.maske; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; u.maske.value = t;
    } else if (an) await this.maske;
    u.flaechen.value.setComponent(kanal, an ? 1 : 0);
  }

  liste() {
    const L = this.daten.linien, w = this.welt;
    return [
      { id: 'namen', name: 'Beschriftung', desc: 'Straßen, Orte, Geschäfte', swatch: 'linear-gradient(#fff 45%,#1f2421 45% 55%,#fff 55%)', an: true, tu: (an) => { this.namen.an = an; } },
      { id: 'haus', name: 'Gebäude', desc: 'Amtliches 3D-Modell', swatch: 'linear-gradient(135deg,#9a3f2b 50%,#efe9dc 50%)', an: true, tu: (an) => { w.sicht.haus = an; } },
      { id: 'baum', name: 'Bäume & Hecken', desc: 'Aus Messdaten und Luftbild', swatch: '#4f7a35', an: true, tu: (an) => { w.sicht.baum = an; } },
      { id: 'grenze', name: 'Gemeindegrenze', desc: 'Ganzes Stadtgebiet', swatch: '#8d3f8a', an: true, tu: (an) => this.linien('grenze', () => [this.band(L.grenze, '#a03d9c', 3.5, 0.7)], an) },
      { id: 'heide', name: 'Heideflächen', desc: 'Lila hervorheben', swatch: '#b04fb0', tu: (an) => this.flaeche(0, an) },
      { id: 'wald', name: 'Wald', desc: 'Grün hervorheben', swatch: '#2f8a4c', tu: (an) => this.flaeche(1, an) },
      { id: 'moor', name: 'Gewässer & Moore', desc: 'Blau hervorheben', swatch: '#3f86b0', tu: (an) => this.flaeche(2, an) },
      { id: 'schutz', name: 'Naturschutzgebiete', desc: 'Umrisse', swatch: 'repeating-linear-gradient(45deg,#35a052 0 3px,transparent 3px 6px)', tu: (an) => this.linien('schutz', () => [this.band(L.schutz, '#35a052', 3.5, 0.6)], an) },
      { id: 'hoehe', name: 'Höhenlinien', desc: 'Alle 5 m, kräftig alle 25 m', swatch: 'repeating-radial-gradient(circle,#7a5a3a 0 1px,#f3ead9 1px 5px)', tu: (an) => { this.stoffe.u.linien.value = an ? 1 : 0; } },
      { id: 'strassen', name: 'Straßen nach Typ', desc: 'Nach Wichtigkeit gefärbt', swatch: 'linear-gradient(90deg,#d9682b,#e8a020,#d6c22c,#dfe5df)',
        tu: (an) => this.linien('strassen', () => [['4', '#dfe5df', 1.6], ['3', '#d6c22c', 3], ['2', '#e8a020', 4], ['1', '#d9682b', 5], ['0', '#c2412d', 6]].filter(([k]) => L[k]?.length).map(([k, f, p]) => this.band(L[k], f, p)), an) },
      { id: 'bahn', name: 'Bahn & Bus', desc: 'Heidebahn und Haltestellen', swatch: '#2b3a67', tu: (an) => { this.namen.bus = an; this.linien('bahn', () => [this.band(L.bahn, '#3a55b0', 4.5)], an); } },
      { id: 'wandern', name: 'Wanderwege', desc: 'Markierte Routen und Pfade', swatch: '#d0492a', tu: (an) => { this.linien('pfade', () => [this.band(L['5'], '#e2a86a', 1.4, 0.6)], an); return this.routen(an); } },
    ];
  }

  async routen(an) {
    const g = this.netze.get('routen'); if (g) { g.visible = an; }
    if (!an) { this.status(''); return; }
    if (g || this.holt) { this.status(this.text || ''); return; }
    this.holt = true; this.status('Wanderrouten werden aus OpenStreetMap geladen …');
    const [w, s, e, n] = BBOX;
    try {
      const d = await overpass(`[out:json][timeout:40];relation["route"~"^(hiking|foot)$"](${s},${w},${n},${e});out tags geom;`, 45000);
      const R = d.elements.filter((r) => r.type === 'relation'), netze = [], namen = new Set(), G = this.welt.grenzen;
      for (const r of R) {
        const ls = [];
        for (const m of r.members || []) {
          if (m.type !== 'way' || !m.geometry) continue;
          let l = [], vx = 0, vz = 0;
          for (const q of m.geometry) {
            const [x, z] = q ? ort(q.lon, q.lat) : [1e9, 0];
            if (x < G.x0 || x > G.x1 || z < G.z0 || z > G.z1) { if (l.length > 2) ls.push(l); l = []; vx = vz = 0; continue; }
            l.push(x - vx, z - vz); vx = x; vz = z;
          }
          if (l.length > 2) ls.push(l);
        }
        if (ls.length) { namen.add(r.tags.name || r.tags.ref || 'Wanderweg'); netze.push(this.band(ls, /^#[0-9a-f]{6}$/i.test(r.tags.colour || '') ? r.tags.colour : '#d0492a', 4)); }
      }
      this.linien('routen', () => netze, this.an.get('wandern'));
      this.text = netze.length ? `${netze.length} markierte Routen, u. a. ${[...namen].slice(0, 3).join(', ')}.` : 'Keine markierten Routen gefunden, angezeigt werden Pfade und Feldwege.';
      if (this.an.get('wandern')) this.status(this.text);
    } catch {
      this.status('Markierte Routen sind gerade nicht abrufbar (OpenStreetMap-Dienst antwortet nicht). Pfade und Feldwege werden angezeigt. Zum erneuten Versuch die Ebene aus- und wieder einschalten.');
    }
    this.holt = false; this.neuZeichnen();
  }

  panel(feld, status) {
    this.status = (t) => { status.textContent = t; }; this.an = new Map();
    for (const e of this.liste()) {
      const z = document.createElement('label'); z.className = 'layer';
      z.innerHTML = `<span class="swatch" style="background:${e.swatch}"></span><span class="layer-name">${e.name}<small>${e.desc}</small></span><span class="switch"><input type="checkbox" id="ebene-${e.id}"${e.an ? ' checked' : ''}><span></span></span>`;
      const i = z.querySelector('input');
      const tu = async () => {
        this.an.set(e.id, i.checked);
        try { const p = e.tu(i.checked); this.neuZeichnen(); await p; } catch (x) { console.warn('Ebene', e.id, x); this.status('Diese Ebene konnte nicht geladen werden.'); i.checked = false; }
        this.neuZeichnen();
      };
      i.addEventListener('change', tu); feld.append(z); if (e.an) tu();
    }
  }
}
