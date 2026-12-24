"""La cave, les cuves, le labo, la crypte ; puis la cour, la serre, le cimetiere et le jardin."""
from outils import *
from outils import bx as b
from salons import skull,web
from chambres import pot,frond,gear
# ---- la cave et les cuves
@piece('casier-vin','Casier à vin','manoir',True)
def winerack(g,w=5.0,h=2.2,d=.5,n=0):
    k,r=round(w/.42),5; [b(g,-w/2+(w-.05)*i/3,-w/2+(w-.05)*i/3+.05,0,h,-d/2,d/2,'woodd','B') for i in range(4)]; [b(g,-w/2,w/2,y*(h-.05)/r,y*(h-.05)/r+.05,-d/2,d/2-.02,'woodd') for y in range(r+1)]; b(g,-w/2,w/2,0,h,-d/2,-d/2+.02,'black','NB')
    for i in range(k):
        for j in range(r):
            x=-w/2+w*(i+.5)/k; y=.05+j*(h-.05)/r+.10
            if (i*7+j*5)%9 in(2,5): continue
            for s in(-.09,.09): g.lathe((x+s,y,-d/2+.06),[(.055,0),(.055,.26),(.02,.33),(.02,d-.08)],'wine' if (i+j)%3 else 'bottle',6,'z',caps=(0,1),cap='red')
    note(g,'wine',-.6,h*.42,d/2,.22,2); note(g,'wine',1.3,h*.62,d/2,.22,-3)
@piece('foudres','Foudres','manoir',True)
def barrels(g,w=4.4,h=1.9,d=1.25,n=0):
    k=3; q=w/k; r=min(q*.47,(h-.22)/2)
    for i in range(k):
        x=-w/2+q*(i+.5); g.lathe((x,.22+r,-d/2),[(r*.88,0),(r*.97,d*.2),(r,d*.5),(r*.97,d*.8),(r*.88,d-.04)],'wood',14,'z',caps=(1,1),cap='woodl'); [g.lathe((x,.22+r,-d/2+z),[(r*e+.012,0),(r*e+.012,.07)],'rustiron',14,'z',caps=(0,0)) for z,e in((.12,.94),(d*.36,1),(d*.6,1),(d-.24,.94))]; g.lathe((x,.22+r*.42,d/2-.05),[(.05,0),(.04,.05)],'brass',7,'z'); g.bar((x,.22+r*.42,d/2),(x,.22+r*.42+.09,d/2),.014,'brass')
        [b(g,x-r*.8,x+r*.8,0,.34,z-.10,z+.10,'woodd','B') for z in(-d*.3,d*.28)]
    skull(g,-w/2+q*1,h-.24,.1,.11); candle(g,-w/2+q*1,h-.0,.1,.10,.7)
@piece('caisses-vin','Caisses de vin','manoir',True)
def crates(g,w=1.2,h=1.0,d=1.1,n=0):
    def one(x0,x1,y,z0,z1,q): b(g,x0+.03,x1-.03,y+.03,y+q-.03,z0+.03,z1-.03,'woodd'); [b(g,x0,x1,y+k*q/3+.012,y+(k+1)*q/3-.012,z,z+.03,'woodl') for k in range(3) for z in(z0,z1-.03)]; [b(g,x,x+.03,y+k*q/3+.012,y+(k+1)*q/3-.012,z0+.03,z1-.03,'woodl') for k in range(3) for x in(x0,x1-.03)]; [b(g,x,x+.05,y,y+q,z,z+.05,'wood') for x in(x0-.0,x1-.05) for z in(z0,z1-.05)]; b(g,x0+.03,x1-.03,y+q-.04,y+q-.01,z0+.03,z1-.03,'woodl')
    one(-w/2,w/2,0,-d/2,d/2,h*.5); one(-w/2,w*.04,h*.5,-d/2,d/2,h*.5); one(w*.06,w/2,h*.5,-d/2,d/2,h*.48); note(g,'cellar',0,.12,d/2,.30,-2)
@piece('paillasse','Paillasse de chimiste','manoir',True)
def labbench(g,w=4.2,h=1.0,d=1.6,n=0):
    b(g,-w/2,w/2,h-.07,h,-d/2,d/2,'formica'); b(g,-w/2+.06,w/2-.06,.10,h-.07,-d/2+.06,d/2-.06,'panelt','B'); b(g,-w/2+.1,w/2-.1,0,.1,-d/2+.12,d/2-.12,'black','B')
    for t in(0,180):
        with g.move(turn=t): [(b(g,-w/2+.12+i*(w-.24)/6,-w/2+.08+(i+1)*(w-.24)/6,.18,h-.14,d/2-.07,d/2-.04,'cream','N'),g.bar((-w/2+.05+(i+1)*(w-.24)/6-.1,.5,d/2-.03),(-w/2+.05+(i+1)*(w-.24)/6-.1,.66,d/2-.03),.012,'chrome')) for i in range(6)]
    with g.on(kind='thin'):
        [g.bar((x,h,-.45),(x,h+.62,-.45),.012,'chrome') for x in(-1.7,-.9,.2,1.0)]; g.bar((-1.7,h+.5,-.45),(1.0,h+.5,-.45),.012,'chrome')
        with g.on(glow=(.20,.55,.16)): g.ball((-1.7,h+.24,-.3),.13,'liquid',9,6); g.lathe((.2,h,-.3),[(.13,0),(.04,.17),(.04,.27)],'liquid',8)
        with g.on(glow=(.40,.10,.35)): g.ball((-.9,h+.27,-.3),.11,'pink',9,6)
        g.chain([(-1.7,h+.34,-.3),(-1.7,h+.56,-.3),(-1.45,h+.60,-.3),(-1.25,h+.40,-.3),(-.9,h+.52,-.3),(-.9,h+.36,-.3)],.016,'glass',5); g.chain([(-.86,h+.36,-.3),(-.5,h+.56,-.3),(-.38,h+.36,-.3),(-.24,h+.56,-.3),(-.12,h+.36,-.3),(.2,h+.5,-.3),(.2,h+.24,-.3)],.016,'glass',5); g.lathe((-1.7,h,-.3),[(.06,0),(.03,.02),(.03,.08)],'brass',7); flame(g,-1.7,h+.09,-.3,.22,.4)
        b(g,1.25,1.75,h,h+.03,-.3,.3,'tin','B'); b(g,1.35,1.65,h+.03,h+.12,-.2,.15,'pink'); g.ball((1.5,h+.14,-.02),.13,'pink',9,5,.7)   # un cerveau, au frais
        [g.lathe((-.3+i*.09,h,.35),[(.022,0),(.022,.17)],m,6) for i,m in enumerate(('red','liquid','blue','mustardp','velp','teal'))]; b(g,-.36,.22,h+.05,h+.08,.31,.39,'woodl'); b(g,1.3,1.7,h,h+.01,.42,.70,'paper')
    g.bubbles.append((*g.spot(-1.7,h+.24,-.3),.09,.16,5)); lamp(g,-.6,h+.45,.1,.7,GREEN)
