from machines import *
META=dict(name='Amédée Soupape',era='Belle Époque',role='Armure à vapeur : ne perd ni son calme, ni sa pression',weapon='steam',color='3f7a5c')
K=Skel(shx=.222,hip=.096,knee=.132,ank=.156,hand=1.08,scale=1.04)
PUSH=(-.045,-.070,.015)
HOLD={w:dict(G=(-.26,-.25,1.17),F=(.16,-1,.02),one=True) for w in('musket','steam','tommy','kalash','laser','acid')}
STANCE=dict(hz=-.022,slean=-4,hyaw=5,look=(-5,-2,2),fL=(.21,-.09,0,14,0),fR=(.21,.09,0,22,0))
MATS=dict(vert=('2f6b50','metal'),laiton=('e0aa48','metal'),cuivre=('c0693c','metal'),tole=('3a3d48','metal'),fer=('5c626e','metal'),suie=('15141a','plain'),feu=('ff8a2a','glow'),cadran=('fbf3dc','plain'),verre=('fff2cc','plain'),paup=('c0693c','metal'),creme=('f4ead2','plain'),cuir=('5a3422','leather'),ruban=('8a2a34','cloth'))
UVK=dict(verre=2.2,cadran=2.0,feu=.5,suie=.4,fer=.7,creme=.8,laiton=.9)
CG,QG,RG=(.0480,-.1130,1.7560),(.22,-1,.03),.0330   # l'oeil gauche est un manometre
CD,QD,RD=(-.0480,-.1080,1.7560),(-.22,-1,.03),.0315   # le droit, un hublot
def tete(b):
    """tete de chaudiere : dome de cuivre, bacchantes de laiton, tuyau de poele en haut-de-forme"""
    b.loft('cuivre',[ring((0,-.006,z),r,r,12) for z,r in((1.530,.090),(1.540,.102),(1.560,.092),(1.575,.070),(1.600,.066),(1.640,.062))],cou_tete,caps=(0,0))
    crane(b,'cuivre',[(1.615,.052,.050,.050,-.020),(1.626,.082,.080,.080,-.020),(1.680,.096,.094,.094,-.020),(1.740,.099,.098,.098,-.020),(1.800,.096,.094,.096,-.020),(1.836,.082,.080,.084,-.020),(1.850,.060,.060,.062,-.020)],16,2.1,HD)
    for z,a in((1.694,.0975),(1.806,.0965)): b.loft('laiton',[ring((0,-.020,z+h),r,r,14) for h,r in((-.012,a-.006),(-.010,a+.006),(.010,a+.006),(.012,a-.006))],HD,caps=(0,0))
    rivets(b,'laiton',[(V((math.sin(t)*.1035,-.020-math.cos(t)*.1035,1.806)),(math.sin(t),-math.cos(t),0)) for t in(2*math.pi*(i+.5)/8 for i in range(8))],.0062,HD,n=4)
    cadran(b,CG,QG,RG,HD,m=12); disc(b,'laiton',CD,QD,((-.014,RD*1.04),(.002,RD*1.24),(.012,RD*1.20),(.013,RD*1.02),(.004,RD)),HD,m=12); disc(b,'verre',CD,QD,((.004,RD),(.010,RD*.72),(.013,RD*.2)),HD,m=10)
    q,u,v=repere(QD); o=V(CD)+q*.010; b.loft('paup',[[o+q*d+u*RD*k*math.cos(t)+v*max(RD*.42,RD*k*math.sin(t)) for t in(math.pi*i/8 for i in range(9))] for d,k in((-.004,1.0),(.008,.92),(.011,.55))],HD)
    b.tube('laiton',lisse([V((.004,-.122,1.700)),V((.034,-.146,1.694)),V((.070,-.138,1.678)),V((.100,-.112,1.690)),V((.112,-.098,1.718)),V((.100,-.100,1.732))],9),[(.013,.012),(.017,.016),(.017,.016),(.015,.014),(.012,.011),(.009,.009),(.007,.007),(.005,.005),(.002,.002)],HD,'B',n=7,up=Z)
    b.box('suie',(0,-.106,1.658),(.036,.010,.017),HD,bev=.2); [b.box('laiton',(.018*i,-.116,1.658),(.0042,.005,.018),HD,bev=.2) for i in(-1,0,1)]
    # tuyau de poele et son bord ; soupape sur la tempe
    i0=len(b.v); b.loft('tole',[[V((a*math.sin(t),-.020-c*math.cos(t),1.846+z+.014*abs(math.sin(t))**2*(a>.10))) for t in(2*math.pi*i/14 for i in range(14))] for a,c,z in((.078,.080,.0),(.126,.134,-.002),(.128,.136,.004),(.080,.082,.008))],HD,caps=(0,0)); cheminee(b,(0,-.020,1.850),.175,.077,HD,'tole','laiton','suie',12); b.loft('ruban',[ring((0,-.020,1.850+z),r,r,14) for z,r in((.026,.074),(.027,.0805),(.054,.0810),(.055,.074))],HD,caps=(0,0)); pencher(b,i0,Rx(-3)@Ry(5),(0,0,0),1.85)
    for x in(-1,1): disc(b,'laiton',(.094*x,-.012,1.745),(x,0,0),((0,.030),(.014,.028),(.018,.018),(.030,.014),(.032,.002)),HD,m=12)
