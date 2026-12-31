"""Createur de personnages, corps « homme » : la garde-robe des yokai (l'employe, le kappa, la dame au long cou, l'onryo, la femme-araignee), memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_yokai_homme.py -- [piece ...]   -> src/assets/parts/homme/

Carapace et cocon sont cousus au dos de leur haut : le createur n'a pas de famille d'accessoires. Coupelle, masque, chapeau-parapluie et coiffure a epingles sont dans parts_tete.py ; bec et visage lisse, dans parts_visage.py."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P, parts_homme as H, parts_tenues_homme as TH, parts_manoir_homme as MH, nuit as N, rancune as RA
from parts_homme import *
from parts_tenues_homme import tenue,wR,wLONG,robe
from parts_nuit_homme import croisee
SAC={'hips':.7,'spine':.3}   # la mallette ne plie pas, et ne suit pas la cuisse
wT=K.wT; wV=lambda v:wR(v) if v.z<1.03 else wT(v); DOS={'chest':.75,'spine':.25}

# ================= le kappa =================
CZ=1.262
def dome(y,k,a=.236,h=.268,e=2.35,n=20): return [V((a*k*sp(math.sin(t),e)*(1-.10*math.cos(t)),y+.026*math.cos(t)*k,CZ+h*k*sp(math.cos(t),e))) for t in(2*math.pi*i/n for i in range(n))]
def carapace(b):   # tunique de toile, plastron d'ecailles, carapace sanglee dans le dos
    i=len(b.v); P.buste_commun(b,'toile',DEHORS,1.548,wP,fond=False); remonter(b,i,.030); courtes(b,'toile',1.02,.200,.102); b.arm('bord',[(.178,.074,.069),(.180,.1065,.1000),(.204,.1055,.0990),(.206,.072,.066)],n=12); D=draper(b)
    arcs(b,'ventre',[(z,a+.012,c+.012,y,-g,g) for z,a,c,y,g in((1.455,.196,.130,.012,30),(1.40,.208,.143,.007,40),(1.31,.197,.142,-.003,46),(1.20,.179,.138,-.009,50),(1.10,.181,.146,-.009,50),(1.045,.185,.153,-.006,44))],0,0,n=11,w=wT,th=.011)
    b.loft('carap',[dome(y,k) for y,k in((.120,.96),(.172,.955),(.222,.86),(.262,.66),(.287,.40),(.296,.10))],DOS,caps=(0,1)); b.loft('rebord',[dome(y,k) for y,k in((.104,.80),(.106,1.0),(.128,1.055),(.156,1.035),(.168,.95))],DOS,caps=(1,0))
    for x in(1,-1): ruban(b,'sangle',[N.longe(D,q.x,q.y,q.z,.010) for q in lisse([V((.126*x,.14,1.44)),V((.128*x,.05,1.50)),V((.126*x,-.05,1.49)),V((.132*x,-.3,1.40)),V((.140*x,-.3,1.30)),V((.158*x,-.2,1.20)),V((.190*x,-.02,1.15))],13)],wT,.0165,.0035)
    b.belt('corde',1.030,.194,.164,h=.015,y=-.005,n=24,th=.014); b.ball('corde',(.030,-.186,1.030),.022,wT,n=8,m=4)
    for s in(-1,1): b.tube('corde',[(.030+.010*s,-.184,1.026),(.030+.028*s,-.202,.980),(.030+.024*s,-.198,.925)],[(.010,.010),(.011,.011),(.014,.014)],wR,n=6,up=Y)
def peindre_carapace(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; c.tissu('toile','bord','sangle',pli=.14); c.nue('peau')
    v=c.M('ventre'); q=((z-1.045)*12.2)%1; m(v,'a88f4c',.85*st(.10,.03,np.minimum(q,1-q))); m(v,'a88f4c',.7*st(.0045,.0018,ax)); m(v,'fbf4c8',.4*st(.5,.8,c.n2)); c.glow[v]=.2
    k=c.M('carap'); h=.088; pas=.112; col=np.round(x/pas); w=(z-CZ)/h+.5*(np.abs(col)%2); d1=np.abs(x/pas-col); d2=np.abs(w-np.round(w)); f=np.maximum(d1,d2*.92+d1*.18); m(k,T('tissu1',1.40),.55*st(.42,.10,f)); m(k,T('tissu1',.70,.98,.72),.45*st(.5,.8,noise(c.pos,16,3))); m(k,T('tissu1',.36),.92*st(.445,.475,f)); m(k,T('tissu1',1.9),.30*st(.36,.43,f)*st(.47,.44,f)); d=k&(y>.14)
    for o in((-.004,0),(.004,0),(0,-.004),(0,.004)): N.ecrit(c,d,-x+o[0],z-CZ+o[1],'亀ではない',.350,T('tissu1',.36),vertical=True)
    N.ecrit(c,d,-x,z-CZ,'亀ではない',.350,'f6eed2',vertical=True); c.glow[d]=.14
    r=c.M('rebord'); m(r,'8a6a2c',.7*(np.abs(((np.arctan2(x,z-CZ)*24/np.pi)%1)-.5)<.07)); m(r,'f0dc98',.4*st(.3,.9,c.nz)); m(c.M('corde'),'8a6c38',.7*(np.abs((c.ang*22+z*60)%1-.5)<.16)); s=c.M('sangle'); m(s,T('tissu2',.55),.6*(np.abs((z*62)%1-.5)<.10))

# ================= la femme-araignee =================
A0,A1=V((0,.300,1.505)),V((0,.250,.945)); DC=(A1-A0).normalized(); UC=DC.cross(X); UC=UC if UC.y>0 else -UC
TC,RC=(0,.05,.12,.22,.36,.50,.64,.78,.89,.96,1.),(.020,.048,.088,.122,.142,.148,.138,.112,.074,.040,.016)
rayon=lambda t:float(np.interp(t,TC,RC)); axe=lambda t:A0.lerp(A1,t)+UC*.020*math.sin(math.pi*t)
def cocon(b):   # veste de soie noire tissee de toiles, un cocon ficele au dos
    croisee(b,'veste','col'); D=draper(b)
    b.loft('cocon',[[axe(t)+X*rayon(t)*1.04*math.cos(q)+UC*rayon(t)*.92*math.sin(q) for q in(2*math.pi*i/18 for i in range(18))] for t in TC],DOS)
    def tour(t0,pente,r=.0065,n=20):   # un lien qui fait le tour, plus ou moins penche
        R=[]
        for i in range(n+1): q=2*math.pi*i/n; t=t0+pente*math.sin(q+.6); k=rayon(t)+.003; R.append(axe(t)+X*k*1.04*math.cos(q)+UC*k*.92*math.sin(q))
        b.tube('lacet',R,[(r,r)]*(n+1),DOS,n=4,up=DC)
    tour(.24,.04); tour(.50,-.12); tour(.50,.12); tour(.77,.03)
    c=axe(.50)+UC*(rayon(.5)*.92+.012); b.ball('lacet',c,.018,DOS,n=8,m=4)
    for s in(-1,1): b.tube('lacet',lisse([c,c+X*.046*s-DC*.026,c+X*.070*s+UC*.004,c+X*.038*s+DC*.010,c],9),[(.0060,.0060)]*9,DOS,n=4,up=UC); b.tube('lacet',[c,c+X*.022*s+DC*.058+UC*.004,c+X*.040*s+DC*.112-UC*.012],[(.0060,.0060),(.0065,.0065),(.0085,.0085)],DOS,n=4,up=UC)
    b.tube('cocon',[axe(0)+DC*.02,axe(0)-DC*.035,axe(0)-DC*.075+UC*.012],[(.022,.022),(.010,.010),(.0015,.0015)],DOS,n=6,up=X)
    for x in(1,-1): ruban(b,'cocon',[N.longe(D,q.x,q.y,q.z,.010) for q in lisse([V((.070*x,.16,1.43)),V((.108*x,.06,1.505)),V((.124*x,-.05,1.49)),V((.132*x,-.3,1.40)),V((.142*x,-.3,1.30)),V((.158*x,-.2,1.20)),V((.186*x,-.02,1.12))],13)],wT,.0120,.0035)
def toile_fil(c,m,u,v,n,pas,a,col='b8b4d0'):
    """toile d'araignee : n rayons, des arceaux tendus entre eux"""
    R=np.hypot(u,v); q=((np.arctan2(u,v)*n/np.pi+.5)%1)-.5; c.mix(m,col,a*st(.0026,.0014,np.abs(q)*np.pi/n*R)); w=R*(1+.12*np.cos(q*np.pi*2))/pas; c.mix(m,col,a*st(.0024,.0012,np.abs((w%1)-.5)*pas))
