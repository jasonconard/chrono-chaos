"""Le vaisseau ecrase, a l'ouest : une bete autant qu'une machine. Peau turquoise ternie, cotes d'os, membranes, cables ; et ses meubles, une fonction par piece.
Memes mesures que src/app/sim/planet.ts : rien ne depasse de plus de 15 cm la ou l'on passe."""
import math,random
from mathutils import Vector as V
from kit import *
Q=random.Random(17); R=Q.random
S=3.8; LIT=(.32,.95,.75); PINK=(.95,.45,.95)
# ---- murs : on place sur un pan (ax : normale, c : position, sg : sens) ce qui ne mord pas sur ses ouvertures
class Wall:
    def __init__(s,g,ax,c,sg,a,b,top,holes=(),lean=.10): s.__dict__.update(g=g,ax=ax,c=c,sg=sg,a=a,b=b,top=top,holes=holes,lean=lean)
    def P(s,u,y,o=0): return V((s.c+s.sg*o,y,u)) if s.ax=='x' else V((u,y,s.c+s.sg*o))
    def free(s,u0,u1,y0,y1,m=.0): return s.a+m<=u0 and u1<=s.b-m and y0>=0 and y1<=s.top and not any(u0<h[1]+m and u1>h[0]-m and y0<h[2]+m for h in s.holes)
    def turn(s,P): return P if (s.sg>0)==(s.ax=='z') else P[::-1]   # (sens direct vu de dehors, u croissant)
    def rib(s,u,r=.12,mat='rib',y0=-.1,y1=None,o=.03,bend=0):
        y1=y1 or s.top; f=lambda y:u+s.lean*(y-s.top/2); m=6; pts=[(f(y0+(y1-y0)*i/m),y0+(y1-y0)*i/m) for i in range(m+1)]
        if not s.free(min(p[0] for p in pts)-r,max(p[0] for p in pts)+r,0,y1): return False
        s.g.chain([s.P(q,y,o+bend*max(0,(y-y1+.7)/.7)**2) for q,y in pts],[r*1.25]+[r]*(m-1)+[r*.9],mat,6); return True
    def plate(s,u,y,w,h,mat,out=.10):
        if not s.free(u-w/2,u+w/2,y-h/2,y+h/2,.02): return
        n=7; a0=R(); P=[s.P(u+w/2*cos(a0+2*pi*i/n),y+h/2*sin(a0+2*pi*i/n),.015) for i in range(n)]; s.g.scale_(s.turn(P),s.P(u+.1*w*(R()-.5),y+.12*h,out),mat)
    def plates(s,rows=((.75,1.1),(1.75,1.1),(2.85,1.1)),w=1.35,gap=.10,mats=('hull','hull','scale','teal','hull2','pearl')):
        for j,(y,h) in enumerate(rows):
            u=s.a+w*(.5+.5*(j%2))
            while u<s.b-w/2: R()>gap and s.plate(u+s.lean*(y-1.9),y,w*(1.04+.1*R()),h*(1.02+.1*R()),Q.choice(mats),.05+.075*R()); u+=w
    def eye(s,u,y,r=.30,glow=(.25,.62,.52)):
        """un hublot : bourrelet d'os, oeil qui luit encore"""
        if not s.free(u-r*1.3,u+r*1.3,y-r*1.3,y+r*1.3): return
        n=10; ring=lambda k,o:[s.P(u+r*k*cos(2*pi*i/n),y+r*.82*k*sin(2*pi*i/n),o) for i in range(n)]; A,B,C=ring(1.28,.0),ring(1.12,.12),ring(.88,.05)
        for a,b in((A,B),(B,C)):
            for i in range(n): q=[a[i],a[(i+1)%n],b[(i+1)%n],b[i]]; s.g.quad(*s.turn(q),'rib')
        with s.g.on(glow=glow): x,y_,w_,h_=SIGNS['porthole']; P=C; uv=[((x+32+26*cos(2*pi*i/n))/1024,1-(y_+32-26*sin(2*pi*i/n))/HIGH) for i in range(n)]; t=s.turn(list(range(n))); s.g.face([P[i] for i in t],[uv[i] for i in t])
    def torn(s,h,mat='scorch',size=.15,deep=.4):
        """le bord dechire d'une ouverture (u0,u1,haut) : des dents, un ourlet d'os"""
        u0,u1,H=h; o=.05
        for u,d in((u0,1),(u1,-1)):
            y=.1
            while y<H-.2: k=.22+.2*R(); s.g.spike(s.P(u-d*.06,y,o),s.P(u+d*size*(.4+.6*R()),y+k*(.2+.6*R()),o+.08),.085,Q.choice(('rib',mat,'hull2')),4); y+=k
        u=u0+.1
        while u<u1: s.g.spike(s.P(u,H+.05,o),s.P(u+.2*(R()-.5),H-.10-.22*R(),o+.06),.07,Q.choice(('rib',mat,'hull')),4); u+=.24+.2*R()
        pts=[(u0,-.05),(u0-.06,H*.5),(u0+.05,H+.03),((u0+u1)/2,H+.09),(u1-.05,H+.03),(u1+.06,H*.5),(u1,-.05)]; s.g.chain([s.P(a,b,.05) for a,b in pts],[.12,.10,.09,.09,.09,.10,.12],'rib',6)
