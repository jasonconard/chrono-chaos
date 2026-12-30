"""L'onryo au masque de Hannya : une dame qui n'a rien oublie. Kimono ivoire a lys araignees (la fleur des morts), l'ourlet trempe d'encre.
La forme « Fendu » fait partir un eclat du masque et sa corne : dessous, le noir, et un oeil rouge."""
from nuit import *
YOKAI='rancune'
META=dict(name='Dame Rancune',era='Époque de Heian',role='N’a rien oublié, surtout pas vous',weapon='revolver',color='b8262e')
K=Skel(shx=.160,hip=.064,knee=.080,ank=.092,hand=1.0,scale=1.03)
STANCE=dict(hz=-.030,slean=9,hroll=3,sroll=-4,look=(5,8,7),fL=(.11,-.08,0,4,0),fR=(.10,.08,0,8,0))
MATS=dict(skin=('d9d6d8','skin'),masque=('f3eddf','plain'),corne=('d39a2c','metal'),croc=('e0ac3a','metal'),noir=('0c0a10','plain'),oeil=('ff3018','glow'),hair=('121018','hair'),robe=('efe6d2','cloth'),rouge=('a3262a','cloth'),indigo=('26324e','cloth'),juban=('f4eee2','cloth'),obi=('26324e','cloth'),cordon=('b8262e','cloth'),ongle=('2a1a20','plain'))
UVK=dict(masque=4.2,robe=1.4,corne=1.1,croc=1.2,noir=.5,oeil=.7,hair=.62,rouge=.7,indigo=.7,juban=.7,obi=1.4,ongle=.5)
T=[(.93,.150,.124,.008),(1.02,.140,.114,.004),(1.10,.130,.108,-.002),(1.19,.134,.106,-.006),(1.29,.148,.116,-.010),(1.41,.160,.114,-.002),(1.48,.146,.092,.010),(1.525,.086,.070,.010),(1.550,.056,.058,.004)]
J=[(1.06,.158,.134,.002,1),(1.20,.160,.134,-.006,1),(1.30,.174,.140,-.008,2),(1.40,.186,.138,-.001,6),(1.47,.180,.122,.010,14),(1.520,.134,.104,.022,34),(1.548,.106,.096,.030,54)]
# ================= le masque =================
ZL=[(1.606,.018,.100),(1.618,.036,.112),(1.636,.052,.118),(1.660,.066,.117),(1.690,.080,.113),(1.720,.089,.110),(1.755,.093,.107),(1.795,.094,.110),(1.835,.089,.110),(1.872,.074,.098),(1.898,.050,.080)]
W_=lambda z:np.interp(z,[q[0] for q in ZL],[q[1] for q in ZL]); D_=lambda z:np.interp(z,[q[0] for q in ZL],[q[2] for q in ZL])
G_=lambda a,b_:np.exp(-a*a-b_*b_)
haut_=lambda a:1.6890+.012*(a/.060)**2-.004*G_(a/.012,0); bas_=lambda a:1.6460+.0535*(np.minimum(a,.060)/.060)**2.2
def bouche(a,z): return np.where(a<.060,np.minimum(haut_(a)-z,z-bas_(a)),-.02-0*a)
OX,OZ=.0385,1.7600
def oeil_(a,z):
    """>0 dans l'oeil : en amande, le coin du nez plus bas"""
    e=(a-OX)/.0225; return .0098*np.clip(1-np.abs(e)**2.2,0,1)**.7-np.abs(z-OZ-.0045*e)
def relief(x,z):
    a=np.abs(x); m=bouche(a,z); s=1.788+.36*(a-.030)
    return (.0150*G_((a-.040)/.028,(z-s)/.0095)+.0090*G_((a-.012)/.0075,(z-1.795)/.017)-.0050*G_(a/.0045,(z-1.800)/.018)+.0065*G_((a-.034)/.020,(z-1.838)/.016)
        -.0135*G_((a-OX)/.022,(z-OZ)/.0115)+.0060*G_((a-OX)/.012,(z-OZ)/.0075)+.0270*G_(a/.0125,(z-1.7245)/.0130)+.0170*G_(a/.0085,(z-1.7520)/.0230)+.0135*G_((a-.0175)/.0085,(z-1.7190)/.0085)
        +.0200*G_((a-.060)/.0170,(z-1.7230)/.0160)-.0060*G_((a-.066)/.012,(z-1.688)/.014)+.0080*np.exp(-(m/.0058)**2)*(m<.004)-.0300*st(.0,.0075,m)+.0130*G_(a/.019,(z-1.6240)/.0110))
