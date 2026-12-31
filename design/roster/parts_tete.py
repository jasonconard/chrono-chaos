"""Createur de personnages : coiffures et couvre-chefs communs aux deux corps, memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_tete.py -- <femme|homme> [piece ...]   -> src/assets/parts/<corps>/

Le corps change les mesures (crane, epaules) ; la forme est la meme. Les pieces deja faites par parts.py et parts_homme.py ne sont pas
refaites sans les nommer : elles ne sont ici que pour l'ordre de la liste, et pour l'autre corps.
Repere des formes : la tete d'origine, avant TETE.grandir ; crane de demi-largeur .082, yeux a z=1.744, oreilles jusqu'a .094 (femme) ou .104 (homme)."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P
from types import SimpleNamespace
CORPS=next((a for a in sys.argv[sys.argv.index('--')+1:] if a in('femme','homme')),'femme') if '--' in sys.argv else 'femme'; ELLE=CORPS=='femme'
if '--' in sys.argv: sys.argv=[a for a in sys.argv if a!=CORPS]
_femme=dict(vars(P)); import parts_homme as H   # (parts_homme remplace les mesures communes de parts)
if ELLE: vars(P).update({k:_femme[k] for k in('K','CORPS','SORTIE','NR','CRANE','BIG','LOW','COU','POIGNET','CHEVILLE','TAILLE','PIECES')}); H.G,H.BIG,H.LOW=P.victoria.F,P.BIG,P.LOW
else: P.victoria=SimpleNamespace(F=H.G,K=P.K)
from parts import *
from rosa import heart
import machines as MA,coprin,planton
import nuit as NU
TETE=H.G; VOISINS=('visage-victoria' if ELLE else 'visage-dorian',)
EL=0 if ELLE else .006   # les oreilles de l'homme sont plus ecartees : ce qui les couvre aussi
t1,t2=T('tissu1'),T('tissu2'); CH_=T('cheveux'); C1,C2=(t1,'cloth'),(t2,'cloth'); LAITON,OR=('d39a3a','metal'),('ecb844','metal')

# ================= coiffures =================
LW=lambda v:HD if v.z>1.66 else {'head':.55,'chest':.45} if v.z>1.585 else {'head':.15,'chest':.85} if v.z>1.52 else CH
def tomber(b):
    """le dos de l'homme est plus epais : les cheveux longs s'en ecartent d'autant"""
    if ELLE: return
    for i,(x,y,z) in enumerate(b.v): b.v[i]=(x*(1+.06*sst(1.64,1.50,z)),y+.020*sst(1.66,1.50,z)*sst(.0,.09,y)-.013*sst(1.56,1.42,z)*sst(-.09,-.14,y),z)
def coiffure(nom,de,build,peindre=None,oreilles=True,tissus=None,grandie=False,sous=None,**mats):
    """grandie : la forme vient de parts.py, qui la met deja a l'echelle ; sous : calotte serree sous un gros volume, qui cache le crane
    quand un couvre-chef tasse la coiffure (hauteur, epaisseur, demi-ouverture devant)"""
    def faire(b):
        build(b)
        if sous: couronne(b,TETE,'sous',sous,n=21)
        if not grandie: tomber(b); TETE.grandir(b)
    def detail(c):
        if peindre: peindre(c)
        if sous: c.hd|=c.M('sous')|(c.M('hair')&(TETE.local(c)[1]>1.80))   # ce qui se tasse sous un chapeau n'est pas noirci par le volume
    m=dict(hair=(CH_,'hair'),**(dict(sous=(CH_,'hair')) if sous else {}),lien=('17171c','leather'),or_=('f0b93a','metal'),ras=(T('peau'),'skin')); m.update(mats); detail.canaux=('cheveux',)+(('tissu1',) if tissus else ())+(('peau',) if 'ras' in mats or build in RAS else ())
    return dict(famille='coiffure',nom=nom,de=de,build=faire,detail=detail,mats=m,voisins=VOISINS,regles=dict(oreilles=oreilles),**(dict(tissus=tissus) if tissus else {}))
# crane rase : une peau de cheveux ras, qui s'efface dans le teint a la lisiere
LISIERE=([1.690,1.705,1.722,1.740,1.770,1.800,1.826,1.846,1.858],[112,97,79,72,64,53,42,28,0])
def sur(d,z,e):
    """un point pose sur le crane : angle depuis le devant (degres), hauteur, epaisseur"""
    t=math.radians(d); f,a,k=TETE.tour(z); return V(((a+e)*sp(math.sin(t),2.3),HY-((f if abs(d)<90 else k)+e)*sp(math.cos(t),2.3),z))
SOMMET=(1.9185,.0,0)   # ferme une couronne au-dessus de la pointe du crane
def ras(b):
    R=[]; n=27
    for z in(1.9185,1.9175,1.914,1.906,1.895,1.881,1.866,1.850,1.835,1.818,1.800,1.780,1.760,1.740,1.722,1.706,1.690,1.676):
        f,a,k=TETE.tour(min(z,1.909)); g=0 if z>1.86 else max(0,float(np.interp(z,*LISIERE))-9); q=.02 if z>1.918 else 1; e=.0030; u=(max(0,1-(max(0,z-1.866)/.052)**1.7))**.6; f,a,k=(max(v,w*u) for v,w in zip((f,a,k),TETE.tour(1.866))) if z>1.866 else (f,a,k); R.append([V((q*(a+e)*sp(math.sin(t),2.45),HY-q*((f if math.cos(t)>0 else k)+e)*sp(math.cos(t),2.45),z)) for t in(math.radians(g+(360-2*g)*j/(n-1)) for j in range(n))])
    b.loft('ras',R,HD,caps=(0,0),closed=False)
def peindre_ras(c,force=.50):
    m=c.M('ras'); c.nue('ras'); X_,Z_=TETE.local(c); th=np.degrees(np.arctan2(np.abs(X_),-(c.y-HY))); k=st(-3,7,th-np.interp(Z_,*LISIERE)+3*(c.n2-.5))*st(1.682,1.728,Z_+.012*(c.n2-.5)); k=np.where(Z_>1.862,1,k); c.mix(m,T('cheveux',.8),force*k*(.80+.35*c.n4)); c.mix(m,T('peau',.60,.56,.58),.30*k)
def crane_rase(b): ras(b)
def crete(b):   # Rouille, sans les lunettes : crete en eventail, cotes ras
    ras(b); n=9
    for i in range(n): t=math.radians(44+15.5*i); p=V((0,HY-math.cos(t)*.092,1.815+math.sin(t)*.092)); d=V((0,-math.cos(t)*.75+.25,math.sin(t)+.15)).normalized(); L=.095+.050*math.sin(math.pi*i/(n-1)); b.loft('hair',chain([p-d*.02,p+d*L*.5,p+d*L],[(.024,.030),(.020,.030),(.003,.004)],6,X),HD)
def peindre_crete(c): peindre_ras(c,.42); h=c.M('hair'); r=np.hypot(c.y-HY,c.z-1.81); c.mix(h,T('cheveux',.55),.5*st(.125,.095,r)); c.mix(h,T('cheveux',1.5),.5*st(.16,.23,r))
def asymetrique(b):   # Nyx, sans les implants : tout du cote gauche, l'autre ras
    ras(b); R=[]
    for z,a,c_,g in((1.902,.060,.084,-30),(1.872,.092,.112,-26),(1.80,.106+EL,.124,30),(1.755,.111+EL*1.3,.126,38),(1.71,.114+EL*1.3,.127,44),(1.64,.116+EL,.124,48),(1.565,.108,.110,52)): R.append([V((a*math.sin(t)*(1-.05*(j%2)),HY-c_*math.cos(t)*(1-.05*(j%2)),z)) for j,t in enumerate(math.radians(g+(200-g)*k/11) for k in range(12))])
    w=lambda v:HD if v.z>1.60 else {'head':.7,'chest':.3}; b.loft('hair',[[V((p.x*.45-.004,HY+(p.y-HY)*.45,1.931)) for p in R[0]]]+R+[[V((p.x*.7,HY+(p.y-HY)*.7,p.z+.03)) for p in R[-1]]],w,caps=(1,0),closed=False)
    b.tube('hair',[fc(-.030,.050,1.912),fc(-.005,.110,1.880),fc(.040,.116,1.820),fc(.074,.098,1.750),fc(.086,.082,1.67),fc(.076,.080,1.60)],[(.022,.014),(.040,.018),(.040,.018),(.030,.014),(.020,.010),(.003,.003)],HD,n=6); b.tube('hair',[fc(-.034,.03,1.916),fc(-.034,.098,1.882),fc(-.002,.114,1.838),fc(.030,.110,1.800)],[(.016,.010),(.026,.014),(.020,.012),(.003,.003)],HD)
def peindre_asymetrique(c): peindre_ras(c,.45); f=c.M('hair'); c.mix(f,T('tissu1'),.85*st(1.71,1.58,c.z)); c.mix(f,T('cheveux',1.4),.5*st(1.82,1.90,c.z))
SOUS=[(1.9185,.0,0),(1.911,.006,0),(1.902,.008,0),(1.882,.0095,0),(1.858,.0095,6),(1.838,.0085,30),(1.800,.007,53)]   # 240 triangles
RAS=(crane_rase,crete,asymetrique)
def nattes(b):   # Sigrun, sans le casque : raie au milieu, deux tresses devant les epaules
    b.hair('hair',[(1.896,.062,.086,0,-.002),(1.882,.076,.100,0,-.002),(1.861,.087,.1105,0,-.001),(1.852,.090,.113,26,.0),(1.822,.096,.118,44,.0),(1.765,.098,.121,62,.0),(1.705,.096,.120,72,.002),(1.655,.088,.112,80,.006),(1.630,.070,.092,86,.008)],top=1.924,n=19,wav=-.025)
    for x in(-1,1):
        b.tube('hair',[fc(.004*x,.080,1.894),fc(.034*x,.106,1.856),fc(.070*x,.086,1.812),fc(.090*x,.052,1.755),fc(.094*x,.030,1.700)],[(.012,.010),(.024,.014),(.024,.014),(.018,.013),(.008,.008)],HD,n=6)
        b.tube('hair',[(x*(.092+.022*sst(0,4,k)),-.030-.026*k if k<5 else -.158+.001*k,1.735-.045*k) for k in range(9)],[(.016,.015)]+[(.025,.023) if k%2 else (.016,.015) for k in range(1,8)]+[(.014,.012)],LW,n=6,up=X); b.tube('noeud',[(x*.114,-.150,1.386),(x*.114,-.149,1.362)],[(.021,.019)]*2,CH,n=7,up=X); b.tube('hair',[(x*.114,-.149,1.364),(x*.114,-.148,1.338),(x*.114,-.147,1.305)],[(.012,.011),(.019,.017),(.003,.003)],CH,n=6,up=X)
def peindre_nattes(c):
    c.tissu('noeud'); h=c.M('hair'); t=h&(c.ax>.075)&(c.z<1.70); c.mix(t,T('cheveux',.5),.6*st(.35,.9,np.sin((c.z+np.abs(c.ax-.112)*1.1)*140))); X_,Z_=TETE.local(c); c.mix(h&(c.z>1.80),T('cheveux',.45),.75*st(.0035,.0010,np.abs(X_)))
def frange(b):   # Monica : carre court d'un seul tenant, frange droite en meches
    n=23; G=[]
    for z,a,cc,g in((1.922,.002,.002,40),(1.911,.050,.064,40),(1.888,.080,.101,44),(1.845,.098,.119,54),(1.790,.105,.126,60),(1.735,.108,.128,61),(1.690,.107,.125,61),(1.655,.102,.117,60),(1.628,.091,.103,58),(1.633,.072,.082,60)):
        G.append([V(((a+EL*.7*(z<1.9))*math.sin(t),HY-cc*math.cos(t),z+((.005 if j%2 else -.004) if z<1.64 else 0))) for j,t in enumerate(math.radians(g+(360-2*g)*j/(n-1)) for j in range(n))])
    b.loft('hair',G,HD,caps=(0,0),closed=False); n=21; F=[]; I_=[0,.011,.002,.009,.001,.012,.003,.008,.0,.010,.002]
    for a,cc,z in((.016,.004,1.926),(.050,.066,1.914),(.082,.105,1.888),(.099,.123,1.846),(.103,.127,1.812),(.101,.124,0)):
        r=[]
        for d in(0,.009):
            q=[]
            for i in range(n): u=i/(n-1)*2-1; t=math.radians(72*u); h=z or 1.7795+I_[i%11]*.8-.016*max(0,abs(u)-.72)/.28; q.append(V((max(.001,a-d)*math.sin(t),HY-max(.001,cc-d)*math.cos(t),h-(d if z>1.82 else 0))))
            r+=q if d==0 else q[::-1]
        F.append(r)
    b.loft('hair',F,HD)
def peindre_frange(c):
    x,z=TETE.local(c); h=c.M('hair'); an=np.arctan2(x,-(c.y-HY)); sr=np.sin(an*31+np.sin(an*13)*1.7); s_=np.sin(an*17+1.3); m=c.mix
    m(h,T('tissu1'),.70*st(1.690,1.628,z)*(.30+.70*st(-.5,.6,s_))); m(h,T('tissu1',1.1),.65*st(.035,.012,np.min([np.abs(an-q) for q in(-2.6,-1.95,-1.32,-.47,.24,.70,1.55,2.15,2.85)],0))*st(1.89,1.83,z))
    zc=1.852+.0065*sr+.004*s_; m(h,T('cheveux',2.2),.50*st(.0125,.0015,np.abs(z-zc)*(1.15+.5*s_))*st(-.75,.1,sr)); m(h,T('cheveux',.5),.55*st(.90,1.,np.sin(an*31+2.2))*(z<1.84))
def criniere(b):   # Roxy, sans le bandeau : crinière crepee, epis dresses
    b.hair('hair',[(1.890,.092,.112,30,.0),(1.835,.118,.134,42,.0),(1.770,.130,.148,58,.004),(1.700,.140,.158,66,.010),(1.620,.144,.164,72,.020),(1.540,.130,.156,84,.034),(1.47,.100,.126,98,.044)],top=1.955,n=19,wav=-.09,w=LW)
    for i in range(17): k=i%3; t=math.radians(-160+i*137.5); r=(.074,.050,.026)[k]; h=(.80,1.0,1.1)[k]*(1+.10*math.sin(i*2.7)); p=V((r*math.sin(t),HY+.006-r*1.15*math.cos(t),(1.896,1.912,1.922)[k])); d=V((math.sin(t)*(1.25,.75,.40)[k]+.10*math.sin(i*5),-math.cos(t)*(.95,.60,.30)[k]+.18,1.0)).normalized(); b.tube('hair',[p-d*.035,p+d*.030,p+d*.085*h],[(.030,.022),(.027,.018),(.003,.003)],HD,n=5,up=X)
    for x in(-1,1): b.tube('hair',[(.100*x,HY-.040,1.72),(.138*x,HY-.050,1.62),(.132*x,HY-.090,1.50),(.112*x,HY-.128,1.42)],[(.026,.018),(.034,.022),(.028,.018),(.004,.004)],LW,n=5,up=X)
    b.tube('hair',[fc(-.040,.080,1.90),fc(-.010,.124,1.868),fc(.030,.120,1.830),fc(.056,.100,1.80)],[(.016,.014),(.022,.015),(.016,.012),(.003,.003)],HD); b.tube('hair',[fc(.030,.080,1.90),fc(-.026,.118,1.862),fc(-.062,.098,1.826),fc(-.086,.070,1.784)],[(.014,.012),(.022,.015),(.018,.013),(.003,.003)],HD)
