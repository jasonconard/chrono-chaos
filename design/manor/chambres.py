"""Les meubles de l'etage : cinq chambres, la salle de bains, la lingerie, l'observatoire et la salle aux horloges."""
from outils import *
from outils import bx as b
from salons import skull,chair,web
def drawers(g,x0,x1,y0,y1,z,m,rows=3,cols=2,knob='brass'):
    """des tiroirs sur une face tournee vers +z"""
    for i in range(cols):
        for j in range(rows):
            a,c=x0+(x1-x0)*i/cols+.015,x0+(x1-x0)*(i+1)/cols-.015; e,f=y0+(y1-y0)*j/rows+.015,y0+(y1-y0)*(j+1)/rows-.015; b(g,a,c,e,f,z-.03,z,m,'N')
            for q in((.25,.75) if c-a>.6 else (.5,)): g.ball((a+(c-a)*q,(e+f)/2,z+.01),.02,knob,5,4)
@piece('armoire','Armoire','manoir',True)
def wardrobe(g,w=1.9,h=2.2,d=.6,n=0):
    m=('woodd','wood','panel2','woodl')[n%4]; b(g,-w/2,w/2,0,.12,-d/2,d/2-.02,m,'B'); b(g,-w/2+.03,w/2-.03,.12,h-.14,-d/2,d/2-.04,m,'B'); b(g,-w/2,w/2,h-.14,h-.04,-d/2,d/2,m); g.slab([(-w*.32,h-.04,d/2-.03),(w*.32,h-.04,d/2-.03),(w*.18,h,d/2-.03),(-w*.18,h,d/2-.03)],.05,'brass')
    for s in(-1,1):
        x0,x1=(-w/2+.06,-.012) if s<0 else (.012,w/2-.06)
        if n%4==3 and s>0:   # entrouverte : on ne voit que des yeux
            b(g,x0,x1,.18,h-.18,d/2-.05,d/2-.035,'black','N'); [g.ball((x0+.22+k*.13,1.35,d/2-.03),.035,'white',6,4) for k in(0,1)]; [g.ball((x0+.22+k*.13,1.35,d/2-.002),.015,'red',5,3) for k in(0,1)]; b(g,x1-.05,x1,.16,h-.16,d/2-.04,d/2,m); continue
        b(g,x0,x1,.16,h-.16,d/2-.05,d/2-.01,m,'N'); (g.quad((x0+.07,.5,d/2-.004),(x1-.07,.5,d/2-.004),(x1-.07,h-.28,d/2-.004),(x0+.07,h-.28,d/2-.004),'mirror') if n%4==1 else (b(g,x0+.07,x1-.07,.9,h-.28,d/2-.02,d/2,'panel','N'),b(g,x0+.07,x1-.07,.26,.78,d/2-.02,d/2,'panel','N'))); g.ball((-.06*-s,1.05,d/2),.025,'brass',6,4)
    with g.on(kind='thin'): b(g,-w*.3,w*.05,h-.04,h+.16,-d/2+.05,d/2-.12,'leather'); b(g,-w*.3-.0,w*.05,h+.04,h+.06,-d/2+.045,d/2-.115,'brass')
@piece('lit-baldaquin','Lit à baldaquin','manoir',True)
def fourposter(g,w=2.2,h=2.2,d=2.25,n=0):
    """la tete au nord"""
    legs(g,w,d,.3,.05,'woodd',.08); b(g,-w/2+.03,w/2-.03,.25,.38,-d/2+.03,d/2-.03,'woodd'); cushion(g,-w/2+.07,w/2-.07,.38,.62,-d/2+.08,d/2-.06,'cloth',.06); b(g,-w/2+.04,w/2-.04,.40,.645,-d/2+.62,d/2-.03,'quilt'); [cushion(g,s*w*.22-.33,s*w*.22+.33,.60,.78,-d/2+.10,-d/2+.48,'lace',.07) for s in(-1,1)]
    b(g,-w/2+.06,w/2-.06,.38,1.35,-d/2,-d/2+.07,'panel2'); [g.lathe((x,0,z),[(.06,0),(.04,.2),(.055,.6),(.03,.8),(.04,1.6),(.05,h-.1)],'woodd',7,caps=(0,0)) for x in(-w/2+.05,w/2-.05) for z in(-d/2+.05,d/2-.05)]; b(g,-w/2,w/2,h-.12,h-.06,-d/2,d/2,'woodd'); b(g,-w/2,w/2,h-.06,h,-d/2,d/2,'velb')
    k=11; [(g.fan([(-w/2+w*i/k,h-.10,z+.012*s),(-w/2+w*i/k,h-.30-.06*(i%2),z+.012*s)] [::1]+[(-w/2+w*(i+1)/k,h-.30-.06*((i+1)%2),z+.012*s),(-w/2+w*(i+1)/k,h-.10,z+.012*s)],'velb'),g.fan([(-w/2+w*(i+1)/k,h-.10,z+.010*s),(-w/2+w*(i+1)/k,h-.30-.06*((i+1)%2),z+.010*s),(-w/2+w*i/k,h-.30-.06*(i%2),z+.010*s),(-w/2+w*i/k,h-.10,z+.010*s)],'velb')) for i in range(k) for z,s in((d/2,1),)]
    for x,s in((-w/2+.09,1),(w/2-.09,-1)):
        curtain(g,x,.10,h-.12,d/2-.04,.26,'velb',s,.05,3); curtain(g,x,.10,h-.12,-d/2+.12,.34,'velb',s,.04,3)
    with g.on(kind='thin'): g.ball((.12,.70,.15),.09,'fur',7,5); g.ball((.12,.80,.21),.06,'fur',6,4); [g.ball((.12+s*.045,.86,.20),.022,'fur',5,3) for s in(-1,1)]; [g.ball((.12+s*.025,.81,.262),.010,'black',4,3) for s in(-1,1)]
