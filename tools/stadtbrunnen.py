#!/usr/bin/env python3
"""Stadtbrunnen am Rathaus: Baum und Figuren aus weichen Körpern formen -> data/stadtbrunnen.bin

Aufruf:  python3 tools/stadtbrunnen.py [vorschau.png]      braucht numpy, scikit-image, fast-simplification

Jede Figur besteht aus Kegelstümpfen mit runden Enden und Ellipsoiden, die ineinander verschmelzen (Abstandsfeld).
Maße und Standorte sind aus fünf Fotos eingemessen. Eigene Ausführung in vereinfachter Form, kein Abguss.
Koordinaten der Datei: x Ost, y hoch, z Süd in Metern ab Brunnenmitte und Platzhöhe.
Inhalt (gzip): uint32 Punkte, uint32 Dreiecke, int16 xyz je 0,25 mm, int8 Normale xyz + uint8 Tönung, uint16 Dreiecke.
"""
import gzip
import multiprocessing as mp
import os
import sys

import fast_simplification
import numpy as np
from skimage import measure

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R_BERG, H_BERG = 3.97, .81                                   # gepflasterter Hügel, wie in stadt/js/brunnen.js


def berg(x, z):
    return H_BERG * np.maximum(0, 1 - (np.hypot(x, z) / R_BERG)**1.6)


class Form:
    """Sammelt Körper; jeder Körper verschmilzt über k Meter mit dem Rest."""
    def __init__(self):
        self.T = []

    def kegel(self, a, b, r0, r1=None, k=.03):
        self.T.append(('k', np.array(a, float), np.array(b, float), r0, r0 if r1 is None else r1, k))
        return self

    def zug(self, *P, k=.03):
        """Folge von (x, y, z, r)"""
        for p, q in zip(P, P[1:]):
            self.kegel(p[:3], q[:3], p[3], q[3], k)
        return self

    def ei(self, m, r, k=.03, dreh=None):
        self.T.append(('e', np.array(m, float), np.array(r, float), dreh, None, k))
        return self

    def weg(self, m, r, k=.02):
        """Mulde: Ellipsoid abziehen"""
        self.T.append(('m', np.array(m, float), np.array(r, float), None, None, k))
        return self

    def grenzen(self):
        lo, hi = np.full(3, 9.), np.full(3, -9.)
        for t in self.T:
            if t[0] == 'k':
                for p, r in ((t[1], t[3]), (t[2], t[4])):
                    lo, hi = np.minimum(lo, p - r), np.maximum(hi, p + r)
            elif t[0] == 'e':
                r = np.full(3, t[2].max()) if t[3] is not None else t[2]
                lo, hi = np.minimum(lo, t[1] - r), np.maximum(hi, t[1] + r)
        return lo - .06, hi + .06

    def feld(self, P):
        d = np.full(P.shape[1:], 9., np.float32)
        for art, a, b, r0, r1, k in self.T:
            if art == 'k':
                v = b - a
                l = max(1e-9, v @ v)
                q = [P[i] - a[i] for i in range(3)]
                t = np.clip((q[0] * v[0] + q[1] * v[1] + q[2] * v[2]) / l, 0, 1)
                e = np.sqrt(sum((q[i] - v[i] * t)**2 for i in range(3))) - (r0 + (r1 - r0) * t)
            else:
                q = [P[i] - a[i] for i in range(3)]
                if r0 is not None:                           # um x, dann um y, dann um z kippen (Grad)
                    M = drehung(*r0).T
                    q = [sum(M[i, j] * q[j] for j in range(3)) for i in range(3)]
                n = np.sqrt(sum((q[i] / b[i])**2 for i in range(3)))
                e = (n - 1) * b.min() * np.where(n > 1, 1, 1)
                if art == 'm':
                    h = np.maximum(k - np.abs(d + e), 0) / k
                    d = np.maximum(d, -e) + h * h * k / 4
                    continue
            h = np.maximum(k - np.abs(d - e), 0) / k
            d = np.minimum(d, e) - h * h * k / 4
        return d

    def netz(self, zelle, dreiecke, rauh=None):
        lo, hi = self.grenzen()
        A = [np.arange(l, h + zelle, zelle, dtype=np.float32) for l, h in zip(lo, hi)]
        P = np.array(np.meshgrid(*A, indexing='ij'))
        d = self.feld(P)
        if rauh:
            d = d + rauh(P)
        v, f, _, _ = measure.marching_cubes(d, 0, spacing=(zelle,) * 3)
        v, f = v + lo, f[:, ::-1]
        if len(f) > dreiecke:
            v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=1 - dreiecke / len(f), agg=3)
        a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
        if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0:
            f = f[:, ::-1]
        return v, f


