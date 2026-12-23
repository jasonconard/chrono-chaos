from kit import *
META=dict(name='Lenny',era='Années 2000',role='Vedette du quartier',weapon='revolver',color='7a1c2e')
K=Skel(shx=.200,hip=.084,knee=.136,ank=.166,hand=1.05,scale=1.03)
STANCE=dict(hz=-.030,slean=-2,hyaw=-6,hroll=5,sroll=-5,look=(4,-3,5),fL=(.25,-.14,0,12,0),fR=(.23,.12,0,26,0))
MATS=dict(skin=('7d4c33','skin'),hair=('1c1210','hair'),jacket=('4c0f1b','leather'),lining=('2a1016','cloth'),jean=('34496e','cloth'),belt=('17141a','leather'),gold=('f0b93a','metal'),steel=('c0c8d4','metal'),shoe=('f2f0ec','leather'),sole=('e4e0d8','plain'),red=('3c0c16','leather'))
UVK=dict(hair=.8,skin=2.4,jean=.8,sole=.5,gold=1.3)
def build(b):
    b.torso(TORSO,[(1.0,'jean'),(9,'skin')])
    # blouson court, entrouvert sur le torse
    arcs(b,'jacket',[(1.015,.190,.150,.004,25,335),(1.05,.190,.150,.002,25,335),(1.058,.182,.142,.0,25,335),(1.12,.180,.140,-.002,24,336),(1.22,.190,.146,-.004,25,335),(1.33,.214,.160,-.004,27,333),(1.42,.220,.156,.008,32,328),(1.49,.198,.128,.016,38,322),(1.55,.114,.098,.014,48,312)],0,0,n=19)
    arcs(b,'jacket',[(1.540,.110,.098,.012),(1.572,.118,.108,.018),(1.606,.134,.120,.026),(1.608,.122,.108,.024)],56,304,n=13,w={'chest':.8,'neck':.2})
    for x in(-1,1):
        R=[]   # revers rabattus
        for p,h in(((.092,-.070,1.560),.022),((.128,-.122,1.485),.036),((.118,-.158,1.400),.030),((.092,-.166,1.320),.006)): p=V((p[0]*x,p[1],p[2])); u=V((.92*x,.30,-.25)).normalized(); o=V((.25*x,-1,.25)).normalized(); R.append([p+u*h*i+o*(.005*j+.004) for i,j in((-1,-1),(-1,1),(1,1),(1,-1))])
        b.loft('jacket',R,CH); disc(b,'gold',(.146*x,-.134,1.452),(.4*x,-1,.1),((0,.008),(.006,.005)),CH,m=6)
        b.tube('gold',[(.092*x,-.165,1.31),(.080*x,-.152,1.20),(.077*x,-.144,1.12),(.082*x,-.148,1.02)],[(.0045,.004)]*4,K.wT,n=4)   # fermeture eclair
        b.tube('gold',[(.150*x,-.128,1.215),(.172*x,-.092,1.150)],[(.004,.004)]*2,K.wT,n=4)
        b.tube('jacket',[(.10*x,.02,1.553),(.200*x,.03,1.513)],[(.024,.007),(.020,.007)],{'clavicle.L' if x>0 else 'clavicle.R':1},n=5)
    b.belt('belt',.995,.168,.126,h=.020); b.box('gold',(0,-.140,.995),(.030,.008,.024),HP)
    sleeve(b,'jacket',.475,1.05); cuff(b,'red',.470,.060,.030); b.hand('skin',fat=1.05); b.loft('gold',chain([b.h(.112,.018,.008),b.h(.126,.018,.012)],[(.021,.021)]*2,8,U),HN,'L')
    # jean moulant
    b.leg('jean',[(.965,.100,.116),(.87,.100,.116),(.73,.088,.102),(.60,.074,.088),(.50,.068,.080),(.38,.067,.083),(.26,.056,.068),(.15,.050,.058),(.146,.040,.046)]); b.leg('jean',[(.200,.046,.054),(.196,.058,.067),(.176,.060,.069),(.172,.046,.054)],caps=(0,0))
    b.shoe('shoe','sole',top=.17,k=1.06,heel=.040,toe=.270,tw=1.05)
    # grosse chaine en or, initiale en pendentif
    P=[V(p) for p in((-.082,.010,1.565),(-.076,-.050,1.545),(-.060,-.100,1.497),(-.034,-.131,1.437),(0,-.143,1.392),(.034,-.131,1.437),(.060,-.100,1.497),(.076,-.050,1.545),(.082,.010,1.565))]
    for i,(p,q) in enumerate(zip(P,P[1:])):
        for k in(0,.5): a,c=p.lerp(q,k-.03),p.lerp(q,k+.50); b.tube('gold',[a,c],[(.0085,.0085)]*2 if k else [(.0110,.0070)]*2,CH,n=5,up=Y)
    b.box('gold',(-.010,-.153,1.340),(.007,.006,.032),CH); b.box('gold',(.004,-.153,1.315),(.021,.006,.007),CH); b.ball('gold',(-.004,-.149,1.378),.009,CH,n=6,m=4)
    # tete, bouc
    b.head(w=1.05,jaw=1.08,chin=.004,nose=(1.30,.86,.90),neckr=1.15); b.brows('hair',1.0,.006,.95)
    b.tube('hair',[fc(0,.098,1.642),fc(0,.103,1.622),fc(0,.094,1.602)],[(.008,.030),(.011,.028),(.006,.014)],HD,n=6,up=X)
    # dreadlocks : une calotte, puis deux couches de meches tombantes
    b.hair('hair',[(1.885,.078,.104,38,.0),(1.830,.102,.122,52,.0),(1.765,.106,.128,76,.0),(1.70,.100,.126,96,.004),(1.65,.084,.114,112,.006)],top=1.930,n=17)
    ln=lambda v:HD if v.z>1.60 else {'head':.6,'neck':.4}
    j=lambda i,k:math.sin(i*12.9898+k*78.233)*.5
    def dread(i,t,Q,r=.0135,ring_=False):
        t=math.radians(t); p=[V((q*.98*math.sin(t+.10*j(i,k)*k*.4),HY+.004-q*1.08*math.cos(t+.10*j(i,k)*k*.4),z)) for k,(q,z) in enumerate(Q)]
        b.tube('hair',p,[(r*f,r*f) for f in([.8,1.1,.95,1.15,.95,1.1,.45][:len(p)-1]+[.45])],ln,n=5,up=X if abs(math.cos(t))>.5 else Y)
        if ring_: a=p[-3].lerp(p[-2],.5); d=(p[-2]-p[-3]).normalized(); disc(b,'gold',a-d*.010,d,((0,.010),(.001,.0185),(.019,.0185),(.020,.010)),ln(a),m=7)
    n=17
    for i in range(n):
        t=62+236*i/(n-1); e=.030*j(i,3); dread(i,t,[(.080,1.905),(.112,1.850),(.124,1.770),(.132,1.690),(.142,1.610),(.158,1.545+e),(.166,1.495+e)],ring_=i in(1,6,14))
    n=13
    for i in range(n):
        t=42+276*i/(n-1); e=.040*j(i,5); dread(i+40,t,[(.018,1.938),(.070,1.938),(.116,1.888),(.140,1.800),(.148,1.720),(.156,1.640+e),(.160,1.590+e)],.0145,ring_=i in(2,9))
    for x,t0 in((1,14),(-1,20)): dread(80+x,x*t0,[(.020,1.940),(.075,1.935),(.112,1.900)],.014); b.tube('hair',[fc(.028*x,.100,1.890),fc(.060*x,.108,1.862),fc(.088*x,.082,1.810),fc(.104*x,.052,1.735),fc(.108*x,.044,1.670)],[(.013,.013),(.0145,.0145),(.013,.013),(.0145,.0145),(.005,.005)],HD,n=5,up=X)
