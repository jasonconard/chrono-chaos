"""Createur de personnages, corps « homme » : memes regles, meme cuisson et memes formats que parts.py, sur le squelette de Bruno.
Blender -b --factory-startup -P parts_homme.py -- [piece ...]   -> src/assets/parts/homme/

Ce fichier ne contient que les mesures de l'homme et ses pieces ; la fabrication (couleurs, cuisson, export) est celle de parts.py, dont il remplace les mesures communes."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P
from parts import *
import bruno,marlow,donato,kevin

# ================= gabarit =================
K=bruno.K; CORPS='bruno'; SORTIE=os.path.normpath(os.path.join(HERE,'../../src/assets/parts/homme')); NR=16
CRANE=[r for r in bruno.F.rows if r[0]>=1.755]; BIG,LOW=1.04,.006
COU=(1.566,.0750,.0765,-.002)        # visage au-dessus, haut au-dessous
POIGNET=(.500,.0385,.0315)
CHEVILLE=(.110,.0390,.0460)
TAILLE=1.046                         # un haut rentre : demi-largeur .150 au plus ; un haut porte dehors : .172 au moins, et pas plus bas que .93 (.96 devant), sinon la cuisse le traverse en roulade
P.K,P.CORPS,P.SORTIE,P.NR,P.CRANE,P.BIG,P.LOW,P.COU,P.POIGNET,P.CHEVILLE,P.TAILLE=K,CORPS,SORTIE,NR,CRANE,BIG,LOW,COU,POIGNET,CHEVILLE,TAILLE
G=copy.copy(bruno.F); G.rows=[r for r in bruno.F.rows if r[0]<1.755]+CRANE; G.big,G.low=BIG,LOW   # la tete sur laquelle coiffures et chapeaux se posent
t1,t2=T('tissu1'),T('tissu2'); PEAU=(T('peau'),'skin')

# ================= visages =================
def cou(b):
    def w(v): t=sst(1.60,1.655,v.z); return {'neck':1-t,'head':t} if v.z>1.60 else K.wT(v)
    tube_ouvert(b,'peau',[P.anneau_cou()]+[ring((0,y,z),a,c,NR,ph=.5) for z,a,c,y in((1.585,.0672,.0715,-.009),(1.610,.0615,.0675,-.014),(1.640,.0600,.0670,-.018),(1.676,.0595,.0665,-.021))],w)
def oreilles(b): b.loft('oreille',[[V((.082+o,HY+.016+dy*m,1.738+dz*m)) for dy,dz in((-.014,-.030),(-.019,.022),(.004,.038),(.023,.023),(.011,-.020))] for o,m in((0,.7),(.022,.92),(.017,.5))],HD,'B')
def visage(F0,plus=None,barbe=None,peindre=None,levres=.62,fard=.45,**kw):
    """barbe : (couleur, force) de la barbe rasee ; plus(b,F) : moustache, double menton ; levres et paupieres restent discretes"""
    F=copy.copy(F0); F.__dict__.update(kw); F.rows=[r for r in F.rows if r[0]<1.755]+CRANE; F.big,F.low,F.oreilles,F.cou=BIG,LOW,0,0; g=copy.copy(F); BR=T('cheveux',.62)
    def build(b):
        F.visage(b); oreilles(b); cou(b)
        if plus: plus(b,F)
        F.grandir(b)
    @canaux('peau','cheveux','iris','levres','paupieres')
    def detail(c):
        q=lambda k,r,ref:rel(k,getattr(g,r),getattr(g,ref)); F.teint=T('peau'); F.rose=q('peau','rose','teint'); F.ombre=q('peau','ombre','teint'); F.clair=q('peau','clair','teint'); F.fard=T('paupieres'); F.lip=T('levres'); F.reflet=T('levres',1.3,1.35,1.35); F.trl=T('peau',.30,.22,.20)
        F.iris=(rel('iris',g.iris[0],g.iris[1]),T('iris'),rel('iris',g.iris[2],g.iris[1])); F.bc=BR; F.lum=.46; F.ta=.9; F.barbe=barbe
        c.alias={'6a4658':T('peau',.55,.45,.55)}; c.nue('peau','oreille'); hd=c.hd.copy(); mix=c.mix
        def doux(m,col,a=1.): mix(m,col,a*(levres if col is F.lip else fard if col is F.fard else 1))
        c.mix=doux; X_,Z_,A_,fv=F.portrait(c); c.mix=mix; c.hd|=hd
        if peindre: peindre(c,F,X_,Z_,A_,fv)
        c.nue('peau','oreille'); s=c.M('skin'); c.glow[s]=.46
    return dict(famille='visage',build=build,detail=detail,mats=dict(face=PEAU,skin=PEAU,peau=PEAU,oreille=PEAU,cil=('1c1410','plain'),sourcil=(BR,'hair')),uvk=dict(face=2.4,cil=.35,sourcil=1.0,oreille=1.2,skin=.4),voisins=('haut-blouson',))
RASE=T('peau',.60,.56,.58)
def moustache_bruno(b,F): bacchante(b,F,'sourcil',((-.001,1.6860,.004),(.012,1.6855,.005),(.024,1.6790,.004),(.034,1.6690,.002),(.0375,1.6620,.0)),[(.0078,.0070),(.0085,.0075),(.0075,.0065),(.0050,.0045),(.0010,.0010)])
def double_menton(b,F): b.ball('skin',(0,-.062,1.622),.060,HD,n=12,m=6,sq=(1.02,.82,.55))
# barbe courte de Lenny : collier, moustache fine et bouc, peints
LENNY=Tete(rows=[(1.614,.080,.034,.0),(1.620,.097,.050,.02),(1.640,.1010,.064,.05),(1.668,.0975,.0740,.075),(1.700,.0945,.0790,.090),(1.732,.0920,.0835,.096)],
    ox=.0368,oz=1.7440,ow=.0225,oh=.0112,cap=.0078,ob=.0116,tilt=.0010,ri=.84,iris=('1c100a','4e301c','8a5a34'),blanc='f4ece0',ombreoeil='a08a80',fard='6a4a40',fa=.40,fh=.012,trait='140c0a',tl=.70,aile=0,cils=0,pli=.7,
    bz=1.7715,bo=.0375,bl=.0230,bt=.0034,barc=.0030,binc=.0010,bv=.0038,mz=1.6600,mw=.0275,mc=4.0,ms=.0015,lu=.0056,ll=.0084,lq=.25,lip='9a5a50',reflet='c08a80',ra=.35,tm=.0009,
    nw=2.45,nd=.0165,nz=1.7050,nl=.0330,nb=.0010,narine=.8,creux=.0100,joue=.0080,jz=1.708,arc=.0040,lv=.0030,mt=.0065,teint='7d4c33',rose='94452c',ra_=.25,ombre='4a2617',clair='a56a48',cerne=.20,sillon=.30)
def barbe_lenny(c,F,x,z,ax,fv):
    f=c.M('face')|(c.M('skin')&(c.z>1.605)); k=T('cheveux',.55); n=.80+.20*c.n4; bouche=np.exp(-(ax/(F.mw*1.02))**2-((z-F.mz)/.0098)**2*1.)
    col=st(-.0035,.0035,1.6660+np.clip(ax-.030,0,1)*1.05-z)*st(.026,.036,ax+np.clip(1.648-z,0,1)*2.0); c.mix(f,k,.86*n*col*(1-.0*bouche))
    c.mix(fv,k,.86*n*st(.0030,.0012,np.abs(z-1.6815+ax*.16+ax**2*6))*st(.043,.038,ax)*st(.0006,.0022,ax)); c.mix(fv,k,.80*n*st(.0035,.0015,np.abs(ax-.0385+(z-1.66)*.10))*st(1.680,1.676,z)*st(1.640,1.645,z)); c.mix(fv,k,.80*n*st(.0050,.0025,ax)*st(1.6500,1.6480,z)*st(1.6360,1.6390,z))
# visage regulier de Dorian, le heros grec : arete droite, pommettes hautes, menton fendu
DORIAN=Tete(rows=[(1.617,.078,.030,.0),(1.623,.094,.045,.02),(1.641,.0980,.057,.05),(1.669,.0955,.0665,.075),(1.700,.0930,.0765,.090),(1.732,.0910,.0825,.096)],
    ox=.0362,oz=1.7440,ow=.0228,oh=.0122,cap=.0092,ob=.0124,tilt=.0014,ri=.88,iris=('1a2a18','4f7a3a','9ac070'),blanc='f6f0e8',ombreoeil='b89a90',fard='9a6a5a',fa=.35,fh=.012,trait='241610',tl=.70,aile=0,cils=0,pli=.6,
    bz=1.7730,bo=.0370,bl=.0225,bt=.0030,barc=.0034,binc=.0012,bv=.0036,mz=1.6610,mw=.0255,mc=5.0,ms=.0010,lu=.0042,ll=.0068,lq=.30,lip='b06a5c',reflet='dca090',ra=.35,tm=.0008,
    nw=1.55,nd=.0170,nz=1.7065,nl=.0370,nb=.0070,narine=.6,creux=.0100,joue=.0088,jz=1.712,arc=.0034,lv=.0022,mt=.0080,teint='e0a882',rose='d8705a',ra_=.30,ombre='9a5a42',clair='ffdcc0',cerne=.12,sillon=.12)
def fossette(c,F,x,z,ax,fv): c.mix(fv,F.ombre,.55*np.exp(-(ax/.0016)**2-((z-1.6290)/.0060)**2))

# ================= coiffures =================
def cheveux(build,peindre=None,oreilles=True,**k):
    @canaux('cheveux')
    def detail(c):
        if peindre: peindre(c)
    return dict(famille='coiffure',build=lambda b:(build(b),G.grandir(b)),detail=detail,mats=dict(hair=(T('cheveux'),'hair'),or_=('f0b93a','metal')),voisins=('visage-dorian',),regles=dict(oreilles=oreilles),**k)
def dome(b,L,y=.004,n=12): b.loft('hair',[[V((a*math.sin(2*math.pi*j/n),HY+y-c*math.cos(2*math.pi*j/n),z)) for j in range(n)] for a,c,z in L],HD,caps=(0,1))
def calotte(b,e,z=1.908):
    """ferme le haut d'une couronne (n=23) en repartant exactement de son premier anneau"""
    f,a,c=G.tour(z); R=[]
    for k,q in((1.004,z-.0008),(.70,z+.0085),(.36,z+.0135),(.04,z+.0145)):
        r_=[]
        for j in range(22):
            t=2*math.pi*j/22; d=e+(.0018 if j%2 else 0); r_.append(V(((a+d)*sp(math.sin(t),2.25)*k,HY-((f if math.cos(t)>0 else c)+d)*sp(math.cos(t),2.25)*k,q)))
        R.append(r_)
    b.loft('hair',R,HD,caps=(0,1))
