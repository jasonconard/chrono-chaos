from machines import cheminee,rivets
from menagerie import *
META=dict(name='Enguerrand Coprin',era='Moyen Âge',role='Chevalier sans peur : à la moindre émotion, il fond en encre',weapon='axe',color='7a8a5a')
K=Skel(shx=.192,hip=.090,knee=.142,ank=.170,hand=1.02,scale=1.0)
PUSH=(-.010,-.030,0)
STANCE=dict(hz=-.040,slean=-3,hyaw=6,look=(-4,-2,-2),fL=(.23,-.11,0,14,0),fR=(.23,.11,0,24,0))
LOOSE=lambda v:v.y>.17
HT=.326
MATS=dict(chapeau=('f4ecd8','plain'),meche=('e6d6b4','plain'),encre=('1c1824','plain'),lame=('4a3f4e','plain'),pied=('f2e6cc','plain'),oeil=('fffaf0','plain'),paup=('d8c6a0','plain'),mousse=('6f8a46','cloth'),chausse=('8a3a3c','cloth'),acier=('9aa2ae','metal'),cuivre=('c8743c','metal'),rouil=('8a5a3c','metal'),maille=('6a7078','metal'),cuir=('5a3a24','leather'),bois=('b98a58','wood'),corde=('c8b084','plain'),herbe=('7fae52','plain'),laiton=('d8a040','metal'))
UVK=dict(oeil=2.4,pied=1.3,meche=.6,encre=.6,lame=.4,corde=.5,herbe=.5,laiton=.6)
C_,Q_,R_=(.0370,-.0930,1.7000),(.24,-1,.04),.0265
def heaume(b,z=1.748,k=1.0,visage=True):
    """chapeau de coprin chevelu : haut, blanc, meches retroussees, bord qui fond en encre ; un nasal rivete dessus"""
    n=26; Y0=-.024
    def bord(t): return .030*max(0,math.cos(t))**2-.030*max(0,-math.cos(t))   # releve devant, plus bas derriere
    P=[(.0,.158),(.040,.160),(.110,.152),(.190,.132),(.262,.098),(.308,.056),(.326,.016)]
    g=lambda h,r,e=0:[V((r*k*math.sin(t),Y0-r*1.04*k*math.cos(t),z+h*k+bord(t)*(1-h/HT)+e*(1 if i%2 else -1))) for i,t in enumerate(2*math.pi*i/n for i in range(n))]
    b.loft('chapeau',[g(h,r) for h,r in P],HD,caps=(0,1)); b.loft('encre',[g(-.012,.150,.007),g(-.006,.163,.006),g(.016,.1625),g(.017,.155)],HD,caps=(0,0)); b.loft('lame',[g(.002,.154),g(.010,.080),g(.022,.060)],HD,caps=(0,1))
    for i,(t,L) in enumerate(((.95,.060),(1.75,.034),(2.60,.066),(3.75,.044),(4.55,.062),(5.40,.036))): p=V((.156*k*math.sin(t),Y0-.162*k*math.cos(t),z+bord(t)-.012)); b.tube('encre',[p+Z*.012,p-Z*L*.45,p-Z*L*.8,p-Z*L],[(.0125,.0125),(.0055,.0055),(.0105,.0105),(.002,.002)],HD,n=6,up=X)
    # meches : ecailles retroussees, en quinconce
    for j,(h,m) in enumerate(((.052,10),(.104,10),(.160,9),(.214,7),(.264,5))):
        r=float(np.interp(h,[p[0] for p in P],[p[1] for p in P]))
        for i in range(m):
            t=2*math.pi*(i+.5*(j%2)+.23)/m
            if j<3 and abs((t+math.pi)%(2*math.pi)-math.pi)<.30: continue
            d=V((math.sin(t),-math.cos(t),0)); s=V((math.cos(t),math.sin(t),0)); p=V((0,Y0,z+h*k+bord(t)*(1-h/HT)))+d*r*k*1.0; w_=.026*(1-.35*h/.264); b.loft('meche',[[p+s*w_*a-d*.004+Z*.018,p+d*.007+Z*.020,p-s*w_*a-d*.004+Z*.018,p-d*.006+Z*.016] if q==0 else [p+s*w_*a+d*o+Z*e,p+d*(o+.006)+Z*(e+.002),p-s*w_*a+d*o+Z*e,p+d*(o-.003)+Z*e] for q,(a,o,e) in enumerate(((.8,0,0),(1.0,.008,-.004),(.15,.030,-.018)))],HD)
