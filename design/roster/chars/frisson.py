from manoir import *
META=dict(name='Franky Frisson',era='Années 80',role='Vedette de clip, revenue danser',weapon='guitar',color='6a2f7a')
K=Skel(shx=.200,hip=.082,knee=.116,ank=.138,hand=1.02,scale=1.01); MORT='zombie'; ALLURE=dict(penche=0,tete=10,bras=.8,danse=1)
STANCE=dict(hz=-.034,slean=-3,hroll=7,sroll=-7,hyaw=-8,look=(-8,-4,10),fL=(.20,-.12,0,10,0),fR=(.18,.08,0,24,26))
MATS=dict(skin=('9fb09a','skin'),face=('9fb09a','skin'),cil=('17141a','plain'),sourcil=('2a1c24','hair'),hair=('33202c','hair'),satin=('6e2f80','cloth'),bord=('3a1a4a','cloth'),eclair=('f08a24','cloth'),tee=('e8dcc0','cloth'),pant=('201f28','cloth'),ceinture=('17161c','leather'),acier=('b8bcc4','metal'),chaussette=('f0e6cc','cloth'),shoe=('17151b','leather'),sole=('0b0b0d','plain'),bandeau=('f08a24','cloth'),plastique=('e8b02c','plain'),mousse=('e2582c','cloth'),cable=('1c1a20','plain'))
UVK=dict(face=5.,cil=.4,sourcil=1.4,sole=.5,cable=.4,acier=.6,mousse=.8,plastique=1.6,satin=1.3)
F=Tete(rows=[(1.612,.080,.030,.0),(1.619,.096,.046,.02),(1.640,.0985,.0600,.05),(1.670,.0940,.0660,.075),(1.700,.0915,.0745,.090),(1.732,.0905,.0800,.096),(1.760,.0890,.0825,.100),(1.788,.0940,.0825,.102),(1.826,.090,.081,.102),(1.866,.071,.068,.088),(1.896,.036,.034,.050)],
    big=1.05,low=.006,oreilles=1.04,cou=1.14,ox=.0365,oz=1.7440,ow=.0232,oh=.0132,cap=.0098,ob=.0120,tilt=.0016,ri=.82,iris=('9aa040','d8c850','f4ecb0'),blanc='efe8c4',ombreoeil='96a290',fard='4e4456',fa=.85,fh=.0150,trait='17141a',tl=.75,aile=0,cils=0,pli=.8,
    bz=1.7800,bo=.0365,bl=.0225,bt=.0044,barc=.0050,binc=.0030,basym=.0050,bc='2a1c24',bv=.0040,mz=1.6600,mw=.0300,mc=8.5,ms=.0020,lu=.0032,ll=.0054,lq=.3,lip='5e5a5c',reflet='9a9a90',ra=.3,trl='221822',tm=.0009,
    nw=1.70,nd=.0165,nz=1.7050,nl=.0350,nb=.0020,narine=.7,creux=.0120,joue=.0080,jz=1.712,arc=.0034,lv=.0018,mt=.0110,teint='a6b69e',ta=.92,rose='84907e',ra_=.35,ombre='5e6e60',clair='dce6d0',lum=.42,cerne=.75,sillon=.60,rides=.25)
