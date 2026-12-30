"""L'avenue, les ruelles, les cours et les facades de Karaoke-cho. Tout se dessine comme au nord de l'avenue ; le sud est le meme terrain, retourne d'un demi-tour."""
import math,random
import atlas
from kit import piece,put,fit
pi=math.pi
U,VV,RF=3.4,6.8,10.2
def flat(g,x0,z0,x1,z1,y,mat,s=2.0): g.quad((x0,y,z1),(x1,y,z1),(x1,y,z0),(x0,y,z0),mat,s)
def face(g,n,x0,x1,y0,y1,z,glow=None,back=False):
    """une image debout qui regarde +z (ou -z)"""
    q=((x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)) if not back else ((x1,y0,z),(x0,y0,z),(x0,y1,z),(x1,y1,z))
    with g.on(glow=glow or g.glow): g.sign(*q,n)
def side(g,n,z0,z1,y0,y1,x,sg,glow=None):
    q=((x,y0,z1),(x,y0,z0),(x,y1,z0),(x,y1,z1)) if sg>0 else ((x,y0,z0),(x,y0,z1),(x,y1,z1),(x,y1,z0))
    with g.on(glow=glow or g.glow): g.sign(*q,n)
# ---- objets de la rue, a la mesure de leur bloc (w, h, d), face a +z
@piece('taxi','Taxi en maraude','rue',True)
def taxi(g,w,h,d,roof=.6):
    a,b=w/2,d/2; y=.3
    g.box((-a+.12,y,-b+.03),(a-.12,.62,b-.03),'taxi'); g.box((-a+.05,.62,-b),(a-.05,h-.03,b),'gold'); g.box((-a+.1,h-.03,-b+.05),(a-.1,h,b-.05),'taxi','B')
    for s in(-1,1): g.box((s*a-.06*(s>0),.32,-b+.05),(s*a+.06*(s<0),.55,b-.05),'chrome')
    for x in(-a+.8,a-.85):
        for z in(-b,b-.2): g.lathe((x,.34,z),[(.2,0),(.34,.02),(.34,.18),(.2,.2)],'rubber',10,'z',cap='chrome')
    c0,c1,H=-1.2,1.0,h+roof   # la cabine
    P=[(c0,h),(c1,h),(c1-.42,H),(c0+.32,H)]
    for z,o in((b-.05,1),(-b+.05,-1)):
        q=[(x,yy,z-o*.1*(yy>h)) for x,yy in P]; g.quad(*(q if o>0 else q[::-1]),'glass')
        for x,k in((c0+.0,.3),(-.12,0),(c1-.1,-.36)): g.quad(*([(x,h,z+o*.006),(x+.1,h,z+o*.006),(x+.1+k,H,z-o*.094),(x+k,H,z-o*.094)][::o]),'taxi')
    g.quad((c0,h,-b+.05),(c0,h,b-.05),(c0+.32,H,b-.15),(c0+.32,H,-b+.15),'glass'); g.quad((c1,h,b-.05),(c1,h,-b+.05),(c1-.42,H,-b+.15),(c1-.42,H,b-.15),'glass'); g.box((c0+.3,H-.02,-b+.13),(c1-.4,H+.03,b-.13),'taxi')
    with g.on(glow=1.2): g.box((-.25,H+.03,-.3),(-.05,H+.2,.3),'lit'); [g.box((-a-.012,.66,z-.18),(-a+.06,.8,z+.18),'neonw') for z in(-.58,.58)]
    with g.on(glow=.9): [g.box((a-.06,.66,z-.16),(a+.012,.8,z+.16),'neonr') for z in(-.6,.6)]
    side(g,'plaque',-.22,.22,.4,.6,-a-.075,-1,.3); side(g,'libre',-.3,.3,h+.04,h+.22,c0+.02,-1,.9)
@piece('camionnette','Camionnette de livraison','rue',True)
def van(g,w,h,d):
    """une petite camionnette carree ; l'avant est a -x"""
    a,b=w/2,d/2; g.box((-a+.1,.22,-b+.04),(a-.1,.42,b-.04),'black'); g.box((-a+.02,.4,-b),(a-.03,.98,b),'white'); g.box((-a+.3,.98,-b+.03),(a-.03,h-.06,b-.03),'white'); g.box((-a+.24,h-.06,-b+.01),(a-.01,h,b-.01),'navy')
    for s in(-1,1): g.box((s*a-.05*(s>0),.3,-b+.05),(s*a+.05*(s<0),.44,b-.05),'chrome')
    for x in(-a+.62,a-.68):
        for z in(-b-.01,b-.17): g.lathe((x,.3,z),[(.17,0),(.3,.02),(.3,.16),(.17,.18)],'rubber',10,'z',cap='chrome')
    g.quad((-a+.03,.98,-b+.06),(-a+.03,.98,b-.06),(-a+.28,h-.1,b-.1),(-a+.28,h-.1,-b+.1),'glass'); g.quad((a-.018,1.08,b-.16),(a-.018,1.08,-b+.16),(a-.018,h-.22,-b+.16),(a-.018,h-.22,b-.16),'glass')
    for z,k in((b-.022,False),(-b+.022,True)):
        q=lambda x0,x1,y0,y1:g.quad(*(((x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)) if not k else ((x1,y0,z),(x0,y0,z),(x0,y1,z),(x1,y1,z))),'glass')
        q(-a+.36,-a+.98,1.04,h-.2); face(g,'promo',-a+1.2,a-.25,1.05,1.62,z,.35,k)
    for z in(-b-.004,b-.008): g.box((-a+.1,.66,z),(a-.12,.78,z+.012),'navy')
    with g.on(glow=.7): [g.box((-a-.012,.62,z-.13),(-a+.05,.82,z+.13),'neonw') for z in(-b+.24,b-.24)]
    with g.on(glow=.7): [g.box((a-.06,.6,z-.07),(a+.0,.88,z+.07),'neonr') for z in(-b+.12,b-.12)]
    side(g,'plaque',-.2,.2,.45,.63,-a-.012,-1,.3); side(g,'plaque',-.2,.2,.45,.63,a-.012,1,.3)
@piece('distributeurs','Distributeurs de boissons','rue',True)
def vending(g,w,h,d):
    for i,(n,m) in enumerate((('distri1','red'),('distri2','white'))):
        x0=-w/2+i*w/2+.02; x1=x0+w/2-.04; g.box((x0,.06,-d/2),(x1,h,d/2-.03),m); g.box((x0+.05,0,-d/2+.05),(x1-.05,.06,d/2-.08),'black')
        face(g,n,x0+.03,x1-.03,.1,h-.05,d/2-.02,1.15); g.box((x0,h-.05,d/2-.04),(x1,h,d/2+.02),m)