@piece('coiffeuse','Coiffeuse','manoir',True)
def vanity(g,w=1.5,h=.8,d=.6,n=0):
    m=('white','pink')[n%2]; b(g,-w/2,w/2,h-.06,h,-d/2,d/2,'marble'); [b(g,a,c,.0,h-.06,-d/2+.02,d/2-.03,m,'BT') for a,c in((-w/2+.03,-w*.2),(w*.2,w/2-.03))]; [drawers(g,a,c,.10,h-.08,d/2-.02,m,3,1,'gold') for a,c in((-w/2+.05,-w*.21),(w*.21,w/2-.05))]; b(g,-w*.2,w*.2,h-.2,h-.06,-d/2+.02,d/2-.08,m); b(g,-w*.2,w*.2,0,h-.2,-d/2+.02,-d/2+.05,m); g.lathe((0,0,.02),[(.15,0),(.03,.03),(.03,.36),(.19,.38),(.19,.45)],'velr',9,caps=(0,1))
    with g.on(kind='thin'):
        P=[(.36*cos(a),h+.48+.44*sin(a),-d/2+.06) for a in [2*pi*i/14 for i in range(14)]]; g.fan(P,'mirror'); g.chain(P+P[:1],.03,'gold',5,False); [g.lathe((x,h,z),[(.03,0),(.035,.06),(.012,.09),(.018,.12)],c,6) for x,z,c in((-.5,.0,'velp'),(-.4,.1,'teal'),(-.56,.14,'pink'),(.5,.05,'gold'))]; candlestick(g,.44,h,-.1,1,.6); web(g,(.33,h+.65,-d/2+.10),(.62,h+.02,-d/2+.1),(.45,h+.02,.05))
@piece('malle','Malle','manoir',True)
def trunk(g,w=1.4,h=.55,d=.8,n=0):
    b(g,-w/2,w/2,0,h*.62,-d/2,d/2,'leather','B'); r=[(-d/2,h*.62),(-d/2+.05,h*.86),(-d*.2,h),(d*.2,h),(d/2-.05,h*.86),(d/2,h*.62)]; [g.quad((w/2,a[1],a[0]),(-w/2,a[1],a[0]),(-w/2,c[1],c[0]),(w/2,c[1],c[0]),'leather') if 0 else g.quad((-w/2,c[1],c[0]),(w/2,c[1],c[0]),(w/2,a[1],a[0]),(-w/2,a[1],a[0]),'leather') for a,c in zip(r,r[1:])]; g.fan([(w/2,y,z) for z,y in r[::-1]],'leather'); g.fan([(-w/2,y,z) for z,y in r],'leather')
    for x in(-w*.34,w*.34): b(g,x-.04,x+.04,0,h*.62,-d/2-.0,d/2+.012,'brass','BN'); [g.quad((x-.04,c[1]+.012,c[0]),(x+.04,c[1]+.012,c[0]),(x+.04,a[1]+.012,a[0]),(x-.04,a[1]+.012,a[0]),'brass') for a,c in zip(r,r[1:])]
    b(g,-.07,.07,h*.46,h*.70,d/2,d/2+.03,'brass'); b(g,-w/2-.0,w/2,h*.58,h*.62,-d/2,d/2+.008,'woodd','TBN')
    if n%2: g.chain([(.32,h*.60,d/2),(.34,h*.50,d/2+.05),(.33,h*.34,d/2+.06)],[.035,.03,.012],'velp',5)
@piece('lit-rond','Lit rond 1960','manoir',True)
def roundbed(g,w=2.5,h=.55,d=2.45,n=0):
    """la tete au nord ; un lit de vedette, et ses coussins"""
    r=min(w,d)/2; g.lathe((0,0,0),[(r*.86,0),(r*.86,.12)],'black',20,caps=(0,0)); g.lathe((0,.12,0),[(r*.96,0),(r,.05),(r,.30),(r*.95,.36)],'velr',20,caps=(1,0)); g.lathe((0,.46,0),[(r*.95,.0),(r*.92,.07),(r*.55,.09)],'pink',20,caps=(0,1)); R_=[(r*1.0*cos(a),r*-1.0*sin(a)) for a in [pi*(.12+.76*i/9) for i in range(10)]]
    for p,q in zip(R_,R_[1:]): k=1.0; j=.88; g.quad((p[0]*j,.4,p[1]*j),(p[0]*j,.4,p[1]*j),(q[0]*j,.95,q[1]*j),(p[0]*j,.95,p[1]*j),'velr') if 0 else (g.slab([(q[0]*j,.40,q[1]*j),(p[0]*j,.40,p[1]*j),(p[0]*j,.98,p[1]*j),(q[0]*j,.98,q[1]*j)][::-1],.12,'velr'))
    with g.on(kind='thin'):
        [cushion(g,x-.22,x+.22,.55,.78,z-.10,z+.10,m,.08) for x,z,m in((-.45,-.62,'orange'),(.05,-.72,'pink'),(.52,-.60,'velp'))]; b(g,-.10,.10,.55,.60,.28,.44,'red'); g.chain([(-.12,.63,.36),(0,.66,.36),(.12,.63,.36)],[.03,.018,.03],'red',6)
@piece('meridienne','Méridienne','manoir',True)
def chaise(g,w=1.9,h=.8,d=.9,n=0):
    cushion(g,-w/2+.05,w/2,.22,.44,-d/2+.05,d/2,'velg',.05); b(g,-w/2+.08,w/2-.05,.14,.22,-d/2+.08,d/2-.05,'gold',''); g.lathe((-w/2+.14,h-.16,-d/2+.05),[(.14,0),(.14,d-.05)],'velg',9,'z'); b(g,-w/2,-w/2+.14,.22,h-.14,-d/2+.05,d/2,'velg'); g.slab([(-w/2+.05,.40,-d/2+.10),(w*.18,.40,-d/2+.10),(w*.18,.52,-d/2+.10),(-w/2+.05,h-.05,-d/2+.10)],.10,'velg'); [g.lathe((x,0,z),[(.015,0),(.04,.14)],'gold',6,caps=(0,0)) for x in(-w/2+.14,w/2-.12) for z in(-d/2+.14,d/2-.10)]
    with g.on(kind='thin'): g.quad((.15,.448,d/2-.02),(.75,.448,d/2-.02),(.75,.448,-d/2+.1),(.15,.448,-d/2+.1),'plaid'); g.quad((.15,.18,d/2+.012),(.75,.20,d/2+.012),(.75,.448,d/2+.012),(.15,.448,d/2+.012),'plaid')
