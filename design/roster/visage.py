"""Visages feminins : une fiche de forme par personnage (FACES), qui sert a la fois au maillage et a la peinture.
visage(b,'ada',...) remplace b.head(fem=True,...) et portrait(c,'ada',...) remplace c.face(fem=True,...)."""
from tslib import *
# menton, machoire, bouche, pommettes, tempes, front : demi-largeurs ; L : longueur ajoutee en bas ; ch : menton en avant
# nez : nw largeur, nl saillie, nb bosse de l'arete, nz hauteur du bout, nt bout releve, ns epaisseur du bout
# yeux : ew eh demi-axes, ex ecart, ez hauteur, tilt inclinaison ; joue, creux, arcade : reliefs
# bouche : mw demi-largeur, lu ll levres, mz hauteur, sm sourire (+) ou moue (-) ; sourcils : bt epaisseur, ba arc, bi inclinaison, bz hauteur
BASE=dict(chin=.034,jaw=.049,mou=.061,che=.070,tem=.077,fro=.076,L=0,ch=0,nw=1,nl=1,nb=0,nz=0,nt=0,ns=1,nx=0,ew=.0195,eh=.0100,ex=.034,ez=1.760,tilt=.10,joue=.006,jz=1.712,creux=.012,arc=.003,cave=0,mw=.026,lu=.0085,ll=.0085,mz=1.677,sm=0,lv=.003,bt=.0024,ba=.004,bi=0,bz=1.786,rid=0,tac=0,grid='mid',cl=0)
FACES=dict(
 # ovale long, nez aquilin fin, sourcils hauts tres arques, petite bouche
 ada=dict(chin=.026,jaw=.044,mou=.055,che=.068,tem=.074,L=.012,nw=.80,nl=1.12,nb=.006,nz=-.003,ew=.0185,eh=.0108,ex=.0325,tilt=.04,joue=.005,mw=.021,lu=.0070,ll=.0085,mz=1.672,bt=.0017,ba=.0085,bz=1.788),
 # losange : pommettes marquees, menton net (visage valide : mesure)
 alba=dict(chin=.031,jaw=.050,mou=.063,che=.076,tem=.077,L=.003,nw=.92,nl=.95,ew=.0205,tilt=.16,joue=.009,jz=1.716,mw=.029,lu=.0082,ll=.0095,sm=5,bi=.10,grid='min'),
 # rond et large, nez court et large, levres pleines, yeux ecartes
 itzel=dict(chin=.036,jaw=.060,mou=.075,che=.084,tem=.080,L=-.008,nw=1.38,nl=.74,nz=.003,ns=1.15,ew=.0215,eh=.0122,ex=.0385,ez=1.757,tilt=.20,joue=.009,mw=.027,lu=.0095,ll=.0125,mz=1.679,lv=.0045,bt=.0034,ba=.002,bi=.14,bz=1.785),
 # long et carre, nez large, bouche large et pleine
 juno=dict(chin=.043,jaw=.060,mou=.068,che=.075,tem=.079,L=.006,nw=1.55,nl=.82,nb=-.003,ns=1.1,ew=.0200,eh=.0100,ex=.0375,tilt=.06,joue=.007,mw=.033,lu=.0105,ll=.0130,mz=1.673,sm=6,lv=.0055,bt=.0034,ba=.003,bz=1.787),
 # carre, pommettes larges et hautes, yeux etroits, bouche droite et mince
 katya=dict(chin=.045,jaw=.068,mou=.078,che=.085,tem=.080,L=-.004,ch=.003,nw=.95,nl=.78,nz=.004,nt=.003,ew=.0205,eh=.0082,ex=.0365,ez=1.757,tilt=.20,joue=.010,jz=1.722,mw=.025,lu=.0045,ll=.0065,mz=1.674,sm=-3,bt=.0030,ba=-.001,bi=0.1,bz=1.781),
 # rond, joues pleines, nez en trompette, petite bouche en coeur, taches de rousseur
 lucienne=dict(chin=.032,jaw=.060,mou=.075,che=.080,tem=.077,L=-.009,nw=1.0,nl=.72,nb=-.004,nz=.006,nt=.006,ew=.0205,eh=.0130,ex=.0350,ez=1.757,tilt=-.04,joue=.012,jz=1.703,creux=.009,mw=.018,lu=.0100,ll=.0095,mz=1.680,sm=8,lv=.0045,bt=.0019,ba=.0075,bz=1.789,tac=1),
 # trapu : machoire large, gros nez retrousse, grande bouche, sourcils epais
 margot=dict(chin=0.044,jaw=0.066,mou=.077,che=.078,tem=.075,L=.003,ch=.004,nw=1.45,nl=1.0,nb=-.004,nz=.003,nt=.004,ns=1.2,ew=.0185,eh=.0100,ex=.0350,tilt=-.06,joue=.010,jz=1.706,mw=0.03,lu=.0070,ll=0.01,mz=1.673,sm=5,bt=0.0034,ba=.003,bi=0.05,bz=1.783,rid=0),
 # tres long et etroit, menton pointu en galoche, nez long busque, paupieres lourdes
 melisande=dict(chin=0.022,jaw=0.038,mou=.050,che=.068,tem=.073,L=0.012,ch=0.004,nw=.82,nl=1.22,nb=.008,nz=-.008,nt=-.005,ew=.0205,eh=.0098,ex=.0330,tilt=.24,joue=.009,jz=1.722,cave=.005,mw=0.027,lu=.0055,ll=.0075,mz=1.669,sm=5,bt=.0020,ba=.010,bi=.10,bz=1.788,rid=0.35),
 # allonge et regulier, long nez droit, grands yeux en amande, levres pleines
 nefret=dict(chin=.034,jaw=.050,mou=.060,che=.072,tem=.076,L=.010,nw=.95,nl=1.05,nb=.009,nz=-.003,ew=.0240,eh=.0100,ex=.0365,tilt=.12,joue=.008,jz=1.720,mw=.024,lu=.0095,ll=.0120,mz=1.671,lv=.005,bt=.0030,ba=.006,bi=.05,bz=1.787),
 # triangle : menton tres fin, petit nez, yeux de chat
 nyx=dict(chin=.017,jaw=.036,mou=.054,che=.073,tem=.078,L=-.004,nw=.75,nl=.70,nz=.004,nt=.002,ew=.0215,eh=.0112,ex=.0350,ez=1.757,tilt=.34,joue=.006,jz=1.720,mw=.019,lu=.0070,ll=.0095,mz=1.677,bt=.0024,ba=.003,bi=.24,bz=1.784),
 # rectangle long d'aristocrate, nez a bosse, levres fines, paupieres tombantes, pattes d'oie
 ophelia=dict(chin=.040,jaw=.056,mou=.061,che=.066,tem=.074,L=.015,ch=.002,nw=.92,nl=1.22,nb=.010,nz=-.004,ew=.0185,eh=.0098,ex=.0320,tilt=-.10,joue=.004,cave=.003,mw=.022,lu=.0055,ll=.0070,mz=1.668,sm=-3,bt=.0016,ba=.011,bz=1.791,rid=0.5),
 # coeur : joues douces, petit menton, petit nez, tres grands yeux (visage valide : mesure)
 rosa=dict(bi=-0.05,chin=0.026,jaw=0.046,mou=.063,che=.076,tem=.079,L=-.005,nw=.82,nl=.74,nz=.003,nt=.003,ew=.0225,eh=.0140,ex=.0355,ez=1.758,tilt=.10,joue=.009,jz=1.708,creux=.010,mw=.023,lu=.0090,ll=.0100,mz=1.679,sm=7,bt=.0021,ba=0.0065,bz=1.789,grid='low'),
 # joues creuses, menton carre, nez casse, yeux etroits
 rouille=dict(chin=0.038,jaw=0.054,mou=.057,che=.078,tem=.079,L=.004,ch=.004,nw=1.15,nl=1.05,nb=.010,nx=.006,nz=-.001,ns=1.05,ew=.0195,eh=.0078,ex=.0350,tilt=.02,joue=.012,jz=1.726,cave=0.0065,mw=.028,lu=.0045,ll=0.0078,mz=1.671,sm=-4,bt=0.0027,ba=-.001,bi=0.14,bz=1.78,rid=0.3),
 # long, machoire large, immense sourire, grands yeux, grain de beaute
 roxy=dict(chin=.037,jaw=.058,mou=.070,che=.075,tem=.077,L=.009,nw=1.1,nl=.88,nt=.003,ew=.0220,eh=.0125,ex=.0365,tilt=.16,joue=.010,jz=1.712,mw=0.033,lu=.0085,ll=0.012,mz=1.672,sm=6,lv=.005,bt=.0030,ba=.007,bi=.12,bz=1.788),
 # large et massif, grosse machoire, nez plat et large, sourcils bas et epais, rousseurs
 sigrun=dict(chin=0.049,jaw=0.074,mou=.084,che=.086,tem=.081,L=.004,ch=.006,nw=1.55,nl=.80,nb=.003,ns=1.1,ew=.0185,eh=.0088,ex=.0385,ez=1.756,tilt=-.02,joue=.009,jz=1.716,arc=.007,mw=.032,lu=.0055,ll=.0090,mz=1.672,sm=-2,bt=0.0042,ba=.001,bi=0.13,bz=1.779,rid=0.2,tac=1),
)
def fiche(i): return {**BASE,**FACES[i]}
def coupe(F):
    """profil : z, avant, demi-largeur, arriere"""
    zb=1.627-F['L']; ch=F['ch']; t=zb+.026; j=lambda p,q,k:lerp(p,q,k)
    return [(zb,.076+ch,F['chin']*.62,0.),(zb+.006,.090+ch,F['chin'],.02),(t,.092+ch*.8,F['jaw'],.05),(1.680,.0885+ch*.2,F['mou'],.072),(1.712,.0880,F['che'],.087),(1.736,.0870,j(F['che'],F['tem'],.5),.093),(1.760,.0860,F['tem'],.095),(1.788,.0885,F['fro'],.098),(1.822,.087,.076,.098),(1.862,.068,.064,.084),(1.892,.036,.034,.050)]
