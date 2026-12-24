"""Le bunker, a l'est : beton coffre a demi enseveli, et tout ce que ses trois gardes y ont apporte. Une fonction par piece.
Memes mesures que src/app/sim/planet.ts."""
import math,random
from mathutils import Vector as V
from kit import *
Q=random.Random(23); R=Q.random
B=3.6
# ---- les pieces
@piece('caisse-munitions','Caisse de munitions','bunker',True)
def ammo(g,w=1.2,h=.6,d=.8,mat='ammo',sign=None):
    g.box((-w/2+.03,0,-d/2+.03),(w/2-.03,h-.06,d/2-.03),mat,'B'); g.box((-w/2,h-.13,-d/2),(w/2,h,d/2),mat,''); [g.box((x-.05,0,-d/2),(x+.05,h-.13,d/2),'olive2','B') for x in(-w*.32,w*.32)]
    [g.box((x-.07,h-.24,s*d/2-.01),(x+.07,h-.10,s*d/2+.03),'steel') for x in(-w*.32,w*.32) for s in(-1,1)]
    if sign: q=min(h*.34,.26); [g.poster(sign,'z',s*(d/2-.03),s,0,h*.18,q,.012) for s in(-1,1)]
@piece('sacs','Mur de sacs de sable','bunker',True)
def bags(g,w=2.4,h=.95,d=.8):
    """le long de x"""
    rows=max(1,round(h/.24)); n=max(1,round(w/.62)); rh=h/rows; dd=max(1,round(d/.42))
    for j in range(rows):
        for e in range(dd):
            z=-d/2+d*(e+.5)/dd; hz=d/dd/2; k=(j%2)*.5; xs=[-w/2]+[-w/2+w*(i+k)/n for i in range(1 if k==0 else 0,n+(k==0)) if .02<(i+k)/n<.98]+[w/2]
            for a,b in zip(xs,xs[1:]):
                y=j*rh; o=.025*R(); _bag(g,a+.01,b-.01,y,y+rh*1.06,z-hz-.02+o,z+hz+.02-o)
def _bag(g,x0,x1,y0,y1,z0,z1):
    m,zc=(y0+y1)/2,(z0+z1)/2; hy,hz=(y1-y0)/2,(z1-z0)/2; ring=lambda x,k:[V((x,m+hy*k*b,zc+hz*k*a)) for a,b in((1,-.55),(1,.55),(.55,1),(-.55,1),(-1,.55),(-1,-.55))]; A,C,D=ring(x0,.62),ring(x0+(x1-x0)*.22,1),ring(x1-(x1-x0)*.22,1); E_=ring(x1,.62)
    for p,q in((A,C),(C,D),(D,E_)): [g.quad(p[i],q[i],q[i+1],p[i+1],'sandbag') for i in range(5)]
    g.fan(A,'sandbag'); g.fan(E_[::-1],'sandbag')
@piece('lits','Lits superposés','bunker',True)
def bunk(g,w=1.1,h=1.7,d=2.0,sign=None):
    """la tete au nord"""
    for y in(.34,1.18): g.box((-w/2+.04,y,-d/2+.04),(w/2-.04,y+.08,d/2-.04),'iron'); g.box((-w/2+.07,y+.08,-d/2+.08),(w/2-.07,y+.20,d/2-.08),'canvas','B'); g.box((-w/2+.05,y+.10,-d/2+d*.36),(w/2-.05,y+.235,d/2-.06),'blanket','B'); g.box((-w*.30,y+.20,-d/2+.12),(w*.30,y+.31,-d/2+.46),'pillow','B')
    [g.box((x-.035,0,z-.035),(x+.035,h,z+.035),'iron','B') for x in(-w/2+.04,w/2-.04) for z in(-d/2+.04,d/2-.04)]; [g.box((-w/2+.04,y,z-.02),(w/2-.04,y+.04,z+.02),'iron') for y in(1.62,1.44) for z in(-d/2+.04,d/2-.04)]
    g.box((-w*.36,0,d*.05),(w*.10,.30,d*.38),'olive','B'); g.box((-w/2,.62,-d/2+.0),(w/2,1.18,-d/2+.05),'canvas'); g.quad((-w/2,.52,d*.44),(-w/2,.52,-d*.42),(-w/2+.03,1.27,-d*.42),(-w/2+.03,1.27,d*.44),'blanket'); sign and g.poster(sign,'x',-w/2+.03,-1,0,1.12,.16,.02)
