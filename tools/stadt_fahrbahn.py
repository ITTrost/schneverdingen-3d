#!/usr/bin/env python3
"""Straßen glattziehen: die echte Fahrbahnhöhe aus dem DGM1 fein in das Gelände der 3D-Szene einarbeiten.

Aufruf:
    python3 tools/stadt_fahrbahn.py <arbeitsordner>      nach tools/stadt_daten.py; darf beliebig oft laufen

Das Gelände der Szene ist ein 10-m-Gitter. Für Felder reicht das, auf der Straße ist jede Gitterlinie ein Knick, und
mancher Gitterpunkt trifft den Graben statt der Fahrbahn. Deshalb:
1. Alle Straßen (Feldwege nur, wenn sie befestigt sind oder einen Namen haben) werden an ihren Enden zu Zügen verbunden und alle 3 m auf dem DGM1 gemessen.
2. Ein Ausgleich über das ganze Netz sucht das glatteste Höhenprofil, das bei diesen Messwerten bleibt. An Kreuzungen
   haben alle Straßen dieselbe Höhe, die größere gibt sie vor. Brücken und Durchlässe werden überbrückt.
3. Je Kachel entsteht das Feld 'fein': 401 x 401 Abweichungen vom 10-m-Gitter alle 2,5 m in 2-mm-Schritten. Auf der
   Fahrbahn gilt das Profil, daneben läuft die Abweichung als Böschung aus, vor Hauswänden früher.
4. In den Flächen aus data/gelaende.json liegt der Boden 1:1 nach dem DGM1 statt doppelt überhöht (Treppen, Sockel).
5. Straßen, Bäume und Laternen der Kachel werden auf die neue Höhe gesetzt.
"""
import glob
import gzip
import json
import multiprocessing as mp
import os
import pickle
import sys

import mapbox_vector_tile as mvt
import numpy as np
import scipy.sparse as sp
from pyproj import Transformer
from scipy import ndimage
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from shapely import contains, clip_by_rect, distance, points, prepare, unary_union
from shapely.geometry import LineString, Polygon, box

import dgm1

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'stadt')
CX, CY, REF, EX, M = 552700, 5885800, 60.0, 2.0, .02
FEIN = .002                                                  # Schritt des Feldes 'fein' in Metern
RANG = {'trunk': 0, 'primary': 0, 'secondary': 1, 'tertiary': 2, 'minor': 3, 'busway': 3, 'minor_construction': 3, 'service': 4, 'track': 5}
HALB = np.array([4., 3.6, 3.2, 2.6, 1.7, 1.45])                    # halbe Fahrbahnbreite je Rang (siehe BREITE in stadt_daten.py)
GLATT = np.array([28., 25., 22., 17., 11., 11.])                  # Wellen, die kürzer als etwa das Vierfache sind, verschwinden
DS = 3.
HUB = {0: .06, 1: .05, 2: .05, 3: .04, 4: .04, 5: .06, 9: .07, 8: .08, 6: .09, 10: .22}      # Lage der Beläge über dem Boden
G = {}


