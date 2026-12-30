"""Ce que Karaoke-cho n'avait pas en pieces de moins d'un etage : ses enseignes, ses affiches, et de quoi meubler ses salles.

Des boites, chacune d'une matiere, et des images de la planche (pancartes.made). y vers le haut, le dos au nord (z = 0 pour ce
qui s'accroche a un mur) ; les pieds a y = 0. Les textes sont ceux de design/karaoke/atlas.py, traduits dans docs/maps.md.
Un objet solide a sa forme dans tools/karaoke-shapes.mjs : a changer ensemble."""
import math
MADE={}
HUNG=('lampion','boule')   # (se regardent d'en bas)
def thing(name):
    def go(f): MADE[name]=f; return f
    return go
def tube(box,x,z,L,mat,n=8,lid=None,turn=.5):
    """un corps rond : L, des (hauteur, rayon) de bas en haut ; ferme en haut"""
    P=lambda i,r,y:(x+r*math.sin(2*math.pi*(i+turn)/n),y,z+r*math.cos(2*math.pi*(i+turn)/n))
    for (ya,a),(yb,b) in zip(L,L[1:]): [box.face([P(i,a,ya),P(i+1,a,ya),P(i+1,b,yb),P(i,b,yb)],mat) for i in range(n)]
    y,r=L[-1]
    if r>.01: [box.face([P(i,r,y),P(i+1,r,y),P(n-2-i,r,y),P(n-1-i,r,y)],lid or mat) for i in range(n//2-1)]
def bar(box,a,b,r,mat):
    """une barre d'un point a un autre, a quatre pans"""
    d=[q-p for p,q in zip(a,b)]; l=math.hypot(*d); d=[v/l for v in d]; u=(0,1,0) if abs(d[1])<.9 else(1,0,0); X=(d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]); m=math.hypot(*X); X=[v/m for v in X]; Y=(d[1]*X[2]-d[2]*X[1],d[2]*X[0]-d[0]*X[2],d[0]*X[1]-d[1]*X[0])
    C=[(1,1),(-1,1),(-1,-1),(1,-1)]; at=lambda p,c:tuple(p[k]+r*(c[0]*X[k]+c[1]*Y[k]) for k in range(3))
    for i in range(4): c,e=C[i],C[(i+1)%4]; box.face([at(a,c),at(a,e),at(b,e),at(b,c)],mat)
# ---- les enseignes a plat sur une facade : un caisson, son image devant
def flat(name,sign,w,h,mat,deep=.12,rim=.035):
    def f(box,image): a=w/2; box((-a,0,0),(a,h,deep),mat,'N'); image(-a+rim,rim,a-rim,h-rim,deep+.004,sign)
    MADE[name]=f
for n,s,w,h,m in(('enseigne-jeux','jeux',4.6,.8,'purple'),('enseigne-encore','jeux-haut',4.4,.82,'pink'),('enseigne-ramen','ramen',3.9,.88,'octob'),('enseigne-hotel','hotel',4.6,.8,'navy'),('enseigne-superette','superette',5.6,.58,'white'),('enseigne-tako','tako',3.2,.92,'cream'),('enseigne-cafe','cafe',2.3,.74,'dark'),('enseigne-fleurs','fleurs',2.3,.74,'green'),('enseigne-karaoke','karaoke',1.5,3.05,'purple'),('enseigne-portique','portique',4.2,1.12,'gold'),('enseigne-ville','passr',4.2,.78,'gold'),('enseigne-soir','passb',4.2,.78,'cyan')): flat(n,s,w,h,m,.14)
for i,n in enumerate(('eau','chanson','soldes','metro')): flat('ecran-'+n,'e%d'%i,3.2,1.42,'black',.16,.05)
# ---- les enseignes en drapeau : deux faces, tenues par deux bras
def flag(name,sign,w,h,mat):
    def f(box,image):
        a,b,e=.1,.1+w,.065; box((-e,0,a),(e,h,b),mat); r=.025
        image.face([(e+.004,r,b-r),(e+.004,r,a+r),(e+.004,h-r,a+r),(e+.004,h-r,b-r)],sign); image.face([(-e-.004,r,a+r),(-e-.004,r,b-r),(-e-.004,h-r,b-r),(-e-.004,h-r,a+r)],sign)
        for y in(.2,h-.26): box((-.03,y,0),(.03,y+.06,a),'iron','NS')
    MADE['drapeau-'+name]=f
for n,s,m in(('jeux','jeux-drapeau','blue'),('chant','karaoke-drapeau','purple'),('hotel','hotel-drapeau','cyan'),('peluches','peluches','yellow'),('sushi','sushi','red'),('pharmacie','pharmacie','green'),('parapluies','parapluies','blue')): flag(n,s,.44,2.1,m)
for n,s,m in(('bar','bar','cyan'),('dentiste','dentiste','green'),('voyante','voyante','purple'),('voyages','voyages','blue'),('go','mahjong','green'),('bains','bains','cyan'),('bouchons','ronfleurs','orange'),('lunettes','lunettes','blue'),('clefs','clefs','yellow'),('brochettes','grillades','red'),('disques','disques','pink')): flag(n,s,.55,1.9,m)
for n,s,m in(('louer','vert1','navy'),('dos','vert2','green'),('salle','vert3','red'),('nuit','vert4','purple')): flag(n,s,.4,1.15,m)
# ---- contre un mur : des neons, du papier, du tissu
for n,s,w,h in(('neon-bar','neonbar',1.7,.55),('neon-jeu','neonjeu',1.9,.55),('neon-chant','neonchant',1.9,.55)): flat(n,s,w,h,'black',.06,.01)
for n,s,w,h,m in(('neon-pince','pinceo',1.2,.52,'pink'),('neon-promo','promo',1.5,.52,'red'),('neon-ouvert','ouvert',.8,.36,'red'),('neon-complet','complet',.8,.36,'navy'),('neon-sortie','sortie',.8,.35,'green')): flat(n,s,w,h,m,.09,.02)
flat('tarifs','tarif',1.05,1.25,'purple',.05,.02); flat('paroles','paroles',1.5,.86,'black',.08); flat('paroles-rouges','paroles2',1.5,.86,'black',.08)
flat('fuji','bain',3.1,1.56,'woodr',.05,.05); flat('carte-sushis','menusushi',1.6,.62,'wood',.04,.02); flat('carte-ramen','menuramen',1.6,.62,'woodr',.04,.02)
def paper(name,sign,w,h):
    def f(box,image): box((-w/2,0,0),(w/2,h,.012),'white','NS'); image(-w/2,0,w/2,h,.012,sign)
    MADE[name]=f
for n,s in(('rue','regle'),('chat','chat'),('fete','fete'),('silence','silence'),('metro','perdu'),('menu','menu'),('concours','concert')): paper('affiche-'+n,s,.64,.88)
paper('affiche-non','nonaff',.7,.33); paper('affiche-capsules','reglement',1.0,.83); paper('toilettes','toilettes',.6,.35); paper('tag-sommeil','graff1',1.9,.89); paper('tag-faim','graff2',1.9,.89)
for n,s in(('jeux','etages'),('bains','etages2'),('bars','etages3'),('scene','etages4')): flat('etages-'+n,s,.55,1.1,'steel',.05,.015)
@thing('horloge')
def _(box,image): box((-.24,0,0),(.24,.48,.06),'black','N'); image(-.22,.02,.22,.46,.064,'cadran')
def curtain(name,sign):
    @thing('rideau-'+name)
    def _(box,image):   # une tringle, et quatre pans de tissu, un peu ouverts en bas
        box((-.9,.52,.05),(.9,.56,.09),'wood'); [box((x-.02,.5,0),(x+.02,.58,.05),'iron','NS') for x in(-.8,.8)]
        q=[(-.84,0,.1),(.84,0,.1),(.84,.54,.075),(-.84,.54,.075)]; image.face(q,sign); image.face([(x,y,z-.006) for x,y,z in(q[1],q[0],q[3],q[2])],sign)
for n,s in(('ramen','noren1'),('bains','noren2'),('sushis','noren3')): curtain(n,s)
@thing('volet')
def _(box,image):   # un rideau de fer baisse : il ne s'ouvre pas
    box((-1.25,0,0),(1.25,2.4,.05),'shutter','N'); image(-1.18,.15,1.18,2.3,.054,'rideau'); [box((x-.05,0,0),(x+.05,2.4,.09),'steel','NB') for x in(-1.25,1.25)]; box((-1.35,2.4,0),(1.35,2.66,.2),'steel','N')
# ---- manger
@thing('comptoir-sushi')
def _(box,image):   # 3 m : le tapis passe devant, la vitrine derriere
    box((-1.5,0,-.3),(1.5,.98,.3),'hinoki','B'); box((-1.54,.98,-.36),(1.54,1.03,.44),'wood'); box((-1.5,1.03,.06),(1.5,1.055,.3),'rubber','B'); box((-1.5,1.03,-.3),(1.5,1.34,-.04),'glass','B'); box((-1.5,1.34,-.32),(1.5,1.37,-.02),'steel')
    for i in range(7):
        x=-1.28+i*.43; c=('red','blue','yellow','green')[i%4]; tube(box,x,.18,((1.055,.07),(1.08,.12)),c,6); box((x-.055,1.08,.15),(x+.055,1.115,.21),'white','B'); box((x-.06,1.115,.145),(x+.06,1.14,.215),('orange','red','foam','octo')[i%4],'B')
    image(-.8,.3,.8,.9,.304,'menusushi')
@thing('bento')
def _(box,image):   # un bac froid ouvert
    box((-1,0,-.4),(1,.5,.4),'white','B'); box((-1,.5,-.4),(1,1.9,-.28),'white','B'); [box((x,.5,-.28),(x+(.04 if x<0 else .04),1.9,.1),'white','BN') for x in(-1,.96)]
    for y,d in((.62,.3),(1.02,.16),(1.42,.04)): box((-.96,y,-.28),(.96,y+.03,d),'steel','NEW'); image.face([(-.96,y+.03,d-.03),(.96,y+.03,d-.03),(.96,y+.33,-.2),(-.96,y+.33,-.2)],'bento')
    box((-1,1.9,-.4),(1,2,.12),'green','B'); box((-1,.4,.4),(1,.5,.43),'green','N'); box((-.96,1.85,-.1),(.96,1.88,.06),'litb')
@thing('revues')
def _(box,image):
    box((-.9,0,-.22),(.9,1.5,-.1),'wood','B')
    for y,d in((.15,.2),(.6,.1),(1.05,0)): box((-.9,y,-.1),(.9,y+.05,d+.03),'wood','N'); image.face([(-.88,y+.05,d),(.88,y+.05,d),(.88,y+.44,d-.1),(-.88,y+.44,d-.1)],'revues')
# ---- jouer, danser, chanter
@thing('gacha')
def _(box,image):   # deux rangees de distributeurs de boules
    box((-.9,0,-.25),(.9,.1,.25),'black','B')
    for j in(0,1):
        for i in range(3):
            x,y=-.6+i*.6,.1+j*.72; c=('red','cyan','yellow','purple','green','pink')[i+3*j]; box((x-.28,y,-.25),(x+.28,y+.34,.25),c,'B'); box((x-.26,y+.34,-.23),(x+.26,y+.68,.22),'glass','B'); box((x-.28,y+.68,-.25),(x+.28,y+.72,.25),c); box((x-.07,y+.14,.25),(x+.07,y+.28,.29),'white','N'); box((x-.12,y+.02,.25),(x+.12,y+.1,.27),'black','N')
            for k in range(5): a=x-.18+k*.09; b=y+.36+(k%2)*.1; box((a-.05,b,.12),(a+.05,b+.1,.225),('pink','yellow','cyan','orange','white')[(k+i)%5],'N')
@thing('platines')
def _(box,image):
    box((-.95,0,-.35),(.95,.92,.35),'black','B'); box((-1,.92,-.4),(1,.97,.4),'steel'); image(-.5,.1,.5,.85,.354,'rythme')
    for x in(-.6,.6): tube(box,x,0,((.97,.27),(1.0,.27)),'rubber',10); tube(box,x,0,((1.0,.09),(1.005,.09)),'neonp' if x<0 else 'neonc',8); bar(box,(x+.3,1.03,-.2),(x+.14,1.03,.1),.015,'chrome')
    box((-.22,.97,-.3),(.22,1.03,.3),'metal','B'); [box((-.18+i*.09,1.03,-.2+j*.14),(-.13+i*.09,1.05,-.15+j*.14),('neonp','neonc','neony','neong')[(i+j)%4],'B') for i in range(5) for j in range(3)]
    [box((x-.03,.1,.35),(x+.03,.85,.37),c,'N') for x,c in((-.8,'neonp'),(.8,'neonc'))]
@thing('enceinte')
def _(box,image):   # une pile de deux
    for y,h in((0,1),(1.02,.8)):
        box((-.4,y,-.35),(.4,y+h,.33),'black','B'); box((-.36,y+.04,.33),(.36,y+h-.04,.35),'mesh','N'); r=.26 if y<.5 else .2
        for a,m in((r,'rubber'),(r*.45,'steel')): c=y+h/2; z=.35+(r-a)*.1+.004; box.face([(a*math.cos(math.pi*(2*i+1)/8),c+a*math.sin(math.pi*(2*i+1)/8),z) for i in(0,1,2,3)],m); box.face([(a*math.cos(math.pi*(2*i+1)/8),c+a*math.sin(math.pi*(2*i+1)/8),z) for i in(4,5,6,7)],m); box.face([(a*math.cos(math.pi*(2*i+1)/8),c+a*math.sin(math.pi*(2*i+1)/8),z) for i in(0,3,4,7)],m)
    box((-.4,1.0,-.35),(.4,1.02,.35),'neonp','TB')
@thing('micro')
def _(box,image): tube(box,0,0,((0,.17),(.04,.15)),'iron',8); bar(box,(0,.04,0),(0,1.42,0),.016,'chrome'); bar(box,(0,1.4,0),(0,1.5,.14),.022,'black'); tube(box,0,.17,((1.49,.02),(1.52,.055),(1.58,.055),(1.61,.02)),'grille',6)
@thing('canape')
def _(box,image):   # une banquette de velours capitonne
    box((-1.1,0,-.42),(1.1,.12,.4),'black','B'); box((-1.1,.12,-.42),(1.1,.46,.42),'velvetr','B'); box((-1.1,.46,-.42),(1.1,1.02,-.14),'velvetr','B'); [box((x-.1,.12,-.42),(x+.1,.68,.42),'velvetr','B') for x in(-1.1,1.1)]
@thing('tele')
def _(box,image):   # l'ecran des paroles, sur son meuble
    box((-.8,0,-.25),(.8,.5,.25),'dark','B'); [box((x,.08,.25),(x+.36,.44,.265),'black','N') for x in(-.74,-.18,.38)]; box((-.12,.5,-.08),(.12,.62,.08),'black','B'); box((-.85,.6,-.06),(.85,1.62,.06),'black'); image(-.81,.64,.81,1.58,.064,'paroles')
# ---- dormir, se laver
@thing('capsules')
def _(box,image):   # deux couchettes l'une sur l'autre, et l'echelle
    for y in(.06,1.22):
        a,b,c=-1.05,1.05,1.1; box((a,y,-1),(b,y+.12,1),'white','B'); box((a,y+1.02,-1),(b,y+1.12,1),'white','B'); [box((x,y+.12,-1),(x+.12,y+1.02,1),'white','TB') for x in(a,b-.12)]; box((a+.12,y+.12,-1),(b-.12,y+1.02,-.95),'lit','NTBEW'); box((a+.12,y+.12,-.95),(b-.12,y+.24,.94),'foam','BNEW'); box((a+.12,y+.24,-.95),(b-.12,y+.29,.3),'blue','BNEW'); box((-.4,y+.24,-.9),(.4,y+.34,-.6),'white','BN')
        box((b-.16,y+.55,-.6),(b-.12,y+.85,-.1),'litb','E'); image.face([(a+.125,y+.5,-.1),(a+.125,y+.5,-.75),(a+.125,y+.95,-.75),(a+.125,y+.95,-.1)],'paroles2')
        box((a,y-.02,1),(b,y+.04,1.03),'neonc','N')
    box((-1.05,0,-1),(1.05,.06,.96),'grey','B'); [box((x-.02,.06,1.0),(x+.02,2.0,1.05),'chrome','B') for x in(.55,.9)]; [box((.55,y,1.0),(.9,y+.035,1.04),'chrome','EW') for y in(.4,.7,1.0,1.3,1.6)]
@thing('bassin')
def _(box,image):   # 3 x 2,4 m, au bord assez large pour s'y asseoir
    x,z,b=1.5,1.2,.28
    for lo,hi,no in(((-x,0,-z),(x,.55,-z+b),'B'),((-x,0,z-b),(x,.55,z),'B'),((-x,0,-z+b),(-x+b,.55,z-b),'BNS'),((x-b,0,-z+b),(x,.55,z-b),'BNS')): box(lo,hi,'tileblue',no)
    box((-x+b,.38,-z+b),(x-b,.42,z-b),'water','BNSEW'); [box((-x-.02,.55,s-.02),(x+.02,.6,s+b+.02),'white','B') for s in(-z,z-b)]; [box((s-.02,.55,-z+b+.02),(s+b+.02,.6,z-b-.02),'white','BNS') for s in(-x,x-b)]
    tube(box,-.5,-.2,((.42,.14),(.46,.15),(.5,.1)),'yellow',6); box((.9,.6,-z+.05),(1.0,.95,-z+.15),'brass','B'); box((.9,.86,-z+.15),(1.0,.92,-z+.42),'brass','N')
@thing('douches')
def _(box,image):   # deux postes ou l'on se lave assis
    box((-1.1,0,0),(1.1,.5,.22),'tilew','NB'); box((-1.1,.5,0),(1.1,.55,.26),'white','N')
    for x in(-.55,.55):
        box((x-.3,.85,0),(x+.3,1.4,.03),'chrome','N'); box((x-.27,.88,.03),(x+.27,1.37,.034),'litb','N'); box((x-.06,.55,.05),(x+.06,.66,.16),'chrome','NB'); bar(box,(x+.4,.6,.08),(x+.4,1.7,.08),.014,'chrome'); bar(box,(x+.4,1.7,.08),(x+.4,1.62,.26),.03,'chrome')
        tube(box,x,.55,((0,.17),(.26,.15)),'hinoki',8); tube(box,x-.34,.42,((0,.1),(.13,.14)),'yellow',8,'water')
@thing('banc')
def _(box,image): [box((x-.05,0,-.17),(x+.05,.4,.17),'dark','BT') for x in(-.7,.7)]; [box((-.9,.4,z-.06),(.9,.45,z+.06),'hinoki') for z in(-.14,0,.14)]
@thing('lavabos')
def _(box,image):
    box((-1,.0,0),(1,.8,.46),'panelw','NB'); box((-1.02,.8,0),(1.02,.86,.5),'white','N'); box((-1,1.05,0),(1,1.75,.03),'chrome','N'); box((-.96,1.09,.03),(.96,1.71,.034),'glass','N'); box((-1,1.8,0),(1,1.87,.08),'litb','N')
    for x in(-.5,.5): box((x-.24,.862,.1),(x+.24,.866,.42),'tileblue','BNSEW'); box((x-.02,.86,.05),(x+.02,1.0,.09),'chrome','B'); box((x-.02,.97,.09),(x+.02,1.0,.22),'chrome','N')
@thing('futon')
def _(box,image): box((-.52,0,-1),(.52,.12,1),'white','B'); box((-.56,.12,-.35),(.56,.2,1.02),'blue','B'); box((-.56,.2,-.35),(.56,.215,-.1),'white','B'); box((-.3,.12,-.88),(.3,.23,-.52),'cream','B'); [box((-.4+.3*i,.2,.1+.28*j),(-.28+.3*i,.206,.22+.28*j),'white','B') for i in range(3) for j in range(3)]
@thing('table-basse')
def _(box,image):   # la table chauffante, sa couverture et une theiere
    box((-.75,0,-.75),(.75,.3,.75),'asanoha','B'); box((-.55,.3,-.55),(.55,.36,.55),'wood','B'); tube(box,.05,.05,((.36,.09),(.42,.12),(.5,.05)),'iron',8); box((.16,.42,.03),(.24,.45,.07),'iron','B')
    [tube(box,x,z,((.36,.03),(.42,.045)),'tileg',6,'leaf') for x,z in((-.3,.2),(.3,-.25))]; tube(box,-.25,-.22,((.36,.1),(.4,.14)),'dark',8,'orange')
@thing('coussins')
def _(box,image): [box((x-.28,0,z-.28),(x+.28,.1,z+.28),c,'B') for x,z,c in((-.34,0,'velvetp'),(.34,.05,'velvetr'))]; [box((x-.03,.1,z-.03),(x+.03,.112,z+.03),'gold','B') for x,z in((-.34,0),(.34,.05))]
@thing('paravent')
def _(box,image):   # quatre feuilles, en accordeon
    X=(-1.1,-.55,0,.55,1.1); Z=(-.12,.12,-.12,.12,-.12)
    for i in range(4):
        (a,c),(b,d)=(X[i],Z[i]),(X[i+1],Z[i+1]); q=lambda y0,y1,o,flip=False:[(a,y0,c+o),(b,y0,d+o),(b,y1,d+o),(a,y1,c+o)][::1] if not flip else[(b,y0,d-o),(a,y0,c-o),(a,y1,c-o),(b,y1,d-o)]
        box.face(q(.08,1.72,.012),'shoji'); box.face(q(.08,1.72,.012,True),'shoji'); [ (box.face(q(u,v,.02),'dark'),box.face(q(u,v,.02,True),'dark')) for u,v in((0,.1),(1.7,1.78))]
    [box((x-.03,0,z-.03),(x+.03,1.8,z+.03),'dark','B',) for x,z in zip(X,Z)]
@thing('bonsai')
def _(box,image):
    box((-.24,0,-.15),(.24,.12,.15),'tileblue','B'); box((-.21,.12,-.12),(.21,.135,.12),'soil','B'); bar(box,(0,.12,0),(.1,.32,0),.03,'dark'); bar(box,(.1,.32,0),(-.08,.46,.02),.022,'dark')
    for x,y,z,r in((.18,.34,.02,.14),(-.12,.48,.02,.17),(.05,.42,-.08,.1)): tube(box,x,z,((y-.04,r*.6),(y,r),(y+.07,r*.6)),'leaf',7)
# ---- la reserve
@thing('etagere')
def _(box,image):
    for x in(-.88,.88): [box((x-.02,0,z-.02),(x+.02,2,z+.02),'steel','B') for z in(-.23,.23)]
    for y in(.12,.68,1.24,1.8): box((-.9,y,-.25),(.9,y+.04,.25),'metal')
    for x,y,w,h,m in((-.6,.16,.4,.36,'cardboard'),(-.1,.16,.44,.3,'crateb'),(.5,.16,.5,.42,'cardboard'),(-.55,.72,.5,.34,'cratey'),(.2,.72,.7,.26,'sack'),(-.5,1.28,.6,.3,'cardboard'),(.35,1.28,.34,.4,'crateb'),(.7,1.28,.2,.24,'red')): box((x-w/2,y,-.2),(x+w/2,y+h,.2),m,'B')
@thing('poubelles')
def _(box,image):   # le tri : trois couleurs, trois trous
    for x,c in((-.52,'blue'),(0,'green'),(.52,'red')): box((x-.24,0,-.25),(x+.24,.9,.25),c,'B'); box((x-.25,.9,-.26),(x+.25,.98,.26),'white','B'); box((x-.12,.66,.25),(x+.12,.76,.254),'black','N')
@thing('parapluies')
def _(box,image):   # oublies la, et a personne
    box((-.5,0,-.18),(.5,.06,.18),'steel','B'); [box((x-.015,.06,z-.015),(x+.015,.5,z+.015),'steel','B') for x in(-.48,.48) for z in(-.16,.16)]; [box((-.5,.46,z-.015),(.5,.5,z+.015),'steel') for z in(-.16,.16)]
    for i,c in enumerate(('red','blue','yellow','black','cyan','pink')): x=-.38+i*.15; z=.06*(-1)**i; tube(box,x,z,((.06,.015),(.3,.05),(.66,.03)),c,5); bar(box,(x,.66,z),(x,.84,z),.012,'wood'); bar(box,(x,.84,z),(x+.06,.82,z),.012,'wood')
@thing('plante')
def _(box,image):
    tube(box,0,0,((0,.17),(.34,.22)),'white',8,'soil')
    for i in range(9): t=i*2.4; l=.17+.04*(i%3); h=.6+.2*(i%4); a=(.05*math.sin(t),.34,.05*math.cos(t)); m=(l*.6*math.sin(t),.34+h,l*.6*math.cos(t)); e=(l*1.25*math.sin(t),.34+h*.8,l*1.25*math.cos(t)); s=(.07*math.cos(t),0,-.07*math.sin(t)); q=[tuple(p-v for p,v in zip(m,s)),tuple(p+v for p,v in zip(m,s))]; box.face([a,q[1],e,q[0]],'leaf'); box.face([a,q[0],e,q[1]],'leaf')
@thing('bambou')
def _(box,image):   # un bac de bambous, qui cache bien
    box((-.9,0,-.25),(.9,.45,.25),'slatd','B'); box((-.84,.45,-.19),(.84,.46,.19),'soil','B')
    for i in range(9): x=-.75+i*.19; z=.1*math.sin(i*2.1); h=1.9+.35*math.sin(i*1.7); bar(box,(x,.45,z),(x+.04*math.sin(i),h,z),.022,'green'); [(lambda a,y,d:(box.face([(x,y,z),(x+d*.2,y+.02,z+.06),(x+d*.34,y-.1,z),(x+d*.2,y+.06,z-.06)],'leaf'),box.face([(x,y,z),(x+d*.2,y+.06,z-.06),(x+d*.34,y-.1,z),(x+d*.2,y+.02,z+.06)],'leaf')))(0,h-.12-.24*k,(-1)**(k+i)) for k in range(4)]
# ---- la rue
@thing('poteau-rue')
def _(box,image):   # un poteau, son transformateur et ses fils coupes ; assez gros pour s'y cacher
    tube(box,0,0,((0,.2),(3.6,.17)),'concrete2',8); box((-.3,3.05,-.05),(.3,3.13,.05),'iron'); [tube(box,x,0,((3.13,.05),(3.25,.05)),'white',6) for x in(-.25,.25)]; tube(box,0,.2,((2.15,.13),(2.75,.13),(2.8,.08)),'grey',8)
    box((-.22,1.05,.19),(.22,1.6,.24),'steel','N'); image(-.2,1.07,.2,1.58,.244,'chat'); [box((-.205,y,-.205),(.205,y+.1,.205),'yellow' if k%2 else 'black') for k,y in enumerate((.3,.4,.5,.6))]
@thing('lampadaire')
def _(box,image): tube(box,0,0,((0,.17),(.12,.12),(.4,.09),(3.3,.07)),'iron',8); bar(box,(0,3.25,0),(0,3.4,.6),.035,'iron'); box((-.13,3.32,.4),(.13,3.42,1.0),'iron','B'); box((-.1,3.29,.44),(.1,3.32,.96),'litb','T')
@thing('pots')
def _(box,image):
    for x,z,r,h,c in((-.4,0,.17,.26,'orange'),(0,.05,.14,.2,'tileblue'),(.36,-.03,.19,.3,'white')): tube(box,x,z,((0,r*.75),(h,r)),c,8,'soil'); tube(box,x,z,((h,r*.5),(h+.16,r*1.15),(h+.34,r*.4)),'leaf',7); [box((x+dx-.03,h+.2,z+dz-.03),(x+dx+.03,h+.26,z+dz+.03),('pink','yellow','white')[k]) for k,(dx,dz) in enumerate(((r*.8,.1),(-r*.8,.08),(0,r)))]
@thing('flaque')
def _(box,image):   # une flaque, ou traine un neon
    for r,m,y in((1,'puddle',.012),): P=[(r*(.95+.2*math.sin(3*a))*math.cos(a),y,.62*r*(.95+.16*math.cos(2*a+1))*math.sin(a)) for a in[-2*math.pi*i/12 for i in range(12)]]; [box.face([P[i],P[i+1],P[10-i],P[11-i]],m) for i in range(5)]
    [box.face([(x-w,.016,-.3),(x-w*.6,.016,.34),(x+w*.6,.016,.34),(x+w,.016,-.3)],c) for x,w,c in((-.35,.06,'purple'),(-.1,.09,'pink'),(.3,.05,'cyan'))]
@thing('plaque-egout')
def _(box,image): tube(box,0,0,((0,.36),(.012,.34)),'manhole',12)
@thing('chevalet')
def _(box,image):   # l'ardoise du restaurant, des deux cotes
    a,b,h=.34,.24,.95; image.face([(-a,.04,b),(a,.04,b),(a,h,.02),(-a,h,.02)],'menu'); image.face([(a,.04,-b),(-a,.04,-b),(-a,h,-.02),(a,h,-.02)],'menu')
    for x in(-a,a): [bar(box,(x,0,s*b*1.04),(x,h+.02,s*.02),.02,'wood') for s in(1,-1)]
    bar(box,(-a,h,0),(a,h,0),.024,'wood')
@thing('pancarte')
def _(box,image): [box((x-.03,0,-.03),(x+.03,1.7,.03),'chrome','B') for x in(-.5,.5)]; box((-.62,.95,-.03),(.62,1.59,.03),'green'); box((-.57,1,-.04),(.57,1.54,.04),'white')
@thing('plaque')
def _(box,image): box((-.63,-.3,0),(.63,.3,.03),'green','N'); box((-.58,-.25,.03),(.58,.25,.042),'white','N'); [box((x-.02,y-.02,.03),(x+.02,y+.02,.05),'chrome','N') for x in(-.605,.605) for y in(-.275,.275)]
# ---- les lumieres
for n,c in(('rose','neonp'),('bleu','neonb'),('vert','neong')):
    @thing('neon-'+n)
    def _(box,image,c=c): box((-.75,-.05,0),(.75,.05,.03),'black','N'); box((-.72,-.022,.05),(.72,.022,.09),c); [box((x-.03,-.035,.03),(x+.03,.035,.1),'white','N') for x in(-.72,.72)]
@thing('boule')
def _(box,image):
    bar(box,(0,0,0),(0,-.28,0),.012,'chrome'); L=[(-.72+.44*k/5,.22*math.sin(math.pi*max(.06,min(.94,k/5)))) for k in range(6)]; n=10
    P=lambda i,r,y:(r*math.sin(2*math.pi*i/n),y,r*math.cos(2*math.pi*i/n))
    for j,((ya,a),(yb,b)) in enumerate(zip(L,L[1:])): [box.face([P(i,a,ya),P(i+1,a,ya),P(i+1,b,yb),P(i,b,yb)],('chrome','litb','steel','litp','white')[(i*2+j)%5]) for i in range(n)]
    y,r=L[0]; [box.face([P(i,r,y),P(n-1-i,r,y),P(n-2-i,r,y),P(i+1,r,y)],'steel') for i in range(n//2-1)]
@thing('lampion')
def _(box,image):   # une boule de papier, dans la piece a tatamis
    bar(box,(0,0,0),(0,-.4,0),.01,'black'); n=10; L=((-.92,.08),(-.86,.2),(-.66,.27),(-.46,.2),(-.4,.08)); P=lambda i,r,y:(r*math.sin(2*math.pi*i/n),y,r*math.cos(2*math.pi*i/n))
    for (ya,a),(yb,b) in zip(L,L[1:]): [box.face([P(i,a,ya),P(i+1,a,ya),P(i+1,b,yb),P(i,b,yb)],'lit') for i in range(n)]
    for y,s in((-.92,1),(-.4,-1)): [box.face([P(i,.08,y),P(n-1-i,.08,y),P(n-2-i,.08,y),P(i+1,.08,y)][::s],'dark') for i in range(n//2-1)]
@thing('lampe-papier')
def _(box,image):
    [box((x-.015,0,z-.015),(x+.015,.5,z+.015),'dark','B') for x in(-.14,.14) for z in(-.14,.14)]; box((-.13,.04,-.13),(.13,.47,.13),'lit','TB'); [box((-.155,y,-.155),(.155,y+.03,.155),'dark') for y in(.02,.47)]
