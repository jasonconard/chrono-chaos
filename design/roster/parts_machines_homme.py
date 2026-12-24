"""Createur de personnages, corps « homme » : la garde-robe des robots, de la plante et du coprin, memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_machines_homme.py -- [piece ...]   -> src/assets/parts/homme/

Les pieces de machine (gaines, cadrans, rivets, cheminee, papiers, barriere, fers, roulettes) viennent de machines.py, que chars/ emploie aussi. Leurs coiffes sont dans parts_tete.py.
Les tetes (urne, grille-pain, ecran, projecteur, chaudiere) restent aux six : elles prendraient la place du visage du createur."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P, parts_homme as H, parts_tenues_homme as TH, parts_manoir_homme as MH, menagerie as N, machines as A_
from parts_homme import *
from parts_tenues_homme import tenue,wR,CUIR1,CUIR2
wT=K.wT; COL={'chest':.7,'neck':.3}; EP={'clavicle.L':.35,'upper_arm.L':.65}; COUDE={'upper_arm.L':.5,'forearm.L':.5}
METAL1,METAL2,TOLE1,TOLE2=(t1,'metal'),(t2,'metal'),(t1,'plain'),(t2,'plain')
def gonfler(b,i0,f0,e):
    """ecarte de e, vers le dehors, ce qui vient d'etre pose"""
    from mathutils import Vector
    G={}
    for f in b.f[f0:]:
        P_=[V(b.v[i]) for i in f]; n=V((0,0,0))
        for p,q in zip(P_,P_[1:]+P_[:1]): n+=p.cross(q)
        for i in f: G[i]=G.get(i,V((0,0,0)))+n
    for i,n in G.items(): b.v[i]=tuple(V(b.v[i])+n.normalized()*e)
def gants(b,pid,manchette=None,fin=.400,e=.0045):
    """gants cousus a la manche : la main du corps, un peu plus epaisse, et une manchette"""
    i,f=len(b.v),len(b.f); b.arm(pid,[(fin,.046,.038),(fin+.004,.0600,.0510),(.470,.0540,.0450),(.520,.0400,.0325),(.540,.0385,.0310)],n=10,caps=(0,0)); b.hand(pid,fat=1.06); gonfler(b,i,f,e)
    if manchette: b.arm(manchette,[(fin-.004,.056,.048),(fin-.002,.0745,.0650),(fin+.026,.0735,.0640),(fin+.028,.056,.048)],n=12)
def dessous(b,pid,long_=True,fin=.396):
    """le vetement fin sous la machine : buste et manches"""
    i=len(b.v); P.buste_commun(b,pid,DEHORS,1.548,wP,fond=False); remonter(b,i,.030); b.loft(pid,[ring((0,y,z),a,c,16) for z,a,c,y in((1.516,.130,.112,.010),(1.520,.140,.122,.009),(1.556,.110,.106,.002),(1.592,.094,.098,-.007),(1.590,.078,.082,-.008))],COL,caps=(0,0))
def fin(R,pas=.040):
    """des tours en plus dans les grands pans : portee par la femme, la coque se creuse a la taille avec ce qui est pose dessus"""
    L=[R[0]]
    for p,q in zip(R,R[1:]): m=max(1,math.ceil(abs(q[0]-p[0])/pas)); L+=[tuple(lerp(u,v,i/m) for u,v in zip(p,q)) for i in range(1,m+1)]
    return L
def coque(b,pid,R,n=20,e=2.8,w=None): R=fin(R); b.loft(pid,[ring((0,y,z),a,c,n,e=e,ph=.5) for z,a,c,y in R],w or wT,caps=(0,0))
def cercle(b,pid,z,a,c,y,h=.012,d=.006,n=20,e=2.8,w=None): coque(b,pid,[(z-h-.002,a-d,c-d,y),(z-h,a+d,c+d,y),(z+h,a+d,c+d,y),(z+h+.002,a-d,c-d,y)],n,e,w)
def gaine_bras(b,pid,t0=.05,t1=.395,n=7,k=1.0):
    """manche en tuyau d'aspirateur, qui suit l'epaisseur du bras"""
    r=lambda t:float(np.interp(t,[-.05,.05,.12,.22,.30,.42],[.094,.094,.088,.079,.074,.066]))*k; L=[]
    for i in range(n): t,d=lerp(t0,t1,i/n),(t1-t0)/n; L+=[(t,r(t)*.93,r(t)*.86),(t+d*.28,r(t),r(t)*.93),(t+d*.72,r(t+d*.5),r(t+d*.5)*.93)]
    b.arm(pid,L+[(t1,r(t1)*.93,r(t1)*.86)],n=11,caps=(0,0))
def gaine_jambe(b,pid,z0,z1,n,k=1.0,L=((.86,.108,.126,.003),(.72,.100,.114,.0),(.60,.089,.101,-.002),(.50,.083,.097,-.004),(.40,.081,.097,.005),(.27,.075,.090,.005),(.12,.072,.087,.004))):
    q=lambda z:[float(np.interp(z,[r[0] for r in L][::-1],[r[j] for r in L][::-1])) for j in(1,2,3)]; R=[]
    for i in range(n):
        z,d=lerp(z0,z1,i/n),(z1-z0)/n
        for u,g in((0,-.0065),(.28,.0),(.72,.0)): a,c,o=q(z+d*u); R.append((z+d*u,a*k+g,c*k+g,o))
    a,c,o=q(z1); return R+[(z1,a*k-.0065,c*k-.0065,o)]