def plumet(b,z=1.748,k=1.0):
    """trois brins d'herbe pour plumet"""
    for dx,dy,L in((-.030,.030,.085),(.006,.012,.115),(.040,.040,.075)): p=V((0,-.024,z+(HT-.008)*k)); b.tube('herbe',[p,p+V((dx*.5,dy*.5,L*.6)),p+V((dx*1.7,dy*1.7,L))],[(.0055,.0055),(.0048,.0030),(.0008,.0008)],HD,n=5,up=X)
def tete(b):
    crane(b,'pied',[(1.500,.080,.084,.080,.002),(1.545,.066,.068,.066,.0),(1.590,.070,.070,.070,-.008),(1.640,.080,.079,.079,-.016),(1.690,.084,.084,.084,-.020),(1.740,.080,.080,.082,-.022),(1.790,.066,.066,.068,-.024)],18,2.1)
    b.loft('pied',[[V(((r+(.007 if i%2 else -.004))*math.sin(t),-.006-(r+(.007 if i%2 else -.004))*math.cos(t),z)) for i,t in enumerate(2*math.pi*i/22 for i in range(22))] for r,z in((.064,1.604),(.092,1.596),(.112,1.574),(.108,1.570),(.066,1.588))],{'neck':.7,'chest':.3},caps=(0,0))   # l'anneau du pied, en fraise
    oeil(b,C_,Q_,R_,.030,.40,-.12); b.tube('encre',[fc(.010,.078,1.730),fc(.036,.080,1.740),fc(.064,.060,1.738)],[(.0050,.0060),(.0062,.0075),(.002,.002)],HD,'B',n=5); heaume(b); plumet(b)
def buste(b):
    b.torso(TORSO,[(1.03,'mousse'),(9,'mousse')],n=18); b.loft('mousse',[ring((0,0,z),a,c,18,e=2.4,ph=.5) for z,a,c in((1.500,.150,.106),(1.528,.108,.094),(1.556,.084,.084),(1.560,.070,.070))],CH,caps=(0,0))
    J=[(1.150,.168,.136,-.004,0),(1.158,.176,.146,-.006,0),(1.260,.200,.166,-.010,0),(1.350,.214,.170,-.004,0),(1.430,.208,.158,.006,0),(1.490,.170,.126,.012,0),(1.500,.156,.112,.012,0)]; w=lambda v:{'spine':1} if v.z<1.20 else CH
    b.loft('acier',[ring((0,y,z),a,c,20,e=2.3) for z,a,c,y,_ in J],w,caps=(0,0)); D=draper(b); b.belt('rouil',1.172,.176,.146,h=.013,y=-.006,n=20,th=.007); b.belt('corde',1.030,.160,.120,h=.013,y=0,n=18,th=.013); [b.tube('corde',[(-.040+.014*s,-.134,1.030),(-.046+.030*s,-.146,.970),(-.050+.036*s,-.150,.905)],[(.0085,.0085),(.0075,.0075),(.010,.010)],{'hips':.7,'thigh.R':.3},n=6,up=X) for s in(-1,1)]
    # une piece de cuivre boulonnee sur un trou, un bosselage, l'ecu peint au coprin
    p=D((.088,-.3,1.268),.004); n_=V((.34,-1,.05)).normalized(); u=n_.cross(Z).normalized(); v=u.cross(n_); b.box('cuivre',p,(.040,.004,.034),CH,ax=u,ay=n_,az=v,bev=.10); rivets(b,'laiton',[(p+u*s*.031+v*q*.025+n_*.003,n_) for s in(-1,1) for q in(-1,1)],.0055,CH)
    # tassettes : trois lames d'acier a gauche, une planche a droite
    for t0,t1,pid in((-70,-14,'acier'),(16,70,'bois'),(110,250,'rouil')): arcs(b,pid,[(1.005,.166,.132,.002),(.930,.186,.154,.004),(.855,.202,.172,.006),(.845,.196,.166,.006)],t0,t1,7,w=b.K.wS)
    # couvercle de marmite dans le dos, en guise d'ecu
    disc(b,'cuivre',(0,.176,1.330),(0,1,.08),((-.004,.150),(.004,.158),(.014,.156),(.020,.140),(.034,.090),(.040,.010)),CH,m=20); b.tube('bois',lisse([(-.044,.214,1.332),(-.030,.246,1.336),(.030,.246,1.336),(.044,.214,1.332)],7),[(.0095,.0095)]*7,CH,n=6,up=Z); ruban(b,'cuir',lisse([D((-.150,.2,1.40),.010),D((-.128,.06,1.485),.010),D((-.110,-.06,1.48),.010),D((-.030,-.3,1.36),.010),D((.060,-.3,1.22),.011),D((.176,-.04,1.175),.011),D((.130,.2,1.20),.010)],15),b.K.wT,.0125,.0035); return D
