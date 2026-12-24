from menagerie import *
META=dict(name='Barbotin',era='Années 80',role='Maître-nageur, a horreur d’être mouillé',weapon='umbrella',color='e8b62e')
K=Skel(shx=.184,hip=.088,knee=.130,ank=.158,hand=1.06,scale=.97)
PUSH=(0,-.035,0); GAP=.03
LOOSE=lambda v:v.y>.17
STANCE=dict(hz=-.040,slean=2,hyaw=5,hroll=3,sroll=-3,look=(-4,1,4),fL=(.22,-.11,0,14,0),fR=(.22,.10,0,24,0))
MATS=dict(tete=('1f6b4c','plain'),collier=('f6f2e6','plain'),gorge=('7a4a34','plain'),bec=('eeb02c','plain'),becbas=('d58f22','plain'),oeil=('fff6e0','plain'),paup=('2f8a62','plain'),toile=('f29ab8','cloth'),elastique=('d9527e','cloth'),polo=('f2c53a','cloth'),col=('d8382e','cloth'),short=('e8452f','cloth'),lisere=('f7f1e2','cloth'),plume=('b9a68c','plain'),rem=('5f7fb4','plain'),queue=('2b2a30','plain'),brassard=('ff7a2a','plain'),valve=('f7f1e2','plain'),bouee=('f7f1e2','plain'),rouge=('d8382e','plain'),corde=('d8c8a0','plain'),cordon=('d8382e','cloth'),sifflet=('c8ccd4','metal'),sangle=('f7f1e2','cloth'),patte=('ee8a28','plain'))
UVK=dict(oeil=2.4,tete=1.5,bec=1.6,becbas=1.0,toile=1.2,corde=.4,cordon=.5,rem=.7,queue=.7,sangle=.6,sifflet=.9)
T=[(.90,.10,.10,.004),(.955,.164,.134,.002),(1.03,.174,.152,-.010),(1.10,.178,.160,-.016),(1.20,.176,.152,-.012),(1.31,.184,.140,-.002),(1.41,.190,.130,.008),(1.485,.168,.110,.014),(1.530,.100,.084,.010),(1.548,.080,.076,.004)]
C_,Q_,R_=(.0480,-.1010,1.7900),(.40,-1,.06),.0300
def tete(b):
    crane(b,'tete',[(1.560,.064,.064,.064,.0),(1.580,.060,.060,.062,-.004),(1.620,.062,.061,.064,-.012),(1.660,.080,.080,.078,-.022),(1.700,.096,.095,.090,-.028),(1.745,.101,.101,.098,-.030),(1.790,.098,.098,.098,-.028),(1.835,.082,.084,.086,-.022),(1.870,.054,.056,.060,-.016),(1.888,.018,.02,.022,-.012)])
    b.loft('collier',[ring((0,.0,z),a,a,16) for z,a in((1.545,.058),(1.547,.072),(1.560,.074),(1.572,.068),(1.573,.054))],cou_tete,caps=(0,0)); b.loft('gorge',[ring((0,.002,z),a,a*.98,16) for z,a in((1.505,.092),(1.530,.082),(1.552,.068))],cou_tete,caps=(0,0))
    museau(b,'bec',[(-.095,1.748,.056,.036),(-.132,1.742,.054,.032),(-.165,1.728,.052,.022),(-.205,1.717,.056,.0145),(-.245,1.717,.059,.0120),(-.272,1.722,.048,.0100),(-.284,1.725,.024,.0060)],14)
    museau(b,'becbas',[(-.095,1.706,.044,.014),(-.150,1.698,.045,.010),(-.205,1.692,.048,.0080),(-.245,1.694,.044,.0070),(-.262,1.697,.022,.0050)],12); oeil(b,C_,Q_,R_,.034,.34,.12)
def polo(b):
    b.torso(T,[(1.045,'short'),(9,'polo')],n=18); D=draper(b)
    b.loft('col',[ring((0,.004,z),a,a*.92,16) for z,a in((1.520,.092),(1.523,.112),(1.548,.100),(1.572,.092),(1.570,.080))],{'chest':.8,'neck':.2},caps=(0,0)); [b.plate('col',[(.006*x,-.112,1.505),(.052*x,-.108,1.528),(.080*x,-.070,1.552),(.030*x,-.088,1.562)][::x],.008,(.3*x,-1,.5),CH) for x in(-1,1)]
    b.arm('polo',[(-.08,.058,.054),(-.045,.092,.087),(.02,.100,.096),(.085,.094,.090),(.083,.066,.062)],caps=(1,0),n=12); b.arm('col',[(.070,.070,.066),(.072,.0975,.0935),(.090,.0965,.0925),(.092,.066,.062)],n=12); return D
