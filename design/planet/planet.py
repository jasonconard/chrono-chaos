"""Decor de la Planete K : le relief erode (terrain.py), le vaisseau (ship.py), le bunker (bunker.py), la nature (nature.py), et leur place ici.
Coordonnees du jeu (x est, y haut, z sud, en metres). Les blocs de src/app/sim/planet.ts font les collisions : chaque modele remplit le sien, a 15 cm pres.
node tools/planet-blocks.mjs et node tools/walkable.mjs (depuis la racine, si l'arene change), python3 atlas.py, puis
                        Blender -b --factory-startup -P planet.py          (planet.glb, pieces.json ; BLEND=1 : planet.blend aussi ; QUICK=1 : sans controles ni lumiere ; -- pieces : l'index des decors seulement, voir design/decors/bibliotheque.py)
La lumiere des lampes est calculee ici, dans la couleur des sommets ; l'ombre de contact, dans leur transparence.
Le relief n'a pas de texture a lui : ses UV disent au jeu (render/planet-view.ts) la part de sable et la teinte, la matiere suit la position."""
import bpy,json,math,os,random,sys,time
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(HERE,'..','town'),os.path.join(HERE,'..','castle')]
from collections import defaultdict
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import skin,audit,terrain,kit,nature,ship,bunker,checks,pack
from kit import Part,put,fit
from ship import Wall,slope
random.seed(30); pi=math.pi; cos,sin=math.cos,math.sin; QUICK=os.environ.get('QUICK'); T0=time.time()
DATA=json.load(open(os.path.join(HERE,'blocks.json'))); BLOCKS=[b for b in DATA['blocks'] if not b.get('edge')]; LV=DATA['levels']; G_,P_,S_,B_,A_=(LV[k] for k in('ravine','mesa','deck','roof','arch'))
bpy.ops.wm.read_factory_settings(use_empty=True)
g=Part(); at=lambda b:tuple(round(v,2) for v in b['min']); SKIP=set()
def own(x,y,z,**k):
    """le bloc dont le coin bas est la : un modele le remplit"""
    b=[b for b in BLOCKS if at(b)==(x,y,z) and not(b.get('open') and k.get('solid'))]; assert b,(x,y,z); lo,hi=b[0]['min'],list(b[0]['max'])
    # (un meuble a etages : ses blocs s'empilent, un sur deux est ajoure)
    while up:=[q for q in BLOCKS if q['min'][0]==lo[0] and q['min'][2]==lo[2] and q['max'][0]==hi[0] and q['max'][2]==hi[2] and abs(q['min'][1]-hi[1])<1e-6 and (q.get('open') or b[-1].get('open'))]: b.append(up[0]); hi[1]=up[0]['max'][1]
    SKIP.update(id(q) for q in b); return lo,hi
# ---- le relief
RELIEF=terrain.build(BLOCKS,32000)
# ---- la peau des batiments : le vaisseau, le bunker, et leurs sols
INSIDE=lambda b:b['look']=='siding' and (b['max'][0]<=-27.9 and b['min'][0]>=-44.1) or b['look']=='wall'
def matter(p,axis,sign,look):
    a=list(p); a[axis]+=sign*.12; x,y,z=a
    if look=='sand': r=ship.room(x,y,z); return ship.matter(p,axis,sign) if r else bunker.matter(p,axis,sign) if bunker.room(x,y,z) in('guard','dorm') or y<-.05 and (28.9<x<41 and -1.3<z<8 or 29.7<x<32.7 and 7.9<z<14.5) else ''   # ('' : pas de peau, c'est le relief)
    if look=='siding': return ship.matter(p,axis,sign)
    return bunker.matter(p,axis,sign)
skin.matter=matter; _tile=skin.tile; skin.tile=lambda g,axis,sign,c,u0,u1,v0,v1,mat:mat and _tile(g,axis,sign,c,u0,u1,v0,v1,mat)
PARAPET=own(28,B_,-11); RAIL=own(-28.4,S_,-9.4); PLINTH=own(30.4,B_,-1.6); HUMP=own(-39,S_,-4)
def cut(b,lo,hi):
    """le sable sous un batiment, sans tout le desert autour"""
    a,c=[max(p,q) for p,q in zip(b['min'],lo)],[min(p,q) for p,q in zip(b['max'],hi)]; return [dict(b,min=a,max=c)] if all(p<q-1e-6 for p,q in zip(a,c)) else []