# ---------------------------------------------------------------- Straßennetz
def lies_strassen(work, kacheln):
    to = Transformer.from_crs(3857, 25832, always_xy=True)
    R, n = 20037508.342789244, 2**14
    zone = unary_union([box(e * 1000 - 40, k * 1000 - 40, e * 1000 + 1040, k * 1000 + 1040) for e, k in kacheln])
    prepare(zone)
    namen = unary_union([LineString(np.cumsum(np.array(l, float).reshape(-1, 2), 0) * [1, -1] + [CX, CY]) for _, *ls in json.load(open(f'{OUT}/strassen.json')) for l in ls]).buffer(2.5)
    prepare(namen)
    L = []
    for f in sorted(glob.glob(f'{work}/vt/*.pbf')):
        tx, ty = map(int, os.path.basename(f)[:-4].split('_'))
        d = open(f, 'rb').read()
        t = mvt.decode(gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d)
        for ft in t.get('transportation', {}).get('features', []):
            g, p = ft['geometry'], ft['properties']
            if p.get('class') not in RANG:
                continue
            for q in [g['coordinates']] if g['type'] == 'LineString' else g['coordinates'] if g['type'] == 'MultiLineString' else []:
                if len(q) < 2:
                    continue
                s = clip_by_rect(LineString(q), 0, 0, 4096, 4096)     # die Kacheln überlappen am Rand
                for l in getattr(s, 'geoms', [s]):
                    if l.is_empty or l.length < 1:
                        continue
                    a = np.array(l.coords)
                    l = LineString(np.c_[to.transform(((tx + a[:, 0] / 4096) / n * 2 - 1) * R, (1 - (ty + 1 - a[:, 1] / 4096) / n * 2) * R)])
                    if zone.intersects(l) and (p['class'] != 'track' or p.get('surface') == 'paved' or namen.contains(l.interpolate(.5, normalized=True))):
                        L.append((RANG[p['class']], p.get('brunnel') == 'bridge', l))
    return L


