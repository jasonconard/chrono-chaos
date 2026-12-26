"""Les petits objets de Trou-les-Mouches : une fonction par piece (origine au sol, au milieu, tournee vers le sud), et leurs places.
Les gros meubles d'origine sont des pieces aussi, dans town.py. Un objet solide a son bloc dans src/app/sim/town.ts ; le reste se traverse et reste contre les murs."""
import math,random
from kit import *
import commun
from commun import legs,hoops
R=random.Random(61)
@piece('crachoir','Crachoir','saloon')
def spittoon(g): g.lathe((0,0,0),[(.11,0),(.15,.07),(.07,.15),(.14,.21)],'gold',8,cap='black')
@piece('roue-fortune','Roue de la malchance','saloon')
def fortune(g,r=.62):
    """au mur, le moyeu a l'origine"""
    g.lathe((0,0,0),[(r+.05,0),(r+.05,.05)],'dark',16,'z'); _wheel(g,r); g.lathe((0,0,.06),[(.06,0),(.04,.05)],'gold',8,'z'); g.slab([(-.07,r+.14,.09),(0,r-.06,.09),(.07,r+.14,.09)],.03,'red')
def _wheel(g,r,n=16):
    x,y,w,h=SIGNS['roue']; P=[(cos(2*pi*i/n),sin(2*pi*i/n)) for i in range(n)]; g.face([(a*r,b*r,.056) for a,b in P],[((x+w/2+a*(w/2-1))/1024,1-(y+h/2-b*(h/2-1))/1024) for a,b in P])
@piece('cible','Cible et ses fléchettes','saloon')
def target(g,r=.26):
    x,y,w,h=SIGNS['cible']; P=[(cos(2*pi*i/12),sin(2*pi*i/12)) for i in range(12)]; g.lathe((0,0,0),[(r+.03,0),(r+.03,.05)],'dark',12,'z'); g.face([(a*r,b*r,.056) for a,b in P],[((x+w/2+a*30)/1024,1-(y+h/2-b*30)/1024) for a,b in P])
    for a,b in((.09,.02),(-.16,.15),(.36,-.22),(-.33,-.05)): g.bar((a,b,.03),(a+.01,b+.03,.17),.008,'iron',3); g.box((a-.015,b+.01,.15),(a+.035,b+.055,.21),'red')
@piece('banjo','Banjo','saloon')
def banjo(g): g.lathe((0,.2,0),[(.15,-.03),(.16,.03)],'wood',10,'z',cap='white'); g.bar((0,.33,.0),(0,.80,-.0),.018,'dark'); g.box((-.035,.78,-.02),(.035,.92,.02),'dark'); g.box((-.05,.13,.03),(.05,.15,.045),'dark')
# ---- banque
@piece('pieces-or','Piles de pièces','banque')
def coins(g,n=5):
    for i in range(n): a=i*2.3; r=.05+.035*i; g.lathe((r*cos(a),0,r*sin(a)),[(.032,0),(.032,.03+.025*((i*3)%4))],'gold',7)
@piece('lingots','Lingots','banque')
def ingots(g):
    for y,xs in((0,(-.2,0,.2)),(.09,(-.1,.1)),(.18,(0,))): [g.slab([(x-.07,y+.08,.15),(x+.07,y+.08,.15),(x+.07,y+.08,-.15),(x-.07,y+.08,-.15)],.08,'gold') for x in xs]
@piece('trou-taupe','Trou du tunnelier','banque')
def tunnel(g):
    """un trou dans le plancher, sa terre et sa pelle"""
    g.lathe((0,.012,0),[(.42,0),(.42,.002)],'black',9,caps=(0,1)); [g.lathe((.52*cos(a),0,.52*sin(a)),[(.17,0),(.11,.09),(.03,.13)],'dirtwood',6) for a in(0,.8,1.7,2.6,3.6,4.6,5.5)]
    with g.move(.62,.10,.5,30,1,-82): commun.spade(g)
# ---- eglise
@piece('autel','Autel','église',True)
def altar(g,w=1.4,h=.95,d=.45): g.box((-w/2+.06,0,-d/2+.04),(w/2-.06,h-.08,d/2-.04),'wood','B'); g.box((-w/2,h-.08,-d/2),(w/2,h,d/2),'dark'); g.quad((-.35,h*.35,d/2+.006),(.35,h*.35,d/2+.006),(.35,h+.004,d/2+.006),(-.35,h+.004,d/2+.006),'white'); g.quad((-.35,h+.006,d/2),(.35,h+.006,d/2),(.35,h+.006,-d/2),(-.35,h+.006,-d/2),'white'); g.box((-.05,h*.5,d/2),(.05,h*.86,d/2+.02),'gold'); g.box((-.15,h*.68,d/2),(.15,h*.76,d/2+.021),'gold')
@piece('harmonium','Harmonium','église',True)
def harmonium(g,w=1.3,h=1.1,d=.5):
    """le clavier au sud"""
    g.box((-w/2,0,-d/2),(w/2,h,.02),'dark','B'); g.box((-w/2,.62,.02),(w/2,.72,d/2),'dark'); g.sign((-w/2+.06,.728,d/2-.02),(w/2-.06,.728,d/2-.02),(w/2-.06,.728,.06),(-w/2+.06,.728,.06),'piano'); [g.box((x-.04,0,d/2-.1),(x+.04,.62,d/2-.02),'dark') for x in(-w/2+.05,w/2-.05)]
    [g.lathe((-w/2+.13+i*(w-.26)/8,h,-.12),[(.045,0),(.045,.30+.05*(4-abs(4-i))+.1*(i%2)),(.03,.36+.05*(4-abs(4-i))+.1*(i%2))],'gold',6) for i in range(9)]; g.box((-.28,.05,.05),(-.04,.09,.24),'wood'); g.box((.04,.05,.05),(.28,.09,.24),'wood')
