"""Decor de la ville de western : tout ce qui n'est pas un bloc de src/app/sim/town.ts, en un seul maillage et une seule texture.
Coordonnees du jeu (x est, y haut, z sud, en metres). Un modele remplit le bloc « model » qui porte ses collisions.
node tools/town-blocks.mjs (depuis la racine, si l'arene change) et python3 atlas.py, puis
                        Blender -b --factory-startup -P town.py            (town.glb, pieces.json ; BLEND=essai.blend : ce fichier aussi)
                        Blender -b --factory-startup -P town.py -- vues     (et des vues de controle dans renders/)
                        Blender -b --factory-startup -P town.py -- pieces   (l'index des decors : voir design/decors/bibliotheque.py)"""
import bpy,math,os,sys,random
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from atlas import CELLS,SIGNS,cell
import buildings,json
sys.path+=[os.path.join(HERE,'..','planet'),os.path.join(HERE,'..','decors')]
from part import pack
from kit import *
import things
from mathutils import Matrix,Vector as V
random.seed(7); pi=math.pi; S=1024
g=Part()
# ---- objets reutilises (origine au sol, au centre)
@piece('tonneau','Tonneau','commun',True)
def _(g): g.lathe((0,0,0),[(.27,0),(.34,.28),(.36,.48),(.34,.68),(.27,.96)],'barrel',9,cap='wood'); [g.lathe((0,h,0),[(r,0),(r,.06)],'iron',9,caps=(0,0)) for h,r in((.16,.335),(.74,.345))]
def barrel(x,y,z,k=1,turn=0): put(g,'tonneau',x,y,z,turn,k)
def wheel(x,y,z,r,axis='z',w=.09,mat='dark'):
    n=12; c=V((x,y,z)); ax=(lambda a,b,h:V((a,b,h))) if axis=='z' else (lambda a,b,h:V((h,b,-a)))
    for k in range(n):
        t0,t1=2*pi*k/n,2*pi*(k+1)/n; p=lambda q,t,h:c+ax(q*math.cos(t),q*math.sin(t),h); R,I=r,r*.84
        g.quad(p(R,t0,w/2),p(R,t1,w/2),p(R,t1,-w/2),p(R,t0,-w/2),'iron',4) if 0 else g.quad(p(R,t0,-w/2),p(R,t1,-w/2),p(R,t1,w/2),p(R,t0,w/2),'iron',4)
        g.quad(p(I,t0,w/2),p(R,t0,w/2),p(R,t1,w/2),p(I,t1,w/2),mat,4); g.quad(p(R,t0,-w/2),p(I,t0,-w/2),p(I,t1,-w/2),p(R,t1,-w/2),mat,4); g.quad(p(I,t1,-w/2),p(I,t0,-w/2),p(I,t0,w/2),p(I,t1,w/2),mat,4)
    for k in range(4): t=pi*k/4+.2; g.bar(c+ax(math.cos(t)*r*.86,math.sin(t)*r*.86,0),c-ax(math.cos(t)*r*.86,math.sin(t)*r*.86,0),.025,mat)
    g.lathe(c,[(r*.17,-w*.9),(r*.17,w*.9)],'iron',6,axis)
def cactus(x,z,h=2.1,turn=0,k=1,arms=2): put(g,'cactus',x,0,z,turn,k,h=h,arms=arms)
@piece('cactus','Cactus','désert',True)
def _(g,h=2.1,arms=2):
    g.lathe((0,0,0),[(.20,0),(.25,h*.3),(.24,h*.8),(.17,h*.95),(.05,h)],'cactus',8,caps=(0,1))
    for i,(sg,y0,l,u) in enumerate(((1,h*.38,.42,.72),(-1,h*.52,.40,.55))[:arms]):
        g.lathe((sg*.15,y0,0),[(.13,0),(.13,sg*(l-.05))][::1 if sg>0 else -1],'cactus',6,'x') ; g.lathe((sg*(.15+l),y0-.11,0),[(.10,0),(.145,.1),(.135,u),(.04,u+.13)],'cactus',7)
    g.lathe((0,h-.03,0),[(.09,0),(.02,.12)],'red',5,caps=(0,1))
@piece('sac','Sac','commun')
def _(g): g.lathe((0,0,0),[(.20,0),(.27,.12),(.25,.34),(.10,.46),(.13,.54)],'sack',7)
def sack(x,y,z,turn=0,k=1): put(g,'sac',x,y,z,turn,k)
@piece('lanterne','Lanterne pendue','commun')
def _(g): x=y=z=0; g.bar((x,y,z),(x,y+.18,z),.012,'iron'); g.lathe((x,y-.22,z),[(.07,0),(.075,.02),(.06,.19),(.02,.24)],'fire',6); g.lathe((x,y-.26,z),[(.085,0),(.085,.05)],'iron',6); g.lathe((x,y-.03,z),[(.09,0),(.02,.06)],'iron',6)
def lantern(x,y,z): put(g,'lanterne',x,y,z)
def post(x,z,y0,y1,mat='wood',r=.07): g.box((x-r,y0,z-r),(x+r,y1,z+r),mat,'TB',rot=True,stretch=4); g.box((x-r-.04,y1-.16,z-r-.04),(x+r+.04,y1-.04,z+r+.04),mat)
def braces(x,z,y,mat='wood',l=.45,z_=0): [g.bar((x,y-l,z),(x+s_*l,y-.03,z),.04,mat) for s_ in(-1,1)]
def frame_sign(n,x0,x1,y0,y1,z,face,mat='dark',d=.09):
    """enseigne sur un mur : face -1 vers le nord, +1 vers le sud"""
    g.box((x0-.06,y0-.06,min(z,z+face*d)),(x1+.06,y1+.06,max(z,z+face*d)),mat); f=z+face*(d+.012); q=((x0,y0,f),(x1,y0,f),(x1,y1,f),(x0,y1,f)); g.sign(*(q if face>0 else (q[1],q[0],q[3],q[2])),n)