@piece('cordon','Cordon de police','rue')
def cordon(g):
    """en travers de l'avenue, le long de z, face a +x : des rubans d'un mur a l'autre, et derriere, l'enquete"""
    Z=(-4.95,-3.05,-1.0,1.05,3.1,4.95)
    def tape(x,ya,yb,sag=.05):
        P=[(z,ya+(yb-ya)*i/5-sag*(i%2)) for i,z in enumerate(Z)]
        for (a,u),(b,v) in zip(P,P[1:]):
            for s in(1,-1):
                p,q_=((b,v),(a,u)) if s>0 else ((a,u),(b,v)); g.sign((x+s*.004,p[1],p[0]),(x+s*.004,q_[1],q_[0]),(x+s*.004,q_[1]+.15,q_[0]),(x+s*.004,p[1]+.15,p[0]),'cordon')
    with g.on(glow=.5): tape(0,.92,.92); tape(.02,.48,.5,.03); tape(-.03,.3,1.18,0); tape(-.05,1.2,.28,.02)
    for z in Z[1:5]: g.lathe((-.06,0,z),[(.2,0),(.2,.05),(.05,.08)],'black',8); [g.lathe((-.06,.08+k*.24,z),[(.035,0),(.035,.24)],('red','white')[k%2],6) for k in range(5)]
    # la victime etait une pieuvre : le trait de craie, les indices, et la voiture de la ronde
    g.sign((-1.4,.012,1.5),(-1.4,.012,-1.1),(-4.0,.012,-1.1),(-4.0,.012,1.5),'craie')
    for x,z,n in((-1.7,2.3,1),(-3.2,-1.9,2),(-4.6,1.9,3)):
        for s in(1,-1): a,b=(z+.13,z-.13) if s>0 else (z-.13,z+.13); g.sign((x+s*.1,.012,a),(x+s*.1,.012,b),(x,.3,b),(x,.3,a),'indice%d'%n)
        [g.fan([(x-.1,.012,z+s*.13),(x+.1,.012,z+s*.13),(x,.3,z+s*.13)][::s],'yellow') for s in(1,-1)]
    with g.move(-8.2,0,.4,78): patrol(g)
def patrol(g):
    for x in(-1.35,1.35):
        for s in(1,-1): g.lathe((x,.32,s*.86-.09),[(.32,0),(.32,.18)],'rubber',10,'z')
    g.box((-2.2,.28,-.88),(2.2,.62,.88),'black'); g.box((-2.2,.62,-.88),(2.2,.86,.88),'white'); g.box((-1.25,.86,-.8),(1.1,1.42,.8),'glass'); g.box((-1.1,1.42,-.76),(.95,1.48,.76),'white')
    for s in(1,-1): face(g,'ronde',-.75,.75,.32,.8,s*.892,.5,s<0)
    with g.on(glow=1.5): g.box((-.2,1.48,-.6),(.05,1.62,.6),'neonr'); [g.box((x-.02,.6,z-.18),(x+.02,.76,z+.18),m) for x,m in((2.2,'lit'),(-2.2,'neonr')) for z in(-.62,.62)]
# ---- devant les boutiques. n : la variante, dans l'ordre ou karaoke.ts les pose
CLOTHS=set(); FREE={}   # (les tissus partent dans un maillage a part, que le vent anime : FREE dit la liberte de chaque sommet)
def drape(g,name,a,b,rows,tall,ds,glow=.55):
    """un tissu tenu par le haut, de a vers b, vu des deux cotes ; ds : l'ecart entre ses deux faces"""
    x,y,w,h=atlas.SIGNS[name]; e=.3
    with g.on(glow=glow):
        for s in(1,-1):
            p,q_=(a,b) if s>0 else (b,a)
            for j in range(rows):
                u0,u1=j/rows,(j+1)/rows; n=len(g.v); at=lambda c,u:(c[0]+s*ds[0],c[1]-tall*u,c[2]+s*ds[1])
                g.face([at(p,u1),at(q_,u1),at(q_,u0),at(p,u0)],[((x+i)/1024,1-(y+v)/atlas.HIGH) for i,v in((e,e+(h-2*e)*u1),(w-e,e+(h-2*e)*u1),(w-e,e+(h-2*e)*u0),(e,e+(h-2*e)*u0))])
                CLOTHS.add(g.f[-1]); FREE.update({n:u1,n+1:u1,n+2:u0,n+3:u0})
@piece('menu','Menu lumineux sur pied','rue',True)
def lightbox(g,w,h,d,n=0):
    """il se lit en marchant le long du trottoir : une image de chaque cote"""
    m=('red','purple','blue')[n]; g.box((-w/2,0,-d/2+.04),(w/2,.09,d/2-.04),'iron'); g.box((-.07,.09,-.2),(.07,.32,.2),'iron'); g.box((-w/2+.1,.3,-d/2),(w/2-.1,h,d/2),m)
    for s in(1,-1): side(g,'menu%d'%(n+1),-d/2+.09,d/2-.09,.38,h-.09,s*(w/2-.092),s,1.05)
    with g.on(glow=1.5):   # les ampoules, tout autour
        P=[(-d/2+.045+(d-.09)*i/6,y) for i in range(7) for y in(.34,h-.045)]+[(z,.34+(h-.385)*j/10) for j in range(1,10) for z in(-d/2+.045,d/2-.045)]
        for i,(z,y) in enumerate(P):
            for s in(1,-1): x=s*(w/2-.1); g.box((min(x,x+s*.035),y-.02,z-.02),(max(x,x+s*.035),y+.02,z+.02),('lit','neony')[i%2],'W' if s>0 else 'E')
@piece('totem','Colonne des étages','rue',True)
def floors(g,w,h,d,n=0): g.box((-w/2,0,-d/2),(w/2,.12,d/2),'iron'); g.box((-w/2+.02,.12,-d/2+.02),(w/2-.02,h,d/2-.02),'black'); face(g,'totem%d'%(1+n),-w/2+.04,w/2-.04,.3,h-.05,d/2-.012,1.0); [side(g,'totem%d'%(1+n),-d/2+.04,d/2-.04,.3,h-.05,s*(w/2-.012),s,1.0) for s in(1,-1)]
@piece('chevalet','Chevalet du jour','rue',True)
def easel(g,w,h,d,n=0):
    for s in(1,-1):   # deux ardoises appuyees l'une sur l'autre
        x0,x1=s*w/2,s*.03; Q=[(x0,0,s*d/2),(x0,0,-s*d/2),(x1,h,-s*d/2),(x1,h,s*d/2)]; g.quad(*Q,'wood'); g.quad(*Q[::-1],'wood'); o=.012*s; L=lambda u,v:(x0+(x1-x0)*v+o,h*v+.004,s*d/2-s*d*u); g.sign(L(.08,.12),L(.92,.12),L(.92,.95),L(.08,.95),'ardoise%d'%(1+n))
    g.box((-.05,h-.03,-d/2),(.05,h,d/2),'wood')
