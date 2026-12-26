"""Decor du chateau : la peau des blocs de src/app/sim/castle.ts (skin.py), et tout ce qui l'habille, en une seule texture.
Coordonnees du jeu (x est, y haut, z sud, en metres). Un modele remplit le bloc « hidden » qui porte ses collisions.
node tools/castle-blocks.mjs (depuis la racine, si l'arene change) et python3 atlas.py, puis
                        Blender -b --factory-startup -P castle.py           (castle.glb, pieces.json)
                        Blender -b --factory-startup -P castle.py -- pieces (l'index des decors : voir design/decors/bibliotheque.py)
La lumiere des flammes est calculee ici, dans le second jeu d'UV : u pour le feu, v pour la potion du sorcier."""
import bpy,json,math,os,random,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(HERE,'..','town')]; sys.path+=[os.path.join(HERE,'..','planet'),os.path.join(HERE,'..','decors')]
from mathutils import Matrix,Vector as V
import part,skin,audit,kit,bibliotheque
from kit import piece,put,fit
from math import cos,sin
from atlas import SIGNS
from buildings import Kit
random.seed(11); pi=math.pi; R=random.random; D,U=-3.6,3.8
DATA=json.load(open(os.path.join(HERE,'blocks.json'))); BLOCKS=DATA['blocks']; FLAMES=DATA['flames']
class Part(kit.Part):
    """retient aussi ce qui brille de soi-meme : (feu, potion)"""
    def __init__(s): super().__init__(); s.glow=(0,0)
g=Part(); k=Kit(g)
import things
def lit(v,f):
    g.glow=v; f(); g.glow=(0,0)
def at(b): return tuple(round(v,2) for v in b['min'])
# ---- la peau
OWN={(-.7,.35,-14),(-4.6,0,-11.6),(-1.3,0,2.2),(-.45,.8,3.05),(-8.6,0,3),(-8.4,1.5,4.7),(2.6,0,8.4),(9.7,.6,-2.6),(-5.9,D,-8.3),(-2,D,3.8),(-16.4,0,-6.4),(18,0,-5.9),(16.6,0,-8.8),(16.6,0,-3.2),(14.8,0,-3.2),(14.8,0,-8),
    (14.6,0,6.9),(17,0,7.6),(15.2,U,7.3),(12.35,U,5.35),(-.8,U,13.4),(15.2,5.6,-10),(-2.95,0,-13.7),(2.4,0,-13.7),(-5.7,U,-14.2),(5.6,U,-14.2),(-5.7,U,-14.3),(-5.7,U,-7.4),(13.4,U,9.95),(18.6,U,10.05),(1.1,D,-8.4),(-13.3,0,9.6),(12.65,U,8)}
OWN|={(sg,0,round(z-.18,2)) for z in(-14,-10.8,-7.6) for sg in(-5.95,5.6)}
# (ce que dessine things.py)
OWN|={(-7.85,0,-16.6),(6.15,0,-16.6),(-19.15,0,-10.25),(-16.8,0,-14.4),(-19.1,0,12.95),(18.63,0,-10.97),(-18.55,0,8.42),(12.55,0,10.6),(-21.5,U,15.8),(20.9,U,-16.35),(20.9,U,15.9)}
OWN|={(-4.4,D,-5.3),(2,D,-3.9)}   # les rateliers de la cave
missing=OWN-{at(b) for b in BLOCKS if not b.get('edge')}; assert not missing,missing
own=lambda b:at(b) in OWN or b['look']=='crate'
skin.cover(g,BLOCKS,own,((-22,22),(-4.1,99),(-17,17)))
for b in BLOCKS:
    if b.get('rise') and b['min'][1]!=5.6: deep=b['min'][1]<-1; wood=b['look']=='plank'; skin.stairs(g,b,'plank' if wood else 'wetstone' if deep else 'flags','dark' if wood else 'dungeon' if deep else 'ashlar')
# ---- outils
def ball(c,r,mat,n=7,ky=1): g.lathe(c,[(r*math.sin(pi*i/5),-r*ky*math.cos(pi*i/5)) for i in range(6)],mat,n,caps=(0,0))
def wall_sign(n,wall,a,b,y0,y1,out=.03,frame='dark',glow=None):
    """image a plat sur un mur. wall : ('x' ou 'z', position, sens de la normale) ; a, b : etendue le long du mur"""
    ax,c,sg=wall; f=c+sg*out; e=.05
    if frame: g.box(*(((min(c,f),y0-e,a-e),(max(c,f),y1+e,b+e)) if ax=='x' else ((a-e,y0-e,min(c,f)),(b+e,y1+e,max(c,f)))),frame)
    f+=sg*.008; q=((f,y0,b),(f,y0,a),(f,y1,a),(f,y1,b)) if ax=='x' else ((a,y0,f),(b,y0,f),(b,y1,f),(a,y1,f))
    if (sg<0): q=(q[1],q[0],q[3],q[2])
    if glow: g.glow=glow
    g.sign(*q,n); g.glow=(0,0)
@piece('torche','Torche','commun')
def _(g): s=.26; g.bar((0,-.42,s),(0,-.1,0),.028,'dark'); g.box((-.05,-.62,.22),(.05,-.3,.32),'iron'); g.lathe((0,-.16,0),[(.05,0),(.085,.13),(.07,.16)],'iron',6)
def torch(x,y,z,size,wall):
    if not wall: return
    put(g,'torche',x,y,z,{'S':0,'E':90,'N':180,'W':-90}[wall])
for f in FLAMES: torch(*f)
def frame(ax,c,a,b,h,y=0,sides=(-1,1),mat='limestone',deep=.35):
    """encadrement d'un passage ; c : milieu du mur"""
    for sg in sides:
        n0,n1=sorted((c+sg*(deep/2-.02),c+sg*(deep/2+.09)))
        def bx(p,q,y0,y1): g.box(*(((n0,y0,p),(n1,y1,q)) if ax=='x' else ((p,y0,n0),(q,y1,n1))),mat)
        t=y
        while t<y+h-.05: w=.2 if round((t-y)/.4)%2 else .3; bx(a-w,a,t,min(y+h,t+.4)); bx(b,b+w,t,min(y+h,t+.4)); t+=.4
        m=(a+b)/2; bx(a-.32,m-.16,y+h,y+h+.26); bx(m+.16,b+.32,y+h,y+h+.26); bx(m-.16,m+.16,y+h-.02,y+h+.36)
frame('z',-5.2,-1.6,1.6,3.0 if 0 else 3.2,sides=(1,)); frame('z',-5.2,-1.6,1.6,3.0,sides=(-1,)); frame('x',-8.8,-7.9,-6,2.8); frame('x',8.8,-7.9,-6,2.8); frame('x',-8.8,-16.4,-14.6,2.4,U); frame('x',8.8,-16.4,-14.6,2.4,U); frame('z',-5.2,-1.1,1.1,2.4,U)
frame('x',-11.675,-5.7,-3.5,2.8,mat='limestone'); frame('z',-8.825,-15.2,-13,2.8); frame('x',12.575,-6,-3.8,2.8); frame('z',-.175,14.6,16.8,2.8); frame('z',-9.825,13.4,15.6,2.8)
frame('x',12.175,7.4,9.6,2.8); frame('z',5.175,16.4,18.6,2.8); frame('x',19.225,6,7.9,2.4,U,sides=(1,)); frame('z',11,-2,2,3.0,sides=(-1,),deep=0); frame('x',-3.8,14.7,16.5,2.4,U); frame('x',3.8,14.7,16.5,2.4,U)
def timber(ax,c,a,b,h,y=0,deep=.35,w=.16):   # la petite porte de l'ecurie : deux montants et un linteau de bois, dehors comme dedans
    for sg in(-1,1):
        n0,n1=sorted((c+sg*(deep/2-.02),c+sg*(deep/2+.07))); [g.box(*(((n0,y0,p),(n1,y1,q)) if ax=='x' else ((p,y0,n0),(q,y1,n1))),'dark') for p,q,y0,y1 in((a-w,a,y,y+h),(b,b+w,y,y+h),(a-w-.1,b+w+.1,y+h,y+h+.2))]
timber('z',5.175,-19.05,-17.45,2.6); g.box((-19.05,0,4.98),(-17.45,.025,5.37),'dark','B')   # (son seuil)
def slit(ax,c,a,b,y0,y1,sides=(-1,1),deep=.35):   # appui de fenetre
    for sg in sides:
        n0,n1=sorted((c+sg*(deep/2-.02),c+sg*(deep/2+.1))); [g.box(*(((n0,p,a-.12),(n1,q,b+.12)) if ax=='x' else ((a-.12,p,n0),(b+.12,q,n1))),'limestone') for p,q in((y0-.12,y0),(y1,y1+.14))]
