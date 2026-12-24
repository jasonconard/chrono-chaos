from menagerie import *
META=dict(name='Honoré Ramier',era='Années 30',role='Détective, paie ses indics en miettes',weapon='silenced',color='8a93a8')
K=Skel(shx=.182,hip=.084,knee=.124,ank=.148,hand=1.02,scale=.98)
PUSH=(0,-.030,0); GAP=.03
LOOSE=lambda v:v.z<1.0 and (v.y>.12 or abs(v.x)>.20)
STANCE=dict(hz=-.040,slean=4,hyaw=-5,hroll=3,sroll=-3,look=(4,2,5),fL=(.20,-.12,0,10,0),fR=(.22,.10,0,22,0))
MATS=dict(tete=('98a2b8','plain'),jabot=('5f8a72','plain'),bec=('4a4650','plain'),cire=('f3efe4','plain'),oeil=('fff0d8','plain'),paup=('a2abbd','plain'),imper=('6f7a4a','cloth'),revers=('5d683c','cloth'),ceint=('4d5632','cloth'),bouton=('3a2a1c','plain'),feutre_=('3b3f4c','cloth'),galon=('8a2f3c','cloth'),plume_=('f3efe4','plain'),pant=('3b3a44','cloth'),main=('7a8398','plain'),rem=('4a5266','plain'),queue=('8a93a8','plain'),patte=('d8584a','plain'),ongle=('2a2228','plain'),croute=('c98a42','plain'),mie=('f6e6c0','plain'),papier=('c8a878','cloth'),acier=('b8b0a0','metal'),carnet=('2f2a2c','leather'))
UVK=dict(oeil=2.4,tete=1.4,bec=1.2,cire=1.2,jabot=1.2,ongle=.4,croute=1.2,mie=1.0,rem=.6,plume_=.7,acier=.7)
C_,Q_,R_=(.0560,-.0820,1.7820),(.72,-1,.0),.0260
def tete(b):
    crane(b,'tete',[(1.640,.066,.070,.070,-.016),(1.672,.076,.076,.078,-.022),(1.712,.086,.082,.084,-.028),(1.755,.090,.085,.090,-.030),(1.800,.086,.080,.088,-.028),(1.840,.068,.066,.074,-.022),(1.868,.042,.044,.050,-.018),(1.882,.014,.016,.018,-.016)],20,2.1)
    # jabot irise, qui deborde du col
    b.loft('jabot',[[V((a*(1+.030*(1 if (i+k)%2 else -1))*math.sin(t),y-(f if math.cos(t)>0 else a)*(1+.030*(1 if (i+k)%2 else -1))*math.cos(t),z)) for i,t in enumerate(2*math.pi*i/20 for i in range(20))] for k,(z,a,f,y) in enumerate(((1.500,.100,.120,.0),(1.530,.108,.136,-.004),(1.565,.100,.126,-.008),(1.605,.088,.098,-.014),(1.645,.078,.080,-.020),(1.690,.080,.084,-.026)))],cou_tete,caps=(0,0))
    museau(b,'bec',[(-.100,1.752,.026,.020),(-.132,1.750,.020,.017),(-.160,1.743,.014,.013),(-.184,1.730,.008,.010),(-.192,1.716,.003,.005)],10); museau(b,'bec',[(-.100,1.730,.020,.008),(-.140,1.728,.014,.006),(-.168,1.725,.006,.004)],8); b.ball('cire',(.011,-.118,1.768),.0145,HD,'B',n=8,m=5,sq=(.95,1.35,.8)); oeil(b,C_,Q_,R_,.028,.30,-.06,.78)
J=[(.560,.236,.212,.012,4),(.72,.224,.200,.008,2),(.88,.208,.182,.002,1),(1.045,.180,.148,-.003,1),(1.075,.180,.148,-.003,1),(1.17,.198,.166,-.008,2),(1.29,.212,.176,-.010,4),(1.40,.216,.164,.002,8),(1.485,.186,.130,.014,24),(1.535,.124,.108,.010,46)]
def imper(b,poche=True):
    b.torso(TORSO,[(1.03,'pant'),(9,'revers')],n=16); wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    coque(b,'imper',J,w=wC,n=23,dz=lambda k,j,n:.006*math.sin(j*2.1+k)*(k<2)); D=draper(b)
    b.belt('ceint',1.06,.183,.151,h=.021,y=-.003,n=22,th=.007); b.box('acier',(.026,-.166,1.060),(.022,.006,.026),wT); b.box('ceint',(.026,-.170,1.060),(.012,.005,.015),wT); b.tube('ceint',[(.050,-.166,1.060),(.088,-.176,1.034),(.098,-.190,.975),(.104,-.200,.915)],[(.018,.004)]*4,wC,n=4,up=Y,e=5)
    for x in(-1,1): revers(b,'revers',J,[(1.280,.012),(1.340,.050),(1.400,.090),(1.420,.092),(1.426,.050),(1.445,.066),(1.490,.050),(1.525,.030)],wT,x)
    arcs(b,'imper',[(1.515,.126,.112,.010,46,314),(1.560,.122,.112,.004,48,312),(1.604,.138,.128,.002,52,308),(1.626,.150,.140,.006,58,302)],0,0,n=17,w={'chest':.75,'neck':.25},e=2.2,th=.010)
    arcs(b,'revers',[(1.300,.224,.176,-.004,112,248),(1.400,.228,.176,.004,106,254),(1.480,.200,.144,.016,104,256)],0,0,n=11,w=wT,th=.012)   # bavolet du dos
    for z in(1.245,1.165,.965,.860):
        for x in(-.062,.062): b.ball('bouton',D((x*(1.1 if z>1 else 1),-.3,z),.003),.0115,wC,n=7,m=3,sq=(1,.6,1))
    b.arm('imper',[(-.08,.050,.046),(-.045,.090,.085),(.02,.098,.093),(.10,.088,.082),(.20,.079,.072),(.275,.077,.070),(.36,.074,.066),(.468,.074,.065),(.466,.052,.044)],caps=(1,0),n=12); cuff(b,'ceint',.425,.0820,.022)
    for x in(-1,1): ruban(b,'revers',[D((x*q,y,1.60),.007,(x*q*.92,y,1.30)) for q,y in((.128,.006),(.155,.010),(.180,.012))],CH,.017,.004,dehors=lambda p:V((x*.35,0,1))); b.ball('bouton',D((x*.135,.006,1.60),.012,(x*.124,.006,1.30)),.008,CH,n=6,m=3)
    # poches ; un quignon depasse d'un sachet de papier
    for x in(-1,1): c=D((.176*x,-.17,.930),.008,(.03*x,.02,.930)); n_=V((.62*x,-1,.05)).normalized(); u=n_.cross(Z).normalized(); b.box('revers',c,(.054,.008,.017),wS(V((.17*x,-.05,.93))),ax=u,ay=n_,az=Z,bev=.2)
    if poche:
        c=D((.176,-.17,.930),.014,(.03,.02,.930)); h=wS(V((.17,-.05,.93))); baguette(b,c+Z*.010,(.10,-.16,1),h,L=.125,r=.0235); b.loft('papier',[[c+V(((.040+k)*math.cos(t),(.026+k)*math.sin(t),z+(.012 if i%2 else -.006)*(z>.05))) for i,t in enumerate(2*math.pi*i/12 for i in range(12))] for z,k in((.000,-.004),(.030,.0),(.058,.006),(.058,.001))],h,caps=(1,0))
    return D
