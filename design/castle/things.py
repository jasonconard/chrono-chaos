"""Les petits objets de Froidecuisse : une fonction par piece (origine au sol, au milieu, tournee vers le sud), et leurs places.
Les gros meubles d'origine sont des pieces aussi, dans castle.py. Un objet solide a son bloc dans src/app/sim/castle.ts ; le reste se traverse et reste contre les murs."""
import math,random
from kit import *
import commun
from commun import legs,hoops
D,U=-3.6,3.8; R=random.Random(71); HOT=(.55,0); BREW=(0,.8)
def pin(g,n,x0,x1,y0,y1,z): g.sign((x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z),n)
# ---- grande salle
@piece('ecu','Écu et ses épées croisées','grande salle')
def shield(g,sign='ecu1',swords=True,h=.75):
    """au mur, le milieu a l'origine"""
    w=h*56/64
    if swords: [(g.bar((s*.62,-.52,.03),(-s*.60,.58,.03),.032,'steel'),g.box((s*.62-.05,-.58,.01),(s*.62+.05,-.48,.07),'gold'),g.bar((s*.60-.09,-.36,.03),(s*.60-.09+s*.02,-.30,.03),.03,'gold')) for s in(-1,1)]
    P=[(-.45,.45),(-.45,-.03),(-.28,-.32),(0,-.47),(.28,-.32),(.45,-.03),(.45,.45)]; X,Y,W,H=SIGNS[sign]; g.slab([(a*w,b*h,.09) for a,b in P],.05,'gold'); g.face([(a*w,b*h,.096) for a,b in P],[((X+W/2+a*(W-6))/1024,1-(Y+H/2-b*(H-6))/1024) for a,b in P])
@piece('ratelier-lances','Râtelier de lances','grande salle')
def spears(g,w=1.4):
    [g.box((-w/2,y,0),(w/2,y+.08,.10),'dark') for y in(.35,1.35)]
    for i in range(4):
        x=-w/2+w*(i+.5)/4; h=2.1+.12*(i%2); g.bar((x,.02,.17),(x,h,.10),.018,'wood')
        if i==1: g.lathe((x,h-.05,.10),[(.05,0),(.09,.14),(.02,.3)],'straw',6)     # (un balai s'est glisse dans le rang)
        elif i==2: g.slab([(x,h-.12,.115),(x+.22,h+.02,.115),(x+.18,h+.2,.115),(x,h+.14,.115)],.03,'steel'); g.spike((x,h,.10),(x,h+.36,.10),.03,'steel')
        else: g.spike((x,h,.10),(x,h+.3,.10),.045,'steel')
@piece('buffet','Buffet et sa vaisselle','grande salle',True)
def dresser(g,w=1.7,h=1.9,d=.5):
    g.box((-w/2,0,-d/2),(w/2,.9,d/2),'wood','B'); g.box((-w/2-.03,.9,-d/2),(w/2+.03,.96,d/2+.03),'dark'); [g.box((x-w*.21,.12,d/2),(x+w*.21,.8,d/2+.02),'dark') for x in(-w*.24,w*.24)]; [g.lathe((x,.5,d/2+.02),[(.025,0),(.025,.03)],'gold',6,'z') for x in(-.06,.06)]
    g.box((-w/2,.96,-d/2),(w/2,h,-d/2+.05),'dark'); [g.box((x-.03,.96,-d/2),(x+.03,h,.02),'wood') for x in(-w/2+.03,w/2-.03)]; [g.box((-w/2,y,-d/2+.05),(w/2,y+.04,.0),'wood') for y in(1.4,h-.04)]
    for y,n in((.96,3),(1.44,4)):
        for i in range(n): x=-w/2+w*(i+.5)/n; g.lathe((x,y+.18,-d/2+.10),[(.15,0),(.17,.02),(.09,.03)],('gold','steel','blue')[(i+int(y*3))%3],9,'z',caps=(1,1))