def drehung(x=0, y=0, z=0):
    x, y, z = np.radians([x, y, z])
    X = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    Y = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    Z = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    return Z @ Y @ X


# ---------------------------------------------------------------- Figuren: blicken nach +z, ihre linke Seite ist +x
def bein(f, huefte, knie, fuss, zehe, s=1.):
    h, k, u = map(np.array, (huefte, knie, fuss))
    f.zug((*h, .088 * s), (*(h * .45 + k * .55), .076 * s), (*k, .053 * s))
    w = k * .68 + u * .32 + np.array([0, 0, -.018])
    f.zug((*k, .052 * s), (*w, .056 * s), (*u, .031 * s))
    z = np.array([zehe[0], 0, zehe[1]])
    f.kegel(u + [0, -.02, -.02], u + z * .15 + [0, -.028, 0], .034 * s, .026 * s).kegel(u + z * .07 + [0, -.03, 0], u + z * .17 + [0, -.038, 0], .032 * s, .02 * s)


def arm(f, schulter, ellbogen, hand, s=1.):
    a, e, h = map(np.array, (schulter, ellbogen, hand))
    f.ei(a, (.062 * s,) * 3).zug((*a, .052 * s), (*(a * .5 + e * .5), .049 * s), (*e, .036 * s))
    f.zug((*e, .037 * s), (*(e * .7 + h * .3), .04 * s), (*h, .024 * s))
    v = (h - e) / np.linalg.norm(h - e)
    f.kegel(h, h + v * .06, .03 * s, .024 * s)


def kopf(f, m, r=(.072, .1, .086), nick=0, dreh=0, k=.025):
    M = drehung(nick, dreh)
    p = lambda *v: np.array(m) + M @ np.array(v)
    f.ei(m, r, k, (nick, dreh, 0)).ei(p(0, -.055, .03), (.05, .05, .055), .03, (nick, dreh, 0))
    f.kegel(p(0, .01, r[2] - .004), p(0, -.03, r[2] + .02), .009, .015, .012)                        # Nase
    f.kegel(p(-.035, .025, r[2] - .014), p(.035, .025, r[2] - .014), .011, .011, .015)               # Brauen
    for s in (-1, 1):
        f.weg(p(s * .028, .002, r[2] + .004), (.015, .011, .015), .012).ei(p(s * r[0], -.01, -.005), (.012, .025, .017), .01, (nick, dreh, 0))
    f.weg(p(0, -.058, r[2] + .012), (.024, .006, .02), .008)
    return p


def rumpf(f, becken, brust, breit=.17, s=1.):
    b, o = np.array(becken, float), np.array(brust, float)
    v = o - b
    f.kegel(b + [-.06 * s, 0, 0], b + [.06 * s, 0, 0], .098 * s, k=.05)
    f.kegel(b, b + v * .5, .1 * s, .098 * s, .06).kegel(b + v * .45 + [-.03, 0, 0], b + v * .45 + [.03, 0, 0], .092 * s, k=.05)
    f.kegel(b + v * .8 + [-.065 * s, 0, 0], b + v * .8 + [.065 * s, 0, 0], .115 * s, k=.06)
    f.kegel(o + [-breit * .8, 0, 0], o + [breit * .8, 0, 0], .062 * s, k=.07)


