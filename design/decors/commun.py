"""Les pieces qui servent dans plusieurs cartes. Matieres presentes dans toutes les planches : wood dark iron gold bone rope black straw sack white leather water red yellow green blue purple glass barrel rust skin stone-la-locale.
Comme partout : origine au sol, au milieu ; la piece regarde le sud (+z). Une piece de mur a son dos en z = 0."""
import math
from mathutils import Vector as V
from kit import *
def legs(g,x,z,h,r=.04,mat='dark'): [g.box((a-r,0,b-r),(a+r,h,b+r),mat,'TB') for a in(-x,x) for b in(-z,z)]
def hoops(g,c,rows,n=9): [g.lathe((c[0],c[1]+h,c[2]),[(r,0),(r,.05)],'iron',n,caps=(0,0)) for h,r in rows]
# ---- contenants
@piece('seau','Seau','commun')
def bucket(g,mat='barrel',fill=None):
    g.lathe((0,0,0),[(.12,0),(.17,.28)],mat,8,cap=fill or 'black'); hoops(g,(0,0,0),((.05,.138),(.2,.166)),8); g.chain([(-.17,.27,0),(-.12,.36,.09),(0,.38,.12),(.12,.36,.09),(.17,.27,0)],.01,'iron',3)
@piece('fagot','Tas de bûches','commun',True)
def logs(g,w=2.0,h=.9,d=.5):
    r=.11; rows=int(h/.2)
    for j in range(rows):
        n=int(w/.23)-j%2
        for i in range(n): x=-w/2+.115+(j%2)*.115+i*.23; q=.02*((i*7+j*3)%4); g.lathe((x,r+j*.2,-d/2+q),[(r,0),(r,d-q)],'barrel',6,'z',cap='wood')
@piece('brouette','Brouette','commun',True)
def barrow(g,load='sack'):
    """les brancards au sud"""
    g.box((-.3,.34,-.42),(.3,.4,.34),'wood'); [g.quad(*q,'wood') for q in(((-.3,.4,-.42),(-.3,.4,.34),(-.4,.68,.42),(-.4,.68,-.52)),((-.4,.68,-.52),(-.4,.68,.42),(-.3,.4,.34),(-.3,.4,-.42)),((.3,.4,.34),(.3,.4,-.42),(.4,.68,-.52),(.4,.68,.42)),((.4,.68,.42),(.4,.68,-.52),(.3,.4,-.42),(.3,.4,.34)),((.3,.4,-.42),(-.3,.4,-.42),(-.4,.68,-.52),(.4,.68,-.52)),((-.4,.68,-.52),(-.3,.4,-.42),(.3,.4,-.42),(.4,.68,-.52)))]
    [g.bar((x*.7,.3,-.74),(x,.42,.95),.03,'dark') for x in(-.32,.32)]; [g.bar((x,.36,.3),(x,0,.36),.03,'dark') for x in(-.28,.28)]; g.lathe((-.04,.22,-.72),[(.22,0),(.22,.08)],'dark',9,'x')
    g.lathe((0,.42,-.06),[(.3,0),(.26,.16),(.1,.3)],load,7,caps=(0,1))
@piece('coffre','Coffre','commun',True)
def chest(g,w=.95,h=.55,d=.5,loot=False):
    b=h*.62; g.box((-w/2,0,-d/2),(w/2,b,d/2),'wood','B'); [g.box((x-.04,0,-d/2-.012),(x+.04,b,d/2+.012),'iron','B') for x in(-w*.34,w*.34)]
    if loot:
        g.quad((-w/2+.04,b+.03,d/2-.04),(w/2-.04,b+.03,d/2-.04),(w/2-.04,b+.03,-d/2+.04),(-w/2+.04,b+.03,-d/2+.04),'gold')
        with g.move(0,b,-d/2,0,1,-75): g.box((-w/2,0,0),(w/2,.12,d),'wood')
    else: g.lathe((-w/2,b,0),[(d/2,0),(d/2,w)],'wood',10,'x'); [g.lathe((x-.04,b,0),[(d/2+.012,0),(d/2+.012,.08)],'iron',10,'x') for x in(-w*.34,w*.34)]
    g.box((-.06,b-.12,d/2),(.06,b+.05,d/2+.03),'gold')
