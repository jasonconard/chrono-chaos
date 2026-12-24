"""Les outils des modeles de la Villa Sepulcre : ceux de la Planete K (design/planet/kit.py), plus ce que ce manoir demande :
des lampes, des bougies et des feux qui eclairent d'eux-memes, des cadrans, des yeux qui suivent, et des morceaux qui bougent (kind)."""
import math,random
from mathutils import Matrix,Vector as V
import atlas,kit
kit.HIGH=atlas.HIGH
from atlas import SIGNS,EYES,cell
from kit import piece,put,REG,PLACED
pi=math.pi; cos,sin=math.cos,math.sin; Q=random.Random(66); R=Q.random
class Part(kit.Part):
    """fire : ce qui brille meme sans courant. lamps, fires : ce qui eclaire ; clocks, eyes, bubbles : ce que le jeu fait bouger"""
    def __init__(s): super().__init__(); s.fire=0; s.r=[]; s.lamps=[]; s.fires=[]; s.clocks=[]; s.eyes=[]; s.bubbles=[]
    def face(s,P,UV): super().face(P,UV); s.r+=[s.fire]*len(P)
    def spot(s,x,y,z): p=s.T@V((x,y,z)); return (p.x,p.y,p.z)
    def yaw(s): n=s.T.to_3x3()@V((0,0,1)); return math.atan2(n.x,n.z)
WARM,AMBER,PINK,GREEN,COLD,RED=(1,.66,.34),(1,.50,.18),(1,.42,.45),(.45,1,.35),(.72,.92,1),(1,.20,.14)
def lamp(g,x,y,z,size=1,tone=WARM): g.lamps.append((*g.spot(x,y,z),size,tone))
def flame(g,x,y,z,size=.3,light=.5):
    """une flamme (dessinee par le jeu) ; light : ce qu'elle eclaire, 0 si une voisine s'en charge"""
    g.fires.append((*g.spot(x,y,z),size,light))
def bx(g,x0,x1,y0,y1,z0,z1,m,no='',**k): g.box((min(x0,x1),min(y0,y1),min(z0,z1)),(max(x0,x1),max(y0,y1),max(z0,z1)),m,no,**k)
def legs(g,w,d,h,r=.03,m='woodd',e=.05,y=0): [g.lathe((x,y,z),[(r*.7,0),(r*1.2,h*.25),(r*.8,h*.5),(r*1.3,h)],m,6,caps=(0,0)) for x in(-w/2+e,w/2-e) for z in(-d/2+e,d/2-e)]
def candle(g,x,y,z,h=.14,light=.0,r=.018,m='wax'): g.lathe((x,y,z),[(r,0),(r,h)],m,5,caps=(0,1)); flame(g,x,y+h+.005,z,.26,light)
def candlestick(g,x,y,z,n=3,light=.9,m='brass',h=.34):
    g.lathe((x,y,z),[(.09,0),(.09,.02),(.025,.05),(.02,h*.55),(.035,h*.6),(.018,h*.7),(.018,h)],m,7,caps=(0,1))
    if n>1: [g.chain([(x,y+h*.55,z),(x+a*.09,y+h*.6,z),(x+a*.13,y+h*.95,z)],.011,m,4,False) for a in(-1,1)]
    for a in((-1,0,1) if n>1 else (0,)): candle(g,x+a*.13,y+h-(.02 if a else 0),z,.10+.06*R(),light if a==0 else 0)
def clock(g,x,y,z,r,sign='face1',pend=0,out=.006):
    """un cadran plat, tourne vers +z ; les aiguilles et le balancier (long de pend) sont dessines par le jeu"""
    g.sign((x-r,y-r,z+out),(x+r,y-r,z+out),(x+r,y+r,z+out),(x-r,y+r,z+out),sign); g.clocks.append((*g.spot(x,y,z+out),g.yaw(),r,pend,len(g.clocks)))
def picture(g,n,x,y,z,h,m='gold',e=.05,deep=.05,follow=True,glow=None):
    """une image encadree contre un mur (z = 0, vers +z) ; y : son bas. Les pupilles des portraits suivent le joueur"""
    w=h*SIGNS[n][2]/SIGNS[n][3]
    if m: bx(g,x-w/2-e,x+w/2+e,y-e,y+h+e,z,z+deep,m,'N'); bx(g,x-w/2-e*.3,x+w/2+e*.3,y-e*.3,y+h+e*.3,z+deep-.002,z+deep+.012,'woodd','N')
    f=z+deep+.02 if m else z+.012
    with g.on(glow=glow or g.glow): g.sign((x-w/2,y,f),(x+w/2,y,f),(x+w/2,y+h,f),(x-w/2,y+h,f),n)
    if follow and n in EYES:
        k=h/SIGNS[n][3]
        for a,b,r in EYES[n]: g.eyes.append((*g.spot(x-w/2+(a+.5)*k,y+h-(b+.5)*k,f+.004),g.yaw(),r*k))
