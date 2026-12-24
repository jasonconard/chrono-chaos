"""Visages de la troupe « Bourbon Alley / Tour Kurosaki » : le visage de Monica, mis en fiche.
T=Tete(...) ; T.visage(b) dans build(), T.grandir(b) a la fin de build(), T.portrait(c) au debut de detail().
Matieres attendues : 'face' et 'skin' (peau), 'cil' (traits noirs). UVK : face=5."""
from kit import *
FEMME=[(1.642,.070,.016,.0),(1.6465,.083,.027,.02),(1.659,.0895,.040,.05),(1.680,.0905,.0575,.075),(1.704,.0905,.0715,.090),(1.732,.0895,.0795,.096),(1.760,.0885,.0820,.100),(1.788,.0910,.083,.102),(1.826,.088,.081,.102),(1.866,.070,.067,.088),(1.896,.036,.034,.050)]
HOMME=[(1.622,.076,.026,.0),(1.628,.090,.040,.02),(1.645,.0960,.054,.05),(1.672,.0950,.0665,.075),(1.700,.0935,.0755,.090),(1.732,.0915,.0820,.096),(1.760,.0895,.0835,.100),(1.788,.0930,.0835,.102),(1.826,.089,.082,.102),(1.866,.071,.068,.088),(1.896,.036,.034,.050)]
class Tete:
    D=dict(rows=FEMME,big=1.06,low=.010,oreilles=0,cou=.90,fem=True,
        ox=.0372,oz=1.7440,ow=.0246,oh=.0130,cap=.0101,ob=.0148,tilt=.0026,ri=1.0,look=0,
        iris=('16141c','3c3b48','85849a'),blanc='f1ecf2',ombreoeil='a79db0',fard='7a6484',fa=.74,fh=.0125,trait='120c14',tl=1.0,aile=1.0,cils=1,pli=.55,
        bz=1.7750,bo=.0375,bl=.0195,bt=.0011,barc=.0030,binc=0,basym=0,bc='322a38',bv=0,
        mz=1.6805,mw=.0190,mc=6.5,ms=0,lu=.0055,ll=.0070,lq=.38,lip='1c121e',reflet='7d6b86',ra=.55,trl='060307',tm=.00045,
        nw=1.0,nd=.0072,nz=1.7135,nl=.0235,nb=0,narine=0,
        creux=.0085,joue=.0062,jz=1.709,arc=.0012,lv=.0028,mt=.0062,
        teint='fbe8e2',ta=.92,rose='f4a9a6',ra_=.26,ombre='e6b4ae',clair='fff8f4',lum=.50,barbe=None,cerne=0,sillon=0,rides=0,grain=None)
    def __init__(s,**k): s.__dict__.update({**s.D,**k})
    def haut(s,e): e=np.asarray(e); return np.minimum(s.oh*np.clip(1-np.abs(e*.98-.04)**2.4,0,1)**.62,s.cap)+s.tilt*e
    def bas(s,e): e=np.asarray(e); return -s.ob*np.clip(1-np.abs(e)**2.2,0,1)**.62+s.tilt*e
    def relief(s,x,z):
        g=lambda a,b_:math.exp(-a*a-b_*b_); a=abs(x); w=s.mw*.74; zb=s.rows[0][0]
        return (-s.creux*g((a-s.ox+.001)/.023,(z-s.oz-.003)/.018)+.0050*g((a-s.ox+.001)/.016,(z-s.oz)/.0135)+s.arc*g((a-.034)/.030,(z-s.bz-.003)/.009)
            +s.joue*g((a-.043)/.022,(z-s.jz)/.017)+.0024*g(x/.026,(z-s.mz-.0015)/.015)+s.lv*1.1*g(x/w,(z-s.mz+s.ll*.64)/.0044)+s.lv*.9*g(x/w,(z-s.mz-s.lu*.56)/.0034)-.0014*g(x/w,(z-s.mz+s.ll+.0064)/.0040)+s.mt*g(x/.019,(z-zb-.013)/.010))
    def tour(s,z): q=[r[0] for r in s.rows]; return [float(np.interp(z,q,[r[k] for r in s.rows])) for k in(1,2,3)]
    def peau(s,x,z,d=0): f,a,_=s.tour(z); t=min(1,abs(x)/a)**1.25; return V((x,HY-f*sp(math.sqrt(1-t*t),2.5)-s.relief(x,z)-d,z))
    def visage(s,b):
        b.head(fem=True,nose=(1,0,1),neckr=s.cou,rows=s.rows,shell=False,ears=bool(s.oreilles),w=s.oreilles or 1,neck=bool(s.cou)); U_=[0,.09,.19,.31,.43,.55,.68,.81,.92]; R=[]; Q=[]; zb=s.rows[0][0]; mz=s.mz; oz=s.oz
        zs=[]
        for z in sorted([zb,zb+.0045,zb+.011,zb+.018,mz-.0225,mz-.014,mz-.0085,mz-.004,mz,mz+.004,mz+.0095,mz+.0185,(mz+.0185+oz-.015)/2,oz-.015,oz-.006,oz+.003,oz+.012,oz+.021,oz+.031,1.788,1.826,1.866,1.896]+[r[0] for r in s.rows if r[0]>1.897]):
            if not zs or z-zs[-1]>.0032: zs.append(z)
        for z in zs:
            f,a,k=s.tour(z); h=[s.peau(a*u,z) for u in U_]+[V((a*sp(math.sin(t),2.5),HY-(f if t<1.6 else k)*sp(math.cos(t),2.5),z)) for t in map(math.radians,(90,112))]
            R.append([V((-p.x,p.y,p.z)) for p in h[:0:-1]]+h); q=[h[-1]]+[V((a*sp(math.sin(t),2.5),HY-k*sp(math.cos(t),2.5),z)) for t in map(math.radians,(140,180))]; Q.append(q+[V((-p.x,p.y,p.z)) for p in q[1::-1]])
        m=len(R[0]); b.part('face',[p for q in R for p in q],[[i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j] for i in range(len(R)-1) for j in range(m-1)]+[list(range(m))],HD); b.loft('skin',Q,HD,caps=(0,0),closed=False)
        W=.0076*s.nw; N=s.nz; L=s.nl; d=s.nd; B=s.nb   # nez : arete, bout, ailes
        b.loft('face',[[s.peau(-w,z,-.004),s.peau(-w*.74,z,-.001+q*.42),s.peau(-w*.36,z+u,q),s.peau(w*.36,z+u,q),s.peau(w*.74,z,-.001+q*.42),s.peau(w,z,-.004)] for z,w,q,u in((N+L,W*.60,B,0),(N+L*.62,W*.66,B+(d-B)*.28,0),(N+L*.24,W*.84,B*.3+d*.78,.0010),(N,W,d,.0020),(N-.0058,W*.82,d*.32,.0004))],HD)
        if s.tl: P=[s.peau(s.ox+e*s.ow,s.oz+float(s.haut(e))+o*(s.aile if e>1 else 1),.0010) for e,o in((-1.0,.0),(-.82,.0),(-.5,.0004),(-.1,.0008),(.3,.0010),(.65,.0012),(.92,.0016),(1.16,.0046),(1.42,.0092)) if s.aile or e<1]; K_=[.0006,.0012,.0017,.0021,.0024,.0027,.0027,.0017,.0002][:len(P)]; K_[-1]=.0003; b.tube('cil',P,[(k*s.tl,k*s.tl) for k in K_],HD,'B',n=4,up=Z)
        if s.bv: P=[s.peau(s.bo+k*s.bl,s.bz+s.barc*math.cos((k-.25)*1.35)+s.binc*k,.0005) for k in(-1,-.5,0,.5,1)]; b.tube('sourcil',P,[(s.bv*q,s.bv*q*1.5) for q in(.7,1,1,.8,.2)],HD,'B',n=5,up=Y)
    def grandir(s,b):
        for i,w in enumerate(b.w):
            if w==HD: x,y,z=b.v[i]; b.v[i]=(x*s.big,HY+(y-HY)*s.big,1.66+(z-1.66)*s.big-s.low)
    def local(s,c): return c.x/s.big,1.66+(c.z+s.low-1.66)/s.big
    def portrait(s,c):
        f=c.M('face'); up=f|(c.M('skin')&(c.z>1.605)&(c.ax<.14)); x,z=s.local(c); x=np.where(up,x,c.x); z=np.where(up,z,c.z); ax=np.abs(x); m=c.mix; c.hd=f|(c.M('skin')&(c.z>1.45)&(c.ax<.14)); fv=f&(c.y<-.03); E=lambda d,w=.00045:st(w,-w,d); g=lambda u,v:np.exp(-u*u-v*v); N=s.nz
        m(c.hd,s.teint,s.ta); c.glow[c.hd]=s.lum; m(fv,s.rose,s.ra_*g((ax-.050)/.016,(z-s.jz-.004)/.010)); m(fv,s.ombre,.45*g(ax/(.0060*s.nw),(z-N+.0072)/.0020)); m(fv,s.ombre,.30*g(ax/.010,(z-s.mz+s.ll+.0044)/.0028)); m(fv,s.clair,.6*g(ax/.0024,(z-N-.002)/.0034)); m(fv,s.ombre,.22*st(.0032*s.nw,.0060*s.nw,ax)*st(.0125*s.nw,.0065*s.nw,ax)*st(N-.006,N,z)*st(N+.030,N+.016,z))
        if s.narine: m(fv,s.ombre,s.narine*g((ax-.0040*s.nw)/.0022,(z-N+.0052)/.0013))
        m(fv,s.ombre,.35*g((ax-.026)/.012,(z-s.oz-.016)/.007))
        if s.barbe: q=st(s.mz+.030,s.mz+.012,z-.22*np.clip(ax-.03,0,1))*(1-.85*g(ax/(s.mw*1.0),(z-s.mz)/.0085)); m(f,s.barbe[0],s.barbe[1]*q*(.62+.38*c.n4))
        if s.sillon: q=ax-(.0125*max(1,s.nw*.62)+(N-z)*.44); m(fv,s.ombre,s.sillon*g(q/.0016,0)*st(N+.004,N-.004,z)*st(s.mz-.006,s.mz+.004,z))
        dx=ax-s.ox; ex=dx/s.ow; ez=z-s.oz; hi=s.haut(ex); lo=s.bas(ex); w=np.abs(ex)<1; ins=E(ez-hi)*E(lo-ez)*E(np.abs(dx)-s.ow)
        m(fv,s.fard,s.fa*st(s.fh,.001,ez-np.where(w,hi,.003))*(ez>0)*st(1.40,.75,np.abs(ex-.12))); m(fv,s.fard,s.fa*.4*st(.0060,.0005,lo-ez)*(ez<0)*st(-.3,.8,ex)*st(1.3,.9,ex))
        if s.cerne: q=lo-ez; m(fv,'6a4658',s.cerne*g((q-.0045)/.0036,(ex+.12)/.85)*(ez<0)); m(fv,s.ombre,s.cerne*g((q-.0095)/.0010,(ex+.10)/.70))
        m(fv,s.blanc,ins); m(fv,s.ombreoeil,ins*.75*st(.0060,.0,hi-ez)); i0,i1,i2=s.iris; r=s.ri
        xi=x-np.sign(x)*(s.ox-.0008)-s.look; y0=ez+.0016; q=np.hypot(xi/(.0156*r),y0/(.0166*r)); m(fv,i0,ins*E(q-1,.035)); m(fv,i1,ins*E(q-.87,.05)); m(fv,i2,ins*E(q-.84,.08)*.85*st(-.001,-.012*r,y0)); m(fv,'08070b',ins*E(q-.43,.05)); m(fv,i0,ins*E(q-.9,.05)*.65*st(.0065,.0005,hi-ez))
        m(fv,'ffffff',ins*E(np.hypot(xi+.0050*r,(ez-.0034*r)*.95)-.0038*r)); m(fv,'e6e2ee',ins*.7*E(np.hypot(xi-.0056*r,ez+.0090*r)-.0021*r))
        k=max(s.tl,.55); m(fv&(ex>-1.04)&(ex<1.04),s.trait,E(np.abs(ez-hi-.0006)-(.0016+.0010*np.clip(ex,-.6,1))*k))
        if s.aile: t=np.clip((ex-.86)/.56,0,1); m(fv,s.trait,E(np.abs(ez-s.tilt*1.6-t*.0072*s.aile)-.0020*(1-t))*(ex>.86)*(ex<1.42))
        m(fv,s.trait,.80*E(np.abs(ez-lo+.0002)-.0006)*st(-.55,.35,ex)*(ex<1)); m(fv,s.ombre,s.pli*E(np.abs(ez-hi-.0056-.0012*ex)-.0005)*st(.95,.6,np.abs(ex)))
        if s.cils:
            for k in(.52,.80): m(fv,s.trait,E(np.abs(dx-k*s.ow-(lo-ez)*(.35+.4*k))-.0005)*(ez<lo)*st(-.0042,-.0030,ez-lo)*.9)
        if s.rides:
            for k in(-1,0,1): m(fv,s.ombre,s.rides*E(np.abs(ez-.001-k*.0042-(ex-1.2)*k*.006)-.0005)*st(1.18,1.26,ex)*st(1.62,1.48,ex))
            for k in(0,1): m(fv,s.ombre,s.rides*.7*E(np.abs(z-1.7975-k*.0085-.002*np.cos(ax*70))-.0006)*st(.044,.030,ax))
        k=(ax-s.bo)/s.bl; m(fv,s.bc,.92*E(np.abs(z-s.bz-s.basym*np.sign(x)-s.binc*k-s.barc*np.cos((k-.25)*1.35))-s.bt*(1.1-.45*np.clip(k,-1,1)))*E(np.abs(k)-1,.05))
        zz=z-s.mz-s.mc*(ax**2-s.mw**2*.42)-s.ms*st(.001,s.mw,x); k=np.clip(1-(ax/s.mw)**2,0,1); u=s.lu*1.12*k**.95*(1-s.lq*np.exp(-(ax/.0031)**2))+.0002; l=s.ll*k**.80
        B_=E(zz-u)*E(-l-zz)*E(ax-s.mw); m(fv,s.lip,B_); m(fv,s.reflet,s.ra*B_*g((x-.0030)/(s.mw*.28),(zz+s.ll*.52)/.0013)); m(fv,s.trl,E(np.abs(zz)-s.tm)*E(ax-s.mw-.0014))
        if s.grain: m(fv,'2a1512',E(np.hypot(x-s.grain[0],z-s.grain[1])-.0013))
        return x,z,ax,fv
