"""Decor de la ville de western : tout ce qui n'est pas un bloc de src/app/sim/town.ts, en un seul maillage et une seule texture.
Coordonnees du jeu (x est, y haut, z sud, en metres). Un modele remplit le bloc « model » qui porte ses collisions.
python3 atlas.py, puis  Blender -b --factory-startup -P town.py            (town.blend, town.glb)
                        Blender -b --factory-startup -P town.py -- vues     (et des vues de controle dans renders/)"""
import bpy,math,os,sys,random
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from atlas import CELLS,SIGNS,cell
from mathutils import Matrix,Vector as V
random.seed(7); pi=math.pi; S=512
class Part:
    """faces a plat : chaque face a ses sommets. T : transformation en cours"""
    def __init__(s): s.v=[];s.f=[];s.uv=[];s.T=Matrix()
    def face(s,P,UV):
        n=len(s.v); s.v+=[s.T@V(p) for p in P]; s.f.append(tuple(range(n,n+len(P)))); s.uv+=UV
    def quad(s,a,b,c,d,mat,stretch=2.0,rot=False):
        """a b c d dans le sens direct vu de dehors ; a-b : largeur, a-d : hauteur. Coupe en carreaux de 2 m"""
        a,b,c,d=map(V,(a,b,c,d)); w=max((b-a).length,(c-d).length); h=max((d-a).length,(c-b).length); nu,nv=max(1,math.ceil(w/stretch-1e-6)),max(1,math.ceil(h/stretch-1e-6)); X,Y=cell(mat)
        p=lambda i,j:(a.lerp(b,i/nu)).lerp(d.lerp(c,i/nu),j/nv)
        tw,th=min(64,w/nu*32),min(64,h/nv*32)
        if rot: tw,th=th,tw
        for i in range(nu):
            for j in range(nv):
                ox=X+random.random()*(64-tw); oy=Y+random.random()*(64-th); e=.4; q=[(ox+e,oy+th-e),(ox+tw-e,oy+th-e),(ox+tw-e,oy+e),(ox+e,oy+e)]
                if rot: q=[q[1],q[2],q[3],q[0]]
                s.face([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],[(x/S,1-y/S) for x,y in q])
    def sign(s,a,b,c,d,n):
        x,y,w,h=SIGNS[n]; e=.3; s.face([a,b,c,d],[(u/S,1-v/S) for u,v in((x+e,y+h-e),(x+w-e,y+h-e),(x+w-e,y+e),(x+e,y+e))])
    def box(s,lo,hi,mat,no='',rot=False,stretch=2.0,**other):
        """no : faces oubliees parmi NSEWTB (nord = -z)"""
        x0,y0,z0=lo; x1,y1,z1=hi; m=lambda k:other.get(k,mat)
        F=dict(S=((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)),N=((x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)),E=((x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1)),W=((x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)),T=((x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0)),B=((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)))
        for k,q in F.items():
            if k not in no: s.quad(*q,m(k),stretch,rot)
    def lathe(s,c,prof,mat,n=8,axis='y',caps=(1,1),cap=None):
        """prof : (rayon, hauteur le long de l'axe) depuis c"""
        c=V(c); ax={'y':lambda r,h,t:V((r*math.cos(t),h,-r*math.sin(t))),'z':lambda r,h,t:V((r*math.cos(t),r*math.sin(t),h)),'x':lambda r,h,t:V((h,r*math.cos(t),r*math.sin(t)))}[axis]
        P=lambda i,k:c+ax(prof[i][0],prof[i][1],2*pi*k/n)
        for i in range(len(prof)-1):
            if abs(prof[i][0]-prof[i+1][0])+abs(prof[i][1]-prof[i+1][1])<1e-6: continue
            for k in range(n): s.quad(P(i,k),P(i,k+1),P(i+1,k+1),P(i+1,k),prof[i+1][2] if len(prof[i+1])>2 else mat,4)
        for i,on,sg in((0,caps[0],-1),(len(prof)-1,caps[1],1)):
            if on and prof[i][0]>.004:
                X,Y=cell(cap or mat); r=min(30,prof[i][0]*32); q=[P(i,k) for k in range(n)][::sg]; s.face(q,[((X+32+r*math.cos(2*pi*k/n*sg))/S,1-(Y+32+r*math.sin(2*pi*k/n*sg))/S) for k in range(n)])
    def bar(s,a,b,r,mat,n=4):
        """tige de a a b"""
        a,b=V(a),V(b); d=(b-a).normalized(); x=d.cross(V((0,1,0)) if abs(d.y)<.9 else V((1,0,0))).normalized(); y=d.cross(x); P=lambda c,k:c+(x*math.cos(2*pi*(k+.5)/n)+y*math.sin(2*pi*(k+.5)/n))*r*(1.41 if n==4 else 1)
        for k in range(n): s.quad(P(a,k),P(a,k+1),P(b,k+1),P(b,k),mat,4)
        for c,sg in((a,-1),(b,1)): q=[P(c,k) for k in range(n)][::sg]; X,Y=cell(mat); s.face(q,[((X+32+r*32*math.cos(2*pi*k/n))/S,1-(Y+32+r*32*math.sin(2*pi*k/n))/S) for k in range(n)])
    def gable(s,x0,x1,z0,z1,y,h,mat,wall,along='z',over=.35,t=.12):
        """toit a deux pentes, faite le long de « along »"""
        if along=='x': old=s.T; s.T=old@Matrix.Translation((x0,0,z1))@Matrix.Rotation(pi/2,4,'Y'); s.gable(0,z1-z0,0,x1-x0,y,h,mat,wall,'z',over,t); s.T=old; return
        m=(x0+x1)/2; k=h/((x1-x0)/2); ex=x0-over,x1+over; ey=y-over*k; zz=z0-over,z1+over
        s.quad((ex[0],ey+t,zz[0]),(ex[0],ey+t,zz[1]),(m,y+h+t,zz[1]),(m,y+h+t,zz[0]),mat); s.quad((ex[1],ey+t,zz[1]),(ex[1],ey+t,zz[0]),(m,y+h+t,zz[0]),(m,y+h+t,zz[1]),mat)
        s.quad((ex[0],ey,zz[1]),(ex[0],ey,zz[0]),(m,y+h,zz[0]),(m,y+h,zz[1]),'dark'); s.quad((ex[1],ey,zz[0]),(ex[1],ey,zz[1]),(m,y+h,zz[1]),(m,y+h,zz[0]),'dark')
        for z,sg in((zz[1],1),(zz[0],-1)):
            for a,b in((ex[0],m),(m,ex[1])):
                ya,yb=(ey,y+h) if a<m else (y+h,ey); q=[(a,ya,z),(b,yb,z),(b,yb+t,z),(a,ya+t,z)]; s.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),'dark')
        X,Y=cell(wall)
        for z,sg in((z1,1),(z0,-1)):
            n=6
            for i in range(n):   # pignon en bandes, pour garder la taille des texels
                f0,f1=i/n,(i+1)/n; a,b=x0+(m-x0)*f0,x1-(x1-m)*f0; c,d=x1-(x1-m)*f1,x0+(m-x0)*f1; q=[(a,y+h*f0,z),(b,y+h*f0,z),(c,y+h*f1,z),(d,y+h*f1,z)]; s.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),wall)
    def at(s,x,y,z,turn=0,k=1): s.T=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(turn),4,'Y')@Matrix.Scale(k,4); return s
    def home(s): s.T=Matrix()