def riese_wirft():
    f = Form()
    rumpf(f, (.01, .8, 0), (.01, 1.27, .0), .175, .94)
    for s in (-1, 1):
        f.ei((s * .062 + .01, 1.17, .088), (.062, .046, .03), .03)
    f.kegel((.01, 1.28, 0), (.03, 1.39, .02), .05, .046)
    p = kopf(f, (.035, 1.46, .035), nick=-8, dreh=25)
    f.ei(p(0, .035, -.02), (.084, .088, .09), .015)
    bein(f, (-.07, .78, 0), (-.1, .43, .07), (-.2, .06, .02), (-.35, .9))
    bein(f, (.09, .78, 0), (.21, .47, .02), (.27, .08, -.18), (.55, .8))
    arm(f, (-.17, 1.31, 0), (-.25, 1.55, .05), (-.19, 1.79, .06))
    arm(f, (.18, 1.31, 0), (.3, 1.57, .05), (.17, 1.79, .06))
    f.zug((-.17, 1.9, .1, .08), (-.08, 1.97, .02, .1), (.1, 1.95, .1, .1), (.17, 1.89, .02, .075), k=.05).zug((-.12, 1.89, -.02, .08), (.12, 1.89, .12, .08), k=.05).weg((-.06, 2.13, .16), (.2, .09, .12), .015).weg((.22, 2.06, -.04), (.12, .1, .14), .015).weg((-.27, 2.0, -.02), (.08, .1, .13), .015)
    f.kegel((-.06, .79, .0), (.07, .79, .0), .101, k=.03).ei((.01, .73, .06), (.07, .07, .05), .04)
    return f


def riese_hebt():
    f = Form()
    b, o = np.array([0, .66, -.13]), np.array([0, 1.06, .13])
    rumpf(f, b, o, .2, 1.06)
    for s in (-1, 1):
        f.ei((s * .1, .99, .02), (.075, .1, .05), .04, (32, 0, 0)).ei((s * .065, .64, -.2), (.085, .095, .075), .04)
        bein(f, (s * .1, .64, -.12), (s * .28, .43, .1), (s * .3, .07, -.03), (s * .45, .85), 1.08)
    f.kegel((0, 1.09, .15), (.01, 1.17, .25), .058, .052)
    p = kopf(f, (.015, 1.2, .3), nick=38)
    f.ei(p(0, .03, -.025), (.086, .09, .09), .015)
    arm(f, (.235, 1.05, .14), (.42, .82, .17), (.46, .57, .32), 1.08)
    arm(f, (-.235, 1.05, .14), (-.37, .8, .2), (-.35, .55, .32), 1.08)
    f.kegel((-.1, .72, -.12), (.1, .72, -.12), .113, k=.02).kegel((0, .6, -.06), (0, .52, .0), .06, .05, .05)
    return f


