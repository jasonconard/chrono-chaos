"""Createur de personnages, corps « homme » : jambes a part (nues, collants, chaussettes) et tenues completes, memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_tenues_homme.py -- [piece ...]   -> src/assets/parts/homme/

Une robe suit les jambes comme un pantalon tres large (ampleur) : chaque cote est lie a sa cuisse et a son tibia, le milieu aux deux ; rien ne traverse, meme en glissade.
Tout reste a 4 mm au moins de ce qu'il couvre : le jeu epaissit ou amincit la silhouette ensuite."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P, parts_homme as H
from parts_homme import *
from parts_homme import manche as manche_droite
HM=dict(H.PIECES); wT=K.wT

# ================= outils =================
def ampleur(l=.075,tibia=1.,bas=0.):
    """poids d'une jupe de n'importe quelle longueur : l demi-largeur du devant qui se tend d'une jambe a l'autre ; tibia : part du genou au-dessous de lui ; bas : ce que l gagne a l'ourlet d'une robe longue"""
    def w(v):
        if v.z>=1.03: return wT(v)
        m=l+bas*sst(.55,.15,v.z); k=sst(-m,m,v.x); t=1-sst(.815,.985,v.z); g=(1-sst(.47,.59,v.z))*tibia; q={'hips':1-t,'thigh.L':t*k*(1-g),'thigh.R':t*(1-k)*(1-g),'shin.L':t*k*g,'shin.R':t*(1-k)*g}; return {n:x for n,x in q.items() if x>1e-3}
    return w
wR=ampleur(); wLONG=ampleur(bas=.085)
def rangs(rows,Z_=(.945,.890,.835,.605,.530,.455)):
    """ajoute les tours qui manquent aux hanches et aux genoux : sans eux, un pli coupe droit et la jambe en sort"""
    q=[r[0] for r in rows]; L=[tuple(r) for r in rows]
    for z in Z_:
        if min(q)<z<max(q) and min(abs(z-o) for o in q)>.028: L.append((z,*(float(np.interp(z,q if q[0]<q[-1] else q[::-1],[r[k] for r in (rows if q[0]<q[-1] else rows[::-1])])) for k in range(1,len(rows[0])))))
    return sorted(L,key=lambda r:r[0],reverse=q[0]>q[-1])
genou,aisance=P.genou,P.aisance
def fourreau(b,z0):
    """sous une jupe, un tube d'etoffe autour de chaque cuisse : tapi, la jambe repliee traverse la jupe, et c'est lui qu'on voit au lieu de la peau"""
    I=lambda z,k:float(np.interp(z,[r[0] for r in JAMBE_][::-1],[r[k] for r in JAMBE_][::-1])); Z_=[.884]+[z for z in(.80,.70,.60,.530,.470) if z>z0+.03]+[z0]
    b.loft('dessous',[[V((max(p.x,.003),p.y,p.z)) for p in ring(K.legc(z)+Y*I(z,3),I(z,1)+e,I(z,2)+e,10,e=2.1,ph=.5)] for z,e in[(z,.009) for z in Z_]+[(z0+.002,-.004)]],K.wL,'B',caps=(1,0))
def robe(b,pid,rows,n=26,wav=0.,k=8,plis=0.,e=2.,w=None,fond='fond',ourlet=None,double=True,volants=False):
    """jupe et sa doublure. rows (z,demi-largeur,demi-profondeur,milieu) ; wav et k : ondulation, plis : godets d'un point sur deux (m), qui s'ouvrent vers le bas ; ourlet(t) decale le bas ;
     double=False : sans doublure, une fois a genoux elle passait devant l'etoffe d'une robe longue ; volants : la jupe s'arrete sous eux, elle les traversait
     Rend surface(z,t,d) : le point de la jupe a la hauteur z (ourlet non compte), a d de l'etoffe"""
    w=w or wR; rows=rangs(rows); H_,B_=rows[0][0],rows[-1][0]; T_=[2*math.pi*(j+.5)/n for j in range(n)]
    def tour(z,a,c,y,i,d=0.): return [V(((a+d)*(1+wav*i*math.cos(k*t))*sp(math.sin(t),e)+plis*i*(1 if j%2 else -1)*math.sin(t),y-(c+d)*(1+wav*i*math.cos(k*t))*sp(math.cos(t),e)-plis*i*(1 if j%2 else -1)*math.cos(t),z+(ourlet(t)*i*i if ourlet else 0))) for j,t in enumerate(T_)]
    large=lambda z,p:V((p.x*(1+.05*(p.y-genou(z,p.y,1.))),genou(z,p.y),p.z)); G=[[large(r[0],p) for p in tour(*r,(H_-r[0])/(H_-B_))] for r in rows]; b.loft(pid,G[:-1] if volants else G,w,caps=(0,0))
    if fond: fourreau(b,B_+.05 if B_>.45 else .42)
    if fond and double:   # l'envers de l'etoffe : 12 mm a l'interieur, memes tours et memes poids que le dehors, ferme au-dessus du genou ; dans une traine, juste au-dessus de l'ourlet : pliee au genou, la doublure passait devant l'etoffe
        D_=lambda r,d:[large(r[0],p) for p in tour(*r,(H_-r[0])/(H_-B_),d)]; z,a,c,y=rows[-1]; L=[r for r in rows[-2::-1] if B_+.05<r[0]<(B_+.20 if B_<.10 else max(.62,B_+.20))]; h=L[-1]
        b.loft(fond,[D_((z+.001,a,c,y),-.003),D_((z+.004,a,c,y),-.014),*[D_(r,-.018) for r in L],D_((h[0]+.004,h[1]*.45,h[2]*.45,h[3]),0)],w,caps=(0,1))
    def surface(z,t,d=0.):
        u=(t/(2*math.pi)*n-.5)%n; j=int(u); f=u-j; q=next((i for i in range(len(rows)-1) if rows[i+1][0]<=z),len(rows)-2); g=(rows[q][0]-z)/(rows[q][0]-rows[q+1][0]); L=lambda R:R[j]*(1-f)+R[(j+1)%n]*f; return L(G[q])*(1-g)+L(G[q+1])*g+V((math.sin(t),-math.cos(t),0))*d
    return surface
def volant(b,pid,z1,z0,surface,n=40,k=.012,evase=.022,w=None,e=.008):
    """volant fronce pose sur une jupe : du haut z1 au bas z0 (z0 au ras de l'ourlet, ou un peu dessous)"""
    q=lambda z,d,p:[surface(z,2*math.pi*(j+.5)/n,d+p*(j%2)) for j in range(n)]; b.loft(pid,[q(z1+.006,-.004,0),q(z1+.003,e,.004),q((z0+z1)/2,e+evase*.45,k*.7),q(z0,e+evase,k),q(z0+.004,evase-.004,k)],w or wR,caps=(0,0))
ROBE=[(1.110,.161,.128,-.010),(1.20,.171,.131,-.009),(1.31,.194,.139,-.003),(1.41,.208,.143,.008),(1.485,.180,.121,.016),(1.525,.123,.099,.012),(1.548,.088,.084,.004)]   # buste d'une robe, tissu fin
TAILLE_R=(1.046,.166,.132,-.006)
def bras_long(b,pid,poignet=None,k=1.0,fin=.490,n=11):
    """manche etroite jusqu'au poignet"""
    b.arm(pid,[(-.07,.048,.044),(-.035,.083*k,.079*k),(.02,.092*k,.087*k),(.10,.083*k,.078*k),(.20,.071*k,.065*k),(.275,.068*k,.061*k),(.36,.063*k,.055*k),(.455,.0545*k,.0465*k)]+([] if poignet else [(fin,.0530,.0450),(fin+.002,.041,.034)]),caps=(1,0),n=n)
    if poignet: b.arm(poignet,[(.440,.044,.037),(.442,.0580,.0500),(fin,.0545,.0465),(fin+.002,.041,.034)],n=n)
    avant_bras(b,.44)
def croise(b,pid,F,x,z,l,w=None,d=.002): plaque(b,pid,F,x,z,(l,.005,.011),w or wT,d)
def boucle(b,F,x,z,cuir='cuir',metal='argent',l=.050,w=None,h=.012):
    """patte de cuir et sa boucle"""
    w=w or wT; p,n,u=plaque(b,cuir,F,x,z,(l,.0045,h),w,.003,.10); plaque(b,metal,F,x,z,(.014,.0045,h+.006),w,.007,.2); plaque(b,cuir,F,x,z,(.007,.0050,h-.002),w,.008,.2)
def boutonner(b,pid,F,x,Zs,r=.0085,w=None): [rond(b,pid,F,x,z,r,w or wT,.001) for z in Zs]
def pendentif(b,pid,c,r,w,n=(0,-1,0)): disc(b,pid,c,n,((-.003,r),(.004,r),(.007,r*.7)),w,m=8)
def dentelle(c,m,u,v,col,a=.85):
    """motif de dentelle : rosaces en quinconce et fils ; u, v en motifs"""
    f=np.floor(u); gx=u-f-.5; gy=(v+.5*(f%2))%1-.5; r=np.hypot(gx,gy); t=np.arctan2(gy,gx); c.mix(m,col,a*np.maximum(np.maximum(st(.075,.035,np.abs(r-.30-.05*np.cos(t*6))),st(.13,.07,r)),st(.05,.02,np.abs(np.abs(gx)-.5))*.8))
def festons(c,m,u,z,z0,h,col,a=.95):
    """bord en festons : col au-dessous d'une ligne d'arceaux"""
    c.mix(m,col,a*st(.002,-.002,z-z0-h*np.abs(np.sin(np.pi*u))))
CUIR1,CUIR2=(t1,'leather'),(t2,'leather'); ARGENT,OR=('b9b6c4','metal'),('e6b040','metal'); DESSOUS,DESSOUS2=(T('tissu1',.85),'cloth'),(T('tissu2',.85),'cloth'); FOND=(T('tissu1',.42),'cloth'); FOND2=(T('tissu2',.45),'cloth')
def tenue(build,peindre,nom,de,tissus,mats,jambes=False,sage=False,couvre=None,**k):
    r=dict(k.pop('regles',{}))
    if jambes: r['jambes']=True
    if sage: r['sage']=True
    if couvre: r['couvre']=couvre
    f=habit('tenue',build,peindre,nom,de,tissus,mats,**k); f['voisins']=('visage-dorian','corps'); f['regles']=r; f['detail']=au_jour(f['detail']); return f

# ================= jambes =================
JAMBE_=[(.885,.066,.084,.002),(.850,.082,.099,.003),(.800,.086,.101,.002),(.720,.0775,.0905,.0),(.640,.0705,.0815,-.001),(.578,.0645,.0745,-.004),(.530,.0615,.0715,-.007),(.488,.0580,.0680,-.004),(.430,.0590,.0695,.006),(.370,.0595,.0725,.010),(.300,.0520,.0640,.009),(.215,.0420,.0515,.004),(CHEVILLE[0],CHEVILLE[1],CHEVILLE[2],.001)]
def jambes(b,bord=None,e=.0035):
    """les deux jambes, du haut de la cuisse a la cheville ; bord : hauteur ou s'arrete une chaussette, un peu plus epaisse que la peau"""
    I=lambda z:[float(np.interp(z,[r[0] for r in JAMBE_][::-1],[r[k] for r in JAMBE_][::-1])) for k in(1,2,3)]; L=[list(r) for r in JAMBE_]
    if bord: L=[r for r in L if abs(r[0]-bord)>.022]+[[bord+.002,*I(bord)],[bord,*I(bord)]]; L.sort(key=lambda r:-r[0]); L=[[z,a+e*(z<=bord)*(z>.13),c+e*(z<=bord)*(z>.13),o] for z,a,c,o in L]
    b.loft('peau',[[V((max(p.x,.006),p.y,p.z)) for p in ring(K.legc(z)+Y*o,a,c,12,e=2.1,ph=.5)] for z,a,c,o in L],K.wL,'B',(1,0))
