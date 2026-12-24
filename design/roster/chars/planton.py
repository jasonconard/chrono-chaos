from machines import *
META=dict(name='Planton 12 bis',era='Conquête spatiale',role='Garde une porte qui n’existe plus',weapon='laser',color='b0713c')
K=Skel(shx=.178,hip=.078,knee=.112,ank=.136,hand=1.06,scale=1.05)
PUSH=(0,-.015,0); GAP=.02
STANCE=dict(hz=-.004,slean=-3,hlean=0,look=(0,-1,0),fL=(.13,-.02,0,12,0),fR=(.13,.02,0,14,0))
LOOSE=lambda v:v.y>.14
MATS=dict(kaki=('b3aa8c','metal'),sable=('d9b45e','metal'),acier=('8a8f94','metal'),noir=('23242a','plain'),lampe=('fff2c0','plain'),volet=('8f886e','metal'),barre=('f2ece0','plain'),gyro=('ff9a2a','glow'),laiton=('d8a040','metal'),cable=('3a3430','plain'),plaque=('f2ece0','plain'),cuir=('4a3022','leather'),tissu=('4f5a3c','cloth'))
UVK=dict(lampe=2.4,noir=.5,cable=.4,gyro=.5,plaque=1.8,barre=.9,laiton=.8,acier=.7)
CO,RO=(0,-.156,1.752),.0800
def tete(b):
    """un projecteur a la place du visage : volets en guise de sourcils, petit calot"""
    b.tube('cable',lisse([(.030,.010,1.520),(.056,.030,1.575),(.050,.040,1.640),(.026,.030,1.690)],7),[(.0085,.0085)]*7,cou_tete,'B',n=6,up=Y); b.loft('acier',[ring((0,-.006,z),r,r,10) for z,r in((1.53,.050),(1.548,.050),(1.552,.030),(1.640,.028),(1.645,.040),(1.668,.040))],cou_tete,caps=(0,0))
    g=lambda y,r,k=1.0:[V((r*math.sin(t),y,CO[2]+r*k*math.cos(t))) for t in(2*math.pi*i/20 for i in range(20))]
    b.loft('kaki',[g(.088,.020),g(.082,.050),g(.052,.076),g(.006,.090),g(-.086,.096),g(-.090,.104),g(-.150,.104),g(-.152,.092),g(-.128,.086)],HD,caps=(1,0)); b.loft('sable',[g(-.092,.102),g(-.093,.110),g(-.108,.110),g(-.109,.102)],HD,caps=(0,0)); b.loft('lampe',[g(-.130,.088),g(-.146,.076),g(-.156,.050),g(-.160,.016)],HD,caps=(0,1))
    for i in range(3): b.box('noir',(0,.030+.018*i,CO[2]+.086-.006*i*i),(.040,.0045,.010),HD)
    # volets : sourcils de tole, plus le menton
    for s in(-1,1): P=lambda x,z,d:V((x*s,-.150-d,CO[2]+z)); b.loft('volet',[[P(x,z+e,d) for x,z in((.004,.052),(.092,.030),(.098,.056),(.060,.100),(.004,.112))] for d,e in((-.004,0),(.030,-.012),(.034,-.010),(.0,.004))],HD)
    b.loft('volet',[[V((x,-.150-d,CO[2]+z-e)) for x,z in((-.066,-.062),(.066,-.062),(.078,-.084),(.040,-.108),(-.040,-.108),(-.078,-.084))] for d,e in((-.004,0),(.026,-.002),(.028,.002),(.0,.004))],HD)
    for s in(-1,1): disc(b,'acier',(.098*s,-.050,CO[2]),(s,0,0),((0,.026),(.014,.024),(.018,.012)),HD,m=10)
    b.tube('acier',[(.112,-.050,1.752),(.120,-.046,1.830),(.121,-.042,1.920)],[(.0055,.0055),(.004,.004),(.003,.003)],HD,n=5,up=X); b.ball('gyro',(.121,-.042,1.926),.0105,HD,n=7,m=4); calot(b)