def M_(x,z,d=0):
    w=float(W_(z)); t=min(1,abs(x)/w); return V((x,HY-float(D_(z))*(1-.60*t**2.6)-.004-float(relief(np.array(x),np.array(z)))-d,z))
ECLAT=[]; NX=29; HX=1.660; BIG=1.07
def coupure(z): return .014+.010*math.sin(z*190)+.12*(z-1.80)   # le trait de la fente : du front a la tempe, en zigzag
def masque(b):
    U_=[-1+2*i/(NX-1) for i in range(NX)]; U_=[math.copysign(abs(u)**1.12,u) for u in U_]
    Z_=[1.606,1.612,1.619,1.627,1.636,1.644,1.651,1.658,1.665,1.672,1.679,1.686,1.692,1.698,1.705,1.712,1.719,1.726,1.733,1.741,1.749,1.756,1.763,1.770,1.778,1.786,1.794,1.803,1.813,1.825,1.840,1.856,1.872,1.886,1.898]
    J0=NX//2+2
    def rang(z):
        w=float(W_(z)); X0=[u*w for u in U_]
        if z<1.742: return [M_(x,z) for x in X0]
        q=coupure(z); a=X0[J0]; return [M_(-w+(x+w)*(q+w)/(a+w) if x<=a else w-(w-x)*(w-q)/(w-a),z+(.006*(1 if j%2 else -1)*(z<1.75) if j>J0 else 0)) for j,x in enumerate(X0)]
    P=[rang(z) for z in Z_]; n=NX; I0=next(i for i,z in enumerate(Z_) if z>1.742)
    F=[[i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j] for i in range(len(Z_)-1) for j in range(n-1)]; q=[p for r in P for p in r]
    casse=lambda f:f[0]//n>=I0 and f[0]%n>=J0
    b.part('masque',q,[f for f in F if not casse(f)],HD); n0=len(b.v)
    # l'eclat : l'oeil gauche, la tempe, la corne
    b.part('masque',q,[f for f in F if casse(f)],HD); corne(b,1); ECLAT[:]=[n0,len(b.v)]; corne(b,-1)
    bord=[P[i][0] for i in range(len(Z_))]+[P[-1][j] for j in range(1,n)]+[P[i][-1] for i in range(len(Z_)-2,-1,-1)]
    b.loft('noir',[[p for p in bord],[V((p.x*.94,p.y+.030,1.75+(p.z-1.75)*.96)) for p in bord]],HD,caps=(0,0),closed=False)
    # les dents : une rangee d'or, quatre crocs
    for s in(-1,1):
        for a,l,r,h in((.0062,.0090,.0066,1),(.0186,.0090,.0064,1),(.0318,.0225,.0078,1),(.0440,.0065,.0054,1),(.0062,.0070,.0064,0),(.0182,.0070,.0062,0),(.0300,.0175,.0072,0)):
            z=float(haut_(a) if h else bas_(a)); d=-1 if h else 1; p=M_(a*s,z+.0040*-d); p.y+=.0085; e=V((p.x*.985,p.y-.001,z+d*l)); b.tube('croc',[p,p.lerp(e,.5)-Y*.003,e],[(r,r*.9),(r*.86,r*.8),(r*.16,r*.16)] if l>.012 else [(r,r*.8),(r,r*.75),(r*.84,r*.5)],HD,n=6,up=X)
def corne(b,s):
    P=lisse([V((s*x,y,z)) for x,y,z in((.047,-.108,1.852),(.062,-.140,1.893),(.088,-.150,1.945),(.108,-.132,2.005),(.110,-.098,2.062),(.098,-.070,2.098))],13); b.tube('corne',P,[((.0205*(1-i/12)**.80+.0008)*(1.07 if i%2 else .96),)*2 for i in range(13)],HD,n=9,up=X)
# ================= les cheveux =================
def flotte(v):
    """la chevelure suit la tete, puis le dos, puis le bassin"""
    z=v.z
    if z>1.40: t=sst(1.40,1.68,z); return {'chest':1-t,'head':t}
    if z>1.02: t=sst(1.02,1.36,z); return {'hips':1-t,'chest':t}
    return {'hips':1}