CULOTTE='2c2a33'   # tout en haut, un short sombre : une jupe qui se souleve ne montre rien d'autre
def peau_jambes(c):
    m=c.M('peau'); c.nue('peau'); u=lateral(c); c.mix(m&(c.z<.60)&(c.z>.45),T('peau',.80,.66,.60),.35*st(.030,.018,np.abs(np.hypot(u*.062,(c.z-.530)*.8)-.026))*(np.abs(u)<1.2)); c.mix(m&(c.z>.24)&(c.z<.46),T('peau',.84,.74,.70),.35*st(.012,.0,np.abs(np.abs(u)-2.55+.6*(c.z-.35))*.06)); c.mix(m&(c.z<.46)&(c.z>.16),T('peau',1.10,1.08,1.06),.35*st(.014,.002,np.abs(u)*.055)); short(c,m); return m,u
def short(c,m): k=m&(c.z>.800); c.mix(k,CULOTTE); c.glow[k]=.10; c.line(m,c.z-.803,.003,'1c1a22',.9)
def etoffe(c,m,col,g=.14,a=1.):
    """maille tendue sur la jambe : couleur, un peu plus claire sur le devant"""
    c.mix(m,col,a); c.glow[m]=g; c.hd[m]=False; n=noise(c.pos*np.array([1,1,.12]),30,7); B=c.C.copy(); c.mix(m,B*.72,.22*st(.55,.85,n)); c.mix(m,B*1.22,.25*st(.25,.9,-c.ny))
def jambe_(nom,peindre,tissus=('2a2830','8a2436'),bord=None,de='bruno',peau=True):
    k=('tissu1','tissu2') if tissus else (); d=canaux(*k,*(('peau',) if peau else ()))(peindre)
    return dict(famille='jambes',nom=nom,de=de,build=lambda b:jambes(b,bord),detail=d,mats=dict(peau=PEAU),**(dict(tissus=tissus) if tissus else {}))
def p_nues(c): peau_jambes(c)
def p_collant(c): m,u=peau_jambes(c); etoffe(c,m,t1); c.line(m&(np.abs(u)>1.6),(np.abs(u)-3.1416)*.055,.0016,T('tissu2'),.0)
def p_voile(c):
    m,u=peau_jambes(c); k=m&(c.z<.80); f=.50+.34*st(.35,1.45,np.abs(u))*st(2.9,1.9,np.abs(u))+.14*st(.7,.8,c.z); c.mix(k,T('tissu1'),f); c.glow[k]=.30; c.line(k&(np.abs(u)>2),(np.abs(u)-3.1416)*.055,.0024,T('tissu2'),.9); c.mix(k&(c.z>.730),T('tissu1'),.8); c.line(k,c.z-.728,.0024,T('tissu2',.9),.7); short(c,m)
def losanges(c,u,n,h):
    """filet : n mailles autour de la jambe, h hauteur d'une maille (m) ; 0 sur un fil"""
    p,q=u*n/(2*np.pi),c.z/h; f=lambda t:np.abs((t+.5)%1-.5); return np.minimum(f(p+q),f(p-q))
def p_resille(c):
    m,u=peau_jambes(c); k=m&(c.z<.80); c.mix(k,T('tissu1'),.10); c.mix(k,T('tissu1'),.96*st(.115,.055,losanges(c,u,12,.034))); c.mix(k&(c.z>.742),T('tissu2')); c.glow[k&(c.z>.742)]=.12; short(c,m)
def p_raye(c): m,u=peau_jambes(c); etoffe(c,m&(c.z<.80),t1); k=m&(c.z<.80); c.mix(k,T('tissu2'),st(.27,.23,np.abs((c.z/.066)%1-.5))); short(c,m)
def p_dentelle(c):
    m,u=peau_jambes(c); k=m&(c.z<.80); c.mix(k,T('tissu1'),.42); c.glow[k]=.26; col=T('tissu1',.80); p=u*3/np.pi; g=np.abs((p+.5)%1-.5)*np.pi/3*.058   # tiges ondulantes, feuilles et ogives
    s=.007*np.sin(c.z*62); q=((p+.5)%1-.5)*np.pi/3*.058; c.mix(k,col,.95*st(.0030,.0014,np.abs(q-s))); f=np.floor(c.z/.050); x=q-s-.0105*np.where(f%2>0,1,-1); y=c.z-(f+.5)*.050; c.mix(k,col,.95*st(1.1,.85,np.hypot((x+y*.35*np.where(f%2>0,1,-1))/.0060,y/.0155))); c.mix(k,col,.8*st(.0020,.0010,np.abs(np.abs(q)-.0275-.004*np.cos(c.z*125))))
    c.mix(k&(c.z>.715),col,.9); o=np.abs(np.sin(u*9)); c.mix(k,col,.95*st(.002,-.001,.715-.016*o-c.z)); c.mix(k&(c.z>.725)&(c.z<.750),T('tissu2'),.95*(np.abs(((u*12/np.pi)%1)-.5)<.30)); short(c,m)
def p_etoiles(c):
    m,u=peau_jambes(c); k=m&(c.z<.80); etoffe(c,k,t1); h=.060; v=c.z/h; f=np.floor(v); p=u*3/np.pi+.5*(f%2); g=np.floor(p); a=(p-g-.5)*np.pi/3*.062; y=(v-f-.5)*h; r=np.hypot(a,y); t=np.arctan2(a,y); q=.0112*(1-.25*((f+g)%3==0)); d=np.abs(((t*5/(2*np.pi))%1)-.5)*2; c.mix(k,T('tissu2'),st(.0010,-.0006,r-q*(.45+.55*d**1.5))); c.glow[k&(r<q)]=.35; short(c,m)
def p_dechire(c):
    m,u=peau_jambes(c); k=m&(c.z<.80); C0=c.C.copy(); etoffe(c,k,t1,.16,.94); T1=c.C.copy(); g=u*.060; bord_=np.zeros(len(c.z)); trou=bord_.copy()
    for s,z0,x0,w,l in((1,.655,.018,.034,.021),(1,.420,-.030,.050,.018),(1,.250,.020,.026,.014),(-1,.545,-.012,.040,.024),(-1,.330,.030,.056,.016),(-1,.715,-.030,.026,.018),(1,.560,-.085,.040,.022),(-1,.450,.110,.050,.022)):
        d=np.hypot((c.z-z0)/w,(g-x0+.004*np.sin(c.z*160))/l); f=(c.x*s>0)*k; trou=np.maximum(trou,f*st(1.04,.92,d)); bord_=np.maximum(bord_,f*st(1.35,1.02,d)*(d>.95)); ech=f*st(.0035,.0015,np.abs(g-x0))*st(w*3.4,w*1.0,np.abs(c.z-z0)); trou=np.maximum(trou,ech*.65*(np.abs(((c.z*150)%1)-.5)<.30))   # une maille filee prolonge chaque trou
    fil=trou*(((c.z+.003*np.sin(g*120))*95)%1<.17); c.C[:]=C0*(trou*(1-fil))[:,None]+T1*(1-trou*(1-fil))[:,None]; c.glow[k]=np.where(trou[k]>.5,.40,.16); c.mix(k,T('tissu2'),.0); c.mix(k,T('tissu1',1.5),.45*bord_); short(c,m)
def p_chaussettes(c):
    m,u=peau_jambes(c); k=m&(c.z<.4405); etoffe(c,k,t1,.24); c.mix(k,T('tissu1',.70),.30*(np.abs(((u*13/np.pi)%1)-.5)<.17)*(c.z<.395)); [c.mix(k,T('tissu2'),st(.0062,.0050,np.abs(c.z-z))) for z in(.424,.404)]
def p_mi_bas(c):
    m,u=peau_jambes(c); k=m&(c.z<.6205); etoffe(c,k,t1,.15); c.mix(k&(c.z>.588),T('tissu2')); c.mix(k&(c.z>.588),T('tissu2',.62),.40*(np.abs(((u*14/np.pi)%1)-.5)<.2)); c.line(k,c.z-.588,.0018,T('tissu1',.5),.8)
def p_legging(c):
    m,u=peau_jambes(c); k=m&(c.z>.158); etoffe(c,k,t1,.12); c.mix(k,T('tissu2'),.95*st(.0085,.0070,np.abs(np.abs(u)-1.571)*.062)*(c.nx*np.sign(c.x)>0)); c.line(m,c.z-.160,.0028,T('tissu1',.6),.9); c.mix(k&(c.z>.45)&(c.z<.60)&(np.abs(u)<1),T('tissu1',.70),.35*(np.abs(((c.z*70)%1)-.5)<.12))
JAMBES_={
 'jambes-nues':jambe_('Jambes nues',p_nues,None),
 'jambes-collant':jambe_('Collant opaque',p_collant,('2a2830','2a2830'),de='monica'),
 'jambes-voile':jambe_('Collant fin, couture',p_voile,('2a2226','17131a'),de='dahlia'),
 'jambes-resille':jambe_('Résille',p_resille,('1c1a20','1c1a20'),de='nyx'),
 'jambes-raye':jambe_('Collant rayé',p_raye,('26232c','8a2436'),de='monica'),
 'jambes-dentelle':jambe_('Dentelle gothique',p_dentelle,('221e28','6a1a2c'),de='monica'),
 'jambes-etoiles':jambe_('Collant à étoiles',p_etoiles,('252a4a','ecc860'),de='melisande'),
 'jambes-dechire':jambe_('Collant déchiré',p_dechire,('2a2830','2a2830'),de='roxy'),
 'jambes-chaussettes-hautes':jambe_('Chaussettes hautes',p_chaussettes,('f2efe6','2a3f7a'),.440,de='lucienne'),
 'jambes-mi-bas':jambe_('Bas au-dessus du genou',p_mi_bas,('2a2830','6a1a2c'),.620,de='monica'),
 'jambes-legging':jambe_('Legging',p_legging,('2e3340','e0563a'),.160,de='roxy'),
}

# ================= gothiques =================
def corset_(b,pid,rows,haut=.018,n=22):
    """corset : bord du haut ondule, epaisseur visible"""
    q=lambda z,a,c,y,s=0:[V((a*sp(math.sin(t),2.4),y-c*sp(math.cos(t),2.4),z+s*abs(math.sin(2*t)))) for t in(2*math.pi*(j+.5)/n for j in range(n))]; z,a,c,y=rows[0]; Z_,A_,C_,Y_=rows[-1]
    b.loft(pid,[q(z+.002,a-.010,c-.010,y)]+[q(*r) for r in rows[:-1]]+[q(Z_,A_,C_,Y_,haut),q(Z_-.004,A_-.010,C_-.010,Y_,haut)],wT,caps=(0,0))
def gothique_corset(b):   # Monica et Lady Ophelia : corset baleine, jabot, jupe a deux etages de dentelle
    buste_montant(b,'chemise',[RENTRE[1],RENTRE[2]]+ROBE[1:5]); corset_(b,'corset',[(1.030,.172,.136,-.005),(1.075,.169,.135,-.008),(1.14,.176,.140,-.011),(1.22,.187,.144,-.010),(1.30,.204,.150,-.004),(1.345,.211,.153,.000)]); F=devant(b)
    sf=robe(b,'jupe',[(1.050,.166,.131,-.006),(1.005,.186,.152,-.004),(.93,.211,.182,.0),(.83,.232,.203,.002),(.70,.247,.215,.003),(.520,.262,.228,.003)],n=44,plis=.012); volant(b,'dentelle',.665,.520,sf,n=44,k=.013,evase=.020)
    for z in(1.075,1.130,1.185,1.240,1.295): plaque(b,'argent',F,0,z,(.021,.006,.008),wT,.002)
    for x in(-1,1): boucle(b,F,.125*x,1.115,'cuir','argent',.042)
    n_={'chest':.4,'neck':.6}; disc(b,'argent',(0,-.082,1.578),(0,-1,.1),((0,.021),(.007,.021),(.010,.016)),n_,m=10); disc(b,'camee',(0,-.090,1.579),(0,-1,.1),((0,.0145),(.006,.010)),n_,m=8)
    for z,l in((1.405,.056),(1.462,.047),(1.514,.036)):   # jabot
        X_=[-1+k/3 for k in range(7)]; y=F(0,min(z,1.47))[0].y+(.018 if z>1.5 else 0); g=lambda x,h,o:V((x*l*(1.12 if h<0 else .55),y-o-(.008 if round(abs(x)*3)%2 else 0)*(1 if h<0 else .3),z+h-(.007*(1-abs(x)) if h<0 else 0))); b.loft('dentelle',[[g(x,h,o) for x in X_]+[g(x,h,o-.008) for x in X_[::-1]] for h,o in((.032,.008),(-.032,.018))],CH)
    b.arm('chemise',[(-.07,.050,.045),(-.035,.090,.085),(.02,.104,.098),(.09,.101,.095),(.16,.084,.078),(.24,.070,.063),(.34,.066,.058),(.440,.056,.048)],caps=(1,0),n=12); b.arm('dentelle',[(.420,.050,.043),(.424,.0615,.0530),(.455,.0680,.0590),(.494,.0800,.0700),(.488,.0660,.0570),(.455,.046,.039)],n=12); avant_bras(b,.44); b.arm('cuir',[(.408,.050,.043),(.410,.0640,.0555),(.428,.0635,.0550),(.430,.050,.043)],n=11)