def frame_sign_x(n,z0,z1,y0,y1,x,face,d=.09): g.box((min(x,x+face*d),y0-.06,z0-.06),(max(x,x+face*d),y1+.06,z1+.06),'dark'); f=x+face*(d+.012); q=((f,y0,z1),(f,y0,z0),(f,y1,z0),(f,y1,z1)); g.sign(*(q if face>0 else (q[1],q[0],q[3],q[2])),n)
# ---- la rue
# diligence : [-1.4,2.4] x [-1.2,.8], haute de 2,4 m
@piece('diligence','Diligence','rue',True)
def _(g):
    with g.frame(0.5,0,-0.2):
        z=-.2; g.box((-.55,.95,z-.72),(1.35,2.1,z+.72),'red',B='dark'); g.box((-.62,.85,z-.78),(1.42,1.0,z+.78),'yellow'); g.box((-.7,2.1,z-.86),(1.5,2.22,z+.86),'dark')
        for s_ in(-1,1):
            f=z+s_*.735; q=lambda x0,x1,y0,y1,m:g.box((x0,y0,min(f,z+s_*.70)),(x1,y1,max(f,z+s_*.70)),m)
            for a,b in((-.45,-.02),(.82,1.25)): q(a,b,1.45,1.95,'glass'); q(a-.04,b+.04,1.38,1.45,'yellow'); q(a-.04,b+.04,1.95,2.0,'yellow')
            q(.12,.68,1.02,2.0,'yellow'); f=z+s_*.75; q(.2,.6,1.45,1.92,'glass'); q(.58,.64,1.2,1.3,'gold')
            wheel(-.85,.52,z+s_*.86,.52); wheel(1.72,.68,z+s_*.86,.68)
            g.bar((-1.38,.5,z+s_*.35),(1.9,.6,z+s_*.35),.06,'dark')
        g.bar((-.85,.52,z-.86),(-.85,.52,z+.86),.05,'iron'); g.bar((1.72,.68,z-.86),(1.72,.68,z+.86),.05,'iron'); g.box((-.5,.5,z-.5),(1.3,.86,z+.5),'black')
        g.box((-1.3,1.05,z-.62),(-.55,1.15,z+.62),'dark'); g.box((-1.0,1.15,z-.55),(-.6,1.45,z+.55),'leather'); g.box((-.72,1.45,z-.55),(-.6,1.95,z+.55),'leather'); g.quad((-1.38,.8,z+.6),(-1.38,.8,z-.6),(-1.25,1.2,z-.6),(-1.25,1.2,z+.6),'dark'); g.quad((-1.38,.8,z-.6),(-1.38,.8,z+.6),(-1.25,1.2,z+.6),(-1.25,1.2,z-.6),'dark')
        g.box((1.42,1.0,z-.6),(2.3,1.08,z+.6),'dark'); g.box((1.5,1.08,z-.5),(2.2,1.62,z+.45),'leather'); [g.box((x,1.07,z-.52),(x+.06,1.64,z+.47),'gold') for x in(1.66,2.0)]
        g.box((-.4,2.22,z-.5),(.3,2.52,z+.3),'leather'); g.box((.4,2.22,z-.6),(1.2,2.44,z+.5),'wood'); g.lathe((-.05,2.6,z-.5),[(.12,0),(.12,.8)],'canvas',7,'z'); [lantern(-.62,1.95,z+s_*.86) for s_ in(-1,1)]
put(g,'diligence',0.5,0,-0.2)
# puits
@piece('puits','Puits','rue',True)
def _(g):
    with g.frame(-9.6,0,0.8):
        g.lathe((-9.6,0,.8),[(.84,0),(.80,.9),(.90,.9),(.90,1.02),(.58,1.02),(.58,.55)],'stone',10,caps=(0,1),cap='water')
        for x in(-10.3,-8.9): g.box((x-.06,.6,.74),(x+.06,2.5,.86),'wood',rot=True,stretch=4)
        g.gable(-10.5,-8.7,.1,1.5,2.35,.6,'shingle','wood','x',.15,.08); g.bar((-10.3,2.05,.8),(-8.9,2.05,.8),.06,'wood',6); g.bar((-9.6,2.05,.8),(-9.6,1.45,.8),.015,'rope'); g.lathe((-9.6,1.18,.8),[(.12,0),(.16,.28)],'barrel',7,cap='water')
put(g,'puits',-9.6,0,0.8)
# abreuvoir et barre d'attache
@piece('abreuvoir','Abreuvoir et barre d’attache','rue',True)
def _(g):
    with g.frame(-14.6,0,-2.4):
        g.box((-15.6,.18,-2.8),(-13.6,.8,-2.72),'wood'); g.box((-15.6,.18,-2.08),(-13.6,.8,-2.0),'wood'); g.box((-15.6,.18,-2.72),(-15.5,.8,-2.08),'wood'); g.box((-13.7,.18,-2.72),(-13.6,.8,-2.08),'wood'); g.quad((-15.5,.7,-2.08),(-13.7,.7,-2.08),(-13.7,.7,-2.72),(-15.5,.7,-2.72),'water'); [g.box((x,0,-2.85),(x+.14,.86,-1.95),'dark') for x in(-15.4,-13.94)]