@piece('valises','Pile de valises','commun')
def luggage(g):
    y=0
    for w,h,d,t,m in((.8,.2,.46,4,'leather'),(.66,.17,.4,-9,'green'),(.46,.13,.3,14,'red')):
        with g.move(0,y,0,t): g.box((-w/2,0,-d/2),(w/2,h,d/2),m); [g.box((x-.025,-.0,-d/2-.008),(x+.025,h+.008,d/2+.008),'dark') for x in(-w*.3,w*.3)]; g.box((-.07,h*.45,d/2),(.07,h*.62,d/2+.03),'gold')
        y+=h
# ---- outils
@piece('balai','Balai','commun')
def broom(g,l=1.3): g.bar((0,.3,.02),(0,l,-.08),.016,'wood'); g.lathe((0,0,.04),[(.15,0),(.10,.2),(.03,.34)],'straw',7); g.lathe((0,.26,.025),[(.055,0),(.05,.03)],'red',7)
@piece('fourche','Fourche','commun')
def fork(g): g.bar((0,.0,.1),(0,1.25,0),.018,'wood'); g.bar((-.12,1.27,0),(.12,1.27,0),.014,'iron'); [g.bar((x,1.27,0),(x,1.6,.03),.011,'iron') for x in(-.12,0,.12)]
@piece('pelle','Pelle','commun')
def spade(g): g.bar((0,.32,.0),(0,1.2,-.1),.018,'wood'); g.bar((-.08,1.21,-.1),(.08,1.21,-.1),.016,'wood'); g.box((-.11,-.02,-.012),(.11,.32,.014),'iron')
@piece('corde','Rouleau de corde','commun')
def coil(g,r=.2,n=3): [g.lathe((0,.045*i*1.6,0),[(r+.045,.0),(r+.05,.05),(r-.03,.07),(r-.03,.0)],'rope',9,caps=(0,0)) for i in range(n)]
@piece('corde-murale','Corde au mur','commun')
def hung(g,r=.2): g.bar((0,r*1.05,0),(0,r*1.05,.12),.018,'iron'); [g.chain([(r*(.7+.12*k)*sin(2*pi*i/8),r*(1+.12*k)*-cos(2*pi*i/8),.03+.03*k) for i in range(9)],.022,'rope',4,False) for k in range(2)]
@piece('echelle','Échelle','commun')
def ladder(g,h=2.6,lean=.5): [g.bar((x,0,lean),(x,h,.04),.03,'wood') for x in(-.2,.2)]; [g.bar((-.2,h*t,lean*(1-t)+.04*t),(.2,h*t,lean*(1-t)+.04*t),.02,'dark') for t in[(i+.6)/(int(h/.32)) for i in range(int(h/.32))]]
@piece('outils','Outils au mur','commun')
def tools(g,w=1.6):
    """un rail et ce qui y pend"""
    g.box((-w/2,1.62,0),(w/2,1.7,.05),'dark'); n=max(3,round(w/.27))
    for i in range(n):
        x=-w/2+w*(i+.5)/n; k=i%5
        if k==0: g.bar((x,1.62,.05),(x,1.12,.05),.015,'wood'); g.box((x-.1,1.05,.02),(x+.1,1.17,.09),'iron')
        if k==1: [g.bar((x+s*.015,1.64,.05),(x+s*.07,1.02,.05),.012,'iron') for s in(-1,1)]
        if k==2: g.bar((x,1.62,.05),(x,1.4,.05),.02,'wood'); g.slab([(x-.09,1.0,.055),(x+.02,1.0,.055),(x+.03,1.4,.055),(x-.03,1.4,.055)],.012,'iron')
        if k==3: g.chain([(x+.08*sin(t),1.45-.1*cos(t)*1.2,.05) for t in(.7,1.6,2.5,3.14,3.8,4.7,5.6)][::1],.018,'iron',4)
        if k==4: g.bar((x,1.64,.05),(x,1.15,.05),.014,'iron'); g.lathe((x,1.08,.05),[(.07,-.01),(.07,.01)],'iron',7,'z')