def courte(b):   # Marlow, sans le chapeau : raie sur le cote, nuque degagee
    couronne(b,G,'hair',[(1.908,.0240,0),(1.898,.0225,0),(1.886,.0190,0),(1.870,.0155,0),(1.853,.0135,0),(1.846,.0125,36),(1.834,.0115,50),(1.812,.0100,58),(1.785,.0085,63),(1.768,.0078,67),(1.744,.0066,74),(1.730,.0062,99),(1.700,.0058,106),(1.676,.0046,114),(1.668,-.004,116)],n=23); calotte(b,.0240)
    for P_,r in(([(.040,.066,1.908),(.004,.096,1.886),(-.040,.100,1.860),(-.078,.076,1.828)],.021),([(.046,.040,1.914),(-.004,.076,1.914),(-.054,.080,1.880),(-.090,.046,1.830)],.022),([(.044,.066,1.902),(.062,.080,1.870),(.078,.066,1.836),(.086,.044,1.806)],.014)): b.tube('hair',[fc(*q) for q in P_],[(r*.6,.007),(r,.012),(r*.9,.010),(.003,.003)],HD,n=6,up=Z)
def banane(b):   # Eddie : volume gonfle vers l'avant, cotes plaques, queue de canard
    couronne(b,G,'hair',[(1.908,.0230,0),(1.898,.0215,0),(1.886,.0180,0),(1.868,.0145,0),(1.856,.0130,30),(1.842,.0120,46),(1.820,.0105,55),(1.795,.0095,61),(1.765,.0085,66),(1.744,.0075,72),(1.730,.0080,98),(1.700,.0085,106),(1.672,.0090,116),(1.650,.0075,128),(1.644,-.002,130)],n=23); calotte(b,.0230)
    Q=lisse([(0,HY+.060,1.886),(0,HY+.010,1.908),(0,HY-.045,1.924),(0,HY-.094,1.918),(0,HY-.113,1.886),(0,HY-.099,1.858)],9); L=[(.004,.030),(.018,.052),(.028,.064),(.034,.069),(.036,.070),(.034,.068),(.029,.062),(.020,.052),(.006,.040)]; R=[]   # une seule meche epaisse, creusee de sillons
    for i,(p,(e,l)) in enumerate(zip(Q,L)):
        d=(Q[min(i+1,8)]-Q[max(i-1,0)]).normalized(); n=d.cross(X).normalized(); n=n if n.dot(V((0,-.5,1)))>0 else -n; R.append([p+X*l*sp(math.cos(a),2.3)*(1+.12*abs(p.y)*math.sin(a))+n*e*sp(math.sin(a),2.3)*(1.08 if j%2 else .84) for j in range(20) for a in[2*math.pi*(j+.5)/20]])
    b.loft('hair',R,HD); b.tube('hair',[fc(.014,.104,1.868),fc(.028,.112,1.846),fc(.022,.103,1.826),fc(.010,.100,1.832)],[(.010,.007),(.009,.007),(.006,.005),(.002,.002)],HD,n=6)
def peindre_banane(c): c.mix(c.M('hair'),T('cheveux',1.9),.40*st(.55,.95,c.nz)); c.mix(c.M('hair'),T('cheveux',1.6),.30*st(.75,.95,np.sin(c.ang*26+c.z*22)))
def bouclee(b):   # Kevin, en plus frise : bosses en quinconce
    n=26; R=[]; L=[(1.931,.030,0),(1.922,.022,0),(1.905,.030,0),(1.880,.026,0),(1.861,.024,0),(1.849,.020,44),(1.822,.026,56),(1.796,.022,62),(1.768,.026,67),(1.742,.017,74),(1.724,.019,98),(1.702,.013,106),(1.684,.013,114),(1.672,-.003,117)]
    for i,(z,e,g) in enumerate(L):
        r=[]
        for j in range(n):
            t=math.radians(g+(360-2*g)*j/(n-1)); f,a,c=G.tour(min(z,1.905)); c=max(c,.080) if z<1.70 else c; a=max(a,.070) if z<1.70 else a; k=.55 if i==0 else 1; m=e+(.0052 if (i+j)%2 else -.0052)*(0<i<len(L)-1); r.append(V((k*(a+m)*sp(math.sin(t),2.15),HY-k*((f if math.cos(t)>0 else c)+m)*sp(math.cos(t),2.15),z+.004*math.sin(j*2.4+i*1.7))))
        if not g: r[-1]=r[0].copy()   # raccord devant, sinon une fente
        R.append(r)
    R=[[V((p.x*.05,HY+(p.y-HY)*.05,1.944)) for p in R[0]]]+R; b.loft('hair',R,HD,caps=(0,0),closed=False)
def peindre_bouclee(c):
    n=noise(c.pos,64,12); h=c.M('hair'); m=noise(c.pos,64,13); c.mix(h,T('cheveux'),.75); c.mix(h,T('cheveux',.5),.60*st(.46,.30,n)); c.mix(h,T('cheveux',.5),.35*st(.42,.28,m)); c.mix(h,T('cheveux',1.6),.45*st(.58,.78,n))
def longue(b):   # Johnny : mi-longs, en bataille, raie au milieu
    b.hair('hair',[(1.892,.086,.110,0,.0),(1.862,.097,.118,0,.0),(1.850,.101,.122,34,.0),(1.822,.105,.125,48,.0),(1.770,.109,.129,60,.002),(1.700,.113,.133,72,.006),(1.640,.111,.131,84,.012),(1.592,.100,.121,96,.018)],top=1.936,n=19,wav=-.06)
    for x in(-1,1):
        for P_,r in(([(.004,.064,1.920),(.030,.104,1.888),(.062,.106,1.850),(.092,.070,1.800),(.106,.036,1.742),(.104,.030,1.690)],.021),([(.006,.020,1.932),(.052,.062,1.908),(.092,.056,1.856),(.110,.024,1.790),(.114,.010,1.720)],.023)): b.tube('hair',[fc(q[0]*x,q[1],q[2]) for q in P_],[(r*.5,r*.4)]+[(r,r*.5)]*(len(P_)-2)+[(.003,.003)],HD,n=6)
        b.tube('hair',[fc(.100*x,-.020,1.76),fc(.116*x,-.026,1.69),fc(.118*x,-.040,1.62),fc(.106*x,-.050,1.572)],[(.016,.016),(.022,.020),(.018,.017),(.003,.003)],HD,n=6,up=X)
def degarnie(b):   # Bruno : couronne rase, meches rabattues
    couronne(b,G,'hair',[(1.822,-.001,84),(1.812,.0065,80),(1.785,.0085,76),(1.760,.0085,84),(1.738,.0075,98),(1.700,.0080,106),(1.668,.0060,116),(1.664,-.004,118)],n=23,h=.030)
