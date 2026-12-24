"""Ce que l'audit de Noel a pose dans Bourbon Alley : la vie des chambres, des ruelles et des toits, et les objets qui bougent (movers, src/app/render/alley-life.ts).
Chaque piece a son origine au sol, au milieu, et regarde le sud (+z) ; une piece de mur a son dos en z = 0. Un objet solide remplit un bloc de src/app/sim/alley.ts (voir FITTED)."""
import math,random
from mathutils import Vector as V
from kit import *
import commun
from commun import legs
U,T,CE=3.8,7.6,3.4
def bx(g,x0,x1,y0,y1,z0,z1,m,no=''): g.box((x0,y0,z0),(x1,y1,z1),m,no)
# ---- la banque
@piece('banc-marbre','Banc de marbre','banque',True)
def bench(g,w,h,d): bx(g,-w/2,w/2,h-.1,h,-d/2,d/2,'marble'); [bx(g,s*(w/2-.22)-.1,s*(w/2-.22)+.1,0,h-.1,-d/2+.05,d/2-.05,'limestone','TB') for s in(-1,1)]
@piece('buste-fondateur','Buste du fondateur (moustache d’origine)','banque',True)
def bust(g,w,h,d):
    bx(g,-w/2,w/2,0,.12,-d/2,d/2,'limestone','B'); bx(g,-.2,.2,.12,1.12,-.2,.2,'marble','TB'); bx(g,-w/2+.03,w/2-.03,1.12,1.22,-.24,.24,'limestone'); g.lathe((0,1.22,0),[(.1,0),(.07,.1),(.24,.18),(.2,.3),(.07,.36)],'gold',8); g.ball((0,1.68,.01),.13,'gold',8,6,1.2); g.box((-.02,1.62,.12),(.02,1.7,.17),'gold')
    g.chain([(-.14,1.63,.09),(-.06,1.6,.14),(0,1.615,.15),(.06,1.6,.14),(.14,1.63,.09)],[.008,.026,.018,.026,.008],'dark',4); g.lathe((0,1.76,0),[(.2,0),(.2,.02),(.12,.03),(.11,.13)],'black',9)
@piece('file-attente','File d’attente (personne n’a jamais attendu)','banque',True)
def queue(g,w,h,d):
    for x in(-w/2+.05,0,w/2-.05): g.lathe((x,0,0),[(.13,0),(.12,.03),(.022,.05),(.022,h-.08),(.045,h-.05),(.02,h)],'gold',7)
    for a in(-1,0): x0=-w/2+.05+(a+1)*(w/2-.05); L=w/2-.05; g.chain([(x0+L*t,h-.12-.7*t*(1-t),0) for t in(0,.2,.4,.6,.8,1)],.028,'velvet',5,False)
@piece('classeurs','Classeurs qui débordent','banque',True)
def cabinets(g,w,h,d):
    n=3; s=w/n
    for i in range(n):
        x=-w/2+i*s; bx(g,x+.01,x+s-.01,0,h,-d/2,d/2-.06,'tarp','B')
        for j in range(4):
            y=.05+j*(h-.08)/4; out=.0 if (i,j)!=(1,3) else -.0; bx(g,x+.04,x+s-.04,y,y+(h-.08)/4-.03,d/2-.06,d/2-.03,'zinc','N'); bx(g,x+s/2-.07,x+s/2+.07,y+.14,y+.17,d/2-.03,d/2,'gold')
        for k in range(4): 
            with g.move(x+s*(.2+.18*k),h,-.05,0,1,0,(k%3-1)*9): g.box((-.02,0,-.12),(.02,.2+.03*(k%2),.12),('paper','sack','cream','paper')[k])
@piece('bureau-employe','Bureau de l’employé du mois (le seul)','banque',True)
def clerk(g,w,h,d):
    bx(g,-w/2,w/2,h-.06,h,-d/2,d/2,'wood'); [bx(g,s*(w/2-.2)-.17,s*(w/2-.2)+.17,0,h-.06,-d/2+.06,d/2-.06,'dark','TB') for s in(-1,1)]; bx(g,-.2,.2,h,h+.13,-.2,.12,'black','B'); g.lathe((-.24,h+.17,-.12),[(.035,0),(.035,.48)],'rubber',7,'x'); g.quad((-.13,h+.17,-.14),(.13,h+.17,-.14),(.13,h+.42,-.2),(-.13,h+.42,-.2),'paper',4); [bx(g,-.17+i*.05,-.14+i*.05,h+.05,h+.08,.12,.2,'cream') for i in range(8)]
    for i in range(9): 
        with g.move(w/2-.24,h+i*.03,-.1,(i*23)%17-8): g.box((-.13,0,-.17),(.13,.028,.17),'paper' if i%3 else 'red','B')
    g.lathe((-w/2+.2,h,.2),[(.05,0),(.055,.1)],'white',7,cap='coffee')
@piece('casiers','Rayonnage d’archives','banque',True)
def archive(g,w,h,d):
    [bx(g,s*(w/2-.025)-.025,s*(w/2-.025)+.025,0,h,-d/2,d/2,'iron','B') for s in(-1,1)]; bx(g,-w/2,w/2,.0,h,-d/2,-d/2+.03,'dark','B')
    for j in range(4):
        y=.08+j*(h-.12)/3; bx(g,-w/2,w/2,y-.03,y,-d/2,d/2,'iron')
        if j<3: x=-w/2+.06
        while j<3 and x<w/2-.2: q=random.Random(int(x*50)+j*7); a,b=.12+.12*q.random(),.28+.18*q.random(); bx(g,x,x+a,y,y+b,-d/2+.05,d/2-.05,('sack','leather','red','green','paper')[q.randrange(5)],'B'); x+=a+.015
@piece('globe','Globe terrestre (il manque un continent)','banque',True)
def globe(g,w,h,d): g.lathe((0,0,0),[(.24,0),(.2,.05),(.05,.1),(.05,.42)],'dark',8); g.lathe((0,.42,0),[(.36,0),(.36,.05)],'wood',12); g.ball((0,.7,0),.3,'blue',10,7); [g.ball((.3*cos(a)*.42*cos(t),.7+.42*.3*sin(t)*1.2,.3*sin(a)*.42*cos(t)),.2,m,6,4) for a,t,m in((.6,.5,'leaf'),(2.6,-.3,'straw'),(4.4,.4,'leaf'))]; g.chain([(.34*sin(t),.7+.34*cos(t),0) for t in(0,.6,1.2,1.57,2.1,2.7,3.14)],.016,'gold',4)
@piece('bibliotheque','Bibliothèque','mobilier',True)
def shelves(g,w,h,d):
    bx(g,-w/2,w/2,0,h,-d/2,-d/2+.04,'dark','B'); [bx(g,s*(w/2-.03)-.03,s*(w/2-.03)+.03,0,h,-d/2+.04,d/2,'wood','B') for s in(-1,1)]; bx(g,-w/2-.03,w/2+.03,h-.05,h,-d/2,d/2+.02,'wood'); q=random.Random(int(w*100))
    for j in range(5):
        y=.1+j*(h-.2)/5; bx(g,-w/2+.06,w/2-.06,y-.04,y,-d/2+.04,d/2-.02,'wood'); x=-w/2+.08
        while x<w/2-.16:
            a,b=.035+.035*q.random(),.2+.1*q.random()
            if q.random()<.12: x+=.1; continue
            bx(g,x,x+a,y,y+b,-d/2+.05,d/2-.08-.05*q.random(),('red','blue','green','leather','purple','brown')[q.randrange(6)],'B'); x+=a+.004
@piece('lustre','Grand lustre','banque')
def chandelier(g,l=1.6,r=1.0,n=10):
    """pend de (0, 0, 0)"""
    g.bar((0,0,0),(0,-l,0),.02,'gold'); g.lathe((0,-l-.5,0),[(.03,0),(.13,.1),(.07,.3),(.1,.4),(.03,.55)],'gold',8)
    for q,y in((r,-l-.25),(r*.55,-l+.05)):
        g.lathe((0,y,0),[(q-.03,0),(q+.03,0),(q+.03,.05),(q-.03,.05),(q-.03,0)],'gold',14,caps=(0,0)); [g.bar((q*cos(a),y+.03,q*sin(a)),(.05*cos(a),-l+.2,.05*sin(a)),.01,'gold',3) for a in(0,pi/2,pi,3*pi/2)]; k=n if q==r else n//2
        for i in range(k):
            a=2*pi*i/k; g.lathe((q*cos(a),y+.05,q*sin(a)),[(.03,0),(.03,.12)],'white',5)
            with g.on(glow=(1.9,1.5,.9)): g.lathe((q*cos(a),y+.17,q*sin(a)),[(.02,0),(.035,.04),(0,.12)],'bulb',5,caps=(0,0))
            g.lathe((q*cos(a),y-.12,q*sin(a)),[(0,0),(.022,.05),(0,.11)],'glass',4,caps=(0,0))
