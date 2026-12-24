from kit import *
from mathutils.bvhtree import BVHTree
META=dict(name='Monica Gothica',era='Aujourd’hui',role='Organiste gothique',weapon='crossbow',color='6a4a9a')
K=Skel(shx=.156,hip=.074,knee=.100,ank=.122,hand=.88,scale=.98)
def _ws(v):   # la jupe suit les cuisses jusqu'a l'ourlet : un peu moins devant, pour rester posee sur les cuisses levees
    t=sst(.985,.83,v.z)*(.79+.15*sst(-.12,.12,v.y)); l=sst(-.13,.13,v.x); return {'hips':1-t,'thigh.L':t*l,'thigh.R':t*(1-l)} if v.z<1.03 else K.wT(v)
K.wS=_ws
PUSH=(0,-.022,0)   # armes tenues un peu plus en avant, comme Rosa
STANCE=dict(hz=-.030,slean=1,hroll=5,sroll=-5,hyaw=-5,look=(5,-1,6),fL=(.18,-.12,0,6,0),fR=(.16,.08,0,16,0)); SIG=dict(look=(3,-2,6))
MATS=dict(skin=('f8e2da','skin'),face=('fbe8e2','skin'),cil=('120c14','plain'),boucle=('eceaf4','plain'),hair=('242029','hair'),dress=('312d3a','cloth'),jabot=('2c2834','cloth'),skirt=('312d3a','cloth'),panel=('2b2733','cloth'),lace=('766473','cloth'),frill=('f0ecee','cloth'),flounce=('28242f','cloth'),collar=('f4f0f0','cloth'),cuff=('f4f0f0','cloth'),bow=('221f29','cloth'),trim=('e6e0e4','cloth'),hbow=('1c1922','cloth'),choker=('17141b','leather'),short=('1c1a21','cloth'),tights=('3a333f','cloth'),bande=('17131b','cloth'),shoe=('1b1820','leather'),sole=('111014','plain'),silver=('b9b6c4','metal'),gem=('17131d','plain'),pearl=('dcd8e2','plain'),bag=('221e27','leather'))
UVK=dict(hair=.9,skin=1.1,face=5.,cil=.4,boucle=.6,collar=1.5,panel=1.6,tights=.6,bande=.8,short=.35,sole=.5,trim=1.1,bag=.9)
# buste genereux et couvert (du meme ordre que Rosa), taille marquee
T=[(.90,.10,.09,.008),(.95,.158,.123,.010),(1.02,.146,.108,.006),(1.10,.112,.087,-.002),(1.19,.119,.091,-.005),(1.29,.144,.122,-.022),(1.355,.162,.150,-.036),(1.41,.161,.1265,-.0135),(1.48,.147,.092,.010),(1.525,.086,.070,.008),(1.555,.056,.056,-.002)]
OUTER=[]   # bord du col marin, releve pour y peindre les lignes noires
def draper(b):
    """pose un point sur l'habit deja modele : premier obstacle vu du dehors, plus une epaisseur"""
    t=BVHTree.FromPolygons([V(v) for v in b.v],b.f)
    def f(p,d,c=None):
        p=V(p); c=V(c) if c else V((0,-.01,p.z)); n=(p-c).normalized(); h=t.ray_cast(c+n*.7,-n)[0]; return c+n*((h-c).length+d) if h else p
    return f
def noeud(b,pid,c,u,v,n,k,w,side='C',tail=1.5,trim=None,wt=None):
    """noeud a deux coques et deux pans ; trim : dentelle qui depasse derriere"""
    c,u,v,n=V(c),V(u).normalized(),V(v).normalized(),V(n).normalized()
    for x in(-1,1):
        for q,g,o in((pid,1,0),*(((trim,1.0,-.035),) if trim else ())):
            e=.09 if q==trim else 0
            b.loft(q,[[c+u*x*k*(a+(e if a>.9 else 0))+v*k*((h+e)*i+up)+n*k*(t*j*(.4 if e else 1)+o) for i,j in((-1,-1),(-1,1),(1,1),(1,-1))] for a,h,t,up in((.06,.16,.10,0),(.55,.46,.19,.04),(1,.42,.10,.05))],w,side)
            if tail: b.loft(q,[[c+u*x*k*(a+(h+e)*i)-v*k*(z+(e if z>1 else 0)+.10*i*x*(z>1))+n*k*(.05*j+.06+o) for i,j in((-1,-1),(-1,1),(1,1),(1,-1))] for a,h,z in((.10,.09,.02),(.34,.20,tail*.55),(.50,.25,tail))],wt or w,side)
    b.ball(pid,c+n*k*.08,k*.20,w,side,n=8,m=4)
