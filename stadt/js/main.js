import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { reducedMotion } from '../../js/config.js';
import { initSearch } from '../../js/search.js';
import { initTour } from '../../js/tour.js';
import { formatTime } from '../../js/sun.js';
import { ort, grad } from './geo.js';
import { Himmel } from './himmel.js';
import { stoffe } from './stoffe.js';
import { Welt, url } from './welt.js';
import { Namen } from './namen.js';
import { Ebenen } from './ebenen.js';
import { initGebaeude } from './gebaeude.js';
import { initInfo } from './info.js';
import { Ereignisse } from './ereignisse.js';

const $ = (id) => document.getElementById(id);
const frage = new URLSearchParams(location.search);
const handy = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600;
const melde = (t) => { $('stand').textContent = t; $('stand').hidden = !t; };

// Reichweiten in Metern je Gerät
const STUFEN = {
  hoch: { reichweite: 3000, bildnah: 1300, bild: 2048, fenster: 420, scheiben: 1700, baumnah: 200, baummittel: 1100, baumfern: 3000, duenn: 1.7, kraut: 110, busch: 15, schatten: 4096, ao: true, dpr: 2 },
  handy: { reichweite: 1700, bildnah: 550, bild: 1024, fenster: 240, scheiben: 900, baumnah: 90, baummittel: 450, baumfern: 1800, duenn: 2.4, kraut: 60, busch: 9, schatten: 2048, ao: false, dpr: 1.5 },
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
    scene.traverseVisible((o) => { if (!o.isMesh && !o.isPoints) return; if (o.userData.noAO) weg.push(o); else { alt.push([o, o.material]); o.material = S.nBasis; } });
    weg.forEach((o) => { o.visible = false; });
    r.getClearColor(farbe); const a = r.getClearAlpha();
    r.setRenderTarget(ziel); r.setClearColor(0x7777ff, 1); r.clear(); r.render(scene, kamera); r.setClearColor(farbe, a);
    weg.forEach((o) => { o.visible = true; }); alt.forEach(([o, m]) => { o.material = m; });
  };
  composer.addPass(ao);
  composer.addPass(new OutputPass());
}

let namen = null, ebenen = null, rand = 0;
/** Bildmitte nach oben schieben, wenn unten ein Feld liegt (Tour). */
function setzeRand(px) { rand = px; if (px) kamera.setViewOffset(innerWidth, innerHeight, 0, px / 2, innerWidth, innerHeight); else kamera.clearViewOffset(); schmutzig = 3; }
let dpr = Math.min(devicePixelRatio, stufe.dpr);
function groesse() {
  const w = innerWidth, h = innerHeight;
  kamera.aspect = w / h; kamera.fov = w < h ? 55 : 42; kamera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr); renderer.setSize(w, h);
  if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
  namen?.groesse(w, h); setzeRand(rand);
  schmutzig = 3;
}

// ---------------------------------------------------------------- Ansichten
// Ziel (x, z), Entfernung, Blickrichtung (0 = nach Norden, 90 = nach Osten), Neigung über dem Horizont
const ANSICHTEN = {
  heide: { x: 3185, z: 955, d: 46, blick: 40, neigung: 11 },
  uebersicht: { x: -60, z: 60, d: 1050, blick: 20, neigung: 30 },
  ort: { x: -30, z: 105, d: 400, blick: 6, neigung: 23 },
  innenstadt: { x: 0, z: 18, d: 105, blick: 338, neigung: 20 },
  strasse: { x: 52, z: 136, d: 42, blick: 326, neigung: 3 },
};
let flug = null;
/** Blickpunkt über dem Boden: an einem Ereignis auf Augenhöhe der Figuren. */
const blickhoehe = (x, z) => welt.hoehe(x, z) + (ereignisse?.an(x, z) ? 1.3 : 3);
function lage({ x, z, d, blick, neigung }) {
  const b = blick * Math.PI / 180, n = neigung * Math.PI / 180, ziel = new THREE.Vector3(x, blickhoehe(x, z), z);
  const von = new THREE.Vector3(x - Math.sin(b) * Math.cos(n) * d, 0, z + Math.cos(b) * Math.cos(n) * d);
  von.y = Math.max(ziel.y + Math.sin(n) * d, welt.hoehe(von.x, von.z) + 2);
  return { ziel, von };
}
/** Aktuelle Ansicht in denselben Größen wie ANSICHTEN. */
function ansicht() {
  const v = kamera.position.clone().sub(steuer.target), d = v.length();
  return { x: steuer.target.x, z: steuer.target.z, d, blick: (Math.atan2(-v.x, v.z) * 180 / Math.PI + 360) % 360, neigung: Math.asin(Math.min(1, v.y / d)) * 180 / Math.PI };
}
function fliege(a, { dauer, linear, fertig } = {}) {
  const jetzt = ansicht(); a = { ...jetzt, ...a }; flug = null;
  if (dauer === 0 || (reducedMotion && !linear)) { const e = lage(a); steuer.target.copy(e.ziel); kamera.position.copy(e.von); kamera.lookAt(e.ziel); schmutzig = 3; if (fertig) setTimeout(fertig, 0); return; }
  const weit = Math.hypot(a.x - jetzt.x, a.z - jetzt.z);
  flug = { von: jetzt, a, linear, fertig, dreh: ((a.blick - jetzt.blick + 540) % 360) - 180, t0: performance.now(), dauer: dauer || Math.min(5200, 1300 + weit * 0.9 + Math.abs(a.d - jetzt.d)), hoch: Math.max(0, Math.min(1500, weit * 0.6) - Math.max(a.d, jetzt.d)) };
  schmutzig = 3;
}
function brichAb() { const f = flug; flug = null; f?.fertig?.(); }