@piece('plan-casse','Plan du casse, avec tasse de café','banque')
def plot(g): 
    from atlas import SIGNS
    g.sign((-.5,.012,.35),(.5,.012,.35),(.5,.012,-.35),(-.5,.012,-.35),'plan'); g.lathe((.4,.01,.2),[(.05,0),(.055,.1)],'white',7,cap='coffee'); g.bar((-.3,.02,.1),(-.1,.02,.18),.008,'red',3)
@piece('dynamite','Caisse de dynamite (à garder au frais)','banque')
def dynamite(g):
    bx(g,-.28,.28,0,.3,-.18,.18,'crate','B'); [g.lathe((-.2+.1*i,.3,-.08+.14*j),[(.035,-.05),(.035,.14)],'red',6) for i in range(5) for j in range(2)]; g.chain([(-.2,.44,-.08),(-.1,.55,0),(.2,.42,.1),(.36,.05,.24),(.7,.015,.3),(1.0,.015,.05)],.01,'rope',3)
@piece('billets-perdus','Billets d’un demi-cent, envolés','banque')
def notes(g,n=7,r=1.2,seed=1):
    q=random.Random(seed)
    for i in range(n):
        a,b=q.random()*6.3,r*q.random()**.5
        with g.move(b*cos(a),.012+.002*i,b*sin(a),q.random()*360): g.sign((-.15,0,.067),(.15,0,.067),(.15,0,-.067),(-.15,0,-.067),'coupure')
# ---- l'hotel
@piece('horloge-parquet','Horloge de parquet (balancier mobile)','hotel',True)
def tallclock(g,w,h,d):
    bx(g,-w/2,w/2,0,.4,-d/2,d/2,'dark','B'); [bx(g,s*(w/2-.09)-.05,s*(w/2-.09)+.05,.4,1.5,-d/2,d/2-.06,'dark','TB') for s in(-1,1)]; bx(g,-w/2+.1,w/2-.1,.4,1.5,-d/2,-d/2+.05,'black','TB'); bx(g,-w/2,w/2,1.5,h-.12,-d/2,d/2-.02,'dark','B'); g.slab([(-w/2,h-.12,d/2-.02),(w/2,h-.12,d/2-.02),(0,h,d/2-.02)],d-.06,'wood'); g.sign((-.22,1.55,d/2-.012),(.22,1.55,d/2-.012),(.22,1.99,d/2-.012),(-.22,1.99,d/2-.012),'clock')
@piece('balancier','Balancier (mobile)','hotel')
def pendulum(g): g.bar((0,0,0),(0,-.75,0),.012,'gold'); g.lathe((0,-.82,-.015),[(.11,0),(.11,.03)],'gold',12,'z')
@piece('bagages','Bagages d’un client parti par la fenêtre','hotel',True)
def bags(g,w,h,d):
    y=0
    for a,b,c,t,m in((w,.32,d*.8,0,'leather'),(w*.8,.26,d*.66,8,'green'),(w*.62,.18,d*.5,-10,'red')):
        with g.move(0,y,0,t): g.box((-a/2,0,-c/2),(a/2,b,c/2),m,'B'); [g.box((x-.025,0,-c/2-.01),(x+.025,b+.01,c/2+.01),'dark','B') for x in(-a*.3,a*.3)]; g.box((-.07,b*.5,c/2),(.07,b*.65,c/2+.03),'gold'); g.box((a*.05,b*.2,c/2),(a*.05+.14,b*.45,c/2+.006),'cream','B')
        y+=b
    g.lathe((.05,y,0),[(.22,0),(.22,.015),(.13,.03),(.12,.12),(.05,.13)],'black',9)
@piece('fauteuil','Fauteuil crevé','hotel',True)
def armchair(g,w,h,d,mat='velvet'):
    bx(g,-w/2+.02,w/2-.02,.08,.42,-d/2+.04,d/2,mat,'B'); bx(g,-w/2+.02,w/2-.02,.42,h,-d/2,-d/2+.2,mat); [bx(g,s*(w/2-.09)-.09,s*(w/2-.09)+.09,.42,.64,-d/2+.2,d/2,mat,'B') for s in(-1,1)]; legs(g,w/2-.1,d/2-.1,.08); g.chain([(0,.42,.1),(.05,.55,.1),(-.04,.62,.12),(.04,.7,.1)],.01,'iron',3); g.ball((.02,.42,.1),.1,'cream',6,3,.5)
@piece('garde-manger','Glacière et garde-manger','hotel',True)
def larder(g,w,h,d): bx(g,-w/2,w/2,.06,h,-d/2,d/2-.03,'cream','B'); [bx(g,-w/2+.04,w/2-.04,a,b,d/2-.03,d/2,'white','N') for a,b in((.12,.95),(1.0,h-.05))]; [bx(g,w/2-.16,w/2-.1,y,y+.16,d/2,d/2+.04,'chrome') for y in(.7,1.2)]; [g.lathe((x,h,-.05),[(.09,0),(.1,.14),(.08,.2)],m,7,cap='cream') for x,m in((-.2,'copper'),(.1,'tin'))]
@piece('batterie-cuisine','Casseroles pendues et saucisses','hotel')
def pans(g,w=1.7):
    """au mur, le rail en y = 0"""
    g.bar((-w/2,0,.08),(w/2,0,.08),.018,'iron'); n=5
    for i in range(n):
        x=-w/2+.16+i*(w-.5)/n; r=.09+.02*(i%3); g.bar((x,0,.08),(x,-.22,.07),.012,'iron'); g.lathe((x,-.22-r,.03),[(r,0),(r*.9,.07)],('copper','tin','copper','iron','copper')[i],9,'z')
    P=[(w/2-.16+.05*sin(i*1.3),-.05-.09*i,.09) for i in range(9)]; g.chain(P,[.02,.045]*4+[.02],'coral',5)
@piece('table-toilette','Table de toilette, miroir et broc','hotel',True)
def washstand(g,w,h,d):
    bx(g,-w/2,w/2,h-.05,h,-d/2,d/2,'marble'); legs(g,w/2-.05,d/2-.05,h-.05,.03,'wood'); bx(g,-w/2+.04,w/2-.04,.2,.24,-d/2+.04,d/2-.04,'wood'); g.lathe((-.1,h,0),[(.1,0),(.19,.09),(.2,.1)],'white',9,cap='water'); g.lathe((.24,h,-.05),[(.06,0),(.09,.1),(.05,.2),(.07,.26)],'white',7); [bx(g,s*.24-.02,s*.24+.02,h,h+.75,-d/2,-d/2+.03,'wood') for s in(-1,1)]; bx(g,-.22,.22,h+.2,h+.72,-d/2+.0,-d/2+.02,'glass')
@piece('coin-trompette','Chaise, trompette et pupitre','hotel',True)
def horn(g,w,h,d):
    bx(g,-w/2+.04,w/2-.04,.44,.49,-d/2+.04,d/2-.02,'wood'); legs(g,w/2-.08,d/2-.08,.44,.025); bx(g,-w/2+.06,w/2-.06,.6,h,-d/2,-d/2+.04,'wood')
    with g.move(.02,.56,.02,35): g.chain([(-.24,0,0),(.12,0,0),(.22,0,0),(.32,0,0)],[.015,.018,.04,.11],'gold',8); g.chain([(-.1,0,0),(-.14,-.05,0),(.08,-.05,0),(.1,0,0)],.013,'gold',4); [g.bar((x,-.02,0),(x,.07,0),.011,'chrome') for x in(-.05,-.01,.03)]
@piece('etal-brosses','Étal du voyageur en brosses','hotel',True)
def brushes(g,w,h,d):
    bx(g,-w/2,w/2,h-.05,h,-d/2,d/2,'wood'); legs(g,w/2-.06,d/2-.06,h-.05); bx(g,-w/2+.02,w/2-.02,h-.22,h-.05,d/2-.02,d/2,'cloth')
    for i in range(7):
        x=-w/2+.14+i*(w-.28)/6; k=i%3; m=('red','green','blue','orange','cream')[i%5]
        with g.move(x,h,-.08+.16*(i%2),i*31%50-25): g.box((-.04,0,-.12),(.04,.03,.12),m,'B'); g.box((-.035,.03,-.11),(.035,.08+.02*k,.02 if k else .11),'straw','B')
    with g.move(0,.0,.0): g.lathe((-w/2+.2,0,0),[(.13,0),(.15,.4)],'tin',8,cap='black'); [g.bar((-w/2+.2+.05*cos(a),.3,.05*sin(a)),(-w/2+.2+.1*cos(a),.68,.1*sin(a)),.01,'wood',3) for a in(0,1.6,3.1,4.7)]