slit('x',-11.675,-8.1,-6.7,1.15,2.35); slit('z',5.175,-16.8,-14.8,1.15,2.35); slit('x',12.175,7.6,9.2,4.8,6); slit('z',5.175,14,15.6,4.8,6); slit('z',11.2,-1.2,1.2,U+.85,6)
# ---- creneaux
def merlons(ax,c,a,b,y,w=1.1,gap=.8,h=.8,t=.42,mat='ashlar'):
    n=max(1,round((b-a+gap)/(w+gap))); step=(b-a-w)/max(1,n-1)
    for i in range(n): p=a+i*step; lo,hi=((c-t/2,y,p),(c+t/2,y+h,p+w)) if ax=='x' else ((p,y,c-t/2),(p+w,y+h,c+t/2)); g.box(lo,hi,mat,'B'); g.box(tuple(v-.05 for v in lo[:1])+(y+h,)+(lo[2]-.05,),(hi[0]+.05,y+h+.09,hi[2]+.05),'limestone')
P=U+.85
for x in(-21.8,21.8): merlons('x',x,-15.9,15.9,P)
for a,b in((-20.9,-4.4),(4.4,20.9)): merlons('z',16.8,a,b,P)
for a,b in((-20.9,-9.3),(9.3,20.9)): merlons('z',-16.8,a,b,P)
for x,sx in((-21.8,-1),(21.8,1)):   # braseros des coins
    for z in(-16.8,16.8): g.lathe((x,P,z),[(.1,0),(.07,.1),(.26,.2),(.3,.34),(.24,.34)],'iron',8,cap='ember')
# rive des chemins de ronde, et corbeaux dessous
for x,sg in((-19.4,1),(19.4,-1)):
    for z0,z1 in((-14.4,-9.0),(5.0 if x<0 else 12.0,12.8 if x<0 else 14.4)): g.box((min(x,x+sg*.12),U-.22,z0),(max(x,x+sg*.12),U+.05,z1),'limestone')
for i in range(17):
    x=-18.6+i*2.3
    if abs(x)>4.4 and not -13<x<-5.4: g.box((x-.14,3.1,14.1),(x+.14,3.6,14.4),'limestone')
g.box((-5.6,U-.22,14.28),(-4,U+.05,14.4),'limestone'); g.box((4,U-.22,14.28),(19.4,U+.05,14.4),'limestone')
# ---- toits
g.gable(-9,9,-17,-5,8.4,4.8,'slate','keep','x',.35,.2); g.box((-9.2,8.1,-5.02),(9.2,8.42,-4.8),'limestone'); [g.box((x-.12,7.75,-4.98),(x+.12,8.1,-4.7),'limestone') for x in range(-8,9,2)]
for x in(-8.6,8.6): g.lathe((x,13.4,-11),[(.12,0),(.05,.5),(.14,.62),(.01,1.1)],'gold',6)
for x in(-4.4,4.4): g.at(x,9.9,-6.6); g.box((-.6,-.9,-1.4),(.6,.7,0),'keep','B'); lit((.8,0),lambda:g.quad((-.35,-.3,.012),(.35,-.3,.012),(.35,.5,.012),(-.35,.5,.012),'lit')); g.gable(-.6,.6,-1.6,0,.7,.7,'slate','keep','z',.12,.08); g.home()
g.gable(12.4,19.4,-10,0,5.42,1.9,'slate','limestone','z',.14,.18)   # le dessus suit les rampes de castle.ts
g.box((15.2,6.6,-10),(16.6,10,-8.0),'limestone','B'); [lit((.35,0),lambda q=q:g.quad(*q,'black')) for q in(((15.55,8.4,-7.98),(16.25,8.4,-7.98),(16.25,9.6,-7.98),(15.55,9.6,-7.98)),((15.18,8.4,-9.35),(15.18,8.4,-8.65),(15.18,9.6,-8.65),(15.18,9.6,-9.35)))]
g.lathe((15.9,10,-9),[(1.15,0),(.5,.9),(.12,2.6),(.02,3.4)],'copper',8); g.lathe((15.9,8.55,-7.9),[(.32,0),(.26,.12),(.16,.42),(.05,.5)],'gold',8)
# la tour du sorcier : un chapeau pointu, tordu
merlons('z',5.2,12.1,19.3,7.4,.8,.6,.6,.4,'tower'); merlons('z',11.8,12.1,19.3,7.4,.8,.6,.6,.4,'tower'); merlons('x',12.2,6.0,11.0,7.4,.8,.6,.6,.4,'tower'); merlons('x',19.2,6.0,11.0,7.4,.8,.6,.6,.4,'tower')
c=(15.7,7.4,8.5); g.lathe(c,[(2.7,0),(2.7,2.4),(2.95,2.6),(2.95,2.9)],'tower',12)
for a in range(6): t=a*pi/3+.4; q=V((math.cos(t),0,math.sin(t))); s_=V((-q.z,0,q.x))*.35; o=V(c)+q*2.66+V((0,.7,0)); lit((.9,0),lambda:g.quad(o-s_,o+s_,o+s_+V((0,1.2,0)),o-s_+V((0,1.2,0)),'lit') if (s_.cross(V((0,1,0)))).dot(q)>0 else g.quad(o+s_,o-s_,o-s_+V((0,1.2,0)),o+s_+V((0,1.2,0)),'lit'))
ring=[(3.7,2.75,0),(2.5,4.2,0),(1.7,5.9,.1),(1.05,7.5,.45),(.55,8.7,1.1),(.2,9.3,1.95),(.02,9.2,2.6)]
for (r0,y0,o0),(r1,y1,o1) in zip(ring,ring[1:]):
    for i in range(12): p=lambda r,y,o,i:(c[0]-o+r*math.cos(2*pi*i/12),c[1]+y,c[2]-r*math.sin(2*pi*i/12)); g.quad(p(r0,y0,o0,i),p(r0,y0,o0,i+1),p(r1,y1,o1,i+1),p(r1,y1,o1,i),'cone',2)
lit((1,0),lambda:ball((c[0]-2.7,c[1]+9.0,c[2]),.22,'gold',6))
# le chatelet et ses tourelles, la fontaine d'etoiles des creneaux
merlons('z',11.2,-3.9,3.9,7.2); merlons('z',16.8,-3.9,3.9,7.2); merlons('x',-3.8,12.0,16.2,7.2); merlons('x',3.8,12.0,16.2,7.2)
def turret(x,z,r,y0,y1,h,wall='ashlar',roof='slate',n=10,lights=()):
    g.lathe((x,y0,z),[(r,0),(r,y1-y0-.5),(r*1.18,y1-y0-.2),(r*1.18,y1-y0)],wall,n); g.lathe((x,y1,z),[(r*1.4,-.1),(r*.7,h*.5),(.03,h)],roof,n); g.lathe((x,y1+h-.05,z),[(.05,0),(.1,.12),(.01,.5)],'gold',5)
    for t,y in lights: q=V((math.cos(t),0,math.sin(t))); s_=V((q.z,0,-q.x))*.28; o=V((x,y,z))+q*(r*1.0); lit((.9,0),lambda:g.quad(o-s_,o+s_,o+s_+V((0,.9,0)),o-s_+V((0,.9,0)),'lit'))
for x in(-5,5): turret(x,18.2,1.1,-8,8.4,3.2)
for x in(-23.4,23.4):
    for z in(-18.4,18.4): turret(x,z,1.9,-8,6.6,3.6,lights=[(math.atan2(-z,-x)+a,5.0) for a in(-.5,.5)])
# le donjon, derriere la grande salle : on n'y va pas, mais on le voit de partout
g.box((-6.5,-8,-27),(6.5,20,-17.3),'keep','BT'); [g.box((sx*6.6-1.6,-8,-19.4),(sx*6.6+1.6,9.3,-17.2),'keep','B') for sx in(-1,1)]; g.box((-6.9,19.6,-27.4),(6.9,20.6,-16.9),'limestone'); merlons('z',-17.1,-6.8,6.8,20.6,1.3,.9,1.1,.5,'keep'); merlons('x',-6.7,-26.6,-17.6,20.6,1.3,.9,1.1,.5,'keep'); merlons('x',6.7,-26.6,-17.6,20.6,1.3,.9,1.1,.5,'keep')
for x in(-6.6,6.6): turret(x,-17.4,1.5,9,23.4,5.2,'keep',lights=[(pi/2,20.6),(pi/2,15)])
turret(0,-22,2.6,20,25.5,7,'keep','cone',lights=[(pi/2-.4,22.6),(pi/2+.4,22.6)]); turret(-14,-24,2.4,-8,12.5,5.5,'keep','slate',lights=[(pi/2,9.4),(pi/2+.6,6)])
for x,y in((-3.6,15.2),(3.6,15.2),(0,17.2)): wall_sign('window',('z',-17.3,1),x-.6,x+.6,y,y+1.8,.05,'limestone',(.9,0))
# ---- vitraux : la lune et les cierges les font luire
GL=(.55,0)
wall_sign('rose',('z',-5,1),-.95,.95,6.5,8.05 if 0 else 8.4-.05,.05,None,GL); wall_sign('rose',('z',-5.4,-1),-.8,.8,6.35,7.95,.05,None,GL)
for x in(-5.6,5.6): wall_sign('lance',('z',-5,1),x-.7,x+.7,4.5,7.3,.05,'limestone',GL); wall_sign('lance',('z',-5.4,-1),x-.7,x+.7,4.5,7.3,.05,'limestone',GL)
for z in(-8.6,-1.8): wall_sign('lance',('x',12.4,-1),z-.55,z+.55,1.6,3.9,.05,'limestone',GL); wall_sign('lance',('x',12.75,1),z-.55,z+.55,1.6,3.9,.05,'limestone',GL)
wall_sign('rose',('z',0,1),14.75,16.65,3.35,5.25,.05,None,GL); wall_sign('rose',('z',-.35,-1),14.85,16.55,3.3,5.0,.05,None,GL)
wall_sign('window',('z',5,-1),12.7,13.7,1.2,2.8,.05,'limestone',(.8,0)); wall_sign('window',('z',0,1),-19.2 if 0 else -18.2,-17.0,2.0,2.02 if 0 else 3.4,.05,None,(.8,0)) if 0 else None
# ---- la grande salle
g.glow=(0,0)
for i in range(4): g.quad((-.95,.012,-7.1-i*1.3),(.95,.012,-7.1-i*1.3),(.95,.012,-8.4-i*1.3),(-.95,.012,-8.4-i*1.3),'carpet')
g.quad((-.95,.012,-5.0),(.95,.012,-5.0),(.95,.012,-7.1),(-.95,.012,-7.1),'carpet'); g.quad((-.95,.012,-12.2+.012),(.95,.012,-12.2+.012),(.95,.36,-12.2+.012),(-.95,.36,-12.2+.012),'red'); g.quad((-.95,.362,-12.2),(.95,.362,-12.2),(.95,.362,-13.3),(-.95,.362,-13.3),'carpet')