def panneau(b,pid,R,l,z0,z1,d=.014,e=2.8,w=None,k=6,n=7):
    """porte qui epouse la coque R, dehors de d : elle suit le buste de la femme au lieu de s'y noyer"""
    H_=sorted(R)
    def devant(x,z): a,c,y=[float(np.interp(z,[h[0] for h in H_],[h[j] for h in H_])) for j in(1,2,3)]; return y-c*max(0,1-abs(x/a)**e)**(1/e)
    def tour(z,m,q): return [V((x,devant(x,z)-q,z)) for x in np.linspace(-l+m,l-m,k)]+[V((l-m,devant(l-m,z)+.012,z)),V((-l+m,devant(-l+m,z)+.012,z))]
    b.loft(pid,[tour(z0,.008,d*.3)]+[tour(z,0,d) for z in np.linspace(z0+.006,z1-.006,n)]+[tour(z1,.008,d*.3)],w or wT)

# ================= Firmin 2000 =================
def torse_frigo(b):   # carrosserie de refrigerateur, porte et poignee, manches en gaine, gants blancs, noeud papillon
    dessous(b,'gaine'); R=[(1.098,.165,.132,-.009),(1.102,.196,.164,-.009),(1.116,.203,.172,-.008),(1.30,.216,.182,-.003),(1.41,.229,.176,.006),(1.478,.208,.150,.015),(1.506,.164,.118,.014),(1.500,.140,.104,.013)]; coque(b,'tole',R,e=3.2); cercle(b,'chrome',1.112,.204,.172,-.008,e=3.2)
    panneau(b,'porte',R[2:6],.112,1.164,1.418,e=3.2); b.tube('chrome',[(.082,-.190,1.215),(.082,-.216,1.232),(.082,-.216,1.348),(.082,-.190,1.365)],[(.0085,.0085)]*4,wT,n=7,up=X); [disc(b,'voyant' if i==1 else 'chrome',(-.074+.030*i,-.193,1.186),(0,-1,0),((0,.0095),(.007,.0085),(.009,.003)),wT,m=8) for i in range(3)]; b.box('chrome',(-.030,-.193,1.392),(.060,.004,.0045),wT,bev=.3)
    [b.box('noir',(0,.178,1.225+.032*i),(.092,.005,.0065),wT,bev=.2) for i in range(6)]; N.noeud_pap(b,(0,-.126,1.548),'noeud',COL,1.20)
    b.arm('tole',[(-.084,.056,.052),(-.050,.104,.098),(.0,.121,.115),(.044,.118,.112),(.066,.106,.100),(.068,.082,.077)],caps=(1,0),n=13); gaine_bras(b,'gaine',.060,.396); gants(b,'gant','chrome')
def peindre_frigo(c):
    c.nue('peau'); c.tissu('gaine','noeud',pli=.08); x,y,z=c.x,c.y,c.z; q=c.M('tole'); c.mix(q,T('tissu1',1.35),.35*st(.5,.95,c.nz)); p=c.M('porte'); N.ecrire(c,p&(y<-.12),x+.030,z-1.352,'2000',.034,'d8483c'); c.line(p,np.abs(z-1.216),.0014,'8a8478',.7); g=c.M('gaine')&~bras_(c); c.mix(g,T('tissu2',.55),.55*(np.abs((z*34)%1-.5)<.16)); c.mix(c.M('gaine')&bras_(c),T('tissu2',.7),.5*st(.2,-.6,c.nz)); c.glow[c.M('tole','porte')]=.10
def jambes_gaine(b):   # tuyaux d'aspirateur, genoux ronds
    bas(b,'gaine',gaine_jambe(b,'gaine',.838,.13,10,L=((.86,.108,.126,.003),(.72,.100,.114,.0),(.63,.082,.092,-.002),(.60,.070,.080,-.001),(.47,.068,.080,.0),(.43,.080,.095,.004),(.27,.075,.090,.005),(.12,.072,.087,.004)))+[(.126,.058,.072,.004)],h=7); jambe(b,'tole',[(.604,.076,.088,-.002),(.600,.0960,.1090,-.002),(.572,.1040,.1190,-.003),(.525,.1050,.1210,-.004),(.480,.0980,.1130,-.002),(.476,.074,.088,-.001)]); P.ceinture(b,'tole',.162,.127,-.006); b.box('chrome',(0,-.142,1.028),(.030,.006,.014),wT,bev=.2)
def peindre_jambes_gaine(c): c.tissu('gaine',pli=.06); g=c.M('gaine'); c.mix(g,T('tissu2',.62),.45*st(.1,-.7,c.nz)); c.mix(c.M('tole'),T('tissu1',1.35),.35*st(.5,.95,c.nz))
def chaussons(b,pid,z=.150): jambe(b,pid,[(z+.002,.040,.050,.003),(z,.0520,.0620,.003),(z-.035,.0500,.0620,.004),(.085,.0500,.0640,.005),(.075,.040,.052,.005)])
def fers(b): chaussons(b,'gaine'); A_.fer(b,'chrome','tole','noir',1.06)
def peindre_fers(c): c.tissu('gaine',pli=.06); t=c.M('tole'); c.mix(t,T('tissu1',1.35),.4*st(.4,.95,c.nz)); c.mix(t,'f7f1e2',.9*(np.abs(c.z-.050)<.0045)); s=c.M('chrome'); c.mix(s,'6a7078',.5*(c.z<.006))

