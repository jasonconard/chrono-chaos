from machines import tablier
from menagerie import *
META=dict(name='Hortense Croquetout',era='Années 50',role='Plante carnivore : s’excuse toujours avant de croquer',weapon='acid',color='a8435e')
K=Skel(shx=.160,hip=.082,knee=.092,ank=.108,hand=.98,scale=1.02)
PUSH=(0,-.015,0); GAP=.02
STANCE=dict(hz=-.010,slean=-2,hyaw=-7,hroll=4,sroll=-4,look=(5,2,-5),fL=(.13,-.08,0,12,0),fR=(.13,.07,0,24,0))
MATS=dict(urne=('b4cf72','plain'),levre=('8a2444','plain'),gorge=('3a1026','plain'),oeil=('fff8e6','plain'),paup=('9a3a56','plain'),cil=('2a1420','plain'),tige=('7fae52','plain'),feuille=('5f9a48','plain'),robe=('f6e7c8','cloth'),bord=('c8506a','cloth'),jupon=('fbf6ea','cloth'),tab=('7fb8a8','cloth'),gant=('f2c85a','cloth'),sabot=('d89a54','plain'),dent=('fffaf0','plain'),soulier=('5a3a26','leather'),chaussette=('e8e0d0','cloth'),acier=('b8bec8','metal'),bois=('b98a58','wood'))
UVK=dict(oeil=2.4,urne=1.4,levre=1.0,cil=.4,gorge=.4,acier=.8,dent=.4,jupon=.5,chaussette=.8,soulier=.8)
T=[(.90,.10,.10,.008),(.95,.150,.120,.010),(1.02,.128,.102,.006),(1.10,.108,.086,-.002),(1.19,.114,.090,-.004),(1.29,.140,.114,-.010),(1.355,.152,.128,-.016),(1.41,.154,.114,-.004),(1.48,.140,.088,.010),(1.522,.080,.066,.008),(1.545,.058,.056,.002)]
C_,Q_,R_=(.0430,-.1080,1.7560),(.34,-1,.02),.0270
BORD=(0,-.030,1.846)
def anneau(b,pid,a,c,y,z,r,n=30,pente=.10,cote=.0,w=HD,ouvre=0):
    """bourrelet cotele au bord de l'urne ; il descend devant, comme une bouche qui sourit"""
    R=[]
    for i in range(n+1): t=2*math.pi*i/n; q=r*(1+cote*(1 if i%2 else -1)); p=V((a*math.sin(t),y-c*math.cos(t),z-pente*c*math.cos(t))); e=V((math.sin(t),-math.cos(t),0)); R.append([p+e*q*1.25*math.cos(u)+Z*q*math.sin(u)-Z*q*.35*max(0,math.cos(u)) for u in(2*math.pi*j/7 for j in range(7))])
    b.loft(pid,R,w,caps=(0,0))
