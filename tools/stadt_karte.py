#!/usr/bin/env python3
"""Namen, Orte, Linien und Flächen für die Ebenen der 3D-Szene (stadt/) bauen.

Aufruf: python3 tools/stadt_karte.py <arbeitsordner>     (Rohdaten wie bei stadt_daten.py)
Ergebnis: data/stadt/karte.json und data/stadt/ebenen.png (R = Heide, G = Wald, B = Moor und Wasser)
Koordinaten: ganze Meter, x = Ost - 552700, z = 5885800 - Nord. Quelle: OpenStreetMap (ODbL).
"""
import glob
import gzip
import json
import math
import os
import pickle
import sys

import cv2
import mapbox_vector_tile as mvt
import numpy as np
from pyproj import Transformer
from shapely import STRtree, make_valid, transform, unary_union
from shapely.geometry import LineString, Point, Polygon, shape
from shapely.ops import linemerge

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CX, CY = 552700, 5885800
N, R = 2**14, 20037508.342789244
TO = Transformer.from_crs(3857, 25832, always_xy=True)
LL = Transformer.from_crs(4326, 25832, always_xy=True)

# OpenMapTiles-Klasse -> Gruppe im Info-Feld
GRUPPEN = {
    'Bus & Bahn': 'bus railway',
    'Essen & Trinken': 'restaurant cafe fast_food bar beer ice_cream',
    'Einkaufen': 'shop grocery bakery clothing_store alcohol_shop hairdresser butcher florist optician furniture jewelry '
                 'bicycle mobile_phone books gift toys shoes chemist doityourself laundry art_gallery car travel_agency music',
    'Gesundheit': 'pharmacy doctors dentist hospital veterinary',
    'Bildung & Kinder': 'school college library kindergarten playground',
    'Freizeit & Tourismus': 'park attraction museum lodging campsite swimming_pool swimming sports_centre pitch garden theatre '
                            'cinema water_park golf equestrian stadium picnic_site',
    'Öffentlich & Dienste': 'town_hall police fire_station post bank place_of_worship office cemetery',
}
GRUPPE = {k: i for i, v in enumerate(GRUPPEN.values()) for k in v.split()}
# Rang der Beschriftung: 0 = von weitem, 3 = nur nah
RANG = {'railway': 0, 'town_hall': 0, 'museum': 1, 'place_of_worship': 1, 'school': 1, 'hospital': 1, 'cemetery': 2, 'grocery': 1, 'library': 1,
        'fire_station': 1, 'police': 1, 'park': 1, 'attraction': 1, 'sports_centre': 1, 'swimming_pool': 2, 'water_park': 1, 'campsite': 1, 'theatre': 1,
        'restaurant': 2, 'cafe': 2, 'ice_cream': 2, 'pharmacy': 2, 'lodging': 2, 'bank': 2, 'bakery': 2}
KLASSE = {'motorway': 0, 'trunk': 0, 'primary': 1, 'secondary': 2, 'tertiary': 3, 'minor': 4, 'service': 4, 'track': 5, 'path': 5}


def lin(g):
    if g.is_empty:
        return []
    return [g] if g.geom_type == 'LineString' else [q for p in getattr(g, 'geoms', []) for q in lin(p)]


def pol(g):
    if g.is_empty:
        return []
    return [g] if g.geom_type == 'Polygon' else [q for p in getattr(g, 'geoms', []) for q in pol(p)]


def kurz(l, tol=1.0):
    """Linie als flache Liste ganzer Meter, ab dem zweiten Punkt als Differenz."""
    a = np.round(np.array(l.simplify(tol).coords)[:, :2] - [CX, CY]) * [1, -1]
    a = a[np.r_[True, np.any(np.diff(a, axis=0) != 0, axis=1)]]
    return np.r_[a[:1], np.diff(a, axis=0)].astype(int).ravel().tolist() if len(a) > 1 else None