let ereignisse = null;                                             // kleine Szenen zum Entdecken
let fahrt = null;                                                   // Fahrmodus, erst beim ersten Einsteigen geladen
function bewege(jetzt) {
  if (fahrt?.schritt(jetzt)) return true;
  if (flug) {
    const f = flug, t = Math.min(1, (jetzt - f.t0) / f.dauer), s = f.linear ? t : t * t * t * (t * (t * 6 - 15) + 10), m = (k) => f.von[k] + (f.a[k] - f.von[k]) * s;
    // Entfernung im Verhältnis ändern, auf langen Strecken zwischendurch höher fliegen
    const e = lage({ x: m('x'), z: m('z'), d: f.von.d * (f.a.d / f.von.d) ** s + Math.sin(Math.PI * s) * f.hoch, blick: f.von.blick + f.dreh * s, neigung: m('neigung') + Math.sin(Math.PI * s) * Math.min(20, f.hoch * 0.03) });
    steuer.target.copy(e.ziel); kamera.position.copy(e.von); kamera.lookAt(e.ziel); kamera.updateMatrixWorld();
    if (t === 1) brichAb();
    return true;
  }
  const vorher = kamera.matrixWorld.elements.slice();
  const g = welt.grenzen, z = steuer.target, x0 = z.x, z0 = z.z;
  z.x = THREE.MathUtils.clamp(z.x, g.x0, g.x1); z.z = THREE.MathUtils.clamp(z.z, g.z0, g.z1);
  kamera.position.x += z.x - x0; kamera.position.z += z.z - z0;
  const dy = (blickhoehe(z.x, z.z) - z.y) * 0.25;              // Blickpunkt folgt dem Gelände
  if (Math.abs(dy) > 0.004) { z.y += dy; kamera.position.y += dy; }
  steuer.minDistance = ereignisse?.an(z.x, z.z) ? 5 : 14;             // an die Figuren darf man näher heran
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
  if (ebenen) ebenen.k.value = 2 * Math.tan(kamera.fov * Math.PI / 360) / innerHeight;
  himmel.schatten(steuer.target, fahrt?.an ? 150 : d, neuGeladen); neuGeladen = false;
  if (composer) { ao.enabled = !aoAus && d < 2600; composer.render(); } else renderer.render(scene, kamera);
  namen?.zeichne(kamera, steuer.target);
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
  if (ereignisse?.schritt(jetzt)) schmutzig = Math.max(schmutzig, 1);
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

// ---------------------------------------------------------------- Tageszeit
function setzeZeit(stunde, datum) {
  himmel.uhrzeit(stunde, datum); S.nachtLicht(himmel.nacht); welt.neu = true;
  $('time-label').textContent = formatTime(stunde);
  $('time-slider').value = stunde; $('time-now').setAttribute('aria-pressed', String(!!datum));
}
function initZeit() {
  let steht = null;
  $('time-slider').addEventListener('input', () => { if (steht === null) requestAnimationFrame(() => { setzeZeit(steht); steht = null; }); steht = +$('time-slider').value; });
  $('time-now').addEventListener('click', () => {
    const d = new Date(), t = Object.fromEntries(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((p) => [p.type, p.value]));
    setzeZeit(+t.hour + t.minute / 60, d);
  });
}

// ---------------------------------------------------------------- Klicks: kurzer Tipp ohne Ziehen
const klickHoerer = [];
function initKlick(gebaeude, info, bearbeiten, ereignisse) {
  const el = renderer.domElement; let start = null, nr = 0;
  el.addEventListener('pointerdown', (e) => { start = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY, e.timeStamp] : null; });
  el.addEventListener('pointerup', async (e) => {
    if (!start || fahrt?.an || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 7 || e.timeStamp - start[2] > 600) return;
    const ev = !bearbeiten && ereignisse.bei(e.clientX, e.clientY);
    if (ev) { nr++; info.ereignis(ev.e, () => ereignisse.spiele(ev)); fliege({ x: ev.e.x, z: ev.e.z, d: (ev.e.nah || 11) * (innerWidth < innerHeight ? 1.36 : 1), blick: -ev.e.r, neigung: 9 }, { dauer: 1400, fertig: () => ereignisse.spiele(ev) }); return; }
    const my = ++nr, o = !bearbeiten && namen.bei(e.clientX, e.clientY);
    if (o) { info.zeige(o[3], o[4], o[0]); return; }
    const f = await gebaeude.finde(e.clientX, e.clientY); if (my !== nr) return;
    gebaeude.merkePick(f);
    if (!f) { info.close(); return; }
    if (bearbeiten) klickHoerer.forEach((h) => h({ point: { x: e.clientX, y: e.clientY } })); else info.show({ x: f.x, z: f.z, f });
  });
}