@piece('trophee-poule','Trophée de chasse (une poule)','grande salle')
def trophy(g): g.slab([(.34*cos(a),.40*sin(a),.06) for a in[2*pi*i/8 for i in range(8)]],.06,'dark'); g.lathe((0,-.1,.05),[(.16,0),(.13,.14),(.07,.26)],'feather',8,'z'); g.bar((0,-.06,.24),(0,.12,.32),.065,'feather',6); g.ball((0,.16,.34),.095,'feather',7,5); g.box((-.014,.23,.28),(.014,.34,.42),'red'); g.box((-.016,.05,.42),(.016,.12,.45),'red'); g.spike((0,.15,.42),(0,.13,.52),.03,'yellow'); [g.box((s*.088-.01,.17,.36),(s*.088+.01,.20,.39),'black') for s in(-1,1)]
@piece('fantome','Drap de fantôme à la patère','grande salle')
def ghost(g):
    g.bar((0,1.72,0),(0,1.76,.14),.02,'gold'); n=9; prof=[(.05,1.74),(.16,1.62),(.18,1.3),(.24,.8),(.32,.28)]
    for (r0,y0),(r1,y1) in zip(prof,prof[1:]):
        for i in range(n):
            a,b=pi*i/n,pi*(i+1)/n; w=lambda r,t,y:(r*cos(t),y+(.05*(-1)**round(t*n/pi) if y<.4 else 0),.03+r*.7*sin(t)); g.quad(w(r1,a,y1),w(r1,b,y1),w(r0,b,y0),w(r0,a,y0),'white',4); g.quad(w(r1,b,y1),w(r1,a,y1),w(r0,a,y0),w(r0,b,y0),'white',4)
    [g.lathe((s*.065,1.46,.155),[(.035,0),(.035,.012)],'black',6,'z') for s in(-1,1)]; g.lathe((0,1.32,.155),[(.03,0),(.03,.015)],'black',6,'z')
@piece('chien','Chien de garde (il dort)','animaux')
def dog(g,mat='hide'): g.lathe((0,.0,0),[(.24,0),(.27,.09),(.18,.20),(.03,.24)],mat,9); g.ball((.24,.10,.14),.10,mat,7,4); g.lathe((.28,.07,.20),[(.06,0),(.045,.12)],mat,6,'z',cap='black'); [g.slab([(.24+s*.09,.16,.12),(.24+s*.09,.16,.20),(.24+s*.13,.04,.20),(.24+s*.13,.04,.12)][::s],.02,'mane') for s in(-1,1)]; g.chain([(-.24,.06,.08),(-.14,.05,.28),(.04,.04,.32)],[.035,.03,.015],mat,5)
@piece('candelabre','Candélabre sur pied','commun')
def candelabra(g,h=1.5):
    g.lathe((0,0,0),[(.18,0),(.05,.08),(.03,.2),(.03,h),(.07,h+.04)],'iron',7); [g.chain([(0,h-.1,0),(.22*cos(a),h-.06,.22*sin(a)),(.26*cos(a),h+.08,.26*sin(a))],.018,'iron',4) for a in(0,2.1,4.2)]
    with g.on(glow=HOT): [(g.lathe((x,y,z),[(.035,0),(.032,.16)],'wax',6),g.lathe((x,y+.16,z),[(.012,0),(.022,.03),(0,.09)],'fire',5,caps=(0,0))) for x,y,z in[(0,h+.04,0)]+[(.26*cos(a),h+.08,.26*sin(a)) for a in(0,2.1,4.2)]]
# ---- cuisine
@piece('casseroles','Casseroles au mur','cuisine')
def pans(g,w=1.5):
    g.box((-w/2,-.03,0),(w/2,.04,.05),'dark')
    for i in range(5): x=-w/2+w*(i+.5)/5; r=.15-.018*i; g.bar((x,.0,.05),(x,-.22,.05),.014,'iron'); g.lathe((x,-.22-r,.02),[(r,0),(r*1.05,.07)],'copper' if i%2 else 'gold',9,'z',cap='iron')