put(g,'abreuvoir',-14.6,0,-2.4)
# kiosque : estrade en blocs, poteaux et toit
@piece('kiosque','Toit de kiosque','rue',True)
def _(g):
    with g.frame(9.5,0.7,0.6):
        for x in(8.0,11.0):
            for z in(-.4,1.6): g.lathe((x,.7,z),[(.10,0),(.10,.12),(.06,.16),(.06,2.5),(.11,2.6)],'white',6)
        C=(9.5,0,.6)
        for a,b,m in(((2.35,1.75,3.25),(1.2,.9,3.85),'red'),((1.2,.9,3.85),(.12,.12,4.35),'white')):
            P=lambda t,q:(C[0]+q[0]*[1,1,-1,-1][t%4],q[2],C[2]+q[1]*[1,-1,-1,1][t%4])
            for t in range(4): g.quad(P(t,a),P(t+1,a),P(t+1,b),P(t,b),m)
        g.box((7.15,3.15,-1.15),(11.85,3.27,2.35),'white',T='red'); g.lathe((9.5,4.35,.6),[(.12,0),(.04,.1),(.12,.24),(.01,.5)],'gold',6)
put(g,'kiosque',9.5,0.7,0.6)
# charrette de foin [16.6,18.8] x [1.4,2.8]
@piece('charrette-foin','Charrette de foin','rue',True)
def _(g):
    with g.frame(17.7,0,2.1):
        g.box((16.6,.55,1.55),(18.8,.68,2.65),'wood'); g.box((16.6,.68,1.55),(18.8,1.0,1.62),'wood'); g.box((16.6,.68,2.58),(18.8,1.0,2.65),'wood'); g.box((16.6,.68,1.62),(16.67,1.0,2.58),'wood'); g.box((18.73,.68,1.62),(18.8,1.0,2.58),'wood'); g.box((16.72,.68,1.66),(18.7,1.12,2.54),'straw',B='wood'); g.box((17.0,1.12,1.8),(18.4,1.32,2.4),'straw')
        wheel(17.7,.55,1.44,.55); wheel(17.7,.55,2.76,.55); g.bar((17.7,.55,1.4),(17.7,.55,2.8),.05,'iron'); [g.bar((16.65,.6,z),(15.3,.12,z),.045,'wood') for z in(1.7,2.5)]
put(g,'charrette-foin',17.7,0,2.1)
# voie ferree et wagon plat [-23.6,-20.8] x [-2.4,4]
for x in(-22.95,-21.45): g.box((x-.05,.02,-5.1),(x+.05,.14,18),'iron',B='iron',stretch=4)
for i in range(29): z=-4.8+i*.8; g.box((-23.5,-.02,z),(-20.9,.05,z+.24),'dark','B',stretch=4)
@piece('wagon','Wagon plat','gare',True)
def _(g):
    with g.frame(-22.2,0,0.8):
        g.box((-23.6,.72,-2.4),(-20.8,1.0,4),'rust',T='wood'); g.box((-23.1,.45,-2.2),(-21.3,.72,3.8),'black','T')
        for z in(-1.6,-.7,2.3,3.2): wheel(-22.95,.42,z,.34,'x',.1,'iron'); wheel(-21.45,.42,z,.34,'x',.1,'iron')
        [g.box((x-.05,1.0,z),(x+.05,1.7,z+.1),'iron') for x in(-23.5,) for z in(-.6,1,2.6)]; g.bar((-23.5,1.6,-.5),(-23.5,1.6,2.7),.03,'iron')
put(g,'wagon',-22.2,0,0.8)
# ---- epicerie
for i,z in enumerate((-9.1,-10.0,-13.6)): barrel(-16.72,0,z,.75,i*20)
sack(-16.75,0,-10.8,10,.9); sack(-16.75,0,-11.35,60,.8); sack(-16.75,.42,-11.05,30,.7)
# ---- saloon [-13.6,-1.6] x [-14,-6]
[lantern(x,3.05,-4.3) for x in(-11.4,-3.8)]; [barrel(x,.2,-5.65,.85) for x in(-13.15,-9.3,-2.1)]
@piece('comptoir','Comptoir de saloon','saloon',True)
def _(g):
    with g.frame(-9.2,0.2,-10.0):
        g.at(0,0,1.4); g.box((-11.4,.2,-11.68),(-7,1.24,-11.12),'dark',stretch=4); g.box((-11.5,1.24,-11.78),(-6.9,1.36,-11.0),'wood'); g.bar((-11.4,.45,-10.98),(-7,.45,-10.98),.03,'gold',5); [g.box((x,.3,-11.12),(x+.08,1.2,-11.06),'gold') for x in(-11.3,-9.9,-8.5,-7.2)]
        for i,x in enumerate((-11.2,-10.6,-9.2,-7.7)): g.lathe((x,1.36,-11.4),[(.045,0),(.045,.16),(.018,.21),(.018,.29)],['cactus','rust','glass','gold'][i],6)
        g.home()
put(g,'comptoir',-9.2,0.2,-10.0)
@piece('table-tonneau','Table sur un tonneau','saloon',True)
def _(g): barrel(0,0,0); g.lathe((0,.86,0),[(.55,0),(.55,.09)],'wood',10); g.lathe((.2,.95,-.1),[(.05,0),(.05,.18),(.02,.24),(.02,.32)],'rust',6); g.box((-.25,.95,.05),(-.1,.965,.27),'white')
for x,z in((-10.45,-7.65),(-5.35,-9.85),(-3.85,-7.65)): put(g,'table-tonneau',x,.2,z,x*30)
@piece('piano','Piano','saloon',True)
def _(g):
    with g.frame(-2.35,0.2,-12.5):
        g.box((-2.35,.2,-13.4),(-1.95,1.5,-11.6),'dark'); g.box((-2.75,.75,-13.4),(-2.35,.9,-11.6),'dark'); [g.box((-2.72,.2,z),(-2.62,.75,z+.1),'dark') for z in(-13.35,-11.75)]; g.T=Matrix.Translation((-2.55,.905,-12.5))@Matrix.Rotation(-pi/2,4,'Y'); g.sign((-.85,0,.17),(.85,0,.17),(.85,0,-.17),(-.85,0,-.17),'piano'); g.home(); g.box((-2.42,1.1,-12.8),(-2.36,1.4,-12.2),'canvas')