@piece('table','Table de cantine','bunker',True)
def table(g,w=1.6,h=.8,d=1.4):
    g.box((-w/2,h-.10,-d/2),(w/2,h,d/2),'wood'); [g.box((x-.04,0,z-.04),(x+.04,h-.1,z+.04),'iron','TB') for x in(-w/2+.10,w/2-.10) for z in(-d/2+.10,d/2-.10)]
    g.box((-.44,h,-.32),(.10,h+.012,.10),'cards','B')
    with g.on(kind='thin'):
        for x,z,m in((.5,-.3,'red'),(-.55,.42,'cream'),(.42,.45,'blue')): g.lathe((x,h,z),[(.045,0),(.05,.10)],m,7,cap='dark',caps=(0,1)); g.bar((x+.05,h+.03,z),(x+.09,h+.07,z),.01,m)
        g.lathe((.18,h,.28),[(.13,0),(.17,.03)],'tin',9,cap='beans'); g.lathe((.62,h,.08),[(.075,0),(.075,.20)],'beans',8,cap='tin')
@piece('tabouret','Tabouret','bunker')
def stool(g):
    with g.on(kind='thin'): g.lathe((0,.27,0),[(.17,0),(.17,.05)],'wood',8); [g.bar((.12*cos(a),0,.12*sin(a)),(.08*cos(a),.28,.08*sin(a)),.018,'iron') for a in(.8,2.4,3.9,5.5)]
@piece('armoires','Vestiaires','bunker',True)
def lockers(g,w=2.4,h=1.9,d=.7):
    """les portes au nord"""
    n=max(1,round(w/.6)); g.box((-w/2,0,-d/2+.03),(w/2,h,d/2),'olive','B')
    for i in range(n):
        a,b=-w/2+w*i/n+.02,-w/2+w*(i+1)/n-.02; g.box((a,.06,-d/2),(b,h-.05,-d/2+.04),'olive2' if i%2 else 'olive','S'); [g.box((a+.12,h-.30-k*.07,-d/2-.008),(b-.12,h-.27-k*.07,-d/2+.01),'black') for k in range(3)]; g.box((b-.10,h*.48,-d/2-.03),(b-.06,h*.56,-d/2),'steel')
    g.poster('photo','z',-d/2,-1,-w*.12,h*.60,.18,.012,tilt=4); 
@piece('etagere','Étagère de conserves','bunker',True)
def shelf(g,w=2.0,h=1.9,d=.6,full=.85):
    """ouverte au sud"""
    [g.box((x-.03,0,z-.03),(x+.03,h,z+.03),'iron','B') for x in(-w/2+.03,w/2-.03) for z in(-d/2+.03,d/2-.03)]; g.box((-w/2+.03,0,-d/2),(w/2-.03,h,-d/2+.025),'olive2'); n=4
    for j in range(n):
        y=.12+(h-.18)*j/(n-1); g.box((-w/2,y-.03,-d/2),(w/2,y,d/2),'plate')
        if j==n-1: continue
        x=-w/2+.16
        while x<w/2-.12:
            k=R(); 
            if k<full*.55: r=.085; q=.17+.05*(R()>.5); g.lathe((x,y,d*.10+.08*(R()-.5)),[(r,0),(r,q)],Q.choice(('beans','beans','tin','brass')),7,cap='tin',caps=(0,1)); x+=.20
            elif k<full: l=.22+.2*R(); g.box((x-.06,y,-d*.34),(x-.06+l,y+.16+.16*R(),d*.34),Q.choice(('ammo','canvas','cream','wood','olive')),'B'); x+=l+.05
            else: x+=.24
    g.box((-w/2+.0,0,-d/2+.02),(w/2,.09,d/2),'dark','B')
@piece('ratelier','Râtelier','bunker',True)
def rack(g,w=.6,h=1.9,d=3.0):
    """le dos a l'est : casques, gourdes, pelles"""
    g.box((w/2-.06,0,-d/2),(w/2,h,d/2),'wood'); [g.box((-w/2,y-.05,-d/2),(w/2,y,d/2),'wood') for y in(.42,1.02,h)]; [g.box((-w/2,0,z-.04),(w/2,h,z+.04),'wood','B') for z in(-d/2+.04,0,d/2-.04)]
    for i,z in enumerate((-1.1,-.62,.40,.95)): g.lathe((-.02,1.02,z),[(.20,0),(.19,.07),(.14,.16),(.02,.20)],'olive' if i!=2 else 'white',9,caps=(0,0)); g.lathe((-.02,.42,z+.12),[(.09,0),(.11,.08),(.11,.20),(.04,.26),(.04,.30)],'canvas' if i%2 else 'tin',8,cap='steel')
    [g.box((-.18,0,z),(.18,.30,z+.36),'dark','B') for z in(-1.3,.7)]; [g.bar((-w/2+.03,.05,z),(-w/2+.05,1.75,z+.05),.022,'wood') for z in(-.16,.16)]; g.lathe((-w/2+.05,.05,-.16),[(.10,0),(.10,.02)],'steel',4)
