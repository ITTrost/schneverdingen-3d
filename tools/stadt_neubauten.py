"""Neubauten, die im amtlichen 3D-Modell noch fehlen: Umriss aus OpenStreetMap, Dachform, Dachfarbe und Traufhöhe aus dem Luftbild.
Dazu Wohnhäuser, die dort fälschlich ein Flachdach haben (Eintrag mit 'id'): gleicher Umriss, Dachform aus dem Luftbild.

Aufruf wie stadt_daten.py:  python3 tools/stadt_neubauten.py ARBEITSORDNER
Braucht dop/, pkl/, vt/, hoehe.npy und wege.pkl aus stadt_daten.py; schreibt data/stadt/neubauten.json.
Von Hand nachgebaute Häuser (data/landmarks.json) sind ausgenommen. tools/neubauten_aus.json nennt die Mittelpunkte der Umrisse,
die laut Luftbild kein Haus sind (Güllebehälter, Wohnwagen, Dachüberstände, Bäume).
Wände sind nicht zu sehen: ihre Farbe ist eine ortsübliche Annahme.
"""
import sys, os, math, json, pickle, glob, gzip
import numpy as np
from PIL import Image
import mapbox_vector_tile as mvt
from pyproj import Transformer
from shapely.geometry import Polygon, Point, shape
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import transform
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CX, CY = 552700, 5885800
N, R = 2**14, 20037508.342789244; TR = Transformer.from_crs(3857, 25832, always_xy=True)


def osm(W):
    out = []
    for p in glob.glob(f'{W}/vt/*.pbf'):
        x, y = map(int, os.path.basename(p)[:-4].split('_')); s = 2*R/N; x0, y1 = -R+x*s, R-y*s; c = TR.transform(x0+s/2, y1-s/2)
        if abs(c[0]-CX) > 4200 or abs(c[1]-CY) > 4200: continue
        d = open(p, 'rb').read(); d = gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d
        b = mvt.decode(d, default_options={'y_coord_down': True}).get('building')
        for f in b['features'] if b else []:
            g = transform(shape(f['geometry']).buffer(0), lambda a: np.c_[TR.transform(x0+a[:, 0]*s/b['extent'], y1-a[:, 1]*s/b['extent'])])
            out += [q for q in getattr(g, 'geoms', [g]) if q.area > 1]
    return list(unary_union(out).geoms)


def handgebaut():
    out = []
    for g in json.load(open(f'{ROOT}/data/landmarks.json'))['gebaeude']:
        for t in (g.get('neubau') or [])+(g.get('ergaenzt') or []):
            if 'block' in t: V = [t['block']]
            else:                                              # auch um die Ecke laufende Züge: je Abschnitt ein Rechteck
                V = []
                for a, b in zip(t['zug'][:-1], t['zug'][1:]):
                    l = math.dist(a, b); n = ((b[1]-a[1])/l*t['tiefe'], -(b[0]-a[0])/l*t['tiefe']); V.append([a, b, (b[0]+n[0], b[1]+n[1]), (a[0]+n[0], a[1]+n[1])])
            out += [p for p in (Polygon([(CX+x, CY-z) for x, z in P]).buffer(0) for P in V) if p.area > 6]
    return unary_union(out).buffer(.8)


