from nuit import *
META=dict(name='Jun Toujours-Là',era='Aujourd’hui',role='Caissier de nuit, que rien n’étonne',weapon='raygun',color='ef7a1e')
K=Skel(shx=.178,hip=.079,knee=.108,ank=.128,hand=1.0,scale=.99)
STANCE=dict(hz=-.040,slean=9,hyaw=5,hroll=-3,sroll=3,look=(-4,3,7),fL=(.18,-.10,0,2,0),fR=(.18,.09,0,10,0))
MATS=dict(skin=('eec6a2','skin'),face=('eec6a2','skin'),cil=('17120f','plain'),sourcil=('1c1716','hair'),hair=('211c20','hair'),polo=('f2ecdc','cloth'),bord=('1f7a48','cloth'),tablier=('fbf4e2','cloth'),lien=('1f7a48','cloth'),poche=('ef7a1e','cloth'),pant=('343b4c','cloth'),chaussette=('e8e2d4','cloth'),shoe=('e9e4da','leather'),sole=('c9c2b4','plain'),badge=('fdfaf0','plain'),alu=('c2c8d0','metal'),canette=('5a3420','plain'),riz=('fbfaf4','plain'),algue=('1d2a20','plain'),montre=('26262c','plain'))
UVK=dict(face=5.,cil=.4,sourcil=1.4,badge=3.6,sole=.5,canette=2.2,alu=.6,riz=.9,algue=.6,tablier=1.45,montre=.8,lien=.7)
F=Tete(rows=[(1.619,.077,.024,.0),(1.625,.092,.038,.02),(1.643,.0965,.051,.05),(1.672,.0945,.0640,.075),(1.702,.0928,.0745,.090),(1.732,.0910,.0815,.096),(1.760,.0890,.0830,.100),(1.788,.0925,.0825,.102),(1.826,.090,.082,.102),(1.866,.072,.069,.088),(1.896,.036,.034,.050)],
    big=1.07,low=.008,oreilles=1.04,cou=1.04,ox=.0366,oz=1.7430,ow=.0232,oh=.0112,cap=.0044,ob=.0108,tilt=-.0010,ri=.88,iris=('120c0a','33211a','7a5a44'),blanc='f3ece6',ombreoeil='a89088',fard='a87a74',fa=.50,fh=.0125,trait='17120f',tl=.85,aile=0,cils=0,pli=1.0,
    bz=1.7770,bo=.0372,bl=.0205,bt=.0026,barc=.0040,binc=-.0022,basym=.0032,bc='1c1716',bv=.0030,mz=1.6640,mw=.0215,mc=1.0,ms=.0,lu=.0030,ll=.0052,lq=.25,lip='bf7a66',reflet='e4ae9a',ra=.30,trl='5a2e26',tm=.0010,
    nw=1.42,nd=.0125,nz=1.7080,nl=.0270,nb=-.0006,narine=.6,creux=.0085,joue=.0062,jz=1.706,arc=.0020,lv=.0018,mt=.0058,
    teint='f0cba8',ta=.88,rose='dc7a62',ra_=.18,ombre='a87058',clair='ffead0',lum=.42,barbe=('8a7468',.16),cerne=1.0,sillon=.07)