def bras(b):
    b.arm('mousse',[(-.08,.050,.046),(-.045,.088,.082),(.02,.094,.088),(.10,.082,.076),(.20,.074,.068),(.30,.072,.065),(.42,.062,.054),(.50,.048,.040)],n=12,caps=(1,0))
    # epaule gauche : lames d'acier ; droite : un moule a gateau en cuivre
    for i,(t,r) in enumerate(((.0,.112),(.040,.104),(.078,.094))): b.arm('acier',[(t-.075+.020*i,r*.55,r*.52),(t-.052+.010*i,r*.92,r*.88),(t-.010,r*1.02,r*.98),(t+.016,r,r*.96),(t+.018,r*.84,r*.80)],'L',n=13,caps=(1 if i==0 else 0,0),w=lambda v:EPA)
    c=V((-K.SH.x-.030,.012,1.470)); d=V((-.80,0,.62)).normalized(); u=d.cross(Y).normalized(); v=d.cross(u); n=20; b.loft('cuivre',[[c+d*h+(u*math.cos(t)+v*math.sin(t))*r*(1+(.09 if i%2 else -.05)*k_) for i,t in enumerate(2*math.pi*i/n for i in range(n))] for h,r,k_ in((-.048,.112,0),(-.044,.120,0),(-.034,.118,0),(-.030,.100,1),(.010,.090,1),(.046,.064,1),(.054,.036,0),(.030,.022,0))],{'clavicle.R':.35,'upper_arm.R':.65},caps=(0,1))
    b.arm('acier',[(.255,.046,.044),(.262,.076,.071),(.300,.078,.072),(.306,.050,.046)],'L',n=12,caps=(1,1)); b.arm('acier',[(.330,.050,.045),(.334,.070,.062),(.400,.076,.067),(.470,.068,.058),(.488,.084,.072),(.486,.056,.048)],'L',n=13,caps=(1,0)); b.arm('cuir',[(.336,.058,.052),(.338,.0745,.0675),(.480,.060,.052),(.482,.044,.036)],'R',n=12); [b.arm('corde',[(t-.006,.054,.048),(t-.004,.0790-.10*(t-.34),.0720-.10*(t-.34)),(t+.004,.0790-.10*(t-.34),.0720-.10*(t-.34)),(t+.006,.054,.048)],'R',n=12) for t in(.365,.405,.445)]
    b.hand('maille','L',fat=1.08); b.hand('pied','R',fingers=((.013,1.06),(-.031,1.0)),fat=1.06)