@piece('trone','Trône trop petit','grande salle',True)
def _(g):
    with g.frame(0,0.35,-13.65):
        y=.35; g.box((-.7,y,-14),(.7,y+.45,-13.3),'gold',S='velvet'); g.box((-.6,y+.45,-13.95),(.6,y+.58,-13.32),'velvet'); g.box((-.7,y+.45,-14),(.7,y+1.95,-13.85),'gold',S='velvet'); [g.box((sx*.7-.09 if sx>0 else -.7,y+.45,-13.9),(.7 if sx>0 else -.61,y+.85,-13.3),'gold') for sx in(-1,1)]; [g.lathe((x,y+1.95,-13.92),[(.09,0),(.06,.1),(.11,.2),(.02,.34)],'gold',6) for x in(-.62,.62)]
        g.lathe((0,y+2.1,-13.92),[(.02,-.2),(.24,0),(.02,.2)],'red',6,'z'); g.lathe((.5,y+.58,-13.5),[(.09,0),(.09,.16)],'white',8)   # le coussin, la couronne d'ampoules, le rouleau de secours
put(g,'trone',0,0.35,-13.65)
@piece('armure-calecon','Armure en caleçon','grande salle',True)
def _(g,sx=1):
    x=0; z=0; g.box((x-.27,0,z-.27),(x+.27,.14,z+.27),'limestone'); [g.lathe((x+a,.14,z),[(.085,0),(.07,.35),(.09,.62)],'steel',6) for a in(-.12,.12)]; [g.box((x+a-.07,.14,z-.02),(x+a+.07,.22,z+.2),'steel') for a in(-.12,.12)]
    g.lathe((x,.7,z),[(.22,0),(.25,.12),(.21,.3)],'pink',8); [g.box((x+a-.03,.8+b,z+.235),(x+a+.03,.86+b,z+.25),'red') for a,b in((-.12,.0),(.04,.08),(.12,-.02))]; g.lathe((x,1.0,z),[(.19,0),(.26,.3),(.2,.46)],'steel',8); [ball((x+a,1.4,z),.1,'steel',6) for a in(-.28,.28)]
    g.bar((x-.29,1.38,z),(x-.33,1.0,z+.12),.05,'steel'); g.bar((x+.29,1.38,z),(x+.34,1.02,z+.14),.05,'steel'); g.lathe((x,1.48,z),[(.13,0),(.15,.12),(.12,.28),(.02,.36)],'steel',8); g.box((x-.1,1.6,z+.13),(x+.1,1.63,z+.16),'black'); g.bar((x,1.82,z),(x-.05,2.05,z-.14),.05,'pink'); g.bar((x+.35*sx,.14,z+.17),(x+.35*sx,2.2,z+.17),.018,'wood'); g.lathe((x+.35*sx,2.2,z+.17),[(.05,0),(.09,.08),(.01,.34)],'steel',4)
[put(g,'armure-calecon',sx*2.675,0,-13.42,sx=sx) for sx in(-1,1)]
def table(x0,z0,x1,z1,h,mat='wood',leg='dark'): g.box((x0,h-.1,z0),(x1,h,z1),mat); [g.box((a,0,b),(a+.1,h-.1,b+.1),leg,'TB') for a in(x0+.06,x1-.16) for b in(z0+.08,z1-.18)]
def lift(y,f): T=g.T; g.T=T@Matrix.Translation((0,y,0)); f(); g.T=T
@piece('cuisse','Cuisse géante','cuisine')
def _(g): g.lathe((0,0,0),[(.07,0),(.17,.1),(.2,.24),(.13,.4),(.05,.5)],'meat',7,'x'); g.bar((.45,0,0),(.75,0,0),.035,'bone'); ball((.76,.03,.02),.06,'bone',5); ball((.76,-.03,-.02),.06,'bone',5)
def drum(x,y,z,s=1,turn=0): put(g,'cuisse',x,y,z,turn,s)
@piece('table-banquet','Table du banquet','grande salle',True)
def _(g):
    with g.frame(-4.1,0,-10.2):
        table(-4.6,-11.6,-3.6,-8.8,.95); g.box((-4.62,.7,-11.62),(-3.58,.955,-8.78),'white','TB'); g.quad((-4.35,.957,-8.75),(-3.85,.957,-8.75),(-3.85,.957,-11.65),(-4.35,.957,-11.65),'red')
        drum(-4.3,1.1,-10.2,1.1,80); [g.lathe((x,.96,z),[(.13,0),(.17,.03)],'gold',8) for x,z in((-4.4,-11.1),(-3.8,-10.6),(-4.4,-9.3),(-3.8,-9.6))]; [g.lathe((x,.96,z),[(.05,0),(.02,.03),(.02,.1),(.06,.14),(.06,.24)],'gold',6) for x,z in((-3.75,-11.2),(-4.45,-10.7),(-3.72,-9.1))]; g.lathe((-4.1,.96,-9.05),[(.16,0),(.16,.12),(.02,.16)],'cheese',7); g.lathe((-4.05,1.05,-11.3),[(.09,-.22),(.1,0),(.07,.22)],'bread',6,'z')
put(g,'table-banquet',-4.1,0,-10.2)
@piece('banc','Banc','commun',False)
def _(g):
    with g.frame(-3.2,0,-10.2):
        g.box((-3.35,.4,-11.4),(-3.05,.47,-9.0),'wood'); [g.box((-3.3,0,z),(-3.1,.4,z+.08),'dark') for z in(-11.2,-9.3)]
put(g,'banc',-3.2,0,-10.2)
for i,(n,sg,z) in enumerate((('por1',-1,-9.5),('por2',-1,-12.9),('por3',-1,-14.4),('por4',1,-9.5),('por5',1,-12.9),('por6',1,-14.4))): wall_sign(n,('x',sg*8.6,-sg),z-.5,z+.5,1.45,2.7,.05,'gold')
wall_sign('tap1',('x',-8.6,1),-11.6,-9.5,4.3,7.1,.04,None); wall_sign('tap3',('x',8.6,-1),-11.6,-9.5,4.3,7.1,.04,None); wall_sign('tap2',('z',-16.6,1),-1.05,1.05,4.3,7.1,.04,None); [wall_sign('ban1',('z',-16.6,1),x-.5,x+.5,4.6,6.4,.04,None) for x in(-3.4,3.4)]
[wall_sign('tap2' if x<0 else 'tap1',('z',-5.4,-1),x-.6,x+.6,1.3,2.9,.04,None) for x in(-3.2,)]
for x,z0,z1 in((-5.6,-14.2,-7.4),(5.7,-14.2,-7.4)): k.railing((x-.05,z0),(x-.05,z1),U,'dark',None,.75,.3)
k.railing((-5.65,-14.25),(3.9,-14.25),U,'dark',None,.75,.3); k.railing((-5.65,-7.35),(5.65,-7.35),U,'dark',None,.75,.3)
wall_sign('chain',('z',-14.18,1),-1.2,1.2,U+.06,U+.66,.04); wall_sign('chain',('z',-7.42,-1),-1.2,1.2,U+.06,U+.66,.04)
for x in(-5.775,5.775):
    for z in(-14,-10.8,-7.6): g.box((x-.175,0,z-.18),(x+.175,.25,z+.18),'limestone'); g.box((x-.12,.25,z-.12),(x+.12,2.9,z+.12),'dark',rot=True); g.box((x-.17,2.9,z-.17),(x+.17,3.24,z+.17),'dark'); [g.bar((x,2.3,z+s_*.1),(x,3.1,z+s_*.75),.06,'dark') for s_ in(-1,1)]