/** Kartenbefehle, die js/tour.js und js/editor.js erwarten, auf die Szene übersetzt. */
function kartenErsatz() {
  const einmal = [], zieh = [];
  const fertig = () => einmal.splice(0).forEach((h) => h());
  const cam = (c) => {
    const [x, z] = ort(...c.center);
    return { x, z, d: THREE.MathUtils.clamp(1000 * 46960 / 2 ** c.zoom, 130, 2600), blick: c.bearing, neigung: 90 - Math.min(66, c.pitch) };
  };
  renderer.domElement.addEventListener('pointermove', (e) => { if (e.buttons) zieh.forEach((h) => h()); });
  return {
    flyTo(c) { setzeRand(c.padding?.bottom || 0); fliege(cam(c), { dauer: c.duration, fertig }); },
    jumpTo(c) { setzeRand(c.padding?.bottom || 0); fliege(cam(c), { dauer: 0, fertig }); },
    easeTo(c) { fliege({ blick: c.bearing }, { dauer: c.duration, linear: true }); },
    once: (_, h) => einmal.push(h),
    on: (was, h) => (was === 'click' ? klickHoerer : zieh).push(h),
    stop: () => { flug = null; einmal.length = 0; },
    setPadding: (p) => setzeRand(p.bottom),
  };
}

// ---------------------------------------------------------------- Adresse zum Teilen: #blick=x,z,Entfernung,Richtung,Neigung
let adresszeile = '';
const startAdresse = location.hash;
function merkeBlick() {
  if (flug) return;
  const a = ansicht(), h = fahrt?.an ? `#fahren=${Math.round(a.x)},${Math.round(a.z)},${Math.round(a.blick)}` : `#blick=${Math.round(a.x)},${Math.round(a.z)},${Math.round(a.d)},${Math.round(a.blick)},${Math.round(a.neigung)}`;
  if (h !== adresszeile) { adresszeile = h; history.replaceState(null, '', h); }
}
function ausAdresse() {
  // Links der bisherigen Karte: #karte=zoom/breite/länge/drehung/neigung
  const k = ((/karte=([-\d./]+)/.exec(location.hash) || [])[1] || '').split('/').map(Number);
  if (k.length >= 3 && k.every(Number.isFinite)) { const [x, z] = ort(k[2], k[1]); return { x, z, d: THREE.MathUtils.clamp(1000 * 46960 / 2 ** k[0], 60, 8000), blick: k[3] || 0, neigung: 90 - Math.min(75, k[4] || 0) }; }
  const p = ((/blick=([-\d.,]+)/.exec(location.hash) || [])[1] || frage.get('blick') || '').split(',').map(Number);
  return p.length === 5 && p.every(Number.isFinite) ? { x: p[0], z: p[1], d: Math.max(14, p[2]), blick: p[3], neigung: p[4] } : null;
}