@piece('television','Téléviseur 1960','manoir',True)
def telly(g,w=1.0,h=1.05,d=.65,n=0):
    [g.bar((x,0,z),(x*.86,.36,z*.8),.022,'woodd',5) for x in(-w/2+.05,w/2-.05) for z in(-d/2+.06,d/2-.06)]; b(g,-w/2,w/2,.34,h,-d/2,d/2-.02,'wood'); b(g,-w/2+.04,w/2-.04,.38,h-.04,d/2-.02,d/2,'cream','N'); b(g,-w/2+.07,w*.22,.44,h-.10,d/2,d/2+.012,'black','N')
    with g.on(glow=(.75,.95,1.15)): g.sign((-w/2+.10,.47,d/2+.018),(w*.22-.03,.47,d/2+.018),(w*.22-.03,h-.13,d/2+.018),(-w/2+.10,h-.13,d/2+.018),'tv')
    [g.lathe((w*.36,y,d/2),[(.055,0),(.05,.03)],'brass',9,'z') for y in(h-.2,h-.36)]; [b(g,w*.27,w*.45,.46+i*.04,.475+i*.04,d/2,d/2+.008,'black','N') for i in range(4)]; lamp(g,-.1,.75,d/2+.3,.55,COLD)
    with g.on(kind='thin'): [g.bar((0,h,0),(s*.34,h+.48,-.05),.008,'chrome',3) for s in(-1,1)]; g.ball((0,h+.02,0),.06,'black',6,4)
@piece('lit','Lit en fer','manoir',True)
def ironbed(g,w=2.0,h=.6,d=2.25,n=0):
    for z,q in((-d/2+.05,1.25),(d/2-.05,.85)):
        [g.bar((s*(w/2-.05),0,z),(s*(w/2-.05),q-.1,z),.03,'black',6) for s in(-1,1)]; [g.ball((s*(w/2-.05),q-.06,z),.05,'brass',6,4) for s in(-1,1)]; g.chain([(-w/2+.05,q-.12,z),(-w*.25,q,z),(0,q+.05,z),(w*.25,q,z),(w/2-.05,q-.12,z)],.022,'black',5,False); [g.bar((-w/2+.05+i*(w-.1)/7,.3,z),(-w/2+.05+i*(w-.1)/7,q-.06,z),.011,'black',3) for i in range(1,7)]
    b(g,-w/2+.04,w/2-.04,.24,.34,-d/2+.06,d/2-.06,'iron'); cushion(g,-w/2+.05,w/2-.05,.34,.56,-d/2+.08,d/2-.08,'cloth',.05); b(g,-w/2+.02,w/2-.02,.30,.60,-d/2+.62,d/2-.05,'quilt2'); [cushion(g,s*w*.23-.34,s*w*.23+.34,.54,.72,-d/2+.10,-d/2+.46,'lace',.06) for s in(-1,1)]
    with g.on(kind='thin'): [g.chain([(x,.0,z),(x*.94,.36,z),(x*.6,.66,z*.98)],.018,'ivy',4) for x,z in((-w/2+.02,.7),(-w/2+.02,.2),(w/2-.02,.45))]; [g.ball((x,.64,z),.05,'leaf2',5,4) for x,z in((-.5,.6),(-.42,.2),(.5,.44))]
def pot(g,x,y,z,r=.12,h=.2,m='terra'): g.lathe((x,y,z),[(r*.72,0),(r*.95,h*.8),(r*1.08,h*.82),(r*1.08,h)],m,8,cap='soil')
def frond(g,x,y,z,n=6,l=.5,rise=.5,m='leaf',t=0):
    for i in range(n):
        a=t+2*pi*i/n; c,s=cos(a),sin(a); P=[V((x,y,z)),V((x+c*l*.45,y+rise,z+s*l*.45)),V((x+c*l,y+rise*.55,z+s*l))]; w=V((-s,0,c))*l*.17
        for F in([P[0]-w*.3,P[1]-w,P[1]+w,P[0]+w*.3],[P[1]-w,P[2],P[1]+w]): g.fan(F,m); g.fan(F[::-1],m)
@piece('table-botanique','Table du botaniste','manoir',True)
def botany(g,w=2.2,h=.85,d=1.25,n=0):
    b(g,-w/2,w/2,h-.07,h,-d/2,d/2,'woodl'); legs(g,w,d,h-.07,.035,'wood',.08); b(g,-w/2+.1,w/2-.1,.72,h-.07,-d/2+.06,d/2-.06,'wood','T')
    with g.on(kind='thin'):
        for x,z,m,k in((-.75,-.2,'leaf',.34),(-.3,-.32,'leaf2',.30),(.75,-.25,'leaf',.38),(.3,-.35,'ivy',.26)): pot(g,x,h,z); frond(g,x,h+.18,z,6,k,.3,m,x)
        b(g,-.35,.10,h,h+.012,.10,.45,'paper','B'); g.lathe((.35,h,.25),[(.06,0),(.07,.12),(.03,.16),(.03,.22)],'glass',7,cap='liquid'); g.lathe((.6,h,.2),[(.05,0),(.05,.10)],'brass',7); candle(g,-.6,h,.35,.14,.7); g.chain([(.75,h+.15,-.25),(.95,h+.05,.1),(1.0,h-.25,.3)],.012,'ivy',4)
@piece('plante-geante','Plante d\'intérieur trop nourrie','manoir',True)
def bigplant(g,w=1.0,h=1.9,d=1.0,n=0):
    g.lathe((0,0,0),[(w*.34,0),(w*.46,.42),(w*.49,.44),(w*.49,.55)],'teal',10,cap='soil'); g.chain([(0,.5,0),(.05,.9,.03),(-.04,h*.66,0)],[.08,.06,.05],'bark',6)
    with g.on(kind='thin'): frond(g,-.02,1.05,0,7,.66,.6,'leaf',.3); frond(g,-.04,1.3,0,6,.5,.55,'leaf',.9); frond(g,0,.6,0,7,.55,.35,'leaf',0); g.ball((-.04,h*.72,.05),.13,'leaf2',8,5); b(g,-.13,.05,h*.70,h*.715,.10,.19,'white'); b(g,-.09,.09,.62,.72,.44,.46,'paper')
