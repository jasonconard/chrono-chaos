"""Ce qui traine dans la Villa Sepulcre : au sol (moins de 35 cm de haut, on marche dedans), pendu au plafond (plus haut qu'une tete) ou plat contre un mur.
Rien ici n'arrete une balle ; tout est la pour qu'aucune piece n'ait l'air vide."""
from outils import *
from outils import bx as b
from chambres import frond,pot
U,L=3.8,-3.4
def ring(g,r0,r1,y,m,n=20): [g.quad((r1*cos(a),y,-r1*sin(a)),(r1*cos(c),y,-r1*sin(c)),(r0*cos(c),y,-r0*sin(c)),(r0*cos(a),y,-r0*sin(a)),m) for a,c in [(2*pi*i/n,2*pi*(i+1)/n) for i in range(n)]] if r0>0 else g.fan([(r1*cos(2*pi*i/n),y,-r1*sin(2*pi*i/n)) for i in range(n)],m)
@piece('tapis-rond','Tapis rond','manoir')
def rug(g,r=2,m=('velb','cream','blue')):
    e=[1,.86,.80,.52,.46,0]; c=[m[0],m[1],m[2],m[1],m[0]]; [ring(g,r*e[i+1],r*e[i],.014,c[i]) for i in range(5)]; g.lathe((0,0,0),[(r,0),(r,.014)],m[0],20,caps=(0,0))
@piece('peau-bete','Peau de bête non identifiée','manoir')
def pelt(g,m='fur',t='cream'):
    """etalee sur le ventre, la tete vers +z ; elle a l'air plutot contente"""
    P=[(0,-1.15),(.30,-.95),(.95,-1.10),(1.08,-.86),(.62,-.55),(.62,.15),(1.12,.42),(1.02,.68),(.48,.62),(.24,.80)]; Q_=[(x,.028,z) for x,z in P]+[(-x,.028,z) for x,z in P[::-1][:-1]]; g.fan(Q_[::-1],m); [g.quad((*Q_[i][:1],0,Q_[i][2]),(Q_[(i+1)%len(Q_)][0],0,Q_[(i+1)%len(Q_)][2]),Q_[(i+1)%len(Q_)],Q_[i],m) for i in range(len(Q_))]
    [g.spike((x+k*.07,.02,z),(x+k*.10,.02,z+s*.13),.025,'bone',4) for x,z,s in((1.0,-1.0,-1),(-1.0,-1.0,-1),(1.06,.56,1),(-1.06,.56,1)) for k in(-1,0,1)]; g.chain([(0,.03,-1.1),(.2,.03,-1.45),(.05,.03,-1.75)],[.09,.06,.02],m,5)
    g.ball((0,.12,.92),.25,m,9,6,.62); g.ball((0,.09,1.13),.13,t,8,5,.6); g.ball((0,.14,1.25),.04,'black',6,4); [g.ball((s*.11,.24,1.02),.05,'white',7,5) for s in(-1,1)]; [g.ball((s*.105,.25,1.065),.022,'black',5,3) for s in(-1,1)]; [g.spike((s*.16,.22,.84),(s*.27,.34,.78),.05,'bone',5) for s in(-1,1)]; [g.spike((s*.06,.05,1.22),(s*.06,-.0,1.25),.02,'white',4) for s in(-1,1)]; g.quad((-.05,.018,1.55),(.05,.018,1.55),(.05,.03,1.2),(-.05,.03,1.2),'pink')
@piece('pantoufles','Pantoufles griffues','manoir')
def slippers(g,m='avocado'):
    for s in(-1,1):
        with g.move(s*.10,0,s*.05,s*9): cushion(g,-.07,.07,0,.05,-.15,.15,m,.02); g.ball((0,.05,.06),.075,m,7,4,.8); [g.spike((k*.04,.03,.13),(k*.045,.02,.20),.016,'bone',4) for k in(-1,0,1)]