def calot(b,p=(-.012,-.040,1.846),k=1.0,tissu='tissu',galon='laiton',tilt=(-2,-9)):
    """calot de factionnaire, pose de travers, cocarde rouillee"""
    i0=len(b.v); p=V(p); g=lambda a,c,z,s=0:[p+V((a*k*sp(math.sin(t),2.4),-c*k*sp(math.cos(t),2.0),(z+s*math.cos(t)**2)*k)) for t in(2*math.pi*i/16 for i in range(16))]; b.loft(tissu,[g(.050,.092,-.012),g(.060,.104,-.010),g(.060,.106,.022,.010),g(.052,.100,.026,.012)],HD,caps=(1,0)); b.loft(tissu,[g(.052,.100,.016,.008),g(.040,.094,.050,.016),g(.010,.084,.062,.020),g(.003,.074,.054,.016)],HD,caps=(0,1)); disc(b,galon,p+V((0,-.105,.014))*k,(0,-1,.15),((0,.013*k),(.004*k,.011*k),(.006*k,.003*k)),HD,m=10); pencher(b,i0,Rx(tilt[0])@Ry(tilt[1]),(0,0,0),p[2])
def buste(b):
    caisson(b,'kaki',[(.905,.080,.078,.004),(.915,.112,.100,.004),(1.000,.124,.110,.004),(1.016,.110,.098,.004)],HP,n=16,e=3); b.belt('cuir',.988,.124,.112,h=.020,y=.004,n=16,th=.008); b.box('laiton',(0,-.122,.988),(.024,.007,.022),HP,bev=.15); b.loft('acier',[ring((0,.0,z),r,r,10) for z,r in((1.000,.046),(1.130,.046))],lambda v:(lambda t:{'hips':1-t,'spine':t})(sst(1.0,1.13,v.z)),caps=(0,0)); [b.tube('cable',lisse([(.060*s,.020*q,1.005),(.092*s,.034*q,1.060),(.066*s,.030*q,1.125)],6),[(.0095,.0095)]*6,lambda v:(lambda t:{'hips':1-t,'spine':t})(sst(1.0,1.13,v.z)),n=6,up=Y) for s in(-1,1) for q in(-1,1)]
    w=lambda v:{'spine':1} if v.z<1.18 else CH; caisson(b,'sable',[(1.096,.096,.084,.0),(1.108,.126,.108,.0),(1.190,.134,.114,.0),(1.196,.122,.104,.0)],w,n=18,e=3); caisson(b,'kaki',[(1.194,.130,.112,.0),(1.202,.142,.122,.0),(1.440,.152,.126,.006),(1.492,.140,.114,.008),(1.528,.098,.082,.006)],CH,n=18,e=3)
    # l'ecriteau de la porte, encore visse ; rivets, voyants, haut-parleur
    b.box('plaque',(0,-.132,1.385),(.104,.006,.046),CH,bev=.08); rivets(b,'acier',[(V((.094*s,-.138,1.385+.036*q)),(0,-1,0)) for s in(-1,1) for q in(-1,1)],.0065,CH); disc(b,'noir',(-.062,-.124,1.268),(0,-1,0),((0,.030),(.006,.028),(.004,.020),(.002,.004)),CH,m=12); [disc(b,'gyro' if i==0 else 'noir',(.036+.030*i,-.124,1.278),(0,-1,0),((0,.0110),(.007,.0095),(.009,.003)),CH,m=8) for i in range(2)]; b.box('sable',(.050,-.124,1.236),(.036,.005,.010),CH)
    rivets(b,'acier',[(V((.142*math.sin(t)*1.02,-.124*math.cos(t),1.214)),(math.sin(t),-math.cos(t),0)) for t in(2*math.pi*(i+.5)/10 for i in range(10))],.0068,CH)
    # la barriere levee, et la poignee de la porte disparue
    b.box('acier',(-.052,.146,1.330),(.040,.026,.090),CH,bev=.12); rotule(b,'noir',(-.052,.176,1.330),.030,.014,CH,'C',Y); barriere(b,(-.052,.186,1.100),(-.055,.02,1),.92,CH,l=.030,e=.010); b.box('acier',(-.052,.186,1.110),(.046,.016,.030),CH,bev=.12)
    h=lambda v:{'hips':.6,'thigh.L':.4}; trousseau_porte(b,(.152,-.010,.930),{'hips':.6,'thigh.L':.4},k=1.05,q=(1,-.25,0))