@piece('lit-cercueil','Lit du maître','manoir',True)
def coffinbed(g,w=2.5,h=.8,d=2.35,n=0):
    """un cercueil a deux places, capitonne ; la tete au nord"""
    P=[(-w*.30,d/2),(w*.30,d/2),(w/2,-d*.18),(w*.34,-d/2),(-w*.34,-d/2),(-w/2,-d*.18)]; I=[(x*.86,z*.88) for x,z in P]; n_=len(P)
    for i in range(n_): p,q=P[i],P[(i+1)%n_]; a,c=I[i],I[(i+1)%n_]; g.quad((p[0]*.94,0,p[1]*.94),(q[0]*.94,0,q[1]*.94),(q[0],h-.06,q[1]),(p[0],h-.06,p[1]),'woodd'); g.quad((p[0],h-.06,p[1]),(q[0],h-.06,q[1]),(q[0],h,q[1]),(p[0],h,p[1]),'gold'); g.quad((p[0],h,p[1]),(q[0],h,q[1]),(c[0],h,c[1]),(a[0],h,a[1]),'woodd'); g.quad((c[0],h-.30,c[1]),(a[0],h-.30,a[1]),(a[0],h,a[1]),(c[0],h,c[1]),'velr')
    g.fan([(x,h-.30,z) for x,z in I],'velr'); [cushion(g,s*.45-.34,s*.45+.34,h-.30,h-.08,-d*.40,-d*.24,'lace',.06) for s in(-1,1)]; g.slab([(-w*.40,h-.18,d*.40),(w*.40,h-.18,d*.40)][:0] or [(-w*.28,h-.14,d*.40),(w*.28,h-.14,d*.40),(w*.40,h-.14,-d*.12),(-w*.40,h-.14,-d*.12)],.08,'velp'); [g.bar((s*w*.44,h*.45,-.35),(s*w*.40,h*.45,.35),.022,'brass',5) for s in(-1,1)]
    # le couvercle, dresse contre le mur
    Q=[(-w*.30,.0),(w*.30,0),(w*.46,1.35),(w*.32,2.0),(-w*.32,2.0),(-w*.46,1.35)]; g.slab([(x,h*.55+y,-d/2+.10) for x,y in Q],.09,'woodd'); g.fan([(x*.86,h*.55+.08+y*.92,-d/2+.112) for x,y in Q],'velr'); g.bar((0,h*.55+.9,-d/2+.13),(0,h*.55+1.6,-d/2+.13),.03,'gold'); g.bar((-.18,h*.55+1.36,-d/2+.13),(.18,h*.55+1.36,-d/2+.13),.03,'gold')
@piece('rocking-chair','Rocking-chair','manoir',True)
def rocker(g,w=.9,h=1.2,d=1.2,n=0):
    """le jeu le balance : tout tient dans un seul morceau"""
    m='wood'; [g.chain([(s*(w/2-.10),.16,-d/2+.02),(s*(w/2-.10),.045,-d*.25),(s*(w/2-.10),.02,0),(s*(w/2-.10),.045,d*.25),(s*(w/2-.10),.14,d/2-.02)],.026,m,5) for s in(-1,1)]; [g.bar((s*(w/2-.10),.05,z),(s*(w/2-.12),.44,z*.9),.022,m,5) for s in(-1,1) for z in(-.26,.28)]; b(g,-w/2+.06,w/2-.06,.42,.46,-.28,.32,'wicker')
    [g.bar((s*(w/2-.10),.44,-.27),(s*(w/2-.12),h-.04,-.46),.024,m,5) for s in(-1,1)]; [g.bar((-w/2+.18+i*(w-.36)/4,.46,-.27),(-w/2+.18+i*(w-.36)/4,h-.10,-.45),.012,m,4) for i in range(5)]; b(g,-w/2+.08,w/2-.08,h-.14,h,-.485,-.445,m); [(g.bar((s*(w/2-.07),.70,-.36),(s*(w/2-.07),.68,.30),.022,m,5),g.bar((s*(w/2-.08),.45,.26),(s*(w/2-.07),.68,.28),.018,m,5)) for s in(-1,1)]
    g.quad((-.27,.475,.30),(.27,.475,.30),(.27,.475,-.22),(-.27,.475,-.22),'plaid'); g.quad((-.27,.18,.335),(.27,.22,.335),(.27,.475,.33),(-.27,.475,.33),'plaid'); g.lathe((.05,.48,-.05),[(.11,0),(.13,.05),(.02,.10)],'red',7) if 0 else (g.ball((.05,.55,-.02),.08,'red',7,5),[g.bar((.05,.55,-.02),(.05+s*.15,.68,.10),.007,'chrome',3) for s in(-1,1)])
@piece('secretaire','Secrétaire','manoir',True)
def writing(g,w=1.6,h=1.3,d=.6,n=0):
    b(g,-w/2,w/2,0,.78,-d/2,d/2-.06,'woodd','B'); drawers(g,-w/2+.04,w/2-.04,.10,.72,d/2-.03,'wood',2,2); b(g,-w/2,w/2,.76,.80,-d/2,d/2,'woodd'); b(g,-w/2,w/2,.80,h,-d/2,-d/2+.28,'panel','B'); [b(g,-w/2+.05+i*(w-.1)/5,-w/2+.05+(i+1)*(w-.1)/5-.03,.92,1.20,-d/2+.27,-d/2+.295,'black' if i%2 else 'wood','N') for i in range(5)]
    with g.on(kind='thin'): b(g,-.22,.12,.80,.812,-.0,.22,'paper'); g.lathe((.3,.80,.1),[(.035,0),(.04,.04),(.02,.06)],'black',6); g.spike((.3,.85,.1),(.4,1.14,.04),.012,'feather',4); candle(g,-.6,.80,.08,.16,.7); g.chain([(-.02,h,-.2),(0,h+.12,-.2)],[.10,.08],'bone',7); g.ball((.45,h+.09,-.18),.09,'black',7,5); g.ball((.45,h+.20,-.13),.06,'black',6,4); g.spike((.45,h+.20,-.08),(.45,h+.18,.02),.02,'orange',4)
@piece('lit-enfant','Lit d\'enfant','manoir',True)
def kidbed(g,w=1.2,h=.6,d=2.1,n=0):
    b(g,-w/2,w/2,.0,.95,-d/2,-d/2+.06,'blue'); b(g,-w/2,w/2,0,h,d/2-.06,d/2,'blue'); [b(g,s*(w/2-.03)-.03,s*(w/2-.03)+.03,.18,.36,-d/2,d/2,'blue') for s in(-1,1)]; cushion(g,-w/2+.04,w/2-.04,.24,.48,-d/2+.06,d/2-.06,'cloth'); b(g,-w/2+.02,w/2-.02,.30,.52,-d/2+.6,d/2-.05,'quilt'); cushion(g,-.32,.32,.46,.62,-d/2+.1,-d/2+.42,'lace'); g.fan([(-.12,.62,-d/2+.065),(.12,.62,-d/2+.065),(.18,.86,-d/2+.065),(0,.80,-d/2+.065),(-.18,.86,-d/2+.065)],'mustardp')
    with g.on(kind='thin'):   # ce qui vit dessous
        g.chain([(w/2-.05,.05,.3),(w/2+.05,.03,.35),(w/2+.10,.03,.46)],[.05,.045,.015],'velp',5); g.ball((-.12,.62,-.05),.10,'teal',7,5); g.ball((-.12,.76,-.05),.08,'teal',7,5); [g.ball((-.12+s*.03,.78,.022),.014,'white',4,3) for s in(-1,0,1)]