def bas_dentelle(c,m,z0,col,n=26):
    """le bas d'un volant de dentelle : festons, rosaces et un ruban"""
    u=c.ang*n/(2*np.pi); dentelle(c,m,u,c.z/.034,col); c.mix(m,col,.95*st(.003,-.001,c.z-z0-.012+.010*np.abs(np.sin(np.pi*u*2))))
def peindre_gothique_corset(c):
    c.tissu('chemise','jupe','corset','fond',pli=.20); c.nue('peau'); d=c.M('dentelle'); c.tissu('dentelle',pli=.10); bas_dentelle(c,d&(c.z<.75),.500,T('tissu1',.55)); k=d&(c.z>.75); dentelle(c,k,np.where(bras_(c),tour_bras(c)*3,c.x*42),np.where(bras_(c),c.tarm*30,c.z*30),T('tissu1',.55),.7)
    h=c.M('chemise'); br=bras_(c); dentelle(c,h&(br|(c.z>1.36)),np.where(br,tour_bras(c)*3.4,c.ang*7),np.where(br,c.tarm*22,c.z*22),T('tissu1',.60),.60); q=c.M('corset'); c.line(q,((c.ang*8/np.pi+.5)%1-.5)*.05,.0022,T('tissu2',.50),.85); c.line(q&(c.z>1.30),c.z-1.338-.018*np.abs(np.sin(2*c.ang)),.0035,T('tissu1',1.0),.9); l=q&(c.y>.05)&(c.ax<.034); c.mix(l,T('tissu1',.5),.85); c.line(l,np.abs(((c.z*26)%1)-.5)*2*.030-c.ax,.0028,'c9c6d2',.9); j=c.M('jupe'); c.line(j&(c.z<.72),c.z-.662,.0055,T('tissu2'),.95)
def gothique_longue(b):   # Melisande et Dahlia : robe longue lacee, panneau devant, manches en cloche doublees, col de Medicis
    b.loft('robe',[ring((0,y,z),a,c,NR,e=2.4,ph=.5) for z,a,c,y in[(1.040,.163,.130,-.006)]+ROBE[:3]+[(1.41,.208,.143,.008),(1.470,.186,.126,.014)]],wT,caps=(1,0)); P.buste_commun(b,'soie',[(1.36,.175,.112,.004),(1.44,.178,.112,.010),(1.485,.172,.116,.016)]+[(1.525,.120,.096,.012),(1.548,.087,.083,.004)],1.548)
    robe(b,'robe',[(1.056,.164,.131,-.006),(1.00,.186,.152,-.003),(.90,.214,.186,.001),(.74,.238,.212,.005),(.55,.262,.236,.010),(.34,.292,.268,.014),(.130,.328,.306,.018)],n=32,wav=.050,k=8,w=wLONG,double=False); F=devant(b)
    arcs(b,'robe',[(1.470,.150,.112,.012),(1.530,.110,.098,.008),(1.572,.106,.100,.003),(1.612,.113,.104,.002),(1.614,.101,.093,.002)],62,298,n=15,w={'chest':.75,'neck':.25},th=.008)   # col ouvert, dresse derriere
    C=[(1.052,.171,.138,-.006,0,0),(1.030,.177,.144,-.005,0,0)]; b.belt('cuir',1.044,.168,.135,h=.017,y=-.006,n=22,th=.008); [boucle(b,F,.058*x,1.044,'cuir','argent',.012,h=.013) for x in(-1,1)]
    q=lisse([F(-.120,1.030,.010)[0],V((-.085,-.166,.965)),V((-.030,-.196,.925)),V((.020,-.200,.930)),V((.075,-.178,.970)),F(.120,1.030,.010)[0]],12); b.tube('argent',q,[(.0052,.0052)]*12,wR,n=5); b.tube('argent',[V((-.006,-.199,.925)),V((-.006,-.219,.80))],[(.005,.005)]*2,wR,n=5); disc(b,'argent',(-.006,-.216,.905),(0,-1,0),((-.004,.017),(.004,.017),(.0045,.009)),wR,m=9); [b.box('argent',(.008,-.219,z),(.012,.0035,.005),wR) for z in(.806,.822)]   # une clef
    b.arm('robe',[(-.07,.048,.044),(-.035,.084,.080),(.02,.094,.089),(.10,.085,.080),(.20,.075,.069),(.27,.082,.080),(.34,.100,.108),(.40,.124,.146)],caps=(1,0),n=14); b.arm('soie',[(.40,.124,.146),(.424,.134,.160),(.416,.124,.150),(.34,.090,.098),(.26,.068,.064)],n=14)
    b.arm('dentelle',[(.23,.058,.053),(.30,.062,.054),(.40,.056,.048),(.485,.0530,.0450),(.487,.041,.034)],n=10); avant_bras(b,.44)
def peindre_gothique_longue(c):
    c.tissu('robe','soie','fond','dentelle',pli=.24); c.nue('peau'); r=c.M('robe'); br=bras_(c); f=r&~br&(c.y<0)&(c.z>1.07)&(c.z<1.40); y=np.abs(((c.z*22)%1)-.5)*2; c.mix(f&(c.ax<.040),T('tissu2',.55),.9); c.line(f&(c.ax<.044),c.ax-.004-.034*y,.0034,'c9c6d2',.9); c.line(f,c.ax-.043,.0026,T('tissu2'),.9)
    c.line(r&(c.z<.26),c.z-.168,.010,T('tissu2',.85),.9); t_=np.abs(np.arctan2(c.x,-c.y)); l_=np.interp(c.z,[.13,1.02],[.40,.46]); p=r&~br&(c.z<1.03)&(t_<l_); c.mix(p,T('tissu2')); g=np.hypot((c.x*13)%1-.5,(c.z*13)%1-.5); c.mix(p,T('tissu2',.60),.75*st(.05,.02,np.abs(g-.34))); c.mix(p,T('tissu2',1.5),.55*st(.10,.05,g)); q_=r&~br&(c.z<1.03); c.line(q_,t_-l_,.030,'c9c6d2',.75); c.line(q_,t_-l_-.055,.016,T('tissu1',.5),.8)
    s=c.M('soie')&br; c.line(s,c.tarm-.412,.004,T('tissu1',.55),.7); l=c.M('dentelle'); dentelle(c,l,tour_bras(c)*3.2,c.tarm*24,T('tissu1',.5),.75); k=c.M('soie')&~br&(c.y<0); dentelle(c,k,c.x*24,c.z*24,T('tissu2',.55),.45)
MANTEAU=P.tours([(.250,.300,.268,.014,13),(.42,.284,.256,.008,11),(.62,.262,.232,.004,8),(.82,.236,.203,.004,4),(.95,.210,.177,.001,2),(1.045,.186,.152,-.006,1.2),(1.12,.186,.151,-.009,1),(1.22,.195,.153,-.008,1),(1.33,.215,.160,-.002,1.5),(1.42,.223,.158,.008,6),(1.49,.200,.131,.016,17),(1.545,.124,.107,.012,30)])
def bottes_pantalon(b,pid): bas(b,pid,[(.838,.101,.119,.003),(.785,.098,.112,.001),(.72,.092,.104,.0),(.62,.083,.095,-.002),(.565,.080,.092,-.005),(.52,.077,.089,-.006),(.47,.074,.086,.0),(.38,.074,.090,.006),(.27,.071,.085,.006),(.17,.070,.084,.004),(.130,.070,.084,.004)])
def gothique_manteau(b):   # Xavier, Nyx : long manteau boucle, col haut
    bottes_pantalon(b,'pant'); P.buste_commun(b,'chemise',SOUS+MONTANT[:2],1.548); b.loft('chemise',[ring((0,y,z),a,c,NR) for z,a,c,y in((1.535,.094,.090,.004),(1.548,.0935,.0905,.002),(1.600,.0745,.0795,-.011),(1.601,.064,.069,-.011))],{'chest':.5,'neck':.5},caps=(0,0))
    i=len(b.v); b.shell('manteau',MANTEAU,w=P.wM,n=27); P.fendre(b,i); aisance(b,i,.046); patte(b,'manteau',MANTEAU,.86,1.40,.020,P.wM); F=devant(b)
    arcs(b,'manteau',[(1.525,.120,.106,.012),(1.562,.104,.099,.004),(1.602,.106,.100,.001),(1.612,.109,.102,.001),(1.610,.098,.092,.001)],34,326,n=17,w={'chest':.6,'neck':.4},th=.008)
    for z in(1.365,1.275,1.185,1.095,.985): boucle(b,F,0,z,'cuir','argent',.062,P.wM,.012)
    b.belt('cuir',1.045,.190,.156,h=.018,y=-.006,n=22,th=.009); boucle(b,F,0,1.045,'cuir','argent',.030,wT,.016)
    for x in(-1,1): b.tube('cuir',[(.10*x,.02,1.553),(.155*x,.026,1.540),(.206*x,.03,1.512)],[(.026,.007),(.028,.007),(.022,.007)],{'clavicle.L' if x>0 else 'clavicle.R':1},n=5); disc(b,'argent',(.186*x,.026,1.532),(.35*x,0,1),((0,.009),(.006,.006)),{'clavicle.L' if x>0 else 'clavicle.R':1},m=6)
    b.arm('manteau',[(-.07,.054,.049),(-.035,.093,.088),(.02,.103,.098),(.10,.094,.088),(.20,.083,.076),(.30,.078,.070),(.40,.078,.069),(.462,.082,.072),(.460,.066,.057)],caps=(1,0),n=12); b.arm('chemise',[(.445,.044,.037),(.450,.0570,.0490),(.490,.0545,.0465),(.492,.041,.034)]); avant_bras(b,.44)
    for t_ in(.345,.405): b.arm('cuir',[(t_-.013,.066,.058),(t_-.011,.0845,.0755),(t_+.011,.0845,.0755),(t_+.013,.066,.058)],n=12); [b.box('argent',b.at(t_,.030,-.083),(.012,.014,.004),K.wA,'B',ax=A,ay=U,az=S,bev=.2)]
def peindre_gothique_manteau(c):
    c.tissu('manteau','pant','chemise',pli=.20); c.nue('peau'); m=c.M('manteau'); br=bras_(c); f=m&~br; c.line(f&(c.y>0)&(c.z<1.45),c.x,.0024,T('tissu1',.42),.85); c.line(f&(c.z>1.06)&(c.z<1.47),c.ax-.105-.16*np.abs(c.z-1.16),.0022,T('tissu1',.45),.75); c.line(f&(c.z<1.0),(np.abs(c.ang)-1.05)*.2,.0024,T('tissu1',.45),.6); c.line(f&(c.z<.45),c.z-.276,.0024,T('tissu1',.45),.8); c.line(f&(c.y<0)&(c.z<1.40),c.x-.021,.0020,T('tissu1',.4),.85); c.mix(m&(c.z>1.56),T('tissu2',.8),.0); c.mix(m,T('tissu1',1.6),.18*st(.4,.95,c.nz)); j=c.M('chemise')&(c.y<0)&(c.z>1.40)&(c.z<1.54); c.stripes(j,c.ax*60,.2,T('tissu2',.55),.6)

# ================= uniformes d'ecole : droits, boutonnes, jupe au genou =================
def jupe_plissee(b,pid,z0=.515,n=48,pli=.0085,haut=1.050):
    robe(b,pid,[(haut,.160,.126,-.006),(1.010,.174,.137,-.005),(.945,.198,.160,-.001),(.85,.217,.179,.002),(.72,.231,.194,.002),(z0,.248,.212,.001)],n=n,plis=pli)
