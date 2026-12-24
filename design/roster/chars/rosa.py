from tslib import *
from visage import visage,portrait
META=dict(name='Rosa',era='Conte de fées',role='Princesse magicienne',weapon='wand',color='f06aa8')
K=Skel(shx=.156,hip=.074,knee=.102,ank=.122,hand=.88,scale=.97)
def _ws(v):   # robe ample : les deux jambes l'entrainent ensemble, le devant ne s'etire pas
    t=sst(.97,.80,v.z)*.94*(1-.25*sst(.55,.10,v.z)); l=sst(-.24,.24,v.x); return {'hips':1-t,'thigh.L':t*l,'thigh.R':t*(1-l)} if v.z<1.03 else K.wT(v)
K.wS=_ws
PUSH=(0,-.022,0); HITYAW=18   # armes tenues un peu plus en avant
STANCE=dict(hz=-.032,slean=1,hroll=5,sroll=-5,hyaw=-6,look=(5,-4,5),fL=(.19,-.12,0,5,0),fR=(.16,.08,0,16,0)); SIG=dict(look=(3,-4,7))
MATS=dict(skin=('f6cdb8','skin'),hair=('ff7ab6','hair'),bodice=('e23f8c','cloth'),tier1=('ee5fa4','cloth'),tier2=('f58abf','cloth'),tier3=('fbb4d6','cloth'),frill=('ffe3ef','cloth'),glove=('ffd3e6','cloth'),stock=('ffe3ef','cloth'),ribbon=('c81e6e','cloth'),rose=('ff4f9a','cloth'),rose2=('d62474','cloth'),leaf=('5fae62','cloth'),gold=('ffc49c','metal'),gem=('ff3d9e','glow'),pearl=('fff0f4','plain'),shoe=('d62f80','leather'),sole=('8a1a52','plain'))
UVK=dict(hair=1.25)
def rosette(b,c,n,r,w):
    """rose : trois corolles emboitees et tournees + un bouton"""
    c=V(c); n=V(n).normalized(); u=n.cross(Z if abs(n.z)<.9 else X).normalized(); v=n.cross(u)
    for i,(k,h,p) in enumerate(((1.0,.22,'rose'),(.70,.46,'rose2'),(.42,.62,'rose'))):
        P=lambda q,d,m:[c+n*r*d+(u*math.cos(a)+v*math.sin(a))*r*q*(1+m*math.cos(5*(a+i*.55))) for a in(2*math.pi*j/10 for j in range(10))]
        b.loft(p,[P(k*.35,-.10,0),P(k*.80,h*.5,.05),P(k,h,.14),P(k*.74,h*.72,.06),P(k*.2,h*.55,0)],w,caps=(1,1))
    b.ball('rose2',c+n*r*.55,r*.24,w,n=5,m=3)
    for s in(-1,1): t=(u*.8*s+v*.5).normalized(); q=n.cross(t); b.loft('leaf',[[c+t*r*a+q*r*o-n*r*.05,c+t*r*a-q*r*o-n*r*.05,c+t*r*a+n*r*.03] for a,o in((.7,.05),(1.15,.24),(1.65,.02))],w)