g=Part()
# ---- objets reutilises (origine au sol, au centre)
def barrel(x,y,z,k=1,turn=0): g.at(x,y,z,turn,k); g.lathe((0,0,0),[(.27,0),(.34,.28),(.36,.48),(.34,.68),(.27,.96)],'barrel',9,cap='wood'); [g.lathe((0,h,0),[(r,0),(r,.06)],'iron',9,caps=(0,0)) for h,r in((.16,.335),(.74,.345))]; g.home()
def wheel(x,y,z,r,axis='z',w=.09,mat='dark'):
    n=12; c=V((x,y,z)); ax=(lambda a,b,h:V((a,b,h))) if axis=='z' else (lambda a,b,h:V((h,b,-a)))
    for k in range(n):
        t0,t1=2*pi*k/n,2*pi*(k+1)/n; p=lambda q,t,h:c+ax(q*math.cos(t),q*math.sin(t),h); R,I=r,r*.84
        g.quad(p(R,t0,w/2),p(R,t1,w/2),p(R,t1,-w/2),p(R,t0,-w/2),'iron',4) if 0 else g.quad(p(R,t0,-w/2),p(R,t1,-w/2),p(R,t1,w/2),p(R,t0,w/2),'iron',4)
        g.quad(p(I,t0,w/2),p(R,t0,w/2),p(R,t1,w/2),p(I,t1,w/2),mat,4); g.quad(p(R,t0,-w/2),p(I,t0,-w/2),p(I,t1,-w/2),p(R,t1,-w/2),mat,4); g.quad(p(I,t1,-w/2),p(I,t0,-w/2),p(I,t0,w/2),p(I,t1,w/2),mat,4)
    for k in range(4): t=pi*k/4+.2; g.bar(c+ax(math.cos(t)*r*.86,math.sin(t)*r*.86,0),c-ax(math.cos(t)*r*.86,math.sin(t)*r*.86,0),.025,mat)
    g.lathe(c,[(r*.17,-w*.9),(r*.17,w*.9)],'iron',6,axis)
def cactus(x,z,h=2.1,turn=0,k=1,arms=2):
    g.at(x,0,z,turn,k); g.lathe((0,0,0),[(.20,0),(.25,h*.3),(.24,h*.8),(.17,h*.95),(.05,h)],'cactus',8,caps=(0,1))
    for i,(sg,y0,l,u) in enumerate(((1,h*.38,.42,.72),(-1,h*.52,.40,.55))[:arms]):
        g.lathe((sg*.15,y0,0),[(.13,0),(.13,sg*(l-.05))][::1 if sg>0 else -1],'cactus',6,'x') ; g.lathe((sg*(.15+l),y0-.11,0),[(.10,0),(.145,.1),(.135,u),(.04,u+.13)],'cactus',7)
    g.lathe((0,h-.03,0),[(.09,0),(.02,.12)],'red',5,caps=(0,1)); g.home()