MECHES=[]   # sommet, avancee le long de sa meche (0 a la racine), rythme
def cheveux(b):
    R=[]; n=25
    for z,a,f,k,g,o in((1.945,.030,.030,.034,0,.014),(1.940,.062,.066,.070,0,.012),(1.918,.092,.104,.102,8,.006),(1.890,.106,.116,.122,30,.004),(1.850,.114,.116,.134,58,.004),(1.800,.119,.112,.140,74,.006),(1.740,.121,.110,.142,82,.008),(1.670,.124,.110,.140,90,.014),(1.600,.134,.108,.138,98,.024),(1.520,.156,.104,.140,106,.044),(1.420,.176,.090,.140,116,.066),(1.280,.184,.070,.130,122,.096),(1.120,.188,.060,.122,126,.128),(.950,.188,.050,.110,128,.160),(.780,.170,.040,.092,130,.196)):
        r=[]
        for j in range(n):
            t=math.radians(g+(360-2*g)*j/(n-1)); w=1+(.050 if j%2 else -.030)*sst(1.90,1.40,z); r.append(V((a*w*math.sin(t),HY+o-(f if math.cos(t)>0 else k)*w*math.cos(t),z+(.05*(1 if j%2 else -1) if z<.8 else 0))))
        R.append(r)
    q=[[V((p.x*.86,.03+(p.y-.03)*.80,p.z+.05)) for p in R[-1]],[V((p.x*.80,.03+(p.y-.03)*.76,p.z)) for p in R[-4]]]
    n0=len(b.v)
    b.loft('hair',R+q,flotte,caps=(1,0),closed=False)
    # (la masse aussi remue, de la nuque vers le bas : hauteur, tour de tete)
    MECHES.extend((i,.55*sst(1.50,.80,b.v[i][2]),.5*math.sin(3.1*b.v[i][0]/.1)) for i in range(n0,len(b.v)))
    def suit(n,force):
        """note ou en est chaque sommet le long de la meche qu'on vient de poser"""
        k=len(b.v)-(len(b.v)-suit.n0)//n*n; f=suit.g.random(); MECHES.extend((i,force*((i-k)//((len(b.v)-k)//n))/(n-1),f) for i in range(k,len(b.v))); suit.n0=len(b.v)
    import random; suit.n0=len(b.v); suit.g=random.Random(3)
    # les meches : fines, ondulees, elles partent de la masse et flottent comme sous l'eau
    import random; h=random.Random(7)
    def meche(o,d,L_,r,w,n=11):
        """o depart, d elan (il retombe peu a peu), L_ longueur, w ampleur de l'onde"""
        o,d=V(o),V(d).normalized(); c=d.cross(Z).normalized(); f=h.uniform(0,6.28); q=o.copy(); P=[]; k=h.uniform(6.5,8.5)
        for i in range(n):
            u=i/(n-1); P.append(q+(c*math.sin(f+u*k)+Z*.5*math.cos(f+u*k))*w*u**.8); e=V((d.x*.45,d.y*.6,-1)).lerp(V((d.x*.95,d.y*.8,-.75)),sst(.0,.55,u)).lerp(V((d.x*1.5,d.y*.5,.10)),sst(.55,1.,u)); q=q+e.normalized()*L_/(n-1)
        b.tube('hair',P,[(r*(.8+.4*math.sin(math.pi*min(1,u*1.6)))*(1-u**2.6)+.0008,r*.42*(1-u**2)+.0008) for u in(i/(n-1) for i in range(n))],flotte,n=4,up=Y)
        suit(n,1)
    for s in(-1,1):
        for P,r in((((.092,-.052,1.84),(.122,-.090,1.66),(.128,-.146,1.50),(.108,-.172,1.32),(.120,-.178,1.12),(.098,-.200,.94),(.112,-.214,.80 if s>0 else .90)),.024),(((.100,-.030,1.80),(.142,-.060,1.64),(.150,-.110,1.48),(.140,-.150,1.36),(.150,-.150,1.24),(.138,-.160,1.16)),.018)):
            b.tube('hair',lisse([V((x*s,y,z)) for x,y,z in P],13),[(r*(1-(i/12.2)**2.4),r*.45*(1-(i/12.2)**2)) for i in range(13)],flotte,n=5,up=Y)
            suit(13,.42)
        for o,d,L_,r in(((.080,.020,1.88),(.9,.45,0),1.12,.034),((.092,.050,1.80),(1.1,.5,0),1.04,.036),((.092,.080,1.70),(.9,.8,0),1.20,.038),((.105,.060,1.60),(1.2,.5,0),1.02,.036),((.110,.090,1.48),(.8,.7,0),1.08,.038),((.130,.110,1.36),(1.1,.5,0),.92,.036),((.145,.140,1.20),(.8,.6,0),.90,.036),((.150,.170,1.04),(1.0,.5,0),.74,.034),((.050,.120,1.58),(.5,1,0),1.24,.040),((.060,.170,1.30),(.4,1,0),1.06,.040),((.090,.200,1.08),(.6,.9,0),.86,.036),((.030,.215,.98),(.25,1,0),.74,.036)):
            meche((o[0]*s,o[1],o[2]),((d[0]*h.uniform(.8,1.2))*s,d[1]*h.uniform(.8,1.2),0),L_*h.uniform(.85,1.10),r,.026)
