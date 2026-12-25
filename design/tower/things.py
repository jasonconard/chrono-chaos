"""Ce qui fait vivre la tour : une fonction par piece (origine au sol, au milieu, tournee vers le sud), et leurs places.
Les meubles d'origine sont des pieces aussi, dans fittings.py. Un objet solide a son bloc dans src/app/sim/tower-fittings.ts ;
le reste se traverse : pose a plat, au mur, au plafond ou contre un meuble. Ce qui bouge (movers) est anime par src/app/render/tower-life.ts."""
import math,random
from kit import *
import commun
from atlas import HIGH as HI
A,M,U=0,3.6,7.2; R=random.Random(62); COLS=('red','yellow','blue','pink','green','purple')
def pin(g,n,x0,x1,y0,y1,z): g.sign((x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z),n)
def back(g,n,x0,x1,y0,y1,z): g.sign((x1,y0,z),(x0,y0,z),(x0,y1,z),(x1,y1,z),n)
def spark(g,i,c,s,v=None):
    """une ampoule de guirlande : une sur deux s'eteint de temps en temps (tower-view.ts)"""
    k=('red','yellow','blue','pink')[i%4]
    with g.on(bulb=.5 if i%2 else .25,glow=v or {'red':(1.4,.4,.4),'yellow':(1.5,1.2,.5),'blue':(.6,.9,1.6),'pink':(1.4,.7,1.0)}[k]): g.box(tuple(a-s for a in c),tuple(a+s for a in c),k)
