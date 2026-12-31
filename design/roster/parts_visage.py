"""Createur de personnages : le visage en morceaux, forme, yeux, sourcils, nez, bouche et barbe, pour les deux corps.
Blender -b --factory-startup -P parts_visage.py -- <femme|homme> [piece ...]   -> src/assets/parts/<corps>/     (variable SORTIE : un autre dossier)

Toutes les tetes d'un corps ont les memes sommets et le meme depliage (grille RANGS x COLS). Les rangees se calent sur le menton, la bouche, le bout du nez
et les yeux de chaque forme : un trait garde donc sa place et sa taille sur n'importe quelle tete.
 - forme : les positions, la peau, les rides, le cou et les oreilles ;
 - trait : des ecarts de position sur ces sommets (« ecarts »), un decalque (peinture, masques, couverture) et de petites geometries posees sur la peau (« pose » : cils, sourcils, moustaches).
A l'assemblage (src/app/render/look/face.ts) les ecarts s'additionnent, puis les normales se recalculent : aucun raccord possible.
Les reglages sont ceux de Tete (tetes.py), chacun appartient a un seul trait."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P
from parts import *
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['femme']; QUI=ARGS[0]; HOMME=QUI=='homme'
if HOMME: import parts_homme as C_, bruno,marlow,donato,kevin
else: C_=P
from manoir import couture
K,CRANE,BIG,LOW=P.K,P.CRANE,P.BIG,P.LOW; SORTIE=os.environ.get('SORTIE') or P.SORTIE; P.SORTIE=SORTIE
def fiche(F,**k): G=copy.copy(F); G.rows=[r for r in F.rows if r[0]<1.755]+CRANE; G.big,G.low,G.grain=BIG,LOW,None; G.__dict__.update(k); return G
NEUTRE=fiche(C_.DORIAN if HOMME else victoria.F)

# ================= la grille commune =================
TX,D=512,1800.                                                    # la place du visage, et ses texels par metre
U0=[0,.0036,.0078,.0125,.0185,.027,.0368,.047,.056,.064]          # colonnes de face, a distance fixe du milieu
COTES=[.87,.94,90,112,140,180]; PXC=[24,38,60,87,111,138]          # puis les cotes : part de la demi-largeur, angles ; et leur place en texels
NH=len(U0)+len(COTES); COLS=2*NH-1; FIXE=(2,424,250,86); RESERVE=(258,424,252,86)      # x, y du haut, largeur, hauteur : cou et oreilles ; volumes des barbes
def rangs(F):
    zb,mz,N=F.rows[0][0],F.mz,F.nz; G=mz-.014-zb; nb=max(N-.0085,mz+.0185+.004)
    return [zb,zb+.0045,zb+.36*G,zb+.66*G]+[mz+d for d in(-.014,-.0085,-.004,0,.004,.0095,.0185)]+[nb,N-.0058,N,N+.5*(1.729-N),1.729,1.738,1.747,1.756,1.765,1.775,1.788,1.826,1.866,1.896,1.908,1.912]
R_BASE,R_NEZ,R_YEUX=12,13,16                                       # rangees « N-.0058 », « N » et « 1.738 » (sans compter le dessous du menton)
def py(z): return 32+(1.826-z)*D if z<=1.826 else float(np.interp(z,[1.826,1.866,1.896,1.908,1.912],[32,20,10,5,3]))
def hauteur(Q,r,h):
    """les rangees serrees sous le nez s'ecartent sur les joues, qui restent rondes"""
    if not 10<r<15: return Q[r]
    return lerp(Q[r],Q[10]+(Q[15]-Q[10])*(r-10)/5,min(1,max(0,(h-4)/2)))
RANGS=len(rangs(NEUTRE))+1; PY=[py(rangs(NEUTRE)[0])+9]+[py(z) for z in rangs(NEUTRE)]
def colonne(j): h=j-(NH-1); return abs(h),(1 if h>=0 else -1)
def uv_col(j): h,s=colonne(j); return 256+s*(U0[h]*D if h<len(U0) else U0[-1]*D+PXC[h-len(U0)])
UVG=np.array([[uv_col(j)/TX,1-(PY[0] if i==0 else py(hauteur(rangs(NEUTRE),i-1,colonne(j)[0])))/TX] for i in range(RANGS) for j in range(COLS)])      # (v vers le haut, comme Blender)
def largeur(x,a):
    """une colonne de face garde sa distance au milieu, sauf quand le visage est trop etroit : elle se serre vers le bord"""
    L=.80*a; p=.68*L
    return x if L>=U0[-1] or x<=p else p+(L-p)*(x-p)/(U0[-1]-p)
def bosse_forme(F,x,z):
    g=lambda a,b_:math.exp(-a*a-b_*b_); a=abs(x); zb=F.rows[0][0]
    return F.joue*g((a-.043)/.022,(z-F.jz)/.017)+.0024*g(x/.026,(z-F.mz-.0015)/.015)+F.mt*g(x/.019,(z-zb-.013)/.010)-getattr(F,'cave',0)*g((a-.054)/.016,(z-1.692)/.018)
def tour(F,z):
    """le profil de la fiche, sans ses cassures : des rangees serrees les montreraient"""
    k=sst(F.rows[0][0]+.010,F.rows[0][0]+.022,z)*(1-sst(1.765,1.785,z)); d=(-.012,-.008,-.004,0,.004,.008,.012); w=(1,2,3,4,3,2,1)
    if k<=0: return F.tour(z)
    q=[F.tour(z+e) for e in d]; return [lerp(a,sum(w_*x[i] for w_,x in zip(w,q))/16,k) for i,a in enumerate(F.tour(z))]
def grille(F):
    """la forme nue : positions (avant grandir) des sommets communs"""
    out=[]; Q=rangs(F); zb=Q[0]
    for i,z in enumerate([None]+Q):
        for j in range(COLS):
            h,s=colonne(j); z=hauteur(Q,i-1,h) if i else None
            if z is None: out.append((0,HY-F.rows[0][1]*.55,zb+.0015)); continue
            f,a,k=tour(F,z)
            if h<len(U0) or COTES[h-len(U0)]<1:
                x=largeur(U0[h],a) if h<len(U0) else a*COTES[h-len(U0)]; t=(x/a)**1.25; out.append((s*x,HY-f*sp(math.sqrt(max(0,1-t*t)),2.5)-bosse_forme(F,x,z),z))
            else:
                t=math.radians(COTES[h-len(U0)])
                if t>1.7: _,an,kn=NEUTRE.tour(max(z,NEUTRE.rows[0][0]+.022)); a,k=(an-.0015 if a>an+.0005 else a),min(k,kn)      # la nuque reste celle du neutre : les coiffures sont faites sur elle
                out.append((s*a*sp(math.sin(t),2.5),HY-(f if t<1.6 else k)*sp(math.cos(t),2.5),z))
    return np.array(out)
SOUDE=np.array([0 if i==0 else (RANGS-1)*COLS if i==RANGS-1 else i*COLS+(j%(COLS-1)) for i in range(RANGS) for j in range(COLS)])
TRI=[]
for i in range(RANGS-1):
    for j in range(COLS-1):
        a,b_,c,d=i*COLS+j,i*COLS+j+1,(i+1)*COLS+j+1,(i+1)*COLS+j; q=[(a,b_,c),(a,c,d)] if j>=NH-1 else [(a,b_,d),(b_,c,d)]
        TRI+=[t for t in q if len({SOUDE[k] for k in t})==3]
TRI=np.array(TRI)

# ================= les ecarts de chaque trait =================
def ecarts_relief(F,dy):
    G=grille(F); o=np.zeros_like(G); o[:,1]=[-dy(abs(x),z) if y<HY+.02 else 0 for x,y,z in G]; o[:COLS]=0; return o
gs=lambda u,v:math.exp(-u*u-v*v)
def ecarts_yeux(F): return ecarts_relief(F,lambda a,z:-F.creux*gs((a-F.ox+.001)/.023,(z-F.oz-.003)/.018)+.0050*gs((a-F.ox+.001)/.016,(z-F.oz)/.0135))
def ecarts_sourcils(F): return ecarts_relief(F,lambda a,z:F.arc*gs((a-.034)/.030,(z-F.bz-.003)/.009))
def ecarts_bouche(F):
    w=F.mw*.74; return ecarts_relief(F,lambda a,z:F.lv*1.1*gs(a/w,(z-F.mz+F.ll*.64)/.0044)+F.lv*.9*gs(a/w,(z-F.mz-F.lu*.56)/.0034)-.0014*gs(a/w,(z-F.mz+F.ll+.0064)/.0040))
def ecarts_nez(F):
    """nez de tetes.py, moule dans la grille. En plus : nt bout releve, nx arete deviee, nm bosse au milieu, na ailes plus larges, np finesse de l'arete"""
    v=lambda k,d=0:getattr(F,k,d); W=.0076*F.nw; N,L,d,B=F.nz,F.nl,F.nd,F.nb; na,npi=v('na',1.),v('np',1.)
    S=[(N-.0058,W*.82*na,d*(.42 if HOMME else .34),.0004+v('nt')*.4,0),(N,W*na,d,.0020+v('nt'),v('nx')*.2),(N+L*.24,W*.84*(1+(na-1)*.35),B*.3+d*.78,.0010+v('nt')*.4,v('nx')),(N+L*.62,W*.66,B+(d-B)*.28+v('nm'),0,v('nx')*.7),(N+L,W*.60,B,0,0),(N+L+.012,W*.60,0,0,0)]
    q=[s[0] for s in S]; G=grille(F); o=np.zeros_like(G); Q=rangs(F)
    for r in range(R_BASE-1,R_YEUX+3):
        z=Q[r]; w,h,u,nx=(float(np.interp(z,q,[s[k] for s in S])) for k in(1,2,3,4)); ici=z>=q[0]-1e-6; plein={R_BASE-1:.6,R_YEUX-1:.6}.get(r,1 if r<R_YEUX else 0)
        cible=[0,.36*w*npi,.54*w,w]; cible+=[max(U0[4],cible[3]+.0035)]; cible+=[max(U0[5],cible[4]+.005)]
        for j in range(COLS):
            c,s=colonne(j)
            if c>5: continue
            x=U0[c]+(cible[c]-U0[c])*plein; haut=float(np.interp(x,[0,.36*w*npi,.54*w,w],[h,h,h*.82,0])) if ici else 0; k=(r+1)*COLS+j; part=haut/h if h>1e-5 else 0
            o[k]=(s*(x-U0[c])+nx*part,-haut,u*part if ici else 0)
    return o