def main():
    work = sys.argv[1]
    gj = json.load(open(os.path.join(ROOT, 'data', 'gemeindegrenze.geojson')))
    gem = unary_union([shape(f['geometry']) for f in gj['features']])
    gem = transform(gem, lambda c: np.c_[LL.transform(c[:, 0], c[:, 1])])
    zone = gem.buffer(150)
    weg, name, poi, orte = {}, {}, {}, {}
    fl = {'heide': [], 'wald': [], 'moor': [], 'schutz': []}
    for f in sorted(glob.glob(f'{work}/vt/*.pbf')):
        tx, ty = map(int, os.path.basename(f)[:-4].split('_'))
        d = open(f, 'rb').read()
        t = mvt.decode(gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d)

        def conv(co):
            a = np.array(co, float)
            return np.c_[TO.transform(((tx + a[:, 0] / 4096) / N * 2 - 1) * R, (1 - (ty + 1 - a[:, 1] / 4096) / N * 2) * R)]
        for lay in ('transportation', 'transportation_name'):
            for ft in t.get(lay, {}).get('features', []):
                g, p = ft['geometry'], ft['properties']
                ls = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates'] if g['type'] == 'MultiLineString' else []
                for q in ls:
                    if len(q) < 2:
                        continue
                    if lay == 'transportation':
                        k = 'bahn' if p.get('class') == 'rail' else KLASSE.get(p.get('class'))
                        if k is not None:
                            weg.setdefault(k, []).append(LineString(conv(q)))
                    elif p.get('name'):
                        name.setdefault(p['name'], []).append(LineString(conv(q)))
        for ft in t.get('poi', {}).get('features', []):
            p, g = ft['properties'], ft['geometry']
            c = p.get('class')
            if g['type'] != 'Point' or not p.get('name') or c not in GRUPPE:
                continue
            q = conv([g['coordinates']])[0]
            if zone.contains(Point(q)):
                poi[(p['name'], round(q[0] / 25), round(q[1] / 25))] = [p['name'], GRUPPE[c], RANG.get(c, 3), *np.round((q - [CX, CY]) * [1, -1]).astype(int).tolist()]
        for ft in t.get('place', {}).get('features', []):
            p, g = ft['properties'], ft['geometry']
            if g['type'] == 'Point' and p.get('name'):
                q = conv([g['coordinates']])[0]
                if gem.contains(Point(q)):
                    orte[p['name']] = [p['name'], {'town': 0, 'village': 1, 'suburb': 1}.get(p.get('class'), 2), *np.round((q - [CX, CY]) * [1, -1]).astype(int).tolist()]
        for lay in ('landcover', 'water', 'park'):
            for ft in t.get(lay, {}).get('features', []):
                p, g = ft['properties'], ft['geometry']
                ziel = {'water': 'moor', 'park': 'schutz' if p.get('class') in ('wildlife_refuge', 'nature_reserve') else None}.get(lay) if lay != 'landcover' else \
                    'heide' if p.get('subclass') == 'heath' else 'wald' if p.get('class') == 'wood' else 'moor' if p.get('class') == 'wetland' else None
                pl = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []
                for q in pl if ziel else []:
                    q = [conv(r) for r in q if len(r) > 3]
                    if q:
                        fl[ziel].append(make_valid(Polygon(q[0], q[1:])))

    linien = {}
    for k, ls in weg.items():
        g = unary_union(ls).intersection(zone)
        g = linemerge(g) if g.geom_type == 'MultiLineString' else g
        linien[str(k)] = [q for q in (kurz(l, 1.2) for l in lin(g) if l.length > 8) if q]
    # Kachelgrenzen schneiden Schutzgebiete auf: mit kleinem Puffer verschmelzen
    s = unary_union([g.buffer(1.5) for g in fl['schutz']]).buffer(-1.5).intersection(zone)
    linien['schutz'] = [q for p in pol(s) if p.area > 5000 for q in (kurz(LineString(r.coords), 2) for r in (p.exterior, *p.interiors)) if q]
    linien['grenze'] = [kurz(LineString(r.coords), 2) for p in pol(gem) for r in (p.exterior, *p.interiors)]

    namen = []
    for nm, ls in sorted(name.items()):
        g = unary_union(ls).intersection(zone)
        g = linemerge(g) if g.geom_type == 'MultiLineString' else g
        fest = []
        for l in sorted(lin(g), key=lambda x: -x.length):
            m = max(1, round(l.length / 260))
            if l.length < 25:
                continue
            for i in range(m):
                d = l.length * (i + .5) / m
                p, a, e = (np.array(l.interpolate(max(0, min(l.length, d + o))).coords[0]) for o in (0, -12, 12))
                if any(math.dist(p, x) < 150 for x in fest):
                    continue
                fest.append(p)
                v = (e - a) / (np.linalg.norm(e - a) + 1e-9)
                namen += [[nm, *np.round((p - [CX, CY]) * [1, -1]).astype(int).tolist(), int(round(math.degrees(math.atan2(-v[1], v[0]))))]]
    # gleiche Straßennamen zusammenfassen: [Name, x, z, Winkel, x, z, Winkel …]
    st = {}
    for nm, x, z, w in namen:
        st.setdefault(nm, []).extend([x, z, w])
    # Von Hand berichtigte Orte gehen vor
    korr = json.load(open(os.path.join(ROOT, 'tools', 'orte_korrektur.json')))['poi']
    neu = {v[0] for v in korr}
    poi = {k: v for k, v in poi.items() if v[0] not in neu} | {(v[0], 0, 0): list(v) for v in korr}
    # Höhe des Gebäudes unter jedem Ort, damit die Beschriftung über dem Dach steht
    keys = {f'{(v[3] + CX) // 1000}_{(CY - v[4]) // 1000}' for v in poi.values()}
    haus, hoch = [], []
    for k in keys:
        if os.path.exists(f'{work}/pkl/{k}.pkl'):
            for b in pickle.load(open(f'{work}/pkl/{k}.pkl', 'rb')):
                for t, rs in b['parts']:
                    if t == 'G':
                        haus.append(Polygon(rs[0][:, :2]).buffer(3))
                        hoch.append(b['z1'] - b['z0'])
    baum = STRtree(haus)
    for v in poi.values():
        i = baum.query(Point(v[3] + CX, CY - v[4]), predicate='within')
        v.append(int(round(max((hoch[j] for j in i), default=0))))
    out = dict(gruppen=list(GRUPPEN), strassen=[[k, *v] for k, v in st.items()], poi=sorted(poi.values()), orte=sorted(orte.values()), linien=linien)
    p = os.path.join(ROOT, 'data', 'stadt', 'karte.json')
    json.dump(out, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('karte.json', os.path.getsize(p) // 1024, 'kB;', len(st), 'Straßen,', len(poi), 'Orte,', len(orte), 'Ortsteile,', {k: len(v) for k, v in linien.items()})

    # Flächen als Masken über dem Gemeindegebiet, gleiche Ausdehnung wie das Übersichtsbild (26 km ab 539000/5874000)
    S, F = 2600, 2600 / 26000
    m = np.zeros((S, S, 3), np.uint8)
    for i, k in enumerate(('heide', 'wald', 'moor')):
        c = np.zeros((S, S), np.uint8)
        for g in fl[k]:
            for p in pol(g):
                cv2.fillPoly(c, [np.round(np.c_[(np.array(r.coords)[:, 0] - 539000), 5900000 - np.array(r.coords)[:, 1]] * F * 16).astype(np.int32) for r in (p.exterior, *p.interiors)], 255, cv2.LINE_AA, 4)
        m[..., 2 - i] = c
    p = os.path.join(ROOT, 'data', 'stadt', 'ebenen.png')
    cv2.imwrite(p, m, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    print('ebenen.png', os.path.getsize(p) // 1024, 'kB')


if __name__ == '__main__':
    main()