# ================= Toner de Brest =================
def carter(b):   # capot de photocopieuse : clavier, bac, bourrage, bandes cyan, magenta, jaune
    dessous(b,'sous'); coque(b,'tole',[(1.060,.168,.136,-.009),(1.064,.200,.168,-.009),(1.080,.210,.180,-.009),(1.165,.213,.183,-.008),(1.30,.221,.188,-.004),(1.405,.232,.182,.005),(1.470,.215,.158,.013),(1.480,.196,.138,.014)],e=3.6); coque(b,'gris',[(1.470,.190,.134,.014),(1.472,.219,.162,.013),(1.492,.216,.158,.013),(1.514,.170,.122,.013),(1.508,.140,.104,.012)],e=3.4); cercle(b,'gris',1.078,.210,.179,-.009,e=3.6,h=.016)
    b.box('noir',(0,-.188,1.268),(.108,.010,.030),wT,bev=.15); [A_.papiers(b,(x,-.192,1.268+h),(x*1.6,-1,q),wT,'papier',l=l,n=5,k=k,pli=.018) for x,h,q,l,k in((-.020,.006,.10,.080,.92),(.030,-.006,-.30,.062,.70))]
    b.box('noir',(-.088,-.186,1.404),(.076,.012,.027),wT,bev=.15); [b.box('rouge' if (i,j)==(0,0) else 'touche',(-.138+.024*i,-.200,1.412-.018*j),(.0085,.004,.0060),wT,bev=.2) for i in range(4) for j in range(2)]; b.box('ecran',(-.034,-.199,1.404),(.018,.003,.013),wT,bev=.1)
    b.box('gris',(.062,-.188,1.150),(.102,.007,.022),wT,bev=.12); b.box('noir',(.062,-.196,1.150),(.030,.005,.006),wT,bev=.2)
    [b.box('noir',(-.085,.186,1.240+.028*i),(.070,.005,.0060),wT,bev=.2) for i in range(6)]; b.box('gris',(.088,.198,1.300),(.066,.024,.078),wT,bev=.14); b.tube('noir',lisse([(.090,.212,1.232),(.098,.236,1.150),(.080,.232,1.080),(.070,.160,1.040)],9),[(.0085,.0085)]*9,wC_,n=6,up=X)
    for t0,t1,pid in((-.084,.058,'tole'),): b.arm(pid,[(t0,.058,.054),(t0+.030,.112,.106),(-.010,.128,.122),(t1-.004,.126,.120),(t1,.100,.094)],caps=(1,0),n=12,e=3.2)
    gaine_bras(b,'sous',.050,.310,6,.96); b.arm('tole',[(.296,.060,.054),(.300,.0860,.0790),(.392,.0820,.0730),(.396,.060,.052)],n=12); gants(b,'gant','gris')
wC_=lambda v:wR(v) if v.z<1.03 else wT(v)
CMJ=('2fb4e0','e0409a','f4c832')
def bandes(c,m,u,z0,h=.013):
    for i,k in enumerate(CMJ): c.mix(m,k,.95*(np.abs(u-z0+i*h)<h*.46))
def peindre_carter(c):
    c.nue('peau'); c.tissu('sous',pli=.06); s=c.M('sous'); c.mix(s&~bras_(c),'000000',.4*(np.abs((c.z*36)%1-.5)<.18)); t=c.M('tole'); b=bras_(c)&(c.ax>.2); bandes(c,t&~b,c.z,1.134); bandes(c,t&b&(c.tarm<.09),-c.tarm,-.010); bandes(c,t&b&(c.tarm>.2),-c.tarm,-.330); c.mix(t,T('tissu1',.75),.30*st(.6,.85,c.n1))
    p=c.M('papier'); c.mix(p,'4a4a54',.65*(np.abs((c.z*90+c.y*70)%1-.5)<.12)*(np.abs(c.x)<.070)); e=c.M('ecran'); c.mix(e,'eafff0',.9*(np.abs(c.z-1.404)<.0022)); c.glow[p]=.2
def patins(b): chaussons(b,'gaine',.170); i=len(b.v); A_.roulettes(b,'roue','axe',1.0,None); f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('tole',[f(-.108,.036,.052,.120),f(-.096,.054,.044,.168),f(-.020,.062,.042,.172),f(.055,.066,.042,.152),f(.130,.068,.042,.128),f(.205,.056,.044,.104),f(.250,.030,.052,.084)],FT,'B')
def peindre_patins(c): c.tissu('gaine',pli=.06); b,al,la=pied(c,'tole'); [c.mix(b,k,.95*(np.abs(al-.080-.024*i+la*la*3)<.0100)*(c.z>.07)) for i,k in enumerate(CMJ)]; c.mix(b,T('tissu1',.7),.6*(c.z<.054)); r=c.M('roue'); c.mix(r,'8a8a94',.6*(np.abs(c.nx)>.8))

