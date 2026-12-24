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
    b.loft('cote',[ring((0,y,z),a,c,20,e=2.4,ph=.5) for z,a,c,y in((.980,.166,.134,-.002),(.976,.180,.148,-.002),(1.026,.183,.151,-.004),(1.032,.172,.140,-.004))],wP,caps=(0,0)); remonter(b,0,.030,.075,1.070,1.000); D=draper(b); capuche(b,'sweat','doublure')
    for x in(-1,1): b.tube('cordon',[(.030*x,-.116,1.540),(.034*x,-.146,1.500),D((.036*x,-.3,1.44),.004),D((.034*x,-.3,1.372),.005)],[(.0045,.0045)]*4,CH,n=5,up=X)
    b.arm('sweat',[(-.07,.054,.049),(-.035,.092,.087),(.02,.102,.097),(.10,.094,.088),(.20,.084,.077),(.30,.079,.071),(.42,.074,.065),(.455,.066,.057)],caps=(1,0),n=11); b.arm('cote',[(.446,.052,.044),(.448,.061,.052),(.488,.055,.047),(.490,.042,.034)],n=11); avant_bras(b,.44)
def peindre_sweat(c):
    c.tissu('sweat','doublure','cote','cordon',pli=.24); c.nue('peau'); b=c.M('cote'); c.mix(b,T('tissu2',.6),.55*(np.abs(((np.where(c.ax>.28,np.arctan2(c.y-.012,(c.ax-.200)*s2+(c.z-1.445)*s2)*4,c.ang*13))%1)-.5)<.20)); k=c.M('sweat'); m=k&(c.tarm>.06)&(c.ax>.225)
    for t in(.115,.150): c.mix(m,T('tissu2'),st(.0115,.0100,np.abs(c.tarm-t)))
    q=np.maximum(np.abs(c.x)-np.interp(c.z,[1.095,1.175],[.112,.066]),c.z-1.175); w=k&(c.y<-.08)&(c.z>1.036); c.mix(w,T('tissu1',1.12),.8*st(.001,-.001,q)); c.line(w,q,.0022,T('tissu1',.5),.85); c.line(k&(c.ax<.2)&(c.z>1.05),c.tarm+.040,.0018,T('tissu1',.6),.6)
def fleurs(b):   # Johnny : chemise a fleurs, ouverte sur un tee-shirt
    P.buste_commun(b,'tee',RENTRE+TORSE+[(1.500,.153,.1078,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)],1.500); col_rond(b,'tee',1.500)
    J=[(.930,.202,.170,.000,31),(1.00,.196,.160,-.003,28),(1.06,.191,.153,-.005,27),(1.14,.190,.150,-.006,26),(1.24,.200,.154,-.005,27),(1.33,.217,.163,-.003,29),(1.42,.223,.157,.008,33),(1.49,.200,.131,.016,42),(1.545,.122,.104,.012,55)]
    b.shell('chemise',J,w=wP,n=23,dz=lambda k,j,n:.036*abs(math.cos(math.pi*j/(n-1)))**2 if k==0 else 0)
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

# --- deuxieme vague
def remonter(b,i0,k,l=.085,z0=1.06,z1=.985):
    """le devant d'un haut porte dehors remonte au milieu : sinon son coin depasse entre les cuisses en roulade"""
    for i in range(i0,len(b.v)):
        x,y,z=b.v[i]
        if y<-.06 and z<z0 and abs(x)<l*1.6: b.v[i]=(x,y,z+k*math.exp(-(x/l)**2)*sst(z0,z1,z))
def devant(b,s=1):
    """pose sur l'habit vu de face (s=-1 : de dos) : f(x,z,d) -> point, normale"""
    from mathutils.bvhtree import BVHTree
    t=BVHTree.FromPolygons([V(v) for v in b.v],b.f)
    def f(x,z,d=0.):
        h,n=t.ray_cast(V((x,-s,z)),Y*s)[:2]; n=n if n.y*s<0 else -n; return h+n*d,n
    return f
def plaque(b,pid,F,x,z,h,w=CH,d=0.,bev=.15):
    p,n=F(x,z,d); n=V((n.x,n.y,n.z*.5)).normalized(); u=n.cross(Z).normalized(); u=u if u.x*(-n.y or 1)>0 else -u; b.box(pid,p,h,w,ax=u,ay=n,az=n.cross(u).normalized(),bev=bev); return p,n,u
def rond(b,pid,F,x,z,r,w=CH,d=0.,e=.006,m=6): p,n=F(x,z,d); disc(b,pid,p,n,((-.003,r),(e*.6,r),(e,r*.72)),w,m=m)
EPAULE=[(1.20,.179,.138,-.009),(1.31,.197,.142,-.003),(1.41,.209,.144,.008),(1.485,.181,.121,.016),(1.525,.123,.099,.012),(1.548,.088,.084,.004)]
DEHORS=[(.966,.176,.144,-.003),(.960,.187,.156,-.003),(1.02,.186,.156,-.005),(1.10,.181,.146,-.009)]+EPAULE   # un haut porte par-dessus la ceinture
MONTANT=[(1.525,.120,.098,.012),(1.548,.088,.084,.004),(1.566,.0805,.0820,-.002),(1.602,.0695,.0750,-.013),(1.605,.0730,.0785,-.014),(1.600,.0600,.0660,-.013)]   # col montant : le cou descend dedans
SOUS=[RENTRE[0],RENTRE[2],TORSE[0],TORSE[2],TORSE[3]]   # le meme torse en moins de tranches, quand il est presque cache
def buste_montant(b,pid,rows): b.loft(pid,[ring((0,y,z),a,c,NR,e=lerp(2.4,2.0,sst(1.47,1.55,z)),ph=.5) for z,a,c,y in rows+MONTANT],lambda v:K.wT(v) if v.z<1.54 else {'chest':1-sst(1.54,1.60,v.z),'neck':sst(1.54,1.60,v.z)},caps=(1,0))
def bras_nus(b): b.loft('peau',[ring(K.SH+A*t_,a_,c_,10,U,S,2.0,.5) for t_,a_,c_ in((-.075,.048,.044),(-.048,.072,.069),(-.012,.089,.085),(.05,.088,.082),(.13,.076,.071),(.21,.061,.057),(.275,.0555,.0515),(.34,.0635,.0545),(.42,.0520,.0440))]+[P.anneau_poignet()],K.wA,'B',caps=(1,0))
def courtes(b,pid,k=1.0,t1_=.19,q=.100):   # manches courtes, avec l'interieur visible
    b.arm(pid,[(-.08,.054,.049),(-.045,.093*k,.087*k),(.02,.102*k,.096*k),(.10,.099*k,.093*k),(t1_,q*k,q*k*.94),(t1_+.005,q*k*.92,q*k*.86),(t1_-.03,.070,.064)],caps=(1,0),n=12); avant_bras(b,t1_-.02)
def longues(b,pid,k=1.0,fin=.455): b.arm(pid,[(-.07,.052*k,.047*k),(-.035,.089*k,.084*k),(.02,.098*k,.092*k),(.10,.089*k,.083*k),(.20,.078*k,.071*k),(.30,.073*k,.065*k),(.42,.064*k,.055*k),(fin,.060*k,.051*k),(fin+.002,.046,.038)],caps=(1,0),n=11); avant_bras(b,.44)
def fourrure(b,pid,R_,w,n=22,t0=0,t1=360,k=.004,e=2.3):
    """bourrelet de fourrure : R_=(z,a,c,y), contour en creux et bosses"""
    f=t1-t0>=360; q=lambda z,a,c,y:[V(((a+k*(1 if j%2 else -1))*sp(math.sin(t),e),y-(c+k*(1 if j%2 else -1))*sp(math.cos(t),e),z)) for j in range(n) for t in[math.radians(t0+(t1-t0)*j/(n if f else n-1))]]; R=[q(*r) for r in R_]
    if f: b.loft(pid,R,w,caps=(0,0))
    else: b.loft(pid,[list(x) for x in zip(*R)],w)
def poil(c): f=c.M('fourrure'); g=noise(c.pos*np.array([1,1,.6]),85,12); c.mix(f,T('tissu2'),.62); c.mix(f,T('tissu2',1.2),.45*st(.50,.78,g)); c.mix(f,T('tissu2',.66),.42*st(.46,.20,g)); c.glow[f]=.22
def noeud(b,pid,c,l=.056,h=.024):   # noeud papillon
    c=V(c); b.box(pid,c+V((0,-.008,0)),(.011,.010,.012),{'chest':.7,'neck':.3})
    for x in(-1,1): b.loft(pid,[[c+V((x*a,y,z)) for y,z in((o-.006,-h*k),(o+.006,-h*k),(o+.006,h*k),(o-.006,h*k))] for a,k,o in((.006,.45,-.004),(l*.45,.85,-.005),(l*.90,1.1,.004),(l,.95,.008))],{'chest':.7,'neck':.3})
def bras_(c): return (c.ax>.245)|((c.ax>.215)&(c.z>1.36))|((c.ax>.225)&(c.tarm>.05))
def tour_bras(c): return np.arctan2(c.y-.012,(c.ax-.200)*s2+(c.z-1.445)*s2)

def aviateur(b):   # Baron Otto : cuir ferme, col et poignets de fourrure, foulard de soie
    P.buste_commun(b,'chemise',SOUS+MONTANT[:2],1.548); i=len(b.v)
    J=[(.988,.188,.158,-.003,1.5),(1.045,.187,.156,-.006,.5),(1.12,.184,.150,-.009,.5),(1.22,.193,.152,-.008,1),(1.33,.213,.159,-.002,2),(1.42,.221,.156,.008,8),(1.49,.198,.130,.016,22),(1.545,.122,.105,.012,38)]
    b.shell('cuir',J,w=wP,n=21); remonter(b,i,.022); patte(b,'cuir',J,1.012,1.375,.018,wP); b.belt('bande',1.063,.186,.154,h=.019,y=-.007,n=22,th=.009); F=devant(b)
    plaque(b,'laiton',F,0,1.063,(.026,.006,.021),K.wT,.003); plaque(b,'bande',F,0,1.063,(.015,.008,.011),K.wT,.004)
    for z in(1.135,1.205,1.275,1.345): rond(b,'laiton',F,0,z,.0095,K.wT)
    for x in(-1,1): plaque(b,'cuir',F,.092*x,1.362,(.043,.008,.014),K.wT,.004); rond(b,'laiton',F,.092*x,1.356,.0065,K.wT,.012)
    fourrure(b,'fourrure',[(1.500,.140,.112,.012),(1.488,.186,.140,.014),(1.512,.200,.156,.016),(1.550,.180,.146,.018),(1.582,.138,.124,.014),(1.576,.108,.102,.010),(1.540,.110,.098,.010)],CH,24,28,332,.0045)
    b.loft('soie',[ring((0,y,z),a,c,14) for z,a,c,y in((1.532,.096,.094,.004),(1.550,.108,.108,.002),(1.588,.088,.091,-.007),(1.589,.074,.077,-.008))],{'chest':.55,'neck':.45},caps=(0,0)); b.tube('soie',[(.006,-.100,1.560),(.012,-.130,1.515),(.012,-.146,1.470),(.004,-.140,1.420)],[(.022,.014),(.036,.012),(.034,.010),(.018,.006)],CH,n=6,up=X,e=3)
    longues(b,'cuir',1.06,.448); fb=lambda t_,a,c,k:[K.SH+A*t_+U*(a+k*(1 if j%2 else -1))*math.cos(2*math.pi*j/12)+S*(c+k*(1 if j%2 else -1))*math.sin(2*math.pi*j/12) for j in range(12)]; b.loft('fourrure',[fb(t_,a,c,k) for t_,a,c,k in((.434,.050,.042,0),(.436,.070,.061,.003),(.462,.075,.066,.0035),(.488,.068,.059,.003),(.491,.043,.035,0))],K.wA,'B',caps=(0,0))
def peindre_aviateur(c):
    k=c.M('cuir','bande'); c.tissu('cuir','bande',pli=.22); c.mix(k,T('tissu1',1.5),.30*st(.52,.85,c.n1)); c.mix(k,T('tissu1',.6),.18*st(.40,.15,c.n2)); poil(c); c.tissu('soie',pli=.22); c.nue('peau')
    k=c.M('cuir'); d=k&(c.y>.05)&(c.z>1.09)&~bras_(c); c.line(d,c.z-1.425,.0024,T('tissu1',.45),.8); c.line(d&(c.z<1.425),c.ax-.080,.0022,T('tissu1',.45),.7); c.line(k&bras_(c),c.tarm-.285,.0018,T('tissu1',.5),.6); q=np.maximum(np.abs(c.ax-.092)-.040,np.abs(c.z-1.325)-.042); f=k&(c.y<0)&~bras_(c)&(c.z<1.35); c.mix(f&(q<0),T('tissu1',1.12),.7); c.line(f,q,.0018,T('tissu1',.42),.85)