def griffes(b):
    b.hand('skin',fingers=((.018,1.12),(-.010,1.16),(-.037,1.04)),fat=.86); h=b.h
    for u,m in((.018,1.12),(-.010,1.16),(-.037,1.04),(.046,1.10)): b.spikes('ongle',[(h(.112*m,u,.050),h(.082*m,u,.098),.0078)],HN,'B')
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T[1:],[(1.48,'juban'),(9,'skin')],n=16); b.loft('skin',[ring((0,0,1.53),.050,.050,10),ring((0,-.014,1.60),.043,.046,10),ring((0,-.02,1.68),.043,.046,10)],[CH,{'neck':1},HD],caps=(0,0))
    # trois robes l'une sur l'autre, ouvertes de plus en plus : l'indigo, la rouge, l'ivoire et sa traine
    pli=lambda k,m:(lambda i,j,n:(k*math.sin(j*m)*(i/6)**1.6))
    def pan(pid,rows,n,vague,d=0):
        R=[]
        for i,(z,a,c,y,g) in enumerate(rows):
            r=[]; q=(i/(len(rows)-1))**1.7
            for j in range(n): t=math.radians(g+(360-2*g)*j/(n-1)); w=1+vague*1.5*q*math.sin(j*math.pi/2); r.append(V((a*w*sp(math.sin(t),2.2),y-c*w*sp(math.cos(t),2.2)+.10*q*d*max(0,-math.cos(t)),z)))
            R.append([V((r[0].x*.90,r[0].y+.018,r[0].z))]+r+[V((r[-1].x*.90,r[-1].y+.018,r[-1].z))])
        b.loft(pid,R+[[V((p.x*.95,p.y*.95,p.z+.012)) for p in R[-1]],[V((p.x*.90,p.y*.90,p.z+.20)) for p in R[-1]]],wS,caps=(0,0),closed=False)
    b.loft('indigo',[[V((a*(1+v*(1 if j%2 else -1))*math.sin(t),y-c*(1+v*(1 if j%2 else -1))*math.cos(t),z)) for j,t in enumerate(2*math.pi*j/22 for j in range(22))] for z,a,c,y,v in((1.03,.150,.128,.003,0),(.90,.170,.142,.010,0),(.62,.176,.150,.012,.01),(.34,.196,.176,.018,.03),(.135,.232,.216,.024,.05),(.150,.200,.180,.024,.05),(.28,.12,.11,.02,0))],wS,caps=(0,1))
    pan('rouge',[(1.03,.156,.134,.003,2),(.90,.180,.150,.012,5),(.70,.192,.164,.016,10),(.48,.210,.188,.024,17),(.28,.238,.222,.034,25),(.105,.276,.268,.046,33)],25,.045,.5)
    pan('robe',[(1.05,.160,.138,.003,3),(.96,.180,.150,.010,8),(.84,.196,.162,.016,15),(.66,.212,.182,.024,24),(.46,.236,.212,.038,34),(.24,.276,.258,.058,43),(.065,.326,.320,.084,50)],29,.040,1.0)
    b.shell('robe',J,w=wC,n=21); D=draper(b)
    for pid,s,z,l,dx in(('juban',1,.004,.0165,-.022),('juban',-1,.007,.0165,-.022),('rouge',1,.010,.0190,-.006),('rouge',-1,.014,.0190,-.006),('indigo',1,.018,.0215,.014),('indigo',-1,.024,.0215,.014)):
        P=[V((x*s,y,q)) for x,y,q in((0,.130,1.544),(.068,.114,1.554),(.108,.060,1.558),(.116,.000,1.546))]+[plastron(D,x*s,q,z) for x,y,q in((.060+dx,-.4,1.494),(.026+dx,-.4,1.448),(-.004+dx,-.4,1.38),(-.030+dx,-.4,1.29),(-.050+dx,-.4,1.19))]; P=[plastron(D,q.x,q.z,z) if q.y<-.045 else q for q in lisse(P,15)]; ruban(b,pid,P,wT,l,.004,dehors=dehors_col)
    # la ceinture, et ses deux bouts qui pendent devant
    b.belt('obi',1.125,.166,.146,h=.076,y=-.002,n=24,th=.012); b.belt('cordon',1.140,.176,.156,h=.022,y=-.002,n=24,th=.008); b.box('obi',(0,.190,1.150),(.128,.046,.086),wT,bev=.24)
    for s,L_ in((1,.46),(-1,.36)): b.loft('cordon',[[V((.020*s+.030*s*u+x*(.020+.012*u),-.176-.030*math.sin(u*2.4)-.02*u+y*.004,1.125-L_*u)) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))] for u in(0,.25,.5,.75,1)],wC)
    b.ball('cordon',(0,-.176,1.135),.026,wT,n=8,m=4)
    # manches : immenses, doublees de rouge
    b.arm('robe',[(-.08,.046,.036),(-.040,.092,.082),(.02,.100,.092),(.12,.098,.086),(.205,.100,.082)],caps=(1,0),n=12)
    sac=lambda t,h,e,d:[b.K.SH+A*t-U*d+U*h*sp(math.cos(a),3.0)+S*e*sp(math.sin(a),2.4) for a in(2*math.pi*(i+.5)/14 for i in range(14))]
    b.loft('robe',[sac(.165,.078,.060,.002),sac(.215,.190,.072,.092),sac(.25,.238,.068,.142),sac(.36,.252,.068,.156),sac(.478,.246,.074,.156),sac(.476,.232,.062,.156)],b.K.wA,'B',caps=(0,0)); b.loft('rouge',[sac(.466,.236,.064,.156),sac(.492,.240,.070,.156),sac(.490,.214,.050,.156),sac(.33,.15,.030,.09)],b.K.wA,'B',caps=(0,1))
    b.arm('skin',[(.36,.034,.030),(.46,.031,.026),(.51,.028,.022),(.535,.029,.023)],n=9); griffes(b)
    b.leg('skin',[(.36,.044,.050),(.24,.037,.043),(.15,.031,.036),(.09,.032,.038)],n=9); pied_nu(b,'skin',k=.94)
    i0=len(b.v); b.ball('noir',(0,HY+.002,1.765),.1,HD,n=14,m=9,sq=(.82,.92,1.36)); b.ball('oeil',(.040,HY-.080,1.766),.0165,HD,n=10,m=6,sq=(1.25,.75,.82)); masque(b)
    for i in range(i0,len(b.v)): x,y,z=b.v[i]; b.v[i]=(x*BIG,HY+(y-HY)*BIG,1.66+(z-1.66)*BIG-.008)
    cheveux(b)