def build(b):
    # buste : decollete en coeur
    T=[(.90,.10,.09,.008),(.95,.158,.123,.010),(1.02,.146,.108,.006),(1.10,.103,.080,-.002),(1.19,.112,.085,-.004),(1.29,.142,.121,-.022),(1.355,.161,.150,-.036),(1.41,.160,.1245,-.0125),(1.48,.146,.090,.010),(1.525,.084,.068,.008),(1.555,.052,.052,-.002)]
    b.torso(T,[(1.02,'stock'),(9,'skin')]); b.leg('stock',[(.965,.098,.112),(.88,.112,.126),(.74,.108,.120),(.63,.092,.102),(.60,.074,.084)]); b.leg('frill',[(.625,.080,.090),(.612,.104,.114),(.585,.108,.118),(.592,.074,.084)],caps=(0,0)); H=lambda z,a,c,y,k=0:[V(((a+.008)*sp(math.sin(t),2.4),y-(c+.008)*sp(math.cos(t),2.4),z+(k*(.026*math.exp(-((abs(math.sin(t))-.42)/.22)**2)-.030*max(0,math.cos(t))**14) if math.cos(t)>0 else 0))) for t in(2*math.pi*j/24 for j in range(24))]
    b.loft('bodice',[H(.99,.156,.120,.006),H(1.05,.126,.098,.002),H(1.10,.103,.080,-.002),H(1.19,.112,.085,-.004),H(1.29,.142,.121,-.022),H(1.322,.154,.145,-.034),H(1.350,.161,.152,-.036),H(1.374,.162,.146,-.030),H(1.392,.160,.137,-.022,1)],b.K.wT,caps=(0,0))
    b.loft('frill',[H(1.384,.162,.139,-.022,1),H(1.398,.170,.147,-.022,1),H(1.412,.165,.141,-.021,1),H(1.396,.156,.133,-.021,1)],b.K.wT,caps=(0,0))
    # robe de bal a trois etages, chaque volant recouvre le suivant
    b.skirt('tier3',[(.50,.262,.252,.012),(.34,.318,.312,.014),(.18,.366,.364,.016),(.075,.392,.390,.018)],n=28,wav=.05,k=9); b.skirt('frill',[(.112,.400,.398,.018),(.040,.430,.428,.018),(.030,.424,.422,.018)],n=36,wav=.16,k=12)
    b.skirt('tier2',[(.80,.212,.196,.008),(.62,.272,.262,.010),(.44,.322,.316,.012),(.33,.350,.346,.014)],n=28,wav=.07,k=9); b.skirt('frill',[(.362,.360,.356,.014),(.300,.392,.388,.014),(.290,.386,.382,.014)],n=36,wav=.14,k=12)
    b.skirt('tier1',[(1.055,.122,.092,.002),(1.00,.164,.132,.006),(.90,.206,.182,.008),(.76,.254,.238,.010),(.63,.292,.280,.012)],n=28,wav=.07,k=9); b.skirt('frill',[(.660,.302,.290,.012),(.600,.332,.320,.012),(.590,.326,.314,.012)],n=36,wav=.14,k=12)
    b.belt('ribbon',1.055,.128,.098,h=.022,e=2.3); rosette(b,(.0,-.112,1.055),(0,-1,.1),.034,HP)
    for t in(-62,-21,21,62): t=math.radians(t); rosette(b,(.322*math.sin(t),.012-.310*math.cos(t),.640),(math.sin(t),-math.cos(t),.35),.036,b.K.wS)
    # grand noeud dans le dos
    for x in(-1,1):
        b.loft('ribbon',[[V((x*a,.118+o+d,1.050+z+h)) for h,d in((-w,0),(-w,.022),(w,.022),(w,0))] for a,z,w,o in((.010,0,.016,.0),(.060,.018,.040,.012),(.125,.034,.054,.010),(.150,.030,.040,.004))],HP)
        b.loft('ribbon',[[V((x*(a+h),y+d,z)) for h,d in((-w,0),(-w,.012),(w,.012),(w,0))] for a,y,z,w in((.012,.125,1.045,.012),(.040,.180,.93,.026),(.064,.236,.80,.032),(.085,.285,.66,.040))],b.K.wS)
    b.ball('ribbon',(0,.140,1.050),.026,HP,n=8,m=4)
    # bras : manches ballon, gants longs
    b.arm('skin',[(-.07,.036,.032),(-.02,.046,.042),(.08,.044,.040),(.20,.040,.036),(.27,.039,.035)],caps=(1,0)); b.arm('tier1',[(-.075,.040,.036),(-.045,.082,.076),(.0,.100,.094),(.055,.094,.088),(.095,.062,.057)],caps=(1,0),n=12); b.arm('frill',[(.088,.056,.051),(.100,.070,.065),(.118,.074,.069),(.112,.050,.046)],n=12)
    b.arm('glove',[(.205,.043,.039),(.27,.043,.039),(.36,.042,.038),(.45,.036,.032),(.53,.033,.027)]); b.arm('frill',[(.200,.042,.038),(.196,.052,.048),(.214,.053,.049),(.222,.042,.038)]); b.hand('glove'); b.arm('pearl',[(.476,.036,.031),(.482,.041,.036),(.494,.041,.036),(.500,.035,.030)])
    b.leg('stock',[(.80,.080,.090),(.60,.066,.076),(.40,.060,.072),(.22,.046,.054),(.10,.040,.044)]); b.shoe('shoe','sole',top=.125,k=.80,heel=.075,toe=.262,tw=.82,ankle=.046); b.ball('gem',(b.K.ank+.040,-.150,.112),.014,FT,'B',n=6,m=4)
    # tete
    visage(b,'rosa'); b.loft('ribbon',[ring((0,-.012,z),r,r*1.06,10) for z,r in((1.550,.047),(1.550,.054),(1.578,.052),(1.578,.045))],{'neck':1},caps=(0,0)); heart(b,'gem',V((0,-.074,1.562)),.017,X,Z,(0,-1,0),{'neck':1})
    b.hair('hair',[(1.875,.078,.104,32,-.002),(1.825,.092,.116,50,.0),(1.765,.096,.122,70,.004),(1.70,.094,.122,88,.008),(1.645,.088,.112,104,.012)],top=1.922,n=15)
    b.tube('hair',[fc(.020,.086,1.876),fc(-.018,.108,1.852),fc(-.052,.096,1.818),fc(-.080,.060,1.775),fc(-.088,.044,1.72)],[(.020,.012),(.028,.017),(.026,.015),(.020,.013),(.012,.009)],HD,n=6); b.tube('hair',[fc(.010,.088,1.876),fc(.040,.102,1.852),fc(.068,.082,1.815),fc(.086,.052,1.765),fc(.090,.040,1.71)],[(.020,.012),(.025,.016),(.022,.014),(.018,.012),(.010,.008)],HD,n=6)
    lw=lambda v:HD if v.z>1.66 else {'head':.55,'chest':.45} if v.z>1.585 else {'head':.15,'chest':.85} if v.z>1.52 else CH
    for x in(-1,1):   # anglaises devant les epaules
        b.tube('hair',[(x*(.094+.010*math.sin(k*1.5)),-.052+.008*math.cos(k*1.5)-(.020*max(0,k-4)),1.735-.040*k) for k in range(9)],[(.012,.012)]+[(.021,.018) if k%2 else (.014,.013) for k in range(1,8)]+[(.003,.003)],lw,n=6,up=X)
    for i,x in enumerate((-.078,-.040,0,.040,.078)):   # longue chevelure ondulee dans le dos
        e=1.10+.030*abs(i-2); m=11; b.tube('hair',[(x*(.62+.38*sst(0,3,j)+.25*math.sin(math.pi*j/m))+.012*math.sin(j*1.25+i*1.7),.078+.060*sst(0,4,j)+.020*math.sin(math.pi*j/m)+(.010 if i%2 else 0)+.006*math.cos(j*1.25+i),lerp(1.80,e,j/m)) for j in range(m+1)],[(.022,.018)]+[(.033+.004*(j%2),.026+.004*(j%2)) for j in range(1,m-1)]+[(.022,.018),(.003,.003)],lw,n=6,up=X)
    for x in(-1,1): b.ball('gem',(x*.090,-.022,1.700),.010,HD,n=6,m=4)
    # diademe
    c=V((0,-.036,1.898)); n=20; C=lambda r,z,z2=None:[c+V((r*math.sin(t),-r*1.12*math.cos(t),z+((z2*(1 if j%4==0 else -.10)*(.62+.38*max(0,math.cos(t)))) if z2 else 0)-.018*(1-math.cos(t))*.5)) for j,t in((j,2*math.pi*j/n) for j in range(n))]
    b.loft('gold',[C(.066,-.004),C(.073,-.004),C(.074,.018),C(.082,.022,.062),C(.076,.022,.058),C(.067,.018),C(.066,-.004)],HD,caps=(0,0))
    for j in range(0,n,4): t=2*math.pi*j/n; b.ball('pearl',c+V((.080*math.sin(t),-.080*1.12*math.cos(t),.026+.062*(.62+.38*max(0,math.cos(t)))-.018*(1-math.cos(t))*.5)),.0085,HD,n=6,m=4)
    heart(b,'gem',c+V((0,-.088,.022)),.020,X,Z,(0,-1,.1),HD); rosette(b,(.094,-.050,1.838),(.85,-.5,.25),.030,HD)