def teufel():
    f = Form()
    rumpf(f, (0, .7, -.05), (0, 1.12, .08), .2, 1.06)
    for s in (-1, 1):
        f.ei((s * .065, 1.03, .15), (.068, .05, .035), .03)
    bein(f, (-.09, .68, -.04), (-.17, .43, .15), (-.13, .08, -.06), (-.3, .9))
    bein(f, (.09, .68, -.04), (.2, .45, .17), (.18, .05, .08), (.35, .9))
    f.kegel((0, 1.14, .1), (-.02, 1.17, .2), .06, .055)
    p = kopf(f, (-.03, 1.17, .27), (.08, .1, .092), nick=28)
    for s in (-1, 1):                                        # Hörner und spitze Ohren
        f.zug((*p(s * .045, .075, .02), .026), (*p(s * .09, .12, .03), .02), (*p(s * .125, .17, .0), .006), k=.015)
        f.zug((*p(s * .075, .0, -.01), .022), (*p(s * .15, .035, -.03), .006), k=.015)
    f.kegel(p(0, -.09, .07), p(0, -.17, .08), .026, .006, .03)
    arm(f, (-.21, 1.12, .06), (-.34, .87, .08), (-.24, 1.03, .23))
    arm(f, (.21, 1.12, .06), (.37, .92, .13), (.42, 1.02, .3))
    S = [(.4, 0, .3, .014), (.42, .28, .28, .015), (.4, .5, .31, .021), (.44, .62, .29, .017), (.4, .78, .3, .022), (.44, .92, .3, .019), (.42, 1.08, .3, .022), (.47, 1.22, .31, .018), (.42, 1.34, .3, .021), (.45, 1.44, .31, .018), (.51, 1.47, .33, .015), (.55, 1.43, .34, .011)]
    f.zug(*S, k=.015)
    # Kiepe aus Stäben, darin die Sleefmakersche
    n = 22
    for i in range(n):
        a = 2 * np.pi * i / n
        f.kegel((np.cos(a) * .185, .8, -.33 + np.sin(a) * .13), (np.cos(a) * .245, 1.24, -.36 + np.sin(a) * .175), .017, .019, .012)
    for y, r in ((.8, 1.), (1.245, 1.32), (1.03, 1.17)):
        P = [(np.cos(2 * np.pi * i / 20) * .188 * r, y, -.34 + np.sin(2 * np.pi * i / 20) * .132 * r, .02 if y != 1.03 else .012) for i in range(21)]
        f.zug(*P, k=.01)
    f.kegel((-.12, .775, -.33), (.12, .775, -.33), .055, k=.02).ei((0, 1.1, -.35), (.19, .1, .13), .02)
    for s in (-1, 1):
        f.zug((s * .16, 1.22, -.2, .016), (s * .17, 1.2, .05, .018), (s * .16, .95, .02, .016), k=.015)
    rumpf(f, (0, 1.14, -.35), (0, 1.42, -.32), .13, .78)
    f.kegel((0, 1.43, -.32), (0, 1.5, -.3), .036, .033)
    q = kopf(f, (0, 1.565, -.285), (.06, .08, .07), nick=6, dreh=20)
    f.ei(q(0, .025, -.018), (.068, .072, .074), .012).ei(q(0, .105, -.03), (.03, .03, .03), .01)
    arm(f, (-.13, 1.41, -.31), (-.17, 1.27, -.16), (0, 1.29, -.08), .74)
    arm(f, (.13, 1.41, -.31), (.24, 1.31, -.2), (.33, 1.24, -.06), .74)
    return f


def mann():
    f = Form()
    f.zug((0, .83, 0, .14), (0, 1.0, .01, .125), k=.05).kegel((-.09, 1.13, .01), (.09, 1.13, .01), .085, k=.08)
    n = 18                                                   # Kittel mit Falten, in der Taille gegürtet
    for i in range(n):
        a = 2 * np.pi * i / n
        c, s = np.cos(a), np.sin(a)
        f.kegel((c * .12, .84, s * .1), (c * (.205 + .02 * (i % 2)), .67, s * (.175 + .02 * (i % 2))), .032, .021, .03)
    P = [(np.cos(2 * np.pi * i / 20) * .142, .85, np.sin(2 * np.pi * i / 20) * .125, .017) for i in range(21)]
    f.zug(*P, k=.008)
    for s, zf in ((-1, .06), (1, -.08)):
        f.zug((s * .08, .7, 0, .1), (s * .1, .5, zf * .5, .098), (s * .105, .4, zf * .8, .07), k=.03)
        f.zug((s * .105, .42, zf * .8, .078), (s * .105, .34, zf, .066), k=.01).zug((s * .105, .36, zf, .062), (s * .11, .08, zf, .048), k=.02)
        f.kegel((s * .11, .04, zf - .02), (s * .14, .035, zf + .16), .045, .032)
    f.kegel((0, 1.17, .02), (0, 1.24, .03), .046, .042)
    p = kopf(f, (0, 1.3, .045), (.066, .09, .08), dreh=-10)
    f.ei(p(0, .045, -.005), (.125, .016, .12), .012).zug((*p(0, .05, 0), .078), (*p(0, .11, -.02), .055), (*p(.02, .16, -.05), .022), k=.02)
    f.ei(p(0, -.075, .06), (.045, .05, .03), .02)
    arm(f, (-.17, 1.16, 0), (-.25, 1.4, .04), (-.22, 1.6, .08), 1.12)
    f.zug((-.215, 1.56, .08, .02), (-.19, 1.75, .12, .024), (-.16, 1.96, .16, .03), k=.012)
    arm(f, (.17, 1.16, 0), (.27, .96, .06), (.15, .97, .27), 1.12)
    f.zug((.24, .95, .2, .018), (.1, .985, .36, .02), (-.03, 1.02, .52, .026), k=.012)
    return f