def detail(c):
    c.face(iris='3a2012',lid='2c140c',lip='8a4a40',ew=.0195,eh=.0108,stubble='170d0a',lines=.5,half=.14,blush='94452c',white='f4ece0'); m=c.mix; f=c.hd&(c.y<-.03)
    # barbe courte : collier le long de la machoire, moustache fine
    jaw=c.hd&(c.z<1.735)&(c.ax>.055); m(jaw,'170d0a',.92*st(.0,.010,1.655+(c.ax-.050)*1.9-c.z)); m(f&(c.ax<.038)&(np.abs(c.z-1.684+c.ax*.22)<.0045),'170d0a',.85); m(f&(c.z<1.648+.10*c.ax),'170d0a',.88)
    s=c.M('skin')&(c.z>1.0)&(c.z<1.52)&(c.y<0)&(c.ax<.17); D='4a2617'; H='a56a48'
    c.hd=c.hd|(c.M('skin')&(c.z>1.0)&(c.z<1.66)&(c.ax<.13)&(c.y<.02))
    pec=1.318+.55*np.clip(c.ax-.085,-.085,.1)**2*4; m(s&(c.z>1.33)&(c.z<1.44)&(c.ax>.018),H,.45*st(.07,.0,np.hypot(c.ax-.072,(c.z-1.385)*1.2))); c.line(s&(c.ax>.012)&(c.ax<.150),c.z-pec,.0050,D,.75); c.line(s&(c.z>1.325)&(c.z<1.44),c.x,.0050,D,.6)
    c.line(s&(c.z>1.04)&(c.z<1.31),c.x,.0042,D,.65); [c.line(s&(c.ax<.062),c.z-h-.12*c.ax,.0038,D,.6) for h in(1.115,1.180,1.245)]; c.line(s&(c.z>1.03)&(c.z<1.29),c.ax-.066-.05*(c.z-1.1),.0045,D,.45)
    for h in(1.082,1.148,1.213,1.278): m(s,H,.40*st(.030,.004,np.hypot(c.ax-.032,(c.z-h)*1.15)))
    m(s&(np.hypot(c.x,c.z-1.090)<.0055),'2c140c'); [m(s&(np.abs(c.z-h-.35*c.ax)<.008)&(c.ax>.02)&(c.ax<.12),H,.35) for h in(1.462,)]
    j=c.M('jean'); m(j,'7f98c0',.55*st(.35,1,-c.ny)*st(.90,.80,c.z)*st(.40,.62,c.z)); m(j,'1e2c48',.4*st(.5,.8,c.n1)); c.line(j&(c.ax>.10)&(np.abs(c.y)<.03),c.y,.0028,'d8a050',.7)
    for x,h,w in((1,.505,.022),(1,.700,.014),(-1,.470,.018)):   # genoux dechires
        q=j&(c.x*x>0)&(c.ny<-.3); d=np.hypot(c.z-h+.003*np.sin(c.x*90),np.maximum(0,np.abs(np.arctan2(c.ax-.13,-c.y))-.45)*.05); m(q&(d<w),'5c3423'); m(q&(d<w*.85)&(((c.z*95)%1)<.26),'d8dfea',.85); m(q&(np.abs(d-w)<.0035),'a8b8d4',.8)
    k=c.M('jacket'); m(k,'7a2636',.45*st(.55,.85,c.n1)); c.line(k&(c.y>.05)&(c.z>1.05),c.z-1.43,.0035,'3a0a14',.8); c.line(k,c.z-1.056,.0040,'3a0a14',.8)
    h=c.M('hair'); m(h,'4a2e20',.55*(np.sin(c.z*330+c.ang*5)>.2)*(c.z<1.90)); m(h,'5a3a28',.35*st(.4,.95,c.nz)); w=c.M('shoe'); m(w&(c.z<.075)&(c.nx*np.sign(c.x)>.3)&(np.abs(c.z-.062-.10*(c.y+.05))<.006),'8a1c2c')