@piece('pupitre','Pupitre','église',True)
def lectern(g): g.lathe((0,0,0),[(.2,0),(.16,.05),(.05,.1),(.05,.95)],'wood',7); g.slab([(-.24,.92,.17),(.24,.92,.17),(.24,1.12,-.17),(-.24,1.12,-.17)],.04,'dark'); g.slab([(-.19,.95,.13),(.19,.95,.13),(.19,1.11,-.13),(-.19,1.11,-.13)],.015,'white'); g.slab([(-.012,.954,.13),(.012,.954,.13),(.012,1.114,-.13),(-.012,1.114,-.13)],.014,'red')
@piece('tronc','Tronc pour les offrandes','église')
def box_(g): g.box((-.12,.75,0),(.12,1.1,.2),'dark'); g.box((-.07,1.1,.06),(.07,1.106,.09),'black'); g.box((-.025,.9,.2),(.025,.97,.22),'gold')
# ---- cimetiere
@piece('fosse','Tombe à louer','cimetière')
def grave(g):
    g.slab([(-.42,.012,.85),(.42,.012,.85),(.42,.012,-.85),(-.42,.012,-.85)],.01,'black'); [g.box(a,b,'dirtwood') for a,b in(((-.5,0,-.92),(-.42,.05,.92)),((.42,0,-.92),(.5,.05,.92)),((-.42,0,-.92),(.42,.05,-.85)),((-.42,0,.85),(.42,.05,.92)))]
    [g.lathe((.85+.2*sin(i*2.1),0,-.6+i*.3),[(.32,0),(.22,.15),(.05,.26)],'track',7,caps=(0,1)) for i in range(5)]
    with g.move(.9,.12,.1,70,1,0,8): commun.spade(g)
@piece('fleurs-tombe','Bouquet fané','cimetière')
def bouquet(g): g.lathe((0,0,0),[(.05,0),(.07,.13)],'rust',6,cap='black'); [(g.bar((0,.1,0),(.13*cos(a),.30+.03*(i%2),.13*sin(a)),.006,'cactus',3),g.ball((.13*cos(a),.31+.03*(i%2),.13*sin(a)),.03,m,5,3)) for i,(a,m) in enumerate(((0,'red'),(1.3,'yellow'),(2.6,'white'),(3.9,'red'),(5.1,'purple')))]
# ---- barbier
@piece('enseigne-dent','Dent géante','barbier')
def tooth(g):
    """pend sous une potence, l'accroche a l'origine ; se voit des deux cotes"""
    g.bar((0,0,0),(0,-.12,0),.012,'iron'); g.box((-.28,-.42,-.09),(.28,-.12,.09),'white'); [g.box((x-.09,-.72,-.08),(x+.09,-.42,.08),'white') for x in(-.18,.18)]; [g.box((x-.08,-.12,-.07),(x+.08,-.07,.07),'white') for x in(-.17,.17)]; [g.box((-.22,-.33,s*.09-.004),(-.16,-.18,s*.09+.004),'glass') for s in(-1,1)]
@piece('bocal-dents','Bocal de dents','barbier')
def jar(g): g.lathe((0,0,0),[(.09,0),(.10,.03),(.10,.17),(.07,.20)],'glass',8,cap='gold'); [g.box((.085*cos(a)-.018,.04+.05*(i%3),.085*sin(a)-.018),(.085*cos(a)+.03,.075+.05*(i%3),.085*sin(a)+.03),'white') for i,a in enumerate((0,.9,1.8,2.7,3.6,4.5,5.4))]
@piece('porte-chapeaux','Patère et ses chapeaux','commun')
def hats(g):
    g.box((-.5,-.05,0),(.5,.05,.03),'dark')
    for x,m in((-.34,'black'),(0,'straw'),(.34,'red')): g.bar((x,0,.03),(x,.03,.13),.014,'gold'); 
    for x,m in((-.34,'black'),(0,'straw')):
        with g.move(x,-.02,.09,0,1,62): g.lathe((0,0,0),[(.19,0),(.19,.015),(.10,.02),(.09,.12),(.04,.13)],m,9)
# ---- sherif
@piece('ratelier','Râtelier à fusils','shérif')
def rack(g,w=1.3):
    """les armes sont en bois : personne ne l'a remarque"""
    [g.box((-w/2,y,0),(w/2,y+.1,.09),'dark') for y in(.55,1.35)]
    for i in range(4): x=-w/2+w*(i+.5)/4; g.bar((x,.86,.13),(x,1.78,.13),.016,'iron'); g.box((x-.03,.62,.09),(x+.03,.98,.16),'wood'); g.slab([(x-.035,.25,.10),(x+.055,.25,.10),(x+.03,.64,.10),(x-.03,.64,.10)],.04,'wood')