def cuisinier(b):   # Chef Gaston : double boutonnage, manches retroussees, foulard
    i=len(b.v); P.buste_commun(b,'veste',[(.970,.180,.148,-.003),(.964,.192,.160,-.003),(1.02,.190,.160,-.006),(1.10,.188,.154,-.009),(1.20,.186,.147,-.009),(1.31,.203,.149,-.003),(1.41,.214,.150,.008),(1.485,.187,.126,.016),(1.525,.126,.103,.012),(1.548,.090,.086,.004)],1.525,wP,fond=False); remonter(b,i,.030); F=devant(b)
    b.loft('veste',[ring((0,y,z),a,c,NR) for z,a,c,y in((1.528,.108,.095,.010),(1.532,.116,.102,.010),(1.572,.092,.093,-.002),(1.574,.080,.082,-.003))],{'chest':.7,'neck':.3},caps=(0,0))
    for z,x in((1.405,.066),(1.325,.062),(1.245,.057),(1.165,.054),(1.085,.053)): [rond(b,'bouton',F,x*s,z,.0105,K.wT) for s in(-1,1)]
    b.loft('foulard',[ring((0,y,z),a,c,16) for z,a,c,y in((1.548,.090,.092,.002),(1.556,.108,.110,.0),(1.572,.107,.110,-.003),(1.590,.090,.094,-.008),(1.590,.075,.079,-.009))],{'chest':.5,'neck':.5},caps=(0,0)); b.ball('foulard',(0,-.120,1.556),.017,CH,n=8,m=4)
    for x,l in((.030,.0),(-.026,.012)): b.tube('foulard',[(x*.15,-.120,1.552),(x*.8,-.140,1.525),(x*1.4,-.156,1.480+l),(x*1.7,-.160,1.455+l)],[(.008,.007),(.020,.007),(.026,.006),(.006,.004)],CH,n=5,up=Y,e=3)
    b.arm('veste',[(-.07,.054,.049),(-.035,.092,.087),(.02,.102,.097),(.10,.095,.089),(.20,.087,.080),(.285,.084,.077)],caps=(1,0),n=11); b.arm('veste',[(.272,.070,.064),(.270,.0905,.0835),(.330,.0885,.0810),(.334,.066,.059)],n=11); avant_bras(b,.32)
    p=K.SH+A*.13+S*0+U*.0; [b.tube(m,[p+V((.060,-.072+o,.052)),p+V((.022,-.078+o,.090))],[(.0045,.0045)]*2,{'upper_arm.L':1},n=5) for m,o in(('acier',0),('foulard',.012))]
def peindre_cuisinier(c):
    c.tissu('veste','foulard',pli=.16); c.nue('peau'); k=c.M('veste'); f=k&(c.y<0)&(c.z<1.51)&~bras_(c); c.line(f,c.x-.092-.10*np.clip(c.z-1.35,0,1),.0018,T('tissu1',.55),.85); c.line(k&bras_(c),c.tarm-.322,.0016,T('tissu2'),.9); c.line(k&(c.z>1.53),c.z-1.565,.0022,T('tissu2'),.9); c.line(k&(c.z<1.0),c.z-.982-.030*np.exp(-(c.x/.085)**2)*(c.y<0),.0014,T('tissu1',.6),.7)
def majordome(b):   # Anselme, sans l'habit : gilet raye, noeud papillon, chaine de montre, elastiques aux manches
    P.buste_commun(b,'chemise',RENTRE+TORSE+MONTANT[:2],1.548)
    b.loft('chemise',[ring((0,y,z),a,c,NR) for z,a,c,y in((1.535,.094,.090,.004),(1.548,.0935,.0905,.002),(1.596,.0745,.0795,-.011),(1.597,.064,.069,-.011))],{'chest':.5,'neck':.5},caps=(0,0))
    for x in(-1,1): b.plate('chemise',[(.010*x,-.0965,1.592),(.052*x,-.0765,1.598),(.060*x,-.090,1.560),(.030*x,-.112,1.550)][::x],.006,(.3*x,-1,.3),{'chest':.5,'neck':.5})
    J=[(.992,.177,.152,-.004,1.5),(1.045,.174,.149,-.007,.5),(1.12,.173,.142,-.010,.5),(1.20,.177,.141,-.010,.8),(1.27,.190,.145,-.007,9),(1.36,.205,.151,.001,21),(1.44,.203,.148,.012,31),(1.495,.176,.127,.018,41),(1.532,.122,.108,.016,56)]
    b.shell('gilet',J,w=wP,n=23,dz=lambda k,j,n:(-.014*max(0,1-abs(min(j,n-1-j)-1.5)/2.) if k==0 else 0)); patte(b,'gilet',J,.996,1.225,.014,wP); F=devant(b)
    for x in(-1,1): revers(b,'satin',J,[(1.218,.006),(1.27,.028),(1.35,.040),(1.43,.040),(1.495,.028),(1.525,.018)],K.wT,x,.005); plaque(b,'satin',F,.090*x,1.085,(.034,.005,.008),K.wT,.002)
    for z in(1.195,1.145,1.095,1.045): rond(b,'laiton',F,0,z,.0085,K.wT,.001)
    for z in(1.47,1.41,1.35,1.29): rond(b,'laiton',F,0,z,.0055,K.wT,.001,m=6)
    b.tube('laiton',[F(x,z,.004)[0] for x,z in((.006,1.145),(.030,1.112),(.055,1.100),(.078,1.106),(.092,1.122))],.0034,K.wT,n=4); noeud(b,'satin',(0,-.114,1.556))
    manche(b,'chemise'); b.arm('satin',[(.128,.078,.072),(.130,.0835,.0785),(.152,.0815,.0765),(.154,.074,.068)],n=11); b.ball('laiton',b.at(.471,-.012,-.050),.0065,K.wA,'B',n=6,m=3)
def peindre_majordome(c):
    c.tissu('chemise','gilet','satin',pli=.12); c.nue('peau'); g=c.M('gilet'); c.stripes(g,c.ang*22/np.pi,.13,T('tissu1',1.55),.75); c.mix(g&(c.y>.02),T('tissu2',1.6),.85); c.line(g&(c.y<0)&(c.z<1.21),c.x-.013,.0012,T('tissu1',.5),.8); s=c.M('chemise')&(c.ax<.075)&(c.y<0)&(c.z<1.52); c.stripes(s,c.ax*62,.16,'c9c2b6',.7); c.mix(c.M('satin'),T('tissu2',2.),.30*st(.5,.95,c.nz))
MUSCLE=T('peau',.60,.50,.45); RELIEF=T('peau',1.18,1.14,1.12)
def torse_nu(c,s):
    """muscles peints, tres doux, sur la peau du torse"""
    f=s&(c.y<0)&(c.ax<.17); o=lambda m,d,w,a:c.mix(m,MUSCLE,a*st(w,0,np.abs(d))); pec=1.318+2.2*np.clip(c.ax-.085,-.085,.1)**2; c.mix(f&(c.z>1.33)&(c.z<1.44)&(c.ax>.018),RELIEF,.35*st(.07,.0,np.hypot(c.ax-.072,(c.z-1.385)*1.2)))
    o(f&(c.ax<.150),c.z-pec,.013,.50*st(.008,.030,c.ax)*st(.150,.11,c.ax)); o(f&(c.z>1.325)&(c.z<1.46),c.x,.010,.36); o(f&(c.z>1.06)&(c.z<1.31),c.x,.010,.38); [o(f&(c.ax<.066),c.z-h-.12*c.ax,.010,.30*st(.066,.040,c.ax)) for h in(1.115,1.180,1.245)]; o(f&(c.z>1.05)&(c.z<1.29),c.ax-.070-.05*(c.z-1.1),.014,.28); c.mix(f&(np.hypot(c.x,c.z-1.090)<.0050),MUSCLE,.8); o(f&(c.ax<.13),c.z-1.492-.10*c.ax,.010,.32*st(.015,.035,c.ax)*st(.13,.09,c.ax)); o(s&(c.y>.04)&(c.z<1.50),c.x,.012,.32)
def bras_muscles(c,s): f=s&bras_(c); u=tour_bras(c); c.mix(f&(c.tarm>.03)&(c.tarm<.26),MUSCLE,.22*st(.014,0,np.abs(np.abs(u)-1.6)*.07)*st(.03,.08,c.tarm)*st(.26,.20,c.tarm)); c.mix(f&(np.abs(u)<1.5),MUSCLE,.20*st(.014,0,np.abs(c.tarm-.075-.02*np.cos(u*2)))*st(1.5,.9,np.abs(u)))
def cuir(b):   # Lenny : cuir court ouvert, grosse chaine doree
    P.buste_commun(b,'peau',RENTRE+TORSE+MONTANT[:2])
    arcs(b,'cuir',[(1.052,.188,.153,-.003,26,334),(1.12,.186,.149,-.004,25,335),(1.22,.193,.151,-.005,25,335),(1.33,.214,.159,-.003,26,334),(1.42,.220,.155,.008,30,330),(1.49,.197,.129,.016,36,324),(1.55,.116,.101,.012,47,313)],0,0,n=19); arcs(b,'cotes',[(1.006,.189,.155,-.002),(1.032,.193,.158,-.003),(1.058,.190,.155,-.003)],27,333,n=19); arcs(b,'cuir',[(1.536,.112,.100,.012),(1.566,.114,.105,.014),(1.606,.128,.116,.020),(1.608,.118,.106,.020)],54,306,n=13,w={'chest':.75,'neck':.25})
    for x in(-1,1):
        R=[]
        for p,h in(((.092,-.074,1.556),.022),((.126,-.126,1.484),.036),((.116,-.160,1.400),.030),((.090,-.166,1.315),.006)): p=V((p[0]*x,p[1],p[2])); u=V((.92*x,.30,-.25)).normalized(); o=V((.25*x,-1,.25)).normalized(); R.append([p+u*h*i+o*(.005*j+.005) for i,j in((-1,-1),(-1,1),(1,1),(1,-1))])
        b.loft('cuir',R,CH); b.tube('or_',[(.088*x,-.163,1.31),(.082*x,-.151,1.20),(.081*x,-.149,1.12),(.082*x,-.150,1.02)],[(.0045,.004)]*4,K.wT,n=4); disc(b,'or_',(.142*x,-.143,1.452),(.4*x,-1,.1),((0,.008),(.006,.005)),CH,m=6)
        b.tube('or_',[(.150*x,-.130,1.225),(.176*x,-.090,1.155)],[(.004,.004)]*2,K.wT,n=4); b.tube('cotes',[(.10*x,.02,1.553),(.200*x,.03,1.513)],[(.026,.007),(.021,.007)],{'clavicle.L' if x>0 else 'clavicle.R':1},n=5)
    q=lisse([(-.088,.012,1.556),(-.084,-.050,1.540),(-.064,-.106,1.492),(-.036,-.142,1.430),(0,-.153,1.384),(.036,-.142,1.430),(.064,-.106,1.492),(.084,-.050,1.540),(.088,.012,1.556)],17)
    for i,(p,r) in enumerate(zip(q,q[1:])): b.tube('or_',[p.lerp(r,-.10),p.lerp(r,1.05)],[(.0100,.0062) if i%2 else (.0062,.0095)]*2,CH,n=5,up=Y)
    disc(b,'or_',(0,-.158,1.352),(0,-1,.05),((0,.024),(.008,.024),(.010,.017),(.007,.015)),CH,m=10)
    b.arm('cuir',[(-.07,.054,.049),(-.035,.091,.085),(.02,.100,.094),(.10,.091,.085),(.20,.080,.073),(.30,.075,.067),(.42,.067,.058),(.452,.066,.057)],caps=(1,0),n=11); b.arm('cotes',[(.446,.052,.044),(.448,.063,.054),(.488,.058,.049),(.490,.042,.034)],n=11); avant_bras(b,.44)
