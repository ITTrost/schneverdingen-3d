import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const V = new URL(import.meta.url).searchParams.get('v') || 'dev';
const [{ Himmel }, { stoffe }, { Welt }] = await Promise.all(['himmel', 'stoffe', 'welt'].map((n) => import(`./${n}.js?v=${V}`)));

const $ = (id) => document.getElementById(id);
const frage = new URLSearchParams(location.search);
const handy = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600;
const melde = (t) => { $('stand').textContent = t; $('stand').hidden = !t; };

// Reichweiten in Metern je Gerät
const STUFEN = {
  hoch: { reichweite: 3000, bildnah: 1300, bild: 2048, fenster: 420, scheiben: 1700, baumnah: 200, baummittel: 1100, baumfern: 3000, schatten: 4096, ao: true, dpr: 2 },
  handy: { reichweite: 1700, bildnah: 550, bild: 1024, fenster: 240, scheiben: 900, baumnah: 90, baummittel: 450, baumfern: 1800, schatten: 2048, ao: false, dpr: 1.5 },
};
const stufe = { ...STUFEN[frage.get('stufe')] || STUFEN[handy ? 'handy' : 'hoch'] };

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: !stufe.ao, powerPreference: 'high-performance' });
} catch (e) {
  melde('Dein Browser kann hier keine 3D-Grafik anzeigen. Bitte die Hardwarebeschleunigung einschalten oder einen anderen Browser nehmen.');
  throw e;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.84;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('szene').append(renderer.domElement);

const scene = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(42, 1, 1, 40000);
const S = stoffe(renderer);
const himmel = new Himmel(renderer, scene);
const welt = new Welt(scene, renderer, S, stufe);

const steuer = new MapControls(kamera, renderer.domElement);
Object.assign(steuer, { enableDamping: true, dampingFactor: 0.09, minDistance: 14, maxDistance: 9000, maxPolarAngle: 1.5, zoomToCursor: !handy, zoomSpeed: 1.1 });
steuer.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

// ---------------------------------------------------------------- Bildaufbau
let composer = null, ao = null;
if (stufe.ao) {
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, kamera));
  ao = new GTAOPass(scene, kamera, 1, 1);
  ao.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.4, thickness: 2, scale: 1.2, samples: 16, screenSpaceRadius: false });
  ao.blendIntensity = 0.8;
  // eigener Normalen-Durchgang: Laub, Wege und Kleinteile bleiben außen vor (Laub würde sonst schwarz)
  const farbe = new THREE.Color();
  ao._renderOverride = (r, _m, ziel) => {
    const alt = [], weg = [];
    scene.traverseVisible((o) => { if (!o.isMesh) return; if (o.userData.noAO) weg.push(o); else { alt.push([o, o.material]); o.material = S.nBasis; } });
    weg.forEach((o) => { o.visible = false; });
    r.getClearColor(farbe); const a = r.getClearAlpha();
    r.setRenderTarget(ziel); r.setClearColor(0x7777ff, 1); r.clear(); r.render(scene, kamera); r.setClearColor(farbe, a);
    weg.forEach((o) => { o.visible = true; }); alt.forEach(([o, m]) => { o.material = m; });
  };
  composer.addPass(ao);
  composer.addPass(new OutputPass());
}

let dpr = Math.min(devicePixelRatio, stufe.dpr);
function groesse() {
  const w = innerWidth, h = innerHeight;
  kamera.aspect = w / h; kamera.fov = w < h ? 55 : 42; kamera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr); renderer.setSize(w, h);
  if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
  schmutzig = 3;
}