put(g,'piano',-2.35,0.2,-12.5)
# ---- banque [1.8,9.8]
@piece('grille-guichet','Grille de guichet','banque',True)
def _(g):
    with g.frame(4.3,1.3,-9.7):
        g.box((2.1,1.3,-10.06),(6.45,1.42,-9.3),'dark')
        for i in range(15): x=2.3+i*.28; g.bar((x,1.42,-9.7),(x,2.15,-9.7),.014,'gold')
        g.box((2.15,2.13,-9.74),(6.4,2.2,-9.66),'gold')
put(g,'grille-guichet',4.3,1.3,-9.7)
sack(5.9,.2,-13.2,0,1.1); sack(6.4,.2,-12.8,50); sack(8.9,.2,-13.2,30)
@piece('porte-coffre','Porte de chambre forte','banque',True)
def _(g):
    with g.frame(6.7,1.75,-12.3):
        g.lathe((6.8,1.75,-12.3),[(.95,-.02),(.95,-.12),(.8,-.16)][::-1],'iron',14,'x'); g.lathe((6.62,1.75,-12.3),[(.3,-.12),(.3,0)],'gold',8,'x'); [g.bar((6.55,1.75,-12.3),(6.55,1.75+.42*math.sin(t),-12.3+.42*math.cos(t)),.025,'gold') for t in(0,pi/3*2,pi/3*4)]
put(g,'porte-coffre',6.7,1.75,-12.3)
sack(2.47,4.5,-13.35,20,.8); sack(2.95,4.5,-13.4,70,.65); g.home()   # (butin oublie sur le toit)
# ---- eglise [13.2,19.4] x [-14,-5.6], clocher [15,17.6]
@piece('banc-eglise','Banc d’église','église',True)
def _(g): a,b,z=-.825,.825,-.2; g.box((a,.35,z),(b,.45,z+.4),'wood'); g.box((a,.4,z+.32),(b,.9,z+.4),'wood'); [g.box((x,0,z+.02),(x+.07,.92,z+.42),'dark') for x in(a,b-.07)]
for z in(-10,-8): [put(g,'banc-eglise',x,.2,z+.2) for x in(14.375,18.225)]
g.box((16.2,2.0,-13.63),(16.4,3.9,-13.55),'dark'); g.box((15.7,3.1,-13.63),(16.9,3.3,-13.55),'dark'); [g.lathe((x,.2,-13.4),[(.12,0),(.05,.1),(.04,1.1),(.1,1.2)],'gold',6) for x in(14.6,18.0)]; [g.lathe((x,1.4,-13.4),[(.04,0),(.04,.22),(.0,.3,'fire')],'white',5) for x in(14.6,18.0)]
# ---- cimetiere
def tomb(x0,x1,z,kind,rip=None): put(g,'croix-pierre' if kind=='cross' else 'tombe',(x0+x1)/2,0,z+.2,w=(x1-x0)/2,kind=kind,rip=rip)
@piece('croix-pierre','Croix de pierre','cimetière',True)
@piece('tombe','Tombe','cimetière',True)
def _(g,w=.5,kind='stone',rip=None):
    x0,x1,z,m=-w,w,-.2,0; g.box((x0,0,z),(x1,.14,z+.4),'stone')
    if kind=='cross': g.box((m-.1,.14,z+.12),(m+.1,1.15,z+.28),'stone'); g.box((m-.36,.68,z+.12),(m+.36,.88,z+.28),'stone')
    else:
        pr=[(-.4,.14),(.4,.14),(.4,.72),(.28,.92),(0,1.02),(-.28,.92),(-.4,.72)]; X,Y=cell('stone'); uv=lambda P:[((X+32+p[0]*32)/S,1-(Y+50-p[1]*32)/S) for p in P]
        a=[(m+p[0],p[1],z+.3) for p in pr]; b=[(m+p[0],p[1],z+.1) for p in pr]; g.face(a,uv(pr)); g.face(b[::-1],uv(pr[::-1]))
        for i in range(7): g.quad(a[(i+1)%7],a[i],b[i],b[(i+1)%7],'stone',4) if 0 else g.quad(a[i],b[i],b[(i+1)%7],a[(i+1)%7],'stone',4)
        if rip: g.sign((m-.36,.32,z+.312),(m+.36,.32,z+.312),(m+.36,.82,z+.312),(m-.36,.82,z+.312),rip)
tomb(22,23,-13,'stone','rip3'); tomb(22,23,-10,'cross'); tomb(22,23,-7,'stone','rip1'); tomb(20.6,21.4,-8.6,'stone','rip2'); tomb(16,17,-16.4,'cross')
g.gable(21.4,24,-18,-16,2.8,.8,'stone','stone','z',.12,.12); g.box((22.2,0,-16.0),(23.2,2.1,-15.94),'iron'); [g.lathe((x,0,-15.86),[(.16,0),(.12,.1),(.12,2.5),(.17,2.62),(.17,2.8)],'stone',7) for x in(21.7,23.7)]
for i in range(9): x=22.05+i*.24; g.box((x-.05,0,-4.84),(x+.05,.95,-4.78),'white'); 
g.box((22,.3,-4.78),(24,.4,-4.72),'white'); g.box((22,.68,-4.78),(24,.78,-4.72),'white')
# ---- barbier [25,32] x [-13,-6]
@piece('enseigne-barbier','Poteau de barbier','barbier')
def _(g): x=0; g.lathe((x,0,0),[(.1,0),(.13,.08)],'gold',8); g.lathe((x,.08,0),[(.1,0),(.1,1.0)],'stripe',8); g.lathe((x,1.08,0),[(.13,0),(.1,.08),(.06,.2)],'gold',8)
[put(g,'enseigne-barbier',x,1.2,-5.8) for x in(27.55,30.65)]
@piece('fauteuil-barbier','Fauteuil de barbier','barbier',True)
def _(g):
    with g.frame(28.9,0.2,-9.4):
        g.lathe((28.9,.2,-9.5),[(.36,0),(.3,.08),(.09,.12),(.09,.5)],'iron',8); g.box((28.6,.68,-9.8),(29.2,.84,-9.2),'leather'); g.box((28.6,.84,-9.88),(29.2,1.75,-9.74),'leather'); [g.box((x,.84,-9.8),(x+.1,1.08,-9.25),'gold') for x in(28.5,29.2)]; g.box((28.65,.35,-9.05),(29.15,.42,-8.75),'iron')