for x in(-7.4,-6.2,6.2,7.4): g.box((x-.08,3.22,-16.6),(x+.08,3.4,-5.4),'beam','T')
for z in(-15.6,-6.3): g.box((-8.6,3.22,z-.08),(8.6,3.4,z+.08),'beam','T')
for x in(-6.2,-2.7,2.7,6.2): g.box((x-.16,7.25,-16.6),(x+.16,7.62,-5.4),'beam'); [g.bar((x,7.3,z),(x,6.3,z+s_*-.0+(.9 if z<-11 else -.9)*0-(0)),.08,'beam') for z in()]; [g.bar((x,6.4,z),(x,7.3,z2),.09,'beam') for z,z2 in((-16.5,-15.5),(-5.5,-6.5))]
g.box((-2.7,7.62,-10.75),(2.7,7.95,-10.45),'beam'); g.lathe((-.14,7.6,-10.6),[(.24,0),(.24,.28)],'iron',10,'x')
for x in(-2.4,0,2.4): g.box((x-.14,2.9,-5),(x+.14,3.4,-3.7),'limestone','T'); g.box((x-.14,2.5,-5),(x+.14,2.9,-4.4),'limestone','T')
# ---- la cuisine
@piece('fourneau','Hotte et feux de fourneau (à poser sur un bloc)','cuisine',True)
def _(g):
    with g.frame(-18.5,0,-5.9):
        g.box((-19.05,1.3,-7.2),(-18.1,1.34,-4.6),'iron'); [lit((.9,0),lambda z=z:g.box((-18.12,.35,z-.35),(-18.08,.85,z+.35),'ember')) for z in(-6.6,-5.2)]; [g.box((-18.1,.3+i*.0,z-.42),(-18.04,.92,z-.36),'iron') for z in(-6.6,-5.2,-5.78,-4.38) for i in(0,)]
        P4=[(-19.05,2.1,-7.4),(-17.8,2.1,-7.4),(-17.8,2.1,-4.4),(-19.05,2.1,-4.4)]; Q4=[(-19.05,3.4,-6.5),(-18.5,3.4,-6.5),(-18.5,3.4,-5.3),(-19.05,3.4,-5.3)]
        for i in range(3): g.quad(P4[(i+1)%4],P4[i],Q4[i],Q4[(i+1)%4],'plaster')
        g.quad(P4[0],P4[1],P4[2],P4[3],'dark'); g.box((-17.85,2.0,-7.45),(-17.75,2.15,-4.35),'dark')
        g.lathe((-18.55,1.62,-6.6),[(.2,0),(.3,.1),(.31,.3),(.34,.34),(.27,.34)],'iron',9,cap='slime'); g.lathe((-18.5,1.62,-5.2),[(.24,0),(.26,.08)],'iron',9,cap='meat')
put(g,'fourneau',-18.5,0,-5.9)
@piece('table-cuisine','Table de cuisine','cuisine',True)
def _(g):
    with g.frame(-15.3,0,-5.85):
        table(-16.4,-6.4,-14.2,-5.3,.95,'wood'); drum(-16.0,1.14,-5.85,1.5,10); [g.lathe((x,.96,z),[(.13,0),(.14,.08),(.05,.14)],m,7) for x,z,m in((-14.6,-6.0,'bread'),(-14.7,-5.6,'cheese'),(-15.1,-6.15,'red'))]; g.box((-15.0,.955,-5.75),(-14.55,.97,-5.7),'steel')
put(g,'table-cuisine',-15.3,0,-5.85)
# (aucun bocal peint ici : dans un defi, on y casse les vrais)
wall_sign('menu',('x',-11.85,-1),-3.1,-2.08,1.2,2.0,.05); wall_sign('menu',('x',-11.5,1),-1.75,-.25,1.0,2.12,.05,'dark'); wall_sign('kitchen',('x',-11.5,1),-5.5,-3.7,3.1,3.7,.07)
@piece('jambon-pendu','Provision pendue','cuisine')
def _(g,mat='meat'): g.bar((0,0,0),(0,-.65,0),.012,'rope'); g.lathe((0,-1.2,0),[(.03,0),(.15,.12),(.13,.34),(.04,.55)],mat,6)
for i in range(5): put(g,'jambon-pendu',-17.2+i*1.05,3.4,-3.1,mat=['meat','sack','meat','bread','meat'][i])
g.box((-17.6,3.24,-3.2),(-12.6,3.4,-3.0),'beam','T')
for z in(-7.4,-5.9,-1.4): g.box((-19.05,3.22,z-.1),(-11.85,3.4,z+.1),'beam','T')
g.box((-18.95,6.6,-7.15),(-17.45,6.78,-5.45),'limestone')
@piece('mitron','Mitres de cheminée','commun')
def _(g): [(g.lathe((0,0,z),[(.26,0),(.2,.45),(.25,.5),(.25,.56)],'rust',8,cap='black')) for z in(-.35,.35)]
put(g,'mitron',-18.2,6.78,-6.3)
# ---- la chapelle : la sainte Cuisse
@piece('autel-cuisse','Autel de la sainte Cuisse','chapelle',True)
def _(g):
    with g.frame(18.4,0,-4.9):
        g.box((18,0,-5.9),(18.8,1.02,-3.9),'limestone'); g.box((17.95,1.02,-5.95),(18.85,1.1,-3.85),'white'); g.box((17.94,.6,-5.4),(17.99,1.05,-4.4),'purple'); g.lathe((18.45,1.1,-4.9),[(.22,0),(.1,.08),(.08,.3),(.2,.38)],'gold',8); lit((.35,0),lambda:drum(18.45,1.72,-4.7,.75,90))
put(g,'autel-cuisse',18.4,0,-4.9)

[g.lathe((18.5,1.1,z),[(.12,0),(.04,.06),(.04,.2),(.07,.24),(.045,.24),(.045,.45)],'gold',6,cap='wax') for z in(-5.6,-4.2)]
@piece('banc-chapelle','Banc de chapelle','chapelle',True)
def _(g,d=2.2): x0,x1,z0,z1=-.2,.2,-d/2,d/2; g.box((x0,.42,z0),(x1,.5,z1),'wood'); g.box((x0,.5,z0),(x0+.08,.95,z1),'wood'); [g.box((x0,0,z),(x1,.95 if 0 else .55,z+.08),'dark') for z in(z0,z1-.08)]
def pew(x0,z0,x1,z1): put(g,'banc-chapelle',(x0+x1)/2,0,(z0+z1)/2,d=z1-z0)
for q in((16.6,-8.8,17,-6.6),(16.6,-3.2,17,-1.2),(14.8,-3.2,15.2,-1.9),(14.8,-8,15.2,-6.6)): pew(*q)
wall_sign('organ',('z',-9.65,1),16.4,18.8,1.0,3.2,.16,'dark'); g.box((16.7,.0,-9.49),(18.5,1.0,-9.2),'dark'); g.box((16.8,.86,-9.2),(18.4,.95,-9.0),'white')
wall_sign('door',('x',19.05,-1),-2.9,-1.7,0.0,2.1,.06,'dark'); wall_sign('wc',('x',19.05,-1),-2.7,-1.9,2.25,2.65,.05)
for i in range(4): t=-8.6+i*2.4; g.box((12.75,4.7,t-.1),(19.05,5.0,t+.1),'beam'); [g.bar((x,3.9,t),(x2,4.8,t),.08,'beam') for x,x2 in((12.8,13.7),(19.0,18.1))]
for i in range(3): g.quad((13.6+i*1.4,.012,-4.35),(15.0+i*1.4,.012,-4.35),(15.0+i*1.4,.012,-5.45),(13.6+i*1.4,.012,-5.45),'carpet',2,True)
# ---- l'ecurie
[g.box((x-.09,0,z-.09),(x+.09,3.2,z+.09),'dark',rot=True) for x,z in((-12.55,5.45),(-12.55,10.55),(-12.55,7.95))]; g.box((-12.7,2.95,5.2),(-12.3,3.2,10.8),'beam')
[g.box((-19.4,3.0,z-.08),(-12.5,3.2,z+.08),'beam') for z in(6.4,7.9,9.4)]; g.bar((-15.4,3.0,7.9),(-15.4,2.85,7.9),.012,'iron'); g.lathe((-15.4,2.3,7.9),[(.1,0),(.1,.05),(.07,.05),(.07,.34),(.11,.36),(.02,.52)],'iron',6)
for i in range(7): x=-19.2+i*1.1; g.quad((x,3.05,11.25),(x+1.1,3.05,11.25),(x+1.1,3.62,10.9),(x,3.62,10.9),'thatch'); g.quad((x+1.1,3.05,4.75),(x,3.05,4.75),(x,3.62,5.1),(x+1.1,3.62,5.1),'thatch')
for i in range(6): z=4.8+i*1.08; g.quad((-11.9,3.0,z+1.08),(-11.9,3.0,z),(-12.25,3.62,z),(-12.25,3.62,z+1.08),'thatch')
[g.box((-19.3,y,7.88),(-16.4,y+.1,7.97),'dark') for y in(1.3,)]; g.box((-13.3,1.1 if 0 else 0,9.6),(-12.75,.42,10.5),'dark','T'); g.quad((-13.3,.36,10.5),(-12.75,.36,10.5),(-12.75,.36,9.6),(-13.3,.36,9.6),'water')
# ---- la bibliotheque et le laboratoire
@piece('bibliotheque','Bibliothèque à deux faces','tour',True)
def _(g):
    with g.frame(14.8,0,7.7):
        for sg,x in((-1,14.6),(1,15.0)): wall_sign('shelf',('x',x,sg),6.9,8.5,0.02,1.2,-.02 if 0 else .0,None); wall_sign('shelf',('x',x,sg),6.9,8.5,1.2,2.38,.0,None)
        g.box((14.6,0,6.86),(15,2.42,6.9),'dark'); g.box((14.6,0,8.5),(15,2.42,8.54),'dark'); g.box((14.58,2.38,6.86),(15.02,2.46,8.54),'dark')