@piece('chaine','Chaîne qui pend','commun')
def links(g,l=1.2,hook=True):
    n=int(l/.13)
    for i in range(n): a,b=(.045,.014) if i%2 else (.014,.045); g.box((-a,-.13*i-.15,-b),(a,-.13*i,b),'iron')
    if hook: g.chain([(0,-l,0),(0,-l-.1,0),(.06,-l-.17,0),(.12,-l-.12,0),(.11,-l-.05,0)],.018,'iron',4)
# ---- murs et tables
@piece('etagere-murale','Étagère murale','commun')
def shelf(g,w=1.2,mat='wood'): g.box((-w/2,-.04,0),(w/2,0,.26),mat); [g.bar((x,-.03,.22),(x,-.24,.01),.018,'iron') for x in(-w*.4,w*.4)]
@piece('livres','Pile de livres','commun')
def books(g,n=5,seed=0):
    y=0
    for i in range(n):
        k=(i*37+seed*17)%10; w,d,h=.22+.012*k,.16+.01*(k%5),.035+.006*(k%4)
        with g.move(.012*(k%3-1),y,.01*(k%4-1),k*9-40): g.box((-w/2,0,-d/2),(w/2,h,d/2),('red','blue','green','leather','purple')[(i+seed)%5]); g.box((-w/2+.01,.008,-d/2-.002),(w/2+.002,h-.008,d/2-.012),'white','TB')
        y+=h
@piece('bougie','Bougie sur sa coupelle','commun')
def candle(g,h=.16): g.lathe((0,0,0),[(.07,0),(.08,.02),(.035,.025),(.032,h),(.012,h+.012)],'white',6,cap='white'); g.lathe((0,h,0),[(.014,0),(.024,.03),(0,.09)],'fire',5,caps=(0,0))
@piece('crane','Crâne','commun')
def skull(g): g.ball((0,.13,0),.12,'bone',8,5); g.box((-.06,0,.02),(.06,.06,.12),'bone'); [g.box((s*.05-.024,.10,.095),(s*.05+.024,.15,.125),'black') for s in(-1,1)]; g.box((-.012,.065,.11),(.012,.09,.125),'black')
@piece('toile-araignee','Toile d’araignée dans un coin','commun')
def web(g,r=.55,mat='white'):
    """dans l'angle de deux murs, sous le plafond : le coin est en (0, 0, 0), la toile descend vers +x et +z"""
    P=[(cos(a)*r,-abs(sin(a*2))*.05,sin(a)*r) for a in(0,pi/8,pi/4,3*pi/8,pi/2)]; P=[(x,y-r*.35*(1-abs(2*i/4-1)),z) for i,(x,y,z) in enumerate(P)]; at=lambda p,k:tuple(q*k for q in p)
    [g.bar((0,0,0),p,.004,mat,3) for p in P]; [g.bar(at(P[i],k),at(P[i+1],k-.05),.003,mat,3) for k in(.4,.65,.92) for i in range(4)]
@piece('trous-de-balles','Trous de balles','commun')
def holes(g,n=5,r=.32,seed=1):
    for i in range(n): a=i*2.4+seed; q=r*((i*7+seed*3)%10/10)**.5; x,y=q*cos(a),q*sin(a); g.lathe((x,y,.006),[(.045,0),(.03,.004)],'dark',6,'z',caps=(0,0)); g.lathe((x,y,.006),[(.03,0),(.03,.002)],'black',6,'z',caps=(0,1))
@piece('panneau-image','Image au mur','commun')
def picture(g,sign='desert',h=.8,rim='dark',tilt=0):
    """rim : la matiere du cadre ; vide : une simple affiche"""
    from atlas import SIGNS
    w=h*SIGNS[sign][2]/SIGNS[sign][3]
    with g.move(roll=tilt):
        if rim: g.box((-w/2-.04,-h/2-.04,0),(w/2+.04,h/2+.04,.035),rim,'N')
        z=.045 if rim else .012; g.sign((-w/2,-h/2,z),(w/2,-h/2,z),(w/2,h/2,z),(-w/2,h/2,z),sign)
        if not rim: [g.box((x-.012,h/2-.05,z),(x+.012,h/2-.026,z+.01),'iron') for x in(-w/2+.04,w/2-.04)]