def urne(b):
    b.tube('tige',lisse([V((0,.004,1.500)),V((0,.004,1.560)),V((0,-.012,1.610)),V((0,-.024,1.650))],6),[(.050,.050),(.042,.042),(.037,.037),(.035,.036),(.038,.040),(.046,.050)],cou_tete,n=10,up=X)
    crane(b,'urne',[(1.612,.034,.034,.034,-.020),(1.622,.062,.060,.058,-.022),(1.650,.090,.086,.082,-.026),(1.690,.104,.100,.096,-.028),(1.730,.106,.101,.098,-.030),(1.775,.099,.094,.094,-.030),(1.812,.090,.086,.088,-.030),(1.836,.088,.084,.088,-.030)],20,2.1,HD)
    anneau(b,'levre',.094,.098,-.030,1.848,.0165,cote=.13); b.loft('gorge',[[V((r*.092*math.sin(t),-.030-r*.096*math.cos(t),1.846-d-.10*.096*math.cos(t)*r)) for t in(2*math.pi*i/16 for i in range(16))] for r,d in((.94,.002),(.80,.020),(.05,.026))],HD,caps=(0,1))
    for s in(-1,1): b.loft('feuille',[[V((s*(.083+o),-.050-w_,1.640+z)),V((s*(.083+o+.006),-.050,1.640+z-.004)),V((s*(.083+o),-.050+w_,1.640+z)),V((s*(.083+o-.004),-.050,1.640+z+.006))] for o,z,w_ in((-.020,-.018,.004),(.006,-.006,.018),(.040,.014,.022),(.068,.044,.012),(.080,.070,.001))],HD)
    # couvercle : une grande feuille en capeline, portee par sa tige derriere
    b.tube('tige',lisse([V((0,.064,1.820)),V((0,.092,1.880)),V((0,.066,1.945))],5),[(.017,.017),(.014,.014),(.015,.015),(.013,.013),(.010,.010)],HD,n=7,up=X); n=26; R=[]
    def f(t,k,d): a=1-.22*max(0,math.cos(t))**8-.10*max(0,-math.cos(t))**6; x=.168*k*math.sin(t)*a; y=-.030-.176*k*math.cos(t)*a; return V((x,y,1.952+d-.030*k*k-.030*math.cos(t)*k+.012*k*k*math.sin(3*t)-.10*x*x*8))
    for pid,L in(('urne',((1.0,-.004),(.99,.004),(.66,.024),(.30,.036),(.02,.040))),('levre',((1.0,-.004),(.62,.012),(.25,.020),(.02,.022)))): b.loft(pid,[[f(2*math.pi*i/n,k,d) for i in range(n)] for k,d in L],HD,caps=(0,1))
def convive(b):
    """ce qui reste du precedent invite : un soulier et sa chaussette"""
    b.tube('chaussette',lisse([V((-.040,-.030,1.835)),V((-.056,-.036,1.880)),V((-.078,-.052,1.918))],5),[(.022,.022)]*5,HD,n=9,up=Y); d=V((-.36,-.60,-.28)).normalized(); u=d.cross(Z).normalized(); v=u.cross(d); o=V((-.078,-.046,1.926)); b.loft('soulier',[[o+d*t+u*w_*x+v*h for x,h in((-1,lo),(1,lo),(1,hi*.6),(.5,hi),(-.5,hi),(-1,hi*.6))] for t,w_,lo,hi in((-.030,.016,-.014,.020),(-.020,.023,-.016,.030),(.030,.024,-.016,.022),(.070,.025,-.014,.010),(.092,.014,-.010,.004))],HD); b.loft('gorge',[[o+d*t+u*w_*x+v*h for x,h in((-1,-.022),(1,-.022),(1,-.014),(-1,-.014))] for t,w_ in((-.032,.018),(.030,.026),(.072,.027),(.096,.012))],HD)
def tete(b,invite=True):
    urne(b); oeil(b,C_,Q_,R_,.031,.46,.16)
    for a,L in((-.10,.019),(.30,.023),(.66,.021)): p=V(C_)+V((.020+.012*a,-.010+.020*a,.026-.012*a)); b.spikes('cil',[(p,p+V((.55+a*.4,-.42+.4*a,.62-.4*a)).normalized()*L,.0040)],HD,'B')
    if invite: convive(b)