def mains_du_cocon(c,k,t):
    """de l'interieur, des mains poussent la soie"""
    x,z=c.x,c.z
    for cx,cz,a,g_ in((-.046,1.300,.45,.82),(.052,1.165,-.5,.86),(-.040,1.085,2.7,.72)):
        U_=((x-cx)*math.cos(a)+(z-cz)*math.sin(a))/g_; h=(-(x-cx)*math.sin(a)+(z-cz)*math.cos(a))/g_; d=np.hypot(U_,h*.92)-.029
        for g,l in((-1.0,.054),(-.40,.078),(-.07,.085),(.26,.079),(.60,.063)): X1,Y1=math.sin(g)*l,math.cos(g)*l; e=np.clip((U_*X1+h*Y1)/(l*l),0,1); d=np.minimum(d,np.hypot(U_-X1*e,h-Y1*e)-.0098)
        i=k&(c.y>.27); c.mix(i,'4a4256',.62*st(.022,.0,np.abs(d-.004))); c.mix(i,'f0eaf0',.65*st(.001,-.013,d))
def peindre_cocon(c):
    m=c.mix; x,y,z=c.x,c.y,c.z; c.tissu('veste','col','lacet',pli=.14); c.nue('peau'); v=c.M('veste'); b=bras_(c); w=v&~b; col='c4c0d8'
    toile_fil(c,w&(y<0)&(np.hypot(x+.15,z-.97)<.27),x+.15,z-.97,9,.050,.95,col); toile_fil(c,w&(y>0)&(np.hypot(x,z-1.0)<.34),x,z-1.0,11,.055,.8,col); u=tour_bras(c)*.095; toile_fil(c,v&b&(np.hypot(u-.02,c.tarm-.35)<.17),u-.02,c.tarm-.35,9,.044,.9,col); c.glow[v]=.14
    k=c.M('cocon'); t=(1.505-z)/.56; q=np.arctan2(x,y-.27); m(k,'d2cdd4'); m(k,'948e9e',.55*st(.40,.72,noise(c.pos,11,4)))
    for a_,f,co,am in((.55,30,'766f84',.60),(-.75,26,'e6e2ea',.65),(.18,40,'827c90',.45),(-.25,34,'f2eef4',.45)): w_=np.abs(((t+a_*q/np.pi*.5+.010*noise(c.pos,18,int(f)))*f)%1-.5); m(k,co,am*st(.17,.06,w_)*st(.30,.55,noise(c.pos,9,int(f)+1)))
    mains_du_cocon(c,k,t); c.glow[k]=.34; m(c.M('lacet'),T('tissu2',.55),.5*(np.abs((z*90+x*60)%1-.5)<.14))

