"""Le parapluie sauteur (kasa-obake) : un vieux parapluie de papier huile, oublie, qui a pris vie. Un oeil, une langue, une jambe, une sandale."""
from nuit import *
YOKAI='pepin'; UNIJAMBE=True
META=dict(name='Pépin',era='Époque d’Edo',role='Parapluie oublié, un peu vexé',weapon='revolver',color='c8482a')
K=Skel(shx=.182,hip=.0,knee=.0,ank=.0,hand=.96,scale=.82); K.fd=V((0,-1,0)); K.fs=V((1,0,0)); K.fb=V((0,0,0))
STANCE=dict(hz=-.020,slean=2,hlean=0,look=(0,0,0),fL=(0,0,0,0,0),fR=(0,0,0,0,0))
MATS=dict(skin=('e2b090','skin'),papier=('cf4a28','cloth'),dessous=('5a2418','cloth'),noir=('26181a','plain'),coiffe=('2a2430','cloth'),bois=('b98a50','wood'),oeil=('f8f2e0','plain'),paup=('b23c20','cloth'),bouche=('3a0f16','plain'),levre=('a8341e','cloth'),dent=('f8eeda','plain'),langue=('e25a78','skin'),tabi=('f4f1ea','cloth'),lien=('2a2430','cloth'),ficelle=('e8d8a8','cloth'),etiquette=('f6e8c0','plain'))
UVK=dict(oeil=1.7,papier=1.25,noir=.4,bois=.8,etiquette=3.0,langue=1.3,ficelle=.4,dessous=.35,bouche=.8,dent=.8,lien=.7,paup=1.1)
C=[(.800,.312),(.835,.318),(.95,.303),(1.08,.284),(1.22,.258),(1.36,.226),(1.50,.189),(1.63,.149),(1.75,.107),(1.86,.062),(1.915,.040)]; N_=12; OEIL=V((0,-.128,1.560)); RO=.092; TAG=[]; LANGUE=[]; AXE=[]; NL=16; OSL=6; LOIN=.6
R_=lambda z:float(np.interp(z,[q[0] for q in C],[q[1] for q in C]))
def poids(v):
    """le tissu suit le buste, puis la tete : pas de cou"""
    if v.z<1.40: return Skel.wT(K,v)
    t=sst(1.36,1.70,v.z); return {'chest':1-t,'head':t}
def bord(t,z,d=0,k=1.0):
    """un point du cone, creuse entre deux baleines, d'autant plus qu'on est bas"""
    q=abs(math.sin(t*N_/2)); r=R_(z)*(1-.115*k*(q**1.0)*sst(1.95,1.0,z))+d; return V((r*math.sin(t),-r*math.cos(t),z))
def une_jambe(b,f):
    """tout ce que f pose va au milieu, tenu par les deux jambes a parts egales : elles bougent ensemble"""
    vrai=b.part
    def deux(w): r={}; [r.__setitem__(n[:-1]+s,r.get(n[:-1]+s,0)+x/2) if n[-2:] in('.L','.R') else r.__setitem__(n,r.get(n,0)+x) for n,x in w.items() for s in('LR' if n[-2:] in('.L','.R') else 'C')]; return r
    def part(pid,vs,fs,w,side='C'): vs=[V(v) for v in vs]; vrai(pid,vs,fs,[deux(w(v)) for v in vs] if callable(w) else [deux(q) for q in w] if isinstance(w,list) else deux(w),'C')
    b.part=part
    try: f()
    finally: b.part=vrai