put(g,'bibliotheque',14.8,0,7.7)
wall_sign('shelf',('z',5.35,1),13.9,16.1,0.05,1.3,.12,'dark'); wall_sign('shelf',('z',5.35,1),13.9,16.1,1.38,2.6,.12,'dark'); wall_sign('shelf',('x',19.05,-1),7.2,9.6,.05,1.3,.12,'dark'); wall_sign('shelf',('x',19.05,-1),7.2,9.6,1.38,2.6,.12,'dark')
@piece('table-mage','Table du sorcier','tour',True)
def _(g):
    with g.frame(17.6,0,8):
        table(17,7.6,18.2,8.4,.95,'dark'); g.quad((17.2,.957,8.3),(17.9,.957,8.3),(17.9,.957,7.75),(17.2,.957,7.75),'parchment'); lit((0,.35),lambda:ball((17.35,1.12,7.85),.13,'blue',8)); g.lathe((18.0,.95,8.2),[(.05,0),(.05,.18)],'wax',6)
put(g,'table-mage',17.6,0,8)
wall_sign('map',('x',12.35,1),10.0,11.3,1.3,2.2,.04)
g.quad((15.9,.012,9.7),(18.7,.012,9.7),(18.7,.012,6.2),(15.9,.012,6.2),'velvet')
for z in(6.6,8.2,9.8): g.box((12.35,3.22,z-.09),(19.05,3.4,z+.09),'beam','T')
@piece('chaudron','Chaudron de potion','tour',True)
def _(g):
    with g.frame(15.7,U,7.8):
        g.lathe((15.7,U,7.8),[(.2,0),(.42,.18),(.5,.45),(.44,.76),(.5,.86),(.4,.86)],'iron',10); lit((0,1),lambda:g.lathe((15.7,U+.74,7.8),[(.42,0),(.42,.02)],'brew',10,cap='brew')); [g.bar((15.7+.38*math.cos(a),U,7.8+.38*math.sin(a)),(15.7+.3*math.cos(a),U+.2,7.8+.3*math.sin(a)),.05,'iron') for a in(.5,2.6,4.7)]
        [lit((0,.9),lambda x=x,y=y,z=z,r=r:ball((x,U+y,z),r,'brew',5)) for x,y,z,r in((15.55,.84,7.75,.1),(15.85,.82,7.95,.07),(15.8,.86,7.6,.05))]; g.bar((15.95,U+.7,7.7),(16.15,U+1.5,7.55),.025,'wood')
put(g,'chaudron',15.7,U,7.8)
g.box((12.35,U,5.35),(13.2,U+2,6.4),'dark'); wall_sign('jars',('x',13.2,1),5.4,6.35,U+.1,U+1.9,.01,None); wall_sign('jars',('z',6.4,1),12.4,13.15,U+.1,U+1.9,.01,None)
g.glow=(0,.3); g.quad((16.3,U+.012,9.85),(18.5,U+.012,9.85),(18.5,U+.012,7.65),(16.3,U+.012,7.65),'purple') if 0 else g.sign((16.3,U+.012,9.85),(18.5,U+.012,9.85),(18.5,U+.012,7.65),(16.3,U+.012,7.65),'rune'); g.glow=(0,0)
@piece('crocodile','Crocodile empaillé','tour',False)
def _(g):
    with g.frame(15.7,6.2,6.6):
        g.bar((16.6,7,6.6),(16.6,6.5,6.6),.012,'rope'); g.bar((15.2,7,6.6),(15.2,6.5,6.6),.012,'rope'); g.lathe((14.4,6.35,6.6),[(.03,0),(.1,.3),(.2,.8),(.22,1.5),(.12,1.9),(.1,2.0),(.09,2.5),(.05,2.7)],'green',7,'x'); [ball((16.45,6.5,6.6+s_*.09),.05,'white',5) for s_ in(-1,1)]; [g.bar((x,6.2,6.6+s_*.15),(x-.1,5.98,6.6+s_*.3),.035,'green') for x in(15.3,16.1) for s_ in(-1,1)]   # le crocodile empaille
put(g,'crocodile',15.7,6.2,6.6)
@piece('longue-vue','Longue-vue','tour',True)
def _(g):
    with g.frame(13.0,U,8.4):
        g.bar((13.3,U,8.4),(13.0,U+.9,8.4),.04,'wood'); g.bar((12.75,U,8.1),(13.0,U+.9,8.4),.04,'wood'); g.bar((12.75,U,8.7),(13.0,U+.9,8.4),.04,'wood'); g.T=Matrix.Translation((13.0,U+1.0,8.4))@Matrix.Rotation(-.35,4,'Z'); g.lathe((-.55,0,0),[(.12,0),(.12,.5),(.09,.5),(.09,.9),(.06,.9),(.06,1.15)],'gold',8,'x'); g.home()
put(g,'longue-vue',13.0,U,8.4)
wall_sign('lab',('x',19.4,1),6.2,7.7,U+2.75,U+3.35,.06); [k.railing(a,b,U,'dark',None,.75,.3) for a,b in(((13.4,10.0),(18.65,10.0)),((18.65,10.0),(18.65,11.6)))]
# ---- le chatelet
wall_sign('frost',('z',11,-1),-1.3,1.3,3.55,4.35,.08); wall_sign('gate',('z',16.2,-1),-1.95,1.95,0,2.98,.02,None); wall_sign('herse',('z',15.72,-1),-.75,.75,1.5,1.97,.04)
@piece('treuil','Treuil de la herse','châtelet',True)
def _(g):
    with g.frame(0,U,13.9):
        z=13.9; [g.box((x-.06,U,z-.4),(x+.06,U+.95,z+.4),'dark') for x in(-.8,.8)]; g.lathe((-.74,U+.6,z),[(.26,0),(.3,.08),(.22,.08),(.22,1.4),(.3,1.4),(.26,1.48)],'wood',9,'x'); [g.bar((sx*.9,U+.6-.45*math.cos(a),z-.45*math.sin(a)),(sx*.9,U+.6+.45*math.cos(a),z+.45*math.sin(a)),.03,'wood') for sx in(-1,1) for a in(.3,.3+pi/2)]; [g.lathe((-.6+i*.2,U+.6,z),[(.24,0),(.24,.09)],'iron',8,'x') for i in range(6)]; g.bar((0,U+.7,z+.2),(0,6.8,15.9),.03,'iron')
put(g,'treuil',0,U,13.9)
# ---- la cour
def octo(r,p): return [(r*math.cos(pi/8+i*pi/4),r*math.sin(pi/8+i*pi/4)) for i in range(8)]
@piece('fontaine','Fontaine à la cuisse d’or','cour',True)
def _(g):
    with g.frame(0,0,3.5):
        fx,fz=0,3.5; g.lathe((fx,0,fz),[(1.38,0),(1.38,.16),(1.24,.2),(1.24,.68),(1.36,.72),(1.36,.82),(1.08,.82),(1.08,.55)],'limestone',8,caps=(0,1),cap='water'); g.lathe((fx,.5,fz),[(.42,0),(.34,.3),(.24,.7),(.26,1.2),(.62,1.35),(.66,1.46),(.5,1.46)],'limestone',8,caps=(0,1),cap='water')
        g.T=Matrix.Translation((fx,2.0,fz))@Matrix.Rotation(pi/2-.25,4,'Z'); g.lathe((0,0,0),[(.07,0),(.2,.14),(.26,.36),(.17,.62),(.07,.8)],'gold',8,'x'); g.bar((.75,0,0),(1.12,0,0),.05,'gold'); ball((1.14,.05,.03),.09,'gold',6); ball((1.14,-.05,-.03),.09,'gold',6); g.home()   # la cuisse d'or