def peindre_criniere(c): h=c.M('hair'); c.mix(h,T('cheveux',.55),.55*st(1.66,1.46,c.z)); c.mix(h,T('cheveux',.5),.45*(np.sin(c.ang*23+c.z*9)*.5+.5)**2); c.mix(h,T('cheveux',1.5),.45*st(.5,.9,c.nz))
def meches(b):   # Alba, sans bandeau ni perles : tres longue, grandes ondulations
    b.hair('hair',[(1.888,.066,.090,0,-.002),(1.872,.082,.108,3,-.002),(1.822,.097,.119,42,.0),(1.760,.104,.126,60,.004),(1.695,.108,.130,76,.008),(1.630,.108,.126,84,.014)],top=1.926,n=17,wav=-.05)
    b.tube('hair',[fc(-.018,.080,1.890),fc(.020,.108,1.864),fc(.058,.100,1.826),fc(.088,.066,1.778),fc(.102,.050,1.710),fc(.100,.056,1.645)],[(.020,.012),(.030,.017),(.028,.016),(.023,.015),(.019,.013),(.006,.005)],HD,n=6); b.tube('hair',[fc(-.020,.080,1.890),fc(-.048,.100,1.860),fc(-.078,.078,1.815),fc(-.098,.050,1.750),fc(-.104,.048,1.680),fc(-.096,.058,1.62)],[(.018,.012),(.026,.016),(.024,.015),(.021,.014),(.017,.012),(.005,.004)],HD,n=6)
    for x in(-1,1): b.tube('hair',[(x*(.106+.012*math.sin(j*.95)+.002*j)*(.78+.22*sst(0,3,j)),-.030-.020*j+.010*math.cos(j*.95) if j<7 else -.158+.004*j,lerp(1.76,1.37,j/8)) for j in range(9)],[(.014,.012)]+[(.027,.021),(.030,.023),(.029,.022),(.029,.022),(.027,.020),(.023,.017),(.016,.012),(.003,.003)],LW,n=6,up=X)
    b.loft('hair',[[V((a*math.sin(t)*(1+.05*(j%2)),y-c_*math.cos(t)*(1+.07*(j%2)),z-.03*(j%2)*(k==5))) for j,t in enumerate(math.radians(98+(262-98)*q/10) for q in range(11))]+[V((a*.8*math.sin(t),y-c_*.80*math.cos(t),z)) for t in(math.radians(262-(262-98)*q/10) for q in range(11))] for k,(z,a,c_,y) in enumerate(((1.80,.088,.106,HY),(1.69,.108,.130,HY+.004),(1.58,.124,.138,HY+.022),(1.49,.136,.140,HY+.040),(1.40,.136,.140,HY+.052),(1.30,.112,.126,HY+.060)))],LW)
    for i,x in enumerate((-.084,-.030,.030,.084)): e=1.19+.040*abs(i-1.5)+(.03 if i%2 else 0); m=8; b.tube('hair',[(x*(.7+.45*sst(0,4,j))+.018*math.sin(j*1.3+i*1.9),.068+.082*sst(0,3.4,j)+.012*math.sin(math.pi*j/m)+(.012 if i%2 else 0)+.008*math.cos(j*1.3+i),lerp(1.80,e,j/m)) for j in range(m+1)],[(.022,.016)]+[(.036+.005*(j%2),.024+.004*(j%2)) for j in range(1,m-1)]+[(.022,.015),(.003,.003)],LW,n=5,up=X)
def peindre_meches(c): h=c.M('hair'); c.mix(h,T('cheveux',1.35),.50*st(.35,.9,c.n3)); c.mix(h,T('cheveux',.6),.45*st(1.60,1.72,c.z)*st(.3,.7,c.n1)); c.mix(h&(c.z<1.40),T('cheveux',1.35),.45)
def tresse(b):   # Melisande, sans la capuche : tiree sur le cote, tresse sur l'epaule gauche
    couronne(b,TETE,'hair',[SOMMET,(1.911,.006,0),(1.905,.0075,0),(1.888,.0105,0),(1.862,.0110,0),(1.846,.0105,26),(1.826,.0100,40),(1.800,.0095,51),(1.770,.0068,62),(1.740,.0060,70),(1.722,.0062,76),(1.706,.0100,95),(1.690,.0120,106),(1.672,.0100,112),(1.664,-.002,114)],n=25)
    b.tube('hair',[fc(.012,.086,1.892),fc(-.030,.106,1.852),fc(-.062,.090,1.808),fc(-.084,.060,1.752),fc(-.086,.044,1.700)],[(.018,.010),(.026,.013),(.022,.012),(.015,.010),(.004,.004)],HD); b.tube('hair',[fc(.012,.086,1.892),fc(.044,.098,1.850),fc(.072,.076,1.800),fc(.086,.044,1.740)],[(.016,.010),(.022,.012),(.016,.010),(.004,.004)],HD)
    b.tube('hair',[V((-.060,.032,1.716)),V((-.020,.060,1.698)),V((.036,.054,1.682)),V((.072,.016,1.666)),V((.088,-.028,1.642))],[(.006,.006),(.018,.015),(.024,.019),(.024,.020),(.018,.017)],HD,n=7,up=Z)
    B=[V((.084,-.010,1.655)),V((.104,-.060,1.610)),V((.114,-.108,1.550)),V((.110,-.146,1.485)),V((.104,-.166,1.420)),V((.100,-.170,1.355)),V((.098,-.166,1.295))]; W=lambda v:{'head':.8,'chest':.2} if v.z>1.60 else {'head':.35,'chest':.65} if v.z>1.54 else CH
    for i,(p,q) in enumerate(zip(B,B[1:])): b.loft('hair',chain([p,(p+q)/2+V((.007*(-1)**i,-.004,0)),q],[(.017,.015),(.031-.0016*i,.025),(.016,.014)],6,X),W)
    b.loft('noeud',chain([B[-1]+Z*.006,B[-1]-Z*.020],[(.0175,.0165)]*2,6,X),CH); b.loft('hair',chain([B[-1]-Z*.018,B[-1]-Z*.045,B[-1]-Z*.085],[(.012,.010),(.021,.016),(.003,.003)],6,X),CH)
def peindre_tresse(c): c.tissu('noeud'); h=c.M('hair'); X_,Z_=TETE.local(c); th=np.arctan2(X_,-(c.y-HY)); c.mix(h,T('cheveux',.60),.40*(np.sin(th*34+np.sin(th*7)*2+Z_*16)*.5+.5)**2); c.mix(h,T('cheveux',1.5),.40*st(.020,.004,np.abs(Z_-1.852-.005*np.sin(th*15))))
def raide(b):   # Sunny, sans le bandeau : longue et raide, raie au milieu ; chez l'homme, plus large et plus en arriere : son dos est plus fort, et un col epais la traversait
    b.hair('hair',[(1.892,.064,.090,0,.0),(1.878,.078,.103,0,.0),(1.860,.087,.1105,0,.0),(1.848,.092,.115,24,.0),(1.808,.098,.120,42,.0),(1.755,.101,.123,54,.0),(1.68,.105,.126,60,.002),*([(1.60,.122,.138,64,.016),(1.50,.124,.142,80,.032),(1.41,.120,.146,92,.046),(1.32,.108,.140,102,.056)] if ELLE else [(1.610,.132,.166,64,.034),(1.550,.148,.180,78,.054),(1.485,.160,.174,90,.060),(1.41,.154,.150,96,.062),(1.33,.136,.130,102,.066)])],top=1.926,n=19,wav=-.035,w=LW)
    for x in(-1,1): b.tube('hair',[fc(.004*x,.080,1.894),fc(.036*x,.110,1.856),fc(.074*x,.090,1.800),fc(.096*x,.062,1.720),fc(.104*x,.058,1.630),fc(.112*x,.088,1.540),fc(.110*x,.126,1.450),fc(.104*x,.128,1.385)],[(.012,.010),(.024,.014),(.024,.015),(.021,.014),(.021,.014),(.021,.014),(.016,.012),(.003,.003)],LW,n=6)
def peindre_raide(c): h=c.M('hair'); X_,Z_=TETE.local(c); c.mix(h,T('cheveux',.55),.45*(np.sin(c.ang*38+np.sin(c.ang*9)*2)*.5+.5)**2); c.mix(h&(c.z>1.80),T('cheveux',.45),.75*st(.0035,.0010,np.abs(X_))); c.mix(h,T('cheveux',1.45),.40*st(.022,.004,np.abs(Z_-1.846-.005*np.sin(c.ang*15))))
def tires(b):   # cheveux tires en arriere
    couronne(b,TETE,'hair',[SOMMET,(1.911,.006,0),(1.905,.0075,0),(1.890,.0095,0),(1.858,.0095,0),(1.846,.0090,24),(1.826,.0084,38),(1.800,.0078,50),(1.770,.0072,62),(1.740,.0068,70),(1.722,.0066,75),(1.706,.0066,97),(1.692,.0064,108),(1.680,-.002,112)],n=25)
def chignon(b):   # Victoria : tires, chignon rond sur la nuque
    tires(b); c=V((0,HY+.129,1.758)); d=V((0,1,-.12)).normalized(); v=d.cross(X); A_=lambda o,r,w=(0,0):[c+d*o+(X*math.cos(t)+v*math.sin(t))*r*(1+w[j%2]) for j,t in enumerate(2*math.pi*i/14 for i in range(14))]
    b.loft('hair',[A_(o,r,(-.02,.05)) for o,r in((-.036,.030),(-.022,.046),(-.002,.054),(.018,.050),(.034,.034),(.040,.012))],HD); b.loft('lien',[A_(-.036,.030),A_(-.036,.040),A_(-.026,.043),A_(-.024,.032)],HD,caps=(0,0))
def chignon_haut(b):   # Goro, sans le casque : cheveux tires, chignon noue sur le dessus
    tires(b)
    c=V((0,HY+.040,1.906)); d=V((0,.42,1)).normalized(); v=d.cross(X); A_=lambda o,r,w=0:[c+d*o+(X*math.cos(t)+v*math.sin(t))*r*(1+(w if j%2 else 0)) for j,t in enumerate(2*math.pi*i/12 for i in range(12))]
    b.loft('hair',[A_(-.012,.026),A_(.012,.022),A_(.022,.036,-.05),(A_(.042,.043,-.07)),A_(.062,.036,-.05),A_(.074,.014)],HD); b.loft('noeud',[A_(.004,.020),A_(.004,.0265),A_(.016,.0275),A_(.018,.020)],HD,caps=(0,0))
def peindre_chignon_haut(c): c.tissu('noeud'); h=c.M('hair'); X_,Z_=TETE.local(c); th=np.arctan2(X_,-(c.y-HY-.04)); c.mix(h,T('cheveux',.58),.42*(np.sin(th*44+np.sin(th*9)*2)*.5+.5)**2); c.mix(h,T('cheveux',1.55),.40*st(.018,.003,np.abs(Z_-1.856)))
def sauvage(b):   # Grouk, sans l'os : hirsute, dressee dans tous les sens
    b.hair('hair',[(1.884,.076,.102,18,.0),(1.858,.090,.114,36,.0),(1.80,.104,.126,50,.0),(1.72,.112,.134,72,.004),(1.64,.116,.138,86,.012),(1.575,.102,.130,98,.024)],top=1.935,n=15,wav=-.10)
    Q=[((0,-.05,1.90),(.02,-.105,1.975)),((.05,-.05,1.89),(.11,-.11,1.94)),((-.05,-.04,1.89),(-.115,-.095,1.95)),((.08,.0,1.86),(.165,-.02,1.90)),((-.08,.0,1.86),(-.165,-.01,1.885)),((.04,.05,1.89),(.09,.12,1.95)),((-.05,.05,1.89),(-.08,.135,1.935)),((.0,.08,1.84),(.0,.175,1.86)),((.10,.03,1.72),(.165,.05,1.665)),((-.10,.03,1.72),(-.165,.05,1.665)),((.07,.09,1.67),(.105,.165,1.60)),((-.07,.09,1.67),(-.105,.165,1.60)),((.0,.095,1.70),(.0,.175,1.64))]
    b.spikes('hair',[(p,q,.042) for p,q in Q],HD,n=5)
    for x,z in((-.045,1.838),(.010,1.832),(.052,1.842)): b.tube('hair',[fc(x*.6,.070,1.900),fc(x,.110,1.872),fc(x*1.25,.108,z-.012)],[(.020,.014),(.022,.015),(.003,.003)],HD,n=5)
def peindre_sauvage(c): h=c.M('hair'); c.mix(h,T('cheveux',1.55),.45*st(.55,.85,c.n3)); c.mix(h,T('cheveux',.5),.45*st(.55,.25,c.n1))
def gominee(b):   # Anselme : raie au milieu, plaquee, tempes degagees
    couronne(b,TETE,'hair',[SOMMET,(1.911,.006,0),(1.905,.007,0),(1.888,.0085,0),(1.861,.0085,0),(1.848,.0080,28),(1.826,.0076,47),(1.800,.0070,56),(1.770,.0064,64),(1.742,.0060,72),(1.726,.0060,92),(1.700,.0062,106),(1.676,.0060,115),(1.668,-.003,117)],n=25)
    for x in(-1,1): b.tube('hair',[sur(x*d,z,.007) for d,z in((9,1.904),(24,1.884),(46,1.856),(70,1.826))],[(.008,.006),(.020,.009),(.020,.009),(.005,.004)],HD,n=6); b.tube('hair',[fc((.086+EL*.3)*x,.024,1.780),fc((.087+EL*.3)*x,.032,1.745),fc((.084+EL*.3)*x,.036,1.712)],[(.006,.010),(.008,.012),(.003,.005)],HD,n=5)
def peindre_gominee(c): h=c.M('hair'); X_,Z_=TETE.local(c); th=np.arctan2(X_,-(c.y-HY)); c.mix(h,T('cheveux',.58),.45*(np.sin(c.y*420+np.sin(th*5)*2)*.5+.5)**2); c.mix(h&(Z_>1.835),T('cheveux',.42),.8*st(.0030,.0010,np.abs(X_))*(c.y<.03)); c.mix(h,T('cheveux',1.7),.45*st(.016,.003,np.abs(Z_-1.862)))

def dreadlocks(b):   # Lenny : sans les bagues du haut, qui flottaient sous un chapeau
    d=H.disc; H.disc=lambda b,pid,c,*a,**k:d(b,pid,c,*a,**k) if c.z<1.72 else None
    try: H.tresses(b)
    finally: H.disc=d
def banane(b):   # Eddie : sans l'accroche-coeur, qui restait seul au milieu du front sous un chapeau
    b.tube=lambda *a,**k:None
    try: H.banane(b)
    finally: del b.tube

# ================= couvre-chefs =================
def chapeau(nom,de,build,peindre,tissus,creux,grandie=False,uvk=None,**mats):
    def faire(b):
        build(b)
        if not grandie: TETE.grandir(b)
    f=lambda c:peindre(c); f.canaux=('tissu1','tissu2'); return dict(famille='chapeau',nom=nom,de=de,tissus=tissus,build=faire,detail=f,mats=mats,voisins=VOISINS,regles=dict(tasse=creux) if creux else {},**(dict(uvk=uvk) if uvk else {}))
O=lambda a,c,z,n=20,e=2.0,y=0:[V((a*sp(math.sin(t),e),HY+y-c*sp(math.cos(t),e),z)) for t in(2*math.pi*i/n for i in range(n))]
def BARRE(*r): q=list(zip(r,(1.82,1.862,1.900,1.945))); return q+[(0,1.960)]+[(-a,z) for a,z in q[::-1]]
def viking(b):   # Sigrun
    b.hair('fer',[(1.900,.064,.082,0,.0),(1.862,.093,.113,0,.0),(1.812,.108,.126,0,.0),(1.800,.110,.128,0,.0)],top=1.960,n=17); b.loft('laiton',[O(.104,.122,1.796,18),O(.116,.134,1.796,18),O(.115,.133,1.824,18),O(.104,.122,1.824,18)],HD,caps=(0,0)); b.plate('laiton',[fc(-.010,.134,1.815),fc(.010,.134,1.815),fc(.012,.137,1.752),fc(0,.139,1.738),fc(-.012,.137,1.752)],.008,(0,-1,0),HD)
    b.tube('laiton',[(0,HY-q,z) for q,z in BARRE(.128,.114,.084,.052)],[(.010,.007)]*9,HD,n=5,up=X); b.tube('laiton',[(q,HY,z) for q,z in BARRE(.110,.094,.066,.040)],[(.007,.009)]*9,HD,n=5,up=Y)
