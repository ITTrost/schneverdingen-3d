#!/usr/bin/env python3
"""Bodenbild und Bäume rund um Camp Reinsehlen mit dem echten Oberflächenmodell nachbessern.

Aufruf: python3 tools/stadt_praerie.py <arbeitsordner>     nach stadt_daten.py, einmalig je frisch gebauter Kachel
Braucht im Arbeitsordner: dop/<k>.jpg, dgm1/<k>.tif und dom1/<k>.tif (DOM1 des LGLN).
- Wo stadt_daten.py wegen des grob gestuften Höhenbildes Bäume vermutet hat, das DOM1 aber freie Fläche zeigt, entfallen
  die Bäume, und das Luftbild kommt zurück.
- Alle Bäume bekommen ihre wahre Höhe. Laubbäume rund um Lodge und Zufahrt werden Birken (baumD, 4. Wert = 1).
- Der Magerrasen des alten Flugfelds bekommt den goldenen Ton des trockenen Grases im Sommer.
"""
import sys

import cv2
import numpy as np
import rasterio
from PIL import Image
from scipy import ndimage

import stadt_fahrbahn as sf

CX, CY = 552700, 5885800
KACHELN = ('554_5888', '554_5889', '555_5888', '555_5889')
PRAERIE = [(1793, -4121), (1971, -4114), (2557, -4064), (2650, -3986), (2678, -3893), (2814, -3729), (3157, -3621), (3136, -3457), (3086, -3143), (2857, -2829),
           (2328, -2857), (2214, -2886), (2165, -2970), (2160, -3010), (2128, -3062), (2092, -3076), (2064, -3068), (2010, -3128), (1990, -3140), (1950, -3192), (1908, -3228), (1912, -3262), (1885, -3275),
           (1850, -3318), (1845, -3345), (1800, -3392), (1740, -3405), (1640, -3450), (1600, -3480), (1530, -3520)]
BIRKEN = [(1715, -3410), (1850, -3400), (1930, -3280), (2010, -3140), (2075, -3080), (2130, -2960), (2260, -2870), (2230, -2820), (2110, -2880), (2000, -2890), (1950, -3010), (1890, -3100), (1720, -3300)]
GOLD = np.array([1.11, 1.01, .85], np.float32)


def maske(x0, z0, q, m):
    """Weiche Maske der Prärie für ein Bild mit linker oberer Ecke (x0, z0) und m Metern je Bildpunkt."""
    b = np.zeros((q, q), np.uint8)
    cv2.fillPoly(b, [np.round([((x - x0) / m * 16, (z - z0) / m * 16) for x, z in PRAERIE]).astype(np.int32)], 255, shift=4)
    return cv2.GaussianBlur(b, (0, 0), max(1, 9 / m)).astype(np.float32)[..., None] / 255