put(g,'fauteuil-barbier',28.9,0.2,-9.4)
@piece('miroir-barbier','Tablette et miroir du barbier','barbier',False)
def _(g):
    with g.frame(31.66,1.0,-9.5):
        g.box((31.25,1.0,-10.6),(31.66,1.08,-8.4),'wood'); g.box((31.58,1.3,-10.2),(31.66,2.4,-8.8),'gold'); g.box((31.55,1.38,-10.1),(31.6,2.32,-8.9),'glass'); [g.lathe((31.4,1.08,z),[(.05,0),(.05,.14),(.02,.2)],m,6) for z,m in((-10.2,'blue'),(-9.9,'red'),(-8.8,'cactus'))]
put(g,'miroir-barbier',31.66,1.0,-9.5)
# ---- sherif [-7.4,.6] x [6.6,13.6] : la facade regarde le nord
for i,(n,x,y) in enumerate((('want1',-4.62,1.25),('want2',-1.62,1.3),('want3',-1.62,2.35))): g.sign((x+.55,y,6.57),(x,y,6.57),(x,y+.74,6.57),(x+.55,y+.74,6.57),n)
@piece('bureau-sherif','Bureau et sa lampe','shérif',True)
def _(g):
    with g.frame(-1.1,0.2,9.9):
        g.box((-1.66,1.12,8.92),(-.54,1.22,10.88),'dark'); [g.box((-1.6,.2,a),(-.6,1.12,a+.55),'wood') for a in(9.0,10.25)]; g.box((-1.52,.45,9.55),(-1.46,1.12,10.25),'wood'); [g.box((-.6,y,a+.2),(-.57,y+.05,a+.35),'gold') for a in(9.0,10.25) for y in(.45,.8)]; g.box((-1.3,1.22,9.5),(-.95,1.235,9.95),'white'); g.lathe((-.85,1.22,10.4),[(.1,0),(.02,.05),(.02,.3)],'gold',6); g.lathe((-.85,1.5,10.4),[(.13,0),(.05,.16)],'cactus',6)
put(g,'bureau-sherif',-1.1,0.2,9.9)
# soupirail de la cellule, sur le mur du fond
g.box((-6.65,2.25,13.16),(-5.25,3.05,13.25),'stone'); g.box((-6.5,2.4,13.13),(-5.4,2.9,13.17),'water'); [g.bar((-6.4+i*.18,2.38,13.11),(-6.4+i*.18,2.92,13.11),.018,'iron') for i in range(6)]
@piece('chalit','Lit de cellule','shérif',False)
def _(g):
    with g.frame(-6.0,0.2,12.86):
        g.box((-7.03,.55,12.5),(-5.0,.65,13.22),'wood'); g.box((-7.03,.65,12.55),(-6.5,.78,13.2),'canvas'); [g.box((x,.2,12.52),(x+.08,.55,12.6),'wood') for x in(-7.0,-5.1)]
put(g,'chalit',-6.0,0.2,12.86)
for z in(12.0,12.5): g.bar((.2,.9,z),(.2,2.2,z+.12),.02,'iron'); g.box((.14,.75,z-.06),(.22,1.2,z+.06),'wood')
barrel(-7.05,.2,6.2,.85); barrel(.2,.2,6.2,.85)
# ---- grange [-20.6,-10.8] x [7,14.35]
g.bar((-15.7,7.1,6.0),(-15.7,7.1,7.0),.07,'dark'); g.bar((-15.7,7.0,6.2),(-15.7,4.6,6.2),.015,'rope'); g.box((-16.0,4.2,5.9),(-15.4,4.65,6.5),'straw')
for a,s_ in((-17.45,-1),(-13.75,1)):   # portes ouvertes, plaquees au mur
    x0,x1=sorted((a,a+s_*1.75)); g.box((x0,.08,6.84),(x1,3.1,6.96),'red',rot=True); [g.box((x0,y,6.8),(x1,y+.14,6.84),'white') for y in(.1,2.94)]; [g.box((x,.1,6.8),(x+.14,3.08,6.84),'white') for x in(x0,x1-.14)]; g.bar((x0+.1,.2,6.8),(x1-.1,2.96,6.8),.05,'white')