put(g,'fontaine',0,0,3.5)
# catapulte, avec sa vache
def wheel(x,y,z,r,w=.12):
    n=10; P=lambda q,t,h:(x+h,y+q*sin(t),z+q*cos(t))
    for i in range(n):
        a,b=2*pi*i/n,2*pi*(i+1)/n; g.quad(P(r,a,w/2),P(r,a,-w/2),P(r,b,-w/2),P(r,b,w/2),'iron',4)
        for h,o in((w/2,1),(-w/2,-1)): q=[P(0,a,h),P(r,a,h),P(r,b,h)]; q=q if o<0 else q[::-1]; g.face(q,[((skin.cell('wood')[0]+32+30*u)/1024,1-(skin.cell('wood')[1]+32+30*v)/1024) for u,v in(((p[2]-z)/r,(p[1]-y)/r) for p in q)])
    g.lathe((x-w*.8,y,z),[(r*.2,0),(r*.2,w*1.6)],'iron',6,'x')
@piece('catapulte','Catapulte','cour',True)
def _(g):
    with g.frame(-7.4,0,4.5):
        x0,x1,z0,z1=-8.6,-6.2,3,6
        for x in(x0+.12,x1-.26): g.box((x,.35,z0+.1),(x+.14,.6,z1-.1),'dark'); [g.box((x-.02,.6,z),(x+.16,1.5,z+.16),'wood',rot=True) for z in(4.0,)]
        [wheel(x,.42,z,.42) for x in(x0+.05,x1-.05) for z in(z0+.5,z1-.5)]
        g.box((x0+.2,1.35,3.95),(x1-.2,1.5,4.2),'dark'); g.box((x0+.2,.4,z0+.2),(x1-.2,.52,z1-.2),'wood'); g.bar((-7.4,.6,3.3),(-7.4,1.45,5.2),.09,'wood'); g.lathe((-7.4,1.35,5.2),[(.3,0),(.55,.12),(.6,.2)],'dark',8)
put(g,'catapulte',-7.4,0,4.5)
@piece('vache-blason','Vache de catapulte','animaux',True)
def _(g):
    for lo,hi in(((-.62,.0,-.32),(.55,.62,.32)),): g.box(lo,hi,'white','')
    for q in(((-.62,0,.325),(.55,0,.325),(.55,.62,.325),(-.62,.62,.325)),((.55,0,-.325),(-.62,0,-.325),(-.62,.62,-.325),(.55,.62,-.325)),((-.62,.625,.32),(.55,.625,.32),(.55,.625,-.32),(-.62,.625,-.32))): g.sign(*q,'cow')
    g.box((.55,.3,-.2),(1.0,.72,.2),'white'); g.box((1.0,.28,-.2),(1.14,.5,.2),'pink'); [ball((.9,.62,s_*.2),.07,'white',5) for s_ in(-1,1)]; [g.box((.94,.6,s_*.235-.02),(.99,.66,s_*.235+.02),'black') for s_ in(-1,1)]; [g.bar((.68,.7,s_*.14),(.7,.9,s_*.24),.035,'bone') for s_ in(-1,1)]; [g.bar((.62,.6,s_*.2),(.6,.55,s_*.38),.05,'pink') for s_ in(-1,1)]
    [g.bar((a,.1,s_*.3),(a+b,-.25,s_*.62),.07,'white') for a,b in((-.45,-.1),(.4,.15)) for s_ in(-1,1)]; g.bar((-.62,.5,0),(-.95,.75,.12),.025,'white'); g.box((-.2,-.06,-.18),(.1,.02,.18),'pink'); g.lathe((.8,.16,0),[(.09,0),(.06,.12)],'gold',6)
def cow(x,y,z,turn): put(g,'vache-blason',x,y,z,turn)
cow(-7.45,1.72,5.2,-90); g.T=Matrix.Translation((-6.0,0,3.1)); g.bar((0,0,0),(0,1.0,0),.04,'wood'); g.home(); wall_sign('cata',('x',-5.98,1),2.4,3.8,.95,1.45,.04)
# l'oie de garde, sur son comptoir
@piece('etal','Étal et sa toile','cour',True)
def _(g):
    with g.frame(3.9,0,8.9):
        table(2.6,8.4,5.2,9.4,1.05,'wood'); g.box((2.62,.5,8.42),(5.18,.95,8.46),'plank')
        [g.lathe((x,1.05,z),[(.1,0),(.12,.05),(.06,.13)],m,6) for x,z,m in((2.9,8.8,'bread'),(3.15,9.1,'bread'),(3.3,8.75,'cheese'))]; [g.box((a,1.05,b),(a+.06,2.5,b+.06),'dark') for a,b in((2.62,8.42),(5.12,8.42),(2.62,9.32),(5.12,9.32))]
        for i in range(4): x=2.5+i*.7; g.quad((x,2.4,8.1),(x+.7,2.4,8.1),(x+.7,2.75,9.55),(x,2.75,9.55),'red' if i%2 else 'white'); g.quad((x+.7,2.4,8.1),(x,2.4,8.1),(x,2.75,9.55),(x+.7,2.75,9.55),'red' if i%2 else 'white')
put(g,'etal',3.9,0,8.9)
wall_sign('goose',('z',8.42,-1),3.3,4.5,.42,.92,.03)
@piece('oie','Oie de garde','animaux')
def _(g): g.lathe((0,.28,0),[(.05,-.3),(.2,-.16),(.24,.02),(.16,.2),(.05,.3)],'white',7,'x'); g.bar((.18,.35,0),(.3,.78,0),.055,'white'); ball((.33,.82,0),.1,'white',6); g.bar((.4,.82,0),(.56,.79,0),.035,'yellow'); [g.box((.37,.84,s_*.085-.012),(.4,.88,s_*.085+.012),'black') for s_ in(-1,1)]; [g.bar((0,.12,s_*.08),(.02,0,s_*.1),.025,'yellow') for s_ in(-1,1)]; g.lathe((.33,.9,0),[(.1,0),(.11,.06),(.02,.14)],'steel',6)
put(g,'oie',4.4,1.05,8.9,160)
# pilori et son squelette (cinq minutes maximum)
@piece('squelette','Squelette','cachots')
def _(g,sit=True,arms=((.3,-.25,.2),(.3,-.25,.2))):
    ball((0,.62,.02),.13,'bone',7); g.box((-.06,.47,.0),(.06,.55,.12),'bone'); [g.box((s_*.05-.025,.61,.115),(s_*.05+.025,.66,.15),'black') for s_ in(-1,1)]; g.bar((0,.0,0),(0,.5,0),.025,'bone')
    [g.lathe((0,.2+i*.09,0),[(.11+.015*i,0),(.11+.015*i,.035)],'bone',6) for i in range(3)]; g.box((-.12,-.03,-.06),(.12,.04,.06),'bone')
    for s_,(a,b,c_) in zip((-1,1),arms): e=(s_*a*.7,.28,.05); g.bar((s_*.13,.42,0),e,.022,'bone'); g.bar(e,(s_*a,.42+b,c_),.02,'bone')
    for s_ in(-1,1): q=(s_*.12,.02,.34) if sit else (s_*.1,-.35,.02); g.bar((s_*.08,0,0),q,.026,'bone'); g.bar(q,(s_*.13,-.34,.36) if sit else (s_*.1,-.72,0),.022,'bone')
def bones(x,y,z,turn=0,sit=True,k_=1,arms=((.3,-.25,.2),(.3,-.25,.2))): put(g,'squelette',x,y,z,turn,k_,sit=sit,arms=arms)
@piece('pilori','Pilori (occupé)','cour',True)
def _(g):
    with g.frame(10.1,0,-2.5):
        g.box((9.7,.6,-2.56),(9.86,2.0,-2.44),'dark',rot=True); g.box((10.34,.6,-2.56),(10.5,2.0,-2.44),'dark',rot=True); g.box((9.6,1.35,-2.56),(10.6,1.85,-2.44),'wood'); [g.lathe((10.1+a,1.6,-2.43),[(r,0),(r,.012)],'black',8,'z') for a,r in((0,.15),(-.32,.07),(.32,.07))]; bones(10.1,1.0,-2.3,0,False,1,((.32,.17,.02),(.32,.17,.02))); wall_sign('stock',('z',-1.8,1),9.5,10.7,.08,.52,.04)