def jambe(b,pid,rows,caps=(0,0),n=12,e=2.1): b.loft(pid,[ring(b.K.legc(z)+Y*o,a,c,n,e=e,ph=.5) for z,a,c,o in rows],b.K.wL,'B',caps)
def poids_pantalon(b):
    """poids d'un pantalon d'un seul tenant : la cuisse prend le relais du bassin peu a peu, et le milieu du corps suit les deux cuisses a parts egales"""
    def w(v):
        k=sst(-.060,.060,v.x) if v.z>.846 else float(v.x>0); d=b.K.wL(V((abs(v.x),v.y,v.z)))
        if v.z<=.80: return {n[:-1]+'R' if v.x<0 and n[-2:]=='.L' else n:x for n,x in d.items()}
        t=(1-sst(.815,.985,v.z))*(1-.25*(1-abs(2*k-1))); return {'hips':1-t,'thigh.L':t*k,'thigh.R':t*(1-k)}
    return w
def pantalon(b,pid,bassin,fourche,jambes,h=9,e=2.4,ej=2.1,creux=.026,rentre=.24):
    """pantalon d'un seul tenant : le bassin se separe en deux jambes a l'entrejambe, sans piece qui en traverse une autre.
    bassin (z,a,c,y) du haut vers le bas, 2h points, le dernier tour plonge de creux et rentre au milieu ; fourche ((y,z)...) de l'arriere vers l'avant ; jambes comme jambe(), h+1+len(fourche) points"""
    vs,fs=[],[]; m=h+1+len(fourche); d=(h*2*math.pi/m-math.pi)/2
    def add(P): vs.extend(P); return list(range(len(vs)-len(P),len(vs)))
    B=[]
    for i,(z,a,c,y) in enumerate(bassin):
        P=[V((a*sp(math.sin(t),e) if j%h else 0,y-c*sp(math.cos(t),e),z)) for j in range(2*h) for t in[math.pi*j/h]]
        n=len(bassin)-1-i
        if n<2:
            for p in P: g=1-sst(.0,.110,abs(p.x)); p.z-=creux*g*(1-n); p.y=y+(p.y-y)*(1-rentre*(.4 if n else 1)*g)
        B.append(add(P))
    for r,s in zip(B,B[1:]):
        for j in range(2*h):   # la meme diagonale a gauche et a droite, sinon l'ombre peinte n'est pas symetrique
            q=[r[j],r[(j+1)%(2*h)],s[(j+1)%(2*h)],s[j]]; q=q if (j<h/2 or h<=j<h*1.5) else q[1:]+q[:1]; fs+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
    C=add([V((0,y,z)) for y,z in fourche]); r=B[-1]
    for k in(1,-1):
        L=[r[j*k%(2*h)] for j in range(h+1)]+C
        for z,a,c,o in jambes:
            g=b.K.legc(z); mi=.003+.10*max(0,.80-z); N=add([V((k*max(mi,g.x+a*sp(math.sin(t),ej)),g.y+o-c*sp(math.cos(t),ej),z)) for t in(2*math.pi*i/m-d for i in range(m))])
            fs+=[[L[i],L[(i+1)%m],N[(i+1)%m],N[i]] for i in range(m)]; L=N
    b.part(pid,vs,fs,poids_pantalon(b))