// ---------------------------------------------------------------- Ansichten
/** Länge/Breite in Szenenkoordinaten (UTM 32, Mittelmeridian 9°). */
function ort(lon, lat) {
  const a = 6378137, f = 1 / 298.257222101, k0 = 0.9996, n = f / (2 - f), r = Math.PI / 180, e = Math.sqrt(f * (2 - f));
  const p = lat * r, l = (lon - 9) * r, A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64);
  const t = Math.sinh(Math.atanh(Math.sin(p)) - e * Math.atanh(e * Math.sin(p)));
  const x = Math.atan2(t, Math.cos(l)), y = Math.atanh(Math.sin(l) / Math.sqrt(1 + t * t));
  const al = [n / 2 - 2 / 3 * n * n + 5 / 16 * n ** 3, 13 / 48 * n * n - 3 / 5 * n ** 3, 61 / 240 * n ** 3];
  let X = x, Y = y;
  al.forEach((c, i) => { const j = 2 * (i + 1); X += c * Math.sin(j * x) * Math.cosh(j * y); Y += c * Math.cos(j * x) * Math.sinh(j * y); });
  return [500000 + k0 * A * Y - welt.idx.ursprung[0], welt.idx.ursprung[1] - k0 * A * X];
}
// Ziel (x, z), Entfernung, Blickrichtung (0 = nach Norden, 90 = nach Osten), Neigung über dem Horizont
const ANSICHTEN = {
  uebersicht: { x: -60, z: 60, d: 1050, blick: 20, neigung: 30 },
  ort: { x: -30, z: 105, d: 400, blick: 6, neigung: 23 },
  innenstadt: { x: -20, z: -45, d: 175, blick: 325, neigung: 21 },
  strasse: { x: 52, z: 136, d: 42, blick: 326, neigung: 3 },
};
let flug = null;
function lage({ x, z, d, blick, neigung }) {
  const b = blick * Math.PI / 180, n = neigung * Math.PI / 180, ziel = new THREE.Vector3(x, welt.hoehe(x, z) + 3, z);
  const von = new THREE.Vector3(x - Math.sin(b) * Math.cos(n) * d, 0, z + Math.cos(b) * Math.cos(n) * d);
  von.y = Math.max(ziel.y + Math.sin(n) * d, welt.hoehe(von.x, von.z) + 2);
  return { ziel, von };
}
function fliege(a, sofort) {
  const e = lage(a);
  if (sofort || matchMedia('(prefers-reduced-motion: reduce)').matches) { steuer.target.copy(e.ziel); kamera.position.copy(e.von); flug = null; } else {
    const weit = kamera.position.distanceTo(e.von);
    flug = { a, z0: steuer.target.clone(), v0: kamera.position.clone(), t0: performance.now(), dauer: Math.min(4500, 1100 + weit * 0.9), bogen: Math.min(900, Math.max(0, weit - 500) * 0.25) };
  }
  schmutzig = 3;
}

const gelaendeZiel = new THREE.Vector3();
function bewege(jetzt) {
  if (flug) {
    const t = Math.min(1, (jetzt - flug.t0) / flug.dauer), s = t * t * t * (t * (t * 6 - 15) + 10), e = lage(flug.a);
    steuer.target.lerpVectors(flug.z0, e.ziel, s); kamera.position.lerpVectors(flug.v0, e.von, s); kamera.position.y += Math.sin(Math.PI * s) * flug.bogen;
    if (t === 1) flug = null;
    kamera.lookAt(steuer.target);
    return true;
  }
  const vorher = kamera.matrixWorld.elements.slice();
  const g = welt.grenzen, z = steuer.target, x0 = z.x, z0 = z.z;
  z.x = THREE.MathUtils.clamp(z.x, g.x0, g.x1); z.z = THREE.MathUtils.clamp(z.z, g.z0, g.z1);
  kamera.position.x += z.x - x0; kamera.position.z += z.z - z0;
  const dy = (welt.hoehe(z.x, z.z) + 3 - z.y) * 0.25;              // Blickpunkt folgt dem Gelände
  if (Math.abs(dy) > 0.004) { z.y += dy; kamera.position.y += dy; }
  steuer.update();
  const unten = welt.hoehe(kamera.position.x, kamera.position.z) + 1.7;
  if (kamera.position.y < unten) { kamera.position.y = unten; kamera.lookAt(z); }
  kamera.updateMatrixWorld();
  return kamera.matrixWorld.elements.some((v, i) => Math.abs(v - vorher[i]) > 1e-4);
}