def zuege(L):
    """Linien an ihren Enden zu möglichst geraden Zügen verbinden. Ende = 2 * Linie + (0 Anfang, 1 Schluss)."""
    ort, richt = [], []
    for _, _, l in L:
        a = np.array(l.coords)
        for b in (a, a[::-1]):
            q = np.array(LineString(b).interpolate(min(8, l.length * .7)).coords[0]) - b[0]
            ort.append(b[0])
            richt.append(q / np.linalg.norm(q))
    paare = []
    for a, b in cKDTree(ort).query_pairs(1.2):
        c = -richt[a] @ richt[b]
        if a // 2 != b // 2 and c > .75:
            paare.append((c + .3 * (L[a // 2][0] == L[b // 2][0]), a, b))
    mit = {}
    for _, a, b in sorted(paare, reverse=True):
        if a not in mit and b not in mit:
            mit[a], mit[b] = b, a
    fertig, Z = set(), []
    for i in range(len(L)):
        if i in fertig:
            continue
        e, ges = 2 * i, {i}
        while e in mit and mit[e] // 2 not in ges:           # zurück bis zum Anfang des Zuges
            e = mit[e] ^ 1
            ges.add(e // 2)
        zug = []
        while e // 2 not in fertig:
            fertig.add(e // 2)
            zug.append((e // 2, e & 1))
            if e ^ 1 not in mit:
                break
            e = mit[e ^ 1]
        Z.append(zug)
    return Z


def taste(L, Z):
    """Punkte alle 3 m: Ort, Zug, Rang, Brücke, Richtung"""
    P, zug, rang, br, T = [], [], [], [], []
    for z, teile in enumerate(Z):
        C = [np.array(L[j][2].coords)[::-1 if r else 1] for j, r in teile]
        l = LineString(np.vstack([C[0]] + [c[1:] if np.hypot(*(c[0] - C[i][-1])) < 1.3 else c for i, c in enumerate(C[1:])]))
        n = max(2, int(round(l.length / DS)) + 1)
        t = np.linspace(0, l.length, n)
        p = np.array([l.interpolate(v).coords[0] for v in t])
        i = np.minimum(np.searchsorted(np.cumsum([L[j][2].length for j, _ in teile]), t), len(teile) - 1)
        q = np.gradient(p, axis=0)
        P.append(p)
        T.append(q / np.maximum(1e-9, np.hypot(*q.T))[:, None])
        zug.append(np.full(n, z))
        rang.append(np.full(n, min(L[j][0] for j, _ in teile)))
        br.append(np.array([L[teile[k][0]][1] for k in i]))
    return np.vstack(P), np.concatenate(zug), np.concatenate(rang), np.concatenate(br), np.vstack(T)


# ---------------------------------------------------------------- Höhenprofil
def gewicht(d, zug, br):
    """0, wo das Geländemodell nicht die Fahrbahn zeigt: Brücken und kurze Löcher oder Zacken (Durchlässe, Unterführungen)."""
    w = np.ones(len(d))
    an = np.flatnonzero(np.r_[True, zug[1:] != zug[:-1]])
    for a, e in zip(an, np.r_[an[1:], len(d)]):
        if e - a > 8:
            r = np.pad(d[a:e], 7, mode='reflect', reflect_type='odd')
            med = np.median(np.lib.stride_tricks.sliding_window_view(r, 15), 1)
            w[a:e][ndimage.binary_dilation(np.abs(d[a:e] - med) > .45, iterations=2) | ndimage.binary_dilation(br[a:e], iterations=5)] = 0
    return w


def profil(P, zug, rang, br, d):
    """Glattestes Profil nahe an den Messwerten d. Erst die großen Straßen, dann die kleineren daran angeschlossen."""
    s = np.r_[0, np.hypot(*np.diff(P, axis=0).T)]
    gl = np.r_[False, zug[1:] == zug[:-1]]
    seg = np.flatnonzero(gl)
    A, J, U = [], [], []                                     # Punkt A liegt auf der Fahrbahn eines anderen Zuges: zwischen J-1 und J bei U
    for a, l in enumerate(cKDTree((P[seg] + P[seg - 1]) / 2).query_ball_point(P, 5.6)):
        nah = {}
        for j in seg[l]:
            if zug[j] == zug[a] and abs(j - a) < 10 or rang[j] > rang[a]:      # ein Zug darf auf sich selbst treffen (Wendeschleife)
                continue
            v = P[j] - P[j - 1]
            t = np.clip((P[a] - P[j - 1]) @ v / (v @ v), 0, 1)
            D = np.hypot(*(P[a] - P[j - 1] - t * v))
            if D < HALB[rang[j]] + .3 and D < nah.get(zug[j], (9,))[0]:
                nah[zug[j]] = D, j, t
        for _, j, t in nah.values():
            A.append(a), J.append(j), U.append(t)
    A, J, U = map(np.array, (A, J, U))
    gew, H = gewicht(d, zug, br), np.full(len(P), np.nan)
    for stufe in ((0, 1, 2), (3,), (4, 5)):
        m = np.isin(rang, stufe)
        n, ix = m.sum(), np.cumsum(m) - 1
        k = np.flatnonzero(m[1:-1] & gl[1:-1] & gl[2:]) + 1  # Krümmung an allen inneren Punkten
        h1, h2, q = s[k], s[k + 1], GLATT[rang[k]]**2 * 2
        K = sp.csr_matrix((np.r_[q / (h1 * (h1 + h2)), -q / (h1 * h2), q / (h2 * (h1 + h2))],
                           (np.tile(np.arange(len(k)), 3), np.r_[ix[k - 1], ix[k], ix[k + 1]])), shape=(len(k), n))
        c = m[A]
        a, j, u = A[c], J[c], U[c]
        fest = ~m[j]
        z, f = np.arange(len(a)), np.flatnonzero(~fest)
        E = sp.csr_matrix((np.r_[np.ones(len(a)), u[f] - 1, -u[f]], (np.r_[z, f, f], np.r_[ix[a], ix[j[f] - 1], ix[j[f]]])), shape=(len(a), n))
        soll = np.zeros(len(a))
        soll[fest] = H[j[fest] - 1] * (1 - u[fest]) + H[j[fest]] * u[fest]
        F, x = sp.diags(np.where(fest, 60., 6.)), d[m].copy()
        for _ in range(4):
            W = gew[m] / np.maximum(1, np.abs(x - d[m]) / .8) + 1e-6
            x = splu((K.T @ K + E.T @ F @ E + sp.diags(W)).tocsc()).solve(W * d[m] + E.T @ (F @ soll))
        H[m] = x
    return H


# ---------------------------------------------------------------- Kacheln
def dreieck(f, u, w):
    """Höhe auf den gezeichneten Dreiecken eines Gitters"""
    n = f.shape[0]
    u, w = np.clip(u, 0, n - 1), np.clip(w, 0, n - 1)
    i, j = np.minimum(u.astype(int), n - 2), np.minimum(w.astype(int), n - 2)
    a, b = u - i, w - j
    q, r, s, t = f[j, i], f[j, i + 1], f[j + 1, i], f[j + 1, i + 1]
    return np.where(a + b <= 1, q + (r - q) * a + (s - q) * b, t + (s - t) * (1 - a) + (r - t) * (1 - b))


def weich(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def lies_bin(k):
    b = gzip.open(f'{OUT}/{k}.bin').read()
    n = int.from_bytes(b[:4], 'little')
    meta = json.loads(b[4:4 + n])
    felder = {q: np.frombuffer(b, '<' + v[2], v[1], 4 + n + v[0]).copy() for q, v in meta.items() if isinstance(v, list) and len(v) == 3 and isinstance(v[2], str) and v[2][:1] in 'iu' and q not in ('zellen', 'ids')}
    return {q: v for q, v in meta.items() if q not in felder}, felder


def schreibe_bin(k, meta, felder):
    kopf, blob = {}, b''
    for q, a in felder.items():
        blob += b'\0' * (-len(blob) % 4)
        kopf[q] = [len(blob), int(a.size), a.dtype.str[1:]]
        blob += a.tobytes()
    j = json.dumps({**kopf, **meta}, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(f'{OUT}/{k}.bin', 'wb') as h:
        h.write(gzip.compress(len(j).to_bytes(4, 'little') + j + blob, 9, mtime=0))


def massstab(D, V, base, strasse):
    """Flächen aus data/gelaende.json auf echte Höhen setzen, zum Rand und zur Fahrbahn hin auslaufend."""
    for a in G['flaechen']:
        f = Polygon(np.array(a['flaeche']) * [1, -1] + [CX, CY])
        x0, y0, x1, y1 = f.buffer(a['rand']).bounds
        i = np.flatnonzero((V[:, 0] > x0) & (V[:, 0] < x1) & (V[:, 1] > y0) & (V[:, 1] < y1))
        if not len(i):
            continue
        h = G['dgm'](V[i])
        for x, z, r, y in a.get('eben', []):
            t = np.hypot(V[i, 0] - CX - x, V[i, 1] - CY + z)
            h += (y - h) * weich((r + 1.5 - t) / 1.5)
        for b in a.get('ebenen', []):                    # ebene Vielecke, etwa Hof und Bauplatz, mit sanftem Rand
            t = distance(points(V[i]), Polygon(np.array(b['flaeche']) * [1, -1] + [CX, CY]))
            h += (b['hoehe'] - h) * weich(1 - t / b.get('rand', 3))
        for b in a.get('becken', []):                    # Wasserbecken mit steilen Wänden (Wände: eigenes Modell)
            h[contains(Polygon(np.array(b['flaeche']) * [1, -1] + [CX, CY]), points(V[i]))] = b['hoehe']
        for s in a.get('stufen', []):
            l = LineString(np.array(s['linie']) * [1, -1] + [CX, CY])
            t = distance(points(V[i]), l)
            drin = np.array([l.parallel_offset(s['breite'] / 2, 'left').distance(p) < l.parallel_offset(s['breite'] / 2, 'right').distance(p) for p in points(V[i])]) if (t < s['breite']).any() else t < 0
            unten = drin == s.get('links', False)
            h = np.where(unten & (t < s['breite'] + 2.2), np.minimum(h, a['bezug'] - .1 - s['tief'] * np.clip(t / s['breite'], 0, 1)), h)
        soll = (a['bezug'] - REF) * EX + h - a['bezug']
        w = weich(1 - distance(points(V[i]), f) / a['rand']) * weich((strasse[i] - .3) / 3)
        for b in a.get('platz', []):                     # Parkplätze mit Fahrgassen: hier gilt die Platzhöhe, nicht das Längsprofil der Gasse
            w = np.maximum(w, weich(1 - distance(points(V[i]), Polygon(np.array(b) * [1, -1] + [CX, CY])) / 2.5))
        D[i] += (soll - base[i] - D[i]) * w
    return D


def kachel(job):
    work, k = job
    e, n = map(int, k.split('_'))
    P, T, H, S, rang = (G[q] for q in 'PTHSr')
    meta, F = lies_bin(k)
    grob = F['hoehe'].reshape(101, 101) * M + meta['yref']
    x, z = np.meshgrid(np.arange(401) * 2.5, np.arange(401) * 2.5)
    V = np.c_[e * 1000 + x.ravel(), n * 1000 + 1000 - z.ravel()]
    base = dreieck(grob, x.ravel() / 10, z.ravel() / 10)
    m = np.flatnonzero((np.abs(P - [e * 1000 + 500, n * 1000 + 500]) < 530).all(1))
    D, strasse = np.zeros(401 * 401), np.full(len(V), 99.)
    if len(m):
        paare = cKDTree(V).sparse_distance_matrix(cKDTree(P[m]), 24, output_type='coo_matrix')
        v, q = paare.row, m[paare.col]
        r = V[v] - P[q]
        laengs, quer = (r * T[q]).sum(1), np.abs(r[:, 0] * T[q, 1] - r[:, 1] * T[q, 0])
        ab = np.hypot(quer, np.maximum(0, np.abs(laengs) - DS / 2)) - HALB[rang[q]]          # Abstand vom Fahrbahnrand
        g = np.exp(-(np.maximum(0, ab + 1.5) / 2.2)**2 - (laengs / 3)**2) + 1e-30
        soll = np.bincount(v, g * ((H[q] + S[q] * np.clip(laengs, -6, 6) - REF) * EX), len(V)) / np.maximum(1e-300, np.bincount(v, g, len(V)))
        rand = strasse
        np.minimum.at(rand, v, ab)
        delta = np.where(rand < 98, soll - base, 0)
        bruecke = np.bincount(v, g * G['b'][q], len(V)) / np.maximum(1e-300, np.bincount(v, g, len(V))) > .3
        auslauf = np.where(bruecke, 3.5, np.clip(np.abs(delta) * 2.2, 6, 17))      # hohe Dämme laufen breiter aus, Brücken enden steil
        eben = np.where(bruecke & (np.abs(delta) > 4), 5., 2.6)       # über den Gleisen trägt die Brücke auch den Fußweg
        a = weich(1 - (rand - eben) / auslauf)
        haus = np.zeros((401, 401), bool)                    # vor Hauswänden bleibt der Boden, wie er war
        pkl = f'{work}/pkl/{k}.pkl'
        if os.path.exists(pkl):
            import cv2
            bild = np.zeros((1601, 1601), np.uint8)
            for b in pickle.load(open(pkl, 'rb')):
                for t, rs in b['parts']:
                    if t == 'G':
                        cv2.fillPoly(bild, [np.round(np.c_[rs[0][:, 0] - e * 1000, n * 1000 + 1000 - rs[0][:, 1]] * 1.6 * 16).astype(np.int32)], 1, shift=4)
            frei = ndimage.distance_transform_edt(bild == 0)[::4, ::4] / 1.6
            a = np.where(rand < .7, a, a * weich((frei.ravel() - .3) / 3))
        D = np.where(a > 0, delta * a, 0)
    D = massstab(D, V, base, strasse)
    D = np.round(D / FEIN).astype('<i2').reshape(401, 401)
    F.pop('fein', None)
    if D.any():
        F['fein'] = D.ravel()
    d = D * FEIN
    boden = lambda a, nur=1.: dreieck(grob, (a[:, 0] * M + 500) / 10, (a[:, 2] * M + 500) / 10) + nur * dreieck(d, (a[:, 0] * M + 500) / 2.5, (a[:, 2] * M + 500) / 2.5)
    setze = lambda a, y: np.clip(np.round((y - meta['yref']) / M), -32768, 32767).astype(a.dtype)
    if 'fpos' in F:
        a = F['fpos'].reshape(-1, 4)
        for typ, hub in HUB.items():
            i = a[:, 3] == typ
            if i.any():
                u = a[i].astype(float)
                dy = np.abs(dreieck(d, (u[:, 0] * M + 500) / 2.5, (u[:, 2] * M + 500) / 2.5))
                a[i, 1] = setze(a, boden(u, 1 - weich((dy - .6) / .8) if typ in (8, 10) else 1.) + hub)     # Gleise bleiben unter oder über einer Brücke liegen
    for q in ('baumP', 'lampen'):
        if q in F:
            a = F[q].reshape(-1, 4)
            a[:, 1] = setze(a, boden(a.astype(float)))
    schreibe_bin(k, meta, F)
    zellen = np.lib.stride_tricks.sliding_window_view(D != 0, (5, 5))[::4, ::4].any((2, 3)).sum()
    return k, int(zellen), os.path.getsize(f'{OUT}/{k}.bin')


def main():
    work = sys.argv[1]
    ks = [t['k'] for t in json.load(open(f'{OUT}/index.json'))['kacheln']]
    vorher = sum(os.path.getsize(f'{OUT}/{k}.bin') for k in ks)
    L = lies_strassen(work, [tuple(map(int, k.split('_'))) for k in ks])
    P, zug, rang, br, T = taste(L, zuege(L))
    F, x0, y0 = dgm1.raster(work, 2)
    quer = np.c_[-T[:, 1], T[:, 0]]
    d = np.median([ndimage.map_coordinates(F, [((P + quer * s)[:, 1] - y0) / 2 - .5, ((P + quer * s)[:, 0] - x0) / 2 - .5], order=1) for s in (-1.5, -.75, 0, .75, 1.5)], 0)
    H = profil(P, zug, rang, br, d)
    print('%d km Straße in %d Zügen; gegen DGM1: Median %.3f m, 95 %% unter %.2f m, 99 %% unter %.2f m' % (len(P) * DS / 1000, zug.max() + 1, *np.percentile(abs(H - d)[~br], [50, 95, 99])))
    s = np.zeros(len(P))                                     # Steigung je Punkt, je Zug
    for a in np.split(np.arange(len(P)), np.flatnonzero(np.diff(zug)) + 1):
        s[a] = np.gradient(H[a], DS)
    np.savez_compressed(f'{work}/fahrbahn.npz', P=P, zug=zug, rang=rang, H=H, d=d)
    G.update(flaechen=json.load(open(f'{ROOT}/data/gelaende.json'))['flaechen'], dgm=lambda p: ndimage.map_coordinates(F, [(p[:, 1] - y0) / 2 - .5, (p[:, 0] - x0) / 2 - .5], order=1))
    G.update(P=P, T=T, H=H, S=s, r=rang, b=gewicht(d, zug, br) == 0)
    with mp.get_context('fork').Pool(min(4, os.cpu_count())) as p:
        E = p.map(kachel, [(work, k) for k in ks], chunksize=4)
    z = np.array([q[1] for q in E])
    print('%d Kacheln; feine 10-m-Zellen je Kachel: Mittel %d, höchstens %d; Daten %.1f -> %.1f MB' % (len(E), z.mean(), z.max(), vorher / 1e6, sum(q[2] for q in E) / 1e6))


if __name__ == '__main__':
    main()