def sack(x,y,z,turn=0,k=1): g.at(x,y,z,turn,k); g.lathe((0,0,0),[(.20,0),(.27,.12),(.25,.34),(.10,.46),(.13,.54)],'sack',7); g.home()
def lantern(x,y,z): g.bar((x,y,z),(x,y+.18,z),.012,'iron'); g.lathe((x,y-.22,z),[(.07,0),(.075,.02),(.06,.19),(.02,.24)],'fire',6); g.lathe((x,y-.26,z),[(.085,0),(.085,.05)],'iron',6); g.lathe((x,y-.03,z),[(.09,0),(.02,.06)],'iron',6)
def post(x,z,y0,y1,mat='wood',r=.07): g.box((x-r,y0,z-r),(x+r,y1,z+r),mat,'TB',rot=True,stretch=4); g.box((x-r-.04,y1-.16,z-r-.04),(x+r+.04,y1-.04,z+r+.04),mat)
def braces(x,z,y,mat='wood',l=.45,z_=0): [g.bar((x,y-l,z),(x+s_*l,y-.03,z),.04,mat) for s_ in(-1,1)]
def frame_sign(n,x0,x1,y0,y1,z,face,mat='dark',d=.09):
    """enseigne sur un mur : face -1 vers le nord, +1 vers le sud"""
    g.box((x0-.06,y0-.06,min(z,z+face*d)),(x1+.06,y1+.06,max(z,z+face*d)),mat); f=z+face*(d+.012); q=((x0,y0,f),(x1,y0,f),(x1,y1,f),(x0,y1,f)); g.sign(*(q if face>0 else (q[1],q[0],q[3],q[2])),n)
def frame_sign_x(n,z0,z1,y0,y1,x,face,d=.09): g.box((min(x,x+face*d),y0-.06,z0-.06),(max(x,x+face*d),y1+.06,z1+.06),'dark'); f=x+face*(d+.012); q=((f,y0,z1),(f,y0,z0),(f,y1,z0),(f,y1,z1)); g.sign(*(q if face>0 else (q[1],q[0],q[3],q[2])),n)
# ---- la rue
# diligence : [-1.4,2.4] x [-1.2,.8], haute de 2,4 m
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
# puits
g.lathe((-9.6,0,.8),[(.84,0),(.80,.9),(.90,.9),(.90,1.02),(.58,1.02),(.58,.55)],'stone',10,caps=(0,1),cap='water')
for x in(-10.3,-8.9): g.box((x-.06,.6,.74),(x+.06,2.5,.86),'wood',rot=True,stretch=4)
g.gable(-10.5,-8.7,.1,1.5,2.35,.6,'shingle','wood','x',.15,.08); g.bar((-10.3,2.05,.8),(-8.9,2.05,.8),.06,'wood',6); g.bar((-9.6,2.05,.8),(-9.6,1.45,.8),.015,'rope'); g.lathe((-9.6,1.18,.8),[(.12,0),(.16,.28)],'barrel',7,cap='water')
# abreuvoir et barre d'attache
g.box((-15.6,.18,-2.8),(-13.6,.8,-2.72),'wood'); g.box((-15.6,.18,-2.08),(-13.6,.8,-2.0),'wood'); g.box((-15.6,.18,-2.72),(-15.5,.8,-2.08),'wood'); g.box((-13.7,.18,-2.72),(-13.6,.8,-2.08),'wood'); g.quad((-15.5,.7,-2.08),(-13.7,.7,-2.08),(-13.7,.7,-2.72),(-15.5,.7,-2.72),'water'); [g.box((x,0,-2.85),(x+.14,.86,-1.95),'dark') for x in(-15.4,-13.94)]
# kiosque : estrade en blocs, poteaux et toit
for x in(8.0,11.0):
    for z in(-.4,1.6): g.lathe((x,.7,z),[(.10,0),(.10,.12),(.06,.16),(.06,2.5),(.11,2.6)],'white',6)
C=(9.5,0,.6)
for a,b,m in(((2.35,1.75,3.25),(1.2,.9,3.85),'red'),((1.2,.9,3.85),(.12,.12,4.35),'white')):
    P=lambda t,q:(C[0]+q[0]*[1,1,-1,-1][t%4],q[2],C[2]+q[1]*[1,-1,-1,1][t%4])
    for t in range(4): g.quad(P(t,a),P(t+1,a),P(t+1,b),P(t,b),m)