def robe(b):
    b.torso(T,[(1.03,'robe'),(1.41,'robe'),(9,'tige')],n=18); D=draper(b); wS=b.K.wS
    b.loft('robe',[[V((a*(1+.05*k*(1 if j%2 else -1))*math.sin(t),y-c*(1+.05*k*(1 if j%2 else -1))*math.cos(t),z)) for j,t in enumerate(2*math.pi*i/28 for i in range(28))] for z,a,c,y,k in((1.095,.110,.088,-.002,0),(1.050,.128,.106,.002,.2),(.960,.182,.156,.008,.5),(.820,.228,.206,.014,.8),(.660,.258,.240,.018,1),(.560,.270,.254,.020,1))],lambda v:wS(v) if v.z<1.03 else b.K.wT(v),caps=(0,0))
    b.loft('bord',[[V((a*(1+.05*(1 if j%2 else -1))*math.sin(t),.020-c*(1+.05*(1 if j%2 else -1))*math.cos(t),z)) for j,t in enumerate(2*math.pi*i/28 for i in range(28))] for z,a,c in((.585,.271,.255),(.584,.274,.258),(.548,.277,.262),(.546,.262,.246))],wS,caps=(0,0)); b.loft('jupon',[[V((a*math.sin(t),.020-a*.94*math.cos(t),z)) for t in(2*math.pi*i/14 for i in range(14))] for z,a in((.555,.258),(.600,.240),(.760,.020))],wS,caps=(0,1))
    # col de feuilles, tablier a poches, secateur
    for i in range(9): t=2*math.pi*(i+.5)/9; d=V((math.sin(t),-math.cos(t),0)); s_=V((math.cos(t),math.sin(t),0)); p=V((0,.004,1.530))+V((d.x*.052,d.y*.050,0)); b.loft('feuille',[[p+d*o+s_*w_+Z*h,p+d*o+Z*(h+.008),p+d*o-s_*w_+Z*h,p+d*o+Z*(h-.004)] for o,w_,h in((0,.016,.006),(.045,.034,-.010),(.088,.026,-.044),(.118,.002,-.078))],CH)
    tablier(b,'tab','jupon',[(1.075,.124,.104,-.002),(.96,.196,.172,.008),(.84,.236,.216,.014),(.74,.256,.238,.017)],lambda v:wS(v) if v.z<1.03 else b.K.wT(v),t=44); b.belt('tab',1.090,.112,.092,h=.018,y=-.002,n=18,th=.008)
    for s in(-1,1): b.loft('tab',[[V((s*x,.098+o,1.090+z)) for x,z in((.004,-.010),(.060,-.026),(.062,.024),(.004,.010))] for o in(0,.010)],{'hips':.5,'spine':.5}); b.tube('tab',[(.012*s,.104,1.085),(.030*s,.140,1.000),(.044*s,.188,.900)],[(.014,.004),(.020,.004),(.022,.003)],wS,n=4,up=X,e=4)
    p=V((.112,-.206,.905)); n_=V((.42,-1,.12)).normalized(); u=n_.cross(Z).normalized(); v=u.cross(n_); b.box('bord',p+n_*.004,(.046,.005,.040),wS(p),ax=u,ay=n_,az=v,bev=.12)
    for s in(-1,1): b.tube('bois' if s<0 else 'bord',[p+n_*.012+u*s*.006+v*.010,p+n_*.014+u*s*.020+v*.060,p+n_*.014+u*s*.016+v*.092],[(.0075,.0075)]*3,wS(p),n=6,up=X)
    return D
def bras(b):
    b.arm('robe',[(-.085,.040,.036),(-.052,.082,.076),(-.010,.102,.096),(.050,.104,.098),(.094,.082,.076),(.098,.060,.055)],caps=(1,1),n=14); b.arm('bord',[(.084,.062,.056),(.086,.080,.074),(.106,.074,.068),(.108,.056,.050)],n=14)
    b.arm('tige',[(.09,.044,.042),(.16,.038,.036),(.26,.042,.039),(.30,.038,.035),(.40,.036,.032)],n=9); [b.loft('feuille',[[b.at(t+o*.8,.034+o*.7,w_*s),b.at(t+o*.8+.004,.040+o*.7,0),b.at(t+o*.8,.034+o*.7,-w_*s),b.at(t+o*.8-.003,.030+o*.7,0)] for o,w_ in((0,.004),(.022,.016),(.048,.012),(.064,.001))],b.K.wA,'B') for t,s in((.180,1),(.262,1))]
    b.arm('gant',[(.352,.040,.036),(.350,.066,.059),(.372,.063,.056),(.430,.052,.045),(.505,.046,.037),(.53,.043,.033)],n=12,caps=(0,0)); b.hand('gant',fat=1.02)