@piece('bureau-enquete','Bureau du client qui a tout compris','hotel',True)
def sleuth(g,w,h,d):
    bx(g,-w/2,w/2,h-.05,h,-d/2,d/2,'wood'); bx(g,-w/2+.04,-w/2+.4,.05,h-.05,-d/2+.04,d/2-.04,'dark','TB'); [bx(g,w/2-.1,w/2-.04,0,h-.05,z,z+.06,'dark','TB') for z in(-d/2+.05,d/2-.11)]; put(g,'livres',-w/2+.2,h,-.08,10,.9,n=6,seed=3); g.lathe((.1,h,.1),[(.09,0),(.09,.015),(.07,.02)],'chrome',9,cap='glass'); g.bar((.19,h+.01,.1),(.32,h+.01,.16),.012,'dark'); bx(g,-.12,.14,h,h+.012,-.25,-.02,'paper','B'); g.lathe((.38,h,-.15),[(.045,0),(.05,.09)],'white',7,cap='coffee')
@piece('baignoire','Baignoire, mousse et canard','hotel',True)
def bath(g,w,h,d):
    [g.ball((sx*(w/2-.22),.06,sz*(d/2-.14)),.06,'gold',5,3) for sx in(-1,1) for sz in(-1,1)]; P=lambda k,y:[((w/2*k-.18*k)*(1 if cos(a)>0 else -1)*abs(cos(a))**.5+.18*k*cos(a),y,d/2*k*(1 if sin(a)>0 else -1)*abs(sin(a))**.7) for a in[2*pi*i/14 for i in range(14)]]
    A,B,C=P(.8,.1),P(1,h),P(.9,h)
    for i in range(14): j=(i+1)%14; g.quad(A[j],A[i],B[i],B[j],'white',4); g.quad(B[j],B[i],C[i],C[j],'white',4)
    g.fan(P(.9,h-.08)[::-1],'foam'); g.fan(A,'white'); [g.ball((x,h-.06,z),r,'foam',7,4,.6) for x,z,r in((-.4,.05,.18),(-.15,-.1,.22),(.15,.08,.2),(.4,-.05,.16),(-.6,-.03,.12))]; put(g,'canard-bain',.42,h+.02,.1,-60)
    g.chain([(-w/2+.02,h,0),(-w/2+.02,h+.24,0),(-w/2+.12,h+.28,0),(-w/2+.17,h+.2,0)],.022,'gold',5)
@piece('canard-bain','Canard de bain','hotel')
def duck(g): g.ball((0,.05,0),.075,'yellow',7,4,.75); g.ball((0,.13,.05),.045,'yellow',6,4); g.spike((0,.125,.09),(0,.12,.14),.02,'orange'); g.spike((0,.07,-.05),(0,.12,-.11),.03,'yellow'); [g.box((s*.035-.006,.14,.07),(s*.035+.006,.152,.082),'black') for s in(-1,1)]
@piece('gramophone','Gramophone','mobilier')
def gramophone(g): bx(g,-.19,.19,0,.17,-.19,.19,'wood','B'); g.lathe((0,.17,.02),[(.16,0),(.16,.015)],'black',12); g.lathe((0,.186,.02),[(.05,0),(.05,.003)],'red',8); g.chain([(.13,.2,.08),(.14,.24,-.05),(.0,.3,-.18),(0,.46,-.2),(0,.6,-.08),(0,.68,.1),(0,.72,.24)],[.012,.015,.02,.03,.06,.13,.24],'gold',9,False); g.chain([(0,.72,.24),(0,.68,.1),(0,.6,-.05)],[.225,.12,.03],'dark',9,False); g.bar((.19,.1,0),(.28,.1,0),.01,'chrome')
# ---- la blanchisserie
@piece('cuve-lessive','Cuve à lessive qui mousse trop','blanchisserie',True)
def washtub(g,w,h,d):
    r=min(w,d)/2; g.lathe((0,0,0),[(r*.86,0),(r,h)],'barrel',12,cap='foam'); commun.hoops(g,(0,0,0),((h*.2,r*.9),(h*.75,r*.985)),12); [g.ball((r*.6*cos(a)*k,h,r*.6*sin(a)*k),q,'foam',7,4,.75) for a,k,q in((0,1,.2),(1.3,1,.17),(2.5,.9,.22),(3.9,1,.18),(5.2,1,.2),(0,0,.25))]; [g.ball((x,.0,z),q,'foam',7,4,.45) for x,z,q in((-r-.1,.2,.2),(-r-.35,-.1,.14),(-r-.1,-.3,.16))]; g.bar((.1,h-.1,0),(-.15,h+.45,.05),.025,'wood')
@piece('lessive','Réserve de savon Blanchot','blanchisserie',True)
def soap(g,w,h,d):
    n=0
    for j in range(4):
        for i in range(2):
            for k in range(2): a,b=-w/2+i*w/2,-d/2+k*d/2; e=.015; m=('blue','cream','mint','blue','coral')[n*7%5]; n+=1; (j<3 or (i+k)%2) and (bx(g,a+e,a+w/2-e,j*h/4,(j+1)*h/4-.01,b+e,b+d/2-e,m,'B'),bx(g,a+e+.05,a+w/2-e-.05,j*h/4+.1,j*h/4+.2,b+e-.004,b+d/2-e+.004,'white','TB'))
@piece('tringle-chemises','Tringle de chemises repassées','blanchisserie')
def rail(g,w=2.8,n=9):
    """la tringle en y = 0 ; les chemises pendent"""
    g.bar((-w/2,0,0),(w/2,0,0),.02,'chrome'); [g.bar((s*w/2,0,0),(s*w/2,.62,0),.012,'iron') for s in(-1,1)]
    for i in range(n):
        x=-w/2+.2+i*(w-.4)/(n-1); m=('white','cream','pink','white','blue','lace')[i*5%6]
        with g.move(x,-.06,0,90+((i*37)%30-15)):
            P=[(-.22,-.75,.02),(.22,-.75,.02),(.24,-.08,.02),(.08,0,.02),(-.08,0,.02),(-.24,-.08,.02)]; g.fan(P,m); g.fan([(a,b,-.02) for a,b,_ in P][::-1],m); g.chain([(0,0,0),(0,.05,0),(.02,.07,0)],.007,'iron',3)
            for s in(-1,1): q=[(s*.24,-.08,.0),(s*.34,-.5,.0),(s*.25,-.52,.0),(s*.2,-.2,.0)]; g.fan(q,m); g.fan(q[::-1],m)
@piece('fil-chaussettes','Fil de chaussettes célibataires','blanchisserie')
def socks(g,w=2.4):
    g.chain([(-w/2+w*t,-.3*t*(1-t),.05) for t in(0,.25,.5,.75,1)],.008,'rope',3)
    for i in range(9):
        t=(i+.5)/9; x,y=-w/2+w*t,-.3*t*(1-t); m=('red','green','blue','mint','coral','purple','yellow','cream','orange')[i]; [(g.fan(q,m),g.fan([(a,b,.045) for a,b,_ in q][::-1],m)) for q in([(x-.05,y-.3,.05),(x+.05,y-.3,.05),(x+.05,y,.05),(x-.05,y,.05)],[(x-.05,y-.38,.05),(x+.13,y-.38,.05),(x+.13,y-.3,.05),(x-.05,y-.3,.05)])]
@piece('hublot','Tambour de lessiveuse (mobile)','blanchisserie')
def drum(g):
    """tourne autour de z"""
    g.lathe((0,0,-.01),[(.26,0),(.26,.02)],'zinc',14,'z',cap='water'); [g.fan([(q*cos(a+t),q*sin(a+t),.016) for q,t in((.05,0),(.22,-.45),(.25,0),(.2,.4))],m) for a,m in((0,'red'),(1.5,'white'),(2.9,'yellow'),(4.5,'pink'))]
# ---- le garage
@piece('fut-petrole','Trois fûts','garage',True)
def drums(g,w,h,d):
    for x,z,m in((-w/4,-d/4+.02,'red'),(w/4,-d/4+.02,'blue'),(0,d/4-.04,'tarp')): r=min(w/4,d/4)+.02; g.lathe((x,0,z),[(r,0),(r,h*.32),(r+.015,h*.34),(r,h*.36),(r,h*.64),(r+.015,h*.66),(r,h*.68),(r,h*.86)],m,10,cap='zinc'); g.lathe((x+.1,h*.86,z),[(.03,0),(.03,.03)],'gold',6)
    g.lathe((-.05,h*.86,d/4-.04),[(.09,0),(.1,.12)],'tin',7,cap='black')