def tresses(b):   # Lenny : calotte, puis deux couches de meches tombantes
    b.hair('hair',[(1.892,.084,.108,0,.0),(1.860,.095,.117,0,.0),(1.848,.099,.120,42,.0),(1.790,.105,.126,62,.0),(1.735,.103,.126,82,.0),(1.68,.094,.120,98,.004),(1.64,.082,.110,112,.006)],top=1.934,n=17); ln=lambda v:HD if v.z>1.60 else {'head':.6,'neck':.4}
    j=lambda i,k:math.sin(i*12.9898+k*78.233)*.5
    def dread(i,t,Q,r=.0145,anneau=False):
        t=math.radians(t); p=[V((q*.98*math.sin(t+.10*j(i,k)*k*.4),HY+.004-q*1.08*math.cos(t+.10*j(i,k)*k*.4),z)) for k,(q,z) in enumerate(Q)]; b.tube('hair',p,[(r*f,r*f) for f in([.8,1.1,.95,1.15,.95,1.1,.45][:len(p)-1]+[.45])],ln,n=5,up=X if abs(math.cos(t))>.5 else Y)
        if anneau: a=p[-3].lerp(p[-2],.5); d=(p[-2]-p[-3]).normalized(); disc(b,'or_',a-d*.010,d,((0,.010),(.001,.0190),(.019,.0190),(.020,.010)),ln(a),m=7)
    for i in range(15): t=66+228*i/14; e=.030*j(i,3); dread(i,t,[(.090,1.905),(.116,1.850),(.124,1.770),(.130,1.690),(.138,1.620),(.150,1.560+e)],anneau=i in(1,5,12))
    for i in range(12): t=46+268*i/11; e=.040*j(i,5); dread(i+40,t,[(.018,1.940),(.074,1.940),(.116,1.888),(.136,1.800),(.142,1.720),(.146,1.640+e)],.0155,anneau=i in(2,8))
    for x,t0 in((1,14),(-1,20)): dread(80+x,x*t0,[(.020,1.942),(.078,1.936),(.112,1.896)],.014); b.tube('hair',[fc(.030*x,.098,1.892),fc(.064*x,.104,1.862),fc(.092*x,.080,1.810),fc(.108*x,.050,1.735),fc(.112*x,.042,1.670)],[(.013,.013),(.0145,.0145),(.013,.013),(.0145,.0145),(.005,.005)],HD,n=5,up=X)
def peindre_tresses(c): h=c.M('hair'); c.mix(h,T('cheveux',.5),.55*(np.sin(c.z*330+c.ang*5)>.2)*(c.z<1.90)); c.mix(h,T('cheveux',1.6),.35*st(.4,.95,c.nz))

# ================= couvre-chef =================
def tasse(z=1.806,a=.0940,c=.1165,h=.112,n=(0,0,1)):
    """au-dessus de ce plan (un peu sous le bord du chapeau), les cheveux rentrent ; mesures avant grandir()"""
    n=V(n).normalized(); return dict(tasse=dict(centre=[0,round(1.66+(z-1.66)*BIG-LOW,4),round(-HY,4)],normale=[round(n.x,4),round(n.z,4),round(-n.y,4)],rayons=[a,h,c]))
def chapeau(build,peindre,nom,de,tissus,mats,tasse_,**k): return dict(famille='chapeau',nom=nom,de=de,tissus=tissus,build=lambda b:(build(b),G.grandir(b)),detail=canaux('tissu1','tissu2')(peindre),mats=mats,voisins=('visage-dorian',),regles=tasse_,**k)
def pencher(b,i0,R_,d=(0,0,0)):
    p0=V((0,HY,1.83))
    for i in range(i0,len(b.v)): b.v[i]=tuple(R_@(V(b.v[i])-p0)+p0+V(d))
def feutre(b):   # Marlow
    b.hat('feutre',[(.094,.114,.004,0),(.140,.158,-.002,.6),(.162,.184,-.004,1),(.164,.186,.004,1),(.140,.158,.008,.6),(.098,.118,.018,0)],[(.100,.120,.010),(.0985,.117,.070,.08),(.092,.110,.112,.20),(.075,.095,.128,.28),(.050,.072,.108,.24)],('galon',.012,.032,.104,.124),z0=1.822,curl=lambda t:.040*max(0,-math.cos(t))**1.5-.022*max(0,math.cos(t))**2+.014*abs(math.sin(t))); pencher(b,0,Rx(-5)@Ry(3),(0,.002,.002))
def peindre_feutre(c): c.tissu('feutre','galon',pli=.08); f=c.M('feutre'); c.mix(f,T('tissu1',1.45),.35*st(.45,.95,c.nz))
def cowboy(b):   # le Cow-boy : bords releves sur les cotes, calotte haute pincee
    b.hat('cuir',[(.094,.114,.004,0),(.150,.170,-.002,.35),(.200,.214,-.004,1),(.203,.217,.005,1),(.150,.170,.009,.35),(.098,.118,.020,0)],[(.100,.120,.010),(.098,.117,.075,.10),(.090,.110,.130,.26),(.070,.092,.148,.36),(.044,.068,.124,.32)],('galon',.013,.030,.105,.125),z0=1.822,n=28,curl=lambda t:.072*abs(math.sin(t))**2.6-.026*abs(math.cos(t))**2); b.box('boucle',V((0,HY-.124,1.850)),(.013,.004,.012),HD); pencher(b,0,Rx(-2))
def peindre_cowboy(c): c.tissu('cuir','galon',pli=.10); f=c.M('cuir'); c.mix(f,T('tissu1',1.4),.35*st(.45,.95,c.nz)); c.mix(f,T('tissu1',.6),.35*st(.52,.72,c.n1))
def casquette(b):   # Lenny : six panneaux, visiere courbe
    y0=HY+.002; q=lambda a,c,z,y=0:[V((a*math.sin(t),y0+y-c*math.cos(t),z+.010*math.cos(t))) for t in(2*math.pi*i/24 for i in range(24))]
    b.loft('toile',[q(.092,.112,1.812),q(.1005,.1215,1.811),q(.1025,.1235,1.835),q(.1010,.1210,1.868),q(.0900,.1070,1.904),q(.0620,.0740,1.932),q(.0250,.0300,1.944),q(.004,.005,1.946)],HD,caps=(0,1)); b.ball('bouton',(0,y0,1.948),.010,HD,n=8,m=4,sq=(1,1,.7))
    R=[]
    for k in range(11):
        t=math.radians(-62+124*k/10); u=k/5-1; L=.082*math.sqrt(max(0,1-abs(u)**2.6)); a=V((.1000*math.sin(t),y0-.1210*math.cos(t),1.819+.010*math.cos(t))); d=V((math.sin(t)*.35,-1,0)).normalized(); z=-.030*(abs(u)**2)*1.0; R.append([a+Z*z*.2,a+d*L*.5+Z*(z*.7+.003-.005),a+d*L+Z*(z-.012),a+d*(L+.001)+Z*(z-.018),a+d*L*.5+Z*(z*.7-.010),a+Z*(z*.2-.008)])
    b.loft('visiere',R,HD)
def peindre_casquette(c):
    c.tissu('toile','visiere','bouton',pli=.06); m=c.M('toile'); a=np.arctan2(c.x,-(c.y-HY)); c.line(m,(((a*6/(2*np.pi))+.5)%1)-.5,.010,T('tissu1',.55),.75); v=c.M('visiere')
    r=np.hypot(c.x,(c.z-1.862)); k=m&(c.y<HY-.03); c.mix(k,T('tissu2'),st(.0225,.0215,r)); c.mix(k,T('tissu1',.8),st(.0165,.0155,np.hypot(c.x,c.z-1.862))*1.); c.mix(k,T('tissu2'),st(.0040,.0032,np.abs(c.x-(c.z-1.862)*.45))*st(.0165,.0155,r))
def tricorne(b):   # Rascasse, sans tete de mort
    c=V((0,HY+.004,1.824)); up=lambda t:.5-.5*math.cos(3*t); n=36
    L=lambda k,o,h,zz:[c+V(((.100*(1-k)+(.250-.108*up(t))*k+o)*math.sin(t),-(.120*(1-k)+(.256-.104*up(t))*k+o)*math.cos(t),zz+k**.8*(.004+h*up(t)))) for t in(2*math.pi*i/n for i in range(n))]
    b.loft('feutre',[L(0,0,0,.0),L(.5,.004,.105,-.004),L(1,.006,.108,-.004),L(1,-.004,.110,.004),L(.5,-.008,.105,.006),L(0,-.004,0,.010)],HD,caps=(0,0)); b.loft('galon',[L(1,.004,.098,-.008),L(1,.011,.108,-.004),L(1,.009,.114,.010),L(1,-.008,.114,.010),L(1,-.010,.104,.0)],HD,caps=(0,0))
    cr=lambda a,bb,z:[c+V((a*sp(math.sin(t),2.2),-bb*sp(math.cos(t),2.2),z)) for t in(2*math.pi*i/16 for i in range(16))]; b.loft('feutre',[cr(.101,.121,.0),cr(.101,.120,.06),cr(.092,.110,.100),cr(.060,.075,.116)],HD,caps=(0,1)); pencher(b,0,Rx(-3))
def peindre_tricorne(c): c.tissu('feutre','galon',pli=.10); f=c.M('feutre'); c.mix(f,T('tissu1',1.5),.30*st(.45,.95,c.nz))