@piece('radio','Bureau radio','bunker',True)
def radio(g,w=2.0,h=1.0,d=.9):
    """le dos au sud"""
    g.box((-w/2,.66,-d/2),(w/2,.72,d/2),'wood'); [g.box((x-.04,0,z-.04),(x+.04,.66,z+.04),'iron','TB') for x in(-w/2+.06,w/2-.06) for z in(-d/2+.06,d/2-.06)]; g.box((w/2-.62,.06,-d/2+.04),(w/2-.12,.62,d/2-.05),'olive'); [g.box((w/2-.56,.12+i*.18,-d/2+.02),(w/2-.18,.26+i*.18,-d/2+.05),'olive2') for i in range(3)]
    g.box((-w/2,0,d/2-.06),(w/2,.66,d/2-.02),'dark'); g.box((-.72,.72,-.02),(.20,h+.04,d/2-.03),'olive'); g.box((.28,.72,.06),(.86,h-.02,d/2-.05),'olive2')
    with g.on(glow=.55): g.poster('scope','z',-.02,-1,-.26,.76,.24,.012); g.poster('dials','z',.06,-1,.57,.78,.16,.012)
    with g.on(kind='blink',glow=1.2): 
        for i in range(4): g.sway=i*.23; g.ball((.36+i*.13,h-.055,.055),.016,'bulbr' if i%2 else 'bulbg',5,4)
    with g.on(kind='thin'): g.chain([(-.75,.74,-.25),(-.62,.80,-.30),(-.5,.74,-.25)],[.05,.02,.05],'black',6); g.chain([(-.5,.74,-.22),(-.4,.73,-.1),(-.5,.80,.0)],.010,'black',4); g.quad((.1,.726,-.16),(.4,.726,-.12),(.36,.726,-.40),(.06,.726,-.42),'paper'); g.lathe((.72,.72,-.20),[(.045,0),(.05,.10)],'red',7,cap='dark')
@piece('generateur','Groupe électrogène','bunker',True)
def generator(g,w=1.2,h=1.5,d=2.4,sign='feed'):
    """le dos a l'est, le tableau a l'ouest"""
    g.box((-w/2,.0,-d/2),(w/2,.14,d/2),'iron','B'); g.box((-w/2+.05,.14,-d*.12),(w/2-.02,h-.16,d/2-.05),'olive','B'); g.lathe((-.02,h*.42,-d/2+.04),[(h*.24,0),(h*.29,.05),(h*.29,d*.34),(h*.24,d*.38)],'rust',9,'z'); [g.lathe((-.02,h*.42,-d/2+.14+i*.13),[(h*.32,0),(h*.32,.05)],'iron',9,'z') for i in range(4)]
    g.box((-w/2+.02,h-.16,-d*.14),(w/2,h-.02,d/2-.03),'olive2'); g.lathe((.1,h-.05,d*.28),[(.07,0),(.07,.05)],'iron',7); sign and g.poster(sign,'x',-w/2+.05,-1,d*.18,h*.24,.30,.012)
    with g.on(glow=.45): g.poster('dials','x',-w/2+.05,-1,d*.18,h*.60,.18,.012)
    with g.on(kind='blink',glow=1.4): 
        for i in range(3): g.sway=.1+i*.31; g.ball((-w/2+.045,h*.80,d*.08+i*.12),.03,('bulbr','bulbg','bulbg')[i],5,4)
    g.chain([(.1,h*.3,-d/2+.05),(.35,.12,-d/2-.02),(w/2,.06,-d*.3)],.04,'rubber',5)
@piece('fut','Fût','bunker',True)
def drum(g,r=.34,h=1.1,mat='olive'):
    g.lathe((0,0,0),[(r*.96,0),(r,.03),(r,h*.32),(r*1.05,h*.34),(r,h*.36),(r,h*.64),(r*1.05,h*.66),(r,h*.68),(r,h-.03),(r*.95,h)],mat,10,cap=mat,caps=(0,1)); g.lathe((r*.5,h,0),[(.05,0),(.05,.03)],'steel',6)
@piece('bidon','Jerrican','bunker')
def can(g,mat='olive'):
    with g.on(kind='thin'): g.box((-.17,0,-.08),(.17,.40,.08),mat,'B'); g.box((-.12,.40,-.02),(.10,.46,.02),mat); g.lathe((.13,.38,0),[(.035,0),(.035,.06)],'steel',6)
