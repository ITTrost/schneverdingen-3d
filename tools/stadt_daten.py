#!/usr/bin/env python3
"""Daten für die 3D-Szene (stadt/) aus amtlichen Quellen bauen.

Aufruf:
    python3 tools/stadt_daten.py <arbeitsordner> [schritt …]

Schritte (ohne Angabe alle): gebaeude, hoehe, wege, kacheln, uebersicht
Im Arbeitsordner liegen die Rohdaten je 1-km-Kachel (E_N in UTM32, km):
    gml/E_N.gml   LoD2-Gebäude (LGLN)
    dop/E_N.jpg   Luftbild DOP20, 2048 px (LGLN, WMS), dazu ov_ij.jpg für die Übersicht
    dom/E_N.png   Oberflächenmodell DOM1 in Graustufen, 1000 px (LGLN, WMS)
    vt/x_y.pbf    Vektorkacheln Zoom 14 (OpenFreeMap / OpenStreetMap)
    tiles.json    {"area": alle Kacheln der Gemeinde, "b": Kacheln mit Gebäuden}

Ergebnis in data/stadt/: je Kachel E_N.bin (gzip) und E_N.webp, dazu uebersicht.jpg,
gelaende.bin und index.json. Weltkoordinaten: x = Ost - 552700, z = 5885800 - Nord,
y = (Höhe - 60 m) * EX. Das Gelände ist zweifach überhöht, Häuser und Bäume nicht.

Quellen: LGLN (CC BY 4.0), OpenStreetMap-Mitwirkende (ODbL) über OpenMapTiles.
"""
import glob
import gzip
import json
import math
import multiprocessing as mp
import os
import pickle
import sys

import cv2
import mapbox_earcut as earcut
import mapbox_vector_tile as mvt
import numpy as np
from lxml import etree
from PIL import Image
from pyproj import Transformer
from scipy import ndimage
from shapely import GEOSException, STRtree, clip_by_rect, contains_xy, make_valid, prepare
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'stadt')
CX, CY, REF, EX = 552700, 5885800, 60.0, 2.0
GX0, GY0, GN = 539000, 5874000, 2601            # Höhenraster 10 m
GML = '{http://www.opengis.net/gml}'
cv2.setNumThreads(1)


# ---------------------------------------------------------------- Gebäude lesen
def lies_gml(job):
    work, k = job
    ziel = f'{work}/pkl/{k}.pkl'
    if os.path.exists(ziel):
        return k
    out = []
    for _, b in etree.iterparse(f'{work}/gml/{k}.gml'):
        if not (isinstance(b.tag, str) and b.tag.endswith('}Building')):
            continue
        parts, fn = [], None
        for el in b.iter():
            if not isinstance(el.tag, str):
                continue
            t = etree.QName(el).localname
            if t == 'function' and fn is None:
                fn = el.text
            if t in ('WallSurface', 'RoofSurface', 'GroundSurface'):
                for pg in el.iter(GML + 'Polygon'):
                    rings = []
                    for ps in pg.iter(GML + 'LinearRing'):
                        pl = ps.find(GML + 'posList')
                        v = (np.array(pl.text.split(), float).reshape(-1, 3) if pl is not None
                             else np.array([p.text.split() for p in ps.findall(GML + 'pos')], float))
                        if len(v) > 3:
                            rings.append(v[:-1])
                    if rings:
                        parts.append((t[0], rings))
        if parts:
            p = np.vstack([r for _, rs in parts for r in rs])
            out.append(dict(id=b.get(GML + 'id'), fn=(fn or 'x').split('_')[-1], parts=parts,
                            c=(p.min(0) + p.max(0)) / 2, z0=p[:, 2].min(), z1=p[:, 2].max()))
        b.clear()
        while b.getprevious() is not None:
            del b.getparent()[0]
    pickle.dump(out, open(ziel, 'wb'))
    return k


