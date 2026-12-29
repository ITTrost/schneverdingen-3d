"""Hecken aus dem Luftbild: schmale dunkelgrüne Linien (Hecke samt eigenem Schlagschatten) in den Gärten und am Gehweg.

Aufruf wie stadt_daten.py:  python3 tools/stadt_hecken.py ARBEITSORDNER [Kachel …]
Braucht dop/, dom/, pkl/ und hoehe.npy/wege.pkl aus stadt_daten.py; schreibt data/stadt/hecken.json.
Gesucht wird nur im Umkreis von Häusern. Haus- und Baumschatten, Fahrbahnen und Dächer sind ausgenommen,
kurze Striche zählen nur, wenn sie zu Häusern oder Straße ausgerichtet sind. Höhe: grob nach Schattenstärke.
"""
import sys, os, math, json, pickle
import multiprocessing as mp
import numpy as np, cv2
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely.geometry import box
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stadt_daten as S

Q, m = 2048, 2.048               # Bildpunkte je Kachel, je Meter
SONNE = (-.25, -1.)              # Schattenrichtung im Bild: nach Norden, etwas nach Westen


def hecken(job):
    W, k = job
    if not S.G:
        S.lade_global(W)
    G=S.G; e,n=map(int,k.split('_')); E0,N1=e*1000,n*1000+1000
    f=cv2.imread(f'{W}/dop/{k}.jpg')[:,:,::-1].astype(np.float32)/255
    if f.shape[0]!=Q: f=cv2.resize(f,(Q,Q))
    lum=f.mean(2); exg=2*f[...,1]-f[...,0]-f[...,2]
    px=lambda a: np.round(np.c_[(a[:,0]-E0)*m,(N1-a[:,1])*m]*16).astype(np.int32)
    B=pickle.load(open(f'{W}/pkl/{k}.pkl','rb')); sperr=np.zeros((Q,Q),np.uint8); innen=np.zeros((Q,Q),np.uint8)
    KA=[]
    for b in B:
        h=b['z1']-b['z0']; c=((b['c'][0]-E0)*m,(N1-b['c'][1])*m)
        if h>3.4: cv2.circle(innen,(int(c[0]),int(c[1])),int(38*m),255,-1)
        for t,rs in b['parts']:
            if t!='G': continue
            p=px(rs[0]); kk=np.diff(p/16.,axis=0); KA+=[(*(p[i]/16.),math.degrees(math.atan2(kk[i][1],kk[i][0]))%90) for i in range(len(kk)) if np.hypot(*kk[i])>4.5*m]
            for s in np.linspace(0,1,7): cv2.fillPoly(sperr,[p+np.round(np.array(SONNE)*h*.75*s*m*16).astype(np.int32)],255,shift=4)
    sperr=cv2.dilate(sperr,np.ones((5,5)))
    rahmen=box(E0,N1-1000,E0+1000,N1); LL=[G['w']['linien'][i] for i in G['lt'].query(rahmen.buffer(15))]
    weg=np.zeros((Q,Q),np.uint8); gehw=weg.copy()
    for x in LL:
        w=S.BREITE.get(x[0]); br=w-1.4 if w else 2.2 if x[0]=='service' else 1. if x[0] in('path','track') else 0
        if not br: continue
        for l in getattr(x[4],'geoms',[x[4]]):
            q=np.array(l.coords)[:,:2]; pq=px(q)/16.; kk=np.diff(pq,axis=0); KA+=[(*(pq[i]+kk[i]*v),math.degrees(math.atan2(kk[i][1],kk[i][0]))%90) for i in range(len(kk)) for v in np.arange(0,1,min(1,16/max(np.hypot(*kk[i]),1)))]; cv2.polylines(weg,[px(q)],False,255,max(1,int(round(br*m))),shift=4); cv2.polylines(gehw,[px(q)],False,255,int(round((br+(5.6 if w else 1.))*m)),shift=4)
    dom=np.array(Image.open(f'{W}/dom/{k}.png').convert('L')).astype(np.float32)
    boden=ndimage.gaussian_filter(ndimage.percentile_filter(dom[::5,::5],12,15),4)
    nd=(ndimage.gaussian_filter(dom,.55)-cv2.resize(boden,(1000,1000)))*1.65
    hoch=cv2.dilate((cv2.resize(nd,(Q,Q))>3.2).astype(np.uint8),np.ones((3,3)))
    # Heckenzeichen: grün und dunkler als beidseits; Linienfilter in 24 Richtungen
    gruen=np.clip((exg-.015)/.05,0,1)
    d=np.clip(cv2.GaussianBlur(lum,(0,0),.8),0,.6)
    best=np.full((Q,Q),-9.,np.float32); wi=np.zeros((Q,Q),np.uint8)
    for a in range(24):
        t=math.pi*a/24; ks=2*17+1; yy,xx=np.mgrid[-17:18,-17:18].astype(np.float32); u=xx*math.cos(t)+yy*math.sin(t); v=-xx*math.sin(t)+yy*math.cos(t)
        K=np.exp(-(u/7.5)**2)
        mi=K*(np.abs(v)<1.6); s1=K*((v>3)&(v<6)); s2=K*((v<-3)&(v>-6)); c=lambda q:cv2.filter2D(d,-1,q/q.sum())
        r=np.minimum(c(s1),c(s2))-c(mi); o=r>best; best[o]=r[o]; wi[o]=a
    ok=(sperr==0)&(weg==0)&(hoch==0)&(innen>0)
    g2=cv2.dilate(cv2.GaussianBlur(gruen,(0,0),1.),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    st=np.where(ok&(g2>.55),best,0)
    mask=(st>.06).astype(np.uint8)
    li=[]
    for a in range(24):          # Pixel ähnlicher Richtung zu Strichen verbinden
        da=(wi.astype(int)-a)%24; M=((mask>0)&((da<=1)|(da>=23))).astype(np.uint8); nn,lb,stt,_=cv2.connectedComponentsWithStats(M,connectivity=8)
        t=math.pi*a/24
        for i in np.where(stt[:,4]>=14)[0]:
            if i==0: continue
            x,y,w,h,_=stt[i]; yy,xx=np.where(lb[y:y+h,x:x+w]==i); P0=np.c_[xx+x,yy+y].astype(float); c=P0.mean(0); U,s_,V=np.linalg.svd(P0-c,full_matrices=False); r=V[0]
            u=(P0-c)@r; q=(P0-c)@V[1]
            if q.std()>1.5: continue
            p0,p1=c+r*u.min(),c+r*u.max(); li.append((*p0,*p1))
    li.sort(key=lambda s:-math.hypot(s[0]-s[2],s[1]-s[3]))
    KA=np.array(KA); tr=cKDTree(KA[:,:2])
    beleg=np.zeros((Q,Q),np.uint8); R=[]
    for x0,y0,x1,y1 in li:
        l=math.hypot(x1-x0,y1-y0); N=max(6,int(l)); X=np.linspace(x0,x1,N); Y=np.linspace(y0,y1,N); ix=np.clip(X.round().astype(int),0,Q-1); iy=np.clip(Y.round().astype(int),0,Q-1)
        frei=beleg[iy,ix]==0; 
        if frei.mean()<.6: continue
        i=np.where(frei)[0]; i0,i1=i[0],i[-1]
        if (i1-i0)/N*l<4.5*m or (best[iy,ix][i0:i1+1]>.05).mean()<.8 or best[iy,ix][i0:i1+1].mean()<.07: continue
        a=(X[i0],Y[i0],X[i1],Y[i1]); cv2.line(beleg,(int(a[0]),int(a[1])),(int(a[2]),int(a[3])),255,int(3*m))
        # Gartengrenzen laufen mit Häusern oder Straße; kurze schräge Striche sind meist Beete, Büsche, Baumschatten
        le=(i1-i0)/N*l/m; nb=KA[tr.query_ball_point(((a[0]+a[2])/2,(a[1]+a[3])/2),45*m)]; w0=math.degrees(math.atan2(y1-y0,x1-x0))%90
        if le<14:
            if not len(nb): continue
            dw=np.abs((nb[:,2]-w0+45)%90-45); 
            if (dw<9).mean()<(.12 if le>8 else .25): continue
        # vom Schatten auf die Pflanze rücken: zur grüneren, helleren Seite
        nx,ny=-(y1-y0)/l,(x1-x0)/l; P=lambda F,o:F[np.clip((iy+ny*o).round().astype(int),0,Q-1),np.clip((ix+nx*o).round().astype(int),0,Q-1)][i0:i1+1]
        v=lambda o:float(np.mean(P(exg,o*1.8)+P(exg,o*2.6)))-.25*float(np.mean(P(sperr,o*2.6)>0)); sg=1 if v(1)+(.03 if ny>0 else 0)>=v(-1)+(.03 if ny<0 else 0) else -1
        for w in (.8,1.4,2.,2.6,3.2,3.8):
            if (P(gehw,sg*w*m)>0).mean()<.2: break
        else: continue
        if max(v(1),v(-1))<.06 or (P(sperr,sg*w*m)>0).mean()>.4 or (P(exg,sg*1.8)>.03).mean()<.6: continue
        c=np.median(f[np.clip((iy+ny*sg*w*m).round().astype(int),0,Q-1),np.clip((ix+nx*sg*w*m).round().astype(int),0,Q-1)][i0:i1+1],0)
        ox,oy=nx*sg*w*m,ny*sg*w*m; R.append(((a[0]+ox)/m+E0,N1-(a[1]+oy)/m,(a[2]+ox)/m+E0,N1-(a[3]+oy)/m,float(best[iy,ix].mean()),*c))
    return k, R


def main():
    W = sys.argv[1]
    pfad = f'{S.OUT}/hecken.json'
    D = json.load(open(pfad)) if len(sys.argv) > 2 and os.path.exists(pfad) else {}
    idx = json.load(open(f'{S.OUT}/index.json'))
    L = sys.argv[2:] or [t['k'] for t in idx['kacheln'] if t['b'] > 40]
    with mp.Pool(3) as p:
        for k, R in p.imap_unordered(hecken, [(W, k) for k in L]):
            z = []
            for x0, y0, x1, y1, s, *c in R:                  # Dezimeter in Kartenkoordinaten, Höhe in dm, Farbe
                h = min(21, max(11, 11 + (s - .07) * 110))
                z += [round((x0 - S.CX) * 10), round((S.CY - y0) * 10), round((x1 - S.CX) * 10), round((S.CY - y1) * 10), round(h), *(round(float(v) * 255) for v in c)]
            D[k] = z
            print(k, len(R), flush=True)
            json.dump({k: D[k] for k in sorted(D) if D[k]}, open(pfad, 'w'), separators=(',', ':'))     # Zwischenstand sichern
    print(sum(len(v) for v in D.values()) // 8, 'Hecken', os.path.getsize(pfad) // 1024, 'kB')


if __name__ == '__main__':
    main()
