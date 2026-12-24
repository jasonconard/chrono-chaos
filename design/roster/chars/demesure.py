from manoir import *
META=dict(name='Professeur Démesure',era='Années 60',role='Savant du labo caché, premier à goûter son sérum',weapon='raygun',color='c4d2c8')
K=Skel(shx=.204,hip=.088,knee=.140,ank=.166,hand=1.02,scale=1.04); MORT='mutant'; ALLURE=dict(penche=12,tete=4,bras=1.0,cote=1)
HOLD={k:dict(one=True) for k in('musket','steam','tommy','kalash','laser','acid','crossbow','blunder','umbrella','sten','sawed','blowgun')}   # la main geante ne tient pas une arme : elle pend
STANCE=dict(hz=-.055,slean=8,hroll=-4,sroll=9,hyaw=-6,look=(-6,-2,-10),fL=(.28,-.10,0,12,0),fR=(.24,.12,0,22,0))
MATS=dict(skin=('b2bf96','skin'),face=('b2bf96','skin'),cil=('1a1814','plain'),sourcil=('c8692c','hair'),hair=('c8692c','hair'),blouse=('eceae0','cloth'),revers=('dcdace','cloth'),chemise=('8aa6b4','cloth'),noeud=('5a3a6a','cloth'),pant=('4a4438','cloth'),shoe=('3a2618','leather'),sole=('15100c','plain'),mutant=('86a854','skin'),ongle=('d8cc98','plain'),cercle=('8a5a2c','metal'),verre=('a8e87a','glow'),sangle=('2c2018','leather'),bouton=('b8b4a4','plain'),stylo=('b83228','plain'),tube_=('6ee85a','glow'),verre2=('cfe4dc','plain'))
UVK=dict(face=5.,cil=.4,sourcil=1.4,sole=.5,ongle=.6,verre=.7,stylo=.5,tube_=.6,verre2=.5,mutant=.9)
F=Tete(rows=[(1.612,.080,.022,.0),(1.618,.096,.034,.02),(1.638,.0990,.0480,.05),(1.668,.0940,.0580,.075),(1.700,.0915,.0720,.090),(1.732,.0905,.0815,.098),(1.760,.0900,.0865,.104),(1.788,.0960,.0890,.108),(1.826,.096,.090,.110),(1.866,.084,.080,.098),(1.900,.050,.048,.062),(1.914,.018,.018,.024)],
    big=1.06,low=.006,oreilles=1.12,cou=1.10,ox=.0358,oz=1.7440,ow=.0224,oh=.0140,cap=.0112,ob=.0136,tilt=.0010,ri=.7,iris=('9aa58a','c9d0b4','eef0dc'),blanc='f2ecc4',ombreoeil='a09a88',fard='5c4a5a',fa=.75,fh=.0150,trait='1a1814',tl=.6,aile=0,cils=0,pli=.8,
    bz=1.7815,bo=.0375,bl=.0235,bt=.0030,barc=.0070,binc=.0050,basym=.0036,bc='b85c24',bv=.0044,mz=1.6590,mw=.0290,mc=9.0,ms=.0030,lu=.0030,ll=.0050,lq=.2,lip='7a5a4a',reflet='b0a080',ra=.2,trl='2a1a14',tm=.0010,
    nw=1.75,nd=.0215,nz=1.7030,nl=.0390,nb=.0060,narine=.8,creux=.0115,joue=.0090,jz=1.714,arc=.0044,lv=.0016,mt=.0085,teint='b8c49a',ta=.90,rose='c08a5a',ra_=.30,ombre='6c784a',clair='e4e8be',lum=.42,cerne=.8,sillon=.6,rides=1.0)