def slope(g,lo,hi,rise,top,side,bar=None,step=.62,edge='rib'):
    """une rampe : dessus lisse comme sa collision, traverses de 4 cm pour la lire de loin, flancs fermes"""
    k=0 if rise[0]=='x' else 2; up=rise[1]=='+'; L=hi[k]-lo[k]; w0,w1=(lo[2],hi[2]) if k==0 else (lo[0],hi[0]); H=hi[1]-lo[1]
    P=lambda t,y,w:V(((lo[0]+t if up else hi[0]-t),y,w)) if k==0 else V((w,y,(lo[2]+t if up else hi[2]-t)))
    q=[P(0,lo[1],w0),P(0,lo[1],w1),P(L,hi[1],w1),P(L,hi[1],w0)]; n=(q[1]-q[0]).cross(q[2]-q[0]); fl=n.y<0; g.base=True; g.quad(*(q[::-1] if fl else q),top); g.base=False
    for w,sg in((w0,1),(w1,-1)):
        m=max(2,round(L/1.6))
        for i in range(m):
            a,b=L*i/m,L*(i+1)/m; t=[P(a,lo[1],w),P(a,lo[1]+H*a/L,w),P(b,lo[1]+H*b/L,w),P(b,lo[1],w)]; t=t if (sg>0)!=fl else t[::-1]; g.quad(*t,side) if i else g.fan([t[j] for j in((0,2,3) if (sg>0)!=fl else (0,1,3))],side)
    if bar:
        m=max(2,round(L/step)); [g.bar(P(L*(i+.5)/m,lo[1]+H*(i+.5)/m,w0+.05),P(L*(i+.5)/m,lo[1]+H*(i+.5)/m,w1-.05),.032,bar) for i in range(m)]
    if edge: [g.chain([P(-.05,lo[1]-.05,w),P(L*.5,lo[1]+H*.5+.03,w),P(L,hi[1]+.02,w)],[.09,.075,.09],edge,5) for w in(w0+.04,w1-.04)]
# ---- les pieces
@piece('console-alien','Console de pilotage du vaisseau','vaisseau',True)
def console(g,w=4.8,h=1.1,d=1.0,screens=True):
    """le dos au nord"""
    P=[(-.02,0),(.30,.10),(.38,.62),(1.0,.70),(.92,.88),(.42,1.0),(0,1.0)]; n=5
    for i in range(n):
        a,b=-w/2+w*i/n,-w/2+w*(i+1)/n
        for (z0,y0),(z1,y1) in zip(P[1:],P[2:]): g.quad((a,y0*h,-d/2+z0*d),(b,y0*h,-d/2+z0*d),(b,y1*h,-d/2+z1*d),(a,y1*h,-d/2+z1*d),'hull' if i%2 else 'hull2')
    for sg in(-1,1): q=[V((sg*w/2,y*h,-d/2+z*d)) for z,y in P]; g.fan(q if sg<0 else q[::-1],'scale'); g.chain([(sg*w/2*.99,-.05,d*.05),(sg*w/2*.985,h*.55,d*.42),(sg*w/2*.98,h*.8,d*.44),(sg*w/2*.98,h*1.03,-d*.2)],[.10,.08,.08,.10],'rib',6)
    with g.on(glow=(.35,.8,.65),kind='thin'):
        for i,nme in enumerate(('glyph1','radar','glyph1')): x=(i-1)*w*.29; y0,z0,y1,z1=.71*h+.014,d*.47,.985*h+.014,-d*.06; W_=.95 if nme=='glyph1' else .34; g.sign((x-W_/2,y0+.02,z0-.03),(x+W_/2,y0+.02,z0-.03),(x+W_/2,y1,z1),(x-W_/2,y1,z1),nme)
    with g.on(glow=.9,kind='blink'):
        for i in range(9): g.sway=(i*.37)%1; x=(i-4)*w*.105; g.ball((x,.80*h+.03,d*.36),.035,('plasma','lip','eye')[i%3],5,4)
    for i in range(4): x=(i-1.5)*w*.24; g.chain([(x,.30*h,-d*.10),(x+.1,.16*h,d*.16),(x-.1,.02,d*.30),(x+.2,.0,d*.46)],[.045]*4,'cable',5)