def col_marin(b,pid):
    """grand col carre dans le dos, en pointe devant"""
    I=[(0,.088,1.556),(.040,.084,1.558),(.070,.054,1.564),(.080,.008,1.565),(.073,-.040,1.556),(.056,-.084,1.520),(.032,-.128,1.450),(.004,-.158,1.375)]
    M_=[(0,.140,1.520),(.075,.134,1.522),(.120,.092,1.540),(.138,.022,1.548),(.130,-.044,1.532),(.102,-.112,1.478),(.062,-.152,1.420),(.008,-.166,1.360)]
    O=[(0,.170,1.365),(.092,.167,1.362),(.158,.150,1.372),(.188,.040,1.524),(.180,-.042,1.505),(.140,-.128,1.430),(.086,-.163,1.385),(.012,-.173,1.342)]
    w=lambda v:{'chest':.75,'neck':.25} if v.z>1.553 else CH
    for x in(1,-1): q=lambda L,k=0:[V((p[0]*x*(1+k*.6),p[1]*(1+k),p[2]+k*.03)) for p in L]; b.loft(pid,[q(I,-.05),q(I),q(M_,.02),q(O),q(O,-.06)],w,caps=(0,0),closed=False)
def ecole_marin(b):   # vareuse a col marin, jupe plissee
    jupe_plissee(b,'jupe'); P.buste_commun(b,'vareuse',[(.950,.196,.164,-.002),(.944,.210,.174,-.002),(1.00,.200,.164,-.004),(1.07,.186,.152,-.007),(1.13,.180,.146,-.009)]+EPAULE,1.548,wR,fond=False)
    b.loft('plastron',[ring((0,y,z),a,c,NR) for z,a,c,y in((1.505,.112,.092,.012),(1.548,.0895,.0855,.004),(1.572,.0805,.0835,-.004),(1.573,.068,.072,-.004))],{'chest':.7,'neck':.3},caps=(0,0)); col_marin(b,'col')
    c=V((0,-.184,1.352)); b.box('foulard',c,(.017,.013,.016),CH,bev=.3)
    for x in(-1,1): b.tube('foulard',[c+V((.004*x,0,0)),c+V((.024*x,-.008,-.045)),c+V((.040*x,-.006,-.105)),c+V((.030*x,-.004,-.150))],[(.008,.006),(.022,.006),(.027,.005),(.005,.003)],K.wT,n=6,up=Y,e=3); b.tube('foulard',[c+V((.004*x,0,0)),c+V((.034*x,-.008,.016)),c+V((.058*x,-.004,.004))],[(.007,.006),(.019,.007),(.012,.005)],CH,n=6,up=Y)
    b.arm('vareuse',[(-.07,.050,.046),(-.035,.088,.083),(.02,.098,.093),(.10,.090,.084),(.20,.079,.072),(.30,.076,.068),(.42,.072,.063),(.452,.064,.055)],caps=(1,0),n=11); b.arm('col',[(.440,.052,.044),(.442,.0615,.0525),(.490,.0585,.0500),(.492,.042,.034)],n=11); avant_bras(b,.44)
def plisser(c,k,n=24,canal='tissu1'):
    """creux des plis d'une jupe a n plis, qui s'effacent vers la taille"""
    t=((c.ang*n/(2*np.pi)+.25)%1); c.mix(k,T(canal,.50),.60*st(.16,.02,np.abs(t-.5))*st(1.04,.86,c.z)); c.mix(k,T(canal,1.30),.28*st(.30,.44,np.abs(t-.5))*st(1.04,.86,c.z))
def peindre_ecole_marin(c):
    c.tissu('vareuse','jupe','col','foulard','plastron','fond',pli=.12); c.nue('peau'); plisser(c,c.M('jupe')); k=c.M('col'); br=bras_(c)&(c.ax>.25)
    for d in(.012,.021): c.line(k&br,c.tarm-.448-d,.0028,'f4f1ea',.95)
    x,y,z=c.ax,c.y,c.z; dos=k&~br&(y>.02); dv=k&~br&(y<=.02); bd=np.minimum(z-1.366,.160-.05*np.clip(z-1.45,0,1)-x); e_=np.where(dos,bd,(np.interp(z,[1.345,1.385,1.430,1.505,1.524],[.012,.086,.140,.180,.188])-x)*.75)
    for d in(.012,.021): c.line(dos|dv,e_-d,.0030,'f4f1ea',.95)
    v=c.M('vareuse'); c.line(v&~br&(c.z<1.0),c.z-.962,.0016,'b8b2a6',.7); c.line(v&(c.y<0)&(c.z<1.34)&~br,c.x,.0014,'b8b2a6',.6); c.line(v&(c.y<0)&~br&(np.abs(c.x-.105)<.036),c.z-1.262,.0030,T('tissu1'),.85); [c.line(c.M('plastron'),c.z-z_,.0024,T('tissu1'),.9) for z_ in(1.556,1.566)]
def ecusson(b,F,x,z,k=1.):
    p,n=F(x,z,.004); u=n.cross(Z).normalized(); v=u.cross(n); q=[(-.024,.026),(.024,.026),(.024,-.004),(.014,-.022),(0,-.032),(-.014,-.022),(-.024,-.004)]; b.plate('ecusson',[p+u*a*k+v*h*k for a,h in q],.005,n,CH); b.plate('blason',[p+n*.004+u*a*k*.72+v*(h*.72+.001)*k for a,h in q],.003,n,CH)
def manche_blazer(b):
    b.arm('blazer',[(-.075,.054,.050),(-.040,.094,.088),(.02,.104,.099),(.10,.091,.085),(.20,.080,.074),(.275,.076,.069),(.36,.072,.064),(.468,.0655,.0565),(.466,.050,.042)],caps=(1,0),n=12); b.arm('chemise',[(.448,.044,.037),(.450,.0555,.0475),(.490,.0530,.0450),(.492,.041,.034)]); avant_bras(b,.44); [b.ball('laiton',b.at(.446,-.012-.020*i,-.0555),.0065,K.wA,'B',n=6,m=3) for i in(0,1)]
def chemise_cravate(b):
    P.buste_commun(b,'chemise',SOUS+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); D=draper(b); col_chemise(b,'chemise',.004); cravate(b,'cravate',lambda p,d,c=None:D(p,d+.003,c),1.130,.030)
bas_blazer=lambda k,j,n:.018*max(0,math.cos(2*math.pi*j/(n-1)))**3 if k==0 else 0
def ecole_blazer(b):
    jupe_plissee(b,'jupe'); chemise_cravate(b)
    J=[(.915,.215,.178,.000,5),(.965,.204,.169,-.003,2.5),(1.05,.187,.156,-.007,1.2),(1.14,.184,.151,-.010,1),(1.22,.196,.155,-.009,6),(1.32,.215,.161,-.003,14),(1.42,.224,.158,.009,22),(1.495,.199,.131,.017,32),(1.546,.124,.106,.013,46)]
    b.shell('blazer',J,w=wR,n=25,dz=bas_blazer); patte(b,'blazer',J,.937,1.160,.016,wR); F=devant(b)
    for x in(-1,1): revers(b,'revers',J,[(1.150,.006),(1.21,.036),(1.30,.056),(1.375,.070),(1.402,.072),(1.410,.040),(1.432,.052),(1.496,.038),(1.530,.024)],K.wT,x,.005); plaque(b,'revers',F,.128*x,1.010,(.040,.005,.012),wR,.002)
    boutonner(b,'laiton',F,0,(1.135,1.055),.0100,wR); ecusson(b,F,.124,1.298); manche_blazer(b)
def ecossais(c,k,u,v,canal='tissu2',autre='tissu1',pas=.082):
    """tissu ecossais : deux jeux de bandes croisees"""
    f=lambda q,l,o=0.:st(l*.5+.03,l*.5-.03,np.abs((q/pas+o)%1-.5)); a,d=f(u,.40),f(v,.40); c.mix(k,T(autre),.50*a); c.mix(k,T(autre),.50*d); c.mix(k,T(autre,.6),.35*a*d); [c.mix(k,'f0e8d6',.60*f(q,.045,.5)) for q in(u,v)]; [c.mix(k,T(autre,.45),.65*f(q,.035)) for q in(u,v)]
def peindre_blazer(c):
    c.tissu('blazer','revers','chemise','cravate',pli=.12); c.nue('peau'); k=c.M('blazer'); br=bras_(c); f=k&~br; c.line(f&(c.y>.05)&(c.z<1.46),c.x,.0018,T('tissu1',.5),.8); c.line(f&(c.y<0)&(c.z<1.16),c.x+.015,.0016,T('tissu1',.45),.85); c.line(k&br,c.tarm-.425,.0016,T('tissu1',.5),.7)
    c.mix(c.M('revers'),T('tissu1',.86),.7); t=c.M('cravate'); c.stripes(t,(c.z+c.x*1.2)*22,.34,T('tissu1',1.25),.9); c.stripes(t,(c.z+c.x*1.2)*22+.28,.07,'efe6d2',.8); q=c.M('blason'); c.mix(q,T('tissu2'),.95*((c.x-.122)*(c.z-1.299)>0))
def peindre_ecole_blazer(c): peindre_blazer(c); j=c.M('jupe'); c.tissu('jupe','fond',pli=.05); ecossais(c,j,c.ang*.235,c.z); plisser(c,j,24,'tissu2'); c.glow[j]=.10
def ecole_pantalon(b):   # blazer ouvert, gilet, pantalon a pli
    bas(b,'pant',[(.838,.105,.123,.003),(.785,.103,.118,.002),(.72,.098,.111,.0),(.62,.089,.102,-.002),(.565,.085,.098,-.004),(.52,.082,.095,-.005),(.47,.079,.092,.0),(.38,.078,.094,.005),(.27,.076,.091,.005),(.17,.077,.092,.004),(.112,.079,.095,.004),(.116,.063,.078,.004)]); chemise_cravate(b)
    G_=[(.985,.176,.148,-.004,1.5),(1.05,.175,.145,-.008,.5),(1.13,.175,.141,-.010,.5),(1.25,.186,.142,-.007,7),(1.36,.202,.147,.001,17),(1.45,.198,.140,.013,27),(1.515,.142,.111,.015,42)]
    b.shell('gilet',G_,w=wR,n=15,dz=lambda k,j,n:(-.018*max(0,1-abs(min(j,n-1-j)-1.5)/2.) if k==0 else 0)); patte(b,'gilet',G_,.992,1.225,.014,wR); F=devant(b); boutonner(b,'corne',F,0,(1.205,1.150,1.095,1.040),.0080,wR)
    J=[(.915,.210,.175,.000,27),(.985,.199,.166,-.004,22),(1.06,.193,.161,-.007,18),(1.14,.190,.157,-.010,17),(1.23,.202,.160,-.008,18),(1.33,.221,.164,-.001,22),(1.42,.226,.160,.009,27),(1.495,.200,.132,.017,35),(1.546,.124,.106,.013,48)]
    b.shell('blazer',J,w=wR,n=23,dz=bas_blazer); E=devant(b)
    for x in(-1,1): revers(b,'revers',J,[(1.085,.008),(1.16,.038),(1.28,.058),(1.375,.066),(1.402,.068),(1.410,.038),(1.432,.050),(1.496,.036),(1.530,.024)],K.wT,x,.005); plaque(b,'revers',E,.142*x,1.010,(.036,.005,.012),wR,.002)
    ecusson(b,E,.142,1.298,.9); manche_blazer(b)
def peindre_ecole_pantalon(c):
    peindre_blazer(c); c.tissu('pant','gilet',pli=.13); p=c.M('pant'); a=lateral(c); c.line(p&(c.z<.90),a*.09,.0015,T('tissu2',.55),.7); c.line(p&(c.z<.90)&(c.y>0),(np.abs(a)-3.1416)*.09,.0015,T('tissu2',.55),.55); g=c.M('gilet'); c.line(g&(c.y<0)&(c.z<1.22),c.x-.013,.0014,T('tissu2',.5),.8); c.mix(g&(c.y>.02),T('tissu2',.8),.6); c.line(g&(c.y<-.05)&(np.abs(c.ax-.075)<.030),c.z-1.075-.10*(c.ax-.075),.0020,T('tissu2',.5),.8)