def bras(b):
    b.arm('acier',[(-.05,.030,.030),(.27,.030,.028)],n=9); b.ball('sable',K.SH+V((.004,0,.004)),.070,EP,'B',n=12,m=6); b.arm('kaki',[(.040,.038,.036),(.046,.060,.056),(.150,.056,.052),(.215,.050,.047),(.220,.036,.034)],n=12,caps=(1,1)); b.tube('cable',lisse([b.at(.06,.052,.0),b.at(.16,.074,.0),b.at(.30,.064,.0),b.at(.36,.050,.0)],8),[(.0085,.0085)]*8,K.wA,'B',n=5,up=X)
    rotule(b,'acier',K.EL,.043,.050,{'upper_arm.L':.5,'forearm.L':.5},'B',S); b.arm('sable',[(.310,.036,.034),(.316,.056,.051),(.400,.064,.057),(.468,.058,.050),(.474,.040,.034)],n=12,caps=(1,1)); b.arm('acier',[(.47,.036,.030),(.530,.036,.030)],n=9); b.hand('acier',fingers=((.013,1.06),(-.031,1.0)),fat=1.04)
    b.arm('cuir',[(.150,.050,.046),(.152,.0615,.0575),(.176,.0605,.0565),(.178,.046,.043)],'R',n=12)
def jambes(b):
    L=K.legc; b.leg('acier',[(z,.038,.040) for z in(.95,.80,.62,.575,.53,.49,.44,.30,.10)],n=8); b.ball('sable',L(.915)+V((.016,0,0)),.062,{'thigh.L':.7,'hips':.3},'B',n=10,m=5); b.leg('kaki',[(.850,.046,.050),(.843,.068,.074),(.700,.064,.070),(.625,.058,.064),(.618,.040,.044)],n=13,e=2.6); rotule(b,'acier',L(.545),.050,.058,GENOU,'B'); b.box('sable',L(.550)+V((0,-.056,0)),(.040,.012,.050),GENOU,'B',bev=.25)
    b.leg('kaki',[(.468,.042,.046),(.460,.062,.068),(.380,.068,.076),(.225,.062,.070),(.218,.044,.050)],n=13,e=2.6); b.leg('sable',[(.340,.050,.056),(.337,.0695,.0775),(.300,.0695,.0775),(.297,.050,.056)],n=13,e=2.6); boots(b,'noir','cuir',.200,1.08,None,.036,.262,1.10); f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('acier',[f(.150,.0730,.024,.118),f(.156,.0770,.022,.124),f(.220,.0660,.026,.106),f(.272,.0400,.032,.080)],FT,'B')
def build(b): buste(b); bras(b); jambes(b); tete(b)
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; k=c.M('lampe'); r=np.hypot(x+.004,z-CO[2]+.004)/RO; m(k,'fff6d8'); m(k,'c8d0b0',.5*(np.abs((r*7)%1-.5)<.10)*(r>.5)); m(k,'2a1c18',st(.60,.57,r)); m(k,'e8862a',st(.55,.52,r)); m(k,'ffc860',.8*st(.55,.36,r)*st(-.02,-.04,z-CO[2])); m(k,'140e12',st(.31,.28,r)); m(k,'ffffff',st(.11,.09,np.hypot(x+.020,z-CO[2]-.022)/RO)); c.glow[k]=.75
    for n_ in('kaki','sable','volet'): rouille(c,n_,a=.70,s=(.64,.80),f=17,teintes=('9a5a34','b87444','6a3a22'))
    rouille(c,'acier','laiton',a=.45,s=(.60,.76)); q=c.M('kaki','sable','volet'); m(q,'8a4a28',.55*st(.62,.80,noise(c.pos*np.array([1,1,.12]),48,71))*st(.35,.65,c.n1))
    q=c.M('barre'); u=(z-1.10)+.35*(x+.05); m(q,'f2ece0'); m(q,'d8382e',((u/.170)%1<.5)*1.); m(q,'8a4a28',.7*st(.62,.72,c.n1)); p=c.M('plaque'); m(p&(np.abs(np.abs(z-1.385)-.040)<.0022),'d8382e'); ecrire(c,p,x,z-1.385,"DEFENSE/D'ENTRER",.026,'b3261c'); m(p,'8a4a28',.6*st(.68,.78,c.n2)); s=c.M('sable')&(z>1.09)&(z<1.2)&(y<0); ecrire(c,s,x,z-1.150,'12 BIS',.030,'3a3026',.85)