@piece('ecran-alien','Écran ovale du vaisseau','vaisseau')
def screen(g,sign='alienmap',w=1.6,h=1.2,glow=(.5,1.1,.9)):
    with g.on(kind='thin'): g.chain([(w/2*1.06*cos(2*pi*i/12),h/2+h/2*1.1*sin(2*pi*i/12),.04) for i in range(13)],.055,'rib',5,False)
    x,y,a,b=SIGNS[sign]; m=12
    with g.on(glow=glow,kind='thin'): g.face([(w/2*cos(2*pi*i/m),h/2+h/2*sin(2*pi*i/m),.05) for i in range(m)],[((x+a/2+a*.49*cos(2*pi*i/m))/1024,1-(y+b/2-b*.49*sin(2*pi*i/m))/HIGH) for i in range(m)])
@piece('siege-alien','Siège du pilote (trois places)','vaisseau',True)
def seat(g,w=1.1,h=1.2,d=1.0):
    """le dossier au sud, face a la console"""
    g.lathe((0,0,0),[(.42,0),(.30,.10),(.20,.34)],'hull2',8,caps=(0,0)); g.lathe((0,.32,-.04),[(.20,0),(w*.47,.05),(w*.49,.14),(w*.40,.20)],'seat',9,cap='seat'); 
    for i in(-1,0,1): g.chain([(i*w*.30,.36,d*.32),(i*w*.36,.80,d*.44),(i*w*.33,h,d*.40)],[.17,.17,.09],'seat',6)
    [g.chain([(s*w*.46,.40,-d*.1),(s*w*.50,.66,-d*.30),(s*w*.44,.70,-d*.44)],[.07,.06,.05],'rib',5) for s in(-1,1)]
@piece('console-brulee','Console en feu','vaisseau',True)
def burnt(g,w=.7,h=1.1,d=2.0):
    """le dos a l'est"""
    n=4
    for i in range(n):
        a,b=-d/2+d*i/n,-d/2+d*(i+1)/n; m=('hull2','scorch','soot','scorch')[i]
        for (x0,y0),(x1,y1) in zip([(-.42,0),(-.36,.55),(-.5,.62),(-.36,.86),(.5,1.0)],[(-.36,.55),(-.5,.62),(-.36,.86),(.5,1.0),(.5,1.0)][:4]): g.quad((x0*w,y0*h,b*-1),(x0*w,y0*h,a*-1),(x1*w,y1*h,a*-1),(x1*w,y1*h,b*-1),m)
    for s in(-1,1): q=[V((x*w,y*h,s*d/2)) for x,y in((-.42,0),(.5,0),(.5,1),(-.36,.86),(-.5,.62),(-.36,.55))]; g.fan(q if s>0 else q[::-1],'hull2')
    with g.on(glow=(1.4,.6,.2)): g.lathe((-.06,h*.90,0),[(.24,0),(.18,.05)],'ember',7,cap='ember')
    for i in range(6): a=2*pi*i/6; g.spike((-.06+.2*cos(a),h*.86,.26*sin(a)),(-.06+.36*cos(a),h*(1.0+.16*R()),.44*sin(a)),.06,'scorch')
    [g.chain([(-.2,h*.8,z),(-.36,h*1.0,z*1.3),(-.40,h*.5,z*1.5)],[.03,.03,.022],'cable',4) for z in(-.35,.1,.5)]