@piece('ventilation','Bouche d’aération','bunker',True)
def vent(g,w=1.2,h=.9,d=1.2):
    g.box((-w/2,0,-d/2),(w/2,h-.14,d/2),'concrete2','B'); g.box((-w/2-.05,h-.14,-d/2-.05),(w/2+.05,h,d/2+.05),'concrete',''); [g.box(*(((-w*.36,.18,s*d/2-.02),(w*.36,h-.24,s*d/2+.02)) if a else ((s*w/2-.02,.18,-d*.36),(s*w/2+.02,h-.24,d*.36))),'grate') for s in(-1,1) for a in(0,1)]
@piece('mat','Mât d’antenne','bunker')
def mast(g,h=3.4,flag=True,cross=True):
    g.bar((0,-.05,0),(0,h,0),.035,'steel',6); cross and [g.bar((-.5+i*.14,h*(.62+i*.12),0),(.5-i*.14,h*(.62+i*.12),0),.016,'steel') for i in range(3)]; [g.chain([(0,h*.8,0),(a*1.1,0,b*1.1)],.010,'cable',3,False) for a,b in((1,.5),(-.9,.7),(.1,-1))]
    with g.on(kind='blink',glow=2.0,sway=.6): g.ball((0,h+.05,0),.06,'bulbr',6,4)
    if flag:
        n=5; w,t=1.25,.72; y=h-.85
        for i in range(n):
            for j in range(2):
                a,b=.04+w*i/n,.04+w*(i+1)/n; c,e=y+t*j/2,y+t*(j+1)/2; X,Y=cell('flag'); uv=lambda u,v:((X+1+62*(u-.04)/w)/1024,1-(Y+63-62*(v-y)/t)/HIGH); q=[(a,c),(b,c),(b,e),(a,e)]
                with g.on(kind='cloth',sway=lambda p:max(0,(p.x-.04))*.9): g.face([(u,v,0) for u,v in q],[uv(*p) for p in q]); g.face([(u,v,0) for u,v in q[::-1]],[uv(*p) for p in q[::-1]])
@piece('linge','Corde à linge','bunker')
def laundry(g,l=5.2,sag=.10):
    """tendue le long de x, a y = 0 : deux calecons, une chemise, des chaussettes"""
    with g.on(kind='thin'): g.chain([(-l/2,0,0),(-l*.2,-sag*.8,0),(l*.2,-sag*.8,0),(l/2,0,0)],.012,'rope',3,False)
    sw=lambda p:max(0,-(p.y+.06))*1.1
    def sheet(P,mat):
        with g.on(kind='cloth',sway=sw): g.fan([(x,y,0) for x,y in P],mat); g.fan([(x,y,0) for x,y in P[::-1]],mat)
    y=-sag*.8
    for x,m in((-1.7,'cloth1'),(.9,'cloth2')): sheet([(x-.24,y-.24),(x-.02,y-.24),(x-.02,y-.44),(x-.26,y-.46)],m); sheet([(x+.02,y-.24),(x+.24,y-.24),(x+.26,y-.46),(x+.02,y-.44)],m); sheet([(x-.24,y-.24),(x+.24,y-.24),(x+.22,y),(x-.22,y)],m)
    x=-.4; sheet([(x-.24,y-.46),(x+.24,y-.46),(x+.24,y),(x-.24,y)],'cloth3'); sheet([(x-.42,y-.20),(x-.24,y-.12),(x-.24,y),(x-.36,y-.02)],'cloth3'); sheet([(x+.24,y-.12),(x+.42,y-.20),(x+.36,y-.02),(x+.24,y)],'cloth3')
    for x in(1.7,1.95): sheet([(x-.06,y-.30),(x+.12,y-.30),(x+.12,y-.22),(x+.04,y-.20),(x+.04,y),(x-.06,y)],'red')
@piece('lampe-cage','Lampe grillagée','bunker')
def lamp(g,glow=(2.2,1.75,1.15)):
    """au plafond, a y = 0"""
    with g.on(kind='thin'):
        g.lathe((0,-.05,0),[(.13,.05),(.13,0),(.10,-.03)],'iron',8,caps=(0,1))
        with g.on(glow=glow): g.ball((0,-.13,0),.085,'lamp',7,5)
        [g.chain([(.11*cos(a),-.05,.11*sin(a)),(.12*cos(a),-.17,.12*sin(a)),(0,-.25,0)],.009,'iron',3,False) for a in(0,1.57,3.14,4.71)]
@piece('herisson','Hérisson antichar','bunker',True)
def hedgehog(g,w=1.2,h=1.1,d=1.2):
    for a,b in(((-.5,0,-.5),(.5,1,.5)),((.5,0,-.5),(-.5,1,.5)),((-.5,.42,.5),(.5,.58,-.5))): a,b=V((a[0]*w*.92,a[1]*h,a[2]*d*.92)),V((b[0]*w*.92,b[1]*h,b[2]*d*.92)); g.bar(a,b,.065,'rust')