def buste(b):
    caisson(b,'tole',[(.900,.100,.092,.004),(.912,.140,.118,.004),(1.000,.152,.128,.004),(1.020,.140,.118,.004)],HP,n=18,e=2.4); b.belt('cuir',.990,.152,.130,h=.022,y=.004,n=18,th=.008); b.box('laiton',(0,-.142,.990),(.030,.008,.026),HP,bev=.15); accordeon(b,'cuir',1.012,1.110,3,.128,.112)
    w=lambda v:{'spine':1} if v.z<1.17 else CH; g=lambda z,a,c,y:ring((0,y,z),a,c,18,e=2.15)
    b.loft('vert',[g(*r) for r in((1.085,.110,.100,-.006),(1.098,.150,.136,-.008),(1.125,.176,.160,-.010),(1.200,.194,.178,-.012),(1.300,.202,.186,-.012),(1.400,.200,.180,-.006),(1.455,.184,.160,.002),(1.500,.148,.124,.008),(1.530,.104,.092,.006))],w,caps=(1,1))
    for z,a,c,y in((1.145,.183,.167,-.010),(1.415,.199,.178,-.005)): b.loft('laiton',[ring((0,y,z+h),a+d,c+d,18,e=2.15) for h,d in((-.014,-.006),(-.012,.006),(.012,.006),(.014,-.006))],w,caps=(0,0)); rivets(b,'laiton',[(V(((a+.006)*sp(math.sin(t),2.15),y-(c+.006)*sp(math.cos(t),2.15),z)),(math.sin(t),-math.cos(t),0)) for t in(2*math.pi*(i+.5)/8 for i in range(8))],.0076,w,n=4)
    # grand manometre, porte du foyer, robinet, chaine de montre
    cadran(b,(0,-.192,1.335),(0,-1,.06),.060,CH,m=14)
    b.loft('fer',[ring((0,y,1.208),r*1.22,r*.72,14,X,Z,e=3) for y,r in((-.176,.056),(-.196,.056),(-.200,.048))],CH,caps=(0,0)); b.loft('feu',[ring((0,y,1.208),r*1.22,r*.72,14,X,Z,e=3) for y,r in((-.186,.050),(-.190,.020))],CH,caps=(0,1)); [b.box('fer',(.020*i,-.198,1.208),(.0045,.006,.036),CH,bev=.2) for i in(-2,-1,0,1,2)]
    b.tube('laiton',[(.118,-.140,1.255),(.134,-.186,1.250),(.136,-.196,1.222)],[(.011,.011),(.011,.011),(.009,.009)],CH,n=8,up=X); b.box('ruban',(.134,-.186,1.272),(.026,.007,.007),CH,bev=.3)
    b.tube('laiton',lisse([(-.150,-.112,1.300),(-.128,-.166,1.262),(-.092,-.182,1.268),(-.070,-.186,1.292)],9),[(.0042,.0042)]*9,CH,n=4,up=X); noeud_pap(b,(0,-.112,1.545),'ruban',CH,1.15)
    # au dos : bouteilles de cuivre, tuyaux, cle de remontage
    for x in(-1,1): b.loft('cuivre',[ring((.074*x,.196,z),r,r,12) for z,r in((1.180,.020),(1.196,.050),(1.215,.058),(1.400,.058),(1.425,.048),(1.442,.018))],CH); [b.loft('laiton',[ring((.074*x,.196,z+h),r,r,9) for h,r in((-.009,.054),(-.007,.0625),(.007,.0625),(.009,.054))],CH,caps=(0,0)) for z in(1.245,1.370)]; b.tube('laiton',lisse([(.074*x,.196,1.440),(.074*x,.196,1.480),(.060*x,.150,1.512),(.050*x,.080,1.520)],7),[(.0105,.0105)]*7,CH,n=7,up=X)
