"""L'employe sans visage (noppera-bo) : un salarie ordinaire, puis plus rien. Son visage est une seconde peau, posee sur la tete lisse : la forme « Visage » la fait apparaitre."""
from nuit import *
YOKAI='personne'; ALLURE=dict(penche=2,tete=4,bras=.85)
META=dict(name='Monsieur Personne',era='Aujourd’hui',role='Employé modèle, que personne ne remet',weapon='revolver',color='5a6480')
K=Skel(shx=.184,hip=.080,knee=.104,ank=.126,hand=1.0,scale=1.0)
STANCE=dict(hz=-.030,slean=7,hroll=-2,sroll=2,hyaw=3,look=(0,4,0),fL=(.17,-.08,0,4,0),fR=(.17,.08,0,10,0))
MATS=dict(skin=('ead4c4','skin'),face=('ead4c4','skin'),lisse=('ead4c4','skin'),cil=('1a1614','plain'),sourcil=('201c20','hair'),hair=('1d1b22','hair'),veste=('454c60','cloth'),revers=('3a4052','cloth'),chemise=('f4f0e6','cloth'),cravate=('9a2c36','cloth'),pant=('3f4658','cloth'),ceinture=('1a1719','leather'),boucle=('c0c4cc','metal'),bouton=('191a22','plain'),mouchoir=('fdfbf4','cloth'),sacoche=('5a3a26','leather'),sangle=('3c2618','leather'),laiton=('d8a84a','metal'),badge=('fdfaf0','plain'),alu=('c2c8d0','metal'),shoe=('1b191b','leather'),sole=('0c0b0c','plain'))
UVK=dict(face=4.2,lisse=2.2,cil=.4,sourcil=1.4,badge=3.6,sole=.5,alu=.5,laiton=.6,mouchoir=1.4,cravate=1.5,sangle=.7,bouton=.5)
LIGNES=[(1.620,.078,.027,.0),(1.626,.092,.042,.02),(1.645,.0965,.055,.05),(1.672,.0950,.0670,.075),(1.700,.0935,.0765,.090),(1.732,.0915,.0825,.096),(1.760,.0895,.0840,.100),(1.788,.0930,.0835,.102),(1.826,.090,.082,.102),(1.866,.072,.069,.088),(1.896,.036,.034,.050)]
F=Tete(rows=LIGNES,big=1.06,low=.006,oreilles=1.05,cou=1.06,ox=.0360,oz=1.7430,ow=.0205,oh=.0092,cap=.0050,ob=.0084,tilt=-.0016,ri=.74,iris=('140f0d','32241c','6a5444'),blanc='f2ebe2',ombreoeil='a89488',fard='a08078',fa=.40,fh=.0120,trait='1a1614',tl=.65,aile=0,cils=0,pli=1.0,
    bz=1.7755,bo=.0365,bl=.0215,bt=.0026,barc=.0034,binc=-.0036,basym=0,bc='201c20',bv=.0030,mz=1.6610,mw=.0210,mc=-3.0,ms=.0,lu=.0026,ll=.0044,lq=.2,lip='b87c6a',reflet='dcae9c',ra=.25,trl='5a3028',tm=.0010,
    nw=1.45,nd=.0130,nz=1.7070,nl=.0285,nb=.0,narine=.6,creux=.0085,joue=.0050,jz=1.706,arc=.0022,lv=.0016,mt=.0062,
    teint='ecd6c6',ta=.90,rose='dc8a78',ra_=.12,ombre='a4806e',clair='fff2e2',lum=.46,cerne=.95,sillon=.40,rides=.30)