# ================= peinture =================
def vers_local(p): return np.stack([p[:,0]/BIG,HY+(p[:,1]-HY)/BIG,1.66+(p[:,2]+LOW-1.66)/BIG],1)
def grandir(p): p=np.asarray(p,float); return np.stack([p[:,0]*BIG,HY+(p[:,1]-HY)*BIG,1.66+(p[:,2]-1.66)*BIG-LOW],1)
class Calque(Sonde):
    """un decalque : la couleur posee, deja multipliee par sa couverture A"""
    def mix(s,m,col,a=1.0):
        k=m*np.clip(a,0,1)*s.one; v=s.vue(col) if isinstance(col,(str,tuple)) else col; s.C=s.C*(1-k)[:,None]+v*k[:,None]; s.A=s.A*(1-k)+k
def toile(cuit,pids,mats,F,cls=Sonde):
    """le peintre d'une cuisson ; x,z,ax en mesures de la fiche, f la peau vue de face"""
    pos,nor,pid,AO,edge=cuit; c=cls(pos,nor,np.clip(pid,0,len(pids)-1),pids,mats,'rien'); c.AO,c.edge=AO,edge; c.mats_=mats
    q=vers_local(pos); c.lx,c.lz=q[:,0],q[:,2]; c.la=np.abs(c.lx); c.face=(pid==0)&(AO>0); c.f=c.face&(c.y<-.03); return c
def E(d,w=.00045): return st(w,-w,d)
def g(u,v): return np.exp(-u*u-v*v)
TRL=T('peau',.30,.22,.20) if HOMME else T('levres',.42,.34,.36); FLEV,FFARD=(.62,.45) if HOMME else (1.,1.); BR=T('cheveux',.62)
def teintes(F):
    q=lambda r,ref='teint',k='peau':rel(k,getattr(F,r),getattr(F,ref)); i=F.iris; k=(1.3,1.35,1.35) if HOMME else (1.35,1.45,1.45)
    return dict(rose=q('rose'),ombre=q('ombre'),clair=q('clair'),reflet=T('levres',*k),iris=(rel('iris',i[0],i[1]),T('iris'),rel('iris',i[2],i[1])))
def peindre_forme(c,F):
    t=teintes(F); m=c.mix; x,z,ax,fv=c.lx,c.lz,c.la,c.f; N=F.nz; c.nue('face','peau','oreille'); ez=z-F.oz; ex=(ax-F.ox)/F.ow
    m(fv,t['rose'],F.ra_*g((ax-.050)/.016,(z-F.jz-.004)/.010)); cave=getattr(F,'cave',0)
    if cave: m(c.face,t['ombre'],min(.5,cave*70)*g((ax-.058)/.014,(z-1.690)/.015))
    if F.sillon: q=ax-(.0125*max(1,F.nw*.62)+(N-z)*.44); m(fv,t['ombre'],F.sillon*g(q/.0016,0)*st(N+.004,N-.004,z)*st(F.mz-.006,F.mz+.004,z))
    if F.rides:
        for k in(-1,0,1): m(fv,t['ombre'],F.rides*E(np.abs(ez-.001-k*.0042-(ex-1.2)*k*.006)-.0005)*st(1.18,1.26,ex)*st(1.62,1.48,ex))
        for k in(0,1): m(fv,t['ombre'],F.rides*.7*E(np.abs(z-1.7975-k*.0085-.002*np.cos(ax*70))-.0006)*st(.044,.030,ax))
    if getattr(F,'fente',0): m(fv,t['ombre'],F.fente*g(ax/.0016,(z-F.rows[0][0]-.012)/.0060))
    if getattr(F,'taches',0):
        q=np.random.RandomState(8)
        for i in range(34): u,v,r=(1 if i%2 else -1)*(.010+q.rand()*.044),1.7125+q.rand()*.024,.0009+q.rand()*.0007; m(fv,T('peau',.72,.50,.40),F.taches*st(r*1.5,r*.6,np.hypot(x-u,z-v)))
    if getattr(F,'cicatrice',0): q=(z-1.7225)/.020; m(fv,T('peau',1.18,1.02,1.0),F.cicatrice*E(np.abs(x-.040-q*.004)-.0011*(1-np.abs(q)))*(np.abs(q)<1)); m(fv,t['ombre'],F.cicatrice*.8*E(np.abs(np.abs(x-.040-q*.004)-.0015*(1-np.abs(q)))-.0005)*(np.abs(q)<1))
def peindre_plaies(c,F):
    """forme de mort-vivant : front et joue recousus, orbites et tempes creuses, marbrures, un fil autour du cou"""
    m=c.mix; x,z,ax,fv=c.lx,c.lz,c.la,c.f; P_=T('peau',.66,.42,.46); fil=T('peau',.20,.13,.15); q=lambda L,**k:couture(c,fv,x,z,L,fil=fil,plaie=P_,**k)
    m(c.face,T('peau',.66,.78,.58),.42*st(.54,.74,noise(c.pos,26,5))); m(fv,T('peau',.52,.44,.52),.62*g((ax-F.ox)/.027,(z-F.oz+.003)/.017)); m(fv,T('peau',.60,.55,.60),.45*g((ax-.056)/.012,(z-1.692)/.017))
    q([(-.062,1.812),(-.046,1.794),(-.026,1.789),(-.006,1.801),(.010,1.796)]); q([(.066,1.722),(.052,1.706),(.049,1.690),(.056,1.676)],pas=.0068,l=.0046); k=c.M('peau')&(c.y<.03); couture(c,k,c.x,c.z,[(-.050,1.584),(.0,1.574),(.050,1.586)],w=.0012,pas=.0095,l=.0062,fil=fil,plaie=P_)
def peindre_nez(c,F):
    t=teintes(F); m=c.mix; x,z,ax,fv=c.lx,c.lz,c.la,c.f; N=NEUTRE.nz; u=c.rho; m(c.face,T('peau',.42,.30,.27),np.clip((1-u)*1.55-.02,0,1)); m(c.face,T('peau',1.5),np.clip((u-1.04)*1.4,0,.5)*st(.022,.013,ax))
    m(fv,t['ombre'],(.62 if HOMME else .48)*g(ax/(.0060*F.nw),(z-N+.0072)/.0020)); m(fv,t['clair'],.6*g(ax/.0024,(z-N-.002)/.0034)); m(fv,t['ombre'],.40*st(.0032*F.nw,.0060*F.nw,ax)*st(.0125*F.nw,.0065*F.nw,ax)*st(N-.006,N,z)*st(N+.030,N+.016,z))
    if F.narine: m(fv,t['ombre'],F.narine*g((ax-.0040*F.nw*getattr(F,'na',1.))/.0022,(z-N+.0052)/.0013))
def peindre_yeux(c,F):
    t=teintes(F); x,z,ax,fv=c.lx,c.lz,c.la,c.f; s=F
    def m(k,col,a=1.): c.mix(k,col,a*(FFARD if col[0]=='paupieres' else 1))
    fard=T('paupieres'); m(fv,t['ombre'],.35*g((ax-.026)/.012,(z-s.oz-.016)/.007))
    dx=ax-s.ox; ex=dx/s.ow; ez=z-s.oz; hi=s.haut(ex); lo=s.bas(ex); w=np.abs(ex)<1; ins=E(ez-hi)*E(lo-ez)*E(np.abs(dx)-s.ow)
    m(fv,fard,s.fa*st(s.fh,.001,ez-np.where(w,hi,np.sign(ex)*s.tilt))*np.where(w,ez>0,st(-.0010,.0050,ez))*st(1.40,.75,np.abs(ex-.12))); m(fv,fard,s.fa*.4*st(.0060,.0005,lo-ez)*(ez<0)*st(-.3,.8,ex)*st(1.3,.9,ex))
    if s.cerne: q=lo-ez; m(fv,T('peau',.55,.45,.55),s.cerne*g((q-.0045)/.0036,(ex+.12)/.85)*(ez<0)); m(fv,t['ombre'],s.cerne*g((q-.0095)/.0010,(ex+.10)/.70))
    khol=getattr(s,'khol',0)
    if khol: m(fv,s.trait,khol*st(.0050,.0008,np.maximum(ez-hi,lo-ez))*st(1.25,.95,np.abs(ex)))
    m(fv,s.blanc,ins); m(fv,s.ombreoeil,ins*.75*st(.0060,.0,hi-ez)); i0,i1,i2=t['iris']; r=s.ri
    vides=getattr(s,'vides',None); vif=ins*(1. if not vides else (x>0) if s.vides[1]<=0 else 0.)   # vides : rayon de la pupille a droite et a gauche ; 0 : cet oeil-la est reste vivant
    if vides:
        m(fv,T('peau',.46,.38,.46),.72*g((ax-s.ox)/.025,(ez+.003)/.016)*(1-ins)); mort=ins-vif; q=np.hypot(dx+.001,ez+.001); R_=np.where(x<0,max(vides[0],1e-4),max(vides[1],1e-4))
        m(fv,'e9e0b4',mort*.75); m(fv,'b8606a',mort*.55*st(.10,.03,np.abs(noise(np.stack([x*1.,z*1.,0*x],1),150,8)-.5))*st(.35,.95,np.abs(ex))); m(fv,'8f9a78',mort*E(q-R_*2.1,.0008)*.55); m(fv,'2a2c20',mort*E(q-R_))
    xi=x-np.sign(x)*(s.ox-.0008)-s.look; y0=ez+.0016; q=np.hypot(xi/(.0156*r),y0/(.0166*r)); m(fv,i0,vif*E(q-1,.035)); m(fv,i1,vif*E(q-.87,.05)); m(fv,i2,vif*E(q-.84,.08)*.85*st(-.001,-.012*r,y0)); m(fv,'08070b',vif*E(q-.43,.05)); m(fv,i0,vif*E(q-.9,.05)*.65*st(.0065,.0005,hi-ez))
    m(fv,'ffffff',vif*E(np.hypot(xi+.0050*r,(ez-.0034*r)*.95)-.0038*r)); m(fv,'e6e2ee',vif*.7*E(np.hypot(xi-.0056*r,ez+.0090*r)-.0021*r))
    k=max(s.tl,.55); m(fv&(ex>-1.04)&(ex<1.04),s.trait,st(-1.04,-.97,ex)*E(np.abs(ez-hi-.0006)-(.0016+.0010*np.clip(ex,-.6,1))*k))
    if s.aile: u=np.clip((ex-.86)/.56,0,1); m(fv,s.trait,E(np.abs(ez-s.tilt*1.6-u*.0072*s.aile)-.0020*(1-u))*(ex>.86)*(ex<1.42))
    m(fv,s.trait,.80*E(np.abs(ez-lo+.0002)-.0006)*st(-.55,.35,ex)*(ex<1)); m(fv,t['ombre'],s.pli*E(np.abs(ez-hi-.0056-.0012*ex)-.0005)*st(.95,.6,np.abs(ex)))
    if s.cils:
        for k in(.52,.80): m(fv,s.trait,E(np.abs(dx-k*s.ow-(lo-ez)*(.35+.4*k))-.0005)*(ez<lo)*st(-.0042,-.0030,ez-lo)*.9)