def peindre_viking(c):
    f=c.M('fer'); c.mix(f,T('tissu1',.6),.35*st(.5,.75,noise(c.pos,60,5))); l=c.M('laiton'); X_,Z_=TETE.local(c); c.mix(l&(np.abs(Z_-1.810)<.012),T('tissu2',.5),.7*st(.0040,.0026,np.hypot(((c.ang*18/np.pi)%1-.5)*.018,Z_-1.810)))
def crete_casque(b,r0,r1,d0,d1,k=.020,pied=None,n=9):
    """brosse d'un casque, en eventail dans l'axe du crane ; pied : cote et hauteur de son support"""
    q=lambda d,r,ky=1.05:(HY+.015-math.cos(math.radians(d))*r*ky,1.835+math.sin(math.radians(d))*r); D=[lerp(d0,d1,i/(n-1)) for i in range(n)]
    L=[q(d,r1*(.70 if i in(0,n-1) else 1)) for i,d in enumerate(D)]+[q(d,r0-.004) for d in D[::-1]]; b.loft('brosse',[[V((x,HY+.015+(y-HY-.015)*s,1.835+(z-1.835)*s)) for y,z in L] for x,s in((-k,.96),(0,1.02),(k,.96))],HD)
    M=[q(d,r0+.014) for d in D[::2]]+[q(d,r0-.024) for d in D[::-2]]; b.loft('or_',[[V((x,y,z)) for y,z in M] for x in(-.013,.013)],HD)
def grec(b):   # Dorian
    b.hair('bronze',[(1.886,.080,.106,0,.0),(1.838,.102,.125,0,.0),(1.822,.105,.128,30,.0),(1.790,.108+EL,.130,43,.0),(1.735,.106+EL,.128,48,.0),(1.665,.101+EL,.126,52,.002),(1.625,.104+EL,.134,62,.008),(1.600,.110+EL,.146,78,.014)],top=1.930,n=19)
    b.plate('bronze',[fc(-.011,.106,1.842),fc(.011,.106,1.842),fc(.013,.131,1.750),fc(0,.135,1.732),fc(-.013,.131,1.750)],.008,(0,-1,0),HD); b.loft('or_',[[V((r*math.sin(t),HY-(r+.024)*math.cos(t),z)) for t in(math.radians(-74+148*i/10) for i in range(11))] for r,z in((.100,1.850),(.113,1.846),(.113,1.826),(.102,1.822))],HD,caps=(0,0),closed=False); crete_casque(b,.112,.222,24,196)
def peindre_brosse(c): h=c.M('brosse'); r=np.arctan2(c.z-1.835,-(c.y-HY-.015)); c.mix(h,T('tissu2',.5),.55*(np.sin(r*70)*.5+.5)**2); c.mix(h,T('tissu2',1.4),.40*st(.19,.24,np.hypot(c.y-HY,c.z-1.83)))
def peindre_grec(c): peindre_brosse(c); b=c.M('bronze'); X_,Z_=TETE.local(c); a=np.degrees(np.arctan2(np.abs(X_),-(c.y-HY))); g=np.interp(Z_,[1.600,1.625,1.665,1.735,1.790,1.822,1.838],[78,62,52,48,43,30,0]); c.mix(b&(Z_<1.846),T('tissu1',1.45),.8*st(9,7,a-g)); c.mix(b,T('tissu1',.55),.30*st(.55,.8,noise(c.pos,40,6)))
def romain(b):   # Tibere
    b.hair('bronze',[(1.884,.082,.108,0,.0),(1.840,.105,.127,0,.0),(1.800,.110,.131,36,.0),(1.770,.111+EL,.132,58,.0),(1.70,.110+EL,.133,66,.002),(1.645,.110+EL,.138,72,.008),(1.625,.116+EL,.150,80,.016)],top=1.932,n=19)
    b.loft('bronze',[[V((a*math.sin(t),HY-c*math.cos(t),z+.026*max(0,math.cos(t)))) for t in(2*math.pi*i/20 for i in range(20))] for a,c,z in((.108,.128,1.806),(.110,.130,1.818),(.152,.182,1.808),(.158,.188,1.800),(.152,.182,1.798))],HD,caps=(0,0))
    for x in(-1,1): b.loft('bronze',[[V((x*(.103+EL+o),HY-y,z)) for y,o in((.010-k,0),(.072-k,-.020),(.080-k,-.014),(.010-k,.010))] for z,k in((1.780,0),(1.70,.0),(1.655,.012))],HD)
    crete_casque(b,.112,.205,26,186)
def peindre_romain(c): peindre_brosse(c); b=c.M('bronze'); X_,Z_=TETE.local(c); c.mix(b,T('tissu1',.55),.30*st(.55,.8,noise(c.pos,40,6))); r=np.hypot(X_/.110,(c.y-HY)/.130); c.mix(b&(r>1.25)&(r<1.33),T('tissu1',1.5),.6); c.mix(b&(np.abs(Z_-1.838)<.0016)&(r<1.05),T('tissu1',.45),.8)
def samourai(b):   # Goro, sans le masque ni la mentonniere
    b.hair('coque',[(1.898,.070,.088,0,.0),(1.865,.098,.118,0,.0),(1.820,.112,.132,0,.0),(1.808,.114,.134,0,.0)],top=1.942,n=17); b.ball('or_',(0,HY+.01,1.944),.015,HD,n=8,m=4); b.loft('laque',[[V((a*math.sin(t),HY-c*math.cos(t),z)) for t in(math.radians(-72+144*i/10) for i in range(11))] for a,c,z in((.108,.130,1.812),(.114,.136,1.822),(.140,.184,1.804),(.138,.180,1.797))],HD,caps=(0,0),closed=False)
    for i,(z,a,c) in enumerate(((1.795,.124,.140),(1.745,.142,.154),(1.695,.158,.168))): arcs(b,'coque' if i%2 else 'laque',[(z-.028,a+.012,c+.012,HY+.004,66,294),(z+.025,a,c,HY+.004,66,294)],0,0,n=15,w=HD,th=.009,e=2.0)
    L=[(math.radians(d),r0,r1) for d,r0,r1 in((-62,.143,.145),(-40,.112,.146),(-15,.103,.145),(0,.101,.145),(15,.103,.145),(40,.112,.146),(62,.143,.145))]; b.loft('or_',[[V((r*1.05*math.sin(t),HY-.146-d,2.008-r*math.cos(t))) for t,_,r in L]+[V((r*1.05*math.sin(t),HY-.146-d,2.008-r*.98*math.cos(t))) for t,r,_ in L[::-1]] for d in(0,.008)],HD); disc(b,'or_',fc(0,.130,1.852),(0,-1,.2),((0,.020),(.018,.018),(.022,.006)),HD,m=8)
def peindre_samourai(c): k=c.M('coque','laque'); X_,Z_=TETE.local(c); c.mix(c.M('coque')&(Z_>1.83),T('tissu1',1.9),.55*st(.10,.03,np.abs((c.ang*8/np.pi)%1-.5))); q=k&(Z_<1.80)&(np.abs(c.ang)>1.0); c.mix(q,'e8b444',.85*(np.abs((c.ang*22/np.pi)%1-.5)<.14)*(np.abs(((1.795-Z_)/.050+.5)%1-.5)<.22))
def cocarde(b,c,n):
    for d0,d1,r,k in((0,.006,.021,'bleu'),(.004,.009,.0145,'blanc'),(.007,.012,.0075,'rouge')): disc(b,k,c,n,((d0,r),(d1,r*.94)),HD,m=10)
def phrygien(b):   # Margot
    n=16; pli=lambda y,z,q,a,c:[V((a*math.sin(t),y-c*math.cos(t)*math.cos(math.radians(q)),z-c*math.cos(t)*math.sin(math.radians(q)))) for t in(2*math.pi*i/n for i in range(n))]   # la pointe retombe vers l'avant
    b.loft('bonnet',[O(.100,.118,1.814,n,2.2,.004),O(.108,.126,1.822,n,2.2,.004),O(.112,.128,1.858,n,2.1,.006),O(.105,.117,1.905,n,2,.010),pli(HY+.010,1.950,6,.086,.094),pli(HY-.004,1.986,32,.064,.068),pli(HY-.040,2.006,78,.050,.047),pli(HY-.082,1.996,118,.038,.036),pli(HY-.108,1.966,150,.018,.018)],HD,caps=(0,1))
    b.loft('bord',[O(.102,.120,1.804,20),O(.114,.132,1.802,20),O(.119,.137,1.814,20),O(.115,.133,1.828,20),O(.104,.122,1.828,20)],HD,caps=(0,0)); cocarde(b,V((.107,HY-.052,1.872)),(1,-.5,.10))
def peindre_phrygien(c): c.tissu('bonnet','bord'); X_,Z_=TETE.local(c); c.mix(c.M('bonnet'),T('tissu1',.6),.45*st(.2,.9,np.sin(c.ang*9))*st(1.90,1.95,Z_)*st(1.99,1.96,Z_))
def noel(b):   # Père Noël
    b.tube('bonnet',[(0,HY+.004,1.806),(0,HY+.006,1.866),(.010,HY+.016,1.936),(.046,HY+.030,1.994),(.100,HY+.042,2.004),(.144,HY+.048,1.955),(.164,HY+.050,1.885),(.172,HY+.050,1.835)],[(.110,.124),(.107,.120),(.088,.098),(.066,.070),(.050,.050),(.038,.038),(.027,.027),(.014,.014)],HD,n=14,up=Y)
    b.loft('fourrure',[[V(((a+.005*(j%2))*math.sin(t),HY+.004-(c+.005*(j%2))*math.cos(t),z+.012*math.cos(t))) for j,t in enumerate(2*math.pi*j/20 for j in range(20))] for z,a,c in((1.801,.102,.118),(1.802,.120,.136),(1.826,.129,.145),(1.852,.120,.136),(1.855,.102,.118))],HD,caps=(0,0)); b.ball('fourrure',(.174,HY+.050,1.812),.036,HD,n=10,m=6)
    for d in(-.5,.35,1.25): u=V((math.sin(d*1.5),0,math.cos(d*1.5))); c=V((-.082,HY-.119,1.842)); s_=V((u.z,0,-u.x)); b.loft('houx',[[c+u*a+s_*w+Y*-.008,c+u*a+Y*-.014,c+u*a-s_*w+Y*-.008,c+u*a+Y*.002] for a,w in((.004,.003),(.018,.013),(.028,.008),(.038,.012),(.056,.001))],HD)
    for x,z in((-.088,1.838),(-.074,1.842),(-.081,1.852)): b.ball('baie',(x,HY-.136,z),.0085,HD,n=6,m=4)
def peindre_noel(c): c.tissu('bonnet'); f=c.M('fourrure'); c.mix(f,T('tissu2'),.65); c.mix(f,T('tissu2',.80),.40*st(.45,.75,noise(c.pos,75,12)))
def toque(b):   # Gaston
    n=24; b.loft('bande',[O(.100,.120,1.816,n),O(.111,.131,1.816,n),O(.114,.133,1.892,n),O(.106,.125,1.896,n)],HD,caps=(0,0)); b.loft('toque',[[V(((a*(1+w*(j%2)))*math.sin(2*math.pi*j/n)+o,HY-(c*(1+w*(j%2)))*math.cos(2*math.pi*j/n)+o*.3,z)) for j in range(n)] for z,a,c,w,o in((1.888,.106,.124,0,0),(1.932,.134,.150,-.06,.004),(1.985,.158,.170,-.09,.016),(2.028,.150,.162,-.09,.026),(2.054,.104,.114,-.07,.030),(2.046,.02,.02,0,.030))],HD,caps=(0,1))
def peindre_toque(c): c.tissu('toque','bande',pli=.10); t=c.M('toque'); X_,Z_=TETE.local(c); c.mix(t,T('tissu1',.72),.45*st(.2,.9,np.cos(np.arctan2(X_-.015,-(c.y-HY))*12))*st(2.05,1.93,Z_))
def plume(b):   # Malo
    c=V((0,HY+.004,1.816)); L=lambda a,bb,z,k:[c+V((a*math.sin(t),-bb*math.cos(t),z+k*(.110*max(0,math.sin(t))**2+.012*max(0,-math.sin(t))-.024*max(0,math.cos(t)*.6-math.sin(t)*.6)))) for t in(2*math.pi*i/22 for i in range(22))]
    b.loft('feutre',[L(.092,.112,.004,0),L(.160,.172,-.004,.45),L(.215,.218,-.004,1),L(.217,.220,.007,1),L(.160,.172,.010,.45),L(.094,.114,.018,0)],HD,caps=(0,0)); cr=lambda a,bb,z:[c+V((a*sp(math.sin(t),2.3),-bb*sp(math.cos(t),2.3),z)) for t in(2*math.pi*i/16 for i in range(16))]
    b.loft('feutre',[cr(.096,.116,.008),cr(.096,.115,.075),cr(.088,.105,.112),cr(.060,.076,.124)],HD,caps=(0,1)); b.loft('galon',[cr(.092,.112,.012),cr(.101,.121,.014),cr(.101,.120,.036),cr(.092,.112,.038)],HD,caps=(0,0))
    couchee(b)
def couchee(b):   # la plume : prise dans le galon, couchee le long de la calotte, la pointe libre vers l'arriere
    C=[V(q) for q in((.080,-.112,1.842),(.128,-.040,1.900),(.142,.060,1.965),(.158,.170,1.990),(.172,.275,1.915))]; Q=lambda t:sum((C[k]*((1,4,6,4,1)[k]*t**k*(1-t)**(4-k)) for k in range(5)),V((0,0,0)))
    R=[]
    for t,h,l in((0,.004,.004),(.08,.005,.005),(.13,.020,.010),(.26,.040,.026),(.29,.030,.019),(.42,.050,.035),(.46,.038,.026),(.60,.055,.037),(.64,.041,.029),(.75,.050,.036),(.79,.036,.024),(.89,.032,.022),(.92,.020,.014),(1,.002,.002)):   # dents : une barbe s'ouvre, puis casse
        d=(Q(min(1,t+.02))-Q(max(0,t-.02))).normalized(); w=V((.45,0,1)); w=(w-d*w.dot(d)).normalized(); n=d.cross(w); e=.0045*(1-t)+.0015; R.append([Q(t)+w*h+d*h*.45,Q(t)+n*e,Q(t)-w*l+d*l*.45,Q(t)-n*e])
    b.loft('plume',R,HD)
def peindre_plume(c): c.tissu('feutre',pli=.10); f=c.M('feutre'); c.mix(f,T('tissu1',1.5),.30*st(.45,.95,c.nz)); p=c.M('plume'); c.mix(p,T('tissu2',.62),.55*(np.sin((c.y*.7+c.z+c.ax*.6)*260)*.5+.5)**2); c.mix(p,T('tissu2',1.2),.4*st(.45,.95,c.nz))
def couronne_or(b):   # Rosa, a la taille de la tete
    c=V((0,HY+.004,1.838)); n=20; C=lambda r,z,z2=None:[c+V((r*math.sin(t),-(r+.019)*math.cos(t),z+((z2*(1 if j%4==0 else -.10)*(.70+.30*max(0,math.cos(t)))) if z2 else 0)+.010*math.cos(t))) for j,t in((j,2*math.pi*j/n) for j in range(n))]
    b.loft('couronne',[C(.093,-.010),C(.103,-.010),C(.104,.016),C(.113,.022,.050),C(.107,.022,.046),C(.095,.016),C(.093,-.010)],HD,caps=(0,0)); b.loft('couronne',[C(.103,-.012),C(.107,-.006),C(.103,.001)],HD,caps=(0,0))
    for j in range(0,n,4): t=2*math.pi*j/n; b.ball('perle',c+V((.111*math.sin(t),-.130*math.cos(t),.026+.050*(.70+.30*max(0,math.cos(t)))+.010*math.cos(t))),.0085,HD,n=6,m=3)
    for j in range(2,n,4): t=2*math.pi*j/n; b.ball('gemme',c+V((.104*math.sin(t),-.123*math.cos(t),.007+.010*math.cos(t))),.0085,HD,n=6,m=3)
    heart(b,'gemme',c+V((0,-.127,.024)),.019,X,Z,(0,-1,.1),HD)
