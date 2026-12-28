#!/usr/bin/env python3
"""Rohdaten für tools/stadt_daten.py laden (rund 1.100 Dateien, vorhandene werden übersprungen).

Aufruf: python3 tools/stadt_laden.py <arbeitsordner>
Quellen: LGLN (LoD2, DOP20, DOM1; CC BY 4.0), OpenFreeMap/OpenStreetMap (ODbL).
"""
import concurrent.futures as cf
import json
import math
import os
import subprocess
import sys
import time

from pyproj import Transformer
from shapely.geometry import shape,box
from shapely.ops import transform,unary_union
R=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'data','')
os.makedirs(sys.argv[1],exist_ok=True); os.chdir(sys.argv[1])
for d in ('gml','dop','dom','vt'): os.makedirs(d,exist_ok=True)
g=json.load(open(R+'gemeindegrenze.geojson')); fs=g['features'] if 'features' in g else [g]
t=Transformer.from_crs(4326,25832,always_xy=True).transform
from shapely.ops import polygonize
gs=[shape(f.get('geometry',f)) for f in fs]
gm=unary_union(gs); gm=unary_union(list(polygonize(gm))) if gm.area==0 else gm
gm=transform(t,gm); print('km2',gm.area/1e6,gm.bounds)
K=[f'{e}_{n}' for e in range(539,565) for n in range(5874,5900) if gm.intersects(box(e*1000,n*1000,e*1000+1000,n*1000+1000))]
B=[x['k'] for x in json.load(open(R+'lod2/index.json'))['tiles']]
json.dump(dict(area=sorted(set(K)|set(B)),b=B,bounds=gm.bounds),open('tiles.json','w')); K=sorted(set(K)|set(B)); print(len(K),len(B),flush=True)
W='https://opendata.lgln.niedersachsen.de/doorman/noauth/'
wms=lambda s,l,b,w,f:f'{W}{s}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={l}&STYLES=&CRS=EPSG:25832&BBOX={b}&WIDTH={w}&HEIGHT={w}&FORMAT={f}'
J=[]
for k in K:
    e,n=map(int,k.split('_')); b=f'{e*1000},{n*1000},{e*1000+1000},{n*1000+1000}'
    J+=[(f'dop/{k}.jpg',wms('dop_wms','ni_dop20',b,2048,'image/jpeg')),(f'dom/{k}.png',wms('dom_wms','ni_dom1_grau',b,1000,'image/png'))]
    if k in B: J.append((f'gml/{k}.gml',f'https://lod2.opengeodata.lgln.niedersachsen.de/LoD2_32_{k}_1_ni.gml'))
for i in range(2):
    for j in range(2):
        b=f'{539000+i*13000},{5874000+j*13000},{539000+(i+1)*13000},{5874000+(j+1)*13000}'; J.append((f'dop/ov_{i}{j}.jpg',wms('dop_wms','ni_dop20',b,2048,'image/jpeg')))
n=2**14; tx=lambda lo:int((lo+180)/360*n); ty=lambda la:int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
T=json.loads(subprocess.run(['curl','-s','https://tiles.openfreemap.org/planet'],capture_output=True,text=True).stdout)['tiles'][0]
for x in range(tx(9.60),tx(9.96)+1):
    for y in range(ty(53.235),ty(53.015)+1): J.append((f'vt/{x}_{y}.pbf',T.replace('{z}','14').replace('{x}',str(x)).replace('{y}',str(y))))
def get(j):
    p,u=j
    if os.path.exists(p) and os.path.getsize(p)>0: return 'da'
    for a in range(4):
        r=subprocess.run(['curl','-s','--compressed','-m','240','-o',p+'.part','-w','%{http_code}',u],capture_output=True,text=True).stdout
        if r=='200': os.replace(p+'.part',p); return 'ok'
        time.sleep(2+3*a)
    return 'FEHLER '+p+' '+r
with cf.ThreadPoolExecutor(6) as ex:
    for i,r in enumerate(ex.map(get,J)):
        if r[:3]=='FEH' or i%60==0: print(i,len(J),r,flush=True)
print('FERTIG')