def coeur(b,pid,c,r,u,v,n,w,d=0,h=.3):
    c=V(c); n=V(n).normalized(); P=[(0,-1),(.55,-.40),(.95,.15),(.85,.62),(.45,.80),(0,.42),(-.45,.80),(-.85,.62),(-.95,.15),(-.55,-.40)]
    b.loft(pid,[[c+u*x*r*k+v*y*r*k+n*(d+q*r) for x,y in P] for k,q in((1,-.2),(1,h*.6),(.75,h))],w)
def build(b):
    wT,wS=b.K.wT,b.K.wS
    # jambes galbees (z, largeur, epaisseur, decalage vers l'arriere) : bas noirs opaques a bordure au-dessus du genou, short ample jusque sous la mi-cuisse, cache par l'ourlet debout
    b.torso(T,[(1.02,'short'),(1.555,'dress')])
    g=lambda z:.94+.06*max(sst(.18,.10,z),sst(.66,.76,z))
    jb=lambda p,L,caps=(0,0),n=12:b.loft(p,[ring(b.K.legc(z)+Y*o,a*g(z),c*g(z),n,e=2.1,ph=.5) for z,a,c,o in L],b.K.wL,'B',caps)
    jb('skin',[(.80,.078,.088,.002),(.70,.071,.081,.001),(.635,.0655,.0745,.0),(.570,.0590,.0680,-.001)])
    jb('tights',[(.580,.0605,.0695,-.001),(.556,.0588,.0683,-.002),(.530,.0575,.0680,-.004),(.495,.0535,.0625,-.001),(.440,.0535,.0640,.006),(.380,.0535,.0655,.009),(.300,.0455,.0560,.007),(.210,.0360,.0440,.003),(.150,.0315,.0385,.001),(.100,.0325,.0400,.0)])
    jb('bande',[(.5895,.0600,.0690,-.001),(.5900,.0650,.0740,-.001),(.5500,.0622,.0717,-.002),(.5495,.0580,.0675,-.002)])
    jb('short',[(.965,.098,.116,.003),(.88,.104,.120,.003),(.79,.103,.118,.002),(.683,.097,.110,.001),(.685,.074,.085,.001)],(1,0))
    b.loft('jabot',[ring((0,y,z),r,r*1.04,10) for z,r,y in((1.535,.0585,-.003),(1.560,.0525,-.006),(1.582,.0500,-.011),(1.584,.0440,-.011))],{'chest':.5,'neck':.5},caps=(0,0))
    # epaules en dentelle, volant, manches amples, poignets blancs
    b.arm('lace',[(-.055,.028,.025),(-.03,.054,.050),(.03,.074,.068),(.090,.070,.064),(.100,.052,.048)],caps=(1,0),n=12)
    D=draper(b)
    b.loft('flounce',[[b.at(t)+(U*math.cos(a)*r+S*math.sin(a)*r*.92)*(1+(w if i%2 else -w)) for i,a in enumerate(2*math.pi*j/20 for j in range(20))] for t,r,w in((.074,.066,0),(.076,.078,0),(.128,.092,.07),(.126,.084,.07),(.100,.060,0))],b.K.wA,'B',caps=(0,0))
    b.arm('dress',[(.095,.060,.055),(.16,.064,.058),(.24,.061,.056),(.30,.064,.058),(.38,.070,.062),(.435,.068,.060),(.462,.046,.041)],n=12); b.arm('cuff',[(.452,.040,.035),(.454,.049,.043),(.505,.047,.041),(.510,.034,.030)],n=12); b.hand('skin')
    # jupe plissee au genou, volant blanc
    R=[(1.062,.123,.099,.0),(1.035,.148,.118,.002),(1.00,.170,.139,.003),(.95,.190,.160,.005),(.865,.219,.194,.007),(.780,.243,.220,.009),(.702,.263,.241,.010)]; gown(b,'skirt',R,n=36,wav=.10,k=18); b.skirt('frill',[(.730,.230,.208,.010),(.700,.243,.222,.010),(.650,.278,.257,.010),(.642,.280,.259,.010),(.654,.264,.243,.010)],n=36,wav=.11,k=18)
    b.belt('bow',1.072,.118,.093,h=.016,e=2.4,th=.008,y=-.001)
    # devant boutonne entre deux dentelles, d'un seul tenant de la poitrine a l'ourlet
    def av(z):   # avancee du devant
        if z<1.062: q=R[::-1]; return -np.interp(z,[r[0] for r in q],[r[3]-r[2]*(1+.10*(6-i)/7) for i,r in enumerate(q)])
        return -D((0,-.3,z),0).y+(.010 if z<1.10 else .002)
    Zs=[1.335,1.27,1.19,1.12,1.085,1.045,.98,.90,.82,.745,.677]; P=[]
    for z in Zs:
        y=-av(z)-.004; c=lambda x:V((x,y+x*x*(5.5 if z>1.1 else 2.2),z)); P.append([c(-.036),c(-.018),c(.018),c(.036)]+[c(x)+Y*.016 for x in(.036,-.036)])
    b.loft('panel',P,wS)
    for z in(1.225,1.140,1.010,.923,.836,.749): b.ball('pearl',(0,-av(z)-.006,z),.0088,wS,n=7,m=4,sq=(1,.7,1))
    for x in(-1,1):   # boucles en coeur a la taille
        p=D((.085*x,-.2,1.105),.007); n=V((.62*x,-1,0)).normalized(); u=n.cross(Z); coeur(b,'silver',p,.027,u,Z,n,wT); coeur(b,'gem',p,.0165,u,Z,n,wT,.003,.45)
    # col marin : large, pose sur les epaules, bord fronce
    I=[(0,.074,1.546),(.030,.070,1.549),(.058,.044,1.556),(.066,.006,1.557),(.060,-.040,1.545),(.048,-.080,1.510),(.028,-.125,1.440),(.006,-.160,1.378)]
    O=[(0,.130,1.395),(.075,.128,1.393),(.142,.110,1.400),(.166,.030,1.500),(.158,-.040,1.488),(.128,-.098,1.440),(.078,-.140,1.390),(.012,-.165,1.348)]
    Mx=lambda A_,t:V([float(np.interp(t,range(8),[a[k] for a in A_])) for k in range(3)]); C0=(0,-.01,1.36); ts=[i*.5 for i in range(15)]; S_=[]; OUTER.clear()
    H_=[]
    for t in ts:
        i,o=Mx(I,t),Mx(O,t); q=[D(i.lerp(o,k),.010+.005*math.sin(math.pi*k)+.011*math.exp(-((t-3.3)/1.1)**2)*min(1,k*2),C0) for k in(0,.25,.5,.75,1)]; H_.append(q)
    c0=V(C0); r_=np.array([[(p-c0).length for p in q] for q in H_])   # aucun creux entre l'epaule et la manche
    for _ in range(6): r_[1:-1]=np.maximum(r_[1:-1],(r_[:-2]+r_[2:])/2-.0004)
    for t,q,l in zip(ts,H_,r_):
        q=[c0+(p-c0).normalized()*float(e) for p,e in zip(q,l)]
        if t==0:
            for p in q: p.x=0
        OUTER.append(tuple(q[-1])); nn=[(p-V(C0)).normalized() for p in q]; S_.append(q+[p-n*.006 for p,n in zip(q[::-1],nn[::-1])])
    b.loft('collar',S_,CH,'B')
    F=[]; m=24
    for j in range(m+1):   # fronce blanche tout autour
        t=7*j/m; a,z_=V([float(np.interp(t*2,range(15),[q[k] for q in OUTER])) for k in range(3)]),Mx(I,t); d=(a-z_).normalized(); n=(a-V(C0)).normalized(); w=(.006 if j%2 else -.003)*(0<j<m); r=[a-d*.006+n*.0005,a+d*.020+n*w,a+d*.018+n*(w-.004),a-d*.006-n*.005]
        if j==0:
            for p in r: p.x=0
        F.append(r)
    b.loft('frill',F,CH,'B')
    # grand noeud borde de dentelle, broche ovale
    c=D((0,-.3,1.345),.020); noeud(b,'bow',c,X,Z+Y*.15,-Y,.100,CH,tail=1.45,trim='trim'); disc(b,'silver',c+V((0,-.024,0)),(0,-1,0),[(0,.017),(.006,.017),(.008,.013)],CH,m=10); b.ball('gem',c+V((0,-.031,0)),.013,CH,n=8,m=4,sq=(.85,.55,1.1))
    D=draper(b)   # la bandouliere passe par-dessus le col
    # sac a partitions plat contre la hanche droite, bandouliere du meme cote
    sw=dict(wS(V((-.17,.05,.93)))); g=V((.12,1,0)).normalized(); h_=V((.34,-.04,1)).normalized(); f=g.cross(h_).normalized(); f=f if f.x<0 else -f; h_=g.cross(f).normalized(); h_=h_ if h_.z>0 else -h_; c=V((-.212,.060,.935))
    b.box('bag',c,(.019,.072,.056),sw,ax=f,ay=g,az=h_,bev=.2); b.box('bag',c+f*.013+h_*.016,(.011,.075,.044),sw,ax=f,ay=g,az=h_,bev=.25); b.box('silver',c+f*.025-h_*.018,(.003,.010,.012),sw,ax=f,ay=g,az=h_)
    e0,e1=(c+g*k*.060+h_*.046-f*.004 for k in(-1,1)); q=[e0]+[D(p,.0065+.008*sst(1.36,1.44,p[2]),(p[0]*.85,0,min(p[2],1.38))) for p in((-.130,-.09,1.075),(-.112,-.10,1.16),(-.114,-.12,1.27),(-.116,-.12,1.38),(-.114,-.10,1.47),(-.112,-.05,1.53),(-.112,.01,1.55),(-.112,.06,1.52),(-.112,.11,1.44),(-.112,.12,1.34),(-.112,.10,1.20),(-.132,.09,1.075))]+[e1]
    b.loft('bag',[[p+Vt*.0095*i+Nn*.003*j for i,j in((-1,-1),(-1,1),(1,1),(1,-1))] for p,Vt,Nn in frames(q)],lambda v:sw if v.z<1.0 else wT(v)); [b.ball('silver',p,.009,sw,n=6,m=4) for p in(e0,e1)]
    # babies a grosse semelle, bride et boucle
    f=lambda *q:b.foot('shoe',*q); p=.024; Kf=b.K; sm=lambda L:b.loft('sole',[[Kf.fb+Kf.fd*t+Kf.fs*x*w+Z*h for x,h in((-1,z0),(1,z0),(1,z1),(-1,z1))] for t,w,z0,z1 in L],FT,'B')
    # babies : talon et bout raccourcis, contrefort arrondi, semelle epaisse d'un seul tenant
    b.loft('shoe',[f(-.074,.027,.020+p,.080+p),f(-.066,.0365,.014+p,.102+p),f(-.020,.0425,.016+p,.112+p),f(.045,.0445,.010+p,.120+p),f(.105,.0480,.006+p,.092+p),f(.165,.0430,.006+p,.071+p),f(.203,.0260,.012+p,.052+p)],FT,'B')
    sm([(-.080,.032,.0,.022+p),(-.062,.0425,.0,.021+p),(.0,.0445,.0,.018+p),(.055,.0480,.0,.015+p),(.115,.0520,.0,.013+p),(.172,.0465,.003,.015+p),(.212,.0290,.010,.024+p)])
    Kf=b.K; B0=Kf.fb+Kf.fd*.060; b.loft('shoe',[[B0+Kf.fd*o+Kf.fs*x*r*.94+Z*(.086+h*r) for x,h in((-1.02,-.5),(-1.0,.35),(-.62,1.0),(0,1.24),(.62,1.0),(1.0,.35),(1.02,-.5))] for o,r in((-.012,.048),(-.011,.0545),(.011,.0535),(.012,.047))],FT,'B'); qn=(Kf.fs*.62+Z).normalized(); qu=(Kf.fs-Z*.62).normalized(); q=B0+Kf.fs*.027+Z*.1395+qn*.0065; b.box('boucle',q,(.0045,.0165,.0150),FT,'B',ax=qn,ay=Kf.fd,az=qu); b.box('gem',q+qn*.003,(.0035,.0092,.0076),FT,'B',ax=qn,ay=Kf.fd,az=qu)
    # tete
    visage(b); b.loft('choker',[ring((0,-.0125,z),r,r*1.07,12) for z,r in((1.583,.044),(1.584,.0505),(1.606,.0495),(1.607,.043))],{'neck':1},caps=(0,0)); b.ball('silver',(0,-.0675,1.590),.007,{'neck':1},n=6,m=4,sq=(.8,.6,1.3))
    # carre court d'un seul tenant : il epouse la tete, longe les joues et rentre aux pointes
    n=23; G=[]
    for z,a,cc,g in((1.922,.002,.002,40),(1.911,.050,.064,40),(1.888,.080,.101,44),(1.845,.098,.119,54),(1.790,.105,.126,60),(1.735,.108,.128,61),(1.690,.107,.125,61),(1.655,.102,.117,60),(1.628,.091,.103,58),(1.633,.072,.082,60)):
        G.append([V((a*math.sin(t),HY-cc*math.cos(t),z+((.005 if j%2 else -.004) if z<1.64 else 0))) for j,t in enumerate(math.radians(g+(360-2*g)*j/(n-1)) for j in range(n))])
    b.loft('hair',G,HD,caps=(0,0),closed=False)
    n=21; F=[]; I_=[0,.011,.002,.009,.001,.012,.003,.008,.0,.010,.002]   # frange droite en meches (volume ferme)
    for a,cc,z in((.016,.004,1.926),(.050,.066,1.914),(.082,.105,1.888),(.099,.123,1.846),(.103,.127,1.812),(.101,.124,0)):
        r=[]
        for d in(0,.009):
            q=[]
            for i in range(n):
                u=i/(n-1)*2-1; t=math.radians(72*u); h=z or 1.7795+I_[i%11]*.8-.016*max(0,abs(u)-.72)/.28; q.append(V((max(.001,a-d)*math.sin(t),HY-max(.001,cc-d)*math.cos(t),h-(d if z>1.82 else 0))))
            r+=q if d==0 else q[::-1]
        F.append(r)
    b.loft('hair',F,HD)
    for x in(-1,1):   # noeuds, et pendants qui depassent sous les cheveux
        noeud(b,'hbow',(.101*x,HY-.066,1.852),V((.84*x,.52,.10)),V((-.10*x,0,1)),V((.55*x,-.82,.18)),.044,HD,tail=1.35)
        b.tube('silver',[(.079*x,HY-.006,1.655),(.079*x,HY-.006,1.607)],.0022,HD,n=4,up=X); b.ball('silver',(.079*x,HY-.006,1.604),.0062,HD,n=6,m=4); b.ball('gem',(.079*x,HY-.006,1.591),.0065,HD,n=6,m=4,sq=(1,1,1.5))
    for i,w in enumerate(b.w):   # tete a peine plus grande (detail() refait le calcul inverse)
        if w==HD: x,y,z=b.v[i]; b.v[i]=(x*BIG,HY+(y-HY)*BIG,1.66+(z-1.66)*BIG-LOW)
