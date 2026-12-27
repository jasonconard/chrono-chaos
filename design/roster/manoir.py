"""Les morts-vivants de la Villa Sepulcre : ce que les six partagent (plaies cousues, bouches, accessoires).
Chaque accessoire est une fonction nommee, posee sur la tete ou le corps commun : chars/ et le createur (parts_manoir.py) s'en servent tous les deux.
Couleurs : une chaine, ou T('tissu1',...) dans le createur."""
from tetes import *

# ================= peinture =================
def couture(c,m,u,v,P,w=.0010,pas=.0075,l=.0050,fil='2e1a1e',plaie='7a4650',a=1.):
    """plaie recousue le long de la ligne brisee P, dans les coordonnees (u,v) : bord rougi, trait, points en travers"""
    best=np.full(len(u),9.); arc_=np.zeros(len(u)); s=0
    for (a0,b0),(a1,b1) in zip(P,P[1:]):
        L=math.hypot(a1-a0,b1-b0); dx,dy=(a1-a0)/L,(b1-b0)/L; t=np.clip((u-a0)*dx+(v-b0)*dy,0,L); d=np.hypot(u-a0-dx*t,v-b0-dy*t); k=d<best; best=np.where(k,d,best); arc_=np.where(k,s+t,arc_); s+=L
    c.mix(m,plaie,.55*a*st(w*5.5,w,best)); c.mix(m,fil,a*st(w*1.4,w*.6,best)); q=np.abs((arc_/pas)%1-.5)*pas; c.mix(m,fil,a*st(l*1.1,l*.9,best)*st(w*1.2,w*.5,q))
def cernes(c,F,X_,Z_,A_,fv,col='5a4a5c',a=.7):
    """orbites creuses, tempes et joues enfoncees"""
    g=lambda u,v:np.exp(-u*u-v*v); c.mix(fv,col,a*g((A_-F.ox)/.027,(Z_-F.oz+.004)/.017)*(1-g((A_-F.ox)/.019,(Z_-F.oz)/.0085))); c.mix(fv,col,a*.45*g((A_-.052)/.012,(Z_-1.690)/.018))
def yeux(c,F,X_,Z_,A_,fv,blanc='e9e6c8',pupille='2a2c20',r=(.0030,.0030),anneau='8f9a78',cote=(-1,1)):
    """yeux vides : blanc jauni sans iris, petite pupille ; un rayon par oeil (droit, gauche)"""
    dx=A_-F.ox; ex=dx/F.ow; ez=Z_-F.oz; w=np.abs(ex)<1; hi=F.haut(ex); lo=F.bas(ex); E=lambda d,k=.00045:st(k,-k,d)
    ins=E(ez-hi+.0010)*E(lo-ez+.0004)*w; c.mix(fv,blanc,ins); c.mix(fv,'8a7f86',ins*.5*st(.0050,.0,hi-ez))
    for s in cote:
        q=np.hypot(dx+.001,ez+.001); R=r[0 if s<0 else 1]; k=ins*(np.sign(X_)==s); c.mix(fv,anneau,k*E(q-R*2.1,.0008)*.55); c.mix(fv,pupille,k*E(q-R))
def gueule(c,F,X_,Z_,A_,fv,w=.026,h=.0085,travers=0,dents='e2d8b0',trous=(2,),n=7,fond='22100f',gencive='6a3a40'):
    """bouche entrouverte sur de vilaines dents ; travers : la bouche penche ; trous : dents qui manquent"""
    zz=Z_-F.mz-travers*X_-1.6*X_**2; k=np.sqrt(np.clip(1-(X_/w)**2,0,1)); H=h*k; E=lambda d,q=.0005:st(q,-q,d); ins=E(np.abs(zz)-H)*(np.abs(X_)<w); c.mix(fv,gencive,E(np.abs(zz)-H-.0022)*(np.abs(X_)<w*1.06)*.8); c.mix(fv,fond,ins)
    u=(X_/w+1)*.5*n; i=np.floor(u); f=u-i; q=np.ones(len(X_),bool)
    for t in trous: q&=i!=t
    j=np.sin(i*7.3)*.5+.5; c.mix(fv,dents,ins*q*st(.05,.14,f)*st(.95,.86,f)*(zz>H*(.05+.45*j))); u=(X_/w+1)*.5*(n-1)+.4; i=np.floor(u); f=u-i; j=np.sin(i*5.1+2)*.5+.5; c.mix(fv,dents,.92*ins*(i!=n-3)*st(.06,.16,f)*st(.94,.84,f)*(zz<-H*(.10+.5*j)))