def peindre_couronne(c): g=c.M('gemme'); c.mix(g,'ffffff',.55*st(.3,.95,c.nz)); k=c.M('couronne'); c.mix(k,T('tissu1',1.5),.5*st(.55,.85,c.n2))
def plumes(b):   # Itzel, sans les boucles
    b.loft('or_',[O(.093,.111,1.822,18),O(.104,.123,1.822,18),O(.102,.121,1.856,18),O(.092,.110,1.858,18)],HD,caps=(0,0)); disc(b,'p1',fc(0,.120,1.840),(0,-1,0),((0,.024),(.010,.022),(.016,.010)),HD,m=8); disc(b,'p2',fc(0,.134,1.840),(0,-1,0),((0,.011),(.004,.007)),HD,m=6)
    for i in range(9): t=math.radians(-72+18*i); L=.235-.050*abs(i-4)/4; feather(b,('p2','p1','p3')[i%3],(.086*math.sin(t),HY-.030+.012*(i%2),1.850+.035*math.cos(t)),(math.sin(t),.30,math.cos(t)),L,.030,HD)
def peindre_plumes(c):
    r=np.hypot(c.x,c.z-1.80); p=c.M('p1','p2','p3')&(c.z>1.862); c.mix(p,'140f14',.40*(np.sin(r*330)>.55)); c.mix(p,'fff4d8',.75*st(.0022,.0010,np.abs(c.x-np.tan(np.clip(np.round(np.degrees(np.arctan2(c.x,c.z-1.815))/18)*18,-72,72)*np.pi/180)*(c.z-1.815))*np.cos(np.arctan2(c.x,c.z-1.815)))); X_,Z_=TETE.local(c); o=c.M('or_'); c.mix(o,'1a7a68',.8*(np.abs(((c.ang*11/np.pi)%1)-.5)<.22)*(np.abs(Z_-1.839)<.008))
def nemes(b):   # Nefret, sans les pans : arrete au-dessus des epaules
    b.hair('nemes',[(1.890,.076,.102,0,.0),(1.848,.099,.121,0,.0),(1.815,.108,.127,34,.0),(1.780,.116,.131,58,.002),(1.720,.128,.136,68,.004),(1.660,.139,.138,74,.007),(1.605,.143,.134,78,.010)],top=1.930,n=21)
    b.loft('or_',[[V((r*math.sin(t),HY-(r+.021)*math.cos(t),z)) for t in(math.radians(-76+152*i/10) for i in range(11))] for r,z in((.095,1.852),(.108,1.849),(.109,1.824),(.097,1.821))],HD,caps=(0,0),closed=False)
    b.tube('or_',[fc(0,.112,1.838),fc(0,.138,1.852),fc(0,.134,1.887),fc(0,.148,1.917),fc(0,.164,1.907)],[(.010,.010),(.011,.010),(.016,.007),(.010,.009),(.003,.003)],HD,n=6); b.ball('rouge',fc(0,.140,1.890),.006,HD,n=5,m=3)
def peindre_nemes(c): X_,Z_=TETE.local(c); n=c.M('nemes'); c.stripes(n,np.where(Z_>1.80,Z_*30+np.abs(X_)*10,Z_*30+np.abs(X_)*10),.5,T('tissu2'),1.)
def aviateur(b):   # Otto, sans la mentonniere
    b.hair('cuir',[(1.889,.077,.099,0,.0),(1.850,.099,.120,0,.0),(1.820,.104,.124,26,.0),(1.765,.106+EL,.127,58,.0),(1.70,.106+EL,.126,64,.0),(1.645,.101+EL,.116,66,.004),(1.612,.092+EL,.102,70,.006)],top=1.932,n=19); b.loft('sangle',[O(.098,.118,1.830,18),O(.111,.131,1.832,18),O(.108,.128,1.856,18),O(.096,.115,1.858,18)],HD,caps=(0,0))
    for x in(-1,1): disc(b,'acier',fc(.040*x,.121,1.848),(.30*x,-1,.30),((-.006,.034),(.016,.034),(.018,.027)),HD,m=11); disc(b,'verre',fc(.043*x,.138,1.854),(.30*x,-1,.30),((0,.0275),(.004,.023)),HD,m=11); disc(b,'fourrure',((.104+EL)*x,HY+.006,1.742),(x,0,0),((0,.034),(.012,.032),(.018,.018)),HD,m=8); b.tube('sangle',[((.098+EL)*x,HY-.012,1.640),((.094+EL)*x,HY-.022,1.604),((.090+EL)*x,HY-.026,1.575)],[(.009,.004)]*3,HD,n=4,up=Y); b.box('acier',((.0965+EL)*x,HY-.0225,1.600),(.004,.011,.008),HD)
    b.tube('sangle',[fc(-.010,.139,1.850),fc(.010,.139,1.850)],.007,HD,n=4)
def peindre_aviateur(c): k=c.M('cuir'); X_,Z_=TETE.local(c); c.mix(k,T('tissu1',1.6),.30*st(.55,.85,c.n1)); c.line(k&(Z_>1.80),np.abs(X_)-.040,.0018,T('tissu1',.45),.8); c.line(k,Z_-1.772,.0018,T('tissu1',.45),.7); v=c.M('verre'); c.mix(v,'ffffff',.6*st(.35,.95,c.nz+.5*c.n2))
def radio(b):   # Comete : serre-tete, ecouteurs, antenne et micro
    b.loft('arceau',[[V((r*math.cos(t),HY+.012+o,1.790+r*1.26*math.sin(t))) for t in(math.pi*i/14 for i in range(15))] for o,r in((-.018,.110),(-.016,.121),(.016,.121),(.018,.110))],HD,caps=(0,0),closed=False)
    e=EL*.7
    for x in(-1,1): disc(b,'ecouteur',((.094+e)*x,HY+.012,1.752),(x,0,0),((0,.043),(.022,.041),(.030,.026)),HD,m=12); disc(b,'jaune',((.122+e)*x,HY+.012,1.752),(x,0,0),((0,.020),(.008,.016)),HD,m=8)
    b.tube('arceau',[(.120+e,HY+.012,1.77),(.144,HY+.020,1.885),(.152,HY+.024,1.99)],[(.006,.006),(.004,.004),(.003,.003)],HD,n=5); b.ball('lueur',(.153,HY+.024,2.000),.015,HD,n=7,m=5); b.tube('noir',[(-.108-e,HY-.010,1.735),(-.096,HY-.082,1.694),(-.062,HY-.122,1.680)],[(.004,.004)]*3,HD,n=4); b.ball('noir',(-.056,HY-.126,1.679),.010,HD,n=6,m=4)
def peindre_radio(c): e=c.M('ecouteur'); c.mix(e,T('tissu2',1.5),.35*st(.4,.95,c.nz)); c.mix(e,T('tissu2',.5),.5*(np.abs(np.hypot(c.y-HY-.012,c.z-TETE_Z(1.752))-.030)<.0025))
TETE_Z=lambda z:1.66+(z-1.66)*P.BIG-P.LOW
def visiere(b):   # Nyx : son viseur, d'une tempe a l'autre
    D=[math.radians(-66+132*i/14) for i in range(15)]; L=lambda r,z,k=0:[V((r*math.sin(t),HY-(r+.024)*math.cos(t),z+k*math.cos(t)**8)) for t in D]
    b.loft('verre',[L(.0975,1.728,.010),L(.1005,1.729,.010),L(.1015,1.760),L(.0985,1.761)],HD,caps=(1,1),closed=False); b.loft('monture',[L(.0965,1.758),L(.1045,1.757),L(.1040,1.7685),L(.0960,1.7685)],HD,caps=(0,0)); b.loft('monture',[L(.0965,1.7255,.010),L(.1025,1.7250,.010),L(.1025,1.7300,.010),L(.0965,1.7305,.010)],HD,caps=(0,0))
    for x in(-1,1): b.loft('monture',[[V((x*(q+o),y,z+h)) for o,h in((-.004,-.014),(.004,-.014),(.005,.0),(.004,.012),(-.004,.012))] for q,y,z in((.0905,HY-.050,1.750),(.0925,HY-.020,1.752),(.0915+EL*.4,HY+.010,1.756))],HD); b.box('verre',(x*.0985,HY-.026,1.752),(.0015,.012,.0035),HD)
def peindre_visiere(c): v=c.M('verre'); X_,Z_=TETE.local(c); c.mix(v,T('tissu2',.45),.65*st(.4,.9,np.sin(Z_*2100))); c.mix(v,'ffffff',.55*st(.0022,.0008,np.abs(Z_-1.752))); c.mix(v,T('tissu2',.55),.5*st(1.742,1.730,Z_))
def bandana(b):   # le bandeau de Sunny, noue en fichu
    dz=lambda t:.020*math.cos(t); E_=lambda a,c,z,k=1,n=22:[V((a*math.sin(t),HY+.002-c*math.cos(t),z+k*dz(t))) for t in(2*math.pi*i/n for i in range(n))]
    b.loft('toile',[E_(.094,.112,1.800),E_(.1005,.1185,1.800),E_(.1015,.1195,1.815),E_(.0985,.1165,1.850,.8),E_(.0850,.1020,1.888,.4),E_(.0560,.0700,1.914,.1),E_(.0200,.0260,1.925,0)],HD,caps=(0,1)); c=V((0,HY+.122,1.786)); b.box('toile',c,(.017,.013,.013),HD,bev=.35)
    for x,q in((1,.0),(-1,.016)): b.tube('toile',[c,c+V((.030*x,.022,-.022)),c+V((.040*x,.030,-.070+q)),c+V((.054*x,.024,-.125+q))],[(.010,.006),(.020,.005),(.024,.004),(.004,.003)],HD,n=5,up=Y)
def peindre_bandana(c):
    c.tissu('toile',pli=.12); X_,Z_=TETE.local(c); t=c.M('toile'); u=np.arctan2(X_,-(c.y-HY))*11/np.pi; h=(Z_-.020*np.cos(np.arctan2(X_,-(c.y-HY))))/.026; k=np.floor(h); a=(u+.5*(k%2))%1-.5; q=h%1-.5; c.mix(t&(Z_<1.90)&(c.y<HY+.128),T('tissu2'),.95*st(.24,.16,np.hypot(a*1.05,q))); c.mix(t&(Z_>1.79),T('tissu2'),.8*st(.0022,.0012,np.abs(Z_-.020*np.cos(np.arctan2(X_,-(c.y-HY)))-1.806)))

def calotte_vol(b):   # Commandant Vrac, sans ses voiles : coque blanche fendue, ampoule tordue
    b.hair('coque',[(1.905,.066,.082,0,.0),(1.868,.092,.111,0,.0),(1.820,.107,.125,0,.0),(1.796,.110,.128,0,.0)],top=1.950,n=17); b.loft('liser',[O(.104,.122,1.790,18),O(.116,.134,1.790,18),O(.115,.133,1.812,18),O(.104,.122,1.812,18)],HD,caps=(0,0))
    for x in(-1,1): disc(b,'liser',((.104+EL*.5)*x,HY+.010,1.822),(x,0,.18),((0,.028),(.012,.028),(.017,.018)),HD,m=9)
    b.tube('acier',[(.012,HY+.004,1.944),(.018,HY+.008,1.968),(.040,HY+.012,1.982),(.046,HY+.014,1.998)],[(.0065,.0065),(.005,.005),(.005,.005),(.005,.005)],HD,n=5,up=Y); b.ball('lampe',(.047,HY+.014,2.008),.0165,HD,n=8,m=5)
def peindre_calotte(c):
    k=c.M('coque'); X_,Z_=TETE.local(c); u=np.abs(X_+.040-.030*np.abs(((Z_*28)%1)-.5)); c.mix(k,T('tissu1',.62),.45*st(.60,.74,c.n1)); c.mix(k&(c.y>HY-.02),T('tissu2'),.95*(np.abs(X_)<.012)); c.mix(k&(c.y<HY),'2a2430',.95*st(.0030,.0014,u)*st(1.815,1.821,Z_)*st(1.915,1.905,Z_)); c.mix(k&(np.hypot(np.abs(X_)-.060,Z_-1.840)<.0045),'8a94a4')
def casque_desert(b):   # Adjudante Grabuge : casque a crete, couvre-nuque, visiere ambree relevee
    b.hair('coque',[(1.905,.070,.088,0,.0),(1.868,.096,.116,0,.0),(1.820,.111,.130,0,.0),(1.796,.114,.133,0,.0)],top=1.948,n=15); b.loft('rouille',[O(.106,.125,1.788,15),O(.119,.138,1.788,15),O(.118,.137,1.808,15),O(.106,.125,1.808,15)],HD,caps=(0,0))
    b.loft('coque2',[[V((x,HY+y,z)) for x,z in((-.024,q-.014),(.024,q-.014),(.018,q+.008),(-.018,q+.008))] for y,q in((-.104,1.878),(-.066,1.932),(.0,1.956),(.068,1.936),(.114,1.880))],HD)
    q=lambda a,c_,z,t0,n=9:[V((a*sp(math.sin(t),2.1),HY-c_*sp(math.cos(t),2.1),z)) for t in(math.radians(t0+(360-2*t0)*i/(n-1)) for i in range(n))]; b.loft('coque',[q(.104,.120,1.800,112),q(.115,.133,1.800,112),q(.119+EL,.144,1.735,116),q(.122+EL,.152,1.668,120),q(.112+EL,.142,1.668,120),q(.108+EL,.133,1.735,116)],HD,caps=(0,0),closed=False)
    for x in(-1,1): disc(b,'joint',((.098+EL)*x,HY+.012,1.750),(x,0,0),((-.006,.034),(.014,.035),(.020,.028)),HD,m=6); disc(b,'rouille',((.116+EL)*x,HY+.012,1.750),(x,0,0),((0,.021),(.006,.016)),HD,m=6); b.box('coque2',((.111+EL)*x,HY+.012,1.794),(.007,.017,.030),HD); disc(b,'acier',(.116*x,HY-.006,1.826),(x,0,0),((0,.019),(.010,.019),(.014,.012)),HD,m=6)
    c0=V((0,HY-.004,1.826)); tl=math.radians(36); rot=lambda p:c0+V((p[0],p[1]*math.cos(tl)+p[2]*math.sin(tl),-p[1]*math.sin(tl)+p[2]*math.cos(tl))); v=lambda r,z,a=76,n=9:[rot((r*.96*math.sin(t),-(r+.014)*math.cos(t),z)) for t in(math.radians(-a+2*a*i/(n-1)) for i in range(n))]
    b.loft('visiere',[v(.124,-.030),v(.130,-.030),v(.136,.0),v(.133,.034),v(.127,.034),v(.130,.0),v(.124,-.030)],HD,caps=(0,0),closed=False)
    for z0,z1 in((-.040,-.026),(.030,.044)): b.loft('coque2',[v(.122,z0,80),v(.138,z0,80),v(.141,z1,80),v(.124,z1,80),v(.122,z0,80)],HD,caps=(0,0),closed=False)
def peindre_casque_desert(c):
    g=noise(c.pos,52,51)*.6+noise(c.pos,19,53)*.4
    for k in('coque','coque2'): s=c.M(k); c.mix(s,T('tissu1',1.35),.40*st(.2,.9,c.nz)); c.mix(s,T('tissu1',.55),.35*st(.52,.75,c.n1)); c.mix(s,T('tissu2',1.1),.85*st(.640,.665,g)); c.mix(s,T('tissu2',.5),.75*st(.685,.71,g))
    r=c.M('rouille'); c.mix(r,T('tissu2',.5),.6*st(.44,.24,c.n1)); v=c.M('visiere'); c.mix(v,'ffd68a',.85*st(.0,.8,c.nz)); c.mix(v,'c2501a',.6*st(-.1,-.7,c.nz)); c.glow[v]=.55
def bandeau(b):   # Broutille : large bandeau a pois, gros noeud derriere ; les cheveux passent au-dessus
    dz=lambda t:.016*math.cos(t); E_=lambda a,c,z,k=1,n=22:[V((a*math.sin(t),HY+.002-c*math.cos(t),z+k*dz(t))) for t in(2*math.pi*i/n for i in range(n))]
    b.loft('toile',[E_(.092,.110,1.790),E_(.1040,.1220,1.788),E_(.1070,.1250,1.812),E_(.1020,.1200,1.842),E_(.0940,.1120,1.848),E_(.0860,.1040,1.836)],HD,caps=(0,0)); c=V((0,HY+.124,1.806)); b.ball('toile',c,.018,HD,n=7,m=4)
    for s in(-1,1): b.tube('toile',[c+V((.004*s,0,0)),c+V((.034*s,.026,.018)),c+V((.066*s,.030,-.010)),c+V((.074*s,.026,-.024))],[(.010,.008),(.022,.010),(.024,.009),(.006,.004)],HD,n=6,up=Y)