// ---------------------------------------------------------------- Schleife: nur zeichnen, wenn sich etwas ändert
let schmutzig = 3, letzte = 0, langsam = 0, gemessen = 0, ladend = true, gezeichnet = 0, dauer = 0, nachBild = false;
function zeichne() {
  const d = kamera.position.distanceTo(steuer.target);
  const boden = Math.max(1, kamera.position.y - welt.hoehe(kamera.position.x, kamera.position.z));
  kamera.near = THREE.MathUtils.clamp(Math.min(boden, d) * 0.12, 0.4, 60); kamera.updateProjectionMatrix();
  scene.fog.near = 1500 + d * 1.5; scene.fog.far = 14000 + d * 3;
  himmel.schatten(steuer.target, d, neuGeladen); neuGeladen = false;
  if (composer) { ao.enabled = !aoAus && d < 2600; composer.render(); } else renderer.render(scene, kamera);
}
let neuGeladen = false, aoAus = false;
function schritt(jetzt) {
  requestAnimationFrame(schritt);
  const dt = jetzt - letzte; letzte = jetzt;
  if (nachBild) { dauer = dt; nachBild = false; }
  const bewegt = bewege(jetzt);
  welt.aktualisiere(kamera, steuer.target);
  const warten = welt.offen + welt.laden;
  // Während des Ladens nicht nach jeder Kachel zeichnen, sonst ruckelt es auf schwachen Geräten
  if (welt.neu && (!warten || bewegt || jetzt - gezeichnet > Math.max(250, dauer * 4))) { welt.neu = false; neuGeladen = true; schmutzig = Math.max(schmutzig, 1); }
  if (ladend !== warten > 0) { ladend = warten > 0; document.body.classList.toggle('laedt', ladend); if (!ladend) melde(''); }
  if (bewegt) schmutzig = Math.max(schmutzig, 2);
  if (!schmutzig) return;
  schmutzig--;
  zeichne();
  gezeichnet = jetzt; nachBild = true;
  // zu langsam? erst feiner Schatten in den Ecken aus, dann Auflösung herunter
  if (bewegt && !ladend && dt < 400) {
    gemessen++; if (dt > 34) langsam++;
    if (gemessen >= 45) {
      if (langsam > 25) { if (composer && !aoAus) { aoAus = true; ao.enabled = false; } else if (dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.8); groesse(); } else if (stufe.reichweite > 1000) { for (const k of ['reichweite', 'baummittel', 'baumfern', 'scheiben']) stufe[k] *= 0.75; } }
      gemessen = langsam = 0;
    }
  }
}

try {
  melde('Schneverdingen wird geladen …');
  await welt.start();
  himmel.schattenGroesse(stufe.schatten);
  himmel.uhrzeit(+frage.get('zeit') || 15.3);
  S.u.nacht.value = himmel.nacht;
  groesse();
  const p = (frage.get('blick') || '').split(',').map(Number);
  fliege(p.length === 5 && p.every(Number.isFinite) ? { x: p[0], z: p[1], d: p[2], blick: p[3], neigung: p[4] } : ANSICHTEN.ort, true);
  addEventListener('resize', groesse);
  for (const e of ['pointerdown', 'wheel']) renderer.domElement.addEventListener(e, () => { flug = null; document.body.classList.add('bewegt'); }, { passive: true });
  renderer.domElement.addEventListener('webglcontextlost', () => melde('Die Grafik wurde unterbrochen. Bitte die Seite neu laden.'));
  document.querySelectorAll('[data-ansicht]').forEach((b) => b.addEventListener('click', () => fliege(ANSICHTEN[b.dataset.ansicht])));
  const orte = await (await fetch(`../data/places.json?v=${V}`)).json(), wahl = $('orte');
  for (const [i, o] of orte.entries()) {
    const [x, z] = ort(o.lon, o.lat), g = welt.grenzen;
    if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue;
    wahl.append(new Option(o.name, i));
  }
  wahl.addEventListener('change', () => { const o = orte[wahl.value]; if (!o) return; const [x, z] = ort(o.lon, o.lat); fliege({ x, z, d: THREE.MathUtils.clamp(260 * 2 ** (17.5 - o.zoom), 150, 1400), blick: 15, neigung: 28 }); });
  requestAnimationFrame(schritt);
  window.stadt = { welt, kamera, steuer, renderer, himmel, scene, fliege, ort, stufe, stand: () => ({ offen: welt.offen, laden: welt.laden, kacheln: welt.kacheln.size, info: renderer.info.render, dpr, aoAus }) };
} catch (e) {
  console.error(e);
  melde('Die Stadt konnte nicht geladen werden. Bitte prüfe die Verbindung und lade die Seite neu.');
}