g.box((7.15,3.15,-1.15),(11.85,3.27,2.35),'white',T='red'); g.lathe((9.5,4.35,.6),[(.12,0),(.04,.1),(.12,.24),(.01,.5)],'gold',6)
# charrette de foin [16.6,18.8] x [1.4,2.8]
g.box((16.6,.55,1.55),(18.8,.68,2.65),'wood'); g.box((16.6,.68,1.55),(18.8,1.0,1.62),'wood'); g.box((16.6,.68,2.58),(18.8,1.0,2.65),'wood'); g.box((16.6,.68,1.62),(16.67,1.0,2.58),'wood'); g.box((18.73,.68,1.62),(18.8,1.0,2.58),'wood'); g.box((16.72,.68,1.66),(18.7,1.12,2.54),'straw',B='wood'); g.box((17.0,1.12,1.8),(18.4,1.32,2.4),'straw')
wheel(17.7,.55,1.44,.55); wheel(17.7,.55,2.76,.55); g.bar((17.7,.55,1.4),(17.7,.55,2.8),.05,'iron'); [g.bar((16.65,.6,z),(15.3,.12,z),.045,'wood') for z in(1.7,2.5)]
# voie ferree et wagon plat [-23.6,-20.8] x [-2.4,4]
for x in(-22.95,-21.45): g.box((x-.05,.02,-5.1),(x+.05,.14,18),'iron',B='iron',stretch=4)
for i in range(29): z=-4.8+i*.8; g.box((-23.5,-.02,z),(-20.9,.05,z+.24),'dark','B',stretch=4)
g.box((-23.6,.72,-2.4),(-20.8,1.0,4),'rust',T='wood'); g.box((-23.1,.45,-2.2),(-21.3,.72,3.8),'black','T')
for z in(-1.6,-.7,2.3,3.2): wheel(-22.95,.42,z,.34,'x',.1,'iron'); wheel(-21.45,.42,z,.34,'x',.1,'iron')
[g.box((x-.05,1.0,z),(x+.05,1.7,z+.1),'iron') for x in(-23.5,) for z in(-.6,1,2.6)]; g.bar((-23.5,1.6,-.5),(-23.5,1.6,2.7),.03,'iron'); g.box((-23.4,0,17.2),(-21.0,1.0,17.6),'dark'); g.box((-22.95,.55,17.0),(-21.45,.85,17.2),'red')
# ---- epicerie
frame_sign_x('store',-13.0,-8.4,1.25,2.2,-17,1); g.box((-22,3.35,-7.46),(-20.2,3.45,-6.94),'white'); g.box((-18.8,3.35,-7.46),(-17,3.45,-6.94),'white')
for i,z in enumerate((-9.1,-10.0,-13.6)): barrel(-16.72,0,z,.75,i*20)
sack(-16.75,0,-10.8,10,.9); sack(-16.75,0,-11.35,60,.8); sack(-16.75,.42,-11.05,30,.7)
# ---- saloon [-13.6,-1.6] x [-14,-6]
frame_sign('saloon',-11.6,-3.6,4.35,5.55,-6,1); g.box((-13.8,5.75,-6.45),(-1.4,5.95,-5.85),'gold'); g.box((-13.7,5.6,-6.4),(-1.5,5.75,-5.92),'white')
for x in(-13.4,-9.5,-5.7,-1.8): post(x,-4.2,.2,3.1,'white'); braces(x,-4.2,3.1,'white')
g.box((-13.6,2.92,-4.24),(-1.6,3.1,-4.12),'white'); [lantern(x,2.72,-4.2) for x in(-11.4,-3.8)]; [barrel(x,.2,-5.65,.85) for x in(-13.15,-9.3,-2.1)]
g.box((-11.8,.2,-11.68),(-7,1.24,-11.12),'dark',stretch=4); g.box((-11.9,1.24,-11.78),(-6.9,1.36,-11.0),'wood'); g.bar((-11.8,.45,-10.98),(-7,.45,-10.98),.03,'gold',5); [g.box((x,.3,-11.12),(x+.08,1.2,-11.06),'gold') for x in(-11.7,-10.2,-8.7,-7.2)]
for i,x in enumerate((-11.2,-10.6,-9.2,-7.7)): g.lathe((x,1.36,-11.4),[(.045,0),(.045,.16),(.018,.21),(.018,.29)],['cactus','rust','glass','gold'][i],6)
g.box((-12.9,.9,-13.65),(-5.9,1.0,-13.35),'wood'); g.box((-12.9,1.75,-13.65),(-5.9,1.83,-13.4),'wood')
for i,x in enumerate((-12.9,-9.4)):
    for y in(1.0,1.83): g.sign((x+.05,y,-13.62),(x+3.45,y,-13.62),(x+3.45,y+.72,-13.62),(x+.05,y+.72,-13.62),'bottles')