VIDE=Tete(rows=LIGNES,big=1.06,low=.006,ox=.0360,oz=1.7430,bz=1.7755,mz=1.6610,mw=.021,ll=.0044,lu=.0026,creux=.0070,joue=.0030,jz=1.706,arc=.0014,lv=0,mt=.0050)
T=[(.93,.154,.120,.003),(1.03,.147,.116,-.002),(1.11,.146,.117,-.006),(1.20,.150,.117,-.005),(1.31,.168,.123,.0),(1.41,.178,.124,.010),(1.480,.166,.107,.016),(1.532,.098,.082,.011),(1.560,.066,.068,.0)]
J=[(.835,.198,.152,.004,15),(.93,.190,.150,.002,11),(1.03,.177,.141,-.003,8),(1.12,.174,.139,-.006,8),(1.21,.182,.142,-.006,13),(1.30,.198,.147,-.003,19),(1.39,.209,.148,.006,25),(1.46,.204,.136,.013,32),(1.507,.178,.118,.015,40),(1.550,.114,.100,.012,54)]
MASQUE=[]; NOM=[]; TISSU=[]; LOIN=.6
def tete_lisse(b):
    """la tete sans rien : memes contours que le visage, qui se pose dessus"""
    R=[]
    for z in(1.620,1.6245,1.633,1.645,1.660,1.678,1.697,1.715,1.732,1.748,1.764,1.788,1.826,1.866,1.896):
        a=VIDE.tour(z)[1]; f=VIDE.tour(z)[0]; h=[VIDE.peau(a*u,z)+Y*.0016 for u in(0,.12,.27,.43,.60,.77,.92)]+[V((a*.985*sp(math.sin(t),2.5),HY-(f if t<1.6 else VIDE.tour(z)[2])*sp(math.cos(t),2.5),z)) for t in map(math.radians,(90,112))]
        R.append([V((-p.x,p.y,p.z)) for p in h[:0:-1]]+h)
    m=len(R[0]); b.part('lisse',[p for q in R for p in q],[[i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j] for i in range(len(R)-1) for j in range(m-1)]+[list(range(m))],HD)