@piece('reacteur','Réacteur vivant','vaisseau',True)
def reactor(g,w=1.6,h=3.4,d=2.6):
    g.husk((-w/2,0,-d/2),(w/2,h*.34,d/2),'z','hull2',[(0,.94,.9),(.15,1,1),(.85,1,1),(1,.94,.9)],.25,ribs=(.1,.9),ends=('scale','scale')); g.husk((-w/2,h*.74,-d/2),(w/2,h,d/2),'z','scale',[(0,.94,1),(1,.94,1)],.1,True,ends=('scale','scale')); g.lathe((0,h*.70,0),[(w*.30,0),(w*.46,.16)],'rib',9,caps=(1,0))
    for z in(-d*.26,d*.26):
        with g.on(glow=(.5,1.5,1.1)): g.lathe((0,h*.30,z),[(w*.20,0),(w*.33,h*.13),(w*.35,h*.24),(w*.25,h*.40),(w*.20,h*.46)],'plasma',9,caps=(0,0))
        [g.chain([(w*.42*cos(a),h*.31,z+w*.42*sin(a)),(w*.47*cos(a),h*.52,z+w*.47*sin(a)),(w*.40*cos(a),h*.76,z+w*.40*sin(a))],[.07,.055,.07],'rib',5) for a in(.3,1.5,2.8,4.0,5.3)]
@piece('cocon','Cocon de fret','vaisseau',True)
def pod(g,w=1.4,h=1.5,d=1.3,mat='membrane2',glow=(.10,.05,.03)):
    """un oeuf couche dans un berceau d'os"""
    r=min(w,h)*.5
    with g.on(glow=glow): g.husk((-w/2+.02,.04,-d/2+.03),(w/2-.02,h-.02,d/2-.03),'z',mat,[(0,.62,.72),(.16,.90,.94),(.5,1,1),(.84,.90,.94),(1,.62,.72)],r*.72,ends=(mat,mat))
    for z in(-.27,.27): g.husk((-w/2,0,z*d-.05),(w/2,h,z*d+.05),'z','rib',[(0,1,1),(1,1,1)],r*.70,ends=('rib','rib'))
@piece('caisse-alien','Caisse nacrée du vaisseau','vaisseau',True)
def chest(g,w=1.2,h=1.2,d=1.8,mat='hull'):
    g.husk((-w/2,0,-d/2),(w/2,h*.78,d/2),'z',mat,[(0,.95,.96),(.08,1,1),(.92,1,1),(1,.95,.96)],.12,True,ends=(mat,mat)); g.husk((-w/2+.01,h*.78,-d/2+.02),(w/2-.01,h,d/2-.02),'z','pearl',[(0,.92,.8),(.1,1,1),(.9,1,1),(1,.92,.8)],.16,ends=('pearl','pearl'))
    [g.husk((-w/2-.03,0,z-.05),(w/2+.03,h+.02,z+.05),'z','rib',[(0,1,1),(1,1,1)],.18,ends=('rib','rib')) for z in(-d*.32,d*.32)]
    with g.on(glow=.7,kind='blink',sway=R()): g.ball((w/2,h*.6,0),.06,'plasma',6,4); g.ball((-w/2,h*.6,0),.06,'plasma',6,4)
@piece('lampe-alien','Glande lumineuse (lampe du vaisseau)','vaisseau')
def gland(g,mat='plasma',glow=(1.5,2.2,1.8),r=.17):
    """accrochee au plafond, a y = 0"""
    with g.on(kind='thin'):
        g.lathe((0,-.05,0),[(r*.5,.06),(r*1.3,.03),(r*1.15,-.05)],'rib',8,caps=(0,0))
        with g.on(glow=glow): g.ball((0,-.10,0),r,mat,8,6,.9)
@piece('cables','Câbles qui pendent','vaisseau')
def cables(g,n=5,l=1.1,w=.6):
    """du plafond, a y = 0"""
    with g.on(kind='thin'):
        for i in range(n): x=(i/(n-1)-.5)*w; k=l*(.4+.6*R()); g.chain([(x,.04,0),(x+.04,-k*.5,.05*(R()-.5)),(x-.06+.12*R(),-k,.12*(R()-.5))],[.028,.024,.02],Q.choice(('cable','lip','cable')),4)
@piece('hamac-alien','Hamac-cocon de l’équipage','vaisseau')
def hammock(g,w=1.9):
    """accroche entre deux murs, au-dessus des tetes (y = 0 : ses attaches)"""
    n=6; P=[(-w/2+w*i/n,-.42*sin(pi*i/n)) for i in range(n+1)]
    for (a,b),(c,e) in zip(P,P[1:]):
        for z0,z1,o0,o1 in((-.34,0,.12,0),(0,.34,0,.12)): q=((a,b+o0,z0),(a,b+o1,z1),(c,e+o1,z1),(c,e+o0,z0)); g.quad(*q,'membrane'); g.quad(*q[::-1],'membrane2')
