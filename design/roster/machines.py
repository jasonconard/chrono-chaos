"""Pieces et main-d'oeuvre : ce que les robots partagent (caissons, gaines, cadrans, rivets, grilles, cheminee, accessoires).
Chaque accessoire est une fonction nommee, posee sur la tete ou le corps commun : chars/ et le createur (parts_machines_homme.py, parts_tete.py) s'en servent tous les deux."""
from menagerie import *
UA={'upper_arm.L':1};FA={'forearm.L':1};EP={'clavicle.L':.35,'upper_arm.L':.65};GENOU={'thigh.L':.5,'shin.L':.5}

# ================= formes =================
def caisson(b,pid,rows,w,side='C',n=16,e=5,x=0,caps=(1,1)):
    """caisson aux coins ronds : rows (z,a,c,y) de bas en haut"""
    b.loft(pid,[ring((x,y,z),a,c,n,e=e,ph=.5) for z,a,c,y in rows],w,side,caps)
def annele(t0,t1,n,r0,r1,q=.92):
    """sections d'une gaine annelee, pour arm() ou leg()"""
    o=[]
    for i in range(n): t=lerp(t0,t1,i/n); d=(t1-t0)/n; o+=[(t,r0,r0*q),(t+d*.25,r1,r1*q),(t+d*.70,r1,r1*q)]
    return o+[(t1,r0,r0*q)]
def accordeon(b,pid,z0,z1,n,a,c,y=0,w=None,creux=.88):
    """taille en soufflet, qui plie entre le bassin et le buste"""
    R=[]
    for i in range(n): z=lerp(z0,z1,i/n); d=(z1-z0)/n; R+=[(z,creux),(z+d*.3,1),(z+d*.75,1)]
    b.loft(pid,[ring((0,y,z),a*k,c*k,14,e=2.6,ph=.5) for z,k in R+[(z1,creux)]],w or (lambda v:(lambda t:{'hips':1-t,'spine':t})(sst(z0,z1,v.z))),caps=(0,0))
def rivets(b,pid,P,r,w,side='C',n=5):
    """tetes de rivets : P = (point, dehors)"""
    for p,d in P: disc(b,pid,p,d,((-.002,r),(r*.45,r*.72),(r*.6,r*.15)),w,side,m=n)
def cadran(b,c,q,r,w,cercle='laiton',fond='cadran',side='C',m=16):
    """manometre : cercle bombe, fond peint par peindre_cadran"""
    disc(b,cercle,c,q,((-.012,r*1.02),(.004,r*1.20),(.012,r*1.16),(.013,r*1.0),(.006,r*.98)),w,side,m=m); disc(b,fond,c,q,((.004,r*1.0),(.0065,r*.5),(.007,r*.05)),w,side,m=m)
def peindre_cadran(c,m,p,q,r,aig=-35,vert='3f8f5a',rouge='d8382e',fond='fbf3dc',encre='2a2420'):
    """graduations, zone rouge et aiguille ; aig en degres, 0 en haut, positif vers la droite du lecteur"""
    q_,u,v=repere(q); P=np.stack([c.x,c.y,c.z],1)-np.array(tuple(p)); a=-P@np.array(tuple(u)); h=P@np.array(tuple(v)); d=np.hypot(a,h)/r; t=np.degrees(np.arctan2(a,h)); m=m&(d<1.05); c.mix(m,fond)
    c.mix(m&(d>.70)&(d<.84)&(t>-120)&(t<=62),vert,.85); c.mix(m&(d>.70)&(d<.84)&(t>62)&(t<122),rouge,.95); c.mix(m&(d>.62)&(d<.90)&(np.abs(t)<125)&(np.abs(((t+126)/21)%1-.5)>.42),encre,.9)
    g=math.radians(aig); l=a*math.sin(g)+h*math.cos(g); e=np.abs(a*math.cos(g)-h*math.sin(g)); c.mix(m&(l>-.22*r)&(l<.72*r)&(e<.055*r*(1.25-l/r)),encre); c.mix(m&(d<.13),rouge); c.glow[m]=.35