def nuages(c,m,u,v,nuage,lune,k=1.):
    """tissu d'enfant : nuages et croissants de lune en quinconce ; u et v en motifs (u entier sur un tour), k : largeur d'un motif sur sa hauteur"""
    r=np.floor(v); q=u+.5*(r%2); i=np.floor(q); x=(q-i-.5)*k; y=v-r-.5; un=(i+r)%2<.5; R=lambda a,b,d:np.hypot(x-a,y-b)-d
    n=np.maximum(np.minimum.reduce([R(-.19,-.06,.12),R(-.03,.05,.17),R(.16,-.03,.13)]),-.13-y); l=np.maximum(R(0,0,.21),-R(.11,.06,.18))
    c.mix(m&un,nuage,.95*st(.03,.0,n)); c.mix(m&~un,lune,.95*st(.03,.0,l))
def moisi(c,m,col,a=.5,f=26,g=3,s=(.52,.74)): c.mix(m,col,a*st(s[0],s[1],noise(c.pos,f,g)))
def crasse(c,*n,z0=.05,z1=.75,col='4a3c2c',a=.55):
    """terre de la tombe : le bas des vetements en est couvert, par plaques"""
    m=c.M(*n); q=noise(c.pos,22,31); c.mix(m,col,a*st(z1,z0,c.z+.35*(q-.5))*(.45+.55*st(.35,.65,q)))
def dechire(rows,k=.035,g=5):
    """bord du bas en lambeaux, pour shell(dz=...) et jupe()"""
    return lambda i,j,n:(k*((j*g%7)/6-.35) if i==0 else k*.35*((j*g%7)/6-.35) if i==1 else 0)
def jupe(b,pid,rows,n=22,k=.04,w=None,g=3,e=2.0,wav=.03,double=None):
    """jupe au bas dechire : rows (z,a,b,y) de haut en bas ; double : doublure sombre"""
    R=[]
    for i,(z,a,c,y) in enumerate(rows):
        f=(i/(len(rows)-1))**2; r=[]
        for j in range(n): t=2*math.pi*j/n; h=1+wav*f*(1 if j%2 else -1); r.append(V((a*h*sp(math.sin(t),e),y-c*h*sp(math.cos(t),e),z+(k*((j*g%7)/6-.4) if i==len(rows)-1 else 0))))
        R.append(r)
    b.loft(pid,R,w or b.K.wS,caps=(0,0))
    if double:
        q=[[V((p.x*.93,p.y*.93,p.z+.003)) for p in R[-1]],[V((p.x*.86,p.y*.86,p.z+.10)) for p in R[-1]],[V((p.x*.30,p.y*.30,p.z+.13)) for p in R[-1]]]; b.loft(double,[R[-1]]+q,w or b.K.wS,caps=(0,1))
def garder(b,i0,cote):
    """ne garde d'un objet pose des deux cotes (faces a partir de i0) que le cote voulu : +1 gauche, -1 droite"""
    K=[k for k in range(len(b.f)) if k<i0 or cote*sum(b.v[i][0] for i in b.f[k])>0]; b.f[:]=[b.f[k] for k in K]; b.p[:]=[b.p[k] for k in K]
def dehors(b,i0,c=(0,0,0)):
    """retourne les faces ajoutees depuis i0 si, dans l'ensemble, elles regardent vers le centre c"""
    d=0
    for f in b.f[i0:]: p=[V(b.v[j]) for j in f]; q=sum(p,V())/len(p); d+=(p[1]-p[0]).cross(p[2]-p[0]).dot(q-V((c[0],c[1],q.z)))
    if d<0: b.f[i0:]=[f[::-1] for f in b.f[i0:]]