BIG,LOW=1.07,.012
# visage : ovale doux, petit menton (z, avant, demi-largeur, arriere)
TETE=[(1.642,.070,.016,.0),(1.6465,.083,.027,.02),(1.659,.0895,.040,.05),(1.680,.0905,.0575,.075),(1.704,.0905,.0715,.090),(1.732,.0895,.0795,.096),(1.760,.0885,.0820,.100),(1.788,.0910,.083,.102),(1.826,.088,.081,.102),(1.866,.070,.067,.088),(1.896,.036,.034,.050)]
OX,OZ,OW=.0372,1.7440,.0246   # oeil : ecart, hauteur, demi-largeur
MZ,MW=1.6805,.0223            # bouche : hauteur, demi-largeur
def paupiere(e):
    """bord de la paupiere du haut, selon e (-1 coin du nez, 1 coin dehors)"""
    return np.minimum(.0130*np.clip(1-np.abs(np.asarray(e)*.98-.04)**2.4,0,1)**.62,.0101)+.0026*np.asarray(e)
def bas(e): return -.0148*np.clip(1-np.abs(np.asarray(e))**2.2,0,1)**.62+.0026*np.asarray(e)
def relief(x,z):
    g=lambda a,b_:math.exp(-a*a-b_*b_); a=abs(x)
    return (-.0085*g((a-.036)/.023,(z-1.747)/.018)+.0050*g((a-.036)/.016,(z-1.744)/.0135)+.0012*g((a-.034)/.030,(z-1.778)/.009)
        +.0062*g((a-.043)/.022,(z-1.709)/.017)+.0024*g(x/.026,(z-1.682)/.015)
        +.0032*g(x/.0165,(z-1.6750)/.0044)+.0026*g(x/.0165,(z-1.6842)/.0034)-.0014*g(x/.017,(z-1.6655)/.0040)+.0062*g(x/.019,(z-1.655)/.010))