def grille(b,pid,c,l,h,n,w,q=(0,-1,0),e=.005):
    """barreaux horizontaux"""
    c=V(c); q=V(q).normalized(); u=q.cross(Z).normalized(); v=u.cross(q)
    for i in range(n): b.box(pid,c+v*lerp(-h,h,i/(n-1)),(l,e,h/n*.62),w,ax=u,ay=q,az=v,bev=.25)
def cheminee(b,p,h,r,w,pid='tole',bord='laiton',dedans='suie',n=14,coude=None,k=1.0):
    """tuyau de poele : bague en bas, chapeau evase en haut"""
    p=V(p); g=lambda z,a:[p+V((a*k*math.sin(t),-a*k*math.cos(t),z*k)) for t in(2*math.pi*i/n for i in range(n))]
    b.loft(pid,[g(0,r*.96),g(h*.80,r),g(h*.86,r*1.0)],w,caps=(0,0)); b.loft(bord,[g(h*.84,r*.98),g(h*.86,r*1.14),g(h*.97,r*1.22),g(h,r*1.18),g(h*.99,r*.96),g(h*.86,r*.92)],w,caps=(0,0)); b.loft(dedans,[g(h*.88,r*.93),g(h*.885,r*.05)],w,caps=(0,1)); b.loft(bord,[g(-.002,r*.98),g(.002,r*1.10),g(.020,r*1.10),g(.024,r*.98)],w,caps=(0,0))
def antenne(b,p,L,w,pid='chrome',boule='rouge',incl=(0,0),r=.0045,k=1.0):
    p=V(p); d=V((incl[0],incl[1],1)).normalized(); b.tube(pid,[p,p+d*L*.5*k,p+d*L*k],[(r*1.3*k,)*2,(r*k,)*2,(r*.8*k,)*2],w,n=6,up=X); disc(b,pid,p,d,((-.004,.016*k),(.006*k,.014*k),(.012*k,.007*k)),w,m=10); b.ball(boule,p+d*(L+.012)*k,.0155*k,w,n=9,m=5)
def bielle(b,pid,p,q,r,w,side='B',tige=None):
    """piston : fourreau, puis tige brillante"""
    p,q=V(p),V(q); d=q-p; b.tube(pid,[p,p+d*.58],[(r,r)]*2,w,side,n=7,up=X); b.tube(tige or pid,[p+d*.55,q],[(r*.58,r*.58)]*2,w,side,n=6,up=X)
def rotule(b,pid,c,r,l,w,side='B',ax=None,n=12):
    """articulation en tambour, axe ax"""
    c=V(c); ax=V(ax or X).normalized(); u=ax.cross(Z if abs(ax.z)<.9 else Y).normalized(); v=ax.cross(u); b.loft(pid,[[c+ax*x+(u*math.cos(t)+v*math.sin(t))*q for t in(2*math.pi*i/n for i in range(n))] for x,q in((-l,r*.62),(-l*.92,r),(l*.92,r),(l,r*.62))],w,side)
def main_metal(b,pid,side='B',fat=1.0,trois=False):
    """gant articule : la main commune, une manchette et des phalanges"""
    b.hand(pid,side,fingers=((.013,1.06),(-.031,1.0)) if trois else ((.018,1.),(-.010,1.),(-.037,.90)),fat=fat)
def rouille(c,*n,a=.8,s=(.52,.70),f=26,g=5,teintes=('9a4a22','c8743a','5a2a16')):
    """plaques de rouille, plus denses vers le bas des pieces"""
    m=c.M(*n); q=noise(c.pos,f,g); c.mix(m,teintes[0],a*st(s[0],s[1],q)); c.mix(m,teintes[1],a*.8*st(.60,.80,q)*st(.4,.7,c.n2)); c.mix(m,teintes[2],a*.6*st(.70,.85,noise(c.pos*np.array([1,1,.35]),34,g+1)))