def jambes_(b):
    b.leg('pant',[(.965,.098,.110),(.80,.092,.104),(.62,.082,.094),(.48,.074,.086),(.34,.070,.082),(.245,.074,.088),(.250,.052,.060)]); tibia(b,'patte',.34,.027); patte_oiseau(b,'patte','ongle',1.10)
def build(b):
    D=imper(b); jambes_(b); b.arm('main',[(.455,.046,.039),(.50,.040,.033),(.53,.040,.031)]); main_plumes(b,'main',fat=1.0); [feather(b,'rem',b.h(.02+.03*i,-.044,-.006),(-U+A*.8).normalized(),.060-.008*i,.014,HN,'B',nrm=tuple(S)) for i in range(3)]
    queue_plumes(b,'queue',(0,.196,.935),(0,.50,-1),5,.300,.040,.20,HP,(0,1,.50)); tete(b); feutre(b,'feutre_','galon','plume_',z0=1.834,k=1.0,tilt=(-8,-7),d=(0,.004,0))
def irise(c,j):
    """gorge de pigeon : vert et violet qui changent avec l'angle"""
    m=c.mix; n=noise(c.pos*np.array([1,1,.6]),30,41); g=c.z+.020*(n-.5); m(j,'3f9a7a',.9*st(1.60,1.66,g)); m(j,'8a5a9e',.9*st(.040,.012,np.abs(g-1.590))); m(j,'5a6484',.9*st(1.560,1.530,g)); v=c.z*62; u=c.ang*5.5+.5*(np.floor(v)%2); e=np.hypot((u%1)-.5,((v%1)-.2)*.8); m(j,'1f3a3c',.35*st(.40,.52,e)); m(j,'c8f0dc',.30*st(.25,.05,e)); c.glow[j]=.50
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'imper','revers','ceint','feutre_','galon','pant'); regard(c,C_,Q_,R_,iris='f07a1c',ri=.62,rp=.30,dx=-.10,anneau='7a2a10')
    t=c.M('tete','paup'); c.glow[t]=.55; m(t,'5f6a84',.45*st(.45,.75,noise(c.pos,26,42))); m(t,'b8c0d0',.4*st(.4,.95,c.nz)); irise(c,c.M('jabot')); h=c.M('tete')&(z<1.70); k=st(1.70,1.655,z+.018*(c.n2-.5)); m(h,'4f8a78',.9*k)
    q=c.M('cire'); c.glow[q]=.3; m(q,'d8b8a8',.4*st(.5,.8,c.n2)); f=c.M('queue'); r=np.hypot(y-.196,z-.935); m(f,'2f3444',.95*st(.205,.213,r)*st(.262,.254,r)); m(f,'e8ecf2',.8*st(.262,.270,r)); m(c.M('main'),'5a6478',.6*(np.abs((c.tarm*48)%1-.5)<.14))
    s=c.M('patte'); m(s,'a83a34',.6*(np.abs((z*58)%1-.5)<.12)*(z>.07)); c.glow[s]=.15; k=c.M('imper'); c.line(k,z-.585,.0040,'4d5632'); m(k&(np.abs(c.ang)<.030)&(y<0),'4d5632',.8); m(k,'98a468',.18*st(.5,.8,c.n1)); m(k&(y>0)&(z<.93)&(ax<.004),'3a4226',.8)
    b=c.M('croute'); m(b,'8a5222',.65*st(.5,.8,c.n1)); m(b,'f0cf90',.75*(np.abs(((z*1.0+x*.8)*34)%1-.5)<.14)); c.glow[c.M('croute','mie')]=.25; g=c.M('galon'); f=c.M('feutre_'); m(f,'5a6070',.4*st(.45,.95,c.nz))