def tour(z):
    q=[r[0] for r in TETE]; return [float(np.interp(z,q,[r[k] for r in TETE])) for k in(1,2,3)]
def peau(x,z,d=0):
    f,a,_=tour(z); s_=min(1,abs(x)/a)**1.25; return V((x,HY-f*sp(math.sqrt(1-s_*s_),2.5)-relief(x,z)-d,z))
def visage(b):
    b.head(fem=True,nose=(1,0,1),neckr=.90,rows=TETE,shell=False,ears=False); U_=[0,.09,.19,.31,.43,.55,.68,.81,.92]; R=[]; Q=[]
    for z in(1.642,1.6465,1.653,1.660,1.6665,1.672,1.6765,1.6805,1.6845,1.690,1.699,1.709,1.719,1.729,1.738,1.747,1.756,1.765,1.775,1.788,1.826,1.866,1.896):
        f,a,k=tour(z); h=[peau(a*u,z) for u in U_]+[V((a*sp(math.sin(t),2.5),HY-(f if t<1.6 else k)*sp(math.cos(t),2.5),z)) for t in map(math.radians,(90,112))]
        R.append([V((-p.x,p.y,p.z)) for p in h[:0:-1]]+h); q=[h[-1]]+[V((a*sp(math.sin(t),2.5),HY-k*sp(math.cos(t),2.5),z)) for t in map(math.radians,(140,180))]; Q.append(q+[V((-p.x,p.y,p.z)) for p in q[1::-1]])
    m=len(R[0]); vs=[p for q in R for p in q]; fs=[[i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j] for i in range(len(R)-1) for j in range(m-1)]+[list(range(m))]; b.part('face',vs,fs,HD); b.loft('skin',Q,HD,caps=(0,0),closed=False)
    # tout petit nez : arete a peine levee, bout discret
    b.loft('face',[[peau(-w,z,-.004),peau(-w*.40,z+u,d),peau(w*.40,z+u,d),peau(w,z,-.004)] for z,w,d,u in((1.737,.0050,.0000,0),(1.727,.0055,.0022,0),(1.7185,.0068,.0060,.0010),(1.7135,.0076,.0072,.0024),(1.7080,.0060,.0022,.0006))],HD)
    # trait de paupiere en volume, avec sa pointe
    P=[peau(OX+e*OW,OZ+float(paupiere(e))+o,.0010) for e,o in((-1.0,.0),(-.82,.0),(-.5,.0004),(-.1,.0008),(.3,.0010),(.65,.0012),(.92,.0016),(1.16,.0046),(1.42,.0092))]
    b.tube('cil',P,[(k,k) for k in(.0006,.0012,.0017,.0021,.0024,.0027,.0027,.0017,.0002)],HD,'B',n=4,up=Z)