# ================= les kimonos =================
JK=[(1.02,.176,.146,-.005,1),(1.10,.178,.148,-.009,1),(1.20,.188,.150,-.009,1),(1.30,.207,.154,-.006,2),(1.40,.223,.154,.001,6),(1.47,.212,.138,.010,14),(1.515,.158,.112,.014,34),(1.538,.122,.100,.012,55)]
DESSOUS_K=RENTRE+TORSE+[(1.500,.153,.1078,.0143),(1.525,.120,.096,.012),(1.548,.088,.084,.004)]
def cols(b,D,L):
    """les bords croises, du plus bas au plus haut : (matiere, cote, epaisseur, demi-largeur, decalage)"""
    for i,(pid,s,z,l,dx) in enumerate(L):
        e=.0075*(i//2)+.0022*(i%2)   # (chaque epaisseur recouvre la precedente sur la nuque aussi, vers le haut et l'arriere, la ou regarde le ruban)
        Q=[V((x*s*(1+e*4),y+e,q+e*.55)) for x,y,q in((0,.122,1.544),(.072,.104,1.552),(.112,.050,1.554),(.120,-.006,1.544))]+[N.plastron(D,x*s,q,z) for x,y,q in((.064+dx,-.4,1.494),(.030+dx,-.4,1.440),(-.004+dx,-.4,1.37),(-.032+dx,-.4,1.28),(-.050+dx,-.4,1.18))]; ruban(b,pid,[N.plastron(D,q.x,q.z,z) if q.y<-.045 else q for q in lisse(Q,15)],wT,l,.004,dehors=N.dehors_col)
def manches_k(b,pid,doublure,h=.180,w=.056):
    """etroites a l'epaule, puis un long pan sous l'avant-bras"""
    b.arm(pid,[(-.08,.052,.046),(-.042,.096,.090),(.02,.108,.101),(.12,.102,.092),(.205,.100,.084)],caps=(1,0),n=12); sac=lambda t,q,e,d:[K.SH+A*t-U*d+U*q*sp(math.cos(a),3.2)+S*e*sp(math.sin(a),2.4) for a in(2*math.pi*(i+.5)/12 for i in range(12))]; d=h*.53
    b.loft(pid,[sac(.17,.098,.082,.002),sac(.215,h*.83,w+.014,d*.62),sac(.245,h,w+.008,d*.95),sac(.40,h+.004,w,d),sac(.440,h,w-.002,d),sac(.438,h-.014,w-.014,d)],K.wA,'B',caps=(0,0)); b.loft(doublure,[sac(.430,h-.010,w-.012,d),sac(.450,h-.008,w-.006,d),sac(.448,h-.030,w-.024,d),sac(.395,.10,.036,.06)],K.wA,'B',caps=(0,1)); avant_bras(b,.425)
def noeud_tambour(b,k=1.):
    b.box('obi',(0,.206,1.170),(.118*k,.042,.088),wT,bev=.22); b.box('obi',(0,.208,1.262),(.112*k,.036,.022),wT,bev=.4); b.box('obi',(0,.196,1.040),(.082*k,.018,.060),wV,bev=.2)
def kimono(b):   # Madame Etirette : kimono de ville, sobre, large ceinture
    P.buste_commun(b,'juban',DESSOUS_K,1.485); robe(b,'kimono',[(1.060,.176,.146,-.006),(1.00,.188,.158,-.002),(.90,.208,.176,.002),(.74,.214,.188,.005),(.55,.218,.212,.001),(.34,.228,.230,-.003),(.170,.234,.232,.003),(.092,.234,.226,.012)],n=28,w=wLONG,double=False,ourlet=lambda t:.018*max(0,math.cos(t)))
    b.shell('kimono',JK,w=wT,n=21); D=draper(b); cols(b,D,(('juban',1,.004,.0180,-.014),('juban',-1,.007,.0180,-.014),('bord',1,.011,.0220,.010),('bord',-1,.017,.0220,.010)))
    b.belt('obi',1.122,.188,.158,h=.080,y=-.009,n=24,th=.012); b.belt('cordon',1.122,.206,.176,h=.010,y=-.009,n=24,th=.008); b.ball('cordon',(0,-.194,1.122),.017,wT,n=8,m=4); b.belt('juban',1.208,.190,.156,h=.011,y=-.009,n=22,th=.008); noeud_tambour(b); manches_k(b,'kimono','bord')
def etoffe_longue(c,k):
    """ou l'on est sur l'etoffe, en metres : u autour, v en hauteur ; arm : la manche"""
    arm=k&bras_(c)&(c.z>.98); return np.where(arm,c.tarm*1.0,c.ang*.205),np.where(arm,c.y+.42,c.z),arm
def ecailles(c,o,fonce,clair,pas=.034):
    q=c.z/.030; r=np.floor(q); a=c.ang*.175/pas+.5*(r%2); w=np.abs((a%1)-.5)*2+(q%1); c.mix(o,fonce,.75*st(.10,.03,np.abs(w-1))); c.mix(o,clair,.35*st(.6,.2,w)); c.glow[o]=.2
def peindre_kimono(c):
    m=c.mix; x,y,z=c.x,c.y,c.z; c.tissu('kimono','bord','juban','obi','cordon',pli=.14); c.nue('peau'); k=c.M('kimono','dessous'); u,v,arm=etoffe_longue(c,k)   # (le fourreau est de la meme etoffe : hanches pliees a fond, il passe devant la robe)
    # petits points en vagues, puis une brume de feuilles d'erable vers l'ourlet et le bas des manches
    p=.026; r=np.floor(v/p); a=u/p+.5*(r%2); i=np.floor(a); d=np.hypot((a-i-.5)*p,(v/p-r-.5)*p); m(k,T('tissu1',1.7),.65*st(.0034,.0022,d)); m(k,T('tissu1',.62),.5*st(.55,.1,np.where(arm,1,z)))
    p=.115; r=np.floor(v/p); a=u/p+.5*(r%2); i=np.floor(a); h=lambda q:(np.sin(i*127.1+r*311.7+q*74.7)*43758.5453)%1; X_=(a-i-.5)*p; Y_=(v/p-r-.5)*p; g=h(1)*6.28; R=np.hypot(X_,Y_); t=np.arctan2(X_,Y_)+g; f=R/(.036*(.35+.65*np.abs(np.cos(2.5*t))**1.4)); vu=(h(2)<np.where(arm,st(.20,.44,c.tarm),st(.78,.12,z)))
    m(k&vu,'e8a03c',st(1.05,.92,f)*(h(3)<.5)); m(k&vu,'c83a2c',st(1.05,.92,f)*(h(3)>=.5)); m(k&vu,'fbe2a0',.8*st(.0016,.0006,np.abs(np.sin(2.5*t+math.pi/2))*R*.4)*(f<.8)); c.glow[k]=.15
    s=np.abs(x+.055+.02*(1-z)); m(k&(y<0)&(z<1.03)&~arm,T('tissu1',.45),.9*st(.0040,.0018,s)); m(k&(z<.135),T('tissu2'),.9)
    o=c.M('obi'); ecailles(c,o,'a86c1c','f6dc90'); c.glow[c.M('juban')]=.35; m(c.M('juban')&(z<1.10),T('tissu1',1.9),1); m(c.M('cordon'),'7a1420',.5*(np.abs((c.ang*26+z*50)%1-.5)<.15))
def onryo(b):   # Dame Rancune : trois robes ouvertes l'une sur l'autre, l'ourlet trempe d'encre
    P.buste_commun(b,'juban',DESSOUS_K,1.485); robe(b,'indigo',[(1.050,.168,.138,-.006),(.98,.176,.146,-.004),(.88,.188,.160,-.002),(.70,.190,.166,.000),(.52,.192,.170,.001),(.32,.200,.180,.003),(.115,.216,.202,.006)],n=22,w=wLONG,double=False)
    def pan(pid,rows,n,vague):
        i=len(b.v); L=P.tours(sorted(rows)); b.shell(pid,L,w=wLONG,n=n,dz=lambda k,j,n_:(.010*(1 if j%2 else -1)*vague if k==0 else 0)); TH.aisance(b,i,.040)
    pan('rouge',[(1.055,.180,.150,-.005,3),(.94,.200,.168,-.002,8),(.78,.213,.187,.001,13),(.56,.225,.202,.005,19),(.34,.240,.218,.009,25),(.120,.258,.238,.014,31)],23,.6)
    pan('robe',[(1.060,.190,.160,-.005,5),(.94,.212,.182,.002,13),(.78,.230,.206,.008,21),(.56,.250,.230,.016,29),(.34,.272,.256,.026,37),(.090,.300,.290,.036,44)],25,1.)
    b.shell('robe',JK,w=wT,n=21); D=draper(b); cols(b,D,(('juban',1,.004,.0170,-.020),('juban',-1,.007,.0170,-.020),('rouge',1,.010,.0195,-.004),('rouge',-1,.014,.0195,-.004),('indigo',1,.018,.0220,.016),('indigo',-1,.024,.0220,.016)))
    b.belt('obi',1.118,.192,.164,h=.074,y=-.009,n=24,th=.012); b.belt('cordon',1.132,.211,.183,h=.021,y=-.009,n=24,th=.008); b.box('obi',(0,.212,1.150),(.128,.044,.084),wT,bev=.24)
    for s,L_ in((1,.44),(-1,.34)): b.loft('cordon',[[V((.020*s+.030*s*u+x*(.018+.012*u),-.196-.036*math.sin(min(1.,u*1.6)*1.57)-.012*u+y*.004,1.122-L_*u)) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))] for u in(0,.25,.5,.75,1)],wV)
    b.ball('cordon',(0,-.204,1.128),.025,wT,n=8,m=4); manches_k(b,'robe','rouge',.215,.064)