def tour(R,z):
    q=[r[0] for r in R]; return [float(np.interp(z,q,[r[k] for r in R])) for k in(1,2,3)]
def relief(F,x,z):
    g=lambda a,b_:math.exp(-a*a-b_*b_); a=abs(x); ex,ez,mz=F['ex'],F['ez'],F['mz']; zb=1.627-F['L']
    return (-F['creux']*g((a-ex)/.022,(z-ez)/.0165)+.0055*g((a-ex)/.013,(z-ez)/.012)+F['arc']*g((a-ex)/.030,(z-F['bz'])/.010)
        +F['joue']*g((a-ex-.013)/.022,(z-F['jz'])/.0165)-F['cave']*g((a-ex-.014)/.016,(z-1.688)/.017)+.0030*g(x/.028,(z-mz-.002)/.015)
        +F['lv']*(g(x/(F['mw']*.75),(z-mz-F['lu']*.5)/.0042)+g(x/(F['mw']*.7),(z-mz+F['ll']*.55)/.0048))-.0025*g(x/.020,(z-mz+F['ll']+.006)/.0045)+.0055*g(x/max(.015,F['chin']*.65),(z-zb-.018)/.010))
def peau(F,R,x,z,d=0):
    f,a,_=tour(R,z); s_=min(1,abs(x)/a)**1.25; return V((x,HY-f*sp(math.sqrt(max(0,1-s_*s_)),2.5)-relief(F,x,z)-d,z))
