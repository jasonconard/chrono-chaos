"""Le contour de la ville : cloture de ranch, portique ferme, barriere de la voie ; et le paysage lointain, en basse resolution.
fence(g) va dans le decor ; far(g) dans son propre maillage, sans ombre. Les modeles du lointain sont construits petits puis agrandis :
moins de faces et de plus gros pixels. Le sol exterieur est dans src/app/render/decor-view.ts (plat vers l'est et le long de la voie)."""
import math,random
from mathutils import Matrix,Vector as V
from buildings import Kit
pi=math.pi; W,E,N,S=-24.12,32.12,-18.12,18.12; GATE=3.2; RAIL=(-24.1,-20.0)
def fence(g):
    k=Kit(g); R=random.Random(21)
    def run(a,b):
        a,b=V((a[0],0,a[1])),V((b[0],0,b[1])); d=b-a; n=max(1,round(d.length/2.3)); t=math.degrees(math.atan2(-d.z,d.x)); P=[]
        for i in range(n+1):
            p=a+d*(i/n); h=1.42+R.random()*.16; g.at(p.x,0,p.z,t+R.uniform(-6,6)); g.box((-.08,0,-.08),(.08,h,.08),'dirtwood','B',rot=True); g.box((-.10,h,-.10),(.10,h+.05,.10),'wood'); P.append(p)
        g.home()
        for i in range(n):
            for y in(.38,.80,1.20):
                if R.random()<.035: continue          # il en manque une par endroits
                p,q=P[i]+V((0,y+R.uniform(-.04,.04),0)),P[i+1]+V((0,y+R.uniform(-.04,.04),0)); u=(q-p).normalized(); o=V((-u.z,0,u.x))*.035; h=V((0,.075,0)); g.quad(p-o-h,q-o-h,q-o+h,p-o+h,'dirtwood',2.4); g.quad(q+o-h,p+o-h,p+o+h,q+o+h,'dirtwood',2.4); g.quad(p-o+h,q-o+h,q+o+h,p+o+h,'wood',2.4)
                # (dehors ou dedans, les deux faces se voient)
    run((W,N),(E,N)); run((E,N),(E,-GATE-.3)); run((E,GATE+.3),(E,S)); run((E,S),(RAIL[1],S)); run((W,S-.02),(W,N))
    # ---- le portique, au bout de la grande rue
    x=E+.1
    for s in(-1,1):
        z=s*GATE; g.lathe((x,0,z),[(.30,0),(.25,.35),(.22,5.0),(.24,5.2)],'log',8,cap='wood'); g.lathe((x,0,z),[(.52,0),(.44,.30),(.30,.42)],'field',7); g.bar((x,3.9,z),(x,4.75,z-s*.95),.09,'dirtwood'); g.lathe((x-.02,1.95,z-s*.30),[(.09,0),(.09,.05)],'iron',6)
        g.lathe((x,5.2,z),[(.14,0),(.20,.14),(.02,.42)],'gold',6)
        # un battant ferme : cadre, planches et echarpe
        a,b=sorted((s*.04,s*(GATE-.32))); 
        for y0,y1 in((.22,.40),(1.02,1.18),(1.78,1.96)): g.box((x-.06,y0,a),(x+.06,y1,b),'dirtwood')
        for zz in(a,b-.16): g.box((x-.07,.14,zz),(x+.07,2.06,zz+.16),'dirtwood',rot=True)
        for i in range(6): zz=a+.30+i*(b-a-.55)/5; g.box((x-.03,.24,zz),(x+.03,1.90,zz+.14),'wood',rot=True)
        g.bar((x-.09,.34,s*(GATE-.45)),(x-.09,1.86,s*.2),.06,'dirtwood')
    g.lathe((x,4.85,-GATE-.75),[(.17,0),(.17,2*GATE+1.5)],'log',8,'z',cap='wood')
    for s in(-1,1): f=x+s*.10; q=((f,3.72,-s*-2.35),(f,3.72,-s*2.35),(f,4.42,-s*2.35),(f,4.42,-s*-2.35)); g.sign(*(q if s>0 else q),'gate')
    g.box((x-.09,3.66,-2.42),(x+.09,4.48,2.42),'dark','EW'); [g.bar((x,4.45,z),(x,4.75,z),.02,'iron') for z in(-1.9,1.9)]
    # chaine et cadenas, crane de vache
    g.bar((x-.11,1.25,-.28),(x-.13,1.08,0),.025,'iron'); g.bar((x-.11,1.25,.28),(x-.13,1.08,0),.025,'iron'); g.box((x-.18,.90,-.09),(x-.10,1.10,.09),'gold')
    g.lathe((x-.2,5.10,0),[(.05,0),(.14,.10),(.17,.26),(.10,.36)],'bone',7); [(g.bar((x-.2,5.36,s*.12),(x-.2,5.42,s*.42),.035,'bone'),g.bar((x-.2,5.42,s*.42),(x-.2,5.68,s*.52),.025,'bone')) for s in(-1,1)]
    # ---- la barriere de la voie
    for xx in RAIL: g.box((xx-.10,0,S-.1),(xx+.10,1.5,S+.1),'white','B',rot=True); g.box((xx-.13,1.5,S-.13),(xx+.13,1.6,S+.13),'red')
    g.box((RAIL[0],1.0,S-.05),(RAIL[1],1.16,S+.05),'stripe'); g.box((RAIL[0],.5,S-.04),(RAIL[1],.6,S+.04),'white'); g.lathe((-22.05,1.08,S-.06),[(.26,-.03),(.26,0)],'red',10,'z'); 
    # une selle et un chapeau oublies sur la cloture
    g.at(6,1.42,N,0); g.lathe((0,0,0),[(.30,0),(.28,.03),(.14,.05),(.13,.2),(.06,.24)],'leather',8); g.at(-16,1.3,S,0); g.box((-.35,0,-.22),(.35,.10,.22),'leather'); g.box((.22,.1,-.10),(.34,.28,.10),'leather'); g.home()