def peindre_onryo(c):
    m=c.mix; x,y,z=c.x,c.y,c.z; c.tissu('robe','juban','obi','cordon','rouge','indigo',pli=.14); c.nue('peau'); r=c.M('robe'); u,v,arm=etoffe_longue(c,r); m(r,T('tissu1',.86,.80,.70),.40*st(.45,.75,c.n1)); RA.lys(c,r&(arm|(z<1.02)|(y>.06)),u*1.0,v,P_=.225,k=.86)
    e=noise(c.pos*np.array([1,1,.22]),26,11)*.18+noise(c.pos,60,12)*.05; w=np.where(arm,st(.340,.425,c.tarm-e*.35+.06),st(.32,.19,z-e+.06)); m(r,'1a1822',.95*w); m(r&(w>.05)&(w<.7),'4a4a62',.5); c.glow[r]=.20
    k=c.M('rouge'); m(k,'e07a4a',.40*(np.abs(((c.ang*20)%1)-.5)<.06)*(z<1)); m(k,'1a1822',.9*st(.26,.12,z-e+.04)*(z<1)); c.glow[k]=.12; k=c.M('indigo'); q=np.abs(((z*22+.5*np.sin(c.ang*22))%1)-.5); m(k,'7a8ab0',.55*st(.07,.03,q)*(z<1.05)); m(k,'0e0e18',.8*st(.30,.14,z))
    k=c.M('obi'); q=z/.030; r_=np.floor(q); a=c.ang*.180/.044+.5*(r_%2); R=np.hypot((a%1)-.5,(q%1)*.62); m(k,T('tissu2',2.6),.65*st(.05,.02,np.abs(((R*4.2)%1)-.5))*(R<.52)); c.glow[k]=.22; m(c.M('cordon'),'6a0e14',.5*(np.abs((z*90+x*30)%1-.5)<.14)); c.glow[c.M('juban')]=.35; m(c.M('juban')&(z<1.10),T('tissu2',1.6),1)