# ================= epoque =================
def annees30(b):   # Dahlia : longue robe fluide, drape croise, ceinture art deco, manches papillon
    P.buste_commun(b,'robe',[(1.040,.163,.130,-.006)]+OUVERT,1.500,fond=False); encolure(b,'drape',24,0,((1.478,.190,.1235,-.006,0),(1.484,.182,.123,.007,0),(1.516,.146,.112,.010,0),(1.513,.138,.106,.004,0)))
    robe(b,'robe',[(1.056,.164,.131,-.006),(1.00,.182,.146,-.003),(.90,.205,.166,.001),(.74,.224,.188,.002),(.55,.240,.210,.004),(.36,.262,.234,.010),(.22,.296,.268,.018),(.120,.330,.306,.026)],n=36,wav=.055,k=6,w=wLONG); F=devant(b)
    for x in(-1,1):   # drape croise, de l'epaule a la hanche opposee
        o=.014+.004*(x>0); q=lisse([F(.128*x,1.478,.006)[0],F(.110*x,1.40,.010)[0],F(.050*x,1.29,o)[0],F(-.040*x,1.19,o)[0],F(-.112*x,1.10,.010)[0]],15); ruban(b,'drape',q,wT,.036,.0045,dehors=lambda p:V((p.x*.9,p.y,.0)))
    b.belt('or_',1.062,.168,.135,h=.022,y=-.007,n=22,th=.010); y=F(0,1.062,.004)[0].y; [b.box('or_',(0,y-.003*k,1.062),(.036-.010*k,.006,.040-.008*k),wT,bev=.12) for k in(0,1)]; b.box('gemme',(0,y-.012,1.062),(.012,.006,.020),wT,bev=.3); [b.box('or_',(.046*x,y+.004,1.062),(.006,.006,.028),wT) for x in(-1,1)]
    b.arm('robe',[(-.085,.058,.054),(-.050,.105,.101),(.02,.113,.109),(.09,.112,.110),(.17,.128,.132),(.166,.120,.124),(.09,.098,.094),(.06,.092,.088)],caps=(1,1),n=16); avant_bras(b,.10)
    b.arm('gant',[(.262,.052,.048),(.264,.0675,.0630),(.300,.0690,.0610),(.345,.0690,.0600),(.42,.0560,.0480),(.488,.0530,.0450),(.490,.041,.034)],n=11); b.arm('or_',[(.440,.050,.043),(.442,.0590,.0510),(.462,.0580,.0500),(.464,.050,.043)],n=11)
    for i in range(17): t=math.radians(-92+184*i/16); r=max(0,math.cos(t)); p=F(.108*math.sin(t),1.490-.105*r,.006)[0] if r>.35 else V((.104*math.sin(t),-.088*r**.5+.012,1.522-.020*r)); b.ball('perle',p,.0088,CH,n=5,m=3)
def eventails(c,k,h,l,col,a=.8):
    """ecailles art deco : arcs emboites en quinconce"""
    v=c.z/h; f=np.floor(v); u=(c.ang*.24/l+.5*(f%2))%1-.5; r=np.hypot(u*l,(v-f)*h); [c.mix(k,col,a*st(.0024,.0012,np.abs(r-l*q))) for q in(.48,.30)]
def peindre_annees30(c):
    c.tissu('robe','drape','gant','fond',pli=.30); c.nue('peau'); r=c.M('robe'); br=bras_(c); c.mix(r|c.M('drape'),T('tissu1',1.5),.22*st(.55,.85,noise(c.pos*np.array([1,1,.12]),20,31))); eventails(c,r&~br&(c.z<.42),.070,.085,T('tissu2'),.75); c.line(r&~br&(c.z<.60),c.z-.452,.005,T('tissu2'),.85); c.line(r&~br&(c.z<.60),c.z-.468,.0022,T('tissu2'),.7); c.line(r&br,c.tarm-.150,.0045,T('tissu2'),.8); d=c.M('drape'); c.mix(d,T('tissu1',.6),.45*(np.sin((c.z+np.abs(c.x)*.7)*300)>.45)); c.mix(c.M('gemme'),'ffffff',.5*st(.3,.9,c.nz))
OUVERT=ROBE[:5]+[(1.500,.1555,.1092,.0147)]+ROBE[5:]   # buste a encolure degagee, la peau au-dessus de 1,50 m
def encolure(b,pid,n=34,k=.005,L=((1.490,.176,.1175,-.006,0),(1.498,.158,.1115,.009,0),(1.522,.152,.114,.016,1),(1.518,.150,.112,.010,1))):
    """volant de dentelle autour de l'encolure"""
    b.loft(pid,[[V(((a+d+k*(1 if j%2 else -1)*s_)*math.sin(t),.0145-(c+d+k*(1 if j%2 else -1)*s_)*math.cos(t),z)) for j,t in enumerate(2*math.pi*(i+.5)/n for i in range(n))] for z,a,c,d,s_ in L],CH,caps=(0,0))
def saloon(b):   # robe de saloon : corsage busque, manches ballon, jupe relevee devant et volants
    P.buste_commun(b,'corsage',[(1.03,.166,.132,-.006)]+OUVERT,1.500,fond=False); F=devant(b); encolure(b,'dentelle')
    oz=lambda t:.190*abs(math.cos(t*.5))**3; sf=robe(b,'jupe',[(1.050,.166,.131,-.006),(1.00,.192,.158,-.003),(.90,.226,.200,.004),(.74,.252,.230,.010),(.55,.272,.254,.018),(.300,.294,.284,.028)],n=40,wav=.040,k=8,w=wLONG,ourlet=oz,double=False,volants=True)
    for z in(.300,.384): volant(b,'volant',z+.088,z,sf,n=42,k=.012,evase=.016,w=wLONG)
    b.belt('ruban',1.045,.170,.136,h=.020,y=-.006,n=22,th=.009); c=V((-.156,-.104,1.040)); d=V((-.75,-.66,0)).normalized(); u=d.cross(Z).normalized()   # noeud sur la hanche
    b.ball('ruban',c+d*.012,.017,HP,n=7,m=4); [b.loft('ruban',[[c+u*s_*a+Z*(h*q+g)+d*(o+.010*(q>0)) for q in(-1,1)]+[c+u*s_*a+Z*(h*q+g)+d*(o-.007) for q in(1,-1)] for a,h,o,g in((.006,.010,.014,0),(.040,.030,.026,.010),(.066,.026,.014,.006))],HP) for s_ in(-1,1)]; [b.tube('ruban',[c+d*.012,c+u*s_*.018+d*.040-Z*.060,c+u*s_*.034+d*.062-Z*.140],[(.008,.005),(.020,.005),(.024,.003)],wR,n=5,up=u) for s_ in(-1,1)]
    for z in(1.115,1.170,1.225,1.280,1.335,1.390): rond(b,'laiton',F,0,z,.0085,wT,.001)
    b.arm('corsage',[(-.075,.056,.052),(-.045,.100,.096),(.01,.124,.118),(.07,.128,.121),(.125,.106,.100),(.150,.082,.076)],caps=(1,0),n=14); b.arm('dentelle',[(.140,.070,.065),(.142,.0850,.0790),(.156,.0830,.0770),(.176,.094,.088),(.172,.076,.070)],n=14); bras_nus(b)
    b.arm('gant',[(.300,.054,.047),(.302,.0675,.0585),(.36,.0665,.0570),(.42,.0560,.0480),(.488,.0530,.0450),(.490,.041,.034)],n=11); b.arm('dentelle',[(.288,.056,.050),(.290,.0720,.0640),(.308,.0720,.0630),(.310,.056,.049)],n=12)
    b.loft('ruban',[ring((0,y,z),a,c,NR) for z,a,c,y in((1.586,.0700,.0735,-.009),(1.588,.0730,.0780,-.009),(1.606,.0685,.0750,-.013),(1.607,.062,.068,-.013))],{'chest':.35,'neck':.65},caps=(0,0)); disc(b,'laiton',(0,-.0870,1.596),(0,-1,.2),((0,.012),(.005,.010)),{'chest':.35,'neck':.65},m=8)
def peindre_saloon(c):
    c.tissu('corsage','jupe','volant','ruban','gant','dentelle','fond',pli=.18); c.nue('peau'); k=c.M('corsage')&~bras_(c); f=k&(c.z<1.50); c.mix(f&(np.abs(c.ang)<.42)&(c.y<0),T('tissu2'),.95); c.line(f,(np.abs(c.ang)-.42)*.17,.0030,'1c181c',.9); c.line(f&(np.abs(c.ang)>.46),((c.ang*8/np.pi+.5)%1-.5)*.06,.0020,T('tissu1',.5),.8)
    c.mix(c.M('corsage')&bras_(c),T('tissu1',.6),.35*st(.3,.9,np.sin(tour_bras(c)*14))); j=c.M('jupe'); c.stripes(j,c.ang*12/np.pi,.30,T('tissu1',.55),.60); c.stripes(c.M('volant'),c.ang*22/np.pi,.5,T('tissu2',.62),.30); d=c.M('dentelle'); dentelle(c,d,np.where(bras_(c),tour_bras(c)*3.2,c.ang*7),np.where(bras_(c),c.tarm*30,c.z*30),'f8f2e6',.35); dentelle(c,c.M('gant'),tour_bras(c)*3.2,c.tarm*24,'4a4450',.55)
def princesse(b):   # robe de cour : corsage en pointe, crevés aux epaules, jupe ample a courte traine
    P.buste_commun(b,'corsage',[(1.03,.166,.132,-.006)]+OUVERT,1.500,fond=False); encolure(b,'dentelle')
    robe(b,'jupe',[(1.056,.167,.132,-.006),(1.020,.196,.164,-.004),(.96,.238,.208,.0),(.87,.284,.256,.008),(.74,.322,.296,.018),(.56,.352,.330,.034),(.34,.380,.372,.062),(.16,.400,.416,.092),(.045,.412,.452,.118)],n=36,wav=.040,k=9,w=wLONG,ourlet=lambda t:.050*max(0,math.cos(t))); F=devant(b)
    n=26; tour=lambda z,a,c,y,s_=0:[V((a*sp(math.sin(t),2.3),y-c*sp(math.cos(t),2.3)-s_*.35*max(0,math.cos(t))**8,z-s_*max(0,math.cos(t))**8)) for t in(2*math.pi*(j+.5)/n for j in range(n))]; b.loft('corsage',[tour(1.085,.160,.126,-.009),tour(1.082,.171,.138,-.009),tour(1.050,.178,.145,-.006,.055),tour(1.034,.190,.158,-.006,.085),tour(1.036,.172,.140,-.006,.085)],lambda v:wT(v) if v.z>1.03 else HP,caps=(0,0))
    p0=[F(x,z,.005)[0] for x,z in((-.150,1.478),(-.128,1.400),(-.090,1.30),(-.058,1.20),(-.026,1.09),(0,.985))]; p0[-1].y-=.004; b.tube('or_',lisse(p0+[V((-p.x,p.y,p.z)) for p in p0[-2::-1]],23),[(.0068,.0055)]*23,lambda v:wT(v) if v.z>1.03 else HP,n=5)   # galon en V
    for z in(1.385,1.285,1.190): rond(b,'gemme',F,0,z,.0135,wT,.004,.008,8); rond(b,'or_',F,0,z,.0175,wT,.001,.005,8)
    N=16
    for l in(.0,.082):   # deux ballons fendus a chaque epaule
        h=.9 if l else 1; q=lambda t_,r,s_=0:[b.at(t_)+(U*math.cos(a)*r+S*math.sin(a)*r*.94)*(1+(.055 if j%2 else -.055)*s_) for j,a in enumerate(2*math.pi*(i+.5)/N for i in range(N))]; b.loft('ballon',[q(-.066+l,.078 if l else .070),q(-.036+l,.112*h,1),q(.004+l,.128*h,1),q(.040+l,.114*h,1),q(.058+l,.082)],K.wA,'B',caps=(0 if l else 1,0)); b.arm('or_',[(.050+l,.076,.071),(.052+l,.0880,.0825),(.066+l,.0870,.0815),(.068+l,.076,.071)],n=12)
    b.arm('corsage',[(.130,.078,.073),(.20,.072,.066),(.275,.069,.062),(.36,.0665,.0575),(.455,.0560,.0480)],n=11); b.arm('dentelle',[(.440,.046,.039),(.442,.0600,.0520),(.462,.0640,.0560),(.494,.0790,.0700),(.488,.0660,.0570),(.460,.044,.037)],n=14); avant_bras(b,.44)