@piece('maison-poupee','Maison de poupée','manoir',True)
def dollhouse(g,w=1.6,h=1.35,d=1.0,n=0):
    """la villa elle-meme, en petit"""
    b(g,-w/2,w/2,0,.30,-d/2,d/2,'wood','B'); a=.30; b(g,-w/2+.10,w/2-.10,a,a+.55,-d/2+.10,d/2-.16,'brick','B'); b(g,-.22,.22,a,a+.72,-d/2+.08,d/2-.10,'lime','B')
    for x0,x1,y,q in((-w/2+.06,-.22,a+.55,.24),(.22,w/2-.06,a+.55,.24),(-.27,.27,a+.72,.30)):
        z0,z1,m=-d/2+.05,d/2-.08,(x0+x1)/2; g.quad((x0,y,z1),(x1,y,z1),(m+.03,y+q,0),(m-.03,y+q,0),'slate'); g.quad((x1,y,z0),(x0,y,z0),(m-.03,y+q,0),(m+.03,y+q,0),'slate'); g.quad((x0,y,z0),(x0,y,z1),(m-.03,y+q,0),(m-.03,y+q,0),'slate') if 0 else (g.fan([(x0,y,z0),(x0,y,z1),(m-.03,y+q,0)],'slate'),g.fan([(x1,y,z1),(x1,y,z0),(m+.03,y+q,0)],'slate'))
    with g.on(fire=.9): [b(g,x-.05,x+.05,a+y,a+y+.14,d/2-.17,d/2-.150,'litw','N') for x in(-.55,-.36,.36,.55) for y in(.08,.33)]
    b(g,-.07,.07,a,a+.22,d/2-.10,d/2-.09,'woodd','N'); g.lathe((0,a+.48,d/2-.10),[(.09,0),(.09,.01)],'gold',9,'z'); lamp(g,0,a+.35,d/2+.2,.25,AMBER)
@piece('cheval-bascule','Cheval à bascule','manoir',True)
def horse(g,w=1.2,h=1.1,d=.7,n=0):
    """il avance vers l'est (+x)"""
    m='white'; [g.chain([(-w/2+.02,.18,s*(d/2-.10)),(-w*.25,.05,s*(d/2-.10)),(0,.025,s*(d/2-.10)),(w*.25,.05,s*(d/2-.10)),(w/2-.02,.18,s*(d/2-.10))],.03,'red',5) for s in(-1,1)]; [g.bar((x,.08,-d/2+.1),(x,.08,d/2-.1),.02,'red') for x in(-.3,.3)]
    g.chain([(-.34,.60,0),(-.1,.58,0),(.16,.60,0),(.32,.68,0)],[.12,.16,.16,.12],m,8); g.chain([(.28,.68,0),(.40,.88,0),(.44,.98,0)],[.12,.09,.08],m,7); g.chain([(.40,.98,0),(.52,.92,0),(.59,.84,0)],[.085,.075,.05],m,7); [g.spike((.40,1.02,s*.04),(.39,1.10,s*.05),.025,m) for s in(-1,1)]; [g.bar((x,.55,s*.08),(x*1.05,.08,s*(d/2-.12)),.03,m,5) for x in(-.28,.28) for s in(-1,1)]
    g.chain([(.34,1.04,0),(.25,.90,0),(.18,.72,0)],[.05,.06,.03],'black',5); g.chain([(-.42,.66,0),(-.52,.52,0),(-.52,.32,0)],[.05,.045,.01],'black',5); b(g,-.14,.12,.70,.78,-.14,.14,'red'); [g.ball((.47,.98,s*.07),.02,'red',5,3) for s in(-1,1)]
@piece('baignoire','Baignoire sabot','manoir',True)
def bathtub(g,w=2.0,h=.65,d=.95,n=0):
    [g.ball((x,.06,z),.06,'brass',6,4) for x in(-w/2+.25,w/2-.25) for z in(-d/2+.17,d/2-.17)]; P=lambda k,y:[V((x*k,y,z*k)) for x,z in [((w/2-d/2)*(1 if cos(a)>0 else -1)*(abs(cos(a))>.01)+d/2*cos(a),-d/2*sin(a)) for a in [2*pi*(i+.5)/14 for i in range(14)]]]; A,B_,C,D=P(.74,.10),P(.94,.40),P(1,h),P(.88,h)
    for a,c in((A,B_),(B_,C)): [g.quad(a[i],a[(i+1)%14],c[(i+1)%14],c[i],'white') for i in range(14)]
    [g.quad(C[i],C[(i+1)%14],D[(i+1)%14],D[i],'white') for i in range(14)]; E=P(.80,h-.16); [g.quad(D[i],D[(i+1)%14],E[(i+1)%14],E[i],'white') for i in range(14)]
    g.fan(E,'liquid'); g.fan(A[::-1],'white')
    with g.on(kind='thin'): g.chain([(w/2-.02,.0,0),(w/2-.02,h+.16,0),(w/2-.16,h+.20,0),(w/2-.24,h+.13,0)],.022,'brass',5); [g.lathe((w/2-.05,h+.05,z),[(.015,0),(.04,.05)],'brass',6) for z in(-.1,.1)]; g.ball((-.2,h-.10,.05),.08,'mustardp',7,5,.8); g.ball((-.14,h-.0,.05),.05,'mustardp',6,4); g.spike((-.10,h-.0,.05),(-.05,h-.01,.05),.02,'orange'); [g.ball((x,h-.15,z),.03,'glass',5,4) for x,z in((.2,.1),(.4,-.1),(.05,-.16),(.5,.12))]; g.chain([(-w/2+.10,h-.14,.12),(-w/2+.05,h+.05,.15),(-w/2+.10,h+.14,.17)],[.03,.03,.012],'velp',5)
    g.bubbles.append((*g.spot(.1,h-.14,0),.5,.2,6))