# ================= Amedee Soupape =================
def chaudiere(b):   # plastron de chaudiere : manometre, porte du foyer, bouteilles dans le dos, gants de cuir
    dessous(b,'cuir'); g=[(1.090,.168,.134,-.009),(1.094,.196,.166,-.009),(1.120,.203,.176,-.009),(1.21,.209,.186,-.009),(1.31,.219,.192,-.005),(1.405,.230,.183,.006),(1.472,.210,.154,.015),(1.508,.160,.116,.014),(1.502,.138,.102,.013)]; coque(b,'tole',g,e=2.4)
    q=lambda z:[float(np.interp(z,[r[0] for r in g[:-1]],[r[k] for r in g[:-1]])) for k in(1,2,3)]
    for z in(1.128,1.424): a,c_,y=q(z); cercle(b,'laiton',z,a,c_,y,.011,.0055,e=2.4); A_.rivets(b,'laiton',[(V(((a+.005)*sp(math.sin(t),2.4),y-(c_+.005)*sp(math.cos(t),2.4),z)),(math.sin(t),-math.cos(t),0)) for t in(2*math.pi*(i+.5)/10 for i in range(10))],.0078,wT,n=5)
    A_.cadran(b,(0,-.196,1.330),(0,-1,.05),.062,wT,'laiton','cadran','C',18); b.loft('fer',[ring((0,y,1.200),r*1.22,r*.72,14,X,Z,e=3) for y,r in((-.180,.052),(-.203,.052),(-.207,.045))],wT,caps=(0,0)); b.loft('feu',[ring((0,y,1.200),r*1.22,r*.72,14,X,Z,e=3) for y,r in((-.196,.047),(-.199,.020))],wT,caps=(0,1)); [b.box('fer',(.019*i,-.205,1.200),(.0042,.005,.033),wT,bev=.2) for i in(-2,-1,0,1,2)]
    b.tube('laiton',[(.112,-.158,1.252),(.124,-.204,1.247),(.126,-.214,1.220)],[(.0105,.0105),(.0105,.0105),(.0085,.0085)],wT,n=8,up=X); b.box('rouge',(.124,-.204,1.268),(.024,.0065,.0065),wT,bev=.3); N.noeud_pap(b,(0,-.128,1.548),'rouge',COL,1.15)
    for x in(-1,1): b.loft('cuivre',[ring((.074*x,.222,z),r,r,12) for z,r in((1.170,.020),(1.184,.044),(1.202,.051),(1.380,.051),(1.402,.043),(1.418,.018))],wT); [b.loft('laiton',[ring((.074*x,.222,z+h),r,r,9) for h,r in((-.009,.048),(-.007,.0555),(.007,.0555),(.009,.048))],wT,caps=(0,0)) for z in(1.232,1.350)]; b.tube('laiton',lisse([(.074*x,.222,1.414),(.074*x,.218,1.462),(.066*x,.170,1.496),(.060*x,.110,1.504)],7),[(.0095,.0095)]*7,wT,n=7,up=X)
    b.arm('tole',[(-.084,.056,.052),(-.056,.104,.098),(-.010,.130,.124),(.040,.132,.126),(.058,.122,.116),(.060,.096,.091)],caps=(1,0),n=13); b.arm('laiton',[(.044,.098,.092),(.046,.1360,.1300),(.062,.1340,.1280),(.064,.098,.092)],n=13); disc(b,'laiton',K.SH+V((.066,-.078,.066)),(.6,-.62,.5),((0,.022),(.008,.020),(.014,.008)),EP,'B',m=10)
    longues(b,'cuir',1.0,.300); b.arm('tole',[(.286,.060,.054),(.292,.0850,.0780),(.380,.0830,.0740),(.396,.0800,.0710),(.398,.060,.052)],n=12); A_.rotule(b,'laiton',K.EL,.058,.086,COUDE,'B',S,10); gants(b,'gant','laiton')
def peindre_chaudiere(c):
    c.nue('peau'); c.tissu('cuir','rouge',pli=.10); A_.peindre_cadran(c,c.M('cadran'),(0,-.202,1.330),(0,-1,.05),.062,-28); v=c.M('tole'); c.mix(v,T('tissu1',1.6),.40*st(.45,.95,c.nz)); c.mix(v,T('tissu1',.55),.40*st(.55,.80,c.n1)); f=c.M('feu'); c.mix(f,'ffe07a',.9*st(.040,.0,np.hypot(c.x,(c.z-1.192)*1.4)))
def bas_tole(b):   # jambieres rivetees sur cuir, genou en rotule
    bas(b,'cuir',[(.838,.103,.121,.003),(.785,.100,.115,.002),(.72,.095,.108,.0),(.62,.086,.099,-.002),(.565,.084,.097,-.004),(.52,.081,.094,-.005),(.47,.078,.091,.0),(.38,.078,.094,.005),(.27,.075,.090,.005),(.17,.073,.088,.004),(.120,.074,.089,.004),(.124,.058,.073,.004)],h=7)
    jambe(b,'tole',[(.812,.088,.102,.002),(.808,.1120,.1290,.002),(.74,.1100,.1250,.001),(.640,.0990,.1130,-.001),(.634,.078,.091,-.001)]); jambe(b,'tole',[(.462,.072,.084,.0),(.456,.0920,.1080,.001),(.37,.0960,.1130,.005),(.25,.0880,.1040,.005),(.168,.0890,.1050,.004),(.164,.066,.082,.004)])
    [jambe(b,'laiton',[(z+.013,.080,.092,o),(z+.012,a,c_,o),(z-.012,a,c_,o),(z-.013,.070,.084,o)]) for z,a,c_,o in((.652,.1050,.1190,-.001),(.182,.0940,.1100,.004))]; A_.rotule(b,'laiton',K.legc(.545)+Y*-.004,.062,.104,A_.GENOU,'B',None,12); P.ceinture(b,'cuir',.160,.125,-.006); b.box('laiton',(0,-.141,1.026),(.032,.007,.021),wT,bev=.15)
def peindre_bas_tole(c): c.tissu('cuir',pli=.10); v=c.M('tole'); c.mix(v,T('tissu1',1.6),.40*st(.45,.95,c.nz)); c.mix(v,T('tissu1',.55),.40*st(.55,.80,c.n1)); c.mix(v,T('tissu1',.45),.6*(np.abs((c.z*18)%1-.5)<.10)*(np.abs(np.abs(lateral(c))-.45)<.08))