def soulier(b,pid,sole,k=1.0,L=1.0,top=.112,p=.018,talon=0,bout=1.0,cou=1.0):
    """chaussure basse : k largeur, L longueur, p epaisseur de semelle, talon hauteur ajoutee a l'arriere"""
    K=b.K; f=lambda t,w,z0,z1:b.foot(pid,t*L,w*k,z0,z1); q=lambda t:p+talon*sst(.05,-.03,t)
    b.loft(pid,[f(-.076,.029,.016+q(-.076),.076+q(-.076)),f(-.066,.0385*cou,.010+q(-.066),top-.012+q(-.066)),f(-.020,.0445*cou,.010+q(-.02),top+q(-.02)),f(.045,.0475,.006+q(.045),top-.002+p),f(.105,.0500,.004+p,.086+p),f(.165,.0450*bout,.004+p,.066+p),f(.205,.0280*bout,.009+p,.048+p)],FT,'B')
    if sole: b.loft(sole,[[K.fb+K.fd*t*L+K.fs*x*w*k+Z*h for x,h in((-1,z0),(1,z0),(1,z1),(-1,z1))] for t,w,z0,z1 in((-.083,.034,.0,.018+q(-.08)),(-.064,.0450,.0,.017+q(-.064)),(-.005,.0465,.0 if not talon else .0,.014+q(-.005)),(.004,.0465,.0 if talon<.02 else talon*.6,.014+q(.004)),(.060,.0500,.0,.011+p),(.115,.0540,.0,.010+p),(.172,.0485*bout,.002,.011+p),(.214,.0310*bout,.008,.018+p))],FT,'B')