def raie(b):
    """raie sur le cote, cheveux plaques en travers, une meche qui a lache prise"""
    couronne(b,F,'hair',[(1.892,.0130,0),(1.866,.0150,0),(1.842,.0150,24),(1.822,.0130,46),(1.800,.0115,60),(1.770,.0100,69),(1.742,.0085,77),(1.722,.0075,90),(1.700,.0065,104),(1.676,.0055,114),(1.660,-.004,118)],n=21)
    b.loft('hair',[[V((a*math.sin(2*math.pi*j/12),HY+.004-c_*math.cos(2*math.pi*j/12),z)) for j in range(12)] for a,c_,z in((.066,.076,1.880),(.060,.070,1.898),(.042,.050,1.910),(.020,.025,1.915),(.002,.003,1.916))],HD)
    f=lambda t,z,o:(lambda q:V(((q[1]+o)*sp(math.sin(t),2.25),HY-(q[0]+o)*sp(math.cos(t),2.25),z)))(F.tour(z))
    for a0,a1,z0,z1,r in((34,-62,1.872,1.812,.019),(30,-48,1.884,1.838,.020),(26,-34,1.894,1.862,.018)):
        P=[f(math.radians(lerp(a0,a1,q)),lerp(z0,z1,q**1.5)+.006*math.sin(math.pi*q),.007-.002*q) for q in(0,.25,.5,.75,1)]; b.tube('hair',P,[(r*.5,.006),(r,.010),(r,.011),(r*.8,.009),(.003,.003)],HD,n=5,up=Z)
    for P,r in(((( .034,1.876,.012),(.050,1.852,.013),(.066,1.822,.012)),.014),(((-.020,1.846,.014),(-.028,1.822,.020),(-.022,1.796,.012)),.0055)): b.tube('hair',[V((x,HY-F.tour(z)[0]*max(.05,1-(abs(x)/F.tour(z)[1])**2.25)**(1/2.25)-o,z)) for x,z,o in P],[(r,.007),(r*.9,.007),(.002,.002)],HD,n=5,up=X)
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T[1:],[(1.54,'chemise'),(9,'skin')],n=18)
    pantalon(b,'pant',[(1.034,.149,.117,-.002),(.985,.153,.117,.001),(.935,.163,.118,.004),(.885,.172,.117,.004)],((.042,.850),(.0,.847),(-.036,.850)),
        [(.835,.089,.106,.003),(.750,.085,.100,.001),(.63,.077,.090,-.002),(.53,.071,.084,-.006),(.46,.068,.080,.0),(.36,.067,.081,.006),(.24,.063,.078,.005),(.100,.064,.080,.004),(.086,.062,.078,.004),(.090,.044,.056,.004)],h=7)
    soulier(b,'shoe','sole',k=1.00,L=1.14,top=.100,p=.012,talon=.012); b.belt('ceinture',1.028,.150,.120,h=.015,y=-.002,n=20,th=.007); b.box('boucle',(0,-.130,1.028),(.020,.005,.014),HP)
    b.shell('veste',J,w=wC,n=23,dz=lambda k,j,n:.014*(j in(0,n-1)) if k==0 else 0); D=draper(b)
    for x in(-1,1): revers(b,'revers',J,[(1.130,.008),(1.20,.034),(1.30,.055),(1.385,.066),(1.412,.068),(1.418,.042),(1.445,.052),(1.500,.038),(1.538,.022)],wT,x,.006)
    b.ball('bouton',D((.012,-.3,1.105),.004),.0105,wT,n=7,m=3,sq=(1,.6,1))
    for s in(-1,1): p=D((.128*s,-.25,.955),.003); n=V((.55*s,-1,0)).normalized(); b.box('revers',p,(.044,.006,.013),wC,ax=n.cross(Z).normalized(),ay=n,az=Z,bev=.2)
    b.arm('veste',[(-.08,.052,.048),(-.045,.093,.088),(.02,.103,.097),(.10,.093,.088),(.20,.083,.078),(.275,.079,.074),(.36,.075,.067),(.462,.066,.057),(.457,.046,.039)],caps=(1,0),n=12); b.arm('chemise',[(.44,.044,.038),(.45,.053,.046),(.488,.045,.037),(.486,.030,.024)]); b.arm('skin',[(.43,.042,.035),(.50,.037,.030),(.53,.037,.029)]); b.hand('skin',fat=.98)
    # col ouvert, cravate desserree
    b.loft('chemise',[ring((0,y,z),r,r*1.06,16) for z,r,y in((1.522,.080,.006),(1.531,.106,.006),(1.558,.087,.0),(1.592,.077,-.004),(1.591,.065,-.004))],{'chest':.7,'neck':.3},caps=(0,0))
    for x in(-1,1): b.plate('chemise',[(.008*x,-.096,1.556),(.052*x,-.076,1.592),(.082*x,-.082,1.546),(.056*x,-.124,1.492)][::x],.007,(.3*x,-1,.4),CH)
    D=draper(b); b.box('cravate',(.007,-.129,1.492),(.019,.013,.018),CH,taper=.8,ax=V((.98,0,.2)),az=V((-.2,0,.98)))
    ruban_large(b,'cravate',lisse([V((.010,-.136,1.478)),longe(D,.014,-.4,1.42,.012),longe(D,.022,-.4,1.33,.013),longe(D,.026,-.4,1.23,.013),longe(D,.020,-.4,1.13,.016),longe(D,.016,-.4,1.055,.020)],8),[.012,.018,.023,.027,.030,.033,.031,.003],wT)
    # badge d'entreprise, pince a la veste : il n'a pas de nom non plus
    NOM[:]=[plaque_nom(b,longe(D,-.128,-.4,1.300,.010),(-.42,-1,.06),wT,roule=5,l=.028,h=.036)]
    p=D((.112,-.3,1.372),.006); n=V((.45,-1,.1)).normalized(); u=n.cross(Z).normalized(); u=u if u.x>0 else -u; b.loft('mouchoir',[[p+u*x+Z*z+n*o for x,z in((-.026,-.012),(.026,-.012),(.028,.012),(.013,.026),(.004,.014),(-.010,.030),(-.022,.014))] for o in(-.003,.004)],CH)
    # sacoche en bandouliere, contre la hanche gauche
    D=draper(b); d=V((.93,-.10,-.02)); q=[(-.100,-.02,1.520),(-.092,-.4,1.455),(-.045,-.4,1.36),(.025,-.4,1.25),(.095,-.4,1.14),(.165,-.25,1.03)]; ruban(b,'sangle',lisse([longe(D,*p,.012) for p in q]+[V((.232,-.040,.975))],13),wC,.0125,.0028)
    q=[(-.100,.02,1.522),(-.085,.4,1.455),(-.030,.4,1.35),(.045,.4,1.23),(.115,.4,1.12),(.172,.25,1.03)]; ruban(b,'sangle',lisse([longe(D,*p,.010) for p in q]+[V((.232,.080,.975))],13),wC,.0125,.0028)
    c=V((.247,.020,.900)); b.box('sacoche',c,(.030,.128,.082),HP,bev=.12); b.box('sacoche',c+V((.012,0,.024)),(.024,.133,.062),HP,bev=.14)
    for y in(-.066,.066): b.box('sangle',c+V((.037,y,-.004)),(.003,.013,.056),HP,bev=.1); b.box('laiton',c+V((.040,y,-.044)),(.004,.012,.010),HP)
    b.tube('sangle',[c+V((0,-.040,.082)),c+V((0,-.034,.108)),c+V((0,.034,.108)),c+V((0,.040,.082))],[(.006,.006)]*4,HP,n=5,up=X)
    # le mouchoir qu'il sort pour s'essuyer : dans la main droite, montre par la forme « Mouchoir »
    n0=len(b.v); h=b.h; q=[(a,s) for a in(.030,.085,.140,.195,.245) for s in(-.120,-.060,0,.060,.120)]; pl=[h(a,.004+.012*math.sin(a*60+s*50),.074+.0*a)+U*s+Z*0 for a,s in q]
    b.part('mouchoir',[p+S*e for e in(-.002,.002) for p in pl],[[o+i*5+j,o+i*5+j+1,o+i*5+j+6,o+i*5+j+5] for o in(0,25) for i in range(4) for j in range(4)],HN,'R'); TISSU[:]=range(n0,len(b.v))
    # tete
    tete_lisse(b); n0=len(b.p); F.visage(b); G={b.pid(k) for k in('face','cil','sourcil')}; MASQUE[:]=sorted({i for f,p in zip(b.f[n0:],b.p[n0:]) if p in G for i in f})
    for i in MASQUE: x,y,z=b.v[i]; b.v[i]=(x,y-.0022*(y<-.045),z)
    raie(b); F.grandir(b)
    for i in MASQUE: x,y,z=b.v[i]; b.v[i]=(x,y-LOIN,z)   # peint a l'ecart : sinon il laisse son ombre sur la tete lisse