def golden(a, m, saat):
    r = np.random.default_rng(saat).standard_normal((a.shape[0] // 24 + 2,) * 2).astype(np.float32)
    w = cv2.resize(cv2.GaussianBlur(r, (0, 0), 1.2), a.shape[1::-1], interpolation=cv2.INTER_CUBIC)[..., None]
    hell = np.clip((a.mean(2, keepdims=True) - .26) / .14, 0, 1)            # Schatten und Bäume bleiben, wie sie sind
    return a * (1 + (GOLD - 1 + .05 * w * np.array([1, .7, .3], np.float32)) * m * hell)


def kachel(work, k):
    e, n = (int(v) for v in k.split('_'))
    lies = lambda p: rasterio.open(f'{work}/{p}/{k}.tif').read(1).astype(np.float32)
    dom, dgm = lies('dom1'), lies('dgm1')
    f = dom.shape[0] // 1000
    hoch = (dom[f // 2::f, f // 2::f] if f > 1 else dom) - dgm
    # --- Bäume
    meta, D = sf.lies_bin(k)
    P, ist = D['baumP'].reshape(-1, 4), ndimage.maximum_filter(hoch, 7)
    x, y = np.clip(P[:, 0] * .02 + 500, 0, 999).astype(int), np.clip(P[:, 2] * .02 + 500, 0, 999).astype(int)
    da = ist[y, x] >= 1.6
    grenzen = meta['zellen']
    for q in ('baumP', 'baumD', 'baumC'):
        D[q] = D[q].reshape(-1, 4)[da].ravel()
    B = D['baumD'].reshape(-1, 4)
    B[:, 0] = np.clip(ist[y, x][da] * 8, 24, 255)              # wahre Höhe aus dem DOM1
    wx, wz = P[da, 0] * .02 + e * 1000 + 500 - CX, P[da, 2] * .02 + CY - n * 1000 - 500
    birke = np.array([cv2.pointPolygonTest(np.array(BIRKEN, np.float32), (float(a), float(b)), False) > 0 and (int(a * 3) + int(b * 7)) % 9 > 0 for a, b in zip(wx, wz)], bool) & (B[:, 2] == 0)
    B[birke, 3] = 1
    B[birke, 1] = np.clip(np.maximum(B[birke, 1], B[birke, 0] / 8 * .2 * 30), 45, 125)
    C = D['baumC'].reshape(-1, 4)
    C[birke, :3] = np.clip(C[birke, :3] * np.array([1.12, 1.2, .95]) + [8, 14, 0], 0, 255).astype(np.uint8)
    D['baumD'], D['baumC'] = B.ravel(), C.ravel()
    summe = np.r_[0, np.cumsum(da)]
    meta['zellen'] = [int(summe[i]) for i in grenzen]
    sf.schreibe_bin(k, meta, D)
    # --- Bodenbild
    a = np.asarray(Image.open(f'{sf.OUT}/{k}.webp').convert('RGB')).astype(np.float32) / 255
    q = a.shape[0]
    luft = cv2.resize(cv2.cvtColor(cv2.imread(f'{work}/dop/{k}.jpg'), cv2.COLOR_BGR2RGB), (q, q), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    frei = cv2.resize(cv2.erode((hoch < 1.2).astype(np.uint8), np.ones((5, 5))), (q, q), interpolation=cv2.INTER_NEAREST) > 0
    gruen = lambda b: 2 * b[..., 1] - b[..., 0] - b[..., 2]
    dunkler = (a.mean(2) < luft.mean(2) - .03) & (a[..., 1] > a[..., 0]) & (a[..., 1] > a[..., 2])
    neu = frei & ((gruen(a) > gruen(luft) + .06) | dunkler) & (np.abs(a - luft).max(2) > .035) & (luft.mean(2) > .2)   # nur die grüne Ersatzfarbe unter vermeintlichen Kronen
    w = cv2.GaussianBlur(cv2.morphologyEx(neu.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))).astype(np.float32), (0, 0), 1.2)[..., None]
    a = a * (1 - w) + luft * w
    a = golden(a, maske(e * 1000 - CX, CY - n * 1000 - 1000, q, 1000 / q), e + n)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{sf.OUT}/{k}.webp', quality=66, method=4)
    print(k, 'Bäume entfernt', int((~da).sum()), 'Birken', int(birke.sum()), 'Boden zurückgeholt %.1f ha' % (neu.mean() * 100))


def uebersicht():
    d, (gx, gy) = 26000 / 4096, (539000, 5874000)
    a = np.asarray(Image.open(f'{sf.OUT}/uebersicht.jpg').convert('RGB')).astype(np.float32) / 255
    a = golden(a, maske(gx - CX, CY - gy - 26000, 4096, d), 7)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{sf.OUT}/uebersicht.jpg', quality=80, optimize=True, progressive=True)


if __name__ == '__main__':
    for k in KACHELN:
        kachel(sys.argv[1], k)
    uebersicht()