def lisse(P,n):
    """courbe passant par P, n points reguliers"""
    P=[V(p) for p in P]; Q=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; C=[]
    for a,b,c,d in zip(Q,Q[1:],Q[2:],Q[3:]):
        for i in range(12): t=i/12; C.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    C.append(P[-1]); s=[0]
    for a,b in zip(C,C[1:]): s.append(s[-1]+(b-a).length)
    o=[]
    for i in range(n): t=s[-1]*i/(n-1); o.append(V([float(np.interp(t,s,[p[k] for p in C])) for k in range(3)]))
    return o
def draper(b):
    """pose un point sur l'habit deja modele : premier obstacle vu du dehors, plus une epaisseur"""
    from mathutils.bvhtree import BVHTree
    t=BVHTree.FromPolygons([V(v) for v in b.v],b.f)
    def f(p,d,c=None):
        p=V(p); c=V(c) if c else V((0,-.01,p.z)); n=(p-c).normalized(); h=t.ray_cast(c+n*.7,-n)[0]; return c+n*((h-c).length+d) if h else p
    return f
def ruban(b,pid,q,w,l,e=.003,side='C',dehors=None,ferme=False):
    """sangle plate : l demi-largeur, e demi-epaisseur ; dehors(p) donne la normale"""
    dehors=dehors or (lambda p:V((p.x*.8,p.y,max(0,p.z-1.42)*1.4))); R=[]; m=len(q)
    for i,p in enumerate(q):
        a,c=(q[(i-1)%m],q[(i+1)%m]) if ferme else (q[max(i-1,0)],q[min(i+1,m-1)]); t=(c-a).normalized(); u=t.cross(dehors(p).normalized()).normalized(); n=u.cross(t).normalized(); R.append([p+u*l*i_+n*e*j for i_,j in((-1,-1),(-1,1),(1,1),(1,-1))])
    if ferme: R.append(list(R[0]))
    b.loft(pid,R,w,side,caps=(0,0) if ferme else (1,1))
