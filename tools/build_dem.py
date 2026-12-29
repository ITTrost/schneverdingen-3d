#!/usr/bin/env python3
"""Geländekacheln der Karte aus dem amtlichen DGM1 des LGLN bauen (1-m-Raster aus Laserbefliegung).

Aufruf:
    python3 tools/dgm1.py <arbeitsordner>          (einmal: lädt die DGM1-Kacheln)
    python3 tools/build_dem.py <arbeitsordner> data/dem

Ausgabe:
  data/dem/{z}/{x}/{y}.png  Terrain-RGB-Kacheln (Mapbox-Kodierung) für MapLibre, z 10–13
  data/relief/{z}/{x}/{y}.png  Reliefschattierung (RGBA, 5-fach verstärkt), z 10–13
  <arbeitsordner>/dem.npz   Höhenraster (UTM32, 10 m) für tools/build_lod2.py und tools/lod2_hoehen.py

Quelle: © GeoBasis-DE/LGLN, DGM1 (CC BY 4.0)
"""
import math
import os
import sys

import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy import ndimage

import dgm1

RES = 10.0                                   # Meter je Rasterzelle
LNG0, LAT0, LNG1, LAT1 = 9.58, 53.0, 9.99, 53.25  # Kachelbereich
ZOOMS = range(10, 14)


def encode(h):
    v = np.clip(np.round((h + 10000) * 10), 0, 2 ** 24 - 1).astype(np.uint32)
    return np.dstack([(v >> 16) & 255, (v >> 8) & 255, v & 255]).astype(np.uint8)


def hillshade(z, zfactor=5.0, azimuth=315.0, altitude=40.0):
    """Schattierung 0..1 (flach = sin(Höhe)); Licht aus Nordwest."""
    dy, dx = np.gradient(z * zfactor, RES)          # Zeilen laufen nach Süden
    slope = np.arctan(np.hypot(dx, dy))
    aspect = np.arctan2(-dy, dx)                    # Richtung des Gefälles
    az = math.radians(360.0 - azimuth + 90.0)
    alt = math.radians(altitude)
    hs = np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
    return np.clip(hs, 0, 1), math.sin(alt)


def relief_rgba(h, flat):
    """Schatten dunkelbraun, Lichtseiten weiß, jeweils mit Transparenz."""
    d = h - flat
    rgba = np.zeros(h.shape + (4,), dtype=np.uint8)
    shade = d < 0
    rgba[shade, :3] = (52, 40, 28)
    rgba[~shade, :3] = (255, 252, 240)
    a = np.where(shade, np.clip(-d * 2.6, 0, 0.72), np.clip(d * 1.6, 0, 0.35))
    rgba[..., 3] = (a * 255).astype(np.uint8)
    return rgba


def write_tiles(z, e0, n1, out, zooms=ZOOMS, render=None):
    to_utm = Transformer.from_crs(4326, 25832, always_xy=True)
    n_tiles = 0
    for zoom in zooms:
        n = 2 ** zoom
        x0 = int((LNG0 + 180) / 360 * n)
        x1 = int((LNG1 + 180) / 360 * n)
        ty = lambda lat: int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
        y0, y1 = ty(LAT1), ty(LAT0)
        for tx in range(x0, x1 + 1):
            for tyy in range(y0, y1 + 1):
                # Pixelmitten der Kachel -> lon/lat -> UTM -> Raster
                px = (np.arange(256) + 0.5) / 256
                lon = (tx + px) / n * 360 - 180
                yy = (tyy + px) / n
                lat = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * yy))))
                LON, LAT = np.meshgrid(lon, lat)
                e, nn = to_utm.transform(LON, LAT)
                col = (e - e0) / RES - 0.5
                row = (n1 - nn) / RES - 0.5
                h = ndimage.map_coordinates(z, [row, col], order=1, mode='nearest')
                d = os.path.join(out, str(zoom), str(tx))
                os.makedirs(d, exist_ok=True)
                Image.fromarray(render(h) if render else encode(h)).save(os.path.join(d, f'{tyy}.png'), optimize=True)
                n_tiles += 1
    return n_tiles


def main():
    work, out = sys.argv[1], sys.argv[2]
    os.makedirs(work, exist_ok=True)
    H, e0, n0 = dgm1.raster(work, int(RES))
    z = H[::-1]                                  # Zeile 0 = Norden
    n1 = n0 + len(z) * RES
    np.savez_compressed(os.path.join(work, 'dem.npz'), z=z, e0=e0, n1=n1, res=RES)
    print(f'Höhen {z.min():.1f} – {z.max():.1f} m', flush=True)
    print('Kacheln', write_tiles(z, e0, n1, out))
    hs, flat = hillshade(ndimage.gaussian_filter(z, 1.2))   # leicht geglättet, sonst wirken Gräben und Wege überscharf
    rel = os.path.join(os.path.dirname(os.path.normpath(out)), 'relief')
    print('Reliefkacheln', write_tiles(hs, e0, n1, rel, range(10, 14), lambda h: relief_rgba(h, flat)))


if __name__ == '__main__':
    main()