@piece('cafetiere','Cafetière et tasse','shérif')
def coffee(g): g.lathe((0,0,0),[(.09,0),(.06,.2),(.065,.21),(.02,.25)],'blue',7); g.bar((.07,.08,0),(.14,.19,0),.014,'blue'); g.chain([(-.07,.18,0),(-.14,.15,0),(-.08,.05,0)],.012,'blue',4,False); g.lathe((.16,0,.1),[(.035,0),(.04,.07)],'white',6,cap='black')
@piece('poele','Poêle à bois','shérif',True)
def stove(g,top=3.2): legs(g,.18,.18,.2,.03,'iron'); g.lathe((0,.16,0),[(.27,0),(.29,.1),(.29,.6),(.22,.7)],'iron',9); g.box((-.1,.34,.26),(.1,.52,.31),'fire',S='fire'); g.box((-.13,.3,.255),(.13,.34,.33),'iron'); g.lathe((0,.86,0),[(.075,0),(.075,top-.86)],'iron',7); [g.lathe((0,y,0),[(.095,0),(.095,.04)],'rust',7,caps=(0,0)) for y in(1.4,2.3)]
# ---- grange, forge
@piece('collier','Collier d’attelage','grange')
def collar(g): g.chain([(.21*sin(t),-.28*cos(t),.06) for t in[2*pi*i/9 for i in range(10)]],.055,'leather',5,False); [g.box((s*.24-.02,-.1,.1),(s*.24+.02,.16,.14),'gold') for s in(-1,1)]
@piece('mangeoire','Mangeoire','grange',True)
def manger(g,w=1.0,h=.8,d=.5): legs(g,w/2-.08,d/2-.08,h*.5,.04); g.slab([(-w/2,h*.45,d/2-.1),(w/2,h*.45,d/2-.1),(w/2,h,d/2),(-w/2,h,d/2)],.03,'wood'); g.slab([(w/2,h*.45,-d/2+.1),(-w/2,h*.45,-d/2+.1),(-w/2,h,-d/2),(w/2,h,-d/2)],.03,'wood'); [g.box((s*w/2-.02,h*.4,-d/2),(s*w/2+.02,h,d/2),'dark') for s in(-1,1)]; g.lathe((0,h*.5,0),[(.22,0),(.30,.3),(.1,.5)],'straw',7)
@piece('soufflet','Soufflet de forge','forge')
def bellows(g): g.slab([(-.2,.12,.3),(.2,.12,.3),(.06,.12,-.35),(-.06,.12,-.35)],.03,'wood'); g.slab([(-.2,.42,.3),(.2,.42,.3),(.06,.18,-.35),(-.06,.18,-.35)],.03,'wood'); [g.box((s*.15-.03,-.42,z),(s*.15+.03,.1,z+.06),'dark') for s in(-1,1) for z in(-.2,.2)]; g.quad((-.2,.12,.3),(.2,.12,.3),(.2,.40,.3),(-.2,.40,.3),'leather'); g.quad((-.06,.12,-.35),(-.2,.12,.3),(-.2,.40,.3),(-.06,.16,-.35),'leather'); g.quad((.2,.12,.3),(.06,.12,-.35),(.06,.16,-.35),(.2,.40,.3),'leather'); g.bar((0,.14,-.33),(0,.10,-.6),.025,'iron'); [g.bar((s*.14,.41,.3),(s*.10,.45,.62),.02,'dark') for s in(-1,1)]
@piece('charbon','Tas de charbon','forge')
def coal(g,r=.4):
    for i in range(12): a=i*2.4; q=r*(i/12)**.5; h=.12*(1-i/16); g.lathe((q*cos(a),0,q*sin(a)),[(.10,0),(.09,h),(.03,h+.06)],'black',5)
# ---- hotel
@piece('toilette','Table de toilette','hôtel',True)
def washstand(g,w=.7,h=.8,d=.42): legs(g,w/2-.05,d/2-.05,h-.05); g.box((-w/2,h-.05,-d/2),(w/2,h,d/2),'white'); g.box((-w/2+.04,.2,-d/2+.04),(w/2-.04,.23,d/2-.04),'wood'); g.lathe((-.1,h,0),[(.09,0),(.17,.09)],'white',9,cap='water'); g.box((-w/2,h,-d/2),(w/2,h+.06,-d/2+.02),'white'); g.box((w/2,h-.45,-.12),(w/2+.02,h-.04,.12),'red')
@piece('pot','Pot de chambre','hôtel')
def pot(g): g.lathe((0,0,0),[(.09,0),(.14,.06),(.13,.15),(.16,.17)],'white',9,cap='yellow'); g.chain([(.13,.13,0),(.20,.11,0),(.14,.05,0)],.012,'white',4,False)
@piece('sonnette','Sonnette de réception','hôtel')
def bell(g): g.lathe((0,0,0),[(.07,0),(.07,.015),(.06,.02),(.04,.055),(.01,.065)],'gold',8); g.lathe((0,.065,0),[(.012,0),(.012,.02)],'gold',5)
@piece('punaise','Punaise de compétition','hôtel')
def bug(g,number=True): g.ball((0,.035,0),.07,'rust',7,4,.6); g.ball((0,.03,.08),.035,'dark',6,4,.8); [g.bar((s*.05,.03,z),(s*.12,0,z*1.4),.006,'black',3) for s in(-1,1) for z in(-.03,.01,.05)]; number and g.box((-.03,.075,-.03),(.03,.082,.03),'white')
# ---- gare et rue
@piece('panneau-gare','Panneau de la gare','gare')
def station(g):
    """le dos en z = 0, 3 m de large"""
    [g.box((x-.06,0,.0),(x+.06,2.55,.12),'dark','B',rot=True) for x in(-1.45,1.45)]; g.box((-1.55,1.95,.12),(1.55,2.5,.17),'dark'); g.sign((-1.5,1.98,.182),(1.5,1.98,.182),(1.5,2.47,.182),(-1.5,2.47,.182),'compagnie'); g.gable(-1.7,1.7,-.05,.35,2.55,.22,'shingle','wood','x',.05,.05)
    for x,n,h in((-.8,'horaires',1.0),(.75,'greve',.52)): w=h*SIGNS[n][2]/SIGNS[n][3]; [g.bar((x+a,1.95,.15),(x+a,.75+h,.15),.008,'iron',3) for a in(-w*.35,w*.35)]; g.box((x-w/2-.03,.72,.12),(x+w/2+.03,.78+h,.15),'wood'); g.sign((x-w/2,.75,.162),(x+w/2,.75,.162),(x+w/2,.75+h,.162),(x-w/2,.75+h,.162),n)
