"""Karaoke-cho : ce que Jun, Reiko, Maitre Wasabi et Ponpon partagent avec le createur (parts_nuit_homme.py, parts_tete.py).
Chaque accessoire est une fonction nommee, posee sur la tete ou le corps commun, comme dans manoir.py et menagerie.py.
Les textes japonais sont ecrits avec les polices Hiragino du Mac, par ImageMagick (magick)."""
from menagerie import *
import glob,subprocess,unicodedata

# ================= ecrire en japonais =================
_POLICE={}; _MOTS={}
def police(q):
    """W8 : gras ; W6 : moins gras ; rond : arrondi"""
    if q not in _POLICE: _POLICE[q]=next(f for f in glob.glob('/System/Library/Fonts/*.ttc') if (lambda n:n.endswith('ProN W4.ttc') and '丸' in n if q=='rond' else n.endswith(q+'.ttc') and '角' in n)(unicodedata.normalize('NFC',f)))
    return _POLICE[q]
def mot(t,gras='W8',vertical=False):
    """le mot en une grille de 0 a 1, au plus juste ; vertical : une lettre sous l'autre"""
    k=(t,gras,vertical)
    if k not in _MOTS:
        p=subprocess.run(['magick','-background','black','-fill','white','-font',police(gras),'-pointsize','96','-gravity','center','-interline-spacing','-12','label:'+('\n'.join(t) if vertical else t),'-trim','+repage','-depth','8','pgm:-'],capture_output=True,check=True).stdout
        _,d,_,r=p.split(b'\n',3); w,h=map(int,d.split()); _MOTS[k]=np.frombuffer(r,'u1',w*h).reshape(h,w)/255
    return _MOTS[k]
def ecrit(c,m,u,v,t,h,col,a=1.,gras='W8',vertical=False,large=None):
    """t centre en (0,0) : u vers la droite du lecteur, v vers le haut (m) ; h hauteur du mot, large sa largeur si on la force"""
    G=mot(t,gras,vertical); H,W=G.shape; l=large or h*W/H; x=(u/l+.5)*W-.5; y=(.5-v/h)*H-.5; ok=m&(x>-1)&(x<W)&(y>-1)&(y<H); P=np.pad(G,1); x=np.clip(x+1,0,W+.999); y=np.clip(y+1,0,H+.999); i,j=x.astype(int),y.astype(int); f,g=x-i,y-j
    r=P[j,i]*(1-f)*(1-g)+P[j,i+1]*f*(1-g)+P[j+1,i]*(1-f)*g+P[j+1,i+1]*f*g; c.mix(ok,col,a*st(.30,.62,r))
def plan(c,q):
    """coordonnees (a droite du lecteur, vers le haut) sur une plaque : q=(centre, u, v)"""
    p,u,v=(np.array(tuple(k)) for k in q); d=c.pos-p; return d@u,d@v
def face_(n,roule=0):
    """repere d'une plaque qui regarde n : u a droite du lecteur, v en haut ; roule : penchee (degres)"""
    n=V(n).normalized(); u=n.cross(Z).normalized(); u=-u if u.dot(X)*(-n.y or 1)<0 else u; v=n.cross(u).normalized(); v=v if v.z>0 else -v; a=math.radians(roule); return u*math.cos(a)+v*math.sin(a),n,v*math.cos(a)-u*math.sin(a)

def longe(D,x,y,z,d):
    """pose sur l'habit sans changer de x ; au-dessus de l'epaule, on vise depuis le milieu du buste"""
    return D((x,y,z),d,(x,-.005,min(z,1.38)))
def plastron(D,x,z,d):
    """pose sur le devant sans changer de hauteur, jusqu'au creux de l'epaule : un col y garde sa largeur"""
    q=lambda x:D((x,-.11,z),d,(x,.0,min(z,1.455))); p=q(x); r=q(x+math.copysign(.022,x)); p.y=min(p.y,r.y+.004); return p   # au bord d'une veste ouverte, c'est elle qu'on suit, pas ce qu'on voit dessous
def dehors_col(p):
    """vers ou regarde un col : devant sur la poitrine, en l'air sur l'epaule, sans cassure entre les deux"""
    k=min(1,max(0,(-.02-p.y)/.09)); return V((p.x*.55,-.13,.05)).normalized().lerp(V((p.x,p.y-.01,max(0,p.z-1.44)*.9)).normalized(),1-k)