@piece('moteur','Moteur éventré','vaisseau',True)
def engine(g,w=1.6,h=2.2,d=1.6):
    """un eclat de la tuyere, plante dans le sable"""
    g.husk((-w/2,0,-d/2),(w/2,h,d/2),'z','hull2',[(0,1,1),(.3,1,.98),(.62,.95,.90),(.82,.92,.70),(1,.86,.52)],.34,ribs=(.14,.62),ends=('scorch','soot')); 
    with g.on(glow=(1.0,.42,.14)): g.lathe((0,h*.26,d*.43),[(.26,0),(.20,.09)],'ember',8,'z',caps=(0,1))
    [g.spike((w*.36*cos(a),h*.30+h*.26*sin(a),d*.46),(w*.44*cos(a),h*.30+h*.32*sin(a),d*.58),.08,'rib') for a in(0,.8,1.6,2.4,3.14)]; [g.chain([(x,h*.92,-d*.1),(x+.1,h*1.03,d*.12),(x,h*.62,d*.40)],[.045]*3,'cable',5) for x in(-.35,.1,.4)]
@piece('debris-coque','Morceau de coque','vaisseau',True)
def wreck(g,w=5,h=2.6,d=2.6,ax='x',mat='hull',torn=True):
    """remplit sa boite ; les deux bouts sont arraches"""
    lo,hi=(-w/2,0,-d/2),(w/2,h,d/2); g.husk(lo,hi,ax,mat,[(0,.92,.88),(.12,1,.97),(.5,1,1),(.88,1,.97),(1,.93,.86)],min(.42,h*.30),ribs=(.02,.26,.5,.74,.98),ends=('soot','soot')); L=w if ax=='x' else d; W_=d if ax=='x' else w
    for e in(-1,1):   # dedans : une cavite sombre, ses cloisons, ses cables
        put_=lambda u,v,o=.0:V((e*(L*.5+o),v,u)) if ax=='x' else V((u,v,e*(L*.5+o)))
        for u in(-.30,-.02,.27): g.chain([put_(u*W_*1.1,-.05,.03),put_(u*W_*.95,h*.45,.05),put_(u*W_*.62,h*.84,.03)],[.07,.055,.05],'rib',5)
        for v in(.30,.60): g.chain([put_(-W_*.44,h*v,.02),put_(0,h*(v+.05),.05),put_(W_*.44,h*v,.02)],[.05,.045,.05],'scorch',5)
        for i in range(9):
            t=pi*(i+.5*R())/8; u,v=W_*.47*cos(t),h*.90*max(0,sin(t))**.6; k=.16+.2*R(); a=put_(u,v,-.10); n_=V((0,u and v*.3,0)); s_=(put_(u+.01,v)-put_(u-.01*0,v+.01)).normalized()*k; tip=put_(u*(1.02+.05*R()),v*(1.0+.06*R())+.03,.13); g.slab([a-s_,a+s_,tip],.05,Q.choice(('rib',mat,'hull2','scorch')))
        for i in range(7): t=pi*i/6; u,v=W_*.44*cos(t),h*.88*sin(t)**.6; a,b=(V((e*L*.49,v,u)),V((e*(L*.49+.14),v*(1.0+.02*R()),u*1.0+.1*(R()-.5)))) if ax=='x' else (V((u,v,e*L*.49)),V((u+.1*(R()-.5),v,e*(L*.49+.14)))); g.spike(a,b,.10,Q.choice(('rib','scorch',mat)))
        for i in range(3): u=(i-1)*W_*.24; f=lambda o,y,uu:V((e*o,y,uu)) if ax=='x' else V((uu,y,e*o)); g.chain([f(L*.47,h*(.4+.2*R()),u),f(L*.5+.10,h*.32,u+.1),f(L*.5+.12,.04,u+.2)],[.05,.045,.035],'cable',5)
@piece('oeil-mort','Verrière du vaisseau','vaisseau',True)
def canopy(g,w=2.4,h=2.4,d=3.8):
    g.husk((-w/2,0,-d/2),(w/2,h,d/2),'z','scale',[(0,.72,.66),(.14,.94,.90),(.5,1,1),(.86,.94,.90),(1,.72,.66)],.55,ribs=(.14,.5,.86),ends=('scorch','scorch'))
    with g.on(glow=(.10,.28,.24)): [g.lathe((s*(w/2-.10),h*.5,0),[(.62,0),(.55,.10),(.30,.17)] if s>0 else [(.30,-.17),(.55,-.10),(.62,0)],'eye',9,'x',caps=(1,1)) for s in(-1,1)]