def peindre_cuir(c):
    c.nue('peau'); torse_nu(c,c.M('peau')&~bras_(c)); k=c.M('cuir'); c.mix(k,T('tissu1',1.6),.42*st(.55,.82,c.n1)); d=k&(c.y>.05)&(c.z>1.07)&~bras_(c); c.line(d,c.z-1.43,.0028,T('tissu1',.45),.8); c.line(k&bras_(c),c.tarm-.27,.0020,T('tissu1',.5),.6); q=c.M('cotes'); c.mix(q,T('tissu2',.5),.55*(np.abs(((np.where(bras_(c),tour_bras(c)*4,c.ang*14))%1)-.5)<.20))
def debardeur(b):   # Jack Dalton, sans etui ni guirlande : la coupe est peinte sur le torse, un bandage au bras
    P.buste_commun(b,'torse',RENTRE+[(1.20,.165,.124,-.009),(1.31,.188,.132,-.003),(1.41,.202,.136,.008),(1.485,.176,.116,.016)]+MONTANT[:2]); bras_nus(b)
    b.arm('bande',[(.105,.070,.064),(.106,.0840,.0785),(.125,.0835,.0780),(.126,.0810,.0755),(.146,.0800,.0745),(.147,.0820,.0765),(.166,.0785,.0730),(.167,.062,.057)],side='L')
def peindre_debardeur(c):
    c.nue('peau','torse'); t=c.M('torse'); x,ax,z=c.x,c.ax,c.z; dv=c.y<.0; torse_nu(c,t); bras_muscles(c,c.M('peau'))
    col=np.where(dv,1.392+.115*np.clip(ax/.092,0,1)**2.6,1.462+.05*np.clip(ax/.092,0,1)**2.6); bord=np.where(z>1.36,.160-.30*(z-1.36),.160+1.5*(1.36-z)); k=np.maximum(z-col,(ax-bord)*.75); k=np.where(z>1.535,9,k); dans=t&(k<.0005)
    c.glow[dans]=0; c.hd[dans]=False; B=T('tissu1'); g=noise(c.pos*np.array([1,1,.10]),17,7); c.mix(dans,B); c.mix(dans,T('tissu1',.78),.35*(np.sin(c.ang*90)>.35)); c.mix(dans,T('tissu1',.68),.30*st(.52,.80,g)); c.mix(dans,T('tissu1',.70),.40*np.exp(-(x/.030)**2-((z-1.33)/.09)**2)*dv); c.line(t,k+.0060,.0042,T('tissu2'),.95); c.line(t,k+.0115,.0010,T('tissu1',.55),.7); c.mix(t&(k>0),T('peau',.66,.55,.50),.55*st(.008,.0005,k))
    b=c.M('bande'); c.mix(b,'c8bca4',.6*(np.abs(((c.tarm*52+c.z*14)%1)-.5)<.10))
def chemisette(b):   # Kevin Octet : manches courtes, cravate trop courte, stylos et badge
    P.buste_commun(b,'chemise',RENTRE+TORSE+MONTANT[:2],1.548); D=draper(b); col_chemise(b,'chemise',.004); cravate(b,'cravate',D,1.215,.040); F=devant(b)
    p,n,u=plaque(b,'chemise',F,.098,1.345,(.037,.006,.042),CH,.002,.1); v=V((0,0,1)); plaque(b,'plast',F,.098,1.374,(.032,.005,.018),CH,.007,.12)
    for o,m_,h in((-.021,'bleu',.030),(-.007,'rouge',.038),(.007,'noir',.028),(.021,'bleu',.034)): b.tube(m_,[p+n*.006+u*o+v*.030,p+n*.006+u*o+v*(.040+h)],[(.0054,.0054),(.0046,.0046)],CH,n=6,up=n); b.box(m_,p+n*.014+u*o+v*.050,(.0022,.0022,.016),CH,ax=u,ay=n,az=v)
    q,n,u=plaque(b,'badge',F,-.104,1.318,(.030,.0035,.040),CH,.008,.08); b.box('noir',q+v*.046,(.007,.005,.010),CH,ax=u,ay=n,az=v); BADGE[:]=[tuple(q),tuple(u)]
    courtes(b,'chemise',.98,.195,.102)
BADGE=[]
def peindre_chemisette(c):
    c.tissu('chemise','cravate',pli=.12); c.nue('peau'); m=c.mix; k=c.M('chemise'); br=bras_(c); q=np.where(br,c.tarm,c.z); g=np.where(br,tour_bras(c)*.085,c.x); [m(k,T('tissu2',1.35),.42*(np.abs((r*34)%1-.5)<.06)) for r in(q,g)]; c.line(k&(c.y<0)&(c.ax<.2)&(c.z<1.5),c.ax-.017,.0011,T('tissu1',.62),.7)
    t=c.M('cravate'); I=np.array([[int(q) for q in r] for r in("01000010","00100100","01111110","11011011","11111111","10111101","10100101","01100110")]); u=c.x*150+4; w=((1.500-c.z)*150)%12; ok=t&(u>=0)&(u<8)&(w<8)&(c.z<1.49)&(c.z>1.24); m(ok&(I[np.clip(w.astype(int),0,7),np.clip(u.astype(int),0,7)]>0),T('tissu2',2.6,2.4,1.1))
    b=c.M('badge'); Q,U_=(np.array(q) for q in BADGE); d=c.pos-Q; u=d@U_; v=d[:,2]; m(b&(v>.025),'c8302c'); m(b&(np.hypot(u,(v-.004)*.85)<.0115),'d8a888'); m(b&(v>.008)&(np.hypot(u,(v-.008)*.9)<.0125),'5a3a26'); [m(b&(np.abs(v-h)<.0022)&(np.abs(u)<l),'5a5f6c') for h,l in((-.019,.021),(-.027,.014))]; c.glow[b]=.25
def pourpoint(b):   # Malo : manches a crevés, fraise basse, basques
    i=len(b.v); P.buste_commun(b,'drap',[(1.030,.176,.146,-.005),(1.05,.183,.152,-.006),(1.10,.180,.149,-.009),(1.20,.185,.151,-.012),(1.31,.202,.153,-.006),(1.41,.212,.149,.007),(1.485,.185,.124,.016),(1.525,.126,.103,.012),(1.548,.096,.092,.004)],1.548,wP,fond=False); b.loft('drap',[ring((0,y,z),a,c,NR,ph=.5) for z,a,c,y in((1.544,.100,.096,.004),(1.574,.088,.090,-.004),(1.576,.078,.080,-.005))],{'chest':.5,'neck':.5},caps=(0,0))
    n=8   # basques : huit pans, chacun suit les hanches
    for j in range(n):
        t0,t1_=360*(j+.005)/n,360*(j+.995)/n; h=.018*max(0,math.cos(math.radians((t0+t1_)/2)))**2; arcs(b,'drap',[(1.058,.182,.151,-.006),(1.02,.190,.159,-.005),(.962+h,.199,.168,-.003)],t0,t1_,n=4,w=wP,th=.008)
    b.belt('galon',1.058,.182,.151,h=.012,y=-.006,n=20,th=.006); F=devant(b); [rond(b,'laiton',F,0,z,.0095,K.wT) for z in(1.10,1.155,1.21,1.265,1.32,1.375,1.43)]
    m=28; b.loft('fraise',[[V((r*(.95)*math.sin(t),.002-r*math.cos(t),z+.010*(-1)**j*k-.012*math.cos(t))) for j in range(m) for t in[2*math.pi*j/m]] for r,z,k in((.078,1.574,0),(.112,1.582,.7),(.142,1.578,1),(.143,1.562,1),(.112,1.552,.7),(.080,1.546,0))],{'chest':.6,'neck':.4},caps=(0,0))
    b.arm('drap',[(-.07,.052,.047),(-.04,.092,.087),(-.01,.104,.099)],caps=(1,0),n=12); ec=lambda t_,a,k:[K.SH+A*t_+U*(a+k*(1 if j%2 else -1))*math.cos(2*math.pi*j/16)+S*(a*.95+k*(1 if j%2 else -1))*math.sin(2*math.pi*j/16) for j in range(16)]
    b.loft('creve',[ec(t_,a,k) for t_,a,k in((-.025,.092,0),(.000,.104,.003),(.045,.119,.006),(.100,.119,.006),(.150,.101,.004),(.172,.080,0))],K.wA,'B',caps=(0,0)); b.arm('galon',[(.158,.074,.068),(.160,.0870,.0810),(.180,.0850,.0790),(.182,.072,.066)],n=11)
    b.arm('drap',[(.170,.074,.068),(.20,.078,.072),(.275,.076,.069),(.36,.070,.061),(.450,.060,.051)],n=11); b.arm('fraise',[(.440,.050,.042),(.446,.062,.053),(.478,.074,.066),(.482,.072,.064),(.470,.042,.034)],n=14); avant_bras(b,.44)
def peindre_pourpoint(c):
    c.tissu('drap','creve','galon',pli=.14); c.nue('peau'); k=c.M('drap'); br=bras_(c); a=c.ang*180/np.pi; c.stripes(k&~br&(c.z>1.056),(a+13)/26,.10,T('tissu2'),.9); c.line(k&(c.z<1.058)&(c.y<9),c.z-.976-.018*np.clip(np.cos(c.ang),0,1)**2,.0050,T('tissu2'),.9); c.stripes(k&br&(c.tarm>.185),c.tarm*22,.14,T('tissu1',.55),.7)
    v=c.M('creve'); u=tour_bras(c); c.mix(v,T('tissu1'),st(.16,.12,np.abs(((u*8/(2*np.pi))%1)-.5))); c.mix(v,T('tissu2',.55),.6*st(.05,.02,np.abs(np.abs(((u*8/(2*np.pi))%1)-.5)-.17))); f=c.M('fraise'); c.glow[f]=.38; c.mix(f,'c9bfae',.45*st(.0,-.6,c.nz)); c.line(f&(c.z>1.5),np.hypot(c.x/.95,c.y-.002)-.138,.0020,'d8c8a0',.7)
def noel(b):   # le Pere Noel, sans le ventre : bordures de fourrure, large ceinture
    i=len(b.v); P.buste_commun(b,'drap',[(.972,.180,.148,-.003),(1.02,.186,.156,-.005),(1.10,.185,.152,-.009),(1.20,.186,.147,-.009),(1.31,.202,.149,-.003),(1.41,.214,.150,.008),(1.485,.187,.126,.016),(1.525,.126,.103,.012),(1.548,.090,.086,.004)],1.525,wP,fond=False)
    fourrure(b,'fourrure',[(1.000,.176,.146,-.004),(.996,.196,.166,-.004),(.978,.206,.176,-.004),(.957,.199,.169,-.003),(.954,.176,.146,-.003)],wP,26); remonter(b,i,.026); F=devant(b)
    q=[F(0,z,.0)[0] for z in(1.030,1.10,1.18,1.26,1.34,1.42,1.47,1.505)]; b.loft('fourrure',[[p+V((x*l,-e_,.0)) for x,e_ in((-1,-.006),(-.92,.012),(-.35,.017),(.35,.017),(.92,.012),(1,-.006))] for j,p in enumerate(q) for l in[.026+.0025*(j%2)]],K.wT); F=devant(b); [rond(b,'laiton',F,0,z,.0125,K.wT,.0,.008,10) for z in(1.155,1.245,1.335,1.425)]
    b.belt('noir',1.058,.184,.153,h=.024,y=-.006,n=22,th=.010); y=F(0,1.058)[0].y-.003; sq=lambda w,h,y:[V((x*w,y,1.058+z*h)) for x,z in((-1,-1),(1,-1),(1,1),(-1,1))]; b.loft('laiton',[sq(.024,.017,y+.004),sq(.026,.019,y-.009),sq(.042,.034,y-.009),sq(.044,.036,y-.004),sq(.042,.034,y+.012)],K.wT,caps=(0,0)); b.box('laiton',(.008,y-.008,1.058),(.020,.004,.0045),K.wT)
    fourrure(b,'fourrure',[(1.505,.120,.100,.012),(1.496,.168,.134,.014),(1.520,.182,.148,.014),(1.553,.160,.136,.012),(1.572,.118,.110,.006),(1.560,.090,.088,.002)],CH,20,14,346)
    longues(b,'drap',1.10,.445); fb=lambda t_,a,c,k:[K.SH+A*t_+U*(a+k*(1 if j%2 else -1))*math.cos(2*math.pi*j/12)+S*(c+k*(1 if j%2 else -1))*math.sin(2*math.pi*j/12) for j in range(12)]; b.loft('fourrure',[fb(t_,a,c,k) for t_,a,c,k in((.424,.052,.044,0),(.426,.076,.067,.003),(.456,.083,.073,.004),(.486,.075,.066,.003),(.490,.043,.035,0))],K.wA,'B',caps=(0,0))