@piece('nobori','Bannière de boutique','rue',True)
def flag(g,w,h,d,n=0):
    z=d/2-.17; g.box((-w/2,0,z-.17),(w/2,.24,z+.17),'concrete2'); g.box((-w/2+.03,.24,z-.14),(w/2-.03,.3,z+.14),'black'); g.bar((0,.3,z),(0,h,z),.022,'white'); g.bar((0,h-.06,z+.03),(0,h-.06,-d/2+.02),.014,'white')
    drape(g,'nobori%d'%(1+n),(0,h-.07,z-.03),(0,h-.07,-d/2+.03),8,2.1,(.006,0))
@piece('lampadaire','Lampadaire à fanions','rue',True)
def lamppost(g,w,h,d):
    g.lathe((0,0,0),[(w/2,0),(w/2,.5),(.1,.6),(.075,.75),(.06,h-.95)],'iron',8); g.lathe((0,.55,0),[(.125,0),(.125,.05)],'gold',8,caps=(0,1))
    with g.on(glow=1.5): g.lathe((0,h-.95,0),[(.13,0),(.13,.85)],'neonw',8)
    g.lathe((0,h-.1,0),[(.16,0),(.16,.06),(.05,.1)],'iron',8); g.lathe((0,h-1.0,0),[(.16,0),(.16,.05)],'iron',8); g.bar((0,h-1.12,-.86),(0,h-1.12,.86),.02,'iron')
    drape(g,'fanion1',(0,h-1.14,.82),(0,h-1.14,.12),4,1.35,(.006,0),.65); drape(g,'fanion2',(0,h-1.14,-.12),(0,h-1.14,-.82),4,1.35,(.006,0),.65)
@piece('vitrine','Vitrine de faux plats','rue',True)
def dishes(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,.3,d/2),'woodr'); g.box((-w/2,.3,-d/2),(w/2,h,-d/2+.05),'cream'); [g.box((x-.025,.3,-d/2),(x+.025,h,d/2),'woodr') for x in(-w/2+.025,w/2-.025)]; g.box((-w/2,h-.05,-d/2),(w/2,h,d/2),'woodr')
    with g.on(glow=.75):
        g.box((-w/2+.05,.62,-d/2+.05),(w/2-.05,.645,d/2-.09),'white')
        for j,y in enumerate((.3,.645)):
            for i in range(5):
                with g.move(-w/2+.21+i*(w-.42)/4,y,.0+.03*(i%2),0,.95): plate(g,(i*3+j)%4)
    with g.on(glow=1.4): g.box((-w/2+.06,h-.075,d/2-.08),(w/2-.06,h-.05,d/2-.04),'lit')
def plate(g,k):
    """un faux plat, pose a l'origine"""
    if k==0: g.box((-.12,0,-.07),(.12,.025,.07),'wood'); [(g.box((x-.045,.025,-.045),(x+.045,.065,.045),'white'),g.box((x-.05,.065,-.05),(x+.05,.09,.05),m)) for x,m in((-.06,'orange'),(.06,'red'))]
    elif k==1: g.slab([(-.1,0,.045),(.1,0,.045),(0,.19,.045)],.09,'white'); g.box((-.045,0,-.05),(.045,.08,.052),'black')
    elif k==2: g.lathe((0,0,0),[(.06,0),(.125,.09)],'red',9,cap='orange'); g.box((-.05,.088,-.05),(.0,.1,.0),'white'); g.box((.02,.088,-.02),(.07,.1,.05),'green'); g.box((-.02,.085,.0),(.04,.16,.012),'black')
    else: [g.ball((x,.055+.085*i,0),.05,m,7,5) for i,(x,m) in enumerate(((0,'green'),(0,'white'),(0,'pink')))]; g.bar((0,.0,0),(0,.34,0),.009,'wood')
@piece('chat-bonheur','Chat porte-bonheur géant','rue',True)
def lucky(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,.24,d/2),'red'); g.box((-w/2+.04,.24,-d/2+.04),(w/2-.04,.28,d/2-.04),'gold')
    with g.on(glow=.3):
        g.lathe((0,.28,-.03),[(.36,0),(.42,.2),(.38,.55),(.3,.8)],'foam',10); [g.ball((x,.36,.24),.14,'foam',7,5,.7) for x in(-.2,.2)]
        g.lathe((0,1.05,-.03),[(.32,0),(.325,.07)],'red',10,caps=(0,0)); g.ball((0,1.05,.3),.07,'gold',7,5); H=[(.2,0),(.36,.08),(.4,.25),(.36,.44),(.2,.54)]; g.lathe((0,1.12,-.02),H,'foam',10); smile(g,H)
        for s in(1,-1):
            T=[(s*.34,1.5,.02),(s*.12,1.64,.02),(s*.27,h,.02)]; T=T if s<0 else T[::-1]; g.slab(T,.1,'foam'); K=[tuple(sum(p[i] for p in T)/3+(q_[i]-sum(p[i] for p in T)/3)*.55+(.006 if i==2 else 0) for i in range(3)) for q_ in T]; g.fan(K,'pink')
        g.lathe((.37,.55,.14),[(.09,0),(.1,.2),(.1,.32)],'foam',7); face(g,'koban',-.13,.17,.42,.92,.4,.7); g.box((-.14,.41,.33),(.18,.93,.396),'gold')
def smile(g,H):
    """le visage, en relief : chaque trait suit les facettes de la tete (dix cotes, une face devant)"""
    def on(x,y,out=.006):
        h=min(max(y-1.12,0),.539); (r0,a),(r1,b)=next((p,q) for p,q in zip(H,H[1:]) if p[1]<=h<=q[1]); r=r0+(r1-r0)*(h-a)/(b-a); return (x,y,-.02+.951*r-max(0,abs(x)-.309*r)*.726+out)
    line=lambda P,r=.011,m='black':g.chain([on(*p) for p in P],r,m,4)
    for s in(1,-1):
        line([(s*(.15+.055*math.cos(math.pi*i/6)),1.415+.045*math.sin(math.pi*i/6)) for i in range(7)],.013)   # les yeux ravis
        line([(0,1.33),(s*.02,1.305),(s*.05,1.298),(s*.078,1.318)])   # la bouche
        for j,(y,t) in enumerate(((1.345,.012),(1.3,-.012))): a=on(s*.25,y); b=on(s*.37,y+t,.03); g.bar(a,b,.006,'black')   # les moustaches
        c=[on(s*.215+.036*math.cos(math.pi*i/4),1.348+.026*math.sin(math.pi*i/4),.004) for i in range(8)]; g.fan(c,'pink')   # les joues
    n=on(0,1.352); g.ball((0,n[1],n[2]-.004),.026,'pink',6,4,.75)