@piece('ecriteau','Écriteau sur piquet','commun')
def stake(g,sign='reserve',h=.95,k=.4):
    from atlas import SIGNS
    w=k*SIGNS[sign][2]/SIGNS[sign][3]; g.box((-.035,0,-.035),(.035,h,.0),'wood','B',rot=True); g.box((-w/2-.03,h-k-.03,0),(w/2+.03,h+.03,.03),'dark'); g.sign((-w/2,h-k,.04),(w/2,h-k,.04),(w/2,h,.04),(-w/2,h,.04),sign)
@piece('fanions','Guirlande de fanions','commun')
def bunting(g,l=8,drop=0,sag=.6,n=None,mats=('red','white','yellow','blue')):
    """de (0,0,0) a (l,drop,0) ; se voit des deux cotes"""
    n=n or max(4,round(l/.55)); p=lambda t:V((l*t,drop*t-sag*4*t*(1-t),0)); Q=[p(i/n) for i in range(n+1)]; g.chain(Q,.012,'rope',3)
    for i in range(n): a,b=Q[i].lerp(Q[i+1],.12),Q[i].lerp(Q[i+1],.88); c=(a+b)/2+V((0,-.42,.05*(-1)**i)); m=mats[i%len(mats)]; g.quad(a,c,c,b,m,4); g.quad(b,c,c,a,m,4)
@piece('linge-long','Corde à linge','commun')
def washing(g,l=5,h=1.9,kinds=('caleçon','chemise','chaussette','caleçon','drap'),mats=('red','white','yellow','pink','white')):
    """le long de x, de -l/2 a l/2 ; les poteaux sont compris"""
    [(g.box((s*l/2-.04,0,-.04),(s*l/2+.04,h+.1,.04),'wood','B',rot=True),g.bar((s*l/2,h-.35,0),(s*(l/2-.3),h,0),.022,'wood')) for s in(-1,1)]; g.chain([(-l/2+l*t,h-.18*4*t*(1-t),0) for t in(0,.25,.5,.75,1)],.01,'rope',3); n=len(kinds)
    for i,k in enumerate(kinds):
        t=(i+.7)/(n+.4); x=-l/2+l*t; y=h-.18*4*t*(1-t)-.01; m=mats[i%len(mats)]; z=.02*(-1)**i
        def bit(P): q=[(x+a,y+b,z*(1-b)) for a,b in P]; g.quad(*q,m,3); g.quad(*q[::-1],m,3)
        if k=='caleçon': bit([(-.24,-.3),(.24,-.3),(.24,0),(-.24,0)]); [bit([(s*.14-.1,-.95),(s*.14+.1,-.95),(s*.12+.12,-.3),(s*.12-.12,-.3)]) for s in(-1,1)]
        if k=='chemise': bit([(-.24,-.62),(.24,-.62),(.22,0),(-.22,0)]); [bit([(s*.42-.07,-.5),(s*.42+.07,-.46),(s*.24+.03,-.02),(s*.24-.06,-.16)]) for s in(-1,1)]
        if k=='chaussette': bit([(-.07,-.42),(.07,-.42),(.07,0),(-.07,0)]); bit([(-.07,-.5),(.2,-.5),(.2,-.4),(-.07,-.4)])
        if k=='drap': bit([(-.5,-.85),(.5,-.9),(.5,0),(-.5,0)])