# ================= accessoires =================
def canette(b,p,w,corps='canette',metal='alu',r=.0265,h=.104,d=(0,0,1),n=11):
    """cafe en boite ; p : le bas"""
    p=V(p); d=V(d).normalized(); u=d.cross(Y).normalized(); v=d.cross(u); g=lambda z,k:[p+d*z+(u*math.cos(t)+v*math.sin(t))*r*k for t in(2*math.pi*i/n for i in range(n))]
    b.loft(corps,[g(.004,1),g(h-.008,1)],w,caps=(1,0)); b.loft(metal,[g(h-.0085,1.0),g(h,.86),g(h+.002,.84),g(h-.003,.76)],w,caps=(0,1))
def onigiri(b,p,w,riz='riz',algue='algue',k=1.0,n=(0,-1,0),roule=0):
    """boulette de riz et sa feuille d'algue"""
    u,n_,v=face_(n,roule); p=V(p); g=lambda q,o:[p+n_*o+u*x*q*k+v*y*q*k for x,y in((-.037,-.030),(.037,-.030),(.043,-.020),(.0085,.036),(-.0085,.036),(-.043,-.020))]; e=.0155*k
    b.loft(riz,[g(.84,-e),g(1,-e*.55),g(1,e*.55),g(.84,e)],w); b.loft(algue,[[p+n_*o+u*x*k+v*y*k for x,y in((-.017,-.0325),(.017,-.0325),(.017,-.002),(-.017,-.002))] for o in(-e*1.12,e*1.12)],w)
def plaque_nom(b,p,n,w,roule=-14,l=.036,h=.0235,carte='badge',pince='alu'):
    """badge ; rend son repere pour la peinture"""
    u,n_,v=face_(n,roule); p=V(p); b.box(carte,p,(l,.0032,h),w,ax=u,ay=n_,az=v,bev=.08); b.box(pince,p+v*(h+.003),(.009,.004,.006),w,ax=u,ay=n_,az=v,bev=.0); return tuple(p),tuple(u),tuple(v)
def peindre_nom(c,m,q,haut='研修中',bas='ジュン',l=.036,h=.0235):
    u,v=plan(c,q); m=m&(c.ny<-.2); c.mix(m,'fdfaf0'); c.mix(m&(v>h*.16),'e0452a'); ecrit(c,m,u,v-h*.58,haut,h*.62,'fff8e8'); ecrit(c,m,u,v+h*.42,bas,h*.72,'23262e'); c.glow[m]=.45
def rayures(c,m,u,col1='ef7a1e',col2='1f8a4c',fond='fbf4e2',pas=.052):
    """orange, creme, vert, creme : les couleurs de la superette"""
    c.mix(m,fond); q=(u/pas+.25)%1; E=lambda d:st(.02,-.02,d); c.mix(m,col1,E(np.abs(q-.25)-.155)); c.mix(m,col2,E(np.abs(q-.75)-.155))
def paillettes(c,m,u,v,sombre,clair,eclat,pas=.013,lueur=.85):
    """sequins en ecailles ; quelques-uns accrochent la lumiere"""
    b=v/(pas*.86); r=np.floor(b); a=u/pas+.5*(r%2); i=np.floor(a).astype(np.int64); j=r.astype(np.int64); h=(((i*374761393)^(j*668265263))*1274126177>>7&1023)/1023.; d=np.hypot((a%1)-.5,((b%1)-.60)*.95)
    c.mix(m,sombre,.85*st(.34,.52,d)); c.mix(m,clair,.75*(h>.50)*st(.46,.22,d)); c.mix(m,eclat,.95*(h>.84)*st(.40,.16,d)); c.glow[m]=np.where((h>.84)&(d<.36),lueur,.22)[m]