T=[(.90,.12,.10,.003),(.955,.150,.114,.003),(1.05,.138,.108,.0),(1.20,.156,.116,-.004),(1.31,.180,.130,-.004),(1.41,.190,.132,.008),(1.485,.172,.114,.016),(1.535,.100,.088,.010),(1.565,.071,.071,.0)]
BANDE=(1.822,1.852)
def boucles(b):
    """grande coiffure bouclee d'une seule masse, qui retombe sur la nuque : bosses en quinconce"""
    n=26; R=[]; L=[(1.962,.020,0),(1.948,.040,0),(1.924,.050,0),(1.900,.050,0),(1.880,.044,0),(1.862,.046,40),(1.838,.048,52),(1.810,.052,58),(1.780,.056,63),(1.748,.057,68),(1.716,.056,84),(1.684,.053,97),(1.652,.047,105),(1.622,.038,111),(1.598,.020,115),(1.592,-.004,116)]
    for i,(z,e,g) in enumerate(L):
        r=[]
        for j in range(n):
            t=math.radians(g+(360-2*g)*j/(n-1)); f,a,c=F.tour(min(z,1.880)); c=max(c,.080) if z<1.70 else c; a=max(a,.070) if z<1.70 else a; k=.62 if i==0 else 1; bord=g and j in(0,n-1); m=(e*.45 if bord else e)+(.0100 if (i+j)%2 else -.0100)*(0<i<len(L)-2)*(not bord)
            r.append(V((k*(a+m)*sp(math.sin(t),2.1),HY-k*((f if math.cos(t)>0 else c)+m*(.75 if math.cos(t)>0 else 1))*sp(math.cos(t),2.1),z+.006*math.sin(j*2.4+i*1.7))))
        if not g: r[-1]=r[0].copy()
        R.append(r)
    R=[[V((p.x*.05,HY+(p.y-HY)*.05,1.972)) for p in R[0]]]+R; b.loft('hair',R,HD,caps=(0,0),closed=False)
    # la frange : des boucles qui debordent sur le bandeau
    for x,z,q in((-.074,1.868,.023),(-.046,1.886,.026),(-.014,1.880,.024),(.018,1.888,.026),(.048,1.882,.024),(.074,1.862,.022),(-.030,1.918,.026),(.006,1.926,.027),(.040,1.916,.025)): b.ball('hair',(x,HY-.100+x*x*5.5+max(0,z-1.89)*.7,z),q,HD,n=7,m=4,sq=(1,.8,.9))
    b.tube('hair',[(.012,HY-.112,1.874),(.020,HY-.122,1.846),(.010,HY-.120,1.822),(.000,HY-.112,1.826)],[(.012,.009),(.011,.008),(.007,.006),(.002,.002)],HD,n=6,up=X)   # une boucle echappee au milieu du front