UNDER=[c for b in BLOCKS if b['look']=='sand' and not b.get('rise') for lo,hi in(((-44.3,-.4,-12.3),(-27.7,0,10.3)),((27.7,-3.4,-11.3),(44.3,0,14.55))) for c in cut(b,lo,hi)]
skin.cover(g,UNDER+[b for b in BLOCKS if INSIDE(b)],lambda b:id(b) in SKIP,((-99,99),)*3)
for (x,y,z),k,top,side,bar in(((-43.6,0,-3),'z+','comb','vault','rib'),((-28,0,-11.8),'x-','hull2','hull','rib'),((35.6,G_,-.8),'x+','floorc','concrete2',None),((41.6,0,3.4),'z-','floorc','inner',None)):
    lo,hi=own(x,y,z)
    if bar: slope(g,lo,hi,k,top,side,bar)
    else: skin.stairs(g,dict(min=lo,max=hi,rise=k),top,side); w=0 if k[0]=='z' else 2
# (les seuils : la dalle passe la porte et finit sous le sable)
for m,b in(('comb',((-28.7,-27.35,-6,-2),(-28.7,-27.35,4,6.4),(-41,-38.8,-12.65,-11.3),(-40,-36,9.3,10.65))),('floorc',((27.35,28.7,-2,.4),(38,40.2,-11.65,-10.3)))):
    for x0,x1,z0,z1 in b: e=.14*(z1-z0<1.5); f=.14-e; x0,x1,z0,z1=x0-e,x1+e,z0-f,z1+f; g.box((x0,-.2,z0),(x1,.012,z1),m,'B')