@piece('douche','Douche et son rideau','manoir',True)
def shower(g,w=1.15,h=2.1,d=1.15,n=0):
    b(g,-w/2,w/2,0,.12,-d/2,d/2,'tilew','B'); b(g,-.05,.05,.12,.125,-.05,.05,'black'); g.chain([(-w/2+.05,h,d/2-.04),(w/2-.04,h,d/2-.04),(w/2-.04,h,-d/2+.02)],.014,'chrome',5); g.chain([(-w/2+.10,.9,-d/2+.05),(-w/2+.10,h+.02,-d/2+.05),(-w/2+.35,h+.05,-d/2+.3)],.014,'chrome',5); g.lathe((-w/2+.35,h-.02,-d/2+.3),[(.10,0),(.02,.06)],'chrome',9); curtain(g,-w/2+.04,.16,h-.02,d/2-.06,w*.92,'dust',1,.05,7)
    with g.on(kind='thin'): g.ball((.12,1.35,.0),.15,'black',8,5,1.2); g.lathe((.12,.30,0),[(.20,0),(.24,.7),(.17,.92)],'black',8); [g.ball((.12+s*.06,1.38,.13),.025,'white',5,4) for s in(-1,1)]; g.ball((.12,1.12,.2),.05,'mustardp',5,4)   # l'ombre derriere le rideau : un porte-manteau
@piece('toilettes','Toilettes','manoir',True)
def loo(g,w=.6,h=.95,d=.7,n=0):
    g.lathe((0,0,.06),[(.14,0),(.12,.18),(.22,.38)],'white',9,caps=(0,0)); g.lathe((0,.38,.06),[(.23,0),(.24,.04)],'woodd',10,cap='black'); b(g,-.20,.20,.42,h-.05,-d/2,-d/2+.17,'white'); b(g,-.22,.22,h-.05,h,-d/2,-d/2+.19,'white'); g.slab([(-.2,.45,-d/2+.21),(.2,.45,-d/2+.21),(.2,.84,-d/2+.19),(-.2,.84,-d/2+.19)],.03,'woodd'); g.ball((.12,h+.02,-d/2+.1),.03,'brass',5,4); b(g,-w/2,-.24,0,.20,-.1,.1,'wicker') 
@piece('lavabos','Double lavabo','manoir',True)
def basins(g,w=2.1,h=.9,d=.55,n=0):
    b(g,-w/2,w/2,h-.08,h,-d/2,d/2,'marble'); b(g,-w/2+.04,w/2-.04,.10,h-.08,-d/2,d/2-.05,'teal','B'); b(g,-w/2+.04,w/2-.04,0,.1,-d/2,d/2-.1,'black','B'); [b(g,a,a+w/4-.04,.16,h-.14,d/2-.06,d/2-.03,'panelt','N') for a in(-w/2+.05,-w/4+.02,.02,w/4+.0)]
    for s in(-1,1): g.lathe((s*w*.25,h,.03),[(.20,.004),(.21,.012)],'white',12,cap='white',caps=(0,1)); g.lathe((s*w*.25,h+.013,.03),[(.15,0),(.15,.001)],'tin',12); g.chain([(s*w*.25,h,-.18),(s*w*.25,h+.18,-.18),(s*w*.25,h+.18,-.04)],.016,'brass',5); [g.lathe((s*w*.25+q,h,-.18),[(.02,0),(.03,.07)],'brass',6) for q in(-.11,.11)]
    with g.on(kind='thin'): g.lathe((0,h,-.05),[(.04,0),(.045,.13)],'glass',7,cap='glass'); b(g,-.035,.035,h+.035,h+.08,-.03,-.0,'white'); g.lathe((.16,h,-.1),[(.03,0),(.03,.14),(.01,.16)],'velp',6)
@piece('machines-laver','Machines à laver','manoir',True)
def washers(g,w=3.4,h=.95,d=.7,n=0):
    k=5; q=w/k
    for i in range(k):
        a=-w/2+q*i; m=('white','cream','white','avocado','white')[i]; b(g,a+.01,a+q-.01,.05,h,-d/2,d/2-.03,m,'B'); b(g,a+.03,a+q-.03,0,.05,-d/2+.03,d/2-.08,'black','B'); c=a+q/2; g.lathe((c,h*.46,d/2-.03),[(.24,0),(.24,.02),(.18,.03)],'chrome',14,'z',caps=(0,0)); 
        with g.on(glow=(.10,.45,.12) if i==3 else (0,0,0)): g.fan([(c+.185*cos(t),h*.46+.185*sin(t),d/2-.012) for t in [2*pi*j/12 for j in range(12)]],'liquid' if i==3 else 'glassw')
        b(g,a+.05,a+q-.05,h-.16,h-.05,d/2-.03,d/2-.015,'tin','N'); [g.lathe((a+.14+j*.12,h-.105,d/2-.015),[(.028,0),(.025,.02)],'black',7,'z') for j in range(3)]
    c=-w/2+q*1.5; [g.ball((c+s*.06,h*.48,d/2-.005),.028,'white',6,4) for s in(-1,1)]; [g.ball((c+s*.06,h*.48,d/2+.018),.012,'black',4,3) for s in(-1,1)]   # le troisieme drap
    with g.on(kind='thin'): b(g,-1.3,-.9,h,h+.10,-.2,.15,'cloth','B'); b(g,-1.28,-.92,h+.10,h+.19,-.18,.13,'plaid','B'); b(g,.6,.85,h,h+.30,-.12,.05,'orange'); b(g,.62,.83,h+.08,h+.2,.05,.056,'cream'); lamp(g,-w/2+q*3.5,h*.5,d/2+.3,.30,GREEN)
@piece('planche-repasser','Planche à repasser','manoir',True)
def ironing(g,w=1.5,h=.95,d=.5,n=0):
    g.slab([(-w/2,h-.02,d/2-.03),(w*.25,h-.02,d/2-.03),(w/2,h-.02,.06),(w/2,h-.02,-.06),(w*.25,h-.02,-d/2+.03),(-w/2,h-.02,-d/2+.03)],.05,'cloth'); [(g.bar((-.42,0,s*.18),(.42,h-.07,s*.10),.016,'chrome'),g.bar((.42,0,s*.18),(-.42,h-.07,s*.10),.016,'chrome')) for s in(-1,1)]; [g.bar((x,.02,-.2),(x,.02,.2),.014,'chrome') for x in(-.42,.42)]
    with g.on(kind='thin'): g.slab([(-.45,h+.02,.10),(-.20,h+.02,.08),(-.14,h+.02,0),(-.20,h+.02,-.08),(-.45,h+.02,-.10)],.04,'chrome'); b(g,-.44,-.24,h+.02,h+.09,-.06,.06,'red'); g.chain([(-.42,h+.09,0),(-.40,h+.17,0),(-.26,h+.17,0),(-.24,h+.08,0)],.016,'black',5); g.quad((.0,h-.015,.2),(.45,h-.015,.2),(.45,h-.015,-.2),(.0,h-.015,-.2),'velp'); g.quad((.0,h-.40,d/2),(.45,h-.36,d/2),(.45,h-.015,d/2-.02),(.0,h-.015,d/2-.02),'velp')