def peindre_princesse(c):
    c.tissu('corsage','jupe','ballon','dentelle','fond',pli=.16); c.nue('peau'); j=c.M('jupe'); t=np.abs(np.arctan2(c.x,-c.y)); l=np.interp(c.z,[.05,.96],[.62,.20]); d=j&(t<l); c.mix(d,T('tissu2')); g=np.hypot((c.x*9)%1-.5,(c.z*9)%1-.5); a=np.arctan2((c.z*9)%1-.5,(c.x*9)%1-.5); c.mix(d,T('tissu2',.72),.75*st(.03,.01,np.abs(g-.30-.07*np.cos(a*4)))); c.mix(d,'e0b050',.8*st(.075,.05,g)); e_=(t-l)*np.hypot(c.x,c.y); c.line(j,e_,.0085,'e6b040',.95); c.line(j,e_-.024,.0030,'e6b040',.8)
    b_=j&(t>l+.06); z0=.045+.050*np.maximum(0,np.cos(c.ang)); c.line(b_,c.z-z0-.045,.008,'e6b040',.9); f=c.ang*18/np.pi; c.mix(b_,'e6b040',.85*st(.0035,.0018,np.abs(c.z-z0-.070-.026*np.abs(np.sin(np.pi*f))))); k=c.M('corsage'); br=bras_(c); h=k&~br; u,v=c.x*17,c.z*17; r=np.hypot((u+.5*(np.floor(v)%2))%1-.5,v%1-.5); c.mix(h,T('tissu1',1.45),.40*st(.05,.02,np.abs(r-.30))); c.mix(h&(c.y<0)&(c.z<1.50)&(c.ax<np.interp(c.z,[.985,1.09,1.20,1.30,1.40,1.478],[0,.026,.058,.090,.128,.150])),T('tissu2',.95),.92)
    c.stripes(c.M('ballon'),tour_bras(c)*8/np.pi+.25,.34,T('tissu2'),.95); c.line(k&br,(np.abs(tour_bras(c))-1.5)*.06,.003,'e6b040',.8); c.mix(c.M('gemme'),'ffffff',.5*st(.2,.9,c.nz))
def annees60(b):   # robe trapeze a grands motifs, col rond, manches cloche trois quarts
    T6=[(1.045,.190,.156,-.004),(1.12,.187,.152,-.006),(1.20,.187,.146,-.006),(1.31,.200,.144,-.002),(1.41,.210,.144,.008),(1.485,.181,.121,.016),(1.525,.123,.099,.012),(1.548,.088,.084,.004)]; P.buste_commun(b,'robe',T6,1.548,fond=False)
    robe(b,'robe',[(1.047,.190,.156,-.004),(.96,.206,.176,-.002),(.84,.226,.198,.001),(.70,.248,.222,.003),(.572,.268,.242,.004)],n=32,e=2.4); F=devant(b)
    n=22; q=lambda a,c,y,z,dz=0:[V((a*math.sin(t),y-c*math.cos(t),z+dz*math.cos(t))) for t in(2*math.pi*(j+.5)/n for j in range(n))]; b.loft('col',[q(.080,.080,.0,1.556),q(.090,.088,.002,1.562),q(.124,.114,.006,1.541,-.012),q(.150,.132,.010,1.514,-.022),q(.142,.124,.010,1.508,-.022)],{'chest':.85,'neck':.15},caps=(0,0))
    for z in(1.420,1.335,1.250): rond(b,'bouton',F,0,z,.0165,wT,.002,.008,10)
    b.arm('robe',[(-.07,.050,.046),(-.035,.088,.083),(.02,.098,.092),(.10,.090,.084),(.18,.086,.080),(.26,.092,.086),(.330,.108,.102)],caps=(1,0),n=14); b.arm('col',[(.328,.107,.101),(.352,.115,.109),(.350,.106,.100)],n=14); b.arm('fond',[(.350,.107,.101),(.300,.080,.074),(.24,.064,.060)],n=14); avant_bras(b,.27)
def peindre_annees60(c):
    c.tissu('robe','col','fond',pli=.10); c.nue('peau'); r=c.M('robe'); br=bras_(c); f=r&~br; u=c.ang*4/np.pi; g=(u+.5)%1-.5; l=np.interp(c.z,[.57,1.0,1.4],[.270,.200,.200])*np.pi/4
    for i,(z,ra) in enumerate(((.690,.082),(.905,.072),(1.110,.066))):   # grands disques emboites, en colonnes
        k=f&(np.abs(c.z-z)<.11); d=np.hypot(g*l,c.z-z)/ra; pair=(np.floor(u+.5)+i)%2>0
        for m,(x,y) in((pair,(T('tissu2'),'f6efe0')),(~pair,('f6efe0',T('tissu2')))): c.mix(k&m,x,st(1.02,.98,d)); c.mix(k&m,y,st(.66,.62,d))
        c.mix(k,T('tissu1'),st(.32,.28,d))
    c.mix(f&(c.z<.600),T('tissu2')); c.mix(f&(c.z<.600)&(c.z>.592),'f6efe0'); c.line(f,c.z-1.192,.006,T('tissu2'),.9); c.line(r&br,c.tarm-.292,.010,T('tissu2'),.95); c.line(r&br,c.tarm-.272,.0035,'f6efe0',.9)

# ================= armures et manteaux =================
def dos_main(b,pid): b.loft(pid,[[b.h(a,u*l,-.032-.012*(1-u*u)-d) for u,d in((-1,0),(-.5,0),(.5,0),(1,0),(.5,.008),(-.5,.008))] for a,l in((-.012,.044),(.035,.054),(.088,.056),(.100,.048))],HN,'B')
GENOU={'shin.L':1}
def genouillere(b,pid,z=.545,r=.098): c=K.legc(z); b.ball(pid,c+V((.0,-.022,0)),r,GENOU,'B',n=9,m=5,sq=(.96,1.0,.80)); disc(b,pid,c+V((r*.88,-.012,0)),(1,-.1,0),((0,.038),(.012,.030)),GENOU,'B',m=6)
def chevalier(b):   # Sire Gontran, tete nue : plates, mailles, tabard
    P.buste_commun(b,'mailles',[(1.00,.166,.132,-.004),(1.10,.170,.136,-.008),(1.485,.176,.118,.016),(1.525,.128,.104,.012),(1.548,.090,.086,.004)],1.548); b.loft('mailles',[ring((0,y,z),a,c,NR) for z,a,c,y in((1.500,.160,.124,.012),(1.545,.112,.104,.006),(1.592,.082,.088,-.008),(1.594,.069,.075,-.008))],{'chest':.7,'neck':.3},caps=(0,0))
    b.loft('plate',[ring((0,y,z),a,c,22,e=2.4,ph=.5) for z,a,c,y in((1.085,.170,.136,-.008),(1.090,.186,.152,-.008),(1.17,.187,.152,-.010),(1.29,.212,.166,-.010),(1.40,.225,.165,.002),(1.475,.196,.134,.014),(1.505,.156,.116,.013),(1.502,.140,.104,.013))],wT,caps=(0,0))
    robe(b,'mailles',[(1.050,.174,.140,-.006),(1.00,.192,.158,-.003),(.90,.216,.184,.0),(.79,.232,.202,.002)],n=24,fond=None)
    for t0 in(0,180): arcs(b,'tabard',[(1.480,.158,.142,.010,t0-40,t0+40),(1.40,.234,.180,.002,t0-34,t0+34),(1.29,.222,.181,-.010,t0-35,t0+35),(1.17,.198,.167,-.010,t0-38,t0+38),(1.04,.192,.162,-.006,t0-42,t0+42),(.96,.216,.196,.000,t0-42,t0+42),(.89,.236,.220,.003,t0-41,t0+41),(.82,.248,.232,.004,t0-41,t0+41),(.74,.254,.236,.004,t0-40,t0+40),(.64,.264,.246,.004,t0-39,t0+39)],0,0,n=7,w=wR,th=.007)
    b.belt('cuir',1.040,.196,.167,h=.019,y=-.006,n=22,th=.008); b.box('laiton',(0,-.184,1.040),(.026,.006,.024),HP); b.box('cuir',(0,-.188,1.040),(.014,.005,.012),HP); b.tube('cuir',[(.030,-.186,1.032),(.052,-.202,.960),(.056,-.216,.880)],[(.014,.004),(.014,.004),(.012,.003)],wR,n=5,up=X)
    bras_long(b,'mailles',n=8); [b.arm('plate',[(t_-.046,r*.60,r*.56),(t_-.041,r*.94,r*.89),(t_+.012,r*1.02,r*.97),(t_+.034,r*.98,r*.93),(t_+.032,r*.72,r*.68)],caps=(1 if i==0 else 0,0),n=12) for i,(t_,r) in enumerate(((-.032,.128),(.026,.121),(.082,.110)))]; b.arm('laiton',[(.112,.098,.092),(.114,.1105,.1045),(.120,.1100,.1040),(.122,.098,.092)],n=12)
    b.arm('plate',[(.142,.076,.071),(.146,.0915,.0855),(.222,.0850,.0785),(.226,.070,.064)],n=11); b.ball('plate',K.EL,.079,{'upper_arm.L':.5,'forearm.L':.5},'B',n=8,m=5); b.arm('plate',[(.328,.066,.058),(.332,.0800,.0715),(.420,.0700,.0620),(.462,.0790,.0705),(.494,.0900,.0800),(.496,.060,.051)],n=12); dos_main(b,'plate')
    jambe(b,'mailles',[(.90,.078,.102,.003),(.80,.092,.108,.002),(.60,.080,.092,-.002),(.45,.072,.084,.0)],n=10); jambe(b,'plate',[(.795,.088,.104,.002),(.791,.1050,.1190,.002),(.74,.1010,.1150,.0),(.625,.0900,.1030,-.002),(.620,.074,.086,-.002)]); genouillere(b,'plate')
    jambe(b,'plate',[(.492,.070,.082,.0),(.488,.0860,.0990,.001),(.40,.0880,.1050,.006),(.27,.0760,.0920,.006),(.140,.0660,.0790,.004),(.136,.052,.064,.004)]); b.shoe('plate','semelle',top=.175,k=1.04,heel=.028,toe=.275)
def le_pied(c): return (np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)))@np.array(tuple(K.fd))
def peindre_chevalier(c):
    c.tissu('tabard',pli=.16); c.nue('peau'); m=c.M('mailles'); br=bras_(c); u=np.where(br,tour_bras(c)*.07,c.ang*.17); v=np.where(br,c.tarm,c.z); p,q=u*78,v*78; f=np.floor(q); g=np.hypot((p+.5*(f%2))%1-.5,q%1-.5); c.mix(m,'262a34',.75*st(.10,.20,np.abs(g-.36))); c.mix(m,'c4ccda',.35*st(.08,.03,np.abs(g-.36))*(c.nz>-.2))
    t=c.M('tabard'); q=(c.x>0)^(c.z>1.20); c.mix(t&q,T('tissu2')); r=np.hypot(c.x,c.z-1.265); a=np.arctan2(c.x,c.z-1.265); f=t&(c.y<0); d=np.abs(((a*8/(2*np.pi))%1)-.5)*2; c.mix(f,'e6b040',st(.003,-.001,r-.062*(.55+.45*d**1.4))); c.mix(f,T('tissu1',.6),st(.003,-.001,r-.024)); c.line(t&(c.z<.75),c.z-.668,.0075,'e6b040',.95); k=c.M('plate'); al=le_pied(c); c.line(k&(c.z<.125)&(al>.02),((al*24)%1-.5)/24,.0018,'2c3340',.8); c.line(k&(c.z<.84)&(c.z>.14),(np.abs(lateral(c))-1.571)*.09,.0020,'2c3340',.7)