def usure(c,*n,col='c8ccd4',a=.8,s=(.68,.78),f=30,g=9): c.mix(c.M(*n),col,a*st(s[0],s[1],noise(c.pos,f,g)))
def zebra(c,m,u,clair,sombre,pas=.09): c.mix(m,clair); c.mix(m,sombre,st(.52,.48,(u/pas)%1)*st(-.02,.02,(u/pas)%1))

# ================= accessoires =================
def papiers(b,c,d,w,pid='papier',l=.070,n=5,k=1.0,pli=.020,side='C',larg=None):
    """bourrage : feuille en accordeon qui sort d'une fente vers d"""
    c=V(c); d=V(d).normalized(); u=(larg and V(larg) or d.cross(Z)).normalized(); v=u.cross(d); R=[]
    for i in range(n+1): t=i/n; p=c+d*t*.105*k+v*(pli*(1 if i%2 else -1)*(.35+t)*k-.030*t*t*k); s=1+.10*math.sin(i*2.1); R.append([p-u*l*k*s,p+u*l*k*s+v*.006*math.sin(i*3),p+u*l*k*s+v*(.003+.006*math.sin(i*3)),p-u*l*k*s+v*.003])
    b.loft(pid,R,w,side)
def boulette(b,pid,c,r,w,side='C',g=1): 
    """feuille roulee en boule"""
    i=len(b.v); b.ball(pid,c,r,w,side,n=7,m=5)
    for j in range(i,len(b.v)): p=V(b.v[j]); q=V((abs(c[0])*(1 if p.x>0 else -1) if side=='B' else c[0],c[1],c[2])); b.v[j]=tuple(q+(p-q)*(1+.28*math.sin((j-i)*7.3*g)))
def gyrophare(b,p,w,socle='acier',verre='gyro',k=1.0):
    p=V(p); disc(b,socle,p,Z,((-.004,.036*k),(.012*k,.034*k),(.016*k,.028*k)),w,m=12); disc(b,verre,p,Z,((.012*k,.027*k),(.040*k,.026*k),(.054*k,.018*k),(.060*k,.004*k)),w,m=12)
def barriere(b,p,d,L,w,pid='barre',socle='acier',l=.026,e=.012,ax=X):
    """barriere levee, a bandes rouges et blanches (peintes) ; un feu au bout"""
    p=V(p); d=V(d).normalized(); a=V(ax); a=(a-d*a.dot(d)).normalized(); b.box(pid,p+d*L/2,(l,e,L/2),w,ax=a,ay=d.cross(a),az=d,bev=.06); b.ball('gyro',p+d*(L+.012),.016,w,n=8,m=4)
def trousseau_porte(b,c,w,laiton='laiton',k=1.0,q=(1,0,0)):
    """la poignee de la porte disparue, sa plaque et sa cle"""
    c=V(c); q=V(q).normalized(); u=q.cross(Z).normalized(); b.box(laiton,c,(.024*k,.005*k,.066*k),w,ax=u,ay=q,az=Z,bev=.12); disc(b,laiton,c+Z*.022*k,q,((.004,.011*k),(.022*k,.009*k),(.026*k,.022*k),(.040*k,.027*k),(.050*k,.018*k),(.053*k,.004*k)),w,m=10)
    p=c-Z*.030*k+q*.006; b.tube(laiton,[p,p-Z*.060*k+q*.010*k],[(.0042*k,.0042*k)]*2,w,n=5,up=q); disc(b,laiton,p-Z*.066*k+q*.010*k,q,((-.003*k,.016*k),(.003*k,.016*k)),w,m=9)
def tartines(b,p,w,pain='pain',croute='croute',k=1.0,h=(.050,.034)):
    """deux tranches qui sautent du grille-pain, l'une plus haut que l'autre"""
    p=V(p)
    for y,z,r in((-.026,h[0],-5),(.026,h[1],7)):
        a=math.radians(r); A_=V((math.cos(a),0,math.sin(a))); C=V((-math.sin(a),0,math.cos(a))); o=p+V((0,y*k,z*k)); F_=[(-.92,-1),(.92,-1),(1,.30),(1.10,.62),(.86,1),(-.86,1),(-1.10,.62),(-1,.30)]
        b.loft(croute,[[o+A_*x*.052*k*s+C*q*.050*k*s+Y*d*k for x,q in F_] for d,s in((-.0085,.94),(-.0085,1),(.0085,1),(.0085,.94))],w,caps=(0,0)); b.loft(pain,[[o+A_*x*.052*k*.93+C*q*.050*k*.93+Y*d*k for x,q in F_] for d in(-.0078,.0078)],w)