# ================= l'employe =================
VC=P.tours([(.862,.224,.184,.004,15),(.93,.212,.174,.002,11),(1.03,.194,.160,-.005,8),(1.12,.187,.154,-.009,8),(1.21,.194,.154,-.009,13),(1.31,.213,.160,-.003,19),(1.40,.226,.163,.005,25),(1.47,.216,.146,.014,32),(1.508,.168,.118,.015,42),(1.534,.122,.100,.011,54)])
def employe(b):   # Monsieur Personne : costume fatigue, cravate desserree, badge sans nom, sacoche en bandouliere
    bas(b,'pant',[(.838,.101,.119,.003),(.785,.098,.113,.001),(.72,.092,.105,.0),(.62,.084,.097,-.002),(.565,.081,.093,-.004),(.52,.078,.090,-.005),(.47,.075,.088,.0),(.38,.076,.092,.005),(.27,.074,.090,.006),(.17,.074,.090,.004),(.118,.075,.092,.004)]); P.buste_commun(b,'chemise',RENTRE+TORSE+DESSOUS_K[-3:],1.548); ceinture(b,'cuir','boucle')
    i=len(b.v); b.shell('veste',VC,w=wP,n=23,dz=lambda k,j,n:.014*(j in(0,n-1)) if k==0 else 0); TH.aisance(b,i); D=draper(b)
    for x in(-1,1): revers(b,'revers',VC,[(1.130,.008),(1.20,.036),(1.30,.060),(1.385,.074),(1.412,.076),(1.418,.048),(1.445,.058),(1.490,.044),(1.522,.028)],wT,x,.006)
    b.ball('noir',D((.012,-.3,1.105),.004),.0105,wT,n=7,m=3,sq=(1,.6,1))
    for s in(-1,1): p=D((.138*s,-.25,.960),.003); n=V((.55*s,-1,0)).normalized(); b.box('revers',p,(.046,.006,.013),wV,ax=n.cross(Z).normalized(),ay=n,az=Z,bev=.2)
    b.arm('veste',[(-.08,.054,.050),(-.045,.098,.092),(.02,.109,.103),(.10,.098,.092),(.20,.087,.081),(.30,.082,.074),(.42,.073,.063),(.458,.070,.060),(.456,.050,.042)],caps=(1,0),n=12); b.arm('chemise',[(.440,.046,.038),(.446,.0600,.0510),(.484,.0545,.0460),(.486,.041,.034)],n=11); avant_bras(b,.44)
    col_chemise(b,'chemise',.012); D=draper(b); b.box('cravate',(.007,-.122,1.508),(.019,.013,.018),CH,taper=.8,ax=V((.98,0,.2)),az=V((-.2,0,.98)))
    N.ruban_large(b,'cravate',lisse([V((.010,-.132,1.494)),N.longe(D,.014,-.4,1.43,.012),N.longe(D,.022,-.4,1.34,.013),N.longe(D,.026,-.4,1.24,.013),N.longe(D,.020,-.4,1.14,.016),N.longe(D,.016,-.4,1.065,.020)],8),[.012,.018,.023,.027,.030,.033,.031,.003],wT)
    N.plaque_nom(b,N.longe(D,-.134,-.4,1.310,.010),(-.42,-1,.06),wT,roule=5,l=.028,h=.036)
    p=D((.120,-.3,1.380),.006); n=V((.45,-1,.1)).normalized(); u=n.cross(Z).normalized(); u=u if u.x>0 else -u; b.loft('mouchoir',[[p+u*x+Z*z+n*o for x,z in((-.026,-.012),(.026,-.012),(.028,.012),(.013,.026),(.004,.014),(-.010,.030),(-.022,.014))] for o in(-.003,.004)],CH)
    # la mallette d'employe, en bandouliere contre la hanche gauche
    D=draper(b)
    for y,g in((-.4,-1),(.4,1)): ruban(b,'cuir',lisse([N.longe(D,x,yy,z,.024 if z>1.5 else .014) for x,yy,z in((-.122,.0,1.540),(-.124,.075*g,1.515),(-.112,y,1.440),(-.040,y,1.36),(.030,y,1.25),(.104,y,1.14),(.180,.25*g,1.03))]+[V((.262,.060*g,.985))],13),wV,.0125,.0028)
    c=V((.276,.010,.905)); b.box('mallette',c,(.030,.128,.082),SAC,bev=.12); b.box('mallette',c+V((.012,0,.024)),(.024,.133,.062),SAC,bev=.14)
    for y in(-.066,.066): b.box('cuir',c+V((.037,y,-.004)),(.003,.013,.056),SAC,bev=.1); b.box('boucle',c+V((.040,y,-.044)),(.004,.012,.010),SAC)
    b.tube('cuir',[c+V((0,-.040,.082)),c+V((0,-.034,.108)),c+V((0,.034,.108)),c+V((0,.040,.082))],[(.006,.006)]*4,SAC,n=5,up=X)