@piece('etagere-linge','Étagère à linge','manoir',True)
def linen(g,w=3.2,h=2.0,d=.5,n=0):
    k=3; [b(g,-w/2+(w-.05)*i/k,-w/2+(w-.05)*i/k+.05,0,h,-d/2,d/2,'woodl','B') for i in range(k+1)]; b(g,-w/2,w/2,.05,h,-d/2,-d/2+.02,'wood','NB')
    for j in range(5):
        y=.06+j*.47; b(g,-w/2+.0,w/2,y,y+.04,-d/2,d/2-.01,'woodl'); 
        if j==4: break
        for i in range(k):
            x=-w/2+.10+i*(w-.05)/k
            for q in range(3):
                e=1+(i*3+j*5+q*2)%4; a=x+q*.32
                if (i+j+q)%7==5: g.lathe((a+.13,y+.04,0),[(.12,0),(.14,.22)],'wicker',8,cap='cloth')
                else: [cushion(g,a,a+.27,y+.04+r*.085,y+.12+r*.085,-d/2+.06,d/2-.05,('cloth','plaid','dust','pink','lace','teal')[(i+j*2+q+r)%6],.02) for r in range(e)]
@piece('calandre','Calandre à draps','manoir',True)
def mangle(g,w=1.8,h=1.1,d=.6,n=0):
    [b(g,s*(w/2-.08)-.08,s*(w/2-.08)+.08,0,h,-d/2+.05,d/2-.05,'green','B') for s in(-1,1)]; [g.lathe((-w/2+.16,y,0),[(.13,0),(.13,w-.32)],m,10,'x') for y,m in((h-.18,'woodl'),(h-.46,'cloth'))]; b(g,-w/2+.16,w/2-.16,.16,.22,-d/2+.08,d/2-.08,'wood'); b(g,-w/2+.16,w/2-.16,h-.33,h-.31,-.02,d/2,'cloth') ; g.quad((-w/2+.25,.24,d/2-.02),(w/2-.25,.24,d/2-.02),(w/2-.25,h-.32,d/2),(-w/2+.25,h-.32,d/2),'cloth'); g.quad((w/2-.25,.24,d/2-.03),(-w/2+.25,.24,d/2-.03),(-w/2+.25,h-.32,d/2-.01),(w/2-.25,h-.32,d/2-.01),'cloth'); g.lathe((w/2,h-.32,0),[(.22,-.02),(.22,.0)],'iron',12,'x'); g.bar((w/2+.0,h-.18,.12),(w/2+.10,h-.18,.12),.018,'woodd'); cushion(g,-.5,.4,.22,.34,-.18,.16,'plaid')
@piece('telescope','Lunette astronomique','manoir',True)
def telescope(g,w=1.8,h=2.6,d=2.0,n=0):
    """elle vise le nord"""
    g.lathe((0,0,0),[(.40,0),(.40,.10),(.22,.16),(.17,.85),(.26,.95),(.26,1.08)],'iron',10); [g.chain([(.18*cos(a),.5,.18*sin(a)),(.36*cos(a),.12,.36*sin(a))],.03,'brass',5) for a in(.8,2.4,3.9,5.5)]; b(g,-.24,.24,1.08,1.16,-.14,.14,'brass'); [b(g,s*.21-.03,s*.21+.03,1.12,1.62,-.10,.10,'brass') for s in(-1,1)]
    with g.move(0,1.55,0,tip=0):
        a,c=V((0,-.52,.80)),V((0,.92,-.92)); L=[a.lerp(c,t) for t in(0,.10,.32,.34,.70,.72,.96,1)]; g.chain(L,[.05,.075,.085,.12,.12,.165,.165,.185],'brass',11); g.chain([c+(c-a)*.004,c+(c-a)*.006],[.150,.149],'glass',11); g.lathe((-.24,0,0),[(.09,0),(.09,.48)],'copperp',9,'x'); g.chain([a.lerp(c,.2)+V((.15,.1,0)),a.lerp(c,.45)+V((.17,.1,0))],.03,'black',6)
    g.lathe((.05,0,.72),[(.17,0),(.17,.03),(.03,.05),(.03,.52),(.18,.54),(.18,.60)],'velr',9)
@piece('planetaire','Planétaire','manoir',True)
def orrery(g,w=1.0,h=1.3,d=1.0,n=0):
    g.lathe((0,0,0),[(w*.40,0),(w*.36,.06),(.05,.12),(.05,.62),(.20,.70)],'woodd',9); g.lathe((0,.72,0),[(w*.46,0),(w*.48,.03)],'brass',14); g.lathe((0,.7,0),[(.02,0),(.02,.32)],'brass',6); g.ball((0,1.10,0),.13,'gold',9,6)
    for a,r,k,m in((.4,.24,.045,'copperp'),(2.2,.33,.06,'teal'),(4.4,.42,.08,'orange')): g.chain([(0,.86,0),(r*cos(a),.88,r*sin(a)),(r*cos(a),1.02,r*sin(a))],.010,'brass',4); g.ball((r*cos(a),1.06,r*sin(a)),k,m,7,5)
    lamp(g,0,1.4,.1,.30,AMBER)
@piece('table-cartes','Table aux cartes du ciel','manoir',True)
def maptable(g,w=2.2,h=.85,d=.85,n=0):
    b(g,-w/2,w/2,h-.06,h,-d/2,d/2,'woodd'); b(g,-w/2+.04,w/2-.04,.10,h-.06,-d/2,d/2-.05,'panel','B'); drawers(g,-w/2+.06,w/2-.06,.14,h-.08,d/2-.02,'wood',5,2); b(g,-w/2,w/2,0,.10,-d/2,d/2-.05,'woodd','B')
    with g.on(kind='thin'): g.sign((-.75,h+.008,.32),(.15,h+.008,.34),(.15,h+.008,-.30),(-.75,h+.008,-.32),'starmap'); [g.lathe((.35+i*.09,h+.04+(i==1)*.07,-.32),[(.04,0),(.04,.6)],'paper',7,'z') for i in range(3)]; candlestick(g,.86,h,.1,1,.7); b(g,-.95,-.82,h,h+.09,-.3,.1,'red')