@piece('poteau-directions','Poteau indicateur','rue',True)
def signpost(g,h=2.8,low=0):
    g.box((-.06,low,-.06),(.06,h,.06),'wood','B',rot=True); g.box((-.09,h,-.09),(.09,h+.06,.09),'dark')
    for y,n,t in((h-.35,'mine',18),(h-.72,'mer',-160),(h-1.09,'bar',-65)):
        with g.move(0,y,0,t):
            for s in(1,-1): f=.068*s; a,b=(.05,1.15); q=[(a,-.14,f),(b,-.14,f),(b,.14,f),(a,.14,f)]; g.sign(*(q if s>0 else [q[1],q[0],q[3],q[2]]),n)
            g.box((.0,-.15,-.06),(1.16,.15,.06),'wood','NS'); g.slab([(1.16,-.15,.06),(1.34,0,.06),(1.16,.15,.06)],.12,'wood')
@piece('latrines','Latrines','rue',True)
def outhouse(g,w=1.1,h=2.2,d=1.1):
    """la porte au sud"""
    g.box((-w/2,0,-d/2),(w/2,h,d/2-.05),'wood','B',rot=True); g.box((-w/2+.12,.08,d/2-.05),(w/2-.12,h-.15,d/2-.01),'dark',rot=True); g.box((-w/2,0,d/2-.05),(-w/2+.12,h,d/2),'wood','B',rot=True); g.box((w/2-.12,0,d/2-.05),(w/2,h,d/2),'wood','B',rot=True); g.box((-w/2+.12,h-.15,d/2-.05),(w/2-.12,h,d/2),'wood')
    P=[(.13*cos(t)-.03,h-.42+.13*sin(t)) for t in(1.0,1.6,2.3,3.14,3.98,4.7,5.3)]+[(.05,h-.50),(.02,h-.42),(.05,h-.34)]; [g.fan([(P[i][0],P[i][1],d/2),(P[i+1][0],P[i+1][1],d/2),(P[8][0]-.0,P[8][1],d/2)],'black') for i in range(6)]
    g.slab([(-w/2-.12,h-.02,d/2+.16),(w/2+.12,h-.02,d/2+.16),(w/2+.12,h+.34,-d/2-.1),(-w/2-.12,h+.34,-d/2-.1)],.06,'rust'); g.sign((-.3,1.0,d/2+.004),(.3,1.0,d/2+.004),(.3,1.4,d/2+.004),(-.3,1.4,d/2+.004),'occupe'); g.lathe((.36,1.0,d/2-.01),[(.03,0),(.03,.05)],'iron',6,'z')
@piece('empreintes','Empreintes de sabots','rue')
def hoofs(g,n=7,step=.62):
    for i in range(n): x=(i-n/2)*step; z=.16*(-1)**i+.12*sin(i); g.lathe((x,.012,z),[(.085,0),(.085,.003)],'track',7,caps=(0,1)); g.lathe((x-.03,.018,z),[(.04,0),(.04,.002)],'sack',5,caps=(0,1))
@piece('niche','Niche du chien absent','rue',True)
def kennel(g,w=.8,h=.75,d=.9): g.box((-w/2,0,-d/2),(w/2,h*.65,d/2),'wood','B'); g.gable(-w/2,w/2,-d/2,d/2,h*.65,.3,'shingle','wood','z',.08,.05); g.box((-.17,0,d/2),(.17,.4,d/2+.006),'black','B'); g.lathe((.62,0,.3),[(.12,0),(.10,.07)],'iron',7,cap='water')
@piece('etal-primeurs','Étal','rue',True)
def stall(g,w=1.2,h=.6,d=.8):
    """vide : ses pasteques se cassent (sim/town.ts)"""
    legs(g,w/2-.08,d/2-.08,h-.06); g.box((-w/2,h-.06,-d/2),(w/2,h,d/2),'wood'); [g.box((-w/2-.02,h-.12,z),(w/2+.02,h+.05,z+.04),'dark') for z in(-d/2-.02,d/2-.02)]; [g.box((x,h-.12,-d/2+.02),(x+.04,h+.05,d/2-.02),'dark') for x in(-w/2-.02,w/2-.02)]
@piece('meuble-bar','Meuble de bar','saloon',True)
def backbar(g,w=3.8,h=2.46,d=.34):
    """dos au nord ; un placard, des tonnelets, puis l'etagere aux bouteilles, vide : elles se cassent (sim/town.ts)"""
    z0,z1=-d/2,d/2; g.box((-w/2,0,z0),(w/2,.98,z1-.04),'dark','B'); g.box((-w/2,.98,z0),(w/2,h-.16,z0+.05),'dark','BT')
    for i in range(4): x=-w/2+.16+i*.88; g.box((x,.12,z1-.04),(x+.84,.86,z1-.015),'wood','N'); g.lathe((x+(.76 if i%2==0 else .08),.52,z1-.015),[(.022,0),(.022,.025)],'gold',6,'z')
    g.box((-w/2-.03,.98,z0),(w/2+.03,1.03,z1),'wood'); g.box((-w/2+.1,1.45,z0+.05),(w/2-.1,1.5,z1-.02),'wood'); [g.box((x,1.03,z0),(x+.1,h-.16,z1-.02),'wood','BT',rot=True) for x in(-w/2,w/2-.1)]; g.box((-w/2-.08,h-.16,z0),(w/2+.08,h,z1+.03),'wood')
    for i in range(11): g.lathe((-1.6+i*.32,1.17,z0+.06),[(.115,0),(.14,.11),(.115,.22)],'barrel',7,'z',cap='wood')