def ligne_sourcil(F,k): return F.bz+F.barc*np.cos((k-.25)*1.35)+F.binc*k
def peindre_sourcils(c,F):
    x,z,ax=c.lx,c.lz,c.la; k=(ax-F.bo)/F.bl; e=F.bt*(1.1-.45*np.clip(k,-1,1)); poils=getattr(F,'poils',0)
    if poils: e=e*(1+poils*(noise(np.stack([x*1.,z*.35,0*x],1),420,5)-.45)*2)
    c.mix(c.f,BR,.92*E(np.abs(z-ligne_sourcil(F,k)-F.basym*np.sign(x))-e)*E(np.abs(k)-1,.05))
def peindre_bouche(c,F):
    t=teintes(F); x,z,ax,fv,m=c.lx,c.lz,c.la,c.f,c.mix; s=F; z0=z-NEUTRE.mz; m(fv,t['ombre'],.30*g(ax/.010,(z0+s.ll+.0044)/.0028))
    zz=z0-s.mc*(ax**2-s.mw**2*.42)-s.ms*st(.001,s.mw,x); k=np.clip(1-(ax/s.mw)**2,0,1); u=s.lu*1.12*k**.95*(1-s.lq*np.exp(-(ax/.0031)**2))+.0002; l=s.ll*k**.80
    B_=E(zz-u)*E(-l-zz)*E(ax-s.mw); m(fv,T('levres'),FLEV*B_); dents=getattr(s,'dents',0); m(fv,t['reflet'],s.ra*B_*g((x-.0030)/(s.mw*.28),(zz+s.ll*.52)/.0013))
    if dents: q=dents*np.clip(1-(ax/(s.mw*.86))**2,0,1)**.6; k_=E(zz-q*.35)*E(-q*.65-zz)*E(ax-s.mw*.86); m(fv,TRL,E(zz-q*.35-.0009)*E(-q*.65-.0009-zz)*E(ax-s.mw*.88)); m(fv,'f4efe6',k_); m(fv,'b8a8a0',k_*.5*st(.0020,.0,q*.35-zz))
    else: m(fv,TRL,E(np.abs(zz)-s.tm)*E(ax-s.mw-.0014))

def peindre_gueule(c,F):
    """machoire de travers : la bouche penche, entrouverte sur de vilaines dents"""
    x,z,ax,fv,m,s=c.lx,c.lz,c.la,c.f,c.mix,F; w,h=s.mw,s.ll; zz=z-NEUTRE.mz-s.travers*x-s.mc*(ax**2-s.mw**2*.42); k=np.sqrt(np.clip(1-(x/w)**2,0,1)); h_=h*k; ins=E(np.abs(zz)-h_)*(ax<w); m(fv,T('peau',.62,.50,.50),.55*g(x/.030,(zz+h+.006)/.0040)); m(fv,T('levres',.85),E(np.abs(zz)-h_-.0024)*(ax<w*1.07)*.95); m(fv,'22100f',ins); n=7
    u=(x/w+1)*.5*n; i=np.floor(u); f=u-i; j=np.sin(i*7.3)*.5+.5; m(fv,'e2d8b0',ins*(i!=2)*st(.05,.14,f)*st(.95,.86,f)*(zz>h_*(.05+.45*j))); u=(x/w+1)*.5*(n-1)+.4; i=np.floor(u); f=u-i; j=np.sin(i*5.1+2)*.5+.5; m(fv,'e2d8b0',.92*ins*(i!=n-3)*st(.06,.16,f)*st(.94,.84,f)*(zz<-h_*(.10+.5*j)))
    couture(c,fv,x,z,[(w*.96,NEUTRE.mz+s.travers*w+.001),(w+.014,NEUTRE.mz+s.travers*w+.009),(w+.026,NEUTRE.mz+s.travers*w+.021)],pas=.0068,l=.0046,fil=T('peau',.20,.13,.15),plaie=T('peau',.66,.42,.46))
def peindre_cousue(c,F):
    """bouche fermee par de gros points"""
    peindre_bouche(c,F); x,z,ax,fv=c.lx,c.lz,c.la,c.f; zz=z-NEUTRE.mz-F.mc*(ax**2-F.mw**2*.42); w=F.mw*1.10; c.mix(fv,T('peau',.66,.42,.46),.45*st(.0085,.0030,np.abs(zz))*(ax<w*1.04)); L=[(u*w,NEUTRE.mz+F.mc*((u*w)**2-F.mw**2*.42)+.0010*(-1)**i) for i,u in enumerate((-1,-.66,-.33,0,.33,.66,1))]; couture(c,fv,x,z,L,w=.0013,pas=.0082,l=.0088,fil='2a1a1c',plaie=T('peau',.66,.42,.46))
def ecarts_travers(F):
    """tout le bas du visage part de cote, avec la bouche"""
    o=ecarts_bouche(F); G=grille(F); q=rangs(F); zb=q[0]
    for i,(x,y,z) in enumerate(G):
        if z<zb+.001: continue
        f=sst(NEUTRE.mz+.013,NEUTRE.mz-.006,z)*sst(.045,-.045,y); o[i,0]+=F.devie*f; o[i,2]-=F.devie*.30*f*x/.06
    return o

# ================= petites geometries posees sur la peau =================
class Peau:
    """la surface d'une tete assemblee (avant grandir) : y poser des points, puis les accrocher aux sommets communs"""
    def __init__(s,G): s.G=G; s.t=BVHTree.FromPolygons([V(p) for p in G],[list(t) for t in TRI])
    def __call__(s,x,z,d=0):
        h,n,i,_=s.t.ray_cast(V((x,-1,z)),V((0,1,0))); return (h if h else V((x,-.1,z)))-V((0,d,0))
    def accrocher(s,p):
        h,n,i,_=s.t.find_nearest(V(p)); T_=TRI[i]; a,b_,c=(V(s.G[k]) for k in T_); w=barycentric_transform(h,a,b_,c,V((1,0,0)),V((0,1,0)),V((0,0,1))); w=np.clip(np.array(w),0,1); w/=w.sum(); return list(T_)+[T_[0]],list(w)+[0.],np.array(p)-(w[:,None]*s.G[T_]).sum(0)
def uv_face(x,z): return ((256+x*D)/TX,1-py(z)/TX)
def geometrie(b,peau,uvs):
    """les volumes de b, sommets fendus aux aretes vives ; uvs : par matiere, un point de peinture par sommet, ou un tableau (face, coin)"""
    o=maillage(b,'pose'); bpy.context.view_layer.objects.active=o; o.select_set(True); me=o.data
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(55))
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    vu,idx,A_,W_,O_,N_,U_={},[],[],[],[],[],[]; ac={}
    for p in me.polygons:
        r=[]
        for l in p.loop_indices:
            i=me.loops[l].vertex_index; n=me.corner_normals[l].vector; u=uvs(b.pids[b.p[p.index]],V(b.v[i]),l); k=(i,tuple(round(q,2) for q in n),tuple(round(q,4) for q in u))
            if k not in vu:
                vu[k]=len(A_); ac.setdefault(i,peau.accrocher(b.v[i])); a,w,q=ac[i]; A_.append(a); W_.append(w); O_.append(q*BIG); N_.append(n[:]); U_.append(u)
            r.append(vu[k])
        idx+=[x for j in range(1,len(r)-1) for x in(r[0],r[j],r[j+1])]
    bpy.data.objects.remove(o); return dict(ancre=np.array(A_),part=np.array(W_),pos=np.array(O_),nor=np.array(N_),uv=np.array(U_),idx=np.array(idx))
def cils(F,G):
    if not F.tl: return None
    s,q=F,Peau(G); b=Body(K); L=[(e,o) for e,o in((-1.0,.0),(-.82,.0),(-.5,.0004),(-.1,.0008),(.3,.0010),(.65,.0012),(.92,.0016),(1.16,.0046),(1.42,.0092)) if s.aile or e<1]
    pts=[q(s.ox+e*s.ow,s.oz+float(s.haut(e))+o*(s.aile if e>1 else 1),.0010) for e,o in L]; e_=[.0006,.0012,.0017,.0021,.0024,.0027,.0027,.0017,.0002][:len(L)]; e_[-1]=.0003
    b.tube('cil',pts,[(k*s.tl,k*s.tl) for k in e_],HD,'B',n=4,up=Z); u=uv_face(s.ox+.3*s.ow,s.oz+float(s.haut(.3))+.0004); return geometrie(b,q,lambda *_:u)
def volume_sourcils(F,G):
    if not F.bv: return None
    s,q=F,Peau(G); b=Body(K); b.tube('sourcil',[q(s.bo+k*s.bl,float(ligne_sourcil(s,k)),.0005) for k in(-1,-.5,0,.5,1)],[(s.bv*r,s.bv*r*1.5) for r in(.7,1,1,.8,.2)],HD,'B',n=5,up=Y)
    # (l'asymetrie peinte vaut aussi pour le volume)
    b.v=[(x,y,z+s.basym*(1 if x>0 else -1)) for x,y,z in b.v]
    def u(_,v,l):
        k=max(-.93,min(.93,(abs(v.x)-s.bo)/s.bl)); m=float(ligne_sourcil(s,k))+s.basym*(1 if v.x>0 else -1); e=s.bt*.55; return uv_face((s.bo+k*s.bl)*(1 if v.x>0 else -1),max(m-e,min(m+e,v.z)))
    return geometrie(b,q,u)

# ================= cuissons =================
def objet(nom,V_,F_,uv,pid):
    me=bpy.data.meshes.new(nom); me.from_pydata([tuple(map(float,p)) for p in V_],[],[list(map(int,f)) for f in F_]); o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o)
    me.uv_layers.new().data.foreach_set('uv',np.asarray(uv,np.float32).ravel()); me.attributes.new('pid','FLOAT','FACE').data.foreach_set('value',np.asarray(pid,np.float32)); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); return o