def far(g):
    k=Kit(g); R=random.Random(8)
    def put(x,z,turn=0,s=2.0,y=0): g.at(x,y-.15*s,z,turn,s)
    def house(w,d,h,wall,tint,roof,rise=None,porch=True):
        g.tint=tint; g.box((-w/2,0,-d/2),(w/2,h,d/2),wall,'BT'); g.tint='ffffff'; g.gable(-w/2,w/2,-d/2,d/2,h,rise or w*.42,roof,'dirtwood','z',.2,.06)
        for x in(-w*.28,w*.14): g.quad((x,h*.42,d/2+.02),(x+w*.16,h*.42,d/2+.02),(x+w*.16,h*.74,d/2+.02),(x,h*.74,d/2+.02),'glass',4)
        for s in(-1,1): q=[(s*(w/2+.02),h*.42,-s*-.3),(s*(w/2+.02),h*.42,-s*.3),(s*(w/2+.02),h*.75,-s*.3),(s*(w/2+.02),h*.75,-s*-.3)]; g.quad(*q,'glass',4)
        g.quad((-w*.08,0,d/2+.03),(w*.08,0,d/2+.03),(w*.08,h*.7,d/2+.03),(-w*.08,h*.7,d/2+.03),'dark',4)
    def windpump(h):
        for a in(0,1,2,3): c,s=(1,1,-1,-1)[a],(1,-1,-1,1)[a]; c2,s2=(1,-1,-1,1)[a],(-1,-1,1,1)[a]; g.bar((c*.6,0,s*.6),(c*.1,h,s*.1),.05,'dirtwood',3); [g.bar((c*(.6-.5*f),h*f,s*(.6-.5*f)),(c2*(.6-.5*f),h*f,s2*(.6-.5*f)),.03,'dirtwood',3) for f in(.3,.62)]
        for i in range(10):
            t=2*pi*i/10; p=lambda r,o:(r*math.cos(t+o),h+.15+r*math.sin(t+o),.22); q=[p(.25,-.12),p(1.05,-.16),p(1.05,.16),p(.25,.12)]; g.quad(*q,'tin',4); g.quad(*q[::-1],'tin',4)
        q=[(0,h,-.2),(0,h+.05,-1.2),(0,h+.5,-1.3),(0,h+.3,-.2)]; g.quad(*q,'red',4); g.quad(*q[::-1],'red',4)
    def cactus(h):
        g.bar((0,0,0),(0,h,0),.17,'cactus',5)
        for s in((1,-1) if h>1.6 else (1,)): y=h*R.uniform(.35,.5); g.bar((0,y,0),(s*.5,y,0),.10,'cactus',4); g.bar((s*.5,y-.08,0),(s*.5,y+h*.32,0),.11,'cactus',4)
    def deadtree(h):
        g.bar((0,0,0),(.1,h*.6,0),.12,'dirtwood',4); [g.bar((.1*f,h*f,0),(.1*f+h*.4*math.cos(t),h*(f+.32),h*.4*math.sin(t)),.05,'dirtwood',3) for f,t in((.35,.4),(.5,2.6),(.6,4.4),(.58,1.4))]
    def stone(r,h,n=6,mat='rock'):
        a=[r*R.uniform(.8,1.15) for _ in range(3)]; g.lathe((0,0,0),[(a[0],0),(a[1]*.95,h*.55),(a[2]*.55,h)],mat,n,caps=(0,1))
    # la route, du portique jusqu'a la ferme
    P=[(32.4,0),(42,.6),(52,-1.2),(62,1.0),(74,.2),(96,-2)]; k.ink('d9a870')
    for (x0,z0),(x1,z1) in zip(P,P[1:]):
        for lo,hi in((-1.9,-1.0),(-.45,.45),(1.0,1.9)) : g.quad((x0,.03,z0+hi),(x1,.03,z1+hi),(x1,.03,z1+lo),(x0,.03,z0+lo),'dirtwood' if lo!=-.45 else 'sack',8)
    k.ink(None)
    # est : la ferme, son eolienne, ses granges
    put(66,-13,-60,2.4); house(3.2,2.8,1.9,'clap','f0e2c4','shingle'); put(74,-21,-35,2.6); house(3.4,4.2,2.2,'batten','a8483a','tin',1.7); put(60,-20,20,2.6); windpump(4.2); put(80,-13,0,2.4); g.lathe((0,0,0),[(.9,0),(.9,3.4),(.5,4.0),(.05,4.3)],'tin',8)
    put(70,13,-120,2.4); house(2.6,3.0,1.7,'adobe','ffffff','shingle',.9); put(56,15,200,2.2); house(1.8,2,1.4,'dirtwood','ffffff','tin',.6)
    for i in range(9): put(47+i*2.6,-9.4+.2*math.sin(i),0,1.0); g.box((-.07,.1,-.07),(.07,1.5,.07),'dirtwood','B',stretch=4); g.bar((0,.7,0),(2.6,.7,0),.04,'dirtwood',3); g.bar((0,1.2,0),(2.6,1.2,0),.04,'dirtwood',3)
    # nord-est : un autre village, avec son clocher
    for i,(x,z,t,c,m) in enumerate(((52,-62,10,'d8c8a8','clap'),(60,-66,-20,'b8674a','clap'),(45,-66,25,'a8b890','batten'),(68,-60,-30,'c8a880','clap'),(38,-60,30,'ffffff','adobe'))): put(x-6,z+12,t,3.0); house(2.6,2.4,1.7+.3*(i%2),m,c,'shingle' if i%2 else 'slate')
    put(48,-61,0,3.2); house(2.4,4,2.2,'clap','f4efe4','slate',1.6); g.tint='f4efe4'; g.box((-.55,0,1.9),(.55,4.0,3.0),'clap','B'); g.tint='ffffff'; g.lathe((0,4.0,2.45),[(.85,0),(.04,2.4)],'slate',4,cap='dark')
    # nord : la mine, son chevalement et ses wagonnets
    for x,z,r,h in((-6,-66,12,11),(8,-70,10,8),(-20,-68,11,9)): put(x,z,R.random()*360,1,.0); stone(r,h,8)
    put(-5,-53.5,0,2.2); g.box((-1,0,-.8),(1,1.7,0),'black','B'); [g.box((x-.14,0,-.05),(x+.14,1.8,.2),'wood','B',stretch=4) for x in(-1,1)]; g.box((-1.3,1.75,-.1),(1.3,2.05,.25),'wood',stretch=4); g.box((-.5,.15,1.2),(.5,.75,2.0),'rust','B',stretch=4); g.box((-.4,.75,1.3),(.4,.95,1.9),'gold','B',stretch=4)
    for s in(-1,1): g.bar((3+s*.9,0,.9),(3+s*.15,4,0),.09,'dirtwood',3); g.bar((3+s*.9,0,-.9),(3+s*.15,4,0),.09,'dirtwood',3)
    g.lathe((3,4,-.08),[(.55,0),(.55,.16)],'iron',8,'z'); put(-14,-50,20,2.2); house(2,1.8,1.4,'dirtwood','ffffff','tin',.7)
    # sud : la voie file, un train arrete a la prise d'eau, les poteaux du telegraphe
    for x in(-22.95,-21.45): g.home(); g.box((x-.06,.02,18.2),(x+.06,.14,110),'iron','BNS',stretch=8)
    for i in range(38): z=18.4+i*(1.0 if i<24 else 2.4)+(0 if i<24 else -33.6); g.box((-23.5,-.02,z),(-20.9,.05,z+.24),'dark','B',stretch=4)
    def wheels(z0,z1): [g.lathe((sx,.5,z0+(z1-z0)*f),[(.45,-.06),(.45,.06)],'black',8,'x') for sx in(-23.0,-21.4) for f in(.2,.8)]
    z=52; g.box((-23.3,.7,z),(-21.1,1.0,z+7.5),'black',stretch=4); g.lathe((-22.2,2.0,z+.2),[(.85,0),(.85,5.0)],'iron',9,'z',cap='black'); g.box((-23.4,1,z+5),(-21.0,3.4,z+7.4),'red',stretch=4); g.box((-23.6,3.4,z+4.8),(-20.8,3.6,z+7.7),'black',stretch=4); g.lathe((-22.2,2.7,z+1.0),[(.25,0),(.25,.8),(.6,1.5),(.6,1.8)],'black',8); g.lathe((-22.2,2.7,z+2.8),[(.35,0),(.35,.5),(.1,.7)],'gold',7); g.lathe((-22.2,2.0,z+.15),[(.28,-.12),(.28,0)],'gold',8,'z'); g.quad((-23.3,.15,z-.1),(-21.1,.15,z-.1),(-21.4,1.0,z-.1),(-23.0,1.0,z-.1),'red',4); g.quad((-21.1,.15,z-.1),(-23.3,.15,z-.1),(-23.0,1.0,z-.1),(-21.4,1.0,z-.1),'red',4); wheels(z,z+7.5)
    for i,c in enumerate(('e0b04a','a8483a','6a8a6a')): z=60.4+i*9; k.ink(c); g.box((-23.5,.9,z),(-20.9,3.5,z+8),'batten',stretch=4); k.ink(None); g.box((-23.7,3.5,z-.2),(-20.7,3.7,z+8.2),'dark',stretch=4); [g.quad((x,1.9,z+a+.9),(x,1.9,z+a),(x,2.8,z+a),(x,2.8,z+a+.9),'glass',4) if x>-22 else g.quad((x,1.9,z+a),(x,1.9,z+a+.9),(x,2.8,z+a+.9),(x,2.8,z+a),'glass',4) for x in(-20.88,-23.52) for a in(1,3.5,6)]; wheels(z,z+8)
    put(-17.4,50,0,2.0); [g.bar((a*.8,0,b*.8),(a*.6,2.2,b*.6),.09,'dirtwood',3) for a in(-1,1) for b in(-1,1)]; g.lathe((0,2.2,0),[(1.1,0),(1.1,1.5)],'barrel',9); g.lathe((0,3.7,0),[(1.3,0),(.05,.8)],'shingle',9); put(-12.5,58,-90,2.4); house(2.2,3.6,1.6,'clap','d8b070','shingle',.8)
    g.home(); T=[(-18.6,22+i*13) for i in range(7)]
    for x,z in T: g.bar((x,0,z),(x,6.2,z),.10,'dirtwood',4); g.bar((x-1.1,5.6,z),(x+1.1,5.6,z),.07,'dirtwood',4)
    for (x,z),(x2,z2) in zip(T,T[1:]):
        for o in(-1,1):
            q=[(x+o,5.7-1.1*(1-(2*f-1)**2),z+(z2-z)*f) for f in(0,.33,.67,1)]; [g.bar(a,b,.018,'black',3) for a,b in zip(q,q[1:])]
    # ouest : une arche naturelle et des aiguilles de roche
    put(-62,-8,75,1); g.lathe((-9,0,0),[(5,0),(3.6,7),(3.2,12)],'rock',7,caps=(0,1)); g.lathe((9,0,0),[(5.5,0),(4,6),(3.4,12)],'rock',7,caps=(0,1))
    for i in range(6): a,b=pi*i/6,pi*(i+1)/6; p=lambda t,r:(-math.cos(t)*r,11+math.sin(t)*r*.55,0); A,B,C,D=p(a,6.2),p(b,6.2),p(b,11.6),p(a,11.6); f=lambda q,z:(q[0],q[1],z); g.quad(f(B,2.4),f(A,2.4),f(D,2.4),f(C,2.4),'rock',4) if 0 else g.quad(f(A,2.4),f(B,2.4),f(C,2.4),f(D,2.4),'rock',4) if 0 else None; g.quad(f(D,2.4),f(A,2.4),f(B,2.4),f(C,2.4),'rock',5); g.quad(f(A,-2.4),f(D,-2.4),f(C,-2.4),f(B,-2.4),'rock',5); g.quad(f(A,2.4),f(A,-2.4),f(B,-2.4),f(B,2.4),'rock',5); g.quad(f(D,-2.4),f(D,2.4),f(C,2.4),f(C,-2.4),'rock',5)
    for x,z,r,h in((-54,22,3.2,15),(-60,28,4.5,10),(-50,-34,3.8,13),(-58,-40,5,8),(28,56,5,9),(38,60,7,12),(8,62,4,7),(88,30,8,13),(24,-58,4,9)): put(x,z,R.random()*360,1); stone(r,h,7)
    # semis : cactus, rochers, buissons, arbres morts, hors de la route et de la voie
    n=0
    while n<120:
        x,z=R.uniform(-66,76),R.uniform(-52,54); d=max(-24-x,x-32,-18-z,z-18)
        if d<2.5 or (x>32 and abs(z)<5) or (z>18 and abs(x+20)<6) or R.random()>12/(d+6): continue
        y=max(0,min(1.4,(d-8)*.02)); n+=1; c=n%10; put(x,z,R.random()*360,R.uniform(.9,1.5),y)
        if c<4: cactus(R.uniform(1.3,2.8))
        elif c<7: stone(R.uniform(.35,1.1),R.uniform(.3,1.0))
        elif c<9: [g.bar((0,0,0),(.6*math.cos(t),.55,.6*math.sin(t)),.05,'straw' if c==7 else 'cactus',3) for t in(0,1.3,2.5,3.8,5)]
        else: deadtree(2.6)
    g.home()