put(g,'pilori',10.1,0,-2.5)
# crochet et panneau des cachots, au-dessus de l'escalier
for x in(6.1,8.08): g.box((x-.06,.85,1.06),(x+.06,2.5,1.18),'dark',rot=True)
g.box((6.0,2.4,1.05),(8.2,2.52,1.19),'dark'); wall_sign('cell',('z',1.12,1),6.45,7.75,1.95,2.28,.03); wall_sign('cell',('z',1.12,-1),6.45,7.75,1.95,2.28,.03); [g.bar((x,2.4,1.12),(x,2.28,1.12),.012,'iron') for x in(6.6,7.6)]
# caisses et tonneaux
@piece('caisse','Caisse, tonneaux ou sac','commun',True)
def _(g,w=1.2,h=1.2,d=1.2,i=0):
    x0,y0,z0,x1,y1,z1=-w/2,0,-d/2,w/2,h,d/2; w=min(x1-x0,z1-z0)
    if i%3==1:   # tonneaux
        r=w/4.1; h=(y1-y0)*.98; pts=[(x0+r*1.02,z0+r*1.02),(x1-r*1.02,z0+r*1.02),(x0+r*1.02,z1-r*1.02),(x1-r*1.02,z1-r*1.02)]
        for x,z in pts: g.lathe((x,y0,z),[(r*.8,0),(r*.98,h*.3),(r,h*.5),(r*.98,h*.7),(r*.8,h)],'barrel',8,cap='wood'); [g.lathe((x,y0+h*q,z),[(r*.99,0),(r*.99,.05)],'iron',8,caps=(0,0)) for q in(.2,.74)]
        return
    e=.05; g.box((x0+e,y0,z0+e),(x1-e,y1-e,z1-e),'plank','B'); t=.13
    for x in(x0,x1-t):
        for z in(z0,z1-t): g.box((x,y0,z),(x+t,y1,z+t),'dark','B')
    for y in(y0,y1-t):
        for z in(z0,z1-t): g.box((x0+t,y,z),(x1-t,y+t,z+t),'dark','EW')
        for x in(x0,x1-t): g.box((x,y,z0+t),(x+t,y+t,z1-t),'dark','NS')
    if i%3==2: g.lathe(((x0+x1)/2+.15,y1,(z0+z1)/2),[(.2,0),(.27,.1),(.24,.3),(.1,.4),(.13,.48)],'sack',7)
def crate(b,i): fit(g,'caisse',b['min'],b['max'],i=i)
CAGE=(-5.9,D,6.5); crates=[b for b in BLOCKS if b['look']=='crate']
for i,b in enumerate(crates):
    if at(b)!=CAGE: crate(b,i)
@piece('cage','Cage et son locataire','cachots',True)
def _(g):
    with g.frame(-5.4,D,7.0):
        x0,y0,z0=CAGE; g.box((x0,y0,z0),(x0+1,y0+.08,z0+1),'dark'); g.box((x0,y0+.95,z0),(x0+1,y0+1.02,z0+1),'iron'); [g.bar((x0+a,y0+.08,z0+b),(x0+a,y0+.95,z0+b),.018,'iron') for a,b in [(q/5,0) for q in range(6)]+[(1,q/5) for q in range(1,6)]+[(0,q/5) for q in range(1,6)]+[(q/5,1) for q in range(1,5)]]; bones(x0+.5,y0+.28,z0+.45,150,True,.95)
put(g,'cage',-5.4,D,7.0)
# ---- les cachots
@piece('foudre','Foudre de vin','cachots',True)
def _(g): x=0; g.lathe((x,.58,-.5),[(.42,0),(.54,.25),(.55,.5),(.54,.72),(.42,.96)],'barrel',10,'z',cap='wood'); [g.lathe((x,.58,-.5+q),[(.548,0),(.548,.06)],'iron',10,'z',caps=(0,0)) for q in(.2,.7)]; g.bar((x,.4,.46),(x,.4,.66),.03,'gold'); g.box((x-.5,0,-.32),(x+.5,.16,.28),'dark')
for i in range(3): put(g,'foudre',-5.3+i*1.17,D,-7.78)
g.box((-.45,D,-5.45),(.45,D+.2,-4.55),'dungeon'); g.box((-.5,-.75,-5.5),(.5,-.4,-4.5),'dungeon')
wall_sign('jars',('x',6,-1),-6.6,-5.0,D+1,D+2.1,.14,'dark')
# la table des chatouilles : une roue a plumeaux
@piece('table-chatouilles','Table des chatouilles','cachots',True)
def _(g):
    with g.frame(-0.9,D,4.3):
        table_y=D; g.box((-2,D+.75,3.8),(.2,D+.92,4.8),'wood'); [g.box((x,D,z),(x+.14,D+.75,z+.14),'dark') for x in(-1.95,.0) for z in(3.85,4.6)]; [g.box((x-.05,D+.92,z),(x+.05,D+1.0,z+.16),'leather') for x in(-1.7,-.1) for z in(3.95,4.5)]; g.box((-1.98,D+.92,3.95),(-1.6,D+.95,4.65),'quilt')
        g.box((-.95,D+.92,3.86),(-.85,D+1.95,3.94),'dark'); g.lathe((-.9,D+1.75,3.96),[(.09,0),(.09,.5)],'iron',7,'z')
        for i in range(8): a=i*pi/4; q=V((math.cos(a),math.sin(a),0)); o=V((-.9,D+1.75,4.35)); g.bar(o,o+q*.38,.02,'wood'); g.bar(o+q*.36,o+q*.68,.06,['pink','yellow','purple','white'][i%4])
put(g,'table-chatouilles',-0.9,D,4.3)
wall_sign('tickle',('z',7.6,-1),-2.6,.0,D+1.35,D+2.1,.04); wall_sign('door',('z',7.6,-1),-4.4,-3.2,D,D+2.0,.04,'dark')
def cell_(ax,c,sg,a,b,eyes):   # une cellule : du noir, des barreaux et des yeux
    y0,y1=D+.7,D+2.2; f=c+sg*.006; q=((f,y0,b),(f,y0,a),(f,y1,a),(f,y1,b)) if ax=='x' else ((a,y0,f),(b,y0,f),(b,y1,f),(a,y1,f)); q=q if sg>0 else (q[1],q[0],q[3],q[2]); g.quad(*q,'black',4); n=int((b-a)/.2)
    pt=lambda u,y,o:(c+sg*o,y,u) if ax=='x' else (u,y,c+sg*o)
    [g.bar(pt(a+(b-a)*(i+.5)/n,y0,.05),pt(a+(b-a)*(i+.5)/n,y1,.05),.02,'iron') for i in range(n)]; [g.box(*(sorted_box(pt(a-.1,y,.0),pt(b+.1,y+.12,.12))),'limestone') for y in(y0-.12,y1)]
    for u,y in eyes: [lit((.9,0),lambda d=d:g.box(*sorted_box(pt(u+d-.035,y,.01),pt(u+d+.035,y+.07,.02)),'yellow')) for d in(-.07,.07)]
def sorted_box(p,q): return tuple(map(min,p,q)),tuple(map(max,p,q))
cell_('z',1.2,-1,-8.6,-7.0,((-7.5,D+1.5),(-8.1,D+1.1))); cell_('z',-1.2,1,-1.0+.6,1.4,((.9,D+1.2),)); cell_('z',1.2,-1,-2.4 if 0 else -.9,.8,((.3,D+1.6),)); cell_('x',-6,1,4.0,5.6,((4.6,D+1.0),(5.1,D+1.6)))
bones(-1.4,D+.36,-7.2+.9 if 0 else -8.0+.0,0,True) if 0 else bones(1.5,D+.36,-8.1,0,True); g.lathe((1.95,D,-7.9),[(.13,0),(.16,.12),(.12,.3)],'barrel',7)
for x,z,r in((-3.2,.3,.6),(4.6,-.4,.5),(-4,-3.6,.7),(-1.4,6.4,.6)): g.lathe((x,D+.004,z),[(r,0),(r*.98,.008)],'slime' if x>-3.5 else 'water',9)
for x in(-9.4,-6.2,-1.8,5.3): [g.box((x-.14,D,s_*1.2-.1),(x+.14,-.4,s_*1.2+.1),'limestone','TB') for s_ in(-1,1)]; g.box((x-.14,-.66,-1.2),(x+.14,-.4,1.2),'limestone','T')
wall_sign('cell',('x',-13,1) if 0 else ('z',-2.15,1),-12.6,-11.3,D+2.0,D+2.35,.03)
# ---- petites herbes, flaques et pavage de la cour
@piece('touffe','Touffe d’herbe','cour')
def _(g): [g.quad((-.05,0,0),(.05,0,0),(.22+.1*i,.3,.05*i),(.1+.1*i,.3,.05*i),'leaf',4) or g.quad((.05,0,0),(-.05,0,0),(-.1-.1*i,.28,-.05*i),(-.22-.1*i,.28,-.05*i),'leaf',4) for i in(0,1)]
def tuft(x,z,s): put(g,'touffe',x,0,z,R()*360,s)
for x,z in((-19,-10),(-19.1,-9.6),(-10.6,-13.8),(-9.3,-9),(9.4,-9.4),(12,-10.4),(19,1),(18.8,4.4),(11.6,4.6),(11.6,12.4),(4.4,14.1),(5.6,10.6),(-4.4,12.2),(-12,4.6),(-19,2.4),(-11.2,.3),(12.1,.4),(-3.6,-3.6),(6.8,-4.7),(-19,14),(18.9,13.6),(9.2,8.2),(-10.4,11.6)): tuft(x,z,.8+.6*R())
@piece('flaque','Flaque gelée','cour')
def _(g,r=.8):
    n=11; q=[(r*(.82+.18*sin(4*pi*i/n+r*9))*cos(2*pi*i/n),.012,r*(.82+.18*sin(4*pi*i/n+r*9))*-sin(2*pi*i/n)) for i in range(n)]; g.fan(q,'puddle')
