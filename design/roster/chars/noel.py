from tslib import *
META=dict(name='Père Noël',era='Pôle Nord',role='Livreur de cadeaux',weapon='potion',color='c81e24')
K=Skel(shx=.222,hip=.108,knee=.172,ank=.212,hand=1.14,scale=1.01)
def _ws(v):   # le ventre et le bas du manteau suivent surtout le bassin
    if v.z>=1.03: return K.wT(v)
    t=sst(.94,.66,v.z)*.72; l=sst(-.34,.34,v.x); return {'hips':1-t,'thigh.L':t*l,'thigh.R':t*(1-l)}
K.wS=_ws
PUSH=(-.02,-.075,.01)
_h=dict(G=(-.38,-.26,1.22),F=(.10,-1,.02),one=True)   # le ventre empeche de tenir une arme longue a deux mains
HOLD=dict(minigun=dict(G=(-.42,-.12,1.06),F=(.06,-1,.0),one=True),**{w:_h for w in('musket','steam','tommy','kalash','laser','acid')})
STANCE=dict(hz=-.050,slean=-3,hlean=-2,sroll=3,hroll=-3,look=(3,2,4),fL=(.29,-.12,0,16,0),fR=(.29,.10,0,20,0))
MATS=dict(skin=('eeb596','skin'),red=('c41c22','cloth'),fur=('f4efe4','fur'),beard=('f6f3ec','hair'),black=('1c1a1d','leather'),sole=('0d0c0d','plain'),gold=('eab43c','metal'),glove=('2f6b3c','cloth'),candy=('fbf4ea','plain'),nose=('e08a74','skin'),holly=('2f7a3a','cloth'),berry=('e02a2a','plain'))
UVK=dict(beard=1.15)
BELLY=[(.72,.292,.272,-.004),(.82,.306,.300,-.026),(.91,.318,.326,-.046),(1.00,.322,.340,-.060),(1.09,.317,.336,-.064),(1.18,.298,.308,-.056),(1.27,.270,.254,-.034),(1.35,.250,.206,-.012),(1.42,.238,.172,.004),(1.487,.200,.138,.014),(1.535,.124,.104,.012),(1.565,.080,.080,.0)]
def build(b):
    b.loft('red',[ring((0,y,z),a,c,22,e=2.25,ph=.5) for z,a,c,y in BELLY],K.wS,caps=(1,0))
    fur=lambda z,a,c,y,h,d,w,n=22:b.loft('fur',[[V(((a+o+.006*(j%2))*sp(math.sin(t),2.25),y-(c+o+.006*(j%2))*sp(math.cos(t),2.25),z+q)) for j,t in enumerate(2*math.pi*j/n for j in range(n))] for q,o in((-h,-.012),(-h*.85,d*.7),(0,d),(h*.85,d*.7),(h,-.012))],w,caps=(0,0))
    fur(.725,.296,.276,-.006,.046,.026,K.wS,26)
    # bande de fourrure devant, boutons, large ceinture
    arcs(b,'fur',[(z,a+.016,c+.016,y,-t,t) for (z,a,c,y),t in zip(BELLY[:-1],(9,8.5,8,8,8,8.5,9.5,11,13,15,20))],0,0,n=5,w=K.wS,e=2.25,th=.026)
    for z,a,c,y in(BELLY[5],BELLY[6],(1.345,.250,.208,-.013)): b.ball('gold',(0,y-c-.020,z),.017,K.wT,n=8,m=5,sq=(1,.6,1))
    b.belt('black',1.005,.322,.340,h=.040,y=-.060,th=.020,e=2.25,n=22)
    sq=lambda w,h,y:[V((x*w,y,1.005+z*h)) for x,z in((-1,-1),(1,-1),(1,1),(-1,1))]; F=-.060-.340-.020
    b.loft('gold',[sq(.036,.030,F-.004),sq(.040,.034,F-.018),sq(.066,.058,F-.018),sq(.070,.062,F-.010),sq(.066,.058,F+.010)],HP,caps=(0,0)); b.box('gold',(.012,F-.016,1.005),(.030,.006,.007),HP)
    # sucre d'orge glisse dans la ceinture, grelots
    P=[(-.236,-.300,.88),(-.236,-.330,1.00),(-.232,-.338,1.12),(-.226,-.338,1.170),(-.200,-.346,1.200),(-.166,-.362,1.190),(-.154,-.372,1.155)]; b.tube('candy',P,[(.015,.015)]*7,HP,n=7,up=X)
    for x,y in((.196,-.340),(.232,-.312)): b.ball('gold',(x,y,.940),.024,HP,n=8,m=5); b.box('black',(x,y-.018,.930),(.014,.008,.003),HP)
    # col et bras
    b.loft('fur',[ring((0,y,z),a,c,16,e=2.1) for z,a,c,y in((1.490,.170,.130,.014),(1.505,.196,.156,.012),(1.545,.190,.158,.008),(1.578,.150,.128,.004),(1.572,.090,.086,.0))],CH,caps=(0,0))
    b.arm('red',[(-.08,.058,.052),(-.045,.108,.102),(.02,.120,.114),(.10,.110,.104),(.20,.100,.094),(.275,.096,.090),(.36,.092,.084),(.415,.082,.072)],caps=(1,0),n=12)
    b.arm('fur',[(.400,.066,.058),(.402,.096,.086),(.430,.106,.096),(.462,.098,.088),(.468,.058,.050)],n=12); b.arm('glove',[(.45,.056,.048),(.50,.054,.044),(.53,.046,.035)]); b.hand('glove',fat=1.18)
    # pantalon bouffant, bottes
    b.leg('red',[(.93,.118,.130),(.80,.130,.142),(.66,.126,.138),(.54,.114,.126),(.46,.116,.128),(.40,.096,.108)])
    b.leg('black',[(.42,.086,.098),(.40,.102,.116),(.30,.100,.114),(.18,.082,.094),(.10,.070,.076)],caps=(0,0)); b.leg('fur',[(.385,.094,.108),(.390,.120,.134),(.425,.130,.144),(.458,.120,.134),(.464,.090,.102)],caps=(0,0)); b.shoe('black','sole',top=.20,k=1.14,heel=.040,toe=.272,tw=1.08,ankle=.060)
    b.loft('gold',[ring(K.fb+K.fd*t+Z*z,.026,.020,6,K.fs,V((0,-.3,.95))) for t,z in((.100,.150),(.107,.160))],FT,'B')
    # tete : joues rondes, grosse barbe, moustache
    b.head(w=1.12,jaw=1.16,chin=.0,nose=(1.1,.8,.5),neckr=1.3); b.ball('nose',fc(0,.128,1.722),.025,HD,n=8,m=5,sq=(1.08,.95,.92))
    for x in(-1,1): b.ball('skin',fc(.054*x,.074,1.712),.032,HD,n=8,m=5,sq=(1,.80,.82))
    lw=lambda v:HD if v.z>1.60 else {'head':.80,'chest':.20}
    beard(b,'beard',[(1.716,.092,.046,.036),(1.690,.112,.080,.044),(1.640,.124,.098,.058),(1.580,.126,.096,.080),(1.515,.114,.086,.104),(1.450,.090,.068,.128),(1.395,.056,.044,.146),(1.350,.012,.010,.156)],n=12,w=lw)
    for x,z1,o in((-.052,1.375,.128),(0,1.325,.150),(.052,1.375,.128)): b.tube('beard',[fc(x,o-.020,1.47),fc(x*1.05,o,1.43),fc(x*.9,o+.008,(1.43+z1)/2),fc(x*.8+.010,o,z1)],[(.034,.030),(.036,.034),(.024,.022),(.003,.003)],lw,n=7,up=X)   # trois meches au bout
    b.tube('beard',[fc(0,.120,1.698),fc(.028,.136,1.694),fc(.062,.124,1.680),fc(.092,.094,1.672),fc(.110,.072,1.690)],[(.013,.014),(.021,.020),(.020,.018),(.013,.012),(.003,.003)],HD,'B',n=7)
    b.brows('beard',1.02,-.016,1.45); b.hair('beard',[(1.830,.106,.120,62,.0),(1.765,.114,.128,74,.002),(1.700,.120,.134,82,.006),(1.640,.118,.134,96,.012),(1.580,.104,.128,108,.020)],n=15,wav=-.05)
    specs(b,None,'gold',r=.0215,z=1.742,d=.112,sq=.86)
    # bonnet tombant sur le cote
    b.tube('red',[(0,HY+.004,1.806),(0,HY+.006,1.870),(.012,HY+.016,1.945),(.052,HY+.034,2.015),(.112,HY+.048,2.030),(.160,HY+.054,1.975),(.182,HY+.056,1.895),(.190,HY+.056,1.840)],[(.112,.126),(.110,.123),(.092,.102),(.070,.074),(.052,.052),(.040,.040),(.028,.028),(.014,.014)],HD,n=14,up=Y)
    b.loft('fur',[[V(((a+.005*(j%2))*math.sin(t),HY+.004-(c+.005*(j%2))*math.cos(t),z+.012*math.cos(t))) for j,t in enumerate(2*math.pi*j/20 for j in range(20))] for z,a,c in((1.795,.104,.118),(1.796,.124,.138),(1.822,.134,.148),(1.850,.124,.138),(1.853,.104,.118))],HD,caps=(0,0)); b.ball('fur',(.192,HY+.056,1.812),.042,HD,n=10,m=6)
    for d in(-.5,.35,1.25): u=V((.35,math.sin(d)*.6,math.cos(d))); u=V((math.sin(d*1.5),0,math.cos(d*1.5))); c=V((-.088,HY-.118,1.838)); s_=V((u.z,0,-u.x)); b.loft('holly',[[c+u*a+s_*w+Y*-.008,c+u*a+Y*-.014,c+u*a-s_*w+Y*-.008,c+u*a+Y*.002] for a,w in((.004,.003),(.018,.013),(.028,.008),(.038,.012),(.056,.001))],HD)
    for x,z in((-.094,1.834),(-.080,1.838),(-.087,1.848)): b.ball('berry',(x,HY-.135,z),.0085,HD,n=6,m=4)
def detail(c):
    c.face(iris='4a90c8',lid='7a3a28',lip='b0503c',ew=.0178,eh=.0092,lines=.8,blush='e0402f',mouth=False); m=c.mix
    m(c.hd&(np.hypot(c.ax-.056,(c.z-1.712)*1.1)<.034)&(c.y<-.07),'e2523c',.55*st(.034,.010,np.hypot(c.ax-.056,(c.z-1.712)*1.1))); m(c.M('nose'),'d8402f',.6*st(.1,.9,-c.ny))
    k=c.M('candy'); c.stripes(k,(c.z*1.0+c.x*1.4+c.y*.4)*24,.46,'d3202a',1.0)
    r=c.M('red'); m(r,'7c0d16',.40*st(.55,.85,c.n1)); m(r&(c.z<.80),'8a1018',.4); g=c.M('glove'); c.stripes(g,(c.tarm*36),.18,'e8e0cc',.5)
    f=c.M('fur'); m(f,'f6f2ea',.72)
    b=c.M('beard'); w=np.sin(c.x*150+np.sin(c.z*34)*1.6)*.5+.5; m(b&(c.z<1.70),'b4b2c0',.60*st(.72,1,w)); m(b,'ffffff',.4*st(.2,.9,-c.ny))