def fini(o):
    """au repos, le visage est rentre dans la tete ; la forme « Visage » le ramene a sa place"""
    P=[v.co.copy() for v in o.data.vertices]; o.shape_key_add(name='Basis'); k=o.shape_key_add(name='Visage'); B=o.data.shape_keys.key_blocks['Basis']
    for i in MASQUE: p=P[i]+Y*LOIN; q=V((p.x*.72,HY+.012+(p.y-HY-.012)*.72,p.z+(1.76-p.z)*.10)); B.data[i].co=q; o.data.vertices[i].co=q; k.data[i].co=p
    k.value=0; m=o.shape_key_add(name='Mouchoir'); c=sum((P[i] for i in TISSU),V())/len(TISSU)
    for i in TISSU: q=c+(P[i]-c)*.02; B.data[i].co=q; o.data.vertices[i].co=q; k.data[i].co=q; m.data[i].co=P[i]
    m.value=0
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y; uni(c,MATS,'veste','revers','pant','chemise','cravate','mouchoir')
    g=lambda u,v:np.exp(-u*u-v*v); l=c.M('lisse'); zl=1.66+(z+F.low-1.66)/F.big; al=ax/F.big; m(l,F.teint); c.hd|=l; c.glow[l]=.70
    m(l,'b8968a',.42*g((al-.036)/.021,(zl-1.744)/.014)); m(l,'fff4e8',.55*g(al/.020,(zl-1.700)/.030)); m(l,'c8a698',.30*g(al/.030,(zl-1.655)/.007)); m(l,'d89c90',.16*g((al-.052)/.018,(zl-1.708)/.012)); m(l,'c8a698',.25*st(.55,.80,noise(c.pos,60,4)))
    v=c.M('veste','revers','pant'); m(v,'2c3142',.35*(np.abs(((np.arctan2(x,-y)*24)%1)-.5)<.10)*(z>.0)); m(c.M('veste')&(np.abs(c.tarm-.29)<.05)&(y>0)&(ax>.30),'7a8298',.45*st(.4,.7,c.n2)); q=c.M('pant'); m(q&(np.abs(c.legx if hasattr(c,'legx') else ax-np.interp(z,[0,.13,.53,.965],[K.ank,K.ank,K.knee,K.hipx+.012]))<.0035)&(y<0)&(z<.84),'20242f',.7)
    m(q&(np.abs(z-.530)<.05)&(y<0),'6a7288',.35*st(.4,.7,c.n2)); m(c.M('revers'),'8a92a8',.25*st(.55,.8,c.n3))
    s=c.M('chemise'); c.glow[s]=.42; m(s&(y<0)&(ax<.0018),'b0aaa0',.8); m(s&(y<0)&(np.abs(((z-1.06)*15)%1-.5)<.06)&(ax<.006),'8a8478')
    t=c.M('cravate'); a=(x*.8+z)*26; m(t,'e8c878',.9*(np.abs(a%1-.5)<.085)); m(t,'5c1620',.7*(np.abs((a+.24)%1-.5)<.10)); c.glow[t]=.2; k=c.M('mouchoir'); c.glow[k]=.7; m(k,'c8d4e4',.8*(np.abs(z-1.392)<.0016))
    b=c.M('badge'); u,w=plan(c,NOM[0]); b=b&(c.ny<-.2); m(b,'fdfaf0'); m(b&(w>.022),'2f7fb0'); ecrit(c,b,u,w-.0295,'社員証',.0085,'fdfaf0'); m(b&(np.abs(u)<.0145)&(np.abs(w-.004)<.0155),'d4dae0'); m(b&(np.hypot(u,w-.008)<.0062),'9aa4b0'); m(b&(np.hypot(u/1.25,w+.0115)<.0088)&(w>-.0115),'9aa4b0'); ecrit(c,b,u,w+.0235,'名無し',.0115,'23262e'); c.glow[b]=.5
    p=c.M('sacoche'); m(p,'8a5e3c',.5*st(.5,.85,c.n2)); m(p&(np.abs(np.abs(y-.020)-.118)<.0022),'d8b080',.8); m(c.M('shoe'),'5c5a66',.55*st(.60,.95,c.nz))
    h=c.M('hair'); m(h,'50505e',.45*st(.55,.8,c.n3)); m(h,'0a0a0e',.45*st(.45,.2,c.n3))
def mine(o,c,t):
    """le visage et le mouchoir, comme le jeu les montre (src/app/render/faceless.ts)"""
    k=o.data.shape_keys.key_blocks; k['Visage'].value=1 if c in('Walk','Loom','Idle') else max(0,min(1,(1.0-t)/.36)) if c=='Wipe' else 0; k['Mouchoir'].value=1 if c=='Wipe' and .16<t<1.36 else 0