/** Suchliste ohne Netz: Sehenswertes, dann Geschäfte und Einrichtungen, Straßen, Ortsteile und Haltestellen aus karte.json. */
function suchliste(orte, daten) {
  const liste = [...orte], da = new Set(orte.map((o) => o.name.toLowerCase()));
  const dazu = (name, kind, sub, x, z, zoom) => { const k = name.toLowerCase(); if (da.has(k)) return; da.add(k); const [lon, lat] = grad(x, z); liste.push({ name, kind, sub, lon, lat, zoom }); };
  for (const [name, g, , x, z] of daten.poi) if (g !== 0) dazu(name, daten.gruppen[g], '', x, z, 18);
  for (const s of daten.strassen) { const m = 1 + 3 * Math.floor((s.length - 1) / 6); dazu(s[0], 'Straße', '', s[m], s[m + 1], 17); }
  for (const [name, , x, z] of daten.orte) dazu(name, 'Ortsteil', '', x, z, 15.5);
  for (const [name, g, , x, z] of daten.poi) if (g === 0) dazu(name, 'Haltestelle', '', x, z, 18);
  return liste;
}

try {
  melde('Schneverdingen wird geladen …');
  const json = async (n) => (await fetch(url(n))).json();
  const [, orte, stationen, daten] = await Promise.all([welt.start(), json('../places.json'), json('../tour.json'), json('karte.json')]);
  const neuZeichnen = () => { welt.neu = true; schmutzig = Math.max(schmutzig, 2); };
  const bearbeiten = frage.has('bearbeiten');
  himmel.schattenGroesse(stufe.schatten);
  setzeZeit(+frage.get('zeit') || 15.25);
  namen = new Namen($('szene'), welt, daten);
  document.fonts?.ready.then(() => { namen.breite.clear(); neuZeichnen(); });
  const gebaeude = initGebaeude({ welt, stoffe: S, kamera, leinwand: renderer.domElement, url, scene, neuZeichnen });
  await gebaeude.ready;
  groesse();
  fliege(ausAdresse() || ANSICHTEN.ort, { dauer: 0 });

  const mobil = () => matchMedia('(max-width: 760px)').matches;
  const zeigeEbenen = (an) => { $('layers').classList.toggle('open', an); $('layers-toggle').setAttribute('aria-expanded', String(an)); };
  const info = initInfo({ feld: $('info'), inhalt: $('info-body'), zu: $('info-close'), gebaeude, daten, fliege, beiOeffnen: () => { if (mobil()) zeigeEbenen(false); }, beiRand: (px) => { if (!document.body.classList.contains('touring')) setzeRand(px && mobil() ? Math.max(0, innerHeight - $('info').getBoundingClientRect().top - document.querySelector('.brand').getBoundingClientRect().bottom) : 0); } });   // Mitte zwischen Kopf und Info-Feld
  $('layers-toggle').addEventListener('click', () => { const an = !$('layers').classList.contains('open'); if (an) info.close(); zeigeEbenen(an); });
  ebenen = new Ebenen({ scene, welt, stoffe: S, namen, daten, url, neuZeichnen });
  ebenen.panel($('layer-list'), $('hiking-status'));
  initZeit();
  ereignisse = new Ereignisse({ scene, welt, kamera, leinwand: renderer.domElement, ruhig: reducedMotion, beiNeu: neuZeichnen, himmel, anteil: handy ? 0.45 : 0.7 });
  initKlick(gebaeude, info, bearbeiten, ereignisse);
  const karte = kartenErsatz();

  initSearch({ input: $('search-input'), list: $('search-results'), places: suchliste(orte, daten), onSelect: (r) => {
    const [x, z] = ort(...r.lngLat), g = welt.grenzen; let d = THREE.MathUtils.clamp(170 * 2 ** (18 - (r.zoom || 17.5)), 170, 1500);
    if (r.extent && !['Adresse', 'Gebäude'].includes(r.kind)) { const a = ort(r.extent[0], r.extent[1]), b = ort(r.extent[2], r.extent[3]); d = THREE.MathUtils.clamp(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.1, 170, 1800); }
    fliege({ x: THREE.MathUtils.clamp(x, g.x0, g.x1), z: THREE.MathUtils.clamp(z, g.z0, g.z1), d, neigung: 32 });
    info.zeige(x, z, r.name);
  } });
  initTour({ map: karte, stops: stationen, el: $('tour'), startBtn: $('tour-start'),
    onStart: () => { document.body.classList.add('touring'); info.close(); zeigeEbenen(false); }, onEnd: () => document.body.classList.remove('touring') });
  if (bearbeiten) import('../../js/editor.js').then(({ initEditor }) => initEditor({ map: karte, buildings: gebaeude })).catch((e) => console.error('Bearbeitungsmodus nicht geladen', e));

  document.querySelectorAll('[data-ansicht]').forEach((b) => b.addEventListener('click', () => { info.close(); fliege(ANSICHTEN[b.dataset.ansicht]); }));
  $('naeher').addEventListener('click', () => fliege({ d: Math.max(20, ansicht().d / 1.7) }, { dauer: 450 }));
  $('weiter').addEventListener('click', () => fliege({ d: Math.min(8000, ansicht().d * 1.7) }, { dauer: 450 }));
  $('norden').addEventListener('click', () => fliege({ blick: 0 }, { dauer: 700 }));
  $('oben').addEventListener('click', () => { const a = ansicht(); fliege({ neigung: a.neigung > 75 ? 32 : 88, d: Math.max(a.d, 120) }, { dauer: 900 }); });
  // Fahrmodus: an der angesehenen Stelle einsteigen, aus der Ferne am Rathaus
  let laedtFahrt = null;
  const losfahren = async (x, z, blick) => {
    if (fahrt?.an || laedtFahrt) return;
    info.close(); zeigeEbenen(false); brichAb(); setzeRand(0); melde('Das Auto wird bereitgestellt …');
    const vorher = { ...stufe };
    try {
      laedtFahrt = fahrt ? null : import('./fahren.js').then(({ fahrmodus }) => fahrmodus({ welt, scene, kamera, steuer, renderer, himmel, url, ruhig: reducedMotion, melde, schattenNeu: () => { neuGeladen = true; },
        beiEnde: (a) => { namen.fahrt = false; stufe.reichweite = Math.max(stufe.reichweite, fahrt.weit || 0); groesse(); fliege({ ...a, d: 60, neigung: 22 }, { dauer: 0 }); } }));
      if (laedtFahrt) fahrt = await laedtFahrt;
    } catch (e) { console.error('Fahrmodus nicht geladen', e); melde('Der Fahrmodus konnte nicht geladen werden. Bitte noch einmal versuchen.'); setTimeout(() => melde(''), 4000); return; } finally { laedtFahrt = null; }
    fahrt.weit = vorher.reichweite; stufe.reichweite = Math.min(stufe.reichweite, 1500); namen.fahrt = true;   // im Tal sieht man nicht weiter: weniger laden, ruhigeres Bild
    fahrt.einsteigen(x, z, Math.atan2(Math.sin(blick * Math.PI / 180), -Math.cos(blick * Math.PI / 180)));
  };
  $('losfahren').addEventListener('click', () => { const a = ansicht(); if (a.d > 1000) losfahren(-14, -60, 0); else losfahren(a.x, a.z, a.blick); });
  const vonFahrt = (/fahren=([-\d.,]+)/.exec(startAdresse) || [])[1]?.split(',').map(Number);
  if (vonFahrt?.length === 3 && vonFahrt.every(Number.isFinite)) { fliege({ x: vonFahrt[0], z: vonFahrt[1], d: 40, blick: vonFahrt[2], neigung: 15 }, { dauer: 0 }); losfahren(...vonFahrt); }
  addEventListener('resize', groesse);
  addEventListener('hashchange', () => { if (location.hash !== adresszeile) { const a = ausAdresse(); if (a) { fahrt?.aussteigen(); fliege(a); } } });
  setInterval(merkeBlick, 1000);
  for (const e of ['pointerdown', 'wheel']) renderer.domElement.addEventListener(e, () => { flug = null; document.body.classList.add('bewegt'); }, { passive: true });
  renderer.domElement.addEventListener('webglcontextlost', () => melde('Die Grafik wurde unterbrochen. Bitte die Seite neu laden.'));
  requestAnimationFrame(schritt);
  window.stadt = { welt, kamera, steuer, renderer, himmel, scene, fliege, ansicht, ort, grad, stufe, gebaeude, namen, ereignisse, setzeZeit, get fahrt() { return fahrt; }, stand: () => ({ offen: welt.offen, laden: welt.laden, kacheln: welt.kacheln.size, dpr, aoAus }) };
} catch (e) {
  console.error(e);
  melde('Die Stadt konnte nicht geladen werden. Bitte prüfe die Verbindung und lade die Seite neu.');
}