def barbe_moussue(b,F,pid='sourcil',L=((1.712,.004,86),(1.690,.010,82),(1.664,.016,76),(1.640,.024,70),(1.612,.026,60),(1.585,.018,44),(1.562,.004,22)),n=17,menton=1.643):
    """barbe en collier, qui laisse la bouche libre"""
    R=[]
    for k,(z,d,g) in enumerate(L):
        r=[]
        for j in range(n):
            u=-1+2*j/(n-1); t=math.radians(g*u); f,a,_=F.tour(max(z,1.640)); x=(a+d)*sp(math.sin(t),2.3)*(1 if z>1.63 else .92); m=sst(.046,.028,abs(x)); q=lerp(z,min(z,menton-.004*k),m)-(.010 if j%2 else 0)*(z<1.60)
            f,a,_=F.tour(max(q,1.625)); r.append(V((x,HY-(f+d+(.006 if j%2 else 0))*sp(math.cos(t),2.3)-(.008 if z<1.63 else 0),q)))
        R.append(r)
    i=len(b.f); b.loft(pid,R,HD,caps=(0,0),closed=False); dehors(b,i,(0,HY,0))
def grandi(b,i0,c,k):
    c=V(c)
    for i in range(i0,len(b.v)): b.v[i]=tuple(c+(V(b.v[i])-c)*k)
def pencher(b,i0,R_,d=(0,0,0),z=1.83):
    p0=V((0,HY,z))
    for i in range(i0,len(b.v)): b.v[i]=tuple(R_@(V(b.v[i])-p0)+p0+V(d))

# ================= tetes : coiffes =================
def coiffe(b,tissu='coiffe',noeud='coiffe',recul=0,lien=False):
    """coiffe amidonnee de gouvernante : diademe plisse, deux rubans derriere ; recul : ce que le noeud perd quand il n'y a pas de chignon ; lien : bandeau qui le rejoint"""
    n=19; R=[]
    for z,e,h in((0,.012,0),(.004,.020,0),(.030,.022,.004),(.062,.030,.012),(.064,.022,.012)):
        r=[]
        for j in range(n):
            t=math.radians(-98+196*j/(n-1)); k=math.cos(t*.86); w=(.010 if j%2 else -.004)*(z>.05); q=e*(.25+.75*k); r.append(V((( .0885+q)*math.sin(t),HY+.030-(.098+q*.6)*math.cos(t)*.80-h*k,1.858+(z+w)*max(.10,k)-.030*(1-k))))
        R.append(r)
    b.loft(tissu,R+[R[0]],HD,caps=(0,0),closed=False)
    if lien:   # un noeud court : de longs rubans traverseraient un chignon bas ou des cheveux longs
        for s in(-1,1): b.tube(noeud,[(s*.006,HY+.128-recul,1.853),(s*.030,HY+.138-recul,1.866),(s*.058,HY+.126-recul,1.866),(s*.064,HY+.120-recul,1.850)],[(.005,.006),(.007,.018),(.007,.022),(.004,.015)],HD,n=6,up=Z,e=3)
    else:
        for s in(-1,1): b.tube(noeud,[(s*.012,HY+.128-recul,1.850),(s*.030,HY+.150-recul,1.800),(s*.036,HY+.146-recul,1.725),(s*.050,HY+.150-recul*.6,1.660)],[(.012,.004),(.020,.004),(.022,.004),(.026,.003)],HD,n=6,up=X,e=3)
    b.ball(noeud,(0,HY+.124-recul,1.852),.018,HD,n=8,m=4,sq=(1.3,.7,1))
    if lien: b.tube(noeud,lisse([(-.094,HY+.022,1.838),(-.088,HY+.060,1.846),(-.050,HY+.104,1.852),(0,HY+.122-recul*.3,1.853),(.050,HY+.104,1.852),(.088,HY+.060,1.846),(.094,HY+.022,1.838)],13),[(.004,.010)]*13,HD,n=4,up=Z,e=4)