def peindre_noel(c):
    c.tissu('drap',pli=.22); c.nue('peau'); poil(c); k=c.M('drap'); c.line(k&(c.y>.05)&(c.z>1.09)&~bras_(c),c.x,.0018,T('tissu1',.5),.7)
def spatial(b):   # Colonel Comete : plastron de commandes, col a bague, fusees dorsales
    P.buste_commun(b,'toile',RENTRE+[(1.20,.176,.135,-.009),(1.31,.196,.141,-.003),(1.41,.208,.144,.008),(1.485,.181,.122,.016),(1.525,.123,.099,.012),(1.548,.088,.084,.004)],1.548); wT=K.wT
    for z,a,c in((1.115,.166,.130),(1.170,.176,.138)): b.loft('cuir',[ring((0,-.009,z+h),a+d,c+d,NR+4,e=2.4,ph=.5) for h,d in((-.013,-.010),(-.009,.008),(.009,.009),(.013,-.010))],wT,caps=(0,0))
    y=-.146; b.box('cuir',(0,y,1.325),(.096,.026,.072),CH,bev=.14); b.box('noir',(-.036,y-.027,1.346),(.042,.005,.030),CH); [b.ball(p,(.028+.028*i,y-.028,1.360),.0105,CH,n=6,m=4) for i,p in enumerate(('jaune','voyant','jaune'))]; [b.tube('chrome',[(.026+.026*i,y-.022,1.312),(.026+.026*i,y-.040,1.320)],[(.0055,.0055)]*2,CH,n=5) for i in range(3)]; b.box('jaune',(0,y-.027,1.280),(.080,.004,.007),CH)
    for x in(-1,1):
        b.loft('chrome',[ring((.066*x,.176,z),r,r,8) for z,r in((1.09,.026),(1.11,.042),(1.15,.050),(1.36,.052),(1.42,.034),(1.46,.005))],CH); b.loft('cuir',[ring((.066*x,.176,z),r,r,8) for z,r in((1.185,.048),(1.190,.0565),(1.215,.057),(1.220,.048))],CH,caps=(0,0)); b.tube('noir',[(.088*x,.135,1.430),(.150*x,.058,1.512),(.126*x,-.085,1.480),(.076*x,-.150,1.385)],[(.010,.010)]*4,CH,n=5)
    b.loft('cuir',[ring((0,.004,z),a,c,18) for z,a,c in((1.500,.130,.110),(1.512,.154,.136),(1.545,.148,.134),(1.556,.128,.120))],CH,caps=(0,0)); b.loft('chrome',[ring((0,.0,z),a,c,18) for z,a,c in((1.546,.122,.116),(1.552,.138,.131),(1.576,.134,.128),(1.578,.114,.109))],CH,caps=(0,0))
    longues(b,'toile',1.03,.448); [b.arm('cuir',[(t_-.012,a-.012,c-.012),(t_-.009,a,c),(t_+.009,a,c),(t_+.012,a-.012,c-.012)],n=11) for t_,a,c in((.205,.0865,.0795),)]; b.arm('cuir',[(-.08,.058,.053),(-.050,.106,.101),(-.004,.106,.101)],caps=(1,0),n=11); b.arm('cuir',[(.440,.052,.044),(.442,.0660,.0570),(.486,.0620,.0530),(.490,.042,.034)],n=11)
def peindre_spatial(c):
    s=c.M('toile'); c.tissu('toile',pli=.10); br=bras_(c); c.mix(s,T('tissu1',1.25),.55*st(.2,.95,c.nz)); q=np.where(br,c.tarm*18,c.z*15); c.mix(s,T('tissu1',.62),.55*(np.abs((q%1)-.5)<.05)); c.mix(s&~br&(c.y<0),T('tissu1',.62),.6*st(.0024,.0012,c.ax)); k=c.M('cuir'); c.mix(k,T('tissu2',1.5),.35*st(.5,.95,c.nz)); d=c.M('noir')&(c.z<1.385)&(c.z>1.310)&(c.x<.012)&(c.y<-.14); w=d&(np.abs(c.z-1.346-.012*np.sin(c.x*220))<.003); c.mix(w,'6affc8'); c.glow[w]=1; c.nue('peau')
def spirale(c,m,u,v,cols,tours=3,pas=8.5):
    r=np.hypot(u,v); w=((np.arctan2(v,u)/6.2832*tours+r*pas+.16*c.n1)%1)*len(cols); h=len(cols)/2
    for i,k in enumerate(cols): c.mix(m,k,st(.60,.42,np.abs(((w-i+h)%len(cols))-h)))   # (bords nets : un masque flou pese trois fois plus)
def psychedelique(b):   # Sunny : tee-shirt teint au noeud, medaillon
    i=len(b.v); P.buste_commun(b,'tee',DEHORS[:-3]+[(1.500,.155,.1085,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)],1.500,wP,fond=False); remonter(b,i,.028); col_rond(b,'bord',1.500); courtes(b,'tee',.98,.205,.103); F=devant(b)
    for i in range(17):
        t=math.radians(-84+168*i/16); x=.098*math.sin(t); z=1.520-.150*max(0,math.cos(t)); p=F(x,z,.004)[0] if z<1.50 else V((x,.010-.085*max(0,math.cos(t))**.5,1.520-.006)); b.ball('bois' if i%3 else 'perle',p,.0092,CH,n=5,m=3)
    q,n=F(0,1.332,.008); b.tube('laiton',[q+V((.031*math.cos(t),0,.031*math.sin(t))) for t in(2*math.pi*i/14 for i in range(15))],.0048,CH,n=4,up=Y); [b.tube('laiton',[q,q+V((.031*math.cos(math.radians(d)),0,.031*math.sin(math.radians(d))))],.0040,CH,n=4,up=Y) for d in(90,270,222,318)]
def peindre_psychedelique(c):
    c.nue('peau'); br=bras_(c); spirale(c,c.M('tee'),np.where(br,c.ax-.33,c.x),np.where(br,c.z-1.32,c.z-1.24),(T('tissu1'),T('tissu1',1.05,1.9,.6),'fbf0d4',T('tissu2'),T('tissu2',.62,.85,1.35),T('tissu1',.75,.35,.95)),3,8.)
def mariniere(b):   # Katya : le tricot raye qu'elle porte sous sa veste
    i=len(b.v); P.buste_commun(b,'tricot',DEHORS[:-3]+[(1.500,.155,.1085,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)],1.512,wP,fond=False); remonter(b,i,.028); col_rond(b,'bord',1.512); longues(b,'tricot',.95,.448); b.arm('bord',[(.444,.046,.038),(.446,.0585,.0500),(.482,.0545,.0460),(.484,.041,.034)],n=11)
def peindre_mariniere(c):
    c.tissu('tricot','bord',pli=.16); c.nue('peau'); k=c.M('tricot'); br=bras_(c); c.mix(k&~br,T('tissu2'),.95*st(.27,.23,np.abs(((c.z*26)%1)-.5))*(c.z<1.49)*(c.z>.985)); c.mix(k&br,T('tissu2'),.95*st(.27,.23,np.abs(((c.tarm*26)%1)-.5)))
def marine(b):   # Citoyenne Margot : habit bleu ouvert, gilet, jabot et cocarde
    P.buste_commun(b,'chemise',SOUS+MONTANT[:2],1.548); arcs(b,'gilet',[(1.000,.177,.156,-.002),(1.05,.175,.151,-.005),(1.12,.170,.139,-.009),(1.22,.178,.137,-.009),(1.33,.198,.144,-.002),(1.40,.207,.147,.007)],-76,76,n=9,w=wP); F=devant(b); [rond(b,'laiton',F,0,z,.0080,K.wT) for z in(1.11,1.18,1.25,1.32)]
    J=[(.950,.198,.166,-.002,52),(1.02,.190,.160,-.005,44),(1.11,.187,.153,-.008,37),(1.23,.195,.153,-.008,33),(1.32,.214,.160,-.002,32),(1.41,.222,.158,.009,33),(1.49,.199,.131,.017,40),(1.545,.122,.105,.012,54)]; b.shell('drap',J,w=wP,n=17,dz=lambda k,j,n:.030*abs(math.cos(math.pi*j/(n-1)))**2 if k==0 else 0); E=devant(b)
    for x in(-1,1): revers(b,'gilet',J,[(1.06,.012),(1.17,.040),(1.32,.054),(1.43,.052),(1.50,.032)],K.wT,x,.006); [rond(b,'laiton',E,(.104+.045*(z-1.12))*x,z,.0085,K.wT,.001) for z in(1.16,1.26,1.36)]
    arcs(b,'drap',[(1.530,.116,.102,.012),(1.562,.112,.106,.012),(1.602,.120,.112,.018)],50,310,n=11,w={'chest':.75,'neck':.25})
    b.loft('chemise',[ring((0,y,z),a,c,NR) for z,a,c,y in((1.540,.092,.090,.004),(1.555,.0930,.0930,.0),(1.592,.0780,.0835,-.010),(1.593,.066,.071,-.011))],{'chest':.5,'neck':.5},caps=(0,0))
    for i,(z,l) in enumerate(((1.408,.050),(1.460,.043),(1.512,.034))): X_=[-1+k/3 for k in range(7)]; y=F(0,min(z,1.47))[0].y+(.020 if z>1.5 else 0); g=lambda x,h,o:V((x*l*(1.12 if h<0 else .55),y-o-(.008 if round(abs(x)*3)%2 else 0)*(1 if h<0 else .3),z+h-(.007*(1-abs(x)) if h<0 else 0))); b.loft('chemise',[[g(x,h,o) for x in X_]+[g(x,h,o-.008) for x in X_[::-1]] for h,o in((.032,.008),(-.032,.018))],CH)
    p,n=E(.150,1.420,.008); [disc(b,m_,p,n,((o,r),(.006+o,r)),CH,m=9) for m_,r,o in(('rouge',.030,0),('blanc',.021,.004),('bleu',.012,.008))]
    longues(b,'drap',1.0,.420); b.arm('gilet',[(.385,.060,.052),(.382,.0785,.0700),(.440,.0790,.0705),(.443,.056,.048)],n=11); b.arm('chemise',[(.436,.050,.042),(.448,.0590,.0505),(.486,.0640,.0550),(.488,.041,.034)],n=10)
def peindre_marine(c):
    c.tissu('drap','gilet','chemise',pli=.14); c.nue('peau'); k=c.M('drap'); d=k&(c.y>.05)&~bras_(c); c.line(d&(c.z<1.42),c.x,.0018,T('tissu1',.5),.8); c.line(d,c.ax-.085-.10*(c.z-1.1),.0018,T('tissu1',.55),.6); g=c.M('gilet'); c.line(g&(c.ax<.05)&(c.z<1.39)&(c.y<0),c.x-.014,.0012,T('tissu2',.5),.7); c.line(g&bras_(c),c.tarm-.390,.0018,'e2ac40',.9)
def neon(b):   # Nyx
    buste_montant(b,'maille',RENTRE+TORSE); J=[(1.120,.172,.144,-.007,30),(1.135,.192,.163,-.007,28),(1.20,.200,.166,-.008,27),(1.31,.222,.172,-.004,26),(1.41,.229,.166,.008,30),(1.49,.204,.136,.017,38),(1.540,.130,.110,.014,50)]
    b.shell('blouson',J,n=19); w={'chest':.8,'neck':.2}; arcs(b,'blouson',[(1.522,.132,.112,.014),(1.558,.124,.116,.014),(1.598,.130,.122,.018)],50,310,n=13,w=w,th=.012); arcs(b,'neon',[(1.593,.1315,.1235,.018),(1.604,.1320,.1240,.018)],49,311,n=13,w=w,th=.015); arcs(b,'neon',[(1.138,.1945,.1655,-.007),(1.150,.1985,.1690,-.007)],29,331,n=19,th=.006)
    b.arm('blouson',[(-.07,.056,.051),(-.035,.099,.093),(.02,.109,.103),(.10,.101,.095),(.17,.103,.097),(.25,.098,.091),(.33,.094,.086),(.41,.086,.076),(.435,.062,.054),(.43,.054,.046)],caps=(1,0),n=11); b.arm('neon',[(.175,.1015,.0955),(.177,.1060,.1000),(.189,.1060,.1000),(.191,.1005,.0945)],n=11); b.arm('sangle',[(.425,.054,.046),(.43,.065,.056),(.480,.060,.051),(.484,.042,.034)],n=11); avant_bras(b,.44)
    F=devant(b); plaque(b,'sangle',F,.140,1.395,(.032,.010,.024),CH,.004); plaque(b,'neon',F,.140,1.395,(.020,.004,.0045),CH,.002)
