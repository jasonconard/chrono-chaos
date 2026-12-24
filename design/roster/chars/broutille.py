from tetes import *
META=dict(name='Broutille',era='Futur intergalactique',role='Mécanicienne alien : « c’est trois fois rien »',weapon='hammer',color='e0567e')
K=Skel(shx=.200,hip=.100,knee=.146,ank=.172,hand=1.16,scale=.90)
PUSH=(0,-.060,0)
GAP=.05
STANCE=dict(hz=-.055,slean=5,hroll=4,sroll=-3,look=(-3,1,5),fL=(.25,-.12,0,12,0),fR=(.25,.12,0,26,0))
MATS=dict(peau=('dc5c80','skin'),bout=('5ff0d0','glow'),oeil=('fff6de','plain'),paup=('b83e68','skin'),bandana=('f0c23c','cloth'),maillot=('e8e0cc','cloth'),salop=('2f6f7c','cloth'),salop2=('255862','cloth'),piece=('d88a34','cloth'),cuir=('6a4226','leather'),laiton=('e0aa48','metal'),acier=('a8b0b8','metal'),rouge=('d0402c','plain'),ruban_=('f08a28','plain'),gant=('c8a468','leather'),botte=('4c3424','leather'),sole=('16110e','plain'),cable=('2a2a30','plain'),lampe=('ffe07a','glow'))
UVK=dict(oeil=2.0,peau=.9,sole=.5,cable=.5,bout=.6,acier=.9,piece=1.2,salop2=.6)
T=[(.90,.13,.12,.0),(.96,.196,.158,-.002),(1.05,.204,.168,-.008),(1.14,.202,.166,-.012),(1.24,.198,.156,-.012),(1.34,.202,.148,-.006),(1.42,.202,.136,.004),(1.485,.184,.116,.012),(1.535,.124,.098,.008),(1.562,.090,.088,.0)]
YX,YZ=.0500,1.7720   # grands yeux
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T,[(1.14,'salop'),(9,'maillot')],n=18); b.loft('peau',[ring((0,y,z),a,a*.98,12) for z,a,y in((1.545,.084,.0),(1.580,.080,-.006),(1.610,.076,-.012))],{'chest':.3,'neck':.7},caps=(0,0)); b.loft('maillot',[ring((0,.002,z),a,a,16) for z,a in((1.548,.082),(1.545,.104),(1.566,.102),(1.572,.092),(1.560,.080))],{'chest':.8,'neck':.2},caps=(0,0))
    # salopette : bavette, bretelle gauche en place, l'autre defaite
    arcs(b,'salop',[(1.10,.212,.180,-.010,-66,66),(1.24,.208,.170,-.012,-56,56),(1.375,.200,.158,-.004,-40,40),(1.385,.196,.152,-.004,-38,38)],0,0,n=11,w=wT,th=.012); arcs(b,'salop',[(1.10,.212,.180,-.010,114,246),(1.24,.208,.168,-.010,130,230),(1.36,.202,.154,.0,152,208)],0,0,n=9,w=wT,th=.012)
    D=draper(b)
    ruban(b,'salop2',lisse([D((.098,-.3,1.365),.010),D((.116,-.14,1.45),.012),D((.126,-.05,1.52),.020),V((.126,.030,1.548)),D((.108,.10,1.50),.018),D((.080,.3,1.42),.014),D((.050,.3,1.32),.012)],10),wT,.020,.005)
    ruban(b,'salop2',lisse([D((-.050,.3,1.33),.012),D((-.110,.3,1.30),.012),D((-.170,.10,1.20),.014),D((-.196,.02,1.08),.016),V((-.216,-.010,.970))],10),lambda v:wT(v) if v.z>1.03 else HP,.020,.005)
    for x in(-1,1): disc(b,'laiton',D((.098*x,-.3,1.352),.010),(.4*x,-1,.1),((0,.016),(.006,.013)),CH,m=8)
    p=D((0,-.3,1.270),.006); b.box('salop2',p,(.062,.008,.042),wT,bev=.12); b.box('piece',D((-.105,-.3,1.195),.004),(.034,.005,.030),wT,ax=V((1,-.45,.12)).normalized(),ay=V((.45,1,0)).normalized())
    for x,m_,h in((-.034,'rouge',.050),(-.014,'acier',.040),(.012,'laiton',.054)): b.tube(m_,[p+V((x,-.004,.020)),p+V((x*1.1,-.008,.040+h))],[(.0070,.0070),(.0062,.0062)],wT,n=6)
    # ceinture a outils
    b.belt('cuir',1.032,.208,.176,h=.026,y=-.006,n=20,th=.012); b.box('laiton',(0,-.192,1.032),(.036,.008,.028),HP); b.box('cuir',(0,-.200,1.032),(.020,.005,.014),HP)
    def poche(a,h=.046,l=.034): t=math.radians(a); o=V((.218*sp(math.sin(t),2.4),-.006-.186*sp(math.cos(t),2.4),.985)); n=V((math.sin(t),-math.cos(t),0)); u=n.cross(Z).normalized(); b.box('cuir',o,(l,.022,h),HP,ax=u,ay=n,az=Z); return o,n,u
    o,n,u=poche(48); q=o+Z*.03; b.tube('acier',[q,q+Z*.080],[(.009,.006)]*2,HP,n=6,up=n); c=q+Z*.098   # cle plate
    b.loft('acier',[[c+u*.024*math.cos(t)*(1)+Z*.024*math.sin(t)+n*d for t in(math.radians(a) for a in(130,170,210,250,290,330,10,50))]+[c+u*.011*math.cos(t)+Z*(.011*math.sin(t)+.004)+n*d for t in(math.radians(a) for a in(50,10,330,270,210,170,130))] for d in(-.0055,.0055)],HP)
    o,n,u=poche(-46); 
    for k,m_ in((-.014,'rouge'),(.012,'laiton')): q=o+u*k+Z*.04; b.tube(m_,[q,q+Z*.050],[(.0095,.0095),(.0085,.0085)],HP,n=7,up=n)
    # marteau dans son anneau, rouleau de ruban, burette
    q=V((.226,.018,.995)); b.tube('cuir',[q+Z*.030,q-Z*.150],[(.0105,.0105),(.0120,.0120)],HP,n=6,up=Y); b.box('acier',q+Z*.046,(.020,.050,.018),HP,bev=.2); b.box('cuir',q+V((-.004,0,.010)),(.018,.026,.012),HP)
    c=V((-.228,.030,.975)); b.loft('ruban_',[[c+X*d+(Y*math.cos(t)+Z*math.sin(t))*r for t in(2*math.pi*i/14 for i in range(14))] for d,r in((-.014,.026),(-.014,.050),(.014,.050),(.014,.026),(-.014,.026))],HP,caps=(0,0)); b.tube('cuir',[c+Z*.060,c+Z*.022],[(.012,.012)]*2,HP,n=5,up=Y)
    b.loft('laiton',[ring((-.095,.184,z),r,r,9) for z,r in((.935,.030),(.940,.036),(.985,.036),(1.005,.012),(1.045,.007),(1.050,.004))],HP)
    # moteur de rechange sur le dos, cable en rouleau
    b.box('salop2',(0,.192,1.330),(.118,.052,.112),CH,bev=.18); b.box('laiton',(0,.240,1.385),(.080,.012,.030),CH); [b.box('cable',(x,.254,1.385),(.010,.004,.022),CH) for x in(-.042,0,.042)]
    for r_,y in((.066,.250),(.056,.266)): b.tube('rouge',[V((r_*math.cos(t),y,1.285+r_*math.sin(t))) for t in(2*math.pi*i/12 for i in range(13))],[(.010,.010)]*13,CH,n=5,up=Y)
    for x in(-1,1): ruban(b,'cuir',lisse([V((.085*x,.150,1.42)),D((.150*x,.09,1.50),.016),D((.160*x,.0,1.51),.016),D((.160*x,-.10,1.43),.012),D((.180*x,-.07,1.33),.012),D((.190*x,.05,1.27),.012)],9),wT,.014,.004)
    # maillot raye aux manches roulees, gros avant-bras, gants
    b.arm('maillot',[(-.07,.050,.046),(-.035,.092,.088),(.02,.102,.098),(.10,.098,.092),(.185,.092,.086)],caps=(1,0),n=12); b.arm('maillot',[(.180,.070,.064),(.182,.100,.094),(.206,.104,.098),(.230,.100,.094),(.232,.068,.062)],n=12)
    b.arm('peau',[(.17,.074,.068),(.235,.066,.060),(.275,.066,.060),(.340,.082,.072),(.410,.076,.064),(.470,.058,.048),(.500,.052,.042)],n=11); b.arm('gant',[(.420,.060,.052),(.424,.084,.074),(.446,.083,.073),(.500,.060,.050),(.530,.046,.036)],n=11); b.hand('gant',fingers=((.013,1.03),(-.031,1.0)),fat=1.16)
    b.arm('cuir',[(.440,.066,.058),(.441,.0875,.077),(.458,.0830,.073),(.460,.060,.052)],n=11)
    # jambes courtes et solides, grosses chaussures
    pantalon(b,'salop',[(1.040,.202,.166,-.005),(.985,.208,.168,-.003),(.935,.216,.164,.0),(.885,.224,.156,.002)],((.052,.845),(.0,.840),(-.046,.845)),
        [(.830,.120,.134,.002),(.77,.120,.133,.002),(.69,.115,.127,.0),(.61,.110,.121,-.002),(.53,.106,.117,-.004),(.44,.103,.115,.002),(.36,.098,.112,.004),(.29,.100,.114,.004),(.292,.074,.086,.004)],h=9)
    b.leg('salop2',[(.350,.080,.094),(.348,.107,.122),(.292,.109,.124),(.288,.080,.094)],caps=(0,0)); b.box('piece',K.legc(.535)+V((0,-.119,0)),(.050,.016,.054),K.wL,'L',bev=.25); b.box('cuir',K.legc(.535)+V((0,-.119,0)),(.052,.017,.056),K.wL,'R',bev=.25)
    b.leg('cuir',[(.148,.062,.072),(.150,.076,.088),(.190,.080,.094),(.192,.062,.074)],caps=(0,0)); boots(b,'botte','sole',.31,1.16,None,.050,.255,1.12); b.box('acier',K.fb+K.fd*.195+Z*.078,(.062,.040,.030),FT,'B',ax=K.fs,ay=K.fd,bev=.4)
    # tete large et basse, sans cou, bouche immense
    H=[(1.560,.040,.060,.050,-.012),(1.585,.082,.088,.072,-.016),(1.615,.106,.108,.090,-.020),(1.655,.112,.119,.102,-.022),(1.695,.110,.121,.108,-.022),(1.740,.104,.116,.110,-.022),(1.790,.098,.108,.108,-.020),(1.835,.084,.094,.096,-.016),(1.870,.052,.058,.062,-.010),(1.882,.015,.016,.018,-.008)]
    hd=lambda z,f,a,k,y,d=0,h=0:[V(((a+d)*sp(math.sin(t),2.3),y-((f if math.cos(t)>0 else k)+d)*sp(math.cos(t),2.3),z+h*math.cos(t))) for t in(2*math.pi*i/22 for i in range(22))]
    b.loft('peau',[hd(*q) for q in H],lambda v:HD if v.z>1.60 else {'neck':.5,'head':.5})
    b.loft('peau',[hd(1.598,.090,.092,.05,-.018),hd(1.606,.113,.110,.05,-.020),hd(1.626,.121,.115,.05,-.021),hd(1.641,.116,.112,.05,-.021)],HD,caps=(0,0))   # levre du bas
    def oeil(cx,cz,cy,r,ry,dv,lid):
        for x in(-1,1):
            c=V((cx*x,cy,cz)); q=V((dv*x,-1,.04)).normalized(); u=q.cross(Z).normalized(); v=u.cross(q); e=lambda k,o:[c+q*o+u*r*k*math.cos(t)+v*ry*k*math.sin(t) for t in(2*math.pi*i/12 for i in range(12))]
            b.loft('oeil',[e(1,-.012),e(.98,r*.18),e(.80,r*.50),e(.46,r*.72),e(.12,r*.80)],HD)
            b.loft('paup',[[c+q*o+u*r*1.10*k*math.cos(t)+v*max(ry*lid,ry*1.10*k*math.sin(t)) for t in(math.pi*i/8 for i in range(9))] for o,k in((-.010,1.0),(r*.24,1.0),(r*.62,.82),(r*.90,.46))],HD)
    oeil(YX,YZ,-.1080,.0310,.0330,.40,.30); oeil(.1000,1.7340,-.0830,.0165,.0175,1.10,.15)
    # bandana noue, gros cils charnus a bouts lumineux
    b.loft('bandana',[hd(1.812,.080,.088,.088,-.018),hd(1.806,.105,.113,.112,-.019,0,.004),hd(1.832,.103,.110,.111,-.018,0,.006),hd(1.858,.086,.092,.096,-.014,0,.006),hd(1.860,.066,.070,.074,-.012,0,.006)],HD,caps=(0,0))
    for s in(-1,1): b.tube('bandana',lisse([V((.004*s,.094,1.824)),V((.034*s,.130,1.836)),V((.066*s,.140,1.800))],5),[(.010,.008),(.022,.010),(.026,.009),(.022,.007),(.004,.003)],HD,n=6,up=Y)
    b.ball('bandana',(0,.100,1.826),.018,HD,n=7,m=4)
    for i,(x,y,dx,dy,L,r) in enumerate(((0,-.045,.0,-.42,.120,.021),(.040,-.030,.55,-.22,.112,.020),(-.040,-.030,-.50,-.28,.124,.020),(.050,.024,.85,.30,.108,.019),(-.050,.024,-.92,.22,.100,.019),(.0,.012,.12,.10,.150,.022),(.020,.052,.25,.85,.112,.019),(-.022,.052,-.30,.80,.120,.019))):
        d=V((dx,dy,1)).normalized(); o=V((x,y-.012,1.852)); c=o+d*L+V((dx*.012,dy*.012,-.004)); b.tube('peau',[o-d*.012,o+d*L*.5+V((dx,dy,0))*-.006,c],[(r,r),(r*.72,r*.72),(r*.62,r*.62)],HD,n=7,up=Y); b.ball('bout',c+d*.010,r*1.08,HD,n=7,m=4)
    # crayon gras derriere l'oreille... qu'elle n'a pas
    b.tube('rouge',[(-.112,-.080,1.794),(-.121,.034,1.812)],[(.0062,.0062)]*2,HD,n=6); b.tube('lampe',[(-.112,-.080,1.794),(-.1105,-.098,1.791)],[(.0060,.0060),(.0012,.0012)],HD,n=6)
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'salop','salop2','bandana','maillot'); p=c.M('peau'); h=p&(z>1.56); f=h&(y<-.02); c.hd=p; c.glow[p]=.30
    m(h,'f59ab0',.55*st(.0,.8,-c.ny)*st(1.56,1.64,z)*st(1.80,1.72,z)); m(p,'fbe2b8',.85*st(.665,.70,noise(c.pos,34,71))*st(.03,.075,ax)); m(p,'8a2450',.45*st(.62,.82,noise(c.pos,20,72)))
    zz=z-1.6440-1.15*x*x; m(f,'3a0c22',.96*st(.0044,.0026,np.abs(zz))*st(.084,.078,ax)); m(f,'3a0c22',.8*st(.0085,.0045,np.hypot(ax-.081,z-1.6530))); m(f,'ffd0cc',.45*st(.010,.0,np.abs(zz+.0135))*st(.06,.03,ax)); m(f,'5a1636',.85*st(.0062,.0036,np.hypot((ax-.0125),(z-1.7080)*1.5)))
    m(f&(np.abs(zz+.0050)<.0042)&(np.abs(x-.030)<.0065),'fff6e0'); m(f&(y<-.05),'2a2226',.55*st(.016,.008,np.hypot(x-.076,(z-1.690)*1.5)+.006*(c.n2-.5)))   # une dent, une trace de cambouis
    for cx,cz,r in((YX,YZ,.0130),(.1000,1.7340,.0070)):
        e=c.M('oeil')&(np.hypot(ax-cx,z-cz)<.045)&((ax<.082) if cx<.08 else (ax>=.082)); px=cx+(.004 if cx<.08 else .010); q=np.hypot(ax-px,z-cz+.0050); m(e,'2f9a8a',st(r*1.35,r*1.2,q)); m(e,'8af0d0',.8*st(r*1.15,r*.8,q)*st(cz,cz-r,z)); m(e,'160a14',st(r*.74,r*.62,q)); m(e&(np.hypot(ax-px+r*.45,z-cz-.0010)<r*.32),'ffffff'); c.glow[e]=.55
    s=c.M('paup'); c.glow[s]=.3; b=c.M('bandana'); u=np.arctan2(x,-(y+.02))*2.6; v=z*36; d=np.hypot(((u+.5*(np.floor(v)%2))%1)-.5,(v%1)-.5); m(b,'c0392b',.95*st(.27,.21,d)); c.glow[b]=.2
    t=c.M('maillot'); a=np.where(ax>.20,c.tarm*1.0,z); m(t,'d0402c',.92*(np.abs((a*21)%1-.5)<.24)); m(t,'6a5a48',.35*st(.6,.8,c.n1))
    s=c.M('salop','salop2'); m(s,'8fc0c4',.35*st(.58,.80,c.n2)*st(.3,.7,c.n1)); m(s,'16242a',.50*st(.74,.86,noise(c.pos,13,75))); q=c.M('salop'); m(q&(y<0)&(z>1.10)&(np.abs(z-1.366)<.0018),'f0c23c',.9); l=np.arctan2(ax-.125,-y); m(q&(z<.84)&(np.abs(np.abs(l-1.5)-.035)<.012),'f0c23c',.7)
    k=c.M('piece'); m(k,'f6d08a',.7*(((x+z)*70%1)<.22)); g=c.M('gant'); m(g,'4a3a2a',.6*st(.56,.74,c.n1)); o=c.M('botte'); m(o,'c8a468',.35*st(.14,.03,z)); r=c.M('acier'); m(r&(z<.2),'6c747c',.75); m(r,'8a4a28',.4*st(.62,.78,c.n1))