# ---- la salle aux horloges
def gear(g,x,y,z,r,m='brass',t=.05,n=12,a0=0):
    """une roue dentee, face a +z"""
    P=[]; [P.extend([(x+q*cos(a0+2*pi*(i+e)/n),y+q*sin(a0+2*pi*(i+e)/n),z+t) for q,e in((r*.86,0),(r,.14),(r,.40),(r*.86,.54))]) for i in range(n)]; [g.quad(P[i],(P[i][0],P[i][1],z),(P[(i+1)%len(P)][0],P[(i+1)%len(P)][1],z),P[(i+1)%len(P)],m) for i in range(len(P))]
    k=len(P); I=[(x+(p[0]-x)*.62*(r*.86/max(1e-6,math.hypot(p[0]-x,p[1]-y))),y+(p[1]-y)*.62*(r*.86/max(1e-6,math.hypot(p[0]-x,p[1]-y))),z+t) for p in P]; [g.quad(I[i],P[i],P[(i+1)%k],I[(i+1)%k],m) for i in range(k)]; [g.bar((x,y,z+t*.5),(x+r*.6*cos(a0+a),y+r*.6*sin(a0+a),z+t*.5),r*.05,m) for a in(0,2.09,4.19)]; g.lathe((x,y,z),[(r*.16,0),(r*.16,t+.02)],'copperp',8,'z')
@piece('grande-horloge','Grande horloge à rouages','manoir',True)
def bigclock(g,w=3.0,h=3.2,d=.65,n=0):
    m='woodd'; b(g,-w/2,w/2,0,.22,-d/2,d/2,m,'B'); [b(g,s*(w/2-.16)-.16,s*(w/2-.16)+.16,.22,2.35,-d/2,d/2-.04,'panel','BT') for s in(-1,1)]; b(g,-w/2+.3,w/2-.3,.22,2.35,-d/2,-d/2+.10,'black','BT'); b(g,-w/2,w/2,2.35,2.47,-d/2,d/2,m); g.slab([(-w/2+.05,2.47,d/2-.05),(w/2-.05,2.47,d/2-.05),(w*.26,h-.06,d/2-.05),(0,h,d/2-.05),(-w*.26,h-.06,d/2-.05)],d-.1,m)
    b(g,-1.0,1.0,1.30,2.35,-d/2+.10,d/2-.10,m,'N'); clock(g,0,2.05,d/2-.085,.80,'bigface',pend=1.0); [g.ball((s*(w/2-.16),2.56,d/2-.2),.09,'gold',7,5) for s in(-1,1)]
    for x,y,r,q in((-.72,.62,.34,0),(-.26,.94,.24,.2),(.30,.92,.28,.1),(.76,.60,.36,.3),(.78,1.12,.20,0),(-.80,1.10,.18,.4)): gear(g,x,y,-d/2+.12,r,('brass','copperp','gold')[int(r*100)%3],.06,12,q)
    lamp(g,0,1.2,d/2+.5,.8,AMBER); candle(g,-1.34,2.47,.1,.14,.4); candle(g,1.34,2.47,.1,.10)
@piece('etabli-horloger','Établi d\'horloger','manoir',True)
def bench2(g,w=2.4,h=.9,d=.7,n=0):
    b(g,-w/2,w/2,h-.07,h,-d/2,d/2,'woodl'); b(g,-w/2+.05,w/2-.05,.16,.20,-d/2+.05,d/2-.05,'wood'); [b(g,s*(w/2-.22)-.20,s*(w/2-.22)+.20,0,h-.07,-d/2+.02,d/2-.04,'wood','BT') for s in(-1,1)]; [drawers(g,s*(w/2-.22)-.19,s*(w/2-.22)+.19,.05,h-.10,d/2-.03,'woodd',4,1) for s in(-1,1)]; b(g,-w/2+.42,w/2-.42,.2,h-.07,-d/2,-d/2+.03,'panel','B')
    with g.on(kind='thin'):
        [g.lathe((x,h,z),[(r,0),(r,.02)],m,10) for x,z,r,m in((-.3,.1,.09,'brass'),(-.1,.16,.06,'copperp'),(-.18,-.05,.05,'gold'),(.1,.0,.08,'brass'))]; g.ball((.42,h+.09,.05),.09,'glass',8,5); [g.lathe((-.8+i*.22,h+.10,-.15),[(.10,0),(.10,.05)],m,10,'z',cap='cream') for i,m in enumerate(('red','teal','gold'))]; [g.lathe((-.8+i*.22+s*.05,h+.20,-.13),[(.03,0),(.02,.03)],'brass',6) for i in range(3) for s in(-1,1)]; g.lathe((.85,h,-.1),[(.09,0),(.02,.03),(.02,.42)],'black',7); g.chain([(.85,h+.42,-.1),(.70,h+.52,.0),(.55,h+.44,.06)],.014,'black',5); g.lathe((.52,h+.34,.08),[(.12,0),(.05,.10)],'green',8,caps=(0,1)); lamp(g,.5,h+.26,.1,.7,WARM)
@piece('sablier-geant','Sablier géant','manoir',True)
def hourglass(g,w=1.6,h=2.3,d=1.6,n=0):
    """Chrono Chaos : le sable y remonte"""
    r=w/2; [g.lathe((0,y,0),[(r*.96,0),(r,.04),(r,.12),(r*.94,.16)],'woodd',12) for y in(0,h-.16)]; [g.lathe((r*.84*cos(a),.16,r*.84*sin(a)),[(.05,0),(.03,.3),(.055,h/2-.16),(.03,h-.6),(.05,h-.32)],'gold',7,caps=(0,0)) for a in(.78,2.35,3.93,5.5)]
    q=r*.66; Y=[(.0,q*.9),(.25,q),(.62,q*.72),(.93,.07),(1.05,.07),(1.36,q*.72),(1.73,q),(1.98,q*.9)]
    with g.on(glow=(.05,.05,.07)): g.lathe((0,.16,0),[(b_,a) for a,b_ in Y],'glass',12,caps=(0,0))
    with g.on(glow=(.55,.40,.12)): g.lathe((0,.17,0),[(q*1.02,.0),(q*1.03,.22),(q*.86,.36)],'gold',12,caps=(0,0)); g.lathe((0,.16,0),[(q*.76,1.40),(q*1.02,1.66),(q*.94,1.97)],'gold',12,caps=(0,0))
    note(g,'late',0,.02,r*1.0,.13) if 0 else None; lamp(g,0,1.2,1.1,.5,AMBER)