T=[(.93,.152,.118,.003),(1.03,.143,.110,.0),(1.11,.138,.107,-.002),(1.20,.146,.112,-.002),(1.31,.166,.121,.0),(1.41,.176,.123,.010),(1.480,.164,.106,.016),(1.532,.098,.082,.011),(1.560,.066,.068,.0)]
NOM=[]
def tablier(b,D):
    """bavette et jupe d'un seul tenant, liens croises dans le dos, poche ou vit tout ce qu'il mange"""
    wT,wS=b.K.wT,b.K.wS; w=lambda v:wS(v) if v.z<1.03 else wT(v)
    arcs(b,'tablier',[(1.408,.188,.137,.009,-30,30),(1.395,.189,.138,.008,-33,33),(1.22,.163,.128,-.003,-47,47),(1.10,.152,.121,-.003,-62,62),(1.045,.157,.124,-.002,-74,74),(.97,.176,.138,.002,-75,75),(.86,.194,.148,.004,-72,72),(.74,.206,.156,.002,-68,68),(.635,.214,.162,.000,-65,65)],0,0,n=12,w=w,th=.007)
    b.belt('lien',1.062,.150,.118,h=.013,y=-.001,n=20,th=.009)
    for s in(-1,1):
        ruban(b,'lien',[longe(D,q.x,q.y,q.z,.007) for q in lisse([V((s*u,y,z)) for u,y,z in((.080,-.3,1.390),(.086,-.12,1.470),(.082,-.045,1.53),(.074,.030,1.55),(.052,.10,1.49),(-.012,.2,1.34),(-.062,.2,1.20),(-.090,.18,1.075))],12)],wT,.0125,.0032)
        b.tube('lien',[(.008*s,.128,1.062),(.040*s,.150,1.080),(.056*s,.148,1.052),(.030*s,.142,1.046),(.008*s,.132,1.058)],[(.007,.004),(.014,.005),(.017,.005),(.011,.005),(.006,.004)],wT,n=5,up=Y); b.tube('lien',[(.008*s,.132,1.056),(.022*s,.150,.985),(.034*s,.158,.905)],[(.007,.003),(.013,.003),(.014,.003)],wS,n=4,up=Y,e=3)
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T[1:],[(1.54,'polo'),(9,'skin')],n=18)
    pantalon(b,'pant',[(1.034,.143,.110,.0),(.985,.151,.114,.002),(.935,.165,.118,.004),(.885,.175,.118,.004)],((.042,.850),(.0,.847),(-.036,.850)),
        [(.835,.091,.108,.003),(.750,.087,.101,.001),(.63,.079,.091,-.002),(.53,.073,.085,-.006),(.46,.069,.080,.0),(.36,.070,.083,.006),(.24,.068,.082,.005),(.108,.073,.089,.003),(.096,.070,.086,.004),(.100,.048,.060,.004)],h=7)
    jambe(b,'chaussette',[(.150,.040,.048,.003),(.09,.041,.049,.0)]); soulier(b,'shoe','sole',k=1.04,L=1.12,top=.104,p=.020,bout=1.10); D=draper(b)
    b.arm('polo',[(-.07,.045,.042),(-.035,.080,.076),(.02,.090,.086),(.10,.088,.084),(.180,.091,.086),(.196,.090,.085)],caps=(1,0),n=12); b.arm('bord',[(.180,.066,.062),(.182,.0935,.0885),(.212,.0925,.0875),(.213,.062,.058)],n=12)
    b.arm('skin',[(.17,.052,.049),(.235,.047,.043),(.275,.046,.043),(.34,.051,.044),(.42,.045,.037),(.50,.035,.029),(.53,.035,.028)],n=10); b.hand('skin',fat=1.0); b.arm('montre',[(.462,.033,.028),(.463,.0435,.0370),(.490,.0425,.0360),(.491,.032,.027)],side='L')
    D=draper(b); tablier(b,D)
    # col vert, ouvert sur le cou
    b.loft('bord',[ring((0,y,z),r,r*1.06,16) for z,r,y in((1.522,.080,.006),(1.531,.108,.006),(1.556,.086,.0),(1.584,.074,-.004),(1.583,.062,-.004))],{'chest':.7,'neck':.3},caps=(0,0))
    for x in(-1,1): b.plate('bord',[(.006*x,-.094,1.552),(.052*x,-.074,1.584),(.084*x,-.080,1.540),(.046*x,-.122,1.496)][::x],.008,(.3*x,-1,.4),CH)
    D=draper(b)
    # la poche : cafe d'un cote, boulette de riz de l'autre
    h=wS(V((0,-.1,.90))); L=lambda x,z,o:longe(D,x,-.4,z,o)
    b.loft('poche',[[L(x,z,o) for x in np.linspace(-l,l,7)]+[L(x,z,.002) for x in np.linspace(l,-l,7)] for z,o,l in((.782,.004,.092),(.788,.012,.098),(.86,.024,.104),(.922,.040,.106),(.930,.034,.106))],h)
    q=L(.050,.93,.020); canette(b,(q.x,q.y+.022,.862),h,d=(.13,-.10,1),r=.030,h=.122); onigiri(b,L(-.050,.952,.018),h,n=(-.25,-1,.10),roule=14,k=1.15)
    NOM[:]=[plaque_nom(b,D((.094,-.3,1.352),.008),(.40,-1,.08),CH)]
    # tete : cheveux plats, epi de celui qui a dormi dans la reserve
    F.visage(b); epi(b,F)
    F.grandir(b)
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y; uni(c,MATS,'polo','bord','pant','lien','poche')
    g=lambda u,v:np.exp(-u*u-v*v); m(fv,'7a5468',.40*g((A_-F.ox-.002)/.020,(Z_-F.oz+.0165)/.0070)); m(fv,F.ombre,.75*st(.0009,.0003,np.abs(Z_-F.oz+.0195-.0035*np.cos((A_-F.ox)*70)))*(np.abs(A_-F.ox)<.017))
    t=c.M('tablier'); u=np.arctan2(x,-y)*np.where(z>1.06,.165,.165+.10*(1.06-z)); rayures(c,t,u); m(t,'b88a50',.22*st(.5,.8,c.n1))
    # l'enseigne de la superette, sur la bavette
    p=t&(y<0); l,h=.076,.046; q=np.maximum(np.abs(x)-l+.020,0); e=np.maximum(np.abs(z-1.262)-h+.020,0); d=np.hypot(q,e)-.020; m(p,'1f7a48',st(.0010,-.0010,d-.006)); m(p,'fdf8ea',st(.0010,-.0010,d)); ecrit(c,p,x,z-1.279,'いつも',.036,'e0561a'); ecrit(c,p,x,z-1.241,'いる',.034,'1f7a48')
    m(t&(np.abs(z-.655)<.006),'1f7a48',.9); m(t&(z<.648),'b88a50',.18)
    k=c.M('poche'); m(k,'a8480c',.8*st(.0022,.0010,np.abs(np.abs(x)-.003))*(z<.912)); m(k,'fbf4e2',.9*(np.abs(z-.911)<.004)); m(k&(np.hypot(x-.045,(z-.840)*1.2)<.014*(.6+.8*c.n2)),'6a3a1c',.65)
    s=c.M('canette'); a=np.arctan2(x-.056,-(y+.17)); m(s,'f3e2be',1.*(z<.930)); m(s&(np.abs(z-.931)<.003),'e0a83a'); ecrit(c,s&(c.ny<-.2),x-.064,z-.956,'珈琲',.027,'f6d68a'); c.glow[s]=.25
    c.glow[c.M('riz')]=.55; m(c.M('riz'),'d8d8d0',.6*st(.5,.8,noise(c.pos,260,3))); peindre_nom(c,c.M('badge'),NOM[0])
    b=c.M('montre'); o=b&(x>.3)&(c.nx*s2+c.nz*s2>.6)&(np.abs(y-.012)<.017); m(o,'9ad0a0'); p=c.M('pant'); m(p,'1e2330',.45*(np.abs(np.arctan2(ax-.115,-y))<.035)*(z<.93)*(y<0))
    w=c.M('shoe'); r=np.stack([ax,y,z],1)-np.array(tuple(K.fb)); al=r@np.array(tuple(K.fd)); la=r@np.array(tuple(K.fs)); m(w&(al>.020)&(al<.120)&(np.abs(la)<.024)&(c.nz>.2)&(np.abs((al*52)%1-.5)<.26),'fffdf4'); m(w&(al>.012)&(al<.130)&(np.abs(np.abs(la)-.027)<.003),'8a8478',.7); m(w&(np.abs(al-.060-.35*(z-.05))<.010)&(np.abs(la)>.032),'ef7a1e',.95); m(w&(np.abs(al-.034-.35*(z-.05))<.010)&(np.abs(la)>.032),'1f8a4c',.95); m(w,'8a7a66',.35*st(.5,.8,c.n1)*st(.09,.03,z))
    h=c.M('hair'); m(h,'4a4450',.40*st(.55,.8,c.n3)); m(h,'0c0a0e',.45*st(.45,.2,c.n3))