def jambes(b):
    b.leg('tige',[(.95,.044,.048),(.70,.042,.046),(.53,.046,.050),(.35,.038,.042),(.10,.034,.038)],n=9); K_=b.K; f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1)
    b.loft('sabot',[f(-.088,.030,.012,.070),f(-.076,.046,.004,.082),f(-.020,.056,.0,.090),f(.045,.062,.0,.112),f(.120,.064,.0,.104),f(.185,.050,.006,.080),f(.225,.030,.020,.066),f(.250,.008,.046,.068)],FT,'B'); b.leg('jupon',[(.150,.036,.040),(.148,.052,.058),(.092,.056,.062),(.090,.040,.044)],n=10); b.box('bord',K_.fb+K_.fd*.075+Z*.118,(.016,.012,.010),FT,'B',ax=K_.fs,ay=K_.fd,bev=.3)
def build(b): robe(b); bras(b); jambes(b); tete(b)
def bouquets(c,m,u,v,k,fl,co,fe):
    """petites fleurs en quinconce : u, v en metres"""
    r=np.floor(v*k); x=u*k+.5*(r%2); i=np.floor(x); a=x-i-.5; h=v*k-r-.5; d=np.hypot(a,h); t=np.arctan2(h,a); c.mix(m&(np.abs(a-.20)<.15)&(np.abs(h+.17+.5*(a-.2))<.060),fe); c.mix(m&(d<.17+.075*np.cos(5*t)),fl); c.mix(m&(d<.070),co)
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'robe','bord','tab','jupon','gant'); regard(c,C_,Q_,R_,iris='7a4a9a',ri=.62,rp=.36,dx=.02,dy=-.04,lueur=.5)
    u=c.M('urne'); c.glow[c.M('urne','levre','tige','feuille')]=.20; n=noise(c.pos*np.array([1,1,.55]),64,31); m(u,'a03a58',.75*st(.64,.72,n)*st(1.755,1.83,z+.02*c.n1)); m(u&(y>.02),'a03a58',.6*st(.62,.70,n)); m(u,'dcea9a',.45*st(1.72,1.63,z)); m(u,'a03a58',.40*st(.72,.78,noise(c.pos,95,32))); v=u&(z>1.88); a=np.arctan2(x,-(y-.03)); m(v,'8a2444',.65*st(.10,.04,np.abs(((a*9/np.pi)%1)-.5)))
    f=u&(z<1.80)&(y<-.05); m(f,'e0708a',.55*st(.026,.006,np.hypot(ax-.066,(z-1.708)*1.1))); zz=z-1.690-5.5*x*x; m(f,'5a1a30',.95*st(.0044,.0026,np.abs(zz))*st(.034,.028,ax)); m(f,'5a1a30',.8*st(.0065,.0035,np.hypot(ax-.033,zz+.0005))); m(f&(ax>.010)&(ax<.021)&(zz<-.002)&(zz>-.016+1.5*np.abs(ax-.0155)),'fffaf0')   # deux petits crocs, tres polis
    l=c.M('levre')&(z<1.90); a=np.arctan2(x,-(y+.030)); m(l,'f0b45a',.80*st(.20,.10,np.abs(((a*30/np.pi)%1)-.5))); m(c.M('levre')&(z>1.90),'5a1a30',.5*st(.5,.75,n)); m(c.M('chaussette'),'d8382e',.9*(np.abs((z*52)%1-.5)<.22)); t=c.M('feuille'); m(t,'3a6a30',.6*st(.5,.8,c.n1)); m(t,'a8d070',.4*st(.5,.95,c.nz))
    r=c.M('robe'); g=np.arctan2(x,-(y-.01)); bras_=(c.tarm>-.03)&(ax>.20)&(z>1.2); bouquets(c,r&~bras_,g*.16*np.where(z<1.0,1.45,.9),z,19,'c8506a','f2c85a','6a9a50'); bouquets(c,r&bras_,np.arctan2(y-.012,(ax-.2)*s2+(z-1.445)*s2)*.09,c.tarm,19,'c8506a','f2c85a','6a9a50'); s=c.M('tab'); m(s,'fbf6ea',.75*(np.abs((g*9)%1-.5)<.06)*(z<1.06)); k=c.M('gant'); m(k,'c8506a',.85*(c.tarm<.366)*(c.tarm>.2))