# ================= hauts =================
wP=hanches(.060)
RENTRE=[(1.000,.146,.110,-.004),(1.050,.147,.112,-.006),(1.10,.156,.122,-.010)]   # pris dans la ceinture
TORSE=[(1.20,.166,.125,-.009),(1.31,.189,.133,-.003),(1.41,.203,.137,.008),(1.485,.176,.116,.016)]
def avant_bras(b,t0): r=[q for q in((.10,.070,.065),(.16,.066,.061),(.22,.058,.054),(.275,.054,.050),(.34,.061,.052),(.42,.051,.043)) if q[0]>t0-.06]; tube_ouvert(b,'peau',[ring(K.SH+A*t_,a_,c_,10,U,S,2.0,.5) for t_,a_,c_ in r]+[P.anneau_poignet()],K.wA,'B')
def col_chemise(b,pid,ouvert=0,w={'chest':.6,'neck':.4}):
    """col rabattu ; ouvert : ecarte les pointes (m)"""
    o=ouvert; arcs(b,pid,[(1.540,.090,.088,.003),(1.572,.0775,.0815,-.005),(1.586,.0750,.0795,-.008)],3+o*600,357-o*600,n=15,w=w,e=2.05,th=.006)
    for x in(-1,1): b.loft(pid,[[V((q[0]*x,q[1],q[2])) for q in s] for s in(((.005+o,-.0885,1.584),(.005+o,-.0975,1.580),(.022+o,-.1165-o*.3,1.535),(.020+o,-.109-o*.3,1.535)),((.036+o,-.079,1.588),(.040+o,-.087,1.585),(.058+o*1.4,-.124,1.503),(.055+o*1.4,-.116,1.503)),((.068,-.046,1.590),(.076,-.050,1.587),(.103,-.080,1.530),(.097,-.075,1.530)),((.076,.004,1.590),(.084,.004,1.587),(.108,.010,1.546),(.102,.010,1.546)),((.052,.062,1.590),(.057,.069,1.587),(.073,.092,1.550),(.069,.086,1.550)),((.0,.074,1.590),(.0,.082,1.587),(.0,.108,1.550),(.0,.100,1.550)))],w)
def manche(b,pid,k=1.0,poignet=None):
    b.arm(pid,[(t,a*k,c*k) for t,a,c in((-.07,.048,.044),(-.035,.083,.079),(.02,.093,.088),(.10,.084,.079),(.20,.072,.066),(.275,.069,.062),(.36,.064,.056),(.455,.055,.047))],caps=(1,0),n=11); b.arm(poignet or pid,[(.446,.044,.037),(.448,.0560,.0480),(.490,.0530,.0450),(.492,.041,.034)],n=11); avant_bras(b,.44)
def cravate(b,pid,D,z1=1.095,w=.036):
    b.box(pid,(0,-.113,1.554),(.019,.014,.018),{'chest':.8,'neck':.2},taper=.8); q=[D((0,-.3,z),.007) for z in(1.530,1.47,1.39,1.30,1.20,z1+.036,z1)]; q[0].y=-.120; b.tube(pid,q,[(.013,.007),(w*.55,.006),(w*.75,.0055),(w*.92,.0055),(w,.0055),(w,.0055),(.003,.002)],K.wT,n=6,up=Y,e=3)
def chemise(b):   # Marlow, sans l'imper
    P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); D=draper(b); manche(b,'chemise'); col_chemise(b,'col',.004); cravate(b,'cravate',D)
def peindre_chemise(c):
    c.tissu('chemise','col','cravate',pli=.18); c.nue('peau'); m=c.M('chemise')&(c.y<0)&(c.ax<.2); c.line(m,c.ax-.017,.0012,T('tissu1',.62),.8); q=np.maximum(np.abs(c.x-.098)-.034,np.abs(c.z-1.345)-.040); c.line(m&(c.x>0),q,.0014,T('tissu1',.6),.8); c.line(m&(c.x>0)&(q<0),c.z-1.366,.0014,T('tissu1',.6),.7); t=c.M('cravate'); c.stripes(t,(c.z+c.x*1.3)*24,.28,T('tissu2',1.75),.85); c.line(c.M('chemise')&(c.tarm>.40),c.tarm-.456,.0015,T('tissu1',.6),.7)
def col_rond(b,pid,z=1.500):
    f=lambda q:[float(np.interp(q,[1.485,1.522,1.550],r)) for r in((.176,.122,.086),(.116,.096,.082),(.016,.012,.005))]; b.loft(pid,[ring((0,y,q),a+d,c+d,NR,e=2.2,ph=.5) for q,d in((z-.014,-.006),(z-.012,.0045),(z+.004,.0050),(z+.005,-.006)) for a,c,y in[f(q)]],K.wT,caps=(0,0))
def blouson(b):   # Eddie : cuir zippe, ouvert sur un tee-shirt
    P.buste_commun(b,'tee',RENTRE+TORSE+[(1.500,.153,.1078,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)],1.500); col_rond(b,'tee',1.500)
    arcs(b,'cuir',[(1.055,.188,.152,-.003,33,327),(1.12,.186,.148,-.004,31,329),(1.22,.192,.150,-.005,30,330),(1.33,.214,.158,-.003,29,331),(1.42,.220,.154,.008,31,329),(1.49,.197,.128,.016,35,325),(1.55,.116,.101,.012,46,314)],0,0,n=19); arcs(b,'bord',[(1.006,.180,.146,-.002),(1.010,.188,.154,-.002),(1.058,.189,.153,-.003),(1.062,.181,.145,-.003)],34,326,n=19)
    arcs(b,'cuir',[(1.540,.110,.100,.012),(1.572,.112,.104,.014),(1.612,.122,.112,.018),(1.614,.113,.103,.018)],56,304,n=13,w={'chest':.75,'neck':.25})
    for x in(-1,1):
        b.tube('cuir',[(.090*x,-.084,1.560),(.128*x,-.134,1.47),(.098*x,-.168,1.36)],[(.024,.008),(.040,.008),(.010,.006)],CH,n=5,up=X); b.tube('acier',[(.112*x,-.156,1.31),(.108*x,-.146,1.20),(.106*x,-.142,1.03)],[(.004,.004)]*3,K.wT,n=4); disc(b,'acier',(.128*x,-.150,1.450),(.3*x,-1,0),((0,.008),(.006,.005)),CH,m=6)
        b.tube('acier',[(.150*x,-.128,1.235),(.176*x,-.088,1.165)],[(.004,.004)]*2,K.wT,n=4); b.tube('cuir',[(.10*x,.02,1.553),(.200*x,.03,1.511)],[(.024,.007),(.020,.007)],{'clavicle.L' if x>0 else 'clavicle.R':1},n=5)
    b.arm('cuir',[(-.07,.054,.049),(-.035,.092,.086),(.02,.101,.095),(.10,.092,.086),(.20,.081,.074),(.30,.075,.067),(.42,.067,.058),(.452,.066,.057)],caps=(1,0),n=11); b.arm('bord',[(.446,.052,.044),(.448,.063,.054),(.488,.058,.049),(.490,.042,.034)],n=11); avant_bras(b,.44)
def peindre_blouson(c):
    c.tissu('tee'); c.nue('peau'); k=c.M('cuir'); c.mix(k,T('tissu1',1.6),.40*st(.55,.8,c.n1)); c.line(k&(c.y>.05)&(c.z>1.07),c.z-1.42,.0028,T('tissu1',.45),.8); c.line(k&(c.y>.05)&(c.z>1.07)&(c.z<1.42),c.ax-.075,.0024,T('tissu1',.45),.7); c.line(k&(c.tarm>.05),c.tarm-.27,.002,T('tissu1',.5),.6)
    b=c.M('bord'); c.mix(b,T('tissu1',.5),.55*(np.abs(((np.where(c.ax>.28,c.y*9,c.ang*14))%1)-.5)<.20))
def patte(b,pid,J,z0,z1,l,w,d=.004):
    """bande de boutonnage : ferme le devant d'une coque"""
    I=lambda z,k:float(np.interp(z,[q[0] for q in J],[q[k] for q in J])); f=lambda x,z,o:V((x,I(z,3)-I(z,2)*(1-abs(x/I(z,1))**2.4)**(1/2.4)-o,z)); b.loft(pid,[[f(x,z,o) for x,o in((-l,-.002),(-l,d),(0,d+.001),(l,d),(l,-.002))] for z in np.linspace(z0,z1,6)],w)