@piece('cuves','Cuves','manoir',True)
def vats(g,w=3.4,h=2.5,d=1.25,n=0):
    """trois tubes ou il se passe des choses (le jeu y fait monter des bulles)"""
    k=max(2,round(w/1.3)); q=w/k; r=min(q*.46,d*.46); b(g,-w/2,w/2,0,.10,-d/2,d/2,'iron','B')
    for i in range(k):
        x=-w/2+q*(i+.5); g.lathe((x,.10,0),[(r,0),(r,.30),(r*.92,.36)],'iron',12,caps=(0,0)); g.lathe((x,h-.42,0),[(r*.92,0),(r,.06),(r,.32),(r*.5,.42)],'iron',12,caps=(0,1)); [g.lathe((x,y,0),[(r*1.02,0),(r*1.02,.05)],'brass',12,caps=(0,0)) for y in(.36,h-.46)]; m,gl,to=(('liquid',(.16,.55,.10),GREEN),('velp',(.40,.16,.55),(.8,.45,1)),('orange',(.65,.26,.06),AMBER))[(i+n)%3]
        with g.on(glow=gl): g.lathe((x,.44,0),[(r*.84,0),(r*.84,h-.92)],m,12,caps=(0,0))
        z=r*.80; j=(i+n*2)%5   # ce qui flotte, colle a la vitre
        with g.on(kind='thin',glow=tuple(v*.5 for v in gl)):
            if j==0: g.ball((x,1.3,z),.13,'skin',8,5,1.2); [g.ball((x+s*.05,1.36,z+.11),.032,'white',6,4) for s in(-1,1)]; [g.ball((x+s*.05,1.36,z+.14),.012,'black',4,3) for s in(-1,1)]; g.chain([(x,1.16,z),(x+.03,.98,z+.02),(x-.02,.82,z+.02)],[.05,.03,.01],'skin',5)
            elif j==1: g.ball((x,1.35,z-.02),.17,'pink',9,5,.8); g.chain([(x,1.24,z+.02),(x+.02,1.05,z+.05),(x-.03,.9,z+.05)],[.03,.02,.01],'pink',5)
            elif j==2: g.ball((x,1.28,z),.12,'mustardp',8,5,.9); g.ball((x+.05,1.42,z+.03),.075,'mustardp',7,5); g.spike((x+.09,1.41,z+.09),(x+.13,1.40,z+.15),.025,'orange'); g.ball((x+.06,1.45,z+.10),.012,'black',4,3)   # un canard
            elif j==3: g.ball((x,1.35,z),.15,'white',8,5); g.ball((x,1.35,z+.10),.075,'teal',7,5); g.ball((x,1.35,z+.155),.035,'black',6,4); [g.chain([(x,1.24,z),(x+a*.05,1.05,z+.04),(x+a*.09,.88,z+.04)],[.012,.01,.006],'red',4) for a in(-1,0,1)]
            else: g.chain([(x,.75,z),(x+.03,.98,z+.02),(x,1.12,z)],[.05,.05,.06],'skin',6); [g.chain([(x+a*.035,1.10,z+.01),(x+a*.05,1.28,z+.03)],[.018,.012],'skin',4) for a in(-1.4,-.5,.4,1.3)]
        g.bubbles.append((*g.spot(x,.5,r*.80),r*.55,h-1.05,7)); lamp(g,x,1.4,d/2+.35,.75,to); g.chain([(x,h-.05,0),(x,h+.12,-.05),(x+.1,h+.35,-d/2+.1),(x+.1,h+.6,-d/2+.06)],.05,'cable',6)
    note(g,'tank' if n==0 else 'surgery' if n==9 else 'tank',-w/2+q*(k-.5),.14,r*1.0+.012,.20) if n==0 else None
@piece('alambic','Alambic','manoir',True)
def still_(g,w=2.4,h=1.7,d=.9,n=0):
    b(g,-w/2,w/2,0,.28,-d/2,d/2,'brickd','B'); g.lathe((-w*.26,.28,0),[(.36,0),(.42,.22),(.38,.55),(.16,.80),(.10,1.0),(.14,1.10),(.05,h-.30)],'copperp',12); g.chain([(-w*.26,h-.08,0),(-w*.10,h-.02,0),(w*.10,h-.25,0),(w*.24,1.1,0)],[.06,.06,.045,.04],'copperp',7); g.lathe((w*.27,.28,0),[(.34,0),(.34,.74)],'wood',12,caps=(0,0)); [g.lathe((w*.27,y,0),[(.355,0),(.355,.05)],'rustiron',12,caps=(0,0)) for y in(.38,.86)]; g.lathe((w*.27,.94,0),[(.33,0),(.33,.004)],'liquid',12); g.chain([(w*.27+.20*cos(t*1.3),1.12-t*.012,.20*sin(t*1.3)) for t in range(16)],.022,'copperp',5); g.bar((w*.27,.42,.34),(w*.27,.42,d/2),.025,'brass',5); note(g,'jam',-w*.26,.55,.41,.12)
    with g.on(fire=1.4): b(g,-w*.26-.18,-w*.26+.18,.05,.22,d/2-.01,d/2+.006,'ember')
    flame(g,-w*.26,.10,d/2+.05,.4,.8)
