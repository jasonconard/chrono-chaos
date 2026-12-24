from tetes import *
META=dict(name='Kévin Octet',era='Années 90',role='Informaticien du 61e étage',weapon='raygun',color='2f9c8a')
K=Skel(shx=.176,hip=.078,knee=.106,ank=.126,hand=.98,scale=.98)
STANCE=dict(hz=-.045,slean=8,hyaw=6,hroll=-3,sroll=3,look=(-5,1,5),fL=(.18,-.10,0,-4,0),fR=(.18,.10,0,4,0))
MATS=dict(skin=('f2c4a4','skin'),face=('f2c4a4','skin'),cil=('2c1a12','plain'),sourcil=('8a4a22','hair'),hair=('9c5426','hair'),chemise=('f3eec4','cloth'),col=('f8f4d4','cloth'),cravate=('1f8a7a','cloth'),pant=('7c6648','cloth'),ceint=('3a2416','leather'),chaussette=('f6f4ee','cloth'),shoe=('241f20','leather'),sole=('121012','plain'),monture=('17161a','plain'),ruban_=('f8f6ee','cloth'),stylo=('2348b4','plain'),stylor=('c8302c','plain'),blanc=('f2f0ea','plain'),badge=('f4f4f0','plain'),souris=('ded6c0','plain'),cable=('bcb49c','plain'),montre=('26262c','plain'),acier=('b8bcc4','metal'))
UVK=dict(face=5.,cil=.4,sourcil=1.5,monture=.8,badge=2.6,souris=1.6,cravate=1.5,cable=.5,sole=.5,blanc=.6,stylo=.6,stylor=.6,montre=1.4,hair=1.0)
F=Tete(rows=[(1.618,.077,.020,.0),(1.624,.091,.032,.02),(1.643,.0955,.046,.05),(1.672,.0935,.0600,.075),(1.702,.0920,.0705,.090),(1.732,.0905,.0785,.096),(1.760,.0890,.0815,.100),(1.788,.0925,.0820,.102),(1.826,.090,.082,.102),(1.866,.072,.069,.088),(1.896,.036,.034,.050)],
    big=1.08,low=.010,oreilles=1.06,cou=1.02,ox=.0362,oz=1.7430,ow=.0222,oh=.0128,cap=.0108,ob=.0136,tilt=.0002,ri=.86,iris=('14301c','3f7a48','9acb7c'),blanc='f7f4f0',ombreoeil='bca49c',fard='c08a76',fa=.30,fh=.010,trait='2c1a12',tl=.60,aile=0,cils=0,pli=.6,
    bz=1.7790,bo=.0370,bl=.0200,bt=.0030,barc=.0048,binc=-.0014,basym=.0026,bc='8a4a22',bv=.0036,mz=1.6625,mw=.0270,mc=10.5,ms=.0024,lu=.0028,ll=.0052,lq=.2,lip='c8705e',reflet='eeb0a0',ra=.35,trl='5e2a22',tm=.0009,
    nw=1.60,nd=.0165,nz=1.7065,nl=.0330,nb=.0015,narine=.7,creux=.0085,joue=.0060,jz=1.706,arc=.0025,lv=.0016,mt=.0060,
    teint='f6ccae',ta=.88,rose='e8705c',ra_=.32,ombre='b87058',clair='ffe8d4',lum=.44,barbe=('b88058',.22),cerne=.38,sillon=.26)