def paille(b,pid='paille',galon='galon',trou=True):
    """chapeau de paille defonce : bord mou et mordu, calotte crevee d'ou sort un geranium"""
    n=26; c=V((0,HY+.004,1.826)); H=[]
    for a,q,z,k in((.094,.114,.004,0),(.140,.158,-.006,.4),(.186,.204,-.020,1),(.188,.206,-.013,1),(.140,.158,.004,.4),(.098,.118,.018,0)):
        r=[]
        for j in range(n): t=2*math.pi*j/n; m=1-(.20*(j in(4,5))+.10*(j in(3,6,19)))*k; r.append(c+V((a*m*math.sin(t),-q*m*math.cos(t),z+k*(.016*math.sin(3*t+.6)-.012*math.cos(t)))))
        H.append(r)
    b.loft(pid,H,HD,caps=(0,0)); cr=lambda a,q,z:[c+V((a*sp(math.sin(t),2.1),-q*sp(math.cos(t),2.1),z+(.010*math.sin(5*t) if z>.09 else 0))) for t in(2*math.pi*i/18 for i in range(18))]
    b.loft(pid,[cr(.099,.119,.010),cr(.097,.115,.070),cr(.082,.098,.104),cr(.044,.052,.116),cr(.034,.040,.104),cr(.030,.036,.080)],HD,caps=(0,1)); b.loft(galon,[cr(.092,.112,.012),cr(.1015,.1215,.014),cr(.1005,.1200,.040),cr(.090,.110,.042)],HD,caps=(0,0))
def geranium(b,p=(0,HY+.004,1.905),tige='tige',fleur='fleur',feuille='feuille',k=1.0,w=HD,m0=5):
    p=V(p)
    for i,(dx,dy,h,f) in enumerate(((0,0,.105,1),(.030,.012,.070,1),(-.030,-.006,.078,0))):
        q=p+V((dx,dy,h))*k; b.tube(tige,[p,p+V((dx*.4,dy*.4,h*.6))*k,q],[(.0045*k,.0045*k)]*3,w,n=5,up=X)
        if f:
            for j in range(m0+1): t=2*math.pi*j/m0; r=.017*k*(j<m0); b.ball(fleur,q+V((r*math.cos(t),r*math.sin(t),.006*k*(j==m0))),.0135*k,w,n=6,m=3)
    for x,y,z,s in((-.034,-.006,.080,1),(.036,-.020,.030,.8),(-.030,.026,.028,.8),(.012,.034,.050,.7)):
        c=p+V((x,y,z))*k; n=V((x,y,.03)).normalized(); u=n.cross(Z).normalized(); v=u.cross(n); b.plate(feuille,[c+(u*math.cos(t)+v*math.sin(t))*.024*k*s*(1 if i%2 else .78) for i,t in enumerate(2*math.pi*i/8 for i in range(8))],.004*k,n,w)
def passoire(b,acier='acier'):
    """passoire renversee, portee en casque : calotte, rebord, deux anses, trois pieds"""
    n=20; c=V((0,HY+.004,1.822)); r=lambda a,q,z:[c+V((a*math.sin(t),-q*math.cos(t),z)) for t in(2*math.pi*i/n for i in range(n))]
    b.loft(acier,[r(.104,.124,.0),r(.122,.142,-.004),r(.124,.144,.006),r(.111,.131,.012),r(.108,.127,.050),r(.094,.110,.088),r(.064,.075,.112),r(.030,.035,.120)],HD,caps=(0,1))
    for s in(-1,1): b.tube(acier,lisse([c+V((s*.112,-.034,.016)),c+V((s*.146,-.026,.020)),c+V((s*.152,0,.022)),c+V((s*.146,.026,.020)),c+V((s*.112,.034,.016))],8),[(.0055,.0055)]*8,HD,n=5,up=Z)
    for i in range(3): t=2*math.pi*(i+.5)/3; b.ball(acier,c+V((.046*math.sin(t),-.052*math.cos(t),.122)),.0095,HD,n=6,m=4,sq=(1,1,1.2))
def trous(c,m,x,y,z,col='2a2c30'):
    """trous d'une passoire, en quinconce"""
    t=np.arctan2(x,-(y-HY-.004)); r=np.floor((z-1.835)/.0150); v=((z-1.835)/.0150)%1-.5; N_=np.maximum(6,22-r*2.3).round(); u=((t/(2*np.pi)*N_+.5*(r%2))%1-.5); d=np.hypot(u*np.hypot(x,y-HY)*2*np.pi/N_,v*.0150); c.mix(m&(z>1.838)&(z<1.930),col,.95*st(.0044,.0034,d))