g.box((-28.05,-.2,-12.2),(-26,.13,-11.75),'hull2','B'); g.box((29.8,G_-.2,13.6),(32.6,G_+.012,14.8),'floorc','B')
ship.shell(g); ship.ribs(g); ship.nozzle(g); ship.carcass(g); bunker.shell(g)
# ---- chaque bloc « meuble » et son modele
def box(id,x,y,z,**k): lo,hi=own(x,y,z); fit(g,id,lo,hi,**k); return lo,hi
def turned(id,x,y,z,turn,**k):
    """la piece est tournee d'un quart : ses mesures aussi"""
    lo,hi=own(x,y,z); w,h,d=(hi[i]-lo[i] for i in range(3)); w,d=(d,w) if turn%180 else (w,d); put(g,id,(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2,turn,w=w,h=h,d=d,**k)
fit(g,'bosse',*HUMP)
box('console-alien',-34.4,0,-11.6); put(g,'ecran-alien',-32,1.5,-11.55,sign='alienmap',w=2.1,h=1.45); put(g,'ecran-alien',-34.4,1.6,-11.5,sign='glyph3',w=.9,h=.9); put(g,'ecran-alien',-29.7,1.6,-11.5,sign='glyph2',w=.8,h=.8,glow=(.9,.5,1.0)); box('siege-alien',-32.6,0,-9.7); box('console-brulee',-29.1,0,1); box('reacteur',-35.6,0,7)
lo,hi=own(-43.6,0,5); [fit(g,'cocon',(lo[0],0,z),(hi[0],hi[1],z+1.32),mat=m,glow=q) for z,m,q in((5.02,'membrane2',(.12,.06,.03)),(6.35,'membrane',(.30,.12,.34)),(7.68,'membrane2',(.12,.06,.03)))]
lo,hi=own(-37.2,0,-3); [fit(g,'caisse-alien',(lo[0],0,z),(hi[0],hi[1],z+w),mat=m) for z,w,m in((-2.98,1.75,'hull'),(-1.2,1.9,'teal'),(.73,1.85,'hull2'))]
box('moteur',-41.4,0,10); box('moteur',-36,0,10)
for z in(-10.5,-6.5,4.5,8.5): own(-44,S_,z-.25)   # (les grandes cotes : ship.ribs)
box('debris-coque',-22.5,0,-7); box('debris-coque',-18,0,3,mat='scale'); box('debris-coque',-24,0,9,mat='hull2'); turned('oeil-mort',-10,0,-4.4,0)
for x,z,r,k in((-41.6,-9,'plasma',1),(-39.8,-5.2,'plasma',1),(-39.8,1.2,'lip',1),(-39.8,7.2,'plasma',1),(-33.6,-9.6,'plasma',1),(-31,-3.4,'plasma',1),(-31.4,3.6,'lip',1),(-32.2,8.2,'plasma',1)): put(g,'lampe-alien',x,3.38,z,mat=r,glow=(1.5,2.2,1.8) if r=='plasma' else (2.0,1.1,2.2))
for x,z,t in((-42.6,-5.5,20),(-37,7.4,80),(-34.6,-7.6,0),(-29.6,-7.4,70),(-33.4,.6,10),(-29.3,8.6,40)): put(g,'cables',x,3.36,z,t,l=1.05)
put(g,'hamac-alien',-42.3,3.02,-7.8,0); put(g,'hamac-alien',-42.3,2.9,-10.1,0)
[put(g,'hublot',-43.6,1.45,z,90,r=.26) for z in(-8.4,-7.2)]; put(g,'glyphes',-43.585,1.7,-5.2,90,sign='glyph2',h=.6); put(g,'glyphes',-36.02,1.75,-8.2,-90,sign='glyph1',h=.5); put(g,'glyphes',-35.58,1.8,1.6,90,sign='glyph3',h=.9); put(g,'glyphes',-39.9,2.72,-12.04,180,sign='glyph1',h=.42)
put(g,'dard',-37.2,S_+2.45,-3.2,h=1.7)
# ---- le bunker
bags=lambda lo,hi:(lambda w,d:put(g,'sacs',(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2,90 if d>w else 0,w=max(w,d),h=hi[1]-lo[1],d=min(w,d)))(hi[0]-lo[0],hi[2]-lo[2])
lo,hi=PARAPET; g.box(lo,(hi[0],hi[1],-6.2),'concrete','B'); g.box((lo[0],lo[1],3.4),hi,'concrete','B'); bags((lo[0],lo[1],-6.2),(hi[0],hi[1],3.4)); bags(PLINTH[0],(PLINTH[1][0],PLINTH[1][1]-.04,PLINTH[1][2])); g.lathe((31,4.36,-1),[(.42,0),(.42,.09),(.16,.12)],'iron',10)
bags(*own(25.2,0,1.2)); box('etagere',29.5,0,-10.6); turned('ratelier',34.4,0,-1.5,0); lo,hi=own(32.6,0,8.7); fit(g,'radio',lo,hi)
lo,hi=own(28.4,0,3); [put(g,'caisse-munitions',28.8,0,z,90,w=1.16,h=.5,d=.78,sign=s) for z,s in((3.61,'ration'),(4.8,'fragile'))]
turned('generateur',42.4,0,-10.6,0); [box('lits',*q,sign=s) for q,s in(((42.5,0,-6.6),'bunk'),((42.5,0,-3.6),None),((35.4,0,-4.2),None))]; own(38,0,-5.4); own(38,.7,-5.4); put(g,'table',38.8,0,-4.7,w=1.6,h=.8,d=1.4); [put(g,'tabouret',x,0,z) for x,z in((37.75,-4.5),(39.85,-5),(38.7,-3.7))]
box('armoires',36.4,0,8.9); lo,hi=own(39.2,G_,6.4); fit(g,'generateur',lo,hi,sign=None); box('etagere',33.4,G_,-1); lo,hi=own(33,G_,6.8); [put(g,'fut',x,G_,z,mat=m) for x,z,m in((33.36,7.16,'olive'),(33.42,7.64,'rust'),(34.04,7.2,'olive2'),(34.66,7.62,'red'),(34.05,7.68,'olive'),(34.68,7.14,'olive'))]
box('ventilation',33,B_,3); [box('herisson',*q) for q in((23,0,-10),(19.6,0,10.6))]
lo,hi=own(15,0,1.6); [fit(g,'caisse-munitions',(a,y,c),(b,y+.6,e),mat=m,sign=s) for a,b,y,c,e,m,s in((15,16.65,0,1.6,2.75,'ammo','ration'),(16.75,18.4,0,1.6,2.75,'wood','fragile'),(15,16.65,0,2.85,4,'wood',None),(16.75,18.4,0,2.85,4,'ammo','ration'),(15.05,16.6,.6,1.65,2.8,'wood','fragile'),(16.7,18.35,.6,1.62,2.78,'ammo',None),(15.02,16.7,.6,2.86,3.98,'ammo','ration'),(16.8,18.38,.6,2.9,3.98,'wood',None))]
lo,hi=own(13,0,9.4); [fit(g,'caisse-munitions',(a,y,c),(b,y+.6,e),mat=m,sign=s) for a,b,c,e in((13,14.45,9.4,10.45),(14.55,16,9.4,10.45),(13,14.45,10.55,11.6),(14.55,16,10.55,11.6)) for y,m,s in((0,'ammo','ration'),(.6,'wood',None),(1.2,'ammo','fragile'))]
for x,y,z in((31.6,3.2,-8.6),(31.6,3.2,-3.2),(31.6,3.2,2.2),(31.6,3.2,7.2),(39.4,3.2,-8),(39.4,3.2,-3),(38.6,3.2,3.4),(42.6,3.2,8.2),(32.2,-.4,1),(37,-.4,4.2),(33.4,-.4,6),(31.2,-.4,10.6)): put(g,'lampe-cage',x,y,z)
put(g,'tuyau',30.6,3.2,-10.2,0,l=4); put(g,'tuyau',39.4,3.2,9.2,0,l=8); put(g,'tuyau',35.2,-.4,7.5,0,l=9); put(g,'ventilo',37.4,3.2,-6)
put(g,'porte-blindee',28.42,0,1.5,90); put(g,'porte-blindee',36.9,0,-10.58,0)
W=lambda n,ax,c,sg,mid,y,h,**k:g.poster(n,ax,c,sg,mid,y,h,**k)
W('tourism','x',35,-1,-3.4,1.15,1.35); W('neighbour','x',35,-1,3.2,1.5,.6,tilt=-2); W('here','z',-10.6,1,34.1,1.45,.95) ; W('turret','x',28.4,1,-3.2,1.3,.5); W('helmet','x',35,-1,8.4,1.4,.6); W('brake','z',9.6,-1,30.2,1.7,.34)
W('menu','x',35.4,1,-8.6,1.25,1.0); W('tourism2','z',9.6,-1,40.3,1.2,1.35); W('guard','x',35.4,1,2.0,1.3,.95); W('lost','x',35.4,1,3.6,1.25,.85,tilt=3); W('days','z',-10.6,1,41.6,1.45,.62); W('tally','x',43.6,-1,-7.3,1.3,.45); W('letter','x',43.6,-1,-4.1,1.75,.32,tilt=5); W('photo','x',35.4,1,-1.4,1.6,.26,tilt=-5)
W('ravine','x',29.4,1,6.4,-1.2,.30); W('exit','z',-10.6,1,39.1,2.72,.30,glow=(.35,.6,.3))
W('number','x',28,-1,1.6,2.72,.52); W('bootsign','x',28,-1,.95,1.5,.36); W('rent','z',-11,-1,36.4,1.5,.65); W('number','z',-11,-1,31.4,2.3,.62); W('mine','z',10,1,40.6,1.3,.6); W('number','z',10,1,34.8,2.2,.62)
W('roofsign','x',37,-1,-3,4.55,.44); W('shower','x',39.6,1,-3.4,4.5,.46)
put(g,'mat',38.4,5.78,-2.2,20); put(g,'projecteur',37.35,5.78,-4.6,60); put(g,'projecteur',43.8,B_-.02,-10.8,-20)
g.bar((33.55,4.46,3.6),(33.55,5.85,3.6),.03,'steel',6); put(g,'linge',35.27,5.78,1.35,math.degrees(math.atan2(4.7,3.44)),l=5.7)
[put(g,'bidon',x,y,z,t,mat=m) for x,y,z,t,m in((32.6,0,9.35,10,'olive'),(35.75,0,9.3,80,'red'),(36.05,G_,7.6,0,'olive'),(36.5,G_,7.7,30,'rust'),(32.5,B_,4.6,15,'olive'),(26.7,0,4.0,0,'olive'))]
# (ce que les gardes ont ajoute pour passer le temps)
box('carte-sable',30.8,0,2.6); turned('distributeur',42.8,0,.2,270); turned('velo-dynamo',40.7,0,5.4,90); box('citerne',29.4,G_,-1); lo,hi=own(35.4,G_,7.2); put(g,'chateaux',(lo[0]+hi[0])/2,G_,(lo[2]+hi[2])/2,180,w=hi[0]-lo[0],h=hi[1]-lo[1],d=hi[2]-lo[2])
lo,hi=own(34.6,G_,2.6); [fit(g,'caisse-munitions',(lo[0]+.03,G_+a*.6,b),(hi[0]-.03,G_+a*.6+.6,b+.78),mat=m,sign=s) for a,b,m,s in((0,2.6,'ammo','ration'),(0,3.42,'wood','fragile'),(1,2.62,'wood','ration'),(1,3.41,'ammo','fragile'))]
put(g,'trou',40.6,G_,4.6,270); put(g,'filet',31.8,3.2,-6.6,0,w=5.2,d=3.4); put(g,'filet',39.6,3.2,5.4,90,w=4.2,d=3); put(g,'tapis',33.4,0,6.2,90); put(g,'tapis',41.6,0,-4.1,90,w=1.9,d=1.1); put(g,'tapis',37.6,0,3,0)
[put(g,'fut',x,G_,z,mat=m) for x,z,m in ()]; put(g,'tuyau',34.4,-.4,-.7,0,l=9); put(g,'bidon',41.2,0,4.9,20,mat='red'); put(g,'tabouret',30.3,0,3.4); put(g,'tabouret',33.3,0,3.1); put(g,'tabouret',36.6,G_,6.6)
g.poster('roger','x',29.4,1,5.0,G_+1.0,1.0); g.poster('velo','x',41.6,-1,6.3,1.35,.34); g.poster('roger','x',35,-1,4.32,1.3,.9,tilt=3); g.poster('tally','x',40.6,-1,2.4,G_+1.2,.6); g.poster('tourism','z',-1,1,36.6,G_+1.0,1.2); g.poster('ravine','x',40.6,-1,6.6,G_+1.5,.28); g.poster('lost','x',29.8,1,11.4,G_+1.1,.8,tilt=-4); g.poster('tally','x',32.6,-1,10.2,G_+1.2,.6); g.poster('neighbour','x',32.6,-1,12.4,G_+1.2,.55)
# ---- la nature : ce qui a un volume
CR2=dict(mat='crystal2',glow=(.20,.75,.85))
def gems(x,y,z,**k): lo,hi=own(x,y,z); fit(g,'cristaux',lo,hi,**k)
gems(-14,G_,21.6); gems(31.4,G_,17.6,**CR2); gems(-18,P_,-20.6)
for (x,y,z),h,r,m in(((15.6,0,-8.6),3.4,1.75,'cap'),((-5.6,0,-12.6),3.4,1.5,'tongue2'),((-26.8,0,12.4),3.0,1.6,'cap')): own(x,y,z); put(g,'parasol',x+.25,0,z+.25,x*9,h=h,r=r,mat=m)
own(35,0,-26.35); own(36.1,0,-26.9); fit(g,'crane',(35,0,-26.9),(37.2,1.5,-24.9))
for x,h in((38.6,2.4),(40.2,2.5),(41.8,2.1)): own(round(x-.18,2),0,-24.5); own(round(x-.18,2),0,-27.3); put(g,'cote',x,0,-25.7,h=h,span=2.8)
[put(g,'vertebre',x,0,-25.7+.1*sin(x*9),x*20) for x in(37.7,39.4,41.0,42.7,43.5)]
# ---- la nature : ce qu'on pose, sur le relief lui-meme
RT=BVHTree.FromPolygons([tuple(v) for v in RELIEF[0]],[list(f) for f in RELIEF[1]])
def ground(x,z,y=20): h=RT.ray_cast(V((x,y,z)),V((0,-1,0)),40); return (h[0].y,h[1].y) if h[0] else (None,0)
q=random.Random(8); N=lambda x,z:float(terrain.noise(x,3,z,6.5))
RISES=[b for b in BLOCKS if b.get('rise')]; near_=lambda x,z,m:any(b['min'][0]-m<x<b['max'][0]+m and b['min'][2]-m<z<b['max'][2]+m for b in RISES)
SPOTS=[(p['x'],p['z']) for p in DATA.get('spots',[])]; built=lambda x,z:(-45<x<-27.4 and -12.8<z<11.8) or (27.2<x<45 and -11.6<z<10.6)
def low(x,z,y):
    """un creux ou une paroi proche : la ou une plante pousse"""
    return any((ground(x+a,z+b)[0] or 0)>y+.5 for a,b in((.9,0),(-.9,0),(0,.9),(0,-.9)))
count=defaultdict(int); tries=0
while tries<4300:
    tries+=1; x,z=q.uniform(-46.6,46.6),q.uniform(-29.4,29.2); y,up=ground(x,z,q.choice((20,20,4.2)) if abs(x)<3 else 20)
    if y is None or x<-44.5 and -16<z<14 or up<.86 or built(x,z) or near_(x,z,.2) or any(math.hypot(x-a,z-b)<1.3 for a,b in SPOTS): continue
    free=abs(x)>45.5 or z<-28 or y>5.9 and abs(x)>3.3 or 2.9<y and z>-26 and abs(x)>4 and y>3.6; shade=low(x,z,y); n=N(x,z); k=q.random()
    if y>8.9 or any(b['min'][0]-.3<x<b['max'][0]+.3 and b['min'][2]-.3<z<b['max'][2]+.3 and b['min'][1]<=y+.3<b['max'][1] for b in BLOCKS if b['look'] in('crate','siding','wall')): continue
    if free and k<.12: put(g,'tuyaux',x,y-.05,z,k*3000,n=4+int(q.random()*3),h=.9+q.random(),mat=q.choice(('tongue2','tongue2','teal'))); count['tuyaux']+=1
    elif free and k<.16 and count['grand']<9: put(g,'parasol',x,y-.1,z,k*3000,h=1.6+1.8*q.random(),r=.8+.8*q.random(),mat=q.choice(('cap','tongue2'))); count['grand']+=1
    elif not free and not(shade or n>.62) : 
        if k<.05: put(g,'caillou',x,y,z,k*9000,r=.06+.09*q.random())
    elif k<.17: put(g,'langues',x,y,z,k*3000,k=.62+.4*q.random(),mat='tongue' if n<.6 else 'tongue2')
    elif k<.36: put(g,'touffe',x,y,z,k*3000,k=.7+.4*q.random())
    elif k<.45: put(g,'petit-parasol',x,y,z,k*3000,k=.7+.4*q.random())
    elif k<.56: put(g,'caillou',x,y,z,k*3000,r=.09+.12*q.random())
    elif k<.59 and y<1: put(g,'eclats',x,y,z,k*3000,k=.8,**(CR2 if x>10 else {}))
    elif k<.60 and count['oeuf']<6: put(g,'oeuf',x,y,z); count['oeuf']+=1
print('semis',sum(len(e['at']) for i,e in kit.PLACED.items() if kit.REG[i]['theme']=='désert'),'pieces')
for x,y,z in((-34.2,0,-18.6),(-34.2,0,-24.4),(32.2,0,-18.6),(32.2,0,-24.4),(-12.4,0,-10.3),(-8.1,0,-10.3),(10.8,0,6.7),(10.8,0,10.3),(-38.3,0,14.6),(-38.3,0,20.4),(-2.4,0,10.6),(1.5,0,10.6),(21.2,0,6.1),(21.2,0,9.5)): own(round(x-.25,2),0,round(z-.25,2)); put(g,'cairn',x,ground(x,z)[0],z)
# (les panneaux : leurs poteaux seuls arretent l'oeil, l'ecriteau passe au-dessus des tetes)
for x,z,t,s in((5.4,11.6,20,'arch'),(-39.5,21.6,40,'sandsale')): put(g,'panneau',x,ground(x,z)[0],z,t,sign=s)
for x,z in((5.91,11.42),(4.89,11.78),(-39.09,21.25),(-39.91,21.95)): own(round(x-.07,2),0,round(z-.07,2))
for x,z,t in((45.9,-22,90),(45.9,-16.5,90),(45.9,14.5,90),(45.9,20,90)): put(g,'barbeles',x,ground(x,z)[0],z,t,l=5)
# debris semes sur la trainee, enfonces dans le sable
for i in range(46):
    x=q.uniform(-27,-5); z=q.uniform(-1,1)*(2+(x+27)*.2)-1.2; y,up=ground(x,z)
    if up<.9 or y>.3 or near_(x,z,.3) or any(b['min'][0]-.2<x<b['max'][0]+.2 and b['min'][2]-.2<z<b['max'][2]+.2 and b['min'][1]<.5<b['max'][1] for b in BLOCKS): continue
    a=q.random()*6; r=.12+.25*q.random(); s=[V((x+r*cos(a+t),y+.02+.16*r*sin(t*2+a)+.05,z+r*sin(-a-t)*.7)) for t in(0,1.3,2.6,4.2)]
    with g.on(kind='thin'): g.slab(s,.03,q.choice(('hull','hull2','scorch','rib')))
# ---- les lumieres : x, y, z, force, teinte
TEAL,PINK,WARM,FIRE=(.45,1,.82),(1,.45,.95),(1,.80,.52),(1,.48,.16)
LAMPS=[]
for i,e in kit.PLACED.items():
    for x,y,z,*_ in e['at']:
        if i=='lampe-alien': LAMPS.append((x,y-.25,z,1.15,TEAL if (x,z) not in((-39.8,1.2),(-31.4,3.6)) else PINK))
        if i=='lampe-cage': LAMPS.append((x,y-.28,z,1.25,WARM))
LAMPS+=[(-34.8,1.8,7.6,1.3,TEAL),(-34.8,1.8,9.0,1.3,TEAL),(-29.4,1.35,2,1.7,FIRE),(-40.7,1.0,11.4,1.8,FIRE),(-35.2,1.0,11.9,1.8,FIRE),(-38,2.6,9.2,.8,FIRE),(-32,2.0,-10.9,.9,TEAL),(-13.3,G_+.9,21.9,1.3,(.62,.35,1)),(32.2,G_+.8,17.9,1.3,(.25,.85,1)),(-17.6,P_+.7,-19.9,1.0,(.62,.35,1)),(33.4,1.3,8.5,.5,(.5,1,.6))]
# ---- controles
RP,RF=RELIEF
if not QUICK:
    audit.settle(g); walk=json.load(open(os.path.join(HERE,'walk.json'))); still=type('q',(),dict(v=g.v,f=[f for f,k in zip(g.f,g.k) if k!='cloth'])); audit.ghosts(still,walk); full=type('q',(),dict(v=RP+g.v,f=list(RF)+[tuple(i+len(RP) for i in f) for f in g.f])); audit.phantoms(full,DATA['blocks']); checks.gaps(full,BLOCKS); checks.holes(full,walk)
# ---- la lumiere d'avance
D_=[V((0,0,1))]+[V((cos(2*pi*i/6)*.8,sin(2*pi*i/6)*.8,.6)) for i in range(6)]+[V((cos(2*pi*i/5+.4)*.97,sin(2*pi*i/5+.4)*.97,.22)) for i in range(5)]
ALL=BVHTree.FromPolygons([tuple(v) for v in RP+g.v],[list(f) for f in RF]+[[i+len(RP) for i in f] for f,k in zip(g.f,g.k) if k!='cloth'])
grid=defaultdict(list)
for x,y,z,s,t in LAMPS:
    for i in range(-3,4):
        for j in range(-3,4): grid[int(x//4)+i,int(z//4)+j].append((V((x,y,z)),s,t))
REACH=11
def probe(a,n,o):
    """ombre de contact et lumiere des lampes en ce point"""
    if QUICK: return 1.0,(0,0,0)
    x=n.orthogonal().normalized(); y=n.cross(x); hit=0
    for q in D_:
        h=ALL.ray_cast(o,x*q[0]+y*q[1]+n*q[2],9)
        if h[0] is not None: hit+=1-.75*(h[3]/9)**.5
    w=[0,0,0]
    for s,size,tone in grid.get((int(o.x//4),int(o.z//4)),()):
        e=s-o; m=e.length
        if m>REACH or m<.02: continue
        e/=m; v=n.dot(e)*.8+.2
        if v<=0 or m>.6 and ALL.ray_cast(o,e,m-.45)[0] is not None: continue
        u=size*v*1.25/(1+(m/2.1)**2)*(1-(m/REACH)**2); w=[p+u*c for p,c in zip(w,tone)]
    k=max(.42,1-.70*(hit/len(D_))**.9); inside=ship.room(o.x,o.y,o.z) or bunker.room(o.x,o.y,o.z) if o.y>-.05 or o.x>29 and o.z<13.6 else None; return k*(.80 if inside else 1),tuple(w)
def light(p):
    memo={}; ao=[1.0]*len(p.v); hot=[(0,0,0)]*len(p.v)
    for f,kd in zip(p.f,p.k):
        P=[p.v[i] for i in f]; n=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
        if n.length<1e-12: continue
        n.normalize(); c=sum(P,V((0,0,0)))/len(P); kn=tuple(round(v,1) for v in n)
        for i,a in zip(f,P):
            k=(round(a.x,2),round(a.y,2),round(a.z,2),kn)
            if k not in memo: d=c-a; memo[k]=probe(a,n,a+d*min(.12,.05/max(d.length,1e-6))+n*.03)
            ao[i],hot[i]=memo[k]
    return ao,hot
nor=[V((0,0,0)) for _ in RP]
for f in RF: a,b,c=(RP[i] for i in f); n=(b-a).cross(c-a); [nor.__setitem__(i,nor[i]+n) for i in f]
nor=[n.normalized() for n in nor]
def ground_paint(P,nor,far=False):
    """la part de sable, et la teinte (0,5 : rien ; moins : brule ; plus : sentier clair)"""
    out=[]
    for p,n in zip(P,nor):
        x,y,z=p; up=n.y; s=max(0,min(1,(up-.62)/.24)); t=.5; m=float(terrain.noise(x,0,z,3.1))
        high=not far and (y>.35 or y<-3.3) ; rock=high or not far and any(b['look']=='rock' and b['min'][0]<=x<=b['max'][0] and b['min'][2]<=z<=b['max'][2] and abs(b['max'][1]-y)<.3 for b in BLOCKS)
        if rock: s*=max(.12,min(1,(m-.36)/.22))
        if far: s=max(0,min(1,(up-.80)/.12))
        for b in RISES if not far else ():
            lo,hi=b['min'],b['max']
            if b['look'] in('rock','sand') and lo[0]-.3<x<hi[0]+.3 and lo[2]-.3<z<hi[2]+.3 and up>.5: e=min(z-lo[2],hi[2]-z) if b['rise'][0]=='x' else min(x-lo[0],hi[0]-x); w=hi[2]-lo[2] if b['rise'][0]=='x' else hi[0]-lo[0]; s=max(0,min(1,(e/w-.10)/.12)); t=.5+.32*s
        if not far and up>.6 and y<.4 and -29<x<-4 and y>-.5: d=abs(z+1.6+.8*sin(x*.4))-(1.0+(-x)*.03); t-=.34*max(0,min(1,(1.0-d)/1.4))*(.55+.6*m)
        if not far and up>.6 and math.hypot(x+38,z-11.4)<3.6 and y>-.4 : t-=.32*(1-math.hypot(x+38,z-11.4)/3.6)
        out.append((s,max(0,min(1,t))))
    return out
# ---- les maillages
def image(n): i=bpy.data.images.load(os.path.join(HERE,n)); i.pack(); return i
def material(n,base,extra=None):
    mt=bpy.data.materials.new(n); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']
    for im,s in((base,'Base Color'),(extra,'Emission Color')):
        if im: tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=image(im); tx.interpolation='Closest'; nt.links.new(tx.outputs[0],bs.inputs[s])
    if extra: bs.inputs['Emission Strength'].default_value=1
    return mt
DECOR,GROUND=material('planet','atlas.png'),material('relief','rock.png','sand.png'); O=[]
pal=lambda ao,hot:(*(math.sqrt(min(2.5,h)/2.5) for h in hot),ao)
def mesh(n,P,F,uv,col,mt):
    """uv, col : un par coin de face"""
    me=bpy.data.meshes.new(n); me.from_pydata([(v[0],-v[2],v[1]) for v in P],[],F); u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',[c for q in uv for c in q]); c=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); c.data.foreach_set('color',[v for q in col for v in q]); me.color_attributes.active_color=c; me.materials.append(mt); me.update(); o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); O.append(o); print('  ',n,sum(len(f)-2 for f in F),'triangles')
def share(P,F): used=sorted({i for f in F for i in f}); re={i:j for j,i in enumerate(used)}; return [P[i] for i in used],[tuple(re[i] for i in f) for f in F]
print('temps',round(time.time()-T0),'s'); lit=[probe(p,n,p+n*.05) for p,n in zip(RP,nor)]; paint=ground_paint(RP,nor)
for i in range(6):
    F=[f for f in RF if (lambda m:(m.x>-14)+(m.x>15)+3*(m.z>4))(sum((RP[k] for k in f),V((0,0,0)))/3)==i]; P,F2=share(RP,F); mesh(f'relief{i}',P,F2,[(paint[k][0],paint[k][1]) for f in F for k in f],[pal(*lit[k]) for f in F for k in f],GROUND)
FP,FF=terrain.far(BLOCKS); fn=[V((0,0,0)) for _ in FP]
for f in FF: a,b,c=(FP[i] for i in f); n=(b-a).cross(c-a); [fn.__setitem__(i,fn[i]+n.normalized()) for i in f]
fp=ground_paint(FP,[n.normalized() for n in fn],True); mesh('far',FP,FF,[fp[i] for f in FF for i in f],[(0,0,0,1)]*sum(len(f) for f in FF),GROUND)
ao,hot=light(g)
def pick(n,want):
    out=[(f,k) for f,k in zip(range(len(g.f)),g.k) if want(f,k)]; P,F,U,C=[],[],[],[]
    for f,k in out:
        s=len(P); F.append(tuple(range(s,s+len(g.f[f])))); 
        for i in g.f[f]: P.append(g.v[i]); U.append(g.uv[i]); a=ao[i] if k in('main','thin') else g.w[i]; C.append(pal(a,[p+q_ for p,q_ in zip(hot[i],g.g[i])]))
    F and mesh(n,P,F,U,C,DECOR)
mid=lambda f:sum((g.v[i] for i in g.f[f]),V((0,0,0)))/len(g.f[f])
zone=lambda f:(lambda m:0 if m.x<-27.9 else 3 if m.x>27.8 else 1 if m.x<-3 else 2)(mid(f))
for i,n in enumerate(('ship','west','east','bunker')):
    for kd in('main','thin'): pick(n if kd=='main' else n+'_thin',lambda f,k,i=i,kd=kd:k==kd and zone(f)==i)
pick('cloth',lambda f,k:k=='cloth'); pick('blink',lambda f,k:k=='blink')
for n,f in(('critter',nature.critter),('glider',nature.glider)):
    p=Part(); f(p); mesh(n,p.v,p.f,p.uv and [p.uv[i] for q in p.f for i in q],[(0,0,0,p.w[i]) for q in p.f for i in q],DECOR)
open(os.path.join(HERE,'pieces.json'),'w').write('{"carte":"planet","unite":"m","pieces":[\n'+',\n'.join(json.dumps(p,ensure_ascii=False) for p in kit.index())+'\n]}\n'); print('pieces',len(kit.PLACED),'posees',sum(len(e['at']) for e in kit.PLACED.values()),'; jamais posees :',[i for i in kit.REG if i not in kit.PLACED])
if 'pieces' in sys.argv: sys.path.append(os.path.join(HERE,'..','decors')); import bibliotheque; bibliotheque.export('planet',HERE); sys.exit()
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'planet.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE'); pack.pack(f); print('GLB',os.path.getsize(f)//1024,'Ko, en',round(time.time()-T0),'s')
if os.environ.get('BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'planet.blend'))