@piece('banquette-auto','Banquette de voiture (le salon du patron)','garage',True)
def backseat(g,w,h,d):
    bx(g,-w/2,w/2,.1,.42,-d/2+.1,d/2,'leather','B'); [bx(g,x,x+.06,.0,.1,-d/2+.1,d/2-.1,'dark','T') for x in(-w/2+.1,w/2-.16)]
    with g.move(0,.38,-d/2+.12,0,1,-8): g.box((-w/2,0,-.1),(w/2,h-.4,.1),'leather','B')
    [bx(g,-w/2+(i+.5)*w/6-.008,-w/2+(i+.5)*w/6+.008,.42,.425,-d/2+.24,d/2,'dark','B') for i in range(6)]
    with g.move(.4,.43,.08,20): g.box((-.2,0,-.14),(.2,.1,.14),'tweed')
@piece('barque','Barque suspendue (en attente de pièces)','garage',True)
def boat(g,w,h,d):
    """le long de z ; ses chaines montent au plafond"""
    S=[(-1,.05,.5),(-.75,.7,.12),(-.3,1,0),(.3,1,0),(.7,.75,.1),(1,.04,.5)]; R_=[]
    for t,a,l in S: R_.append([(-w/2*a,h-.05+l*.3,d/2*t),(-w/2*a*.62,h*l+.02,d/2*t),(w/2*a*.62,h*l+.02,d/2*t),(w/2*a,h-.05+l*.3,d/2*t)])
    for A,B in zip(R_,R_[1:]):
        for i in range(3): g.quad(B[i],A[i],A[i+1],B[i+1],'white' if i!=1 else 'red',3); g.quad(A[i],B[i],B[i+1],A[i+1],'wood',3)
        for i in(0,3): g.bar(A[i],B[i],.03,'wood')
    [bx(g,-w/2+.1,w/2-.1,h-.18,h-.13,z,z+.24,'wood') for z in(-.7,.5)]; g.bar((-.3,h,-1.3),(-.45,h+.1,1.2),.025,'wood')
    for z,up in((-d/2+.5,.62),(d/2-.35,.45)): [g.bar((s*w*.33,h-.05,z),(0,h+up,z),.012,'iron') for s in(-1,1)]
@piece('moteur','Moteur au bout du palan (mobile)','garage')
def engine(g):
    """pend de (0, 0, 0)"""
    commun.links(g,.3,False); g.bar((-.3,-.42,0),(.3,-.42,0),.03,'iron'); [g.bar((s*.28,-.42,0),(s*.2,-.62,0),.012,'iron') for s in(-1,1)]; bx(g,-.4,.4,-1.02,-.68,-.2,.2,'iron'); bx(g,-.36,.36,-.68,-.6,-.15,.15,'zinc'); [g.lathe((-.27+i*.18,-.6,0),[(.035,0),(.02,.09)],'cream',5) for i in range(4)]; [g.chain([(-.27+i*.18,-.78,.2),(-.27+i*.18,-.82,.3),(-.27+i*.18,-.95,.32)],.03,'rust',5) for i in range(4)]; g.lathe((.4,-.86,0),[(.17,0),(.17,.05)],'chrome',10,'x'); g.lathe((-.46,-.86,0),[(.12,0),(.12,.06)],'steel',9,'x'); bx(g,-.3,.3,-1.12,-1.02,-.14,.14,'black','T')
@piece('enseigne-pneu','Bouée de sauvetage','garage')
def buoy(g): g.lathe((0,0,0),[(.24,0),(.38,0),(.4,.05),(.38,.1),(.24,.1),(.22,.05),(.24,0)],'white',12,'z',caps=(0,0)); [g.chain([(.4*cos(a+t),.4*sin(a+t),.05) for t in(-.25,0,.25)],.045,'red',5) for a in(.8,2.37,3.94,5.5)]
# ---- le bar et la reserve
@piece('alambic','Alambic (pour le vinaigre, voyons)','reserve',True)
def still(g,w,h,d):
    bx(g,-w/2,w/2,0,.35,-d/2,d/2,'brick','B')
    with g.on(glow=(1.0,.42,.1)): bx(g,-.16,.16,.06,.24,d/2,d/2+.01,'ember','N')
    g.lathe((-.12,.35,0),[(.34,0),(.36,.3),(.3,.5),(.12,.62),(.1,.8),(.16,.9),(.05,1.02)],'copper',12); g.chain([(-.12,1.33,0),(.0,1.52,0),(.16,1.48,0),(.3,1.1,0),(.36,.95,0)],[.05,.05,.04,.03,.025],'copper',6,False)
    g.lathe((.36,.35,0),[(.17,0),(.19,.5)],'barrel',9,cap='water'); [g.lathe((.36,.55+i*.07,0),[(.2,0),(.2,.025)],'copper',9,caps=(0,0)) for i in range(3)]; g.chain([(.36,.42,.18),(.36,.38,.3),(.36,.25,.32)],.018,'copper',5); g.lathe((.36,0,.42),[(.08,0),(.09,.14),(.03,.2),(.03,.25)],'glass',7)
@piece('machine-sous','Machine à sous','bar',True)
def slot(g,w,h,d):
    n=2; s=w/n
    for i in range(n):
        x=-w/2+(i+.5)*s; bx(g,x-s/2+.04,x+s/2-.04,0,.72,-d/2+.04,d/2-.04,'dark','B'); bx(g,x-s/2+.06,x+s/2-.06,.72,h-.1,-d/2+.06,d/2-.1,'red' if i else 'gold'); g.lathe((x,h-.1,-d/2+.08),[(s/2-.06,0),(s/2-.06,d-.2)],'gold' if i else 'red',10,'z'); H=.5*56/40
        with g.on(glow=(.8,.6,.4)): g.sign((x-.2,.8,d/2-.09),(x+.2,.8,d/2-.09),(x+.2,.8+.56,d/2-.09),(x-.2,.8+.56,d/2-.09),'sous')
        g.bar((x+s/2-.05,.95,0),(x+s/2-.01,1.3,.04),.015,'chrome'); g.ball((x+s/2-.02,1.33,.04),.04,'red' if i==0 else 'black',6,4); bx(g,x-.15,x+.15,.72,.78,d/2-.1,d/2+.0,'chrome')
@piece('futs-couches','Fûts couchés en perce','bar',True)
def kegs(g,w,h,d):
    n=2; r=w/n/2-.02; bx(g,-w/2,w/2,0,.14,-d/2+.1,-d/2+.22,'dark','B'); bx(g,-w/2,w/2,0,.14,d/2-.22,d/2-.1,'dark','B')
    for i,(x,y) in enumerate(((-w/2+r+.02,.1+r),(w/2-r-.02,.1+r))): g.lathe((x,y,-d/2+.02),[(r*.82,0),(r*.97,d*.25),(r,d*.45),(r*.97,d*.7),(r*.82,d-.06)],'barrel',12,'z',cap='wood'); [g.lathe((x,y,-d/2+d*q),[(r*.985,0),(r*.985,.05)],'iron',12,'z',caps=(0,0)) for q in(.2,.72)]; g.bar((x,y-r*.5,d/2-.06),(x,y-r*.5,d/2+.08),.02,'gold'); g.bar((x,y-r*.5,d/2+.05),(x,y-r*.5+.08,d/2+.05),.014,'gold')
@piece('tabouret-bar','Tabouret de bar','bar',True)
def stool(g,w,h,d): g.lathe((0,0,0),[(.16,0),(.14,.03),(.03,.06),(.03,h-.1),(.1,h-.08)],'chrome',8); g.lathe((0,h-.08,0),[(.16,0),(.17,.03),(.16,.08)],'velvet',10); g.lathe((0,.24,0),[(.13,0),(.13,.02)],'chrome',8,caps=(0,0))
@piece('ventilateur','Ventilateur de plafond (mobile)','mobilier')
def fan(g):
    """tourne autour de y, le moyeu en (0, 0, 0)"""
    g.lathe((0,-.08,0),[(.05,0),(.12,.04),(.12,.14),(.03,.2)],'gold',9)
    for i in range(4):
        with g.move(turn=i*90): g.bar((0,.02,.08),(0,.02,.26),.015,'gold'); g.slab([(-.07,.035,.24),(.07,.005,.24),(.09,0,.95),(-.09,.04,.95)],.015,'wood')