class Bild:
    def __init__(s, W): s.W, s.K = W, {}
    def __call__(s, E, Nn):
        """Farben an Punkten (UTM)."""
        out = np.zeros((len(E), 3), np.float32); ke, kn = (E//1000).astype(int), (Nn//1000).astype(int)
        for k in set(zip(ke.tolist(), kn.tolist())):
            if k not in s.K: s.K[k] = np.asarray(Image.open(f'{s.W}/dop/{k[0]}_{k[1]}.jpg').convert('RGB')) if os.path.exists(f'{s.W}/dop/{k[0]}_{k[1]}.jpg') else None
            m = (ke == k[0]) & (kn == k[1]); a = s.K[k]
            if a is not None: f = a.shape[0]/1000; out[m] = a[np.clip(((k[1]*1000+1000-Nn[m])*f).astype(int), 0, a.shape[0]-1), np.clip(((E[m]-k[0]*1000)*f).astype(int), 0, a.shape[1]-1)]
        return out


def rechtecke(p, w, ab=9.):
    """Umriss im gedrehten System in größte Rechtecke zerlegen: [(x0, y0, x1, y1), …]."""
    c, s = math.cos(w), math.sin(w); q = transform(p, lambda a: np.c_[a[:, 0]*c+a[:, 1]*s, -a[:, 0]*s+a[:, 1]*c]); x0, y0, x1, y1 = q.bounds; r = .25
    nx, ny = max(1, round((x1-x0)/r)), max(1, round((y1-y0)/r)); from shapely import contains_xy
    X, Y = np.meshgrid(x0+(np.arange(nx)+.5)*r, y0+(np.arange(ny)+.5)*r); M = contains_xy(q.buffer(.3, join_style=2), X, Y); out = []
    while len(out) < 6:
        h = np.zeros(nx, int); best = (0,)
        for j in range(ny):
            h = np.where(M[j], h+1, 0); st = []
            for i in range(nx+1):
                v = h[i] if i < nx else 0; k = i
                while st and st[-1][1] > v:
                    k, hh = st.pop()
                    if hh*(i-k) > best[0]: best = (hh*(i-k), k, j-hh+1, i, j+1)
                if v and (not st or st[-1][1] < v): st.append((k, v))
        if best[0]*r*r < ab: break
        _, a, b, e, f = best; M[b:f, a:e] = False
        if min(e-a, f-b)*r >= 1.8: out.append((x0+a*r, y0+b*r, x0+e*r, y0+f*r))
    return out


def dachform(bild, rk, w):
    """Welche Dachform erklärt die Helligkeiten am besten? 0 flach, 1 First längs x, 2 First längs y, 3 Walm."""
    x0, y0, x1, y1 = rk; b, t = x1-x0, y1-y0; c, s = math.cos(w), math.sin(w); g = .35
    X, Y = np.meshgrid(np.arange(x0+.7, x1-.7, g), np.arange(y0+.7, y1-.7, g)); X, Y = X.ravel(), Y.ravel()
    if len(X) < 12: return 0, (120, 120, 120), 0
    F = bild(X*c-Y*s, X*s+Y*c); L = F.mean(1); u, v = X-x0, Y-y0; k = min(b, t)/2
    # Dachfenster und Solarmodule sind Ausreißer: Abweichung über den Median messen
    rest = lambda T: sum(np.minimum(np.abs(L[T == i]-np.median(L[T == i])), 25).sum() for i in np.unique(T))/len(L)
    lx = (v > t/2).astype(int); ly = (u > b/2).astype(int)
    d = np.stack([v, t-v, u, b-u]); walm = d.argmin(0)
    r = [rest(np.zeros(len(L), int)), rest(lx), rest(ly), rest(walm)]
    hell = np.median(F, 0) if np.ptp(L) < 1 else np.median(F[(L > np.percentile(L, 25)) & (L < np.percentile(L, 90))], 0)
    return r, hell, L.std()


def schatten(bild, p, frei):
    """Schlagschatten nördlich der Nordkanten: mittlere Länge / 0,75 = Höhe der Dachkante."""
    P = np.array(p.exterior.coords); out = []
    for a, b in zip(P[:-1], P[1:]):
        l = np.hypot(*(b-a)); n = np.array([b[1]-a[1], a[0]-b[0]])/max(l, .01)
        if not p.exterior.is_ccw: n = -n
        if n[1] < .55 or l < 3: continue
        for f in np.arange(1/l, 1-1/l, .8/l):
            q = a+(b-a)*f; s = np.arange(.3, 9, .25); r = np.array([-.243, .97]); S = q+s[:, None]*r
            if any(frei.query(Point(*(q+r*3)), 'intersects')): continue
            L = bild(S[:, 0], S[:, 1]).mean(1)
            if L[2:5].mean() > 88: continue
            hell = np.where(L > max(80, L[2:5].mean()+32))[0]; hell = hell[hell > 2]
            if len(hell): out.append(s[hell[0]]/.77)
    return (float(np.median(out)), len(out)) if len(out) > 4 else (None, len(out))


KLINKER = ['#8f4a38', '#7d4538', '#a05a42', '#6f463c', '#8a5a48', '#b07a58', '#5f4640']
PUTZ = ['#efede6', '#e8e3d6', '#e9e9e6', '#ece4d2', '#d9d6cc']


def flachdaecher(W, bild):
    """Wohnhäuser, die im amtlichen Modell ein Flachdach haben, auf dem Luftbild aber deutlich geneigte Flächen."""
    A = {}; out = []; hand = {g['id'] for g in json.load(open(f'{ROOT}/data/landmarks.json'))['gebaeude']}
    for f in glob.glob(f'{ROOT}/data/lod2/5*_58*.json'): A.update({a['id']: a for a in json.load(open(f))})
    for f in glob.glob(f'{W}/pkl/5*_58*.pkl'):
        for b in pickle.load(open(f, 'rb')):
            a = A.get(b['id'])
            if not a or b['id'] in hand or 'Flach' not in (a.get('r') or '') or (a.get('h') or 0) < 4.4: continue
            g = [Polygon(r[0][:, :2]).buffer(0) for t, r in b['parts'] if t == 'G' and len(r[0]) > 2]
            if not g: continue
            q = unary_union(g); q = max(getattr(q, 'geoms', [q]), key=lambda x: x.area); c = q.centroid
            if q.area < 45 or q.area > 420 or abs(c.x-CX) > 3000 or abs(c.y-CY) > 3300: continue
            k = np.array(q.minimum_rotated_rectangle.exterior.coords); kk = np.diff(k, axis=0); i = np.hypot(*kk.T).argmax(); w = math.atan2(kk[i][1], kk[i][0]); RR = rechtecke(q, w)
            if not RR: continue
            r = dachform(bild, RR[0], w)[0]
            if isinstance(r, int) or min(r[1:])/max(r[0], .1) > (.93 if a['f'].startswith('Wohn') else .55): continue
            out.append((q, (c.x-CX, CY-c.y), b['id'], a['h']))
    return out


def main(W):
    haus = osm(W); alt = []; abriss = {g['id'] for g in json.load(open(f'{ROOT}/data/landmarks.json'))['gebaeude'] if g.get('weg')}
    for p in glob.glob(f'{W}/pkl/5*_58*.pkl'):
        for b in pickle.load(open(p, 'rb')):
            if b['id'] in abriss: continue
            g = [Polygon(r[0][:, :2]).buffer(0) for t, r in b['parts'] if t == 'G' and len(r[0]) > 2]
            if g: alt.append(unary_union(g))
    T = STRtree(alt); hand = handgebaut(); aus = json.load(open(f'{ROOT}/tools/neubauten_aus.json')); bild = Bild(W); weg = pickle.load(open(f'{W}/wege.pkl', 'rb'))['linien']
    weg = [x[4] for x in weg if x[0] not in ('path', 'track')]; WT = STRtree(weg); out = {}; info = []
    kach = {os.path.basename(f)[:-4]: {b['id'] for b in pickle.load(open(f, 'rb'))} for f in glob.glob(f'{W}/pkl/5*_58*.pkl')}
    auf = []
    for q in haus:
        c = q.centroid
        if q.area < 30 or abs(c.x-CX) > 3000 or abs(c.y-CY) > 3300: continue
        r = q.difference(unary_union([alt[i] for i in T.query(q)]).buffer(.8)).difference(hand).buffer(-1).buffer(1)
        for x in getattr(r, 'geoms', [r]):
            if x.area < 40: continue
            m = x.centroid; m = (m.x-CX, CY-m.y)
            if any(math.dist(m, a) < 3.5 for a in aus): continue
            auf.append((q if x.area > .72*q.area else x.simplify(.3), m, None, None))
    auf += flachdaecher(W, bild)
    for p, m, id, hoch in auf:
            q = p; p = p.simplify(.35)
            k = np.array(p.minimum_rotated_rectangle.exterior.coords); kk = np.diff(k, axis=0); i = np.hypot(*kk.T).argmax(); w = math.atan2(kk[i][1], kk[i][0])
            RR = rechtecke(p, w); c, s = math.cos(w), math.sin(w); welt = lambda a, b: [round(a*c-b*s-CX, 2), round(CY-(a*s+b*c), 2)]
            if not RR: continue
            zufall = int(abs(m[0]*7.3+m[1]*13.7)*10); h, nh = (None, 0) if id else schatten(bild, p, STRtree([o for o in haus if o is not q and o.distance(p) < 12]))
            B = []; F0 = None
            for j, rk in enumerate(RR):
                res, farbe, streu = dachform(bild, rk, w); b, t = rk[2]-rk[0], rk[3]-rk[1]; A = b*t; kurz = min(b, t); lang = max(b, t)
                if isinstance(res, int): form = 0
                else:
                    f0, fx, fy, fw = res; g = min(fx, fy); laengs = 1 if b >= t else 2; quer = 3-laengs; form = laengs if res[laengs] <= res[quer]*1.08 or lang/kurz > 1.45 else quer
                    if fw < g*.86 and lang/kurz < 2.4: form = 3
                    if A < 60 and f0 < 9 and f0-min(g, fw) < 2.5: form = 0
                    if A > 330 and f0-g < 3: form = 0
                B.append(dict(rk=rk, A=A, form=form, farbe=farbe, kurz=kurz, res=res))
            haupt = B[0]; gross = haupt['A'] > 330 or haupt['kurz'] > 14.5
            if gross: tr = min(8., max(4.2, h or 5.5))
            else: tr = 5.5 if h and h > 5 and nh > 6 else 3.1
            if haupt['A'] < 60 and not gross: tr = 2.6
            if id:                                             # Höhe laut Messung liegt etwa auf halber Dachhöhe
                tief = haupt['kurz'] if haupt['form'] != 3 else haupt['kurz']; gross = False; st = .55 if haupt['form'] == 3 else .85; tr = min(6., max(2.7, hoch-tief/4*st))
                if tr > 4.6: tr = min(6., max(4.7, hoch-tief/4*.5))
                tr = round(tr, 1)
            # Seitenflügel: First quer zum Haupthaus und bis an dessen First verlängert, damit die Dächer ineinanderlaufen
            hx0, hy0, hx1, hy1 = haupt['rk']; laengs0 = haupt['form'] == 1 or haupt['form'] == 3 and hx1-hx0 >= hy1-hy0
            for d in B[1:]:
                x0, y0, x1, y1 = d['rk']; d['innen'] = d['rk']
                if d['kurz'] < 3.4 or not haupt['form'] or gross or (not d['form'] and not id): continue
                if min(x1, hx1)-max(x0, hx0) > .5 and (abs(y1-hy0) < .8 or abs(y0-hy1) < .8):      # sitzt oben oder unten
                    d['form'] = 2; e = (hy1-hy0)/2-.1 if laengs0 else 0
                    d['rk'] = (x0, y0-e, x1, y1) if abs(y0-hy1) < .8 else (x0, y0, x1, y1+e)
                elif min(y1, hy1)-max(y0, hy0) > .5 and (abs(x1-hx0) < .8 or abs(x0-hx1) < .8):
                    d['form'] = 1; e = (hx1-hx0)/2-.1 if not laengs0 else 0
                    d['rk'] = (x0-e, y0, x1, y1) if abs(x0-hx1) < .8 else (x0, y0, x1+e, y1)
                d['farbe'] = haupt['farbe']
            teile = []
            for j, d in enumerate(B):
                x0, y0, x1, y1 = d['rk']; f = d['form']; fa = '#%02x%02x%02x' % tuple(int(min(255, max(0, v))) for v in d['farbe'])
                # Vorderseite: die Traufseite, die näher an der Straße liegt
                ecken = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; seiten = [(ecken[i], ecken[(i+1) % 4]) for i in range(4)]
                laengs = f != 2 if f in (1, 2) else x1-x0 >= y1-y0; kand = [seiten[0], seiten[2]] if laengs else [seiten[1], seiten[3]]
                U = lambda e: Point((e[0][0]+e[1][0])/2*c-(e[0][1]+e[1][1])/2*s, (e[0][0]+e[1][0])/2*s+(e[0][1]+e[1][1])/2*c)
                ab = lambda e: min([weg[i].distance(U(e)) for i in WT.query(U(e).buffer(60))] or [99])
                v = min(kand, key=ab); alle = [ab(e) for e in seiten]; n = seiten[int(np.argmin(alle))]; tief = (y1-y0) if laengs else (x1-x0)
                i0, i1 = seiten.index(v), seiten.index(n); tuer = 'vrhl'[(i1-i0) % 4]
                teile.append([*welt(*v[0]), *welt(*v[1]), round(tief, 2), f, fa, tuer])
            stil = zufall % 100; putz = (tr > 5 and stil < 70) or stil < 38
            e = dict(a=round(haupt['A']), h=tr, g=int(gross), w=(PUTZ if putz else KLINKER)[zufall//7 % (5 if putz else 7)], m='p' if putz else 'k', t=teile)
            wohn = gross and m[1] < 1100 and -1100 < m[0] < 900; e['g'] = int(gross and not wohn)
            if wohn: e['h'] = max(tr, 5.6)
            if e['g']: e['w'], e['m'] = ['#d9dbda', '#c9cdcf', '#8b9297', '#e6e6e2', '#6d7479'][zufall % 5], 'g'
            if id: e['id'] = id
            out.setdefault(id and next(k for k in kach if id in kach[k]) or f'{int((CX+m[0])//1000)}_{int((CY-m[1])//1000)}', []).append(e); info.append((round(m[0]), round(m[1]), round(haupt['A']), haupt['form'], None if h is None else round(h, 1), nh, [round(float(z), 1) for z in haupt['res']] if not isinstance(haupt['res'], int) else 0, len(teile)))
    json.dump(out, open(f'{ROOT}/data/stadt/neubauten.json', 'w'), separators=(',', ':'))
    print(sum('id' in e for v in out.values() for e in v), 'umgebaut,', len(info), 'Häuser in', len(out), 'Kacheln'); return info


if __name__ == '__main__':
    I = main(sys.argv[1])
    if '-v' in sys.argv:
        for z in I: print(*z)