@piece('projecteur','Projecteur','bunker')
def floodlight(g): g.bar((0,-.05,0),(0,.42,0),.035,'iron'); g.lathe((0,.58,-.16),[(.10,0),(.20,.10),(.24,.30)],'olive',9,'z',cap='lens')
@piece('embrasure','Meurtrière','bunker')
def slit(g,w=4.0,h=.8,d=.4):
    """le cadre, dehors (z+) et dedans ; origine au milieu bas de la fente"""
    for s in(-1,1): z0,z1=sorted((s*(d/2-.02),s*(d/2+.09))); g.box((-w/2-.14,h,z0),(w/2+.14,h+.13,z1),'concrete'); g.box((-w/2-.14,-.12,z0),(w/2+.14,0,z1),'concrete'); [g.box((x-.07,0,z0),(x+.07,h,z1),'concrete','TB') for x in(-w/2-.07,w/2+.07)]
@piece('porte-blindee','Porte blindée ouverte','bunker')
def door(g,w=1.1,h=2.4):
    """rabattue a plat contre le mur (z = 0)"""
    g.box((-w/2,.06,.02),(w/2,h,.11),'olive'); [g.box((-w/2+.08,y,.11),(w/2-.08,y+.10,.135),'olive2') for y in(.35,1.2,2.05)]; g.lathe((w*.24,1.5,.11),[(.05,0),(.05,.03)],'steel',6,'z'); g.chain([(w*.24+.15*cos(2*pi*i/8),1.5+.15*sin(2*pi*i/8),.14) for i in range(9)],.016,'red',4,False); g.poster('exit','z',.11,1,-.08,1.75,.17,.02)
@piece('tuyau','Tuyaux de plafond','bunker')
def pipe(g,l=6,mat='rust'):
    with g.on(kind='thin'): g.lathe((-l/2,-.14,0),[(.06,0),(.06,l)],mat,7,'x'); g.lathe((-l/2,-.10,.16),[(.035,0),(.035,l)],'steel',6,'x'); [g.box((x-.03,-.22,-.09),(x+.03,.0,.22),'iron') for x in(-l*.42,-l*.14,l*.14,l*.42)]
@piece('ventilo','Ventilateur de plafond (en panne)','bunker')
def fan(g):
    with g.on(kind='thin'): g.bar((0,0,0),(0,-.28,0),.02,'iron'); g.lathe((0,-.38,0),[(.09,0),(.09,.10)],'brass',7); [g.slab([(.08*cos(a)-.07*sin(a),-.33,-.08*sin(a)-.07*cos(a)),(.08*cos(a)+.07*sin(a),-.31,-.08*sin(a)+.07*cos(a)),(.62*cos(a)+.08*sin(a),-.31,-.62*sin(a)+.08*cos(a)),(.62*cos(a)-.08*sin(a),-.33,-.62*sin(a)-.08*cos(a))],.015,'wood') for a in(.3,2.4,4.5)]
@piece('barbeles','Barbelés','bunker')
def wire(g,l=4):
    """hors de portee seulement : on ne les traverse pas"""
    [g.bar((x,-.2,0),(x,1.1,0),.035,'wood') for x in(-l/2,0,l/2)]; n=int(l*7)
    with g.on(kind='thin'): g.chain([(-l/2+l*i/n,.62+.34*sin(i*1.25),.30*cos(i*1.25)) for i in range(n+1)],.012,'steel',3,False)
@piece('carte-sable','Carte d’état-major en sable','bunker',True)
def sandmap(g,w=2,h=.9,d=1.4):
    """un bac a sable sur des treteaux : le ravin, l'arche, deux chateaux, des drapeaux, un petit seau"""
    g.box((-w/2,h-.24,-d/2),(w/2,h-.02,d/2),'wood','B'); g.box((-w/2+.06,h-.05,-d/2+.06),(w/2-.06,h-.01,d/2-.06),'khaki'); [g.box((x-.05,0,z-.05),(x+.05,h-.24,z+.05),'wood','TB') for x in(-w/2+.12,w/2-.12) for z in(-d/2+.12,d/2-.12)]; [g.box((-w/2+.1,.18,z-.03),(w/2-.1,.26,z+.03),'dark') for z in(-d/2+.12,d/2-.12)]
    g.poster('strategie','z',d/2,1,0,h-.235,.21,.012)
    with g.on(kind='thin'):
        for x,z,r,q in((-.62,-.3,.2,.17),(-.28,-.42,.15,.11),(.58,.3,.22,.2),(.2,-.34,.13,.14)): g.lathe((x,h-.02,z),[(r,0),(r*.62,q*.6),(r*.2,q)],'dirt',7)
        g.box((-.74,h-.02,.18),(-.42,h+.10,.42),'teal'); g.box((.48,h-.02,-.44),(.76,h+.09,-.22),'concrete'); g.slab([(-.36,h-.004,.12),(-.3,h-.004,.2),(.34,h-.004,.06),(.32,h-.004,-.03)],.004,'rust')
        for x,z,m in((-.58,.30,'violet'),(.62,-.33,'red'),(.0,.34,'blue'),(.58,.3,'red')): q=h+.09; g.bar((x,h-.02,z),(x,q+.24,z),.008,'black',4); g.slab([(x,q+.12,z),(x+.13,q+.17,z),(x,q+.23,z)],.006,m)
        g.lathe((.84,h-.01,.52),[(.055,0),(.075,.13)],'red',8,cap='khaki'); [g.box((x-.02,h-.02,z-.02),(x+.02,h+.07,z+.02),m) for x,z,m in((-.1,.02,'red'),(.02,.1,'red'),(.12,-.02,'blue'),(-.2,.3,'blue'),(.24,.38,'red'))]