T=[(.88,.10,.09,.004),(.93,.152,.118,.003),(1.03,.142,.108,.0),(1.10,.134,.102,-.002),(1.20,.144,.108,-.002),(1.31,.164,.118,.0),(1.41,.174,.120,.010),(1.480,.162,.104,.016),(1.532,.096,.080,.011),(1.560,.064,.066,.0)]
BAD,SOU=[],[]
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T[2:],[(1.54,'chemise'),(9,'chemise')],n=18)
    pantalon(b,'pant',[(1.034,.142,.108,.0),(.985,.150,.112,.002),(.935,.165,.116,.004),(.885,.175,.116,.004)],((.042,.850),(.0,.847),(-.036,.850)),
        [(.835,.091,.107,.003),(.780,.088,.102,.002),(.70,.082,.095,.0),(.62,.076,.088,-.002),(.53,.071,.083,-.006),(.46,.067,.078,.0),(.36,.068,.081,.006),(.285,.066,.079,.006),(.240,.069,.082,.005),(.244,.048,.058,.004)],h=8)
    jambe(b,'chaussette',[(.30,.036,.046,.006),(.22,.0365,.0455,.004),(.205,.041,.050,.004),(.175,.0385,.0465,.002),(.10,.040,.048,.0)]); soulier(b,'shoe','sole',k=.98,L=1.16,top=.104,p=.012,talon=.012)
    b.belt('ceint',1.040,.143,.110,h=.014,y=-.0005,n=20,th=.008); b.box('acier',(0,-.120,1.040),(.018,.006,.016),wT); D=draper(b)
    b.arm('chemise',[(-.07,.045,.042),(-.035,.078,.074),(.02,.086,.082),(.10,.084,.080),(.175,.088,.083),(.205,.090,.085),(.204,.062,.058)],caps=(1,0),n=12)
    b.arm('skin',[(.17,.050,.047),(.235,.046,.042),(.275,.045,.042),(.34,.049,.043),(.42,.043,.036),(.50,.034,.028),(.53,.034,.027)],n=10); b.hand('skin',fat=.98)
    b.arm('montre',[(.462,.032,.027),(.463,.0425,.0360),(.490,.0415,.0350),(.491,.031,.026)],side='L')
    # col, cravate trop courte
    for x in(-1,1): b.plate('col',[(.004*x,-.090,1.548),(.048*x,-.072,1.578),(.076*x,-.082,1.532),(.042*x,-.112,1.500)][::x],.008,(.3*x,-1,.4),CH)
    b.loft('col',[ring((0,y,z),r,r*1.05,14) for z,r,y in((1.545,.066,.002),(1.546,.074,.002),(1.578,.0675,-.004),(1.580,.058,-.004))],{'chest':.6,'neck':.4},caps=(0,0))
    b.box('cravate',(0,-.104,1.536),(.019,.013,.017),CH,taper=.8); q=[D((0,-.3,z),.008) for z in(1.520,1.46,1.39,1.32,1.265,1.235)]; b.tube('cravate',q,[(.013,.006),(.021,.005),(.028,.005),(.035,.005),(.038,.005),(.003,.002)],wT,n=6,up=Y,e=3)
    b.box('acier',D((0,-.3,1.375),.016),(.034,.003,.005),wT)
    # poche a stylos, badge
    p=D((.090,-.25,1.330),.004); n=V((.42,-1,.05)).normalized(); u=n.cross(Z).normalized(); u=u if u.x>0 else -u; v=n.cross(u).normalized(); v=v if v.z>0 else -v
    b.box('col',p,(.036,.006,.040),CH,ax=u,ay=n,az=v,bev=.1); b.box('blanc',p+n*.005+v*.028,(.031,.005,.020),CH,ax=u,ay=n,az=v,bev=.12)
    for o,m_,h in((-.020,'stylo',.036),(-.006,'stylor',.044),(.008,'monture',.034),(.021,'stylo',.040)): b.tube(m_,[p+n*.004+u*o+v*.030,p+n*.004+u*o+v*(.036+h)],[(.0052,.0052),(.0046,.0046)],CH,n=6,up=n); b.box(m_,p+n*.012+u*o+v*.046,(.0022,.0022,.017),CH,ax=u,ay=n,az=v)
    p=D((-.100,-.25,1.300),.008); n=V((-.42,-1,.05)).normalized(); u=n.cross(Z).normalized(); u=u if u.x>0 else -u; v=n.cross(u).normalized(); v=v if v.z>0 else -v
    b.box('acier',p+v*.050,(.007,.005,.011),CH,ax=u,ay=n,az=v); b.box('badge',p,(.031,.0035,.042),CH,ax=u,ay=n,az=v,bev=.08); BAD[:]=[tuple(p),tuple(u),tuple(v)]
    # souris d'ordinateur qui pend de la poche
    h=poids_pantalon(b); from mathutils.bvhtree import BVHTree; t_=BVHTree.FromPolygons([V(v) for v in b.v],b.f); d_=lambda x,z,o:V((x,t_.ray_cast(V((x,-1,z)),Y)[0].y-o,z)); c=d_(-.122,.715,.020); b.tube('cable',lisse([d_(-.112,.950,-.008),d_(-.116,.952,.012),d_(-.130,.915,.010),d_(-.116,.850,.008),d_(-.126,.795,.010),c+Z*.042],14),.0042,h,n=5,up=X)
    n=V((-.25,-1,0)).normalized(); u=n.cross(Z).normalized(); b.loft('souris',[ring(c+Z*z+n*o,a,d,10,u,n) for z,a,d,o in((-.047,.014,.006,0),(-.040,.027,.013,.001),(-.012,.032,.018,.003),(.020,.030,.016,.002),(.040,.024,.010,.0),(.046,.012,.005,0))],h); SOU[:]=[tuple(c),tuple(u),tuple(n)]
    # tete
    F.visage(b); couronne(b,F,'hair',[(1.892,.020,0),(1.880,.021,0),(1.862,.0195,0),(1.842,.0175,12),(1.822,.0160,40),(1.800,.0150,58),(1.770,.0100,66),(1.742,.0080,72),(1.728,.0090,92),(1.700,.0085,104),(1.676,.0070,114),(1.670,-.004,116)],n=23)
    b.loft('hair',[[V((a*math.sin(2*math.pi*j/12),HY+.004-c_*math.cos(2*math.pi*j/12),z)) for j in range(12)] for a,c_,z in((.070,.080,1.878),(.066,.076,1.892),(.050,.058,1.908),(.026,.032,1.918),(.002,.003,1.920))],HD)
    f=lambda t,z,o:(lambda q:V(((q[1]+o)*sp(math.sin(t),2.25),HY-(q[0]+o)*sp(math.cos(t),2.25),z)))(F.tour(z))
    for a,z0,z1,r,k in((-56,1.832,1.782,.017,-4),(-38,1.846,1.796,.018,-10),(-20,1.852,1.800,.019,-8),(-2,1.854,1.793,.020,10),(17,1.852,1.803,.019,9),(35,1.846,1.792,.018,10),(54,1.834,1.784,.017,5)):
        t=math.radians(a); t2=math.radians(a+k); b.tube('hair',[f(t,z0,.010),f(lerp(t,t2,.4),lerp(z0,z1,.5),.014),f(t2,z1,.006)],[(r,.010),(r*.85,.008),(.002,.002)],HD,n=6,up=Z)
    for d,l,r in(((-.45,.45,1),.066,.015),((.10,.75,1),.084,.016),((.55,.35,1),.060,.014),((-.05,.1,1),.058,.015)): q=V((.012*d[0],HY+.050,1.898)); d=V(d).normalized(); b.tube('hair',[q-d*.012,q+d*l*.55,q+d*l+V((0,.012,-.004))],[(r,r*.7),(r*.8,r*.5),(.0015,.0015)],HD,n=5,up=X)
    # enormes lunettes rafistolees au ruban
    yl=lambda x:HY-.1085+x*x*5.2; W,H=.0300,.0245; zc=F.oz-.002
    for s in(-1,1):
        q=[V((s*(.0365+W*sp(math.cos(t),3.2)),yl(.0365+W*sp(math.cos(t),3.2)),zc+H*sp(math.sin(t),3.2))) for t in(2*math.pi*(i+.5)/16 for i in range(16))]; R=[]
        for i,p in enumerate(q): o=(p-V((s*.0365,p.y,zc))).normalized(); R.append([p+o*a+Y*d for a,d in((-.0026,-.003),(.0034,-.003),(.0034,.003),(-.0026,.003))])
        b.loft('monture',R+[list(R[0])],HD,caps=(0,0)); b.tube('monture',[(s*.0665,yl(.0665),zc+.012),(s*.0850,HY-.062,zc+.012),(s*.0880,HY-.010,zc+.010),(s*.0880,HY+.018,zc-.002)],[(.0028,.0042)]*4,HD,n=4,up=X)
    b.tube('monture',[(-.0085,yl(.008),zc+.006),(0,yl(0)-.002,zc+.009),(.0085,yl(.008),zc+.006)],[(.0036,.0036)]*3,HD,n=5,up=Y); b.box('ruban_',(0,yl(0)-.001,zc+.0085),(.0062,.0066,.0076),HD,bev=.25)
    F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y; uni(c,MATS,'chemise','col','cravate','pant')
    for i,(a,e) in enumerate(((.040,1.7095),(.0475,1.7125),(.0335,1.7125),(.0440,1.7045),(.0535,1.7075),(.0290,1.7070),(.0125,1.7220))): m(fv,'b8683e',.60*st(.0014,.0008,np.hypot(A_-a-.0012*np.sign(X_)*(i%2),Z_-e)))
    zz=Z_-F.mz-F.mc*(X_**2-F.mw**2*.42); m(fv&(zz<-.0004)&(zz>-.0062)&(np.abs(X_)<.0062),'fbf8f0'); m(fv&(zz<-.0004)&(zz>-.0066)&((np.abs(X_)<.0005)|(np.abs(np.abs(X_)-.0064)<.0004)|(np.abs(zz+.0064)<.0004)&(np.abs(X_)<.0064)),'8a4a3c',.8)   # dents du bonheur
    k=c.M('chemise'); q=np.where(ax>.178,c.tarm,z); g=np.where(ax>.178,np.arctan2((ax-.176)*s2+(z-1.445)*s2,.012-y)*.085,x); m(k,'7a9cc4',.55*(np.abs((q*38)%1-.5)<.07)); m(k,'7a9cc4',.55*(np.abs((g*38)%1-.5)<.07))
    t=c.M('cravate'); I=["01000010","00100100","01111110","11011011","11111111","10111101","10100101","01100110"]; s=np.array([[int(q) for q in r] for r in I]); u=x*150+4; w=((1.500-z)*150)%12; ok=t&(u>=0)&(u<8)&(w<8)&(z<1.50); m(ok&(s[np.clip(w.astype(int),0,7),np.clip(u.astype(int),0,7)]>0),'f6e04a')   # petits envahisseurs
    b=c.M('badge'); P,U_,V_=(np.array(q) for q in BAD); q=c.pos-P; u=q@U_; v=q@V_; f=c.ny<-.4; m(b&f&(v>.026),'c8302c'); m(b&f&(np.hypot(u,(v-.005)*.85)<.0115),'f2c4a4'); m(b&f&(v>.008)&(np.hypot(u,(v-.008)*.9)<.0125),'9c5426'); m(b&f&(np.abs(v-.0055)<.0016)&(np.abs(u)<.009),'17161a'); [m(b&f&(np.abs(v-h)<.0022)&(np.abs(u)<l),'5a5f6c') for h,l in((-.018,.022),(-.026,.015))]; c.glow[b]=.3
    s=c.M('souris'); P,U_,N_=(np.array(q) for q in SOU); q=c.pos-P; u=q@U_; v=q[:,2]; f=(q@N_)>0; m(s&f&((np.abs(u)<.0013)&(v>.004)|(np.abs(v-.004)<.0014)),'6a6452'); m(s&f&(np.abs(u)<.004)&(np.abs(v-.022)<.008),'6a6452'); c.glow[s]=.25
    w=c.M('montre'); a=c.tarm; u=y-.012; h=w&(x>.3)&(c.nx*s2+c.nz*s2>.6)&(np.abs(u)<.017); m(h&(a<.470),'9ad0a0'); m(h&(a>.474)&(np.abs((a*160)%1-.5)<.30)&(np.abs((u*140)%1-.5)<.30),'c8ccd4')
    p=c.M('pant'); m(p,'5a4830',.45*(np.abs(np.arctan2(ax-.115,-y))<.035)*(z<.93)*(y<0)); l=c.M('chaussette'); m(l,'c8302c',.9*(np.abs(z-.196)<.004)); m(l,'2348b4',.9*(np.abs(z-.184)<.004)); c.glow[l]=.25
    h=c.M('hair'); m(h,'d88a4a',.40*st(.55,.8,c.n3)); m(h,'6a3414',.45*st(.45,.2,c.n3))