def paw(g):
    """la patte qui salue : son epaule a l'origine (render/lucky-cat.ts)"""
    g.ball((0,0,0),.11,'foam',8,6); g.chain(((0,0,0),(-.1,.24,0),(-.19,.52,.01)),(.105,.1,.098),'foam',8); g.ball((-.2,.56,.02),.135,'foam',8,6); [g.ball((-.2+x,.58+y,.142),.024,'pink',6,4) for x,y in((-.055,.0),(0,.022),(.055,.0))]; g.ball((-.2,.525,.143),.036,'pink',6,4,.75)
@piece('bac','Bac à plantes','rue',True)
def planter(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,.5,d/2),'tilec'); g.box((-w/2+.07,.5,-d/2+.07),(w/2-.07,.51,d/2-.07),'soil','B'); q=random.Random(4)
    for i in range(6): x=-w/2+.2+(w-.4)*i/5; g.ball((x,.66+.05*q.random(),(q.random()-.5)*.2),.24+.05*q.random(),'leaf',7,4)
    [g.ball((-w/2+.3+(w-.6)*i/4,.84,.14*(-1)**i),.06,('pink','white')[i%2],5,3) for i in range(5)]
@piece('pilier','Pilier du portique','rue',True)
def pillar(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,.5,d/2),'stone'); g.box((-w/2+.08,.5,-d/2+.08),(w/2-.08,h,d/2-.08),'red'); [g.box((-w/2+.03,y,-d/2+.03),(w/2-.03,y+.1,d/2-.03),'gold') for y in(1.2,h-.5)]
    with g.on(glow=1.1): [g.box((x-.03,1.4,z-.03),(x+.03,h-.6,z+.03),'neony') for x in(-w/2+.08,w/2-.08) for z in(-d/2+.08,d/2-.08)]
@piece('casiers','Casiers de bouteilles','ruelles',True)
def crates(g,w,h,d):
    nx,nz,ny=max(1,round(w/.55)),max(1,round(d/.5)),max(1,round(h/.4))
    for i in range(nx):
        for k in range(nz):
            for j in range(ny): x=-w/2+w*i/nx; z=-d/2+d*k/nz; m=('crateb','cratey','crateb')[(i*2+j+k)%3]; g.box((x+.02,h*j/ny,z+.02),(x+w/nx-.02,h*(j+1)/ny-.03,z+d/nz-.02),m,'B' if j else 'B')
            for a in(.3,.7): g.lathe((x+w/nx*a,h-.08,z+d/nz*.5),[(.05,0),(.05,.08),(.02,.14)],'green',5)
@piece('benne','Conteneur à ordures','ruelles',True)
def skip(g,w,h,d):
    g.box((-w/2+.04,.12,-d/2+.04),(w/2-.04,h-.14,d/2-.04),'blue'); g.box((-w/2,h-.14,-d/2),(w/2,h-.06,d/2),'navy'); g.box((-w/2+.03,h-.06,-d/2+.03),(-.03,h,d/2-.03),'grey'); g.box((.03,h-.06,-d/2+.03),(w/2-.03,h,d/2-.03),'grey')
    for x in(-w/2+.2,w/2-.2): [g.box((x-.06,0,z-.05),(x+.06,.12,z+.05),'rubber') for z in(-d/2+.2,d/2-.2)]
    for i in range(1,5): x=-w/2+w*i/5; g.box((x-.03,.12,d/2-.04),(x+.03,h-.14,d/2),'navy')
@piece('echoppe','Échoppe de brochettes et de bouillon','ruelles',True)
def stall(g,w,h,d):
    """le comptoir regarde l'avenue ; le toit deborde"""
    g.box((-w/2+.05,0,-d/2),(w/2-.05,.95,d/2-.25),'woodr'); g.box((-w/2,.95,-d/2),(w/2,1.02,d/2-.1),'wood'); g.box((-w/2+.08,1.02,-d/2),(w/2-.08,h-.3,d/2-.45),'dark'); face(g,'bouteilles',-w/2+.12,w/2-.12,1.05,h-.75,d/2-.445,.9)
    for x in(-w/2+.05,w/2-.15): g.box((x,1.02,-d/2+.08),(x+.1,h-.3,-d/2+.2),'dark'); g.box((x,1.02,d/2-.3),(x+.1,h-.3,d/2-.2),'dark')
    g.box((-w/2,h-.3,-d/2),(w/2,h-.22,d/2),'awnr'); g.box((-w/2,h-.22,-d/2),(w/2,h,d/2-.1),'corrug'); [g.lathe((x,1.02,d/2-.27),[(.13,0),(.15,.14)],'steel',8,cap='orange') for x in(-.5,.25)]; [g.lathe((.7+.12*i,1.02,d/2-.25),[(.045,0),(.05,.12),(.02,.2)],'red' if i else 'gold',6) for i in range(2)]
    face(g,'echoppe',-w/2+.3,w/2-.3,h-.72,h-.33,d/2-.16,1.0); face(g,'menu',-w/2+.12,-w/2+.5,.3,.85,d/2-.24,.35)
    with g.on(glow=1.3): g.box((-.7,h-.36,-.2),(.7,h-.31,-.1),'lit')
@piece('kiosque','Kiosque à journaux','rue',True)
def kiosk(g,w,h,d):
    g.box((-w/2+.06,0,-d/2+.06),(w/2-.06,h-.3,d/2-.06),'green'); g.box((-w/2,h-.3,-d/2),(w/2,h-.22,d/2),'awng'); g.box((-w/2+.05,h-.22,-d/2+.05),(w/2-.05,h,d/2-.05),'corrugb')
    for b in(False,True): z=(d/2-.05)*(-1 if b else 1); face(g,'kiosque',-w/2+.15,w/2-.15,h-.62,h-.32,z,1.1,b); face(g,'revues',-w/2+.15,w/2-.15,.75,1.65,z,.75,b); face(g,'revues',-w/2+.15,w/2-.15,.1,.7,z,.3,b)
    for s in(-1,1): side(g,'nonaff',-.4,.4,1.3,1.68,s*(w/2-.05),s,.3); side(g,'concert',-.33,.33,.35,1.2,s*(w/2-.05),s,.3)
# ---- toits
@piece('clim','Groupe de climatisation','toits',True)
def cooler(g,w,h,d):
    g.box((-w/2+.03,.1,-d/2+.03),(w/2-.03,h-.04,d/2-.03),'metal'); g.box((-w/2,h-.04,-d/2),(w/2,h,d/2),'steel'); [g.box((x-.06,0,-d/2+.05),(x+.06,.1,d/2-.05),'iron') for x in(-w/2+.2,w/2-.2)]
    n=max(1,round(w/1.1)); [face(g,'clim',-w/2+w*i/n+.08,-w/2+w*(i+1)/n-.08,.2,h-.12,z,None,b) for i in range(n) for z,b in((d/2-.02,False),(-d/2+.02,True))]; [side(g,'clim',-d/2+.1,d/2-.1,.2,h-.12,s*(w/2-.02),s) for s in(-1,1)]