[g.bar((x,.1,13.9),(x+.25,1.9,13.97),.022,'wood') for x in(-15.2,-14.7)]; g.lathe((-10.72,1.9,12.6),[(.3,0),(.3,.06)],'iron',10,'x'); g.lathe((-10.66,1.9,12.6),[(.2,0),(.2,.02)],'red',10,'x')
# ---- forge [4.2,11.4] x [7,12.95]
g.box((5.3,.45,10.86),(6.7,1.05,10.89),'black'); g.box((5.34,.45,10.84),(6.66,.62,10.86),'fire'); [g.lathe((5.45+i*.18,.62,10.82),[(.08,-.04),(.07,.05),(.02,.09)],'fire' if i%3 else 'black',5) for i in range(7)]; [g.bar((5.3+i*.2,.43,10.76),(5.3+i*.2,1.07,10.80),.018,'iron') for i in range(8)]; g.box((5.22,1.05,10.80),(6.78,1.12,10.92),'iron'); g.box((5.22,.38,10.72),(6.78,.45,10.92),'iron'); g.box((4.9,1.3,10.8),(7.1,1.42,12.6),'stone'); g.box((5.3,1.42,11.4),(6.7,1.52,12.3),'fire'); P=[(5,1.9,10.95),(7,1.9,10.95),(7,1.9,12.6),(5,1.9,12.6)]; Q=[(5.6,3.2,11.5),(6.4,3.2,11.5),(6.4,3.2,12.2),(5.6,3.2,12.2)]
for i in range(4): j=(i+1)%4; g.quad(P[j],P[i],Q[i],Q[j],'iron')
[g.box((x,1.42,12.35),(x+.12,1.95,12.55),'iron') for x in(5.02,6.86)]
@piece('enclume','Enclume sur son billot','forge',True)
def _(g):
    with g.frame(7.65,0,8.9):
        g.lathe((7.65,0,8.9),[(.3,0),(.26,.5)],'wood',8); g.box((7.42,.5,8.78),(7.88,.62,9.02),'iron'); g.box((7.52,.62,8.8),(7.78,.74,9.0),'iron'); g.box((7.22,.74,8.76),(7.92,.93,9.04),'iron'); g.box((7.92,.8,8.84),(8.12,.92,8.96),'iron'); g.bar((7.5,.97,8.9),(7.9,.97,8.75),.02,'wood'); g.box((7.42,.93,8.86),(7.56,1.02,9.0),'iron')
put(g,'enclume',7.65,0,8.9)
for i in range(5): g.lathe((10.98,1.6+.02*i,8.4+i*.5),[(.17,-.03),(.17,.0)],'rust',8,'x')
barrel(10.7,0,12.2,.95); wheel(10.98,.62,10.9,.6,'x')
# ---- hotel [14.6,22.8] x [6.6,13.6]
@piece('registre-hotel','Dessus de réception','hôtel',False)
def _(g):
    with g.frame(17.5,1.3,9.7):
        g.box((16.5,1.3,9.32),(18.5,1.4,10.08),'dark'); g.lathe((18.0,1.4,9.6),[(.1,0),(.09,.06),(.02,.1)],'gold',8); g.box((16.9,1.4,9.5),(17.4,1.46,9.85),'canvas')
put(g,'registre-hotel',17.5,1.3,9.7)
g.sign((14.965,1.6,9.9),(14.965,1.6,8.4),(14.965,2.6,8.4),(14.965,2.6,9.9),'keys')
lantern(18.9,3.05,5.9); [barrel(x,.2,6.2,.8) for x in(15.0,)]
# ---- chateau d'eau, sur la plateforme [26.2,32] x [9.4,15] ; reservoir [29.4,32] x [12.4,15]
@piece('chateau-eau','Château d’eau','gare',True)
def _(g):
    with g.frame(30.7,2,13.7):
        c=(30.7,2,13.7); [g.box((c[0]+a*.95-.1,2,c[2]+b*.95-.1),(c[0]+a*.95+.1,3.0,c[2]+b*.95+.1),'dark',rot=True) for a in(-1,1) for b in(-1,1)]; g.lathe((c[0],2.95,c[2]),[(1.35,0),(1.35,.12)],'dark',12)
        g.lathe((c[0],3.07,c[2]),[(1.22,0),(1.28,1.3),(1.22,2.6)],'barrel',12); [g.lathe((c[0],y,c[2]),[(r,0),(r,.09)],'iron',12,caps=(0,0)) for y,r in((3.3,1.265),(4.3,1.305),(5.3,1.27))]; g.lathe((c[0],5.6,c[2]),[(1.5,0),(1.5,.05),(.08,1.1)],'shingle',12); g.lathe((c[0],2,c[2]),[(.12,0),(.12,1)],'iron',6); g.bar((29.45,3.3,13.7),(28.9,2.9,13.7),.06,'iron',5)