def voisins():
    for v in('haut-blouson',):
        if v in C_.PIECES: q=Body(K); C_.PIECES[v]['build'](q); maillage(q,'v_'+v)
def deplier(b,cadre):
    """cou, oreilles, barbes : depliage automatique dans un cadre de la place du visage -> uv par coin, normales par coin"""
    o=maillage(b,'d'); me=o.data; bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(48))
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    me=o.data; n=[V(c.vector) for c in me.corner_normals]; x,y,w,h=cadre
    for l in me.loops:
        q=normale_anneau(me.vertices[l.vertex_index].co)
        if q: n[l.index]=q
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.004,scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); uv=me.uv_layers.active.data
    for q in uv: q.uv=(q.uv.x,q.uv.y*w/h)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.012,rotate=False,scale=True); bpy.ops.object.mode_set(mode='OBJECT')
    u=np.array([q.uv[:] for q in me.uv_layers.active.data]); f=[list(p.vertices) for p in me.polygons]; bpy.data.objects.remove(o)
    return u,np.array([q[:] for q in n]),f
def dans(u,cadre): x,y,w,h=cadre; return np.stack([(x+u[:,0]*w)/TX,1-(y+(1-u[:,1])*h)/TX],1)
def tete_fixe(F):
    b=Body(K); C_.cou(b); C_.oreilles(b); i=len(b.v)
    if getattr(F,'double',0): k=F.double; b.ball('skin',(0,-.062,1.622),.060*k,HD,n=12,m=6,sq=(1.02,.82,.55))
    b.v=[tuple(grandir([v])[0]) if w==HD else v for v,w in zip(b.v,b.w)]; b.pids=['peau' if p=='skin' else p for p in b.pids]; b.p=[b.pids.index(b.pids[p]) for p in b.p]; return b
PIDS=['face','peau','oreille']; MATS={k:PEAU for k in PIDS}; CACHE={}
def agrandir(a,n):
    """une ombre douce se cuit deux fois plus petite : quatre fois plus vite"""
    a=a.reshape(n,n); i=np.clip((np.arange(2*n)+.5)/2-.5,0,n-1); k=np.floor(i).astype(int); q=np.minimum(k+1,n-1); t=i-k; a=a[k]*(1-t)[:,None]+a[q]*t[:,None]; return (a[:,k]*(1-t)+a[:,q]*t).ravel()