def build(b):
    n=N_*4; T_=[2*math.pi*j/n for j in range(n)]
    b.loft('papier',[[bord(t,z)+Z*(.030*abs(math.sin(t*N_/2)) if i==0 else 0) for t in T_] for i,(z,_) in enumerate(C)],poids,caps=(0,0))
    T2=[2*math.pi*j/(N_*2) for j in range(N_*2)]; b.loft('dessous',[[bord(t,z,-.007)+Z*(.030*abs(math.sin(t*N_/2)) if i==0 else 0) for t in T2] for i,z in enumerate((.803,.95,1.10))]+[[V((p.x*.3,p.y*.3,1.14)) for p in[bord(t,1.1) for t in T2]]],poids,caps=(0,1))
    for i in range(N_): t=2*math.pi*i/N_; b.tube('bois',[bord(t,.835,.000)-Z*.016,bord(t,.798,.002)-Z*.020],[(.0085,.0085),(.0070,.0070)],poids,n=5,up=X)   # le bout des baleines depasse
    b.loft('coiffe',[[V((r*(1+(.10 if j%2 else 0))*math.sin(t),-r*(1+(.10 if j%2 else 0))*math.cos(t),z+(.012 if j%2 else 0)*(z<1.85))) for j,t in enumerate(2*math.pi*i/20 for i in range(20))] for z,r in((1.838,.084),(1.845,.086),(1.905,.058),(1.930,.030),(1.960,.026),(1.962,.012))],HD,caps=(0,1)); b.belt('ficelle',1.928,.034,.034,h=.007,y=0,th=.005,e=2,n=12); b.w[-48:]=[HD]*48
    b.tube('bois',[(0,0,1.95),(0,0,2.02),(0,0,2.045)],[(.015,.015),(.013,.013),(.005,.005)],HD,n=8,up=X)
    # l'oeil, unique et enorme
    w=lambda v:poids(V((0,0,1.56))); oeil(b,tuple(OEIL),(0,-1,.02),RO,lid=.74,bas=.62,tilt=0,cotes=(1,),w=w,n=20)
    # la bouche : un pli du papier, deux dents de travers, une langue interminable
    zb=1.335; L=.150; S_=lambda x,z,d:(lambda r:V((x,-math.sqrt(max(1e-4,r*r-x*x))-d,z)))(R_(z)*.965); G=[(L*math.cos(a),zb+.020*(math.cos(a)**2)*2+(.026 if math.sin(a)>0 else .050)*math.sin(a)) for a in(2*math.pi*i/20 for i in range(20))]
    b.loft('bouche',[[S_(x*k,zb+(z-zb)*k,.013) for x,z in G] for k in(1,.55,.05)],poids,caps=(0,1)); b.tube('levre',[S_(x*1.03,zb+(z-zb)*1.12,.013) for x,z in G+G[:1]],[(.0105,.0125)]*21,poids,n=6,up=Z)
    for x,h,l in((-.062,.024,.014),(.050,.030,.016)): p=S_(x,zb+.024,.020); b.box('dent',p-Z*h*.4,(l,.006,h*.62),poids,bev=.22,taper=1.1)
    Q=lisse([S_(.012,zb-.012,.004),S_(.014,zb-.034,.050),S_(.020,zb-.110,.052),S_(.030,zb-.210,.030),S_(.034,zb-.285,.040),S_(.030,zb-.318,.078)],NL); AXE[:]=[tuple(p) for p in Q]; n0=len(b.v); b.loft('langue',[[p+X*l*a+Y*o for a,o in((-1,.004),(-.62,-.009),(0,-.004),(.62,-.009),(1,.004),(0,.010))] for p,l in zip(Q,(.040,.045,.047,.048,.049,.049,.050,.050,.051,.051,.051,.050,.047,.041,.030,.010))],poids); LANGUE[:]=[n0,len(b.v)]
    for i in range(*LANGUE): x,y,z=b.v[i]; b.v[i]=(x,y-LOIN,z)   # peinte a l'ecart de la toile : sinon son dessous reste dans l'ombre
    # deux bras maigres, une jambe poilue, une sandale
    bare(b,'skin',True); b.hand('skin',fat=1.0)
    def bas():
        b.leg('skin',[(.98,.060,.064),(.80,.078,.084),(.66,.070,.077),(.56,.060,.067),(.51,.060,.070),(.45,.060,.070),(.36,.071,.084),(.28,.062,.072),(.19,.043,.050),(.12,.038,.045)],side='L',n=12)
        jambe(b,'tabi',[(.232,.0390,.0470,.004),(.230,.0500,.0590,.004),(.165,.0450,.0540,.001),(.105,.0420,.0500,.0)]); geta(b,k=1.15,L=1.10)
    # (geta et jambe posent des deux cotes : ici, une seule fois, au milieu)
    une_jambe(b,bas)
    # l'etiquette des objets trouves, au bout d'une ficelle
    p=bord(math.radians(30),.815)+Z*.0; q=p+V((.020,-.020,-.075)); b.tube('ficelle',[p+Z*.012,p+V((.012,-.014,-.02)),q],[(.0032,.0032)]*3,HP,n=4,up=X); TAG[:]=[plaque_nom(b,q-Z*.052,(.30,-1,.05),HP,roule=-9,l=.034,h=.050,carte='etiquette',pince='ficelle')]
def fini(o):
    for i in range(*LANGUE): o.data.vertices[i].co.y+=LOIN
    o['langue']=LANGUE; o['axe']=[x for p in AXE for x in p]
def langue(rig,o):
    """six os en chaine, du fond de la bouche a la pointe ; chaque anneau suit les deux os les plus proches"""
    a=list(o['axe']); P=[V(a[i:i+3]) for i in range(0,len(a),3)]; n0,n1=o['langue']; bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT'); E=rig.data.edit_bones; at=lambda t:P[int(t)].lerp(P[min(int(t)+1,NL-1)],t%1); pas=(NL-1)/OSL; av=E['chest']
    for i in range(OSL): e=E.new(f'langue{i+1}'); e.head=at(i*pas); e.tail=at(min((i+1)*pas,NL-1.001)); e.align_roll((e.tail-e.head).normalized().cross(X)); e.parent=av; av=e
    bpy.ops.object.mode_set(mode='OBJECT'); G=[o.vertex_groups.new(name=f'langue{i+1}') for i in range(OSL)]; m=(n1-n0)//NL
    for g in o.vertex_groups:
        if not g.name.startswith('langue'): g.remove(range(n0,n1))
    for r in range(NL):
        t=r/pas-.5; i=max(0,min(OSL-1,int(math.floor(t)))); f=min(1,max(0,t-i)); ids=list(range(n0+r*m,n0+(r+1)*m)); G[i].add(ids,1-f if i<OSL-1 else 1,'REPLACE'); i<OSL-1 and f>0 and G[i+1].add(ids,f,'REPLACE')