# ================= Planton 12 bis =================
def plastron_garde(b):   # tole rouillee, ecriteau de la porte disparue, barriere levee dans le dos
    dessous(b,'cuir'); coque(b,'tole',[(1.176,.170,.136,-.009),(1.180,.200,.166,-.009),(1.196,.206,.174,-.008),(1.31,.216,.180,-.004),(1.41,.229,.174,.006),(1.476,.208,.150,.015),(1.506,.162,.118,.014),(1.500,.140,.104,.013)],e=3.0); coque(b,'jaune',[(1.090,.166,.132,-.009),(1.094,.192,.160,-.009),(1.172,.200,.168,-.009),(1.188,.186,.152,-.009)],e=3.0)
    b.box('plaque',(0,-.186,1.345),(.112,.008,.050),wT,bev=.08); A_.rivets(b,'acier',[(V((.101*s,-.194,1.345+.039*q)),(0,-1,0)) for s in(-1,1) for q in(-1,1)],.0070,wT); disc(b,'noir',(-.072,-.178,1.240),(0,-1,0),((0,.027),(.008,.025),(.006,.018),(.004,.004)),wT,m=12); [disc(b,'gyro' if i==0 else 'noir',(.036+.032*i,-.178,1.244),(0,-1,0),((0,.0115),(.009,.0100),(.011,.003)),wT,m=8) for i in range(2)]
    d=V((-.36,.02,1)); p=V((.040,.224,1.030)); b.box('acier',(-.055,.196,1.300),(.046,.024,.088),wT,bev=.12); A_.rotule(b,'acier',(-.055,.214,1.300),.032,.012,wT,'C',Y); A_.barriere(b,p,d,.80,wT,l=.030,e=.010); b.box('acier',p+d*.02,(.044,.018,.030),wT,ax=X,ay=Y,az=Z,bev=.12)
    for pid,s in(('jaune','L'),('tole','R')): b.arm(pid,[(-.084,.056,.052),(-.056,.104,.098),(-.010,.126,.120),(.036,.124,.118),(.052,.114,.108),(.054,.090,.085)],s,caps=(1,0),n=13)
    longues(b,'cuir',1.0,.400); b.arm('tole',[(.086,.076,.071),(.090,.1010,.0950),(.170,.0930,.0870),(.174,.070,.065)],n=12); b.arm('jaune',[(.300,.060,.054),(.304,.0850,.0780),(.394,.0800,.0710),(.396,.060,.052)],n=12); gants(b,'acier','jaune')
def rouiller(c,*n): A_.rouille(c,*n,a=.70,s=(.62,.80),f=17,teintes=('9a5a34','b87444','6a3a22')); q=c.M(*n); c.mix(q,'8a4a28',.50*st(.62,.80,noise(c.pos*np.array([1,1,.12]),48,71))*st(.35,.65,c.n1))
def peindre_barriere(c,m,p,d): u=(c.x-p[0])*d[0]+(c.z-p[2])*d[2]; c.mix(m,'f2ece0'); c.mix(m,'d8382e',((u/.180)%1<.5)*1.); c.mix(m,'8a4a28',.6*st(.64,.74,c.n1))
def peindre_garde(c):
    c.nue('peau'); c.tissu('cuir',pli=.10); rouiller(c,'tole','jaune'); d=V((-.36,.02,1)).normalized(); peindre_barriere(c,c.M('barre'),(.040,.224,1.030),d); p=c.M('plaque')&(c.y<0); z=c.z-1.345; c.mix(p&(np.abs(np.abs(z)-.043)<.0024),'d8382e'); N.ecrire(c,p,c.x,z,"DEFENSE/D'ENTRER",.027,'b3261c'); s=c.M('jaune')&(c.z>1.0)&~bras_(c)&(c.y<0); N.ecrire(c,s,c.x,c.z-1.133,'12 BIS',.032,'3a3026',.85)