for x,z in((-10.45,-8.35),(-5.85,-9.85),(-3.85,-7.65)): barrel(x,.2,z,1.0,x*30); g.lathe((x,1.06,z),[(.55,0),(.55,.09)],'wood',10); g.lathe((x+.2,1.15,z-.1),[(.05,0),(.05,.18),(.02,.24),(.02,.32)],'rust',6); g.box((x-.25,1.15,z+.05),(x-.1,1.165,z+.27),'white')
g.box((-2.35,.2,-13.4),(-1.95,1.5,-11.6),'dark'); g.box((-2.75,.75,-13.4),(-2.35,.9,-11.6),'dark'); [g.box((-2.72,.2,z),(-2.62,.75,z+.1),'dark') for z in(-13.35,-11.75)]; g.T=Matrix.Translation((-2.55,.905,-12.5))@Matrix.Rotation(-pi/2,4,'Y'); g.sign((-.85,0,.17),(.85,0,.17),(.85,0,-.17),(-.85,0,-.17),'piano'); g.home(); g.box((-2.42,1.1,-12.8),(-2.36,1.4,-12.2),'canvas')
# ---- banque [1.8,9.8]
frame_sign('bank',3.7,7.9,4.45,5.3,-6,1); g.box((1.6,5.4,-6.5),(10,5.6,-5.86),'white')
for x in(2.15,4.45,7.35,9.45): g.lathe((x,.2,-5.86),[(.2,0),(.2,.18),(.14,.24),(.13,3.6),(.2,3.72),(.2,3.9)],'white',8)
g.box((2.0,4.1,-6),(9.6,4.3,-5.66),'white'); g.box((2.1,1.3,-10.06),(6.45,1.42,-9.3),'dark')
for i in range(15): x=2.3+i*.28; g.bar((x,1.42,-9.7),(x,2.15,-9.7),.014,'gold')
g.box((2.15,2.13,-9.74),(6.4,2.2,-9.66),'gold'); sack(5.9,.2,-13.2,0,1.1); sack(6.4,.2,-12.8,50); sack(8.9,.2,-13.2,30); g.lathe((6.8,1.75,-12.3),[(.95,-.02),(.95,-.12),(.8,-.16)][::-1],'iron',14,'x'); g.lathe((6.62,1.75,-12.3),[(.3,-.12),(.3,0)],'gold',8,'x'); [g.bar((6.55,1.75,-12.3),(6.55,1.75+.42*math.sin(t),-12.3+.42*math.cos(t)),.025,'gold') for t in(0,pi/3*2,pi/3*4)]
g.at(8.4,3.1,-6.0); g.home()
# ---- eglise [13.2,19.4] x [-14,-5.6], clocher [15,17.6]
g.gable(13.2,19.4,-14,-5.6,5,2.5,'shingle','white'); g.box((14.85,8.2,-7.95),(17.75,8.4,-5.45),'dark')
for t in range(4):
    c=V((16.3,0,-6.7)); a=[V((1.55,8.4,1.35)),V((1.55,8.4,-1.35)),V((-1.55,8.4,-1.35)),V((-1.55,8.4,1.35))]; p,q=c+a[t],c+a[(t+1)%4]; top=c+V((0,12.2,0))
    for i in range(3): f0,f1=i/3,(i+1)/3; g.quad(p.lerp(top,f0),q.lerp(top,f0),q.lerp(top,min(f1,.995)),p.lerp(top,min(f1,.995)),'shingle')
g.box((16.24,12.1,-6.76),(16.36,13.2,-6.64),'gold'); g.box((15.95,12.7,-6.76),(16.65,12.82,-6.64),'gold')
for f,s_ in((-5.6,1),(-7.8,-1)): g.box((15.7,6.3,min(f,f+s_*.04)),(16.9,7.8,max(f,f+s_*.04)),'black'); [g.box((15.65,y,min(f,f+s_*.09)),(16.95,y+.07,max(f,f+s_*.09)),'white') for y in(6.25,6.65,7.05,7.45,7.8)]
g.sign((15.85,5.15,-5.56),(16.75,5.15,-5.56),(16.75,6.05,-5.56),(15.85,6.05,-5.56),'clock')
for z in(-10,-8):
    for a,b in((13.55,15.2),(17.4,19.05)): g.box((a,.55,z),(b,.65,z+.4),'wood'); g.box((a,.6,z+.32),(b,1.1,z+.4),'wood'); [g.box((x,.2,z+.02),(x+.07,1.12,z+.42),'dark') for x in(a,b-.07)]