@piece('meule','Meules de fromage','cuisine')
def wheels(g): g.lathe((0,0,0),[(.24,0),(.26,.08),(.24,.17)],'cheese',10); g.lathe((.03,.17,.02),[(.19,0),(.21,.07),(.19,.15)],'cheese',10); [g.box((.10*i-.02,.319,.08*(i%2)-.02),(.10*i+.02,.326,.08*(i%2)+.02),'rust') for i in(-1,0,1)]
@piece('baratte','Baratte à beurre','cuisine')
def churn(g): g.lathe((0,0,0),[(.19,0),(.13,.62),(.15,.66)],'barrel',8,cap='wood'); hoops(g,(0,0,0),((.1,.18),(.45,.155)),8); g.bar((0,.6,0),(0,1.05,0),.016,'wood')
@piece('legumes','Cageot de légumes','cuisine')
def veg(g): g.box((-.3,0,-.2),(.3,.08,.2),'wood','B'); [g.box(a,b,'wood') for a,b in(((-.3,.08,-.2),(.3,.24,-.17)),((-.3,.08,.17),(.3,.24,.2)),((-.3,.08,-.17),(-.27,.24,.17)),((.27,.08,-.17),(.3,.24,.17)))]; [g.spike((-.2+i*.09,.24,.12),(-.2+i*.09,.20,-.14),.035,'carrot',5) for i in range(3)]; [g.ball((.08+.13*(i%2),.24,-.09+.14*(i//2)),.075,'green' if i%3 else 'purple',6,4) for i in range(4)]
# ---- cour, remparts
@piece('bonhomme','Garde de neige','cour',True)
def snowman(g):
    """regarde le sud"""
    g.ball((0,.38,0),.42,'snow',9,6); g.ball((0,.95,0),.30,'snow',9,6); g.ball((0,1.36,0),.20,'snow',8,6); g.spike((0,1.36,.18),(0,1.34,.44),.035,'carrot',5); [g.box((s*.07-.02,1.41,.165),(s*.07+.02,1.45,.20),'coal') for s in(-1,1)]; [g.box((-.02,y,z),(.02,y+.04,z+.03),'coal') for y,z in((.84,.27),(.98,.285),(1.1,.235))]
    g.lathe((0,1.46,0),[(.24,0),(.22,.02),(.18,.16),(.03,.25)],'steel',9); g.lathe((0,1.15,0),[(.24,0),(.25,.08)],'red',9); g.box((.06,.86,.27),(.17,1.18,.32),'red'); g.bar((-.24,1.02,.04),(-.52,1.14,.16),.018,'dark'); g.bar((.24,1.02,.04),(.52,1.0,.18),.018,'dark'); g.bar((.52,0,.18),(.52,2.0,.18),.02,'wood'); g.slab([(.52,1.75,.195),(.74,1.86,.195),(.72,2.04,.195),(.52,1.98,.195)],.03,'steel'); g.spike((.52,1.98,.18),(.52,2.32,.18),.03,'steel')
@piece('fumier','Tas de fumier','cour',True)
def heap(g):
    g.lathe((0,0,0),[(.72,0),(.62,.22),(.36,.42),(.06,.5)],'dirt',9); [g.bar((.55*cos(a),.12+.1*(i%3),.55*sin(a)),(.75*cos(a+.3),.2+.12*(i%3),.62*sin(a+.3)),.012,'straw',3) for i,a in enumerate([k*.63 for k in range(10)])]
    with g.move(.12,.32,-.05,20,.9,0,10): commun.fork(g)
@piece('boulets','Pyramide de boulets (des fromages)','remparts',True)
def cannonballs(g):
    for y,n in((.13,3),(.34,2),(.55,1)):
        for i in range(n):
            for j in range(n): g.ball((.25*(i-(n-1)/2),y,.25*(j-(n-1)/2)),.125,'cheese' if (i,j,n)==(1,0,2) else 'coal',7,5)
@piece('chaudron-siege','Marmite d’huile tiède','remparts',True)
def siege_pot(g): g.lathe((0,.18,0),[(.16,0),(.34,.12),(.38,.36),(.32,.56),(.36,.6)],'iron',9,cap='brew'); [g.bar((.30*cos(a),.4,.30*sin(a)),(.36*cos(a),0,.36*sin(a)),.03,'iron') for a in(.5,2.6,4.7)]; [g.bar((.2*cos(a),.05,.2*sin(a)),(-.2*cos(a),.09,-.2*sin(a)),.05,'barrel',5) for a in(.2,1.3,2.3)]; g.bar((.1,.7,0),(.42,1.25,-.1),.02,'wood')
@piece('epouvantail','Sentinelle de paille','remparts',True)
def scarecrow(g):
    """regarde le sud"""
    g.bar((0,0,0),(0,1.62,0),.035,'wood'); g.bar((-.5,1.22,0),(.5,1.22,0),.03,'wood'); g.lathe((0,.66,0),[(.24,0),(.20,.35),(.26,.62),(.08,.7)],'steel',8); [g.lathe((s*.5,1.22,0),[(.06,-.08),(.03,.08)],'straw',6,'x') for s in(-1,1)]; [g.lathe((s*.36,1.22,0),[(.09,-.13),(.09,.13)],'purple',6,'x') for s in(-1,1)]
    g.ball((0,1.52,0),.17,'sack',8,5); [g.box((s*.06-.02,1.54,.145),(s*.06+.02,1.58,.18),'black') for s in(-1,1)]; g.box((-.06,1.44,.145),(.06,1.455,.175),'black'); g.lathe((0,1.60,0),[(.22,0),(.21,.02),(.17,.14),(.03,.23)],'steel',8); g.bar((.5,0,.08),(.5,2.1,.08),.02,'wood'); g.spike((.5,2.1,.08),(.5,2.4,.08),.045,'steel'); g.lathe((0,.42,0),[(.10,0),(.22,.26)],'straw',7)
@piece('tonneau-lances','Tonneau de lances et de parapluies','remparts',True)
def spear_barrel(g): g.lathe((0,0,0),[(.25,0),(.31,.3),(.26,.72)],'barrel',9,cap='black'); hoops(g,(0,0,0),((.12,.285),(.56,.285)),9); [g.bar((.1*cos(a),.1,.1*sin(a)),(.2*cos(a),1.55+.1*i,.2*sin(a)),.016,'wood') for i,a in enumerate((.3,1.6,2.9))]; [g.spike((.2*cos(a),1.55+.1*i,.2*sin(a)),(.23*cos(a),1.8+.1*i,.23*sin(a)),.035,'steel') for i,a in enumerate((.3,1.6,2.9))]; g.lathe((-.05,.65,-.13),[(.02,0),(.09,.2),(.02,.75)],'red',7); g.chain([(-.05,1.38,-.13),(-.05,1.5,-.13),(.03,1.52,-.13),(.04,1.44,-.13)],.014,'wood',4)
@piece('passage-mure','Passage secret (muré)','cour')
def bricked(g,w=1.0,h=1.9):
    P=[(-w/2,0),(w/2,0),(w/2,h*.72),(w*.36,h*.88),(0,h),(-w*.36,h*.88),(-w/2,h*.72)]; g.fan([(a,b,.012) for a,b in P],'rust'); n=6
    for j in range(8):
        for i in range(4):
            x=-w/2+.02+(i+(j%2)*.5)*w/4; y=.02+j*h*.105
            if x+w/4-.03<=w/2 and (j*3+i)%7: g.box((x,y,.012),(x+w/4-.03,y+h*.09,.04+.012*((i+j)%2)),'stone','N')
    [g.bar((P[i][0],P[i][1],.03),(P[i+1][0],P[i+1][1],.03),.07,'limestone') for i in(1,2,3,4,5)]
@piece('charrue-echelle','Échelle d’assaut','cour')
def assault(g,h=3.3): commun.ladder(g,h,.32); [g.chain([(x,h,.04),(x,h+.1,-.02),(x,h+.02,-.05)],.02,'iron',4) for x in(-.2,.2)]
# ---- cachots
@piece('chaines-murales','Fers au mur','cachots')
def irons(g):
    for s in(-1,1): g.lathe((s*.35,1.75,0),[(.06,0),(.06,.04)],'iron',6,'z'); [g.box((s*.35-(.03 if k%2 else .01),1.62-.1*k-.12,.03-(.0 if k%2 else .02)),(s*.35+(.03 if k%2 else .01),1.62-.1*k,.05+(.0 if k%2 else .02)),'iron') for k in range(4)]; g.lathe((s*.35,1.08,.04),[(.075,0),(.075,.07)],'iron',7,caps=(0,0))
@piece('boulet-prisonnier','Boulet de prisonnier','cachots')
def ball_chain(g): g.ball((0,.16,0),.16,'coal',8,6); g.chain([(.14,.18,.02),(.3,.05,.08),(.45,.03,.0),(.6,.03,.1)],.02,'iron',4); g.lathe((.68,.0,.1),[(.08,0),(.08,.05)],'iron',7,caps=(0,0))
@piece('ecuelle','Écuelle et cuillère','cachots')
def bowl(g): g.lathe((0,0,0),[(.07,0),(.13,.07)],'wood',8,cap='slime'); g.bar((.03,.06,.0),(.2,.12,.08),.01,'wood')
@piece('ratelier-tonnelets','Râtelier bas de tonnelets','cachots',True)
def cask_rack(g,w=2.4,h=1.05,d=.6):
    """bas et plein : on tire par-dessus, on s'abrite derriere ; deux rangs de tonnelets couches, vus des deux cotes"""
    t=.07; g.box((-w/2+t,.02,-.03),(w/2-t,h-t,.03),'black','TB'); [g.box((x,0,-d/2),(x+t,h-t,d/2),'dark','T') for x in(-w/2,w/2-t)]; g.box((-w/2-.03,h-t,-d/2-.03),(w/2+.03,h,d/2+.03),'wood')
    n=round((w-2*t)/.45); q=(w-2*t)/n; r=q/2-.012; H=(h-t)/2
    for j in range(2):
        y=j*H; [g.box((-w/2+t,y,s*(d/2-.12)-.04),(w/2-t,y+.07,s*(d/2-.12)+.04),'dark','EW') for s in(-1,1)]
        for i in range(n):
            x,c=-w/2+t+q*(i+.5),y+.045+r; g.lathe((x,c,-d/2+.04),[(r*.84,0),(r,.16),(r,d-.24),(r*.84,d-.08)],'barrel',9,'z',cap='wood'); [g.lathe((x,c,z),[(r*.96,0),(r*.99,.05)][::1 if z<0 else -1] if 0 else [(r*.975,0),(r*.975,.045)],'iron',9,'z',caps=(0,0)) for z in(-d/2+.10,d/2-.145)]
            for s in(-1,1):
                if (i*3+j*2+(s>0))%4==0: g.bar((x,c-r*.45,s*(d/2-.05)),(x,c-r*.45,s*(d/2+.02)),.022,'gold',5)
@piece('casier-vin','Casier à bouteilles','cachots')
def wine(g,w=1.7,h=1.6):
    g.box((-w/2,0,0),(w/2,h,.04),'black'); n,m=int(w/.21),int(h/.22)
    for i in range(n+1): x=-w/2+w*i/n; g.box((x-.014,0,.04),(x+.014,h,.28),'wood','N')
    for j in range(m+1): y=h*j/m; g.box((-w/2,y-.014,.04),(w/2,y+.014,.28),'dark','N')
    for i in range(n):
        for j in range(m):
            if (i*5+j*3)%7: g.lathe((-w/2+w*(i+.5)/n,h*(j+.42)/m,.06),[(.065,0),(.065,.18),(.025,.24),(.025,.29)],('green','purple','leather')[(i+j)%3],6,'z',caps=(0,1))
@piece('tabouret','Tabouret','commun')
def stool(g,h=.42): g.lathe((0,h-.06,0),[(.18,0),(.18,.06)],'wood',8); [g.bar((.1*cos(a),h-.05,.1*sin(a)),(.16*cos(a),0,.16*sin(a)),.022,'dark') for a in(.4,2.5,4.6)]
@piece('plumeaux','Plumeaux de rechange','cachots')
def dusters(g): g.lathe((0,0,0),[(.13,0),(.17,.3)],'barrel',7,cap='black'); [(g.bar((0,.2,0),(.16*cos(a),.75,.16*sin(a)),.014,'wood'),g.lathe((.16*cos(a),.72,.16*sin(a)),[(.03,0),(.10,.12),(.02,.32)],m,6)) for a,m in((0,'pink'),(1.6,'yellow'),(3.1,'purple'),(4.7,'white'))]
# ---- chapelle, tour
@piece('cierges','Herse de cierges','chapelle')
def candles(g,w=.9):
    [g.bar((x,0,-.0),(x,.72,0),.022,'iron') for x in(-w*.4,w*.4)]; [g.box((-w/2,y,z-.05),(w/2,y+.03,z+.05),'iron') for y,z in((.7,.05),(.86,-.09))]
    with g.on(glow=HOT):
        for y,z in((.73,.05),(.89,-.09)):
            for i in range(5): x=-w/2+w*(i+.5)/5; h=.08+.05*((i*3+int(y*10))%4); g.lathe((x,y,z),[(.03,0),(.027,h)],'wax',6); g.lathe((x,y+h,z),[(.012,0),(.02,.025),(0,.08)],'fire',5,caps=(0,0))
@piece('benitier','Bénitier gelé','chapelle')
def font(g): g.lathe((0,.0,0),[(.16,0),(.10,.12),(.09,.7),(.26,.9),(.28,1.0)],'limestone',8,cap='snow'); [g.spike((.25*cos(a),.93,.25*sin(a)),(.25*cos(a),.93-.12-.05*(i%3),.25*sin(a)),.025,'snow',4) for i,a in enumerate((0,.8,1.6,2.4,3.6,4.5,5.4))]
@piece('globe','Globe (le monde est plat autour)','tour')
def globe(g): g.lathe((0,0,0),[(.2,0),(.05,.08),(.04,.45)],'dark',7); g.ball((0,.75,0),.26,'blue',10,7); [g.lathe((.0,.75,0),[(.262,-.02),(.262,.02)],'gold',12,'y',caps=(0,0)) for _ in(0,)]; [g.fan([(.265*cos(a+d)*cos(b),.75+.265*sin(b),.265*sin(a+d)*cos(b)) for d,b in((-.35,.1),(.3,.05),(.4,.5),(-.1,.65))][::-1],'green') for a in(.6,2.5,4.4)]; g.chain([(.32*cos(t),.75+.32*sin(t),0) for t in[-pi/2+pi*k/6 for k in range(7)]],.018,'gold',4)
@piece('parchemins','Seau de parchemins','tour')
def scrolls(g): g.lathe((0,0,0),[(.15,0),(.17,.4)],'leather',8,cap='black'); [g.bar((.05*cos(a),.1,.05*sin(a)),(.16*cos(a),.62+.08*(i%2),.16*sin(a)),.035,'parchment',6) for i,a in enumerate((0,1.3,2.5,3.7,5))]
@piece('alambic','Alambic','tour')
def still(g):
    g.box((-.4,.0,-.16),(.4,.05,.16),'dark'); g.lathe((-.2,.05,0),[(.05,0),(.05,.12)],'iron',6)
    with g.on(glow=BREW): g.ball((-.2,.31,0),.14,'brew',8,6); g.lathe((.25,.05,0),[(.07,0),(.09,.10),(.03,.2),(.03,.26)],'brew',7)
    g.chain([(-.2,.44,0),(-.18,.6,0),(0,.62,0),(.18,.5,0),(.25,.32,0)],.022,'copper',5)
@piece('livre-volant','Livre volant (mobile)','tour')
def flying(g):
    """ouvert, vu de dessus ; les pages battent dans src/app/render/castle-life.ts"""
    [g.slab([(0,0,.16),(s*.24,.10,.16),(s*.24,.10,-.16),(0,0,-.16)][::s],.02,'red') for s in(1,-1)]; [g.slab([(s*.005,.03,.145),(s*.22,.12,.145),(s*.22,.12,-.145),(s*.005,.03,-.145)][::s],.03,'paper') for s in(1,-1)]
def pic(g,n,ax,c,sg,mid,y,h,rim=None,tilt=0):
    """une image sur un mur : ax la normale, c le mur, sg son sens, mid et y son centre"""
    t={('z',1):0,('z',-1):180,('x',1):90,('x',-1):-90}[ax,sg]; x,z=(c,mid) if ax=='x' else (mid,c); put(g,'panneau-image',x,y,z,t,sign=n,h=h,rim=rim,tilt=tilt)
def furnish(g):
    P=lambda *a,**k:put(g,*a,**k); W=lambda *a,**k:pic(g,*a,**k); E=lambda n,ax,c,sg,mid,y,**k:put(g,'ecu',*((c,y,mid) if ax=='x' else (mid,y,c)),{('z',1):0,('z',-1):180,('x',1):90,('x',-1):-90}[ax,sg],sign=n,**k)
    def lit(id,*a,**k):
        with g.on(glow=HOT): put(g,id,*a,**k)
    # ---- grande salle, en bas
    P('buffet',-7.0,0,-16.34); P('buffet',7.0,0,-16.34,w=1.7); P('ratelier-lances',6.0,0,-5.42,180); E('ecu1','z',-5.42,-1,7.75,2.0); W('ordre','z',-5.42,-1,-4.6,1.75,.8); P('trophee-poule',-6.6,2.1,-5.42,180); P('chien',1.75,0,-12.0,-30)
    E('ecu2','x',8.58,-1,-8.55,1.95,swords=False,h=.6); W('nature','x',-8.58,1,-11.2,1.95,.62,'gold',-3); E('ecu3','z',-16.58,1,1.9,1.95,h=.65); E('ecu1','z',-16.58,1,-1.9,1.95,h=.65); P('balai',5.3,0,-16.35,10); P('toile-araignee',-8.58,3.38,-16.58); P('toile-araignee',8.58,3.38,-16.58,-90); P('crane',-6.4,.96,-16.3,20)
    # ---- la galerie
    W('oies','z',-5.42,-1,-5.0,5.85,1.25); W('por7','z',-16.58,1,-5.4,5.5,1.0,'gold'); W('por8','z',-16.58,1,5.4,5.5,1.0,'gold',-3); W('por9','z',-16.58,1,2.2,5.5,.9,'gold'); W('banquet','z',-5.42,-1,3.9,6.0,1.05); P('fantome',7.35,U,-5.42,180); W('conge','z',-5.42,-1,7.35,6.0,.38,'dark'); P('ratelier-lances',-7.4,U,-5.42,180,w=1.2); P('valises',-8.1,U,-5.85,70); E('ecu2','x',-8.58,1,-6.6,5.6); E('ecu3','x',8.58,-1,-6.9,5.6); P('toile-araignee',-8.58,7.95,-16.58,k=1.6); P('toile-araignee',8.58,7.95,-5.42,180,k=1.6)
    # ---- cuisine et sa terrasse
    P('casseroles',-19.03,2.35,-3.3,90); P('casseroles',-17.0,2.35,-8.63); P('casseroles',-11.87,2.3,-1.25,-90); P('etagere-murale',-19.03,1.5,-3.3,90,w=1.5); [P('meule',-18.9,1.5,z,40,.62) for z in(-3.75,-2.85)]; P('baratte',-18.7,0,-3.9); P('legumes',-12.2,0,-2.9,90); P('legumes',-12.15,0,-6.4,85,.9); P('sac',-18.7,0,-8.3,20); P('sac',-18.25,0,-8.4,70,.85); P('balai',-12.1,0,-8.4,-45); P('seau',-17.75,0,-7.7,fill='water'); W('recette','x',-19.03,1,-7.85,1.75,.72); P('rat',-17.4,0,-8.45,60); P('casseroles',-16.9,2.45,-.37,180,w=1.8); P('toile-araignee',-11.87,3.38,-.37,180)
    P('linge-long',-14.4,U,-8.6,0,l=4.8,kinds=('caleçon','chaussette','chemise','caleçon','drap'),mats=('pink','red','canvas','straps','canvas')); P('seau',-16.8,U,-8.4); P('legumes',-12.1,U,-4.6,90); P('legumes',-12.1,U,-5.5,88); P('oiseau-noir',-18.35,6.92,-5.8,120,.9,ruff='coal',skin='coal'); P('tabouret',-15.9,U,-5.0)
    # ---- chapelle
    P('cierges',13.0,0,-8.7,90); P('cierges',18.8,0,-6.75,-90,w=.9); [W('exvoto','x',19.03,-1,z,y,.42,None,t) for z,y,t in((-5.6,2.55,2),(-4.95,2.75,-3),(-4.3,2.5,4))]; P('benitier',14.0,0,-.7); P('corde-cloche',16.2,5.15,-9.45,l=3.2); E('ecu1','z',-.37,-1,13.6,2.3,h=.7); W('por9','z',-.37,-1,17.9,2.2,.9,'gold'); P('toile-araignee',12.77,5.18,-9.63,k=1.4); P('seau',18.75,0,-.75,mat='iron',fill='water'); P('balai',18.9,0,-1.2,-90)
    # ---- ecurie
    P('cheval',-17.9,0,8.7,90,.88,coat='hide',mane='mane',head=False,saddle=True); W('course','z',8.06,1,-17.1,.98,.30,'dark'); P('fourche',-16.9,0,10.35,190,1,-6); P('pelle',-16.55,0,10.4,190,1,-5); P('corde-murale',-14.1,1.95,5.37); P('fers-a-cheval',-18.25,2.96,5.37); P('fers-a-cheval',-13.4,2.2,10.63,180); P('seau',-19.0,0,8.3,fill='water'); P('selle',-18.6,1.47,7.93,0,.9); W('cible','x',-19.37,1,6.6,1.9,.62); P('outils',-19.38,.1,8.95,90,w=1.1); P('toile-araignee',-19.38,2.98,5.37); P('chat',-13.4,1.1,5.8,30,1,mat='coal')
    # ---- la tour : bibliotheque et laboratoire
    W('chut','z',5.37,1,13.1,2.0,.36,'dark'); W('retard','x',12.37,1,10.65,2.62,.5); P('globe',12.85,0,10.9); P('parchemins',13.0,0,5.75); P('livres',17.75,.95,7.75,20,n=4); P('livres',16.75,0,8.75,60,n=6,seed=3); P('livres',14.3,0,6.6,10,n=5,seed=1); P('livres',14.8,2.46,7.2,80,n=4,seed=2); P('echelle',15.6,0,5.75,0,h=2.7,lean=.3); P('toile-araignee',12.37,3.38,5.37); lit('bougie',17.1,.95,8.2); P('chat',14.8,2.46,8.05,200,.9,mat='coal')
    W('labo','z',5.37,1,17.4,5.45,.8,'dark'); P('alambic',12.8,U+2.0,5.85,0,1.0); P('parchemins',18.75,U,5.75); P('livres',16.55,U,5.75,30,n=7,seed=5); P('crane',16.75,U,6.0,-30); P('seau',14.7,U,8.4,mat='iron',fill='slime'); W('dragon','x',19.03,-1,10.6,5.5,1.0); P('toile-araignee',19.03,6.98,5.37,-90)
    # ---- chatelet : dessous, puis la salle du treuil
    W('quetes','x',-1.98,1,12.4,1.75,1.0); W('garde','x',1.98,-1,14.5,1.75,1.0); P('seau',1.7,0,15.7)
    W('garde','z',16.58,-1,1.3,5.35,1.15); W('oies','x',-3.58,1,12.9,5.55,1.05); W('quetes','z',11.42,1,2.35,5.35,.95); P('tabouret',1.5,U,16.2); P('ratelier-lances',-1.4,U,16.57,180,w=1.4); P('corde',-3.2,U,14.2); P('chaine',2.6,6.78,13.9,l=.9); E('ecu2','z',11.42,1,-2.4,5.6); P('toile-araignee',-3.58,6.78,11.42)
    # ---- la cour
    P('bonhomme',-18.75,0,-9.85,110); P('fagot',-15.8,0,-14.12,0,w=2.0,h=.9,d=.5); P('fumier',-18.45,0,13.5); P('ecriteau',-17.4,0,14.05,165,sign='fumier',h=.95,k=.3); W('dragon','z',-14.38,1,-12.6,1.8,1.15); P('ornieres',-6.2,0,8.4,-62,l=5.5); P('ornieres',3.4,0,-2.7,12,l=6)
    P('charrue-echelle',9.03,0,-12.2,90); W('assaut','x',9.02,1,-13.55,1.8,.44,'dark'); P('corde',9.4,0,-9.8); P('tonneau',18.95,0,-10.65,0,.9)
    P('passage-mure',17.6,0,14.39,180); W('secret','z',14.38,-1,16.45,1.35,.36,'dark'); W('dragon','x',19.38,-1,12.9,1.8,1.05); E('ecu3','z',14.38,-1,12.6,2.3); W('soupe','x',-11.48,1,-7.4,2.72,.3,'dark'); W('garde','z',4.98,-1,14.7,1.7,1.0)
    P('fanions',4.0,6.95,11.15,72,l=17.0,drop=.6,sag=1.4,mats=('blue','white')); [P('crottin',x,0,z,x*30) for x,z in((-11.3,9.2),(-10.2,6.0),(2.2,-2.9))]; P('boulet-prisonnier',11.15,0,-1.4,20); P('seau',1.75,0,2.5)
    # ---- remparts
    P('chaudron-siege',-21.15,U,16.15); W('huile','z',16.58,-1,-19.95,U+.42,.40,'dark'); P('boulets',-21.2,U,-16.2); P('epouvantail',21.15,U,-16.1,-35); P('tonneau-lances',21.2,U,16.2); W('mer','x',21.58,-1,3.2,U+.42,.38,'dark'); [E(n,'x',s*21.58,-s,z,U+.42,swords=False,h=.62) for n,s,z in(('ecu1',-1,-9.5),('ecu2',-1,1.5),('ecu3',-1,12.0),('ecu1',1,-9.0),('ecu3',1,9.6))]; P('corde',-19.75,U,-15.0); P('oiseau-noir',-21.8,5.54,4.6,100,.9,ruff='coal',skin='coal'); P('oiseau-noir',14.3,5.54,16.8,190,.9,ruff='coal',skin='coal'); P('tabouret',12.2,U,16.2); P('ecuelle',12.2,U+.42,16.2)
    # ---- les cachots
    W('sortie','z',-1.18,1,-9.4,-1.45,.36,'dark'); W('avis','z',1.18,-1,3.4+.6,-1.75,.8); P('chaines-murales',-11.75,D,1.18,180); P('chaines-murales',2.0+.1,D,-1.18,0); W('baton','x',-12.98,1,.5,-2.0,.62); P('ecuelle',-12.6,D,.85); P('boulet-prisonnier',6.9,D,-.85,200); P('crane',5.6,D,.95,150); P('toile-araignee',-12.98,-.42,-1.98); W('rat','z',-1.18,1,7.2,-1.9,.44,'dark'); P('seau',7.6,D,.8)
    P('ratelier-tonnelets',-3.2,D,-5.0); P('ratelier-tonnelets',3.2,D,-3.6); P('casier-vin',-1.2,D,-8.38); W('cuvee','z',-8.38,1,-4.1,-1.35,.36,'dark'); P('casier-vin',5.98,D,-2.75,-90,w=1.5); P('tabouret',-2.0,D,-7.9); P('toile-araignee',5.98,-.42,-8.38,-90); P('chaines-murales',-1.6,D,-1.62,180); W('baton','z',-1.62,-1,.6,-2.0,.6); P('rat',4.2,D,-8.0,130)
    P('plumeaux',.8,D,7.2); P('chaines-murales',-5.98,D,2.4,90); P('chaines-murales',1.9,D,7.58,180); W('avis','x',3.98,-1,5.8,-1.75,.8); P('tabouret',-2.7,D,3.2); P('chaine',-3.7,-.42,5.6,l=1.3); P('chaine',2.4,-.42,3.4,l=1.0); P('toile-araignee',-5.98,-.42,7.58,90); P('crane',-4.4,D+1.02,7.0,160)
def moving():
    """nom du maillage, piece, reglages : dessines par src/app/render/castle-life.ts"""
    whole=Part2(); put(whole,'cheval',0,0,0,coat='hide',mane='mane'); PLACED['cheval']['at'].pop(); out=[]
    for n,id,more in(('hen','poule',dict(mat='feather',tail='mane')),('horse','tete-cheval',dict(coat='hide',mane='mane')),('rat','rat',dict(mat='coal')),('book','livre-volant',{})): p=Part2(); put(p,id,0,0,0,**more); PLACED[id]['at'].pop(); out.append((n,p))
    return out