def build(b):
    wT,wS=b.K.wT,b.K.wS; wC=lambda v:wS(v) if v.z<1.03 else wT(v)
    b.torso(T,[(1.03,'pant'),(1.535,'tee'),(9,'skin')],n=16)
    # pantalon trop court, chaussettes tire-bouchonnees, souliers vernis
    jambe(b,'pant',[(.95,.092,.112,.003),(.86,.092,.108,.002),(.62,.078,.090,-.001),(.53,.072,.084,-.006),(.36,.064,.078,.006),(.262,.058,.070,.005),(.265,.044,.054,.005)],n=12)
    jambe(b,'chaussette',[(.290,.038,.046,.004),(.200,.045,.054,.004),(.182,.053,.062,.004),(.160,.046,.055,.003),(.140,.052,.060,.002),(.112,.045,.054,.001),(.085,.044,.052,.0)]); soulier(b,'shoe','sole',k=1.02,L=1.12,top=.100,p=.012,talon=.018)
    b.belt('ceinture',1.022,.146,.114,h=.020,y=.000,n=20,th=.008); b.box('acier',(0,-.124,1.022),(.026,.006,.020),HP)
    # blouson de satin : court, large d'epaules, bas elastique, col releve
    J=[(1.075,.186,.150,-.003,12),(1.12,.196,.156,-.004,15),(1.20,.200,.156,-.005,20),(1.30,.216,.160,-.004,26),(1.40,.226,.154,.007,31),(1.49,.206,.130,.016,38),(1.548,.118,.102,.012,50)]
    b.shell('satin',J,w=wC,n=23,dz=lambda k,j,n:.006*(j%2) if k==1 else 0); arcs(b,'bord',[(1.030,.166,.134,-.002),(1.033,.176,.144,-.002),(1.078,.178,.146,-.003),(1.082,.170,.138,-.003)],14,346,n=21,w=wC); D=draper(b)
    arcs(b,'satin',[(1.536,.110,.100,.012),(1.580,.116,.108,.016),(1.640,.134,.124,.026),(1.643,.124,.114,.026)],52,308,n=15,w={'chest':.8,'neck':.2})
    for x in(-1,1):
        revers(b,'bord',J,[(1.080,.006),(1.20,.008),(1.32,.010),(1.44,.012),(1.530,.012)],wT,x,.004)
        b.loft('satin',[ring(b.K.SH+A*t+U*u,a,c,11,U,S,2.2,.5) for t,u,a,c in((-.085,.020,.050,.046),(-.055,.026,.090,.088),(-.005,.024,.110,.108),(.050,.010,.108,.106),(.066,.004,.098,.094))],b.K.wA,'L' if x>0 else 'R',caps=(1,0)) if x>0 else None
    b.loft('satin',[ring(b.K.SH+A*t+U*u,a,c,11,U,S,2.2,.5) for t,u,a,c in((-.085,.020,.050,.046),(-.055,.026,.090,.088),(-.005,.024,.110,.108),(.050,.010,.108,.106),(.066,.004,.098,.094))],b.K.wA,'R',caps=(1,0))
    b.arm('satin',[(.03,.098,.092),(.10,.100,.094),(.20,.094,.088),(.275,.088,.082),(.36,.086,.078),(.425,.080,.072),(.440,.062,.054)],n=11); b.arm('bord',[(.430,.050,.042),(.432,.061,.052),(.474,.056,.047),(.476,.040,.032)],n=11)
    b.arm('skin',[(.44,.049,.041),(.50,.040,.032),(.53,.039,.030)]); b.hand('skin',fat=1.0)
    # baladeur a la ceinture, casque de mousse autour du cou
    b.box('plastique',(.150,-.098,1.010),(.034,.016,.046),HP,ax=V((.80,.60,0)),ay=V((.60,-.80,0)),az=Z,bev=.12)
    b.tube('cable',[(.150,-.112,1.052),(.172,-.140,1.16),(.150,-.176,1.30),(.112,-.168,1.42),(.100,-.128,1.500)],[(.0034,.0034)]*5,wT,n=4)
    b.tube('cable',[(-.098,-.120,1.545),(-.128,-.040,1.590),(-.110,.070,1.606),(0,.128,1.612),(.110,.070,1.606),(.128,-.040,1.590),(.098,-.120,1.545)],[(.005,.007)]*7,CH,n=5)
    for x in(-1,1): disc(b,'mousse',(.094*x,-.140,1.520),(.45*x,-1,.25),((-.016,.024),(-.010,.034),(.008,.034),(.014,.026)),CH,m=10); disc(b,'plastique',(.094*x,-.140,1.520),(.45*x,-1,.25),((.012,.018),(.019,.017),(.021,.010)),CH,m=8)
    F.visage(b); boucles(b); z0,z1=BANDE
    b.loft('bandeau',[[V(((a+d)*sp(math.sin(t),2.4),HY-(f+d)*sp(math.cos(t),2.4),z)) for t in np.radians(np.linspace(-74,74,15))] for z,d in((z0,-.002),(z0+.002,.008),((z0+z1)/2,.0115),(z1-.002,.008),(z1,-.002)) for f,a,c in[F.tour(z)]],HD,caps=(0,0),closed=False); F.grandir(b)
ECLAIR=((.030,.075),(-.034,-.006),(-.004,-.002),(-.026,-.075),(.036,.014),(.006,.010),(.050,.075))
def dans(P,u,v):
    r=np.zeros(len(u),bool)
    for (x0,y0),(x1,y1) in zip(P,P[1:]+P[:1]): r^=((y0>v)!=(y1>v))&(u<(x1-x0)*(v-y0)/((y1-y0) or 1e-9)+x0)
    return r