T=[(.90,.12,.10,.003),(.955,.160,.120,.003),(1.05,.152,.118,.0),(1.20,.170,.124,-.004),(1.31,.194,.138,-.004),(1.41,.204,.142,.010),(1.485,.184,.122,.018),(1.535,.104,.092,.012),(1.565,.074,.074,.0)]
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T,[(1.03,'pant'),(9,'chemise')],n=16)
    jambe(b,'pant',[(.95,.098,.118,.003),(.86,.096,.112,.002),(.62,.084,.098,-.001),(.53,.080,.093,-.006),(.36,.074,.089,.006),(.20,.068,.082,.004),(.120,.070,.086,.003),(.124,.05,.06,.003)],n=12); soulier(b,'shoe','sole',k=1.10,L=1.18,top=.104,p=.014,talon=.012)
    J=[(.470,.258,.232,.012,16),(.62,.246,.220,.010,13),(.78,.232,.202,.006,11),(.93,.210,.180,.002,9),(1.05,.192,.160,-.001,8),(1.17,.198,.160,-.003,9),(1.29,.218,.166,-.003,15),(1.40,.228,.160,.009,23),(1.49,.200,.134,.018,33),(1.545,.120,.106,.012,48)]
    b.shell('blouse',J,w=wC,n=25,dz=dechire(J,.10,7)); D=draper(b)
    for x in(-1,1): revers(b,'revers',J,[(1.150,.010),(1.22,.045),(1.31,.070),(1.39,.082),(1.412,.050),(1.440,.060),(1.490,.050),(1.530,.030)],wT,x,.008)
    for z in(1.05,.92,.79): b.ball('bouton',D((.050,-.3,z),.003),.0105,wC,n=7,m=3,sq=(1,.6,1))
    p=D((.128,-.24,1.300),.004); n=V((.42,-1,.05)).normalized(); ax=n.cross(Z).normalized(); b.box('revers',p,(.040,.006,.044),wT,ax=ax,ay=n,az=Z,bev=.12)
    for o,h_,q in((-.022,.040,'stylo'),(.0,.046,'cercle')): b.tube(q,[p+ax*o+n*.004+Z*.01,p+ax*o+n*.004+Z*(.03+h_)],[(.0048,.0048)]*2,wT,n=6,up=X)
    # eprouvettes a la ceinture
    h=wS(V((-.13,-.05,.95)))
    for x,y,z in((-.150,-.185,1.00),(-.112,-.200,1.00),(-.074,-.208,1.00)): q=D((x,y,z),.014); b.tube('verre2',[q-Z*.005,q+Z*.058],[(.0125,.0125)]*2,h,n=8,up=X); b.tube('tube_',[q-Z*.062,q-Z*.052,q-Z*.006],[(.004,.004),(.0125,.0125),(.0125,.0125)],h,n=8,up=X); b.tube('cercle',[q-Z*.030,q-Z*.016],[(.0142,.0142)]*2,h,n=8,up=X)
    # bras droit ordinaire, manche gauche eclatee sur un bras enorme
    b.arm('blouse',[(-.08,.052,.048),(-.045,.096,.090),(.02,.106,.100),(.10,.096,.090),(.20,.087,.080),(.275,.085,.078),(.36,.081,.072),(.455,.080,.070),(.453,.056,.048)],side='R',caps=(1,0),n=12); b.arm('chemise',[(.44,.054,.046),(.445,.060,.051),(.488,.058,.049),(.486,.042,.034)],side='R'); b.hand('skin','R',fat=1.02)
    bras_geant(b); n=14; R=[ring(b.K.SH+A*t,a,c,n,U,S,2.0,.5) for t,a,c in((-.09,.060,.056),(-.055,.124,.116),(-.01,.150,.142),(.05,.164,.155),(.085,.168,.158))]; R[-1]=[p+A*(.060*((j*5%7)/6-.45)) for j,p in enumerate(R[-1])]; R.append([b.K.SH+A*(p-b.K.SH).dot(A)*.985+(p-b.K.SH-A*(p-b.K.SH).dot(A))*.93 for p in R[-1]]); b.loft('blouse',R,b.K.wA,'L',caps=(1,0))
    b.loft('chemise',[ring((0,.002,z),r,r*1.04,16) for z,r in((1.545,.076),(1.548,.086),(1.598,.0745),(1.600,.064))],{'chest':.5,'neck':.5},caps=(0,0)); noeud_pap(b,(-.004,-.100,1.550),k=.92,defait=.6)
    # tete : grand front, houppe rousse electrisee sur les cotes, bouc, lunettes de laboratoire
    F.visage(b); couronne(b,F,'hair',[(1.846,.004,112),(1.826,.0100,92),(1.800,.0120,74),(1.770,.0100,70),(1.742,.0080,74),(1.722,.0070,84),(1.704,.0060,104),(1.680,.0050,114),(1.674,-.004,116)],n=19)
    for s in(-1,1):
        for a,z,l in((78,1.812,.085),(92,1.790,.105),(106,1.812,.100),(120,1.780,.105),(136,1.806,.090),(98,1.756,.080),(150,1.776,.080)): t=math.radians(a); f,aa,c_=F.tour(z); p=V((s*aa*sp(math.sin(t),2.25),HY-c_*sp(math.cos(t),2.25),z)); d=V((s*math.sin(t),-math.cos(t),.55+.2*math.sin(a))).normalized(); b.tube('hair',[p-d*.010,p+d*l*.45,p+d*l*.80+Z*.010,p+d*l+Z*.030],[(.022,.016),(.019,.013),(.010,.007),(.001,.001)],HD,n=5,up=Y)
    b.tube('hair',[fc(0,.094,1.636),fc(.002,.110,1.612),fc(.008,.112,1.584),fc(.022,.112,1.566)],[(.018,.010),(.016,.012),(.009,.008),(.001,.001)],HD,n=6,up=X); lunettes_labo(b,z=1.838,o=.004,rx=-16); F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    uni(c,MATS,'blouse','revers','chemise','noeud','pant'); cernes(c,F,X_,Z_,A_,fv,'5a4c50',.7); yeux(c,F,X_,Z_,A_,fv,blanc='f0e6a8',r=(.0022,.0050)); gueule(c,F,X_,Z_,A_,fv,w=.0285,h=.0085,travers=.05,trous=(5,),n=9,dents='eee4bc')
    couture(c,fv,X_,Z_,[(-.070,1.842),(-.040,1.826),(-.004,1.832),(.034,1.822),(.072,1.840)],pas=.0085,l=.0060); couture(c,fv,X_,Z_,[(.052,1.730),(.046,1.706),(.055,1.684)]); moisi(c,c.M('face','skin'),'86965c',.40,28,5)
    g=c.M('mutant'); q=np.arctan2((ax-K.SH.x)*s2+(z-1.445)*s2,.012-y); moisi(c,g,'5f8238',.55,16,9); moisi(c,g,'b4cc7a',.40,30,4); veines(c,g,c.tarm*1.0,q*.10,'5a4680',.65); couture(c,g,c.tarm,q*.13,[(.14,-.02),(.24,.05),(.34,.03),(.42,.09)],w=.0026,pas=.022,l=.015); c.glow[g]=.18
    k=c.M('blouse','revers'); moisi(c,k,'b8b490',.35,14,7); crasse(c,'blouse','pant',z0=.15,z1=.95,col='5a5038',a=.5)
    for x0,z0,r,h in((-.12,1.12,.036,'7ac84a'),(-.09,.99,.022,'7ac84a'),(.13,.80,.045,'6a4a7a'),(-.15,.66,.030,'c8862c')): m(k&(y<0)&(np.hypot(x-x0,(z-z0)*.9)<r*(.55+.9*c.n2)),h,.7)
    couture(c,k&(y>0),x,z,[(.08,1.40),(.0,1.30),(-.05,1.10),(-.02,.95)],w=.0026,pas=.020,l=.014,plaie='b4ac90'); h=c.M('chemise');  v=c.M('verre'); m(v,'eafcc0',.7*st(.2,.9,c.nz)); s=c.M('shoe'); m(s,'7a5636',.4*st(.5,.95,c.nz))