@piece('bosse','Dôme de commandement','vaisseau',True)
def hump(g,w=3.6,h=2.5,d=5.5):
    g.husk((-w/2,0,-d/2),(w/2,h,d/2),'z','hull',[(0,.90,.84),(.10,.98,.96),(.5,1,1),(.90,.98,.96),(1,.90,.84)],.42,ribs=(.10,.37,.63,.90),ends=('scorch','hull2'))
    for i,(z,y,k) in enumerate(((-1.9,2.3,1.3),(-.7,2.45,2.3),(.6,2.45,3.0))):   # la crete, penchee vers le sud
        P=[V((0,y,z-.7)),V((0,y,z+.7)),V((.12,y+k*.62,z+1.05)),V((.3,y+k,z+1.5)),V((.10,y+k*.55,z+.1))]; g.slab([P[0],P[1],P[2],P[4]],.12,'hull2'); g.slab([P[4],P[2],P[3]],.10,'hull2'); g.chain([P[0]-V((.06,0,0)),P[4]-V((.05,0,0)),P[3]],[.12,.09,.03],'rib',5)
@piece('dard','Antenne-dard','vaisseau')
def sting(g,h=1.6):
    with g.on(kind='thin'): g.chain([(0,-.1,0),(.1,h*.5,0),(.4,h,0)],[.06,.045,.015],'horn',5); 
    with g.on(kind='blink',sway=.4,glow=1.0): g.ball((.42,h,0),.07,'lip',6,4)
@piece('hublot','Hublot du vaisseau','vaisseau')
def porthole(g,r=.3): Wall(g,'z',0,1,-1,1,2,lean=0).eye(0,r*1.4,r)
@piece('glyphes','Plaque gravée du vaisseau','vaisseau')
def glyphs(g,sign='glyph1',h=.4): g.poster(sign,'z',0,1,0,0,h,.02,glow=(.25,.45,.4))
# ---- la coque
def room(x,y,z):
    if not(-43.7<x<-28.3 and -11.7<z<9.7 and -.1<y<3.45): return None
    return 'hold' if x<-35.9 else 'helm' if z<-.3 else 'machines'