def frames(q):
    """ruban a plat sur le corps : tangente, largeur, dehors"""
    for i,p in enumerate(q):
        t=(q[min(i+1,len(q)-1)]-q[max(i-1,0)]).normalized(); n=V((0,p.y,max(0,p.z-1.42)*1.4)) if p.z>1.05 else V((-1,0,0)); u=t.cross(n.normalized()).normalized(); yield p,u,u.cross(t).normalized()
def dist(P,L):
    d=np.full(len(P),9.)
    for a,b in zip(L,L[1:]):
        a,b=np.array(a),np.array(b); e=b-a; t=np.clip((P-a)@e/(e@e+1e-12),0,1); d=np.minimum(d,np.linalg.norm(P-a-t[:,None]*e,axis=1))
    return d
def dentelle(c,m,sol,fil,s=1.0,a=1.0):
    """motif de dentelle : rosaces et fils sur un fond opaque"""
    p=c.pos*s; u=(c.x+c.y*.7)*s; n=np.array(noise(p,62,21)); c.mix(m,sol,a); c.mix(m,fil,a*.55*st(.55,.85,np.maximum(np.abs(np.sin(u*300+p[:,2]*300)),np.abs(np.sin(u*300-p[:,2]*300))))); c.mix(m,fil,a*st(.53,.58,n)); c.mix(m,sol,a*.7*st(.70,.74,n))