@piece('distributeur','Distributeur de sable','bunker',True)
def vending(g,w=1.2,h=1.9,d=.8):
    g.box((-w/2,.08,-d/2),(w/2,h,d/2-.04),'red','B'); g.box((-w/2+.05,0,-d/2+.05),(w/2-.05,.08,d/2-.1),'black','TB'); g.box((-w/2,h-.42,d/2-.04),(w/2,h,d/2),'red'); g.box((-w/2,.08,d/2-.04),(w/2,.52,d/2),'red'); g.box((w*.2,.52,d/2-.04),(w/2,h-.42,d/2),'red'); g.box((-w/2,.52,d/2-.04),(-w/2+.06,h-.42,d/2),'red')
    with g.on(glow=.4): g.box((-w/2+.06,.52,d/2-.045),(w*.2,h-.42,d/2-.035),'cream'); g.poster('distrib','z',d/2,1,w*.35,.95,.34,.012)
    [g.box((-w/2+.06,.62+j*.29,d/2-.035),(w*.2,.64+j*.29,d/2-.005),'steel') for j in range(3)]
    with g.on(kind='thin'): [g.lathe((-w/2+.17+i*.18,.64+j*.29,d/2-.02),[(.055,0),(.055,.15)],('khaki','dirt','sandbag')[j],7,cap='tin') for i in range(4) for j in range(3)]; g.box((-w*.36,.2,d/2),(w*.12,.38,d/2+.012),'black'); g.box((w*.3,.7,d/2),(w*.42,.76,d/2+.02),'brass')
    g.box((-w/2+.05,h-.34,d/2),(w/2-.05,h-.08,d/2+.012),'orange')
    with g.on(kind='blink',glow=1.4,sway=.3): g.ball((w*.42,.86,d/2+.01),.022,'bulbg',5,4)
@piece('velo-dynamo','Vélo qui fait la lumière','bunker',True)
def bike(g,w=1.8,h=1.1,d=.8):
    """il regarde l'est ; relie a une ampoule"""
    g.box((-.8,0,-.24),(-.68,.06,.24),'iron'); g.box((.62,0,-.24),(.74,.06,.24),'iron'); g.bar((-.74,.05,0),(.68,.05,0),.035,'iron')
    g.chain([(.52+.31*cos(2*pi*i/12),.40+.31*sin(2*pi*i/12),0) for i in range(13)],.03,'rubber',5,False); [g.bar((.52-.28*cos(a),.40-.28*sin(a),0),(.52+.28*cos(a),.40+.28*sin(a),0),.01,'steel') for a in(0,1.05,2.1)]
    [g.bar(a,b,.03,'red') for a,b in(((.52,.40,0),(.40,.98,0)),((.44,.80,0),(-.10,.36,0)),((-.10,.36,0),(-.30,.86,0)),((-.27,.76,0),(.43,.84,0)),((-.10,.36,0),(-.72,.08,0)))]; g.bar((.40,.98,-.24),(.40,.98,.24),.022,'steel'); g.box((-.46,.86,-.10),(-.16,.93,.10),'black')
    with g.on(kind='thin'): g.lathe((-.10,.36,-.05),[(.11,0),(.11,.03)],'brass',10,'z',caps=(1,1)); [(g.bar((-.10,.36,s*.09),(-.10+s*.14,.36-s*.10,s*.09),.012,'steel'),g.box((-.16+s*.14,.33-s*.10,s*.09-.05+s*.05),(-.04+s*.14,.36-s*.10,s*.09+.05+s*.05),'black')) for s in(-1,1)]; g.chain([(.7,.2,.1),(.86,.1,.2),(.86,.5,.30),(.80,1.02,.32)],.012,'black',4,False)
    g.box((.60,.06,.06),(.84,.34,.34),'olive2'); g.box((.76,.34,.28),(.84,1.0,.36),'wood')
    with g.on(kind='thin',glow=(1.6,1.2,.6)): g.ball((.80,1.06,.32),.055,'lamp',7,5)
