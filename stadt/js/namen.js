// Beschriftungen: Ortsteile, Straßen, Geschäfte und Einrichtungen auf einer 2D-Ebene über der Szene.
import * as THREE from 'three';

const WEIT_POI = [1900, 800, 420, 210], WEIT_ORT = [25000, 8000, 4500];

export class Namen {
  constructor(eltern, welt, daten) {
    Object.assign(this, { welt, daten, an: true, bus: false, treffer: [] });
    this.c = document.createElement('canvas'); this.c.className = 'namen'; this.c.setAttribute('aria-hidden', 'true');
    eltern.append(this.c); this.g = this.c.getContext('2d');
    this.breite = new Map();
    this.v = new THREE.Vector3();
  }

  groesse(w, h) {
    this.w = w; this.h = h; this.dpr = Math.min(2, devicePixelRatio);
    this.c.width = w * this.dpr; this.c.height = h * this.dpr; this.c.style.width = `${w}px`; this.c.style.height = `${h}px`;
  }

  px(x, y, z) {
    this.v.set(x, y, z).project(this.kamera);
    return this.v.z > 1 || this.v.z < -1 ? null : [(this.v.x + 1) * this.w / 2, (1 - this.v.y) * this.h / 2];
  }

  misst(font, t) {
    const k = font + t; let b = this.breite.get(k);
    if (b === undefined) { this.g.font = font; b = this.g.measureText(t).width; this.breite.set(k, b); }
    return b;
  }

  zeichne(kamera, ziel) {
    const { g, w, h } = this; this.kamera = kamera; this.treffer = [];
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, w, h);
    if (!this.an && !this.bus) return;
    const p = kamera.position, belegt = [], hoehe = (x, z) => this.welt.hoehe(x, z);
    const frei = (x0, y0, x1, y1) => {
      if (x1 < 0 || y1 < 0 || x0 > w || y0 > h || belegt.some((b) => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1])) return false;
      belegt.push([x0 - 4, y0 - 3, x1 + 4, y1 + 3]); return true;
    };
    const text = (t, x, y, font, dick) => { g.font = font; g.lineJoin = 'round'; g.lineWidth = dick; g.strokeStyle = 'rgba(18,24,20,.72)'; g.strokeText(t, x, y); g.fillStyle = '#fff'; g.fillText(t, x, y); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const hoch = Math.max(5, p.y - hoehe(p.x, p.z)), d0 = p.distanceTo(ziel);

    if (this.an && !this.fahrt) for (const [name, r, x, z] of this.daten.orte.slice().sort((a, b) => a[1] - b[1])) {
      const d = Math.hypot(x - p.x, z - p.z, hoch);
      if (d > WEIT_ORT[r] || d < (r ? 350 : 1300)) continue;
      const q = this.px(x, hoehe(x, z) + 25 + d * 0.02, z); if (!q) continue;
      const s = r === 0 ? 24 : r === 1 ? 17 : 14, font = `700 ${s}px Bitter, Georgia, serif`, b = this.misst(font, name) / 2;
      if (frei(q[0] - b, q[1] - s / 2, q[0] + b, q[1] + s / 2)) text(name, q[0], q[1], font, 4);
    }
    // Geschäfte und Einrichtungen, nah zuerst
    const nah = [];
    for (const o of this.daten.poi) {
      const [, gruppe, r, x, z] = o, bus = gruppe === 0;
      if (bus ? !(this.bus || (this.an && r === 0)) : !this.an) continue;
      const d = Math.hypot(x - p.x, z - p.z, hoch * 0.8);
      if (d < (bus && this.bus ? 2500 : WEIT_POI[r]) * (this.fahrt ? 0.3 : 1)) nah.push([r * 260 + d, o, d]);
    }
    nah.sort((a, b) => a[0] - b[0]);
    const font = '600 13px "Source Sans 3", "Segoe UI", system-ui, sans-serif';
    let zahl = 0;
    for (const [, o, d] of nah) {
      if (zahl > (this.fahrt ? 7 : 32)) break;
      const [name, gruppe, , x, z, hh] = o, y = hoehe(x, z), q = this.px(x, y + hh + 3 + d * 0.012, z), u = q && this.px(x, y + hh * 0.85, z);
      if (!q || !u) continue;
      const b = this.misst(font, name) / 2;
      if (!frei(q[0] - b - 2, q[1] - 9, q[0] + b + 2, q[1] + 9)) continue;
      zahl++;
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(q[0], q[1] + 9); g.lineTo(u[0], u[1]); g.stroke();
      g.fillStyle = gruppe === 0 ? '#2b3a67' : '#8d3f8a'; g.beginPath(); g.arc(u[0], u[1], 3.4, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.stroke();
      text(name, q[0], q[1], font, 3.4);
      this.treffer.push({ box: [q[0] - b - 4, q[1] - 11, q[0] + b + 4, q[1] + 11], o });
    }
    // Straßennamen liegen in Fahrtrichtung auf der Straße; bei flachem Blick würden sie durch Häuser scheinen
    if (this.an && hoch / d0 > 0.17 && d0 < 1300) for (const st of this.daten.strassen) {
      for (let i = 1; i < st.length; i += 3) {
        const x = st[i], z = st[i + 1], d = Math.hypot(x - p.x, z - p.z, hoch);
        if (d > Math.min(900, d0 * 1.7 + 80)) continue;
        const k = st[i + 2] * Math.PI / 180, l = 14, y = hoehe(x, z) + 0.5;
        const m = this.px(x, y, z), a = m && this.px(x - Math.cos(k) * l, y, z - Math.sin(k) * l), b = a && this.px(x + Math.cos(k) * l, y, z + Math.sin(k) * l);
        if (!b) continue;
        const dx = b[0] - a[0], dy = b[1] - a[1], lang = Math.hypot(dx, dy), s = '600 12.5px "Source Sans 3", "Segoe UI", system-ui, sans-serif', t = this.misst(s, st[0]);
        if (lang * 5 < t) continue;
        let w0 = Math.atan2(dy, dx); if (Math.abs(w0) > Math.PI / 2) w0 += Math.PI;
        const bx = Math.abs(Math.cos(w0)) * t / 2 + 6, by = Math.abs(Math.sin(w0)) * t / 2 + 6;
        if (!frei(m[0] - bx, m[1] - by, m[0] + bx, m[1] + by)) continue;
        g.save(); g.translate(m[0], m[1]); g.rotate(w0); text(st[0], 0, 0, s, 3); g.restore();
      }
    }
  }

  bei(x, y) { return this.treffer.find(({ box: b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3])?.o; }
}