def gilet(b):   # le Cow-boy : gilet boutonne, chemise aux manches roulees
    P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); D=draper(b); col_chemise(b,'chemise',.012)
    J=[(.992,.177,.152,-.004,1.5),(1.045,.174,.149,-.007,.5),(1.12,.173,.142,-.010,.5),(1.21,.178,.141,-.010,.8),(1.29,.193,.146,-.006,10),(1.37,.206,.152,.002,20),(1.44,.203,.148,.012,29),(1.495,.176,.127,.018,40),(1.532,.122,.108,.016,56)]
    b.shell('gilet',J,w=wP,n=23,dz=lambda k,j,n:(-.026*max(0,1-abs(min(j,n-1-j)-1.5)/2.) if k==0 else 0)); patte(b,'gilet',J,.990,1.250,.014,wP); E=draper(b)
    for x in(-1,1): revers(b,'revers',J,[(1.225,.006),(1.29,.030),(1.37,.042),(1.44,.040),(1.495,.030),(1.525,.020)],K.wT,x,.005)
    for z in(1.205,1.150,1.095,1.040): b.ball('laiton',E((.0,-.3,z),.002),.0085,K.wT,n=7,m=3,sq=(1,.6,1))
    for s in(-1,1): p=E((.112*s,-.25,1.100),.002); n=V((.62*s,-1,.0)).normalized(); b.box('revers',p,(.034,.005,.009),K.wT,ax=n.cross(Z).normalized(),ay=n,az=Z,bev=.2)
    b.arm('chemise',[(-.07,.048,.044),(-.035,.086,.082),(.02,.098,.093),(.10,.092,.087),(.17,.084,.078),(.215,.080,.074)],caps=(1,0),n=11); b.arm('chemise',[(.200,.062,.056),(.198,.080,.074),(.246,.078,.071),(.250,.058,.052)],n=11); avant_bras(b,.24)
def peindre_gilet(c):
    c.tissu('gilet','chemise','revers'); c.nue('peau'); s=c.M('chemise'); u=np.where((c.ax>.21)|(c.tarm>.05)&(c.ax>.2),np.arctan2(c.y-.012,(c.ax-.200)*s2+(c.z-1.445)*s2)*2.2,c.ang*4.6); c.stripes(s&(c.z<1.545),u*1.4,.12,T('tissu2',.58),.55); g=c.M('gilet'); c.line(g&(c.y<0)&(c.z<1.24),c.x-.012,.0012,T('tissu1',.5),.8); c.mix(g&(c.y>.02),T('tissu1',.72),.8); c.line(g&(c.y<0),c.z-1.004,.0012,T('tissu1',.55),.6)
def veste(b):   # Vinnie : veste croisee a rayures, cravate
    P.buste_commun(b,'chemise',RENTRE+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); D=draper(b); col_chemise(b,'chemise',.004); cravate(b,'cravate',D,1.16,.032)
    J=[(.930,.198,.168,-.002,4),(.985,.190,.162,-.005,3),(1.05,.186,.157,-.008,2),(1.14,.185,.152,-.010,2),(1.24,.199,.158,-.008,6),(1.34,.221,.164,-.001,15),(1.43,.227,.160,.010,23),(1.50,.200,.132,.018,33),(1.548,.124,.105,.013,46)]
    b.shell('veste',J,w=wP,n=25,dz=lambda k,j,n:.034*max(0,math.cos(2*math.pi*j/(n-1))) if k==0 else .012*max(0,math.cos(2*math.pi*j/(n-1))) if k==1 else 0); patte(b,'veste',J,.968,1.190,.020,wP); E=draper(b)
    for x in(-1,1): revers(b,'revers',J,[(1.135,.010),(1.20,.050),(1.30,.082),(1.385,.098),(1.412,.100),(1.420,.054),(1.442,.070),(1.496,.050),(1.530,.030)],K.wT,x,.006)
    for x,z in((.058,1.105),(.058,1.035),(-.058,1.105),(-.058,1.035)): b.ball('bouton',E((x,-.3,z),.002),.0115,wP,n=7,m=3,sq=(1,.6,1))
    p=E((.118,-.25,1.375),.010); n=V((.45,-1,.1)).normalized(); u=n.cross(Z).normalized(); b.plate('mouchoir',[p+u*.024-Z*.016,p-u*.024-Z*.016,p-u*.020+Z*.012,p-u*.006+Z*.024,p+u*.006+Z*.010,p+u*.020+Z*.022][::1],.007,n,CH)
    for s in(-1,1): p=E((.145*s,-.25,1.010),.002); n=V((.75*s,-1,.0)).normalized(); b.box('revers',p,(.042,.006,.012),wP,ax=n.cross(Z).normalized(),ay=n,az=Z,bev=.2)
    b.arm('veste',[(-.08,.054,.050),(-.045,.096,.090),(.02,.106,.101),(.10,.093,.087),(.20,.082,.076),(.275,.078,.072),(.36,.074,.066),(.468,.067,.058),(.466,.050,.042)],caps=(1,0),n=12); b.arm('chemise',[(.448,.044,.037),(.450,.0555,.0475),(.490,.0530,.0450),(.492,.041,.034)]); avant_bras(b,.44)
def peindre_veste(c):
    c.tissu('veste','revers','chemise','cravate'); c.nue('peau'); k=c.M('veste'); bras=(c.ax>.232)&(c.z>1.0)|(c.tarm>.05)&(c.z>1.05)&(c.ax>.225); u=np.where(bras,np.arctan2((c.ax-.200)*s2+(c.z-1.445)*s2,.012-c.y)*3.4,c.ang*7); c.stripes(k,u*.8,.11,T('tissu1',1.7),.65); c.mix(c.M('revers'),T('tissu1',.7),.6); t=c.M('cravate'); c.stripes(t,(c.z-c.x*1.3)*26,.24,T('tissu2',.5),.8); c.line(k&(c.y<0)&(c.z<1.20),c.x+.017,.0018,T('tissu1',.45),.85)
def capuche(b,pid,dedans):
    """capuche rabattue : un anneau autour du cou, qui s'ouvre et pend dans le dos"""
    n=20; w=lambda v:{'chest':.85,'neck':.15}
    def R(a0,c0,z0,a1,c1,z1): # devant (0) -> dos (1)
        r=[]
        for i in range(n): t=2*math.pi*i/n; k=(.5-.5*math.cos(t))**1.3; a,c,z=lerp(a0,a1,k),lerp(c0,c1,k),lerp(z0,z1,k); r.append(V((a*math.sin(t),.004-c*math.cos(t),z)))
        return r
    b.loft(pid,[R(.108,.104,1.512,.120,.108,1.500),R(.128,.126,1.512,.158,.168,1.452),R(.128,.128,1.530,.166,.196,1.490),R(.112,.114,1.556,.150,.176,1.560),R(.096,.100,1.568,.126,.140,1.604)],w,caps=(0,0)); b.loft(dedans,[R(.096,.100,1.568,.126,.140,1.604),R(.085,.088,1.558,.110,.118,1.592),R(.078,.080,1.535,.092,.092,1.545)],w,caps=(0,0))
def sweat(b):   # Lenny, en survetement : sweat a capuche, poche ventrale
    P.buste_commun(b,'sweat',[(1.020,.174,.142,-.003),(1.045,.189,.156,-.005),(1.10,.192,.156,-.008),(1.20,.190,.148,-.009),(1.31,.203,.149,-.003),(1.41,.213,.149,.008),(1.485,.186,.125,.016),(1.525,.126,.103,.012),(1.548,.090,.086,.004)],1.525,wP,fond=False)
    b.loft('cote',[ring((0,y,z),a,c,20,e=2.4,ph=.5) for z,a,c,y in((.980,.166,.134,-.002),(.976,.180,.148,-.002),(1.026,.183,.151,-.004),(1.032,.172,.140,-.004))],wP,caps=(0,0)); D=draper(b); capuche(b,'sweat','doublure')
    for x in(-1,1): b.tube('cordon',[(.030*x,-.116,1.540),(.034*x,-.146,1.500),D((.036*x,-.3,1.44),.004),D((.034*x,-.3,1.372),.005)],[(.0045,.0045)]*4,CH,n=5,up=X)
    b.arm('sweat',[(-.07,.054,.049),(-.035,.092,.087),(.02,.102,.097),(.10,.094,.088),(.20,.084,.077),(.30,.079,.071),(.42,.074,.065),(.455,.066,.057)],caps=(1,0),n=11); b.arm('cote',[(.446,.052,.044),(.448,.061,.052),(.488,.055,.047),(.490,.042,.034)],n=11); avant_bras(b,.44)
def peindre_sweat(c):
    c.tissu('sweat','doublure','cote','cordon',pli=.24); c.nue('peau'); b=c.M('cote'); c.mix(b,T('tissu2',.6),.55*(np.abs(((np.where(c.ax>.28,np.arctan2(c.y-.012,(c.ax-.200)*s2+(c.z-1.445)*s2)*4,c.ang*13))%1)-.5)<.20)); k=c.M('sweat'); m=k&(c.tarm>.06)&(c.ax>.225)
    for t in(.115,.150): c.mix(m,T('tissu2'),st(.0115,.0100,np.abs(c.tarm-t)))
    q=np.maximum(np.abs(c.x)-np.interp(c.z,[1.095,1.175],[.112,.066]),c.z-1.175); w=k&(c.y<-.08)&(c.z>1.036); c.mix(w,T('tissu1',1.12),.8*st(.001,-.001,q)); c.line(w,q,.0022,T('tissu1',.5),.85); c.line(k&(c.ax<.2)&(c.z>1.05),c.tarm+.040,.0018,T('tissu1',.6),.6)