@piece('porte-manteau','Patères et chapeaux mous','mobilier')
def hats(g,w=1.4,n=4):
    g.box((-w/2,-.06,0),(w/2,.06,.03),'dark')
    for i in range(n):
        x=-w/2+w*(i+.5)/n; g.bar((x,0,.03),(x,.03,.14),.012,'gold'); m=('black','brown','tweed','cream')[i%4]
        if i%3!=1:
            with g.move(x,.02,.16,0,1,68): g.lathe((0,0,0),[(.17,0),(.17,.015),(.1,.03),(.09,.12),(.05,.13)],m,9); g.lathe((0,.035,0),[(.103,0),(.1,.03)],'red',9,caps=(0,0))
        else: P=[(x-.2,-1.05,.1),(x+.2,-1.05,.1),(x+.13,-.12,.09),(x+.03,.01,.12),(x-.03,.01,.12),(x-.13,-.12,.09)]; g.slab(P,.08,'tweed')
@piece('flechettes','Fléchettes (au mur, pour la plupart)','bar')
def darts(g): 
    for x,y in((.1,.05),(-.18,.2),(.5,.1),(.62,-.3),(-.55,.35)): g.bar((x,y,0),(x+.01,y+.03,.12),.007,'gold',3); g.box((x-.02,y+.02,.11),(x+.04,y+.05,.17),'red')
# ---- les ruelles
@piece('tuyaux','Tuyaux, vanne et fuite','ruelles')
def pipes(g,w=3.4,h=2.7):
    for y,r,m in((h,.06,'rust'),(h-.2,.04,'copper')): g.chain([(-w/2,y,.1),(w/2-.3,y,.1),(w/2-.3+(h-y),y-.12,.1),(w/2-.3+(h-y),.0,.1)],r,m,6,False); [g.box((x-.03,y-r-.03,0),(x+.03,y+r+.03,.1+r+.02),'iron','N') for x in(-w/2+.3,0,w/2-.7)]
    g.lathe((-.6,h,.16),[(.03,0),(.03,.1)],'iron',5,'z'); g.lathe((-.6,h,.26),[(.14,0),(.14,.03)],'red',9,'z'); g.lathe((w/2-.3,1.1,.1),[(.085,0),(.085,.12)],'cloth',7)
@piece('compteurs','Compteurs électriques','ruelles')
def meters(g):
    for x,y in((-.32,1.35),(.1,1.35),(-.32,1.85)): g.box((x-.16,y,0),(x+.16,y+.4,.12),'zinc','N'); g.lathe((x,y+.25,.12),[(.1,0),(.1,.04)],'glass',9,'z',cap='white'); g.bar((x,y+.25,.165),(x+.05,y+.31,.165),.007,'red',3)
    g.chain([(-.32,2.25,.05),(-.32,2.8,.05)],.025,'iron',5); g.chain([(.1,1.75,.05),(.1,2.1,.05),(-.16,2.1,.05)],.02,'iron',5)
@piece('boites-lettres','Boîtes aux lettres','ruelles')
def boxes(g,n=4):
    for i in range(n):
        x=(i-(n-1)/2)*.36; m=('green','red','blue','green')[i%4]; g.box((x-.16,1.1,0),(x+.16,1.5,.16),m,'N'); g.box((x-.1,1.4,.16),(x+.1,1.425,.165),'black','N'); g.box((x-.08,1.2,.16),(x+.08,1.27,.166),'cream','N')
    [g.box((-.18-.12+i*.03,1.38+i*.03,.16),(-.18+.1+i*.03,1.44+i*.03,.3),'paper') for i in range(3)]
@piece('velo','Vélo accroché hors de portée','ruelles')
def bike(g,mat='red'):
    """a plat contre le mur, les roues en bas"""
    for x in(-.5,.5): g.chain([(x+.32*cos(a),.34+.32*sin(a),.12) for a in[2*pi*i/12 for i in range(13)]],.018,'rubber',4,False); [g.bar((x-.31*cos(a),.34-.31*sin(a),.12),(x+.31*cos(a),.34+.31*sin(a),.12),.004,'chrome',3) for a in(0,.8,1.6,2.4)]
    P=dict(a=(-.5,.34),b=(-.2,.78),c=(.32,.8),d=(-.08,.32),e=(.5,.34)); [g.bar((*P[u],.12),(*P[v],.12),.018,mat) for u,v in('ab','bc','cd','db','ad','ce')]; g.bar((-.2,.78,.12),(-.22,.9,.12),.014,'chrome'); g.box((-.33,.9,.06),(-.1,.95,.18),'leather'); g.bar((.32,.8,.12),(.3,.95,.12),.014,'chrome'); g.bar((.3,.95,0),(.3,.95,.32),.015,'chrome'); g.bar((.0,.8,.0),(.0,.8,.12),.02,'iron')
@piece('soupirail','Soupirail éclairé','ruelles')
def vent(g):
    with g.on(glow=(1.1,.75,.35)): g.box((-.4,.12,0),(.4,.42,.02),'lit','N')
    g.box((-.46,.06,0),(.46,.12,.08),'stone','N'); g.box((-.46,.42,0),(.46,.5,.08),'stone','N'); [g.bar((x,.12,.05),(x,.42,.05),.012,'iron') for x in(-.27,-.09,.09,.27)]
@piece('gamelles','Gamelles du chat, au nom de tout le quartier','ruelles')
def bowls(g): [g.lathe((x,0,z),[(.12,0),(.09,.06),(.1,.06)],m,8,cap=c) for x,z,m,c in((-.16,0,'red','coffee'),(.15,.05,'blue','white'))]; g.bar((.3,.015,.2),(.52,.015,.28),.012,'bone'); [g.bar((.34+i*.05,.016,.13+.02*i),(.33+i*.05,.016,.3+.01*i),.006,'bone',3) for i in range(4)]; g.lathe((.56,.0,.3),[(.05,0),(.03,.03)],'bone',5)
@piece('jardiniere','Jardinière de fenêtre','facades')
def windowbox(g,w=1.0):
    g.box((-w/2,0,0),(w/2,.18,.2),'wood','N'); q=random.Random(int(w*99))
    [(g.ball((x,.18,.12),.05,'leaf',5,3,.6),g.chain([(x,.17,.16),(x+.03,.08,.23),(x-.02,-.05-.12*q.random(),.22)],[.03,.035,.01],'leaf',4),i%2==0 and g.ball((x+.02,.11,.235),.035,('red','pink','yellow')[i%3],5,3)) for i in range(9) for x in(-w/2+.08+i*(w-.16)/8,)]
@piece('caisse-poisson','Cageots de poisson','ruelles')
def fish(g):
    for j,t in((0,0),(1,7)):
        with g.move(0,j*.2,0,t): g.box((-.32,0,-.2),(.32,.18,.2),'crate','BT'); g.quad((-.31,.13,.19),(.31,.13,.19),(.31,.13,-.19),(-.31,.13,-.19),'white')
    for i in range(4): 
        with g.move(-.22+i*.14,.36,-.02,8*i-10): g.lathe((0,0,0),[(.01,-.17),(.045,-.06),(.04,.06),(.012,.13),(.05,.19)],'zinc',5,'z')
@piece('guirlande','Guirlande d’ampoules','rue')
def lights(g,l=8,drop=0,sag=.5):
    """de (0,0,0) a (l,drop,0)"""
    n=max(4,round(l/.75)); p=lambda t:(l*t,drop*t-sag*4*t*(1-t),0); g.chain([p(i/n) for i in range(n+1)],.012,'black',3)
    for i in range(n):
        x,y,z=p((i+.5)/n); c=(((1.7,1.2,.55),'bulb'),((1.7,.45,.35),'neonr'),((1.7,1.2,.55),'bulb'),((.4,.9,1.7),'neonb'),((1.7,1.2,.55),'bulb'),((.5,1.6,.8),'neong'))[i%6]
        g.lathe((x,y-.07,z),[(.025,0),(.025,.07)],'black',5)
        with g.on(glow=c[0]): g.ball((x,y-.12,z),.055,c[1],6,4)
# ---- les toits
@piece('pigeonnier','Pigeonnier du concierge','toits',True)
def loft(g,w,h,d):
    legs(g,w/2-.06,d/2-.06,.4,.05,'beam'); bx(g,-w/2,w/2,.4,h-.35,-d/2,d/2-.02,'mint'); g.slab([(-w/2-.08,h-.36,d/2+.06),(w/2+.08,h-.36,d/2+.06),(w/2+.08,h-.02,-d/2-.04),(-w/2-.08,h-.02,-d/2-.04)],.04,'zinc'); g.box((-w/2,h-.36,-d/2),(w/2,h-.08,-d/2+.06),'mint')
    for i in range(4):
        x=-w/2+w*(i+.5)/4; g.lathe((x,1.06,d/2-.02),[(.11,0),(.11,.006)],'black',9,'z'); g.box((x-.13,.88,d/2-.02),(x+.13,.91,d/2+.14),'wood')
    g.sign((-w*.36,.44,d/2-.012),(w*.36,.44,d/2-.012),(w*.36,.44+w*.72*28/96,d/2-.012),(-w*.36,.44+w*.72*28/96,d/2-.012),'colombier')