def visage(b,i,w=1.0,**kw):
    F=fiche(i); R=coupe(F); b.head(fem=True,w=w,nose=(1,0,1),shell=False,**kw); zb=R[0][0]; mz=F['mz']; ez=F['ez']; G=F['grid']
    U_=dict(mid=[0,.11,.24,.38,.53,.68,.84],low=[0,.14,.32,.52,.76],min=[0,.20,.45,.72])[G]; T=dict(mid=(90,120,152),low=(90,122,153),min=(90,120,150))[G]
    zs=dict(mid=[zb,zb+.006,zb+.018,zb+.028,mz-F['ll']-.006,mz-F['ll']*.55,mz,mz+F['lu']*.55,mz+F['lu']+.006,1.704,1.722,1.738,ez-.006,ez+.006,ez+.017,1.790,1.822,1.862,1.892],
            low=[zb,zb+.006,zb+.026,mz-F['ll']*.6,mz+F['lu']*.6,1.704,1.726,1.745,ez+.001,1.776,1.792,1.822,1.862,1.892],min=[zb,zb+.006,zb+.026,1.677,1.706,1.733,ez,1.784,1.822,1.862,1.892])[G]
    # rangees croissantes et espacees : deux rangees croisees replieraient la peau
    q=[]
    for z in sorted(zs):
        if not q or z-q[-1]>.0032: q.append(z)
    zs=q; O=[]
    for z in zs:
        f,a,k=tour(R,z); h=[peau(F,R,a*u,z) for u in U_]+[V((a*sp(math.sin(t),2.5),HY-(f if t<1.6 else k)*sp(math.cos(t),2.5),z)) for t in map(math.radians,T)]; O.append(h+[V((0,HY+k,z))]+[V((-p.x,p.y,p.z)) for p in h[:0:-1]])
    b.loft('skin',O,HD)
    # nez : racine, arete, bout, narines
    n,l,o=F['nw'],F['nl'],F['nx']; q=1.720+F['nz']; N=[]
    for z,a,p,t,u,x in((ez+.017,.0095,.0015,.45,0,0),(lerp(q,ez+.017,.62),.0100,.0070*l+F['nb']*.7,.45,0,o*.6),(lerp(q,ez+.017,.34),.0125,.0170*l+F['nb'],.45,0,o),(q,.0170,.0265*l,.45*F['ns'],.002+F['nt'],o*.3),(q-.010,.0130,.0120*l,.50,.001+F['nt']*.3,0)):
        r=lambda xx,d,dz=0:peau(F,R,xx,z,d)+Z*dz; N.append([r(-a*n,-.010),r(-a*t*n,p,u)+X*x,r(a*t*n,p,u)+X*x,r(a*n,-.010)])
    b.loft('skin',N,HD)