def heart(b,pid,c,r,u,v,n,w):
    c=V(c); n=V(n).normalized(); P=[(0,-1),(.55,-.40),(.95,.15),(.85,.62),(.45,.80),(0,.42),(-.45,.80),(-.85,.62),(-.95,.15),(-.55,-.40)]; b.loft(pid,[[c+u*x*r*k+v*y*r*k+n*d*r for x,y in P] for k,d in((1,-.25),(1,.15),(.62,.42))],w)
def detail(c):
    portrait(c,'rosa',iris='ff3fa0',lid='7a2448',lip='e8357f',brow='c23a7c',shadow='f7a6c8',lines=0,blush='ff7fa6'); m=c.mix
    ex=c.ax-.0345; ez=c.z-1.7580-.10*(c.ax-.0355); r=np.hypot(ex,ez-.0002); f=c.hd&(c.y<-.05); R=.0102; m(f&(r<R)&(r>R*.80)&(np.abs(ez)<.0085),'a81464'); m(f&(r<R*.8)&(r>R*.45)&(ez<-.001),'ff9ad0')
    b=c.M('bodice'); c.line(b,((c.ang*6/np.pi+.5)%1)-.5,.035,'b81f68',.8); k=b&(c.ny<-.3)&(c.ax<.026)&(c.z<1.34)&(c.z>1.09); d=np.abs(((c.z*30)%2)-1)*.022; m(k&(np.abs(c.ax-d)<.0028),'ffe3ef')
    for p,z,col in(('tier1',.690,'ffd3e6'),('tier2',.400,'ffe9f3'),('tier3',.150,'f0529c')):
        q=c.M(p); c.line(q,c.z-z,.006,col); c.line(q,c.z-z-.020,.003,col); a=(c.ang*24/(2*np.pi))%1-.5; w=2*np.pi*(.27+.35*(.7-z))/24; X_=a*w/.017; Z_=(c.z-z-.052)/.017; h=(X_**2+Z_**2-1)**3-X_**2*Z_**3; m(q&(np.abs(a)<.32)&(np.abs(Z_)<1.5)&(h<0),col)
    m(c.M('frill'),'ff9cc8',.45*st(.3,-.6,c.nz)); g=c.M('hair'); m(g,'ffa6cf',.55*st(.35,.95,c.nz)); m(g&(c.z<1.30),'ff9ccb',.6*st(1.34,1.10,c.z)); m(c.M('gem'),'ffd0ea',.8*st(.2,.9,c.nz))