# ================= Enguerrand Coprin =================
def depareille(b):   # cuirasse d'acier sur tricot, une spaliere, un moule a gateau, un couvercle de marmite pour ecu
    dessous(b,'tricot'); coque(b,'acier',[(1.128,.166,.132,-.009),(1.132,.196,.162,-.009),(1.25,.208,.176,-.008),(1.35,.223,.180,-.002),(1.42,.226,.168,.008),(1.480,.202,.142,.015),(1.500,.160,.118,.014),(1.496,.140,.104,.013)],e=2.4); D=draper(b); F=devant(b); b.belt('cuir',1.148,.197,.163,h=.013,y=-.009,n=20,th=.007)
    p,n_,u=plaque(b,'cuivre',F,.098,1.262,(.040,.005,.034),CH,.003); v=n_.cross(u).normalized(); A_.rivets(b,'laiton',[(p+u*s*.031+v*q*.025+n_*.005,n_) for s in(-1,1) for q in(-1,1)],.0058,CH)
    disc(b,'cuivre',(0,.206,1.315),(0,1,.06),((-.006,.148),(.004,.156),(.014,.154),(.020,.138),(.034,.090),(.040,.010)),wT,m=22); b.tube('bois',lisse([(-.044,.244,1.318),(-.030,.274,1.322),(.030,.274,1.322),(.044,.244,1.318)],7),[(.0095,.0095)]*7,wT,n=6,up=Z)
    ruban(b,'cuir',lisse([D((-.150,.2,1.42),.010),D((-.140,.08,1.475),.010),D((-.128,-.04,1.47),.010),D((-.050,-.3,1.38),.010),D((.050,-.3,1.24),.010),D((.176,-.05,1.185),.010),D((.140,.2,1.20),.010)],15),wT,.0130,.0035)
    longues(b,'tricot',1.04,.460)
    for i,(t,r) in enumerate(((.0,.134),(.044,.124),(.086,.113))): b.arm('acier',[(t-.080+.020*i,r*.55,r*.52),(t-.056+.010*i,r*.92,r*.88),(t-.012,r*1.02,r*.98),(t+.018,r,r*.96),(t+.020,r*.80,r*.76)],'L',n=13,caps=(1 if i==0 else 0,0),w=lambda v:EP)
    c=V((-K.SH.x-.034,.012,1.470)); d=V((-.80,0,.62)).normalized(); u=d.cross(Y).normalized(); v=d.cross(u); n=20; b.loft('cuivre',[[c+d*h+(u*math.cos(t)+v*math.sin(t))*r*(1+(.09 if i%2 else -.05)*k_) for i,t in enumerate(2*math.pi*i/n for i in range(n))] for h,r,k_ in((-.052,.128,0),(-.048,.137,0),(-.036,.135,0),(-.032,.116,1),(.012,.106,1),(.052,.076,1),(.060,.044,0),(.034,.026,0))],{'clavicle.R':.35,'upper_arm.R':.65},caps=(0,1))
    b.arm('acier',[(.232,.060,.056),(.238,.0880,.0820),(.300,.0860,.0790),(.306,.060,.055)],'L',n=12); b.arm('acier',[(.330,.054,.048),(.334,.0820,.0730),(.400,.0800,.0700),(.462,.0760,.0660),(.480,.0900,.0780),(.478,.056,.048)],'L',n=13); b.arm('cuir',[(.336,.060,.054),(.338,.0830,.0750),(.468,.0730,.0630),(.470,.048,.040)],'R',n=12); [b.arm('corde',[(t-.006,.058,.052),(t-.004,.0880-.08*(t-.34),.0800-.09*(t-.34)),(t+.004,.0880-.08*(t-.34),.0800-.09*(t-.34)),(t+.006,.058,.052)],'R',n=12) for t in(.360,.402,.444)]; avant_bras(b,.46)
def torsades(c,m,u,v): c.mix(m,T('tissu1',.62),.8*(np.abs((u+v)%1-.5)<.06)); c.mix(m,T('tissu1',.62),.8*(np.abs((u-v)%1-.5)<.06))
def cabosser(c): t=c.M('acier'); c.mix(t,'7a7a86',.5*st(.60,.80,noise(c.pos,24,51))); A_.usure(c,'acier',col='e8ecf4',a=.45,s=(.72,.80)); q=c.M('cuivre'); c.mix(q,'4a9a86',.5*st(.62,.80,noise(c.pos,20,52)))
def peindre_depareille(c):
    c.tissu('tricot','cuir',pli=.08); c.nue('peau'); g=c.M('tricot'); a=np.arctan2(c.x,-c.y); torsades(c,g&~bras_(c),a*6,c.z*16); c.mix(g&bras_(c),T('tissu1',.62),.7*(np.abs((c.tarm*20)%1-.5)<.08)); cabosser(c)
    t=c.M('acier')&(c.y<-.05)&~bras_(c)&(c.x<.04); h=c.z-1.365; u=c.x+.062; c.mix(t&(np.hypot(u/.028,(h-.012)/.040)<1)&(h>.0),'e8e0c8'); c.mix(t&(np.abs(u)<.0075)&(h<=0)&(h>-.044),'e8e0c8'); c.mix(t&(np.abs(h-.001)<.0038)&(np.abs(u)<.029),'1c1824')
def chausses(b):   # une jambe de chaque couleur, genou d'acier a gauche, cuir a droite, tassettes et corde
    bas(b,'chausse',[(.838,.101,.119,.003),(.785,.098,.113,.001),(.72,.092,.105,.0),(.62,.083,.095,-.002),(.565,.081,.093,-.004),(.52,.078,.090,-.005),(.47,.075,.088,.0),(.38,.076,.092,.005),(.27,.070,.084,.005),(.17,.066,.080,.004),(.120,.066,.080,.004),(.124,.054,.068,.004)],h=7); P.ceinture(b,'corde',.160,.125,-.006); [b.tube('corde',[(-.040+.014*s,-.142,1.026),(-.046+.030*s,-.158,.966),(-.050+.036*s,-.166,.900)],[(.0085,.0085),(.0075,.0075),(.010,.010)],wP,n=6,up=X) for s in(-1,1)]
    for t0,t1,pid in((28,84,'acier'),(-84,-28,'cuir')): arcs(b,pid,[(1.000,.202,.172,-.004),(.950,.212,.180,.0),(.870,.228,.192,.003),(.862,.220,.184,.003)],t0,t1,7,w=wR)
    e=lambda pid,s,L:b.loft(pid,[ring(K.legc(z)+Y*o,a,c,13,e=2.2,ph=.5) for z,a,c,o in L],K.wL,s,caps=(0,0)); b.ball('acier',K.legc(.545)+V((0,-.030,0)),.092,A_.GENOU,'L',n=12,m=6,sq=(1,.95,1.05)); e('acier','L',[(.470,.066,.078,.0),(.464,.0880,.1030,.001),(.37,.0920,.1090,.005),(.20,.0790,.0940,.004),(.150,.0880,.1050,.004),(.148,.062,.076,.004)]); e('cuir','R',[(.604,.070,.082,-.002),(.600,.0980,.1120,-.002),(.545,.0980,.1130,-.004),(.490,.0950,.1100,-.003),(.486,.066,.078,-.002)])