def maedchen():
    f = Form()
    f.zug((0, .97, 0, .07), (0, .8, 0, .1), (0, .7, 0, .1), k=.05).kegel((-.075, .95, 0), (.075, .95, 0), .062, k=.06)
    n = 16
    for i in range(n):
        a = 2 * np.pi * i / n
        c, s = np.cos(a), np.sin(a)
        f.kegel((c * .085, .74, s * .075), (c * (.175 + .016 * (i % 2)), .37, s * (.15 + .016 * (i % 2))), .034, .024, .035)
    f.kegel((0, .6, 0), (0, .42, 0), .1, .14, .04)
    f.zug((.1, .72, .06, .02), (.04, .6, .13, .022), (-.1, .47, .16, .02), k=.02).zug((-.09, .73, .06, .016), (.0, .62, .13, .016), k=.02)   # gerafftes Tuch
    for s in (-1, 1):
        f.zug((s * .075, .42, 0, .052), (s * .075, .22, -.005, .045), (s * .08, .06, 0, .029), k=.02).kegel((s * .08, .035, -.02), (s * .1, .03, .11), .032, .02)
    f.kegel((0, .98, 0), (-.01, 1.03, .01), .036, .034)
    p = kopf(f, (-.02, 1.085, .02), (.06, .08, .07), dreh=-12)
    f.ei(p(0, .02, -.02), (.07, .075, .075), .012).zug((*p(0, -.02, -.07), .035), (*p(0, -.12, -.08), .026), k=.02)
    arm(f, (-.12, .97, 0), (-.25, 1.07, -.01), (-.13, 1.17, -.02), .8)
    arm(f, (.12, .97, 0), (.3, .93, .02), (.12, 1.1, -.0), .8)
    f.zug((-.09, 1.25, -.03, .03), (-.05, 1.22, -.03, .024), (.05, 1.17, -.05, .06), (.14, 1.08, -.09, .085), (.15, .96, -.12, .075), k=.03)   # Mehlsack
    return f