def peindre_bandeau(c): c.tissu('toile',pli=.12); X_,Z_=TETE.local(c); t=c.M('toile'); u=np.arctan2(X_,-(c.y-HY))*9/np.pi; v=(Z_-.016*np.cos(np.arctan2(X_,-(c.y-HY))))/.030; q=np.hypot((u+.5*(np.floor(v)%2))%1-.5,v%1-.5); c.mix(t,T('tissu2'),.95*st(.27,.20,q))

# ================= Villa Sepulcre =================
import manoir as M
def paille_fleurie(b): i=len(b.v); M.paille(b); M.geranium(b,k=1.25); M.pencher(b,i,Rx(-6)@Ry(4),(0,.004,.0))
def peindre_paille(c):
    p=c.M('paille'); c.mix(p,T('tissu1',.55),.5*(np.sin(np.hypot(c.x,c.y-HY)*420+c.z*300)*.5+.5)**3); c.mix(p,T('tissu1',1.4),.35*st(.4,.95,c.nz)); c.mix(p,'5f7a34',.45*st(.60,.78,noise(c.pos,18,7))); c.tissu('galon'); c.glow[c.M('fleur')]=.30
def passoire(b): i=len(b.v); M.passoire(b); M.pencher(b,i,Rx(-5)@Ry(-7),(0,.004,.004))
def peindre_passoire(c):
    X_,Z_=TETE.local(c); q=np.stack([X_,(c.y-HY)/TETE.big-.004,Z_-.004-1.83],1)@np.array((Rx(-5)@Ry(-7)).inverted()).T; M.trous(c,c.M('acier'),q[:,0],q[:,1]+HY,q[:,2]+1.83,T('tissu1',.25)); c.mix(c.M('acier'),T('tissu1',1.25),.30*st(.3,.95,c.nz)); c.mix(c.M('acier'),'8a5a34',.45*st(.64,.76,noise(c.pos,30,6)))
def peindre_coiffe(c): c.tissu('coiffe','noeud',pli=.12); k=c.M('coiffe','noeud'); c.glow[k]=.18; X_,Z_=TETE.local(c); q=c.M('coiffe'); c.mix(q&(np.abs(Z_-1.868)<.0035)&(c.y<HY),T('tissu2',.55),.9); c.mix(k,'b9ad86',.30*st(.56,.76,noise(c.pos,18,7)))
def lunettes_labo(b): M.lunettes_labo(b,z=1.838,o=.016,rx=-16)
def peindre_lunettes_labo(c): v=c.M('verre'); c.mix(v,T('tissu2',1.8),.7*st(.2,.9,c.nz)); s=c.M('sangle'); c.line(s,c.z-1.80,.0,'000000',.0)
def ombrelle(b): M.ombrelle(b,(-.040,HY-.002,1.886),(-.32,-.22,1),k=1.40); b.ball('plaie',(-.041,HY-.004,1.904),.0125,HD,n=8,m=4,sq=(1.2,1.2,.5))
def peindre_ombrelle(c): o=c.M('ombrelle'); a=np.arctan2(c.x+.070,-(c.y-HY+.020)); c.stripes(o,a*8/(2*np.pi),.42,T('tissu2'),.95); c.glow[o]=.35
def champignons(b):
    for x,y,r,h,q in((-.030,-.034,.056,.090,'chapeau'),(.036,-.020,.038,.062,'bleu'),(.006,.040,.044,.070,'chapeau'),(-.062,.020,.028,.046,'bleu'),(.066,.030,.030,.044,'chapeau'),(-.020,-.082,.018,.034,'chapeau')):
        y+=.012; z=float(np.interp(math.hypot(x/.082,y/.104),[0,.22,.44,.86,1.05],[1.914,1.910,1.898,1.868,1.830])); p=V((x,HY+y,z)); M.champignon(b,p,((p-V((0,HY,1.76))).normalized()*.7+Z*.6),r,h,q,'lame','pied',HD,10 if r>.03 else 7)
def peindre_champi(c): q=c.M('chapeau'); c.mix(q,T('tissu1',.62),.6*st(.75,.1,c.nz)); c.mix(q,T('tissu1',1.6),.55*st(.55,.95,c.nz)); c.glow[q]=.38; q=c.M('bleu'); c.mix(q,'eafff2',.95*st(.66,.74,noise(c.pos,95,6))); c.mix(q,T('tissu2',.45),.55*st(.5,.0,c.nz)); c.glow[c.M('pied')]=.30
def bigoudis(b):   # Berthe Rogaton
    couronne(b,TETE,'hair',[SOMMET,(1.911,.006,0),(1.902,.008,0),(1.882,.0095,0),(1.850,.0095,20),(1.826,.0095,50),(1.800,.0100,60),(1.770,.0100,66),(1.742,.0100,74),(1.722,.0090,92),(1.704,.0080,106),(1.680,.0060,113),(1.674,-.004,115)],n=21)
    for s in(-1,1):
        for a,z in((22,1.862),(40,1.815),(66,1.790),(88,1.790),(118,1.770),(118,1.722),(146,1.812),(146,1.762),(146,1.712)):
            r=math.radians(s*a); f,w,k=TETE.tour(z); p=V(((w+.012+EL*(a==88))*sp(math.sin(r),2.25),HY-((f if a<90 else k)+.012)*sp(math.cos(r),2.25),z)); q=V((math.cos(r),math.sin(r),0)); b.tube('bigoudi',[p-q*.021,p+q*.021],[(.0140,.0140)]*2,HD,n=7,up=Z); b.tube('hair',[p-q*.014,p+q*.014],[(.0170,.0170)]*2,HD,n=7,up=Z)
def peindre_bigoudis(c): c.mix(c.M('bigoudi'),T('tissu1',.60),.6*(np.abs((c.z*160)%1-.5)<.16)); c.glow[c.M('bigoudi')]=.2; h=c.M('hair'); c.mix(h,T('cheveux',.58),.40*(np.sin(c.z*520)*.5+.5)**2); c.mix(h,T('cheveux',1.5),.30*st(.4,.95,c.nz))
def electrique(b):   # Professeur Demesure : le dessus degarni, deux houppes dressees
    couronne(b,TETE,'hair',[(1.850,.004,112),(1.830,.0100,92),(1.800,.0110,76),(1.770,.0095,72),(1.742,.0080,76),(1.722,.0070,92),(1.704,.0060,106),(1.680,.0055,114),(1.674,-.004,116)],n=19)
    for s in(-1,1):
        for a,z,l in((78,1.812,.085),(92,1.794,.105),(106,1.812,.100),(120,1.780,.105),(136,1.806,.090),(112,1.756,.080),(150,1.776,.080)): t=math.radians(a); f,w,k=TETE.tour(z); p=V((s*w*sp(math.sin(t),2.25),HY-k*sp(math.cos(t),2.25),z)); d=V((s*math.sin(t),-math.cos(t),.55+.2*math.sin(a))).normalized(); b.tube('hair',[p-d*.010,p+d*l*.45,p+d*l*.80+Z*.010,p+d*l+Z*.030],[(.022,.016),(.019,.013),(.010,.007),(.001,.001)],HD,n=5,up=Y)
def peindre_electrique(c): h=c.M('hair'); c.mix(h,T('cheveux',1.55),.45*st(.55,.85,c.n3)); c.mix(h,T('cheveux',.55),.45*st(.55,.25,c.n1))

# ================= Karaoke-cho =================
def brushing(b): NU.brushing(b,TETE,k=1.10,n=21)
def peindre_brushing(c): X_,Z_=TETE.local(c); h=c.M('hair'); w=np.sin(np.arctan2(X_,-(c.y-HY))*21+Z_*46+c.n1*5); c.mix(h,T('cheveux',.60),.55*st(.1,-.8,w)); c.mix(h,T('cheveux',1.6),.50*st(.45,1.,w)); c.glow[h]=.12
def saut_du_lit(b): NU.epi(b,TETE)
def peindre_epi(c): h=c.M('hair'); c.mix(h,T('cheveux',1.7),.35*st(.55,.8,c.n3)); c.mix(h,T('cheveux',.5),.45*st(.45,.2,c.n3))
def hachimaki(b): NU.bandeau_noue(b,TETE,'toile',d=.018)
def peindre_hachimaki(c):
    c.tissu('toile',pli=.10); X_,Z_=TETE.local(c); b=c.M('toile'); a=np.arctan2(X_,-(c.y-HY)); c.mix(b,T('tissu1',.80),.55*st(.55,.85,np.sin(a*17+Z_*160)*.5+.5)); q=b&(np.abs(a)<.75)&(Z_<1.84); c.mix(q,T('tissu2'),st(.0135,.0125,np.hypot(X_,Z_-1.818))); [NU.ecrit(c,q,X_-x,Z_-1.817,t,.022,'24365c') for t,x in(('激',-.034),('怒',.034))]
def fumees(b): NU.lunettes_fumees(b,TETE,z=1.7340,o=.0385,rx=.0360,rz=.0235)
def peindre_fumees(c): X_,Z_=TETE.local(c); v=c.M('verre'); NU.peindre_verres(c,v,Z_,X_,z=1.7340,rz=.0235,haut=T('tissu2'),bas=T('tissu2',2.2,2.0,2.2))
def pompons(b):   # deux pompons sur ressort, qui penchent chacun de leur cote
    serre_tete(b)
    for s,(x,y,z) in((1,(.104,-.004,2.030)),(-1,(-.122,.004,2.000))):
        o=V((.046*s,HY-.012,1.892)); p=V((x,HY-.012+y,z)); u=X; v=Y; b.tube('ressort',[o.lerp(p,i/20)+(u*math.cos(i*1.9)+v*math.sin(i*1.9))*.010 for i in range(21)],[(.0034,.0034)]*21,HD,n=4); NU.ponpon(b,'laine',p,.040,HD,n=10,m=7)
def peindre_laine(c,n): s=c.M(n); q=noise(c.pos,95,6); c.mix(s,T('tissu1',.65),.60*st(.46,.74,q)); c.mix(s,T('tissu1',1.6),.45*st(.5,.25,q)); c.glow[s]=.15
def peindre_pompons(c): c.tissu('serre'); peindre_laine(c,'laine')
def capuche_peluche(b):   # la tete de Ponpon, portee en capuche : le visage sort par la gueule
    R=[]; n=23
    for z,a,f,k,g in((1.985,.030,.034,.036,0),(1.968,.088,.092,.096,0),(1.930,.122,.128,.136,0),(1.885,.136,.146,.152,0),(1.850,.139,.150,.156,22),(1.800,.140,.150,.157,42),(1.745,.139,.148,.155,49),(1.690,.133,.144,.150,52),(1.640,.126,.140,.144,58),(1.606,.120,.138,.140,66)):
        r=[V((a*sp(math.sin(t),2.15),HY-(f if math.cos(t)>0 else k)*sp(math.cos(t),2.15),z)) for t in(math.radians(g+(360-2*g)*j/(n-1)) for j in range(n))]
        if not g: r[-1]=r[0].copy()
        R.append(r)
    b.loft('poil',R+[[V((p.x*.80,HY+(p.y-HY)*.80,p.z+.004)) for p in R[-1]]],HD,caps=(1,0),closed=False)
    B=[r[-1] for r in R[:3:-1]]+[V((-.030,HY-.150,1.864)),V((.030,HY-.150,1.864))]+[r[0] for r in R[4:]]; b.tube('levre',B,[(.012,.015)]*len(B),HD,n=6)   # la levre de la gueule
    q=lambda x,z,f:V((x,HY-f*(1-abs(x/.139)**2.15)**(1/2.15),z))
    for s in(-1,1):
        c=q(.060*s,1.905,.142); n_=V((.34*s,-1,.34)).normalized(); disc(b,'bouton',c,n_,((-.008,.025),(.006,.025),(.013,.018),(.015,.006)),HD,m=11)
        NU.oreille_peluche(b,(.098*s,HY+.004,1.945),[(.160*s,HY,1.975),(.205*s,HY-.006,1.920),(.212*s,HY-.010,1.845)] if s>0 else [(-.135,HY,2.000),(-.190,HY-.004,2.000),(-.232,HY-.008,1.940)],.033,r=.034,e=.016)
    b.ball('bouton',q(0,1.884,.158),.014,HD,n=8,m=4,sq=(1.2,.8,.8)); NU.ponpon(b,'laine',(.010,HY,2.022),.034,HD)
def peindre_capuche(c):
    p=c.M('poil'); X_,Z_=TETE.local(c); q=noise(c.pos*np.array([1,1,.32]),120,4); c.mix(p,T('tissu1',.62),.42*st(.48,.72,q)); c.mix(p,T('tissu1',1.45),.42*st(.50,.28,q)); o=p&(np.abs(X_)>.142); c.mix(o,T('tissu1',.55),.70*st(.12,.07,np.abs((np.abs(X_)*14+Z_*4)%1-.5))); c.glow[p]=.16
    s=c.M('laine'); q=noise(c.pos,95,6); c.mix(s,T('tissu2',.65),.65*st(.46,.74,q)); c.mix(s,T('tissu2',1.6),.5*st(.5,.25,q)); c.mix(c.M('bouton'),'8a7a96',.7*st(.35,.95,c.nz-.4*c.ny))
P.PLAFOND['chapeau-mascotte']=1900   # c'est une tete entiere : simplifiee davantage, ses pompons deviennent des des

# ================= Basse-cour et Cie =================
import menagerie as N
def charlotte(b): N.charlotte(b,a=.102+EL*.5,c=.120)
def peindre_charlotte(c): c.tissu('toile','elastique',pli=.12); k=c.M('toile'); a=np.arctan2(c.x,-(c.y-HY))*3.2; v=c.z*38; c.mix(k,'fff2f6',.9*st(.24,.17,np.hypot(((a+.5*(np.floor(v)%2))%1)-.5,(v%1)-.5))); c.glow[k]=.2
def cloche(b): N.cloche(b,p=(.006,HY+.004,1.846),k=1.0)
def peindre_cloche(c): k=c.M('argent'); c.mix(k,T('tissu1',1.4),.45*st(.3,.95,c.nz)); c.mix(k,T('tissu1',.55),.40*st(.55,.8,np.sin(c.ang*4+c.z*20)*.5+.5))
def scooter(b): N.casque_scooter(b,a=.112+EL,c=.131)
def peindre_scooter(c): k=c.M('coque'); X_,Z_=TETE.local(c); c.mix(k,T('tissu2'),.96*(np.abs(np.abs(X_)-.024)<.0105)*(Z_>1.76)); c.mix(k,T('tissu1',1.5),.35*st(.5,.95,c.nz)); c.glow[k]=.12
def feutre_ramier(b): N.feutre(b,'feutre','galon','plume')
def peindre_ramier(c): c.tissu('feutre','galon',pli=.08); f=c.M('feutre'); c.mix(f,T('tissu1',1.45),.35*st(.45,.95,c.nz)); q=c.M('plume'); c.mix(q,'3a4256',.8*st(1.915,1.935,c.z))
def serre_tete(b): b.loft('serre',[[V((r*sp(math.cos(t),2.2),HY-.012+o,1.770+r*1.52*sp(math.sin(t),2.2))) for t in(math.pi*i/16 for i in range(17))] for o,r in((-.010,.0955+EL*.5),(-.008,.1030+EL*.5),(.008,.1030+EL*.5),(.010,.0955+EL*.5))],HD,caps=(0,0),closed=False)
def cornes(b): serre_tete(b); N.cornes(b,base=(.046,HY-.012,1.896),k=.92)
def peindre_cornes(c): h=c.M('corne'); X_,Z_=TETE.local(c); s=np.hypot(c.y-HY+.012,Z_-1.896); c.mix(h,T('tissu1',.62),.75*(np.abs((s*62)%1-.5)<.17)); c.mix(h,T('tissu1',1.6),.5*st(.14,.24,s)); c.tissu('serre')
def fleur(b): serre_tete(b); N.fleur_cactus(b,(.040,HY-.014,1.922),k=1.10,d=(.34,-.42,1))
def peindre_fleur(c): p=c.M('petale'); X_,Z_=TETE.local(c); r=np.hypot(X_-.044,(c.y-HY+.02)/TETE.big); c.mix(p,T('tissu1',1.7),.7*st(.035,.012,r)); c.mix(p,T('tissu1',.6),.5*st(.055,.095,r)); c.glow[c.M('petale','coeur')]=.35; c.tissu('serre')
BASE_T=((.040,HY-.014,1.900),(.054,HY-.030,1.972),(.062,HY-.036,2.022))
def tentacules(b): serre_tete(b); N.tentacules(b,'chair',base=BASE_T,r=.0315,lid=.30,q=(.14,-1,.0))
def peindre_tentacules(c): x,y,z=BASE_T[-1]; p=V((x*TETE.big,HY+(y-.010-HY)*TETE.big,1.66+(z+.010-1.66)*TETE.big-TETE.low)); N.regard(c,p,(.14,-1,.0),.0300,iris='2f8a5a',ri=.60,rp=.36,dx=.06,lueur=.5); s=c.M('chair'); c.mix(s,T('tissu1',.65),.55*st(.55,.72,noise(c.pos,44,61))); c.glow[s]=.25; c.tissu('serre')