def bacchante(b,F,pid,P,R):
    """moustache posee sur la levre : P=(x,z,epaisseur) d'un cote"""
    b.tube(pid,[F.peau(x,z,d) for x,z,d in P],R,HD,'B',n=6,up=Y)
def pied_nu(b,pid,k=1.0,L=1.0):
    f=lambda t,w,z1:b.foot(pid,t*L,w*k,.0,z1); K=b.K
    b.loft(pid,[f(-.074,.026,.055),f(-.062,.035,.105),f(-.018,.0405,.128),(f(.035,.0405,.104)),f(.090,.0455,.070),f(.135,.0480,.046),f(.160,.0440,.030)],FT,'B')
    for x,t,r in((-.0310,.204,.0150),(-.0100,.204,.0112),(.0075,.196,.0105),(.0235,.186,.0100),(.0375,.173,.0095)): b.loft(pid,chain([K.fb+K.fd*(.140*L)+K.fs*x*k*.95+Z*r*1.15,K.fb+K.fd*((t-.012)*L)+K.fs*x*k+Z*r*1.08,K.fb+K.fd*(t*L)+K.fs*x*k+Z*r*.85],[(r*k,r*k),(r*k,r*k),(r*.45,r*.45)],6),FT,'B')
def pansement(b,pid,c,u,n,l,h,w,side='C',e=.0025):
    c,u,n=V(c),V(u).normalized(),V(n).normalized(); u=(u-n*u.dot(n)).normalized(); v=n.cross(u); b.loft(pid,[[c+u*x*l+v*y*h+n*d for x,y in((-1,-.6),(-.85,-1),(.85,-1),(1,-.6),(1,.6),(.85,1),(-.85,1),(-1,.6))] for d in(-e,e)],w,side)