for x,z,r in((4.4,-1.6,.9),(-10,7.6,.7),(10.6,6.8,.8),(-3.6,9.2,.8),(-15.6,-12.6,.6)): put(g,'flaque',x,0,z,R()*90,r=r)
@piece('tonneau','Tonneau','commun',True)
def _(g): g.lathe((0,0,0),[(.27,0),(.34,.28),(.36,.48),(.34,.68),(.27,.96)],'barrel',9,cap='wood'); [g.lathe((0,h,0),[(r,0),(r,.06)],'iron',9,caps=(0,0)) for h,r in((.16,.335),(.74,.345))]
@piece('sac','Sac','commun')
def _(g): g.lathe((0,0,0),[(.20,0),(.27,.12),(.25,.34),(.10,.46),(.13,.54)],'sack',7)
things.Part2=Part; things.furnish(g); alive=things.moving()
import outside
land=Part(); outside.build(land,Part)
# ---- pieces mobiles : origine a leur pivot
lustre=Part(); L=lustre; n=16; H=.8
def torus(p,r,y,w,h,mat):
    for i in range(n):
        a,b=2*pi*i/n,2*pi*(i+1)/n; q=lambda s,t,v:(s*math.cos(t),v,-s*math.sin(t)); p.quad(q(r+w,a,y),q(r+w,b,y),q(r+w,b,y+h),q(r+w,a,y+h),mat,2); p.quad(q(r,b,y),q(r,a,y),q(r,a,y+h),q(r,b,y+h),mat,2); p.quad(q(r,a,y+h),q(r+w,a,y+h),q(r+w,b,y+h),q(r,b,y+h),mat,2); p.quad(q(r+w,a,y),q(r,a,y),q(r,b,y),q(r+w,b,y),mat,2)
torus(L,1.42,0,.16,.2,'dark'); torus(L,1.40,.05,.21,.07,'iron'); torus(L,.72,.42,.12,.14,'dark')
for i in range(4): a=i*pi/2; q=V((math.cos(a),0,math.sin(a))); L.bar(-q*0+q*1.5+V((0,.12,0)),V((0,H,0))+q*.06,.03,'iron'); L.box((q.x*.1-.05,.06,q.z*.1-.05),(q.x*1.42+.05,.16,q.z*1.42+.05),'dark') if 0 else L.bar(q*.05+V((0,.1,0)),q*1.44+V((0,.1,0)),.05,'dark')
for r,y,m in((1.5,.2,8),(.78,.56,4)):
    for i in range(m): a=2*pi*(i+.5)/m; L.lathe((r*math.cos(a),y,r*math.sin(a)),[(.1,0),(.11,.04),(.045,.04),(.045,.26)],'gold',6,cap='wax')
L.lathe((0,.02,0),[(.02,-.12),(.12,0),(.1,.3),(.05,.6),(.09,H)],'gold',8); L.lathe((0,H,0),[(.12,-.03),(.16,.02),(.12,.07)],'red',8)
chain=Part(); i=0; y=0   # origine en bas : le jeu l'etire jusqu'a la poutre
while y<7.6-4.6-H+.02: a,b=((.07,.02) if i%2 else (.02,.07)); chain.box((-a,y,-b),(a,y+.16,b),'iron'); y+=.13; i+=1
herse=Part()
for i in range(9): x=-1.9+i*.475; herse.box((x-.045,.12,-.045),(x+.045,3.0,.045),'iron'); herse.lathe((x,-.06,0),[(.0,0),(.06,.2)],'iron',4)
for y in(.35,.95,1.55,2.15,2.75): herse.box((-1.95,y,-.06),(1.95,y+.09,.06),'iron')
leaf=Part(); W,Hh=1.06,1.25
for y0,y1 in((0,.16),(Hh-.16,Hh)): leaf.box((0,y0,-.035),(W,y1,.035),'dark')
for i in range(5): leaf.box((.02+i*.205,.1,-.022),(.02+i*.205+.19,Hh-.02,.022),'wood',rot=True)
[leaf.box((0,y,-.05),(W*.7,y+.07,.05),'iron') for y in(.2,.92)]
sails=Part(); outside.sails(sails)
# ---- lumiere : le ciel cache, puis chaque flamme que rien ne masque
import numpy as np
from mathutils.bvhtree import BVHTree
def light(p,flames=True):
    T=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); D_=[]
    for i in range(18): z=math.sqrt((i+.5)/18); t=i*2.39996; q=math.sqrt(1-z*z); D_.append((q*math.cos(t),q*math.sin(t),z))
    F=[(V(f[:3]),f[3],0) for f in FLAMES]+[(V((0,4.9,-10.6)),2.6,0),(V((15.7,5.1,7.8)),1.3,1)]; ao=[1.0]*len(p.v); hot=[(0,0)]*len(p.v); memo={}
    for f in p.f:
        P=[p.v[i] for i in f]; n=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
        if n.length<1e-12: continue
        n.normalize(); c=sum(P,V((0,0,0)))/len(P); x=n.orthogonal().normalized(); y=n.cross(x); kn=tuple(round(v,1) for v in n)
        for i,a in zip(f,P):
            k_=(round(a.x,2),round(a.y,2),round(a.z,2),kn)
            if k_ not in memo:
                d=c-a; o=a+d*min(.12,.05/max(d.length,1e-6))+n*.03; hit=0; w=[0,0]
                for q in D_:
                    h=T.ray_cast(o,x*q[0]+y*q[1]+n*q[2],13)
                    if h[0] is not None: hit+=1-.8*(h[3]/13)**.5
                for s,size,kind in F:
                    e=s-o; m=e.length
                    if m>10 or m<.02: continue
                    e/=m; v=n.dot(e)*.8+.2
                    if v<=0: continue
                    if m>.35 and T.ray_cast(o,e,m-.3)[0] is not None: continue
                    w[kind]+=size*v*1.5/(1+(m/1.9)**2)*(1-(m/10)**2)
                memo[k_]=(1-.8*(hit/18)**.85,(min(1.7,w[0]),min(1.7,w[1])))
            ao[i],hot[i]=memo[k_]
    return ao,hot
bibliotheque.write('castle',HERE)
if 'pieces' in sys.argv: bibliotheque.export('castle',HERE); sys.exit()
audit.settle(g); [audit.settle(p) for p in(lustre,herse,leaf)]; audit.ghosts(g,json.load(open(os.path.join(HERE,'walk.json')))); audit.phantoms(g,BLOCKS)
def quarters(p,ao,hot):
    out=[Part() for _ in range(4)]; A=[[] for _ in out]; W=[[] for _ in out]; at_=0
    for f in p.f:
        P=[p.v[i] for i in f]; n=len(P); m=sum(P,V((0,0,0)))/n; q=(m.x>0)+2*(m.z>-2); o=out[q]; s=len(o.v); o.v+=P; o.f.append(tuple(range(s,s+n))); o.uv+=p.uv[at_:at_+n]; o.c+=p.c[at_:at_+n]; o.g+=p.g[at_:at_+n]; A[q]+=[ao[i] for i in f]; W[q]+=[hot[i] for i in f]; at_+=n
    return [(f'decor{i}',o,a,w) for i,(o,a,w) in enumerate(zip(out,A,W))]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
img=bpy.data.images.load(os.path.join(HERE,'atlas.png')); img.pack(); mt=bpy.data.materials.new('castle'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; nt.links.new(tx.outputs[0],bs.inputs['Base Color'])
O=[]; ones=lambda p,h=(0,0):([1.0]*len(p.v),[h]*len(p.v))
for n_,p,ao,hot in(*quarters(g,*light(g)),('lustre',lustre,*ones(lustre,(.45,0))),('chain',chain,*ones(chain,(.35,0))),('herse',herse,*ones(herse,(.12,0))),('leaf',leaf,*ones(leaf,(.2,0))),('sails',sails,*ones(sails)),('far',land,*ones(land)),*((n_,p,*ones(p,(.18 if n_=='horse' else .06,0))) for n_,p in alive)):
    me=bpy.data.meshes.new(n_); me.from_pydata([(v.x,-v.z,v.y) for v in p.v],[],p.f); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for q in p.uv for c in q]); u2=me.uv_layers.new(name='Feu'); u2.data.foreach_set('uv',[c for (a,b),(e,f) in zip(hot,p.g) for c in(min(1,(a+e*1.2)/2),1-min(1,(b+f*1.2)/2))])
    col=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); col.data.foreach_set('color',[v for a in ao for v in(a,a,a,1.0)]); me.color_attributes.active_color=col
    me.materials.append(mt); me.update(); o=bpy.data.objects.new(n_,me); sc.collection.objects.link(o); O.append(o); print(n_,'triangles',sum(len(f)-2 for f in p.f),'sommets',len(p.v))
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'castle.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE'); part.pack(f); print('GLB',os.path.getsize(f)//1024,'Ko'); os.environ.get('BLEND') and bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,os.environ['BLEND']))
