from tetes import *
META=dict(name='Commandant Vrac',era='Futur intergalactique',role='Pilote alien, s’est posé un peu fort',weapon='raygun',color='ff7a52')
K=Skel(shx=.164,hip=.068,knee=.098,ank=.118,hand=1.05,scale=1.05)
PUSH=(0,-.010,0)
STANCE=dict(hz=-.022,slean=-2,hyaw=5,hroll=-3,sroll=3,look=(-4,-3,-5),fL=(.17,-.12,0,8,0),fR=(.17,.10,0,14,0))
MATS=dict(peau=('9cc2f2','skin'),voile=('ff7a52','plain'),rayon=('4a5fb4','plain'),oeil=('ffc83a','plain'),paup=('7f9fe0','skin'),suit=('5a3480','cloth'),fond=('2a1c40','cloth'),sangle=('ecb434','leather'),calotte=('f0e8d6','plain'),liser=('ecb434','plain'),acier=('9aa4b4','metal'),gant=('ece2cc','leather'),botte=('3a2a56','leather'),sole=('17121f','plain'),toile=('f4ecdc','cloth'),corde=('d8c8a0','plain'),bande=('fbf6ec','cloth'),lampe=('7af0ff','glow'))
UVK=dict(oeil=2.2,peau=1.0,paup=1.2,calotte=1.3,sole=.5,corde=.5,fond=.4,rayon=.7,bande=1.4)
T=[(.90,.09,.085,.004),(.95,.134,.106,.006),(1.02,.120,.094,.003),(1.10,.102,.080,-.002),(1.19,.110,.084,-.003),(1.29,.136,.100,-.006),(1.38,.154,.110,.0),(1.45,.150,.100,.008),(1.51,.108,.080,.010),(1.55,.062,.060,.002)]
LOOSE=lambda v:v.y>.155 and v.z<1.24   # toile de parachute
OX,OZ=.0480,1.7680
def build(b):
    wT,wS=b.K.wT,b.K.wS
    b.torso(T,'suit',n=16)
    # cou long, col montant dont un cote est arrache
    b.loft('peau',[ring((0,y,z),a,c,10) for z,a,c,y in((1.520,.052,.052,.002),(1.575,.040,.043,-.006),(1.625,.038,.042,-.015),(1.665,.042,.046,-.024))],lambda v:CH if v.z<1.545 else {'neck':1} if v.z<1.64 else HD,caps=(0,0))
    n=17; R=[]
    for z0,a,c,o in((1.500,.108,.090,.010),(1.560,.092,.092,.012),(1.640,.118,.112,.020)):
        r=[]
        for j in range(n):
            t=math.radians(48+264*j/(n-1)); h=1 if j<11 else (.55,.72,.30,.48,.16,.10)[j-11]; z=1.500+(z0-1.500)*h; k=(z-1.500)/.140; r.append(V((lerp(.108,.120,k)*sp(math.sin(t),2.2),.012+.010*k-lerp(.088,.108,k)*sp(math.cos(t),2.2),z)))
        R.append(r)
    b.loft('suit',R+[[p*.94+V((0,0,p.z*.06)) for p in r] for r in R[::-1]],{'chest':.75,'neck':.25},caps=(0,0),closed=False)
    b.tube('liser',R[-1],[(.006,.006)]*n,{'chest':.75,'neck':.25},n=5)
    D=draper(b)
    # harnais de parachute : deux bretelles, sangle de poitrine, boucle ronde
    for x in(-1,1): ruban(b,'sangle',lisse([D((.058*x,.09,1.36),.008),D((.078*x,.07,1.47),.008),V((.092*x,.014,1.530)),D((.086*x,-.09,1.46),.009),D((.066*x,-.2,1.36),.009),D((.040*x,-.2,1.24),.009),D((.058*x,-.2,1.12),.009),D((.090*x,-.16,1.03),.009)],13),wT,.0165,.004)
    ruban(b,'sangle',lisse([D((.150,-.03,1.300),.008),D((.08,-.2,1.262),.013),D((0,-.2,1.250),.016),D((-.08,-.2,1.262),.013),D((-.150,-.03,1.300),.008)],9),wT,.0150,.004)
    disc(b,'acier',D((0,-.3,1.250),.012),(0,-1,.05),((0,.036),(.012,.036),(.018,.026)),wT,m=12); disc(b,'liser',D((0,-.3,1.250),.030),(0,-1,.05),((0,.018),(.005,.014)),wT,m=8)
    b.belt('sangle',1.030,.122,.096,h=.017,y=.002,n=18,th=.010); b.box('acier',(0,-.108,1.030),(.024,.007,.020),HP)
    for x in(-1,1): ruban(b,'sangle',lisse([V((.105*x,-.080,1.015)),V((.158*x,-.040,.925)),V((.168*x,.050,.885)),V((.110*x,.120,.930)),V((.070*x,.105,1.015))],9),wS,.0140,.004,dehors=lambda p:V((p.x,p.y,0)))
    # poche de carte sur la cuisse, jauge de poitrine brisee
    b.box('fond',D((.112,-.3,1.390),.006),(.026,.007,.020),CH,ax=V((1,.35,0)).normalized(),ay=V((-.35,1,0)).normalized()); b.box('lampe',D((.112,-.3,1.394),.014),(.017,.003,.008),CH,ax=V((1,.35,0)).normalized(),ay=V((-.35,1,0)).normalized())
    # sac de parachute ouvert, toile qui en deborde en lambeaux
    b.box('sangle',(0,.150,1.330),(.105,.052,.120),CH,bev=.18); b.box('fond',(0,.196,1.215),(.088,.018,.020),CH); b.box('acier',(.0,.205,1.385),(.030,.006,.016),CH)
    L=[(1.225,.085,.190),(1.120,.130,.232),(.980,.165,.238),(.830,.190,.262),(.690,.205,.285)]; m=11; R=[]; w=lambda v:wS(v) if v.z<1.03 else wT(v)
    for k,(z,a,y) in enumerate(L):
        r=[]
        for j in range(m): u=2*j/(m-1)-1; f=.026*math.cos(j*math.pi)*(k/4)**.6; c=(.0,.10,-.05,.16,.02,.22,-.03,.12,.26,.03,.20)[j]*(k==4)+(.0,.02,.0,.03,.0,.05,.0,.03,.06,.0,.05)[j]*(k==3); r.append(V((a*u,y+f-.045*u*u*(k/4),z+c)))
        R.append(r)
    b.loft('toile',R+[[p+V((0,-.008,.002)) for p in r] for r in R[::-1]],w,caps=(0,0),closed=False)
    for x,z in((-.095,.86),(.110,.92)): b.tube('corde',lisse([V((x*.7,.205,1.215)),V((x*1.35,.215,1.08)),V((x*1.62,.17,.98)),V((x*1.75,.175,z))],7),.0040,w,n=4,up=X)
    # manches, epaulettes, gants
    b.arm('suit',[(-.07,.042,.040),(-.035,.074,.070),(.02,.078,.074),(.10,.066,.062),(.20,.056,.052),(.275,.054,.050),(.34,.056,.049),(.42,.049,.042),(.475,.044,.037),(.474,.032,.026)],caps=(1,0),n=11)
    b.arm('liser',[(-.040,.060,.056),(-.036,.083,.078),(-.012,.088,.083),(-.010,.070,.066)],n=11); b.arm('fond',[(.225,.045,.041),(.232,.063,.058),(.262,.066,.062),(.300,.064,.058),(.308,.046,.041)])
    b.arm('gant',[(.415,.044,.038),(.418,.060,.053),(.440,.060,.053),(.500,.046,.039),(.530,.040,.031)],n=10); b.hand('gant',fingers=((.012,1.08),(-.031,1.05)),fat=1.02)
    b.arm('fond',[(.445,.050,.044),(.447,.0635,.056),(.474,.0605,.052),(.476,.046,.039)],'L'); b.loft('lampe',[ring(b.at(.460,.058,0)+U*o,r,r,8,A,S) for o,r in((0,.016),(.007,.013))],b.K.wA,'L')
    # jambes : combinaison fine, bottes hautes, un genou dechire
    pantalon(b,'suit',[(1.030,.120,.095,.003),(.985,.132,.103,.004),(.935,.145,.108,.005),(.885,.152,.108,.005)],((.040,.850),(.0,.847),(-.034,.850)),
        [(.835,.077,.092,.003),(.78,.074,.088,.002),(.70,.068,.081,.0),(.62,.061,.072,-.002),(.53,.055,.065,-.006),(.44,.052,.063,.004),(.36,.050,.062,.006),(.33,.044,.054,.006)],h=8)
    b.leg('fond',[(.590,.044,.050),(.585,.063,.076),(.53,.067,.083),(.475,.061,.075),(.470,.042,.050)],caps=(0,0),n=11)
    jambe(b,'botte',[(.395,.048,.058,.006),(.400,.063,.076,.006),(.340,.061,.073,.007),(.24,.052,.062,.006),(.16,.045,.052,.002),(.10,.046,.054,.0)]); jambe(b,'liser',[(.378,.056,.068,.006),(.380,.0665,.0795,.006),(.402,.0670,.0800,.006),(.404,.054,.066,.006)]); jambe(b,'sangle',[(.190,.044,.052,.004),(.192,.055,.065,.004),(.214,.057,.067,.004),(.216,.046,.054,.004)])
    soulier(b,'botte','sole',k=.96,L=1.14,top=.125,p=.020,talon=.018,bout=1.12)
    # tete : ovale haut, sans nez
    H=[(1.622,.044,.022,.020,-.034),(1.630,.060,.034,.036,-.032),(1.655,.074,.047,.060,-.030),(1.690,.081,.059,.080,-.030),(1.725,.084,.070,.092,-.029),(1.765,.084,.079,.100,-.028),(1.805,.087,.083,.105,-.026),(1.850,.084,.080,.104,-.022),(1.900,.066,.065,.088,-.014),(1.935,.040,.040,.056,-.006)]
    hd=lambda z,f,a,k,y,d=0:[V(((a+d)*sp(math.sin(t),2.2),y-((f if math.cos(t)>0 else k)+d)*sp(math.cos(t),2.2),z)) for t in(2*math.pi*i/20 for i in range(20))]
    b.loft('peau',[hd(*q) for q in H],HD)
    for x in(-1,1):
        c=V((OX*x,-.0830,OZ)); q=V((.50*x,-1,.02)).normalized(); u=q.cross(Z).normalized(); v=u.cross(q)
        e=lambda k,o,g=1.0:[c+q*o+u*.0285*k*g*math.cos(t)+v*.0400*k*g*math.sin(t) for t in(2*math.pi*i/14 for i in range(14))]
        b.loft('oeil',[e(1.0,-.012),e(.98,.006),e(.80,.0165),e(.48,.0225),e(.14,.0245)],HD)
        # paupiere lourde, l'air de tout savoir
        P=[]; 
        for o,k in((-.008,1.02),(.010,1.03),(.0215,.84),(.0285,.50)): P.append([c+q*o+u*.0300*k*math.cos(t)+v*max(.0100+(.004 if x>0 else -.001),.0425*k*math.sin(t)) for t in(math.pi*i/9 for i in range(10))])
        b.loft('paup',P,HD)
    # calotte de vol fendue, ampoule tordue
    C=[(1.812,.093,.089,.110,-.026,0),(1.845,.092,.089,.111,-.022,0),(1.890,.079,.078,.100,-.014,0),(1.925,.055,.056,.074,-.007,0),(1.948,.026,.028,.036,-.002,0)]
    b.loft('calotte',[hd(C[0][0],*[v-.010 for v in C[0][1:4]],C[0][4])]+[hd(*q[:5]) for q in C],HD); b.loft('liser',[hd(1.806,.088,.084,.105,-.026),hd(1.806,.099,.095,.116,-.026),hd(1.824,.099,.095,.117,-.025),hd(1.826,.088,.084,.106,-.025)],HD,caps=(0,0))
    b.tube('acier',[(.012,.004,1.940),(.018,.008,1.966),(.040,.012,1.982),(.046,.014,1.998)],[(.0065,.0065),(.005,.005),(.005,.005),(.005,.005)],HD,n=5,up=Y); b.ball('lampe',(.047,.014,2.008),.0165,HD,n=8,m=5)
    # grandes voiles laterales, tenues par des rayons ; celle de droite a pris un choc
    for x in(1,-1):
        o=V((.082*x,.004,1.790)); A_=[(-12,.150),(8,.205),(28,.250),(48,.262),(68,.225),(84,.150)] if x>0 else [(-12,.150),(8,.205),(26,.170),(44,.245),(60,.150),(76,.120)]
        g=lambda a,r:o+V((math.cos(math.radians(a))*x*r,.10*r+.55*r*r,math.sin(math.radians(a))*r)); top=[]; 
        for i,(a,r) in enumerate(A_):
            top.append(g(a,r))
            if i<len(A_)-1: a2,r2=A_[i+1]; top.append(g((a+a2)/2,(r+r2)/2*.86))
        mid=[g(a,r) for a,r in [(lerp(-12,84 if x>0 else 76,j/(len(top)-1)),.105) for j in range(len(top))]]; low=[g(a,.018) for a in [lerp(-12,84 if x>0 else 76,j/(len(top)-1)) for j in range(len(top))]]
        f=V((0,.0045,0)); rr=[low,mid,top]; b.loft('voile',[[p-f*(1 if k<2 else .3) for p in r] for k,r in enumerate(rr)]+[[p+f*(1 if k<2 else .3) for p in r] for k,r in reversed(list(enumerate(rr)))],HD,caps=(0,0),closed=False)
        for a,r in A_: b.tube('rayon',[g(a,.0),g(a,r*.5)+V((0,-.003,0)),g(a,r*1.05)],[(.0095,.0095),(.0062,.0062),(.0022,.0022)],HD,n=5,up=Y)
        disc(b,'liser',(.082*x,-.008,1.790),(x,-.25,.1),((-.004,.031),(.012,.031),(.018,.021)),HD,m=10)
    # pansement croise sur la voile abimee
    o=V((-.082,.004,1.790)); g=lambda a,r:o+V((-math.cos(math.radians(a))*r,.10*r+.55*r*r-.006,math.sin(math.radians(a))*r))
    pansement(b,'bande',g(34,.125),(1,0,.6),(0,-1,.2),.036,.011,HD); pansement(b,'bande',g(34,.125)-Y*.003,(-.5,0,1),(0,-1,.2),.036,.011,HD)
    # micro de bord
    b.tube('acier',[(.094,-.020,1.770),(.086,-.085,1.700),(.046,-.118,1.668)],[(.0038,.0038)]*3,HD,n=4); b.ball('fond',(.040,-.120,1.667),.0100,HD,n=7,m=4)
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'suit','toile','fond'); p=c.M('peau'); f=p&(z>1.60)&(y<-.02)
    m(p,'5a78cc',.55*st(.60,.72,noise(c.pos,46,31))*(st(.03,.07,ax)+st(-.05,.0,y)).clip(0,1)); m(p,'c4dcff',.45*st(.2,.9,-c.ny)*st(1.62,1.70,z)); m(f,'e08ab4',.40*st(.020,.004,np.hypot(ax-.050,(z-1.700)*1.2)))
    zz=z-1.6600-.0040*np.sin(x*48)-3.2*x*x; m(f,'2a2450',.95*st(.0024,.0010,np.abs(zz))*st(.036,.031,ax)); m(f,'6f8ede',.6*st(.007,.0,np.abs(zz+.0065))*st(.030,.016,ax)); [m(f,'34306a',.9*st(.0040,.0022,np.hypot((ax-.0080)*1.0,(z-1.7010)*.45)))]
    for k in(0,1,2): m(p&(z>1.55)&(z<1.63),'3d4c9c',.8*st(.0024,.0010,np.abs(z-1.578-.014*k-.25*(y+.02)))*st(.012,.022,ax))   # ouies
    e=c.M('oeil'); q=np.hypot((ax-OX-.0060)*1.05,(z-OZ+.0060)*.8); m(e,'fff0b0',.8*st(.028,.040,q)); m(e,'e8861a',.9*st(.0215,.0195,q)*st(.012,.020,q)); m(e&(((np.abs(z-OZ+.0060)/.0072)**2+(np.abs(ax-OX-.0060)/.0175)**2)<1),'120a1e'); m(e&(np.hypot(ax-OX+.004,z-OZ-.0045)<.0044),'ffffff'); c.glow[e]=.55
    s=c.M('paup'); m(s,'5f7cc8',.5*st(OZ+.022,OZ+.012,z)); c.glow[p|s]=.30; c.hd=p|s
    v=c.M('voile'); o=np.hypot(ax-.082,z-1.790); a=np.degrees(np.arctan2(z-1.790,ax-.082)); m(v,'ffd25a',.95*st(.13,.23,o)); m(v,'c23a5e',.85*st(.12,.03,o)); m(v,'c23a5e',.40*st(.25,.05,np.abs(((o*26)%1)-.5))*st(.24,.10,o)); c.glow[v]=.42
    # combinaison : fermeture eclair en biais, coutures, accrocs brules
    s=c.M('suit'); fr=s&(y<0)&(z>1.0); d=x-.030-.10*(1.40-z)*.35; m(fr&(z<1.50),'2a1c40',.9*st(.0060,.0045,np.abs(d))); m(fr&(z<1.50)&(np.abs((z*150)%1-.5)<.28),'d8dce4',.95*st(.0036,.0024,np.abs(d)))
    leg=s&(z<.86); l=np.arctan2(ax-.09,-y); m(leg,'ff7a52',.95*(np.abs(l-1.35)<.13)); arm=s&(ax>.21); m(arm,'ff7a52',.95*((np.abs(c.tarm-.135)<.010)|(np.abs(c.tarm-.165)<.005)))
    for (px,py,pz),r in(((-.075,-.10,1.150),.030),((.120,-.05,.700),.034),((-.110,-.07,.770),.026),((.105,-.05,1.330),.018),((-.255,-.03,1.360),.030),((.270,.03,1.345),.026)):
        q=c.pos-np.array([px,py,pz]); d=np.hypot(np.hypot(q[:,0]*.75,q[:,1]*.5),q[:,2]*1.25)+.014*(c.n2-.5); m(s,'241630',.85*st(r*1.55,r*1.05,d)); m(s,'e8a060',.75*st(r*1.02,r*.90,d)); m(s,'8fb4ea',1.*st(r*.88,r*.80,d))
    t=c.M('toile'); g=((x/np.maximum(.09,.09+(1.225-z)*.23))*2.5+20.25)%1; m(t,'e2492f',.95*(g<.5)); m(t,'3a2a24',.75*st(.86,.72,z+.10*(c.n2-.5))); c.glow[t]=.12
    k=c.M('calotte'); u=np.abs(x+.052-.045*np.abs(((z*28)%1)-.5)); m(k&(y<0),'2a2430',.95*st(.0030,.0014,u)*st(1.828,1.834,z)*st(1.915,1.905,z)); m(k,'e2492f',.95*(np.abs(x)<.011)*(y>-.0)); m(k&(np.hypot(ax-.052,z-1.868)<.004),'9aa4b4'); m(k,'8a7a66',.55*st(.60,.74,c.n1)); c.glow[k]=.15
    g=c.M('gant'); m(g,'b0a07e',.5*st(.5,.75,c.n1)); a=c.M('sangle'); m(a,'a8741c',.45*st(.6,.8,c.n1))