def brushing(b,F,pid='hair',k=1.0,n=25,frange=True):
    """brushing immense : une vague gonflee tout autour du visage, pointes retournees vers l'exterieur"""
    L=[(2.000,.026,.30,0),(1.994,.052,.62,0),(1.972,.066,.88,0),(1.940,.072,1,0),(1.904,.072,1,0),(1.868,.072,1,24),(1.836,.074,1,46),(1.800,.078,1,58),(1.760,.080,1,66),(1.720,.074,1,72),(1.682,.066,1,79),(1.650,.066,1,88),(1.622,.082,1,95),(1.606,.098,1,99),(1.600,.088,1,100),(1.622,.040,1,102)]; R=[]
    for i,(z,e,q,g) in enumerate(L):
        f,a,c=F.tour(max(1.690,min(z,1.862))); r=[]; a=max(a,.080); c=max(c,.092)
        for j in range(n):
            s=j/(n-1); t=math.radians(g+(360-2*g)*s); bord=g and j in(0,n-1); w=.010*math.sin(t*7+(z-1.6)*16)*min(1,(2.0-z)*9)*(not bord); m=(.004 if bord else e*(k if z>1.64 else 1)+w); zz=z+max(0,z-1.80)*.45*(k-1)*2.2
            r.append(V((q*(a+m)*sp(math.sin(t),2.05),HY-q*((f if math.cos(t)>0 else c)+m*(.62 if math.cos(t)>0 else .92))*sp(math.cos(t),2.05)+(1-q)*.012,zz+(0 if bord else .006*math.sin(t*5+1)))))
        if not g: r[-1]=r[0].copy()
        R.append(r)
    b.loft(pid,[[V((p.x*.05,HY+.012+(p.y-HY)*.05,2.003)) for p in R[0]]]+R,HD,caps=(0,0),closed=False)
    if frange:   # la frange part d'une raie a gauche et balaie le front
        def pose(x,z,d): f,a,_=F.tour(min(z,1.862)); q=1 if z<1.90 else max(.55,1-(z-1.90)*3.2); return V((x,HY-q*(f+d)*max(.05,1-min(1,abs(x)/(a+d))**2.2)**(1/2.2),z))
        for P,r in((((.036,1.985,.050),(.000,1.945,.066),(-.040,1.885,.054),(-.078,1.830,.034),(-.110,1.800,.046),(-.140,1.806,.075)),.040),(((.038,1.960,.056),(.022,1.915,.062),(-.012,1.860,.040),(-.048,1.822,.026),(-.082,1.798,.026)),.028),(((.036,1.980,.052),(.064,1.930,.064),(.092,1.868,.052),(.118,1.822,.052),(.146,1.812,.080)),.036)):
            P=[pose(*q) for q in lisse(P,7)]; b.tube(pid,P,[(r*q*.55,r*q) for q in(.35,.8,1,1,.85,.55,.10)],HD,n=6,up=(P[-1]-P[0]).normalized().cross(V((0,-1,.4))))
def lunettes_fumees(b,F,cercle='or_',verre='verre',z=1.7205,o=.0400,rx=.0345,rz=.0215,d=.013,n=12):
    """grandes lunettes tombees sur le nez : elle regarde par-dessus"""
    y=lambda x:F.peau(min(abs(x),.078),1.712).y-d*.55-(.010 if abs(x)<.02 else 0); g=lambda k,e,s=1:[V((s*(o+rx*k*sp(math.cos(t),2.5)*(1.0+.05*math.sin(t))),y(o+rx*k*math.cos(t))-e,z+rz*k*sp(math.sin(t),2.6)+.0040*math.cos(t))) for t in(2*math.pi*i/n for i in range(n))]
    b.loft(cercle,[g(1.10,-.0020),g(1.12,.0015),g(1.0,.0032),g(.93,.0012)],HD,'B',caps=(1,0)); b.loft(verre,[g(.94,.0014),g(.60,.0042),g(.05,.0050)],HD,'B',caps=(0,1))
    yn=F.peau(0,F.nz+.012).y-.0045; b.tube(cercle,[(-o+rx*.94,y(o-rx)-.0015,z+.004),(0,yn,z+.0080),(o-rx*.94,y(o-rx)-.0015,z+.004)],[(.0032,.0032)]*3,HD,n=5,up=Z)
    x=o+rx*1.02; b.tube(cercle,[(x,y(x)-.0005,z+.006),(.0985,HY-.040,z+.012),(.101,HY+.004,z+.016)],[(.0036,.0060),(.0028,.0052),(.0024,.0040)],HD,'B',n=4,up=Z)