def peindre_chausses(c): c.tissu('chausse','cuir',pli=.10); q=c.M('chausse')&(c.x<0); c.mix(q,T('tissu2'),1.); cabosser(c)
def souliers_depareilles(b):
    f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); chaussons(b,'chausse',.190)
    b.loft('acier',[f(-.105,.036,.008,.120),f(-.092,.056,.002,.160),f(-.020,.064,.0,.168),f(.050,.067,.0,.142),f(.120,.066,.0,.108),f(.205,.050,.002,.074),f(.275,.020,.010,.046),f(.318,.004,.030,.040)],FT,'L'); b.loft('bois',[f(-.100,.034,.008,.090),f(-.088,.056,.0,.116),f(-.020,.066,.0,.122),f(.050,.072,.0,.146),f(.130,.072,.0,.126),f(.205,.056,.008,.098),f(.252,.030,.030,.090),f(.272,.008,.066,.090)],FT,'R')
def peindre_souliers_dep(c): c.tissu('chausse',pli=.10); c.mix(c.M('chausse')&(c.x<0),T('tissu2'),1.); b,al,la=pied(c,'acier'); c.mix(b,'4a505c',.8*(np.abs(((al*13)%1)-.5)<.07)*(al>.03)); A_.usure(c,'acier',col='e8ecf4',a=.45,s=(.72,.80))

# ================= Hortense Croquetout =================
def robe_jardin(b):   # robe a fleurs, col de feuilles, manches ballon, tablier a poche, gants de jardin
    P.buste_commun(b,'robe',[(1.02,.160,.126,-.005),(1.10,.166,.132,-.010)]+EPAULE,1.548); J=[(1.066,.172,.139,-.008),(1.00,.200,.166,-.004),(.90,.234,.206,.003),(.74,.268,.244,.009),(.565,.300,.280,.014)]; S_=TH.robe(b,'robe',J,n=28,plis=.006); TH.volant(b,'bord',.600,.556,S_,n=40,k=.006,evase=.006,e=.006)
    for q in range(11): t=2*math.pi*(q+.5)/11; d=V((math.sin(t),-math.cos(t),0)); s_=V((math.cos(t),math.sin(t),0)); p=V((0,.004,1.556))+V((d.x*.086,d.y*.084,0)); m=1+.10*abs(d.x); b.loft('feuille',[[p+d*o*m+s_*w_+Z*h,p+d*o*m+Z*(h+.008),p+d*o*m-s_*w_+Z*h,p+d*o*m+Z*(h-.004)] for o,w_,h in((0,.018,.010),(.048,.036,-.012),(.098,.028,-.050),(.132,.002,-.092))],COL)
    MH.pan(b,'tab',S_,J,4,n=28,d=.014,bas=.700); T_=[2*math.pi*(k_+.5)/28 for k_ in range(-4,4)]; b.loft('volant',[[S_(z,t%(2*math.pi),d+(.010*(k_%2) if d>.016 else 0)) for k_,t in enumerate(T_)]+[S_(z,t%(2*math.pi),d-.004) for t in T_[::-1]] for z,d in((.716,.016),(.712,.022),(.672,.030),(.668,.026))],wR)
    t=math.radians(24); p=S_(.875,t,.018); n_=V((math.sin(t),-math.cos(t),.14)).normalized(); u=n_.cross(Z).normalized(); v=u.cross(n_); h=wR(S_(.875,t)); b.box('bord',p+n_*.004,(.046,.006,.040),h,ax=u,ay=n_,az=v,bev=.12); [b.tube('bois' if s<0 else 'gant',[p+n_*.012+u*s*.006+v*.010,p+n_*.014+u*s*.020+v*.060,p+n_*.014+u*s*.016+v*.092],[(.0075,.0075)]*3,h,n=6,up=X) for s in(-1,1)]
    b.belt('tab',1.074,.180,.147,h=.020,y=-.009,n=22,th=.008)
    MH.noeud_dos(b,'tab',(0,.142,1.074))
    b.arm('robe',[(-.085,.052,.048),(-.052,.106,.100),(-.010,.130,.124),(.050,.134,.128),(.094,.106,.100),(.098,.074,.069)],caps=(1,0),n=14); b.arm('bord',[(.086,.074,.068),(.088,.1030,.0970),(.110,.0950,.0890),(.112,.066,.060)],n=14); b.arm('peau',[(.09,.074,.069),(.16,.068,.063),(.22,.060,.056),(.275,.0555,.0515),(.34,.0600,.0520),(.400,.0540,.0460)],n=10); gants(b,'gant','bord',.372)
def peindre_robe_jardin(c):
    from hortense import bouquets
    x,y,z=c.x,c.y,c.z; c.tissu('robe','bord','tab','volant','gant','fond','dessous',pli=.12); c.nue('peau'); r=c.M('robe'); g=np.arctan2(x,-(y-.005)); fl,co,fe=T('tissu2'),'f2c85a','6a9a50'; b=bras_(c)&(z>1.2); bouquets(c,r&~b,g*.20*np.where(z<1.06,1.30,1.0),z,18,fl,co,fe); bouquets(c,r&b,np.arctan2(y-.012,(c.ax-.2)*s2+(z-1.445)*s2)*.11,c.tarm,18,fl,co,fe)
    s=c.M('tab'); c.mix(s,'fbf6ea',.75*(np.abs((g*10)%1-.5)<.06)*(z<1.05)); t=c.M('feuille'); c.mix(t,'3a6a30',.6*st(.5,.8,c.n1)); c.mix(t,'a8d070',.4*st(.5,.95,c.nz)); c.glow[t]=.15

