#!/usr/bin/env python3
"""Geländehöhe der Gebäude in data/lod2/*.bin an ein neues Höhenraster anpassen, ohne alles neu umzuwandeln.

Aufruf:  python3 tools/lod2_hoehen.py <dem.npz aus tools/build_dem.py> data/lod2
Das Format der Dateien beschreibt write_tile() in tools/build_lod2.py; geändert wird nur die Spalte „Geländehöhe“.
"""
import glob
import os
import struct
import sys

import numpy as np
from pyproj import Transformer

from build_lod2 import METER, MX0, MY0, Dem


def main():
    dem, zu_utm = Dem(sys.argv[1]), Transformer.from_crs(4326, 25832, always_xy=True)
    alle = []
    for p in sorted(glob.glob(os.path.join(sys.argv[2], '*.bin'))):
        d = bytearray(open(p, 'rb').read())
        n, _, cx, cy, q = struct.unpack_from('<IIfff', d, 4)
        o = 24
        pos = np.frombuffer(d, '<i2', 3 * n, o).reshape(-1, 3) * q + [cx, cy, 0]
        bid = np.frombuffer(d, '<u2', n, o + 16 * n)         # nach pos (6n), normal (4n), info (4n), u (2n)
        base = np.frombuffer(d, '<i2', n, o + 18 * n).copy()
        u, erst, inv = np.unique(bid, return_index=True, return_inverse=True)
        unten = pos[:, 2] < .05                              # Mitte aus den Fußpunkten der Wände
        w = np.bincount(inv, unten) > 0
        g = np.where(w[inv], unten, 1.)
        x, y = (np.bincount(inv, pos[:, i] * g) / np.bincount(inv, g) for i in (0, 1))
        lon = (MX0 + x * METER) * 360 - 180
        lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (MY0 - y * METER)))))
        e, nn = zu_utm.transform(lon, lat)
        neu = np.round([dem.at(a, b) * 10 for a, b in zip(e, nn)]).astype('<i2')
        alle.append(neu - base[erst])
        d[o + 18 * n:o + 20 * n] = neu[inv].astype('<i2').tobytes()
        open(p, 'wb').write(d)
    a = np.concatenate(alle) / 10
    print(f'{len(a)} Gebäude, Änderung im Mittel {a.mean():+.2f} m, 90 % unter {np.percentile(abs(a), 90):.1f} m, höchstens {abs(a).max():.1f} m')


if __name__ == '__main__':
    main()