def bras(b):
    b.arm('cuir',annele(-.04,.262,4,.048,.056),n=8); a=K.SH+Z*.006
    for k,(r,d) in enumerate(((.108,.0),(.098,.040))): b.arm('vert',[(t+d,q*r/.108,q*r/.108*.96) for t,q in((-.072,.050),(-.056,.084),(-.020,.106),(.020,.108),(.044,.100),(.046,.080))],n=12,caps=(1,0),w=lambda v:EP) if not k else b.arm('laiton',[(.050,.080,.076),(.052,.103,.098),(.066,.102,.097),(.068,.080,.076)],n=12,w=lambda v:EP)
    disc(b,'laiton',a+V((.062,-.066,.052)),(.6,-.62,.5),((0,.022),(.008,.020),(.014,.008)),EP,'B',m=10); rotule(b,'laiton',K.EL,.052,.060,{'upper_arm.L':.5,'forearm.L':.5},'B',S); rotule(b,'cuivre',K.EL,.030,.066,{'upper_arm.L':.5,'forearm.L':.5},'B',S,9); bielle(b,'fer',b.at(.105,-.064,-.010),b.at(.330,-.070,-.012),.0125,K.wA,tige='laiton')
    b.arm('vert',[(.300,.044,.040),(.308,.066,.060),(.390,.078,.070),(.455,.070,.061),(.462,.048,.042)],n=14,caps=(1,1)); b.arm('laiton',[(.444,.060,.052),(.446,.0775,.0680),(.474,.0750,.0660),(.476,.056,.048)],n=12); b.arm('cuir',[(.470,.048,.040),(.53,.042,.033)],n=9); b.hand('cuir',fat=1.10); b.box('laiton',b.h(.050,.0,-.037),(.040,.044,.008),HN,'B',ax=A,ay=U,az=S,bev=.2)
def jambes(b):
    L=K.legc; b.leg('cuir',[(.965,.082,.090),(.84,.072,.078),(.62,.058,.064)],n=11)
    for t0,t1 in((-62,62),(118,242)): arcs(b,'vert',[(1.000,.168,.142,.004),(.930,.186,.158,.006),(.860,.198,.170,.008),(.852,.190,.162,.008)],t0,t1,9,w=b.K.wS)
    b.leg('vert',[(.800,.058,.064),(.794,.082,.090),(.700,.078,.086),(.625,.070,.078),(.619,.050,.056)],n=12); rotule(b,'laiton',L(.545),.060,.066,GENOU,'B'); b.ball('cuivre',L(.545)+V((0,-.052,0)),.040,GENOU,'B',n=10,m=5,sq=(1,.7,1)); bielle(b,'fer',L(.70)+V((0,.088,0)),L(.36)+V((0,.088,0)),.014,K.wL,tige='laiton')
    b.leg('vert',[(.470,.046,.052),(.464,.068,.076),(.360,.078,.088),(.220,.068,.076),(.165,.072,.082),(.160,.050,.058)],n=12); b.leg('laiton',[(.180,.056,.064),(.178,.0760,.0865),(.156,.0780,.0890),(.154,.056,.064)],n=12); b.leg('cuir',[(.17,.046,.050),(.09,.050,.056)],n=10); b.shoe('tole','suie',top=.120,k=1.12,heel=.034,toe=.262,tw=1.05)
    f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('laiton',[f(.176,.0700,.026,.108),f(.182,.0730,.024,.114),f(.236,.0560,.028,.098),f(.276,.0360,.034,.076)],FT,'B')
def build(b): buste(b); bras(b); jambes(b); tete(b)
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'ruban'); peindre_cadran(c,c.M('cadran')&(z>1.6),V(CG)+V(QG).normalized()*.006,QG,RG,18); peindre_cadran(c,c.M('cadran')&(z<1.6),(0,-.198,1.335),(0,-1,.06),.060,-28)
    regard(c,V((-CD[0],CD[1],CD[2]))+V((-QD[0],QD[1],QD[2])).normalized()*.010,(-QD[0],QD[1],QD[2]),RD,iris='3f8f7a',ri=.60,rp=.32,dx=.12,dy=-.10,pid='verre',cotes=(1,),fond='fff6dc',lueur=.55)
    v=c.M('vert'); m(v,'2f6b50',.55); m(v,'7ac8a0',.40*st(.45,.95,c.nz)); m(v,'16382c',.45*st(.55,.80,c.n1)); 
    q=c.M('cuivre'); m(q,'5aa08c',.45*st(.66,.80,noise(c.pos,24,17))*st(.3,-.5,c.nz)); m(q,'ffd0a0',.4*st(.5,.95,c.nz)); t=c.M('tole'); m(t,'8a90a0',.35*st(.5,.95,c.nz)); f=c.M('feu'); m(f,'ffe07a',.9*st(.040,.0,np.hypot(x,(z-1.200)*1.4))); m(f,'e8421a',.6*st(.55,.8,noise(c.pos,60,2)))
