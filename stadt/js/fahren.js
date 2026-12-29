// Fahrmodus: Fahrphysik, Zusammenstöße, Kamera, Anzeige und Steuerung (Tastatur, Gamepad, Touch).
import * as THREE from 'three';
import { Hindernisse } from './hindernisse.js';
import { Wagen, Wolke, Spuren } from './wagen.js';
import { stelle } from './parken.js';

const TAKT = 1 / 120, RADIUS = 0.92, KREISE = [1.22, 0, -1.2], VOLL = 38, G = 20;
const { clamp, lerp } = THREE.MathUtils;
const zu = (rate, dt) => 1 - Math.exp(-rate * dt);
const RATHAUS = [0, 18];
const TASTEN = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'bremse', ArrowDown: 'bremse', KeyA: 'links', ArrowLeft: 'links', KeyD: 'rechts', ArrowRight: 'rechts', Space: 'hand' };

/** Benannte Straßen: Name an einer Stelle, nächster Straßenpunkt mit Richtung. */
class Strassen {
  constructor(daten) {
    this.S = []; this.Z = new Map();
    for (const [name, ...linien] of daten) for (const l of linien) {
      let x = l[0], z = l[1];
      for (let i = 2; i < l.length; i += 2) {
        const s = { name, x0: x, z0: z, x1: x += l[i], z1: z += l[i + 1] }; this.S.push(s);
        for (let a = Math.floor((Math.min(s.x0, s.x1) - 16) / 50); a <= Math.floor((Math.max(s.x0, s.x1) + 16) / 50); a++) for (let b = Math.floor((Math.min(s.z0, s.z1) - 16) / 50); b <= Math.floor((Math.max(s.z0, s.z1) + 16) / 50); b++) { const k = a + ',' + b; if (!this.Z.has(k)) this.Z.set(k, []); this.Z.get(k).push(s); }
      }
    }
  }
  static ab(s, x, z) { const dx = s.x1 - s.x0, dz = s.z1 - s.z0, t = clamp(((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = s.x0 + dx * t, pz = s.z0 + dz * t; return { d: Math.hypot(x - px, z - pz), x: px, z: pz, s }; }
  name(x, z, bisher) {
    let b = null, alt = 99; for (const s of this.Z.get(Math.floor(x / 50) + ',' + Math.floor(z / 50)) || []) { const q = Strassen.ab(s, x, z); if (s.name === bisher) alt = Math.min(alt, q.d); if (!b || q.d < b.d) b = q; }
    return alt < 14 && alt < b.d + 4 ? bisher : b?.d < 14 ? b.s.name : '';
  }
  naechste(x, z) { let b = null; for (const s of this.S) { if (Math.hypot(s.x1 - s.x0, s.z1 - s.z0) < 6) continue; const q = Strassen.ab(s, x, z); if (!b || q.d < b.d) b = q; } return b; }
}

export async function fahrmodus({ welt, scene, kamera, steuer, renderer, himmel, url, ruhig, melde, schattenNeu, beiEnde }) {
  const strassen = new Strassen(await (await fetch(url('strassen.json'))).json());
  const hind = new Hindernisse(welt), leinwand = renderer.domElement, finger = matchMedia('(pointer: coarse)').matches;
  let wagen, wolke, spuren, lampe = null, faellt = [], an = false, bereit = false, art = 0;
  // Fahrzustand: w = Blickrichtung (0 = Süden), v = Geschwindigkeit in Metern je Sekunde
  const A = { x: 0, y: 0, z: 0, w: 0, vx: 0, vy: 0, vz: 0, dreh: 0, lenk: 0, luft: false, tempo: 0, quer: 0, rutscht: false, nick: 0, roll: 0, rad: 0, stoss: 0, belag: null, normal: new THREE.Vector3(0, 1, 0) };
  const K = { w: 0, d: 6.8, y: 0, umsehen: 0, hoch: 0, frei: 0, wackel: 0, fov: 56 };
  const taste = {}, touch = {}; let gamepad = {}, rest = 0, zuletzt = 0, name = '', namenZeit = 0, zeitlos = 0;

  // ------------------------------------------------------------ Anzeige
  const hud = document.createElement('div'); hud.className = 'fahrt'; hud.hidden = true;
  const winkel = (v) => (-130 + v / 160 * 260) * Math.PI / 180, punkt = (v, r) => `${(80 + Math.sin(winkel(v)) * r).toFixed(1)} ${(80 - Math.cos(winkel(v)) * r).toFixed(1)}`;
  const striche = Array.from({ length: 17 }, (_, i) => `<path d="M${punkt(i * 10, 70)}L${punkt(i * 10, i % 2 ? 65 : 60)}"/>`).join(''), zahlen = Array.from({ length: 9 }, (_, i) => { const [x, y] = punkt(i * 20, 47).split(' '); return `<text x="${x}" y="${y}">${i * 20}</text>`; }).join('');
  hud.innerHTML = `
    <div class="f-karte"><canvas aria-hidden="true"></canvas><p class="f-schild" aria-live="polite" hidden></p></div>
    <div class="f-tacho" role="img" aria-label="Tacho"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="78"/><g class="s">${striche}</g><g class="z">${zahlen}</g><path class="n" d="M78.6 92L80 18L81.4 92Z"/><circle class="k" cx="80" cy="80" r="6"/></svg><p><b>0</b><span>km/h</span></p></div>
    <div class="f-knoepfe panel"><button type="button" data-t="kamera">Kamera<kbd>C</kbd></button><button type="button" data-t="neu">Auf die Straße<kbd>R</kbd></button><button type="button" data-t="ende">Aussteigen<kbd>Esc</kbd></button></div>
    <p class="f-hilfe panel"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> oder Pfeiltasten: fahren</span><span><kbd>Leertaste</kbd> Handbremse: driften</span><span>Maus ziehen: umsehen</span></p>
    <div class="f-touch"><div><button type="button" data-h="links" aria-label="Links lenken"><svg viewBox="0 0 24 24"><path d="M16 4 6 12l10 8z"/></svg></button><button type="button" data-h="rechts" aria-label="Rechts lenken"><svg viewBox="0 0 24 24"><path d="m8 4 10 8-10 8z"/></svg></button></div>
      <div><button type="button" data-h="hand" class="klein">Drift</button><button type="button" data-h="bremse">Bremse</button><button type="button" data-h="gas" class="gas">Gas</button></div></div>`;
  document.body.append(hud);
  const $ = (s) => hud.querySelector(s), schild = $('.f-schild'), nadel = $('.n'), zahl = $('.f-tacho b'), karte = $('canvas'), kg = karte.getContext('2d');
  hud.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { b.blur(); ({ kamera: wechsel, neu: aufStrasse, ende: aussteigen })[b.dataset.t](); }));
  hud.querySelectorAll('[data-h]').forEach((b) => {
    const h = b.dataset.h;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); touch[h] = 1; b.classList.add('an'); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { touch[h] = 0; b.classList.remove('an'); });
  });
  hud.addEventListener('contextmenu', (e) => e.preventDefault());

  // ------------------------------------------------------------ Eingaben
  const los = () => { for (const k in taste) taste[k] = 0; };
  addEventListener('blur', los);
  addEventListener('keydown', (e) => {
    if (!an || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = TASTEN[e.code]; if (t) { taste[t] = 1; e.preventDefault(); return; }
    if (e.repeat) return;
    if (e.code === 'KeyC') wechsel(); else if (e.code === 'KeyR') aufStrasse(); else if (e.code === 'Escape') aussteigen();
  });
  addEventListener('keyup', (e) => { const t = TASTEN[e.code]; if (t) taste[t] = 0; });
  let zieht = null;
  leinwand.addEventListener('pointerdown', (e) => { if (an) zieht = [e.pointerId, e.clientX, e.clientY]; });
  addEventListener('pointermove', (e) => { if (!an || !zieht || e.pointerId !== zieht[0]) return; K.umsehen -= (e.clientX - zieht[1]) * 0.006; K.hoch = clamp(K.hoch + (e.clientY - zieht[2]) * 0.003, -0.15, 0.7); zieht = [e.pointerId, e.clientX, e.clientY]; K.frei = 1.6; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (zieht?.[0] === e.pointerId) zieht = null; });
  function liesGamepad() {
    const p = [...(navigator.getGamepads?.() || [])].find((q) => q?.connected && q.mapping === 'standard'), alt = gamepad; gamepad = {}; if (!p) return;
    const b = (i) => p.buttons[i]?.value || 0, tot = (v) => (Math.abs(v) < 0.12 ? 0 : v);
    gamepad = { lenk: tot(p.axes[0]) || b(15) - b(14), gas: b(7), bremse: b(6), hand: b(0) || b(1), c: b(3) > 0.5, r: b(8) > 0.5, e: b(9) > 0.5 };
    const rx = tot(p.axes[2] || 0); if (rx) { K.umsehen = lerp(K.umsehen, -rx * 2.6, 0.12); K.frei = 0.3; }
    if (gamepad.c && !alt.c) wechsel(); if (gamepad.r && !alt.r) aufStrasse(); if (gamepad.e && !alt.e) aussteigen();
  }
  const ein = (k) => Math.max(taste[k] || 0, touch[k] || 0, gamepad[k] || 0);

  // ------------------------------------------------------------ Aufstellen
  function stelleAuf(x, z, w) {
    Object.assign(A, { x, z, w, y: hind.boden(x, z), vx: 0, vy: 0, vz: 0, dreh: 0, lenk: 0, luft: false, stoss: 0, nick: 0, roll: 0 });
    Object.assign(K, { w, umsehen: 0, hoch: 0, wackel: 0, y: A.y }); spuren?.zieh(0); spuren?.zieh(1); rest = 0; zeitlos = 0;
  }
  /** Auf die rechte Spur der nächsten Straße, möglichst in Blickrichtung. */
  function spur(x, z, w) {
    const q = strassen.naechste(x, z); if (!q) return [x, z, w];
    let u = Math.atan2(q.s.x1 - q.s.x0, q.s.z1 - q.s.z0); if (Math.cos(u - w) < 0) u += Math.PI;
    return [q.x - Math.cos(u) * 1.6, q.z + Math.sin(u) * 1.6, u];
  }
  function aufStrasse() { if (bereit) stelleAuf(...spur(A.x, A.z, A.w)); }
  function wechsel() { art = (art + 1) % 3; K.umsehen = K.hoch = 0; }

  function einsteigen(x, z, w) {
    if (an) return; an = true; bereit = false; zuletzt = 0; hud.hidden = false; document.body.classList.add('faehrt'); document.activeElement?.blur?.();
    wagen = new Wagen(); wolke = new Wolke(); spuren = new Spuren(); scene.add(wagen.gruppe, wagen.wurf, wagen.fleck, wolke.netz, spuren.netz);
    if (himmel.nacht > 0.3) { lampe = new THREE.SpotLight('#ffe9c4', 1100, 95, 0.6, 0.75, 1.5); lampe.position.set(0, 1.1, 1.6); lampe.target.position.set(0, -0.2, 16); wagen.karosse.add(lampe, lampe.target); }
    const g = welt.grenzen; if (!(x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1)) [x, z] = RATHAUS;
    stelleAuf(...spur(x, z, w)); steuer.enabled = false; melde('Das Auto wird bereitgestellt …');
    $('.f-hilfe').classList.remove('weg');
  }
  function aussteigen() {
    if (!an) return; an = bereit = false; hud.hidden = true; document.body.classList.remove('faehrt'); los(); for (const k in touch) touch[k] = 0; zieht = null;
    wagen.weg(); for (const m of [wolke.netz, spuren.netz, ...faellt.map((f) => f.m)]) { scene.remove(m); if (!m.userData.geteilt) m.geometry.dispose(); m.material.dispose(); }
    faellt = []; lampe?.dispose(); lampe = null; steuer.enabled = true; melde(''); schattenNeu();
    beiEnde({ x: A.x, z: A.z, blick: (Math.atan2(Math.sin(A.w), -Math.cos(A.w)) * 180 / Math.PI + 360) % 360 });
  }

  // ------------------------------------------------------------ Zusammenstöße
  /** Stoß am Wagenkreis `off` mit Normale n (vom Hindernis weg) und Eindringtiefe. gegen = Geschwindigkeit des Hindernisses. */
  function stoss(off, nx, nz, tief, { federn = 0.22, masse = 1, gx = 0, gz = 0 } = {}) {
    A.x += nx * tief * masse; A.z += nz * tief * masse;
    const cx = Math.cos(A.w), sx = Math.sin(A.w), vx = A.vx + A.dreh * off * cx - gx, vz = A.vz - A.dreh * off * sx - gz, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
    const j = -(1 + federn) * vn * masse; A.vx += nx * j; A.vz += nz * j;
    const t = vx * -nz + vz * nx; A.vx += nz * t * 0.025; A.vz -= nx * t * 0.025;      // Schrammen bremst ein wenig
    A.dreh = clamp(A.dreh + j * (nx * cx - nz * sx) * off * 0.16, -4, 4);
    return -vn;
  }
  const abstand = (q, x, z) => { if (q.x !== undefined) return [x - q.x, z - q.z]; const dx = q.x1 - q.x0, dz = q.z1 - q.z0, t = clamp(((x - q.x0) * dx + (z - q.z0) * dz) / (dx * dx + dz * dz || 1), 0, 1); return [x - q.x0 - dx * t, z - q.z0 - dz * t, t]; };

  function pralle() {
    let hart = 0;
    for (const off of KREISE) {
      const v = Math.hypot(A.vx, A.vz); let x = A.x + Math.sin(A.w) * off, z = A.z + Math.cos(A.w) * off;
      for (const q of hind.bei(x, z)) {
        if (q.um) continue;
        const [dx, dz, t] = abstand(q, x, z), d = Math.hypot(dx, dz), r = RADIUS + (q.a === 'hecke' ? 0.3 : q.r || 0); if (d >= r || d < 1e-5) continue;
        if (q.a === 'hecke') { platt(q, t, v); continue; }
        if (q.a === 'laterne' && v > 4) { faelle(q); A.vx *= 0.86; A.vz *= 0.86; K.wackel = Math.max(K.wackel, 0.3); continue; }
        const h = stoss(off, dx / d, dz / d, r - d); if (h > 3) splitter(x - dx / d * RADIUS, z - dz / d * RADIUS, h);
        hart = Math.max(hart, h); x = A.x + Math.sin(A.w) * off; z = A.z + Math.cos(A.w) * off;
      }
      hart = Math.max(hart, schiebe(off));
    }
    if (hart > 2) { A.stoss = Math.max(A.stoss, Math.min(1, hart / 14)); K.wackel = Math.max(K.wackel, Math.min(1, hart / 16)); }
  }
  function splitter(x, z, h) { for (let i = 0; i < Math.min(14, h); i++) wolke.neu('splitter', x, A.y + 0.6, z, A.vx * 0.3, 1, A.vz * 0.3); }

  /** Hecke unter dem Wagen flach drücken. */
  function platt(q, t, v) {
    const s = q.H.o, p = s.hecken?.geometry.attributes.position, m = t * q.n; if (!p) return;
    for (let i = Math.max(0, Math.floor(m - 1.1)); i <= Math.min(q.n, Math.ceil(m + 1.1)); i++) {
      if (q.platt[i]) continue; q.platt[i] = 1;
      const x = q.x0 + (q.x1 - q.x0) * i / q.n, z = q.z0 + (q.z1 - q.z0) * i / q.n, g = hind.boden(x, z) - s.yref, o = q.o0 + i * 7;
      for (let k = o; k < o + 7; k++) p.setY(k, g + (p.getY(k) - g) * 0.16);
      p.addUpdateRange(o * 3, 21); p.needsUpdate = true;
      if (v > 1) { A.vx *= 0.955; A.vz *= 0.955; for (let k = 0; k < 9; k++) wolke.neu('blatt', x, g + s.yref + Math.random() * q.h, z, A.vx * 0.5, 1.2, A.vz * 0.5); K.wackel = Math.max(K.wackel, 0.12); }
    }
  }
  /** Laterne umfahren: aus der Reihe nehmen und als einzelnes Stück kippen lassen. */
  function faelle(q) {
    q.um = true; const { P, D, netze } = q.o.laternen, w = P[q.i * 4 + 3] / 32767 * Math.PI;
    for (const m of netze) { const a = m.geometry.attributes.iD; a.array[q.i * 4] = a.array[q.i * 4 + 1] = 0; a.needsUpdate = true; } D[q.i * 4] = 0;
    const m = new THREE.Mesh(welt.laterne, new THREE.MeshStandardMaterial({ color: '#8d9496', roughness: 0.7 })); m.userData.geteilt = m.userData.noAO = true; m.position.set(q.x, hind.boden(q.x, q.z), q.z);
    const l = Math.hypot(A.vx, A.vz) || 1; scene.add(m); faellt.push({ m, w, t: 0.12, om: Math.min(3, l * 0.16), achse: new THREE.Vector3(A.vz / l, 0, -A.vx / l) }); splitter(q.x, q.z, 8);
  }
  /** Geparkte Autos lassen sich wegschieben. */
  function schiebe(off) {
    let hart = 0; const H = hind.kachel(A.x, A.z);
    for (const p of H?.autos || []) {
      if (Math.abs(p.x - A.x) > 5 || Math.abs(p.z - A.z) > 5) continue;
      for (const po of [1.15, -1.15]) {
        const x = A.x + Math.sin(A.w) * off, z = A.z + Math.cos(A.w) * off, px = p.x + Math.sin(p.w) * po, pz = p.z + Math.cos(p.w) * po, dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), r = RADIUS + 0.86; if (d >= r || d < 1e-5) continue;
        const nx = dx / d, nz = dz / d; p.x -= nx * (r - d) * 0.5; p.z -= nz * (r - d) * 0.5; p.wach = true;
        const h = stoss(off, nx, nz, r - d, { masse: 0.5, federn: 0.15, gx: p.vx, gz: p.vz }); if (!h) continue;
        p.vx -= nx * h * 0.575; p.vz -= nz * h * 0.575; p.dreh -= h * (nx * Math.cos(p.w) - nz * Math.sin(p.w)) * po * 0.16; if (h > 3) splitter(x - nx, z - nz, h); hart = Math.max(hart, h * 0.8);
      }
    }
    return hart;
  }
  function autos(dt) {
    for (const H of hind.kacheln.values()) for (const p of H.autos || []) {
      if (!p.wach) continue; const v = Math.hypot(p.vx, p.vz), b = Math.max(0, 1 - 7 * dt / (v || 1)); p.vx *= b; p.vz *= b; p.dreh *= Math.exp(-3 * dt); p.x += p.vx * dt; p.z += p.vz * dt; p.w += p.dreh * dt;
      for (const po of [1.15, -1.15]) { const x = p.x + Math.sin(p.w) * po, z = p.z + Math.cos(p.w) * po; for (const q of hind.bei(x, z)) { if (q.um || q.a === 'hecke') continue; const [dx, dz] = abstand(q, x, z), d = Math.hypot(dx, dz), r = 0.86 + (q.r || 0); if (d < r && d > 1e-5) { p.x += dx / d * (r - d); p.z += dz / d * (r - d); const n = (p.vx * dx + p.vz * dz) / d; if (n < 0) { p.vx -= dx / d * n * 1.2; p.vz -= dz / d * n * 1.2; } } } }
      if (v < 0.05 && Math.abs(p.dreh) < 0.03) { p.wach = false; schattenNeu(); }
      stelle(p.o, p.i, p, welt); const n = p.o.autos.netz; n.instanceMatrix.needsUpdate = true; n.boundingSphere = null;
    }
  }

  // ------------------------------------------------------------ Fahrphysik in festem Takt
  function takt(h) {
    const fx = Math.sin(A.w), fz = Math.cos(A.w), b = A.belag = hind.belag(A.x, A.z);
    let vor = A.vx * fx + A.vz * fz, quer = A.vx * fz - A.vz * fx;                          // quer: nach links positiv
    const gas = ein('gas'), br = ein('bremse'), hand = ein('hand') > 0.5, tempo = Math.hypot(A.vx, A.vz);
    const soll = clamp((ein('links') ? 1 : 0) - (ein('rechts') ? 1 : 0) - (gamepad.lenk || 0), -1, 1);
    A.lenk += clamp(soll - A.lenk, -h * (soll ? 3.6 : 6), h * (soll ? 3.6 : 6));
    if (!A.luft) {
      const alt = vor, steig = (hind.boden(A.x + fx, A.z + fz) - hind.boden(A.x - fx, A.z - fz)) / 2;
      if (gas && vor > -0.5) vor += gas * 8.2 * Math.max(0, 1 - (vor / b.v) ** 2) * (0.55 + 0.45 * b.haft) * h; else if (gas) vor += 13 * h;
      if (br && vor > 0.4) vor = Math.max(0, vor - br * 15 * b.haft * h); else if (br && !gas) vor = Math.max(-9, vor - br * 5 * h);
      if (hand) vor -= Math.sign(vor) * Math.min(Math.abs(vor), 5.5 * h);
      const bremst = (b.roll + 0.012 * Math.abs(vor)) * (gas || (br && vor < 0) ? 0.35 : 1) + Math.max(0, Math.abs(vor) - b.v) * 1.1; vor -= Math.sign(vor) * Math.min(Math.abs(vor), bremst * h);
      if (Math.abs(vor) > 0.3 || gas || br) vor -= clamp(steig, -0.5, 0.5) * 4.5 * h;       // bergab schneller, bergauf zäher; im Stand steht der Wagen
      // Seitenhalt: bis zur Haftgrenze lenkt der Wagen, darüber rutscht er
      const halt = (hand ? 5 : A.rutscht ? 10 : 24) * b.haft, dq = clamp(-quer, -halt * h, halt * h); quer += dq;
      if (hand && Math.abs(vor) > 6 || Math.abs(quer) > 3.2) A.rutscht = true; else if (Math.abs(quer) < 0.9) A.rutscht = false;
      A.vx = fx * vor + fz * quer; A.vz = fz * vor - fx * quer;
      const winkelMax = lerp(0.62, 0.085, clamp(Math.abs(vor) / 30, 0, 1) ** 0.55), grenze = 12.5 * (0.45 + 0.55 * b.haft) / Math.max(4, Math.abs(vor));
      const ziel = clamp(vor * Math.tan(A.lenk * winkelMax) / 2.58, -grenze, grenze) * (hand ? 1.75 : A.rutscht ? 1.25 : 1); A.dreh += (ziel - A.dreh) * zu(A.stoss > 0.05 ? 3.5 : hand ? 6 : 11, h);
      A.ax = (vor - alt) / h; A.aq = A.dreh * vor;
    } else A.ax = A.aq = 0;
    A.x += A.vx * h; A.z += A.vz * h; A.w += A.dreh * h; A.tempo = vor; A.quer = quer; A.stoss = Math.max(0, A.stoss - h * 1.6);
    const g = welt.grenzen; for (const [k, v, u, o] of [['x', 'vx', g.x0, g.x1], ['z', 'vz', g.z0, g.z1]]) if (A[k] < u + 5 || A[k] > o - 5) { A[k] = clamp(A[k], u + 5, o - 5); A[v] = 0; }
    if (tempo > 0.02 || hind.kachel(A.x, A.z)?.autos?.length) pralle();
    // Bodenhaftung und Sprünge über Kuppen
    const boden = hind.boden(A.x, A.z), steigt = (boden - (A.boden ?? boden)) / h; A.boden = boden;
    if (A.luft) { A.vy -= G * h; A.y += A.vy * h; if (A.y <= boden) { const auf = steigt - A.vy; A.y = boden; A.luft = false; A.vy = steigt; if (auf > 3) { K.wackel = Math.max(K.wackel, Math.min(0.7, auf / 14)); A.feder = -Math.min(0.12, auf * 0.014); } } } else if (A.vy - steigt > 1.25 && tempo > 9) { A.luft = true; A.vy -= G * h; A.y += A.vy * h; } else { A.y = boden; A.vy = clamp(steigt, -12, 12); }
  }

  // ------------------------------------------------------------ Bild: Wagen, Spuren, Kamera
  const V = (...a) => new THREE.Vector3(...a), q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  function setzeWagen(dt) {
    const fx = Math.sin(A.w), fz = Math.cos(A.w), h = (a, s) => hind.boden(A.x + fx * a + fz * s, A.z + fz * a - fx * s);
    if (!A.luft) { const n = V(-(h(0, 0.8) - h(0, -0.8)) / 1.6, 0, -(h(1.3, 0) - h(-1.3, 0)) / 2.6), w = V(fz * n.x + fx * n.z, 1, -fx * n.x + fz * n.z).normalize(); A.normal.lerp(w, zu(14, dt)).normalize(); }
    const vor = V(fx, 0, fz).projectOnPlane(A.normal).normalize(), links = V().crossVectors(A.normal, vor), Gr = wagen.gruppe;
    Gr.position.set(A.x, A.y + (A.luft ? 0 : 0.055), A.z); Gr.quaternion.slerp(q1.setFromRotationMatrix(m4.makeBasis(links, A.normal, vor)), dt ? zu(30, dt) : 1);
    A.nick += (clamp(-(A.ax || 0) * 0.0042, -0.05, 0.06) - A.nick) * zu(7, dt); A.roll += (clamp((A.aq || 0) * 0.0055, -0.085, 0.085) - A.roll) * zu(7, dt); A.feder = (A.feder || 0) * Math.exp(-6 * dt);
    wagen.karosse.rotation.set(A.nick, 0, A.roll); wagen.karosse.position.y = A.feder; A.rad += A.tempo / 0.32 * dt;
    for (const r of wagen.raeder) { r.d.rotation.x = A.rad; if (r.lenkt) r.h.rotation.y = A.lenk * lerp(0.55, 0.2, clamp(Math.abs(A.tempo) / 25, 0, 1)); }
    const nacht = himmel.nacht; wagen.stoff.hinten.emissiveIntensity = ein('bremse') || ein('hand') ? 2.4 : 0.12 + nacht * 0.7; wagen.stoff.vorn.emissiveIntensity = 0.15 + nacht * 3;
    Gr.updateMatrixWorld(true); wagen.schatten((x, z) => hind.boden(x, z), himmel.richtung, 1 - nacht * 0.75, A.y - hind.boden(A.x, A.z));
    // Reifenspuren und Rauch
    const zieht2 = !A.luft && Math.abs(A.quer) > 2.6 && A.belag?.haft === 1, staub = !A.luft && A.belag?.staub && Math.abs(A.tempo) > 5;
    [0.76, -0.76].forEach((s, i) => {
      const x = A.x - fx * 1.28 + fz * s, z = A.z - fz * 1.28 - fx * s, y = hind.boden(x, z), kante = (d) => { const a = x + fz * d, c = z - fx * d; return [a, hind.boden(a, c) + 0.08, c]; };
      if (zieht2) spuren.zieh(i, kante(0.09), kante(-0.09)); else spuren.zieh(i);
      if (dt && (zieht2 || staub) && Math.random() < dt * (zieht2 ? 26 : 18)) wolke.neu(zieht2 ? 'rauch' : 'staub', x, y + 0.2, z, A.vx * 0.12, 0.3, A.vz * 0.12);
    });
    if (dt && A.belag?.nass && Math.abs(A.tempo) > 0.5 && Math.random() < dt * 30) wolke.neu('rauch', A.x + (Math.random() - 0.5) * 2, A.y + 0.2, A.z, 0, 2, 0);
    for (const f of faellt) if (f.t < 1.5) { f.om += Math.sin(f.t) * 4.2 * dt; f.t += f.om * dt; if (f.t >= 1.5) { f.t = 1.5; schattenNeu(); } f.m.quaternion.setFromAxisAngle(f.achse, f.t).multiply(q1.setFromAxisAngle(V(0, 1, 0), f.w)); }
  }

  /** Freie Strecke von (x, z) in Richtung (dx, dz) bis zur nächsten Hauswand. */
  function sicht(x, z, dx, dz, weit) {
    let t = weit; const gesehen = new Set();
    for (let s = 0; s <= weit; s += 1) for (const q of hind.bei(x + dx * s, z + dz * s)) {
      if (q.a !== 'wand' || gesehen.has(q)) continue; gesehen.add(q);
      const ex = q.x1 - q.x0, ez = q.z1 - q.z0, n = dx * ez - dz * ex; if (Math.abs(n) < 1e-6) continue;
      const ax = q.x0 - x, az = q.z0 - z, u = (ax * ez - az * ex) / n, v = (ax * dz - az * dx) / n; if (u > 0 && u < t && v >= 0 && v <= 1) t = u;
    }
    return t;
  }
  function blicke(dt) {
    const tempo = Math.hypot(A.vx, A.vz), schnell = clamp(tempo / VOLL, 0, 1), hoch = innerWidth < innerHeight;
    if (K.frei > 0) { if (!zieht) K.frei -= dt; } else { K.umsehen *= Math.exp(-4 * dt); K.hoch *= Math.exp(-4 * dt); }
    // hinter dem Wagen; beim Driften halb in Fahrtrichtung
    let ziel = A.w; if (A.tempo > 3) { const f = Math.atan2(A.vx, A.vz); ziel += clamp(Math.atan2(Math.sin(f - A.w), Math.cos(f - A.w)), -0.9, 0.9) * 0.55; }
    K.w += Math.atan2(Math.sin(ziel - K.w), Math.cos(ziel - K.w)) * zu(4.2, dt); K.y += (A.y - K.y) * zu(A.luft ? 5 : 12, dt); K.wackel *= Math.exp(-5 * dt);
    const w = K.w + K.umsehen, fx = Math.sin(w), fz = Math.cos(w), r = ruhig ? 0 : K.wackel * 0.22, z = () => (Math.random() - 0.5) * r;
    if (art === 1) {
      const p = V(0, 1.2, 0.62).applyMatrix4(wagen.gruppe.matrixWorld), v = V(Math.sin(K.umsehen), -0.07 + K.hoch * -0.4, Math.cos(K.umsehen)).applyQuaternion(wagen.gruppe.quaternion);
      kamera.position.copy(p); kamera.up.set(0, 1, 0).lerp(A.normal, 0.5).normalize(); kamera.lookAt(p.add(v)); kamera.up.set(0, 1, 0);
    } else if (art === 2) {
      kamera.position.set(A.x - fx * 17, K.y + 40 + schnell * 14, A.z - fz * 17); kamera.lookAt(A.x + fx * 7, K.y, A.z + fz * 7);
    } else {
      const soll = (hoch ? 7.6 : 6.8) + schnell * 1.7, frei = sicht(A.x, A.z, -fx, -fz, soll + 0.7) - 0.7; K.d += (Math.max(1.6, Math.min(soll, frei)) - K.d) * (frei < K.d ? 1 : zu(3, dt));
      const auf = 2.4 + K.hoch * K.d + (soll - K.d) * 0.28, x = A.x - fx * K.d, zz = A.z - fz * K.d;
      kamera.position.set(x + z(), Math.max(K.y + auf, hind.boden(x, zz) + 0.9) + z(), zz + z()); kamera.lookAt(A.x + fx * 3.2, K.y + 1.15, A.z + fz * 3.2);
    }
    K.fov += ((hoch ? 72 : 56) + (ruhig ? 0 : schnell * 11) - K.fov) * zu(4, dt); kamera.fov = K.fov; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
    steuer.target.set(A.x, A.y + 1, A.z);
  }

  // ------------------------------------------------------------ Tacho, Stadtplan, Straßenschild
  function anzeige(jetzt) {
    const kmh = Math.round(Math.hypot(A.vx, A.vz) * 3.6); if (zahl.textContent !== String(kmh)) zahl.textContent = kmh;
    nadel.setAttribute('transform', `rotate(${(-130 + Math.min(165, kmh) / 160 * 260).toFixed(1)} 80 80)`);
    if (jetzt - namenZeit > 200) { namenZeit = jetzt; const n = strassen.name(A.x, A.z, name); if (n !== name) { name = n; schild.textContent = n; schild.hidden = !n; } }
    const b = karte.clientWidth, dpr = Math.min(2, devicePixelRatio); if (!b) return; if (karte.width !== Math.round(b * dpr)) karte.width = karte.height = Math.round(b * dpr);
    const m = b / (170 + clamp(Math.abs(A.tempo) / VOLL, 0, 1) * 150), g = kg;                     // Pixel je Meter
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#dbe2cb'; g.fillRect(0, 0, b, b); g.save(); g.translate(b / 2, b * 0.62); g.rotate(K.w + Math.PI); g.scale(m, m); g.translate(-A.x, -A.z); g.imageSmoothingQuality = 'high';
    for (const H of hind.kacheln.values()) if (H.karte) g.drawImage(H.karte, H.o.t.x - 500, H.o.t.z - 500); g.restore();
    g.save(); g.translate(b / 2, b * 0.62); g.rotate(K.w - A.w); g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4.5); g.lineTo(-7, 8); g.closePath(); g.fillStyle = '#7b2f78'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fill(); g.restore();
    const nx = Math.sin(K.w), nz = -Math.cos(K.w), r = b / 2 - 13, u = b / 2 - nx * r, v = b / 2 - nz * r;   // Norden am Rand
    g.beginPath(); g.arc(u, v, 9, 0, 7); g.fillStyle = 'rgba(31,36,33,.82)'; g.fill(); g.fillStyle = '#fff'; g.font = '700 11px "Source Sans 3", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', u, v + 0.5);
  }

  /** Einmal je Bild; true, solange gefahren wird. */
  function schritt(jetzt) {
    if (!an) return false;
    const dt = zuletzt ? clamp((jetzt - zuletzt) / 1000, 0, 0.1) : 0; zuletzt = jetzt;
    hind.pflege(A.x, A.z, bereit ? 4 : 30); for (const H of hind.kacheln.values()) if (H.fertig && !H.hatHecken) hind.hecken(H);
    if (!bereit) {
      if (hind.bereit(A.x, A.z, 60) || (zeitlos += dt) > 40) { bereit = true; stelleAuf(A.x, A.z, A.w); A.boden = undefined; setzeWagen(0); K.d = 6.8; melde(''); schattenNeu(); }
      wagen.gruppe.visible = bereit; if (!bereit) { K.y = A.y = welt.hoehe(A.x, A.z); blicke(0); return true; }
    }
    liesGamepad(); if (!an) return true;
    for (rest += dt; rest >= TAKT; rest -= TAKT) takt(TAKT);
    autos(dt); setzeWagen(dt); wolke.schritt(dt, 1 - himmel.nacht * 0.85, renderer.domElement.height / 2 / Math.tan(kamera.fov * Math.PI / 360)); blicke(dt); anzeige(jetzt);
    if (Math.hypot(A.vx, A.vz) > 6 && (zeitlos += dt) > 6) $('.f-hilfe').classList.add('weg');
    return true;
  }

  return { einsteigen, aussteigen, schritt, wagen: A, hind, strassen, finger, get an() { return an; }, get bereit() { return bereit; }, setze: (x, z, w) => { stelleAuf(x, z, w); A.boden = undefined; } };
}