@piece('livres-tas','Livres tombés','manoir')
def heap(g,n=0):
    q=random.Random(n)
    for i in range(5+n%3):
        y=.0+.045*(i//2); 
        with g.move((q.random()-.5)*.55*(1 if i<4 else .4),y,(q.random()-.5)*.5*(1 if i<4 else .4),q.random()*180): m=('red','blue','green','leather','velp','wine')[(i+n)%6]; b(g,-.09,.09,0,.042,-.12,.12,'paper','B'); b(g,-.095,.095,.036,.045,-.125,.125,m,'B'); b(g,-.1,-.088,0,.045,-.125,.125,m,'B')
    with g.move(.38,0,.25,30+n*50): [g.quad((0,.03,.13),(s*.17,.018,.13),(s*.17,.018,-.13),(0,.03,-.13),'paper') if s>0 else g.quad((-.17,.018,.13),(0,.03,.13),(0,.03,-.13),(-.17,.018,-.13),'paper') for s in(-1,1)]; b(g,-.18,.18,0,.012,-.14,.14,'red','B')
@piece('train-jouet','Petit train','manoir')
def train(g,r=.95):
    [ring(g,q-.014,q+.014,.022,'chrome',22) for q in(r-.07,r+.07)]
    for i in range(22):
        with g.move(r*cos(2*pi*i/22),0,r*sin(2*pi*i/22),-360*i/22): b(g,-.12,.12,0,.012,-.022,.022,'woodd','B')
    for a,m,loco in((0,'red',1),(-20,'teal',0),(-37,'mustardp',0)):
        with g.move(r*cos(math.radians(a)),.02,r*sin(math.radians(a)),-a):
            b(g,-.055,.055,.03,.06,-.13,.13,'black','B'); [g.lathe((s*.055-.008,.03,z),[(.03,0),(.03,.016)],'iron',7,'x') for s in(-1,1) for z in(-.08,.08)]
            if loco: g.lathe((0,.105,-.02),[(.045,0),(.045,.15)],m,8,'z'); b(g,-.055,.055,.06,.19,-.13,-.02,m,'B'); b(g,-.065,.065,.19,.205,-.14,-.01,'black'); g.lathe((0,.14,.09),[(.016,0),(.022,.06)],'black',6)
            else: b(g,-.055,.055,.06,.12,-.12,.12,m,'B'); [g.ball((x,.125,z),.03,'coal',5,3) for x,z in((-.02,-.06),(.02,.0),(-.01,.06))]
    with g.move(r*cos(1.9),0,r*sin(1.9),0): [b(g,s*.15-.01,s*.15+.01,0,.24,-.02,.02,'woodd','B') for s in(-1,1)]; b(g,-.17,.17,.22,.26,-.03,.03,'red')
@piece('linge','Linge qui traîne','manoir')
def laundry(g,n=0):
    k=n%3
    if k==0: # un calecon a coeurs
        g.fan([(-.24,.02,-.16),(-.30,.02,.18),(-.05,.02,.20),(0,.035,.03),(.05,.02,.20),(.30,.02,.18),(.24,.02,-.16)],'white'); b(g,-.24,.24,.018,.03,-.18,-.14,'red','B'); [g.fan([(x-.03,.036,z-.01),(x,.036,z+.035),(x+.03,.036,z-.01),(x+.012,.036,z-.028),(x,.036,z-.015),(x-.012,.036,z-.028)],'red') for x,z in((-.17,.06),(.16,.08),(.04,-.08),(-.08,-.04))]
    elif k==1: # deux chaussettes, d'une seule paire de trois
        for s in(-1,0,1):
            with g.move(s*.17,0,s*.04,s*25): m=('orange','teal','orange')[s+1]; g.chain([(0,.03,-.16),(0,.03,.04),(.09,.03,.12)],[.045,.042,.03],m,5); b(g,-.05,.05,.0,.055,-.18,-.14,'cream','B')
    else: # une chemise a carreaux
        P=[(-.2,-.24),(-.45,-.02),(-.34,.08),(-.2,-.02),(-.21,.34),(.21,.34),(.2,-.02),(.38,.16),(.48,.06),(.2,-.24),(.06,-.2),(-.06,-.2)]; g.fan([(x,.02+.012*(i%2),z) for i,(x,z) in enumerate(P)],'plaid')
@piece('journaux','Journaux de la veille','manoir')
def papers(g,n=0):
    q=random.Random(n)
    for i in range(5):
        with g.move((q.random()-.5)*.9,.004+.006*i,(q.random()-.5)*.8,q.random()*180): b(g,-.15,.15,0,.006,-.2,.2,'paper','B')
@piece('seau','Seau sous une fuite','manoir')
def bucket(g): g.lathe((0,0,0),[(.10,0),(.14,.24)],'tin',9,cap='glassw'); g.chain([(-.14,.24,0),(-.10,.12,.14),(.10,.12,.14),(.14,.24,0)],.007,'iron',3,False); ring(g,0,.30,.006,'glassw',10)
@piece('trou-souris','Trou de souris habité','manoir')
def hole(g,n=0):
    """au ras d'une plinthe, contre le mur"""
    P=[(-.10,0),(.10,0)]+[(.10*cos(t),.10+.07*sin(t)) for t in [pi*i/6 for i in range(7)]]; g.fan([(x,y+.005,.006) for x,y in P],'black'); [g.fan([(s*.03+.013*cos(t),.09+.013*sin(t),.009) for t in [2*pi*i/6 for i in range(6)]],'lampo') for s in(-1,1)] if n%2==0 else (g.ball((.02,.04,.10),.035,'tin',6,4,.8),g.ball((.02,.045,.145),.02,'tin',6,4),[g.ball((.02+s*.02,.075,.125),.014,'pink',5,3) for s in(-1,1)],g.chain([(.02,.03,.07),(-.05,.012,.03),(-.03,.012,-.0)],.005,'pink',3))
    with g.on(fire=1.4): n%2==0 and [g.fan([(s*.03+.010*cos(t),.09+.010*sin(t),.011) for t in [2*pi*i/6 for i in range(6)]],'lampo') for s in(-1,1)]
@piece('etagere-murale','Étagère à curiosités','manoir')
def shelf(g,w=1.3,n=0,m='wood'):
    """deux planches contre le mur ; 15 cm de profondeur, plus haut que l'epaule"""
    q=random.Random(n)
    for y in(0,.42):
        b(g,-w/2,w/2,y-.03,y,0,.15,m,'N'); [b(g,s*w*.36-.015,s*w*.36+.015,y-.14,y-.03,0,.10,'iron','N') for s in(-1,1)]; x=-w/2+.10; i=0
        while x<w/2-.06:
            k=(n+i+int(y*5))%8; z=.075; i+=1
            if k==0: g.ball((x,y+.075,z),.065,'bone',7,5); [g.ball((x+s*.025,y+.08,z+.055),.017,'black',5,3) for s in(-1,1)]; b(g,x-.035,x+.035,y,y+.035,z-.01,z+.05,'bone'); x+=.17
            elif k==1: l=.22+.1*q.random(); books(g,x-.06,min(w/2-.02,x-.06+l),y,.015,.13,.26); x+=l+.04
            elif k==2: g.lathe((x,y,z),[(.045,0),(.05,.13),(.03,.16)],'jar',7,cap='cork'); g.ball((x,y+.07,z+.035),.022,'white',6,4); g.ball((x,y+.07,z+.055),.010,'black',5,3); x+=.14
            elif k==3: g.lathe((x,y,z),[(.04,0),(.055,.09)],'terra',7,cap='soil'); frond(g,x,y+.08,z,5,.16,.14); x+=.17
            elif k==4: g.lathe((x,y,z),[(.05,0),(.02,.05),(.02,.13),(.06,.18),(.05,.24)],'gold',8); x+=.16
            elif k==5: candle(g,x,y,z,.11,.0,.02); x+=.12
            elif k==6: g.ball((x,y+.06,z),.06,'teal',8,5); g.lathe((x,y+.115,z),[(.02,0),(.025,.05)],'teal',6); x+=.17
            else: b(g,x-.05,x+.05,y,y+.14,.03,.12,('red','velp','mustardp')[q.randrange(3)]); b(g,x-.052,x+.052,y+.05,y+.07,.028,.122,'gold','N'); x+=.16
@piece('mobile','Mobile de chauves-souris','manoir')
def mobile(g):
    g.bar((0,0,0),(0,-.35,0),.006,'rope',3)
    for a in(0,60,120):
        with g.move(0,-.35,0,a):
            g.bar((-.42,0,0),(.42,0,0),.008,'wood',4)
            for s in(-1,1): l=.12+.08*((a//60+s)%3); g.bar((s*.4,0,0),(s*.4,-l,0),.004,'rope',3); y=-l-.05; g.ball((s*.4,y,0),.045,'velp',6,4); [g.ball((s*.4+e*.016,y+.012,.038),.009,'white',4,3) for e in(-1,1)]; [(g.fan([(s*.4+e*.03,y+.02,0),(s*.4+e*.17,y+.07,0),(s*.4+e*.15,y-.05,0),(s*.4+e*.09,y-.02,0),(s*.4+e*.04,y-.04,0)][::f],'velp')) for e in(-1,1) for f in(-1,1)]
@piece('ventilateur','Ventilateur de plafond','manoir')
def fan(g):
    g.bar((0,0,0),(0,-.4,0),.02,'brass',6); g.lathe((0,-.56,0),[(.05,0),(.12,.05),(.12,.12),(.04,.17)],'brass',10)
    for a in range(4):
        with g.move(0,-.46,0,a*90+20): g.bar((.1,0,0),(.24,0,0),.014,'brass',4); g.slab([(.22,.012,.07),(.85,.02,.10),(.85,-.004,-.08),(.22,-.01,-.06)],.016,'wood')
@piece('papillons','Boîte à papillons','manoir')
def moths(g,w=1.0,h=.7,n=0):
    b(g,-w/2,w/2,0,h,0,.03,'cream','N'); [b(g,*q,0,.07,'woodd','N') for q in((-w/2-.04,w/2+.04,-.04,0),(-w/2-.04,w/2+.04,h,h+.04),(-w/2-.04,-w/2,0,h),(w/2,w/2+.04,0,h))]; q=random.Random(n); T=('orange','teal','velp','mustardp','red','leaf')
    for i in range(4):
        for j in range(3):
            x,y,k=-w/2+w*(i+.5)/4,h*(j+.5)/3,.8+.4*q.random(); m=T[q.randrange(6)]
            if i==2 and j==1: b(g,x-.004,x+.004,y-.01,y+.05,.03,.05,'iron'); continue   # (celui-la est parti)
            b(g,x-.006,x+.006,y-.05*k,y+.05*k,.03,.042,'black'); [g.fan([(x+s*.004,y,.036),(x+s*.09*k,y+.075*k,.055),(x+s*.10*k,y+.01,.055),(x+s*.06*k,y-.06*k,.05)][::s],m) for s in(-1,1)]
@piece('ratelier','Râtelier vide','manoir')
def rack(g,w=2.2):
    """il ne reste que l'ombre des fusils"""
    b(g,-w/2,w/2,0,1.15,0,.03,'wood','N'); [b(g,-w/2,w/2,y,y+.09,.03,.13,'woodd','N') for y in(.12,.86)]; n=int(w/.3)
    for i in range(n):
        x=-w/2+w*(i+.5)/n; [b(g,x-.075,x-.045,.95,.99,.03,.14,'brass','N') for _ in(0,)]; b(g,x-.02,x+.02,.24,.84,.031,.034,'woodd','N'); b(g,x-.05,x+.035,.22,.42,.031,.0345,'woodd','N')
@piece('panier-suspendu','Panier suspendu','manoir')
def basket(g,l=.35,n=0):
    [g.bar((0,0,0),(.16*cos(a),-l,.16*sin(a)),.006,'rope',3) for a in(0,2.1,4.2)]; g.lathe((0,-l-.16,0),[(.06,0),(.17,.14),(.18,.17)],'bark',8,cap='soil'); frond(g,0,-l,0,8,.34,.22,'leaf' if n%2 else 'ivy') ; [g.chain([(.16*cos(a),-l,.16*sin(a)),(.24*cos(a),-l-.12,.24*sin(a)),(.23*cos(a),-l-.36-.1*(n%3),.23*sin(a))],[.015,.012,.004],'ivy',4) for a in [n+i*1.05 for i in range(6)]]
    n%3==0 and [g.ball((.2*cos(a),-l+.02,.2*sin(a)),.045,'pink',6,4) for a in(.5,2.2,4.4)]
@piece('lampe-culture','Lampe à faire pousser','manoir')
def grow(g,l=.5): g.bar((0,0,0),(0,-l,0),.008,'black',3); b(g,-.5,.5,-l-.07,-l,-.10,.10,'iron','B'); lamp(g,0,-l-.3,0,1.3,PINK)
@piece('ombre','Ombre au mur, sans personne','manoir')
def shade(g,m='black'):
    """peinte sur le papier : un homme au chapeau, plat comme un mur"""
    with g.on(kind='thin'): g.fan([(-.26,0,.006),(.26,0,.006),(.24,.75,.006),(.32,1.0,.006),(.20,1.38,.006),(.07,1.44,.006),(-.07,1.44,.006),(-.20,1.38,.006),(-.32,1.0,.006),(-.24,.75,.006)],m); g.fan([(.11*cos(t),1.55+.13*sin(t),.007) for t in [2*pi*i/9 for i in range(9)]],m); g.fan([(-.20,1.62,.008),(.20,1.62,.008),(.13,1.66,.008),(.11,1.86,.008),(-.11,1.86,.008),(-.13,1.66,.008)],m)
@piece('osselets','Os rongés','manoir')
def bones(g,n=0):
    q=random.Random(n)
    for i in range(4):
        with g.move((q.random()-.5)*.6,.03,(q.random()-.5)*.6,q.random()*180): l=.08+.05*q.random(); g.bar((-l,0,0),(l,0,0),.014,'bone',5); [g.ball((s*l,0,e*.016),.02,'bone',5,3) for s in(-1,1) for e in(-1,1)]
def scatter(g):
    P=lambda id_,x,y,z,t=0,**k:put(g,id_,x,y,z,t,**k)
    def wall(id_,ax,c,s,u,y,**k): P(id_,*((u,y,c) if ax=='z' else (c,y,u)),{('z',1):0,('z',-1):180,('x',1):90,('x',-1):270}[ax,s],**k)
    # ---- en bas
    [wall('ratelier','z',-18.4,1,x,1.02,w=w) for x,w in((-3.55,1.0),)] ; wall('ratelier','z',-13.4,-1,-2.9,1.02,w=2.0); wall('ratelier','x',-7,1,-14.1,1.02,w=.9); P('osselets',-5.9,0,-17.6,0,n=2); P('osselets',4.9,0,-17.4,0,n=5); P('journaux',.6,0,-15.0,0,n=3)
    [wall('trou-souris','z',-18.8,-1,x,0,n=n) for x,n in((-9.3,0),(8.8,0),(1.7,1))]; [wall('trou-souris','x',s*7,-s,z,0,n=n) for s,z,n in((-1,-11.2,0),(1,-1.6,1))]; [P('seau',x,0,z) for x,z in((13.6,-19.3),(-18.2,-10.2))]; wall('ombre','z',-18.8,-1,-5.0,0)
    [P('livres-tas',x,0,z,t,n=n) for x,z,t,n in((15.6,1.4,20,0),(9.2,-5.9,80,1),(16.0,-6.1,10,2),(21.9,-3.0,140,3),(18.8,-19.6,40,4),(24.6,-14.3,70,5),(-8.6,-17.0,30,6))]; [P('journaux',x,0,z,0,n=n) for x,z,n in((18.9,1.7,1),(18.9,-14.2,2),(-14.4,-12.8,4),(-24.2,-5.2,5))]
    wall('etagere-murale','z',-11,-1,14.6,1.75,n=2,w=1.3); wall('papillons','x',15.6,-1,-12.2,1.4,n=1); wall('etagere-murale','x',25.6,-1,-14.3,1.9,n=5,w=1.0); wall('etagere-murale','x',-25.6,1,-19.2,1.65,n=3,w=1.6); P('osselets',10.8,0,-13.4,0,n=1); P('osselets',-19.0,0,-16.2,0,n=7); P('pantoufles',-13.0,0,-12.9,160,m='orange'); P('pantoufles',22.6,0,-14.2,20,m='velp'); wall('ombre','z',-7.8,-1,20.0-9.0+1.3,0)
    # ---- les couloirs
    for y,z in((0,-10.6),(U,-12.6)): [wall('trou-souris','z',z,1,x,y,n=n) for x,n in((-23.6 if y==0 else -24.8,0),(22.9 if y==0 else 18.6,0),(9.4 if y==0 else 14.2,1))]
    [P('linge',x,U,z,t,n=n) for x,z,t,n in((-14.3,-10.6,30,1),(9.0,-10.7,-20,0),(23.8,-11.9,80,2))]; wall('ombre','z',-12.6,1,-8.7,U); wall('ombre','z',-9.8,-1,17.4,U)
    # ---- les chambres
    P('pantoufles',-22.9,U,-7.7,100,m='blue'); P('livres-tas',-17.6,U,-6.6,10,n=1); P('linge',-19.3,U,1.6,40,n=2); wall('etagere-murale','x',-16.6,-1,-7.8,U+1.65,n=0,w=1.2); wall('papillons','x',-16.6,-1,2.75,U+1.25,n=4,w=.8); P('journaux',-23.6,U,1.7,0,n=6); wall('trou-souris','x',-25.6,1,.9,U,n=0)
    P('pantoufles',-10.3,U,-3.7,200,m='pink'); P('linge',-14.4,U,-.3,-30,n=1); P('linge',-9.2,U,.9,70,n=0); P('journaux',-14.2,U,-5.9,0,n=8); P('livres-tas',-10.4,U,2.6,0,n=5); wall('etagere-murale','x',-7.4,-1,1.8,U+1.65,n=6,w=1.3)
    P('ventilateur',9.5,7.2,-.6); P('panier-suspendu',14.9,7.2,-6.3,0,l=.5,n=0); P('panier-suspendu',8.6,7.2,-8.2,0,l=.4,n=1); P('panier-suspendu',14.6,7.2,2.6,0,l=.45,n=3); P('linge',10.6,U,1.1,15,n=2); P('pantoufles',10.0,U,-5.3,60,m='avocado'); wall('papillons','x',7.4,1,2.0,U+1.35,n=2); wall('papillons','x',16.2,-1,-6.9,U+1.25,n=2); P('livres-tas',13.6,U,-7.4,25,n=7); [P('touffe-herbe',x,U,z,x*70,n=int(x*3),k=1.0) for x,z in((8.0,-7.6),(15.8,-3.8),(15.7,3.2),(9.9,3.2),(7.8,.9))]; P('champignons',15.6,U,-.2,0,n=1)
    P('pantoufles',22.7,U,-4.9,95,m='black'); P('linge',19.1,U,-6.8,20,n=0); P('osselets',20.2,U,-1.0,0,n=3); P('livres-tas',22.6,U,1.7,60,n=2); wall('etagere-murale','x',25.6,-1,.5,U+1.65,n=4,w=1.3); wall('trou-souris','x',16.6,1,-7.6,U,n=0); wall('ombre','z',3.6,-1,22.4,U)
    P('train-jouet',-22.6,U,-17.4,40); P('mobile',-20.2,7.2,-19.4); P('livres-tas',-24.6,U,-14.2,0,n=0); wall('etagere-murale','x',-19,-1,-17.4,U+1.55,n=7,w=1.3); wall('ombre','z',-21.6,1,-21.9,U,m='velp')
    P('linge',-11.2,U,-19.6,20,n=0); P('linge',-12.6,U,-14.6,60,n=1); P('pantoufles',-13.5,U,-18.4,30,m='pink'); P('seau',-9.6,U,-17.2); wall('trou-souris','x',-7.4,-1,-18.7,U,n=1); wall('etagere-murale','x',-7.4,-1,-14.6,U+1.6,n=2,w=1.1,m='white')
    [P('linge',x,U,z,t,n=n) for x,z,t,n in((9.4,-18.4,0,1),(12.6,-16.4,50,0),(8.6,-15.2,100,2),(13.4,-19.9,10,1),(14.3,-15.9,-40,2))]; P('seau',12.0,U,-20.4)
    [P('livres-tas',x,U,z,t,n=n) for x,z,t,n in((20.4,-17.4,0,3),(24.0,-20.9,50,6))]; P('journaux',22.7,U,-14.6,0,n=9)
    [P('livres-tas',x,U,z,t,n=n) for x,z,t,n in((-5.4,-17.0,20,1),)]; P('journaux',5.2,U,-16.2,0,n=11)
    # ---- sous terre
    [P('osselets',x,L,z,0,n=int(abs(x))) for x,z in((-19.4,-9.8),(-9.0,-9.4),(20.0,6.6))]; [wall('trou-souris','z',z,s,x,L,n=0) for x,z,s in((-5.0,-11.6,1),)]; P('journaux',14.4,L,-14.6,0,n=12); P('seau',-16.4,L,-8.6); P('seau',21.4,L,-6.4)
    # ---- la serre
    [P('panier-suspendu',x,2.8,z,0,l=.12,n=i) for i,(x,z) in enumerate(((-26.6,13),(-23,12.4),(-19.4,12.6),(-26.4,16.6),(-22.8,17.4),(-19.4,17.6)))]; [P('lampe-culture',x,2.8,z,0,l=.25) for x,z in((-24.8,14.8),(-20.8,14.8))]
    [P('lierre',x,0,z,t,w=w,h=2.5,n=i+20) for i,(x,z,t,w) in enumerate(((-28.0,15,90,3.4),(-17.42,18.4,270,2.0),(-20.0,9.82,0,2.2)))]; q=random.Random(8)
    for i in range(26): x,z=((-27.6+.9*q.random(),11.6+6.8*q.random()) if i%2 else (-24+6*q.random(),10.2+.5*q.random()) if i%4==0 else (-18.4+.7*q.random(),16.6+3.4*q.random())); P(*(('champignons',x,0,z,i*70) if i%5==0 else ('touffe-herbe',x,0,z,i*37)),n=i%8,**({} if i%5==0 else dict(k=1.2)))
    [pot(g,x,0,z,r,h,m) or frond(g,x,h-.02,z,6,.26,.12,k) for x,z,r,h,m,k in((-27.3,13.4,.16,.20,'terra','leaf'),(-26.9,17.6,.18,.21,'terra','velp'),(-18.1,13.0,.15,.20,'teal','pink'),(-21.6,10.3,.17,.21,'terra','ivy'))]