def cuire_vite(o):
    sc=bpy.context.scene; p=P.cuire(o,TX//2,TX//2); im=next(m for m in o.data.materials).node_tree; N=im.nodes; em=next(n for n in N if n.type=='EMISSION'); tex=next(n for n in N if n.type=='TEX_IMAGE'); src={n.type:n for n in N}
    def bake(sock):
        img=bpy.data.images.new('b',TX,TX,float_buffer=True,is_data=True); tex.image=img; im.links.new(sock,em.inputs[0]); sc.cycles.samples=1; bpy.ops.object.bake(type='EMIT',margin=5,use_clear=True); a=np.empty(TX*TX*4,np.float32); img.pixels.foreach_get(a); return a.reshape(-1,4)[:,:3].astype(np.float64)
    pos,nor,pid=bake(src['TEX_COORD'].outputs['Object']),bake(src['NEW_GEOMETRY'].outputs['Normal']),np.rint(bake(src['ATTRIBUTE'].outputs['Fac'])[:,0]).astype(int); vu=np.abs(pos).sum(1)>0
    return pos,nor,pid,np.where(vu,np.maximum(agrandir(p[3],TX//2),.02),0),agrandir(p[4],TX//2)
def cuire_tete(G,fixe=None):
    reset(); b=fixe or tete_fixe(NEUTRE); u,n,f=deplier(b,FIXE); V_=np.concatenate([grandir(G),np.array(b.v)]); k=len(G); uv=np.concatenate([UVG[TRI].reshape(-1,2),dans(u,FIXE)])
    o=objet('tete',V_,list(TRI)+[[i+k for i in q] for q in f],uv,[0]*len(TRI)+[PIDS.index(b.pids[p]) for p in b.p]); voisins(); return cuire_vite(o),(b,u,n,f)
def neutre():
    if 'n' not in CACHE: CACHE['n']=cuire_tete(grille(NEUTRE))[0]
    return CACHE['n']

# ================= fichiers =================
def ecrire_glb(nom,maillages):
    """maillages {nom:dict(att={NOM:(tableau, type glTF, composante, normalise)}, idx, os=noms ou None, points)} ; repere du jeu : y vers le haut"""
    j=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[]); out=bytearray(); os_={}; TY={5126:'<f4',5123:'<u2',5121:'u1'}; NB=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)
    def acc(a,ty,co,nz=False):
        a=np.asarray(a); d=a.astype(TY[co]).reshape(-1,NB[ty])
        while len(out)%4: out.append(0)
        j['bufferViews'].append(dict(buffer=0,byteOffset=len(out),byteLength=d.nbytes)); out.extend(d.tobytes()); r=dict(bufferView=len(j['bufferViews'])-1,componentType=co,count=len(d),type=ty)
        if nz: r['normalized']=True
        if co==5126 and ty=='VEC3': r.update(min=d.min(0).tolist(),max=d.max(0).tolist())
        j['accessors'].append(r); return len(j['accessors'])-1
    for n,m in maillages.items():
        p=dict(attributes={k:acc(*v) for k,v in m['att'].items()})
        if m.get('points'): p['mode']=0
        else: p['indices']=acc(m['idx'],'SCALAR',5123)
        j['meshes'].append(dict(name=n,primitives=[p])); no=dict(name=n,mesh=len(j['meshes'])-1)
        if m.get('os'):
            for o in m['os']:   # un os sert a plusieurs maillages : en double, GLTFLoader le renommerait
                if o not in os_: os_[o]=len(j['nodes']); j['nodes'].append(dict(name=o)); j['scenes'][0]['nodes'].append(os_[o])
            j.setdefault('skins',[]).append(dict(joints=[os_[o] for o in m['os']])); no['skin']=len(j['skins'])-1
        j['nodes'].append(no); j['scenes'][0]['nodes'].append(len(j['nodes'])-1)
    ecrire(nom,j,out); return os.path.getsize(nom)
jeu=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1)
uvj=lambda u:np.round(np.clip(np.stack([u[:,0],1-u[:,1]],1),0,1)*65535)
def enregistrer(nom,fam,Pt,Mk,A,tuile,mail,**k):
    """Pt peinture (512², n x 3), Mk {canal:masque}, A couverture ou None ; tuile : la part de la place du visage reellement peinte"""
    os.makedirs(SORTIE,exist_ok=True); f=os.path.join(SORTIE,nom); x,y,w,h=tuile; L=list(Mk); cut=lambda a:a.reshape(TX,TX,-1)[TX-y-h:TX-y,x:x+w].reshape(w*h,-1)
    canaux=[Mk[c] for c in L]+([A] if A is not None else []); z_=np.zeros(TX*TX); ko=ecrire_glb(f+'.glb',mail)+image(cut(Pt)/2,w,h,f+'.peinture.webp',86 if A is None else 92)
    for i in range((len(canaux)+2)//3): q=(canaux[3*i:3*i+3]+[z_]*3)[:3]; ko+=image(cut(np.stack([np.rint(np.clip(a,0,1)*(64 if a is A else 32))/(64 if a is A else 32) for a in q],1)),w,h,f+'.masque%d.webp'%(i+1),100)
    tri=sum(len(m['idx'])//3 for m in mail.values() if not m.get('points')); D_=PIECES[nom]
    fiche_=dict(famille=fam,nom=D_['nom'],de=D_['de'],canaux=L,**(dict(tuile=list(tuile),couverture=len(L)) if A is not None else {}),triangles=int(tri),octets=int(ko),**k); print('PIECE',nom,tri,'triangles',round(ko/1024),'Ko',L,tuile,flush=True); P.ranger({nom:fiche_},list(ORDRE)); return fiche_
def maillage_ecarts(d):
    k=[i for i in range(len(d)) if np.abs(d[i]).max()>2e-5]
    if not k: return {}
    k=np.array(k); return dict(ecarts=dict(points=True,att=dict(POSITION=(jeu(d[k])*BIG,'VEC3',5126),_SOMMET=(np.stack([k,k*0],1),'VEC2',5123))))
def maillage_pose(L):
    L=[q for q in L if q]
    if not L: return {}
    n=0; I=[]
    for q in L: I.append(q['idx']+n); n+=len(q['pos'])
    c=lambda k:np.concatenate([q[k] for q in L]); return dict(pose=dict(idx=np.concatenate(I),att=dict(POSITION=(jeu(c('pos')),'VEC3',5126),NORMAL=(jeu(c('nor')),'VEC3',5126),TEXCOORD_0=(uvj(c('uv')),'VEC2',5123,True),_ANCRE=(c('ancre'),'VEC4',5123),_PART=(np.round(c('part')*65535),'VEC4',5123,True))))
def fendre(b,u,n,f):
    """sommets fendus par uv et normale, poids sur les os"""
    vu,idx,S=[{},[],[]]; l=0; os_=sorted({k for w in b.w for k in w})
    for q in f:
        r=[]
        for i in q:
            k=(i,tuple(np.round(n[l],2)),tuple(np.round(u[l],4)))
            if k not in vu: vu[k]=len(S); S.append((i,l))
            r.append(vu[k]); l+=1
        idx+=[x for j in range(1,len(r)-1) for x in(r[0],r[j],r[j+1])]
    J=np.zeros((len(S),4)); W=np.zeros((len(S),4))
    for a,(i,_) in enumerate(S):
        for c,(o,p) in enumerate([(o,p) for o,p in b.w[i].items() if p>0][:4]): J[a,c]=os_.index(o); W[a,c]=p
    W=np.round(W/W.sum(1,keepdims=True)*255); W[:,0]+=255-W.sum(1); V_=np.array(b.v)
    return dict(idx=np.array(idx),os=os_,att=dict(POSITION=(jeu(V_[[i for i,_ in S]]),'VEC3',5126),NORMAL=(jeu(n[[l for _,l in S]]),'VEC3',5126),TEXCOORD_0=(uvj(u[[l for _,l in S]]),'VEC2',5123,True),JOINTS_0=(J,'VEC4',5121),WEIGHTS_0=(W,'VEC4',5121,True)))
def forme(nom,F):
    G=grille(F); b=tete_fixe(F); cuit,(b,u,n,f)=cuire_tete(G,b); c0=toile(cuit,PIDS,MATS,F); u=dans(u,FIXE); MO={}
    for m in('rien','peau'): c=copy.copy(c0); c.mode=m; c.hd=c0.hd.copy(); c.glow=c0.glow.copy(); c.C=np.zeros_like(c0.C); s=c.face|c.M('peau','oreille'); c.C[s]=c.vue(PEAU[0]); c.base(); peindre_forme(c,F); (peindre_plaies(c,F) if getattr(F,'recousu',0) else None); MO[m]=ombrer(c,c.AO,c.edge)
    R=(MO['peau']-MO['rien'])/SONDE; R[c0.AO<=0]=1
    M=dict(face=dict(idx=TRI.ravel(),att=dict(POSITION=(jeu(grandir(G)),'VEC3',5126),TEXCOORD_0=(uvj(UVG),'VEC2',5123,True),_SOUDE=(np.stack([SOUDE,SOUDE*0],1),'VEC2',5123))))
    for q,garde in(('cou',lambda p:b.pids[p]!='oreille'),('oreilles',lambda p:b.pids[p]=='oreille')):
        ks=[i for i,p in enumerate(b.p) if garde(p)]; l=np.cumsum([0]+[len(x) for x in f]); co=[c for i in ks for c in range(l[i],l[i+1])]; M[q]=fendre(b,u[co],n[co],[f[i] for i in ks])
    return enregistrer(nom,'visage',R,dict(peau=np.ones(TX*TX)),None,(0,0,TX,TX),M)
def decalque(peindre,F,canaux,rho=None,plus=None,cuit=None,mats=None,pids=None):
    """-> peinture, masques, couverture ; plus(c) apres la peinture"""
    cuit=cuit or neutre(); c0=toile(cuit,pids or PIDS,mats or MATS,F,Calque); R={}; A=None
    for m in list(canaux)+['blanc']:
        c=copy.copy(c0); c.mode=m; c.C=np.zeros_like(c0.C); c.A=np.zeros(len(c0.x)); c.glow=np.full(len(c0.x),.46); c.hd=np.ones(len(c0.x),bool); c.rho=rho; peindre(c,F); A=c.A; C=ombrer(c,c.AO,c.edge) if rho is None else c.C; R[m]=C/(1 if m=='fixe' else SONDE)
    k=np.maximum(A,.02)[:,None]; R={q:v/k for q,v in R.items()}; blanc=R.pop('blanc').max(1); S_=np.maximum(sum(R[q].max(1) for q in canaux if q!='fixe')+blanc,1e-3); tot=sum(R.values()); mx=tot.max(1); Pt=np.where(mx[:,None]>1e-3,tot/np.maximum(mx,1e-3)[:,None],1.)*S_[:,None]
    M={q:np.clip(R[q].max(1)/S_,0,1) for q in canaux}; A=np.where(A<1/64,0,A); vide=A<=0
    if (~vide).any():   # (hors du decalque : la couleur moyenne, pour des images legeres et des bords propres)
        Pt[vide]=Pt[~vide].mean(0)
        for q in M: M[q][vide]=np.median(M[q][~vide])
    return Pt,M,A
def cadrer(A,b=3):
    q=A.reshape(TX,TX)[::-1]>0; y=np.where(q.any(1))[0]; x=np.where(q.any(0))[0]; x0,x1,y0,y1=max(0,x[0]-b),min(TX,x[-1]+1+b),max(0,y[0]-b),min(TX,y[-1]+1+b); return int(x0),int(y0),int(x1-x0),int(y1-y0)
TRACE=dict(yeux='ox oz ow oh cap ob tilt'.split(),bouche='mw mc ms lu ll dents'.split())
def trace(fam,F):
    """les mesures du dessin (en mesures de la fiche), pour l'animer dans les menus : src/app/render/look/alive.ts"""
    if fam not in TRACE: return {}
    q={k:round(float(getattr(F,k,0)),5) for k in TRACE[fam]}; return dict(trace=q|(dict(mz=round(float(NEUTRE.mz),5)) if fam=='bouche' else {}))
def trait(nom,fam,F,peindre,ecarts,canaux,pose=None,rho=None):
    d=ecarts(F); ici=grille(NEUTRE)+ecarts(fiche(NEUTRE,**{k:getattr(F,k) for k in REGLAGES[fam] if hasattr(F,k)})) if pose else None; reset(); geo=pose(F,ici) if pose else None; Pt,M,A=decalque(peindre,F,canaux,rho); return enregistrer(nom,fam,Pt,M,A,cadrer(A),{**maillage_ecarts(d),**maillage_pose([geo])},**trace(fam,F))
REGLAGES=dict(yeux='ox oz ow oh cap ob tilt ri tl aile creux'.split(),sourcils='bz bo bl bt barc binc bv arc basym'.split())
def nez(nom,F):
    d=ecarts_nez(F); a=neutre(); G=grille(NEUTRE)+ecarts_nez(fiche(NEUTRE,**{k:getattr(F,k) for k in 'nw nd nb nt nx nm na np'.split() if hasattr(F,k)},nl=F.nl)); b=cuire_tete(G)[0]
    def gris(q): c=toile(q,PIDS,MATS,F); c.C[:]=.35; c.hd[:]=True; c.glow[:]=.46; return ombrer(c,c.AO,c.edge).max(1)
    rho=np.where(toile(a,PIDS,MATS,F).face,gris(b)/np.maximum(gris(a),1e-3),1); q=toile(a,PIDS,MATS,F); w=st(.042,.026,q.la)*st(.050,.036,np.abs(q.lz-NEUTRE.nz-.012)); rho=1+(rho-1)*w; rho=np.where(np.abs(rho-1)<.012,1,rho)
    Pt,M,A=decalque(peindre_nez,F,('peau',),rho); return enregistrer(nom,'nez',Pt,M,A,cadrer(A),maillage_ecarts(d))

# ================= barbes =================
RASE=T('peau',.60,.56,.58); POIL=T('cheveux',.55); MZ=NEUTRE.mz; BA=NEUTRE.rows[0][0]
def rase(force):
    def f(c,F): z,ax=c.lz-MZ,c.la; q=st(.030,.012,z-.22*np.clip(ax-.03,0,1))*(1-.85*g(ax/.0265,z/.0085)); c.mix(c.face,RASE,force*q*(.62+.38*c.n4))
    return f
def collier(c,bouche=.034,haut=0.,bord=.0035,force=.86,col=POIL):
    """la barbe peinte sous une barbe en volume, ou seule : des joues au menton, la bouche reste nette"""
    z,ax=c.lz-MZ,c.la; j=st(-bord,bord,.0060+haut+np.clip(ax-.030,0,1)*1.05-z)*st(bouche-.006,bouche+.004,ax+np.clip(-.012-z,0,1)*2.6); c.mix(c.face,col,force*(.80+.20*c.n4)*j)
def peindre_lenny(c,F):
    k=POIL; n=.80+.20*c.n4; z,ax=c.lz-MZ+1.66,c.la; fv=c.f; col=st(-.0035,.0035,1.6660+np.clip(ax-.030,0,1)*1.05-z)*st(.026,.036,ax+np.clip(1.648-z,0,1)*2.0); c.mix(c.face,k,.86*n*col)
    c.mix(fv,k,.86*n*st(.0030,.0012,np.abs(z-1.6815+ax*.16+ax**2*6))*st(.043,.038,ax)*st(.0006,.0022,ax)); c.mix(fv,k,.80*n*st(.0035,.0015,np.abs(ax-.0385+(z-1.66)*.10))*st(1.680,1.676,z)*st(1.640,1.645,z)); c.mix(fv,k,.80*n*st(.0050,.0025,ax)*st(1.6500,1.6480,z)*st(1.6360,1.6390,z))
def moustache_peinte(c,l,h,z0=.020,pente=.10,force=.75): z,ax=c.lz-MZ-z0+pente*c.la,c.la; c.mix(c.f,POIL,force*st(h*1.3,h*.6,np.abs(z))*st(l*1.05,l*.85,ax))
class Joues:
    """points sur la tete neutre, gonfles d'une epaisseur : la barbe part d'eux"""
    def __init__(s): s.p=Peau(grille(NEUTRE))
    def __call__(s,t,z,e): f,a,k=tour(NEUTRE,z); t=math.radians(t); q=bosse_forme(NEUTRE,a*sp(math.sin(t),2.5),z) if math.cos(t)>0 else 0; return V(((a+e)*sp(math.sin(t),2.5),HY-((f+q if math.cos(t)>0 else k)+e)*sp(math.cos(t),2.5),z))
ANG=[0,18,34,50,68,88,108,150]; ANG=[-a for a in ANG[:0:-1]]+ANG
def barbe_pleine(b,ep,bas,jit=0,pid='poil',favoris=1.733):
    """une seule coque fermee : posee sur les joues jusqu'au menton (la bouche reste libre), puis des ovales (z, demi-largeur, profondeur, avancee) qui descendent"""
    J=Joues(); R=[]; cache=set(); i0,f0=len(b.v),len(b.f); h=lambda i,j:jit*(1 if (i+j)%2 else -1)
    for i,(dz,t0) in enumerate(((favoris-MZ,74),(.045,62),(.026,50),(.010,38),(-.0125,0),(-.026,0))):
        r=[]
        for j,t in enumerate(ANG):
            e=ep*(.45 if i==0 else .8 if i==1 else 1)*sst(118,92,abs(t)); dedans=abs(t)<t0 or abs(t)>105 or i==0
            if i>3 and abs(t)<35: e*=.62 if i==4 else 1; dz_=dz-(.0052 if i==4 else .0030)   # (la levre du bas reste visible)
            else: dz_=dz
            if dedans: cache.add(i0+i*len(ANG)+j)
            r.append(J(t,MZ+dz_,-.004 if dedans else e+h(i,j)))
        R.append(r)
    for i,(z,a,c,o) in enumerate(bas):
        k=1 if i<len(bas)-1 else 0; R.append([V((a*sp(math.sin(q),2.2)*(1+h(i,j)*9*k),HY-o-c*sp(math.cos(q),2.2)*(1+h(i,j)*9*k),z+h(i,j)*1.5*k)) for j,q in enumerate(math.radians(t*180/170 if abs(t)>99 else t) for t in ANG)])
    b.loft(pid,R,HD); garde=[k for k in range(f0,len(b.f)) if not set(b.f[k])<=cache]   # (sous la peau : le nez les ferait ressortir)
    b.f[f0:],b.p[f0:]=[b.f[k] for k in garde],[b.p[k] for k in garde]
def bac(b,P_,R,pid='poil',n=6):
    p=PEAU_N(); b.tube(pid,[p(x,z+MZ,d) for x,z,d in P_],R,HD,'B',n=n,up=Y)
def PEAU_N():
    if 'p' not in CACHE: CACHE['p']=Peau(grille(NEUTRE)+ecarts_bouche(NEUTRE)); 
    return CACHE['p']
def b_noel(b):
    barbe_pleine(b,.015,[(1.604,.092,.072,.040),(1.565,.097,.070,.058),(1.515,.088,.060,.078),(1.465,.066,.046,.096),(1.425,.036,.028,.106),(1.398,.006,.006,.110)],jit=.0012)
    bac(b,((-.002,.0265,.006),(.016,.0250,.011),(.034,.0150,.010),(.050,.0020,.007),(.058,-.0140,.003)),[(.0100,.0100),(.0130,.0120),(.0130,.0110),(.0085,.0075),(.0015,.0015)])
def b_marin(b): barbe_pleine(b,.012,[(1.602,.076,.066,.034),(1.578,.066,.058,.046),(1.555,.046,.040,.056),(1.541,.010,.010,.060)],jit=.0007)
def b_grouk(b):
    barbe_pleine(b,.0145,[(1.600,.086,.070,.036),(1.560,.080,.062,.052),(1.522,.056,.044,.068),(1.500,.012,.012,.074)],jit=.0032)
    for x,z,o in((-.056,1.535,.050),(-.026,1.490,.074),(.010,1.478,.078),(.044,1.512,.064)): b.tube('poil',[fc(x,o+.012,1.585),fc(x*1.05,o+.024,1.550),fc(x*1.1,o+.016,z)],[(.020,.017),(.018,.014),(.002,.002)],HD,n=5,up=X)
    bac(b,((-.002,.0260,.004),(.018,.0240,.007),(.036,.0110,.006),(.047,-.0060,.002)),[(.0085,.0080),(.0105,.0090),(.0095,.0080),(.0015,.0015)],n=5)
def b_rascasse(b):
    barbe_pleine(b,.0105,[(1.606,.064,.060,.034),(1.588,.044,.040,.046),(1.578,.010,.010,.052)],jit=.0006)
    for x in(-.026,0,.026):
        n=5; q=[fc(x*(1+.12*i),.084+.012*math.sin(min(1,i/2.5)*math.pi/2),1.606-.0235*i*(1.15 if x==0 else 1)) for i in range(n+1)]; b.tube('poil',q,[(.0125*(1.12 if i%2 else .80)*(1-.05*i),.0115*(1.12 if i%2 else .80)*(1-.05*i)) for i in range(n)]+[(.004,.004)],HD,n=4,up=X)
        d=(q[-1]-q[-2]).normalized(); disc(b,'or_',q[-2]-d*.004,d,((0,.0085),(0,.0125),(.010,.0125),(.010,.0085)),HD,m=5)
    bac(b,((-.002,.0255,.003),(.016,.0235,.005),(.034,.0115,.004),(.046,-.0050,.002)),[(.0070,.0065),(.0085,.0075),(.0070,.0060),(.0012,.0012)],n=5)
def b_goro(b):
    bac(b,((.0015,.0250,.003),(.014,.0235,.0045),(.029,.0140,.004),(.0385,-.0040,.003),(.0415,-.0260,.004),(.0420,-.0480,.006)),[(.0052,.0050),(.0062,.0055),(.0056,.0050),(.0044,.0042),(.0034,.0032),(.0006,.0006)],n=5)
    p=PEAU_N(); a=p(0,MZ-.0245,.002); b.tube('poil',[a+Z*.004+Y*.008,a+V((0,-.006,-.010)),a+V((0,-.009,-.034)),a+V((0,-.004,-.066)),a+V((0,.002,-.092))],[(.0095,.0070),(.0150,.0105),(.0120,.0090),(.0070,.0060),(.0008,.0008)],HD,n=7,up=X)
def b_bouc(b):
    p=PEAU_N(); a=p(0,MZ-.0190,.0); b.tube('poil',[a+V((0,.010,.004)),a+V((0,-.0035,-.006)),a+V((0,-.0075,-.022)),a+V((0,-.0030,-.040)),a+V((0,.004,-.054))],[(.0060,.0050),(.0150,.0090),(.0185,.0120),(.0130,.0100),(.0010,.0010)],HD,n=8,up=X)
    bac(b,((-.001,.0240,.0025),(.014,.0225,.0035),(.028,.0135,.003),(.0365,.0010,.002),(.0360,-.0150,.001)),[(.0046,.0044),(.0056,.0050),(.0048,.0042),(.0036,.0032),(.0008,.0008)],n=5)
M_BRUNO=(((-.001,.0235,.004),(.012,.0230,.005),(.024,.0165,.004),(.034,.0065,.002),(.0375,-.0005,.0)),[(.0078,.0070),(.0085,.0075),(.0075,.0065),(.0050,.0045),(.0010,.0010)])
M_GASTON=(((-.001,.0245,.004),(.014,.0225,.007),(.032,.0170,.008),(.049,.0205,.009),(.0600,.0340,.009),(.0575,.0440,.007)),[(.0088,.0080),(.0105,.0090),(.0085,.0075),(.0055,.0050),(.0032,.0030),(.0008,.0008)])
M_COWBOY=(((-.001,.0250,.005),(.014,.0230,.008),(.029,.0120,.008),(.040,-.0060,.006),(.0440,-.0240,.004),(.0430,-.0360,.001)),[(.0098,.0090),(.0120,.0105),(.0112,.0095),(.0088,.0078),(.0060,.0055),(.0012,.0012)])
M_DONATO=(((.0015,.0270,.004),(.012,.0250,.0045),(.026,.0195,.004),(.040,.0165,.004),(.0495,.0230,.005),(.0530,.0320,.006)),[(.0046,.0042),(.0056,.0050),(.0046,.0042),(.0034,.0032),(.0022,.0022),(.0006,.0006)])
def barbe(nom,volume,peindre,teinte=1.,canaux=('peau','cheveux')):
    Pt,M,A=decalque(peindre,NEUTRE,canaux); reset(); mail={}
    if volume:
        b=Body(K); volume(b); u,n,f=deplier(b,RESERVE); uf=dans(u,RESERVE); mail=maillage_pose([geometrie(b,PEAU_N(),lambda _,v,l:uf[l])]); reset()
        x,y,w,h=RESERVE; o=objet('b',grandir(b.v),f,u,[b.p[i] for i in range(len(f))]); mats=dict(poil=(T('cheveux',teinte),'hair'),or_=('e8b84a','metal')); q=objet('tete',grandir(grille(NEUTRE)),TRI,UVG[TRI].reshape(-1,2),[0]*len(TRI))
        pos,nor,pid,AO,edge=cuire(o,w,h)
        @P.canaux(*[k for k in CANAUX if k in canaux and k!='peau'])
        def detail(c): m=c.M('poil'); c.mix(m,T('cheveux',.5*teinte),.45*st(.50,.80,noise(c.pos*np.array([1,1,.22]),95,12))); c.mix(m,T('cheveux',1.45*teinte),.35*st(.55,.85,noise(c.pos*np.array([1,1,.18]),70,14)))
        p2,m2=P.decomposer(pos,nor,np.clip(pid,0,len(b.pids)-1),AO,edge,b.pids,mats,detail); s=np.zeros((TX,TX),bool); s[TX-y-h:TX-y,x:x+w]=True; s=s.ravel(); vu=AO>0
        p2[~vu]=p2[vu].mean(0); Pt[s]=p2; A=A.copy(); A[s]=1
        for k in M: v=m2.get(k,np.zeros(w*h)); v=np.where(vu,v,1. if k=='cheveux' else 0.); M[k][s]=v
    return enregistrer(nom,'barbe',Pt,M,A,cadrer(A),mail)

# ================= les pieces =================
F0=NEUTRE; FORMES={}; YEUX={}; SOURCILS={}; NEZ={}; BOUCHES={}; BARBES={}
def formes(bas,**k): return fiche(F0,**{**dict(rows=[r+(o,) for r,o in zip(bas,(.0,.02,.05,.075,.090,.096))]+CRANE,rides=0,sillon=0,cave=0),**k})
if HOMME:
    ORIGINES=dict(dorian=F0,bruno=fiche(bruno.F),marlow=fiche(marlow.F),kevin=fiche(kevin.F),lenny=fiche(C_.LENNY),donato=fiche(donato.F)); ORIGINES['dorian'].fente=.55; ORIGINES['donato'].double=1.
    N1=dict(dorian='Régulier',bruno='Carré',marlow='Long',kevin='Jeune',lenny='Large',donato='Rond et ridé'); N2=dict(dorian='Francs',bruno='Fatigués',marlow='Cernés',kevin='Rieurs',lenny='Noirs et doux',donato='Petits et plissés'); N3=dict(dorian='Droits',bruno='Un plus haut',marlow='Bas',kevin='En arc',lenny='Nets',donato='Bourrus')
    N4=dict(dorian='Grec',bruno='Fort',marlow='Long',kevin='Fin',lenny='Épaté',donato='Gros'); N5=dict(dorian='Droite',bruno='En coin',marlow='Désabusée',kevin='Joyeuse',lenny='Charnue',donato='Bonhomme')
    FORMES.update({
     'visage-massif':('Massif','goro',formes([(1.612,.084,.044),(1.618,.100,.062),(1.638,.1040,.0780),(1.668,.0985,.0860),(1.700,.0955,.0885),(1.732,.0920,.0870)],mz=1.6600,nz=1.7050,nw=2.1,joue=.0070,jz=1.710,mt=.0085,sillon=.22)),
     'visage-triangle':('Triangle','eddie',formes([(1.615,.077,.018),(1.621,.092,.028),(1.641,.0960,.0430),(1.669,.0935,.0610),(1.700,.0925,.0760),(1.732,.0910,.0825)],mz=1.6600,nz=1.7055,joue=.0095,jz=1.715,mt=.0060)),
     'visage-vieux':('Creusé et ridé','anselme',formes([(1.609,.080,.022),(1.615,.095,.034),(1.635,.0985,.0470),(1.667,.0935,.0590),(1.700,.0925,.0740),(1.732,.0915,.0810)],mz=1.6570,nz=1.7030,nw=1.7,joue=.0100,jz=1.718,mt=.0085,cave=.0065,sillon=.62,rides=1.)),
     'visage-rond':('Rond','otto',formes([(1.621,.077,.034),(1.627,.092,.050),(1.645,.0965,.0680),(1.671,.0955,.0800),(1.700,.0945,.0860),(1.732,.0920,.0860)],mz=1.6640,nz=1.7080,joue=.0105,jz=1.706,mt=.0045,ra_=.44)),
     'visage-balafre':('Balafré','brutus',formes([(1.614,.080,.034),(1.620,.096,.052),(1.640,.1000,.0660),(1.669,.0960,.0720),(1.700,.0935,.0800),(1.732,.0915,.0840)],mz=1.6600,nz=1.7055,joue=.0090,jz=1.714,mt=.0085,fente=.35,sillon=.20,cicatrice=.8))})
    y=lambda **k:fiche(F0,**{**dict(cerne=0),**k})
    YEUX.update({
     'yeux-ronds':('Grands et ronds','otto',y(ox=.0370,ow=.0232,oh=.0152,cap=.0140,ob=.0158,tilt=.0,ri=.98,pli=.5)),
     'yeux-amande':('En amande','goro',y(ox=.0370,ow=.0248,oh=.0104,cap=.0078,ob=.0098,tilt=.0036,ri=.82,tl=.85)),
     'yeux-tombants':('Tombants','tibere',y(ow=.0226,oh=.0116,cap=.0084,ob=.0124,tilt=-.0048,ri=.86,pli=.9,cerne=.25)),
     'yeux-plisses':('Plissés','cowboy',y(ow=.0222,oh=.0070,cap=.0044,ob=.0068,tilt=.0008,ri=.72,pli=1.,cerne=.35,tl=.8)),
     'yeux-lourds':('Paupières lourdes','anselme',y(ow=.0226,oh=.0098,cap=.0038,ob=.0118,tilt=-.0008,ri=.86,pli=1.,fa=.6,cerne=.55,tl=.85)),
     'yeux-percants':('Perçants','vinnie',y(ow=.0230,oh=.0104,cap=.0064,ob=.0088,tilt=.0050,ri=.66,tl=1.,khol=.30))})
    s=lambda **k:fiche(F0,**k)
    SOURCILS.update({
     'sourcils-epais':('Épais','rascasse',s(bz=1.7725,bl=.0245,bt=.0044,bv=.0046,barc=.0024,binc=.0014)),
     'sourcils-fronces':('Froncés','goro',s(bz=1.7705,bl=.0225,bt=.0036,bv=.0040,barc=.0010,binc=.0050,arc=.0045)),
     'sourcils-fins':('Fins','johnny',s(bz=1.7755,bl=.0205,bt=.0017,bv=.0021,barc=.0050,binc=.0)),
     'sourcils-broussailleux':('Broussailleux','noel',s(bz=1.7735,bl=.0250,bt=.0056,bv=.0056,barc=.0040,binc=-.0012,poils=.5))})
    n=lambda **k:fiche(F0,**k); LG=2.6
else:
    ORIGINES=dict(victoria=F0,dahlia=fiche(dahlia.F),lucienne=fiche(P.LUCIENNE),juno=fiche(P.JUNO),ada=fiche(P.ADA),katya=fiche(P.KATYA)); ORIGINES['lucienne'].taches=.62
    N1=dict(victoria='Ovale',dahlia='Doux',lucienne='Taches de rousseur',juno='Franc',ada='Étroit et ridé',katya='Pommettes hautes'); N2=dict(victoria='Mi-clos',dahlia='Charmeurs',lucienne='Pétillants',juno='Francs',ada='Las',katya='Fiers'); N3=dict(victoria='Un plus haut',dahlia='Arqués',lucienne='En arc léger',juno='Marqués',ada='Ronds et fins',katya='Droits')
    N4=dict(victoria='Fin',dahlia='Court',lucienne='Mutin',juno='Généreux',ada='Long et busqué',katya='Droit'); N5=dict(victoria='Réservée',dahlia='Pulpeuse',lucienne='En cœur',juno='Grand sourire',ada='Pincée',katya='Sévère')
    FORMES.update({
     'visage-coeur':('Cœur','rosa',formes([(1.634,.071,.014),(1.640,.085,.024),(1.654,.0905,.0420),(1.679,.0910,.0650),(1.704,.0910,.0780),(1.732,.0898,.0820)],mz=1.6780,nz=1.7140,joue=.0100,jz=1.709,mt=.0050,ra_=.40)),
     'visage-triangle':('Triangle','nyx',formes([(1.632,.070,.010),(1.638,.084,.018),(1.653,.0895,.0320),(1.679,.0900,.0560),(1.704,.0905,.0740),(1.732,.0895,.0815)],mz=1.6770,nz=1.7135,joue=.0085,jz=1.719,mt=.0060)),
     'visage-massif':('Massif','sigrun',formes([(1.628,.078,.034),(1.634,.093,.052),(1.652,.0955,.0690),(1.679,.0925,.0790),(1.704,.0915,.0835),(1.732,.0900,.0845)],mz=1.6745,nz=1.7110,nw=1.6,joue=.0085,jz=1.716,mt=.0070,taches=.45)),
     'visage-galoche':('Long, menton pointu','melisande',formes([(1.618,.078,.010),(1.624,.094,.018),(1.645,.0935,.0310),(1.677,.0895,.0500),(1.704,.0895,.0690),(1.732,.0892,.0790)],mz=1.6720,nz=1.7070,joue=.0105,jz=1.722,mt=.0085,cave=.0050,sillon=.30,rides=.3)),
     'visage-rond':('Rond','itzel',formes([(1.638,.074,.026),(1.6435,.088,.042),(1.657,.0935,.0600),(1.681,.0935,.0760),(1.704,.0920,.0840),(1.732,.0900,.0850)],mz=1.6800,nz=1.7160,joue=.0095,jz=1.707,mt=.0040,ra_=.36))})
    y=lambda **k:fiche(F0,**k)
    YEUX.update({
     'yeux-ronds':('Grands et ronds','rosa',y(ox=.0374,ow=.0242,oh=.0162,cap=.0148,ob=.0166,tilt=.0004,ri=1.04,aile=.6,tl=1.0,fa=.45)),
     'yeux-amande':('En amande','nefret',y(ox=.0380,ow=.0262,oh=.0116,cap=.0084,ob=.0104,tilt=.0032,ri=.86,aile=1.25,tl=1.2,khol=.8)),
     'yeux-chat':('Yeux de chat','nyx',y(ox=.0374,ow=.0242,oh=.0122,cap=.0086,ob=.0098,tilt=.0086,ri=.88,aile=1.45,tl=1.25,fa=.85)),
     'yeux-tombants':('Tombants','margot',y(ox=.0370,ow=.0236,oh=.0126,cap=.0094,ob=.0134,tilt=-.0050,ri=.92,aile=.0,tl=.85,fa=.45)),
     'yeux-plisses':('Plissés','rouille',y(ox=.0372,ow=.0230,oh=.0072,cap=.0044,ob=.0070,tilt=.0012,ri=.74,aile=.5,tl=.85,fa=.45,cerne=.35,pli=.9)),
     'yeux-lourds':('Paupières lourdes','melisande',y(ox=.0372,ow=.0240,oh=.0110,cap=.0036,ob=.0126,tilt=.0012,ri=.92,aile=.9,tl=1.2,fa=.95,fh=.0165,pli=1.))})
    s=lambda **k:fiche(F0,**{**dict(basym=0),**k})
    SOURCILS.update({
     'sourcils-epais':('Épais','sigrun',s(bz=1.7745,bl=.0225,bt=.0032,barc=.0022,binc=.0014)),
     'sourcils-fronces':('Froncés','rouille',s(bz=1.7735,bl=.0210,bt=.0021,barc=.0006,binc=.0052,arc=.0030)),
     'sourcils-fins':('Fins','melisande',s(bz=1.7800,bl=.0215,bt=.0008,barc=.0088,binc=.0010))})
    n=lambda **k:fiche(F0,**k); LG=1.
W_=1.3 if HOMME else 1.; H_=.0170/.0098 if HOMME else 1.
NEZ.update({
 'nez-retrousse':('Retroussé','margot',n(nw=1.42*W_,nd=(.0104 if HOMME else .0124)*H_,nl=.0290 if not HOMME else .0330,nb=-.0030,nt=.0062,nm=-.0026*H_,narine=.85)),
 'nez-aquilin':('Aquilin','melisande',n(nw=1.08*W_,nd=.0132*H_,nl=.0340 if not HOMME else .0370,nb=.0042*H_,nm=.0062*H_,nt=-.0036,narine=.4)),
 'nez-large':('Large','sigrun' if not HOMME else 'brutus',n(nw=2.00*W_,nd=.0100*H_,nl=.0250 if not HOMME else .0310,nb=-.0010,na=1.22,narine=.9)),
 'nez-casse':('Cassé','rouille' if not HOMME else 'brutus',n(nw=1.45*W_,nd=.0112*H_,nl=.0320 if not HOMME else .0350,nb=.0014*H_,nm=.0036*H_,nx=.0046 if not HOMME else .0062,narine=.55))})
l=lambda **k:fiche(F0,**{**dict(ms=0),**k})
if HOMME: BOUCHES.update({
 'bouche-fine':('Fine','eddie',l(mw=.0240,lu=.0018,ll=.0032,mc=1.0,lq=.1)),
 'bouche-pleine':('Pleine','tibere',l(mw=.0250,lu=.0066,ll=.0098,mc=4.0,lq=.35,lv=.0034)),
 'bouche-sourire':('Sourire éclatant','johnny',l(mw=.0300,lu=.0044,ll=.0098,mc=9.0,lq=.2,dents=.0110)),
 'bouche-moue':('Moue','goro',l(mw=.0220,lu=.0040,ll=.0068,mc=-9.0,lq=.3,lv=.0028))})
else: BOUCHES.update({
 'bouche-fine':('Fine','melisande',l(mw=.0225,lu=.0026,ll=.0040,mc=2.5,lq=.3)),
 'bouche-pleine':('Pleine','nefret',l(mw=.0232,lu=.0092,ll=.0118,mc=3.0,lq=.42,lv=.0044,ra=.6)),
 'bouche-sourire':('Sourire éclatant','roxy',l(mw=.0295,lu=.0062,ll=.0112,mc=10.0,lq=.35,dents=.0112)),
 'bouche-moue':('Moue','nyx',l(mw=.0178,lu=.0068,ll=.0080,mc=-9.0,lq=.5,lv=.0040))})
if HOMME:
    deux=lambda *q:lambda c,F:[k(c) for k in q]
    BARBES.update({
     'barbe-marlow':('Mal rasé','marlow',None,rase(.75),1.),'barbe-bruno':('Moustache','bruno',lambda b:bac(b,*M_BRUNO),rase(.40),.62),'barbe-lenny':('Barbe dessinée','lenny',None,peindre_lenny,1.),
     'barbe-bouc':('Bouc','anselme',b_bouc,deux(lambda c:c.mix(c.f,POIL,.8*st(.016,.009,c.la)*st(MZ-.013,MZ-.018,c.lz)),lambda c:moustache_peinte(c,.034,.0040,.0235,.30)),.8),
     'barbe-marin':('Barbe de marin','barnabe',b_marin,deux(lambda c:collier(c,.040,.004)),.9),
     'barbe-noel':('Grande barbe','noel',b_noel,deux(lambda c:collier(c,.036,.004)),1.),'barbe-grouk':('Barbe sauvage','grok',b_grouk,deux(lambda c:collier(c,.036,.006,.006)),.85),
     'barbe-tressee':('Barbe tressée','rascasse',b_rascasse,deux(lambda c:collier(c,.036,.004)),.8),
     'barbe-goro':('Moustache et barbiche','goro',b_goro,deux(lambda c:c.mix(c.f,POIL,.75*st(.013,.007,c.la)*st(MZ-.016,MZ-.021,c.lz))),.8),
     'barbe-guidon':('Moustache en guidon','gaston',lambda b:bac(b,*M_GASTON),rase(.18),.75),'barbe-cowboy':('Moustache de cow-boy','cowboy',lambda b:bac(b,*M_COWBOY),rase(.45),.75),'barbe-ciree':('Moustache cirée','donato',lambda b:bac(b,*M_DONATO),rase(.12),.62)})
FORMES['visage-recousu']=('Recousu','demesure',fiche((ORIGINES['marlow'] if HOMME else ORIGINES['ada']),rides=0,sillon=.35,cave=.0050,recousu=1))
YEUX['yeux-cernes']=('Nuit blanche','jun',fiche(F0,ox=.0370,ow=.0234 if HOMME else .0240,oh=.0114 if HOMME else .0120,cap=.0042,ob=.0114,tilt=-.0012,ri=.88,pli=1.,fa=.6,fh=.0125,cerne=1.15,tl=.85,aile=0))
if not HOMME: SOURCILS['sourcils-broussailleux']=('Broussailleux','wasabi',fiche(F0,bz=1.7740,bl=.0240,bt=.0050,bv=.0050,barc=.0030,binc=.0020,arc=.0020,poils=.5))
YEUX['yeux-vides']=('Vides','suaire',fiche(F0,ox=.0372,ow=.0238,oh=.0144,cap=.0122,ob=.0142,tilt=-.0006,ri=.8,vides=(.0040,.0026),aile=0,cerne=0,pli=.6))
YEUX['yeux-depareilles']=('Un vide, un vif','rogaton',fiche(F0,ox=.0372,ow=.0236,oh=.0136,cap=.0112,ob=.0138,tilt=-.0002,ri=.74,vides=(.0032,0),aile=0,cerne=0,pli=.6))
GUEULES={'bouche-travers':('Mâchoire de travers','compost',fiche(F0,mw=.0255 if HOMME else .0230,lu=.0080,ll=.0085,mc=0.,ms=0,travers=.20,devie=.0085,lv=.0010),peindre_gueule,ecarts_travers),
 'bouche-cousue':('Cousue','suaire',fiche(F0,mw=.0225 if HOMME else .0205,lu=.0030,ll=.0044,mc=3.,ms=0,lq=.2),peindre_cousue,ecarts_bouche)}
# ================= yokai =================
def effacer(nom,fam,z,h,l):
    """rien : la peau lisse a la place du trait, a peine une ombre ; sans mesures, donc sans clignement ni sourire"""
    def peindre(c,F): c.mix(c.f,T('peau',.80,.66,.62),.10*g(c.la/l,(c.lz-z)/h))
    d=np.zeros_like(grille(NEUTRE)); d[int(np.argmax(-grille(NEUTRE)[:,1]))]=(0,-.0001,0)   # (un fichier sans aucun point ne se lirait pas)
    Pt,M,A=decalque(peindre,NEUTRE,('peau',)); return enregistrer(nom,fam,Pt,M,A,cadrer(A),maillage_ecarts(d))
BEC=dict(bec=(MZ+.007,MZ+.0400),becbas=(MZ-.0185,MZ-.004))   # la part du visage que le bec cache : sa peinture s'y range
def b_bec(b):
    """bec court et large de kappa, narines dessus"""
    m=lambda pid,L:b.loft(pid,[[V((a*sp(math.sin(t),2.3),HY-y,z-c_*sp(math.cos(t),2.3))) for t in(2*math.pi*i/14 for i in range(14))] for y,z,a,c_ in L],HD,caps=(0,1))
    m('bec',[(.052,MZ+.024,.0560,.0230),(.084,MZ+.025,.0530,.0225),(.106,MZ+.022,.0450,.0190),(.123,MZ+.013,.0310,.0155),(.133,MZ+.001,.0150,.0110),(.136,MZ-.007,.0040,.0040)]); m('becbas',[(.052,MZ-.010,.0500,.0115),(.082,MZ-.011,.0440,.0110),(.102,MZ-.010,.0320,.0085),(.114,MZ-.007,.0160,.0050),(.117,MZ-.006,.0050,.0020)])
def bec(nom):
    def peindre(c,F):
        x,z,ax,k=c.lx,c.lz,c.la,c.f
        for (z0,z1),l,col,bas in((BEC['bec'],.0490,'c9a044','8f6a24'),(BEC['becbas'],.0420,'a8803a','6e4e1c')):
            zm,h=(z0+z1)/2,(z1-z0)/2; u=(np.abs(ax/l)**2.3+np.abs((z-zm)/h)**2.3); q=k&(u<1.12)&(z>z0-.001)&(z<z1+.001); t=(z-z0)/(z1-z0); c.glow[q]=.95; c.mix(q,col); c.mix(q,'ecd088',.65*st(.45,.95,t)); c.mix(q,bas,.65*st(.40,.0,t)); c.mix(q,bas,.45*st(.5,.8,noise(np.stack([x*.5,z,0*x],1),120,3)))
        z0,z1=BEC['bec']; c.mix(k,'4a2a10',.95*st(.0044,.0028,np.hypot((ax-.0105)*.9,z-(z0+.66*(z1-z0)))))
    def uv(pid,v,l): z0,z1=BEC[pid]; a,b_=BORNES[pid]; return uv_face(v.x*.80,z0+(z1-z0)*(.03+.94*(v.z-a)/(b_-a)))
    b=Body(K); b_bec(b); BORNES={p:(min(b.v[i][2] for f,q in zip(b.f,b.p) if b.pids[q]==p for i in f),max(b.v[i][2] for f,q in zip(b.f,b.p) if b.pids[q]==p for i in f)) for p in BEC}
    Pt,M,A=decalque(peindre,NEUTRE,('peau','levres','fixe')); reset(); b=Body(K); b_bec(b); mail=maillage_pose([geometrie(b,PEAU_N(),uv)]); reset(); return enregistrer(nom,'bouche',Pt,M,A,cadrer(A),mail)
def pose_yeux(F,G): return cils(F,G)
CAN=dict(yeux=('peau','iris','paupieres','fixe'),sourcils=('cheveux',),bouche=('peau','levres','fixe'))
PIECES={}; TRACES={}
for i,F in ORIGINES.items():
    PIECES['visage-'+i]=dict(nom=N1[i],de=i,f=lambda k,F=F:forme(k,F))
for i,(a,d,F) in FORMES.items(): PIECES[i]=dict(nom=a,de=d,f=lambda k,F=F:forme(k,F))
def ajouter(fam,noms,autres,f):
    TRACES.update({k:trace(fam,F) for k,F in [(fam+'-'+i,F) for i,F in ORIGINES.items()]+[(i,F) for i,(a,d,F) in autres.items()] if fam in TRACE})
    for i,F in ORIGINES.items(): PIECES[fam+'-'+i]=dict(nom=noms[i],de=i,f=lambda k,F=F:f(k,F))
    for i,(a,d,F) in autres.items(): PIECES[i]=dict(nom=a,de=d,f=lambda k,F=F:f(k,F))
ajouter('yeux',N2,YEUX,lambda k,F:trait(k,'yeux',F,peindre_yeux,ecarts_yeux,CAN['yeux'],cils))
ajouter('sourcils',N3,SOURCILS,lambda k,F:trait(k,'sourcils',F,peindre_sourcils,ecarts_sourcils,CAN['sourcils'],volume_sourcils if HOMME else None))
ajouter('nez',N4,NEZ,nez)
ajouter('bouche',N5,BOUCHES,lambda k,F:trait(k,'bouche',F,peindre_bouche,ecarts_bouche,CAN['bouche']))
TRACES.update({i:trace('bouche',F) for i,(a,d,F,p,e) in GUEULES.items()})
for i,(a,d,F,p,e) in GUEULES.items(): PIECES[i]=dict(nom=a,de=d,f=lambda k,F=F,p=p,e=e:trait(k,'bouche',F,p,e,CAN['bouche']))
for i,(a,d,vol,p,t_) in BARBES.items(): PIECES[i]=dict(nom=a,de=d,f=lambda k,vol=vol,p=p,t_=t_:barbe(k,vol,p,t_,('peau','cheveux','fixe') if k=='barbe-tressee' else ('peau','cheveux')))
for i,a,z,h,l in(('yeux-effaces','Effacés',NEUTRE.oz,.012,.05),('sourcils-effaces','Effacés',NEUTRE.bz,.006,.045),('nez-efface','Effacé',NEUTRE.nz+.008,.014,.012),('bouche-effacee','Effacée',MZ,.007,.022)): PIECES[i]=dict(nom=a,de='personne',f=lambda k,z=z,h=h,l=l:effacer(k,k.split('-')[0],z,h,l))
PIECES['bouche-bec']=dict(nom='Bec de kappa',de='glouglou',f=bec)
ORDRE=list(PIECES)
if __name__=='__main__' and ARGS[1:]==['traces']:   # n'ecrit que les mesures, sans rien repeindre
    import json; J=json.load(open(os.path.join(SORTIE,'pieces.json')))['pieces']; P.ranger({k:{**J[k],**t} for k,t in TRACES.items()},list(J)); print('TRACES',len(TRACES))
elif __name__=='__main__':
    for k in [q for q in PIECES if not ARGS[1:] or q in ARGS[1:] or q.split('-')[0] in ARGS[1:]]: PIECES[k]['f'](k)