# ---------------------------------------------------------------- Höhenraster
def baue_hoehe(work, kb):
    """Geländekacheln der Karte (DGM1), an den Bodenhöhen der Gebäude auf cm nachgezogen."""
    z = 13
    fs = glob.glob(os.path.join(ROOT, 'data', 'dem', str(z), '*', '*.png'))
    ij = [(int(f.split(os.sep)[-2]), int(os.path.basename(f)[:-4])) for f in fs]
    x0, y0 = min(a for a, _ in ij), min(b for _, b in ij)
    x1, y1 = max(a for a, _ in ij), max(b for _, b in ij)
    S = Image.open(fs[0]).size[0]
    M = np.full(((y1 - y0 + 1) * S, (x1 - x0 + 1) * S), np.nan, np.float32)
    for f, (i, j) in zip(fs, ij):
        a = np.array(Image.open(f).convert('RGB')).astype(np.float32)
        M[(j - y0) * S:(j - y0 + 1) * S, (i - x0) * S:(i - x0 + 1) * S] = -10000 + (a[..., 0] * 65536 + a[..., 1] * 256 + a[..., 2]) * .1
    E, N = np.meshgrid(GX0 + np.arange(GN) * 10., GY0 + np.arange(GN) * 10.)
    lo, la = Transformer.from_crs(25832, 4326, always_xy=True).transform(E, N)
    px = ((lo + 180) / 360 * 2**z - x0) * S - .5
    py = ((1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * 2**z - y0) * S - .5
    H = ndimage.map_coordinates(np.nan_to_num(M, nan=np.nanmedian(M)), [py, px], order=1, mode='nearest')
    P = np.array([[b['c'][0], b['c'][1], b['z0']] for k in kb for b in pickle.load(open(f'{work}/pkl/{k}.pkl', 'rb'))
                  if np.ptp(np.vstack(b['parts'][0][1])[:, 0]) < 200])
    u, v = (P[:, 0] - GX0) / 10, (P[:, 1] - GY0) / 10
    d = P[:, 2] - ndimage.map_coordinates(H, [v, u], order=1)
    print('Gelände gegen Bodenhöhen: Median %.2f m, 90 %% unter %.2f m' % (np.median(d), np.percentile(abs(d), 90)))
    ok = abs(d - np.median(d)) < 4
    corr = np.zeros_like(H)
    for s, w in ((25, 1e-4), (8, .02), (2.2, 1)):            # grob nach fein
        acc, wei = np.zeros_like(H), np.zeros_like(H)
        np.add.at(acc, (np.round(v[ok]).astype(int), np.round(u[ok]).astype(int)), d[ok])
        np.add.at(wei, (np.round(v[ok]).astype(int), np.round(u[ok]).astype(int)), 1)
        a, b = ndimage.gaussian_filter(acc, s), ndimage.gaussian_filter(wei, s)
        t = np.clip(b * (2 * math.pi * s * s) / .8, 0, 1)
        corr = corr * (1 - t) + np.where(b > 1e-9, a / np.maximum(b, 1e-9), 0) * t
    H = H + corr
    r = P[ok, 2] - ndimage.map_coordinates(H, [v[ok], u[ok]], order=1)
    print('nach Korrektur: 90 %% unter %.2f m' % np.percentile(abs(r), 90))
    np.save(f'{work}/hoehe.npy', H.astype(np.float32))


# ---------------------------------------------------------------- Straßen, Wasser, Läden
BREITE = {'motorway': 11, 'trunk': 9, 'primary': 8, 'secondary': 7.2, 'tertiary': 6.4, 'minor': 5.2, 'busway': 5}
LADEN = {'shop', 'grocery', 'clothing_store', 'bakery', 'restaurant', 'cafe', 'bank', 'hairdresser', 'fast_food', 'pharmacy',
         'ice_cream', 'butcher', 'beer', 'bar', 'florist', 'alcohol_shop', 'optician', 'laundry', 'doityourself', 'furniture',
         'jewelry', 'bicycle', 'mobile_phone', 'books', 'gift', 'toys', 'post', 'travel_agency', 'music', 'shoes', 'chemist'}


def baue_wege(work):
    to = Transformer.from_crs(3857, 25832, always_xy=True)
    R, n = 20037508.342789244, 2**14
    L, W, P, HD = [], [], [], []
    for f in sorted(glob.glob(f'{work}/vt/*.pbf')):
        tx, ty = map(int, os.path.basename(f)[:-4].split('_'))
        d = open(f, 'rb').read()
        t = mvt.decode(gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d)

        def conv(co):
            a = np.array(co, float)
            return np.c_[to.transform(((tx + a[:, 0] / 4096) / n * 2 - 1) * R, (1 - (ty + 1 - a[:, 1] / 4096) / n * 2) * R)]
        for ft in t.get('transportation', {}).get('features', []):
            g, p = ft['geometry'], ft['properties']
            ls = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates'] if g['type'] == 'MultiLineString' else []
            L += [(p.get('class'), p.get('subclass'), p.get('brunnel'), p.get('surface'), LineString(conv(q))) for q in ls if len(q) > 1]
        for ft in t.get('poi', {}).get('features', []):
            if ft['geometry']['type'] == 'Point' and (ft['properties'].get('class') in LADEN or ft['properties'].get('subclass') in LADEN):
                P.append(tuple(conv([ft['geometry']['coordinates']])[0]))
        for lay, dst, sel in (('water', W, None), ('landcover', HD, 'heath')):
            for ft in t.get(lay, {}).get('features', []):
                if sel and ft['properties'].get('subclass') != sel:
                    continue
                g = ft['geometry']
                pl = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []
                for q in pl:
                    q = [conv(r) for r in q if len(r) > 3]
                    if q:
                        dst.append(make_valid(Polygon(q[0], q[1:])))
    pickle.dump(dict(linien=L, wasser=W, laeden=sorted(set(P)), heide=HD), open(f'{work}/wege.pkl', 'wb'))
    print('Wege', len(L), 'Wasser', len(W), 'Läden', len(set(P)), 'Heide', len(HD))


# ---------------------------------------------------------------- Hilfen je Kachel
def polys(g):
    if g.is_empty:
        return []
    if g.geom_type == 'Polygon':
        return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]


def teile(g, x0, y0, x1, y1, out, fein=20):
    """Fläche rekursiv in höchstens 20 m große Stücke schneiden, damit sie dem Gelände folgt."""
    try:
        g = clip_by_rect(g, x0, y0, x1, y1)
    except GEOSException:                                    # entartete Splitter
        g = make_valid(g).intersection(box(x0, y0, x1, y1))
    if g.is_empty:
        return
    if x1 - x0 <= fein + .1:
        out += [p for p in polys(g) if p.area > .01]
        return
    xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
    for a in ((x0, y0, xm, ym), (xm, y0, x1, ym), (x0, ym, xm, y1), (xm, ym, x1, y1)):
        teile(g, *a, out, fein)


def tri(r2):
    return earcut.triangulate_float64(np.vstack(r2), np.cumsum([len(r) for r in r2]).astype(np.uint32))


def newell(r):
    q = np.roll(r, -1, 0)
    n = np.array([((r[:, 1] - q[:, 1]) * (r[:, 2] + q[:, 2])).sum(), ((r[:, 2] - q[:, 2]) * (r[:, 0] + q[:, 0])).sum(),
                  ((r[:, 0] - q[:, 0]) * (r[:, 1] + q[:, 1])).sum()])
    s = np.linalg.norm(n)
    return n / s if s > 1e-9 else n


def hexc(h):
    return [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]


KLINKER = [hexc(c) for c in ('#96604f', '#a26a55', '#85503f', '#a8745c', '#74493d', '#9a6450', '#6b4a40', '#b08d72', '#8a5546')]
PUTZ = [hexc(c) for c in ('#efe9dc', '#f2eee6', '#e6d9bd', '#e9dfd0', '#d9d5cc', '#f0e2c4')]
# Stoffe: 0 Klinker, 1 Putz, 2 Dachpfannen, 3 glatt, 4 Holz, 5 Feldstein, 6 Fachwerk (stadt/js/stoffe.js)
G = {}