def detail(c):
    up=c.M('hair','cil','face')|(c.M('skin')&(c.z>1.605)&(c.ax<.12)); f=np.where(up,1/BIG,1.); c.x=c.x*f; c.ax=np.abs(c.x); c.z=np.where(up,1.66+(c.z+LOW-1.66)/BIG,c.z)
    m=c.mix; x,z,ax=c.x,c.z,c.ax; f=c.M('face'); c.hd=f|(c.M('skin')&(z>1.45)&(ax<.12)); fv=f&(c.y<-.03); E=lambda d,w=.00045:st(w,-w,d); g=lambda u,v:np.exp(-u*u-v*v)
    # teint de porcelaine, joues a peine rosees, ombres presque absentes
    m(c.hd,'fbe8e2',.92); c.glow[c.hd]=.50; m(fv,'f4a9a6',.26*g((ax-.050)/.016,(z-1.713)/.010)); m(fv,'e9b8ae',.40*g(ax/.0055,(z-1.7065)/.0020)); m(fv,'e6b4ae',.30*g(ax/.010,(z-1.6675)/.0028)); m(fv,'fff8f4',.7*g(ax/.0022,(z-1.7165)/.0030))
    # yeux : fard gris-violet doux, grand iris sombre a demi couvert, reflets, trait net
    dx=ax-OX; ex=dx/OW; ez=z-OZ; hi=paupiere(ex); lo=bas(ex); w=np.abs(ex)<1; ins=E(ez-hi)*E(lo-ez)*E(np.abs(dx)-OW)
    m(fv,'7a6484',.74*st(.0125,.001,ez-np.where(w,hi,.003))*(ez>0)*st(1.40,.75,np.abs(ex-.12))); m(fv,'8b7690',.30*st(.0060,.0005,lo-ez)*(ez<0)*st(-.3,.8,ex)*st(1.3,.9,ex))
    m(fv,'f1ecf2',ins); m(fv,'a79db0',ins*.75*st(.0060,.0,hi-ez))
    xi=x-np.sign(x)*(OX-.0008); q=np.hypot(xi/.0156,(ez+.0016)/.0166); m(fv,'16141c',ins*E(q-1,.035)); m(fv,'3c3b48',ins*E(q-.87,.05)); m(fv,'85849a',ins*E(q-.84,.08)*.85*st(-.001,-.012,ez)); m(fv,'08070b',ins*E(q-.43,.05)); m(fv,'16141c',ins*E(q-.9,.05)*.65*st(.0065,.0005,hi-ez))
    m(fv,'ffffff',ins*E(np.hypot(xi+.0050,(ez-.0034)*.95)-.0038)); m(fv,'d8d6e6',ins*.8*E(np.hypot(xi-.0056,ez+.0090)-.0021))
    m(fv&(ex>-1.04)&(ex<1.04),'120c14',E(np.abs(ez-hi-.0006)-(.0016+.0010*np.clip(ex,-.6,1)))); t=np.clip((ex-.86)/.56,0,1); m(fv,'120c14',E(np.abs(ez-.0042-t*.0072)-.0020*(1-t))*(ex>.86)*(ex<1.42))
    m(fv,'2a1f2c',.85*E(np.abs(ez-lo+.0002)-.0006)*st(-.55,.35,ex)*(ex<1)); m(fv,'7a6276',.55*E(np.abs(ez-hi-.0056-.0012*ex)-.0004)*st(.95,.6,np.abs(ex)))
    for k in(.52,.80): m(fv,'120c14',E(np.abs(dx-k*OW-(lo-ez)*(.35+.4*k))-.0005)*(ez<lo)*st(-.0042,-.0030,ez-lo)*.9)
    # sourcils fins et poses
    k=(ax-.0375)/.0195; m(fv,'322a38',.9*E(np.abs(z-1.7750-.0013*np.sign(x)-.0030*np.cos((k-.25)*1.35))-.0011*(1.1-.45*np.clip(k,-1,1)))*E(np.abs(k)-1,.05))
    # levres noires pleines, arc de Cupidon net, bouche fermee, sourire en coin du cote gauche (+x)
    zz=z-MZ-6.5*(ax**2-MW**2*.42)-.0046*st(.001,.0225,x); k=np.clip(1-(ax/MW)**2,0,1); u=.0066*k**.95*(1-.42*np.exp(-(ax/.0031)**2))+.0002; l=.0086*k**.80
    B_=E(zz-u)*E(-l-zz)*E(ax-MW); m(fv,'1c121e',B_); m(fv,'7d6b86',.55*B_*g((x-.0035)/.0060,(zz+.0046)/.0012)); m(fv,'4a3c50',.5*B_*g((ax-.0052)/.0034,(zz-.0036)/.0009)); m(fv,'060307',E(np.abs(zz)-.00045)*E(ax-MW-.0014))
    # tissus
    d=c.M('dress'); jb=c.M('jabot')|(d&(c.y<0)&(z>1.34)&(ax<.075)); dentelle(c,jb,'262230','403949'); dentelle(c,c.M('lace'),'6e5c6b','1e1a24',.8)
    m(d|c.M('skirt','flounce'),'4c4660',.30*st(.3,.9,c.nz)); k=c.M('skirt'); m(k,'17151d',.60*(np.cos(c.ang*18)<-.35)); [c.line(k,z-h,.0050,'eeeaf0') for h in(.757,.777)]
    o=c.M('collar'); q=np.stack([ax,c.y,z],1); D=dist(q,OUTER); [c.line(o,D-h,.0030,'1c1922') for h in(.017,.029)]
    fr=c.M('frill'); m(fr,'b9b0c0',.35*st(.25,-.6,c.nz)); c.glow[fr&(z<.667)]=.75; cu=c.M('skin')&(z<.9)&(ax<.25); c.glow[cu]=.55; u=c.M('cuff'); [c.line(u,c.tarm-h,.0034,'1c1922') for h in(.472,.487)]
    p=c.M('panel'); g=.0285+.0025*np.abs(np.sin(z*150)); m(p&(ax>.0215)&(ax<g+.006),'ece6ea'); m(p&(np.hypot(ax-.0285,((z*48)%1-.5)/48)<.0026),'3a3444'); m(p&(np.abs(ax-.0205)<.0010),'15131a',.8)
    t=c.M('trim'); m(t,'8f869a',.55*st(.45,.65,np.abs(np.sin(x*210)*np.sin(z*210))))
    s=c.M('shoe'); fd=np.array(tuple(K.fd)); al=(q-np.array(tuple(K.fb)))@fd; m(s,'7a7488',.7*st(.5,.9,c.nz)*(np.abs(al-.18)<.05)); m(s&(al>.058)&(al<.108)&(ax*0+np.abs((q-np.array(tuple(K.fb)))@np.array(tuple(K.fs)))<.036)&(c.nz>.1),'433b48')
    h=c.M('hair'); V_='6a45a8'; an=np.arctan2(x,-(c.y-HY)); sr=np.sin(an*31+np.sin(an*13)*1.7); s2_=np.sin(an*17+1.3)
    m(h,V_,.70*st(1.690,1.628,z)*(.30+.70*st(-.5,.6,s2_))); m(h,'7a58b4',.55*st(.035,.012,np.min([np.abs(an-q) for q in(-2.6,-1.95,-1.32,-.47,.24,.70,1.55,2.15,2.85)],0))*st(1.89,1.83,z))   # dessous et fines meches violettes
    zc=1.852+.0065*sr+.004*s2_; m(h,'8579a4',.62*st(.0125,.0015,np.abs(z-zc)*(1.15+.5*s2_))*st(-.75,.1,sr)); m(h,'c0b6d6',.40*st(.0040,.0005,np.abs(z-zc))*st(.1,.8,sr)); m(h,'121016',.55*st(.90,1.,np.sin(an*31+2.2))*(z<1.84))
    m(c.M('bow','hbow'),'5a5270',.45*st(.45,.95,c.nz)); b=c.M('bag'); m(b,'5a5266',.35*st(.5,.95,c.nz))