def plumet_menage(b,p,d,w,manche='manche',plume='plume',autre='rose',k=1.0):
    """plumeau : deux rangs de plumes de deux couleurs, ouvertes au bout d'un manche"""
    p=V(p); d=V(d).normalized(); u=d.cross(X).normalized(); v=d.cross(u); b.tube(manche,[p,p+d*.21*k],[(.0095*k,)*2,(.0085*k,)*2],w,n=6,up=X)
    for m,h,L,o,a0 in((7,.185,.120,.95,0),(6,.205,.150,.42,.5)):
        for i in range(m): t=2*math.pi*(i+a0)/m; e=u*math.cos(t)+v*math.sin(t); feather(b,plume if (i+(m==6))%2 else autre,p+d*h*k+e*.008*k,(d+e*o).normalized(),L*k,.034*k,w,nrm=tuple((e-d*o*.4).normalized()))
def fer(b,semelle='chrome',corps='coque',poignee='noir',k=1.0):
    """fer a repasser en guise de soulier"""
    K_=b.K; f=lambda t,x,z:K_.fb+(K_.fd*t+K_.fs*x)*k+Z*z*k; S_=[(-.095,.050),(-.090,.062),(.02,.070),(.10,.060),(.17,.038),(.225,.010)]
    def tour(z,s,d=0): return [f(t*s+d,x*s,z) for t,x in S_]+[f(t*s+d,-x*s,z) for t,x in S_[::-1]]
    b.loft(semelle,[tour(.0,.97),tour(.004,1.02),tour(.030,1.02),tour(.034,.96)],FT,'B'); b.loft(corps,[tour(.032,.95),tour(.060,.90),tour(.088,.74,-.006),tour(.098,.50,-.012)],FT,'B',caps=(0,1)); b.tube(poignee,lisse([f(.115,0,.066),f(.105,0,.118),f(.060,0,.140),f(.010,0,.138)],7),[(.014*k,.014*k)]*7,FT,'B',n=7,up=K_.fs)
def roulettes(b,pid,axe,k=1.0,coque=None):
    """deux roulettes jumelles devant, une derriere"""
    K_=b.K; f=lambda t,x,z:K_.fb+(K_.fd*t+K_.fs*x)*k+Z*z*k
    for t,r,x in((.120,.036,.030),(-.050,.030,.026)):
        for s in(-1,1): rotule(b,pid,f(t,s*x,r/k*k),r*k,.014*k,FT,'B',K_.fs,12)
        b.tube(axe,[f(t,-x*1.6,r),f(t,x*1.6,r)],[(.009*k,.009*k)]*2,FT,'B',n=6)
    if coque: b.loft(coque,[[f(t,x*w,z) for x,z in((-1,.050),(1,.050),(1,h*.72),(.6,h),(-.6,h),(-1,h*.72))] for t,w,h in((-.082,.030,.074),(-.070,.044,.092),(.0,.052,.112),(.090,.058,.096),(.150,.054,.078),(.166,.040,.066))],FT,'B')
def tablier(b,pid,bord,rows,w=None,n=9,t=46):
    """tablier court a volant"""
    arcs(b,pid,rows,-t,t,n,w,th=.006); z,a,c,y=rows[-1][:4]; q=arc(z,a+.004,c+.004,y,-t,t,n*2+1); R=[[p+V((0,0,.010)) for p in q],[V((p.x*(1.05 if i%2 else 1.0),p.y*(1.06 if i%2 else 1.0),p.z-.034)) for i,p in enumerate(q)]]; b.loft(bord,[r+[V((p.x*.985,p.y*.985,p.z)) for p in r[::-1]] for r in R],w or b.K.wS)