WALL=dict(hold=('vault','membrane2'),helm=('hull2','membrane'),machines=('vault','flesh'))
def matter(p,axis,sign):
    a=list(p); a[axis]+=sign*.12; x,y,z=p; r=room(*a); q=(int(x*1.3+50)*7919+int(y*1.7+9)*104729+int(z*1.1+50)*31)%7
    if axis==1 and sign>0: return 'comb' if r else ('scale' if (int(x+60)//2+int(z+60)//3)%2 else 'hull2')
    if axis==1: return 'vault'
    if r: return WALL[r][y>1.05]
    d=[p[0]-sign*.12 if axis==0 else x,z-sign*.12 if axis==2 else z]
    if axis==0 and -28.4<x<-28 or axis==2 and (-12<z<-11.6 or 9.6<z<10) or -36<x<-35.6 and axis==2: return 'flesh'   # (la tranche des murs)
    return 'scorch' if z>9.9 and -41.6<x<-34 else 'hull'
def shell(g):
    E=Wall(g,'x',-28,1,-9.3,10,3.75,((-6,-2,2.9),(4,6.4,2.6)),.2); N=Wall(g,'z',-12,-1,-44,-28,3.75,((-41,-38.8,2.6),),.2); S_=Wall(g,'z',10,1,-44,-28,3.75,((-41.5,-34.3,3.05),),-.2); W=Wall(g,'x',-44,-1,-12,10,3.75,(),.2)
    for w,us in((E,(-8.6,-6.7,-1.2,.6,2.7,7.2,9.0)),(N,(-43.2,-41.6,-37.6,-35.6,-33.6,-31.6,-29.4)),(S_,(-43,-33,-31.2,-29.4)),(W,(-11,-8.6,-6.2,-3.8,-1.4,1,3.4,5.8,8.2))): w.plates(); [w.rib(u,.125) for u in us]
    [w.eye(u,2.05,.32) for w,u in((E,-.3),(E,1.5),(E,8.3),(N,-36.6),(N,-34.6),(N,-32.6),(N,-30.5),(S_,-32.1),(S_,-30.3),(W,-7.4),(W,-2.6),(W,2.2),(W,7))]
    E.torn((-6,-2,2.9)); E.torn((4,6.4,2.6)); N.torn((-41,-38.8,2.6)); S_.torn((-40,-36,3.0),'soot')
    for x,z in((-28,10),(-44,10),(-44,-12),(-28,-12)): sx,sz=(1 if x>-36 else -1),(1 if z>0 else -1); g.chain([(x-sx*.12,-.1,z-sz*.12),(x-sx*.11,1.9,z-sz*.11),(x-sx*.12,3.86,z-sz*.12)],[.27,.25,.24],'rib',8)   # montants des coins
    y=S-.06   # l'ourlet du pont
    for a,b in(((-44,y,-11.9),(-28,y,-11.9)),((-43.9,y,-12),(-43.9,y,10)),((-44,y,9.9),(-28,y,9.9)),((-28.1,y,-9.3),(-28.1,y,10))): m=(V(a)+V(b))/2; g.chain([a,m+V((0,.02,0)),b],[.17,.15,.17],'rib',6)
    # le parapet : des plaques dechiquetees sur le bord
    z=-9.35
    while z<9.9:
        w=min(1.0+.5*R(),10-z); h=.85+.13*(2*R()-1.1); h2=.85+.13*(2*R()-1.1); P=[V((-28.02,S-.05,z+w)),V((-28.02,S-.05,z)),V((-28.0-.05*R(),S+h,z+.04)),V((-28.0-.05*R(),S+h2,z+w-.04))]; g.slab(P,.34,Q.choice(('hull','hull2','teal','scale')),'scorch'); z+=w
    g.chain([(-28.2,S+.80,-9.3),(-28.18,S+.86,0),(-28.2,S+.80,9.9)],[.07,.06,.07],'rib',5)
    # dedans : arceaux des murs au plafond, lampes, cables
    for x0,x1,z0,z1,step,mt in((-43.6,-36,-11.6,9.6,2.6,'rib'),(-35.6,-28.4,-11.6,-.6,2.7,'rib'),(-35.6,-28.4,-.2,9.6,2.4,'rib')):
        z=z0+.7
        while z<z1-.3:
            hole=lambda x:any(abs(x-a)<.3 and b0-.2<z<b1+.2 for a,b0,b1 in((-36,-6.5,-4.3),(-36,4,6.2),(-35.6,-6.5,-4.3),(-35.6,4,6.2),(-28.4,-6,-2),(-28.4,4,6.4),(-43.6,-3.2,3.2)))
            for x,sx in((x0,1),(x1,-1)): g.chain(([(x+sx*.02,-.05,z),(x+sx*.03,1.4,z+.05)] if not hole(x) else [])+[(x+sx*.05,2.72,z+.10),(x+sx*.30,3.14,z+.14),(x+sx*.95,3.34,z+.16),((x0+x1)/2,3.40,z+.18)],[.12,.11,.10,.09,.08,.07][-(4 if hole(x) else 6):],mt,6,False)
            z+=step
    for z,sg in((-11.6,1),(9.6,-1)):
        for x in(-42.6,-37.4,-34.8,-29.2): (sg<0 and -40.4<x<-35.6) or g.chain([(x,-.05,z+sg*.03),(x+.1,1.7,z+sg*.03),(x+.2,3.3,z+sg*.1)],[.11,.10,.08],'rib',6)
def ribs(g):
    """la carcasse a nu, au-dessus du pont : quatre grandes cotes, leurs toiles dechirees"""
    tips=[]
    for z,k in((-10.5,.75),(-6.5,1.0),(4.5,1.08),(8.5,.62)):
        P=[(-43.72,.0,z),(-43.75,3.6,z),(-43.72,6.2,z),(-43.2,6.2+1.7*k,z+.3),(-41.9,6.2+3.0*k,z+.8),(-40.0,6.2+3.7*k,z+1.3)]; g.chain(P,[.30,.28,.26,.22,.17,.05],'rib',7); tips.append(P)
    for a,b in((0,1),(2,3)):
        A,B=[V(p) for p in tips[a][2:5]],[V(p) for p in tips[b][2:5]]; n=4
        for i in range(2):
            for j in range(n):
                if (i,j) in((1,1),(1,2)): continue
                q=[A[i].lerp(B[i],j/n),A[i].lerp(B[i],(j+1)/n),A[i+1].lerp(B[i+1],(j+1)/n),A[i+1].lerp(B[i+1],j/n)]; sw=lambda p,A=A,B=B:.9*min((p-A[0]).length,(p-B[0]).length,1.2)*(1 if p.y>6.4 else .2)
                with g.on(kind='cloth',sway=sw): g.quad(*q,'membrane'); g.quad(*q[::-1],'membrane2')
def carcass(g):
    """le reste du vaisseau, hors de la carte : un corps de bete ouvert en deux, couche sur le flanc, qui sort du sable derriere le pont"""
    n=16; secs=[(-46.5,-1.5,1.2,12.5,8.6),(-49.5,-1.8,1.8,13.0,9.4),(-54,-2.6,2.9,12.6,9.6),(-59,-3.8,4.2,11.2,8.8),(-64,-5.4,5.8,9.0,7.2),(-69,-7.4,7.8,6.2,5.0),(-74,-9.6,10.2,3.2,2.7),(-78,-11.6,12.6,.4,.4)]; roll=.30; rows=[]
    for x,z,y,a,b in secs: rows.append([V((x,y+b*sin(2*pi*i/n+roll),z+a*cos(2*pi*i/n+roll))) for i in range(n)])
    for j,(p,q) in enumerate(zip(rows,rows[1:])):
        for i in range(n):
            if j==0 and i in(3,4,9) or j==1 and i==4: continue   # (des plaques manquent)
            f=(p[i],p[(i+1)%n],q[(i+1)%n],q[i])
            if max(v.y for v in f)<-1.5: continue
            g.quad(*f,('hull','hull','scale','hull2','teal')[(i*3+j*5)%5],4); g.quad(*[v.lerp(V((v.x,secs[j][2],secs[j][1])),.04) for v in f[::-1]],'flesh',4)
    for j,row in enumerate(rows[:-1]):
        c=V((secs[j][0],secs[j][2],secs[j][1])); m=[c+(v-c)*1.025 for v in row]; up=[v for v in m+m[:1]]; g.chain(up,[.42-.04*j]*len(up),'rib',6,False)
        if j<2: k=[c+(v-c)*.90 for v in row]; g.chain(k+k[:1],.30,'rib',6,False)
    for v in(-.15,.35): a,b=secs[0][3]*(1-v*v)**.5*.93,secs[0][2]+secs[0][4]*v; g.quad((-46.6,b,secs[0][1]+a),(-46.6,b,secs[0][1]-a),(-53,b+.9,secs[0][1]-a*.94),(-53,b+.9,secs[0][1]+a*.94),'comb',4); g.quad((-53,b+.6,secs[0][1]+a*.94),(-53,b+.6,secs[0][1]-a*.94),(-46.6,b-.3,secs[0][1]-a),(-46.6,b-.3,secs[0][1]+a),'vault',4); g.chain([(-46.5,b-.15,secs[0][1]+a*t) for t in(-1,-.4,.2,1)],.20,'rib',5)
    g.quad((-53,-1,10),(-53,-1,-14),(-53,10.5,-10),(-53,10.5,7),'soot',6)
    r=rows[0]
    for i in range(n):   # la dechirure
        v=r[i].lerp(r[(i+1)%n],R())
        if v.y>1: g.spike(v,v+V((1.2+1.6*R(),.3+.7*R(),.8*(R()-.5))),.45,Q.choice(('rib','hull2','scorch')),4)
    for i in range(6): z=-8+i*2.6; y=9.2-abs(i-2.5)*.9; g.chain([(-46.8,y,z),(-46.2,y-1.6-R(),z+.4),(-46.4,y-3-1.5*R(),z-.2)],[.12,.10,.07],Q.choice(('cable','lip')),5)
    for s,(x,z,y) in((1,(-66,-6,11)),(-1,(-70,-8.5,13))):   # les nageoires
        P=[V((x+3,y-.6,z)),V((x-2.6,y+.8,z-.8)),V((x-5.5,y+6.5,z-3.2*s-1)),V((x-3.6,y+6.8,z-3.2*s-1))]; g.slab(P,.25,'hull2'); g.chain([P[0],P[3]],[.32,.10],'rib',5)
def nozzle(g):
    """la tuyere eclatee autour de l'ouverture du sud : des petales, a hauteur de linteau et au-dessus"""
    for i in range(7):
        t=pi*(i+.5)/7; u,v=cos(t),sin(t); b=V((-38+2.25*u,3.12+.72*v,9.98)); o=V((u*.55,v*.75,0)).normalized(); l=.8+.6*R(); e=b+o*l*.75+V((0,.10,.55+.45*R())); s=V((-v,u,0))*.42
        if e.y<2.8: continue
        g.slab([b+s,b-s,e-s*.6,e+s*.5],.09,Q.choice(('hull2','scorch')),'rib'); g.spike(b,e*1.0+(e-b)*.25,.09,'rib')