# ---- la fete
@piece('couronne','Couronne de sapin','fête')
def wreath(g,r=.3):
    """au mur, le milieu a l'origine"""
    n=12
    for i in range(n): a=2*pi*i/n; g.ball((r*cos(a),r*sin(a),.07),r*.34,'foliage',5,4); i%3==0 and spark(g,i//3,(r*cos(a),r*sin(a),.07+r*.34),.03)
    [g.slab([(0,-r,.17),(s*.2*r/.3,-r-.16*r/.3,.17),(s*.26*r/.3,-r+.04,.17)][::s],.03,'red') for s in(-1,1)]; g.ball((0,-r,.18),.05,'red',5,4)
@piece('sucre-orge','Sucre d’orge géant','fête',True)
def cane(g,h=1.35): g.chain([(0,0,0),(0,h*.4,0),(0,h*.8,0),(.06,h*.95,0),(.2,h,0),(.32,h*.94,0),(.36,h*.8,0)],.055,'candy',6); g.lathe((0,0,0),[(.13,0),(.1,.05)],'white',8); g.box((-.12,h*.5,.05),(.12,h*.5+.06,.09),'green')
@piece('renne-carton','Renne en carton (passez la tête)','fête',True)
def reindeer(g):
    z=.02; g.slab([(-.42,.55,z),(.34,.55,z),(.40,1.02,z),(-.36,1.05,z)],.04,'cardboard'); [g.slab([(x-.05,0,z),(x+.05,0,z),(x+.07,.58,z),(x-.07,.58,z)],.04,'cardboard') for x in(-.34,-.18,.16,.30)]
    g.slab([(.22,.9,z+.01),(.42,.95,z+.01),(.52,1.5,z+.01),(.30,1.46,z+.01)],.04,'cardboard'); g.lathe((.44,1.56,-.02),[(.21,0),(.21,.05)],'brown',10,'z'); g.lathe((.44,1.56,.031),[(.13,0),(.13,.004)],'black',10,'z',caps=(0,1)); g.ball((.44,1.36,.07),.05,'red',6,4)
    for s in(-1,1): g.chain([(.44+s*.1,1.74,0),(.44+s*.2,1.95,0),(.44+s*.18,2.12,0)],.025,'brown',4); g.bar((.44+s*.19,1.93,0),(.44+s*.33,2.03,0),.02,'brown')
    g.box((-.4,0,-.16),(.36,.04,.14),'plywood'); g.ball((-.42,.98,.0),.07,'white',5,4)
@piece('enceinte','Enceinte de karaoké','fête',True)
def speaker(g,w=.5,h=1.1,d=.5): g.box((-w/2,0,-d/2),(w/2,h,d/2-.03),'black'); [g.lathe((0,h*y,d/2-.03),[(w*k,0),(w*k*.94,.03),(w*k*.4,.0)],'metaldark',10,'z',caps=(0,1),cap='grille') for y,k in((.3,.4),(.72,.26))]; g.box((-w/2+.06,h-.1,d/2-.03),(-w/2+.12,h-.06,d/2-.01),'ledred')
@piece('ecran-karaoke','Écran de karaoké','fête')
def lyrics(g,w=1.7,h=.97):
    """au mur, le bas du poste a l'origine"""
    g.box((-w/2-.07,-.07,0),(w/2+.07,h+.07,.12),'black')
    with g.on(glow=(1.15,1.05,1.2)): pin(g,'paroles',-w/2,w/2,0,h,.128)
    with g.on(glow=(1.3,1.0,.6)): g.box((-.62,h+.12,.0),(.62,h+.72,.05),'black'); pin(g,'ad3',-.58,.58,h+.13,h+.71,.058)
@piece('micro','Micro sur pied','fête',True)
def mic(g): g.lathe((0,0,0),[(.15,0),(.13,.03),(.014,.05),(.014,1.35)],'chrome',7); g.bar((0,1.33,0),(0,1.47,.09),.022,'black'); g.ball((0,1.50,.11),.045,'metal',6,4); g.chain([(0,1.32,0),(.06,.7,.05),(.12,.02,.12),(.5,.012,.3)],.008,'black',3)
@piece('etoile-sol','Étoile de la piste','fête')
def stage_star(g,r=.9): P=[(r*(1 if i%2 else .45)*cos(i*pi/5+pi/2),.014,-r*(1 if i%2 else .45)*sin(i*pi/5+pi/2)) for i in range(10)]; [g.face([(0,.014,0),P[i],P[(i+1)%10]],[((cell('gold')[0]+a)/1024,1-(cell('gold')[1]+b)/HI) for a,b in((32,60),(8,8),(56,8))]) for i in range(10)]
@piece('cygne','Cygne de glace','fête')
def swan(g):
    """sur un plateau"""
    g.lathe((0,0,0),[(.3,0),(.32,.03)],'chrome',10); g.lathe((0,.15,0),[(.02,-.24),(.13,-.12),(.15,.06),(.05,.22)],'ice',8,'z'); g.chain([(0,.2,.16),(0,.36,.24),(0,.5,.17),(0,.6,.2),(0,.56,.32)],[.05,.04,.035,.05,.012],'ice',6); [g.slab([(s*.12,.14,.1),(s*.12,.14,-.18),(s*.2,.42,-.26),(s*.15,.3,.06)][::s],.03,'ice') for s in(-1,1)]
    with g.on(glow=(.18,.3,.38)): g.lathe((0,.03,0),[(.27,0),(.27,.012)],'ice',10)
@piece('fontaine-chocolat','Fontaine de chocolat','fête')
def choco(g): [g.lathe((0,y,0),[(r,0),(r*.97,.05),(r*.3,.08),(r*.3,.2)],'brown',9) for r,y in((.27,.0),(.19,.2),(.11,.4))]; g.ball((0,.62,0),.05,'brown',6,4); [g.ball((.33*cos(a),.03,.33*sin(a)),.035,('red','yellow','white')[i%3],5,4) for i,a in enumerate(k*.8 for k in range(8))]
@piece('voie-ferree','Voie du petit train','fête')
def track(g,r=1.78,n=36):
    for i in range(n):
        a,b=2*pi*i/n,2*pi*(i+1)/n; m=(a+b)/2; P=lambda q,t,y:(q*cos(t),y,-q*sin(t))
        for q in(r-.075,r+.075): g.quad(P(q+.012,a,.045),P(q+.012,b,.045),P(q-.012,b,.045),P(q-.012,a,.045),'chrome',4); g.quad(P(q+.012,a,.02),P(q+.012,b,.02),P(q+.012,b,.045),P(q+.012,a,.045),'chrome',4); g.quad(P(q-.012,b,.02),P(q-.012,a,.02),P(q-.012,a,.045),P(q-.012,b,.045),'chrome',4)
        g.quad(P(r+.13,m-.02,.02),P(r+.13,m+.02,.02),P(r-.13,m+.024,.02),P(r-.13,m-.024,.02),'dark',4)
# ---- ce qu'on laisse trainer
@piece('cireuse','Cireuse à parquet','bureaux',True)
def polisher(g): g.lathe((0,.03,.04),[(.25,0),(.26,.1),(.18,.22)],'orange',10); g.lathe((0,0,.04),[(.24,0),(.24,.04)],'black',10); g.bar((0,.22,0),(0,.95,-.2),.025,'chrome'); g.bar((-.2,.95,-.2),(.2,.95,-.2),.025,'black'); g.box((-.09,.55,-.19),(.09,.8,-.09),'red'); g.chain([(.06,.6,-.18),(.24,.2,-.2),(.22,.02,.1),(.0,.015,.34)],.014,'yellow',4)
@piece('pointeuse','Pointeuse et ses cartes','bureaux')
def clocking(g):
    """au mur, le bas a l'origine"""
    g.box((-.34,0,0),(.34,.48,.14),'metaldark'); pin(g,'pointeuse',-.32,.32,.01,.467,.147); g.box((.46,-.16,0),(1.0,.56,.05),'walnut'); [g.box((.5+i*.12,-.1+j*.16,.05),(.59+i*.12,.03+j*.16,.07),('paper','yellow','paper','pink')[(i*3+j)%4]) for i in range(4) for j in range(4) if (i*5+j)%7]
@piece('panneau-mouille','Panneau de sol mouillé','bureaux')
def wetsign(g):
    for s in(-1,1): q=[(-.17,0,s*.14),(.17,0,s*.14),(.15,.55,s*.015),(-.15,.55,s*.015)][::s]; g.quad(*q,'yellow',4); p=lambda x,t:(x,.55*t,s*(.146-.125*t)); g.sign(*((p(-.14,.12),p(.14,.12),p(.13,.85),p(-.13,.85)) if s>0 else (p(.14,.12),p(-.14,.12),p(-.13,.85),p(.13,.85))),'mouille')
@piece('seau-serpillere','Seau et serpillière','bureaux')
def mop(g): g.lathe((0,0,.06),[(.17,0),(.2,.3)],'blue',8,cap='water'); g.bar((.02,.2,.06),(.06,1.35,-.12),.015,'yellow'); g.lathe((.02,.08,.06),[(.02,.28),(.11,.1),(.09,0)][::-1],'white',7); [g.lathe((s*.13,0,.06),[(.03,-.02),(.03,.02)],'black',6,'x') for s in(-1,1)]
@piece('papier-toilette','Rouleau en fuite','bureaux')
def tissue(g,l=2.6): P=[(.0+.16*sin(i*1.1),i*l/8) for i in range(9)]; [g.quad((a-.06,.013,b),(c-.06,.013,d),(c+.06,.013,d),(a+.06,.013,b),'white',4) for (a,b),(c,d) in zip(P,P[1:])]; g.lathe((P[-1][0]-.06,.06,P[-1][1]),[(.06,0),(.06,.12)],'paper',7,'x',cap='cardboard')
@piece('campement','Campement du stagiaire','bureaux')
def camp(g):
    g.slab([(-.36,.06,.95),(.36,.06,.95),(.38,.06,-.7),(-.38,.06,-.7)],.05,'fabricblue'); g.slab([(-.34,.12,.9),(.34,.12,.9),(.36,.12,-.2),(-.2,.12,-.5)],.05,'orange'); g.box((-.26,.06,-.78),(.26,.17,-.46),'white'); g.lathe((.52,0,-.55),[(.06,0),(.05,.03),(.012,.05),(.012,.22)],'metaldark',6); g.lathe((.52,.2,-.55),[(.1,0),(.05,.12)],'yellow',7,caps=(0,1)); g.lathe((.5,0,-.2),[(.04,0),(.04,.09)],'red',6); [g.box((.42,i*.035,.1),(.66,.032+i*.035,.28),COLS[i]) for i in range(3)]; g.box((-.6,0,.2),(-.46,.09,.5),'black'); g.box((-.62,0,.62),(-.48,.09,.92),'black')
    g.quad((.38,.014,.75),(.72,.014,.75),(.72,.014,.42),(.38,.014,.42),'cardboard',4); [g.lathe((.55+.09*a,.02,.58+.08*b),[(.035,0),(.03,.012)],'red',5) for a,b in((0,0),(1,.5),(-.8,.8))]
@piece('parapluies','Porte-parapluies (et raquette)','bureaux',True)
def umbrellas(g):
    g.lathe((0,0,0),[(.17,0),(.19,.55)],'brass',9,cap='black'); [g.chain([(.08*cos(a),.1,.08*sin(a)),(.11*cos(a),.75,.11*sin(a)),(.12*cos(a),.86,.12*sin(a)),(.17*cos(a),.9,.17*sin(a)),(.2*cos(a),.84,.2*sin(a))],[.04,.035,.012,.012,.012],m,5) for a,m in((.4,'red'),(2.2,'black'),(3.9,'green'))]; g.bar((0,.3,.05),(.02,.82,.08),.016,'wood'); g.lathe((.03,.98,.07),[(.15,0),(.15,.02)],'yellow',10,'z',cap='paper')
@piece('cactus','Cactus en pot','bureaux')
def cactus(g): g.lathe((0,0,0),[(.05,0),(.065,.09)],'steel',7,cap='soil'); g.lathe((0,.09,0),[(.035,0),(.045,.1),(.03,.17),(.0,.19)],'turf',6); g.chain([(.03,.14,0),(.08,.15,0),(.085,.2,0)],.018,'turf',5); g.ball((0,.285,0),.018,'pink',5,3)
@piece('sapin-mini','Mini-sapin de bureau','fête')
def minitree(g): g.lathe((0,0,0),[(.05,0),(.06,.06)],'red',6,cap='soil'); [g.lathe((0,.07+i*.09,0),[(.13-i*.03,0),(.01,.14)],'foliage',7,caps=(1,0)) for i in range(3)]; [spark(g,i,((.115-.022*i)*cos(i*2.3),.09+.065*i,(.115-.022*i)*sin(i*2.3)),.014) for i in range(4)]; g.ball((0,.4,0),.025,'gold',5,4)
@piece('agrafeuse-gelee','Agrafeuse en gelée','bureaux')
def jelly(g): g.lathe((0,0,0),[(.16,0),(.17,.015)],'white',9); g.box((-.11,.015,-.08),(.11,.1,.08),'lime'); g.box((-.08,.1,-.015),(.09,.125,.02),'red'); g.box((-.08,.125,-.01),(.05,.14,.015),'black')
@piece('gobelets','Pyramide de gobelets','bureaux')
def cups(g): [g.lathe(((i-(3-j)/2)*.085,j*.1,0),[(.04,0),(.03,.095)],'white' if (i+j)%2 else 'red',6) for j in range(4) for i in range(4-j)]
@piece('peluche','Pieuvre en peluche','bureaux')
def octopus(g): g.ball((0,.13,0),.09,'purple',8,5,1.1); [g.chain([(.06*cos(a),.07,.06*sin(a)),(.12*cos(a),.03,.12*sin(a)),(.16*cos(a),.045,.16*sin(a))],[.028,.022,.012],'purple',4) for a in[k*pi/3+.3 for k in range(6)]]; [g.box((s*.035-.014,.13,.078),(s*.035+.014,.165,.094),'white') for s in(-1,1)]; [g.box((s*.035-.006,.135,.092),(s*.035+.006,.152,.098),'black') for s in(-1,1)]
@piece('pizza','Cartons de pizza','bureaux')
def pizza(g,n=3):
    for i in range(n):
        with g.move(.01*(i%2),i*.045,0,i*13-9): g.box((-.17,0,-.17),(.17,.043,.17),'cardboard')
    with g.move(0,n*.045,0,20): g.box((-.17,0,-.17),(.17,.02,.17),'cardboard'); g.lathe((0,.02,0),[(.15,0),(.15,.012)],'dough',9); [g.lathe((.08*cos(a),.03,.08*sin(a)),[(.028,0),(.026,.008)],'red',5) for a in(0,1.3,2.6,4.1)]; g.quad((-.17,.02,-.17),(.17,.02,-.17),(.17,.32,-.26),(-.17,.32,-.26),'cardboard',4); g.quad((.17,.02,-.17),(-.17,.02,-.17),(-.17,.32,-.26),(.17,.32,-.26),'cardboard',4)
@piece('post-it','Mur de post-it','bureaux')
def notes(g,w=.9,h=.4,n=13):
    r=random.Random(int(w*100+n))
    for i in range(n): x,y=-w/2+w*r.random(),h*r.random(); s=.045; t=r.random()*.4-.2; g.quad(*[(x+a*s-b*s*t,y+b*s+a*s*t,.012+.001*(i%4)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],('yellow','pink','lime','yellow','sky')[i%5],4)
# ---- plafonds et circulations
@piece('dalle-ouverte','Dalle de plafond manquante','bureaux')
def hatch(g,n=5):
    """le plafond est a l'origine"""
    g.quad((-.5,-.008,-.5),(.5,-.008,-.5),(.5,-.008,.5),(-.5,-.008,.5),'black',4); [g.box(*q,'metal','T') for q in(((-.53,-.03,-.53),(.53,-.0,-.49)),((-.53,-.03,.49),(.53,0,.53)),((-.53,-.03,-.49),(-.49,0,.49)),((.49,-.03,-.49),(.53,0,.49)))]
    r=random.Random(n)
    for i in range(n): x,z=r.random()*.7-.35,r.random()*.7-.35; l=.25+.35*r.random(); g.chain([(x,0,z),(x+.03,-l*.6,z+.02),(x+.1*r.random(),-l,z+.08)],.013,('red','blue','yellow','green','black')[i%5],4)
    with g.move(.42,-.02,.1,8,1,0,-62): g.box((-.9,-.03,-.45),(0,0,.45),'ceiling')
@piece('crayons-plafond','Crayons plantés au plafond','bureaux')
def pencils(g,n=9,w=1.1):
    r=random.Random(int(n+w*10))
    for i in range(n): x,z=w*(r.random()-.5),w*(r.random()-.5); a,b=.05*(r.random()-.5),.05*(r.random()-.5); g.bar((x,0,z),(x+a,-.15,z+b),.012,('yellow','yellow','red','blue')[i%4]); g.box((x+a-.014,-.175,z+b-.014),(x+a+.014,-.15,z+b+.014),'pink')
@piece('enseigne-service','Enseigne pendue','bureaux')
def hanging(g,n='compta',w=1.5):
    """le plafond est a l'origine"""
    h=w*SIGNS[n][3]/SIGNS[n][2]; y=-.24-h; [g.bar((s*w*.4,0,0),(s*w*.4,-.24,0),.008,'metaldark') for s in(-1,1)]; g.box((-w/2-.03,y-.03,-.025),(w/2+.03,y+h+.03,.025),'metaldark'); pin(g,n,-w/2,w/2,y,y+h,.034); back(g,n,-w/2,w/2,y,y+h,-.034)
@piece('circuit','Ligne de départ des chaises','bureaux')
def startline(g,w=1.6): [g.quad((-.2+i*.1,.013,-w/2+(j+1)*.1),(-.1+i*.1,.013,-w/2+(j+1)*.1),(-.1+i*.1,.013,-w/2+j*.1),(-.2+i*.1,.013,-w/2+j*.1),'white' if (i+j)%2 else 'black',4) for i in range(4) for j in range(round(w/.1))]
@piece('grille-depart','Place de grille en scotch','bureaux')
def gridbox(g,n=1): [g.quad(*q,'white',4) for q in(((-.35,.013,-.3),(-.35,.013,.3),(-.3,.013,.3),(-.3,.013,-.3))[::1],((-.35,.013,.35),(.3,.013,.35),(.3,.013,.3),(-.35,.013,.3)),((-.35,.013,-.3),(.3,.013,-.3),(.3,.013,-.35),(-.35,.013,-.35)))]
@piece('chaise-course','Chaise de course (numérotée)','bureaux',True)
def racer(g,mat='red',n='n60'):
    [g.bar((0,.09,0),(.26*cos(a),.07,.26*sin(a)),.022,'black') for a in[k*2*pi/5+.2 for k in range(5)]]; [g.ball((.27*cos(a),.04,.27*sin(a)),.04,'black',5,4) for a in[k*2*pi/5+.2 for k in range(5)]]; g.bar((0,.08,0),(0,.42,0),.03,'chrome',6); g.box((-.25,.42,-.22),(.25,.52,.26),mat); g.box((-.24,.56,-.27),(.24,1.05,-.19),mat); g.bar((0,.45,-.2),(0,.62,-.24),.03,'chrome'); back(g,n,-.15,.15,.66,.96,-.282); [g.bar((s*.28,.66,-.18),(s*.28,.66,.14),.025,'black') for s in(-1,1)]; [g.bar((s*.28,.66,.0),(s*.22,.44,.0),.018,'black') for s in(-1,1)]; g.chain([(.24,1.02,-.24),(.26,1.35,-.3)],.01,'chrome',4); g.quad((.26,1.35,-.3),(.26,1.17,-.27),(.27,1.17,-.5),(.27,1.33,-.52),'checker',4); g.quad((.27,1.33,-.52),(.27,1.17,-.5),(.26,1.17,-.27),(.26,1.35,-.3),'checker',4)
# ---- le bureau explose : c'etait un œuf
@piece('micro-ondes','Micro-ondes explosé','bureaux',True)
def microwave(g):
    g.box((-.36,0,-.24),(.36,.05,.24),'beige'); g.box((-.36,.05,-.24),(-.31,.44,.24),'soot'); g.box((.12,.05,-.24),(.36,.44,.24),'beige'); g.box((-.31,.05,-.24),(.12,.44,-.2),'soot'); g.quad((-.36,.44,.24),(.36,.44,.24),(.3,.62,-.2),(-.4,.56,-.24),'beige',4); g.quad((.36,.44,.24),(-.36,.44,.24),(-.4,.56,-.24),(.3,.62,-.2),'soot',4)
    with g.move(-.34,.0,.25,-62): g.box((0,.02,0),(.46,.4,.04),'black'); g.box((.38,.06,.04),(.42,.36,.08),'chrome')
    with g.on(glow=(.9,.3,.08)): g.box((-.2,.05,-.1),(-.02,.08,.06),'orange'); g.box((.17,.32,.24),(.31,.38,.246),'ledred')
    g.ball((-.1,.1,.02),.07,'dough',6,4,.7); g.ball((-.1,.15,.02),.035,'orange',6,4,.7)
@piece('omelette','Éclats d’œuf','bureaux')
def splat(g,r=.3,seed=1):
    """a plat ; l'origine est la surface"""
    q=random.Random(seed); n=9
    for c,k,y in(('white',1,.012),('yellow',.45,.018)): P=[(r*k*(.7+.5*q.random())*cos(2*pi*i/n),y,-r*k*(.7+.5*q.random())*sin(2*pi*i/n)) for i in range(n)]; g.fan(P,c)
@piece('suie','Trace de suie','bureaux')
def soot(g,r=1.0,seed=1,flip=False): q=random.Random(seed); n=14; P=[(r*(1.15 if i%2 else .62)*(.8+.4*q.random())*cos(2*pi*i/n),.01,-r*(1.15 if i%2 else .62)*(.8+.4*q.random())*sin(2*pi*i/n)) for i in range(n)]; k=-.01 if flip else .01; [g.fan([(0,k,0),(a[0],k,a[2]),(b[0],k,b[2])][::-1 if flip else 1],'soot') for a,b in zip(P,P[1:]+P[:1])]
@piece('extincteur','Extincteur','bureaux')
def extinguisher(g): g.lathe((0,0,0),[(.09,0),(.095,.03),(.095,.4),(.04,.48),(.04,.54)],'red',8); g.box((-.09,.54,-.02),(.07,.58,.02),'black'); g.chain([(.04,.52,0),(.14,.44,.03),(.13,.2,.06)],.016,'black',4); g.box((-.05,.18,.09),(.05,.3,.1),'white')
# ---- les chefs
@piece('velo-appartement','Vélo d’appartement (porte-manteau)','bureaux',True)
def bike(g):
    g.box((-.25,0,-.55),(.25,.06,-.47),'metaldark'); g.box((-.25,0,.47),(.25,.06,.55),'metaldark'); g.bar((0,.05,-.5),(0,.05,.5),.035,'metal'); g.lathe((-.05,.36,.28),[(.28,0),(.28,.1)],'red',12,'x',cap='metaldark'); g.bar((0,.06,-.2),(0,.78,-.32),.03,'metal'); g.box((-.13,.78,-.45),(.13,.86,-.18),'black'); g.bar((0,.4,.3),(0,1.02,.42),.03,'metal'); g.bar((-.24,1.05,.4),(.24,1.05,.4),.025,'black'); g.box((-.08,1.03,.42),(.08,1.15,.46),'screen'); [g.bar((s*.06,.36,.05),(s*.16,.36+s*.16,.05),.018,'chrome') for s in(-1,1)]
    g.slab([(-.26,.55,-.46),(.26,.55,-.46),(.22,.95,-.4),(-.22,.95,-.4)][::-1],.05,'fabricgrey'); g.chain([(-.2,1.06,.38),(-.12,.8,.44),(-.16,.62,.46)],.03,'purple',4)
@piece('aquarium','Aquarium','bureaux',True)
def tank(g,w=2.0,h=1.35,d=.55):
    y=.7; g.box((-w/2,0,-d/2),(w/2,y,d/2),'walnut','B'); [g.box((-w/2+.06+i*w/3,.08,d/2),(-w/2-.06+(i+1)*w/3,y-.08,d/2+.015),'wood') for i in range(3)]; g.box((-w/2,y,-d/2),(w/2,y+.08,d/2),'turf'); g.quad((-w/2,y+.08,-d/2+.012),(w/2,y+.08,-d/2+.012),(w/2,h,-d/2+.012),(-w/2,h,-d/2+.012),'sky',4)
    [g.box((sx*w/2-(.03 if sx>0 else 0),y,sz*d/2-(.03 if sz>0 else 0)),(sx*w/2+(0 if sx>0 else .03),h,sz*d/2+(0 if sz>0 else .03)),'metaldark','TB') for sx in(-1,1) for sz in(-1,1)]; g.box((-w/2,h-.05,-d/2),(w/2,h,d/2),'metaldark')
    with g.on(glow=(.55,.75,.9)): g.quad((-w/2+.03,h-.054,-d/2+.03),(w/2-.03,h-.054,-d/2+.03),(w/2-.03,h-.054,d/2-.03),(-w/2+.03,h-.054,d/2-.03),'lamp',4)
    [g.chain([(x,y+.08,z),(x+.04,y+.2,z),(x-.02,y+.34+.05*(i%2),z)],[.03,.035,.008],'lime' if i%2 else 'green',4) for i,(x,z) in enumerate(((-.8,.05),(-.68,-.1),(.72,0),(.84,-.12),(.1,-.14)))]; g.box((.28,y+.08,-.1),(.5,y+.28,.08),'stone'); [g.box((.28+i*.085,y+.28,-.1),(.33+i*.085,y+.32,.08),'stone') for i in range(3)]; g.box((.35,y+.08,.08),(.43,y+.2,.084),'black')
@piece('putting','Tapis de golf','bureaux')
def golf(g,l=3.2):
    g.box((-l/2,0,-.22),(l/2,.012,.22),'turf','B'); g.lathe((l/2-.3,.0125,0),[(.07,0),(.07,.002)],'black',9,caps=(0,1)); g.bar((l/2-.3,.01,0),(l/2-.3,.34,0),.006,'white'); g.slab([(l/2-.3,.2,.004),(l/2-.12,.27,.004),(l/2-.3,.34,.004)],.006,'red'); [g.ball((x,.035,z),.022,'white',5,4) for x,z in((-.9,.05),(-.4,-.12),(.95,.14),(1.0,-.06),(l/2+.25,.4))]
@piece('buste-dore','Buste doré du patron','bureaux',True)
def bust(g,w=.6,h=1.75):
    b=.95; g.box((-w/2,0,-w/2),(w/2,.1,w/2),'marbledark'); g.box((-w/2+.06,.1,-w/2+.06),(w/2-.06,b-.08,w/2-.06),'marble'); g.box((-w/2,b-.08,-w/2),(w/2,b,w/2),'marbledark'); g.box((-.18,.45,w/2-.06),(.18,.6,w/2-.045),'brass')
    g.lathe((0,b,0),[(.1,0),(.12,.05),(.26,.2),(.24,.3),(.08,.36),(.08,.42)],'gold',8); g.ball((0,b+.56,0),.17,'gold',8,6,1.2); g.box((-.1,b+.46,.13),(.1,b+.5,.19),'gold'); g.spike((0,b+.6,.15),(0,b+.53,.24),.035,'gold'); [g.box((s*.06-.025,b+.6,.13),(s*.06+.025,b+.64,.17),'black') for s in(-1,1)]; g.lathe((0,b+.66,-.02),[(.18,0),(.19,.04),(.1,.12)],'gold',8)
    g.lathe((.04,b+.72,0),[(.2,0),(.19,.05),(.09,.2),(.03,.3)],'red',8); g.lathe((.04,b+.70,0),[(.22,0),(.22,.06)],'white',9); g.ball((.05,b+1.02,.02),.05,'white',5,4)
@piece('machine-a-ecrire','Machine à écrire','bureaux')
def typewriter(g): g.box((-.2,0,-.16),(.2,.08,.2),'green'); g.box((-.2,.08,-.16),(.2,.17,.0),'green'); g.lathe((-.24,.2,-.08),[(.035,0),(.035,.48)],'black',7,'x'); g.quad((-.12,.2,-.1),(.12,.2,-.1),(.12,.42,-.16),(-.12,.42,-.16),'paper',4); g.quad((.12,.2,-.1),(-.12,.2,-.1),(-.12,.42,-.16),(.12,.42,-.16),'white',4); [g.box((-.16+i*.045,.08,.02+j*.05),(-.13+i*.045,.1,.05+j*.05),'white','B') for i in range(8) for j in range(3)]
@piece('table-basse','Table basse et ses magazines','bureaux',True)
def lowtable(g,w=1.0,h=.42,d=.6): g.box((-w/2,h-.05,-d/2),(w/2,h,d/2),'walnut'); commun.legs(g,w/2-.06,d/2-.06,h-.05,.03,'metaldark'); [g.box((x-.13,h+.012*(i%2),z-.09),(x+.13,h+.012+.012*(i%2),z+.09),c,'B') for i,(x,z,c) in enumerate(((-.3,.05,'pink'),(-.22,-.08,'blue'),(.05,.1,'yellow'),(.3,-.05,'green')))]; g.lathe((.3,h,.17),[(.07,0),(.08,.03)],'chrome',7,cap='soot')
@piece('tapis-de-course','Tapis de course jamais déballé','bureaux',True)
def treadmill(g,w=.8,h=1.35,d=1.7):
    g.box((-w/2,.12,-d/2),(w/2,.52,d/2),'cardboard'); [g.box((-w/2-.005,0,z-.06),(w/2+.005,.12,z+.06),'wood') for z in(-d*.38,0,d*.38)]; g.box((-w/2+.05,.52,-d/2+.02),(w/2-.05,h,-d/2+.26),'bubblewrap'); g.box((-w/2+.0,h-.12,-d/2),(w/2,h,-d/2+.3),'bubblewrap'); [g.box((-w/2-.008,.12,z-.03),(w/2+.008,.528,z+.03),'red','B') for z in(-.3,.35)]; [g.slab([(0,.53,.02),(s*.2,.7,-.06),(s*.24,.56,.1)][::s],.03,'red') for s in(-1,1)]; pin(g,'treadmill',-w/2+.12,w/2-.12,.15,.486,d/2+.012)
@piece('trophee-truite','Truite de concours','bureaux')
def trout(g,w=.9): h=w*40/72; g.box((-w/2-.04,-h/2-.04,0),(w/2+.04,h/2+.04,.04),'gold','N'); pin(g,'truite',-w/2,w/2,-h/2,h/2,.05); g.chain([(-w*.3,.05,.1),(-w*.1,.08,.12),(w*.12,.07,.12),(w*.24,.05,.1)],[.02,.085,.07,.02],'feather',7); g.slab([(w*.22,.05,.1),(w*.36,-.06,.1),(w*.36,.17,.1)],.02,'feather'); g.box((-w*.2,.09,.17),(-w*.17,.12,.2),'black')
@piece('globe-bar','Globe (il s’ouvre : c’est un bar)','bureaux',True)
def globe(g): commun.legs(g,.2,.2,.42,.025,'walnut'); g.lathe((0,.4,0),[(.33,0),(.33,.05)],'brass',12); g.ball((0,.62,0),.3,'water',12,7); [g.slab([(.31*sin(a),.55+.08*i,.31*cos(a)),(.31*sin(a+.5),.52+.08*i,.31*cos(a+.5)),(.27*sin(a+.45),.75+.04*i,.27*cos(a+.45)),(.27*sin(a+.05),.78+.03*i,.27*cos(a+.05))],.015,'green') for i,a in enumerate((.2,2.3,4.2))]; g.bar((0,.3,0),(0,1.0,0),.02,'brass'); g.ball((0,1.0,0),.03,'brass',5,4)
@piece('telescope','Télescope (vue sur les voisins)','bureaux',True)
def telescope(g): [g.bar((.24*cos(a),0,.24*sin(a)),(0,1.05,0),.022,'walnut') for a in(.4,2.5,4.6)]; g.chain([(0,1.0,-.34),(0,1.14,0),(0,1.3,.4)],[.035,.05,.07],'brass',8); g.lathe((0,1.28,.36),[(.085,0),(.085,.05)],'gold',8,'z')
@piece('maquette-tour','Maquette de la ville','bureaux',True)
def cityscape(g,w=1.0,h=1.0,d=1.0):
    g.box((-w/2,0,-d/2),(w/2,.6,d/2),'walnut'); g.box((-w/2-.03,.6,-d/2-.03),(w/2+.03,.66,d/2+.03),'brass'); g.quad((-w/2,.668,d/2),(w/2,.668,d/2),(w/2,.668,-d/2),(-w/2,.668,-d/2),'turf'); [g.quad((x-.05,.676,d/2),(x+.05,.676,d/2),(x+.05,.676,-d/2),(x-.05,.676,-d/2),'metaldark') for x in(-w*.24,w*.2)]; g.quad((-w/2,.68,.05),(w/2,.68,.05),(w/2,.68,-.05),(-w/2,.68,-.05),'metaldark')
    for i,(x,z,a,q) in enumerate(((-.38,-.32,.15,.16),(-.4,.28,.17,.1),(-.08,-.3,.16,.22),(.02,.3,.13,.14),(.36,-.28,.17,.12),(.38,.3,.15,.2),(-.12,.16,.1,.07))):
        with g.on(glow=(.55,.5,.4)): g.box((x*w-a/2,.67,z*d-a/2),(x*w+a/2,.67+q,z*d+a/2),('winwarm','wincool')[i%2],'TB',stretch=.4)
        g.quad((x*w-a/2,.67+q,z*d+a/2),(x*w+a/2,.67+q,z*d+a/2),(x*w+a/2,.67+q,z*d-a/2),(x*w-a/2,.67+q,z*d-a/2),'roof')
    g.box((.02*w-.09,.67,-.09),(.02*w+.09,h-.02,.09),'gold'); g.box((.02*w-.1,h-.12,-.1),(.02*w+.1,h-.09,.1),'red'); [g.ball((x*w,.71,z*d),.035,'foliage',5,4) for x,z in((-.3,.02),(.12,-.12),(.28,.1),(-.18,.36),(.2,-.38))]; pin(g,'logob',-.32,.32,.24,.44,d/2+.01)
@piece('porte-coffre','Porte de coffre-fort','bureaux')
def vaultdoor(g,w=.72,h=1.7):
    """ouverte ; le gond est a l'origine, la face vers le sud"""
    g.box((0,.05,-.11),(w,h,.0),'metal'); g.box((.05,.1,0),(w-.05,h-.05,.035),'metaldark'); m=(w/2,h*.55); g.lathe((m[0],m[1],.035),[(.25,0),(.25,.03),(.2,.05)],'chrome',14,'z'); [g.bar((m[0]-.21*cos(a),m[1]-.21*sin(a),.1),(m[0]+.21*cos(a),m[1]+.21*sin(a),.1),.02,'gold') for a in(.3,.3+pi/3,.3+2*pi/3)]; g.ball((m[0],m[1],.1),.05,'gold',6,4); [g.lathe((w,y,-.055),[(.035,0),(.035,.07)],'gold',7,'x') for y in(.3,.65,1.0,1.4)]; [g.box((-.03,y,-.12),(.08,y+.16,.03),'metaldark') for y in(.2,1.35)]; g.box((w*.3,.2,.036),(w*.7,.36,.05),'black'); [g.box((w*.33+i*.06,.24,.05),(w*.33+i*.06+.04,.31,.055),'ledred' if i<2 else 'leds') for i in range(4)]
# ---- le chantier
@piece('touret','Touret de câble','chantier',True)
def drum(g,r=.5,w=.8): [g.lathe((x,r,0),[(r,0),(r,.06)],'plywood',12,'x') for x in(-w/2,w/2-.06)]; g.lathe((-w/2+.06,r,0),[(r*.72,0),(r*.72,w-.12)],'cables',12,'x',caps=(0,0)); [g.lathe((x,r,0),[(.06,0),(.06,.01)],'black',7,'x') for x in(-w/2-.008,w/2)]; g.chain([(0,r*1.7,.05),(.05,r,r*.8),(.1,.03,r*1.2),(-.3,.02,r*1.5)],.022,'red',4)
@piece('radio-chantier','Radio de chantier','chantier')
def radio(g): g.box((-.2,0,-.08),(.2,.24,.08),'yellow'); [g.lathe((s*.11,.11,.08),[(.075,0),(.07,.015)],'black',8,'z',cap='grille') for s in(-1,1)]; g.box((-.05,.16,.08),(.05,.21,.09),'leds'); g.bar((.16,.24,0),(.3,.62,0),.006,'chrome'); g.chain([(-.17,.24,0),(-.12,.31,0),(.12,.31,0),(.17,.24,0)],.014,'black',4)
@piece('pots-peinture','Pots de peinture renversés','chantier')
def paints(g): g.lathe((-.3,0,-.05),[(.13,0),(.13,.28)],'metal',9,cap='yellow'); g.lathe((-.02,0,-.12),[(.13,0),(.13,.28)],'metal',9,cap='blue'); g.lathe((.22,.13,.05),[(.13,0),(.13,.28)],'metal',9,'x',cap='red'); P=[(.5+.5*(.7+.4*((i*7)%5)/5)*cos(2*pi*i/11),.013,.05-.34*(.7+.4*((i*3)%5)/5)*sin(2*pi*i/11)) for i in range(11)]; g.fan(P,'red'); g.box((-.34,.28,.0),(-.31,.3,.3),'wood'); g.box((-.37,.27,.3),(-.28,.31,.42),'yellow')
@piece('pan-peint','Pan de mur à moitié peint','chantier')
def swath(g,w=2.6,h=2.3,mat='yellow'):
    n=int(w/.24)
    for i in range(n): x=-w/2+i*w/n; lo=.35+.5*((i*7)%5)/5; hi=h-.45*((i*5)%7)/7*(i>n*.5); hi>lo and g.quad((x,lo,.012),(x+w/n,lo,.012),(x+w/n,hi,.012),(x,hi,.012),mat,2)
    g.bar((w/2+.12,.05,.3),(w/2-.02,1.75,.1),.016,'wood'); g.lathe((w/2-.16,1.8,.08),[(.05,0),(.05,.28)],mat,7,'x')
@piece('congere','Neige entrée par la fenêtre','chantier')
def drift(g,w=2.2,d=.7,seed=1):
    """le bord exterieur au nord"""
    q=random.Random(seed); n=8; T=[(-w/2+w*i/n,.05+.12*sin(pi*i/n)*(.6+.6*q.random()),d*(.35+.65*sin(pi*i/n)*(.6+.5*q.random()))) for i in range(n+1)]
    for (x,h,e),(y,k,f) in zip(T,T[1:]): g.quad((x,.012,e),(y,.012,f),(y,k,f*.35),(x,h,e*.35),'snow',4); g.quad((x,h,e*.35),(y,k,f*.35),(y,k*.8,0),(x,h*.8,0),'snow',4); g.quad((y,0,0),(x,0,0),(x,h*.8,0),(y,k*.8,0),'snow',4)
@piece('casse-croute','Casse-croûte abandonné','chantier')
def lunch(g): g.box((-.2,0,-.12),(.2,.16,.12),'red'); g.quad((-.2,.16,-.12),(.2,.16,-.12),(.2,.32,-.2),(-.2,.32,-.2),'red',4); g.quad((.2,.16,-.12),(-.2,.16,-.12),(-.2,.32,-.2),(.2,.32,-.2),'white',4); g.lathe((.34,0,0),[(.05,0),(.05,.22),(.035,.24),(.035,.3)],'chrome',7); g.box((-.12,.16,-.05),(.1,.21,.06),'dough'); g.box((-.11,.18,-.06),(.09,.195,.07),'lime')
@piece('potence','Potence et sa poulie','chantier')
def gantry(g,l=2.9):
    """le plafond est a l'origine"""
    g.box((-l/2,-.2,-.07),(l/2,-.04,.07),'yellow'); [g.box((s*l/2-.08,-.2,-.12),(s*l/2+.08,0,.12),'metaldark') for s in(-1,1)]; g.lathe((0,-.3,-.05),[(.13,0),(.13,.1)],'metaldark',9,'z'); [g.box((-.03,-.3,s*.07-.015),(.03,-.1,s*.07+.015),'metal') for s in(-1,1)]
# ---- ce qui bouge
@piece('locomotive','Locomotive du sapin (mobile)','fête')
def loco(g): g.box((-.075,.05,-.2),(.075,.1,.2),'black'); g.lathe((0,.15,-.05),[(.06,0),(.06,.24)],'red',8,'z',cap='gold'); g.box((-.08,.1,-.2),(.08,.27,-.05),'green'); g.box((-.09,.27,-.21),(.09,.29,-.04),'gold'); g.lathe((0,.2,.12),[(.02,0),(.02,.06),(.035,.09)],'gold',6); [g.lathe((s*.08-.01,.055,z),[(.045,0),(.045,.02)],'gold',7,'x') for s in(-1,1) for z in(-.13,0,.13)]; g.slab([(-.08,.03,.2),(.08,.03,.2),(.05,.1,.24),(-.05,.1,.24)],.03,'gold')
@piece('wagon','Wagon de cadeaux (mobile)','fête')
def wagon(g): g.box((-.08,.05,-.15),(.08,.09,.15),'black'); [g.box(*q,'green') for q in(((-.08,.09,-.15),(-.065,.16,.15)),((.065,.09,-.15),(.08,.16,.15)),((-.065,.09,-.15),(.065,.16,-.135)),((-.065,.09,.135),(.065,.16,.15)))]; g.box((-.06,.09,-.12),(.05,.21,0),'gift'); g.box((-.04,.09,.02),(.06,.19,.12),'blue'); g.box((-.02,.21,-.08),(.03,.26,-.03),'yellow'); [g.lathe((s*.08-.01,.055,z),[(.04,0),(.04,.02)],'gold',7,'x') for s in(-1,1) for z in(-.1,.1)]
@piece('mobile-noel','Grand mobile de Noël (tourne)','fête')
def carousel(g):
    """le milieu de l'etoile est a l'origine ; il pend du plafond"""
    g.bar((0,0,0),(0,.62,0),.02,'brass')
    with g.on(glow=(1.7,1.35,.7)):
        for i in range(8):
            a=2*pi*i/8+pi/8; p=lambda r,t:(r*cos(t),0,-r*sin(t)); r=.95 if i%2 else .7
            for s in(-1,1): q=[p(r,a),p(.3,a+pi/8),(0,s*.17,0)]; w=[p(.3,a-pi/8),p(r,a),(0,s*.17,0)]; [g.fan(t if s>0 else t[::-1],'gold') for t in(q,w)]
    n=6
    for i in range(n):
        a=2*pi*i/n; c,s=cos(a),-sin(a); g.bar((.3*c,.12,.3*s),(2.7*c,.12,2.7*s),.016,'brass')
        for r,m in((1.55,COLS[i]),(2.65,COLS[(i+3)%6])):
            g.bar((r*c,.12,r*s),(r*c,-.14,r*s),.006,'white')
            with g.on(glow=(.62,.55,.5)): g.ball((r*c,-.27,r*s),.14,m,9,6)
            g.lathe((r*c,-.15,r*s),[(.04,0),(.04,.04)],'gold',6)
        b=2*pi*(i+1)/n
        for j in range(5): t=(j+.5)/5; x,z=2.7*(c*(1-t)+cos(b)*t),2.7*(s*(1-t)-sin(b)*t); y=.12-.5*t*(1-t); spark(g,i+j,(x,y,z),.035)
        g.chain([(2.7*(c*(1-t)+cos(b)*t),.14-.5*t*(1-t),2.7*(s*(1-t)-sin(b)*t)) for t in(0,.25,.5,.75,1)],.02,'foliage',4,False)
@piece('boule-facettes','Boule à facettes (tourne)','fête')
def disco(g,r=.24):
    """son milieu est a l'origine"""
    n=12; m=7; g.bar((0,r,0),(0,r+.2,0),.01,'metaldark')
    for j in range(m):
        for i in range(n):
            a,b=2*pi*i/n,2*pi*(i+1)/n; p,q=pi*j/m-pi/2,pi*(j+1)/m-pi/2; P=lambda t,u:(r*cos(u)*cos(t),r*sin(u),-r*cos(u)*sin(t)); k=.35+.9*((i*5+j*3)%7)/7
            with g.on(glow=((k*1.2,k*.8,k*1.2),(k*.7,k,k*1.3),(k*1.2,k*1.1,k*.7))[(i+2*j)%3]): g.quad(P(a,p),P(b,p),P(b,q),P(a,q),'white',4)
@piece('poisson','Poisson rouge (nage)','animaux')
def fish(g): g.chain([(0,0,-.07),(0,.005,-.02),(0,0,.05),(0,-.005,.085)],[.008,.035,.032,.008],'fin',6); g.slab([(0,0,-.06),(0,.045,-.13),(0,-.045,-.13)],.006,'fin'); [g.box((s*.03-.005,.005,.045),(s*.03+.005,.017,.057),'black') for s in(-1,1)]
@piece('nacelle','Nacelle du laveur de vitres (en pause)','dehors')
def cradle(g,w=2.6):
    g.box((-w/2,0,-.35),(w/2,.06,.35),'metal'); [g.box((-w/2,y,z-.02),(w/2,y+.04,z+.02),'yellow') for y in(.5,.95) for z in(-.34,.34)]; [g.box((x-.02,.06,z-.02),(x+.02,.95,z+.02),'yellow') for x in(-w/2+.02,0,w/2-.02) for z in(-.34,.34)]; [g.bar((s*w*.42,.95,0),(s*w*.42,9,0),.012,'metaldark') for s in(-1,1)]; [g.bar((s*w*.42,.95,-.34),(s*w*.42,.95,.34),.03,'metaldark') for s in(-1,1)]
    g.lathe((-.6,.06,0),[(.14,0),(.17,.26)],'blue',8,cap='water'); g.box((.15,.06,-.2),(.75,.4,.2),'wood'); g.lathe((.3,.4,0),[(.045,0),(.04,.12)],'red',6); g.box((.5,.4,-.1),(.7,.42,.1),'paper'); g.bar((-.9,.06,.1),(-.85,1.2,.28),.014,'metal'); g.box((-1.0,1.18,.24),(-.7,1.22,.32),'black')
    pin(g,'nacelle',-.72,.72,.42,.9,.366); back(g,'nacelle',-.72,.72,.42,.9,-.366)
@piece('crochet','Crochet et son seau (se balance)','chantier')
def hook(g,l=2.2):
    """le haut du cable est a l'origine"""
    g.bar((0,-l,0),(0,0,0),.012,'black'); g.box((-.07,-l-.16,-.05),(.07,-l,.05),'yellow'); g.chain([(0,-l-.16,0),(0,-l-.24,0),(.07,-l-.32,0),(.13,-l-.26,0)],.02,'metaldark',5); g.lathe((.03,-l-.86,0),[(.13,0),(.17,.3)],'steel',8,cap='cement'); g.chain([(-.13,-l-.56,0),(-.06,-l-.36,0),(.06,-l-.31,0),(.14,-l-.38,0),(.19,-l-.56,0)],.01,'metal',3)
@piece('pigeon','Pigeon (tête mobile)','animaux')
def pigeon(g,mat='feather'):
    g.lathe((0,.12,0),[(.02,-.17),(.05,-.1),(.085,0),(.07,.08),(.03,.13)],mat,7,'z'); g.slab([(-.03,.13,-.13),(.03,.13,-.13),(.035,.12,-.26),(-.035,.12,-.26)],.015,'metaldark'); [g.slab([(s*.075,.09,-.14),(s*.08,.09,.03),(s*.07,.17,.04),(s*.05,.18,-.12)][::s],.015,'metaldark') for s in(-1,1)]; [(g.bar((s*.03,.06,0),(s*.03,0,.01),.007,'pink',3),g.box((s*.03-.015,0,-.01),(s*.03+.015,.008,.04),'pink')) for s in(-1,1)]
@piece('tete-pigeon','Tête de pigeon (mobile)','animaux')
def pigeonhead(g): g.chain([(0,-.06,-.03),(0,.0,0),(0,.05,.01)],[.045,.035,.03],'green',6,False); g.ball((0,.07,.015),.036,'feather',6,4); g.spike((0,.068,.045),(0,.055,.085),.012,'black'); [g.box((s*.03-.004,.072,.02),(s*.03+.004,.084,.032),'orange') for s in(-1,1)]
@piece('grue','Flèche de grue (tourne)','dehors')
def jib(g):
    """l'axe est a l'origine"""
    for a,b in((-9,26),): 
        [g.bar((a,y,z),(b,y if y<1 else .55,z),.09,'yellow') for y,z in((0,-.55),(0,.55),(1.3,0))]; n=16
        for i in range(n): x0,x1=a+(b-a)*i/n,a+(b-a)*(i+1)/n; t=1.3-.75*(x0-a)/(b-a); u=1.3-.75*(x1-a)/(b-a); [g.bar((x0,0,s*.55),(x1,u,0),.05,'yellow',3) for s in(-1,1)]; g.bar((x0,0,-.55),(x1,0,.55),.05,'yellow',3)
    g.box((-9,-1.6,-.9),(-6.5,-.05,.9),'concrete'); g.box((.6,-1.7,-.7),(2.0,-.1,.7),'yellow'); g.box((2.0,-1.3,-.6),(2.02,-.4,.6),'glassdark'); g.bar((0,0,0),(0,4,0),.1,'yellow'); g.bar((0,4,0),(18,.7,0),.04,'metaldark',3); g.bar((0,4,0),(-7.5,1.2,0),.04,'metaldark',3); g.bar((17,0,0),(17,-9,0),.03,'black',3); g.box((16.7,-9.6,-.3),(17.3,-9,.3),'metaldark')
    with g.on(glow=(3,.4,.3)): g.box((25.8,.6,-.2),(26.2,1.0,.2),'ledred'); g.box((-.2,4,-.2),(.2,4.4,.2),'ledred')
def movers(Part):
    """nom du maillage : piece, place (celle que l'index retient), lumiere propre"""
    out=[]
    for n,i,at,k in(('train','locomotive',(-2.94,0,-.6),.85),('wagon','wagon',(-3.0,0,-1.0),.85),('mobile','mobile-noel',(0,U+2.55,0),.6),('disco','boule-facettes',(17.1,A+2.75,8.4),.5),('fish','poisson',(14.9,M+1.05,-14.27),1.1),('nacelle','nacelle',(3.6,M+.4,15.7),.42),('hook','crochet',(13.3,U+2.86,9.2),.62),('pigeon','pigeon',(3,U+.85,-14.95),.5),('beak','tete-pigeon',(3,U+1.0,-14.85),.5),('jib','grue',(44,33.5,-36),.55)):
        p=Part(); p.glow=(k,k*.97,k*.95); put(p,i,0,0,0); PLACED[i]['at']=[[*at,0,1]]; out.append((n,p))
    return out
# ---- les places
def build(g,wall_sign):
    S_=lambda c:('z',c,1); N_=lambda c:('z',c,-1); E_=lambda c:('x',c,1); W_=lambda c:('x',c,-1)
    # -- 60e : l'atrium. Un plafond a caissons peint en ciel, une voie ferree autour du sapin
    y=U+3.2
    for x in(-7,-3.5,0,3.5,7): g.box((x-.09,y-.16,-4),(x+.09,y,4),'brass','T')
    for z in(-4,-1.35,1.35,4): g.box((-7,y-.13,z-.08),(7,y,z+.08),'brass','T')
    for i in range(4):
        for a,b in((-3.92,-1.43),(-1.27,1.27),(1.43,3.92)):
            x0,x1=-6.91+i*3.5,-3.59+i*3.5; g.quad((x0,y-.012,a),(x1,y-.012,a),(x1,y-.012,b),(x0,y-.012,b),'starry',2); e=.16
            with g.on(glow=(.75,.6,.38)): [g.box((x0+e,y-.05,z),(x1-e,y-.012,z+.06),'lamp','T') for z in(a+e,b-e-.06)]
    put(g,'voie-ferree',-4.6,0,-.6,r=1.66)
    # -- le hall
    put(g,'couronne',-18.42,A+1.95,11.4,90,1.35); [put(g,'couronne',x,2.72,-6.5) for x in(-18.2,-11.2,-8.6,3.2,7.2,17.4)]
    put(g,'sucre-orge',-15.52,A+.35,9.52,-90); put(g,'sucre-orge',-15.52,A+.35,13.28,90); put(g,'renne-carton',-13.05,A,14.3,180); put(g,'papier-toilette',-16.4,A,-12.4,20)
    put(g,'tapis',-.4,A,9.1,w=6.4,d=2.0,mat='red'); put(g,'tapis',-13.6,A,12.0,90,w=2.6,d=1.7,mat='green')
    put(g,'cireuse',-15.28,A,1.9,60); put(g,'pointeuse',-15.6,1.1,-1.7,90); wall_sign('objets',S_(3.0),-12.72,-12.08,1.15,1.71,.02,None); wall_sign('syndicat',N_(-2.4),-12.68,-12.12,1.0,1.7,.02,None); put(g,'valises',-12.4,A+2.0,-1.4,96,.8); put(g,'cartons',-12.4,A+2.0,.6,80)
    put(g,'ecran-karaoke',14.35,.95,8.35,90,.85); put(g,'enceinte',14.62,A,6.75,90); put(g,'enceinte',14.62,A,9.95,90); put(g,'micro',16.1,A,8.35,-90); put(g,'etoile-sol',16.9,A,8.35)
    put(g,'cygne',9.9,A+.9,7.78,0,1.1); put(g,'fontaine-chocolat',9.9,A+.9,11.5); wall_sign('mondes',W_(15.6),-1.3,1.3,1.45,2.23,.05,'walnut'); wall_sign('allergie',E_(4.6),-8.45,-7.73,1.15,1.79,.02); put(g,'parapluies',15.9,A,-7.1)
    # -- les toilettes, la reunion
    put(g,'panneau-mouille',-16.0,A,-11.2,35); put(g,'seau-serpillere',-10.45,A,-10.6,-90); put(g,'pizza',-2.6,A+.8,-10.45,20); put(g,'gobelets',-1.0,A+.8,-10.55,12); put(g,'retroprojecteur',-1.9,A+.8,-9.9,160)
    for i,(x,z) in enumerate(((2.9,-9.0),(3.4,-9.2),(2.4,-8.6),(3.7,-8.8),(1.9,-12.1),(-6.6,-12.3),(-7.2,-12.0),(-6.9,-11.7))): put(g,'boulette',x,A,z,i*50)
    # -- les cages d'escalier : graffitis, tuyaux, et celui qui y dort
    def tag(n,x,sg,a,b,y): wall_sign(n,('x',x,sg),a,b,y,y+(b-a)*SIGNS[n][3]/SIGNS[n][2],.004,None)
    tag('tag',-17.625,1,-1.2,.6,A+1.45); tag('courage',-17.625,1,.75,2.45,A+.95); tag('fuite',17.625,-1,-1.2,1.0,A+.85)
    tag('courage',-17.975,-1,-1.0,1.2,M+1.35); tag('tag',17.975,1,-1.1,1.1,M+1.2); tag('fuite',-17.975,-1,-2.4,-.4,U+1.2); tag('courage',17.975,1,.2,2.4,U+1.3)
    put(g,'campement',-16.75,A,.2,180); put(g,'pizza',17.35,A,1.9,40)
    [g.lathe((sg*(19.58-.12*k),0,-sg*4.3),[(r,0),(r,10.4)],m,6,caps=(0,0)) for sg in(-1,1) for k,(m,r) in enumerate((('red',.05),('metal',.035),('brass',.03)))]
    # -- 61e : l'open space
    for x,n in((-5,'compta'),(2.2,'ventes'),(9,'sav')): put(g,'enseigne-service',x,M+3.2,10.6,0,n=n)
    for i,(x,z) in enumerate(((-6.9,8.3),(.2,13.4),(5.6,8.4),(11.6,13.2),(-2.6,8.2),(15.0,11.4))): put(g,'dalle-ouverte',x,M+3.2,z,90*(i%4),n=4+i%3)
    for x,z in((-3.8,10.0),(3.4,11.3),(7.8,11.4)): put(g,'crayons-plafond',x,M+3.2,z,n=9+int(x)%4)
    toys=('machine-a-ecrire','canard-bain','peluche','agrafeuse-gelee','gobelets','pizza'); i=0
    for x in(-5,2.2,9):
        for side in(-1.2,1.2):
            for z,t in((10.0,180),(11.2,0)): s=1 if t else -1; n=toys[(i*5+i//6)%6]; put(g,n,x+side-s*.32,M+.75,z+s*.17,t+(i*37)%50-25,.62 if n=='pizza' else 1); i+=1
    # (ni cactus ni sapin sur les bureaux : dans un defi, on y casse les vraies plantes)
    put(g,'cactus',16.0,M+1.35,7.9); put(g,'sapin-mini',16.0,M+1.35,8.75); put(g,'gobelets',15.9,M+1.35,9.6,90); put(g,'peluche',-8.9,M+1.35,13.1,90)
    # le grand prix des chaises, tout le long du couloir du sud
    put(g,'circuit',-7.3,M,6.6); put(g,'enseigne-service',-7.3,M+3.2,6.6,90,n='grandprix',w=1.6); put(g,'grille-depart',-8.2,M,6.1,180); put(g,'grille-depart',-9.3,M,7.3,180); put(g,'chaise-course',-9.3,M,7.3,90,mat='red',n='n61'); put(g,'chaise-course',12.6,M,-3.2,200,mat='blue',n='n62')
    for x,z in((-3.0,5.6),(1.6,6.9),(6.2,5.7),(10.6,6.8)): put(g,'cone',x,M,z)
    for x,z,x1,z1 in((-7.0,6.0,-3.4,6.4),(-3.4,6.4,1.4,5.9),(1.4,5.9,6.0,6.7),(6.0,6.7,10.4,5.9),(10.4,5.9,13.4,6.4)): put(g,'trace-pneu',(x+x1)/2,M,(z+z1)/2,-math.degrees(math.atan2(z1-z,x1-x)),l=math.hypot(x1-x,z1-z))
    # -- le bureau explose : un œuf au micro-ondes
    put(g,'micro-ondes',-10.55,M,14.28,180); wall_sign('oeuf',S_(6.85),-10.7,-10.16,M+1.2,M+1.68,.02); put(g,'extincteur',-14.3,M,13.9,50)
    for x,z,r,s in((-12.6,12.1,.65,1),(-10.8,10.0,.5,2),(-12.4,7.65,.5,3),(-11.3,13.3,.8,5)): put(g,'suie',x,M,z,s*40,r=r,seed=s)
    put(g,'suie',-12.6,M+3.19,9.8,0,r=1.7,seed=7,flip=True); put(g,'suie',-11.3,M+3.185,13.0,0,r=.9,seed=9,flip=True)
    for x,z,r,s in((-11.7,12.6,.3,1),(-10.7,11.6,.2,2),(-13.0,12.2,.16,3),(-12.9,7.4,.22,4)): put(g,'omelette',x,M+.008,z,0,r=r,seed=s)
    # -- les chefs, la cuisine, les serveurs
    put(g,'velo-appartement',-15.25,M,8.1); put(g,'tapis',-17.4,M,11.0,w=2.6,d=2.0,mat='purple'); put(g,'aquarium',14.9,M,-14.28); put(g,'putting',13.2,M,-8.3); put(g,'tapis',14.6,M,-11.0,w=3.2,d=2.4,mat='red')
    for x,z,t in((-16.2,-8.3,30),(-15.2,-8.6,200),(-16.0,-7.9,120)): put(g,'canard-bain',x,M+.02,z,t)
    put(g,'panneau-mouille',-12.9,M,-13.5,-30); wall_sign('reboot',S_(-14.65),0,1.8,M+1.5,M+2.4,.04,'black',(.6,.65,.6)); wall_sign('siecle',E_(-15.6),-1.3,1.3,M+1.2,M+2.35,.04,'gold'); wall_sign('plage',W_(15.6),-1.1,1.1,M+1.05,M+2.46,.04,'white')
    # -- 62e : la direction
    put(g,'buste-dore',-10.15,U,3.1,90); put(g,'table-basse',-16.4,U,-13.4); put(g,'machine-a-ecrire',-15.3,U+1.1,-10.5,180); put(g,'tapis',-15.6,U,-13.0,w=4.4,d=2.6,mat='purple'); put(g,'crayons-plafond',-12.4,U+3.2,-9.4,n=11)
    put(g,'tapis-de-course',-9.3,U,-9.4); put(g,'trophee-truite',-5.3,U+1.7,-10.2,-90,1.1); put(g,'telescope',-19.05,U,12.5,-120); put(g,'globe-bar',-11.6,U,14.15); put(g,'putting',-10.2,U,10.2,0,.9); wall_sign('coffre',S_(9.6),-7.55,-5.75,U+1.15,U+1.675,.03,'gold'); put(g,'porte-coffre',-8.03,U,8.93,-86)
    g.box((-19.65,U+2.98,6.85),(-19.53,U+3.2,14.65),'gold','T'); g.box((-19.53,U+2.98,14.53),(-5.3,U+3.2,14.65),'gold','T'); [g.box((x-.07,U+3.06,6.85),(x+.07,U+3.2,14.53),'walnut','T') for x in(-17,-14.4,-11.8,-9.2)]
    # -- 62e : le chantier
    put(g,'touret',2.0,U,-13.6); put(g,'brouette',13.4,U,13.6,load='cement'); put(g,'echelle',-4.93,U,-14.2,90,h=2.5,lean=.42); put(g,'radio-chantier',7.56,U+.85,-9.75,-10,.9); put(g,'pots-peinture',-3.9,U,-12.6,30); put(g,'pots-peinture',7.6,U,14.1,190)
    put(g,'pan-peint',9.4,U,-12.9,90,w=2.4); put(g,'pan-peint',14.0,U,-6.85,180,w=2.4,mat='blue'); wall_sign('mur',E_(-4.95),-8.7,-6.95,U+1.2,U+1.965,.004,None); wall_sign('toise',S_(8.75),-4.7,-4.35,U+.5,U+1.7,.01,None); wall_sign('tag',W_(15.6),-1.5,1.5,U+.9,U+2.65,.004,None); put(g,'casse-croute',3.4,U+.5,11.0,20); put(g,'casse-croute',14.7,U+.85,-1.2,80)
    for x,z,t,s,w in((2.0,-14.95,0,1,3.0),(6.8,-14.95,0,2,3.2),(6.8,14.95,180,3,3.2),(11.6,14.95,180,4,3.0),(19.95,-8.55,-90,5,2.2),(19.95,12.4,-90,6,2.4)): put(g,'congere',x,U,z,t,w=w,d=.8,seed=s)
    put(g,'potence',13.3,U+3.2,9.2)
@piece('cartons','Cartons d’archives','bureaux')
def boxes(g): [(g.box((x-.22,y,-.16),(x+.22,y+.26,.16),'cardboard'),g.box((x-.23,y+.2,-.17),(x+.23,y+.28,.17),'cardboard'),g.box((x-.1,y+.05,.16),(x+.1,y+.13,.165),'white')) for x,y in((-.25,0),(.25,0),(.04,.28))]
@piece('boulette','Boulette de papier','bureaux')
def crumple(g): g.lathe((0,.0,0),[(.03,0),(.05,.03),(.035,.075)],'white',5)
@piece('retroprojecteur','Rétroprojecteur','bureaux')
def overhead(g):
    g.box((-.2,0,-.2),(.2,.2,.2),'beige'); g.bar((-.16,.2,-.16),(-.16,.62,-.16),.015,'metaldark'); g.box((-.2,.58,-.12),(-.0,.68,.02),'black'); g.bar((-.16,.6,-.16),(-.08,.62,-.06),.015,'metaldark')
    with g.on(glow=(1.2,1.25,1.3)): g.quad((-.17,.206,.17),(.17,.206,.17),(.17,.206,-.17),(-.17,.206,-.17),'lamp',4); g.sign((-.14,.212,.09),(.14,.212,.09),(.14,.212,-.09),(-.14,.212,-.09),'slide')
@piece('cone','Cône','chantier')
def cone(g): g.box((-.14,0,-.14),(.14,.025,.14),'orange'); g.lathe((0,.02,0),[(.1,0),(.02,.3)],'orange',7); g.lathe((0,.02,0),[(.076,.1),(.058,.17)],'white',7,caps=(0,0))
@piece('trace-pneu','Traces de roulettes','bureaux')
def skid(g,l=4): [g.quad((-l/2,.011,z+.022),(l/2,.011,z+.022),(l/2,.011,z-.022),(-l/2,.011,z-.022),'soot',2) for z in(-.12,.12)]
@piece('tapis','Tapis','commun')
def rug(g,w=2.4,d=1.6,mat='red'): g.quad((-w/2,.012,d/2),(w/2,.012,d/2),(w/2,.012,-d/2),(-w/2,.012,-d/2),mat); [g.box((-w/2+e,.0,s*(d/2-.12)-.03),(w/2-e,.017,s*(d/2-.12)+.03),'gold','B') for e in(.1,) for s in(-1,1)]; [g.box((s*(w/2-.13)-.03,.0,-d/2+.15),(s*(w/2-.13)+.03,.017,d/2-.15),'gold','B') for s in(-1,1)]; [g.box((s*w/2-(.0 if s>0 else .06),0,-d/2+j*d/12+.02),(s*w/2+(.06 if s>0 else .0),.01,-d/2+(j+.5)*d/12),'white','B') for j in range(12) for s in(-1,1)]
@piece('canard-bain','Canard de bain','animaux')
def duck(g,k=1): g.lathe((0,0,0),[(.07,0),(.1,.05),(.06,.1)],'yellow',7); g.slab([(-.04,.05,-.08),(.04,.05,-.08),(.03,.12,-.14),(-.03,.12,-.14)],.02,'yellow'); g.ball((0,.15,.04),.055,'yellow',7,4); g.box((-.022,.135,.085),(.022,.15,.125),'orange'); [g.box((s*.04-.006,.16,.075),(s*.04+.006,.175,.09),'black') for s in(-1,1)]