def buste(b,pid,T,n=18,e=2.4,bas=None):
    """torse et cou d'un seul tenant (peau nue sans raccord) ; bas=(z, matiere) pour le pantalon"""
    C_=[(1.485,.176,.116,.016),(1.522,.122,.096,.012),(1.550,.0860,.0820,.005),(1.578,.0690,.0730,-.007),(1.605,.0620,.0670,-.014),(1.665,.0600,.0670,-.020)]
    def w(v):
        if v.z<1.60: return b.K.wT(v)
        t=sst(1.60,1.655,v.z); return {'neck':1-t,'head':t}
    R=[ring((0,y,z),a,c,n,e=lerp(e,2.0,sst(1.46,1.56,z)),ph=.5) for z,a,c,y in T+C_]; k=0
    if bas: k=next(i for i,q in enumerate(T) if q[0]>=bas[0]); b.loft(bas[1],R[:k+1],w,caps=(1,0))
    b.loft(pid,R[k:],w,caps=(1,1))
def couronne(b,F,pid,L,n=19,h=0):
    """cheveux ras poses sur le crane : L = (z, epaisseur, demi-ouverture devant) de haut en bas ; h : plus haut derriere"""
    G=[]
    for z,e,g in L:
        r=[]
        for j in range(n):
            t=math.radians(g+(360-2*g)*j/(n-1)); q=z+h*max(0,-math.cos(t)); f,a,c=F.tour(q); c=max(c,.080) if q<1.70 else c; a=max(a,.070) if q<1.70 else a; d=e+(.0018 if j%2 else 0); r.append(V(((a+d)*sp(math.sin(t),2.25),HY-((f if math.cos(t)>0 else c)+d)*sp(math.cos(t),2.25),q)))
        G.append(r)
    b.loft(pid,G,HD,caps=(0,0),closed=False)