def peindre_neon(c):
    c.tissu('blouson'); c.nue('peau'); s=c.M('maille')&(c.z<1.54); gx,gz=(c.x*22+.5)%1,(c.z*22)%1; k=s&(((np.abs(gx-.5)<.07)&(noise(np.floor(c.pos*22+.5),1,71)>.5))|((np.abs(gz-.5)<.07)&(noise(np.floor(c.pos*22),1,72)>.55))); c.mix(k,T('tissu2'),.8); c.glow[k]=.75
    j=c.M('blouson')&~bras_(c); r=np.hypot(c.x,c.z-1.345); q=st(.0055,.0035,np.abs(r-.060))*(c.y>.05)*j; c.mix(j,T('tissu2'),q); c.mix(j,T('tissu2'),st(.0042,.0026,np.abs(c.x))*(np.abs(c.z-1.396)<.028)*(c.y>.05)); c.stripes(c.M('blouson')&(c.tarm>.33)&(c.ax>.2),c.tarm*30,.22,T('tissu1',.6),.7)
def tunique(b):   # Itzel
    i=len(b.v); P.buste_commun(b,'lin',DEHORS,1.525,wP,fond=False); remonter(b,i,.028); b.belt('ceinture',1.085,.182,.147,h=.021,y=-.008,n=22,th=.008); disc(b,'or_',(0,-.163,1.085),(0,-1,0),((0,.030),(.010,.030),(.015,.017)),K.wT,m=10)
    J=draper(b); jp=lambda p:J(p,.007,(p[0]*.5,0,min(p[2],1.40))); q=[jp(p) for p in lisse([(.112,-.03,1.535),(.105,-.12,1.47),(.050,-.17,1.36),(-.040,-.17,1.26),(-.130,-.12,1.18),(-.185,.0,1.145),(-.130,.13,1.19),(-.020,.15,1.31),(.080,.14,1.43),(.112,.04,1.535)],19)]; ruban(b,'jaguar',q,K.wT,.034,.0045)
    for z,a,c,p in((1.548,.110,.106,'or_'),(1.516,.146,.128,'ceinture'),(1.476,.180,.148,'or_')): b.loft(p,[[V(((a+d)*sp(math.sin(t),2.3),.006-(c+d)*sp(math.cos(t),2.3),z+h)) for t in(2*math.pi*j/22 for j in range(22))] for d,h in((-.034,.013),(.002,.013),(.011,-.013),(-.010,-.020))],CH,caps=(0,0))
    bras_nus(b); [cuff(b,p,t_,r,h) for p,t_,r,h in(('or_',.130,.0830,.032),('ceinture',.166,.0790,.024),('or_',.445,.0585,.050),('ceinture',.445,.0620,.018))]
def peindre_tunique(c):
    c.tissu('lin'); c.nue('peau'); bras_muscles(c,c.M('peau')); j=c.M('jaguar'); g=noise(c.pos,34,9); c.mix(j,'2a1810',.95*st(.58,.61,g)*st(.74,.71,g)); c.mix(j,'8a4a18',.8*st(.71,.74,g)); q=c.z-.028*np.exp(-(c.x/.085)**2)*(c.y<-.06); l=c.M('lin')&(q<1.006); c.mix(l,T('tissu2'),.95*st(1.005,1.003,q)); c.mix(l,'ecb844',.95*(np.abs(((c.ang*11)%1)-.5)*.055>np.abs(q-.984)-.004)*(np.abs(q-.984)<.014))
    b=c.M('ceinture'); a=np.where(c.ax>.25,np.arctan2(c.y,c.z-1.1)*5,c.ang*9); c.mix(b,T('tissu2',.55),.75*st(.20,.15,np.abs((a%1)-.5)))
def franges(b):   # Sunny : gilet de daim, chemise teinte au noeud, collier de bois
    P.buste_commun(b,'chemise',RENTRE+TORSE[:-1]+[(1.500,.153,.1078,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)],1.500); col_rond(b,'chemise',1.500)
    b.shell('gilet',[(1.030,.180,.148,-.004,28),(1.10,.176,.143,-.009,26),(1.20,.180,.143,-.009,25),(1.31,.203,.150,-.003,25),(1.41,.212,.148,.009,29),(1.485,.186,.126,.017,40),(1.530,.128,.106,.014,54)],w=K.wT,n=19); D=dict(cut=.018,th=.005)
    around(b,'frange',1.042,.962,.182,.150,-.004,20,.045,flare=1.07,t0=31,t1=329,w=wP,**D); [around(b,'frange',1.350,1.262,.209,.156,.001,6,.034,flare=1.02,t0=q,t1=r,w=K.wT,**D) for q,r in((34,98),(262,326))]
    b.arm('chemise',[(-.07,.050,.045),(-.035,.084,.079),(.03,.092,.087),(.12,.079,.073),(.20,.071,.064),(.28,.069,.062),(.36,.080,.074),(.450,.102,.095),(.445,.092,.085),(.37,.056,.049)],caps=(1,0),n=12); avant_bras(b,.40)
    F=devant(b)
    for i in range(13): t=math.radians(-80+160*i/12); x,z=.100*math.sin(t),1.512-.098*max(0,math.cos(t)); p=F(x,z,.004)[0] if z<1.495 else V((x,-.070*max(0,math.cos(t))**.5,z-.002)); b.ball('bois' if i%3 else 'perle',p,.0110,CH,n=5,m=3)
def peindre_franges(c):
    c.nue('peau'); br=bras_(c); spirale(c,c.M('chemise'),np.where(br,c.ax-.40,c.x),np.where(br,c.z-1.24,c.z-1.24),(T('tissu2'),'f4ecd8',T('tissu2',1.5,.72,.62),T('tissu2',.62,.80,1.25))); g=c.M('gilet'); c.mix(g,T('tissu1',1.35),.35*st(.5,.8,c.n1)); c.line(g,c.z-1.054,.0022,T('tissu1',1.6),.8); c.mix(g,T('tissu1',1.7),.8*st(.0040,.0024,np.abs(np.hypot(c.ax-.128,c.z-1.41)-.019))*(c.ny<0)); c.line(c.M('frange'),c.z-1.036,.003,T('tissu1',.6),.6)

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
def short(b,jambes=True):   # Lenny, l'ete : short long, a bandes
    pantalon(b,'short',BASSIN,FOURCHE,[(.838,.110,.128,.003),(.785,.110,.126,.002),(.72,.111,.126,.0),(.64,.113,.127,-.002),(.590,.117,.128,-.003),(.568,.118,.129,-.004),(.573,.096,.106,-.004),(.612,.081,.092,-.002)],h=8)
    for i,q in enumerate(b.w):   # le bas du short suit la cuisse seule : le genou en sort au lieu de le traverser
        if b.v[i][2]<.80: b.w[i]={'thigh.L' if b.v[i][0]>0 else 'thigh.R':1}
    z,a,c=CHEVILLE; ceinture(b,'taille')
    if jambes: jambe(b,'peau',[(.68,.074,.086,.0),(.60,.068,.078,-.002),(.545,.0625,.0725,-.006),(.515,.0600,.0700,-.007),(.480,.0570,.0660,-.002),(.430,.0585,.0690,.006),(.370,.0590,.0720,.010),(.300,.0520,.0640,.009),(.220,.0425,.0520,.004),(.160,.0385,.0465,.002),(z,a,c,.001)],caps=(1,0))
    for x in(-1,1): b.tube('cordon',[(.010*x,-.138,1.028),(.020*x,-.146,.985),(.024*x,-.142,.950)],[(.0042,.0042)]*3,wP,n=5,up=X)
def peindre_short(c):
    c.tissu('short','taille','cordon',pli=.24); c.nue('peau'); s=c.M('short'); l=(np.arctan2(c.ax-np.interp(c.z,[.53,.965],[K.knee,K.hipx+.012]),-(c.y))-1.571)*.115
    for d in(-.014,.014): c.mix(s&(c.z<.99),T('tissu2'),st(.0085,.0072,np.abs(l-d))*(c.nx*np.sign(c.x)>0)*(c.ax>.13))
    c.line(s,c.z-.586,.0014,T('tissu1',.55),.7); t=c.M('taille'); c.mix(t,T('tissu1',.6),.8*st(.0060,.0045,np.abs(np.abs(c.z-1.026)-.010)))
def pattes(b):   # Johnny : pattes d'elephant
    bas(b,'jean',[(.838,.101,.119,.003),(.785,.097,.112,.001),(.72,.090,.103,.0),(.62,.079,.091,-.002),(.565,.076,.088,-.005),(.52,.076,.088,-.005),(.47,.077,.090,.0),(.38,.084,.100,.004),(.27,.095,.112,.004),(.17,.107,.126,.004),(.075,.118,.140,.004),(.080,.098,.118,.004)]); ceinture(b,'cuir','laiton')
def peindre_pattes(c):
    c.tissu('jean',pli=.22); j=c.M('jean'); c.mix(j,T('tissu1',1.6),.42*st(.35,1,-c.ny)*st(.92,.80,c.z)*st(.40,.62,c.z)); c.mix(j,T('tissu1',.6),.30*st(.5,.8,c.n1)); s=T('tissu2',1.6); lat=np.abs(np.arctan2(c.ax-np.interp(c.z,[0,.13,.53,.965],[K.ank,K.ank,K.knee,K.hipx+.012]),-c.y)-1.571)*.10; c.line(j&(c.z<.90),lat-.004,.0014,s,.8); p=np.maximum(np.abs(c.ax-.088)-.040,np.abs(c.z-.935)-.046+np.abs(c.ax-.088)*.35*(c.z<.93)); c.mix(j&(c.y>.05),T('tissu1',.88),.8*st(.001,-.001,p)); c.line(j&(c.y>.05),p,.0016,s,.8); c.line(j&(c.y>.05)&(p<0),c.z-.952+.35*np.abs(c.ax-.088),.0014,s,.7); c.line(j&(c.z<.20),c.z-.105-.040*st(.05,-.07,c.y),.0020,s,.8); c.line(j&(c.y<0)&(c.z>.90),c.x-.010,.0014,s,.7)

# --- deuxieme vague
MOLLET=[(.68,.074,.086,.0),(.60,.068,.078,-.002),(.545,.0625,.0725,-.006),(.500,.0585,.0680,-.005),(.430,.0585,.0690,.006),(.370,.0590,.0720,.010),(.300,.0520,.0640,.009),(.220,.0425,.0520,.004),(CHEVILLE[0],CHEVILLE[1],CHEVILLE[2],.001)]
def cuisse_seule(b,i0=0,z0=.80):
    """le bas d'une culotte courte suit la cuisse seule : le genou en sort au lieu de la traverser"""
    for i in range(i0,len(b.w)):
        if b.v[i][2]<z0: b.w[i]={'thigh.L' if b.v[i][0]>0 else 'thigh.R':1}
def lateral(c): return np.arctan2(c.ax-np.interp(c.z,[0,.13,.53,.965],[K.ank,K.ank,K.knee,K.hipx+.012]),-c.y)
def bouffant(b,jambes=True):   # Malo : culotte bouffante a crevés, au genou, et bas de fil
    pantalon(b,'culotte',BASSIN,FOURCHE,[(.838,.122,.139,.003),(.785,.133,.149,.003),(.72,.136,.151,.002),(.665,.127,.140,.0),(.622,.103,.114,-.001),(.606,.084,.094,-.002)],h=8); cuisse_seule(b); ceinture(b,'ruban','laiton')
    jambe(b,'ruban',[(.622,.074,.084,-.002),(.620,.0900,.1000,-.002),(.590,.0880,.0980,-.003),(.588,.0700,.0800,-.003)]); cuisse_seule(b); g=K.legc(.605)
    b.ball('ruban',(g.x+.092,g.y-.012,.606),.013,{'thigh.L':1},'B',n=6,m=3); [b.tube('ruban',[(g.x+.092,g.y-.012,.606),(g.x+.106,g.y-.012+o,.606+h),(g.x+.106,g.y-.012+o*1.7,.606+h*1.2)],[(.005,.004),(.014,.005),(.012,.003)],{'thigh.L':1},'B',n=5,up=X) for o,h in((-.022,.012),(.020,-.022))]
    if jambes: jambe(b,'bas_',[(z,a+.0015,c+.0015,o) if z>.12 else (z,a,c,o) for z,a,c,o in MOLLET[1:]],caps=(1,0))