def baum():
    """Kopfbaum mit Wurzelanläufen; hier blickt +z zur Kamera des Fotos (Kompass 59), x nach rechts im Bild."""
    f = Form()
    f.zug((0, .88, 0, .45), (0, 1.1, 0, .41), (.0, 1.5, 0, .36), (0, 2.0, 0, .345), (0, 2.35, 0, .39), (0, 2.6, 0, .4), k=.15)
    r = np.random.default_rng(5)
    W = [(-85, 1.45), (-52, .95), (-18, 1.12), (14, 1.2), (35, 1.05), (72, 1.35), (108, 1.1), (150, 1.25), (182, 1.0), (215, 1.3), (250, 1.0)]
    for a, l in W:                                           # Wurzeln laufen den Stamm hinab und auf dem Hügel aus
        a = np.radians(a)
        s, c = np.sin(a), np.cos(a)
        q = lambda d, y, w=0: (s * d + c * w, y, c * d - s * w)
        b = lambda d: float(berg(s * d, c * d))
        w = r.uniform(-.1, .1)
        f.zug((*q(.24, 1.75, w), .09), (*q(.4, 1.2, w * .5), .13), (*q(.62, b(.62) + .16), .13), (*q(l * .75, b(l * .75) + .05, -w * .6), .1), (*q(l, b(l) + .0, -w), .055), k=.09)
    for i in range(9):                                       # Wülste und Furchen, leicht gedreht
        a = 2 * np.pi * i / 9 + r.uniform(-.2, .2)
        f.zug(*[(np.sin(a + y * .22) * d, y, np.cos(a + y * .22) * d, t) for y, d, t in ((.95, .4, .08), (1.4, .31, .075), (1.9, .295, .07), (2.4, .33, .08))], k=.05)
    Z = [  # Hauptäste: Anlauf, Mitte, dann Stummel
        [(-.2, 2.35, .1), (-.5, 2.72, .16), (-.72, 2.95, .18), [(-.94, 3.1, .16), (-.8, 3.18, .32), (-.66, 3.2, .06)]],
        [(-.1, 2.4, -.15), (-.28, 2.8, -.26), (-.33, 3.05, -.3), [(-.45, 3.24, -.3), (-.28, 3.28, -.4), (-.24, 3.24, -.2)]],
        [(.16, 2.4, .2), (.24, 2.75, .36), (.32, 2.98, .46), [(.22, 3.14, .52), (.4, 3.17, .56), (.42, 3.12, .4)]],
        [(.26, 2.4, 0), (.5, 2.72, -.04), (.7, 2.95, -.06), [(.57, 3.18, -.1), (.95, 3.18, -.04), (.8, 3.1, -.24)]],
        [(.04, 2.4, -.22), (.12, 2.72, -.5), (.16, 2.95, -.64), [(.06, 3.14, -.72), (.26, 3.15, -.74)]]]
    for a, b, c, S in Z:
        f.zug((*a, .22), (*b, .15), (*c, .125), k=.09).ei(c, (.15, .13, .15), .04)
        for s in S:
            f.zug((*c, .085), (*s, .062), k=.04).ei(s, (.075, .06, .075), .02).weg(np.array(s) + [0, .062, 0], (.035, .03, .035), .015)
    f.ei((-.36, 2.05, .1), (.06, .06, .06), .05).ei((.35, 1.5, .12), (.06, .08, .06), .05)
    f.weg((0, 2.86, 0), (.27, .27, .24), .06)
    return f


def rinde(P):
    a = np.arctan2(P[0], P[2]) + P[1] * .25
    d = np.hypot(P[0], P[2])
    return (.012 * np.sin(a * 23 + 2 * np.sin(P[1] * 3.1)) + .008 * np.sin(a * 41 + P[1] * 5)) * np.clip((d - .1) / .3, 0, 1) + .006 * np.sin(P[0] * 31 + P[1] * 17) * np.sin(P[2] * 29 - P[1] * 13)


def bronzehaut(P):
    return .0022 * np.sin(P[0] * 71 + P[1] * 23) * np.sin(P[1] * 67 - P[2] * 31) * np.sin(P[2] * 73 + P[0] * 19)


def bauen(_, f, ort, r, zelle, dr, rauh, steht):
    """Netz einer Form am Standort, mit glatten Normalen aus dem Abstandsfeld"""
    x, z = ort
    v, t = f.netz(zelle, dr, rauh)
    e = 4e-3
    g = np.stack([f.feld((v + d).T[:, :, None])[:, 0] + rauh((v + d).T) - f.feld((v - d).T[:, :, None])[:, 0] - rauh((v - d).T) for d in np.eye(3) * e], 1)
    g /= np.maximum(1e-9, np.linalg.norm(g, axis=1))[:, None]
    w = np.radians(r)
    q = np.array([[-np.cos(w), 0, np.sin(w)], [0, 1, 0], [-np.sin(w), 0, -np.cos(w)]])     # x nach links der Figur, z nach vorn
    v, g = v @ q.T + [x, berg(x, z) if steht else 0, z], g @ q.T
    return v, g, t