def note(g,n,x,y,z,h,tilt=0): g.poster(n,'z',z,1,x,y,h,.012,tilt=tilt)
def flat(g,n,x,z,w,d,y=.014,m=None):
    """une image posee par terre (son haut au nord)"""
    g.sign((x-w/2,y,z+d/2),(x+w/2,y,z+d/2),(x+w/2,y,z-d/2),(x-w/2,y,z-d/2),n)
def carpet(g,x0,x1,z0,z1,m,y=.012,fringe=None): bx(g,x0,x1,y-.012,y,z0,z1,m,'B'); fringe and [bx(g,x0+i*.12+.02,x0+i*.12+.08,0,y*.8,z,z+s*.07,fringe,'B') for i in range(int((x1-x0)/.12)) for z,s in((z0,-1),(z1,1))]
def books(g,x0,x1,y,z0,z1,h=.24,full=.94):
    """une rangee de livres, debout sur y, dos vers +z"""
    x=x0
    while x<x1-.03:
        w=.03+.035*R(); 
        if R()<full: q=h*(.72+.28*R()); bx(g,x,min(x1,x+w),y,y+q,z0,z1-.03*R(),Q.choice(('red','blue','green','leather','velp','mustardp','cream','black','teal','wine')),'BN')
        x+=w+.004
def cushion(g,x0,x1,y0,y1,z0,z1,m,e=.05):
    """une boite aux bords rabattus"""
    p=lambda k,y:[(x0+k,y,z1-k),(x1-k,y,z1-k),(x1-k,y,z0+k),(x0+k,y,z0+k)]; a,b,c=p(0,y0),p(0,y1-e),p(e,y1)
    for s,t in((a,b),(b,c)): [g.quad(s[i],s[(i+1)%4],t[(i+1)%4],t[i],m) for i in range(4)]
    g.fan(c,m)
def arch(g,x0,x1,y0,y1,z,m,t=.1,n=6,point=True,back=None):
    """le tour d'une ogive, dans le plan z ; t : largeur du cadre"""
    c=(x0+x1)/2; w=(x1-x0)/2
    def edge(k):
        q=[(-w-k,y0)]; top=y1-w*1.15 if point else y1-w
        for i in range(n+1): u=i/n; q.append((-(w+k)*cos(u*pi/2)**(.75 if point else 1),top+(w*(1.15 if point else 1)+k)*sin(u*pi/2)))
        return [(c+a,b) for a,b in q]+[(c-a,b) for a,b in q[::-1][1:]]
    I,O_=edge(0),edge(t); [g.quad((*O_[i],z),(*I[i],z),(*I[i+1],z),(*O_[i+1],z),m) for i in range(len(I)-1)]; [g.quad((*O_[i+1],z),(*O_[i+1],z-.12),(*O_[i],z-.12),(*O_[i],z),m) for i in range(len(I)-1)]; [g.quad((*I[i],z),(*I[i],z-.12),(*I[i+1],z-.12),(*I[i+1],z),m) for i in range(len(I)-1)]
    if back: g.fan([(*p,z-.10) for p in I[::-1]],back) if 0 else g.fan([(*p,z-.10) for p in I[::-1]],back)
def curtain(g,x,y0,y1,z,w,m,side=1,sway=.10,folds=5,wide=.12):
    """un pan de rideau, plisse, qui flotte du bas ; x : son bord fixe, side : ou il s'etend"""
    top=lambda p,g=g:0; n=folds*2; rows=3
    inv=None
    def pt(i,j): u=i/n; v=j/rows; k=(1-v)*.55+.45 if v<1 else 1; return (x+side*w*u*(.55+.45*abs(v-.35)*1.5),y1-(y1-y0)*v,z+(wide*.35 if i%2 else -wide*.1)*(.5+.5*v))
    T=g.T; yy=(T@V((0,y1,0))).y; ll=max(.1,(T@V((0,y1,0))-T@V((0,y0,0))).length)
    with g.on(kind='cloth',sway=lambda p:max(0,(ll-(p.y-(yy-ll)))/ll)*0+max(0,(1-((T@p).y-(yy-ll))/ll))*sway):
        for i in range(n):
            for j in range(rows): a,b,c,e=pt(i,j+1),pt(i+1,j+1),pt(i+1,j),pt(i,j); q=(a,b,c,e) if side>0 else (b,a,e,c); g.quad(*q,m,3); g.quad(*q[::-1],m,3)
def arrange(g,f,i=0):
    """pose le modele d'un meuble de src/app/sim/manor-fittings.ts, a la mesure de sa boite"""
    lo,hi,t=f['min'],f['max'],f['turn']; w,h,d=(hi[k]-lo[k] for k in range(3)); w,d=(d,w) if t%180 else (w,d); kit.put(g,f['piece'],(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2,t,w=w,h=h,d=d,n=i)
