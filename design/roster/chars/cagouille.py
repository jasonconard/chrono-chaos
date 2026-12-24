from menagerie import *
META=dict(name='Fulgence Cagouille',era='Aujourd’hui',role='Coursier express : « j’arrive dans deux minutes »',weapon='raygun',color='2fb0a8')
K=Skel(shx=.180,hip=.092,knee=.136,ank=.162,hand=1.08,scale=.97)
PUSH=(0,-.040,0); GAP=.03
LOOSE=lambda v:v.y>.15
STANCE=dict(hz=-.060,slean=10,hlean=4,look=(-3,-3,4),fL=(.25,-.16,0,8,0),fR=(.25,.16,0,20,14))
MATS=dict(chair=('cfc07c','plain'),sole_=('b8a468','plain'),oeil=('fffaf0','plain'),paup=('b7a45e','plain'),coque=('e8452f','plain'),bande_=('b02a1e','plain'),joint=('2a2a30','plain'),sangle=('2a2a30','cloth'),veste=('2fa49c','cloth'),empiec=('24424c','cloth'),reflet=('f2f06a','glow'),short=('2b2f3a','cloth'),chaussette=('f7f4ea','cloth'),basket=('f7f4ea','leather'),semelle=('f07a2c','plain'),lacet=('2fa49c','plain'),coquille=('b0703c','plain'),caisse=('2fa49c','cloth'),zip=('d8dce4','metal'))
UVK=dict(oeil=2.4,chair=1.3,coquille=1.0,reflet=.4,semelle=.6,lacet=.4,joint=.5,zip=.5,caisse=1.1)
BASE=((.044,-.076,1.880),(.060,-.104,1.948),(.070,-.118,1.996)); QO=(.14,-1,.0); C_=(BASE[-1][0],BASE[-1][1]-.010,BASE[-1][2]+.010); R_=.0315*.90
T=[(.90,.10,.095,.004),(.955,.162,.130,.004),(1.03,.166,.138,-.006),(1.10,.166,.142,-.010),(1.20,.170,.138,-.008),(1.31,.182,.138,-.002),(1.41,.188,.132,.010),(1.485,.166,.110,.016),(1.535,.104,.088,.010),(1.56,.078,.078,.0)]
def tete(b,casque=True):
    crane(b,'chair',[(1.530,.082,.080,.080,.0),(1.575,.074,.072,.074,-.004),(1.620,.080,.074,.076,-.014),(1.655,.098,.088,.086,-.022),(1.690,.110,.096,.094,-.026),(1.730,.106,.097,.098,-.026),(1.780,.092,.092,.096,-.022),(1.830,.082,.082,.090,-.018),(1.868,.056,.058,.064,-.014),(1.888,.018,.02,.022,-.012)],20)
    tentacules(b,'chair',base=BASE,r=.0315,lid=.30,q=QO); b.tube('chair',[(.034,-.112,1.722),(.050,-.152,1.712),(.060,-.178,1.728)],[(.0135,.0135),(.0100,.0100),(.0115,.0115)],HD,'B',n=7,up=Z); b.ball('chair',(.061,-.181,1.729),.0150,HD,'B',n=8,m=5)
    if casque: casque_scooter(b)
def veste(b):
    b.torso(T,[(1.03,'short'),(1.330,'veste'),(9,'empiec')],n=18); D=draper(b); b.loft('empiec',[ring((0,.002,z),a,a,16) for z,a in((1.530,.086),(1.534,.104),(1.588,.094),(1.590,.080))],{'chest':.7,'neck':.3},caps=(0,0))
    b.belt('empiec',1.030,.168,.140,h=.016,y=-.006,n=20,th=.006); b.belt('reflet',1.205,.172,.140,h=.014,y=-.008,n=20,th=.004); ruban(b,'zip',lisse([D((0,-.3,z),.003) for z in(1.525,1.45,1.35,1.25,1.15,1.05)],9),b.K.wT,.0055,.003)
    b.arm('empiec',[(-.08,.052,.048),(-.045,.092,.087),(.02,.098,.093),(.075,.094,.088)],caps=(1,0),n=12); b.arm('veste',[(.075,.094,.088),(.12,.087,.081),(.20,.077,.071),(.275,.074,.067),(.36,.071,.063),(.455,.066,.057),(.452,.048,.040)],n=12); b.arm('reflet',[(.150,.070,.064),(.152,.0880,.0820),(.176,.0850,.0790),(.178,.066,.060)],n=12); b.arm('empiec',[(.432,.056,.048),(.434,.0700,.0610),(.462,.0690,.0600),(.464,.046,.038)],n=12); return D