def peindre_employe(c):
    m=c.mix; x,y,z=c.x,c.y,c.z; c.tissu('veste','revers','pant','chemise','cravate',pli=.24); c.nue('peau'); v=c.M('veste','pant','revers'); n=noise(c.pos*np.array([1,1,.5]),22,5); m(v,T('tissu1',1.35),.30*st(.52,.8,n)); m(c.M('veste'),T('tissu1',.55),.6*st(.0024,.0010,np.abs(x))*(y>0)*(z<1.05)); k=c.M('pant'); m(k,T('tissu1',1.4),.35*st(.05,.02,np.abs(np.abs(lateral(c)))*.08)*(z<.9))
    k=c.M('cravate'); a=(x*.6+z)*24; m(k,T('tissu2',1.7),.85*(np.abs(a%1-.5)<.10)); m(k,T('tissu2',.55),.6*(np.abs((a+.25)%1-.5)<.06)); m(c.M('mallette'),'8a5e3c',.45*st(.5,.8,n)); m(c.M('mallette'),'2e1c12',.6*st(.4,.18,n)); c.glow[c.M('chemise')]=.22
    b=c.M('badge'); c.glow[b]=.4; m(b,T('tissu1',1.2),.9*(z>1.332)); m(b,'b8b0a4',.8*(np.abs(z-1.292)<.003)); m(b,'b8b0a4',.8*(np.abs(z-1.283)<.002)); m(b,'d8c8b8',st(.0110,.0100,np.hypot(x+.134,z-1.313)))   # la photo : une tete, rien dessus