def short(b):
    culotte(b,'short',[(1.050,.186,.160,-.013),(.985,.182,.150,-.004),(.935,.182,.142,.0),(.885,.186,.134,.002)],((.052,.845),(.0,.840),(-.046,.845)),[(.830,.106,.122,.002),(.76,.108,.121,.002),(.68,.107,.118,.0),(.610,.106,.116,-.002),(.612,.070,.078,-.002)],h=9)
    b.leg('lisere',[(.632,.082,.090),(.630,.1105,.1205),(.612,.1105,.1205),(.608,.082,.090)],caps=(0,0)); b.belt('lisere',1.050,.186,.162,h=.013,y=-.013,n=20,th=.006)
    for x in(-1,1): b.tube('lisere',[(.004*x,-.176,1.048),(.026*x,-.186,1.012),(.030*x,-.180,.955)],[(.0045,.0045)]*3,b.K.wS,n=4,up=X)
def build(b):
    D=polo(b); short(b); wT=b.K.wT
    b.arm('plume',[(.03,.066,.062),(.10,.060,.056),(.21,.052,.048),(.275,.050,.045),(.34,.054,.048),(.42,.048,.040),(.50,.040,.032),(.53,.040,.030)]); aile(b,'rem'); main_plumes(b,'plume'); brassard(b,t=.158,r=.090)
    tibia(b,'patte',.60,.030); b.leg('plume',[(.63,.060,.066),(.56,.056,.062),(.50,.044,.050),(.47,.034,.038)],caps=(0,0)); palme(b,'patte')
    # bouee dans le dos, tenue par une sangle ; sifflet ; queue frisee
    bouee(b,(0,.200,1.265),R=.142,r=.042); bretelles(b,D)
    sifflet(b,D,z=1.290); queue_plumes(b,'collier',(0,.120,.990),(0,1,.34),5,.190,.030,.30); [b.tube('queue',[(.012*s,.160,1.030),(.016*s,.235,1.090),(.018*s,.235,1.140),(.016*s,.200,1.135)],[(.013,.010),(.012,.009),(.009,.007),(.002,.002)],HP,n=5,up=X) for s in(-1,1)]
    tete(b); charlotte(b,z=1.838,a=.090,c=.104,k=.92)
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'polo','col','short','lisere','toile','elastique','cordon','sangle'); regard(c,C_,Q_,R_,iris='6a3a1a',ri=.50,rp=.30,dx=.10)
    t=c.M('tete','paup'); c.glow[t]=.25; m(t,'3fb07a',.55*st(.1,.9,c.nz)*st(.35,.75,c.n1)); m(t,'2a4a8a',.55*st(.3,-.7,c.nz)*st(.35,.7,noise(c.pos,18,12))); m(t,'0e3a2a',.35*st(.55,.8,noise(c.pos*np.array([1,1,.5]),70,5)))
    b=c.M('bec'); c.glow[c.M('bec','becbas')]=.35; m(b,'c87a1c',.55*st(.010,.0,np.abs(z-1.712-.09*np.clip(-y-.20,0,1)))*(y<-.12)); m(b,'5a3010',.9*st(.0062,.0040,np.hypot((y+.158)*.8,ax-.018))*(c.nz>.2)); m(b,'ffd870',.5*st(.4,.95,c.nz)*st(.030,.012,ax)); m(b,'b06a18',.6*st(-.268,-.278,y)*st(.020,.012,ax))
    p=c.M('plume'); m(p,'8a745a',.6*(np.abs(((c.tarm*46+np.floor(c.ang*6)*.5)%1)-.5)<.16)); m(p,'dccdb4',.4*st(.5,.8,c.n2)); r=c.M('rem'); m(r,'f6f2e6',.9*st(.055,.066,c.M('rem')*0+np.abs(c.n1-.5))*0); q=c.M('gorge'); m(q,'4a2a1c',.4*st(.5,.8,c.n2))
    k=c.M('toile'); a=np.arctan2(x,-(y-HY))*3.2; v=z*38; d=np.hypot(((a+.5*(np.floor(v)%2))%1)-.5,(v%1)-.5); m(k,'fff2f6',.9*st(.24,.17,d)); c.glow[k]=.2
    s=c.M('patte'); m(s,'b85a14',.5*(np.abs((z*52)%1-.5)<.10)*(z>.09)); m(s,'c86a18',.45*st(.5,.8,c.n2)); b_=c.M('brassard'); m(b_,'ffc08a',.6*st(.5,.95,c.nz)); c.glow[b_]=.2; g=c.M('short'); m(g,'a82620',.3*st(.5,.8,c.n1))
    f=c.M('polo')&(y<-.05)&(c.tarm<.0+9); cx,cz=-.088,1.385; u,v=x-cx,z-cz; e=np.hypot(u,v); m(f&(e<.034),'f7f1e2'); fish=(np.hypot(u/.017,v/.009)<1)|((u>.012)&(u<.023)&(np.abs(v)<(u-.012)*.9)); m(f&fish,'2f6fb4'); m(f&(np.abs(e-.0305)<.0042),'d8382e'); m(f&(e<.032)&(np.abs(u+v)<.0055),'d8382e')   # poisson barre : baignade interdite