def detail(c):
    m=c.mix; x,y,z,ax=c.x,c.y,c.z,c.ax; uni(c,MATS,'papier','levre','coiffe','lien','paup'); p=c.M('papier'); a=np.arctan2(x,-y); g=lambda u,v:np.exp(-u*u-v*v)
    r=np.abs(((a/(2*np.pi)*N_)+.5)%1-.5)*2*np.pi/N_*np.hypot(x,y); o=noise(c.pos,30,5)
    m(p,'f2e2bc',.96*st(.006,-.006,np.abs(z-1.085+.006*np.sin(a*5))-.052)); m(p,'7e2416',.85*st(.850,.838,z)); m(p,'f0803a',.35*st(.5,.8,c.n1)); m(p,'7e2416',.30*st(.55,.8,o)); m(p,'5a1c12',.75*st(.0052,.0030,r)); m(p,'f0a060',.30*g((r-.010)/.004,0))
    for a0,z0,l,h,k in((.95,1.02,.050,.040,.3),(-1.05,1.30,.040,.034,-.2),(2.2,.95,.046,.050,.15),(-2.5,1.45,.032,.030,.3)):   # papier rapiece
        u=(a-a0)*np.hypot(x,y); v=z-z0; u,v=u*math.cos(k)-v*math.sin(k),u*math.sin(k)+v*math.cos(k); d=np.maximum(np.abs(u)-l,np.abs(v)-h); m(p,'e8cc90',.95*st(.001,-.001,d)); m(p,'8a5a30',.8*st(.0022,.0010,np.abs(d+.004))*(((u+v)*70)%1<.6)); m(p,'c09a60',.4*st(.001,-.001,d)*st(.5,.8,c.n2))
    q=p&(y>0); u=np.arctan2(-x,y)*np.hypot(x,y); ecrit(c,q,u,z-1.335,'貸傘',.30,'2a1a1c',.92,vertical=True)   # parapluie prete par une boutique, jamais rendu
    m(p,'f6b080',.22*st(.35,.9,c.nz)); c.glow[p]=.20
    e=c.M('oeil'); d=np.hypot(x,z-OEIL.z+.004)/RO; E=lambda v,w=.03:st(w,-w,v); m(e,'fbf4e0'); m(e,'e8a89a',.55*st(.66,1.0,d)); t=np.arctan2(z-OEIL.z,x); m(e,'c8483a',.75*(d>.56)*st(.10,.03,np.abs(((t*7/np.pi+.06*np.sin(d*30))%1)-.5))*st(.54,.80,d)); m(e,'3a1a10',E(d-.52)); m(e,'f0a828',E(d-.475)); m(e,'ffd868',.8*E(d-.40)*st(.3,-.5,(z-OEIL.z)/RO)); m(e,'120a0c',E(d-.25)); m(e,'ffffff',E(np.hypot(x-.022,z-OEIL.z-.024)/RO-.12)); m(e,'ffffff',.8*E(np.hypot(x+.020,z-OEIL.z+.026)/RO-.06)); c.glow[e]=.70
    b=c.M('paup'); m(b,'6e2012',.6*st(.4,.8,noise(c.pos,80,3))); l=c.M('levre'); m(l,'6e1c10',.5*st(.5,.8,c.n2)); m(c.M('bouche'),'140508',.7*st(1.36,1.30,z)); t=c.M('langue'); m(t,'a83252',.75*st(.0055,.0020,np.abs(x-.012-(1.335-z)*.075))); m(t,'f490a4',.6*st(.5,.8,noise(c.pos,120,3))); c.glow[t]=.35; c.glow[c.M('dent')]=.4
    s=c.M('skin'); m(s,'f0c4a4',.35*c.one); j=s&(z<.80)&(ax<.12); k=noise(np.stack([np.arctan2(x,-y)*.075+z*.10,z*.16,c.one*0],1),420,8); m(j,'5a3828',.62*st(.62,.74,k)*st(.80,.70,z)*st(.24,.30,z)); m(s&(np.abs(z-.535)<.020)&(y<0)&(ax<.03),'c87e66',.5)
    peindre_bois=c.M('bois'); m(peindre_bois,'6a4420',.55*(np.abs((y*34+c.n1*2.2)%1-.5)<.10)); m(c.M('tabi'),'c8c4b8',.5*st(.5,.8,c.n1)); c.glow[c.M('tabi')]=.25
    b=c.M('etiquette'); u,w=plan(c,TAG[0]); b=b&(c.ny<-.2); m(b,'f8ecc8'); m(b&(np.maximum(np.abs(u)-.029,np.abs(w)-.044)>-.0006)&(np.maximum(np.abs(u)-.029,np.abs(w)-.044)<.0012),'b8342a'); ecrit(c,b,u+.0,w-.004,'忘れ物',.074,'2a1c1c',vertical=True); c.glow[b]=.5