# ---- epicerie
@piece('rayonnage-epicerie','Rayonnage d’épicerie','épicerie',True)
def goods(g,w=1.66,h=2.15,d=.44,seed=0):
    """dos au nord : quatre planches de conserves, de boites, de bocaux et de rouleaux de tissu"""
    r=random.Random(seed); z0,z1=-d/2,d/2; g.box((-w/2,0,z0),(w/2,h-.1,z0+.04),'dark','B'); [g.box((x,0,z0),(x+.06,h-.1,z1-.02),'wood','B',rot=True) for x in(-w/2,w/2-.06)]; g.box((-w/2-.03,h-.1,z0),(w/2+.03,h,z1),'wood'); g.box((-w/2+.06,0,z0),(w/2-.06,.1,z1-.05),'wood','BNEW')
    for y in(.1,.56,1.0,1.44):
        if y>.1: g.box((-w/2+.06,y-.04,z0+.04),(w/2-.06,y,z1-.03),'wood','NEW')
        x=-w/2+.13
        while x<w/2-.21:
            room=w/2-.07-x; what,c=r.choice(('tin','tin',*(['box'] if room>.29 else []),*(['jar'] if room>.19 else []),*(['cloth'] if room>.32 else []))),r.choice(('red','yellow','green','blue','canvas','purple')); z=z0+.2+.05*r.random()
            if what=='tin':
                for k in range(r.choice((1,2,2))): g.lathe((x+.07,y+k*.15,z),[(.065,0),(.065,.15)],c,6,caps=(0,1),cap='iron')
                x+=.17
            if what=='box': k=.18+.1*r.random(); g.box((x,y,z-.1),(x+k,y+.16+.12*r.random(),z+.1),c,'BN'); x+=k+.04
            if what=='jar': g.lathe((x+.09,y,z),[(.08,0),(.09,.16),(.06,.22)],c,7,caps=(0,0)); g.lathe((x+.09,y+.22,z),[(.07,0),(.07,.04)],'wood',7,caps=(0,1)); x+=.22
            if what=='cloth': [g.lathe((x+.08+.15*k-(.225*(k//2)),y+.08+.13*(k//2),z0+.06),[(.075,0),(.075,.3)],c,7,'z',caps=(0,1),cap='canvas') for k in range(3)]; x+=.35
@piece('comptoir-epicerie','Comptoir d’épicier','épicerie',True)
def shopdesk(g,w=2.1,h=1.05,d=.7):
    g.box((-w/2+.05,.08,-d/2+.06),(w/2-.05,h-.07,d/2-.04),'wood','BT'); g.box((-w/2+.09,0,-d/2+.1),(w/2-.09,.08,d/2-.1),'dark','BT'); g.box((-w/2,h-.07,-d/2),(w/2,h,d/2),'dark'); [g.box((x,.08,z),(x+.09,h-.07,z+.03),'dark','BT',rot=True) for x in(-w/2+.05,w/2-.14) for z in(-d/2+.03,d/2-.04)]
    [g.box((x,.62,-d/2+.035),(x+.55,.84,-d/2+.06),'dark','S') for x in(-.85,.28)]
@piece('balance-epicier','Balance d’épicier','épicerie')
def scales(g,l=.17,tip=.03):
    g.lathe((0,0,0),[(.11,0),(.10,.03),(.02,.06),(.018,.30),(.03,.33)],'gold',7); g.bar((-l,.29+tip,0),(l,.29-tip,0),.012,'gold')
    for sg in(-1,1): x,y=sg*l,.29-sg*tip; [g.bar((x,y,0),(x+a,y-.17,b),.004,'iron',3) for a,b in((.06,.04),(-.06,.04),(0,-.07))]; g.lathe((x,y-.2,0),[(.04,0),(.085,.035)],'gold',8,cap='iron')
    g.lathe((l,.09-tip,0),[(.05,0),(.055,.06),(.02,.1)],'sack',6)
@piece('bocaux-bonbons','Bocaux de bonbons','épicerie')
def sweets(g,n=3):
    for i in range(n):
        m=('red','yellow','purple','cactus','skin')[i%5]; x=(i-(n-1)/2)*.2; g.lathe((x,0,0),[(.075,0),(.085,.05),(.085,.17),(.06,.21)],m,8,caps=(0,0)); g.lathe((x,.21,0),[(.065,0),(.065,.035),(.02,.05),(.025,.07)],'white',8,caps=(0,1))
# ---- ce qui se casse : le jeu le dessine lui-meme (render/props-view.ts), a ces tailles ; ici, pour l'index et l'editeur de cartes
@piece('bouteille','Bouteille','à casser')
def bottle(g): g.lathe((0,0,0),[(.05,0),(.05,.204),(.018,.258),(.016,.34)],'cactus',8); g.lathe((0,.06,0),[(.0515,0),(.0515,.09)],'white',8,caps=(0,0))
@piece('cruche','Cruche','à casser')
def jug(g): g.lathe((0,0,0),[(.077,0),(.12,.1),(.058,.21),(.072,.32)],'rust',9,cap='black'); g.chain([(.062,.29,0),(.115,.27,0),(.12,.19,0),(.098,.14,0)],.014,'rust',4)
@piece('vase','Vase','à casser')
def vase(g):
    g.lathe((0,0,0),[(.04,0),(.072,.12),(.032,.21),(.044,.235)],'white',8,cap='black'); g.lathe((0,.09,0),[(.069,0),(.0735,.03),(.062,.06)],'blue',8,caps=(0,0))
    for i,m in enumerate(('red','yellow','white','red')): t=i*1.7; x,z=.065*cos(t),.065*sin(t); y=.34+.03*(i%2); g.bar((0,.22,0),(x,y,z),.005,'cactus',3); g.ball((x,y+.02,z),.03,m,5,4)
@piece('lampe','Lampe à huile','à casser')
def lamp(g): g.lathe((0,0,0),[(.075,0),(.07,.03),(.02,.05),(.02,.1),(.07,.13),(.06,.2),(.03,.22)],'gold',8); g.lathe((0,.22,0),[(.03,0),(.055,.06),(.03,.24)],'fire',8); g.lathe((0,.3,0),[(.13,0),(.06,.12)],'white',10,caps=(0,0))
@piece('pasteque','Pastèque','à casser')
def melon(g):
    with g.move(0,.14,0,0,.14): g.ball((0,0,0),1,'melon',10,6)
def fragile(g,spots):
    """pour l'index seulement : g ne va pas dans la ville"""
    names=dict(bottle='bouteille',jug='cruche',vase='vase',lamp='lampe',melon='pasteque'); high=dict(bottle=.34,jug=.32,vase=.42,lamp=.46,melon=.28)
    for p in spots: h=p['size'][1]; k=p['kind']; put(g,names[k],p['x'],p['y']-h/2,p['z'],math.degrees(p.get('turn',0)),h/high[k])
# ---- les places
def pic(g,n,ax,c,sg,mid,y,h,rim=None,tilt=0):
    """une image sur un mur : ax la normale, c le mur, sg son sens, mid et y son centre"""
    t={('z',1):0,('z',-1):180,('x',1):90,('x',-1):-90}[ax,sg]; x,z=(c,mid) if ax=='x' else (mid,c); put(g,'panneau-image',x,y,z,t,sign=n,h=h,rim=rim,tilt=tilt)
def furnish(g):
    P=lambda *a,**k:put(g,*a,**k); W=lambda *a,**k:pic(g,*a,**k)
    # ---- la grande rue
    P('cheval',-12.45,0,-2.4,-90,coat='hide',mane='mane',head=False); P('poteau-directions',13.2,.9,-2.6,0,h=2.0)
    for x,z,l,t in((-13,.4,9,3),(-4.5,2.2,7,-4),(5.0,-2.6,7,4),(14.6,.6,3.4,-6),(20.6,.2,9,2),(28.6,-.6,6,-5)): P('ornieres',x,0,z,t,l=l)
    for x,z,t,n in((-10.4,-2.9,8,5),(-16.6,1.4,-30,7),(-6.4,-1.2,14,7),(4.4,3.6,-12,6),(15.0,-1.4,20,7),(24.4,1.4,-14,8),(-22,8,80,5)): P('empreintes',x,0,z,t,n=n)
    for x,z in((-11.2,-1.6),(-15.4,9.2),(3.2,-3.0),(18.3,-.8)): P('crottin',x,0,z,x*40)
    P('fanions',-9.0,6.6,-5.9,-81,l=12.7,drop=-1.8,sag=.9); P('fanions',5.8,5.95,-5.95,-81,l=13.1,drop=-2.4,sag=.9)
    [P('poule',x,0,z,t,.95,mat=m,tail=q) for x,z,t,m,q in((-19.6,6.3,40,'feather','rust'),)]
    P('ecriteau',-20.1,0,6.72,8,sign='poules',h=.62,k=.24); W('greve','z',.752,1,.4,1.18,.24)
    # ---- epicerie
    W('sirop','z',-5.2,1,-22.0,.95,1.12); W('prix','x',-17,1,-10.65,1.62,.42); P('etal-primeurs',-16.55,0,-14.35,90)
    # dedans : le comptoir et ce qu'on y pose, le rayonnage derriere, les tonneaux du coin et une etagere
    P('comptoir-epicerie',-20.85,.2,-10.05,90); W('presque','x',-20.53,1,-10.05,.7,.62); P('balance-epicier',-20.85,1.25,-10.65,80); P('bocaux-bonbons',-20.95,1.25,-10.05,90)
    [P('rayonnage-epicerie',-23.42,.2,z,90,seed=i) for i,z in enumerate((-11.85,-10.15,-8.45))]; [P('tonneau',x,.2,z,t,.92) for x,z,t in((-17.75,-14.3,0),(-18.5,-14.3,40),(-17.75,-13.6,75))]
    P('etagere-murale',-19.4,1.62,-7.35,180,w=1.5); P('bocaux-bonbons',-19.75,1.62,-7.49,180,n=4); W('journal','z',-7.35,-1,-21.6,1.7,.62); [P('sac',x,y,z,t,k) for x,y,z,t,k in((-18.0,.2,-7.72,10,.95),(-18.6,.2,-7.7,60,.85),(-18.3,.62,-7.68,30,.7))]
    P('balai',-20.5,.2,-14.5,0); P('seau',-21.45,.2,-7.7); P('lanterne',-19.0,2.77,-10.95); P('lanterne',-22.1,2.77,-10.05); P('toile-araignee',-23.63,2.93,-14.63,0)
    # ---- saloon : la salle, puis l'etage
    W('haricots','z',-6.7,-1,-9.5,1.95,.86,'dark'); W('crachat','z',-6.7,-1,-5.65,1.9,.8); P('roue-fortune',-1.97,2.25,-11.05,-90) ; W('borgne','x',-1.98,-1,-7.35,2.15,1.0,'gold'); W('bataille','x',-13.23,1,-11.3,2.1,.72,'gold',3); W('desert','x',-13.23,1,-7.0,1.85,.58,'gold',-2)
    P('crachoir',-11.65,.2,-10.0); P('crachoir',-6.75,.2,-9.95); P('banjo',-2.15,.2,-11.35,-70,1,0,0); P('chat',-2.2,1.5,-12.9,20,.8,mat='rust'); P('trous-de-balles',-13.24,1.4,-10.9,90,n=4,r=.25,seed=2)
    P('fers-a-cheval',-7.6,3.08,-6.72,180); P('toile-araignee',-13.24,3.38,-13.63,0); P('seau',-11.1,.2,-10.48)
    W('dolly','x',-5.95,-1,-7.6,5.4,.95); P('cible',-5.96,5.35,-8.55,-90); P('porte-chapeaux',-5.5,5.6,-8.2,90); W('fondateur','x',-5.51,1,-7.15,5.5,1.05,'gold'); W('cadre','z',-6.7,-1,-6.2,5.3,.8); W('desert','z',-13.63,1,-10.45,5.45,.7,'gold',2); W('pepe','z',-13.63,1,-7.75,5.3,.85); P('valises',-2.22,3.8,-10.15,90); P('toile-araignee',-2.0,6.78,-13.62,-90); W('minou','z',-13.63,1,-4.5,5.3,.85)
    # ---- banque
    W('holdup','z',-6.7,-1,4.3,2.25,.66,'dark'); W('ticket','z',-9.38,1,5.3,1.8,.42); P('pieces-or',3.1,1.42,-9.55,0); P('pieces-or',4.1,1.42,-9.5,60,n=4); P('sonnette',5.0,1.42,-9.42); P('lingots',7.55,.2,-13.35,90); P('lingots',7.55,.2,-12.8,95); P('coffre',9.18,.2,-11.85,-90,w=.85,loot=True) ; W('fondateur','x',2.17,1,-7.05,2.4,1.0,'gold'); W('pepe','x',9.43,-1,-10.35,2.2,.9); P('trou-taupe',5.4,.2,-12.2,20); P('trous-de-balles',9.44,2.0,-6.9,-90,n=5,r=.2); P('toile-araignee',2.16,3.98,-13.63)
    W('dolly','z',-14.01,-1,5.7,1.9,.9); W('minou','x',9.81,1,-10.4,1.9,.9)
    # ---- eglise et cimetiere
    P('autel',16.3,.2,-13.4); [P('bougie',x,1.15,-13.42) for x in(15.8,16.8)]; P('harmonium',14.25,.2,-6.26,180); P('pupitre',18.55,.2,-6.6,200); W('cantiques','z',-13.63,1,15.0,2.6,.66,'dark'); P('tronc',17.75,.2,-5.97,180); W('toit','z',-5.98,-1,17.75,1.65,.28); W('cloche','x',19.03,-1,-10.45,1.9,.36); P('corde-cloche',18.88,4.55,-10.5,0,l=2.9); P('toile-araignee',13.57,4.55,-13.62)
    P('fosse',20.75,0,-12.6,8); P('ecriteau',20.75,0,-13.75,0,sign='reserve',h=.9,k=.32); [P('fleurs-tombe',x,.14,z) for x,z in((22.25,-12.52),(22.8,-6.5))]; P('oiseau-noir',22.5,1.14,-9.8,30); W('rip5','z',-15.93,1,22.7,2.4,.32); P('crane',21.0,0,-15.4,-30)
    # ---- barbier
    W('tarifs','z',-12.63,1,27.6,2.0,1.0,'dark'); W('diplome','x',25.37,1,-7.2,2.1,.6,'gold',4); W('journal','x',25.37,1,-11.4,1.9,.5); [P('bocal-dents',31.42,1.08,z,q) for z,q in((-9.5,0),(-9.2,40))]; P('porte-chapeaux',26.9,1.9,-6.7,180); P('enseigne-dent',29.1,3.15,-4.75); P('balai',25.55,.2,-12.45,40); P('seau',25.65,.2,-11.9,mat='iron',fill='water'); W('minou','x',31.63,-1,-7.35,2.0,.9)
    # ---- sherif
    P('ratelier',-6.3,.2,6.98); P('ratelier',-7.02,.2,7.9,90); W('armes','x',-7.03,1,7.9,2.35,.42,'dark')
    W('peche','z',6.58,-1,-4.42,2.35,.36); W('baton','x',-4.01,-1,12.1,1.65,.6); P('cafetiere',-1.25,1.22,10.45,40); W('liege','x',.23,-1,7.75,1.75,.62); W('journal','x',.23,-1,10.55,1.7,.4); P('porte-chapeaux',-3.3,1.95,13.22,180); P('trous-de-balles',-6.95,2.6,6.58,180,n=6,r=.3); P('pot',-6.8,.2,11.6)
    W('dolly','x',-7.41,-1,12.3,1.7,.95); W('cadre','x',.61,1,12.2,1.7,.9)
    # ---- grange
    P('ane',-15.05,0,13.0,180,head=False); W('rosalie','x',-15.59,1,12.35,.95,.3,'dark'); P('outils',-20.23,.1,12.4,90,w=2.2); P('fourche',-18.55,0,8.4,20,1,-8); P('collier',-16.4+.0,1.9,13.96,180); P('selle',-15.8,1.27,11.6,0); P('corde-murale',-11.17,1.9,11.7,-90); P('corde-murale',-19.75,1.8,7.4,0); W('foin','z',12.19,-1,-12.4,.62,.36,'dark'); P('echelle',-20.2,0,9.0,90,h=3.2,lean=.3); P('seau',-15.42,0,11.0); P('toile-araignee',-20.22,4.38,13.97,90); P('toile-araignee',-11.18,4.38,7.38,-90); W('minou','z',14.36,1,-15.6,1.8,.95); P('chat',-12.6,1.1,12.42,0,1,mat='sack')
    # ---- forge
    P('outils',7.95,.25,12.58,180,w=1.1); P('outils',4.57,.1,8.25,90,w=1.1); P('soufflet',7.3,.42,11.7,90); P('charbon',10.7,0,7.95,0,1,r=.3); [g.lathe((5.55+.23*(i%5)+.05*(i%3),1.5,11.52+.2*(i%4)),[(.09,0),(.08,.05),(.03,.09)],'black',5) for i in range(11)]; P('seau',8.4,0,12.3,mat='iron',fill='water'); W('cadre','x',4.19,-1,8.4,1.8,.9)
    # ---- hotel
    W('punaise','x',22.43,-1,8.95+.35,2.15,.8,'gold'); W('insecte','x',15.0-.03,1,7.35,2.0,.4); W('comprises','x',14.59,-1,9.4,1.9,.44,'dark'); P('sonnette',17.6,1.4,9.75); P('valises',15.35,.2,7.35,70); W('desert','z',13.23,-1,15.8,1.9,.8,'gold',3); [P('punaise',x,y,z,t) for x,y,z,t in((17.2,1.4,9.95,60),(15.2,4.45,9.0,0),(21.7,4.45,8.6,200),(20.1,.2,8.5,30))]
    W('insecte','x',14.97,1,9.3,5.6,.42); W('fondateur','x',19.09,-1,8.0,5.5,.95,'gold'); W('bataille','x',19.47,1,8.1,5.5,.7,'gold',-4); P('toilette',18.88,3.8,8.95,-90); P('pot',16.2,3.8,8.2); P('pot',21.2,3.8,9.2); P('toile-araignee',22.42,6.88,6.98,180)
    # ---- gare, chateau d'eau, ruelles
    P('panneau-gare',-23.98,0,11.95,90); P('valises',-23.72,0,13.95,85); W('eau','x',26.19,-1,12.2,1.1,1.0,'dark'); P('oiseau-noir',30.2,6.72,13.7,-70); W('gate','x',29.38,-1,13.7,4.55,.38,'dark')
    P('latrines',8.15,0,-17.45); P('linge-long',11.6,0,-17.86,0,l=4.6,mats=('red','web','yellow','pink','web')); P('linge-long',-1.6,0,17.86,180,l=5.2,kinds=('drap','chaussette','chaussette','caleçon','chemise'),mats=('web','red','yellow','jean','web')); P('fagot',5.45,0,13.2,180,w=2.0,h=.9,d=.5); P('niche',19.9,0,17.5,180)
    P('corde',-3.6,1.2,-17.4); W('pepe','x',-13.62,-1,-11.6,1.9,.95); W('dolly','z',12.97,1,7.6,1.8,.95); P('oiseau-noir',-18.0,4.15,-7.2,-20); P('oiseau-noir',18.9,5.0,-6.2,10)
    P('trous-de-balles',-9.6,2.75,-5.98,0,n=5,r=.3,seed=3); P('trous-de-balles',4.3,3.0,-5.98,0,n=4,r=.25,seed=4)

@piece('vautour-vol','Vautour en vol (mobile)','animaux')
def soar(g):
    g.lathe((0,0,0),[(.03,-.42),(.13,-.15),(.12,.18),(.04,.34)],'black',6,'z'); g.lathe((0,.02,.30),[(.10,0),(.05,.1)],'white',6,'z'); g.ball((0,.02,.46),.06,'red',5,4); g.spike((0,.0,.50),(0,-.05,.60),.025,'yellow'); g.slab([(-.05,.0,-.3),(.05,.0,-.3),(.17,.0,-.62),(-.17,.0,-.62)][::-1],.02,'black')
    for s in(-1,1): P=[(s*.08,.04,.16),(s*.08,.04,-.18),(s*.75,.16,-.22),(s*.75,.16,.12)]; Q=[(s*.75,.16,.12),(s*.75,.16,-.22),(s*1.35,.10,-.34),(s*1.30,.10,-.06)]; [g.slab(q[::s],.02,'black') for q in(P,Q)]
def moving():
    """nom du maillage, piece, reglages : dessines par src/app/render/town-life.ts"""
    whole=Part()   # (dans la bibliotheque, la bete a sa tete)
    for id,more in(('cheval',dict(coat='hide',mane='mane')),('ane',{})): put(whole,id,0,0,0,**more); PLACED[id]['at'].pop()
    out=[]
    for n,id,more in(('hen','poule',dict(mat='feather',tail='rust')),('horse','tete-cheval',dict(coat='hide',mane='mane')),('donkey','tete-cheval',dict(coat='sack',mane='dark',hat='straw',long=True)),('vulture','vautour-vol',{})): p=Part(); put(p,id,0,0,0,**more); PLACED[id]['at'].pop(); out.append((n,p,None))
    return out