@piece('citerne','Citerne d’eau','toits',True)
def tank(g,w,h,d):
    r=min(w,d)/2; [g.box((x-.07,0,z-.07),(x+.07,.35,z+.07),'iron') for x in(-r*.7,r*.7) for z in(-r*.7,r*.7)]; g.lathe((0,.3,0),[(r*.96,0),(r,.1),(r,h-.6),(r*.9,h-.4),(r*.3,h-.3)],'cream',12); [g.lathe((0,y,0),[(r+.02,0),(r+.02,.07)],'steel',12,caps=(0,0)) for y in(.75,1.3)]
    for i in range(5): g.box((-.16,.4+i*.28,r),(.16,.44+i*.28,r+.05),'iron')
@piece('cheminee','Conduit de cuisine','toits',True)
def flue(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,h-.35,d/2),'duct'); g.box((-w/2+.12,h-.35,-d/2+.12),(w/2-.12,h-.12,d/2-.12),'vent'); g.box((-w/2-.04,h-.12,-d/2-.04),(w/2+.04,h,d/2+.04),'metal')
@piece('panneau','Panneau publicitaire à louer','toits',True)
def hoarding(g,w,h,d):
    g.box((-w/2,.25,-d/2+.15),(w/2,h,d/2-.15),'iron'); face(g,'panneau',-w/2+.05,w/2-.05,.3,h-.05,d/2-.14,.9); face(g,'panneau',-w/2+.05,w/2-.05,.3,h-.05,-d/2+.14,.9,True); [g.box((x-.08,0,-d/2),(x+.08,.25,d/2),'steel') for x in(-w/2+.3,0,w/2-.3)]
@piece('fourneau','Fourneau géant du monstre','toits',True)
def stove(g,w,h,d):
    g.box((-w/2,0,-d/2),(w/2,h-.12,d/2),'octob'); g.box((-w/2,h-.12,-d/2),(w/2,h,d/2),'gold')
    for k in range(4):
        x=-w/2+w*(k+.5)/4
        for z,b in((d/2+.015,False),(-d/2-.015,True)):
            with g.on(glow=1.2): q=((x-.45,.2,z),(x+.45,.2,z),(x+.45,.65,z),(x-.45,.65,z)); g.quad(*(q if not b else(q[1],q[0],q[3],q[2])),'orange')
            [g.box((x-.4+.2*i-.02,.18,min(z,z*1.02)),(x-.4+.2*i+.02,.67,max(z,z*1.02)),'black') for i in range(5)]
@piece('pieuvre','La pieuvre-bouilloire','toits',True)
def octopus(g,w,h,d):
    """le ventre est la bouilloire ; le bec verseur regarde l'avenue ; les tentacules se tiennent au fourneau"""
    r=min(w,d)/2; k=w/d
    with g.move(): 
        prof=[(r*.72,0),(r*.96,.35),(r*1.02,.9),(r*.98,1.45),(r*.8,1.95),(r*.5,2.3),(r*.44,2.36)]; n=14
        P=lambda i,t:(prof[i][0]*k*math.cos(t),prof[i][1],-prof[i][0]*math.sin(t))
        for i in range(len(prof)-1):
            for j in range(n): a,b=2*pi*j/n,2*pi*(j+1)/n; g.quad(P(i,a),P(i,b),P(i+1,b),P(i+1,a),'octo' if i else 'octob',4)
        g.lathe((0,2.34,0),[(r*.55,0),(r*.5,.12),(r*.3,.24),(.1,.3),(.16,.42),(.05,h-2.36)],'gold',10)
        g.lathe((0,1.62,0),[(r*1.0,0),(r*.98,.14)],'white',14,caps=(0,0))   # le bandeau
        g.chain(((-r*1.0,1.5,-.2),(-r*1.0,2.3,-.2),(-r*.6,2.95,-.2),(r*.6,2.95,-.2),(r*1.0,2.3,-.2),(r*1.0,1.5,-.2)),.07,'black',5)
        g.chain(((0,.75,r*.85),(0,.8,r*1.2),(0,1.02,r*1.38),(0,1.1,r*1.5)),(.34,.27,.24,.3),'octob',9); g.lathe((0,1.1,r*1.49),[(.3,0),(.33,.08)],'gold',9,'z',cap='black')
    for s in(-1,1):
        with g.move(s*r*.62,1.28,r*.82,s*14,1,-10): g.lathe((0,0,0),[(.42,0),(.42,.1),(.36,.16)],'gold',12,'z',cap='white'); face(g,'oeil',-.34,.34,-.34,.34,.165,1.0)
        with g.move(s*r*.62,1.8,r*.78,0,1,0,s*-16): g.box((-.38,0,0),(.38,.09,.14),'black')
    for i in range(8):
        a=pi/8+i*pi/4; c,s_=math.cos(a),-math.sin(a); X,Z=min(1,1)*c*r*k,s_*r; ex,ez=c*w*.62,s_*d*.52
        pts=[(X*.7,.35,Z*.7),(X*1.05,.42,Z*1.05),(ex,.3,ez),(ex*1.06,.02,ez*1.02),(ex*1.02+.25*(-1)**i,.16,ez*1.0),(ex*1.0+.3*(-1)**i,.42,ez*.98)]; g.chain(pts,(.32,.28,.21,.16,.11,.04),'octo',7)
        [g.ball((X*1.05+(ex-X*1.05)*t,.26-.1*t,Z*1.05+(ez-Z*1.05)*t),.08,'sucker',5,3) for t in(.3,.7)]
# ---- petites choses hors d'atteinte
@piece('lanterne','Lanterne de papier','ruelles')
def lantern(g,n=1):
    g.lathe((0,-.02,0),[(.09,0),(.09,.04)],'black',7)
    with g.on(glow=1.1): g.lathe((0,-.5,0),[(.1,0),(.19,.12),(.2,.25),(.18,.38),(.1,.48)],'neonr' if n!=2 else 'lit',8,caps=(0,0))
    [face(g,'lant%d'%n,-.13,.13,-.43,-.09,.203*(1 if not b else -1),1.0,b) for b in(False,True)]; g.lathe((0,-.54,0),[(.08,0),(.08,.04)],'black',7)
