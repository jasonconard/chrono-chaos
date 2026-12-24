from tetes import *
META=dict(name='Adjudante Grabuge',era='Conquête spatiale',role='Adjudante du bunker, n’a jamais ri (en service)',weapon='kalash',color='d8b06a')
K=Skel(shx=.176,hip=.084,knee=.124,ank=.150,hand=1.02,scale=1.01)
PUSH=(0,-.050,0)
GAP=.03
STANCE=dict(hz=-.040,slean=0,hyaw=4,hroll=2,sroll=-2,look=(-4,1,3),fL=(.23,-.12,0,8,0),fR=(.23,.12,0,20,0))
MATS=dict(skin=('a8704c','skin'),face=('a8704c','skin'),cil=('1a100c','plain'),sourcil=('3a2a22','hair'),hair=('4a3a34','hair'),
    combi=('3b3a38','cloth'),plaque=('d6b47c','plain'),plaque2=('b8935c','plain'),rouille=('b04e24','plain'),joint=('24221f','leather'),sangle=('5c4630','leather'),cheche=('9c3a22','cloth'),acier=('8c9298','metal'),gant=('34302c','leather'),botte=('4a3a2c','leather'),sole=('151210','plain'),visiere=('ff9a2c','plain'),thermos=('4f6a4a','metal'),voyant=('ffd24a','glow'))
UVK=dict(face=5.,cil=.4,sourcil=1.5,visiere=1.2,sole=.5,joint=.7,thermos=1.3,hair=.8,plaque=1.15)
F=Tete(rows=[(1.628,.074,.024,.0),(1.634,.089,.038,.02),(1.650,.0940,.0460,.05),(1.676,.0935,.0610,.075),(1.704,.0920,.0755,.090),(1.732,.0900,.0815,.096),(1.760,.0885,.0820,.100),(1.788,.0920,.0825,.102),(1.826,.088,.081,.102),(1.866,.070,.067,.088),(1.896,.036,.034,.050)],
    big=1.04,low=.008,oreilles=0,cou=1.02,ox=.0362,oz=1.7430,ow=.0218,oh=.0098,cap=.0062,ob=.0104,tilt=.0010,ri=.84,iris=('1c2018','5a6a48','a4b07e'),blanc='f2ece2',ombreoeil='a08878',fard='6a4030',fa=.55,fh=.0125,trait='1a100c',tl=.95,aile=.6,cils=0,pli=.9,
    bz=1.7730,bo=.0365,bl=.0215,bt=.0026,barc=.0020,binc=.0030,basym=-.0034,bc='2e201a',bv=.0030,mz=1.6690,mw=.0250,mc=-6.0,ms=.0026,lu=.0046,ll=.0066,lq=.25,lip='9c4038',reflet='d08a78',ra=.40,trl='3a1a14',tm=.0008,
    nw=1.45,nd=.0135,nz=1.7070,nl=.0330,nb=.0036,narine=.7,creux=.0100,joue=.0080,jz=1.715,arc=.0030,lv=.0020,mt=.0080,
    teint='b67c56',ta=.88,rose='b8523c',ra_=.28,ombre='643a28',clair='e2ae84',lum=.40,cerne=.30,sillon=.20,rides=.24)