@piece('citerne','Citerne d’eau','bunker',True)
def tank(g,w=1.8,h=1.9,d=1.8):
    r=min(w,d)/2-.05; [g.box((x-.07,0,z-.07),(x+.07,.32,z+.07),'iron') for x in(-r*.68,r*.68) for z in(-r*.68,r*.68)]; g.lathe((0,.30,0),[(r*.9,0),(r,.06),(r,.7),(r*1.03,.74),(r,.78),(r,h-.52),(r*.8,h-.40),(.2,h-.34)],'blue',14,cap='steel',caps=(1,1)); g.lathe((0,h-.05,0),[(.16,0),(.16,.05)],'iron',8)
    g.lathe((r-.03,.52,0),[(.04,0),(.04,.16)],'brass',6,'x'); g.poster('eau','x',r,1,0,.95,.26,.03)
    with g.on(kind='thin'): g.lathe((r+.02,0,0),[(.13,0),(.16,.22)],'tin',8,cap='blue'); g.chain([(-r*.6,h-.2,-r*.6),(-r*.8,h+.4,-r*.8),(-r*.8,2.5,-r*.8)],.05,'steel',6,False)
@piece('chateaux','Concours de châteaux de sable','bunker',True)
def castles(g,w=2.6,h=.9,d=.8):
    """le dos au nord ; trois chateaux, un seul gagnant"""
    t=h-.16; g.box((-w/2,t-.06,-d/2),(w/2,t,d/2),'wood'); [g.box((x-.05,0,z-.05),(x+.05,t-.06,z+.05),'wood','TB') for x in(-w/2+.12,w/2-.12) for z in(-d/2+.1,d/2-.1)]; g.poster('concours','z',d/2,1,0,t-.42,.34,.012); g.box((-.66,t-.44,d/2-.02),(.66,t-.06,d/2),'wood')
    def tower(x,z,r,q,m='khaki',n=8): g.lathe((x,t,z),[(r*1.15,0),(r,.03),(r*.86,q)],m,n,cap=m); [g.box((x+r*.62*cos(a)-.02,t+q,z+r*.62*sin(a)-.02),(x+r*.62*cos(a)+.02,t+q+.04,z+r*.62*sin(a)+.02),m) for a in(0,1.57,3.14,4.71)]
    with g.on(kind='thin'):
        [tower(-.85+a,b,.09,.26) for a in(-.22,.22) for b in(-.2,.2)]; g.box((-1.05,t,-.18),(-.65,t+.16,.18),'khaki'); tower(-.85,0,.11,.42); g.bar((-.85,t+.42,0),(-.85,t+.66,0),.008,'black',4); g.slab([(-.85,t+.54,0),(-.70,t+.60,0),(-.85,t+.65,0)],.006,'red')
        tower(.05,-.05,.13,.20,'dirt'); tower(.28,.1,.08,.13,'dirt'); g.lathe((.95,t,0),[(.30,0),(.22,.05),(.05,.09)],'khaki',9); g.lathe((1.0,t+.05,.02),[(.055,0),(.075,.13)],'red',8,'x',caps=(0,1))
        g.poster('premier','z',.32,1,-.85,t+.0,.13,.012); g.poster('premier','z',.32,1,.12,t+.0,.13,.012); g.poster('premier','z',.32,1,.95,t+.0,.13,.012)
@piece('trou','Trou d’évasion, une cuillère à côté','bunker')
def hole(g):
    """au mur (z = 0), au ras du sol ; le tas de gravats devant"""
    P=[(.34*cos(a)*(1+.16*sin(a*5+1)),.40+.36*sin(a)*(1+.14*sin(a*3))) for a in[2*pi*i/11 for i in range(11)]]
    with g.on(kind='thin'):
        g.fan([(u,v,.012) for u,v in P],'black'); [g.slab([(P[i][0],P[i][1],.03),(P[i][0]*1.22,(P[i][1]-.4)*1.22+.4,.03),(P[(i+1)%11][0]*1.22,(P[(i+1)%11][1]-.4)*1.22+.4,.03),(P[(i+1)%11][0],P[(i+1)%11][1],.03)][::-1],.028,'concrete') for i in range(11)]
        [g.lathe((x,0,z),[(r,0),(r*.7,r*.6),(r*.2,r*.9)],'dirt',6) for x,z,r in((.42,.22,.17),(.18,.30,.12),(.62,.16,.10))]; g.bar((-.42,.02,.18),(-.30,.52,.03),.012,'steel',4); g.ball((-.29,.55,.03),.035,'steel',6,4)
    g.poster('trou','z',0,1,.02,1.0,.42,.012)