def main():
    pol = lambda r, a: (r * np.sin(np.radians(a)), -r * np.cos(np.radians(a)))
    # Form, Standort (Ost, Süd ab Mitte), Blickrichtung, Zellgröße, Dreiecke
    L = [(baum(), (.05, -.05), 59, .024, 9000, rinde, 0), (riese_wirft(), pol(2.85, 148), 42, .0115, 3400, bronzehaut, 1), (riese_hebt(), pol(2.95, 90), 222, .0115, 3400, bronzehaut, 1),
         (teufel(), pol(2.85, 24), 72, .0115, 6400, bronzehaut, 1), (mann(), pol(2.88, 290), 125, .0115, 4000, bronzehaut, 1), (maedchen(), pol(2.9, 239), 300, .0105, 3400, bronzehaut, 1)]
    V, F, N, n = [], [], [], 0
    with mp.get_context('fork').Pool(min(4, os.cpu_count())) as pool:
        E = pool.starmap(bauen, [(i, *l) for i, l in enumerate(L)], chunksize=1)
    for v, g, t in E:
        V.append(v), N.append(g), F.append(t + n)
        n += len(v)
        print('%-6d Punkte %6d Dreiecke, Höhe %.2f bis %.2f' % (len(v), len(t), v[:, 1].min(), v[:, 1].max()))
    V, N, F = map(np.vstack, (V, N, F))
    assert n < 65536
    ton = np.clip(128 + 70 * N[:, 1] + 30 * (V[:, 1] - 1) / 1.5, 40, 235)                      # Oberseiten heller, Unterseiten dunkler patiniert
    roh = np.array([n, len(F)], '<u4').tobytes() + np.round(V * 4000).astype('<i2').tobytes()
    roh += b'\0' * (-len(roh) % 4) + np.c_[np.round(N * 127).astype('i1').view('u1'), ton.astype('u1')].tobytes() + F.astype('<u2').tobytes()
    ziel = f'{ROOT}/data/stadtbrunnen.bin'
    with open(ziel, 'wb') as h:
        h.write(gzip.compress(roh, 9, mtime=0))
    print(n, 'Punkte', len(F), 'Dreiecke', os.path.getsize(ziel), 'Bytes')
    if len(sys.argv) > 1:
        vorschau(V, N, F, sys.argv[1])


def vorschau(V, N, F, ziel):
    """Einfaches Schattenbild von vier Seiten"""
    from PIL import Image
    B = []
    for a in (59, 285, 150, 0):
        w = np.radians(a)
        re, zu = np.array([-np.cos(w), 0, -np.sin(w)]), np.array([np.sin(w), 0, -np.cos(w)])
        x, y, t = 480 + V @ re * 125, 520 - V[:, 1] * 125 + V @ zu * 18, V @ zu
        bild, tiefe = np.full((560, 960), 235, np.uint8), np.full((560, 960), -9.)
        s = np.clip(60 + 150 * np.clip(N @ (zu * .6 + re * -.35 + [0, .7, 0]), 0, 1), 0, 255)
        for i, j, k in F:
            x0, x1, y0, y1 = int(min(x[i], x[j], x[k])), int(max(x[i], x[j], x[k])) + 1, int(min(y[i], y[j], y[k])), int(max(y[i], y[j], y[k])) + 1
            den = (y[j] - y[k]) * (x[i] - x[k]) + (x[k] - x[j]) * (y[i] - y[k])
            if abs(den) < 1e-6 or x0 < 0 or y0 < 0 or x1 >= 960 or y1 >= 560:
                continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            a_, b_ = ((y[j] - y[k]) * (X - x[k]) + (x[k] - x[j]) * (Y - y[k])) / den, ((y[k] - y[i]) * (X - x[k]) + (x[i] - x[k]) * (Y - y[k])) / den
            c_ = 1 - a_ - b_
            T = a_ * t[i] + b_ * t[j] + c_ * t[k]
            m = (a_ >= -.01) & (b_ >= -.01) & (c_ >= -.01) & (T > tiefe[Y, X])
            tiefe[Y[m], X[m]] = T[m]
            bild[Y[m], X[m]] = (a_ * s[i] + b_ * s[j] + c_ * s[k])[m]
        B.append(bild)
    Image.fromarray(np.vstack([np.hstack(B[:2]), np.hstack(B[2:])])).save(ziel)


if __name__ == '__main__':
    main()