put(g,'chateau-eau',30.7,2,13.7)
for x in(26.25,31.95): post(x,9.45,2,2.9,'wood',.05)
[g.box((x,0,9.36),(x+.16,2,9.42),'dark',rot=True) for x in(26.2,27.4,30.3,31.8)]
# ---- tonneaux et cactus qui arretent (blocs « model » de town.ts)
def group(x,z,n=3): [barrel(x+a,0,z+b,.98,a*90) for a,b in((-.36,-.3),(.36,-.3),(0,.34))[:n]]
for x,z in((-6.2,2.9),(13.2,-2.6),(24.6,7.2),(-11.8,16.6)): group(x,z)
for x,z,h,t in((-17.6,5.2,2.3,20),(5.2,4.6,2.0,-15),(22.4,-1.0,2.5,80),(12.6,14.8,2.2,40),(-18.8,16.4,2.1,10),(2.6,-16.6,2.0,-50),(29.8,3.4,2.6,15)): cactus(x,z,h,t)
# ---- petites plantes, cailloux et os, sans collision
def tuft(x,z,k): put(g,'touffe-seche',x,0,z,random.random()*360,k,k_=k)
@piece('touffe-seche','Touffe d’herbe sèche','désert')
def _(g,k_=1): [g.quad((math.cos(t)*.05-math.sin(t)*.05,0,-math.sin(t)*.05-math.cos(t)*.05),(math.cos(t)*.05+math.sin(t)*.05,0,-math.sin(t)*.05+math.cos(t)*.05),(math.cos(t)*.28+math.sin(t)*.01,.3,-math.sin(t)*.28+math.cos(t)*.01),(math.cos(t)*.28-math.sin(t)*.01,.3,-math.sin(t)*.28-math.cos(t)*.01),'straw' if k_<.9 else 'cactus') for t in(0,1.3,2.5,3.8,5)]; [g.quad((math.cos(t)*.05+math.sin(t)*.05,0,-math.sin(t)*.05+math.cos(t)*.05),(math.cos(t)*.05-math.sin(t)*.05,0,-math.sin(t)*.05-math.cos(t)*.05),(math.cos(t)*.28-math.sin(t)*.01,.3,-math.sin(t)*.28-math.cos(t)*.01),(math.cos(t)*.28+math.sin(t)*.01,.3,-math.sin(t)*.28+math.cos(t)*.01),'straw' if k_<.9 else 'cactus') for t in(0,1.3,2.5,3.8,5)]
def rock_(x,y,z,r,h,mat='rock'): put(g,'pierre',x,y,z,random.random()*360,r=r,h=h,mat=mat)
@piece('pierre','Pierre','désert')
def _(g,r=.12,h=.12,mat='rock'): a=[r*(.8+.35*random.random()) for _ in range(3)]; g.lathe((0,0,0),[(a[0],0),(a[1]*.95,h*.55),(a[2]*.5,h)],mat,6,caps=(0,1))
free=[(-19.6,-3.2),(-12.2,3.4),(-3.6,3.6),(3.6,3.0),(6.2,-3.4),(13.8,3.9),(20,3.8),(27.4,-2.4),(31.2,-3.2),(-14.9,-9.5),(.2,-11.5),(11.4,-9.6),(-9,9.6),(2.4,10.4),(13,9.8),(24.6,11.2),(-22.6,12.6),(-6,15.6),(8.4,15.6),(19.6,15.8),(27.2,16.6),(-12.9,-16.6),(9.4,-15.4),(19.8,-16.4),(28,-15.6),(25,-3.4)]
for i,(x,z) in enumerate(free): tuft(x,z,.7+.6*random.random()); tuft(x+.5,z+.3,.6) if i%2 else rock_(x+.5,0,z-.4,.12,.12,'stone')
@piece('crane-boeuf','Crâne de bœuf','désert')
def _(g): g.lathe((0,.12,0),[(.1,0),(.14,.12),(.1,.24)],'bone',6); [g.bar((s_*.1,.3,0),(s_*.42,.42,-.05),.03,'bone') for s_ in(-1,1)]; [g.bar((s_*.42,.42,-.05),(s_*.5,.66,-.05),.02,'bone') for s_ in(-1,1)]
put(g,'crane-boeuf',-4.6,0,-17.3,30)
things.furnish(g); alive=things.moving()
import outskirts
outskirts.fence(g); land=Part(); outskirts.far(land)
buildings.build(g)
import bibliotheque; bibliotheque.write('town',HERE)
if 'pieces' in sys.argv: bibliotheque.export('town',HERE); sys.exit()
import audit
BL=json.load(open(os.path.join(HERE,'blocks.json'))); audit.settle(g,blocks=[b for b in BL if not b.get('hidden') and not b.get('rise') and not b.get('edge')]); audit.ghosts(g,json.load(open(os.path.join(HERE,'walk.json')))); audit.phantoms(g,BL)
# ---- pieces mobiles
door=Part(); W,H=1.16,1.25   # un battant : charniere a l'origine, vers +x
for y0,y1 in((0,.14),(H*.5-.06,H*.5+.06),(H-.12,H)): door.box((0,y0,-.03),(W,y1,.03),'red')
for x in(0,W-.12): door.box((x,0,-.03),(x+.12,H,.03),'red')
for i in range(5):
    for b in(.14,H*.5+.06): y=b+.04+i*.09; door.box((.12,y,-.02),(W-.12,y+.05,.02),'wood','EW',stretch=4)