# --- la troupe des robots, la plante et le coprin (machines.py, chars/)
def feuille(b):   # Hortense : une grande feuille en capeline, sa tige enroulee
    n=28
    def f(t,k,d): a=1-.20*max(0,math.cos(t))**8-.10*max(0,-math.cos(t))**6; x=.182*k*math.sin(t)*a; y=HY-.004-.196*k*math.cos(t)*a; return V((x,y,1.918+d-.052*k*k-.024*math.cos(t)*k+.010*k*k*math.sin(3*t)-.10*x*x*8*k))
    for pid,L in(('feuille',((1.0,-.004),(.99,.005),(.80,.018),(.55,.026),(.28,.031),(.02,.034))),('dessous',((1.0,-.004),(.78,.004),(.52,.010)))): b.loft(pid,[[f(2*math.pi*i/n,k,d) for i in range(n)] for k,d in L],HD,caps=(0,1 if pid=='feuille' else 0))
    b.loft('dessous',[ring((0,HY,z),a,c,20) for z,a,c in((1.812,.090+EL*.6,.112),(1.814,.0965+EL*.6,.1185),(1.836,.0965+EL*.6,.1185),(1.900,.088,.106))],HD,caps=(0,0)); b.tube('tige',lisse([V((0,HY+.010,1.940)),V((.010,HY+.030,1.985)),V((.040,HY+.030,2.005)),V((.052,HY+.016,1.985)),V((.036,HY+.008,1.972))],9),[(.013,.013),(.010,.010),(.0085,.0085),(.0075,.0075),(.007,.007),(.006,.006),(.005,.005),(.004,.004),(.002,.002)],HD,n=6,up=Y)
def peindre_feuille(c):
    q=c.M('feuille','dessous'); X_,Z_=TETE.local(c); y=(c.y-HY)/TETE.big; a=np.arctan2(X_,-(y-.004)); c.mix(q,T('tissu2'),.70*st(.10,.04,np.abs(((a*9/np.pi)%1)-.5))*st(.04,.10,np.hypot(X_,y))); c.mix(c.M('feuille'),T('tissu2'),.65*st(.66,.72,noise(c.pos,46,31))); c.mix(c.M('dessous'),T('tissu2'),.35); c.glow[q]=.18
def coprin_(b): coprin.heaume(b,1.822,.80); coprin.plumet(b,1.822,.80); b.loft('lame',[ring((0,HY,z),a,c,20) for z,a,c in((1.800,.090+EL*.6,.112),(1.802,.0965+EL*.6,.1185),(1.840,.0965+EL*.6,.1185))],HD,caps=(0,0))
def peindre_coprin(c):
    X_,Z_=TETE.local(c); k=c.M('chapeau','meche'); c.mix(k,T('tissu1',.66),.45*st(.55,.80,noise(c.pos*np.array([1,1,.4]),34,41))); c.mix(k,T('tissu1',.70),.55*st(2.02,2.08,Z_)); c.mix(k,T('tissu2',2.2),.50*st(1.875,1.825,Z_-.04*c.n1)); c.mix(c.M('meche'),T('tissu1',.6),.5*st(.2,-.5,c.nz)); c.mix(c.M('encre'),T('tissu2',2.6),.5*st(.5,.95,c.nz)); c.glow[k]=.14
def jugulaire(b,pid='sangle',z=1.842): b.loft(pid,[ring((0,HY,q),a,c,20) for q,a,c in((z-.030,.090+EL*.6,.112),(z-.028,.0965+EL*.6,.1185),(z,.0965+EL*.6,.1185),(z+.002,.088+EL*.6,.110))],HD,caps=(0,0))
def grille_pain(b):   # Firmin : le grille-pain et ses deux tartines
    jugulaire(b); i=len(b.v); y=HY-.002; MA.caisson(b,'chrome',[(1.838,.104,.092,y),(1.842,.117,.104,y),(1.858,.119,.106,y),(1.862,.112,.099,y)],HD,n=20,e=3.6,caps=(0,0)); MA.caisson(b,'tole',[(1.858,.106,.093,y),(1.864,.114,.101,y),(1.905,.116,.103,y),(1.945,.110,.097,y),(1.962,.094,.081,y),(1.967,.074,.062,y)],HD,n=20,e=3.2,caps=(0,1))
    [b.box('noir',(0,y+q,1.967),(.062,.0125,.003),HD) for q in(-.026,.026)]; MA.tartines(b,(0,y,1.955),HD,k=1.0,h=(.056,.040)); b.box('chrome',(.118,y,1.915),(.004,.006,.030),HD,bev=.2); b.box('noir',(.130,y,1.930),(.013,.017,.0075),HD,bev=.25); disc(b,'noir',(-.060,y-.103,1.880),(0,-1,0),((-.004,.013),(.007,.012),(.009,.004)),HD,m=10); b.box('chrome',(.022,y-.103,1.880),(.040,.004,.0045),HD,bev=.3); H.pencher(b,i,Rx(-3)@Ry(-6),(0,.0,.0))
def peindre_grille_pain(c): c.tissu('sangle'); q=c.M('tole'); c.mix(q,T('tissu1',1.35),.35*st(.5,.95,c.nz)); p=c.M('pain'); c.mix(p,'a8682c',.7*st(.48,.72,noise(c.pos,40,3))); c.glow[c.M('tole','pain')]=.12
def capot(b):   # Toner : la vitre et son capot ouvert, une feuille coincee
    jugulaire(b); i=len(b.v); y=HY-.004; MA.caisson(b,'gris',[(1.846,.104,.100,y),(1.850,.114,.110,y),(1.890,.117,.113,y),(1.894,.128,.120,y),(1.920,.130,.122,y),(1.926,.122,.114,y)],HD,n=20,e=5,caps=(0,1)); b.box('vitre',(0,y,1.9275),(.098,.090,.0025),HD,bev=.04); b.box('noir',(-.104,y-.122,1.908),(.010,.004,.0045),HD,bev=.2); [b.box('touche',(.050+.020*k,y-.122,1.908),(.0070,.0045,.0060),HD,bev=.2) for k in range(3)]
    d=V((0,-.80,.60)).normalized(); n_=V((0,.60,.80)).normalized(); o=V((0,y+.112,1.936)); b.box('tole',o+d*.112+n_*.009,(.128,.118,.0095),HD,ax=X,ay=d,az=n_,bev=.10); b.box('papier',o+d*.112-n_*.0025,(.106,.096,.0025),HD,ax=X,ay=d,az=n_,bev=.03); [MA.rotule(b,'noir',(.070*s,y+.118,1.932),.011,.016,HD,'C',X,8) for s in(-1,1)]
    MA.papiers(b,(.030,y-.070,1.940),(.35,-1,-.02),HD,'papier',l=.050,n=5,k=.80,pli=.012); MA.boulette(b,'papier',(-.052,y-.030,1.950),.024,HD)
def peindre_capot(c):
    c.tissu('sangle'); X_,Z_=TETE.local(c); t=c.M('tole'); c.mix(t,T('tissu1',1.3),.3*st(.5,.95,c.nz)); g=c.M('gris'); [c.mix(g,k,.95*(np.abs(Z_-1.904+.0068*i)<.0030)*(np.abs(X_)>.118)) for i,k in enumerate(('2fb4e0','e0409a','f4c832'))]; v=c.M('vitre'); c.mix(v,'eafff0',.7*st(.30,.05,np.abs(X_+(c.y-HY)*.5-.02)/.06)); p=c.M('papier'); c.mix(p,'5a5a64',.6*(np.abs(((c.y-HY)*60)%1-.5)<.11)*(np.abs(X_)<.080)); c.glow[p]=.2
def tuyau(b):   # Amedee : le haut-de-forme en tuyau de poele
    i=len(b.v); n=22; b.loft('tole',[[V((a*math.sin(t),HY-c*math.cos(t),1.842+z+.016*abs(math.sin(t))**2*(a>.12))) for t in(2*math.pi*k/n for k in range(n))] for a,c,z in((.090+EL*.6,.112,-.012),(.0965+EL*.6,.1185,-.010),(.0970+EL*.6,.1190,-.002),(.148,.172,-.004),(.150,.174,.003),(.098+EL*.6,.120,.008),(.094,.108,.040))],HD,caps=(0,0)); g=lambda z,r:[V((r*math.sin(t),HY-r*1.06*math.cos(t),1.842+z)) for t in(2*math.pi*k/n for k in range(n))]
    b.loft('tole',[g(.006,.103),g(.060,.099),g(.150,.097),g(.168,.099)],HD,caps=(0,0)); b.loft('laiton',[g(.160,.094),g(.164,.110),g(.188,.120),g(.198,.117),g(.196,.096),g(.166,.090)],HD,caps=(0,0)); b.loft('suie',[g(.172,.092),g(.173,.005)],HD,caps=(0,1)); b.loft('ruban',[g(z,r) for z,r in((.022,.098),(.023,.1065),(.056,.1050),(.057,.096))],HD,caps=(0,0)); MA.rivets(b,'laiton',[(V((.098*math.sin(t),HY-.104*math.cos(t),1.842+.135)),(math.sin(t),-math.cos(t),0)) for t in(2*math.pi*(k+.5)/10 for k in range(10))],.0062,HD); MA.cadran(b,(.0,HY-.112,1.882),(0,-1,.06),.0185,HD,'laiton','cadran','C',12); H.pencher(b,i,Rx(-3)@Ry(5),(0,0,0))
def peindre_tuyau(c): c.tissu('ruban'); t=c.M('tole'); c.mix(t,T('tissu1',2.2),.35*st(.5,.95,c.nz)); X_,Z_=TETE.local(c); q=c.M('cadran'); c.mix(q,'2a2420',.9*(np.abs(X_*.8+(Z_-1.884)*.5)<.0018)); c.mix(q,'d8382e',.9*(np.hypot(X_,Z_-1.884)<.004)); c.glow[q]=.3
def calot_(b): planton.calot(b,(-.010,HY+.004,1.866),1.42,'toile','laiton',(-3,-5))
def peindre_calot(c): c.tissu('toile'); k=c.M('toile'); X_,Z_=TETE.local(c); c.mix(k,T('tissu2'),.9*(np.abs(Z_-1.896-1.3*((c.y-HY)/TETE.big)**2+.16*X_)<.0030)); q=c.M('laiton'); c.mix(q,'8a4a28',.5*st(.5,.75,c.n1))
def casque_antenne(b):   # coque de robot : oreillettes, antenne, gyrophare
    couronne(b,TETE,'coque',[(1.9185,.010,0),(1.914,.020,0),(1.902,.024,0),(1.882,.0235,0),(1.858,.0215,0),(1.832,.0200,34),(1.800,.0190,56),(1.772,.0180,66)],n=25)
    [disc(b,'cache',((.098+EL)*s,HY+.004,1.752),(s,0,0),((-.010,.036),(.012,.038),(.022,.033),(.024,.012)),HD,m=14) for s in(-1,1)]; MA.antenne(b,(.124+EL,HY+.004,1.762),.165,HD,'acier','boule',(.10,.05),.0042); disc(b,'acier',(-.122-EL,HY+.004,1.752),(-1,0,0),((0,.014),(.006,.012),(.008,.004)),HD,m=8); MA.gyrophare(b,(0,HY+.006,1.936),HD,'acier','gyro',.92)
def peindre_casque_antenne(c): k=c.M('coque'); X_,Z_=TETE.local(c); c.mix(k,T('tissu1',1.4),.4*st(.4,.95,c.nz)); c.mix(k,T('tissu2'),.95*(np.abs(np.abs(X_)-.052)<.0070)*(Z_>1.80)); g=c.M('gyro'); c.mix(g,'fff0b0',.6*st(.5,.95,c.nz))

# ================= yokai =================
import rancune as RA
def cercle(k,z,n=18): return [V((k*math.sin(t),HY-k*1.08*math.cos(t),z)) for t in(2*math.pi*i/n for i in range(n))]
def coupelle(b):   # le kappa : une coupelle pleine d'eau, et la couronne de meches autour
    H_=1.886; b.loft('coupe',[cercle(k,H_+z) for k,z in((.060,-.018),(.090,-.008),(.108,.018),(.113,.022),(.111,.028),(.103,.021),(.082,.002),(.02,-.004))],HD,caps=(1,1)); b.loft('eau',[cercle(k,H_+z) for k,z in((.1025,.0205),(.084,.0290),(.050,.0360),(.004,.0385))],HD,caps=(0,1))
    for i in range(19):
        a=2*math.pi*(i+.5)/19; av=math.cos(a); L=(.092+.026*((i*7)%5)/4)*(.40 if av>.45 else 1.15 if av<-.2 else .95); f,q,k=TETE.tour(1.84); r=lambda e:V(((q+e)*math.sin(a),HY-((f if av>0 else k)+e)*math.cos(a),0)); t=V((math.cos(a),math.sin(a),0)); s=1 if i%2 else -1
        b.tube('crin',[V((.080*math.sin(a),HY-.088*math.cos(a),H_-.006)),r(.012)+Z*(H_-.022),r(.019+.003*(i%2))+Z*(H_-.022-L*.55)+t*.005,r(.020+.012*(i%2))+Z*(H_-.022-L)+t*.011*s],[(.017,.008),(.023,.009),(.018,.008),(.002,.002)],HD,n=5,up=t.cross(Z))
def peindre_coupelle(c):
    m=c.mix; X_,Z_=TETE.local(c); y=(c.y-HY)/TETE.big; w=c.M('eau'); r=np.hypot(X_,y/1.08); m(w,'d8f8ff',.75*st(.010,.002,np.abs(r-.060-.004*np.sin(np.arctan2(X_,y)*3)))); m(w,'2a94c8',.5*st(.080,.102,r)); m(w,'ffffff',.9*np.exp(-((X_+.030)/.016)**2-((y+.045)/.010)**2)); c.glow[w]=.85
    q=c.M('coupe'); m(q,T('tissu2'),.9*(np.abs(r-.101)<.0055)*(c.nz<.3)); m(q,T('tissu1',.80),.4*st(.5,.8,c.n2)); c.glow[q]=.3; k=c.M('crin'); m(k,T('tissu2',1.8),.35*st(.5,.8,c.n3)); c.hd|=k