@piece('table-echecs','Partie d’échecs commencée en 1926','toits',True)
def chess(g,w,h,d):
    g.box((-w/2,h-.05,-d/2),(w/2,h,d/2),'wood'); legs(g,w/2-.06,d/2-.06,h-.05); s=w*.8/8
    g.quad((-w*.4,h+.004,w*.4),(w*.4,h+.004,w*.4),(w*.4,h+.004,-w*.4),(-w*.4,h+.004,-w*.4),'checker')
    for i,(a,b) in enumerate(((0,0),(2,0),(4,1),(7,0),(5,2),(3,3),(1,6),(4,6),(6,7),(2,7),(7,5))): x,z=-w*.4+(a+.5)*s,-w*.4+(b+.5)*s; q=.09+.05*(i%3==0); g.lathe((x,h,z),[(.028,0),(.012,.03),(.012,q-.03),(.024,q-.02),(.004,q+.01)],'cream' if b<4 else 'black',6)
@piece('caisse-assise','Caisse pour s’asseoir','toits',True)
def seat(g,w,h,d): bx(g,-w/2,w/2,0,h,-d/2,d/2,'crate','B'); bx(g,-w/2-.01,w/2+.01,h-.08,h-.03,-d/2-.01,d/2+.01,'wood','TB')
@piece('transat','Transat (vue sur les cheminées)','toits',True)
def deck(g,w,h,d,mat='canvas'):
    for s in(-1,1): x=s*(w/2-.03); g.bar((x,.03,d/2-.05),(x,h+.35,-d/2+.02),.022,'wood'); g.bar((x,.03,-d/2+.1),(x,h-.1,d/2-.35),.022,'wood')
    P=[(0,.3,d/2-.3),(0,.2,.1),(0,.28,-.2),(0,h+.3,-d/2+.06)]
    for a,b in zip(P,P[1:]): q=[(-w/2+.05,a[1],a[2]),(w/2-.05,a[1],a[2]),(w/2-.05,b[1],b[2]),(-w/2+.05,b[1],b[2])]; g.quad(*q,mat,3); g.quad(*q[::-1],mat,3)