@piece('fers-a-cheval','Fer à cheval porte-bonheur','commun')
def shoe(g): g.chain([(.09*sin(t),-.10*cos(t),.02) for t in(.6,1.4,2.2,3.14,4.08,4.88,5.68)],.017,'iron',4)
@piece('selle','Selle sur son tréteau','commun')
def saddle(g): g.bar((0,.0,-.3),(0,.0,.3),.05,'wood',6); g.chain([(0,.12,-.26),(0,.06,-.05),(0,.16,.2)],[.12,.14,.07],'leather',6); [g.slab([(s*.15,-.3,-.12),(s*.15,-.3,.08),(s*.1,.08,.12),(s*.1,.08,-.16)][::s],.02,'leather') for s in(-1,1)]; g.lathe((0,.2,.2),[(.03,0),(.05,.06)],'gold',5)
@piece('corde-cloche','Corde de cloche','commun')
def bellrope(g,l=2.6): g.bar((0,-l,0),(0,0,0),.018,'rope',5); g.lathe((0,-l-.05,0),[(.02,-.1),(.05,0),(.045,.18),(.02,.24)],'red',6)
@piece('ornieres','Ornières de chariot','commun')
def ruts(g,l=8,gap=1.35,wave=.25):
    """le long de x ; seulement de la couleur, a plat"""
    n=max(2,round(l/1.6)); y=.014
    for s in(-1,1):
        P=[(-l/2+l*i/n,s*gap/2+wave*sin(i*1.1)) for i in range(n+1)]
        for (a,b),(c,d) in zip(P,P[1:]): g.quad((a,y,b+.09),(c,y,d+.09),(c,y,d-.09),(a,y,b-.09),'track')
@piece('crottin','Crottin (attention)','commun')
def dung(g): [g.lathe((.09*cos(a)*(i>0),.05*(i==5),.09*sin(a)*(i>0)),[(.055,0),(.06,.04),(.02,.085)],'dark',5) for i,a in enumerate((0,.5,1.8,3.1,4.4,0))]
# ---- betes
@piece('poule','Poule','animaux')
def hen(g,mat='white',tail='white'):
    """regarde le sud"""
    g.lathe((0,.2,0),[(.02,-.2),(.10,-.12),(.13,0),(.10,.12),(.03,.18)],mat,7,'z'); g.slab([(-.05,.24,-.12),(-.05,.44,-.26),(.05,.44,-.26),(.05,.24,-.12)],.03,tail); g.bar((0,.24,.12),(0,.38,.19),.045,mat); g.ball((0,.41,.2),.062,mat,6,4); g.box((-.01,.45,.16),(.01,.52,.24),'red'); g.box((-.012,.33,.255),(.012,.38,.275),'red'); g.spike((0,.405,.25),(0,.395,.32),.02,'yellow')
    [g.box((s*.055-.008,.42,.215),(s*.055+.008,.438,.235),'black') for s in(-1,1)]; [(g.bar((s*.05,.1,0),(s*.05,0,.01),.01,'yellow',3),g.box((s*.05-.03,0,-.01),(s*.05+.03,.012,.06),'yellow')) for s in(-1,1)]; [g.slab([(s*.125,.16,-.09),(s*.125,.16,.08),(s*.12,.27,.09),(s*.11,.28,-.12)][::s],.015,mat) for s in(-1,1)]
def steed(g,coat,mane,hat=None,long=False,head=True):
    """cheval ou ane : 1,75 m de long (vers +z), la tete a part pour qu'elle bouge"""
    L=.62; y=1.02; g.lathe((0,y,0),[(.10,-L-.06),(.25,-L+.06),(.27,-.2),(.25,.2),(.27,L-.12),(.14,L+.05)],coat,9,'z')
    for s in(-1,1):
        for z in(-L+.14,L-.16): g.chain([(s*.15,y-.12,z),(s*.16,.52,z+(.03 if z<0 else 0)),(s*.15,.12,z)],[.095,.055,.045],coat,6,False); g.lathe((s*.15,0,z+.01),[(.075,0),(.06,.13)],'black',6)
    if head: steed_head(g,coat,mane,hat,long)
def steed_head(g,coat,mane,hat,long):
    g.chain([(0,1.1,.50),(0,1.42,.72),(0,1.62,.83)],[.19,.13,.12],coat,7,False); g.chain([(0,1.70,.76),(0,1.62,.98),(0,1.46,1.20),(0,1.41,1.27)],[.125,.12,.085,.075],coat,7); g.box((-.022,1.18,.40),(.022,1.45,.58),mane)
    g.chain([(0,1.80,.74),(0,1.62,.63),(0,1.36,.50),(0,1.22,.36)],[.03,.045,.05,.03],mane,4); [g.spike((s*.07,1.77,.78),(s*(.13 if long else .09),1.77+(.34 if long else .17),.74),.045,coat,4) for s in(-1,1)]; [g.box((s*.112-.012,1.63,.92),(s*.112+.012,1.67,.96),'black') for s in(-1,1)]; [g.box((s*.045-.012,1.43,1.265),(s*.045+.012,1.46,1.30),'black') for s in(-1,1)]
    [g.chain([(s*.09,1.47,1.17),(s*.115,1.66,.94),(s*.1,1.78,.80)],.012,'leather',3) for s in(-1,1)]; g.chain([(-.09,1.52,1.12),(0,1.58,1.13),(.09,1.52,1.12)],.012,'leather',3)
    if hat: g.lathe((0,1.80,.80),[(.27,0),(.27,.02),(.13,.03),(.11,.15),(.05,.17)],hat,9)