def samourai(b):   # Goro, sans casque : cuirasse laquee, tassettes, manches de soie, hakama
    P.buste_commun(b,'soie',SOUS[:2]+[(1.40,.194,.130,.006),(1.485,.178,.119,.016),(1.525,.126,.101,.012),(1.548,.0885,.0845,.004)],1.548); arcs(b,'soie',[(1.500,.150,.116,.012),(1.548,.104,.098,.006),(1.590,.0830,.0885,-.006)],8,352,n=15,w={'chest':.75,'neck':.25},th=.007)
    T_=[(1.055,.178,.143,-.006),(1.125,.176,.142,-.009),(1.20,.186,.145,-.009),(1.285,.206,.153,-.005),(1.37,.221,.160,.003),(1.445,.212,.149,.012)]
    for (z0,a0,c0,y0),(z1,a1,c1,y1) in zip(T_,T_[1:]): b.loft('laque',[ring((0,y,z),a,c,20,e=2.4,ph=.5) for z,a,c,y in((z0-.004,a0-.004,c0-.004,y0),(z0-.002,a0+.013,c0+.013,y0),(z1-.010,a1+.006,c1+.006,y1),(z1+.002,a1-.010,c1-.010,y1))],wT,caps=(0,0))
    for x in(-1,1): b.tube('fer',[(.120*x,-.152,1.440),(.140*x,-.082,1.530),(.142*x,.030,1.550),(.120*x,.154,1.450)],[(.026,.007)]*4,CH,n=5,up=X); b.tube('lacet',[(.122*x,-.160,1.446),(.124*x,-.178,1.395)],[(.009,.005),(.007,.004)],CH,n=5,up=X)
    b.belt('ceinture',1.045,.188,.153,h=.027,y=-.006,n=22,th=.008); c=V((.012,-.178,1.045)); b.box('ceinture',c,(.024,.014,.024),HP,bev=.3); [b.tube('ceinture',[c+V((.010*x,-.004,-.010)),c+V((.034*x,-.028,-.075)),c+V((.040*x,-.046,-.150))],[(.012,.006),(.018,.005),(.020,.003)],wR,n=5,up=X) for x in(-1,1)]
    for i in range(7):   # tassettes
        t=2*math.pi*i/7; e=V((math.sin(t),-math.cos(t)*.86,0)); s_=V((math.cos(t),math.sin(t)*.86,0))
        for k in range(4): z=.985-.066*k; r=.198+.021*k; b.loft('laque' if k%2==0 else 'fer',[[e*(r+d+h*-.14)+s_*x*(.066+.009*k)+Z*(z+h) for x,d in((-1,-.020),(-.4,.002),(.4,.002),(1,-.020),(.4,-.008),(-.4,-.008))] for h in(-.032,.034)],wR)
    b.arm('soie',[(-.07,.052,.047),(-.035,.090,.085),(.02,.100,.095),(.10,.094,.089),(.20,.092,.088),(.28,.098,.098),(.335,.092,.092),(.352,.070,.066)],caps=(1,0),n=12); avant_bras(b,.33); b.arm('fer',[(.330,.060,.052),(.334,.0765,.0680),(.42,.0665,.0580),(.488,.0600,.0515),(.490,.044,.036)],n=11); dos_main(b,'fer')
    for k in range(5):   # epaulieres
        t=-.078+.052*k; b.loft('laque' if k%2==0 else 'fer',[[K.SH+A*(t+h)+U*(u*(.098+.003*k))+S*(-.118-.005*k+.055*u*u-d+h*-.12) for u,d in((-1,0),(-.5,0),(.5,0),(1,0),(1,.009),(.5,.009),(-.5,.009),(-1,.009))] for h in(-.026,.028)],{'upper_arm.L':.75,'clavicle.L':.25},'B')
    bas(b,'hakama',[(.838,.128,.146,.003),(.785,.137,.154,.002),(.72,.143,.160,.0),(.60,.147,.164,-.002),(.53,.148,.165,-.004),(.46,.149,.167,.0),(.34,.152,.172,.004),(.215,.156,.177,.006),(.160,.157,.178,.006),(.164,.140,.160,.006)])
    jambe(b,'fer',[(.43,.066,.078,.004),(.426,.0745,.0880,.006),(.30,.0700,.0850,.007),(.155,.0600,.0740,.004),(.151,.048,.060,.004)],n=10); jambe(b,'soie',[(.170,.046,.054,.003),(.110,.0400,.0470,.001)],n=10)
def peindre_samourai(c):
    c.tissu('soie','hakama','ceinture',pli=.16); c.nue('peau'); br=bras_(c)
    for n_ in('laque','fer'):
        k=c.M(n_); f=k&~br&(c.z>.70); c.mix(f,'e0a83e',.92*(np.abs((c.ang*16%1)-.5)<.16)*(np.abs(((c.z*30)%1)-.5)<.30)); c.mix(k&br&(c.tarm<.20),'e0a83e',.92*(np.abs(((c.y*30)%1)-.5)<.17)*(np.abs(((c.tarm*36)%1)-.5)<.30)); g=k&(br&(c.tarm>.30)|(c.z<.45)); c.line(g,np.where(br,(np.abs(tour_bras(c))*.06)%.026-.013,(np.abs(lateral(c))*.07)%.028-.014),.0018,'8a90a0',.6)
    h=c.M('hakama'); u=lateral(c); c.mix(h,T('tissu2',.55),.65*st(.12,.03,np.abs(((u*7/np.pi)%1)-.5))*(c.z<.88)); s=c.M('soie'); v,w=np.where(br,c.tarm*15,c.z*15),np.where(br,tour_bras(c)*2.6,c.ang*5); f_=np.floor(v); r=np.hypot((w+.5*(f_%2))%1-.5,v-f_-.5); c.mix(s,T('tissu2',1.7),.65*st(.05,.02,np.abs(r-.28))); c.mix(s,T('tissu2',1.7),.65*st(.10,.05,r))
    r=np.hypot(c.x,c.z-1.295); a=np.arctan2(c.x,c.z-1.295); o=c.M('laque')&(c.y<0)&(r<.075); c.mix(o,T('tissu1'),st(.062,.058,r)); c.mix(o,'ecbc4a',st(.056,.053,r)*st(.047,.050,r)); q=np.abs(((a/(2*np.pi)*3+r*9)%1)-.5); c.mix(o,'ecbc4a',st(.043,.040,r)*st(.15,.11,q)*st(.006,.010,r))   # emblème : trois vagues
def brique(b,pid,c,h,w,side='C',ax=X,ay=Y,az=Z): b.loft(pid,[[V(c)+ax*h[0]*x+ay*h[1]*y+az*h[2]*z for x,y in((-1,-1),(1,-1),(1,1),(-1,1))] for z in(-1,1)],w,side)   # boite sans chanfrein : douze triangles
def spatiale(b):   # Juno et le Colonel Comete : combinaison d'un seul tenant, coques, module dorsal, bottes comprises
    P.buste_commun(b,'maille',[(1.02,.158,.123,-.005),(1.10,.162,.128,-.010),(1.20,.172,.131,-.009),(1.41,.200,.136,.008),(1.485,.182,.123,.016),(1.525,.124,.100,.012),(1.548,.0885,.0845,.004)],1.548)
    bas(b,'maille',[(.838,.106,.124,.003),(.785,.104,.119,.002),(.72,.099,.112,.0),(.62,.090,.103,-.002),(.565,.087,.100,-.004),(.52,.084,.097,-.005),(.47,.081,.094,.0),(.38,.080,.096,.005),(.27,.072,.087,.005),(.215,.058,.070,.004)],h=5)
    b.loft('coque',[ring((0,y,z),a,c,20,e=2.4,ph=.5) for z,a,c,y in((1.215,.172,.130,-.008),(1.212,.193,.152,-.009),(1.24,.202,.160,-.009),(1.33,.219,.172,-.004),(1.42,.226,.166,.008),(1.485,.202,.142,.016),(1.515,.168,.126,.014),(1.512,.140,.108,.013))],wT,caps=(0,0)); F=devant(b)
    b.loft('coque',[ring((0,.002,z),a,c,14) for z,a,c in((1.500,.124,.108),(1.512,.142,.130),(1.560,.134,.126),(1.584,.126,.120),(1.580,.108,.104),(1.540,.100,.096))],CH,caps=(0,0)); b.loft('bande',[ring((0,.002,z),a,c,14) for z,a,c in((1.524,.130,.118),(1.527,.1465,.1350),(1.546,.1435,.1330),(1.549,.128,.118))],CH,caps=(0,0))
    b.box('sombre',(0,-.186,1.335),(.074,.018,.042),CH,bev=.16); brique(b,'lueur',(-.020,-.204,1.346),(.040,.004,.018),CH); [b.ball(p,(.048,-.204,1.356-.024*i),.0085,CH,n=6,m=3) for i,p in enumerate(('bande','lueur'))]; brique(b,'bande',(-.004,-.203,1.310),(.056,.004,.005),CH); plaque(b,'bande',F,-.135,1.400,(.026,.004,.010),CH,.003)
    b.box('coque',(0,.205,1.330),(.128,.058,.140),CH,bev=.18); brique(b,'bande',(0,.262,1.415),(.084,.007,.018),CH); brique(b,'sombre',(0,.262,1.310),(.092,.007,.050),CH); [brique(b,'lueur',(x,.269,1.310),(.010,.004,.036),CH) for x in(-.055,0,.055)]; [b.loft('acier',[ring((.078*x,.200,z),r,r,5) for z,r in((1.135,.036),(1.155,.032),(1.200,.028))],CH) for x in(-1,1)]
    [b.tube('sombre',[(.112*x,.175,1.235),(.196*x,.070,1.180),(.178*x,-.090,1.195),(.088*x,-.172,1.290)],[(.012,.012)]*4,K.wT,n=4) for x in(-1,1)]
    b.belt('bande',1.046,.168,.135,h=.026,y=-.006,n=22,th=.011); brique(b,'acier',(0,-.155,1.046),(.032,.009,.024),HP); brique(b,'lueur',(0,-.165,1.046),(.016,.003,.006),HP); [b.box('coque',(.196*x,-.010,1.000),(.022,.046,.050),HP) for x in(-1,1)]
    bras_long(b,'maille',n=8); b.arm('coque',[(-.085,.062,.057),(-.060,.106,.101),(.0,.123,.117),(.060,.112,.106),(.058,.092,.087)],caps=(1,0),n=12); b.arm('bande',[(-.008,.112,.106),(-.006,.1285,.1225),(.016,.1275,.1215),(.018,.112,.106)],n=12); b.arm('coque',[(.110,.074,.069),(.114,.0930,.0875),(.205,.0850,.0785),(.209,.068,.062)],n=11); b.arm('coque',[(.325,.064,.056),(.329,.0810,.0725),(.440,.0715,.0630),(.444,.056,.048)],n=11); b.arm('bande',[(.446,.050,.042),(.448,.0680,.0595),(.488,.0650,.0560),(.490,.044,.036)],n=8); dos_main(b,'coque'); brique(b,'lueur',b.at(.385,0,-.0770),(.026,.012,.004),{'forearm.L':1},'B',ax=A,ay=U,az=S)
    jambe(b,'coque',[(.812,.094,.108,.002),(.808,.1160,.1310,.002),(.72,.1130,.1270,.0),(.640,.1030,.1160,-.001),(.636,.084,.096,-.001)]); jambe(b,'bande',[(.742,.100,.112,.0),(.740,.1195,.1335,.0),(.718,.1180,.1320,.0),(.716,.100,.112,.0)]); genouillere(b,'coque',.545,.111)
    jambe(b,'coque',[(.452,.076,.088,.002),(.448,.0930,.1060,.002),(.38,.0920,.1080,.006),(.27,.0840,.1000,.006),(.205,.0770,.0930,.005),(.201,.0690,.0830,.004)]); jambe(b,'bande',[(.420,.078,.092,.004),(.418,.0980,.1130,.004),(.398,.0980,.1130,.005),(.396,.078,.092,.005)])
    jambe(b,'coque',[(.236,.050,.060,.003),(.232,.0640,.0750,.003),(.18,.0610,.0740,.004),(.125,.0570,.0780,.004)]); b.shoe('coque','sombre',top=.150,k=1.06,heel=.042,toe=.268,tw=1.05,ankle=.054); f=lambda t,w,z0,z1:b.foot('',t,w,z0,z1); b.loft('bande',[f(.067,.0695,.020,.158),f(.095,.0715,.020,.149)],FT,'B',caps=(0,0))