# ================= la liste =================
CREME=('f4efe6','cloth'); ALU=('c2c8d0','metal'); NOIR=('191a22','plain')
PIECES={
 'tenue-kimono':tenue(kimono,peindre_kimono,'Kimono de ville','etirette',('4a2a62','2a1838'),dict(kimono=C1,bord=C2,juban=CREME,dessous=C1,obi=('d8a63c','cloth'),cordon=('c8323c','cloth'),peau=PEAU),uvk=dict(obi=1.3,kimono=1.25,juban=.8,bord=.7)),
 'tenue-kimono-lys':tenue(onryo,peindre_onryo,'Kimono aux lys araignées','rancune',('efe6d2','26324e'),dict(robe=C1,rouge=('a3262a','cloth'),indigo=C2,dessous=C2,juban=CREME,obi=C2,cordon=('b8262e','cloth'),peau=PEAU),uvk=dict(robe=1.35,rouge=.65,indigo=.65,juban=.7,obi=1.2)),
 'tenue-employe':tenue(employe,peindre_employe,'Costume fatigué, mallette','personne',('454c60','9a2c36'),dict(veste=C1,revers=(T('tissu1',.86),'cloth'),pant=(T('tissu1',.92),'cloth'),chemise=('dfe8f4','cloth'),cravate=C2,cuir=('3c2618','leather'),boucle=('d8a84a','metal'),noir=NOIR,mouchoir=('fdfbf4','cloth'),mallette=('5a3a26','leather'),badge=('fdfaf0','plain'),alu=ALU,peau=PEAU),uvk=dict(badge=3.,alu=.5,boucle=.6,mouchoir=1.2,cravate=1.4,cuir=.7,noir=.5)),
 'haut-carapace':habit('haut',carapace,peindre_carapace,'Carapace et plastron','glouglou',('6a5a34','3f7a48'),dict(toile=C2,bord=(T('tissu2',.72),'cloth'),ventre=('e6dc9a','plain'),carap=(t1,'plain'),rebord=('c8a858','plain'),sangle=(T('tissu2',.55),'cloth'),corde=('d9c08a','cloth'),peau=PEAU),uvk=dict(carap=1.5,rebord=.6,corde=.6,sangle=.7)),
 'haut-cocon':habit('haut',cocon,peindre_cocon,'Veste de soie et cocon','filandre',('1c1826','a01c30'),dict(veste=C1,col=C2,cocon=('d2cdd4','plain'),lacet=C2,peau=PEAU),uvk=dict(cocon=1.5,lacet=.5,col=.8)),
}
P.PLAFOND.update({'haut-carapace':3600,'haut-cocon':3900,'tenue-kimono-lys':5200,'tenue-employe':4600})
if __name__=='__main__':
    P.PIECES={**TH.HM,**TH.PIECES,**PIECES}
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or list(PIECES): P.ranger({n:P.fabriquer(n)})   # a la fin de leur famille : la premiere piece sert par defaut