def peindre_verres(c,m,Z_,X_,z=1.7205,rz=.0215,haut='3a2048',bas='c890b8'):
    t=np.clip((Z_-z)/rz*.5+.5,0,1); c.mix(m,haut); c.mix(m,bas,.80*st(.75,.05,t)); q=(np.abs(X_)-.040)*.8+(Z_-z)*.9; c.mix(m,'fff4fa',.70*st(.0035,.0022,np.abs(q-.012))); c.mix(m,'fff4fa',.55*st(.0016,.0008,np.abs(q-.0195))); c.glow[m]=.35
def perles(b,D,pid,P,r,w,n):
    """rang de perles d'une seule piece ; D : pose sur l'habit"""
    m=3*n+1; P=lisse(P,m); P=P if D is None else [longe(D,q.x,q.y,q.z,r*.75) for q in P]; P=[p.lerp(P[i+(1 if i%3==2 else -1)],.18*(i%3>0)) for i,p in enumerate(P)]; b.tube(pid,P,[(q,q) for i in range(m) for q in[(r if i%3 else r*.40)*(1+.3*math.sin(math.pi*i/(m-1)))]],w,n=6,up=Y)
def geta(b,bois='bois',lien='lien',bas='tabi',k=1.0,L=1.0,z=.048):
    """sandales de bois a deux dents, chaussettes a orteil separe"""
    K=b.K; P=lambda t,x,h:K.fb+K.fd*t*L+K.fs*x*k+Z*h; q=[(-.088,-.030),(-.094,0),(-.088,.030),(-.03,.048),(.10,.052),(.190,.047),(.204,.036),(.208,0),(.204,-.036),(.190,-.047),(.10,-.052),(-.03,-.048)]
    b.loft(bois,[[P(t,x,h) for t,x in q] for h in(z-.018,z)],FT,'B')
    for t in(-.030,.112): b.loft(bois,[[P(t+a,x*.046,h) for a,x in((-.012,-1),(.012,-1),(.012,1),(-.012,1))] for h in(.001,z-.016)],FT,'B',caps=(1,0))
    f=lambda t,w,z1:b.foot(bas,t*L,w*k,z,z+z1); b.loft(bas,[f(-.074,.026,.050),f(-.062,.036,.100),f(-.018,.0405,.115),f(.035,.0405,.090),f(.090,.0445,.062),f(.135,.0460,.046),f(.176,.0380,.036),f(.190,.020,.022)],FT,'B')
    for s in(-1,1): b.tube(lien,[P(.128,-.012,z+.052),P(.090,.026*s-.006,z+.066),P(.040,.044*s,z+.044),P(.022,.048*s,z)],[(.0075,.0065)]*4,FT,'B',n=5,up=Z)
def bandeau_noue(b,F,pid='bandeau',z=1.812,noeud=(62,),h=.017,n=24,d=.013):
    """bandeau torsade, noue sur le cote, les deux bouts en l'air"""
    def p(t,e,q=z): f,a,c=F.tour(q); f=f if math.cos(t)>0 else c; return V(((a+e)*sp(math.sin(t),2.3),HY-(f+e)*sp(math.cos(t),2.3),q+.006*math.cos(t)))
    b.loft(pid,[[p(2*math.pi*j/n,e+(.0022 if (j+i)%2 else 0),z+q) for j in range(n)] for i,(e,q) in enumerate(((.002,-h),(d*.9,-h*.72),(d,0),(d*.9,h*.72),(.002,h)))],HD,caps=(0,0))
    for a in noeud:
        t=math.radians(a); o=(p(t,1)-p(t,0)).normalized(); s=o.cross(Z).normalized(); c=p(t,d+.008); b.ball(pid,c,.018,HD,n=7,m=4,sq=(1,.9,1.15))
        for q,l in((-1,.062),(1,.074)): e=c+o*.012+s*q*.040+Z*l; b.loft(pid,[[c+(e-c)*u+s*x*w+o*y*.0045+o*.014*math.sin(u*2.6) for x,y in((-1,-1),(-1,1),(1,1),(1,-1))] for u,w in((.05,.006),(.45,.015),(.85,.021),(1,.017))],HD)
