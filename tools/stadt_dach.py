#!/usr/bin/env python3
"""Liste aller amtlichen Überdachungen (Carports, Terrassendächer, Balkondächer) je Kachel.

Aufruf: python3 tools/stadt_dach.py [ARBEITSORDNER]
Liest data/lod2/*.json und schreibt data/stadt/dach.json. Im Katastermodell sind diese
Bauten volle Klötze; stadt/js/ueberdachung.js macht daraus Dächer auf Pfosten. Mit Arbeitsordner (pkl/ aus tools/stadt_daten.py) kommen Eingangsvordächer
dazu: „Nebengebäude“ unter 6,5 m², die direkt an einem Haus kleben.
"""
import glob, json, os, pickle, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = {}


def vordaecher(pfad):
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    from shapely.strtree import STRtree
    L = []
    for b in pickle.load(open(pfad, 'rb')):
        g = [Polygon(r[0][:, :2]).buffer(0) for t, r in b['parts'] if t == 'G' and len(r[0]) > 2]
        if g:
            L.append((b, unary_union(g)))
    baum = STRtree([g for _, g in L]) if L else None
    for i, (b, g) in enumerate(L):
        if b['fn'] != '1610' and g.area < 6.5 and 2.1 < b['z1'] - b['z0'] < 3.6:
            if any(j != i and L[j][1].area > 45 and g.boundary.intersection(L[j][1].buffer(.25)).length > 1.2 for j in baum.query(g.buffer(.25))):
                yield b['id']


for p in sorted(glob.glob(f'{ROOT}/data/lod2/*_*.json')):
    k = os.path.basename(p)[:-5]
    ids = [x['id'] for x in json.load(open(p)) if x.get('fc') == '51009_1610']
    if len(sys.argv) > 1 and os.path.exists(f'{sys.argv[1]}/pkl/{k}.pkl'):
        ids += vordaecher(f'{sys.argv[1]}/pkl/{k}.pkl')
    if ids and os.path.exists(f'{ROOT}/data/stadt/{k}.bin'):
        D[k] = ids
json.dump(D, open(f'{ROOT}/data/stadt/dach.json', 'w'), separators=(',', ':'))
print(len(D), 'Kacheln', sum(map(len, D.values())), 'Überdachungen')