def masque_cornu(b):   # Dame Rancune : visage de bois laque, cornes et crocs, noue derriere la tete
    n0=len(b.v); RA.masque(b); 
    for i in range(n0,len(b.v)): x,y,z=b.v[i]; b.v[i]=(x*1.055,HY-.004+(y-HY)*1.05,1.66+(z-1.66)*1.03)
    f=lambda t,z:(lambda q:V(((q[1]+.016+EL)*sp(math.sin(t),2.2),HY-(q[2]+.018)*sp(math.cos(t),2.2),z)))(TETE.tour(z)); ruban(b,'lien',[f(math.radians(a),1.775) for a in range(82,279,14)],HD,.0095,.003,dehors=lambda p:V((p.x,p.y-HY,0)))
    c=f(math.pi,1.775)+Y*.008; b.ball('lien',c,.014,HD,n=7,m=4)
    for s in(-1,1): b.tube('lien',[c,c+V((.034*s,.012,.020)),c+V((.044*s,.010,-.008)),c+V((.006*s,.004,-.004))],[(.005,.008)]*4,HD,n=4,up=Y); b.tube('lien',[c,c+V((.016*s,.014,-.040)),c+V((.026*s,.006,-.092))],[(.004,.007),(.004,.009),(.003,.010)],HD,n=4,up=Y)
def peindre_masque(c):
    m=c.mix; X_,Z_=TETE.local(c); X_=X_/1.055; Z_=1.66+(Z_-1.66)/1.03; A_=np.abs(X_); f=c.M('masque'); g=lambda u,v:np.exp(-u*u-v*v); O_X,O_Z=RA.OX,RA.OZ; b=lambda *k:T('tissu1',*k); c.hd|=f; c.glow[f]=.52
    m(f,b(.82,.76,.62),.40*st(.52,.80,noise(c.pos,60,3))); m(f,b(.90,.70,.62),.38*g((A_-.060)/.020,(Z_-1.716)/.016)); m(f,b(.52,.40,.35),.62*g((A_-O_X)/.028,(Z_-O_Z-.001)/.0150)); l=b(.45,.32,.30); m(f,l,.55*st(.0030,.0008,np.abs(A_-.0235-(1.735-Z_)*.62))*(Z_<1.735)*(Z_>1.700)); m(f,l,.60*g(A_/.0030,(Z_-1.802)/.020)); m(f,l,.45*st(.0018,.0006,np.abs(Z_-1.8150-.006*np.cos(A_*60)))*(A_<.05)); m(f,l,.40*st(.0018,.0006,np.abs(Z_-1.8270-.006*np.cos(A_*55)))*(A_<.044))
    o=RA.oeil_(A_,Z_); m(f,'1a0e10',st(-.0036,-.0018,o)*st(.0262,.0238,np.abs(A_-O_X))); m(f,'e8b02c',st(.0,.0012,o)); q=np.hypot(A_-O_X+.002,(Z_-O_Z)); m(f,'fff0a0',.7*st(.013,.006,q)*(o>.001)); m(f,'120808',st(.0052,.0040,q)); c.glow[f&(o>.0005)]=.95
    b_=RA.bouche(A_,Z_); m(f,'a81c22',.92*st(-.0062,-.0040,b_)*(A_<.068)); m(f,'2a0608',st(.0002,.0022,b_)); c.glow[f&(b_>.0015)]=.18; m(f,'17121a',.80*g((A_-.036)/.015,(Z_-1.8480)/.0055)*st(.40,.60,.5+.5*np.sin(X_*900)*.4+.2))
    k=c.M('corne'); m(k,T('tissu2',.55),.6*st(1.95,1.87,c.z)); m(k,T('tissu2',1.5),.55*st(.4,.95,c.nz)); m(k,T('tissu2',.48),.5*st(.65,.95,np.sin(c.z*330)*.5+.5)); c.glow[k]=.30; k=c.M('croc'); m(k,'fff0b8',.5*st(.2,.9,-c.ny)); c.glow[k]=.45
PARA=[(1.812,.232),(1.835,.236),(1.90,.216),(1.98,.176),(2.06,.124),(2.13,.068),(2.165,.040)]; PR=lambda z:float(np.interp(z,[q[0] for q in PARA],[q[1] for q in PARA])); PO=V((0,HY-.158,1.955)); PQ,PRO=(0,-1,.30),.066; PN=10
def parapluie(b):   # Pepin : un parapluie de papier huile en guise de chapeau, son oeil grand ouvert
    n=PN*4; T_=[2*math.pi*j/n for j in range(n)]
    def bord(t,z,d=0): q=abs(math.sin(t*PN/2)); r=PR(z)*(1-.10*q*sst(2.15,1.85,z))+d; return V((r*math.sin(t),HY-r*math.cos(t),z))
    b.loft('papier',[[bord(t,z)+Z*(.022*abs(math.sin(t*PN/2)) if i==0 else 0) for t in T_] for i,(z,_) in enumerate(PARA)],HD,caps=(0,0)); T2=T_[::2]; b.loft('dessous',[[bord(t,z,-.006)+Z*(.022*abs(math.sin(t*PN/2)) if i==0 else 0) for t in T2] for i,z in enumerate((1.815,1.91,2.02))],HD,caps=(0,1))
    for i in range(PN): t=2*math.pi*i/PN; b.tube('bois',[bord(t,1.838)-Z*.012,bord(t,1.806,.004)-Z*.012],[(.0070,.0070),(.0055,.0055)],HD,n=4,up=X)
    b.loft('coiffe',[[V((r*(1+(.10 if j%2 else 0))*math.sin(t),HY-r*(1+(.10 if j%2 else 0))*math.cos(t),z+(.010 if j%2 else 0)*(z<2.12))) for j,t in enumerate(2*math.pi*i/16 for i in range(16))] for z,r in((2.106,.090),(2.113,.092),(2.150,.054),(2.172,.026),(2.192,.022),(2.194,.010))],HD,caps=(0,1)); b.tube('bois',[(0,HY,2.185),(0,HY,2.240),(0,HY,2.258)],[(.011,.011),(.010,.010),(.004,.004)],HD,n=7,up=X)
    N.oeil(b,tuple(PO),PQ,PRO,lid=.74,bas=.62,tilt=0,cotes=(1,),n=18)
    for s in(-1,1): b.tube('lien',[(.092*s,HY+.004,1.835),((.104+EL)*s,HY-.010,1.745),(.078*s,HY-.030,1.655),(.022*s,HY-.060,1.612)],[(.004,.009)]*4,HD,n=4,up=Y)
    b.ball('lien',(0,HY-.066,1.608),.012,HD,n=7,m=4)
def peindre_parapluie(c):
    m=c.mix; X_,Z_=TETE.local(c); big=TETE.big; p=c.M('papier'); a=np.arctan2(c.x,-(c.y-HY)); q=np.abs(((a*PN/(2*np.pi)+.5)%1)-.5)*2*np.pi/PN*np.hypot(c.x,c.y-HY); m(p,T('tissu1',.55),.35*st(.5,.8,noise(c.pos,22,4))); m(p,T('tissu1',1.45),.4*st(.55,.85,noise(c.pos*np.array([1,1,.3]),40,6))); m(p,T('tissu2',.9),.85*st(.0048,.0026,q)); m(p,'f4e6c4',.92*st(.0085,.0070,np.abs(Z_-1.862))); m(p,'f4e6c4',.92*st(.0035,.0022,np.abs(Z_-1.884))); c.glow[p]=.22; c.glow[c.M('paup')]=.45; c.hd|=p
    r=V((0,HY+(PO.y-HY)*big,1.66+(PO.z-1.66)*big-TETE.low)); N.regard(c,r,PQ,PRO*big,iris='c8862a',ri=.60,rp=.30,lueur=.55,cotes=(1,)); k=c.M('oeil'); m(k,'c83a34',.35*st(.10,.03,np.abs(noise(np.stack([c.x,c.z,0*c.x],1),70,8)-.5))*st(.044,.058,np.hypot(c.x,c.z-r.z))); m(c.M('paup'),T('tissu1',.7),.4*st(.4,.8,c.n2)); m(c.M('coiffe'),T('tissu2',1.6),.35*st(.5,.9,c.nz))
def a_epingles(b):   # Madame Etirette : coiffure haute a coques, laquee, epingles, peigne et fleurs
    couronne(b,TETE,'hair',[(1.892,.022,0),(1.864,.0235,0),(1.842,.0235,6),(1.822,.0220,26),(1.800,.0200,48),(1.770,.0170+EL,68),(1.742,.0130+EL,80),(1.716,.0110+EL,94),(1.690,.0100,108),(1.668,.0070,120),(1.660,-.004,122)],n=21)
    o=lambda c,r,n=10,m=6:b.loft('hair',[[V(c)+V((r[0]*math.sin(math.pi*i/m)*math.sin(t),-r[1]*math.sin(math.pi*i/m)*math.cos(t),-r[2]*math.cos(math.pi*i/m))) for t in(2*math.pi*j/n for j in range(n))] for i in range(m+1)],HD)
    o((0,HY-.030,1.892),(.080,.070,.048),12); o((0,HY+.092,1.742),(.066,.062,.072)); o((0,HY+.036,1.958),(.098,.054,.046),12)
    for s in(-1,1): o(((.092+EL)*s,HY+.006,1.792),(.038,.078,.060))
    b.tube('noeud',[(0,HY+.030,1.895),(0,HY+.030,1.930)],[(.058,.052)]*2,HD,n=12,up=X)
    for s in(-1,1): d=V((.92*s,-.18,.34)).normalized(); p=V((.040*s,HY+.024,1.950)); b.tube('or_',[p,p+d*.150],[(.0030,.0030),(.0042,.0042)],HD,n=5,up=Y); b.ball('noeud',p+d*.156,.0125,HD,n=8,m=5)
    b.loft('or_',[[V((x,HY-.074-.004*k+.03*(x/.05)**2,1.925+z*k)) for x,z in((-.048,.0),(.048,.0),(.040,.024),(.0,.034),(-.040,.024))] for k in(0,1)],HD); b.box('or_',(0,HY-.080,1.934),(.044,.005,.015),HD,bev=.3); c=V((-.112-EL,HY-.050,1.838))
    for i,(dx,dz) in enumerate(((0,0),(-.010,-.026),(.012,-.022))):
        q=c+V((dx,-.010*i,dz)); b.loft('fleur',[[q+X*r*math.cos(t)*.75+Z*r*math.sin(t)-Y*u for j in range(10) for t in[2*math.pi*j/10] for r in[k*(1 if j%2 else .62)]] for k,u in((.004,-.004),(.021,.004),(.020,.008),(.004,.006))],HD); b.ball('or_',q-Y*.009,.0055,HD,n=6,m=3)
    for i in range(3): p=c+V((-.012+.012*i,-.012,-.044)); b.tube('or_',[p+Z*.012,p-Z*(.034+.012*(i%2))],[(.0016,.0016)]*2,HD,n=4,up=X); b.ball('noeud',p-Z*(.040+.012*(i%2)),.0070,HD,n=6,m=4)
def peindre_epingles(c): X_,Z_=TETE.local(c); h=c.M('hair'); c.mix(h,T('cheveux',2.0),.60*st(.52,.95,np.sin(Z_*52+X_*6)*.25+c.nz*.55+.25)); c.mix(h,T('cheveux',.5),.5*st(.45,.2,c.n3)); p=c.M('or_'); c.mix(p,'fff0b0',.6*st(.5,.95,c.nz)); w=c.M('noeud'); c.mix(w,T('tissu1',1.6),.6*st(.5,.9,c.nz)); c.glow[w]=.35; f=c.M('fleur'); c.mix(f,'e87898',.6*st(.9,.2,c.n2)); c.glow[f]=.4