def ponpon(b,pid,c,r,w,n=9,m=6,pics=.16):
    """pompon de laine : une boule herissee"""
    c=V(c); R=[]
    for i in range(1,m):
        a=math.pi*i/m; R.append([c+V((math.sin(a)*math.cos(t),math.sin(a)*math.sin(t),math.cos(a)))*r*(1+(pics if (i+j)%2 else -pics*.4)) for j in range(n) for t in[2*math.pi*(j+.5*(i%2))/n]])
    b.loft(pid,[[c+V((0,0,r*.97))+V((math.cos(t),math.sin(t),0))*r*.12 for t in(2*math.pi*j/n for j in range(n))]]+R+[[c-V((0,0,r*.97))+V((math.cos(t),math.sin(t),0))*r*.12 for t in(2*math.pi*j/n for j in range(n))]],w)
def oreille_peluche(b,base,bout,larg,w=HD,poil='poil',laine='laine',r=.050,e=.022):
    """longue oreille molle, un pompon au bout"""
    P=lisse([base,*bout],7); n=8; R=[]
    for i,p in enumerate(P):
        t=(P[min(i+1,6)]-P[max(i-1,0)]).normalized(); u=t.cross(Y).normalized(); v=u.cross(t); k=(.62,.95,1.1,1.1,1.0,.80,.35)[i]; R.append([p+u*larg*k*math.cos(a)+v*e*k**.5*math.sin(a) for a in(2*math.pi*j/n for j in range(n))])
    b.loft(poil,R,w); ponpon(b,laine,P[-1]+(P[-1]-P[-2]).normalized()*r*.55,r,w)
def ruban_large(b,pid,P,L,w,e=.003,n=Y):
    """bande plate de largeur variable, a plat face a nous (cravate)"""
    b.loft(pid,[[p+X*l*s+Y*o for s,o in((-1,e),(-1,-e),(0,-e*2.4),(1,-e),(1,e))] for p,l in zip(P,L)],w)
def epi(b,F,k=1.0):
    """cheveux plats et frange en meches, avec l'epi de celui qui a dormi dans la reserve"""
    couronne(b,F,'hair',[(1.892,.022,0),(1.864,.0215,0),(1.842,.0200,10),(1.822,.0190,28),(1.800,.0180,56),(1.770,.0160,68),(1.742,.0140,76),(1.722,.0140,84),(1.700,.0120,100),(1.676,.0110,112),(1.655,.0080,118),(1.650,-.004,120)],n=21)
    b.loft('hair',[[V((a*math.sin(2*math.pi*j/11),HY+.004-c_*math.cos(2*math.pi*j/11),z)) for j in range(11)] for a,c_,z in((.074,.084,1.882),(.068,.078,1.900),(.050,.058,1.914),(.026,.030,1.921),(.002,.003,1.922))],HD)
    f=lambda t,z,o:(lambda q:V(((q[1]+o)*sp(math.sin(t),2.25),HY-(q[0]+o)*sp(math.cos(t),2.25),z)))(F.tour(z))
    for a,z0,z1,r,d in((-70,1.830,1.736,.017,6),(-52,1.846,1.768,.019,12),(-34,1.858,1.786,.021,13),(-16,1.866,1.776,.025,12),(3,1.868,1.788,.026,12),(23,1.862,1.779,.024,10),(43,1.848,1.774,.019,6),(63,1.834,1.738,.018,0)):
        t=math.radians(a); t2=math.radians(a+d); b.tube('hair',[f(t,z0+.010,.012),f(lerp(t,t2,.3),lerp(z0,z1,.35),.022),f(lerp(t,t2,.7),lerp(z0,z1,.72),.019),f(t2,z1,.009)],[(r*.7,.009),(r,.011),(r*.72,.009),(.002,.002)],HD,n=5,up=Z)
    for q,r in((((.036,.050,1.876),(.072,.064,1.918),(.110,.066,1.952)),.024),(((.060,.056,1.850),(.110,.074,1.874),(.152,.078,1.886)),.022),(((.004,.060,1.880),(.026,.088,1.922),(.060,.100,1.956)),.020)): q=lisse(q,4); b.tube('hair',q,[(r*k,r*k*.6) for k in(1,.95,.62,.05)],HD,n=5,up=X)