def peindre_bouffant(c):
    c.tissu('culotte','ruban',pli=.18); k=c.M('culotte'); u=lateral(c); q=((u*11/(2*np.pi))%1); s=k&(c.z<.965); c.mix(s,T('tissu2'),.95*st(.15,.11,np.abs(q-.5))); c.mix(s,T('tissu1',.55),.55*st(.05,.02,np.abs(np.abs(q-.5)-.16))); c.mix(k,T('tissu1',1.35),.30*st(.2,.95,c.nz)*(np.abs(q-.5)>.15)); c.tissu(*(k for k in('bas_',) if k in c.pids),pli=.05); b=c.M('bas_'); c.mix(b,'cfc6b2',.40*st(.20,.10,np.abs(((u*20/(2*np.pi))%1)-.5))); c.glow[b]=.42
def dechire(b):   # Lenny : jean serre, genoux dechires, ourlet effiloche
    bas(b,'jean',[(.838,.099,.117,.003),(.785,.095,.110,.001),(.72,.089,.102,.0),(.62,.079,.091,-.002),(.565,.077,.089,-.005),(.52,.074,.086,-.006),(.47,.071,.083,.0),(.38,.071,.087,.006),(.27,.068,.082,.006),(.17,.0665,.081,.004),(.124,.0675,.0825,.004),(.129,.055,.069,.004)]); ceinture(b,'cuir'); b.box('or_',(0,-.139,1.028),(.027,.007,.019),K.wT); b.box('cuir',(0,-.143,1.028),(.014,.006,.009),K.wT)
def peindre_dechire(c):
    c.tissu('jean',pli=.22); j=c.M('jean'); m=c.mix; m(j,T('tissu1',1.75),.50*st(.30,1,-c.ny)*st(.92,.80,c.z)*st(.34,.60,c.z)); m(j,T('tissu1',.6),.30*st(.5,.8,c.n1)); s=T('tissu1',2.2,1.7,1.0); u=lateral(c); c.line(j&(c.z<.90),(np.abs(u)-1.571-.05)*.085,.0014,s,.7); g=np.abs(u)*.085
    for sx,h,w,l in((1,.520,.022,.050),(1,.715,.013,.042),(-1,.478,.017,.046),(-1,.640,.010,.030)):
        q=j&(c.x*sx>0)&(c.y<0); d=np.hypot((c.z-h+.0035*np.sin(u*26+h*40))/w,np.maximum(0,g-l*.45)/(l*.55)); f=q&(d<1); c.mix(f,T('peau',.86,.80,.78)); c.glow[f]=.25; c.mix(f&(d<.92)&((((c.z+.002*np.sin(u*17))*105)%1)<.30),T('tissu1',2.6,2.3,1.9),.85); m(q&(d>=1),T('tissu1',2.2,2.1,1.9),.8*st(1.32,1.02,d))
    p=np.maximum(np.abs(c.ax-.088)-.040,np.abs(c.z-.935)-.046+np.abs(c.ax-.088)*.35*(c.z<.93)); c.line(j&(c.y>.05),p,.0016,s,.8); c.line(j&(c.y<-.05)&(c.z>.90)&(c.z<1.0),(np.hypot(c.ax-.165,c.z-1.01)-.062),.0014,s,.8); c.line(j&(c.y<0)&(c.z>.90),c.x-.010,.0014,s,.7); m(j&(c.z<.19),T('tissu1',2.2,2.1,1.9),.7*st(.013,.004,c.z-.124-.040*st(.05,-.07,c.y)*.9)*(.4+.6*c.n4))
def cuisinier_bas(b):   # Chef Gaston : pied-de-poule, taille a cordon
    bas(b,'pant',[(.838,.111,.128,.003),(.785,.112,.126,.002),(.72,.108,.120,.0),(.62,.099,.112,-.002),(.565,.095,.107,-.004),(.52,.092,.105,-.005),(.47,.089,.102,.0),(.38,.087,.103,.005),(.27,.084,.099,.005),(.17,.082,.097,.004),(.118,.081,.096,.004),(.122,.066,.080,.004)]); P.ceinture(b,'taille',.160,.125,-.006); [b.tube('cordon',[(.008*x,-.140,1.026),(.022*x,-.149,.985),(.028*x,-.146,.935)],[(.0045,.0045)]*3,wP,n=5,up=X) for x in(-1,1)]
def peindre_cuisinier_bas(c):
    c.tissu('taille','cordon',pli=.18); p=c.M('pant'); u=np.where(c.z>.86,c.ang*.155,lateral(c)*.105); a,b=(u*32)%1,(c.z*32)%1; c.tissu('pant',pli=.10); c.mix(p,T('tissu2'),.92*((a<.5)&(b<.5))); c.mix(p,T('tissu2',1.6),.55*((a<.5)^(b<.5))); t=c.M('taille'); c.mix(t,T('tissu1',.6),.5*(np.abs(((c.ang*18)%1)-.5)<.2))
def spatial_bas(b):   # Colonel Comete : jambes matelassees, bagues, large ceinture
    bas(b,'toile',[(.838,.108,.126,.003),(.785,.107,.122,.002),(.72,.103,.116,.0),(.62,.095,.108,-.002),(.565,.092,.104,-.004),(.52,.089,.102,-.005),(.47,.086,.099,.0),(.38,.085,.101,.005),(.27,.081,.097,.005),(.17,.077,.092,.004),(.122,.076,.091,.004),(.126,.062,.076,.004)])
    for z,a,c,o in((.665,.099,.112,-.001),(.395,.0855,.1015,.004)): jambe(b,'cuir',[(z+.014,a-.012,c-.012,o),(z+.010,a+.008,c+.008,o),(z-.010,a+.008,c+.008,o),(z-.014,a-.012,c-.012,o)])
    P.ceinture(b,'jaune',.161,.126,-.006); disc(b,'chrome',(0,-.136,1.026),(0,-1,0),((0,.026),(.010,.026),(.015,.016)),K.wT,m=10); disc(b,'cuir',(0,-.150,1.026),(0,-1,0),((0,.012),(.004,.009)),K.wT,m=8); b.box('cuir',(.183,.004,.955),(.018,.040,.040),wP,bev=.15); b.box('cuir',(-.183,.004,.955),(.018,.040,.040),wP,bev=.15)
def peindre_spatial_bas(c):
    s=c.M('toile'); c.tissu('toile',pli=.10); c.mix(s,T('tissu1',1.25),.35*st(.4,1,-c.ny)); c.mix(s,T('tissu1',.62),.55*(np.abs(((c.z*15)%1)-.5)<.05)); u=lateral(c); c.mix(s&(c.z<.90),T('tissu1',.62),.55*st(.0024,.0012,np.abs((np.abs(u)-1.571)*.1))); k=c.M('cuir'); c.mix(k,T('tissu2',1.5),.35*st(.5,.95,c.nz))
def raye(b):   # Anselme : pantalon de ceremonie a fines rayures, sans revers
    bas(b,'pant',[(.838,.105,.123,.003),(.785,.102,.117,.002),(.72,.097,.110,.0),(.62,.088,.101,-.002),(.565,.084,.097,-.004),(.52,.081,.094,-.005),(.47,.078,.091,.0),(.38,.077,.093,.005),(.27,.075,.090,.005),(.17,.076,.091,.004),(.112,.078,.094,.004),(.116,.062,.077,.004)]); P.ceinture(b,'satin',.158,.123,-.006); [b.ball('laiton',(x*.026,-.138,1.028),.0065,K.wT,n=6,m=3) for x in(-1,1)]
def peindre_raye(c):
    c.tissu('pant',pli=.10); c.tissu('satin',pli=.06); p=c.M('pant'); u=np.where(c.z>.885,np.arctan2(c.x/.185,-(c.y+.0)/.132)*2.05,lateral(c)); q=u*11/np.pi; c.stripes(p,q,.26,T('tissu2'),.90); c.line(p&(c.z<.90),(np.abs(lateral(c))-1.571)*.09,.0032,T('tissu2',.8),.9)
def noel_bas(b):   # Pere Noel : bouffant, bas bordes de fourrure
    bas(b,'drap',[(.838,.109,.128,.003),(.785,.110,.127,.002),(.72,.110,.124,.0),(.62,.106,.119,-.002),(.565,.102,.115,-.004),(.52,.099,.112,-.005),(.47,.097,.110,.0),(.38,.097,.112,.005),(.27,.094,.109,.005),(.20,.084,.099,.004),(.150,.072,.086,.004)]); ceinture(b,'noir','laiton'); i=len(b.v); n=14
    b.loft('fourrure',[[K.legc(z)+V(((a+k*(1 if j%2 else -1))*math.sin(2*math.pi*j/n),o-(c+k*(1 if j%2 else -1))*math.cos(2*math.pi*j/n),0)) for j in range(n)] for z,a,c,o,k in((.196,.074,.088,.004,0),(.192,.090,.105,.004,.003),(.158,.097,.113,.004,.004),(.118,.092,.108,.004,.004),(.108,.080,.095,.004,.002),(.114,.062,.076,.004,0))],K.wL,'B',caps=(0,0)); ourlet(b,i,.032,.20)
def peindre_noel_bas(c): c.tissu('drap',pli=.26); poil(c)
def genouilleres(b):   # Rouille : genouilleres de cuir, large ceinture
    bas(b,'pant',[(.838,.106,.124,.003),(.785,.104,.119,.002),(.72,.099,.112,.0),(.62,.090,.103,-.002),(.565,.087,.100,-.004),(.52,.084,.097,-.005),(.47,.081,.094,.0),(.38,.081,.097,.005),(.27,.078,.093,.005),(.17,.075,.090,.004),(.120,.076,.091,.004),(.124,.060,.075,.004)]); ceinture(b,'cuir'); b.box('rouille_',(0,-.140,1.028),(.027,.007,.019),K.wT)
    jambe(b,'genou',[(.622,.080,.093,-.002),(.620,.1040,.1170,-.002),(.565,.1030,.1175,-.0045),(.520,.1000,.1150,-.0055),(.470,.0940,.1080,.0),(.468,.074,.086,.0)]); [jambe(b,'cuir',[(z+.010,a-.012,c-.012,o),(z+.007,a,c,o),(z-.007,a,c,o),(z-.010,a-.012,c-.012,o)]) for z,a,c,o in((.484,.0985,.1125,-.001),)]
def peindre_genouilleres(c):
    c.tissu('pant',pli=.28); r=c.M('rouille_'); c.mix(r,'d8803a',.7*st(.52,.70,c.n2)); c.mix(r,'4a2418',.7*st(.45,.25,c.n1)); p=c.M('pant'); c.line(p&(c.z<.90),(np.abs(lateral(c))-1.571)*.09,.0024,T('tissu1',.55),.7); c.mix(p,T('tissu1',.62),.45*st(.56,.76,noise(c.pos,10,5))*(c.z<.75)); g=c.M('genou'); c.line(g&(c.y<0),np.abs(lateral(c)*.09)-.040,.0014,T('tissu2',2.2),.7); c.mix(g,T('tissu2',.7),.45*st(.5,.75,c.n2)); c.line(p&(c.y<-.05)&(c.z>.90)&(c.z<1.0),(np.hypot(c.ax-.165,c.z-1.01)-.062),.0016,T('tissu1',.5),.8)
def bermuda(b,jambes=True):   # Katya : la coupe du treillis, arretee au genou
    pantalon(b,'toile',BASSIN,FOURCHE,[(.838,.109,.127,.003),(.785,.110,.125,.002),(.72,.110,.123,.0),(.655,.110,.122,-.001),(.612,.111,.123,-.002),(.590,.112,.124,-.003),(.595,.090,.102,-.003),(.625,.080,.092,-.002)],h=8); cuisse_seule(b); ceinture(b,'sangle','laiton'); g=K.legc(.715)
    b.box('toile',(g.x+.104,.004,.712),(.018,.054,.062),K.wL,'B',bev=.15)
    if jambes: jambe(b,'peau',MOLLET,caps=(1,0))