HM=H.PIECES; FM=_femme['PIECES']; HT=lambda *k:H.tasse(*k)['tasse']
def d_ici(n): return (FM if ELLE else HM).get(n)   # deja faite pour ce corps
def reprise(n,autre): return d_ici(n) or autre
MATS_C=dict(feutre=C1,galon=C2)
PIECES={k:v for k,v in {
 'coiffure-crantee':d_ici('coiffure-crantee'),
 'coiffure-carre':d_ici('coiffure-carre'),
 'coiffure-courte':d_ici('coiffure-courte'),
 'coiffure-banane':coiffure('Banane gominée','eddie',banane,H.peindre_banane),
 'coiffure-bataille':None if ELLE else coiffure('Courte en bataille','juno',P.courte,sous=SOUS),
 'coiffure-raie':coiffure('Raie sur le côté','marlow',H.courte) if ELLE else None,
 'coiffure-gominee':coiffure('Plaquée, raie au milieu','anselme',gominee,peindre_gominee),
 'coiffure-chignon':coiffure('Chignon bas','victoria',P.chignon if ELLE else chignon,P.peindre_lisse,sous=[SOMMET,(1.9105,.0042,0),(1.903,.0045,0)] if ELLE else None),
 'coiffure-chignon-haut':coiffure('Chignon haut','goro',chignon_haut,peindre_chignon_haut,tissus=('a3241f','2a2a2a'),noeud=C1),
 'coiffure-bouclee':reprise('coiffure-bouclee',coiffure('Bouclée','kevin',H.bouclee,H.peindre_bouclee)),
 'coiffure-frisee':reprise('coiffure-frisee',coiffure('Frisée','juno',P.frisee,P.peindre_frisee,False,grandie=True)),
 'coiffure-tresses':coiffure('Dreadlocks','lenny',dreadlocks,H.peindre_tresses,False),
 'coiffure-frange':coiffure('Carré à frange','monica',frange,peindre_frange,False,('6a45a8','2a2a2a')),
 'coiffure-longue':d_ici('coiffure-longue') if ELLE else coiffure('Mi-longue','johnny',H.longue,None,False,sous=SOUS),
 'coiffure-raide':coiffure('Longue et raide','sunny',raide,peindre_raide,False),
 'coiffure-meches':coiffure('Très longue ondulée','alba',meches,peindre_meches,False),
 'coiffure-nattes':coiffure('Deux tresses','sigrun',nattes,peindre_nattes,False,('e0a83e','2a2a2a'),noeud=C1),
 'coiffure-tresse':coiffure("Tresse sur l'épaule",'melisande',tresse,peindre_tresse,True,('d8a53a','2a2a2a'),noeud=C1),
 'coiffure-criniere':coiffure('Crinière rock','roxy',criniere,peindre_criniere,False,sous=SOUS),
 'coiffure-asymetrique':coiffure("Rasée d'un côté",'nyx',asymetrique,peindre_asymetrique,True,('7a2ae0','2a2a2a')),
 'coiffure-crete':coiffure('Crête','rouille',crete,peindre_crete),
 'coiffure-sauvage':None if ELLE else coiffure('Hirsute','grok',sauvage,peindre_sauvage,False,sous=SOUS[:4]+[(1.857,.0095,0),(1.842,.0088,24),(1.800,.007,53)]),
 'coiffure-degarnie':d_ici('coiffure-degarnie'),
 'coiffure-bigoudis':coiffure('Bigoudis','rogaton',bigoudis,peindre_bigoudis,True,('e88ca0','2a2a2a'),bigoudi=(t1,'plain')),
 'coiffure-electrique':coiffure('Électrique, crâne nu','demesure',electrique,peindre_electrique),
 'coiffure-brushing':coiffure('Brushing immense','reiko',brushing,peindre_brushing,False,sous=SOUS),
 'coiffure-epi':coiffure('Épi du matin','jun',saut_du_lit,peindre_epi),
 'coiffure-rase':coiffure('Crâne rasé','rouille',crane_rase,peindre_ras),
 'chapeau-beret':reprise('chapeau-beret',chapeau('Béret','lucienne',P.beret,P.peindre_beret,('7a2a34','2a2028'),dict(centre=[0,round(TETE_Z(1.844),4),.0279],normale=[round(P.NB.x,4),round(P.NB.z,4),round(-P.NB.y,4)],rayons=[.0985,.0760,.1185]),True,beret=C1)),
 'chapeau-casquette':reprise('chapeau-casquette',chapeau('Casquette','lenny',H.casquette,H.peindre_casquette,('2a4a7a','f0ece0'),HT(1.796,.0920,.1120,.128),toile=C1,visiere=C2,bouton=C2)),
 'chapeau-bandana':chapeau('Bandana','sunny',bandana,peindre_bandana,('b8302a','f4ede0'),P.tasse(1.806,.092,.098,.110,-.17),toile=C1),
 'chapeau-canotier':reprise('chapeau-canotier',chapeau('Canotier','ada',P.canotier,P.peindre_canotier,('dcbc74','2a3f7a'),P.tasse(P.CANOTIER[0],.092,.074,.108,*P.CANOTIER[1:]),True,paille=(t1,'plain'),ruban=C2)),
 'chapeau-feutre':reprise('chapeau-feutre',chapeau('Feutre','marlow',H.feutre,H.peindre_feutre,('5c4636','231a16'),HT(),**MATS_C)),
 'chapeau-haut-de-forme':reprise('chapeau-haut-de-forme',chapeau('Haut-de-forme','ophelia',P.hautdeforme,P.peindre_hautdeforme,('2c3a40','b5522c'),P.tasse(P.HAUTDEFORME[0],.090,.120,.106,*P.HAUTDEFORME[1:]),True,dict(verre=1.3),feutre=C1,ruban=C2,cuir=('5a2f1e','leather'),laiton=LAITON,verre=('a8dce8','glow'))),
 'chapeau-cowboy':reprise('chapeau-cowboy',chapeau('Chapeau de cow-boy','cowboy',H.cowboy,H.peindre_cowboy,('8a5a34','3a2216'),HT(),cuir=C1,galon=C2,boucle=('d8a344','metal'))),
 'chapeau-ouchanka':reprise('chapeau-ouchanka',chapeau('Bonnet de fourrure','katya',P.ouchanka,P.peindre_ouchanka,('57603a','7a6e62'),P.tasse(P.OUCHANKA[0],.091,.125,.111,*P.OUCHANKA[1:]),True,bonnet=C1,fourrure=(t2,'fur'))),
 'chapeau-noel':chapeau('Bonnet de Noël','noel',noel,peindre_noel,('c41c22','f4efe4'),P.tasse(1.778,.100,.170,.116),bonnet=C1,fourrure=(t2,'fur'),houx=('2f7a3a','cloth'),baie=('e02a2a','plain')),
 'chapeau-toque':chapeau('Toque de chef','gaston',toque,peindre_toque,('faf7f0','f0ebe0'),P.tasse(1.786,.099,.170,.118),toque=C1,bande=C2),
 'chapeau-aviateur':chapeau('Casque de cuir','otto',aviateur,peindre_aviateur,('5e3018','e4d2ac'),P.tasse(1.606,.086,.316,.089,.30),cuir=(t1,'leather'),fourrure=(t2,'fur'),sangle=(T('tissu1',.6),'leather'),acier=('a8b0bc','metal'),verre=('9adcf0','glow')),
 'chapeau-tricorne':reprise('chapeau-tricorne',chapeau('Tricorne','rascasse',H.tricorne,H.peindre_tricorne,('2a2730','e0ab3e'),HT(1.808),**MATS_C)),
 'chapeau-plume':chapeau('Chapeau à plume','malo',plume,peindre_plume,('2a2430','f2e8d8'),P.tasse(1.800,.092,.128,.112),feutre=C1,plume=(t2,'hair'),galon=('e0ab3e','metal')),
 'chapeau-phrygien':chapeau('Bonnet phrygien','margot',phrygien,peindre_phrygien,('c2262c','9a1c24'),P.tasse(1.778,.101,.160,.120),bonnet=C1,bord=C2,bleu=('2450a8','plain'),blanc=('f8f4ea','plain'),rouge=('d02a2c','plain')),
 'chapeau-couronne':chapeau('Couronne','rosa',couronne_or,peindre_couronne,('ecb040','ff3d9e'),P.tasse(1.800,.095,.118,.116),couronne=(t1,'metal'),gemme=(t2,'glow'),perle=('fff0f4','plain')),
 'chapeau-viking':chapeau('Casque viking','sigrun',viking,peindre_viking,('8a909a','e0a83e'),P.tasse(1.776,.101,.142,.119),fer=(t1,'metal'),laiton=(t2,'metal')),
 'chapeau-grec':chapeau('Casque grec','dorian',grec,peindre_grec,('b8772a','c8241c'),P.tasse(1.602,.086,.320,.089,.20),bronze=(t1,'metal'),brosse=(t2,'hair'),or_=('e9b64a','metal')),
 'chapeau-romain':chapeau('Casque romain','tibere',romain,peindre_romain,('9a7a44','c8281c'),P.tasse(1.612,.087,.313,.091,.24),bronze=(t1,'metal'),brosse=(t2,'hair'),or_=('e8b444','metal')),
 'chapeau-samourai':chapeau('Casque à croissant','goro',samourai,peindre_samourai,('2a2832','8a1f2a'),P.tasse(1.762,.103,.163,.123,-.33),coque=(t1,'metal'),laque=(t2,'metal'),or_=('ecbc4a','metal')),
 'chapeau-nemes':chapeau('Coiffe rayée','nefret',nemes,peindre_nemes,('2458a0','f0bc48'),P.tasse(1.604,.086,.321,.089,.30),nemes=C1,or_=('e8b444','metal'),rouge=('c23a2a','plain')),
 'chapeau-plumes':chapeau('Coiffe de plumes','itzel',plumes,peindre_plumes,('20a07c','d8382c'),P.tasse(1.796,.095,.122,.116),p1=(t1,'plain'),p2=(t2,'plain'),p3=('2468b8','plain'),or_=OR),
 'chapeau-radio':chapeau('Casque radio','comete',radio,peindre_radio,('d4dce6','d8302c'),P.tasse(1.715,.106,.214,.139),arceau=(t1,'metal'),ecouteur=(t2,'leather'),jaune=('f4c430','plain'),noir=('24262e','plain'),lueur=('6affc8','glow')),
 'chapeau-visiere':chapeau('Visière lumineuse','nyx',visiere,peindre_visiere,('22232c','2ee6ff'),None,monture=(t1,'leather'),verre=(t2,'glow')),
 'chapeau-calotte-vol':chapeau('Calotte de vol fendue','vrac',calotte_vol,peindre_calotte,('f0e8d6','ecb434'),P.tasse(1.776,.100,.142,.118),coque=(t1,'plain'),liser=(t2,'plain'),acier=('9aa4b4','metal'),lampe=('7af0ff','glow')),
 'chapeau-casque-desert':chapeau('Casque à visière relevée','grabuge',casque_desert,peindre_casque_desert,('d6b47c','b04e24'),P.tasse(1.776,.102,.142,.120,nuque=(1.668,.104,.126)),coque=(t1,'plain'),coque2=(T('tissu1',.84),'plain'),rouille=(t2,'plain'),joint=('24221f','leather'),acier=('8c9298','metal'),visiere=('ff9a2c','plain')),
 'chapeau-bandeau-pois':chapeau('Bandeau à pois noué','broutille',bandeau,peindre_bandeau,('f0c23c','c0392b'),P.tasse(1.800,.093,.140,.111),toile=C1),
 'chapeau-coiffe':chapeau('Coiffe amidonnée','suaire',lambda b:M.coiffe(b,recul=.012,lien=True),peindre_coiffe,('efece2','2b2a35'),P.tasse(1.836,.086,.088,.104),coiffe=C1,noeud=C1),
 'chapeau-paille-fleurie':chapeau('Chapeau de paille fleuri','compost',paille_fleurie,peindre_paille,('d9b45e','7a3a2c'),P.tasse(1.812,.088,.086,.108),uvk=dict(tige=.5,feuille=.8,fleur=.9),paille=(t1,'wood'),galon=C2,tige=('5c8a3a','plain'),feuille=('6fa040','plain'),fleur=('e2473c','plain')),
 'chapeau-passoire':chapeau('Passoire','rogaton',passoire,peindre_passoire,('b2b8bc','8a9094'),P.tasse(1.812,.092,.116,.112),acier=(t1,'metal')),
 'chapeau-lunettes-labo':chapeau('Lunettes de laboratoire','demesure',lunettes_labo,peindre_lunettes_labo,('8a5a2c','a8e87a'),None,cercle=(t1,'metal'),verre=(t2,'glow'),sangle=('2c2018','leather')),
 'chapeau-ombrelle':chapeau('Ombrelle plantée','canape',ombrelle,peindre_ombrelle,('f0607c','fbe8b0'),None,ombrelle=C1,pique=('d8b070','wood'),plaie=('6a2a34','plain')),
 'chapeau-champignons':chapeau('Champignons','girolle',champignons,peindre_champi,('ec8f2a','4fd8d0'),None,uvk=dict(lame=.4,pied=.5),chapeau=(t1,'plain'),bleu=(t2,'glow'),lame=('f6dca0','glow'),pied=('f0e4c4','plain')),
 'chapeau-charlotte':chapeau('Charlotte de douche','barbotin',charlotte,peindre_charlotte,('f29ab8','d9527e'),P.tasse(1.800,.097,.150,.114),toile=C1,elastique=C2),
 'chapeau-cornes':chapeau('Cornes de chèvre','cabriole',cornes,peindre_cornes,('8a7458','2a2028'),None,uvk=dict(serre=.7),corne=(t1,'plain'),serre=C2),
 'chapeau-cloche':chapeau("Cloche d'argent",'thermidor',cloche,peindre_cloche,('c2c8d2','e6b84a'),P.tasse(1.836,.092,.100,.096,-.07),argent=(t1,'metal'),bouton=(t2,'metal')),
 'chapeau-fleur-cactus':chapeau('Fleur de cactus','piquant',fleur,peindre_fleur,('f0428a','4f8f4c'),None,uvk=dict(serre=.7),petale=(t1,'plain'),coeur=('ffd23a','plain'),serre=C2),
 'chapeau-detective':chapeau('Feutre à plume de pigeon','ramier',feutre_ramier,peindre_ramier,('3f4454','7a2430'),P.tasse(1.818,.089,.088,.107),feutre=C1,galon=C2,plume=('d8dce6','plain')),
 'chapeau-scooter':chapeau('Casque de scooter','cagouille',scooter,peindre_scooter,('d8382e','fbf6ea'),P.tasse(1.760,.100,.158,.118),uvk=dict(sangle=.4),coque=(t1,'plain'),bande_=(t2,'plain'),joint=('2a2024','leather'),sangle=('2a2024','leather')),
 'chapeau-tentacules':chapeau("Tentacules d'escargot",'cagouille',tentacules,peindre_tentacules,('c8b878','d8382e'),None,uvk=dict(oeil=1.6,serre=.7),chair=(t1,'plain'),oeil=('fff6e0','plain'),paup=(T('tissu1',.9),'plain'),serre=C2),
 'chapeau-feuille':chapeau('Capeline en feuille','hortense',feuille,peindre_feuille,('c8dc74','8a2444'),P.tasse(1.812,.090,.082,.110),uvk=dict(tige=.6),feuille=(t1,'plain'),dessous=(T('tissu1',.85),'plain'),tige=('7fae52','plain')),
 'chapeau-coprin':chapeau('Heaume de coprin','coprin',coprin_,peindre_coprin,('f4ecd8','1c1824'),P.tasse(1.800,.092,.150,.112),uvk=dict(meche=.7,encre=.6,lame=.5,herbe=.5),chapeau=(t1,'plain'),meche=(T('tissu1',.94),'plain'),encre=(t2,'plain'),lame=('4a3f4e','plain'),herbe=('7fae52','plain')),
 'chapeau-grille-pain':chapeau('Grille-pain','firmin',grille_pain,peindre_grille_pain,('8fd0bc','5a4a3a'),P.tasse(1.812,.090,.100,.110),uvk=dict(noir=.5),tole=(t1,'plain'),sangle=(t2,'leather'),chrome=('c4ccd6','metal'),noir=('2c2c34','plain'),pain=('e8bc78','plain'),croute=('9a5a28','plain')),
 'chapeau-capot':chapeau('Vitre et capot ouvert','toner',capot,peindre_capot,('ded6c4','8a9098'),P.tasse(1.812,.090,.098,.110),uvk=dict(noir=.5,touche=.5),tole=(t1,'plain'),gris=(t2,'plain'),sangle=('24242c','leather'),vitre=('6fd0a0','glow'),papier=('fbf8ee','plain'),noir=('2c2c34','plain'),touche=('f0f0ea','plain')),
 'chapeau-tuyau':chapeau('Tuyau de poêle','soupape',tuyau,peindre_tuyau,('3a3d48','8a2a34'),P.tasse(1.832,.090,.110,.108),uvk=dict(suie=.4,cadran=1.6,laiton=.8),tole=(t1,'metal'),ruban=C2,laiton=('e0aa48','metal'),suie=('15141a','plain'),cadran=('fbf3dc','plain')),
 'chapeau-calot':chapeau('Calot de planton','planton',calot_,peindre_calot,('4f5a3c','c8382e'),P.tasse(1.846,.082,.064,.103,-.052,-.087),toile=C1,laiton=LAITON),
 'chapeau-antenne':chapeau('Casque à antenne','brutus',casque_antenne,peindre_casque_antenne,('e8b33a','2c3440'),P.tasse(1.776,.088,.134,.103),uvk=dict(boule=.6,gyro=.7),coque=(t1,'plain'),cache=(t2,'plain'),acier=('b8c0cc','metal'),boule=('d8382e','plain'),gyro=('ff9a2a','glow')),
 'chapeau-hachimaki':chapeau('Bandeau de chef noué','wasabi',hachimaki,peindre_hachimaki,('f7f4ec','d0342a'),P.tasse(1.788,.090,.150,.108),toile=C1),
 'chapeau-lunettes-fumees':chapeau('Grandes lunettes fumées','reiko',fumees,peindre_fumees,('e9b84a','3a2048'),None,uvk=dict(verre=2.),or_=(t1,'metal'),verre=(t2,'plain')),
 'chapeau-pompons':chapeau('Pompons à ressort','ponpon',pompons,peindre_pompons,('ffc93c','2a2028'),None,uvk=dict(serre=.7,ressort=.5),laine=(t1,'fur'),ressort=('b8c0cc','metal'),serre=C2),
 'chapeau-mascotte':chapeau('Capuche de mascotte','ponpon',capuche_peluche,peindre_capuche,('74c9a9','ffc93c'),P.tasse(1.606,.086,.316,.089,.30),uvk=dict(bouton=.7,laine=.7),poil=(t1,'fur'),laine=(t2,'fur'),levre=('f7ecd0','fur'),bouton=('241c28','plain')),
 'coiffure-epingles':coiffure('Coques et épingles','etirette',a_epingles,peindre_epingles,False,('d8303c','2a2a2a'),sous=SOUS,noeud=(t1,'plain'),fleur=('f8d8e0','plain'),or_=('e2b04a','metal')),
 'chapeau-coupelle':chapeau('Coupelle pleine','glouglou',coupelle,peindre_coupelle,('e9e2cc','2f4a86'),P.tasse(1.800,.090,.110,.106),uvk=dict(eau=.9,crin=.7),coupe=(t1,'plain'),eau=('4fc8ec','glow'),crin=('2c2a30','hair')),
 'chapeau-masque-cornu':chapeau('Masque à cornes','rancune',masque_cornu,peindre_masque,('f3eddf','d39a2c'),None,uvk=dict(masque=3.4,croc=1.1,noir=.4,lien=.5,corne=.9),masque=(t1,'plain'),corne=(t2,'metal'),croc=('e0ac3a','metal'),noir=('0c0a10','plain'),lien=('a81c22','cloth')),
 'chapeau-parapluie':chapeau('Parapluie qui regarde','pepin',parapluie,peindre_parapluie,('cf4a28','2a2430'),P.tasse(1.806,.090,.125,.106),uvk=dict(oeil=1.7,dessous=.4,bois=.7,lien=.6,paup=1.1),papier=C1,dessous=(T('tissu1',.42),'cloth'),coiffe=C2,bois=('b98a50','wood'),oeil=('f8f2e0','plain'),paup=(T('tissu1',1.15),'cloth'),lien=('e8d8a8','cloth')),
}.items() if v}
P.PLAFOND.update({'chapeau-masque-cornu':3000,'chapeau-parapluie':1700,'chapeau-coupelle':1300,'coiffure-epingles':1900})
NEUVES=[n for n in PIECES if not d_ici(n)]   # sans nom demande, on ne refait que celles d'ici
P.PIECES={**(FM if ELLE else HM),**PIECES}
def lancer():
    noms=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for n in noms or NEUVES: P.ranger({n:P.fabriquer(n)},list(PIECES))
if __name__=='__main__': lancer()
