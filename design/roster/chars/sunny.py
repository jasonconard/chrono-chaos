from tslib import *
META=dict(name='Sunny',era='Années 60',role='Hippie',weapon='silenced',color='e07a28')
K=Skel(shx=.176,hip=.080,knee=.135,ank=.170,scale=1.03)
STANCE=dict(hz=-.050,hlean=-5,slean=-4,hroll=6,sroll=-6,hyaw=8,look=(-3,5,7),fL=(.24,-.14,0,12,0),fR=(.18,.08,0,26,0))
MATS=dict(skin=('e0ab80','skin'),hair=('b98840','hair'),shirt=('f0e2c0','cloth'),vest=('a8642e','leather'),fringe=('bd7a3c','leather'),jean=('4a6a94','cloth'),band=('d8482c','cloth'),wood=('6a3f22','plain'),gold=('e0ab3e','metal'),lens=('ff7aa8','glow'),sandal=('6a3f22','leather'),bead1=('3ab8a8','plain'),bead2=('f0c03a','plain'),flower=('f8f2e4','plain'),core=('f0b02a','plain'))
def build(b):
    T=[(.98,.146,.112,.0),(1.05,.140,.104,-.004),(1.14,.142,.104,-.006),(1.24,.156,.112,-.004),(1.34,.180,.126,.002),(1.42,.192,.128,.012),(1.485,.172,.108,.022),(1.535,.098,.082,.014),(1.558,.064,.064,.0)]
    b.torso(T,'shirt'); b.shell('vest',[(1.02,.168,.132,.0,30),(1.12,.158,.122,-.004,27),(1.22,.168,.126,-.004,25),(1.33,.194,.142,.002,25),(1.42,.206,.144,.012,30),(1.49,.186,.122,.022,42),(1.540,.112,.094,.016,60)],n=15)
    around(b,'fringe',1.03,.90,.170,.134,.0,22,.032,flare=1.10,t0=32,t1=328,cut=.03,th=.005); around(b,'fringe',1.345,1.25,.197,.146,.002,8,.030,flare=1.05,t0=34,t1=100,cut=.025,th=.005,w=CH); around(b,'fringe',1.345,1.25,.197,.146,.002,8,.030,flare=1.05,t0=260,t1=326,cut=.025,th=.005,w=CH)
    b.arm('shirt',[(-.07,.045,.04),(-.035,.074,.068),(.03,.078,.072),(.12,.066,.060),(.20,.060,.054),(.28,.060,.054),(.36,.074,.070),(.45,.108,.104),(.445,.098,.094),(.36,.050,.046)],caps=(1,0)); b.arm('skin',[(.38,.044,.036),(.53,.038,.029)]); b.hand('skin',fat=.95)
    for t,p in((.462,'bead1'),(.478,'bead2'),(.494,'band')): b.loft(p,[ring(K.SH+A*(t+o),.042+r,.033+r,8,U,S) for o,r in((-.007,.0),(0,.008),(.007,.0))],{'forearm.L':1},'B',caps=(0,0))
    b.belt('sandal',.985,.152,.118,h=.020); b.loft('gold',[ring((0,-.128,.985),.036,.028,10,X,Z),ring((0,-.140,.985),.034,.026,10,X,Z)],HP); b.torso([(.90,.10,.085,.005),(.955,.150,.114,.005),(1.0,.147,.112,.0)],'jean')
    b.leg('jean',[(.965,.092,.110),(.87,.096,.112),(.73,.084,.098),(.58,.070,.082),(.50,.068,.080),(.38,.084,.100),(.22,.126,.152),(.075,.160,.198),(.085,.135,.170)]); b.shoe('skin','sandal',top=.13,heel=.022,toe=.245,k=.95)
    for t in(.06,.15): b.loft('sandal',[b.foot('',t+q,.066+.002*(t<.1),.028,.205-.62*t if t>.1 else .165) for q in(-.014,.014)],FT,'B',caps=(0,0))
    c=K.legc(.62); 
    for sx,(x,y,z) in((1,(c.x+.01,c.y-.080,.64)),(-1,(-K.legc(.33).x,-.108,.33))):
        for i in range(6): t=i*math.pi/3; q=V((x+.026*math.cos(t),y-.004,z+.026*math.sin(t))); b.loft('flower',[ring(q,.0145,.0145,6,X,Z),ring(q-Y*.007,.010,.010,6,X,Z)],K.wL if sx>0 else (lambda v:{k[:-1]+'R' if k.endswith('.L') else k:w for k,w in K.wL(v).items()}))
        q=V((x,y-.006,z)); b.loft('core',[ring(q,.015,.015,6,X,Z),ring(q-Y*.010,.010,.010,6,X,Z)],K.wL if sx>0 else (lambda v:{k[:-1]+'R' if k.endswith('.L') else k:w for k,w in K.wL(v).items()}))
    # colliers et medaillon peace
    for k,p,n_ in((1.0,'bead1',15),(1.35,'bead2',17)):
        for i in range(n_): t=math.radians(-80+160*i/(n_-1)); b.ball(p,(.098*math.sin(t),.016-(.112+.030*k)*max(0,math.cos(t))**.5,1.520-.085*k*max(0,math.cos(t))),.0090,CH,n=5,m=3)
    q=V((0,-.146,1.335)); pts=[q+V((.036*math.cos(t),0,.036*math.sin(t))) for t in(2*math.pi*i/14 for i in range(15))]; b.tube('gold',pts,.0055,CH,n=4,up=Y)
    for d in(90,270,222,318): t=math.radians(d); b.tube('gold',[q,q+V((.036*math.cos(t),0,.036*math.sin(t)))],.0045,CH,n=4,up=Y)
    b.head(w=.96,jaw=.92,chin=.004,nose=(.9,1.15,1.0),neckr=.92); b.brows('hair',1.0,-.006,.8); b.tube('hair',[fc(0,.105,1.697),fc(.024,.112,1.692),fc(.044,.098,1.668),fc(.050,.092,1.630)],[(.009,.011),(.012,.014),(.009,.010),(.004,.004)],HD,'B'); beard(b,'hair',[(1.655,.026,.018,.086),(1.632,.034,.028,.080),(1.590,.026,.026,.082),(1.545,.005,.006,.090)])
    b.hair('hair',[(1.878,.074,.100,0,.0),(1.845,.090,.114,0,.0),(1.805,.096,.118,34,.0),(1.76,.098,.120,50,.0),(1.68,.102,.124,58,.0),(1.58,.108,.130,64,.004),(1.47,.122,.146,72,.012),(1.36,.124,.150,82,.022)],top=1.925,n=15,w=lambda v:HD if v.z>1.62 else {'head':.45,'chest':.55} if v.z>1.52 else {'head':.15,'chest':.85})
    b.loft('band',[[V((a*math.sin(t),HY-c_*math.cos(t),z)) for t in(2*math.pi*i/18 for i in range(18))] for a,c_,z in((.090,.110,1.806),(.099,.121,1.808),(.100,.122,1.838),(.090,.112,1.842))],HD,caps=(0,0)); b.tube('band',[(-.096,.02,1.822),(-.118,.05,1.76),(-.124,.07,1.68)],[(.014,.006),(.018,.004),(.020,.003)],HD,n=4,up=Y); b.tube('band',[(-.096,.02,1.822),(-.126,.025,1.77),(-.142,.03,1.71)],[(.014,.006),(.016,.004),(.018,.003)],HD,n=4,up=Y)
    for i in range(6): t=i*math.pi/3; q=V((.066+.017*math.cos(t),-.128+.012*math.cos(t),1.845+.017*math.sin(t))); b.ball('flower',q,.0125,HD,n=5,m=3)
    b.ball('core',(.068,-.136,1.845),.011,HD,n=6,m=4); specs(b,'lens','gold',r=.0245,z=1.756,d=.108)