T=[(.90,.10,.09,.008),(.95,.158,.124,.008),(1.02,.146,.110,.004),(1.10,.130,.098,-.002),(1.19,.134,.102,-.004),(1.29,.150,.116,-.010),(1.355,.162,.128,-.012),(1.41,.164,.118,-.002),(1.48,.150,.094,.010),(1.525,.090,.072,.008),(1.555,.060,.062,-.002)]
LOOSE=lambda v:v.y>.15 and v.z>1.45   # antenne
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T,'combi',n=16)
    # cuirasse : plastron en deux morceaux, dos, lames d'abdomen
    arcs(b,'plaque',[(1.245,.166,.134,-.010,-70,70),(1.262,.178,.146,-.010,-72,72),(1.335,.188,.152,-.012,-74,74),(1.405,.188,.146,-.004,-70,70),(1.465,.172,.126,.006,-60,60),(1.488,.150,.108,.010,-52,52)],0,0,n=9,w=wT,th=.016)
    arcs(b,'plaque',[(1.235,.166,.130,-.006,110,250),(1.250,.178,.142,-.006,108,252),(1.360,.186,.150,-.002,106,254),(1.455,.172,.124,.010,116,244),(1.490,.140,.104,.012,126,234)],0,0,n=9,w=wT,th=.016)
    for i,(z,a,c) in enumerate(((1.190,.156,.130),(1.140,.152,.126),(1.090,.156,.128))): arcs(b,'plaque2' if i%2==0 else 'plaque',[(z-.004,a-.008,c-.008,-.004,-56,56),(z,a,c,-.004,-58,58),(z+.040,a+.002,c+.004,-.005,-58,58),(z+.046,a-.008,c-.006,-.005,-56,56)],0,0,n=7,w=wT,th=.012)
    b.belt('joint',1.232,.160,.128,h=.010,y=-.008,n=18,th=.010)
    D=draper(b)
    # plastron : grille, voyant, crochet, bandeau rouille
    p=D((-.070,-.3,1.400),.004); n=V((-.42,-1,.12)).normalized(); u=n.cross(Z).normalized(); b.box('joint',p,(.034,.007,.022),CH,ax=u,ay=n,az=u.cross(n)); [b.box('acier',p+n*.007+Z*(.010*(i-1)),(.027,.003,.0028),CH,ax=u,ay=n,az=u.cross(n)) for i in range(3)]
    b.ball('voyant',D((-.112,-.3,1.368),.004),.0085,CH,n=6,m=3)
    # collerette et cheche poussiereux
    b.loft('plaque2',[ring((0,.006,z),a,c,16) for z,a,c in((1.488,.118,.100),(1.500,.136,.116),(1.545,.118,.112),(1.560,.108,.106),(1.556,.094,.092))],{'chest':1},caps=(0,0))
    scarf(b,'cheche',1.560,.070); b.tube('hair',[(0,.062,1.640),(.012,.112,1.585),(.020,.142,1.525),(.010,.156,1.465)],[(.020,.018),(.024,.020),(.021,.017),(.010,.009)],lambda v:HD if v.z>1.61 else {'chest':.6,'neck':.4} if v.z>1.55 else CH,n=6,up=X); b.box('cheche',(.012,.152,1.478),(.016,.014,.008),CH)   # tresse courte
    # radio dorsale basse
    b.box('plaque2',(0,.185,1.330),(.100,.050,.095),CH,bev=.16); b.box('joint',(0,.234,1.355),(.070,.006,.030),CH); b.box('rouille',(0,.234,1.275),(.084,.006,.016),CH); b.tube('acier',[(-.078,.190,1.40),(-.080,.196,1.60),(-.076,.204,1.80)],[(.007,.007),(.0045,.0045),(.0025,.0025)],CH,n=5,up=X); b.box('acier',(.055,.236,1.355),(.010,.006,.010),CH)
    # ceinturon, cartouchieres, thermos de cafe
    b.belt('sangle',1.028,.156,.120,h=.022,y=.003,n=18); b.box('acier',(0,-.128,1.028),(.032,.008,.022),HP); b.box('rouille',(0,-.135,1.028),(.016,.005,.011),HP)
    for x,y,k in((-.098,-.112,-.5),(.092,-.116,.5)): b.box('sangle',(x,y,1.005),(.030,.022,.040),HP,ax=V((1,k*1.0,0)).normalized(),ay=V((-k,1,0)).normalized()); b.box('joint',(x*1.02,y*1.12,1.030),(.031,.012,.014),HP,ax=V((1,k,0)).normalized(),ay=V((-k,1,0)).normalized())
    b.loft('thermos',[ring((-.186,.020,z),r,r,9) for z,r in((.850,.024),(.856,.033),(.975,.033),(.982,.028))],HP); b.loft('acier',[ring((-.186,.020,z),r,r,10) for z,r in((.980,.030),(.984,.034),(1.020,.032),(1.026,.022))],HP); ruban(b,'sangle',[V((-.150,.020,1.030)),V((-.196,-.016,1.000)),V((-.224,.020,.930)),V((-.196,.056,.930)),V((-.150,.050,1.028))],HP,.010,.003,dehors=lambda q:q-V((-.186,.020,q.z)))
    b.box('sangle',(.176,.020,.965),(.026,.048,.056),HP); b.box('joint',(.180,.020,1.005),(.027,.050,.016),HP)
    # tassettes
    for s in(1,-1): arcs(b,'plaque',[(1.008,.170,.134,.004,*(sorted((48*s,112*s)))),(.990,.186,.156,.006,*(sorted((46*s,114*s)))),(.905,.202,.176,.006,*(sorted((50*s,110*s)))),(.872,.196,.170,.006,*(sorted((56*s,104*s))))],0,0,n=5,w=wS,th=.014)
    # bras : combinaison, epauliere a trois lames a gauche, simple a droite
    sleeve(b,'combi',.50,.94)
    we={'clavicle.L':.30,'upper_arm.L':.70}
    b.arm('plaque',[(-.095,.050,.046),(-.080,.104,.098),(-.030,.122,.116),(.030,.122,.114),(.045,.102,.094)],'L',caps=(1,0),n=10); b.arm('plaque2',[(.030,.098,.090),(.036,.116,.108),(.088,.112,.104),(.092,.090,.082)],'L',n=10); b.arm('plaque',[(.078,.090,.082),(.084,.106,.098),(.132,.098,.090),(.136,.076,.070)],'L',n=10)
    b.arm('rouille',[(-.058,.100,.094),(-.054,.120,.114),(-.034,.126,.120),(-.030,.108,.100)],'L',n=10)
    b.arm('rouille',[(-.085,.045,.042),(-.070,.096,.090),(-.015,.108,.102),(.052,.102,.096),(.062,.080,.074)],'R',caps=(1,0),n=10); b.arm('joint',[(.095,.060,.054),(.098,.078,.072),(.122,.076,.070),(.125,.058,.052)],'R')
    b.arm('joint',[(.228,.050,.046),(.234,.078,.070),(.290,.078,.070),(.300,.052,.046)])
    b.arm('plaque',[(.318,.056,.050),(.324,.080,.072),(.395,.078,.068),(.462,.064,.055),(.468,.044,.038)]); b.arm('rouille',[(.436,.060,.052),(.438,.0745,.064),(.452,.0715,.061),(.454,.056,.048)])
    b.arm('gant',[(.462,.042,.036),(.464,.052,.045),(.505,.050,.042),(.53,.040,.031)]); b.hand('gant',fat=1.05); b.box('plaque2',b.h(.055,.0,-.032),(.036,.040,.007),HN,'B',ax=A,ay=U,az=S)
    # jambes
    legs(b,'combi',.26,.98); b.leg('plaque',[(.845,.074,.086),(.835,.108,.124),(.740,.105,.119),(.660,.096,.110),(.650,.066,.078)],caps=(0,0),n=12); b.leg('sangle',[(.758,.090,.104),(.756,.1095,.1245),(.734,.1085,.1230),(.732,.090,.104)],caps=(0,0),n=12)
    b.leg('joint',[(.605,.060,.070),(.600,.090,.104),(.480,.086,.102),(.475,.060,.070)],caps=(0,0),n=10)
    for z,h_,q in((.560,.034,'rouille'),(.505,.026,'plaque')): c=K.legc(z)+V((.004,-.100,0)); b.box(q,c,(.052,.016,h_),{'thigh.L':.5,'shin.L':.5} if q=='rouille' else K.wL,'B',bev=.3)
    boots(b,'botte','sole',.40,1.02,None,.048,.262,1.05); b.leg('plaque',[(.430,.066,.078),(.424,.088,.104),(.330,.090,.106),(.215,.076,.090),(.205,.056,.068)],caps=(0,0),n=10); b.leg('rouille',[(.246,.072,.084),(.244,.084,.099),(.226,.082,.097),(.224,.068,.080)],caps=(0,0),n=10); b.box('plaque2',K.fb+K.fd*.200+Z*.075,(.044,.036,.024),FT,'B',ax=K.fs,ay=K.fd,bev=.35)
    # tete : cheveux ras gris aux tempes, petit chignon sous le couvre-nuque
    F.visage(b); couronne(b,F,'hair',[(1.835,.006,40),(1.800,.0060,54),(1.770,.0058,66),(1.742,.0056,74),(1.716,.0052,86),(1.692,.0044,104),(1.680,-.004,108)],n=17)
    # casque : coque, liseré, oreilles, couvre-nuque
    def co(z,f,a,k,y=0,d=0,t0=0,t1=360,n=18): return [V(((a+d)*sp(math.sin(t),2.3),HY+y-((f if math.cos(t)>0 else k)+d)*sp(math.cos(t),2.3),z)) for t in(math.radians(t0+(t1-t0)*i/(n if t1-t0==360 else n-1)) for i in range(n))]
    b.loft('plaque',[co(1.815,.096,.086,.108),co(1.812,.116,.106,.128),co(1.850,.118,.108,.130),co(1.895,.104,.096,.116),co(1.930,.074,.068,.084),co(1.945,.030,.028,.034)],HD); b.loft('rouille',[co(1.806,.100,.090,.112),co(1.806,.121,.111,.133),co(1.824,.122,.112,.134),co(1.826,.108,.098,.120)],HD,caps=(0,0))
    b.loft('plaque2',[[V((x,HY+y,z)) for x,z in((-.024,zz-.014),(.024,zz-.014),(.018,zz+.008),(-.018,zz+.008))] for y,zz in((-.112,1.880),(-.070,1.936),(.0,1.962),(.070,1.945),(.118,1.890))],HD)
    q0,q1=co(1.820,.10,.106,.128,t0=118,t1=242,n=9),co(1.660,.10,.112,.140,t0=122,t1=238,n=9); mid=[(p+q)*.5+V((0,.006,0)) for p,q in zip(q0,q1)]; inn_=lambda r:[V((p.x*.90,HY+(p.y-HY)*.92,p.z)) for p in r]; b.loft('plaque',[inn_(q0),q0,mid,q1,inn_(q1)],lambda v:HD,caps=(0,0),closed=False)
    for x in(-1,1): disc(b,'joint',(.096*x,HY+.012,1.752),(x,0,0),((-.012,.034),(.012,.036),(.018,.030)),HD,m=8); disc(b,'rouille',(.112*x,HY+.012,1.752),(x,0,0),((0,.022),(.006,.018)),HD,m=8); b.box('plaque2',(.108*x,HY+.012,1.800),(.008,.018,.034),HD); disc(b,'acier',(.114*x,HY-.004,1.832),(x,0,0),((0,.020),(.010,.020),(.014,.013)),HD,m=8)
    b.tube('joint',[(.112,HY-.004,1.742),(.094,HY-.070,1.690),(.052,HY-.110,1.668)],[(.0042,.0042)]*3,HD,n=5); b.ball('joint',(.046,HY-.112,1.667),.0100,HD,n=7,m=4)
    # visiere relevee sur le front : bande ambree dans son cadre
    c0=V((0,HY-.004,1.832)); tl=math.radians(34); rot=lambda p:c0+V((p[0],p[1]*math.cos(tl)+p[2]*math.sin(tl),-p[1]*math.sin(tl)+p[2]*math.cos(tl)))
    def vi(r,z,a=76,n=9): return [rot((r*.94*math.sin(t),-(r+.012)*math.cos(t),z)) for t in(math.radians(-a+2*a*i/(n-1)) for i in range(n))]
    b.loft('visiere',[vi(.121,-.030),vi(.127,-.030),vi(.133,.0),vi(.130,.034),vi(.124,.034),vi(.127,.0),vi(.121,-.030)],HD,caps=(0,0),closed=False)
    for z0,z1 in((-.040,-.026),(.030,.044)): b.loft('plaque2',[vi(.119,z0,80),vi(.135,z0,80),vi(.138,z1,80),vi(.121,z1,80),vi(.119,z0,80)],HD,caps=(0,0),closed=False)
    for x in(-1,1): b.box('plaque2',rot((.116*x,-.022,.002)),(.010,.020,.042),HD,ax=X,ay=V((0,math.cos(tl),-math.sin(tl))),az=V((0,math.sin(tl),math.cos(tl))))
    F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'combi','cheche')
    m(fv,'7a3a2a',.75*st(.0016,.0006,np.abs((X_+.052)-.34*(Z_-1.700)))*st(1.676,1.682,Z_)*st(1.722,1.716,Z_))   # vieille cicatrice (un ouvre-boite)
    h=c.M('hair'); m(h,'c4bcb0',.70*st(.50,.78,noise(c.pos*np.array([1,1,.3]),90,7))*st(.02,-.04,y))
    # peinture ecaillee : apprets rouille, poussiere en bas, chevrons
    for k,u in(('plaque','8e6a3c'),('plaque2','7a5c34')):
        s=c.M(k); m(s,'e8cc98',.45*st(.2,.9,c.nz)); m(s,u,.35*st(.52,.75,c.n1)); g_=noise(c.pos,52,51)*.6+noise(c.pos,19,53)*.4; m(s,'b8622c',.85*st(.640,.665,g_)); m(s,'5a3420',.75*st(.685,.71,g_)); m(s,'9c4a24',.55*st(.62,.78,noise(c.pos*np.array([1.6,1.6,.22]),46,52))*st(.3,-.2,c.nz))
    r=c.M('rouille'); m(r,'d87a3c',.55*st(.52,.72,c.n2)); m(r,'5a2614',.65*st(.44,.24,c.n1))
    p=c.M('plaque'); l=p&(y<-.09)&(np.abs(x-.060)<.08)&(z>1.33)&(z<1.44)
    G={'K':["10010","10100","11000","10100","10010"],'-':["00000","00000","11110","00000","00000"],'7':["11110","00010","00100","01000","01000"]}   # matricule au pochoir : K-7
    a=np.array([[int(q) for q in ''.join(G[g][i] for g in 'K-7')] for i in range(5)]); u=(x-.010)/.0068; v=(1.432-z)/.0085; m(l&(np.abs(x-.061)<.062)&(np.abs(z-1.411)<.031),'e2c48e',.92); ok=l&(u>=0)&(u<15)&(v>=0)&(v<5); m(ok&(a[np.clip(v.astype(int),0,4),np.clip(u.astype(int),0,14)]>0),'3a2a22',.92)
    t=(z-1.312)*32+np.abs(x)*22; m(p&(y<-.05)&(z>1.262)&(z<1.300)&((((x+z)*17)%1)<.5),'b04e24',.92)
    f=p&(x>.2)&(c.tarm<.04)&(c.tarm>-.02); m(f&(((np.abs(y-.012)*18+c.tarm*18)%1)<.42)&(np.abs(y-.012)<.055),'b04e24',.92)
    k=c.M('visiere'); m(k,'ffd68a',.85*st(.0,.8,c.nz)); m(k,'c2501a',.6*st(-.1,-.7,c.nz)); c.glow[k]=.55
    q=c.M('cheche'); m(q,'d8b48a',.55*((np.abs((z*52+x*9)%1-.5)<.10)|(np.abs((x*52-z*9)%1-.5)<.10))); o=c.M('combi'); m(o,'5a5650',.45*(np.abs(((z+ax*.6)*34)%1-.5)<.09)); m(o,'a88a5c',.35*st(.35,.10,z)); g=c.M('botte','sole'); m(g,'b8935c',.50*st(.14,.03,z)*st(.3,.7,c.n2+.2))
    h=c.M('thermos'); m(h&(np.abs(z-.915)<.020)&(np.abs(np.arctan2(x+.186,-(y-.020))+1.1)<.55),'f2ead8'); m(h&(np.abs(z-.915)<.009)&(np.abs(np.arctan2(x+.186,-(y-.020))+1.1)<.28),'8a4a24')
    c.glow[p|c.M('plaque2')]=.16