@piece('clim-mur','Climatiseur de façade','facades')
def wallbox(g): g.box((-.42,0,0),(.42,.6,.32),'cream'); face(g,'clim',-.4,.4,.02,.58,.325); g.box((-.3,-.08,0),(-.24,0,.3),'iron'); g.box((.24,-.08,0),(.3,0,.3),'iron'); g.chain(((.42,.3,.12),(.52,.2,.08),(.52,-.9,.05)),.03,'white',4)
@piece('auvent','Auvent rayé','facades')
def awning(g,w,mat='awnr',d=.95): a=w/2; g.quad((-a,-.32,d),(a,-.32,d),(a,0,0),(-a,0,0),mat); g.quad((-a,0,-.0),(a,0,0),(a,-.36,d),(-a,-.36,d),'dark'); g.quad((-a,-.5,d+.002),(a,-.5,d+.002),(a,-.32,d+.002),(-a,-.32,d+.002),mat); g.quad((a,-.5,d-.004),(-a,-.5,d-.004),(-a,-.32,d-.004),(a,-.32,d-.004),mat)
@piece('cones','Cônes de chantier','rue')
def cone(g): g.box((-.17,0,-.17),(.17,.03,.17),'orange'); g.lathe((0,.03,0),[(.12,0),(.085,.2,),(.03,.5)],'orange',8); g.lathe((0,.22,0),[(.088,0),(.068,.11)],'white',8,caps=(0,0))
@piece('antenne','Antenne râteau','toits')
def aerial(g): g.bar((0,0,0),(0,2.2,0),.025,'steel'); g.bar((-.5,2.0,0),(.5,2.0,0),.015,'steel'); [g.bar((x,2.0,-.3),(x,2.0,.3),.012,'steel') for x in(-.45,-.2,.05,.3)]
def frame(g,x0,x1,y0,y1,z,mat,w=.1,out=.07,sill=True):
    """le cadre d'une ouverture, sur une facade qui regarde +z"""
    g.box((x0-w,y0,z-.01),(x0,y1,z+out),mat,'NB'); g.box((x1,y0,z-.01),(x1+w,y1,z+out),mat,'NB'); g.box((x0-w-.03,y1,z-.01),(x1+w+.03,y1+w,z+out+.02),mat,'N')
    if sill: g.box((x0-w-.03,y0-.09,z-.01),(x1+w+.03,y0,z+out+.05),mat,'N')
def window(g,q,x,y,z,w=1.5,h=1.3,back=False,n=None):
    n=n or q.choice(('f1','f2','f3','f3','f4','f5','f6','f6')); face(g,n,x-w/2,x+w/2,y,y+h,z,.05 if n in('f3','f6') else .95,back)