@piece('parasol','Parasol (de nuit)','toits')
def shade(g,h=2.3,r=1.15): g.bar((0,0,0),(0,h,0),.025,'wood'); [g.fan(q[::s],m) for s in(1,-1) for i in range(8) for m in(('red','cream')[i%2],) for q in([(r*sin(i*pi/4),h-.35,r*cos(i*pi/4)),(r*sin((i+1)*pi/4),h-.35,r*cos((i+1)*pi/4)),(0,h+.02,0)],)]; g.lathe((0,0,0),[(.22,0),(.2,.1)],'stone',8)
@piece('potager','Potager de toit','toits',True)
def garden(g,w,h,d):
    n=3; s=w/n; q=random.Random(8)
    for i in range(n):
        a=-w/2+i*s+.04; b=a+s-.08; bx(g,a,b,0,h,-d/2,d/2,'wood','BT'); g.quad((a+.04,h-.05,d/2-.04),(b-.04,h-.05,d/2-.04),(b-.04,h-.05,-d/2+.04),(a+.04,h-.05,-d/2+.04),'coffee'); [bx(g,a-.01,b+.01,y,y+.04,-d/2-.01,d/2+.01,'dark','TB') for y in(h*.3,h*.8)]
        for k in range(5):
            x=a+.14+k*(b-a-.28)/4
            if i==0: g.bar((x,h-.05,0),(x,h+.85,0),.012,'wood',3); [g.spike((x,h+.1+j*.2,0),(x+.13*(-1)**j,h+.2+j*.2,.06*(-1)**(j//2)),.05,'leaf') for j in range(4)]; [g.ball((x+.06*(-1)**j,h+.12+j*.2,.09),.045,'red',5,3) for j in range(3)]
            elif i==1: g.ball((x,h+.02,.08*(-1)**k),.12,'leaf',7,4,.7); g.ball((x,h+.07,.08*(-1)**k),.07,'mint',6,3,.7)
            else: [g.spike((x+.03*c,h-.05,0),(x+.09*c,h+.22+.05*(k%2),.05*c),.025,'grass') for c in(-1,0,1)]; g.ball((x,h-.03,0),.04,'orange',5,3)
@piece('bal-chats','Caisse, gramophone et piste de bal','toits',True)
def ball_(g,w,h,d): bx(g,-w/2,w/2,0,h,-d/2,d/2,'crate','B'); [bx(g,-w/2-.01,w/2+.01,y,y+.07,-d/2-.01,d/2+.01,'wood','TB') for y in(.03,h-.1)]; put(g,'gramophone',0,h,0,20)
@piece('lit-camp','Lit de camp du guetteur (il dort)','toits',True)
def cot(g,w,h,d):
    [g.bar((x,0,z),(-x,h-.12,z),.022,'wood') for x in(-w/2+.05,w/2-.05) for z in(-d/2+.25,d/2-.25)]; g.quad((-w/2,h-.1,d/2),(w/2,h-.1,d/2),(w/2,h-.1,-d/2),(-w/2,h-.1,-d/2),'tarp'); g.quad((-w/2,h-.1,-d/2),(w/2,h-.1,-d/2),(w/2,h-.1,d/2),(-w/2,h-.1,d/2),'tarp'); [g.bar((s*w/2,h-.1,-d/2),(s*w/2,h-.1,d/2),.025,'wood') for s in(-1,1)]; bx(g,-w/2+.12,w/2-.12,h-.09,h+.03,-d/2+.05,-d/2+.4,'white','B'); g.box((-w/2-.02,h-.13,0),(w/2+.02,h-.05,d/2-.1),'tweed','B'); g.lathe((w/2+.2,0,-d/2+.2),[(.09,0),(.09,.16)],'red',9,cap='white'); [g.ball((w/2+.2+s*.06,.19,-d/2+.2),.035,'gold',5,3) for s in(-1,1)]
@piece('antenne','Antenne bricolée','toits')
def aerial(g,h=2.6): g.bar((0,0,0),(0,h,0),.02,'iron'); [g.bar((-a,h-y,0),(a,h-y,0),.01,'chrome',3) for a,y in((.55,.08),(.42,.32),(.3,.56))]; g.chain([(.3,h-.56,0),(.2,h-1.2,.1),(.03,h-1.5,0)],.008,'black',3); [g.bar((0,h*.55,0),(.6*cos(a),0,.6*sin(a)),.006,'iron',3) for a in(.5,2.6,4.7)]
@piece('girouette-chat','Girouette au chat','toits')
def vane(g,h=1.5): g.bar((0,0,0),(0,h,0),.02,'iron'); g.bar((-.45,h-.15,0),(.45,h-.15,0),.014,'iron'); g.spike((.4,h-.15,0),(.62,h-.15,0),.06,'gold'); g.slab([(-.28,h-.12,.012),(.12,h-.12,.012),(.16,h+.12,.012),(-.2,h+.1,.012)],.024,'black'); g.slab([(.1,h+.05,.012),(.27,h+.05,.012),(.29,h+.28,.012),(.19,h+.22,.012),(.1,h+.28,.012)],.024,'black'); g.chain([(-.24,h+.08,0),(-.36,h+.2,0),(-.3,h+.36,0)],.018,'black',4)
@piece('tourelle','Ventilateur de toit (mobile)','toits')
def whirl(g):
    """tourne autour de y"""
    for i in range(10):
        a,b=2*pi*i/10,2*pi*(i+.8)/10; P=lambda t,r,y:(r*cos(t),y,-r*sin(t)); q=[P(a,.12,0),P(b,.13,0),P(b+.25,.25,.16),P(a+.25,.23,.16)]; r=[P(a+.25,.23,.16),P(b+.25,.25,.16),P(b+.4,.1,.32),P(a+.4,.09,.32)]
        for t in(q,r): g.fan(t,'chrome'); g.fan(t[::-1],'zinc')
    g.lathe((0,.31,0),[(.12,0),(.02,.06)],'zinc',8)
# ---- les betes
@piece('chat-ruelle','Chat noir assis (tête et queue mobiles)','animaux')
def alleycat(g): 
    g.chain([(0,.07,-.12),(0,.14,-.07),(0,.26,.0),(0,.36,.05)],[.10,.125,.095,.06],'black',8); [g.chain([(s*.05,.24,.06),(s*.055,.1,.1),(s*.055,.02,.12)],[.04,.027,.03],'black',5) for s in(-1,1)]; [g.ball((s*.09,.07,-.03),.075,'black',6,4) for s in(-1,1)]; g.lathe((0,.34,.05),[(.066,0),(.066,.02)],'red',8,caps=(0,0))
@piece('tete-chat','Tête de chat (mobile)','animaux')
def cathead(g):
    g.ball((0,.06,.02),.085,'black',8,5,.9); [g.spike((s*.05,.1,.0),(s*.07,.2,-.01),.035,'black') for s in(-1,1)]; g.ball((0,.035,.09),.03,'rubber',5,3)
    with g.on(glow=(1.5,1.35,.3)): [g.box((s*.036-.014,.062,.09),(s*.036+.014,.086,.102),'yellow') for s in(-1,1)]
@piece('queue-chat','Queue de chat (mobile)','animaux')
def cattail(g): g.chain([(0,0,0),(.03,-.01,-.12),(.1,.03,-.2),(.14,.12,-.2),(.11,.2,-.17)],[.028,.027,.025,.022,.012],'black',5)
@piece('pigeon','Pigeon (tête mobile)','animaux')
def pigeon(g):
    g.chain([(0,.07,-.17),(0,.10,-.08),(0,.12,.02),(0,.15,.08)],[.02,.055,.07,.04],'feather',7); g.slab([(-.05,.09,-.2),(.05,.09,-.2),(.045,.1,-.1),(-.045,.1,-.1)][::-1],.012,'zinc'); [g.slab([(s*.072,.08,-.12),(s*.08,.1,.03),(s*.055,.17,.03),(s*.03,.14,-.14)][::s],.012,'feather') for s in(-1,1)]; [g.bar((s*.03,.06,0),(s*.03,0,.015),.007,'coral',3) for s in(-1,1)]
@piece('tete-pigeon','Tête de pigeon (mobile)','animaux')
def pigeonhead(g): g.chain([(0,-.04,-.02),(0,.02,0),(0,.05,.01)],[.042,.034,.03],'green',6,False); g.ball((0,.07,.015),.036,'feather',6,4); g.spike((0,.068,.045),(0,.055,.085),.012,'black'); [g.box((s*.03-.004,.072,.02),(s*.03+.004,.084,.032),'orange') for s in(-1,1)]
@piece('dirigeable','Dirigeable publicitaire (mobile)','lointain')
def zeppelin(g):
    """le nez vers +x ; 24 m de long"""
    with g.on(glow=(.5,.46,.42)):
        g.lathe((-12,0,0),[(.1,0),(1.6,2),(2.7,6),(3.0,11),(2.8,16),(1.9,21),(.9,23.2),(.1,24)],'cream',14,'x')
    for i in range(4):
        with g.move(roll=0,tip=i*90+45): g.slab([(-12.4,.5,.06),(-8.8,1.8,.06),(-9.4,3.6,.06),(-12.2,3.4,.06)][::-1],.12,'red')
    with g.on(glow=(1.5,1.35,1.1)): [g.sign(*[(s*(a),b,s*3.06) for a,b in((-6.5,-1.5),(6.5,-1.5),(6.5,1.5),(-6.5,1.5))],'zep') for s in(1,-1)]
    g.box((-2,-3.9,-.7),(2,-2.9,.7),'iron')
    with g.on(glow=(1.8,1.3,.7)): [g.box((-1.7+i*.75,-3.6,s*.71-.01),(-1.25+i*.75,-3.2,s*.71+.01),'bulb') for i in range(5) for s in(-1,1)]
    with g.on(glow=(2,.3,.2)): g.ball((-12.2,0,0),.25,'neonr',5,3); g.ball((0,-4.0,0),.2,'neonr',5,3)
@piece('journal-vole','Journal emporté par le vent (mobile)','rue')
def sheet(g):
    for s in(1,-1): [g.quad(*q[::s],'paper',4) for q in([(-.26,.03,.18),(0,0,.18),(0,0,-.18),(-.26,.03,-.18)],[(0,0,.18),(.26,.08,.18),(.26,.08,-.18),(0,0,-.18)])]
@piece('ampoule-chenille','Ampoule de façade (clignotante)','affiches et enseignes')
def bulb(g): g.ball((0,0,0),.07,'bulb',6,4)
# ---- ce que le jeu anime : nom du maillage, piece, une place, lumiere propre, ombre du sommet
def movers(Part):
    out=[]
    for n,i,at,k in(('cat','chat-ruelle',(-19.2,1.1,-8.9),.3),('head','tete-chat',(-19.2,1.45,-8.85),.3),('tail','queue-chat',(-19.2,1.15,-9.05),.3),('rat','rat',(-17,0,-14),.22),('pigeon','pigeon',(-30.5,U+1.6,-15.9),.3),('beak','tete-pigeon',(-30.5,U+1.72,-15.8),.3),('zep','dirigeable',(0,46,-70),.2),
        ('fan','ventilateur',(15.2,3.0,14.4),.5),('drum','hublot',(-30.45,.69,7.75),.75),('pendulum','balancier',(-7,1.42,11.87),.6),('engine','moteur',(17,4.05,-13.4),.5),('whirl','tourelle',(-12.4,T+.2,17.6),.35),('sheet','journal-vole',(-10,-.14,0),.3),('bulb','ampoule-chenille',(27.5,6.2,-4.8),1.8)):
        p=Part(); p.glow=(k,k*.86,k*.68); put(p,i,0,0,0); PLACED[i]['at']=[[*at,0,1]]; out.append((n,p))
    return out
# ---- les places : le coin bas du bloc, la piece, ou elle regarde
FITTED=[((-10.4,0,-7.95),'banc-marbre',180),((-5.7,0,-7.95),'buste-fondateur',180),((-12.5,0,-9.75),'file-attente',0),((-4,0,-9.75),'file-attente',0),((-6,0,-16.4),'classeurs',90),((-6,0,-19.6),'bureau-employe',0),((-1.5,0,-19.6),'casiers',0),((-1.4,U,-19.5),'globe',0),((-14.6,U,-18.9),'bibliotheque',90),
    ((-7.3,0,11.7),'horloge-parquet',180),((-13.6,0,5.4),'bagages',90),((-13.6,0,14.7),'bibliotheque',90),((-7.3,0,17.6),'fauteuil',200),((-1.3,0,12.5),'garde-manger',0),((-6.75,U,5.4),'table-toilette',0),((-11.6,U,8.6),'coin-trompette',90),((-5.8,U,5.4),'etal-brosses',90),((-13.6,U,14.3),'bureau-enquete',90),((-2.7,U,17.8),'baignoire',180),
    ((-19.3,0,9.5),'cuve-lessive',0),((-31.6,0,5.4),'lessive',0),((18.6,0,-8.4),'fut-petrole',0),((20.7,U,-19.6),'banquette-auto',0),((19.3,5.65,-13.8),'barque',0),((16.4,0,7),'alambic',90),((22.2,0,18),'machine-sous',180),((8.4,0,17.65),'futs-couches',180),*[((x,0,15.26),'tabouret-bar',0) for x in(17.1,18.4,19.7,21)],
    ((-31.4,U,-16.4),'pigeonnier',0),((-26.3,U,-6.9),'table-echecs',90),((-26.95,U,-6.7),'caisse-assise',0),((-25.3,U,-6.7),'caisse-assise',0),((-7.3,T,10.3),'transat',160),((-6.2,T,10.3),'transat',190),((-7.6,T,5.4),'potager',0),((-24.4,T,14.7),'bal-chats',180),((9.2,U,14),'lit-camp',0)]
def build(E):
    g,own,wall_sign=E['g'],E['own'],E['wall_sign']
    for at,n,t in FITTED:
        lo,hi=own(*at) if n!='file-attente' else next((b['min'],b['max']) for b in E['BLOCKS'] if tuple(b['min'])==at); w,d=hi[0]-lo[0],hi[2]-lo[2]; w,d=(d,w) if t in(90,-90,270) else (w,d); e=.004 if lo[0] in(-14.6,-13.6,-6,-31.6,8.4,16.4) else 0; put(g,n,(lo[0]+hi[0])/2+e,lo[1],(lo[2]+hi[2])/2,t,w=w,h=hi[1]-lo[1],d=d)
    dress(g,wall_sign,E['SIGNED'])
    if E['os'].environ.get('FREE'): free(E)
def dress(g,sign,signed):
    N=lambda c:('z',c,-1); S=lambda c:('z',c,1); E=lambda c:('x',c,1); W=lambda c:('x',c,-1)
    def paper(n,wall,a,y,w,out=.02,frame=None,glow=None): from_=SIGNS[n]; sign(n,wall,a,a+w,y,y+w*from_[3]/from_[2],out,frame,glow)
    def floor(n,x,y,z,w,turn=0):
        with g.move(x,y,z,turn): h=w*SIGNS[n][3]/SIGNS[n][2]; g.sign((-w/2,0,h/2),(w/2,0,h/2),(w/2,0,-h/2),(-w/2,0,-h/2),n)
    # -- la banque, l'hotel
    put(g,'lustre',-7.5,7.2,-10.7,l=1.3,r=1.1); paper('taux',S(-14),-7.3,1.15,1.45,.03,'gold'); paper('guichet',S(-11.21),-11.95,2.13,1.2); paper('guichet',S(-11.21),-5.1,2.13,1.2); paper('avis',N(-14.4),-2.45,1.2,.68); put(g,'dynamite',-14.1,0,-16.45,70); [put(g,'billets-perdus',x,0,z,n=n,r=r,seed=i) for i,(x,z,n,r) in enumerate(((-11.6,-15.6,7,1.1),(-16.2,-17.9,6,1.2),(-8.6,-13.2,5,.8),(-3.6,-17.4,6,1)))]
    paper('ascenseur',N(12.1),-5.15,.06,1.48,.05,'gold'); put(g,'porte-manteau',-6.7,U+1.7,13.89,180,w=1.2,n=3); paper('dejeuner',S(12.5),-11.5,1.3,1.3,.03); put(g,'batterie-cuisine',-5.79,1.95,13.9,90); paper('trompette',S(12.1),-6.6,U+1.15,1.1); paper('brosses',S(12.1),-3.65,U+1.15,1.35); paper('complot',S(14.3),-12.55,U+.95,1.95,.04,'wood')
    # -- la blanchisserie, le garage, la reserve, le bar
    put(g,'tringle-chemises',-21.3,2.78,11.2,w=3.2,n=11); paper('cycles',E(-31.6),11.95,1.05,1.1,.03,'cream'); paper('chaussettes',S(5.4),-23.6,1.15,1.4); put(g,'fil-chaussettes',-22.9,2.75,5.41,w=2.0); put(g,'balai',-18.6,0,10.7,-90); put(g,'seau',-30.4,0,5.7,fill='foam')
    paper('plaques',S(-19.6),19.0,U+1.15,1.5,.03); paper('devis',S(-19.6),8.95,1.05,1.35,.03); put(g,'enseigne-pneu',8.41,U+1.5,-13.4,90); put(g,'velo',8.41,1.65,-8.5,90,mat='blue'); put(g,'plan-casse',19.55,1.05,-19.2,k=.7); [put(g,'chaine',x,6.7,z,l=l) for x,z,l in((14.2,-9.6,1.1),(20.6,-17.4,.9))]
    paper('cible',W(23.6),13.52,1.5,.66,.05,'dark'); put(g,'flechettes',23.53,1.83,13.85,-90,.9); put(g,'porte-manteau',12.5,1.72,11.01,w=1.2,n=3)
    # -- les ruelles : reclames, craie, tuyaux, compteurs, boites, soupiraux
    paper('mur1',N(-20),-13.6,.55,5.0); paper('mur2',N(-20),9.0,.55,4.9); paper('mur3',N(23),-17.9,.7,3.7); paper('graf1',E(23),-19.4,1.0,2.3); paper('graf2',E(0),5.45,1.15,2.1); paper('graf3',W(27),-15.2,1.3,1.65); paper('impasse',S(-23),-17.4,2.1,1.25); paper('chats',N(23),-7.3,1.25,1.2); paper('perdu',E(0),13.0,1.1,.72); paper('bal',N(23),-12.0,1.0,.95); paper('avis',N(23),-23.6,1.1,.8); paper('perdu',S(-23),-7.4,1.1,.8)
    paper('bal',E(-31.6),-8.7,.95,.95,.03); paper('chats',W(-29.8),-11.8,1.2,1.1)
    floor('craie',-14.6,.012,-21.5,1.35,25); floor('marelle',.72,.012,9.4,.8)
    for x,z,t,w,h in((-27.1,22.99,180,3.0,2.8),(-26.9,-22.99,0,3.0,2.9),(-15.01,-13.9,-90,2.0,2.7),(21.4,-22.99,0,3.0,2.7)): put(g,'tuyaux',x,0,z,t,w=w,h=h)
    for x,z,t in((26.99,-8.3,-90),(-14.01,8.4,-90),(-9.35,-22.99,0),(22.5,22.99,180)): put(g,'compteurs',x,0,z,t)
    put(g,'boites-lettres',-29.81,0,-8.2,-90,n=5); put(g,'boites-lettres',-10.6 if 0 else -14.2 if 0 else 14.95 if 0 else 9.1,0,22.99,180,n=4); put(g,'velo',-31.59,1.62,-13.2,90)
    for x,z,t in((-14.01,5.9,-90),(9.3,-22.99,0),(23.01,-10.5,90),(24.01,8.3,90),(27.99,6.0,-90),(-31.99,19.6,90),(-15.01,-9.9,-90)): put(g,'soupirail',x,0,z,t)
    put(g,'gamelles',-6.7,0,22.55,180); put(g,'caisse-poisson',-5.3,0,22.6,175); put(g,'gamelles',-16.2,0,-22.5); put(g,'gamelles',25.4,0,-22.4)
    for i,q in enumerate([q for q in signed if q[0]=='fenetre' and 4<q[6]<6.5]):
        if i%6==2: n,ax,c,s,a,b,y0,*_=q; m=(a+b)/2; put(g,'jardiniere',*((c,y0-.2,m) if ax=='x' else (m,y0-.2,c)),facing(ax,s),w=b-a+.1)
    # -- au-dessus des rues, et sur les toits
    for x,y,z,x1,y1,z1,k in((0,6.5,7.4,8,4.4,7.4,.5),(0,6.6,-9,8,6.6,-9,.7),(-11.6,7.15,5,-11.6,7.15,-5,.7),(19.4,4.4,5,19.4,6.9,-7,.7),(-26,6.9,5,-26,4.5,-5,.6),(-21.9,9.35,8.8,-28,9.05,12.4,.35),(-9.9,9.45,13.3,-4.2,9.45,8.9,.4),(11,5.6,11.7,21,5.15,9.3,.5),(-30.7,2.58,-5.5,-30.7,2.58,-16.5,.06)):
        put(g,'guirlande',x,y,z,math.degrees(math.atan2(z-z1,x1-x)),l=math.hypot(x1-x,z1-z),drop=y1-y,sag=k)
    paper('verso',S(6.95),11.2,U+1.15,5.6,.11,'dark'); paper('bal',E(-21.2),7.8,T+.35,.8,.03); put(g,'parasol',-6.4,T,12.0); [put(g,'antenne',x,y,z,t) for x,y,z,t in((-12.7,T,16.4,20),(-20.3,T,6.3,70),(-20.3,U,-6.3,130),(22.6,U,15.6,40),(21.6,T,-8.4,0))]; put(g,'girouette-chat',-4.7,T+5.2,15.5,35); put(g,'seau',-3.0,T,6.3)
def free(E):
    """les pans de mur nus, dehors : rien d'accroche, rien devant, un mur derriere (pour choisir ou poser)"""
    S=E['SIGNED']; B=[b for b in E['BLOCKS'] if not b.get('edge')]; X=round(1/.25)
    inside=lambda x,y,z:any(b['min'][0]<x<b['max'][0] and b['min'][1]<y<b['max'][1] and b['min'][2]<z<b['max'][2] for b in B)
    walls=sorted({(k,b[e][q],s) for b in B for k,q in(('x',0),('z',2)) for e,s in(('min',-1),('max',1)) if b['max'][1]-b['min'][1]>1.4 and (b['max'][0]-b['min'][0]+b['max'][2]-b['min'][2])>3})
    for ax,c,s in walls:
        for y0,y1 in((.5,2.9),(U+.4,U+2.6)):
            run=None
            for i in range(int(-33*4),int(33*4)+1):
                a=i/4; P=lambda o,y:(c+s*o,y,a) if ax=='x' else (a,y,c+s*o); ok=all(inside(*P(-.08,y)) and not any(inside(*P(o,y)) for o in(.08,.4,.8)) for y in(y0,(y0+y1)/2,y1)) and not any(q[1]==ax and q[3]==s and abs(q[2]-c)<.12 and q[4]-.1<a<q[5]+.1 and q[6]<y1 and q[7]>y0 for q in S)
                if ok and run is None: run=a
                if not ok and run is not None:
                    if a-run>=1: x,_,z=P(.4,1); r=E['room'](x,y0+.6,z); print('LIBRE',ax,c,s,'de',run,'a',a-.25,'y',y0,r)
                    run=None