@piece('filet','Filet de camouflage au plafond','bunker')
def netting(g,w=5,d=3,sag=.42):
    """accroche a y = 0 par ses quatre coins"""
    n,m=6,4; Y=lambda i,j:-.05-sag*(.35+.65*sin(pi*i/n)*.9)*sin(pi*(j/m*.8+.1))-.06*((i*7+j*5)%3); P=[[(-w/2+w*i/n,Y(i,j),-d/2+d*j/m) for j in range(m+1)] for i in range(n+1)]
    with g.on(kind='thin'):
        for i in range(n):
            for j in range(m): q=(P[i][j],P[i+1][j],P[i+1][j+1],P[i][j+1]); g.quad(*q,'net'); g.quad(*q[::-1],'net')
        [g.chain([P[i][j],(P[i][j][0]*1.06,0,P[i][j][2]*1.08)],.012,'rope',3,False) for i in(0,n) for j in(0,m)]
@piece('tapis','Tapis de couvertures','bunker')
def rug(g,w=2.2,d=1.3):
    with g.on(kind='thin'): g.box((-w/2,0,-d/2),(w/2,.014,d/2),'blanket','B'); [g.box((s*w/2-.06,0,-d/2),(s*w/2+.06,.008,d/2),'cream','B') for s in(-1,1)]
# ---- les murs
def room(x,y,z):
    if 28.3<x<43.7 and -10.7<z<9.7 and -.05<y<3.25: return 'guard' if x<35.2 else 'dorm'
    if y<-.05: return 'cellar' if x>29 and z<8.2 else 'tunnel'
    return None
def matter(p,axis,sign):
    a=list(p); a[axis]+=sign*.12; x,y,z=p; r=room(*a)
    if axis==1 and sign>0: return 'floorc' if r else 'roofc'
    if axis==1: return 'inner' if r in('guard','dorm') else 'concrete2'
    if r in('guard','dorm'): return 'olive' if y<1.05 else 'inner'
    if r: return 'concrete2'
    return 'concrete2' if y<3.3 else 'concrete'
def shell(g):
    # la dalle du toit deborde ; angles ebreches ; le numero ; cadres des portes
    for lo,hi in(((27.87,3.30,-11.13),(44.13,3.58,-10.9)),((27.87,3.30,9.9),(44.13,3.58,10.13)),((27.87,3.30,-10.9),(28.1,3.58,6.3)),((43.9,3.30,-10.9),(44.13,3.58,9.9))): g.box(lo,hi,'concrete')
    [g.chain([(x,-.1,z),(x,3.32,z)],.23,'concrete',6) for x,z in((28.12,-10.88),(43.88,-10.88),(43.88,9.88),(28.12,9.88))]
    def frame(ax,c,a,b,h,y=0,deep=.4,mat='iron',sides=(-1,1),w=.13,out=.07):
        for s in sides:
            n0,n1=sorted((c+s*(deep/2-.02),c+s*(deep/2+out)))
            for u0,u1,v0,v1 in((a-w,a,y,y+h),(b,b+w,y,y+h),(a-w,b+w,y+h,y+h+w)): g.box(*(((n0,v0,u0),(n1,v1,u1)) if ax=='x' else ((u0,v0,n0),(u1,v1,n1))),mat)
    frame('x',28.2,-2,.4,2.6); frame('z',-10.8,38,40.2,2.6); frame('x',35.2,-7,-4.8,2.6,mat='olive2'); frame('x',35.2,5,7.2,2.6,mat='olive2'); frame('z',14.02,29.92,32.48,2.5,-3,.3,'concrete',(1,),.45,.24)
    for lo,hi in(((29.0,-3,13.7),(29.92,-.02,14.18)),((32.48,-3,13.7),(33.4,-.02,14.16)),((29.92,-.5,13.7),(32.48,-.02,14.18))): g.box(lo,hi,'concrete','BN')   # le mur dans la roche; frame('z',8,29.8,32.6,2.6,-3,.1,'olive2',(-1,))
    for z0,z1 in((-8.5,-4.5),(2.6,5.8)): put(g,'embrasure',28.2,1.1,(z0+z1)/2,90,w=z1-z0)
    # le bord de la tremie de l'escalier, le nez des dalles
    [g.box((35.6,-.02,z-.06),(40.6,.035,z+.06),'hazard','B') for z in(-.8,1.2)]; g.box((35.54,-.02,-.8),(35.66,.035,1.2),'hazard','B')