def lunettes_labo(b,cercle='cercle',verre='verre',sangle='sangle',z=1.758,o=0.0,rx=0,k=1.0):
    """grosses lunettes rondes de laboratoire ; z et rx les remontent sur le front"""
    i0=len(b.v); Q=[]
    for s in(-1,1):
        c=fc(.037*s,.094+o,1.752); n=V((.16*s,-1,.02)).normalized(); u=n.cross(Z).normalized(); v=u.cross(n); g=lambda r,d:[c+n*d+(u*math.cos(t)+v*math.sin(t))*r*k for t in(2*math.pi*i/14 for i in range(14))]
        b.loft(cercle,[g(.031,-.022),g(.034,-.004),g(.034,.016),g(.029,.018),g(.0275,.010)],HD,caps=(0,0)); b.loft(verre,[g(.0285,.009),g(.020,.013),g(.006,.015)],HD,caps=(0,1))
    b.tube(cercle,[fc(-.010,.110+o,1.754),fc(.010,.110+o,1.754)],[(.007,.009)]*2,HD,n=6)
    for s in(-1,1): b.tube(sangle,[fc(.064*s,.086+o,1.752),fc(.092*s,.030,1.754),fc(.0965*s,-.040,1.758),fc(.070*s,-.094,1.762),fc(0,-.112,1.764)],[(.004,.011)]*5,HD,n=4,up=Z,e=5)
    pencher(b,i0,Rx(rx),(0,0,z-1.758),1.758)
def ombrelle(b,p,d,toile='ombrelle',bois='pique',k=1.0,w=HD):
    """ombrelle a cocktail en papier, plantee"""
    p=V(p); d=V(d).normalized(); u=d.cross(X).normalized(); v=d.cross(u); b.tube(bois,[p,p+d*.112*k],[(.0030*k,.0030*k)]*2,w,n=5,up=X); n=16; r=lambda a,h:[p+d*h*k+(u*math.cos(t)+v*math.sin(t))*a*k*(1 if i%2 else .93) for i,t in enumerate(2*math.pi*i/n for i in range(n))]; b.loft(toile,[r(.060,.066),r(.062,.069),r(.034,.093),r(.003,.106)],w,caps=(0,1)); b.loft(toile,[r(.060,.066),r(.030,.086),r(.004,.094)],w,caps=(0,1))
def olive(b,p,d,vert='olive',rouge='piment',bois='pique',k=1.0,w=CH):
    p=V(p); d=V(d).normalized(); b.tube(bois,[p-d*.060*k,p+d*.066*k],[(.0026*k,.0026*k)]*2,w,n=5,up=X)
    for o in(-.018,.022): b.ball(vert,p+d*o*k,.0165*k,w,n=8,m=5,sq=(1,1,1)); b.ball(rouge,p+d*(o+.017)*k,.0062*k,w,n=6,m=3)
CHAMP=[(0,.30),(.42,.24),(.72,.27)]   # pied d'un champignon : (hauteur, rayon), en part du chapeau
def champignon(b,p,d,r,h,chapeau='chapeau',lame='lame',pied='pied',w=CH,n=10,m=1.0):
    """champignon plante en p, dans la direction d ; r rayon du chapeau, h hauteur"""
    p=V(p); d=V(d).normalized(); u=(d.cross(Y) if abs(d.y)<.9 else d.cross(X)).normalized(); v=d.cross(u); g=lambda a,q:[p+d*h*q+(u*math.cos(t)+v*math.sin(t))*r*a for t in(2*math.pi*i/n for i in range(n))]
    b.loft(pied,[g(a,q) for q,a in CHAMP],w,caps=(0,0)); b.loft(lame,[g(.27,.70),g(.90,.62)],w,caps=(0,0)); b.loft(chapeau,[g(.90,.62),g(1.0,.66),g(.93,.80),g(.66,.95*m),g(.30,1.03*m)],w,caps=(0,1))