def portrait(c,i,iris='3f7f96',lid='4a2014',lip='a5523f',brow=None,shadow=None,blush='c4553a',lash=1.0,half=0.0,white='f2ead8',lines=0):
    F=fiche(i); m,ax,z=c.mix,c.ax,c.z; hd=c.M('skin')&(z>1.59)&(ax<.115); fr=hd&(c.y<-.03); fa=fr&(c.ny<-.05); c.hd=hd; ew,eh,x0=F['ew'],F['eh'],F['ex']; g=lambda u,v:np.exp(-u*u-v*v)
    m(fr,blush,.55*g((ax-x0-.018)/.018,(z-F['jz']+.002)/.015)); m(hd&(c.y<HY-.112)&(z<1.75)&(z>1.70)&(ax<.03),blush,.32)
    m(fr,'7a3a2c',.30*g((ax-x0-.016)/.016,(z-1.690)/.014)*min(1,F['cave']/.006)); m(fr,'8a4838',.22*g(ax/.018,(z-F['mz']+F['ll']+.006)/.004))
    dx=ax-x0; ex=dx/ew; ez=z-F['ez']-F['tilt']*dx; e=eh*np.sqrt(np.clip(1-ex**2,0,1)); up=e*(.76-half); lo=-e*.80
    m(fa,shadow or lid,(.72 if shadow else .50)*st(1.8,.75,np.hypot(ex,(ez-.002)/(.0150*eh/.0098))))
    ins=(np.abs(ex)<1)&(ez<up)&(ez>lo); m(fa&ins,white); xi=dx+.001; q=np.hypot(xi,ez-.0002); r=min(.0102,.0078*eh/.0100)
    m(fa&ins&(q<r),iris); m(fa&ins&(q<r)&(q>r*.80),'1a1010',.45); m(fa&ins&(q<r*.48),'050505'); m(fa&ins&(np.hypot(xi*np.sign(c.x)+.0024,ez-.0032)<.0017),'ffffff')
    m(fa&(np.abs(ex)<1.15)&(np.abs(ez-up-.0010*lash)<.0021*lash),'140a08'); m(fa&(np.abs(ex)<1)&(np.abs(ez-lo+.0006)<.0008),lid,.8); m(fa&(ex>.72)&(ex<1.5)&(np.abs(ez-.004-(ex-1)*.006)<.0016),'140a08')
    if brow:
        k=(ax-x0)/.024; w=F['bt']*(1.15-.35*np.clip(k,-1,1)); m(fa&(np.abs(k)<1)&(np.abs(z-F['bz']-F['bi']*(ax-x0)-F['ba']*(np.cos((k-.25)*1.5)-.6))<w),brow)
    # bouche : arc de Cupidon, coins qui montent ou descendent
    k=np.clip(1-(ax/F['mw'])**2,0,1); zz=z-F['mz']-F['sm']*(ax**2-F['mw']**2*.35); u=F['lu']*k**.75*(1-.22*np.exp(-(ax/.0045)**2)); l=F['ll']*k**.6
    m(fr&(ax<F['mw'])&(zz<u)&(zz>-l),lip); m(fr&(ax<F['mw']*.45)&(np.abs(zz+l*.5)<l*.16),'ffffff',.22); m(fr&(ax<F['mw']*1.05)&(np.abs(zz+.0003)<.0011),'4a1614',.9)
    a=F['rid']
    if a:   # rides : pattes d'oie, cernes, sillons
        for q in(-.30,.05,.40): m(fa&(dx>ew*1.25)&(dx<ew*1.75)&(np.abs(ez+.001-q*(dx-ew))<.0008),lid,.55*a)
        m(fa&(np.abs(ex)<.95)&(np.abs(ez+eh*.8+.0055+.002*ex**2)<.0009),lid,.5*a); m(hd&(z<1.712)&(z>1.664),lid,.55*a*st(.0030,.0006,np.abs(ax-(.024+(1.712-z)*.42)))); m(fr&(ax<.035)&(np.abs(z-1.812+ax**2*3)<.0009),lid,.4*a)
    if F['tac']:   # taches de rousseur : points semes, les memes des deux cotes a un decalage pres
        R=np.random.RandomState(len(i)*7+ord(i[0]))
        for sg in(-1,1):
            for _ in range(15): px,pz,pr=sg*(.014+R.rand()*.042),1.716+R.rand()*.022,.0010+R.rand()*.0007; m(fr&(np.hypot(c.x-px,z-pz)<pr),'a8583a',.6)