def detail(c):
    X_,Z_,A_,fv=F.portrait(c); m=c.mix; x,z,ax,y=c.x,c.z,c.ax,c.y
    uni(c,MATS,'satin','bord','tee','pant','chaussette','bandeau'); cernes(c,F,X_,Z_,A_,fv,'43404e',.85); yeux(c,F,X_,Z_,A_,fv,blanc='f0e8b4',r=(.0036,.0028)); gueule(c,F,X_,Z_,A_,fv,w=.0290,h=.0090,travers=-.08,trous=(5,),n=8,dents='f2e8c4')
    couture(c,fv,X_,Z_,[(.058,1.728),(.046,1.706),(.050,1.684)]); moisi(c,c.M('face','skin'),'6e8468',.45,30,5)
    k=c.M('satin'); tour=(np.abs(ax)>.236)|((ax>.21)&(z>1.38)); buste=k&~tour
    m(k,'b06ac8',.55*st(.50,.86,np.sin(z*46+np.sin(x*21)*1.6+y*15)*.5+.5)*st(.35,.7,c.n1)); m(k,'3c1650',.40*st(.55,.85,np.sin(z*46+np.sin(x*21)*1.6+y*15+2.6)*.5+.5))   # reflets du satin
    av=[(p*1.05,q*1.05) for p,q in ECLAIR]; dos=[(p*2.0,q*1.75) for p,q in ECLAIR]
    e=buste&(y<0)&dans(av,ax-.136,z-1.330); d=buste&(y>0)&dans(dos,x,z-1.315)
    e1=buste&(y<0)&dans([(p*1.28,q*1.14) for p,q in av],ax-.136,z-1.330); d1=buste&(y>0)&dans([(p*1.18,q*1.09) for p,q in dos],x,z-1.315)
    m(e1|d1,'2a1038',.9); m(e|d,'f58a1e'); m((e|d)&(c.n2>.5),'ffc04a',.55); c.glow[e|d]=.4
    a=k&tour&(c.tarm>.10); m(a&(np.abs(((c.tarm-.20)*1.0)-.05*np.abs(((np.arctan2(y-.01,(ax-.2)*s2+(z-1.445)*s2)*1.6)%1)-.5))<.010),'f58a1e',.9)   # zigzag autour des manches
    b_=c.M('bord'); m(b_,'1e0c2a',.55*(np.abs(((c.ang*16)%1)-.5)<.22)); crasse(c,'satin','pant','chaussette',z0=.10,z1=1.10,col='54452f',a=.55); moisi(c,k,'4a5a3a',.35,14,7)
    couture(c,buste&(y<0)&(x<0),x,z,[(-.165,1.20),(-.130,1.175),(-.095,1.185)],w=.0024,pas=.018,l=.012,plaie='3a1a40',fil='e8dcc0')
    t=c.M('tee'); m(t&(np.abs(((z-1.0)/.052)%1-.5)<.22),'2a9c98',.85); moisi(c,t,'a89a6a',.45,20,9)
    p=c.M('pant'); m(p&(np.abs(np.arctan2(ax-np.interp(z,[0,.13,.53,.965],[K.ank,K.ank,K.knee,K.hipx+.012]),-y)-1.57)<.16)&(z<.94),'6e2f80',.95)
    s=c.M('chaussette'); m(s&(np.abs(z-.268)<.010),'2a9c98',.9); s=c.M('shoe'); m(s,'6a6880',.6*st(.70,.98,c.nz)); q=c.M('bandeau'); m(q,'ffb45a',.5*st(.45,.75,noise(c.pos,120,3)))
    h=c.M('hair'); n=noise(c.pos,58,12); m(h,'160c14',.65*st(.46,.30,n)); m(h,'70485e',.50*st(.58,.78,n)); m(h&(np.abs(X_+.052+.006*np.sin(Z_*70+y*30))<.013)&(y<HY+.03),'d8d6c0',.8*st(.25,.45,n))   # une meche blanchie
    o=c.M('plastique'); m(o&(z<1.1)&(np.abs(z-1.018)<.018)&(np.abs(y+.115)<.03),'2a2630',.85); m(o&(z<1.1)&(np.abs(z-.982)<.004),'e2582c')
