#!/usr/bin/env python3
"""Amtliches Geländemodell DGM1 (1-m-Raster aus Laserbefliegung) laden und als Raster bereitstellen.

Aufruf:
    python3 tools/dgm1.py <arbeitsordner>      lädt fehlende Kacheln nach <arbeitsordner>/dgm1

Die Kacheln sind 1 km groß (Cloud Optimized GeoTIFF, Höhen in m ü. NHN, DHHN2016), die Liste kommt aus dem
offiziellen Verzeichnis des LGLN. Höhengenauigkeit laut LGLN: etwa 0,15 bis 0,3 m im flachen Gelände.

Quelle: © GeoBasis-DE/LGLN, CC BY 4.0
"""
import concurrent.futures as cf
import glob
import json
import os
import subprocess
import sys

import numpy as np

LISTE = 'https://arcgis-geojson.s3.eu-de.cloud-object-storage.appdomain.cloud/dgm1/lgln-opengeodata-dgm1.geojson'
E0, N0, E1, N1 = 536, 5872, 568, 5902                        # km, UTM32


def curl(url, ziel):
    r = subprocess.run(['curl', '-sS', '-f', '-m', '180', '--retry', '3', '-o', ziel + '.teil', url])
    if r.returncode == 0:
        os.rename(ziel + '.teil', ziel)
    return r.returncode == 0


def lade(work):
    d = os.path.join(work, 'dgm1')
    os.makedirs(d, exist_ok=True)
    liste = os.path.join(work, 'dgm1.geojson')
    if not os.path.exists(liste) and not curl(LISTE, liste):
        raise SystemExit('Kachelverzeichnis nicht erreichbar')
    neu = {}
    for f in json.load(open(liste))['features']:
        p = f['properties']
        x, y = int(p['tile_id'][2:5]), int(p['tile_id'][5:9])
        if E0 <= x < E1 and N0 <= y < N1 and p['Aktualitaet'] > neu.get((x, y), ('',))[0]:
            neu[x, y] = p['Aktualitaet'], p['dgm1']
    offen = [(u, f'{d}/{x}_{y}.tif') for (x, y), (_, u) in neu.items() if not os.path.exists(f'{d}/{x}_{y}.tif')]
    with cf.ThreadPoolExecutor(12) as p:
        ok = sum(p.map(lambda a: curl(*a), offen))
    print(f'DGM1: {len(neu)} Kacheln, {ok} von {len(offen)} neu geladen')


def raster(work, zelle=2):
    """Mittelwerte in Zellen von `zelle` m. Zeile 0 = Süden. Rückgabe: Raster, Ost und Nord der linken unteren Ecke."""
    import rasterio
    n = 1000 // zelle
    fs = glob.glob(os.path.join(work, 'dgm1', '*.tif'))
    k = [tuple(int(v) for v in os.path.basename(f)[:-4].split('_')) for f in fs]
    x0, y0 = min(a for a, _ in k), min(b for _, b in k)
    H = np.full(((max(b for _, b in k) - y0 + 1) * n, (max(a for a, _ in k) - x0 + 1) * n), np.nan, np.float32)

    def lies(i):
        x, y = k[i]
        with rasterio.open(fs[i]) as r:
            a = r.read(1, masked=True).filled(np.nan)[::-1]
        H[(y - y0) * n:(y - y0 + 1) * n, (x - x0) * n:(x - x0 + 1) * n] = np.nanmean(a.reshape(n, zelle, n, zelle), axis=(1, 3))
    with cf.ThreadPoolExecutor(4) as p:
        list(p.map(lies, range(len(fs))))
    if np.isnan(H).any():                                    # Lücken mit dem nächsten Wert füllen
        from scipy import ndimage
        i = ndimage.distance_transform_edt(np.isnan(H), return_distances=False, return_indices=True)
        H = H[tuple(i)]
    return H, x0 * 1000, y0 * 1000


if __name__ == '__main__':
    lade(sys.argv[1])