# ================= corps : accessoires =================
def trousseau(b,p,w,anneau='laiton',cle='laiton',k=1.0,n=(0,-1,0)):
    """anneau de cles pendu a la ceinture"""
    p=V(p); n=V(n).normalized(); u=n.cross(Z).normalized(); v=u.cross(n); c=p-v*.030*k; T_=[c+(u*math.cos(t)+v*math.sin(t))*.030*k for t in(2*math.pi*i/12 for i in range(13))]; b.tube(anneau,T_,[(.0036*k,.0036*k)]*13,w,n=4,up=n)
    for a,l in((-.62,.082),(-.18,.096),(.22,.088),(.66,.074)):
        d=(V((0,0,0))-v*math.cos(a)+u*math.sin(a)).normalized(); s=d.cross(n).normalized(); q=c+d*.030*k+n*.004*(1+a); b.tube(cle,[q,q+d*l*k],[(.0036*k,.0036*k)]*2,w,n=4,up=n); b.ball(cle,q+d*.006*k,.0115*k,w,n=8,m=3,sq=(1,.45,1)); b.box(cle,q+d*(l-.014)*k+s*.009*k,(.009*k,.0030*k,.009*k),w,ax=s,ay=n,az=d)
def plumeau(b,p,d,w,manche='manche',plume='plume',k=1.0):
    p=V(p); d=V(d).normalized(); u=d.cross(Y).normalized(); v=d.cross(u); b.tube(manche,[p,p+d*.20*k],[(.0085*k,.0085*k),(.0075*k,.0075*k)],w,n=6,up=Y); n=14
    b.loft(plume,[[p+d*(h+(.018 if j%2 else 0)*(h>.24))*k+(u*math.cos(t)+v*math.sin(t))*r*k*(1.12 if j%2 else .86) for j,t in enumerate(2*math.pi*i/n for i in range(n))] for h,r in((.185,.014),(.215,.050),(.270,.066),(.325,.052),(.352,.018))],w)
def louche(b,p,d,w,acier='acier',k=1.0):
    p=V(p); d=V(d).normalized(); u=d.cross(Y).normalized(); b.tube(acier,[p,p+d*.24*k],[(.0060*k,.0060*k)]*2,w,n=5,up=Y); b.ball(acier,p+d*.262*k+u*.020*k,.040*k,w,n=10,m=5,sq=(1,1,.8))
def saucisses(b,P,w,pid='saucisse',r=.021,n=7):
    """chapelet : P = points de la courbe, une saucisse entre deux points"""
    for a,c in zip(P,P[1:]):
        a,c=V(a),V(c); d=(c-a); b.tube(pid,[a+d*.02,a+d*.16,a+d*.5+Z*-.004,a+d*.84,a+d*.98],[(r*.25,r*.25),(r*.9,r*.9),(r*1.05,r*1.05),(r*.9,r*.9),(r*.25,r*.25)],w,n=n,up=Y)
def noeud_pap(b,c,pid='noeud',w=CH,k=1.0,defait=0.0):
    """noeud papillon ; defait : il pend d'un cote"""
    c=V(c)
    for s in(-1,1): z=-defait*.030*(s>0); b.loft(pid,[[c+V((s*x*k,-.004+y_*k,(h_*h+z*x/.05)*k)) for y_,h_ in((-t,-1),(-t,1),(t,1),(t,-1))] for x,h,t in((.004,.008,.006),(.028,.022,.010),(.052,.027,.006),(.055,.024,.003))],w)
    b.box(pid,c+V((0,-.006*k,0)),(.0095*k,.009*k,.011*k),w)
def bras_geant(b,peau='mutant',ongle='ongle',cote='L',t0=-.06,k=1.0,main=1.85,n=14):
    """bras de mutant : epaule en bosse, avant-bras enorme, main en battoir aux ongles sales. Memes os que l'autre bras"""
    b.arm(peau,[(t,a*k,c*k) for t,a,c in((t0,.070,.066),(-.02,.128,.122),(.05,.150,.142),(.12,.142,.132),(.20,.118,.110),(.265,.116,.108),(.33,.150,.136),(.40,.158,.142),(.46,.132,.118),(.505,.098,.088),(.53,.086,.076))],cote,n=n,caps=(1,1))
    h0=b.K.hand; b.K.hand=main*k
    try:
        b.hand(peau,cote,fat=1.08)
        for u,m in((.018,1.),(-.010,1.),(-.037,.90)): b.ball(ongle,b.h(.133*m,u,.046),.0125*main*k,HN,cote,n=6,m=4,sq=(1,.8,1.2))
    finally: b.K.hand=h0
def veines(c,m,u,v,col='5d4a78',a=.55): 
    n=noise(np.stack([u,v,u*0],1),13,21); c.mix(m,col,a*st(.030,.006,np.abs(n-.5)))