def fleurs(b):   # Johnny : chemise a fleurs, ouverte sur un tee-shirt
    P.buste_commun(b,'tee',RENTRE+TORSE+[(1.500,.153,.1078,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)],1.500); col_rond(b,'tee',1.500)
    J=[(.930,.202,.170,.000,31),(1.00,.196,.160,-.003,28),(1.06,.191,.153,-.005,27),(1.14,.190,.150,-.006,26),(1.24,.200,.154,-.005,27),(1.33,.217,.163,-.003,29),(1.42,.223,.157,.008,33),(1.49,.200,.131,.016,42),(1.545,.122,.104,.012,55)]
    b.shell('chemise',J,w=wP,n=23,dz=lambda k,j,n:.022*abs(math.cos(math.pi*j/(n-1)))**1.5 if k==0 else 0)
    for x in(-1,1): b.loft('chemise',[[V((p[0]*x,p[1],p[2])) for p in q] for q in(((.050,.082,1.566),(.050,.094,1.564),(.062,.112,1.530),(.062,.098,1.528)),((.096,.020,1.584),(.105,.022,1.582),(.132,.030,1.537),(.122,.026,1.536)),((.082,-.066,1.572),(.088,-.076,1.571),(.140,-.076,1.514),(.132,-.066,1.512)),((.068,-.108,1.524),(.070,-.119,1.524),(.168,-.147,1.446),(.162,-.137,1.444)),((.080,-.131,1.460),(.082,-.142,1.460),(.146,-.164,1.402),(.142,-.154,1.402)))],CH)
    E=draper(b); [b.ball('bouton',E((x,-.3,z),.002),.0080,K.wT,n=6,m=3) for x,z in((.134,1.31),(.122,1.21),(.120,1.11),(.123,1.01))]
    b.arm('chemise',[(-.08,.054,.049),(-.045,.096,.090),(.02,.105,.099),(.10,.104,.098),(.19,.108,.102),(.196,.099,.093),(.17,.072,.066)],caps=(1,0),n=12); avant_bras(b,.17)
def peindre_fleurs(c):
    c.tissu('chemise','tee',pli=.12); c.nue('peau'); m=c.mix; s=c.M('chemise'); bras=s&(c.ax>.245)|(s&(c.ax>.215)&(c.z>1.36)); v=(c.ax-.200)*s2+(c.z-1.445)*s2; U_=np.where(bras,np.arctan2(c.y-.012,v)*.10+3,np.arctan2(c.x,-c.y)*.20); W_=np.where(bras,c.tarm+5,c.z)
    def cases(taille,g):
        i=np.floor(W_/taille); u=U_/taille+.5*(i%2); j=np.floor(u); h=lambda k:(np.sin(i*127.1+j*311.7+g*k*74.7)*43758.5453)%1; return (u-j-.5-(h(1)-.5)*.22)*taille,(W_/taille-i-.5-(h(2)-.5)*.22)*taille,h(3),h(4)
    x,z,a,b=cases(.105,3); t=np.arctan2(z,x)+a*6.28; r=np.hypot(x,z)   # palmes
    for k in range(5): d=t-(k-2)*.62; d=(d+np.pi)%(2*np.pi)-np.pi; m(s&(np.abs(d)*r<.0075*np.sin(np.clip(r/.056,0,1)*np.pi)**.6)&(r<.056),T('tissu1',.48))
    x,z,a,b=cases(.150,7); t=np.arctan2(z,x)+a*6.28; r=np.hypot(x,z); R=.040*(.62+.38*np.abs(np.cos(2.5*t))); f=s&(r<R); m(s&(r<R+.005),'fff3dc'); m(f,T('tissu2')); m(f&(b<.45),T('tissu2',1.5),.8); m(f&(np.abs(np.cos(2.5*t))>.985)&(r<R*.8),T('tissu2',.5),.7); m(s&(r<.0085),'ffe27a')

# ================= bas =================
BASSIN=[(1.034,.156,.121,-.006),(.985,.171,.130,-.003),(.935,.187,.134,.001),(.888,.197,.129,.004)]; FOURCHE=((.048,.852),(.0,.849),(-.044,.852))
def ourlet(b,i0,h=.040,z0=.17):
    """le bas des jambes remonte devant, sur le cou-de-pied : l'ourlet ne rentre pas dans la chaussure"""
    for i in range(i0,len(b.v)):
        x,y,z=b.v[i]
        if z<z0: k=sst(z0,.10,z)*sst(.05,-.07,y); b.v[i]=(x,y,z+h*k)
def bas(b,pid,L,h=8,**k): i=len(b.v); pantalon(b,pid,BASSIN,FOURCHE,L,h=h,**k); ourlet(b,i)
def ceinture(b,pid,boucle=None):
    P.ceinture(b,pid,.158,.123,-.006)
    if boucle: b.box(boucle,(0,-.139,1.028),(.024,.006,.018),K.wT); b.box(pid,(0,-.1415,1.028),(.015,.006,.010),K.wT)
def tour_jambe(b,pid,L): i=len(b.v); jambe(b,pid,L); ourlet(b,i)
def jean(b):   # Eddie : jambe droite, large ourlet retourne
    bas(b,'jean',[(.838,.103,.121,.003),(.785,.100,.115,.001),(.72,.094,.107,.0),(.62,.083,.096,-.002),(.565,.081,.093,-.005),(.52,.079,.091,-.006),(.47,.076,.088,.0),(.38,.077,.093,.006),(.27,.073,.087,.006),(.17,.071,.085,.004),(.130,.071,.085,.004)]); ceinture(b,'cuir','acier')
    tour_jambe(b,'ourlet',[(.108,.062,.074,.004),(.105,.078,.093,.004),(.160,.080,.095,.004),(.163,.066,.079,.004)])
def peindre_jean(c):
    c.tissu('jean','ourlet',pli=.22); j=c.M('jean'); c.mix(j,T('tissu1',1.6),.42*st(.35,1,-c.ny)*st(.92,.80,c.z)*st(.36,.60,c.z)); c.mix(j,T('tissu1',.6),.30*st(.5,.8,c.n1)); s=T('tissu1',2.4,1.7,.8); lat=np.abs(np.arctan2(c.ax-np.interp(c.z,[0,.13,.53,.965],[K.ank,K.ank,K.knee,K.hipx+.012]),-c.y)-1.571); c.line(j&(c.z<.90)&(c.ax>.15),(lat-.05)*.09,.0014,s,.7)
    p=np.maximum(np.abs(c.ax-.088)-.040,np.abs(c.z-.935)-.046+np.abs(c.ax-.088)*.35*(c.z<.93)); c.mix(j&(c.y>.05),T('tissu1',.88),.8*st(.001,-.001,p)); c.line(j&(c.y>.05),p,.0016,s,.8); c.line(j&(c.y>.05)&(p<0),c.z-.952+.35*np.abs(c.ax-.088),.0014,s,.7); c.line(j&(c.y<-.05)&(c.z>.90)&(c.z<1.0),(np.hypot(c.ax-.165,c.z-1.01)-.062),.0014,s,.8); c.line(j&(c.y<0)&(c.z>.90),c.x-.010,.0014,s,.7)
    o=c.M('ourlet'); c.mix(o,T('tissu1',1.75),.8)
def pinces(b):   # Marlow : pli marque, revers en bas
    bas(b,'pant',[(.838,.107,.125,.003),(.785,.106,.121,.002),(.72,.101,.114,.0),(.62,.092,.105,-.002),(.565,.088,.101,-.004),(.52,.085,.098,-.005),(.47,.082,.095,.0),(.38,.081,.097,.005),(.27,.078,.093,.005),(.17,.077,.092,.004),(.130,.077,.092,.004)]); ceinture(b,'cuir','laiton')
    tour_jambe(b,'pant',[(.103,.062,.076,.004),(.100,.081,.097,.004),(.142,.082,.098,.004),(.145,.070,.084,.004)])
def peindre_pinces(c):
    c.tissu('pant',pli=.14); p=c.M('pant'); a=np.arctan2(c.ax-np.interp(c.z,[0,.13,.53,.965],[K.ank,K.ank,K.knee,K.hipx+.012]),-(c.y+.002)); c.line(p&(c.z<.985),a*.09,.0016,T('tissu1',.45),.75); c.mix(p&(c.z<.985),T('tissu1',1.45),.45*st(.006,.002,np.abs(a*.09-.005))); c.line(p&(c.z<.985)&(c.y>0),(np.abs(a)-3.1416)*.09,.0016,T('tissu1',.45),.6); c.line(p&(c.z>.90)&(c.y<0),(c.ax-.150-(1.0-c.z)*.35),.0016,T('tissu1',.45),.7); c.line(p&(c.z>.90)&(c.y<0),c.x-.008,.0014,T('tissu1',.5),.6)