def peindre_spatiale(c):
    m=c.M('maille'); c.tissu('maille',pli=.10); br=bras_(c); q=np.where(br,c.tarm*30,c.z*26); c.mix(m,'2a303c',.60*(np.abs((q%1)-.5)<.13)); c.nue('peau'); k=c.M('coque'); c.mix(k,T('tissu1',.93),.6); f=k&~br&(c.z>1.0); L=lambda m_,d,w=.0019:c.line(m_,d,w,T('tissu1',.45),.75); L(f&(c.y<0),c.ax-.112); L(f&(c.z<1.5),c.z-1.262); L(k&(c.z<.85),(np.abs(lateral(c))-1.571)*.1); L(k&(c.z<.40)&(c.z>.22),c.z-.300); L(k&(c.z<.12),le_pied(c)-.175); c.mix(c.M('bande'),T('tissu2',1.4),.25*st(.4,.95,c.nz)); c.mix(k&(np.abs(lateral(c)*.11)<.012)&(c.z<.70)&(c.z>.655)&(c.y<0),T('tissu2'))
CACHE=P.tours([(.270,.304,.272,.016,26),(.45,.282,.254,.010,26),(.64,.258,.226,.004,25),(.82,.238,.204,.003,24),(.95,.212,.180,.000,22),(1.045,.192,.158,-.006,20),(1.13,.189,.154,-.009,19),(1.23,.198,.156,-.008,20),(1.33,.217,.162,-.002,22),(1.42,.224,.159,.008,26),(1.49,.201,.132,.016,34),(1.545,.125,.108,.012,46)])
def cache_poussiere(b):   # le Cow-boy : long manteau a pelerine, chemise, jean, foulard
    bas(b,'jean',[(.838,.102,.120,.003),(.785,.099,.114,.001),(.72,.093,.106,.0),(.62,.082,.095,-.002),(.565,.080,.092,-.005),(.52,.078,.090,-.006),(.47,.075,.087,.0),(.38,.076,.092,.006),(.27,.073,.087,.006),(.17,.073,.087,.004),(.118,.075,.090,.004),(.122,.060,.075,.004)],h=7); P.ceinture(b,'cuir',.158,.123,-.006); disc(b,'laiton',(0,-.138,1.026),(0,-1,0),((0,.028),(.007,.028),(.011,.020)),wT,m=10)
    P.buste_commun(b,'chemise',RENTRE[:2]+TORSE+[(1.525,.120,.098,.012),(1.548,.088,.084,.004)],1.548); F=devant(b); boutonner(b,'laiton',F,0,(1.11,1.18,1.25,1.32,1.39),.0062)
    i=len(b.v); b.shell('manteau',CACHE,w=P.wM,n=23); P.fendre(b,i); aisance(b,i,.046); E=devant(b)
    arcs(b,'manteau',[(1.240,.236,.180,-.004,24,336),(1.330,.244,.184,.000,25,335),(1.420,.242,.176,.010,28,332),(1.495,.216,.146,.018,36,324),(1.545,.138,.120,.013,48,312)],0,0,n=17,w=lambda v:wT(v) if abs(v.x)<.17 else {'chest':.55,'clavicle.L' if v.x>0 else 'clavicle.R':.45},th=.007)   # pelerine
    arcs(b,'col',[(1.535,.122,.108,.012),(1.572,.114,.108,.012),(1.600,.120,.116,.016),(1.565,.152,.138,.020),(1.548,.156,.142,.020)],50,310,n=13,w={'chest':.8,'neck':.2},th=.006)
    for x in(-1,1): plaque(b,'manteau',E,.150*x,.945,(.046,.005,.016),wR,.003)
    b.loft('foulard',[ring((0,y,z),a,c,16) for z,a,c,y in((1.530,.096,.094,.004),(1.548,.108,.110,.002),(1.572,.104,.109,-.002),(1.592,.090,.095,-.008),(1.590,.075,.080,-.009))],{'chest':.55,'neck':.45},caps=(0,0)); b.loft('foulard',[[V((x_*l,y0-o-.004*abs(x_),z)) for x_ in(-1,0,1)]+[V((x_*l,y0-o+.010,z)) for x_ in(1,0,-1)] for l,y0,o,z in((.088,-.108,.004,1.548),(.066,-.128,.010,1.500),(.036,-.138,.012,1.452),(.004,-.142,.012,1.412))],CH)
    b.arm('manteau',[(-.075,.056,.051),(-.040,.096,.091),(.02,.106,.101),(.10,.097,.091),(.20,.086,.080),(.30,.082,.074),(.42,.080,.071),(.470,.080,.071),(.468,.064,.055)],caps=(1,0),n=12); b.arm('col',[(.402,.070,.062),(.404,.0865,.0775),(.424,.0865,.0775),(.426,.070,.062)],n=12); b.arm('chemise',[(.450,.044,.037),(.452,.0575,.0495),(.490,.0545,.0465),(.492,.041,.034)]); avant_bras(b,.44)
def peindre_cache_poussiere(c):
    c.tissu('manteau','chemise','foulard','jean','col',pli=.22); c.nue('peau'); m=c.M('manteau'); br=bras_(c); f=m&~br; c.mix(m,T('tissu1',.72),.50*st(.50,.78,c.n1)); c.mix(m&(c.z<.62),T('tissu1',.60),.55*st(.62,.30,c.z+.10*c.n2)); c.line(f&(c.z<1.24)&(c.y>0),c.x,.0022,T('tissu1',.5),.8); c.line(f&(c.z<.40),c.z-.292,.0020,T('tissu1',.5),.8); c.line(f&(c.z<1.42),c.z-1.256,.0018,T('tissu1',.5),.8); c.line(m&br,c.tarm-.452,.0018,T('tissu1',.5),.7)
    j=c.M('jean'); c.mix(j,'5c7ca8',.45*st(.35,1,-c.ny)*st(.92,.80,c.z)*st(.36,.60,c.z)); c.mix(j,'26344e',.35*st(.5,.8,c.n1)); a=np.abs(np.abs(lateral(c))-1.571)*.09; c.line(j&(c.z<.9),a-.004,.0014,'c08a48',.7); c.line(j&(c.z<.20),c.z-.150-.040*st(.05,-.07,c.y),.0014,'c08a48',.7); s=c.M('chemise'); c.stripes(s&~br&(c.z<1.545),c.ang*18,.10,T('tissu2',.5),.45); c.line(s&~br&(c.y<0),c.x-.016,.0013,T('tissu2',.55),.8)
    k=c.M('foulard'); u,v=c.x*34,c.z*34; g=np.hypot((u+.5*(np.floor(v)%2))%1-.5,v%1-.5); c.mix(k,'f2e8d6',.9*st(.17,.12,g)); c.mix(c.M('col'),T('tissu1',.55),.7)

def au_jour(peindre):
    """ce que la jupe ou la cuisse cache au repos, et montre genou plie, garde sa couleur"""
    def f(c):
        peindre(c)
        if 'dessous' in c.pids: c.tissu('dessous',pli=.12); c.hd|=c.M('dessous')
        c.hd|=c.M('coque','plate')&(c.z>.43)&(c.z<.66)
    f.canaux=peindre.canaux; return f
PIECES={**JAMBES_,
 'tenue-gothique-corset':tenue(gothique_corset,peindre_gothique_corset,'Robe à corset','monica',('2f2b38','7a1f34'),dict(chemise=C1,jupe=C1,corset=CUIR2,dentelle=(T('tissu1',1.75),'cloth'),cuir=('1a181e','leather'),argent=ARGENT,camee=('efe6da','plain'),fond=FOND,dessous=DESSOUS,peau=PEAU),jambes=True),
 'tenue-gothique-longue':tenue(gothique_longue,peindre_gothique_longue,'Robe longue gothique','melisande',('3a2148','8c2a3e'),dict(robe=C1,soie=C2,dentelle=(T('tissu1',.8),'cloth'),cuir=('1c181e','leather'),argent=ARGENT,fond=FOND,dessous=DESSOUS,peau=PEAU),jambes=True),
 'tenue-gothique-manteau':tenue(gothique_manteau,peindre_gothique_manteau,'Long manteau à boucles','nyx',('26232c','e6e0d6'),dict(manteau=C1,pant=(T('tissu1',.72),'cloth'),chemise=C2,cuir=('17151a','leather'),argent=ARGENT,peau=PEAU)),
 'tenue-ecole-marin':tenue(ecole_marin,peindre_ecole_marin,'Uniforme à col marin','monica',('22335c','a82a34'),dict(vareuse=('f2efe8','cloth'),plastron=('f2efe8','cloth'),col=C1,jupe=C1,foulard=C2,fond=(T('tissu1',.66),'cloth'),dessous=DESSOUS,peau=PEAU),jambes=True,sage=True),
 'tenue-ecole-blazer':tenue(ecole_blazer,peindre_ecole_blazer,'Blazer et jupe plissée','lucienne',('263350','8c2f38'),dict(blazer=C1,revers=C1,chemise=BLANC,cravate=C2,jupe=C2,ecusson=C2,blason=OR,laiton=LAITON,fond=(T('tissu2',.66),'cloth'),dessous=DESSOUS2,peau=PEAU),jambes=True,sage=True,uvk=dict(ecusson=1.4,blason=1.4)),
 'tenue-ecole-pantalon':tenue(ecole_pantalon,peindre_ecole_pantalon,'Blazer et pantalon','marlow',('7a2a34','6c717c'),dict(blazer=C1,revers=C1,chemise=BLANC,cravate=C2,gilet=C2,pant=C2,ecusson=C2,blason=OR,laiton=LAITON,corne=('2a2220','plain'),peau=PEAU),sage=True,uvk=dict(ecusson=1.4,blason=1.4)),
 'tenue-annees30':tenue(annees30,peindre_annees30,'Robe de soirée 1930','dahlia',('0f7a5c','e4bc5c'),dict(robe=C1,drape=C1,gant=('f2e8d6','cloth'),or_=(t2,'metal'),gemme=('19b487','plain'),perle=('f4eee4','plain'),fond=FOND,dessous=DESSOUS,peau=PEAU),jambes=True),
 'tenue-saloon':tenue(saloon,peindre_saloon,'Robe de saloon','cowboy',('a02338','e8b84c'),dict(corsage=C1,jupe=C1,volant=C2,ruban=('1c181c','cloth'),dentelle=('2a242a','cloth'),gant=('211c22','cloth'),laiton=LAITON,fond=FOND,dessous=DESSOUS,peau=PEAU),jambes=True),
 'tenue-princesse':tenue(princesse,peindre_princesse,'Robe de cour à traîne','gontran',('3a5ab0','f0e4c8'),dict(corsage=C1,jupe=C1,ballon=C1,dentelle=('f6f0e2','cloth'),or_=OR,gemme=('c2283a','plain'),fond=FOND2,dessous=DESSOUS,peau=PEAU),jambes=True),
 'tenue-annees60':tenue(annees60,peindre_annees60,'Robe trapèze 1960','sunny',('e8862c','7a2c5a'),dict(robe=C1,col=('f6efe0','cloth'),bouton=(t2,'plain'),fond=FOND,dessous=DESSOUS,peau=PEAU),jambes=True),
 'tenue-chevalier':tenue(chevalier,peindre_chevalier,'Armure de chevalier','gontran',('3a5ab0','f0e6cc'),dict(plate=('a2adbe','metal'),mailles=('5a6070','metal'),tabard=C1,cuir=('5e3a20','leather'),laiton=OR,semelle=('17161a','plain'),peau=PEAU),couvre=['chaussures']),
 'tenue-samourai':tenue(samourai,peindre_samourai,'Armure de samouraï','goro',('8a1f2a','2c3a5a'),dict(laque=(t1,'metal'),fer=('2c2a33','metal'),soie=C2,hakama=C2,ceinture=('d8c8a0','cloth'),lacet=('e0a83e','cloth'),peau=PEAU)),
 'tenue-spatiale':tenue(spatiale,peindre_spatiale,'Combinaison spatiale','juno',('eef0f4','f08a28'),dict(maille=('5a6274','cloth'),coque=(t1,'plain'),bande=(t2,'plain'),sombre=('22262f','plain'),lueur=('38e4ff','glow'),acier=ACIER,peau=PEAU),couvre=['chaussures'],uvk=dict(lueur=.8)),
 'tenue-cache-poussiere':tenue(cache_poussiere,peindre_cache_poussiere,'Cache-poussière','cowboy',('9a7a54','d8cdb4'),dict(manteau=C1,col=C1,chemise=C2,jean=('3c5882','cloth'),cuir=('4a2c1a','leather'),foulard=('a83228','cloth'),laiton=LAITON,peau=PEAU)),
}
if __name__=='__main__':
    P.PIECES={**HM,**PIECES}
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []) or list(PIECES): P.ranger({n:P.fabriquer(n)},list(PIECES))