# ---- le labo
@piece('machine','Machine à réveiller','manoir',True)
def engine(g,w=2.0,h=2.4,d=2.0,n=0):
    """le coeur du labo : une bobine, des cadrans, deux boules d'orage"""
    b(g,-w/2,w/2,0,.40,-d/2,d/2,'iron','B'); b(g,-w/2+.10,w/2-.10,.40,1.05,-d/2+.10,d/2-.10,'panelt','B'); b(g,-w/2+.04,w/2-.04,1.05,1.13,-d/2+.04,d/2-.04,'chrome')
    for t in(0,90,180,270):
        with g.move(turn=t): note(g,('dials','buttons','reels','dials')[t//90],0,.52,(d if t%180==0 else w)/2-.10,.34 if t%180==0 else .42); [g.ball((x,.20,(d if t%180==0 else w)/2-.01),.04,'brass',5,3) for x in(-.8,-.27,.27,.8)]
    g.lathe((0,1.13,0),[(.46,0),(.40,.10),(.26,.14),(.26,.75),(.40,.79)],'cream',12); g.chain([(.29*cos(i*pi/4),1.30+i*.0135,.29*sin(i*pi/4)) for i in range(41)],.024,'copperp',4); g.lathe((0,1.90,0),[(.40,0),(.52,.10),(.52,.20),(.40,.30),(.12,.32),(.12,.42)],'chrome',14)
    for s in(-1,1): g.lathe((s*(w/2-.24),1.13,d/2-.24),[(.08,0),(.05,.05),(.05,.60)],'cream',8); g.ball((s*(w/2-.24),1.86,d/2-.24),.15,'brass',9,6)
    g.lathe((w/2-.26,1.13,-d/2+.26),[(.05,0),(.05,.36)],'iron',6); g.bar((w/2-.26,1.45,-d/2+.26),(w/2-.12,1.74,-d/2+.26),.03,'red'); g.ball((w/2-.12,1.76,-d/2+.26),.06,'red',7,5); lamp(g,0,2.0,d/2+.4,1.2,COLD); lamp(g,0,2.0,-d/2-.4,1.0,COLD)
@piece('ordinateur','Ordinateur 1960','manoir',True)
def computer(g,w=2.9,h=2.1,d=.6,n=0):
    k=3; q=w/k
    for i in range(k):
        x=-w/2+q*(i+.5); b(g,x-q/2+.01,x+q/2-.01,.08,h,-d/2,d/2-.02,'cream','B'); b(g,x-q/2+.03,x+q/2-.03,0,.08,-d/2+.04,d/2-.08,'black','B'); b(g,x-q/2+.05,x+q/2-.05,h-.10,h-.05,d/2-.02,d/2,'panelo','N'); note(g,('reels','buttons','reels')[i],x,h-.82,d/2-.016,.56 if i!=1 else .36)
        if i==1:
            with g.on(glow=(.10,.55,.30)): note(g,'scope',x,h-.42,d/2-.014,.26)
            b(g,x-q/2+.06,x+q/2-.06,.92,1.0,d/2-.14,d/2+.0,'tin'); g.quad((x-.18,.45,d/2-.005),(x+.18,.45,d/2-.005),(x+.18,.93,d/2-.005),(x-.18,.93,d/2-.005),'paper')
        else: [b(g,x-q/2+.08,x+q/2-.08,.20+j*.24,.38+j*.24,d/2-.02,d/2-.005,'tin','N') for j in range(4)]
    lamp(g,0,1.7,d/2+.4,.7,GREEN); b(g,-w/2+.06,-w/2+.5,h-.10,h-.05,d/2,d/2+.004,'panelo','N') if 0 else None
@piece('table-operation','Table d\'opération','manoir',True)
def optable(g,w=2.0,h=.95,d=1.0,n=0):
    b(g,-w/2,w/2,h-.13,h-.08,-d/2+.08,d/2-.08,'chrome'); cushion(g,-w/2+.03,w/2-.03,h-.08,h,-d/2+.11,d/2-.11,'cloth',.03); g.lathe((0,0,0),[(.36,0),(.30,.06),(.09,.12),(.09,h-.13)],'iron',10); [g.chain([(x,h-.04,-d/2+.06),(x,h+.13,-.2),(x,h+.16,0),(x,h+.13,.2),(x,h-.04,d/2-.06)],.022,'leather',4) for x in(-.45,.40)]
    with g.on(kind='thin'):   # le patient : un ours en peluche geant, recousu
        g.ball((-.02,h+.10,0),.22,'fur',9,5,.55); g.ball((-.62,h+.12,0),.19,'fur',9,5,.8); [g.ball((-.76,h+.16,s*.15),.07,'fur',6,4) for s in(-1,1)]; [g.ball((.40,h+.07,s*.16),.10,'fur',7,4,.8) for s in(-1,1)]; [g.chain([(-.24,h+.10,s*.18),(-.05,h+.05,s*.33)],[.08,.06],'fur',6) for s in(-1,1)]; g.ball((-.66,h+.27,.06),.028,'black',5,3); g.lathe((-.66,h+.255,-.06),[(.03,0),(.03,.012)],'red',7); [b(g,-.12+i*.07,-.11+i*.07,h+.20,h+.225,-.05,.05,'black') for i in range(5)]; [g.lathe((-.60,h+.10,s*.18),[(.03,-.03),(.03,.07)],'chrome',6,'z') for s in(-1,)]
@piece('scialytique','Lampe d\'opération','manoir')
def oplamp(g,l=.9): g.bar((0,0,0),(0,-l,0),.025,'chrome',6); g.lathe((0,-l-.16,0),[(.42,0),(.38,.10),(.10,.18)],'chrome',14,caps=(0,1)); (lambda:None)(); [(_disc(g,a)) for a in range(5)]; lamp(g,0,-l-.45,0,1.5,COLD)
def _disc(g,a):
    with g.on(glow=(1.5,1.7,1.8)): c=V((.24*cos(a*1.257),0,.24*sin(a*1.257))) if a<5 else V((0,0,0)); y=[p for p in()] or None; g.fan([(c.x+.10*cos(-t),-.90-.155,c.z+.10*sin(-t)) for t in [2*pi*i/8 for i in range(8)]][::-1],'lamp')
@piece('etagere-bocaux','Étagère à bocaux','manoir',True)
def jars(g,w=5.0,h=2.2,d=.47,n=0):
    k=4; [b(g,-w/2+(w-.05)*i/k,-w/2+(w-.05)*i/k+.05,0,h,-d/2,d/2,'iron','B') for i in range(k+1)]; b(g,-w/2,w/2,.05,h,-d/2,-d/2+.02,'black','NB')
    for j in range(5):
        y=.10+j*.51; b(g,-w/2,w/2,y,y+.03,-d/2,d/2-.01,'tin')
        if j==4: break
        for i in range(15):
            x=-w/2+.22+i*(w-.4)/14; r=.075+.03*((i*7+j*3)%3)/2; q=.18+.05*((i*5+j)%4)/1.5; t=(i*3+j*7)%8
            if t==6: continue
            m,gl=(('jar',(0,0,0)),('liquid',(.12,.38,.08)),('jar',(0,0,0)),('velp',(.14,.05,.18)),('glass',(0,0,0)),('orange',(.22,.09,.02)),('jar',(0,0,0)),('teal',(.03,.14,.14)))[t]
            with g.on(kind='thin',glow=gl): g.lathe((x,y+.03,0),[(r,0),(r,q),(r*.85,q+.02)],m,8,caps=(0,0))
            with g.on(kind='thin'): g.lathe((x,y+.05+q,0),[(r*.9,0),(r*.9,.03)],'brass',8); (i+j)%3==0 and g.ball((x,y+.03+q*.5,r*.72),.045,'white',6,4); (i+j)%3==0 and g.ball((x+.005,y+.03+q*.5,r*.72+.036),.018,'black',5,3)
    note(g,'jam',-w/2+w*.4,1.13,d/2,.10); lamp(g,-.9,1.3,d/2+.5,.5,GREEN)
@piece('cage-hamster','Groupe de secours (hamster géant)','manoir',True)
def hamster(g,w=2.0,h=2.0,d=1.05,n=0):
    b(g,-w/2,w/2,0,.22,-d/2,d/2,'wood','B'); [b(g,x,x+.05,.22,h,z,z+.05,'iron','B') for x in(-w/2,w/2-.05) for z in(-d/2,d/2-.05)]; b(g,-w/2,w/2,h-.06,h,-d/2,d/2,'iron'); [g.bar((-w/2+.05+i*(w-.1)/11,.22,d/2-.03),(-w/2+.05+i*(w-.1)/11,h-.05,d/2-.03),.010,'chrome',3) for i in range(1,11)]; [g.bar((s*(w/2-.03),.22,-d/2+i*d/6),(s*(w/2-.03),h-.05,-d/2+i*d/6),.010,'chrome',3) for i in range(1,6) for s in(-1,1)]; b(g,-w/2+.05,w/2-.05,.22,.27,-d/2+.05,d/2-.05,'woodl','B')
    c=(.32,1.05); R_=.68; [g.chain([(c[0]+R_*cos(2*pi*i/18),c[1]+R_*sin(2*pi*i/18),z) for i in range(19)],.025,'red',5,False) for z in(-.28,.26)]; [g.bar((c[0]+R_*cos(2*pi*i/18),c[1]+R_*sin(2*pi*i/18),-.28),(c[0]+R_*cos(2*pi*i/18),c[1]+R_*sin(2*pi*i/18),.26),.012,'chrome',3) for i in range(18)]; [g.bar((c[0],c[1],-.28),(c[0]+R_*cos(a),c[1]+R_*sin(a),-.28),.018,'red') for a in(0,1.05,2.1,3.14,4.19,5.24)]
    g.ball((.32,.72,.02),.27,'orange',9,6,.92); g.ball((.10,.82,.06),.18,'orange',8,5); g.ball((.02,.78,.10),.11,'white',7,5); [g.ball((.10,1.0,.06+s*.12),.05,'pink',6,4) for s in(-1,1)]; g.chain([(-.03,.86,.18),(.02,.875,.215),(.07,.86,.225)],.010,'black',3); g.ball((-.085,.80,.10),.02,'pink',5,3); [g.ball((x,.52,.16),.05,'pink',6,4) for x in(.16,.46)]   # Gerard dort
    g.lathe((-.72,.27,.15),[(.14,0),(.16,.09)],'teal',9,cap='mustardp'); note(g,'hamster',-.35,1.62,d/2,.30); lamp(g,0,h-.2,d/2+.3,.5,AMBER)
@piece('sarcophage','Sarcophage','manoir',True)
def tomb_(g,w=1.6,h=.95,d=3.4,n=0):
    b(g,-w/2,w/2,0,.14,-d/2,d/2,'tomb','B'); b(g,-w/2+.10,w/2-.10,.14,h-.16,-d/2+.10,d/2-.10,'tomb','B'); b(g,-w/2+.02,w/2-.02,h-.16,h,-d/2+.02,d/2-.02,'marble'); note(g,'sarco',0,.26,d/2-.10,.42)
    with g.move(turn=180): note(g,'sarco',0,.26,d/2-.10,.42)
    for s in(-1,1): [b(g,s*(w/2-.10)-.02,s*(w/2-.10)+.02,.22,h-.22,z-.38,z+.38,'limed') for z in(-1.05,0,1.05)]
    with g.on(kind='thin'): b(g,-.2,.2,h,h+.05,.9,1.25,'paper') if 0 else None; g.ball((0,h+.05,-1.15),.17,'marble',8,5,.8); g.chain([(0,h+.03,-.95),(0,h+.05,-.3),(0,h+.03,.9)],[.16,.22,.12],'marble',7) if 0 else None; b(g,-.14,.14,h,h+.12,.86,1.14,'velr'); [b(g,.3,.32,h,h+.01,.2,.4,'gold')]
@piece('niche-crypte','Niche à crânes','manoir')
def niche(g,w=1.0,h=.7,n=0):
    b(g,-w/2,w/2,0,h,.0,.012,'black','N'); [b(g,*q,'limed','N') for q in((-w/2-.08,w/2+.08,-.08,0,0,.10),(-w/2-.08,-w/2,0,h,0,.10),(w/2,w/2+.08,0,h,0,.10),(-w/2-.08,w/2+.08,h,h+.08,0,.10))]; 
    with g.on(kind='thin'): [skull(g,x,0,.10,.085) for x in((-.3,0,.3) if n%2 else (-.25,.12))]; n%2==0 and candle(g,.36,0,.09,.12,.5)
# ---- la cour
@piece('fontaine','Fontaine à sec','manoir',True)
def fountain(g,w=5.2,h=.9,d=5.2,n=0):
    r=w/2; P=lambda q,y,k=8:[V((q*cos(2*pi*(i+.5)/k)/cos(pi/k),y,-q*sin(2*pi*(i+.5)/k)/cos(pi/k))) for i in range(k)]
    # (carree, aux coins casses : elle remplit sa boite)
    def sq(q,y,c): return [V(p) for p in((q,y,-q+c),(q-c,y,-q),(-q+c,y,-q),(-q,y,-q+c),(-q,y,q-c),(-q+c,y,q),(q-c,y,q),(q,y,q-c))]
    A,B_,C,D,E=sq(r-.06,0,.12),sq(r-.06,h-.16,.12),sq(r,h-.16,.12),sq(r,h,.12),sq(r-.42,h,.10); F=sq(r-.42,h-.10,.10); k=8
    for a,c,m in((A,B_,'limed'),(C,D,'lime'),(D,E,'lime'),(E,F,'limed')): [g.quad(a[i],a[(i+1)%k],c[(i+1)%k],c[i],m) for i in range(k)]
    [g.quad(C[i],B_[i],B_[(i+1)%k],C[(i+1)%k],'limed') for i in range(k)]; q=r-.42; b(g,-q,q,h-.12,h-.10,-q,q,'mud','NSEWB')
    with g.on(kind='thin'):
        for x,z,m in((-1.5,.9,'leaf'),(1.4,-1.2,'grass'),(.9,1.5,'leaf'),(-1.2,-1.5,'leaf2')): frond(g,x,h-.12,z,6,.32,.28,m,x)
        g.fan([(1.3,h-.09,.7),(1.8,h-.09,.8),(1.9,h-.09,1.2),(1.4,h-.09,1.4),(1.1,h-.09,1.1)][::-1],'glassw'); g.ball((-.95,h-.02,1.3),.09,'mustardp',7,5,.8); g.ball((-.89,h+.08,1.3),.055,'mustardp',6,4); g.spike((-.85,h+.08,1.3),(-.78,h+.07,1.3),.02,'orange')
    [note(g,'sales',0,.12,r-.06,.62,3)]
@piece('fontaine-statue','Statue de la fontaine','manoir',True)
def merman(g,w=1.4,h=2.1,d=1.4,n=0):
    """un triton qui a perdu son peigne"""
    b(g,-w/2+.05,w/2-.05,-.1,.42,-d/2+.05,d/2-.05,'limed','B'); b(g,-w/2,w/2,.42,.52,-d/2,d/2,'lime'); m='tomb'; g.chain([(.35,.58,.25),(.45,.70,-.1),(.20,.78,-.32),(-.18,.80,-.18),(-.05,.95,.05),(0,1.25,.02)],[.07,.13,.17,.20,.22,.20],m,8); g.fan([(.32,.58,.22),(.60,.62,.48),(.40,.60,.42),(.22,.62,.56)],m); g.fan([(.22,.62,.56),(.40,.60,.42),(.60,.62,.48),(.32,.58,.22)],m)
    g.chain([(0,1.22,.02),(0,1.45,.0),(0,1.60,0)],[.20,.25,.12],m,9); g.ball((0,1.78,.03),.14,m,9,6,1.1); g.chain([(-.13,1.86,.0),(0,1.93,-.05),(.13,1.86,0),(.16,1.64,-.04)],.05,'moss',5); [b(g,s*.05-.02,s*.05+.02,1.79,1.81,.14,.17,'black') for s in(-1,1)]; b(g,-.05,.05,1.69,1.70,.14,.165,'black'); g.chain([(.22,1.52,0),(.40,1.62,.05),(.34,1.86,.05),(.17,1.92,.04)],[.07,.06,.05,.04],m,6); g.chain([(-.22,1.52,0),(-.44,1.34,.05),(-.42,1.10,.18)],[.07,.06,.05],m,6); g.chain([(-.42,1.08,.18),(-.42,.95,.18)],[.10,.02],'copper',7); web(g,(-.42,1.1,.18),(-.1,.98,.2),(-.3,.6,.2))
@piece('voiture','Berline en panne','manoir',True)
def car(g,w=2.0,h=1.4,d=4.6,n=0):
    """longue, a ailerons, capot leve ; l'avant au sud (+z). Aucune marque"""
    m='teal'; hw=w/2; Z=lambda t:d/2-t; prof=[(0,.62),(.12,.78),(1.45,.84),(4.45,.92),(d,.80)]
    low=.30; S_=[(d/2,.52,.94),(d/2-.10,.76,1),(d/2-1.42,.84,1),(-d/2+1.0,.86,1),(-d/2+.05,.84,.98),(-d/2,.70,.94)]
    rows=[[V((-hw*k*.97,low,z)),V((-hw*k,.52,z)),V((-hw*k*.97,y,z)),V((hw*k*.97,y,z)),V((hw*k,.52,z)),V((hw*k*.97,low,z))] for z,y,k in S_]
    for a,c in zip(rows,rows[1:]): [g.quad(a[i],a[i+1],c[i+1],c[i],m if i!=2 else m) for i in range(5)]
    g.fan(rows[0],m); g.fan(rows[-1][::-1],m); b(g,-hw*.93,hw*.93,.22,.32,-d/2+.1,d/2-.1,'black')
    # la cabine
    c0,c1=[V((s*x,.85,z)) for x,z,s in((hw*.92,.72,-1),(hw*.92,.72,1),(hw*.92,-1.35,1),(hw*.92,-1.35,-1))],[V((s*x,h-.05,z)) for x,z,s in((hw*.72,.18,-1),(hw*.72,.18,1),(hw*.72,-.95,1),(hw*.72,-.95,-1))]; [g.quad(c0[i],c0[(i+1)%4],c1[(i+1)%4],c1[i],'glassw') for i in range(4)]; g.slab([v+V((0,.05,0)) for v in c1],.05,'cream'); [g.bar(c0[i],c1[i],.028,m) for i in range(4)]; [g.bar((s*hw*.92,.85,-.32),(s*hw*.72,h-.05,-.38),.028,m) for s in(-1,1)]
    for s in(-1,1): g.slab([(s*hw*.90,.84,-1.0),(s*hw*.94,.84,-d/2+.02),(s*hw*.98,1.18,-d/2+.0),(s*hw*.92,.90,-1.1)][::s],.05,m); g.spike((s*hw*.95,1.06,-d/2+.02),(s*hw*.95,1.06,-d/2-.05),.05,'red',6); b(g,s*hw-.012,s*hw+.012,.55,.60,-d/2+.3,d/2-.3,'chrome')
    for z in(d/2-.85,-d/2+.95):
        for s in(-1,1):
            flat=(z>0 and s<0); y=.27 if flat else .33; g.lathe((s*(hw-.20) if s>0 else -hw+.0,y,z),[(.33,0),(.33,.20)],'black',12,'x',cap='chrome')
    b(g,-hw,hw,.36,.52,d/2-.04,d/2,'chrome'); b(g,-hw,hw,.36,.50,-d/2,-d/2+.05,'chrome'); note(g,'plate',0,.38,d/2,.13); 
    with g.on(glow=(.25,.2,.1)): note(g,'grille',0,.54,d/2-.02,.24)
    # le capot, leve ; dessous, pas de moteur : un nid
    g.quad((-.70,.848,d/2-.25),(.70,.848,d/2-.25),(.70,.852,d/2-1.30),(-.70,.852,d/2-1.30),'black'); g.lathe((0,.84,d/2-.78),[(.30,0),(.34,.10),(.24,.12)],'wicker',10,cap='woodl'); [g.ball((x,.97,d/2-.78+z),.07,'white',6,4,1.2) for x,z in((-.08,.02),(.08,-.03),(.0,.10))]; g.slab([(-.74,.88,d/2-1.36),(.74,.88,d/2-1.36),(.70,h-.02,d/2-.72),(-.70,h-.02,d/2-.72)],.04,m)
@piece('haie','Haie taillée','manoir',True)
def hedge(g,w=6.0,h=1.2,d=1.2,n=0):
    along=w>=d; L,W=max(w,d),min(w,d); q=random.Random(int(L*100)+n)
    with g.move(turn=0 if along else 90):
        k=max(2,round(L/1.0)); T=[-L/2+L*i/k for i in range(k+1)]; Y=[h-.02-.10*q.random() for _ in T]; I=[.02+.08*q.random() for _ in T]; J=[.02+.08*q.random() for _ in T]
        for i in range(k):
            a,c=T[i],T[i+1]
            for s,I_ in((1,I),(-1,J)): P=((a,0,s*(W/2-.02)),(c,0,s*(W/2-.02)),(c,Y[i+1]-.12,s*(W/2-I_[i+1])),(a,Y[i]-.12,s*(W/2-I_[i]))); g.quad(*(P if s>0 else (P[1],P[0],P[3],P[2])),'hedge'); R_=(P[3],P[2],(c,Y[i+1],s*(W/2-.20)),(a,Y[i],s*(W/2-.20))); g.quad(*(R_ if s>0 else (R_[1],R_[0],R_[3],R_[2])),'hedge')
            g.quad((a,Y[i],W/2-.20),(c,Y[i+1],W/2-.20),(c,Y[i+1],-W/2+.20),(a,Y[i],-W/2+.20),'hedge')
        for x,s,i in((-L/2,-1,0),(L/2,1,k)): P=[(x,0,W/2-.02),(x,Y[i]-.12,W/2-I[i]),(x,Y[i],W/2-.2),(x,Y[i],-W/2+.2),(x,Y[i]-.12,-W/2+J[i]),(x,0,-W/2+.02)]; g.fan(P[::s] if s<0 else P[::-1],'hedge')
        with g.on(kind='thin'):
            for i in range(round(L*5)):   # les brins qui depassent
                x=-L/2+L*q.random(); z=(q.random()-.5)*(W-.3); y=h-.10; r=.10+.10*q.random(); a=q.random()*6; g.fan([(x-r*cos(a),y,z-r*sin(a)),(x+r*cos(a),y,z+r*sin(a)),(x+.03,y+.12+.10*q.random(),z)],'hedge'); g.fan([(x+r*cos(a),y,z+r*sin(a)),(x-r*cos(a),y,z-r*sin(a)),(x+.03,y+.12+.08*q.random(),z)],'hedge')
@piece('etabli-serre','Établi de la serre','manoir',True)
def potting(g,w=3.5,h=.95,d=1.3,n=0):
    b(g,-w/2,w/2,h-.07,h,-d/2,d/2,'wood'); k=max(2,round(w/1.7)); [b(g,-w/2+(w-.1)*i/k,-w/2+(w-.1)*i/k+.1,0,h-.07,-d/2+.04,d/2-.04,'woodd','B') for i in range(k+1)]; b(g,-w/2,w/2,.24,.29,-d/2+.06,d/2-.06,'wood'); b(g,-w/2+.05,w/2-.05,0,h-.07,-d/2+.02,-d/2+.05,'plankd','B')
    q=random.Random(n+3); [(lambda x,z,r:pot(g,x,.29,z,r,r*1.6,q.choice(('terra','terra','teal'))))(-w/2+.3+i*.42,(q.random()-.5)*.4,.10+.05*q.random()) for i in range(int(w/.42)-1)]
    with g.on(kind='thin'):
        for i in range(int(w/.55)): x=-w/2+.35+i*.55+.1*q.random(); z=-d/2+.28+.12*q.random(); 
        for i in range(int(w/.85)):
            x=-w/2+.75+i*.85; z=-d/2+.30; r=.10+.04*q.random(); pot(g,x,h,z,r,.18); t=(i+n*2)%4; y=h+.17
            if t==0: g.chain([(x,y,z),(x+.03,y+.22,z),(x,y+.36,z+.03)],.014,'leaf',4); g.ball((x,y+.42,z+.04),.085,'white',7,5); g.ball((x,y+.42,z+.10),.04,'teal',6,4); g.ball((x,y+.42,z+.13),.018,'black',5,3); frond(g,x,y,z,4,.18,.12)   # une fleur-oeil
            elif t==1: [g.chain([(x,y,z),(x+.08*cos(a),y+.25,z+.08*sin(a)),(x+.16*cos(a),y+.38,z+.14*sin(a)),(x+.10*cos(a),y+.46,z+.10*sin(a))],[.03,.025,.018,.006],'velp',5) for a in(0,1.6,3.1,4.6)]
            elif t==2: [(g.lathe((x+a,y,z+c),[(.018,0),(.015,.12+e)],'cream',5,caps=(0,0)),g.lathe((x+a,y+.11+e,z+c),[(.075,0),(.05,.05),(.0,.07)],'red',7,caps=(1,0))) for a,c,e in((-.04,.0,.08),(.05,.02,.0),(.0,-.05,.18))]
            else: frond(g,x,y,z,7,.24,.26,'leaf2',i); g.ball((x,y+.16,z),.05,'mustardp',6,4)
        b(g,w/2-.50,w/2-.2,h,h+.02,.1,.4,'soil'); g.bar((w/2-.6,h+.03,.3),(w/2-.35,h+.03,.2),.014,'woodl'); g.lathe((-w/2+.3,h,.35),[(.09,0),(.10,.18),(.07,.20)],'copperp',8); g.bar((-w/2+.38,h+.04,.35),(-w/2+.58,h+.22,.35),.018,'copperp')
@piece('plante-carnivore','Plante carnivore','manoir',True)
def flytrap(g,w=1.2,h=2.1,d=1.1,n=0):
    g.lathe((0,0,0),[(.36,0),(.48,.42),(.51,.44),(.51,.56)],'terra',11,cap='soil'); g.chain([(0,.5,-.1),(-.14,.95,-.25),(.0,1.32,-.22),(.05,1.50,-.05)],[.10,.085,.08,.09],'leaf',7); y=1.62; C=V((.05,y,.10))
    for s in(1,-1):   # deux machoires
        L=[]; k=9; rx,rz=.40,.44; up=lambda t:s*(.10+.26*math.sin(t)); rim=[V((C.x+rx*cos(pi*i/(k-1)),C.y+s*.13,C.z-.10+rz*sin(pi*i/(k-1)))) for i in range(k)]; top=V((C.x,C.y+s*.36,C.z-.04)); back=V((C.x,C.y+s*.04,C.z-.24))
        for i in range(k-1): t=(rim[i],rim[i+1],top) if s<0 else (rim[i+1],rim[i],top); g.fan(t,'leaf'); u=(rim[i+1],rim[i],back) if s<0 else (rim[i],rim[i+1],back); g.fan(u,'red')
        [g.spike(rim[i],rim[i]+V((0,-s*.15,.02)),.030,'white',4) for i in range(k)]; g.fan((rim[0],top,V((C.x,C.y,C.z-.34))) if s>0 else (top,rim[0],V((C.x,C.y,C.z-.34))),'leaf'); g.fan((top,rim[-1],V((C.x,C.y,C.z-.34))) if s>0 else (rim[-1],top,V((C.x,C.y,C.z-.34))),'leaf')
    with g.on(kind='thin'): g.chain([(C.x,C.y-.02,C.z),(C.x+.05,C.y-.05,C.z+.30),(C.x+.08,C.y-.22,C.z+.46)],[.06,.05,.02],'pink',6); frond(g,0,.52,0,6,.5,.3,'leaf',.4); g.chain([(.2,.5,.1),(.44,.85,.2),(.42,1.05,.28)],[.05,.045,.03],'leaf',5); g.ball((.42,1.12,.30),.10,'leaf2',7,5); [g.spike((.42+.05*cos(a),1.19,.30+.05*sin(a)),(.42+.08*cos(a),1.27,.30+.08*sin(a)),.012,'white',3) for a in(0,1.5,3,4.5)]; b(g,-.18,.12,.50,.62,.34,.44,'leather'); b(g,-.20,.14,.505,.53,.33,.48,'leather')   # la chaussure du jardinier
@piece('tombe','Tombe','manoir',True)
def grave(g,w=1.2,h=1.2,d=.4,n=0):
    s=('epi0','epi1','epi2','epi3','epi4')[n%5]; q=h; k=n%3
    b(g,-w/2,w/2,0,.10,-d/2,d/2,'tomb','B')
    if k==0: P=[(-w/2+.05,.10),(w/2-.05,.10),(w/2-.05,q-.35)]+[((w/2-.05)*cos(a),q-.35+.35*sin(a)) for a in(.4,.8,1.2,1.57,1.94,2.34,2.74)]+[(-w/2+.05,q-.35)]
    elif k==1: P=[(-w/2+.05,.10),(w/2-.05,.10),(w/2-.05,q-.22),(0,q),(-w/2+.05,q-.22)]
    else: P=[(-w/2+.05,.10),(w/2-.05,.10),(w/2-.05,q-.18),(w/2-.18,q-.02),(-w/2+.18,q-.02),(-w/2+.05,q-.18)]
    g.slab([(x,y,d/2-.08) for x,y in P],d-.16,'tomb'); note(g,s,0,.18,d/2-.08,.74); [b(g,x-.05,x+.05,.08,.1,0,.2,'moss') for x in()]
    with g.on(kind='thin'): frond(g,-w/2+.1,0,d/2+.06,5,.18,.22,'grass'); frond(g,w/2-.06,0,d/2+.04,5,.16,.26,'grass',1); n%2==0 and candle(g,.42,.10,d/2-.04,.12,.6,.03,'red')
@piece('terre-tombe','Terre fraîchement retournée','manoir')
def mound(g,l=1.7,w=.95,n=0):
    for i in range(3): r=1-i*.28; g.lathe((0,i*.045,0),[(w/2*r,0),(w/2*r*.82,.05)],'soil',9,caps=(0,1)) if 0 else b(g,-w/2*r,w/2*r,i*.035,i*.035+.035,-l/2*r,l/2*r,'soil','B')
    with g.on(kind='thin'): n==2 and [g.chain([(.05,.08,-.2),(.06,.32,-.18),(.05,.42,-.16)],[.045,.04,.045],'skin',6),*[g.chain([(.05+a*.026,.41,-.16),(.05+a*.04,.53,-.13)],[.014,.009],'skin',4) for a in(-1.4,-.4,.5,1.4)]]
@piece('lampadaire','Lampadaire de la cour','manoir',True)
def lamppost(g,w=.4,h=3.2,d=.4,n=0):
    g.lathe((0,0,0),[(.20,0),(.20,.10),(.12,.16),(.10,.5),(.055,.6),(.045,h-.75),(.10,h-.66)],'iron',8); g.lathe((0,h-.62,0),[(.10,0),(.17,.40)],'glass',6,caps=(0,0)) if 0 else None
    with g.on(glow=(1.9,1.25,.55)): g.lathe((0,h-.62,0),[(.09,0),(.16,.40)],'lampo',6,caps=(0,0))
    [g.bar((.095*cos(a),h-.63,-.095*sin(a)),(.168*cos(a),h-.21,-.168*sin(a)),.010,'iron',3) for a in [2*pi*i/6 for i in range(6)]]; g.lathe((0,h-.22,0),[(.20,0),(.19,.03),(.05,.15),(.02,.22)],'iron',6,caps=(1,0)); lamp(g,0,h-.45,0,2.1,AMBER)
@piece('arbre-mort','Arbre mort','manoir',True)
def deadtree(g,w=.6,h=4,d=.6,n=0):
    q=random.Random(n*7+5); g.chain([(0,-.1,0),(.05,.5,.03),(-.04,1.4,.0),(.10,2.4,.06),(.02,3.2,.0),(.15,h+.5,.1)],[.30,.23,.20,.16,.12,.03],'bark',8); [g.chain([(0,.25,0),(.32*cos(a),.06,.32*sin(a)),(.50*cos(a),-.06,.50*sin(a))],[.12,.08,.03],'bark',5) for a in(.3,1.6,3.0,4.4,5.4)]
    for i in range(6):
        a=i*2.1+q.random(); y=2.0+i*.36; l=1.5-.12*i; c,s=cos(a),sin(a); P=[(.03,y,.03),(c*l*.45,y+.35,s*l*.45),(c*l*.8,y+.35+.2*q.random(),s*l*.8),(c*l*1.15,y+.8,s*l*1.15)]; g.chain(P,[.09,.06,.04,.01],'bark',5)
        with g.on(kind='thin'): g.chain([P[1],(P[1][0]+.3*cos(a+1),y+.8,P[1][2]+.3*sin(a+1)),(P[1][0]+.5*cos(a+.8),y+1.15,P[1][2]+.5*sin(a+.8))],[.035,.025,.008],'bark',4); g.chain([P[2],(P[2][0]+.3*cos(a-1),y+.55,P[2][2]+.3*sin(a-1))],[.025,.006],'bark',4)
    b(g,-.075,.075,1.45,1.62,.17,.20,'black') if n%2 else [g.ball((s*.09,1.6,.19),.05,'black',6,4) for s in(-1,1)]
    n%2==0 and g.ball((0,1.33,.21),.07,'black',7,5,1.4)
@piece('statue','Statue sans tête','manoir',True)
def headless(g,w=.8,h=2.3,d=.8,n=0):
    """elle porte sa tete sous le bras, et ne l'a pas volee"""
    b(g,-w/2,w/2,0,.14,-d/2,d/2,'tomb','B'); b(g,-w/2+.08,w/2-.08,.14,.62,-d/2+.08,d/2-.08,'limed','B'); b(g,-w/2+.02,w/2-.02,.62,.70,-d/2+.02,d/2-.02,'tomb'); g.lathe((0,.70,0),[(.30,0),(.27,.3),(.17,.85),(.24,1.18),(.20,1.38),(.08,1.46),(.08,1.55)],'tomb',9,cap='red'); g.chain([(.22,2.02,0),(.36,1.75,.05),(.22,1.55,.22)],[.08,.07,.05],'tomb',6); g.ball((.20,1.68,.25),.13,'tomb',8,6,1.15); [b(g,.20+s*.045-.018,.20+s*.045+.018,1.70,1.72,.36,.385,'black') for s in(-1,1)]; b(g,.155,.245,1.61,1.62,.355,.375,'black'); g.chain([(-.22,2.02,0),(-.34,1.72,.02),(-.30,1.45,.12)],[.08,.07,.05],'tomb',6)
@piece('niche','Niche de Médor','manoir',True)
def kennel(g,w=1.8,h=1.6,d=1.5,n=0):
    b(g,-w/2+.06,w/2-.06,0,1.0,-d/2+.06,d/2-.06,'plankd','B'); g.fan([(-w/2+.06,1.0,d/2-.06),(w/2-.06,1.0,d/2-.06),(0,h-.08,d/2-.06)],'plankd'); g.fan([(w/2-.06,1.0,-d/2+.06),(-w/2+.06,1.0,-d/2+.06),(0,h-.08,-d/2+.06)],'plankd'); [g.slab([(s*(w/2),.94,d/2),(s*(w/2),.94,-d/2),(0,h-.02,-d/2),(0,h-.02,d/2)][::s],.06,'slate') for s in(-1,1)]; arch(g,-.42,.42,0,.92,d/2-.04,'woodd',.08,5,False); g.fan([(.42*cos(a),.5+.42*sin(a),d/2-.05) for a in [pi*i/8 for i in range(9)]]+[(-.42,.0,d/2-.05),(.42,.0,d/2-.05)],'black'); note(g,'medor',0,1.06,d/2-.06,.24)
    with g.on(fire=.8): [g.ball((s*.13,.50,d/2-.05),.045,'lampr',6,4) for s in(-1,1)]
    with g.on(kind='thin'): [g.lathe((x,0,d/2+.25),[(.16,0),(.13,.09)],'red',9,cap='bone') for x in(.95,)]; [g.chain([(x,.03,z),(x+.25,.03,z+.08)],[.025,.025],'bone',5) for x,z in((-.7,d/2+.3),(-.35,d/2+.5))]; g.chain([(.5,.02,d/2+.0),(.7,.02,d/2+.3),(.3,.02,d/2+.6),(-.2,.02,d/2+.55)],.018,'iron',4)
@piece('puits','Puits','manoir',True)
def well(g,w=1.7,h=1.0,d=1.7,n=0):
    r=w/2; g.lathe((0,0,0),[(r,0),(r*.98,h-.12)],'limed',12,caps=(0,0)); g.lathe((0,h-.12,0),[(r*1.03,0),(r*1.03,.12),(r*.70,.12),(r*.70,-.3)],'lime',12,caps=(0,1),cap='black'); [b(g,s*(r-.12)-.06,s*(r-.12)+.06,h,2.3,-.06,.06,'woodd','B') for s in(-1,1)]; g.lathe((-r+.1,1.75,0),[(.07,0),(.07,w-.2)],'wood',8,'x'); g.lathe((-.15,1.75,0),[(.10,0),(.10,.3)],'rope',8,'x'); g.bar((0,1.7,.08),(0,1.32,.08),.012,'rope',3); g.lathe((0,1.05,.08),[(.12,0),(.15,.26)],'wood',9,caps=(1,0)); [g.slab([(-r-.05,2.2,s*.75),(r+.05,2.2,s*.75),(r+.05,2.68,0),(-r-.05,2.68,0)][::s],.06,'slate') for s in(-1,1)]
    with g.on(kind='thin'): [g.chain([(x,h+.0,z),(x*1.05,h+.09,z*1.05),(x*1.12,h-.05,z*1.12)],.022,'skin',4) for x,z in((.62,.32),(.55,.42),(.67,.20),(.47,.50))]   # quelqu'un remonte