EPA={'clavicle.L':.35,'upper_arm.L':.65}
def jambes(b):
    b.leg('chausse',[(.965,.090,.106),(.86,.092,.108),(.72,.084,.098),(.54,.072,.084),(.36,.068,.080),(.18,.056,.064),(.10,.052,.058)],'L',n=12); b.leg('mousse',[(.965,.090,.106),(.86,.092,.108),(.72,.084,.098),(.54,.072,.084),(.36,.068,.080),(.18,.056,.064),(.10,.052,.058)],'R',n=12)
    g=GEN; b.ball('acier',b.K.legc(.545)+V((0,-.026,0)),.082,g,'L',n=11,m=6,sq=(1,.95,1.05)); b.leg('acier',[(.500,.056,.064),(.494,.080,.092),(.380,.084,.098),(.200,.066,.078),(.150,.076,.090),(.148,.056,.068)],'L',n=13); b.leg('cuir',[(.600,.060,.070),(.597,.084,.097),(.500,.080,.093),(.497,.056,.066)],'R',n=12)
    f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('acier',[f(-.095,.036,.012,.110),f(-.080,.050,.004,.130),f(-.020,.056,.002,.140),f(.050,.060,.002,.122),f(.120,.062,.002,.092),f(.200,.046,.004,.066),f(.270,.018,.010,.040),f(.310,.004,.026,.034)],FT,'L')
    b.loft('bois',[f(-.090,.034,.010,.080),f(-.078,.052,.0,.098),f(-.020,.062,.0,.104),f(.050,.068,.0,.128),f(.130,.068,.0,.116),f(.200,.052,.008,.090),f(.244,.028,.028,.082),f(.262,.008,.060,.082)],FT,'R'); b.leg('mousse',[(.150,.044,.050),(.148,.064,.072),(.096,.064,.072),(.094,.044,.050)],'R',n=11)
GEN={'thigh.L':.5,'shin.L':.5}
def build(b): buste(b); bras(b); jambes(b); tete(b)
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'mousse','chausse'); regard(c,C_,Q_,R_,iris='5a7a4a',ri=.62,rp=.36,dx=.0,dy=-.04,lueur=.5)
    k=c.M('chapeau','meche'); c.glow[c.M('chapeau','meche','pied')]=.20; m(k,'b8976a',.45*st(.55,.80,noise(c.pos*np.array([1,1,.4]),34,41))); m(k,'c89a6a',.55*st(2.000,2.070,z)); m(k,'9a7a86',.70*st(1.815,1.755,z-.04*c.n1)); q=c.M('meche'); m(q,'a8845a',.5*st(.2,-.5,c.nz)); e=c.M('encre'); m(e,'6a5a8a',.5*st(.5,.95,c.nz)); l=c.M('lame'); m(l,'1c1824',.6*(np.abs((np.arctan2(x,-(y+.024))*12)%1-.5)<.2))
    p=c.M('pied'); m(p,'c8ac7c',.5*st(.55,.8,c.n3)); f=p&(z>1.60)&(z<1.75)&(y<-.04); m(f,'e0a080',.4*st(.022,.006,np.hypot(ax-.050,z-1.676))); zz=z-1.652+1.2*x*x-.10*x; m(f,'3a2430',.95*st(.0044,.0026,np.abs(zz))*st(.030,.025,ax)); m(f,'3a2430',.55*st(.0026,.0012,np.abs(z-1.640))*st(.010,.007,ax))
    g=c.M('mousse'); a=np.arctan2(x,-y); m(g&(z>1.0)&(ax<.21),'4a6030',.8*(np.abs((a*6+z*16)%1-.5)<.06)); m(g&(z>1.0)&(ax<.21),'4a6030',.8*(np.abs((a*6-z*16)%1-.5)<.06)); s=g&(c.tarm>.03)&(z>1.05)&(ax>.21); m(s,'4a6030',.8*(np.abs((c.tarm*20)%1-.5)<.08))
    for n_,co in(('acier','7a7a86'),('rouil','5a3018')): t=c.M(n_); m(t,co,.5*st(.60,.80,noise(c.pos,24,51)))
    usure(c); t=c.M('maille'); m(t,'2c3038',.7*(np.sin(c.tarm*420)*np.sin(z*420)>.1)); t=c.M('cuivre'); m(t,'4a9a86',.5*st(.62,.80,noise(c.pos,20,52))); t=c.M('acier')&(z>1.2)&(z<1.5)&(y<-.05)&(ax<.10)&(x<.04); h=z-1.385; u=x+.045; m(t&(np.hypot(u/.026,(h-.012)/.036)<1)&(h>.0),'e8e0c8'); m(t&(np.abs(u)<.007)&(h<=0)&(h>-.040),'e8e0c8'); m(t&(np.abs(h-.001)<.0035)&(np.abs(u)<.027),'1c1824')
from machines import usure as _u
def usure(c): _u(c,'acier',col='e8ecf4',a=.5,s=(.72,.80))