def fini(o):
    o.shape_key_add(name='Basis'); k=o.shape_key_add(name='Fendu')
    for i in range(*ECLAT): p=o.data.vertices[i].co; k.data[i].co=V((p.x*.05+.02,HY+.02+(p.y-HY)*.05,1.78+(p.z-1.78)*.05))
    k.value=0
def lys(c,m0,u0,v0,P_=.27,k=1.):
    """lys araignee de profil : petales retrousses en couronne, longues etamines dressees, tige nue ; en quinconce"""
    I=np.flatnonzero(m0); u,v=u0[I],v0[I]; r=np.floor(v/P_); a=u/P_+.5*(r%2); i=np.floor(a); e=np.where((i+r)%2>0,1.,-1.); x=(a-i-.5)*P_*e/k; y=(v/P_-r-.60)*P_/k; C={}
    def trait(P,w0,w1,col):
        d=np.full(len(I),9.); n=len(P)-1
        for j,(p,q) in enumerate(zip(P,P[1:])):
            dx,dy=q[0]-p[0],q[1]-p[1]; t=np.clip(((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy+1e-12),0,1); d=np.minimum(d,np.hypot(x-p[0]-dx*t,y-p[1]-dy*t)-lerp(w0,w1,(j+t)/n))
        o=np.zeros(len(m0)); o[I]=st(.0007,-.0007,d); c.mix(m0,col,o)
    trait([(.012,-.150),(.004,-.08),(0,0)],.0022,.0022,'5c6a3a')
    for g in(-78,-46,-14,18,50,82):   # etamines
        t=math.radians(g); trait([(math.sin(t)*q*.080,math.cos(t)*q*.072+.012*q*q) for q in(0,.35,.7,1)],.0010,.0008,'c8404a'); trait([(math.sin(t)*.080,math.cos(t)*.072+.012),(math.sin(t)*.082,math.cos(t)*.072+.014)],.0026,.0026,'8a1018')
    for g in(-96,-64,-32,0,32,64,96):   # petales
        t=math.radians(g); s_=1 if g>=0 else -1; X0,Y0=math.sin(t)*.036,math.cos(t)*.036; trait([(0,0),(X0*.6,Y0*.75),(X0,Y0),(X0+s_*.012,Y0-.006),(X0+s_*.014,Y0-.018),(X0+s_*.006,Y0-.024)],.0048,.0018,'b81c28'); trait([(0,0),(X0*.6,Y0*.75),(X0,Y0)],.0012,.0008,'e8686a')
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'robe','rouge','indigo','juban','obi','cordon')
    s=c.M('skin'); m(s,'8a90a8',.30*st(.50,.70,noise(c.pos,34,5))); m(s,'5a5a78',.20*st(.05,.0,np.abs(noise(c.pos*np.array([1,1,.5]),40,7)-.5))); m(s&(z>.0)&(z<.05),'4a4658',.4); c.glow[s]=.30
    # le masque : ivoire use, plis d'encre, yeux d'or, rouge de la bouche
    X_=x/BIG; Z_=1.66+(z+.008-1.66)/BIG; A_=np.abs(X_); f=c.M('masque'); g=lambda u,v:np.exp(-u*u-v*v); c.hd|=f; c.glow[f]=.52
    m(f,'c9b48c',.40*st(.52,.80,noise(c.pos,60,3))); m(f,'d8a890',.38*g((A_-.060)/.020,(Z_-1.716)/.016)); m(f,'7a5a50',.62*g((A_-OX)/.028,(Z_-OZ-.001)/.0150)); m(f,'6a4a48',.55*st(.0030,.0008,np.abs(A_-.0235-(1.735-Z_)*.62))*(Z_<1.735)*(Z_>1.700)); m(f,'6a4a48',.60*g(A_/.0030,(Z_-1.802)/.020)); m(f,'6a4a48',.45*st(.0018,.0006,np.abs(Z_-1.8150-.006*np.cos(A_*60)))*(A_<.05)); m(f,'6a4a48',.40*st(.0018,.0006,np.abs(Z_-1.8270-.006*np.cos(A_*55)))*(A_<.044))
    o=oeil_(A_,Z_); m(f,'1a0e10',st(-.0036,-.0018,o)*st(.0262,.0238,np.abs(A_-OX))); m(f,'e8b02c',st(.0,.0012,o)); q=np.hypot(A_-OX+.002,(Z_-OZ)); m(f,'fff0a0',.7*st(.013,.006,q)*(o>.001)); m(f,'120808',st(.0052,.0040,q)); c.glow[f&(o>.0005)]=.95
    b_=bouche(A_,Z_); m(f,'a81c22',.92*st(-.0062,-.0040,b_)*(A_<.068)); m(f,'2a0608',st(.0002,.0022,b_)); c.glow[f&(b_>.0015)]=.18; m(f,'17121a',.80*g((A_-.036)/.015,(Z_-1.8480)/.0055)*st(.40,.60,.5+.5*np.sin(X_*900)*.4+.2))   # deux touches de suie pour sourcils
    for d,w in((X_-coupure_np(Z_),.0011),): m(f&(Z_>1.742),'5a4238',.45*st(w,w*.4,np.abs(d)))
    k=c.M('corne'); m(k,'7a4a12',.6*st(1.93,1.86,z)); m(k,'fbe08a',.55*st(.4,.95,c.nz)); m(k,'6a3e10',.5*st(.65,.95,np.sin(z*330)*.5+.5)); c.glow[k]=.30; k=c.M('croc'); m(k,'fff0b8',.5*st(.2,.9,-c.ny)); c.glow[k]=.45; c.glow[c.M('ongle')]=.1; k=c.M('oeil'); q=np.hypot(X_-.040,(Z_-1.766)); m(k,'fff0c0',st(.0090,.0065,q)); m(k,'200004',st(.0036,.0024,q))
    h=c.M('hair'); q=noise(np.stack([x,y,z*.05],1),120,3); m(h,'4a4c6c',.50*st(.62,.80,q)); m(h,'050408',.6*st(.42,.25,q))
    # la robe : lys araignees, puis l'encre qui monte de l'ourlet et des manches
    r=c.M('robe'); arm=r&(ax>.19)&(z>1.0)&(c.tarm>.05); u=np.where(arm,c.tarm*1.0,c.ang*.205); v=np.where(arm,y*1.0+.42,z); m(r,'d8c8a4',.40*st(.45,.75,c.n1)); lys(c,r&(arm|(z<1.02)),u,v); 0
    e=noise(c.pos*np.array([1,1,.22]),26,11)*.20+noise(c.pos,60,12)*.05; w_=st(.34,.20,z-e+.06)*(~arm)+arm*st(.300,.385,y-e*.4+.05); m(r,'1a1822',.95*w_); m(r&(w_>.05)&(w_<.7),'4a4a62',.5); c.glow[r]=.20
    k=c.M('rouge'); m(k,'e07a4a',.40*(np.abs(((c.ang*20)%1)-.5)<.06)*(z<1)); m(k,'1a1822',.9*st(.26,.10,z-e+.04)); c.glow[k]=.12
    k=c.M('indigo'); q=np.abs(((z*22+.5*np.sin(c.ang*22))%1)-.5); m(k,'7a8ab0',.55*st(.07,.03,q)*(z<1.05)); m(k,'0e0e18',.8*st(.30,.14,z))
    # la ceinture : des vagues
    k=c.M('obi'); q=z/.030; r_=np.floor(q); a=c.ang*.165/.044+.5*(r_%2); R=np.hypot((a%1)-.5,(q%1)*.62); m(k,'8a9cc8',.65*st(.05,.02,np.abs(((R*4.2)%1)-.5))*(R<.52)); c.glow[k]=.22; m(c.M('cordon'),'6a0e14',.5*(np.abs((z*90+x*30)%1-.5)<.14)); c.glow[c.M('juban')]=.35