def peindre_bermuda(c):
    c.tissu('toile','sangle',pli=.18); c.nue('peau'); q=c.M('toile'); g=lambda f,s:noise(c.pos*np.array([1,1,1.5]),f,s); c.mix(q,T('tissu1',.62),.95*st(.555,.575,g(11,61))); c.mix(q,T('tissu1',1.45,1.25,1.0),.9*st(.60,.62,g(13,62))); c.mix(q,T('tissu1',.34),.9*st(.67,.69,g(15,63))); c.line(q&(c.z<.70),c.z-.610,.0016,T('tissu1',.4),.8); c.line(q&(c.ax>.17)&(np.abs(c.z-.738)<.02),c.z-.741,.0014,T('tissu1',.35),.8)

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
    socquette(b,'chaussette',.232); soulier(b,'toile','sole',k=1.06,L=1.14,top=.122,p=.022,bout=1.10,cou=1.06); jambe(b,'toile',[(.186,.0440,.0520,.002),(.189,.0535,.0630,.002),(.155,.0530,.0660,.004),(.120,.0520,.0770,.010),(.090,.0500,.0740,.010)]); lacets(b,'lacet',((.050,.166),(.066,.149),(.090,.136),(.114,.121)),.031); souple(b,0,'sole','chaussette')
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
    souple(b,0,'sole')
def peindre_santiags(c):
    b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.5),.30*st(.55,.9,c.n2)); h=T('tissu2'); u=np.abs(la)
    for k in(0,.014): c.line(b&(al>.06)&(c.nz>.05),al-.122-k-.0060*np.cos(u*150),.0020,h,.9)
    a=np.abs(np.arctan2(c.ax-K.ank,-(c.y))); s=np.minimum(np.abs(a-.0),np.abs(a-np.pi)); c.line(b&(c.z>.150),(np.abs(np.sin(a))*.026+.176)-c.z,.0022,h,.9)
def rangers(b):   # Katya : semelle epaisse, tige lacee
    b.shoe('cuir','sole',top=.165,k=.96,heel=.036,toe=.262,tw=1.02,ankle=.052); talon_court(b,0); jambe(b,'cuir',[(.226,.040,.048,.003),(.229,.0540,.0640,.003),(.190,.0540,.0660,.003),(.160,.0535,.0730,.006),(.120,.0520,.0760,.004)]); jambe(b,'bord',[(.218,.044,.052,.003),(.220,.0570,.0670,.003),(.240,.0570,.0670,.003),(.242,.043,.051,.003)]); lacets(b,'lacet',((.044,.203),(.056,.184),(.074,.170),(.096,.158)),.031); souple(b,0,'sole')
def peindre_rangers(c): b,al,la=pied(c,'cuir'); c.line(b&(c.z<.13),al-.165+la*la*5,.0013,T('tissu1',.4),.8); c.mix(b,T('tissu1',1.6),.28*st(.6,.95,c.nz)*(al>.16)); s=c.M('sole'); c.mix(s,'0a0a0c',.7*(np.abs(((al*60)%1)-.5)<.22)*(c.z<.020))

# --- deuxieme vague
def croises(b,pid,L,w=.030,e=.0042):
    """lacets couches sur la tige : chaque bande suit la pente du cou-de-pied"""
    P_=[K.fd*t+Z*z for t,z in L]
    for i,p in enumerate(P_):
        d=(P_[min(i+1,len(P_)-1)]-P_[max(i-1,0)]).normalized(); n=K.fs.cross(d); n=n if n.dot(K.fd+Z)>0 else -n; b.loft(pid,[[K.fb+p+d*o+K.fs*x*w+n*h for x,h in((-1,-.014),(-.6,.001),(.6,.001),(1,-.014))] for o in(-e,e)],FT,'B')
def souple(b,i0=0,*sauf):
    """le haut d'une chaussure passe peu a peu du pied au tibia, tige et empeigne de la meme facon : elles ne se separent plus a la cheville"""
    dur=set(j for f,p in zip(b.f,b.p) if b.pids[p] in sauf for j in f)
    for i in range(i0,len(b.v)):
        x,y,z=b.v[i]
        if z>.085 and i not in dur: s='.L' if x>0 else '.R'; a=(V((abs(x),y,z))-K.fb).dot(K.fd); k=sst(.085,.205,z)*sst(.125,.055,a); b.w[i]={'foot'+s:1-k,'shin'+s:k}
def boucles(b):   # Malo et la cour : souliers a languette, grosse boucle, talon de couleur
    socquette(b,'chaussette',.240); soulier(b,'cuir','sole',k=1.06,L=1.13,top=.114,p=.012,talon=.022,bout=1.04); b.loft('talon',[[K.fb+K.fd*t*1.13+K.fs*x*w+Z*z for t,x in((t0,-1),(t0,1),(-.012,1),(-.012,-1))] for z,w,t0 in((.0,.0475,-.086),(.030,.0535,-.0895))],FT,'B')
    q=lambda t,w,z,o:[K.fb+K.fd*(t+o)+K.fs*x*w+Z*(z+h) for x,h in((-1,-.014),(-.55,.002),(.55,.002),(1,-.014))]; b.loft('cuir',[q(.076,.030,.106,0),q(.064,.034,.134,0),q(.062,.036,.168,-.002),q(.060,.024,.186,-.002),q(.054,.024,.184,-.004),q(.054,.034,.166,-.006),q(.056,.030,.130,-.008)],FT,'B')
    c=K.fb+K.fd*.086+Z*.1125; u,v=K.fs,(K.fd*.86-Z*.50).normalized(); n=u.cross(v); n=n if n.z>0 else -n; g=lambda h,l,o:[c+u*h*x+v*l*y+n*o for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]; b.loft('laiton',[g(.018,.012,.0),g(.019,.013,.008),g(.030,.022,.008),g(.031,.023,.0),g(.029,.021,-.006)],FT,'B',caps=(0,0)); b.tube('laiton',[c+u*-.022+n*.005,c+u*.022+n*.005],[(.0028,.0028)]*2,FT,'B',n=4)
def peindre_boucles(c): b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.9),.35*st(.60,.95,c.nz)*(al>.10)); c.line(b&(c.z<.125),al-.052,.0014,T('tissu1',.45),.7); l=c.M('chaussette'); c.glow[l]=.25
def comete(b):   # Colonel Comete : bottes de combinaison, coupees a la cheville
    b.shoe('cuir','sole',top=.150,k=1.02,heel=.040,toe=.262,tw=1.04,ankle=.052); talon_court(b,0); i=len(b.v); jambe(b,'cuir',[(.214,.044,.052,.003),(.216,.0540,.0640,.003),(.185,.0545,.0660,.003),(.155,.0540,.0730,.006),(.120,.0520,.0760,.004)]); jambe(b,'jaune',[(.208,.046,.054,.003),(.210,.0575,.0675,.003),(.236,.0575,.0675,.003),(.238,.043,.051,.003)])
    f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('jaune',[f(.066,.0620,.020,.150),f(.068,.0665,.018,.155),f(.092,.0685,.018,.146),f(.094,.0640,.020,.140)],FT,'B',caps=(0,0)); souple(b,0,'sole')
def peindre_comete(c): b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.6),.35*st(.60,.95,c.nz)*(al>.12)); c.line(b&(c.z<.12),al-.168+la*la*5,.0014,T('tissu1',.45),.8); s=c.M('sole'); c.mix(s,T('tissu2'),.95*(np.abs(c.z-.021)<.0042))
def sabots(b):   # Chef Gaston : sabots fermes de cuisine, chaussettes epaisses
    socquette(b,'chaussette',.236); i=len(b.v); g=lambda t,w,z0,z1:b.foot('',t,w,z0,z1)
    b.loft('cuir',[g(-.050,.0455,.030,.074),g(-.010,.0530,.026,.098),g(.022,.0570,.024,.120),g(.026,.0590,.024,.127),g(.060,.0610,.022,.128),g(.110,.0625,.020,.110),g(.165,.0590,.020,.090),g(.205,.0460,.022,.074),g(.228,.0260,.026,.058)],FT,'B')
    b.loft('cuir',[g(-.099,.0330,.030,.098),g(-.093,.0440,.030,.106),g(-.070,.0500,.030,.104),g(-.046,.0510,.030,.092)],FT,'B')
    b.loft('sole',[[K.fb+K.fd*t+K.fs*x*w+Z*z for x,z in((-1,z0),(1,z0),(1,z1),(-1,z1))] for t,w,z0,z1 in((-.108,.040,.004,.040),(-.090,.0530,.0,.042),(-.020,.0590,.0,.038),(-.012,.0590,.010,.037),(.030,.0620,.010,.034),(.045,.0640,.0,.033),(.120,.0665,.0,.031),(.180,.0610,.002,.031),(.236,.0340,.014,.036))],FT,'B')
def peindre_sabots(c):
    b,al,la=pied(c,'cuir'); c.mix(b,T('tissu1',1.9),.35*st(.60,.95,c.nz)); c.line(b&(al>.0),al-.036,.0016,T('tissu1',.5),.8); [c.mix(b&(c.nz>.35),T('tissu1',.30),.9*st(.0050,.0038,np.hypot(al-a,la-l))) for a,l in((.066,-.020),(.066,.0),(.066,.020),(.084,-.011),(.084,.011))]; l=c.M('chaussette'); c.mix(l,T('tissu2',.7),.5*(np.abs(((np.arctan2(c.ax-K.ank,-c.y)*7)%1)-.5)<.16)); c.glow[l]=.2; s=c.M('sole'); c.mix(s,'0a0a0c',.6*(np.abs(c.z-.030)<.002))
def derbies(b):   # Lucienne : derbies de ville, chaussettes roulees
    jambe(b,'chaussette',[(.224,.0385,.0465,.003),(.222,.0500,.0600,.003),(.204,.0520,.0620,.003),(.184,.0500,.0600,.003),(.176,.0450,.0540,.002),(.115,.0440,.0520,.0),(.075,.042,.050,.0)]); soulier(b,'cuir','sole',k=1.07,L=1.12,top=.114,p=.018,talon=.012,bout=1.10,cou=1.02); lacets(b,'lacet',((.050,.130),(.068,.123),(.086,.114)),.025,.0035)
def peindre_derbies(c):
    b,al,la=pied(c,'cuir'); f=al-.150-.011*np.cos(la*85); c.mix(b,T('tissu1',1.8),.40*st(.5,.95,c.nz)*(al>.13)); c.line(b,f,.0024,T('tissu1',.42),.9); c.mix(b,T('tissu1',.40),.8*st(.0024,.0012,np.abs(((la*66)%1)-.5)/66)*(np.abs(f-.0065)<.0017)); c.line(b,al-.036+np.abs(la)*.35,.0018,T('tissu1',.45),.8); s=c.M('chaussette'); c.mix(s,T('tissu2',.7),.45*(np.abs(((np.arctan2(c.ax-K.ank,-c.y)*7)%1)-.5)<.16)); c.glow[s]=.2
def bottines(b):   # Katya : tige basse, oeillets et lacets croises
    soulier(b,'cuir','sole',k=1.10,L=1.17,top=.136,p=.026,talon=.012,bout=1.14,cou=1.10); jambe(b,'cuir',[(.220,.040,.048,.003),(.224,.0525,.0620,.003),(.216,.0560,.0660,.003),(.180,.0535,.0640,.003),(.140,.0535,.0720,.006),(.105,.0500,.0720,.006)])
    croises(b,'lacet',((.0600,.202),(.0615,.186),(.0655,.170),(.0760,.156),(.0920,.146)),.028); p=K.fb+K.fd*.066+Z*.206; [b.tube('lacet',[p,p+K.fs*.018*s+Z*.009,p+K.fs*.029*s-Z*.008-K.fd*.004],[(.003,.003),(.0070,.0040),(.003,.003)],FT,'B',n=5) for s in(-1,1)]; souple(b,0,'sole')
def peindre_bottines(c): b,al,la=pied(c,'cuir'); c.mix(b&(c.z>.207),T('tissu1',.55),.8); c.line(b&(c.z<.13),al-.150+la*la*5,.0020,T('tissu1',.45),.8); c.mix(b,T('tissu1',1.6),.32*st(.55,.95,c.nz)*(al>.14)); c.mix(b&(c.z<.115)&(al<-.035),T('tissu1',.68),.7); c.line(b&(c.z<.21)&(al<.09),np.abs(la)-.0335,.0014,T('tissu1',.45),.7)
def baskets(b):   # Victoria : course, trois bandes de couleur
    jambe(b,'chaussette',[(.252,.0385,.0465,.004),(.250,.0490,.0590,.004),(.226,.0500,.0600,.004),(.216,.0455,.0545,.003),(.196,.0490,.0585,.003),(.180,.0445,.0530,.002),(.160,.0475,.0565,.002),(.115,.0450,.0530,.0),(.075,.042,.050,.0)]); soulier(b,'basket','sole',k=1.10,L=1.14,top=.122,p=.028,bout=1.10,cou=1.05); lacets(b,'lacet',((.052,.144),(.072,.136),(.092,.126),(.112,.115)),.032)
