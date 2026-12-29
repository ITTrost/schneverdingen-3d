#!/usr/bin/env python3
"""Verlauf der Straßen mit Namen oder Nummer für den Fahrmodus (stadt/js/fahren.js) bauen.

Aufruf: python3 tools/stadt_strassen.py <arbeitsordner>     (Rohdaten wie bei stadt_daten.py)
Ergebnis: data/stadt/strassen.json = [[Name, Linie, Linie …], …]; Linie = [x, z, dx, dz, dx, dz …] in ganzen Metern
Koordinaten: x = Ost - 552700, z = 5885800 - Nord. Quelle: OpenStreetMap (ODbL).
"""
import glob
import gzip
import json
import os
import re
import sys

import mapbox_vector_tile as mvt
import numpy as np
from shapely import transform, unary_union
from shapely.geometry import LineString, shape
from shapely.ops import linemerge

from stadt_karte import LL, N, ROOT, TO, R, kurz, lin

# nur befahrbare Straßen: Wanderwege heißen in OpenStreetMap ebenfalls nach etwas
FAHRBAR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track'}
NUMMER = re.compile(r'^([ABKL])\s*(\d+)$')


def main():
    work = sys.argv[1]
    gj = json.load(open(os.path.join(ROOT, 'data', 'gemeindegrenze.geojson')))
    zone = transform(unary_union([shape(f['geometry']) for f in gj['features']]), lambda c: np.c_[LL.transform(c[:, 0], c[:, 1])]).buffer(150)
    name = {}
    for f in sorted(glob.glob(f'{work}/vt/*.pbf')):
        tx, ty = map(int, os.path.basename(f)[:-4].split('_'))
        d = open(f, 'rb').read()
        t = mvt.decode(gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d)
        for ft in t.get('transportation_name', {}).get('features', []):
            g, p = ft['geometry'], ft['properties']
            ref = str(p.get('ref') or '')
            nm = p.get('name') or NUMMER.sub(r'\1 \2', ref.split(';')[0])   # die B 3 hat bei Barrl keinen Namen, nur eine Nummer
            if not nm or p.get('class') not in FAHRBAR:
                continue
            for q in [g['coordinates']] if g['type'] == 'LineString' else g['coordinates'] if g['type'] == 'MultiLineString' else []:
                if len(q) > 1:
                    a = np.array(q, float)
                    name.setdefault(nm, []).append(LineString(np.c_[TO.transform(((tx + a[:, 0] / 4096) / N * 2 - 1) * R, (1 - (ty + 1 - a[:, 1] / 4096) / N * 2) * R)]))
    out = []
    for nm, ls in sorted(name.items()):
        g = unary_union(ls).intersection(zone)
        g = linemerge(g) if g.geom_type == 'MultiLineString' else g
        q = [k for k in (kurz(l, .8) for l in lin(g) if l.length > 5) if k]
        if q:
            out.append([nm, *q])
    p = os.path.join(ROOT, 'data', 'stadt', 'strassen.json')
    json.dump(out, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('strassen.json', os.path.getsize(p) // 1024, 'kB;', len(out), 'Straßen')


if __name__ == '__main__':
    main()