g.box((16.2,2.0,-13.63),(16.4,3.9,-13.55),'dark'); g.box((15.7,3.1,-13.63),(16.9,3.3,-13.55),'dark'); [g.lathe((x,.2,-13.4),[(.12,0),(.05,.1),(.04,1.1),(.1,1.2)],'gold',6) for x in(14.6,18.0)]; [g.lathe((x,1.4,-13.4),[(.04,0),(.04,.22),(.0,.3,'fire')],'white',5) for x in(14.6,18.0)]
# ---- cimetiere
def tomb(x0,x1,z,kind,rip=None):
    m=(x0+x1)/2; w=(x1-x0)/2; g.box((x0,0,z),(x1,.14,z+.4),'stone')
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
frame_sign('barber',25.6,31.4,3.72,4.65,-6,1); g.box((24.85,4.8,-6.45),(32,4.95,-5.86),'white')
for x in(27.55,30.65): g.lathe((x,1.2,-5.8),[(.1,0),(.13,.08)],'gold',8); g.lathe((x,1.28,-5.8),[(.1,0),(.1,1.0)],'stripe',8); g.lathe((x,2.28,-5.8),[(.13,0),(.1,.08),(.06,.2)],'gold',8)
g.lathe((28.9,.2,-9.5),[(.36,0),(.3,.08),(.09,.12),(.09,.5)],'iron',8); g.box((28.6,.68,-9.8),(29.2,.84,-9.2),'leather'); g.box((28.6,.84,-9.88),(29.2,1.75,-9.74),'leather'); [g.box((x,.84,-9.8),(x+.1,1.08,-9.25),'gold') for x in(28.5,29.2)]; g.box((28.65,.35,-9.05),(29.15,.42,-8.75),'iron')
g.box((31.6,1.0,-10.6),(32,1.08,-8.4),'wood'); g.box((31.93,1.3,-10.2),(31.98,2.4,-8.8),'gold'); g.box((31.9,1.38,-10.1),(31.95,2.32,-8.9),'glass'); [g.lathe((31.75,1.08,z),[(.05,0),(.05,.14),(.02,.2)],m,6) for z,m in((-10.2,'blue'),(-9.9,'red'),(-8.8,'cactus'))]
# ---- sherif [-7.4,.6] x [6.6,13.6] : la facade regarde le nord
frame_sign('sheriff',-5.7,-1.1,3.88,4.85,6.6,-1); g.box((-7.6,5.0,6.46),(.8,5.15,7.05),'white')
for i,(n,x,y) in enumerate((('want1',-4.62,1.25),('want2',-1.62,1.3),('want3',-1.62,2.35))): g.sign((x+.55,y,6.585),(x,y,6.585),(x,y+.74,6.585),(x+.55,y+.74,6.585),n)
g.box((-1.66,1.12,8.92),(-.54,1.22,10.88),'dark'); g.box((-1.3,1.22,9.5),(-.95,1.235,9.95),'white'); g.lathe((-.85,1.22,10.4),[(.1,0),(.02,.05),(.02,.3)],'gold',6); g.lathe((-.85,1.5,10.4),[(.13,0),(.05,.16)],'cactus',6)
for i in range(8): y=2.0; x=-6.9+i*.38; g.bar((x,2.4,13.2),(x,3.2,13.2),.02,'iron')
g.box((-7.03,.55,12.5),(-5.0,.65,13.22),'wood'); g.box((-7.03,.65,12.55),(-6.5,.78,13.2),'canvas'); [g.box((x,.2,12.52),(x+.08,.55,12.6),'wood') for x in(-7.0,-5.1)]
for z in(12.0,12.5): g.bar((.2,.9,z),(.2,2.2,z+.12),.02,'iron'); g.box((.14,.75,z-.06),(.22,1.2,z+.06),'wood')
barrel(-7.05,.2,6.2,.85); barrel(.2,.2,6.2,.85)
# ---- grange [-20.6,-10.8] x [7,14.35]
g.gable(-20.6,-10.8,7,14.35,4.8,3.0,'shingle','red','z',.45)
for z,s_ in((7,-1),(14.35,1)):
    f=lambda a,b,y0,y1,m,d=.06:g.box((a,y0,min(z,z+s_*d)),(b,y1,max(z,z+s_*d)),m)
    f(-16.7,-14.7,5.1,6.7,'dark'); f(-16.8,-14.6,5.0,5.12,'white',.1); f(-16.8,-14.6,6.65,6.78,'white',.1); f(-16.8,-16.66,5.0,6.78,'white',.1); f(-14.74,-14.6,5.0,6.78,'white',.1)
    for a,b in((-16.7,-14.7),(-14.7,-16.7)): g.bar((a,5.1,z+s_*.09),(b,6.7,z+s_*.09),.05,'white')
g.bar((-15.7,7.1,6.0),(-15.7,7.1,7.0),.07,'dark'); g.bar((-15.7,7.0,6.2),(-15.7,4.6,6.2),.015,'rope'); g.box((-16.0,4.2,5.9),(-15.4,4.65,6.5),'straw')
for a,s_ in((-17.45,-1),(-13.75,1)):   # portes ouvertes, plaquees au mur
    x0,x1=sorted((a,a+s_*1.75)); g.box((x0,.08,6.84),(x1,3.1,6.96),'red',rot=True); [g.box((x0,y,6.8),(x1,y+.14,6.84),'white') for y in(.1,2.94)]; [g.box((x,.1,6.8),(x+.14,3.08,6.84),'white') for x in(x0,x1-.14)]; g.bar((x0+.1,.2,6.8),(x1-.1,2.96,6.8),.05,'white')