def treillis(b):   # Katya : poches sur les cuisses, bas resserre
    bas(b,'pant',[(.838,.110,.128,.003),(.785,.110,.126,.002),(.72,.107,.121,.0),(.62,.098,.112,-.002),(.565,.094,.107,-.004),(.52,.092,.105,-.005),(.47,.089,.102,.0),(.38,.089,.104,.005),(.27,.086,.101,.005),(.18,.081,.095,.004),(.128,.068,.081,.004)]); ceinture(b,'sangle','acier')
    g=K.legc(.68); b.box('poche',(g.x+.105,.004,.680),(.016,.056,.072),K.wL,'B',bev=.15); b.box('poche',(g.x+.110,.004,.742),(.016,.060,.020),K.wL,'B',bev=.2); [b.ball('acier',(g.x+.126,.004+y,.738),.006,K.wL,'B',n=6,m=3) for y in(-.032,.032)]
    tour_jambe(b,'pant',[(.104,.056,.068,.004),(.101,.069,.083,.004),(.132,.071,.085,.004),(.135,.060,.072,.004)])
def peindre_treillis(c):
    p=c.M('pant','poche'); c.tissu('pant','poche','sangle',pli=.20); q=c.pos*np.array([1,1,1.5]); a,d=noise(q,13,31),noise(q,15,47); f=noise(c.pos,60,5)*.10; c.mix(p,T('tissu2'),st(.545,.560,a+f)); c.mix(p,T('tissu1',.52),st(.600,.612,d+f)); c.line(c.M('poche'),c.z-.722,.0015,T('tissu1',.4),.7)
def short(b):   # Lenny, l'ete : short long, a bandes
    pantalon(b,'short',BASSIN,FOURCHE,[(.838,.110,.128,.003),(.785,.112,.127,.002),(.72,.114,.127,.0),(.64,.115,.127,-.002),(.590,.117,.128,-.003),(.568,.118,.129,-.004),(.573,.096,.106,-.004)],h=8)
    for i,q in enumerate(b.w):   # le bas du short suit la cuisse seule : le genou en sort au lieu de le traverser
        if b.v[i][2]<.80: b.w[i]={'thigh.L' if b.v[i][0]>0 else 'thigh.R':1}
    z,a,c=CHEVILLE; jambe(b,'peau',[(.68,.074,.086,.0),(.60,.068,.078,-.002),(.545,.0625,.0725,-.006),(.515,.0600,.0700,-.007),(.480,.0570,.0660,-.002),(.430,.0585,.0690,.006),(.370,.0590,.0720,.010),(.300,.0520,.0640,.009),(.220,.0425,.0520,.004),(.160,.0385,.0465,.002),(z,a,c,.001)],caps=(1,0)); ceinture(b,'taille')
    for x in(-1,1): b.tube('cordon',[(.010*x,-.138,1.028),(.020*x,-.146,.985),(.024*x,-.142,.950)],[(.0042,.0042)]*3,wP,n=5,up=X)
def peindre_short(c):
    c.tissu('short','taille','cordon',pli=.24); c.nue('peau'); s=c.M('short'); l=(np.arctan2(c.ax-np.interp(c.z,[.53,.965],[K.knee,K.hipx+.012]),-(c.y))-1.571)*.115
    for d in(-.014,.014): c.mix(s&(c.z<.99),T('tissu2'),st(.0085,.0072,np.abs(l-d))*(c.nx*np.sign(c.x)>0)*(c.ax>.13))
    c.line(s,c.z-.586,.0014,T('tissu1',.55),.7); t=c.M('taille'); c.mix(t,T('tissu1',.6),.8*st(.0060,.0045,np.abs(np.abs(c.z-1.026)-.010)))
def pattes(b):   # Johnny : pattes d'elephant
    bas(b,'jean',[(.838,.101,.119,.003),(.785,.097,.112,.001),(.72,.090,.103,.0),(.62,.079,.091,-.002),(.565,.076,.088,-.005),(.52,.076,.088,-.005),(.47,.077,.090,.0),(.38,.084,.100,.004),(.27,.095,.112,.004),(.17,.107,.126,.004),(.075,.118,.140,.004),(.080,.098,.118,.004)]); ceinture(b,'cuir','laiton')
def peindre_pattes(c):
    c.tissu('jean',pli=.22); j=c.M('jean'); c.mix(j,T('tissu1',1.6),.42*st(.35,1,-c.ny)*st(.92,.80,c.z)*st(.40,.62,c.z)); c.mix(j,T('tissu1',.6),.30*st(.5,.8,c.n1)); s=T('tissu2',1.6); lat=np.abs(np.arctan2(c.ax-np.interp(c.z,[0,.13,.53,.965],[K.ank,K.ank,K.knee,K.hipx+.012]),-c.y)-1.571)*.10; c.line(j&(c.z<.90),lat-.004,.0014,s,.8); p=np.maximum(np.abs(c.ax-.088)-.040,np.abs(c.z-.935)-.046+np.abs(c.ax-.088)*.35*(c.z<.93)); c.mix(j&(c.y>.05),T('tissu1',.88),.8*st(.001,-.001,p)); c.line(j&(c.y>.05),p,.0016,s,.8); c.line(j&(c.y>.05)&(p<0),c.z-.952+.35*np.abs(c.ax-.088),.0014,s,.7); c.line(j&(c.z<.20),c.z-.105-.040*st(.05,-.07,c.y),.0020,s,.8); c.line(j&(c.y<0)&(c.z>.90),c.x-.010,.0014,s,.7)

# ================= chaussures =================
def lacets(b,pid,L,w=.031,e=.0045,k=1.):
    for t,z in L: b.loft(pid,[[K.fb+K.fd*(t+o)+K.fs*x*w+Z*(z+h-.012*x*x) for x,h in((-1,-.010),(-.6,.003),(.6,.003),(1,-.010))] for o in(-e,e)],FT,'B')
def socquette(b,pid,z=.215): jambe(b,pid,[(z,.0370,.0450,.004),(z-.002,.0475,.0570,.004),(z-.040,.0465,.0555,.003),(.115,.0450,.0530,.0),(.075,.0420,.0500,.0)])
def talon_court(b,i0,k=.35):
    """rentre l'arriere d'une chaussure haute, qui depasserait du pantalon"""
    for i in range(i0,len(b.v)):
        s=1 if b.v[i][0]>0 else -1; p=V((b.v[i][0]*s,*b.v[i][1:])); a=(p-K.fb).dot(K.fd)
        if a<-.066: p+=K.fd*(a+.066)*(k-1); b.v[i]=(p.x*s,p.y,p.z)
def toile(b):   # Eddie : montantes en toile, bout de gomme
    socquette(b,'chaussette',.232); soulier(b,'toile','sole',k=1.06,L=1.14,top=.122,p=.022,bout=1.10,cou=1.06); jambe(b,'toile',[(.186,.0440,.0520,.002),(.189,.0535,.0630,.002),(.155,.0530,.0660,.004),(.120,.0520,.0770,.010),(.090,.0500,.0740,.010)]); lacets(b,'lacet',((.050,.166),(.066,.149),(.090,.136),(.114,.121)),.031)
def pied(c,*n): b=c.M(*n); q=np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)); return b,q@np.array(tuple(K.fd)),q@np.array(tuple(K.fs))
def peindre_toile(c):
    b,al,la=pied(c,'toile'); c.tissu('toile',pli=.10); c.glow[b]=.25; c.mix(b&(c.z<.115),'ece8dc',st(.158,.161,al+la*la*6)); c.line(b,c.z-.180,.0016,'ece8dc',.8); c.mix(b&(c.y>.02),T('tissu2'),st(.0095,.0080,np.abs(c.z-.150))); s=c.M('sole'); c.mix(s,T('tissu2'),.9*(np.abs(c.z-.022)<.0035)); l=c.M('chaussette'); c.glow[l]=.25
def ville(b):   # Don Gelato : bicolores a bout golf
    socquette(b,'chaussette',.240); soulier(b,'cuir','sole',k=1.08,L=1.16,top=.110,p=.012,talon=.016); lacets(b,'lacet',((.052,.119),(.070,.113),(.088,.105)),.024,.0035)
def peindre_ville(c):
    b,al,la=pied(c,'cuir'); c.mix(b,T('tissu2'),.95); f=.134-la*la*8; c.mix(b,T('tissu1'),st(.019,.015,al)); c.mix(b,T('tissu1'),st(-.002,.002,al-f)); c.mix(b,T('tissu1',1.8),.30*st(.75,.95,c.nz)*(al>.15)); c.tissu('chaussette')
def santiags(b):   # le Cow-boy : bout effile, talon biseaute ; la tige s'arrete sous le pantalon
    b.shoe('cuir','sole',top=.150,k=.90,heel=.040,toe=.280,tw=.86,ankle=.052); talon_court(b,0)
    i=len(b.v); jambe(b,'cuir',[(.232,.040,.048,.003),(.238,.0535,.0630,.003),(.222,.0555,.0650,.003),(.185,.0540,.0650,.003),(.155,.0530,.0730,.006),(.120,.0510,.0760,.004)])
    for q in range(i,len(b.v)):
        x,y,z=b.v[q]
        if z>.215: b.v[q]=(x,y,z-.016*max(0,1-abs(y-.003)/.055))