def peindre_baskets(c):
    b,al,la=pied(c,'basket'); c.tissu('basket',pli=.06); c.mix(b,T('tissu2'),.95*st(.21,.15,np.abs(((al-c.z*.55)*30)%1-.5))*st(.004,.007,al)*st(.092,.089,al)*(np.abs(c.nz)<.75)*st(.048,.051,c.z)*st(.112,.109,c.z)); c.mix(b,T('tissu2'),.9*(al<-.062)*(c.z>.085)); c.mix(b,T('tissu1',.72),.7*st(.170,.174,al+la*la*5)); c.glow[b]=.30; c.mix(c.M('sole'),T('tissu2'),.9*(np.abs(c.z-.026)<.0045)); s=c.M('chaussette'); [c.mix(s,T('tissu2'),.9*(np.abs(c.z-z)<.0045)) for z in(.240,.228)]; c.glow[s]=.25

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
 'haut-aviateur':habit('haut',aviateur,peindre_aviateur,"Blouson d'aviateur",'otto',('8a4a26','e4d2ac'),dict(cuir=(t1,'leather'),bande=(T('tissu1',.55),'leather'),fourrure=(t2,'fur'),soie=('f2ecdc','cloth'),chemise=('58604a','cloth'),laiton=LAITON,peau=PEAU)),
 'haut-cuisinier':habit('haut',cuisinier,peindre_cuisinier,'Veste de cuisinier','gaston',('f4f0e6','c8302c'),dict(veste=C1,foulard=C2,bouton=('26262c','plain'),acier=ACIER,peau=PEAU)),
 'haut-majordome':habit('haut',majordome,peindre_majordome,'Gilet et nœud papillon','anselme',('d8578f','1a1920'),dict(gilet=C1,satin=C2,chemise=('f4efe6','cloth'),laiton=LAITON,peau=PEAU)),
 'haut-cuir':habit('haut',cuir,peindre_cuir,'Cuir et chaîne dorée','lenny',('6a1626','2a1016'),dict(cuir=(t1,'leather'),cotes=C2,or_=('f0b93a','metal'),peau=PEAU)),
 'haut-debardeur':habit('haut',debardeur,peindre_debardeur,'Débardeur','bruno',('e2dacb','6a7a8c'),dict(torse=PEAU,bande=('f0eadc','cloth'),peau=PEAU),uvk=dict(torse=1.3)),
 'haut-chemisette':habit('haut',chemisette,peindre_chemisette,'Chemisette et stylos','kevin',('f3eec4','1f8a7a'),dict(chemise=C1,cravate=C2,plast=BLANC,badge=('f4f4f0','plain'),bleu=('2348b4','plain'),rouge=('c8302c','plain'),noir=('17161a','plain'),peau=PEAU),uvk=dict(cravate=1.5,badge=2.2,bleu=.6,rouge=.6,noir=.6)),
 'haut-pourpoint':habit('haut',pourpoint,peindre_pourpoint,'Pourpoint et fraise','malo',('1f5f66','e0b85a'),dict(drap=C1,creve=C2,galon=(T('tissu1',.6),'cloth'),fraise=('f4efe2','cloth'),laiton=LAITON,peau=PEAU)),
 'haut-noel':habit('haut',noel,peindre_noel,'Veste de Père Noël','noel',('c41c22','f4efe4'),dict(drap=C1,fourrure=(t2,'fur'),noir=('1c1a1d','leather'),laiton=LAITON,peau=PEAU)),
 'haut-spatial':habit('haut',spatial,peindre_spatial,'Combinaison spatiale','comete',('c8ced8','d8302c'),dict(toile=C1,cuir=(t2,'leather'),chrome=('d4dce6','metal'),jaune=('f4c430','plain'),noir=('24262e','plain'),voyant=('6affc8','glow'),peau=PEAU)),
 'haut-psychedelique':habit('haut',psychedelique,peindre_psychedelique,'Tee-shirt psychédélique','sunny',('e0482c','2f7fc0'),dict(tee=C1,bord=(T('tissu2',.8),'cloth'),bois=('6a3f22','plain'),perle=('f0c03a','plain'),laiton=LAITON,peau=PEAU)),
 'haut-gilet-franges':habit('haut',franges,peindre_franges,'Gilet à franges','sunny',('a8642e','3a8fb0'),dict(gilet=(t1,'leather'),frange=(T('tissu1',1.15),'leather'),chemise=C2,bois=('6a3f22','plain'),perle=('f0c03a','plain'),peau=PEAU)),
 'haut-marine':habit('haut',marine,peindre_marine,'Habit bleu et cocarde','margot',('2a3f7a','b02a34'),dict(drap=C1,gilet=C2,chemise=('f4eedc','cloth'),laiton=LAITON,bleu=('2450a8','plain'),blanc=('f8f4ea','plain'),rouge=('d02a2c','plain'),peau=PEAU)),
 'haut-mariniere':habit('haut',mariniere,peindre_mariniere,'Marinière','katya',('ece8dc','2a4478'),dict(tricot=C1,bord=C1,peau=PEAU)),
 'haut-neon':habit('haut',neon,peindre_neon,'Blouson lumineux','nyx',('34384a','2ee6ff'),dict(blouson=C1,maille=(T('tissu1',.55),'leather'),sangle=(T('tissu1',.42),'leather'),neon=(t2,'glow'),peau=PEAU)),
 'haut-tunique':habit('haut',tunique,peindre_tunique,'Tunique et collier','itzel',('c8583a','1fa08c'),dict(lin=C1,ceinture=(t2,'plain'),or_=('ecb844','metal'),jaguar=('e0a040','fur'),peau=PEAU)),
 'bas-jean':habit('bas',jean,peindre_jean,'Jean à revers','eddie',('34558a','5a3420'),dict(jean=C1,ourlet=C1,cuir=(t2,'leather'),acier=ACIER)),
 'bas-pinces':habit('bas',pinces,peindre_pinces,'Pantalon à pinces','marlow',('54483f','2a1a12'),dict(pant=C1,cuir=(t2,'leather'),laiton=LAITON)),
 'bas-treillis':habit('bas',treillis,peindre_treillis,'Treillis','katya',('6a6e48','3c3a28'),dict(pant=C1,poche=C1,sangle=C2,acier=ACIER)),
 'bas-short':habit('bas',short,peindre_short,'Short long','lenny',('26262e','e8e2d6'),dict(short=C1,taille=C1,cordon=C2,peau=PEAU)),
 'bas-pattes':habit('bas',pattes,peindre_pattes,"Pattes d'éléphant",'johnny',('46688f','a5713f'),dict(jean=C1,cuir=(t2,'leather'),laiton=LAITON)),
 'bas-bouffant':habit('bas',bouffant,peindre_bouffant,'Culotte bouffante','malo',('c8922e','8a2c1e'),dict(culotte=C1,ruban=C2,bas_=('f8f6f2','plain'),laiton=LAITON)),
 'bas-dechire':habit('bas',dechire,peindre_dechire,'Jean déchiré','lenny',('34496e','17141a'),dict(jean=C1,cuir=(t2,'leather'),or_=('f0b93a','metal'),peau=PEAU)),
 'bas-raye':habit('bas',raye,peindre_raye,'Pantalon rayé','anselme',('5a5a66','24242c'),dict(pant=C1,satin=C2,laiton=LAITON)),
 'bas-cuisinier':habit('bas',cuisinier_bas,peindre_cuisinier_bas,'Pantalon de cuisinier','gaston',('e8e4da','2e323e'),dict(pant=C1,taille=C2,cordon=C1)),
 'bas-spatial':habit('bas',spatial_bas,peindre_spatial_bas,'Bas de combinaison','comete',('c8ced8','d8302c'),dict(toile=C1,cuir=(t2,'leather'),jaune=('f4c430','plain'),chrome=('d4dce6','metal'))),
 'bas-noel':habit('bas',noel_bas,peindre_noel_bas,'Pantalon de Père Noël','noel',('c41c22','f4efe4'),dict(drap=C1,fourrure=(t2,'fur'),noir=('1c1a1d','leather'),laiton=LAITON)),
 'bas-pantalon':habit('bas',genouilleres,peindre_genouilleres,'Genouillères','rouille',('5a5344','4a3022'),dict(pant=C1,cuir=(t2,'leather'),genou=(T('tissu2',1.35),'leather'),rouille_=('a8542a','metal'))),
 'bas-bermuda':habit('bas',bermuda,peindre_bermuda,'Bermuda de treillis','katya',('6b7444','3a3822'),dict(toile=C1,sangle=C2,laiton=LAITON,peau=PEAU)),
 'chaussures-toile':habit('chaussures',toile,peindre_toile,'Baskets montantes','eddie',('2450a0','c8402f'),dict(toile=C1,sole=('ece8dc','plain'),lacet=('f6f2ea','plain'),chaussette=BLANC),uvk=dict(sole=.6,chaussette=.7)),
 'chaussures-ville':habit('chaussures',ville,peindre_ville,'Richelieus bicolores','donato',('1c1816','efe6d4'),dict(cuir=(t1,'leather'),sole=SEMELLE,lacet=(T('tissu1',.8),'plain'),chaussette=(T('tissu1',1.6),'cloth')),uvk=dict(sole=.6,chaussette=.7)),
 'chaussures-santiags':habit('chaussures',santiags,peindre_santiags,'Santiags','cowboy',('6a3a1e','e0b060'),dict(cuir=(t1,'leather'),sole=SEMELLE),uvk=dict(sole=.6)),
 'chaussures-rangers':habit('chaussures',rangers,peindre_rangers,'Rangers','katya',('26221f','8a7a5c'),dict(cuir=(t1,'leather'),bord=(T('tissu1',.7),'cloth'),sole=SEMELLE,lacet=(t2,'plain')),uvk=dict(sole=.6)),
 'chaussures-boucles':habit('chaussures',boucles,peindre_boucles,'Souliers à boucle','malo',('241c1a','a3241f'),dict(cuir=(t1,'leather'),sole=SEMELLE,talon=(t2,'plain'),laiton=LAITON,chaussette=('f8f6f2','plain')),uvk=dict(sole=.6,chaussette=.7)),
 'chaussures-spatiales':habit('chaussures',comete,peindre_comete,'Bottes spatiales','comete',('d8302c','f4c430'),dict(cuir=(t1,'leather'),jaune=(t2,'plain'),sole=SEMELLE),uvk=dict(sole=.6)),
 'chaussures-sabots':habit('chaussures',sabots,peindre_sabots,'Sabots de cuisine','gaston',('26262c','e8e4da'),dict(cuir=(t1,'leather'),sole=SEMELLE,chaussette=C2),uvk=dict(sole=.6,chaussette=.7)),
 'chaussures-derbies':habit('chaussures',derbies,peindre_derbies,'Derbies, chaussettes','lucienne',('5a3018','e8dcc4'),dict(cuir=(t1,'leather'),sole=('1c100a','plain'),lacet=(T('tissu1',.5),'plain'),chaussette=C2),uvk=dict(cuir=1.2,sole=.6)),
 'chaussures-bottines':habit('chaussures',bottines,peindre_bottines,'Bottines lacées','katya',('3a2418','d8c8a0'),dict(cuir=(t1,'leather'),sole=SEMELLE,lacet=(t2,'plain')),uvk=dict(sole=.6)),
 'chaussures-baskets':habit('chaussures',baskets,peindre_baskets,'Baskets','victoria',('f3f3f0','2f55c4'),dict(basket=C1,sole=('dcdcd8','plain'),lacet=('f6eee6','plain'),chaussette=BLANC),uvk=dict(basket=1.3,sole=.6,chaussette=.7)),
}
P.PIECES=PIECES
def sans_jambes(p):
    """la meme piece sans la peau ni les bas sous l'ourlet : le jeu y met la piece « jambes » choisie. PIECES garde les jambes, parts.py s'en sert"""
    f=lambda c:p['detail'](c); f.canaux=tuple(k for k in p['detail'].canaux if k!='peau'); return dict(p,build=lambda b:p['build'](b,jambes=False),detail=f,mats={k:v for k,v in p['mats'].items() if k not in('peau','bas_')},regles=dict(p.get('regles',{}),jambes=True))
JAMBES_A_PART={n:sans_jambes(PIECES[n]) for n in('bas-short','bas-bermuda','bas-bouffant')}
if __name__=='__main__':
    PIECES.update(JAMBES_A_PART)
    P.lancer(PIECES)
