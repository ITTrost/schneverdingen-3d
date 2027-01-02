// Info-Feld: Adresse, Höhe, Entfernungen und was es in der Umgebung gibt.
import { PHOTON_URL, escapeHtml, fetchJson, formatDistance } from './../../js/config.js';
import { grad, ort } from './geo.js';

const RATHAUS = ort(9.7870262, 53.1198956), BAHNHOF = ort(9.7986264, 53.1105547);

export function initInfo({ feld, inhalt, zu, gebaeude, daten, fliege, beiOeffnen, beiRand }) {
  let nr = 0, rand = false;
  const ohneRand = () => { if (rand) { rand = false; beiRand?.(0); } };
  const close = () => { nr++; ohneRand(); if (!feld.hidden) { feld.hidden = true; gebaeude.select(null); } };
  zu.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !feld.hidden) close(); });

  async function adresse(x, z) {
    const [lon, lat] = grad(x, z);
    try {
      const p = (await fetchJson(`${PHOTON_URL}/reverse?lon=${lon.toFixed(6)}&lat=${lat.toFixed(6)}&lang=de&limit=1`, {}, 8000)).features?.[0]?.properties;
      return p && [[p.street, p.housenumber].filter(Boolean).join(' '), p.district || p.locality].filter(Boolean).join(' · ');
    } catch { return null; }
  }

  function umgebung(x, z, ohne) {
    const g = new Map();
    for (const [name, gr, , px, pz] of daten.poi) {
      const d = Math.hypot(px - x, pz - z);
      if (d > (gr === 0 ? 600 : 300) || name === ohne) continue;
      if (!g.has(gr)) g.set(gr, []);
      g.get(gr).push({ name, d, px, pz });
    }
    if (!g.size) return '<p class="hint">Im Umkreis von 300 m sind keine benannten Einrichtungen eingetragen.</p>';
    return [...g].sort((a, b) => a[0] - b[0]).map(([k, l]) => {
      const gesehen = new Set(), li = l.sort((a, b) => a.d - b.d).filter((o) => !gesehen.has(o.name) && gesehen.add(o.name)).slice(0, 5);
      return `<h3>${escapeHtml(daten.gruppen[k])}</h3><ul>${li.map((o) => `<li><span><button class="linkish" data-x="${o.px}" data-z="${o.pz}">${escapeHtml(o.name)}</button></span><span>${formatDistance(o.d)}</span></li>`).join('')}</ul>`;
    }).join('') + '<p class="source">Umgebung: © OpenStreetMap-Mitwirkende</p>';
  }

  /** Feld öffnen; f = Gebäude-Fund aus gebaeude.js oder null, titel = Name aus Suche oder Beschriftung. */
  async function show({ x, z, f, titel }) {
    const my = ++nr, r = f?.record, m = r && gebaeude.landmark(r.id);
    ohneRand(); gebaeude.select(f || null); beiOeffnen?.();
    const name = titel || m?.name || r?.a || r?.f || 'Ort';
    inhalt.innerHTML = `<p class="eyebrow">${escapeHtml(r?.f || 'Ort')}</p><h2 class="title">${escapeHtml(name)}</h2>
      <p class="addr">${r?.a && r.a !== name ? escapeHtml(r.a) : ''}</p>
      <dl class="facts">
        <div class="fact"><dt>Höhe</dt><dd>${r?.h ? `${r.h.toLocaleString('de-DE')} m` : '–'}</dd></div>
        <div class="fact"><dt>Rathaus</dt><dd>${formatDistance(Math.hypot(x - RATHAUS[0], z - RATHAUS[1]))}</dd></div>
        <div class="fact"><dt>Bahnhof</dt><dd>${formatDistance(Math.hypot(x - BAHNHOF[0], z - BAHNHOF[1]))}</dd></div>
      </dl>
      ${m?.quelle ? `<p class="hint">${escapeHtml(m.quelle)}</p>` : ''}
      ${r?.l ? `<p class="hint">Im Erdgeschoss: ${r.l.map(escapeHtml).join(', ')}</p>` : ''}
      ${r ? `<p class="hint">${escapeHtml(m?.neubau ? 'Einzeln nachgebaut' : gebaeude.umgebaut(r.id) ? 'Dachform nach Luftbild' : r.r || 'Dachform unbekannt')}${r.z != null ? ` · Gelände ${r.z.toLocaleString('de-DE')} m ü. NN` : ''} · Daten: LGLN · Gebäude-ID <span style="user-select:all">${escapeHtml(r.id)}</span></p>` : ''}
      <div class="near">${umgebung(x, z, titel)}</div>`;
    feld.hidden = false; feld.scrollTop = 0;
    inhalt.querySelectorAll('.linkish').forEach((b) => b.addEventListener('click', () => { const p = { x: +b.dataset.x, z: +b.dataset.z }; fliege({ ...p, d: 170, neigung: 30 }); zeige(p.x, p.z, b.textContent); }));
    if (!r?.a) { const a = await adresse(x, z); if (my === nr && a) inhalt.querySelector('.addr').textContent = a; }
  }
  /** Ort anzeigen und, sobald die Kachel da ist, das Gebäude dazu. */
  async function zeige(x, z, titel) {
    const my = ++nr;
    for (let i = 0; i < 40; i++) {
      const f = await gebaeude.bei(x, z);
      if (my !== nr) return;
      if (f || i === 39) { show({ x, z, f, titel }); return; }
      if (i === 6) { show({ x, z, f: null, titel }); return; }
      await new Promise((r) => setTimeout(r, 500));
      if (my !== nr) return;
    }
  }
  /** Entdecktes Ereignis (ereignisse.js) mit Knopf zum Wiederholen. */
  function ereignis(e, nochmal) {
    nr++; gebaeude.select(null); beiOeffnen?.();
    inhalt.innerHTML = `<p class="eyebrow">Entdeckt</p><h2 class="title">${escapeHtml(e.titel)}</h2><p>${escapeHtml(e.text)}</p><button type="button" class="btn btn-primary">Noch einmal ansehen</button>
      <p class="hint">${escapeHtml(e.hinweis || 'Figuren, Kulisse und Festschmuck sind frei erfunden.')} Mehr dazu: <a href="${escapeHtml(e.quelle)}" target="_blank" rel="noopener">${escapeHtml(e.quellname)}</a></p>`;
    inhalt.querySelector('button').addEventListener('click', nochmal); feld.hidden = false; feld.scrollTop = 0;
    rand = true; beiRand?.(feld.offsetHeight);                      // auf dem Handy die Szene über das Feld schieben
  }
  return { show, zeige, ereignis, close };
}