def meches(b,F,pid,L,ep=.0028,lg=.0075,d=.001):
    """cheveux rares plaques sur le crane : L = listes de (x,y) vus de dessus"""
    T_=draper_tete(b)
    for P in L:
        q=lisse([T_(x,y,d+ep*.6) for x,y in P],8); b.tube(pid,q,[(lg*k,ep*k) for k in(.45,.9,1,1,1,.85,.55,.12)],HD,n=5,up=Z) if False else ruban(b,pid,q,HD,lg*.9,ep,dehors=lambda p:p-V((0,HY,1.76)))
def draper_tete(b):
    from mathutils.bvhtree import BVHTree
    t=BVHTree.FromPolygons([V(v) for v,w in zip(b.v,b.w)],[f for f in b.f if b.w[f[0]]==HD]); 
    return lambda x,y,d:(lambda n:(lambda h:h+n*d if h else V((x,y,1.90)))(t.ray_cast(V((0,HY,1.76))+n*.5,-n)[0]))((V((x,y,1.76+math.sqrt(max(.0004,.135**2-x*x-(y-HY)**2))))-V((0,HY,1.76))).normalized())
def revers(b,pid,J,L,w,x=1,e=.007):
    """revers d'une veste ouverte (J : lignes de shell) : L=(z, largeur) ; suit le bord de l'ouverture et l'arrondi du buste"""
    I=lambda z,k:float(np.interp(z,[r[0] for r in J],[r[k] for r in J])); R=[]
    def P(u,z,d): a,c,y=I(z,1)+d,I(z,2)+d,I(z,3); return V((x*u,y-c*max(0,1-min(1,u/a)**2.4)**(1/2.4),z))
    for z,l in L:
        g=math.radians(I(z,4)); u=I(z,1)*sp(math.sin(g),2.4)-.006; R.append([P(u,z,.000),P(u+.001,z,e+.004),P(u+l*.5,z,e+.007),P(u+l,z,e+.003),P(u+l,z,-.002)])
    b.loft(pid,R,w)

def uni(c,mats,*noms,pli=.16):
    """tissu presque uni : efface les marbrures communes, garde de doux plis verticaux"""
    n=noise(c.pos*np.array([1,1,.10]),17,7); f=noise(c.pos*np.array([1,1,.16]),38,9)
    for k in noms:
        s=c.M(k); c.mix(s,mats[k][0],1.); B=c.C.copy(); c.mix(s,B*.66,pli*st(.52,.80,n)); c.mix(s,np.clip(B*1.18+.02,0,1),pli*st(.46,.22,n)); c.mix(s,B*.75,pli*.45*st(.60,.82,f))