def peindre_santiags(c):
    b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.5),.30*st(.55,.9,c.n2)); h=T('tissu2'); u=np.abs(la)
    for k in(0,.014): c.line(b&(al>.06)&(c.nz>.05),al-.122-k-.0060*np.cos(u*150),.0020,h,.9)
    a=np.abs(np.arctan2(c.ax-K.ank,-(c.y))); s=np.minimum(np.abs(a-.0),np.abs(a-np.pi)); c.line(b&(c.z>.150),(np.abs(np.sin(a))*.026+.176)-c.z,.0022,h,.9)
def rangers(b):   # Katya : semelle epaisse, tige lacee
    b.shoe('cuir','sole',top=.165,k=.96,heel=.036,toe=.262,tw=1.02,ankle=.052); talon_court(b,0); jambe(b,'cuir',[(.226,.040,.048,.003),(.229,.0540,.0640,.003),(.190,.0540,.0660,.003),(.160,.0535,.0730,.006),(.120,.0520,.0760,.004)]); jambe(b,'bord',[(.218,.044,.052,.003),(.220,.0570,.0670,.003),(.240,.0570,.0670,.003),(.242,.043,.051,.003)]); lacets(b,'lacet',((.044,.203),(.056,.184),(.074,.170),(.096,.158)),.031)
def peindre_rangers(c): b,al,la=pied(c,'cuir'); c.line(b&(c.z<.13),al-.165+la*la*5,.0013,T('tissu1',.4),.8); c.mix(b,T('tissu1',1.6),.28*st(.6,.95,c.nz)*(al>.16)); s=c.M('sole'); c.mix(s,'0a0a0c',.7*(np.abs(((al*60)%1)-.5)<.22)*(c.z<.020))

# ================= mains =================
def mains(b): t,a,c=POIGNET; tube_ouvert(b,'peau',[P.anneau_poignet()]+[ring(K.SH+A*t,a,c,10,U,S,2.0,.5) for t,a,c in((.520,.0385,.0310),(.540,.0370,.0295))],K.wA,'B'); b.hand('peau',fat=1.06)

def habit(famille,build,peindre,nom,de,tissus,mats,**k): return dict(famille=famille,nom=nom,de=de,tissus=tissus,build=build,detail=canaux('tissu1','tissu2',*(('peau',) if 'peau' in mats else ()))(peindre),mats=mats,**(dict(voisins=('visage-dorian','corps')) if famille=='haut' else {}),**k)
LAITON,ACIER,BLANC,SEMELLE=('d8a344','metal'),('b8c0cc','metal'),('f4f1ea','cloth'),('1c1a1a','plain'); C1,C2=(t1,'cloth'),(t2,'cloth')
PIECES={
 'corps':dict(famille='mains',nom='Homme',de='bruno',build=mains,detail=P.peindre_mains,mats=dict(peau=PEAU),voisins=('haut-chemise',)),
 'visage-dorian':dict(nom='Régulier',de='dorian',**visage(DORIAN,peindre=fossette)),
 'visage-bruno':dict(nom='Carré, moustache',de='bruno',**visage(bruno.F,moustache_bruno,barbe=(RASE,.40))),
 'visage-marlow':dict(nom='Long, mal rasé',de='marlow',**visage(marlow.F,barbe=(RASE,.75))),
 'visage-kevin':dict(nom='Jeune et souriant',de='kevin',**visage(kevin.F)),
 'visage-lenny':dict(nom='Barbe courte',de='lenny',**visage(LENNY,peindre=barbe_lenny)),
 'visage-donato':dict(nom='Rond et ridé',de='donato',**visage(donato.F,double_menton)),
 'coiffure-courte':dict(nom='Raie sur le côté',de='marlow',**cheveux(courte)),
 'coiffure-banane':dict(nom='Banane gominée',de='eddie',**cheveux(banane,peindre_banane)),
 'coiffure-bouclee':dict(nom='Bouclée',de='kevin',**cheveux(bouclee,peindre_bouclee)),
 'coiffure-longue':dict(nom='Mi-longue',de='johnny',**cheveux(longue,oreilles=False)),
 'coiffure-tresses':dict(nom='Dreadlocks',de='lenny',**cheveux(tresses,peindre_tresses,oreilles=False)),
 'coiffure-degarnie':dict(nom='Crâne dégarni',de='bruno',**cheveux(degarnie)),
 'chapeau-cowboy':chapeau(cowboy,peindre_cowboy,'Chapeau de cow-boy','cowboy',('8a5a34','3a2216'),dict(cuir=C1,galon=C2,boucle=LAITON),tasse()),
 'chapeau-feutre':chapeau(feutre,peindre_feutre,'Feutre','marlow',('5c4636','231a16'),dict(feutre=C1,galon=C2),tasse()),
 'chapeau-casquette':chapeau(casquette,peindre_casquette,'Casquette','lenny',('2a4a7a','f0ece0'),dict(toile=C1,visiere=C2,bouton=C2),tasse(1.796,.0920,.1120,.128)),
 'chapeau-tricorne':chapeau(tricorne,peindre_tricorne,'Tricorne','rascasse',('2a2730','e0ab3e'),dict(feutre=C1,galon=C2),tasse(1.808)),
 'haut-chemise':habit('haut',chemise,peindre_chemise,'Chemise et cravate','marlow',('eee8da','9c2a2e'),dict(chemise=C1,col=C1,cravate=C2,peau=PEAU)),
 'haut-blouson':habit('haut',blouson,peindre_blouson,'Blouson de cuir','eddie',('2a2830','f0ece2'),dict(cuir=(t1,'leather'),bord=(T('tissu1',.85),'cloth'),tee=C2,acier=ACIER,peau=PEAU)),
 'haut-gilet':habit('haut',gilet,peindre_gilet,'Gilet et chemise','cowboy',('4a5a58','ead9b4'),dict(gilet=C1,revers=C1,chemise=C2,laiton=LAITON,peau=PEAU)),
 'haut-veste':habit('haut',veste,peindre_veste,'Veste croisée','vinnie',('2c3656','a3241f'),dict(veste=C1,revers=C1,cravate=C2,chemise=BLANC,mouchoir=C2,bouton=LAITON,peau=PEAU)),
 'haut-sweat':habit('haut',sweat,peindre_sweat,'Sweat à capuche','lenny',('8a2436','e8e2d6'),dict(sweat=C1,cote=C2,doublure=C2,cordon=C2,peau=PEAU)),
 'haut-fleurs':habit('haut',fleurs,peindre_fleurs,'Chemise à fleurs','johnny',('f2b62e','e2483c'),dict(chemise=C1,tee=BLANC,bouton=BLANC,peau=PEAU)),
 'bas-jean':habit('bas',jean,peindre_jean,'Jean à revers','eddie',('34558a','5a3420'),dict(jean=C1,ourlet=C1,cuir=(t2,'leather'),acier=ACIER)),
 'bas-pinces':habit('bas',pinces,peindre_pinces,'Pantalon à pinces','marlow',('54483f','2a1a12'),dict(pant=C1,cuir=(t2,'leather'),laiton=LAITON)),
 'bas-treillis':habit('bas',treillis,peindre_treillis,'Treillis','katya',('6a6e48','3c3a28'),dict(pant=C1,poche=C1,sangle=C2,acier=ACIER)),
 'bas-short':habit('bas',short,peindre_short,'Short long','lenny',('26262e','e8e2d6'),dict(short=C1,taille=C1,cordon=C2,peau=PEAU)),
 'bas-pattes':habit('bas',pattes,peindre_pattes,"Pattes d'éléphant",'johnny',('46688f','a5713f'),dict(jean=C1,cuir=(t2,'leather'),laiton=LAITON)),
 'chaussures-toile':habit('chaussures',toile,peindre_toile,'Baskets montantes','eddie',('2450a0','c8402f'),dict(toile=C1,sole=('ece8dc','plain'),lacet=('f6f2ea','plain'),chaussette=BLANC),uvk=dict(sole=.6,chaussette=.7)),
 'chaussures-ville':habit('chaussures',ville,peindre_ville,'Richelieus bicolores','donato',('1c1816','efe6d4'),dict(cuir=(t1,'leather'),sole=SEMELLE,lacet=(T('tissu1',.8),'plain'),chaussette=(T('tissu1',1.6),'cloth')),uvk=dict(sole=.6,chaussette=.7)),
 'chaussures-santiags':habit('chaussures',santiags,peindre_santiags,'Santiags','cowboy',('6a3a1e','e0b060'),dict(cuir=(t1,'leather'),sole=SEMELLE),uvk=dict(sole=.6)),
 'chaussures-rangers':habit('chaussures',rangers,peindre_rangers,'Rangers','katya',('26221f','8a7a5c'),dict(cuir=(t1,'leather'),bord=(T('tissu1',.7),'cloth'),sole=SEMELLE,lacet=(t2,'plain')),uvk=dict(sole=.6)),
}
P.PIECES=PIECES
if __name__=='__main__':
    noms=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; f=os.path.join(SORTIE,'pieces.json'); D=json.load(open(f))['pieces'] if os.path.exists(f) else {}
    for n in noms or PIECES: D[n]=P.fabriquer(n); json.dump(dict(texture=1024,tuiles=P.TUILES,pieces={n:D[n] for n in PIECES if n in D}),open(f,'w'),ensure_ascii=False,indent=1)