[g.bar((x,.1,13.9),(x+.25,1.9,13.97),.022,'wood') for x in(-15.2,-14.7)]; g.lathe((-10.72,1.9,12.6),[(.3,0),(.3,.06)],'iron',10,'x'); g.lathe((-10.66,1.9,12.6),[(.2,0),(.2,.02)],'red',10,'x')
# ---- forge [4.2,11.4] x [7,12.95]
frame_sign('forge',6.2,9.4,3.32,4.2,7,-1); [post(x,7.12,0,3.2,'dark',.09) for x in(4.4,7.8,11.2)]; [braces(x,7.12,3.2,'dark') for x in(7.8,)]
g.box((5.3,.45,10.86),(6.7,1.05,10.92),'fire'); g.box((4.9,1.3,10.8),(7.1,1.42,12.6),'stone'); g.box((5.3,1.42,11.4),(6.7,1.52,12.3),'fire'); P=[(5,1.9,10.95),(7,1.9,10.95),(7,1.9,12.6),(5,1.9,12.6)]; Q=[(5.6,3.2,11.5),(6.4,3.2,11.5),(6.4,3.2,12.2),(5.6,3.2,12.2)]
for i in range(4): j=(i+1)%4; g.quad(P[j],P[i],Q[i],Q[j],'iron')
g.box((5.6,3.6,11.5),(6.4,5.6,12.3),'stone'); g.box((5.5,5.6,11.4),(6.5,5.75,12.4),'iron'); [g.box((x,1.42,12.35),(x+.12,1.95,12.55),'iron') for x in(5.02,6.86)]
g.lathe((7.65,0,8.9),[(.3,0),(.26,.5)],'wood',8); g.box((7.42,.5,8.78),(7.88,.62,9.02),'iron'); g.box((7.52,.62,8.8),(7.78,.74,9.0),'iron'); g.box((7.22,.74,8.76),(7.92,.93,9.04),'iron'); g.box((7.92,.8,8.84),(8.12,.92,8.96),'iron'); g.bar((7.5,.97,8.9),(7.9,.97,8.75),.02,'wood'); g.box((7.42,.93,8.86),(7.56,1.02,9.0),'iron')
for i in range(5): g.lathe((10.98,1.6+.02*i,8.4+i*.5),[(.17,-.03),(.17,.0)],'rust',8,'x')
barrel(10.7,0,12.2,.95); wheel(10.98,.62,10.9,.6,'x')
# ---- hotel [14.6,22.8] x [6.6,13.6]
frame_sign('hotel',15.4,22.0,5.05,6.15,6.6,-1); g.box((14.4,6.4,6.46),(23,6.58,7.05),'white'); [post(x,4.98,.2,3.1,'white') for x in(14.8,17.5,20.3,22.6)]; [braces(x,4.98,3.1,'white') for x in(17.5,20.3)]; g.box((14.6,2.94,4.92),(22.8,3.1,5.04),'white')
for x in(15.8,18.2,20.6): g.box((x,3.55,6.54),(x+1.0,4.6,6.6),'glass'); g.box((x-.08,3.45,6.5),(x+1.08,3.55,6.6),'white'); g.box((x-.08,4.6,6.5),(x+1.08,4.7,6.6),'white'); [g.box((a,3.5,6.52),(a+.32,4.64,6.58),'purple') for a in(x-.4,x+1.08)]
g.box((16.5,1.3,9.32),(18.5,1.4,10.08),'dark'); g.lathe((18.0,1.4,9.6),[(.1,0),(.09,.06),(.02,.1)],'gold',8); g.box((16.9,1.4,9.5),(17.4,1.46,9.85),'canvas'); g.sign((14.965,1.7,12.6),(14.965,1.7,11.1),(14.965,2.7,11.1),(14.965,2.7,12.6),'keys')
g.box((20.0,.3,12.0),(22.35,.6,13.2),'wood'); g.box((20.05,.6,12.05),(22.3,.8,13.15),'purple'); g.box((21.7,.8,12.2),(22.25,.95,13.05),'white'); g.box((22.33,.2,12.0),(22.42,1.5,13.2),'dark'); lantern(18.9,2.6,5.6); [barrel(x,.2,6.2,.8) for x in(15.0,)]
# ---- chateau d'eau, sur la plateforme [26.2,32] x [9.4,15] ; reservoir [29.4,32] x [12.4,15]
c=(30.7,2,13.7); [g.box((c[0]+a*.95-.1,2,c[2]+b*.95-.1),(c[0]+a*.95+.1,3.0,c[2]+b*.95+.1),'dark',rot=True) for a in(-1,1) for b in(-1,1)]; g.lathe((c[0],2.95,c[2]),[(1.35,0),(1.35,.12)],'dark',12)
g.lathe((c[0],3.07,c[2]),[(1.22,0),(1.28,1.3),(1.22,2.6)],'barrel',12); [g.lathe((c[0],y,c[2]),[(r,0),(r,.09)],'iron',12,caps=(0,0)) for y,r in((3.3,1.265),(4.3,1.305),(5.3,1.27))]; g.lathe((c[0],5.6,c[2]),[(1.5,0),(1.5,.05),(.08,1.1)],'shingle',12); g.lathe((c[0],2,c[2]),[(.12,0),(.12,1)],'iron',6); g.bar((29.45,3.3,13.7),(28.9,2.9,13.7),.06,'iron',5)
for x in(26.25,31.95): post(x,9.45,2,2.9,'wood',.05)
[g.box((x,0,9.36),(x+.16,2,9.42),'dark',rot=True) for x in(26.2,27.4,30.3,31.8)]
# ---- tonneaux et cactus qui arretent (blocs « model » de town.ts)
def group(x,z,n=3): [barrel(x+a,0,z+b,.98,a*90) for a,b in((-.36,-.3),(.36,-.3),(0,.34))[:n]]
for x,z in((-6.2,2.9),(13.2,-2.6),(24.6,7.2),(-11.8,16.6)): group(x,z)
for x,z,h,t in((-17.6,5.2,2.3,20),(5.2,4.6,2.0,-15),(22.4,-1.0,2.5,80),(12.6,14.8,2.2,40),(-18.8,16.4,2.1,10),(2.6,-16.6,2.0,-50),(29.8,.6,2.6,15)): cactus(x,z,h,t)
# ---- petites plantes, cailloux et os, sans collision
def tuft(x,z,k): g.at(x,0,z,random.random()*360,k); [g.quad((math.cos(t)*.05-math.sin(t)*.05,0,-math.sin(t)*.05-math.cos(t)*.05),(math.cos(t)*.05+math.sin(t)*.05,0,-math.sin(t)*.05+math.cos(t)*.05),(math.cos(t)*.28+math.sin(t)*.01,.3,-math.sin(t)*.28+math.cos(t)*.01),(math.cos(t)*.28-math.sin(t)*.01,.3,-math.sin(t)*.28-math.cos(t)*.01),'straw' if k<.9 else 'cactus') for t in(0,1.3,2.5,3.8,5)]; [g.quad((math.cos(t)*.05+math.sin(t)*.05,0,-math.sin(t)*.05+math.cos(t)*.05),(math.cos(t)*.05-math.sin(t)*.05,0,-math.sin(t)*.05-math.cos(t)*.05),(math.cos(t)*.28-math.sin(t)*.01,.3,-math.sin(t)*.28-math.cos(t)*.01),(math.cos(t)*.28+math.sin(t)*.01,.3,-math.sin(t)*.28+math.cos(t)*.01),'straw' if k<.9 else 'cactus') for t in(0,1.3,2.5,3.8,5)]; g.home()
def rock_(x,y,z,r,h,mat='rock'): g.at(x,y,z,random.random()*360); a=[r*(.8+.35*random.random()) for _ in range(3)]; g.lathe((0,0,0),[(a[0],0),(a[1]*.95,h*.55),(a[2]*.5,h)],mat,6,caps=(0,1)); g.home()
free=[(-19.6,-3.2),(-12.2,3.4),(-3.6,3.6),(3.6,3.0),(6.2,-3.4),(13.8,3.9),(20,3.8),(27.4,-2.4),(31.2,-3.2),(-14.9,-9.5),(.2,-11.5),(11.4,-9.6),(-9,9.6),(2.4,10.4),(13,9.8),(24.6,11.2),(-22.6,12.6),(-6,15.6),(8.4,15.6),(19.6,15.8),(27.2,16.6),(-12.6,-15.4),(9.4,-15.4),(19.8,-16.4),(28,-15.6),(25,-3.4)]
for i,(x,z) in enumerate(free): tuft(x,z,.7+.6*random.random()); tuft(x+.5,z+.3,.6) if i%2 else rock_(x+.5,0,z-.4,.12,.12,'stone')
g.at(-4.6,0,-17.3,30); g.lathe((0,.12,0),[(.1,0),(.14,.12),(.1,.24)],'bone',6); [g.bar((s_*.1,.3,0),(s_*.42,.42,-.05),.03,'bone') for s_ in(-1,1)]; [g.bar((s_*.42,.42,-.05),(s_*.5,.66,-.05),.02,'bone') for s_ in(-1,1)]; g.home()
# ---- la falaise : rochers le long des murs et au sommet, jamais a plus de 30 cm dans l'arene
def rim(x0,z0,x1,z1,nx,nz):
    L=math.hypot(x1-x0,z1-z0); n=int(L/2.6)
    for i in range(n+1): f=i/n; x,z=x0+(x1-x0)*f,z0+(z1-z0)*f; r=1.3+random.random()*.9; rock_(x-nx*(r*.75),5.2+random.random()*.6,z-nz*(r*.75),r,1.4+random.random()*2.0)