@piece('cheval','Cheval','animaux',True)
def horse(g,coat='leather',mane='black',hat=None,saddle=True,head=True):
    steed(g,coat,mane,hat,False,head)
    if saddle: g.lathe((0,1.05,-.06),[(.285,-.24),(.30,0),(.285,.24)],'red',9,'z',caps=(0,0)); g.chain([(0,1.36,-.26),(0,1.31,-.05),(0,1.40,.16)],[.10,.12,.06],'leather',6); [g.bar((s*.28,1.1,-.02),(s*.3,.72,-.02),.014,'leather') for s in(-1,1)]; [g.box((s*.3-.05,.66,-.08),(s*.3+.05,.7,.04),'iron') for s in(-1,1)]
@piece('ane','Âne','animaux',True)
def donkey(g,coat='sack',mane='dark',hat='straw',head=True):
    with g.move(k=.86): steed(g,coat,mane,hat,True,head)
@piece('tete-cheval','Tête de cheval (mobile)','animaux')
def horse_head(g,coat='leather',mane='black',hat=None,long=False): steed_head(g,coat,mane,hat,long)
@piece('queue','Queue de cheval (mobile)','animaux')
def tail(g,mat='black'): g.chain([(0,0,0),(0,-.10,-.10),(0,-.45,-.14),(0,-.75,-.10)],[.03,.06,.065,.02],mat,5)
@piece('chat','Chat endormi','animaux')
def cat(g,mat='rust'):
    g.lathe((0,.0,0),[(.16,0),(.19,.07),(.12,.16),(.02,.19)],mat,9); g.ball((.12,.11,.1),.075,mat,7,4); [g.spike((.12+a,.16,.11),(.12+a*1.3,.24,.11),.028,mat) for a in(-.04,.04)]; g.chain([(-.16,.05,.06),(-.08,.04,.2),(.06,.04,.21)],[.035,.035,.02],mat,5)
@piece('rat','Rat','animaux')
def rat(g,mat='dark'): g.lathe((0,.05,0),[(.01,-.12),(.055,-.05),(.05,.04),(.012,.14)],mat,6,'z'); [g.lathe((s*.03,.10,.05),[(.022,-.005),(.022,.005)],'skin',5,'z') for s in(-1,1)]; g.chain([(0,.05,-.11),(.03,.02,-.2),(-.03,.015,-.3)],.007,'skin',3)
@piece('oiseau-noir','Grand oiseau perché','animaux')
def buzzard(g,body='black',ruff='white',skin='red'):
    g.lathe((0,.30,0),[(.04,-.26),(.12,-.12),(.15,.05),(.09,.2)],body,7); g.lathe((0,.48,.02),[(.09,0),(.11,.03),(.05,.07)],ruff,7); g.chain([(0,.52,.03),(0,.60,.10),(0,.64,.12)],[.035,.03,.045],skin,5); g.ball((0,.65,.13),.052,skin,6,4); g.spike((0,.65,.17),(0,.61,.26),.022,'yellow'); [g.box((s*.045-.006,.66,.15),(s*.045+.006,.675,.165),'black') for s in(-1,1)]
    [g.slab([(s*.14,.12,-.10),(s*.14,.12,.05),(s*.13,.42,.08),(s*.10,.44,-.06)][::s],.03,body) for s in(-1,1)]; g.slab([(-.07,.08,-.06),(.07,.08,-.06),(.05,-.08,-.18),(-.05,-.08,-.18)][::-1],.02,body); [g.bar((s*.05,.08,.02),(s*.05,0,.03),.012,'yellow',3) for s in(-1,1)]