coupure_np=lambda z:.014+.010*np.sin(z*190)+.12*(z-1.80)
def mine(o,c,t): o.data.shape_keys.key_blocks['Fendu'].value=1 if c=='Rage' else 0
_A=lambda g,d:dict(L=g,R=d)
_BAS=((.40,-.16,1.02),(.25,-.55,-1),(.2,-.9,.4),(.6,.6,-.3)); _GR=((-.36,-.44,1.62),(-.15,-.70,.75),(-.2,-.5,-1),(-1,.3,-.4)); _DEV=((.30,-.52,1.34),(-.05,-1,.15),(0,.1,1),(.9,.2,-.6)); _DED=((-.30,-.50,1.40),(.05,-1,.2),(0,.1,1),(-.9,.2,-.6))
VUES=[({},_A(_BAS,_GR),(1.5,-4.7,1.35),(0,-.02,1.03),58,(760,960),''),({},_A(_BAS,_GR),(-2.2,4.4,1.5),(0,.05,1.03),58,(760,960),''),(dict(look=(0,2,4)),_A(_BAS,_GR),(.34,-1.55,1.80),(0,-.05,1.70),62,(760,960),''),(dict(slean=14,look=(-4,2,-8)),_A(_DEV,_DED),(.42,-1.75,1.78),(0,-.1,1.66),58,(760,960),'Fendu')]
def mine(o,c,t): o.data.shape_keys.key_blocks['Fendu'].value=1 if c=='Crack' and t>.58 else 0

def langue(rig,o):
    """pour le jeu : ou en est chaque sommet le long de sa meche ; il les fait danser (src/app/render/tresses.ts)"""
    MECHES.clear(); b=Body(K); build(b); assert len(b.v)==len(o.data.vertices),(len(b.v),len(o.data.vertices)); assert max((V(b.v[i])-o.data.vertices[i].co).length for i,_u,_f in MECHES)<.02; a=o.data.attributes.new('_MECHE','FLOAT_VECTOR','POINT')
    for i,u,f in MECHES: a.data[i].vector=(u,f,0)
    print('MECHES',len(MECHES),'max',round(max(u for _,u,_f in MECHES),2))