class Netz:
    def __init__(s):
        s.p, s.n, s.u, s.c, s.i, s.k = [], [], [], [], [], 0

    def add(s, pos, nor, uv, col, mat, idx, bid):
        m = len(pos)
        s.p.append(np.c_[pos, np.full(m, bid)])
        s.n.append(np.repeat([nor], m, 0))
        s.u.append(uv)
        s.c.append(np.repeat([[*[min(1, max(0, v)) for v in col], mat / 255]], m, 0))
        s.i.append(np.asarray(idx) + s.k)
        s.k += m


# ---------------------------------------------------------------- eine Kachel
def lade_global(work):
    G['H'] = np.load(f'{work}/hoehe.npy')
    G['w'] = pickle.load(open(f'{work}/wege.pkl', 'rb'))
    G['lt'] = STRtree([x[4] for x in G['w']['linien']])
    G['wt'] = STRtree(G['w']['wasser'])
    G['ht'] = STRtree(G['w']['heide'])
    G['lp'] = STRtree([Point(p) for p in G['w']['laeden']])
    G['b'] = set(json.load(open(f'{work}/tiles.json'))['b'])


def hoehe(x, y):
    return ndimage.map_coordinates(G['H'], [(np.atleast_1d(y) - GY0) / 10, (np.atleast_1d(x) - GX0) / 10], order=1, mode='nearest')


def kachel(job):
    work, k = job
    try:
        return _kachel(work, k)
    except Exception as e:                                   # Kachel nennen, sonst ist der Fehler kaum zu finden
        raise RuntimeError(f'Kachel {k}: {type(e).__name__} {e}') from e