weed=Part()
for k in range(9):
    a=V((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(); b=a.cross(V((random.random(),1,random.random()))).normalized(); P=[(a*math.cos(2*pi*i/8)+b*math.sin(2*pi*i/8))*.36*(.85+.3*random.random()) for i in range(8)]
    for i in range(8): p,q=P[i],P[(i+1)%8]; o=p.cross(q).normalized()*.022; weed.quad(p-o,q-o,q+o,p+o,'straw',4); weed.quad(p+o,q+o,q-o,p-o,'straw',4)
# ---- maillages, texture, export
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
img=bpy.data.images.load(os.path.join(HERE,'atlas.png')); img.pack(); mt=bpy.data.materials.new('town'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Col'; mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(tx.outputs[0],mx.inputs[6]); nt.links.new(vc.outputs[0],mx.inputs[7]); nt.links.new(mx.outputs[2],bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=1; mt.use_backface_culling=True
lin=lambda h:[((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in(int(h[i:i+2],16)/255 for i in(0,2,4))]
def quarters(p):
    """le decor en quatre quartiers : ceux que la camera ne voit pas ne sont pas dessines"""
    out=[Part() for _ in range(4)]; ao=shade(p); A=[[] for _ in range(4)]; at=0
    for f in p.f:
        P=[p.v[i] for i in f]; n=len(P); m=sum(P,V((0,0,0)))/n; q=(m.x>10.8)+2*(m.z>1); o=out[q]; k=len(o.v)
        o.v+=P; o.f.append(tuple(range(k,k+n))); o.uv+=p.uv[at:at+n]; o.c+=p.c[at:at+n]; A[q]+=[ao[i] for i in f]; at+=n
    return [(f'decor{i}',o,a) for i,(o,a) in enumerate(zip(out,A))]
def shade(p):
    """ombre de contact de chaque sommet : part du ciel cachee a moins de 2,5 m, par le decor et par les blocs dessines (blocks.json)"""
    import numpy as np
    from mathutils.bvhtree import BVHTree
    rv=[tuple(v) for v in p.v]; rf=[list(f) for f in p.f]
    for b in json.load(open(os.path.join(HERE,'blocks.json'))):
        if b.get('hidden') or b.get('rise'): continue
        (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; n=len(rv); rv+=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; rf+=[[n+i for i in q] for q in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    T=BVHTree.FromPolygons(rv,rf); R=random.Random(3); D=[]
    for i in range(20): z=math.sqrt((i+.5)/20); t=i*2.39996; q=math.sqrt(1-z*z); D.append((q*math.cos(t),q*math.sin(t),z))
    out=[1.0]*len(p.v); memo={}
    for f in p.f:
        P=[p.v[i] for i in f]; n=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
        if n.length<1e-12: continue
        n.normalize(); c=sum(P,V((0,0,0)))/len(P); x=n.orthogonal().normalized(); y=n.cross(x); key_n=tuple(round(v,2) for v in n)
        for i,a in zip(f,P):
            k=(round(a.x,2),round(a.y,2),round(a.z,2),key_n)
            if k not in memo:
                d=c-a; o=a+d*min(.12,.05/max(d.length,1e-6))+n*.02; hit=0
                for q in D:
                    h=T.ray_cast(o,x*q[0]+y*q[1]+n*q[2],2.5)
                    if h[0] is not None: hit+=1-.6*h[3]/2.5
                memo[k]=1-.62*(hit/len(D))**.9
            out[i]=memo[k]
    return out
O=[]
for n,p,ao in(*quarters(g),('batwing',door,None),('weed',weed,None),('far',land,None),*alive):
    me=bpy.data.meshes.new(n); me.from_pydata([(v.x,-v.z,v.y) for v in p.v],[],p.f); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for q in p.uv for c in q])
    ao=ao or [1.0]*len(p.v); T_={h:lin(h) for h in set(p.c)}; at=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); at.data.foreach_set('color',[v for h,a in zip(p.c,ao) for v in(*(w*a for w in T_[h]),1.0)]); me.color_attributes.active_color=at
    me.materials.append(mt); me.update(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); O.append(o); print(n,'triangles',sum(len(f)-2 for f in p.f),'sommets',len(p.v))
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'town.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE'); pack(f); print('GLB',os.path.getsize(f)//1024,'Ko'); os.environ.get('BLEND') and bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,os.environ['BLEND']))   # (BLEND=essai.blend : jamais par-dessus un fichier ouvert)
if 'vues' in sys.argv:
    os.makedirs(os.path.join(HERE,'renders'),exist_ok=True); [setattr(o,'hide_render',True) for o in O if o.name in('batwing','weed','hen','horse','donkey','vulture')]; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.75,.6,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    su=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); su.data.energy=3; su.rotation_euler=(.7,-.3,.4); sc.collection.objects.link(su); cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=24; cam.data.clip_end=400; fl0=bpy.data.meshes.new('d'); fl0.from_pydata([(-150,-150,-.02),(160,-150,-.02),(160,150,-.02),(-150,150,-.02)],[],[(0,1,2,3)]); sc.collection.objects.link(bpy.data.objects.new('d',fl0)); sc.render.engine='BLENDER_EEVEE'; sc.view_settings.view_transform='Standard'; sc.render.resolution_x,sc.render.resolution_y=720,440
    fl=bpy.data.materials.new('sol'); fl.use_nodes=True; fl.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.62,.40,.2,1)
    for b in json.load(open(os.path.join(HERE,'blocks.json'))):
        if b.get('hidden'): continue
        (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,-(z0+z1)/2,(y0+y1)/2)); q=bpy.context.object; q.scale=(x1-x0,z1-z0,y1-y0); q.data.materials.append(fl)
    V_=[((-7.6,1.7,3.6),(-7.6,4.2,-6)),((5.8,1.7,4),(5.8,4.0,-6)),((11.5,1.7,3.5),(16.3,6.5,-7)),((26,1.7,2.5),(28.6,2.8,-6)),((-13,2.2,-3),(-18,2.4,-10)),((-3.4,1.7,-3.4),(-3.4,3.2,7)),((-13.5,1.7,-3.5),(-15.7,5,8)),((8,1.7,-3),(7.8,3,8)),((16.5,1.7,-4.0),(19.2,5.2,7)),((3,16,3),(3,2,-3)),((-7.6,1.8,-6.8),(-8,1.7,-13)),((5.8,1.8,-6.8),(5.4,2,-13)),((16.3,1.8,-6.3),(16.3,2.2,-14)),((-3,1.8,7.4),(-4,1.8,13)),((18.8,1.8,7.4),(18.8,2,13)),((-14,1.8,7.6),(-17,2.4,13)),((-3,5.4,-6.8),(-10.5,4.6,-11)),((-4,5.4,-12),(-4,4.6,-7)),((-3.4,1.7,-17),(-9,3,-14)),((-3,1.8,-9),(-9,2,-13)),((15.6,5.4,11.2),(20,4.8,7.5)),((21.8,5.4,8.6),(17,4.6,12)),((13,1.7,17),(19,3.4,13.6)),((21.8,1.8,8.4),(17,2,12.6)),((-7.6,5.4,-5),(6,3,3)),((-7.6,1.7,3.6),(-7.6,3.8,-6)),((19,1.7,-1.5),(18.6,4.2,7)),((20,1.7,0),(40,2.6,0)),((-19,1.7,8),(-22,2.4,30)),((-12,1.7,-16),(-30,3,-16)),((12,1.7,-16.6),(20,3,-40)),((-7.6,5.4,-4.6),(60,3,0)),((10,30,40),(4,0,-10))]
    W_=[int(a) for a in sys.argv[sys.argv.index('vues')+1:]] or range(len(V_))
    for i in W_:
        e,t=V_[i]
        a,b=V((e[0],-e[2],e[1])),V((t[0],-t[2],t[1])); cam.location=a; cam.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=os.path.join(HERE,'renders',f'vue{i}.png'); bpy.ops.render.render(write_still=True)