def build(E):
    g=E['g']; D=E['DATA']; q=random.Random(8); clear=E['clear']; thing=E['thing']
    # ---- les objets, un modele par bloc
    pairs={(round(b['min'][0]+1,2),b['min'][2]):b for b in D['things'] if b['kind']=='cabine'}; NAME=dict(monstre='pieuvre')
    VARY=dict(menu=0,totem=0,chevalet=0,nobori=0)
    for b in D['things']:
        if b['kind']=='cabine': continue
        lo,hi=b['min'],b['max']; id=NAME.get(b['kind'],b['kind']); w,h,d=hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]
        if b['kind']=='taxi': put(g,'taxi',(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2,180 if (lo[2]+hi[2])<0 else 0,w=w,h=h,d=d); continue   # (on roule a gauche)
        if id in('menu','totem','chevalet','nobori'): VARY[id]+=1; k=VARY[id]-1; fit(g,id,lo,hi,turn=180 if b['south'] else 0,n=dict(menu=(0,1,2),totem=(0,1,2,3),chevalet=(0,1),nobori=(0,2,5,3,1,4))[id][k]); continue
        fit(g,id,lo,hi,turn=0 if id=='canape-cuir' and hi[2]<9 else 180 if b['south'] else 0)   # (deux canapes face a face)
    # ---- les enseignes
    for b in D['boards']:
        (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; n=b['kind']; w,d=x1-x0,z1-z0
        with thing('enseigne-'+n+('-'+b['tone'] if n=='passerelle' else ''),{'portique':'Grande enseigne du portique','passerelle':'Bandeau de la passerelle'}.get(n,'Enseigne « %s »'%n),'enseignes',180 if b['south'] else 0,True):
            G=.95 if b['tone'] in('pale','gold') else 1.15
            if n.startswith('ecran'): g.box((x0,y0,z0),(x1,y1,z1),'black'); E['SCREENS'].append((x0+.12,x1-.12,y0+.12,y1-.12,z0-.012 if b['south'] else z1+.012,b['south'])); continue
            if w>d:
                g.box((x0,y0,z0),(x1,y1,z1),'black'); s=b['south']; face(g,n,x0+.03,x1-.03,y0+.03,y1-.03,z0-.012 if s else z1+.012,G,s)
            else:
                m={'passerelle':'passr' if b['tone']=='red' else 'passb'}.get(n,n); g.box((x0,y0,z0),(x1,y1,z1),'black'); [side(g,m,z0+.03,z1-.03,y0+.03,y1-.03,x1+.012 if s>0 else x0-.012,s,G) for s in(1,-1)]
                if d<2: k=z0 if not b['south'] else z1; [g.bar((x0+w/2,y,k),(x0+w/2,y,k+(-.0)),.03,'iron') for y in()]
    # ---- le sol : passages pietons, dalles podotactiles, plaques, flaques, marquage
    Y=-.12
    for cx in(-6.8,10.4): [flat(g,cx-1.5,-2.8+i*.8,cx+1.5,-2.4+i*.8,Y+.006,'line') for i in range(8)]
    for x in range(-27,27,3):
        if not any(abs(x+.7-c)<2.6 for c in(-6.8,10.4)): flat(g,x,-.07,x+1.4,.07,Y+.006,'line')
    for s in(-1,1): flat(g,-27.6,s*2.75-.05,27.6,s*2.75+.05,Y+.005,'line'); flat(g,-27.6,s*3.55-.15,27.6,s*3.55+.15,.006,'braille')
    [g.box((x0,-.1,s*3-.09 if s<0 else 3),(x0+2,.004,-3 if s<0 else 3.09),'steel','B') for s in(-1,1) for x0 in range(-28,28,2)]
    for x,z in((-13,-1.5),(18.5,1.5)): s=1 if z>0 else -1; g.sign((x-1.5*s,Y+.007,z+.55),(x-1.5*s,Y+.007,z-.55),(x+1.5*s,Y+.007,z-.55),(x+1.5*s,Y+.007,z+.55),'stop')
    X0,Y0,W0,H0=atlas.SIGNS['egout']
    for x,y,z in D['vents'][:7]:   # les plaques d'egout : un disque, l'image a plat dessus
        n=20; A=[2*pi*(i+.5)/n for i in range(n)]; g.lathe((x,y,z),[(.46,0),(.44,.012)],'iron',n,caps=(0,0))
        g.face([(x+.44*math.cos(a),y+.012,z-.44*math.sin(a)) for a in A],[((X0+W0/2+(W0/2-.6)*math.cos(a))/1024,1-(Y0+H0/2-(H0/2-.6)*math.sin(a))/atlas.HIGH) for a in A])
    def blob(x,z,r,y,ky=.6):
        n=12; a0=q.random()*6; rr=[r*(.7+.4*q.random()) for _ in range(n)]; g.fan([(x+rr[i]*math.cos(a0+2*pi*i/n),y,z-rr[i]*ky*math.sin(a0+2*pi*i/n)) for i in range(n)],'puddle')
    for x,z,r in((-20.4,-.9,1.7),(-12.2,.7,2.1),(-6.9,-1.4,1.3),(-1.2,1.2,1.9),(1.6,-1.3,1.6),(7.4,.5,2.0),(12.3,1.6,1.4),(19.6,-.8,1.9),(24.6,.9,1.6)): blob(x,z,r,Y+.009)
    for x,z,r in((-16,-20.2,1.3),(-1.4,-20.4,1.2),(6,-20.6,1.1),(-2.4,-9.4,.8),(20.8,-17.6,1.6),(15.5,-4.4,.7),(-22,-4.5,.6)): [blob(s*x,s*z,r,.009) for s in(1,-1)]
    # ---- chaque cote, dessine une fois
    for south in(False,True):
        with g.frame(), g.move(turn=180 if south else 0):
            sides(E,g,q,south)
    # ---- au-dessus de l'avenue : cables et guirlandes
    for x,y,sag in((-22,8.6,.9),(-14.5,9.0,1.1),(1.7,8.9,1.0),(13.4,8.7,.8),(22.6,7.2,.7)):
        P=[(x+.5*t,y-sag*4*t*(1-t),-4.9+9.8*t) for t in(i/8 for i in range(9))]; g.chain(P,.022,'black',3,False)
    for x in(-17.4,8.4):
        P=[(x,6.4-3.2*t*(1-t),-4.9+9.8*t) for t in(i/10 for i in range(11))]; g.chain(P,.018,'black',3,False); [put(g,'lanterne',*p,90,n=2) for p in P[1:-1:1]]
    for x,t in((-28.08,0),(28.08,180)): put(g,'cordon',x,-.12,0,t)
def parted(a,b,south):
    """une corniche s'ouvre devant la passerelle"""
    lo,hi=(7.5,9.3) if south else (-9.3,-7.5); return [(a,lo),(hi,b)] if a<lo<hi<b else [(a,b)]
def sides(E,g,q,south):
    """la facade nord ; south : l'hotel et le karaoke"""
    Z=-5; panes=[p for p in E['DATA']['panes'] if (p['z']>0)==south]; clear=E['clear']; sg=-1 if south else 1
    ok=lambda x,y,w,h:clear(sg*x,y,sg*Z,w,h,south)
    for p in panes:
        x=p['x']*sg; frame(g,x-p['wide']/2,x+p['wide']/2,p['y']-p['high']/2,p['y']+p['high']/2,Z,'steel' if x<0 else 'dark'); g.box((x-.025,p['y']-p['high']/2,Z-.23),(x+.025,p['y']+p['high']/2,Z-.17),'steel')
    for x0,w,y in((-17.5,2,0),(-10.6,2,0),(7.4,2,0),(.4,1.8,0)): frame(g,x0,x0+w,y,2.5,Z,'chrome' if x0<0 else 'woodr',.12,.09,False)
    # bandeaux entre les etages, corniches, descentes d'eau
    for a,b,m in((-20.5,-4,'panelw' if south else 'navy'),(-1,12,'purple' if south else 'dark')):
        for y in(U-.16,VV-.16): g.box((a,y,Z),(b,y+.16,Z+.06),m,'N')
        [g.box((p,RF+.72,Z-.05),(q_,RF+.88,Z+.1),m,'N') for p,q_ in parted(a-.05,b+.05,south)]; g.box((a,RF+.85,-18.55),(b,RF+.9,-18.05),m)
        for x in(a+.14,b-.14): g.bar((x,.1,Z+.07),(x,RF+.7,Z+.07),.055,'duct')
    # le neon qui souligne la corniche
    for a,b,m in((-20.3,-4.2,'neonc' if south else 'neonp'),(-.8,11.8,'neonp' if south else 'neony')):
        with g.on(glow=1.35): [g.box((p,RF+.62,Z+.02),(q_,RF+.69,Z+.09),m,'N') for p,q_ in parted(a,b,south)]
    # fausses fenetres et bas des immeubles du bout
    for x0,x1 in((-28,-23),(14.5,28)):
        n=int((x1-x0)/2.2)
        for i in range(n):
            x=x0+(x1-x0)*(i+.5)/n
            for y in(4.4,7.6,10.4):
                if ok(x,y+.6,1.9,1.5): window(g,q,x,y,Z+.02); frame(g,x-.75,x+.75,y,y+1.3,Z,'grey',.07,.05)
        g.box((x0,3.36,Z),(x1,3.6,Z+.1),'concrete2','N')
    for i,(a,b,n) in enumerate(((-27.4,-25.4,'rideau'),(14.8,16.4,'rideau'),(16.8,18.8,'rideau'),(22.6,24.6,'rideau'),(25,27,'rideau'))): face(g,n,a,b,0,2.5,Z+.02,.12); frame(g,a,b,0,2.5,Z,'iron',.08,.07,False)
    frame(g,19.5,22,0,3,Z,'gold',.14,.12,False)
    put(g,'auvent',-24.4,2.62,Z,w=1.6,mat='awng' if south else 'awnr'); face(g,'porte',-25.0,-23.9,0,2.2,Z+.02,.3)
    put(g,'auvent',8.4,2.58,Z+.0,w=2.6,mat='awng' if south else 'awnr') if False else None
    # noren au-dessus des portes basses
    for x,n in(((8.4,'noren1'),(1.3,'noren3')) if not south else ((-16.5,'noren2'),)): [face(g,n,x-.85,x+.85,1.98,2.48,Z-.02+.0*b,.5,b) for b in(False,True)]
    # climatiseurs de facade et petits panneaux
    for x,y in((-6.6,4.3),(-6.6,7.7),(-20.0,7.6),(.2,3.9) if south else (12.0,99),(17.4,4.0),(21.5,4.0),(25,4.0),(-24.7,6.9)):
        if y<90 and ok(x,y+.3,1,.7): put(g,'clim-mur',x,y,Z)
    # affiches a hauteur d'oeil
    for i,(x,n) in enumerate(((-22.2,None),(-12.2,'chat'),(-12.2+.8,'fete'),(-7.4,'regle'),(-6.5,'nonaff'),(-5.2,'perdu'),(2.6,'silence' if south else 'menu'),(6.9,'concert'),(10.4,'fete'),(11.1,'nonaff'))):
        if n and ok(x,1.6,.66,.9): face(g,n,x-.31,x+.31,1.15,2.0 if n!='nonaff' else 1.45,Z+.015,.25)
    # ---- la ruelle : portes, affiches, tuyaux, lanternes
    B=-18.5; free=lambda x,y,w,h:clear(sg*x,y,sg*B,w,h,not south)
    for x in(-19.6,-13.2,-9.0,1.2,4.8,10.8,16.4,19.6,25.6):
        for y in(1.2,4.5,7.9):
            if y<2 and(-12<x<-6.6 or -1.9<x<3.5): continue   # (derriere une volee de marches)
            zz=B-.02 if x<13 else None
            if zz and free(x,y+.5,1.5,1.3): (window(g,q,x,y,zz,1.2,1.0,True),) if y>2 else face(g,q.choice(('graff1','graff2','nonaff')),x-.5,x+.5,y,y+.5,zz,.15,True)
    for x in(-20.2,-8.2,-4.3,-.7,3.0,11.7):
        if free(x,5,.3,9): g.bar((x,.1,B-.08),(x,RF,B-.08),.06,'duct')
    # le mur du fond, plus haut que tout : fenetres, enseignes, gaines
    for i in range(24):
        x=-27+i*2.3
        for y in(4.2,7.4,10.4):
            if q.random()<.72: window(g,q,x,y,-21.98,1.3,1.1); frame(g,x-.65,x+.65,y,y+1.1,-22,'grey',.06,.05)
        if i%3==1: g.box((x+.95,.0,-22),(x+1.2,TALLY,-21.78),'duct','N')
    for i,x in enumerate((-25.4,-13.4,-8.5,-1.6,1.8,6.4,14.2,20.2,25.6)): m=('porte','chat','rideau','silence','porte','concert','porte','rideau','perdu')[i]; w,h=(1.05,2.1) if m=='porte' else (2.2,2.2) if m=='rideau' else (.64,.88); y=0 if h>2 else 1.1; face(g,m,x-w/2,x+w/2,y,y+h,-21.98,.18)
    for i,x in enumerate((-24.4,-11.4,-4.1,4.8,12.6,16.2,22.6)): n='vert%d'%(i%4+1); g.box((x-.06,3.1,-22),(x+.06,4.9,-21.4),'black'); [side(g,n,-21.98,-21.42,3.12,4.88,x+s*.066,s,1.05) for s in(1,-1)]
    for x in(-20.8,-12.8,-8.0,-.2,2.6,13):   # guirlandes de lanternes, d'un mur a l'autre
        P=[(x+.3*t,3.75-1.5*t*(1-t)-.0,-21.9+3.3*t) for t in(i/6 for i in range(7))]
        if x in(-20.8,2.6): P=[(a,b+2.6,c) for a,b,c in P]
        g.chain(P,.016,'black',3,False); [put(g,'lanterne',*P[k],90,n=1 if (k+int(x))%2 else 3) for k in(1,2,4,5)]
    for x in(-17,-15,-13,6.6,8.2): put(g,'lanterne',x,2.98,B-.3,180,n=1 if x<0 else 3); g.box((x-.02,2.96,B-.32),(x+.02,3.0,B),'black')
    # le bout du quartier : murs lateraux des immeubles fermes
    for z in(-16.6,-12.4,-8.4):
        for y in(4.4,7.6,10.6): x=-23+.02; (side(g,q.choice(('f1','f2','f3','f5','f6')),z-.65,z+.65,y,y+1.1,x,1,.8))
    for z in(-12.4,-9.8,-7.2):
        for y in(4.4,7.6,10.6): side(g,q.choice(('f1','f3','f4','f6')),z-.65,z+.65,y,y+1.1,14.5-.02,-1,.8)
    for x in(16,18.2,24.2,26.6):
        for y in(4.4,7.6,10.4): window(g,q,x,y,-14.02,1.3,1.1,True)
    side(g,'graff1',-11.6,-9.8,.9,1.75,14.48,-1,.12); side(g,'graff2',-12,-10.2,.8,1.65,-22.98,1,.12)
    for z in(-20.5,-17,): [side(g,q.choice(('f1','f2','f3')),z-.65,z+.65,y,y+1.1,27.98,-1,.8) for y in(4.4,7.6,10.4)]
    # les murs aveugles des cours et des passages : une vieille reclame, des affiches, un rideau baisse
    g.box((12,4.45,-18.1),(12.06,6.4,-14.5),'iron'); side(g,'e1' if south else 'e2',-18.0,-14.6,4.55,6.3,12.075,1,.55)
    for z,n in((-17.7,'concert'),(-16.95,'fete'),(-15.2,'silence' if south else 'chat')): side(g,n,z-.31,z+.31,1.2,2.05,12.015,1,.25)
    for x,n in((15.5,'perdu'),(16.3,'concert' if south else 'regle'),(17.9,'fete')): face(g,n,x-.31,x+.31,1.15,2.0,-14.02,.25,True)
    face(g,'rideau',23.4,25.6,0,2.2,-14.02,.12,True); frame(g,23.4,25.6,0,2.2,-14.0,'iron',.08,-.07,False)
    for z,n in((-16.6,'tarif' if south else 'concert'),(-15.8,'fete'),(-12.6,'regle')): side(g,n,z-.31,z+.31,1.35,2.2,-20.515,-1,.25)
    g.box((-20.58,2.75,-14.95),(-20.5,3.45,-12.75),'black'); side(g,'neonchant' if south else 'neonjeu',-14.9,-12.8,2.8,3.4,-20.592,-1,1.1)
    for z,n in((-15.4,'perdu'),(-14.6,'chat')): side(g,n,z-.31,z+.31,1.2,2.05,-22.985,1,.25)
    # les passages : gaines et affiches
    for y in(3.0,): g.bar((-3.9,y,-17),(-3.9,y,-6),.12,'duct',6)
    side(g,'regle',-7.6,-7.0,1.1,1.95,-3.985,1,.2); side(g,'menu',-7.0,-6.4,1.1,1.95,-1.015,-1,.25)
    # ---- les toits
    for x,z in((-19.4,-16.4),(11.2,-7.2),(-5.4,-6.2)): put(g,'antenne',x,RF,z,q.random()*90) if z>-17 else None
    g.chain(((-16.4,RF+.12,-8.2),(-14.4,RF+.1,-8.4),(-12.4,RF+.1,-12.4)),.07,'duct',5); g.chain(((6.4,RF+.1,-15),(8,RF+.1,-14.2),(9.2,RF+.1,-12.4)),.07,'duct',5)
    for x0,x1,z,y in((-19.8,-14,-11.8,RF+2.2),(1.8,8.6,-10.6,RF+2.2)):   # guirlandes d'ampoules
        P=[(x0+(x1-x0)*t,y-.0-1.0*t*(1-t),z) for t in(i/8 for i in range(9))]; [g.box((a-.04,RF,z-.04),(a+.04,y+.05,z+.04),'iron') for a in(x0,x1)] if False else None
TALLY=13