def cuissard(b):
    culotte(b,'short',[(1.040,.168,.140,-.004),(.985,.172,.138,.002),(.935,.178,.138,.003),(.885,.184,.130,.004)],((.052,.845),(.0,.840),(-.046,.845)),[(.830,.103,.120,.002),(.76,.098,.112,.001),(.66,.090,.102,-.002),(.57,.083,.095,-.005),(.500,.080,.092,-.004),(.504,.056,.066,-.004)],h=9); b.leg('reflet',[(.548,.064,.074),(.546,.0850,.0970),(.526,.0835,.0955),(.524,.062,.072)],caps=(0,0))
def baskets(b):
    b.leg('chaussette',[(.305,.046,.054),(.302,.0660,.0780),(.285,.0665,.0785),(.20,.060,.071),(.12,.056,.064)],caps=(0,0)); b.leg('lacet',[(.292,.050,.058),(.290,.0690,.0810),(.276,.0690,.0810),(.274,.050,.058)],caps=(0,0)); b.shoe('basket','semelle',top=.150,k=1.06,heel=.046,toe=.268,tw=1.06)
    f=lambda t,h,z:[b.K.fb+b.K.fd*(t+d)+b.K.fs*x+Z*(z+dz) for d,dz,x in((-.007,.004,-h),(-.007,.004,h),(.007,-.004,h),(.007,-.004,-h))]
    for i in range(3): t=.066+.030*i; z=.166-.022*i; b.loft('lacet',[f(t,.034-.003*i,z-.004),f(t,.030-.003*i,z+.007)],FT,'B')
def build(b):
    D=veste(b); cuissard(b); b.leg('chair',[(.56,.072,.082),(.48,.066,.076),(.38,.068,.080),(.29,.058,.068)],n=11,caps=(0,0)); baskets(b); b.arm('chair',[(.44,.050,.042),(.53,.042,.032)]); b.hand('chair',fingers=((.013,1.05),(-.031,1.0)),fat=1.12)
    # la coquille et son caisson, tenus par deux bretelles ; bout de pied d'escargot
    coquille(b,'coquille',(0,.196,1.255),R=.232); b.loft('sole_',[ring((0,.140,1.255),.110,.110,14,X,Z),ring((0,.192,1.255),.130,.130,14,X,Z)],CH,caps=(0,0)); boite(b,(0,.252,1.520),h=(.108,.066,.062),R_=Rx(-4)); bretelles(b,D,'sangle',.0150,.016,(.085,.19,1.462))
    b.tube('chair',lisse([V((0,.080,1.000)),V((0,.165,.950)),V((0,.235,.905)),V((0,.300,.905))],6),[(.090,.060),(.078,.050),(.060,.038),(.040,.026),(.020,.015),(.002,.002)],HP,n=9,up=X); tete(b)
def peindre_coquille(c,k,c0=(0,1.255),R=.232,t1='b0703c',t2='6a3a1c',t3='f0c890'):
    m=c.mix; x,z=c.x-c0[0],c.z-c0[1]; r=np.hypot(x,z); a=np.arctan2(z,x); m(k,t2,.85*st(.10,.03,np.abs(((a*3.5/np.pi+np.log(np.clip(r,.02,1))*2.2+.25*c.n1)%1)-.5)-.10)); m(k,t3,.55*st(.55,.95,c.ny)*st(.35,.7,c.n1)); m(k,t3,.35*st(.4,1.,c.nz)); c.glow[k]=.12
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'veste','empiec','short','chaussette','caisse'); regard(c,C_,QO,R_,iris='2f8a5a',ri=.60,rp=.36,dx=.06,lueur=.5)
    s=c.M('chair','sole_'); c.glow[s]=.25; m(s,'8f7c3e',.55*st(.55,.72,noise(c.pos,44,61))); m(s,'f0e6b0',.5*st(.45,.95,c.nz)); f=c.M('chair')&(z>1.62)&(z<1.76)&(y<-.05); zz=z-1.662-2.4*ax*ax*(1+.45*np.sign(x)); m(f,'5a2a22',.95*st(.0044,.0026,np.abs(zz))*st(.066,.060,ax)); m(f,'5a2a22',.7*st(.0070,.0040,np.hypot(ax-.064,zz))); m(f,'e08a50',.35*st(.024,.008,np.hypot(ax-.066,z-1.700)))
    k=c.M('coque'); m(k,'fbf6ea',.96*(np.abs(ax-.024)<.0105)*(z>1.76)); m(k,'ff8a6a',.35*st(.5,.95,c.nz)); c.glow[k]=.12; peindre_coquille(c,c.M('coquille'))
    b=c.M('caisse'); ecrire(c,b&(y>.27),-x,z-1.505,'EXPRESS',.036,'fbf6ea'); ecrire(c,b&(np.abs(c.nx)>.6),-(y-.252)*np.sign(x),z-1.505,'24H',.036,'fbf6ea') if '4' in POLICE else 0; v=c.M('veste'); m(v&(y<0)&(ax<.012)&(z>1.0),'1f7a74',.6); w=c.M('basket'); m(w&(np.abs(((z*1.0+y*.7)*26)%1-.5)<.14)&(z<.12)&(z>.05),'2fa49c',.85)