rim(-24,-18,32,-18,0,1); rim(-24,18,32,18,0,-1); rim(-24,-18,-24,18,1,0); rim(32,-18,32,18,-1,0)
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
img=bpy.data.images.load(os.path.join(HERE,'atlas.png')); img.pack(); mt=bpy.data.materials.new('town'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; nt.links.new(tx.outputs[0],bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=1; mt.use_backface_culling=True
O=[]
for n,p in(('decor',g),('batwing',door),('weed',weed)):
    me=bpy.data.meshes.new(n); me.from_pydata([(v.x,-v.z,v.y) for v in p.v],[],p.f); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for q in p.uv for c in q]); me.materials.append(mt); me.validate(); me.update(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); O.append(o); print(n,'triangles',sum(len(f)-2 for f in p.f),'sommets',len(p.v))
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'town.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False); print('GLB',os.path.getsize(f)//1024,'Ko'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'town.blend'))
if 'vues' in sys.argv:
    os.makedirs(os.path.join(HERE,'renders'),exist_ok=True); O[1].hide_render=O[2].hide_render=True; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.75,.6,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    su=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); su.data.energy=3; su.rotation_euler=(.7,-.3,.4); sc.collection.objects.link(su); cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=24; sc.render.engine='BLENDER_EEVEE'; sc.view_settings.view_transform='Standard'; sc.render.resolution_x,sc.render.resolution_y=720,440
    for i,(e,t) in enumerate((((-4,2.2,5),(1,1.2,-.5)),((-13.5,2.4,4),(-8,1.6,-4)),((6,3,6),(10,2,0)),((20,3.4,-2),(16,3,-8)),((-9.2,1.9,-6.8),(-9.6,1.2,-13)),((27,3.4,6),(30.7,3.6,13.7)),((-19,3,8),(-22.4,.6,0)),((8.4,1.8,4),(7.4,1.2,10)))):
        a,b=V((e[0],-e[2],e[1])),V((t[0],-t[2],t[1])); cam.location=a; cam.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=os.path.join(HERE,'renders',f'vue{i}.png'); bpy.ops.render.render(write_still=True)