# ================= la liste =================
NOIR=('2c2c34','plain'); LAIT=('d8a040','metal'); CHROME=('c4ccd6','metal')
PIECES={
 'tenue-jardin':tenue(robe_jardin,peindre_robe_jardin,'Robe de jardin et tablier','hortense',('f6e7c8','c8506a'),dict(robe=C1,bord=C2,fond=C1,dessous=C1,feuille=('5f9a48','plain'),tab=('7fb8a8','cloth'),volant=('fbf6ea','cloth'),gant=('f2c85a','cloth'),bois=('b98a58','wood'),peau=PEAU),jambes=True,uvk=dict(bois=.5)),
 'haut-frigo':habit('haut',torse_frigo,peindre_frigo,'Torse de frigo','firmin',('8fd0bc','c9b8a0'),dict(tole=TOLE1,gaine=(t2,'plain'),porte=('f4ecd6','plain'),chrome=CHROME,noir=NOIR,voyant=('ff8a3a','glow'),noeud=('d8483c','cloth'),gant=('f7f1e2','cloth'),peau=PEAU),uvk=dict(porte=1.6,voyant=.5,noir=.5,gaine=.8)),
 'haut-photocopieuse':habit('haut',carter,peindre_carter,'Capot de copieur','toner',('ded6c4','8a9098'),dict(tole=TOLE1,gris=TOLE2,sous=('24242c','plain'),noir=NOIR,papier=('fbf8ee','plain'),touche=('f0f0ea','plain'),rouge=('d8382e','plain'),ecran=('3aa06a','glow'),gant=('2c2c34','cloth'),peau=PEAU),uvk=dict(touche=.6,rouge=.6,noir=.6,sous=.8,ecran=.9)),
 'haut-chaudiere':habit('haut',chaudiere,peindre_chaudiere,'Plastron de chaudière','soupape',('2f6b50','5a3422'),dict(tole=METAL1,cuir=CUIR2,laiton=LAIT,cuivre=('c0693c','metal'),cadran=('fbf3dc','plain'),fer=('5c626e','metal'),feu=('ff8a2a','glow'),rouge=('8a2a34','cloth'),gant=CUIR2,peau=PEAU),uvk=dict(cadran=2.0,feu=.6,fer=.7,laiton=.9)),
 'haut-gardien':habit('haut',plastron_garde,peindre_garde,'Plastron et barrière','planton',('b3aa8c','4a3a30'),dict(tole=METAL1,cuir=CUIR2,jaune=('d9b45e','metal'),acier=ACIER,noir=NOIR,plaque=('f2ece0','plain'),gyro=('ff9a2a','glow'),barre=('f2ece0','plain'),peau=PEAU),uvk=dict(plaque=1.9,gyro=.5,noir=.5,acier=.8)),
 'haut-depareille':habit('haut',depareille,peindre_depareille,'Armure dépareillée','coprin',('6f8a46','5a3a24'),dict(tricot=C1,cuir=CUIR2,acier=('9aa2ae','metal'),cuivre=('c8743c','metal'),laiton=LAIT,bois=('b98a58','wood'),corde=('c8b084','plain'),peau=PEAU),uvk=dict(corde=.5,laiton=.6,bois=.6)),
 'bas-gaines':habit('bas',jambes_gaine,peindre_jambes_gaine,'Jambes en tuyau','firmin',('8fd0bc','c9b8a0'),dict(gaine=(t2,'plain'),tole=TOLE1,chrome=CHROME)),
 'bas-tole':habit('bas',bas_tole,peindre_bas_tole,'Jambières rivetées','soupape',('2f6b50','5a3422'),dict(cuir=CUIR2,tole=METAL1,laiton=LAIT)),
 'bas-depareille':habit('bas',chausses,peindre_chausses,'Chausses dépareillées','coprin',('8a3a3c','6f8a46'),dict(chausse=C1,acier=('9aa2ae','metal'),cuir=('5a3a24','leather'),corde=('c8b084','plain'))),
 'chaussures-fers':habit('chaussures',fers,peindre_fers,'Fers à repasser','firmin',('8fd0bc','c9b8a0'),dict(tole=TOLE1,gaine=(t2,'plain'),chrome=CHROME,noir=NOIR),uvk=dict(noir=.7)),
 'chaussures-roulettes':habit('chaussures',patins,peindre_patins,'Patins à roulettes','toner',('ded6c4','8a9098'),dict(tole=TOLE1,gaine=C2,roue=NOIR,axe=ACIER),uvk=dict(roue=.8,axe=.4)),
 'chaussures-depareillees':habit('chaussures',souliers_depareilles,peindre_souliers_dep,'Un soleret, un sabot','coprin',('8a3a3c','6f8a46'),dict(chausse=C1,acier=('9aa2ae','metal'),bois=('b98a58','wood'))),
}
if __name__=='__main__':
    P.PIECES={**TH.HM,**TH.PIECES,**PIECES}
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or list(PIECES): P.ranger({n:P.fabriquer(n)})   # a la fin de leur famille : la premiere piece sert par defaut