def detail(c):
    c.face(iris='4a7a5a',lid='5a2a1c',lip='b0604f',stubble='a07848',lines=.8,half=.25); m=c.mix; s=c.M('shirt'); dx=np.where((c.ax>.20),(c.ax-.40)*1.0,c.x); dz=np.where(c.ax>.20,c.z-1.24,c.z-1.24); r=np.hypot(dx,dz); t=np.arctan2(dz,dx); w=(t*1/6.283*3+r*9+.10*c.n1)%1
    P=['d8342c','f08a24','f4cf3a','3fa85a','2f7fc0','7a3fa0']; 
    for i,k in enumerate(P): d=np.abs(((w*6-i+3)%6)-3); m(s,k,.92*st(.72,.38,d))
    m(s,'fff4dc',.55*st(.60,.78,noise(c.pos,40,51))); j=c.M('jean'); m(j,'a8c4e0',.55*st(.5,.9,c.n1)*(c.ny<0)); c.line(j&(c.z<.2),c.z-.095,.004,'e8c878',.9*(np.sin(c.ang*150)>0)); m(j&(np.hypot(c.x-.13,c.z-.50)<.035)&(c.ny<0),'d8482c'); 
    h=c.M('band')&(c.z>1.79); m(h&(np.abs(((c.ang*8)%1)-.5)<.18)&(np.abs(c.z-1.823)<.007),'f4cf3a'); v=c.M('vest'); c.line(v,c.z-1.060,.004,'e8c088',.8); m(v&(np.abs(np.hypot(c.ax-.125,c.z-1.41)-.018)<.0035)&(c.ny<0),'e8c088',.9)
    l=c.M('lens'); m(l,'ffd0a0',.8*st(1.750,1.775,c.z))