def heidefarbe(a, rng, m, ox=0, oy=0):
    """Heidefläche einfärben: Blüte, dunkles altes Kraut, strohiges Gras auf hellen Stellen. m = Bildpunkte je Meter,
    ox/oy = Lage der linken oberen Ecke im Gesamtgebiet (großflächige Flecken laufen so über Kachelgrenzen weiter)."""
    l = cv2.GaussianBlur(a.mean(2).astype(np.float32), (0, 0), max(.6, .5 * m))[..., None]
    h, w = a.shape[:2]

    def r(s):                                                # weiches Rauschen mit Korngröße s in Metern
        k = max(1, int(s * m / 2))
        n = cv2.GaussianBlur(rng.standard_normal((h // k + 8, w // k + 8)).astype(np.float32), (0, 0), 1.4)
        return cv2.resize(n / n.std(), (w, h), interpolation=cv2.INTER_CUBIC)[..., None]
    if 'fleck' not in G:
        n = cv2.GaussianBlur(np.random.default_rng(5).standard_normal((1320, 1320)).astype(np.float32), (0, 0), 1.6)
        G['fleck'] = n / n.std()
    u, v = np.meshgrid((np.arange(w, dtype=np.float32) + .5) / m, (np.arange(h, dtype=np.float32) + .5) / m)
    g, f = cv2.remap(G['fleck'], (u + ox) / 20 + 4, (v + oy) / 20 + 4, cv2.INTER_CUBIC)[..., None], r(5)
    hell = np.clip((l - .40) / .22 + .10 * f, 0, 1)
    c = np.array([.475, .335, .415], np.float32) * (.62 + .95 * np.minimum(l, .45)) * (1 + .07 * f)
    alt = np.clip(.18 + .20 * g + .16 * f, 0, .75)
    c = c * (1 - alt) + np.array([.33, .29, .21], np.float32) * (.6 + 1. * np.minimum(l, .45)) * alt
    c = c * (1 - .72 * hell) + np.array([.62, .555, .43], np.float32) * (.72 + .4 * l) * .72 * hell
    return hell, c.astype(np.float32)


def _kachel(work, k):
    if not G:
        lade_global(work)
    e, n = map(int, k.split('_'))
    E0, N0, N1 = e * 1000, n * 1000, n * 1000 + 1000
    MX, MY = E0 + 500, N0 + 500
    yref = float((hoehe(MX, MY)[0] - REF) * EX)
    rng = np.random.default_rng(e * 7919 + n)
    B = pickle.load(open(f'{work}/pkl/{k}.pkl', 'rb')) if k in G['b'] else []
    rahmen = box(E0, N0, E0 + 1000, N1)
    gy = lambda x, y: (hoehe(x, y) - REF) * EX

    # --- Wege als saubere, überschneidungsfreie Flächen
    LL = [G['w']['linien'][i] for i in G['lt'].query(rahmen.buffer(15))]
    ub = lambda ls, w: unary_union([l.buffer(w / 2, quad_segs=3) for l in ls]) if ls else Polygon()
    asphalt = unary_union([ub([x[4] for x in LL if x[0] == c], w) for c, w in BREITE.items()])
    innen = unary_union([Point(b['c'][:2]).buffer(38, quad_segs=3) for b in B if b['z1'] - b['z0'] > 3.4]) if B else Polygon()
    bord = asphalt.buffer(.22).difference(asphalt).intersection(innen)
    geh = asphalt.buffer(2.1).difference(asphalt.buffer(.22)).intersection(innen)
    platz = ub([x[4] for x in LL if x[1] == 'pedestrian'], 5.5).difference(asphalt.buffer(.22))
    zufahrt = ub([x[4] for x in LL if x[0] == 'service'], 3.4).difference(unary_union([asphalt.buffer(.22), platz]))
    pfad = ub([x[4] for x in LL if x[0] == 'path' and x[1] not in ('pedestrian', 'platform')], 1.9)
    feldweg = ub([x[4] for x in LL if x[0] == 'track'], 2.9)
    fest = unary_union([asphalt, bord, geh, platz, zufahrt])
    feldweg = feldweg.difference(fest)
    pfad = pfad.difference(unary_union([fest, feldweg]))
    bahn = [x[4] for x in LL if x[0] == 'rail']
    schotter = ub(bahn, 3.6).difference(fest)
    schiene = unary_union([l.parallel_offset(.75, s).buffer(.06) for l in bahn for s in ('left', 'right') if l.length > 3]) if bahn else Polygon()
    striche = []
    for x in LL:
        if x[0] in ('secondary', 'primary', 'trunk'):
            d = 3.
            while d < x[4].length - 4:
                striche.append(LineString([x[4].interpolate(d), x[4].interpolate(d + 3)]).buffer(.07, cap_style=2))
                d += 9
    wasser = unary_union([G['w']['wasser'][i] for i in G['wt'].query(rahmen)]).intersection(rahmen) if len(G['wt'].query(rahmen)) else Polygon()
    fp, fi, fk = [], [], 0
    for typ, g, lift in ((0, geh, .06), (1, asphalt, .05), (2, zufahrt, .05), (3, pfad, .04), (4, feldweg, .04), (5, platz, .06),
                         (9, bord, .07), (8, schotter, .08), (7, wasser, .03), (6, unary_union(striche) if striche else Polygon(), .09), (10, schiene, .22)):
        st = []
        if not g.is_empty:
            teile(g, E0, N0, E0 + 1000, N1, st, 31.25 if typ in (7, 6, 10) else 15.625)
        for q in st:
            rs = [np.array(r.coords)[:-1] for r in (q.exterior, *q.interiors)]
            ix = tri(rs).reshape(-1, 3)
            v = np.vstack(rs)
            a, b, c = v[ix[:, 0]], v[ix[:, 1]], v[ix[:, 2]]
            s = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
            ix[s < 0] = ix[s < 0][:, ::-1]
            y = gy(v[:, 0], v[:, 1])
            if typ == 7:
                y = np.full(len(v), y.min())
            fp.append(np.c_[v[:, 0] - MX, y + lift - yref, MY - v[:, 1], np.full(len(v), typ)])
            fi.append(ix.ravel() + fk)
            fk += len(v)

    # --- Boden: Luftbild ohne Kronen und Häuser
    Q = 2048
    f = cv2.cvtColor(cv2.imread(f'{work}/dop/{k}.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    if f.shape[0] != Q:
        f = cv2.resize(f, (Q, Q))
    px = lambda a: np.round(np.c_[(a[:, 0] - E0) / 1000 * Q, (N1 - a[:, 1]) / 1000 * Q] * 16).astype(np.int32)
    bm = np.zeros((Q, Q), np.uint8)
    for b in B:
        for t, rs in b['parts']:
            if t == 'G':
                cv2.fillPoly(bm, [px(rs[0])], 255, shift=4)
    bmd = cv2.dilate(bm, np.ones((5, 5)))
    dom = np.array(Image.open(f'{work}/dom/{k}.png').convert('L')).astype(np.float32)
    # Boden aus dem Oberflächenmodell selbst: niedrigste Stufe der Umgebung, geglättet
    boden = ndimage.gaussian_filter(ndimage.percentile_filter(dom[::5, ::5], 12, 15), 4)
    boden = np.minimum(boden, ndimage.gaussian_filter(ndimage.minimum_filter(dom[::5, ::5], 41), 12) + 3)
    nd = (ndimage.gaussian_filter(dom, .55) - cv2.resize(boden, (1000, 1000), interpolation=cv2.INTER_LINEAR)) * 1.65
    exg, lum = 2 * f[..., 1] - f[..., 0] - f[..., 2], f.mean(2)
    tall = cv2.resize((nd > 1.9).astype(np.uint8), (Q, Q), interpolation=cv2.INTER_NEAREST) > 0
    crown = tall & (bmd == 0)
    wald = cv2.resize(cv2.GaussianBlur(cv2.resize(crown.astype(np.float32), (256, 256), interpolation=cv2.INTER_AREA), (0, 0), 5), (Q, Q))
    wald = np.clip((wald - .55) / .25, 0, 1)[..., None]
    bad = cv2.dilate((crown | (bmd > 0) | ((lum < .19) & (wald[..., 0] < .3) & (exg < .16) & (cv2.blur(tall.astype(np.float32), (31, 31)) > .05))).astype(np.uint8), np.ones((5, 5))) > 0
    good = (~bad).astype(np.float32)
    acc, aw = np.zeros_like(f), np.zeros((Q, Q, 1), np.float32)
    for s in (4, 12, 40, 100):
        m = 8 if s > 12 else 2
        g0 = cv2.GaussianBlur(cv2.resize(good, (Q // m, Q // m), interpolation=cv2.INTER_AREA), (0, 0), s / m)
        c0 = cv2.GaussianBlur(cv2.resize(f * good[..., None], (Q // m, Q // m), interpolation=cv2.INTER_AREA), (0, 0), s / m)
        aw += cv2.resize(g0, (Q, Q))[..., None] / s**2
        acc += cv2.resize(c0, (Q, Q)) / s**2
    noise = cv2.GaussianBlur(rng.standard_normal((Q, Q)).astype(np.float32), (0, 0), 1.1)
    noise = (noise / noise.std())[..., None]
    fill = np.where(aw > 1e-7, acc / np.maximum(aw, 1e-7), .3) * .45 + np.array([.36, .43, .20], np.float32) * .55
    fill = fill * (1 - wald) + np.array([.23, .25, .14], np.float32) * wald
    a = cv2.GaussianBlur(bad.astype(np.float32), (0, 0), 1.6)[..., None]
    out = f * (1 - a) + fill * (1 + .06 * noise) * a
    heideraster = None
    hi = [G['w']['heide'][i] for i in G['ht'].query(rahmen)]
    if hi:
        hm = np.zeros((Q, Q), np.uint8)
        for g in hi:
            for p in polys(g.intersection(rahmen)):
                cv2.fillPoly(hm, [px(np.array(r.coords)) for r in (p.exterior, *p.interiors)], 255, shift=4)
        hw = cv2.GaussianBlur(hm, (0, 0), 3).astype(np.float32)[..., None] / 255
        hell, neu_ = heidefarbe(out, rng, 2.048, E0 - GX0, GY0 + 26000 - N1)
        out = out * (1 - .92 * hw) + neu_ * .92 * hw
        # Raster für die Heidebüsche (2,5 m): 0 = keine, sonst je heller desto spärlicher
        rh = lambda a: cv2.resize(a.astype(np.float32), (400, 400), interpolation=cv2.INTER_AREA)
        wm = np.zeros((Q, Q), np.uint8)
        for g in (fest, pfad.buffer(.5), feldweg.buffer(.6), schotter, wasser):
            for p in polys(g):
                cv2.fillPoly(wm, [px(np.array(r.coords)) for r in (p.exterior, *p.interiors)], 255, shift=4)
        frei_ = (rh(hm) / 255 > .8) & (rh(wm) < 60) & (rh(crown) < .5) & (rh(bmd) < 1)
        heideraster = np.where(frei_, 51 * np.clip(np.round(5 - 4 * cv2.GaussianBlur(rh(hell[..., 0]), (0, 0), 1.2)), 1, 5), 0).astype(np.uint8)
    dicht = len(B) > 40
    q = 2048 if dicht else 1024
    im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
    (im if q == Q else im.resize((q, q), Image.LANCZOS)).save(f'{OUT}/{k}.webp', quality=66 if dicht else 62, method=4)

    # --- Bäume: Kronenspitzen im Oberflächenmodell
    nb = nd.copy()
    nb[cv2.resize(bmd, (1000, 1000), interpolation=cv2.INTER_NEAREST) > 0] = 0
    g2 = cv2.resize(cv2.GaussianBlur(f, (0, 0), 1.8), (1000, 1000), interpolation=cv2.INTER_AREA)
    ex2 = 2 * g2[..., 1] - g2[..., 0] - g2[..., 2]
    sm = ndimage.gaussian_filter(nb, 1.25) + rng.random(nb.shape) * 1e-3
    yy, xx = np.where((sm == ndimage.maximum_filter(sm, 5)) & (sm > 2.))
    dist = ndimage.distance_transform_edt(nb > 1.6)
    frei = unary_union([asphalt.buffer(.6), wasser])
    prepare(frei)
    raster, trees = {}, []
    for o in np.argsort(-sm[yy, xx]):
        y, x = yy[o], xx[o]
        hh = float(np.clip(nb[max(0, y - 1):y + 2, max(0, x - 1):x + 2].max() * 1.05 + 1.2, 3.2, 28))
        r = float(np.clip(max(dist[y, x] * 1.15, hh * .25), 1.2, 6.5))
        if wald[min(Q - 1, y * 2), min(Q - 1, x * 2), 0] > .5:
            r = min(r, hh * .24)
        X, Y = E0 + x + .5, N1 - y - .5
        cx, cy = int(X // 9), int(Y // 9)
        if any((X - p) ** 2 + (Y - s) ** 2 < (.6 * (r + t)) ** 2 for i in (-1, 0, 1) for j in (-1, 0, 1) for p, s, t in raster.get((cx + i, cy + j), ())):
            continue
        c = g2[y, x]
        if ex2[y, x] < -.02 and c.mean() > .5 or contains_xy(frei, X, Y):     # Masten, Dächer, Fahrzeuge
            continue
        raster.setdefault((cx, cy), []).append((X, Y, r))
        nadel = int(ex2[y, x] < .11 and c.mean() < .3 and c[0] <= c[1] * 1.05)
        if heideraster is not None and hh < 7 and c.mean() < .42 and hm[min(Q - 1, int(y * Q / 1000)), min(Q - 1, int(x * Q / 1000))] and not wald[min(Q - 1, y * 2), min(Q - 1, x * 2), 0] > .2:
            nadel, r, c = 1, min(r, hh * .2), np.array([.20, .27, .19])      # niedrige dunkle Gehölze in der Heide: als Wacholder zeigen
        trees.append((X, Y, hh, r, nadel, *c))
    T = np.array(trees, float).reshape(-1, 8)
    zelle = np.zeros(17, int)
    if len(T):
        zi = np.clip((T[:, 0] - E0) // 250, 0, 3) + 4 * np.clip((N1 - T[:, 1]) // 250, 0, 3)
        T = T[np.lexsort((rng.random(len(T)), zi))]
        zelle = np.searchsorted(np.sort(zi), np.arange(17))
        ty_ = gy(T[:, 0], T[:, 1]) - yref

    # --- Gebäude
    netz, fen, tuer, laden, lampen = Netz(), [], [], [], []
    gp, gz = [], []
    for b in B:
        b['foot'] = [Polygon(rs[0][:, :2]) for t, rs in b['parts'] if t == 'G']
        b['area'] = sum(x.area for x in b['foot'])
        for t, rs in b['parts']:
            if t == 'R':
                q = Polygon(rs[0][:, :2]).buffer(0)
                if q.area > 1:
                    gp.append(q)
                    gz.append(rs[0][:, 2].min())
    baum = STRtree(gp) if gp else None
    blocked = lambda x, y, z: any(gz[i] > z - .3 for i in baum.query(Point(x, y), predicate='within'))
    strasse = [x[4] for x in LL if x[0] in BREITE or x[1] == 'pedestrian' or x[0] == 'service']
    stb = STRtree(strasse) if strasse else None
    abstand = lambda p: strasse[stb.nearest(p)].distance(p) if stb is not None else 99
    for bi, b in enumerate(B):
        try:
            seed = int(b['id'][-6:], 36)
        except ValueError:
            seed = bi
        rr = np.random.default_rng(seed)
        fn = b['fn']
        grund = float(gy(b['c'][0], b['c'][1])[0]) - yref     # Häuser stehen unverzerrt auf dem überhöhten Gelände
        zb, hh = b['z0'], b['z1'] - b['z0']
        w2 = lambda p: np.c_[p[:, 0] - MX, p[:, 2] - zb + grund, MY - p[:, 1]]
        nw = lambda q: np.array([q[0], q[2], -q[1]])
        shed = b['area'] < 48 or hh < 3.4 or fn in ('2463', '2461', '2723')
        kirche = fn.startswith('304') and hh > 8
        umriss = unary_union(b['foot']) if b['foot'] else Point(*b['c'][:2])
        shopb = not shed and bool(len(G['lp'].query(umriss.buffer(5), predicate='intersects')))
        halle = fn[0] == '2' and not shopb and not shed and b['area'] > 150
        brick = rr.random() < (.5 if halle else .68)
        col = KLINKER[rr.integers(len(KLINKER))] if brick else [.62, .63, .62] if halle and rr.random() < .5 else PUTZ[rr.integers(len(PUTZ))]
        mat = 0 if brick else 1
        if shed and rr.random() < .3:
            mat, col = 4, [[.42, .31, .22], [.33, .27, .22], [.5, .42, .33]][rr.integers(3)]
        fc = [.93, .93, .91] if rr.random() < .8 else [.28, .2, .15]
        cs = []                                              # Dachfarbe aus dem Luftbild
        for g in b['foot']:
            mn = g.bounds
            X, Y = rr.uniform(mn[0], mn[2], 60), rr.uniform(mn[1], mn[3], 60)
            for x, y in np.c_[X, Y][contains_xy(g, X, Y)]:
                c = f[min(Q - 1, max(0, int((N1 - y) * Q / 1000))), min(Q - 1, max(0, int((x - E0) * Q / 1000)))]
                if c.mean() > .16 and 2 * c[1] - c[0] - c[2] < .1:
                    cs.append(c)
        rc = np.median(cs, 0) if len(cs) > 5 else np.array([.45, .29, .24])
        rc = np.clip((rc - rc.mean()) * 1.25 + np.clip(rc.mean() * 1.05, .27, .7), .08, .9)
        key = lambda p, q: tuple(sorted((tuple(np.round(p, 1)), tuple(np.round(q, 1)))))
        kanten = {}
        for t, rs in b['parts']:
            if t == 'R':
                r = rs[0]
                for i in range(len(r)):
                    s = key(r[i], r[(i + 1) % len(r)])
                    kanten[s] = kanten.get(s, 0) + 1
        first, tueren = None, []
        for t, rs in b['parts']:
            r = rs[0]
            nn_ = newell(r)
            if t == 'W':
                if np.linalg.norm(nn_[:2]) < .5:
                    continue
                nn_[2] = 0
                nn_ /= np.linalg.norm(nn_)
                d = np.array([-nn_[1], nn_[0], 0])
                o = r[np.argmin(r @ d)]
                r2 = [np.c_[(q - o) @ d, q[:, 2] - zb] for q in rs]
                pos = np.vstack(rs)
                uv = np.vstack(r2)
                pw = w2(pos)
                pw[uv[:, 1] < .3, 1] -= 1.6                  # Wand bis unter das Gelände ziehen
                netz.add(pw, nw(nn_), uv, col, mat, tri(r2), bi)
                le, zl, zh = r2[0][:, 0].max(), r2[0][:, 1].min(), r2[0][:, 1].max()
                if shed or le < 1.7 or zh - zl < 2:
                    continue
                po = Polygon(r2[0]).buffer(-.22)
                if po.is_empty:
                    continue
                prepare(po)
                nah = abstand(Point(*(o[:2] + d[:2] * le / 2)))
                yaw = math.atan2(nn_[0], -nn_[1])
                isshop = shopb and nah < 19 and zl < 1 and not kirche

                def put(dst, u, z, w, h, c, typ=0, o=o, d=d, yaw=yaw, zb=zb):   # Wand festhalten: die Haustür wird erst nach der Schleife gesetzt
                    p = w2(np.array([[*(o[:2] + d[:2] * u), z + zb]]))[0]
                    dst.append((*p, yaw, w, h, *c, typ))
                if kirche:
                    m = int((le - 1) // 4.2)
                    for i in range(m):
                        u = le * (i + .5) / m
                        if po.contains(box(u - .6, zl + 2.2, u + .6, zl + 5.6)):
                            put(fen, u, zl + 2.2, 1.2, 3.4, (.3, .25, .22), 1)
                    continue
                if halle:
                    m = int(le // 5.5)
                    for i in range(m):
                        u = le * (i + .5) / m
                        X, Y = o[:2] + d[:2] * u + nn_[:2] * .5
                        if zl < .6 and po.contains(box(u - 1.1, 1.6, u + 1.1, 2.6)) and not blocked(X, Y, zb + 2):
                            put(fen, u, 1.6, 1.9, .9, fc)
                    continue
                fh, g0 = (3.1, 3.5) if isshop else (2.8, 0)
                if isshop:
                    m = max(1, int((le - .5) // 3.1))
                    w = (le - .5) / m - .28
                    for i in range(m):
                        u = .25 + (le - .5) * (i + .5) / m
                        X, Y = o[:2] + d[:2] * u + nn_[:2] * .5
                        if w > .9 and po.buffer(.15).contains(box(u - w / 2, .35, u + w / 2, 2.9)) and not blocked(X, Y, zb + 1.5):
                            c = [(.2, .22, .24), (.45, .1, .1), (.1, .25, .2), (.85, .82, .75)][rr.integers(4)]
                            put(laden, u, .12, w, 2.75, c, int(rr.random() < .3) * (1 + rr.integers(4)))
                m = int((le - .7) // 2.55) or (1 if le > 1.9 else 0)
                w = 1.15 if m and le / m > 2.2 else .9
                haust = nah < 30 and not isshop and zl < .6 and le > 5 and m
                if haust:
                    tueren.append((nah, le, put, m))
                for g_ in range(8):
                    if isshop and g_ == 0:
                        continue
                    z = g0 + (g_ - (1 if isshop else 0)) * fh + .95
                    if z < zl or z + 1.3 > zh:
                        continue
                    for i in range(m):
                        u = le * (i + .5) / m
                        if not po.contains(box(u - w / 2, z, u + w / 2, z + 1.3)) or rr.random() < .06:
                            continue
                        X, Y = o[:2] + d[:2] * u + nn_[:2] * .5
                        if blocked(X, Y, zb + z + .6) or (g_ == 0 and haust and i == m // 2):
                            continue
                        put(fen, u, z, w, 1.3, fc)
            elif t == 'R':
                if nn_[2] < 0:
                    nn_ = -nn_
                    rs = [q[::-1] for q in rs]
                    r = rs[0]
                steil, N = nn_[2] < .985, len(r)
                ov = .42 if steil and not kirche and nn_[2] > .25 else .12
                offen = [kanten.get(key(r[i], r[(i + 1) % N]), 0) < 2 for i in range(N)]
                q = r.copy()

                def quer(i):
                    k_ = r[(i + 1) % N] - r[i]
                    s = np.linalg.norm(k_)
                    return np.cross(k_ / s, nn_) if s > 1e-6 else np.zeros(3)

                def laengs(i, j, p):
                    # Ecke i entlang der gemeinsamen Kante (Grat, First, Kehle) hinausschieben, damit Nachbarflächen geschlossen bleiben
                    k_ = r[i] - r[j]
                    s = np.linalg.norm(k_)
                    c = k_ @ p / s if s > 1e-6 else 0
                    return k_ / s * ov / c if c > .3 else p * ov
                for i in range(N):
                    v_, h_ = (i - 1) % N, i
                    pa, pb = quer(v_), quer(h_)
                    if offen[v_] and offen[h_]:
                        den = 1 + pa @ pb
                        q[i] = r[i] + ((pa + pb) / den * ov if den > .35 else pa * ov)
                    elif offen[v_]:
                        q[i] = r[i] + laengs(i, (i + 1) % N, pa)
                    elif offen[h_]:
                        q[i] = r[i] + laengs(i, v_, pb)
                q[:, 2] += .06
                down = np.array([0, 0, -1.]) if abs(nn_[2]) < .02 else np.array([nn_[0], nn_[1], 0]) / np.linalg.norm(nn_[:2]) if steil else np.array([1., 0, 0])
                ax = np.cross(nn_, down)
                ax /= np.linalg.norm(ax)
                sl = np.cross(nn_, ax)
                ringe = [q] + rs[1:]
                v2 = [np.c_[h @ ax, h @ sl] for h in ringe]
                pos, vv = np.vstack(ringe), np.vstack(v2)
                vv = vv - np.floor(vv.min(0) / 10) * 10
                ix = tri(v2)
                if (steil and nn_[2] < .25):
                    vv = np.clip(vv, -300, 300)
                netz.add(w2(pos), nw(nn_), vv, rc if steil else rc * .6 + .22, 2 if steil else 3, ix, bi)
                traufe = [.8, .78, .74] if steil and brick else list(rc * .7)
                for i in range(N):
                    if offen[i]:
                        p0, p1, pp, dz = q[i], q[(i + 1) % N], quer(i), np.array([0, 0, -.2])
                        netz.add(w2(np.array([p0, p1, p1 + dz, p0 + dz])), nw(np.array([pp[0], pp[1], 0]) / (np.linalg.norm(pp[:2]) + 1e-6)),
                                 np.array([[0, 0], [1, 0], [1, .2], [0, .2]], float), traufe, 3, [0, 2, 1, 0, 3, 2], bi)
                if steil and not shed and not kirche and np.ptp(r[:, 2]) > 1.6:
                    top = r[r[:, 2] > r[:, 2].max() - .15]
                    if len(top) >= 2 and (first is None or top[0, 2] > first[2]):
                        first = top[0] * .7 + top[1] * .3
                        firstw = math.atan2(top[1, 1] - top[0, 1], top[1, 0] - top[0, 0])
        if first is not None and not halle and rr.random() < .85:       # Schornstein
            c, a_ = (col if brick else hexc('#8d4a38')), rr.uniform(0, 1.5)
            a_ = firstw                                      # in Richtung des Firsts
            for (sx, sy, z0, z1, cc, mm) in ((.31, .25, -.5, 1.05, c, 0), (.37, .31, 1.05, 1.15, [.6, .6, .6], 3)):
                ec = [np.array([x * math.cos(a_) - y * math.sin(a_), x * math.sin(a_) + y * math.cos(a_), 0]) for x, y in ((-sx, -sy), (sx, -sy), (sx, sy), (-sx, sy))]
                for i in range(4):
                    p, q = first + ec[i], first + ec[(i + 1) % 4]
                    m = np.cross(q - p, [0, 0, 1])
                    netz.add(w2(np.array([p + [0, 0, z0], q + [0, 0, z0], q + [0, 0, z1], p + [0, 0, z1]])), nw(m / np.linalg.norm(m)),
                             np.array([[0, 1], [.6, 1], [.6, 1 + z1 - z0], [0, 1 + z1 - z0]]), cc, mm, [0, 1, 2, 0, 2, 3], bi)
                netz.add(w2(np.array([first + q + [0, 0, z1] for q in ec])), nw(np.array([0, 0, 1])), np.zeros((4, 2)) + np.array([[0, 0], [1, 0], [1, 1], [0, 1]]), cc, 3, [0, 1, 2, 0, 2, 3], bi)
        if tueren:
            _, le, put, m = min(tueren, key=lambda x: x[0])
            put(tuer, le * ((m // 2) + .5) / m, .05, 1.05, 2.1, [(.92, .92, .9), (.25, .15, .1), (.15, .25, .2), (.35, .36, .38)][rr.integers(4)])
    for x in LL:                                             # Straßenlaternen im Ort
        if x[0] in ('secondary', 'tertiary', 'minor') and not innen.is_empty:
            l, d = x[4], 12.
            schritt, ab = (30, 4.6) if x[0] != 'minor' else (42, 3.6)
            while d < l.length:
                p, q = np.array(l.interpolate(d).coords[0]), np.array(l.interpolate(d + .5).coords[0])
                t = (q - p) / (np.linalg.norm(q - p) + 1e-9)
                X = p + np.array([-t[1], t[0]]) * ab
                if rahmen.contains(Point(X)) and innen.contains(Point(X)) and not asphalt.contains(Point(X)) and not (baum is not None and blocked(*X, -99)):
                    lampen.append((X[0] - MX, float(gy(*X)[0]) - yref, MY - X[1], math.atan2(t[1], t[0])))
                d += schritt

    # --- schreiben
    meta, blob = {}, b''

    def ab(name, a, dt):
        nonlocal blob
        a = np.asarray(a)
        a = np.round(a) if a.dtype.kind == 'f' else a
        if dt == 'i2':
            a = np.clip(a, -32768, 32767)
        a = a.astype('<' + dt).ravel()
        blob += b'\0' * (-len(blob) % 4)
        meta[name] = [len(blob), int(a.size), dt]
        blob += a.tobytes()
    F = np.array([1, 1, 1])
    if netz.k:
        p = np.vstack(netz.p)
        ab('pos', np.c_[p[:, :3] * 50, p[:, 3]], 'i2')
        ab('nor', np.c_[np.vstack(netz.n) * 127, np.zeros(netz.k)], 'i1')
        ab('uv', np.vstack(netz.u) * 100, 'i2')
        ab('col', np.vstack(netz.c) * 255, 'u1')
        ab('idx', np.concatenate(netz.i), 'u2' if netz.k < 65536 else 'u4')
    if fk:
        a = np.vstack(fp)
        ab('fpos', np.c_[a[:, :3] * 50, a[:, 3]], 'i2')
        ab('fidx', np.concatenate(fi), 'u2' if fk < 65536 else 'u4')
    for name, l in (('fen', fen), ('tuer', tuer), ('laden', laden)):
        if l:
            a = np.array(l, float)
            ab(name + 'P', np.c_[a[:, :3] * 50, a[:, 3] / math.pi * 32767], 'i2')
            ab(name + 'D', np.c_[np.minimum(a[:, 4:6] * 40, 255), a[:, 9], np.zeros(len(a))], 'u1')
            ab(name + 'C', np.c_[a[:, 6:9] * 255, np.full(len(a), 255)], 'u1')
    if lampen:
        a = np.array(lampen)
        ab('lampen', np.c_[a[:, :3] * 50, a[:, 3] / math.pi * 32767], 'i2')
    if len(T):
        ab('baumP', np.c_[(T[:, 0] - MX) * 50, ty_ * 50, (MY - T[:, 1]) * 50, rng.integers(0, 32767, len(T))], 'i2')
        ab('baumD', np.c_[T[:, 2] * 8, T[:, 3] * 30, T[:, 4], np.zeros(len(T))], 'u1')
        ab('baumC', np.c_[T[:, 5:8] * 255, np.full(len(T), 255)], 'u1')
    xs = E0 + np.arange(101) * 10.
    X, Y = np.meshgrid(xs, N1 - np.arange(101) * 10.)
    ab('hoehe', (gy(X.ravel(), Y.ravel()) - yref) * 50, 'i2')
    meta.update(yref=round(yref, 3), zellen=zelle.tolist(), ids=[b['id'] for b in B])
    if heideraster is not None and heideraster.any():
        ab('heide', heideraster, 'u1')
    j = json.dumps(meta, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(f'{OUT}/{k}.bin', 'wb') as h:
        h.write(gzip.compress(len(j).to_bytes(4, 'little') + j + blob, 9, mtime=0))
    return dict(k=k, b=len(B), t=len(T), v=netz.k, f=len(fen), kb=os.path.getsize(f'{OUT}/{k}.bin') // 1024, y=round(yref, 1))


# ---------------------------------------------------------------- Übersicht
def baue_uebersicht(work):
    im = Image.new('RGB', (4096, 4096))
    for i in range(2):
        for j in range(2):
            im.paste(Image.open(f'{work}/dop/ov_{i}{j}.jpg').convert('RGB').resize((2048, 2048)), (i * 2048, (1 - j) * 2048))
    a = np.array(im).astype(np.float32) / 255
    w = pickle.load(open(f'{work}/wege.pkl', 'rb'))
    hm = np.zeros((4096, 4096), np.uint8)
    for g in w['heide']:
        for p in polys(g):
            cv2.fillPoly(hm, [np.round(np.c_[(np.array(r.coords)[:, 0] - GX0), GY0 + 26000 - np.array(r.coords)[:, 1]] * 4096 / 26000 * 16).astype(np.int32) for r in (p.exterior, *p.interiors)], 255, shift=4)
    hw = hm[..., None].astype(np.float32) / 255 * .85
    a = a * (1 - hw) + heidefarbe(a, np.random.default_rng(3), 4096 / 26000)[1] * hw
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/uebersicht.jpg', quality=74, optimize=True, progressive=True)
    H = np.load(f'{work}/hoehe.npy')[::-1][::5, ::5]           # Zeile 0 = Norden, 50 m
    with open(f'{OUT}/gelaende.bin', 'wb') as h:
        h.write(gzip.compress(np.round((H - REF) * EX * 50).astype('<i2').tobytes(), 9, mtime=0))


def main():
    work = sys.argv[1]
    schritte = sys.argv[2:] or ['gebaeude', 'hoehe', 'wege', 'kacheln', 'uebersicht']
    nur = [s for s in schritte if '_' in s]                   # einzelne Kacheln, z. B. 552_5885
    ti = json.load(open(f'{work}/tiles.json'))
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(f'{work}/pkl', exist_ok=True)
    if 'gebaeude' in schritte:
        with mp.Pool(4) as p:
            for i, k in enumerate(p.imap_unordered(lies_gml, [(work, k) for k in ti['b']], 1)):
                print('gelesen', i + 1, k, flush=True)
    if 'hoehe' in schritte:
        baue_hoehe(work, ti['b'])
    if 'wege' in schritte:
        baue_wege(work)
    if 'kacheln' in schritte or nur:
        idx = {}
        if nur and os.path.exists(f'{OUT}/index.json'):
            idx = {t['k']: t for t in json.load(open(f'{OUT}/index.json'))['kacheln']}
        with mp.Pool(4) as p:
            for i, r in enumerate(p.imap_unordered(kachel, [(work, k) for k in (nur or ti['area'])], 1)):
                idx[r['k']] = r
                print(i + 1, r, flush=True)
        json.dump(dict(ursprung=[CX, CY], ref=REF, ex=EX, bounds=ti['bounds'], uebersicht=[GX0, GY0, 26000, 521],
                       kacheln=[idx[k] for k in sorted(idx)]), open(f'{OUT}/index.json', 'w'), separators=(',', ':'))
    if 'uebersicht' in schritte:
        baue_uebersicht(work)


if __name__ == '__main__':
    main()
