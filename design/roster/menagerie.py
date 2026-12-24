"""Basse-cour et Cie : ce que les six animaux et plantes humanoides partagent (yeux, plumes, pattes, pinces, coquille, accessoires).
Chaque accessoire est une fonction nommee, posee sur la tete ou le corps commun : chars/ et le createur (parts_menagerie_homme.py, parts_tete.py) s'en servent tous les deux.
Les tetes ne sont jamais des masques : bec, museau, carapace et antennes suivent l'os de la tete, qui reste a sa place."""
from manoir import *

# ================= tetes =================
def tour_(z,f,a,k,y,n=20,e=2.2,d=0,h=0): return [V(((a+d)*sp(math.sin(t),e),y-((f if math.cos(t)>0 else k)+d)*sp(math.cos(t),e),z+h*math.cos(t))) for t in(2*math.pi*i/n for i in range(n))]
def cou_tete(v):
    """poids d'une tete et de son cou d'un seul tenant"""
    z=v.z
    if z<1.60: t=sst(1.535,1.585,z); return {'chest':1-t,'neck':t}
    t=sst(1.60,1.655,z); return {'neck':1-t,'head':t}
def crane(b,pid,rows,n=20,e=2.2,w=cou_tete): b.loft(pid,[tour_(*r,n,e) for r in rows],w,caps=(0,1))   # rows : (z, avant, demi-largeur, arriere, y)
def museau(b,pid,rows,n=12,e=2.3,w=HD,caps=(1,1)):
    """bec ou museau : rows (y, z, demi-largeur, demi-hauteur), de l'arriere vers le bout"""
    P=[V((0,y,z)) for y,z,_,_ in rows]; R=[]
    for i,(y,z,a,h) in enumerate(rows): t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); R.append(ring(P[i],a,h,n,X,X.cross(t).normalized(),e,.5))
    b.loft(pid,R,w,caps=caps)
def repere(q): q=V(q).normalized(); u=q.cross(Z).normalized(); return q,u,u.cross(q)
def oeil(b,c,q,r,ry=None,lid=.3,tilt=0,bas=None,pid='oeil',paup='paup',cotes=(-1,1),w=HD,n=12):
    """oeil bombe et sa paupiere : c centre, q regard (cote gauche), lid hauteur du bord (1 ouvert, -1 ferme), tilt : bord penche vers l'exterieur (+ triste, - fache)"""
    ry=ry or r
    for s in cotes:
        o=V((c[0]*s,c[1],c[2])); q_,u,v=repere((q[0]*s,q[1],q[2])); k_=-s   # u va vers la droite du personnage
        e=lambda k,d:[o+q_*d+u*r*k*math.cos(t)+v*ry*k*math.sin(t) for t in(2*math.pi*i/n for i in range(n))]; b.loft(pid,[e(1,-.012),e(.99,r*.18),e(.82,r*.50),e(.48,r*.74),e(.12,r*.82)],w)
        for sens,li in((1,lid),(-1,bas)):
            if li is None: continue
            def P(d,k):
                g=[]
                for i in range(9): t=math.pi*i/8; x=math.cos(t); g.append(o+q_*d+u*r*1.10*k*x+v*sens*max(ry*(li-tilt*x*k_*sens),ry*1.10*k*math.sin(t)))
                return g
            b.loft(paup,[P(-.010,1.0),P(r*.26,1.0),P(r*.64,.84),P(r*.94,.48)],w)
def regard(c,p,q,r,iris='c08a2a',fond='fff6e0',pupille='120c12',ri=.56,rp=.30,fente=None,dx=0,dy=0,pid='oeil',cotes=(-1,1),lueur=.45,anneau=None):
    """peint iris et pupille face au regard, sans les tordre ; fente=(demi-largeur, demi-hauteur) pour une pupille de chevre"""
    q_,u,v=repere(q); m0=c.M(pid); P=np.stack([c.ax,c.y,c.z],1)-np.array(tuple(p)); a=P@np.array(tuple(u))+dx*r; h=P@np.array(tuple(v))-dy*r; s=m0&(np.hypot(P[:,0],np.hypot(P[:,1],P[:,2]))<r*2.2)
    d=np.hypot(a,h); k=r*.05; c.mix(s,fond); c.mix(s,anneau or '2a1c18',st(r*ri+k*1.6,r*ri+k*.4,d)); c.mix(s,iris,st(r*ri*.94+k,r*ri*.94-k,d)); c.mix(s,np.clip(hexc(iris)*1.35+.08,0,1),.7*st(r*ri*.94,r*ri*.5,d)*st(.2*r,-.5*r,h))
    c.mix(s,pupille,st(1.12,.88,np.maximum(np.abs(a)/(fente[0]*r),np.abs(h)/(fente[1]*r))) if fente else st(r*rp+k,r*rp-k,d)); c.mix(s,'ffffff',st(r*.15+k,r*.15-k,np.hypot(a-r*.20*np.sign(c.x),h-r*.24))); c.glow[s]=lueur

# ================= plumes, pattes, pinces =================
def aile(b,pid='rem',t0=.27,t1=.49,n=5,L=.070,base=.030):
    """remiges courtes sous l'avant-bras : elles pendent, sans toucher ni l'arme ni le buste"""
    for i in range(n): k=i/(n-1); t=lerp(t0,t1,k); feather(b,pid,b.at(t,-base*(1-.25*k),-.006),(-U+A*(.55-.5*k)).normalized(),L*(1-.25*k),.017,{'forearm.L':1},'B',nrm=tuple(S))
def main_plumes(b,pid,bout=None,fat=1.05):
    b.hand(pid,fingers=((.013,1.10),(-.031,1.0)),fat=fat)
def queue_plumes(b,pid,p,d,n=5,L=.20,wd=.030,ouvre=.30,w=HP,nrm=(0,-.6,1)):
    """eventail de plumes : p depart, d direction du milieu"""
    d=V(d).normalized()
    for i in sorted(range(n),key=lambda i:-abs(i-(n-1)/2)): k=(i-(n-1)/2); feather(b,pid,V(p)+X*k*.016-V(nrm)*abs(k)*.004,(d+X*k*ouvre).normalized(),L*(1-.06*abs(k)),wd,w,nrm=nrm)
def tibia(b,pid,z1=.40,r=.029,n=8): b.leg(pid,[(z1,r*1.35,r*1.35),(z1-.05,r*1.1,r*1.15),(.26,r,r*1.05),(.165,r*1.05,r*1.12),(.130,r*1.45,r*1.50),(.095,r*1.2,r*1.25),(.050,r*1.05,r*1.1)],n=n,caps=(1,0))
def palme(b,pid,k=1.0):
    """pied palme : trois doigts, la peau tendue entre eux"""
    K=b.K; R=[]; n=7
    for i,(t,w,h) in enumerate(((-.078,.016,.030),(-.055,.030,.056),(.0,.040,.074),(.055,.052,.054),(.115,.074,.036),(.170,.094,.026),(.215,.104,.020))):
        hi,lo=[],[]
        for j in range(n): x=-1+2*j/(n-1); doigt=j%3==0; tt=t+(.034 if doigt else -.004)*(i==6)*(1.3 if j==3 else 1)-.020*abs(x)*(i>3); z=max(.010,h*(1-.40*abs(x)**2)*(1 if doigt or i<3 else .55)); p=K.fb+(K.fd*tt+K.fs*x*w)*k; hi.append(p+Z*z*k); lo.append(p+Z*.002)
        R.append(hi+lo[::-1])
    b.loft(pid,R,FT,'B')
def patte_oiseau(b,pid,ongle,k=1.0):
    """trois doigts devant, un derriere"""
    K=b.K; fb,fd,fs=K.fb,K.fd,K.fs; b.ball(pid,fb+Z*.055+fd*.006,.040*k,FT,'B',n=8,m=4,sq=(1,1.2,.9))
    for dx,l in((-.58,.165),(0,.205),(.58,.165)): d=(fd+fs*dx).normalized(); b.tube(pid,[fb+Z*.050,fb+d*l*.5*k+Z*.044,fb+d*l*k+Z*.018],[(.024*k,.022*k),(.020*k,.020*k),(.013*k,.014*k)],FT,'B',n=6); b.spikes(ongle,[(fb+d*(l-.012)*k+Z*.020,fb+d*(l+.040)*k+Z*.003,.012*k)],FT,'B')
    b.tube(pid,[fb+Z*.046,fb-fd*.060*k+Z*.026],[(.020*k,.020*k),(.013*k,.013*k)],FT,'B',n=6); b.spikes(ongle,[(fb-fd*.052*k+Z*.026,fb-fd*.098*k+Z*.003,.011*k)],FT,'B')
def sabot(b,corne,poil=None,k=1.0):
    """sabot fendu, et la touffe de poils du paturon"""
    K=b.K; fb,fd,fs=K.fb,K.fd,K.fs
    for s in(-1,1):
        o=lambda t,x,z:fb+(fd*t+fs*(s*.026+x))*k+Z*z*k; b.loft(corne,[[o(t0,-w,z),o(t1,-w*.85,z),o(t1+.012,0,z),o(t1,w*.85,z),o(t0,w,z),o(t0-.010,0,z)] for z,t0,t1,w in((.0,-.052,.130,.0245),(.010,-.054,.138,.0255),(.060,-.044,.096,.0240),(.092,-.036,.062,.0220),(.094,-.02,.04,.012))],FT,'B')
    if poil:
        n=12; g=K.legc(.10); b.loft(poil,[[V((g.x+r*math.sin(t),g.y-.010-r*1.12*math.cos(t),z-(.018 if i%2 else 0)*(z<.09))) for i,t in enumerate(2*math.pi*i/n for i in range(n))] for z,r in((.200,.038),(.170,.050),(.110,.064),(.076,.066),(.080,.040))],b.K.wL,'B',caps=(0,0))
def pince(b,coque,ventre,dent=None,side='L',k=1.0,poignet=True):
    """vraie pince de homard a la place de la main : la poignee de l'arme passe entre les deux mors, qui ne la touchent pas"""
    h=lambda a,u,q:b.K.WR+A*a*k+U*u*k+S*q; g=lambda a,q,ru,rq,n=12,e=2.3,du=0:ring(h(a,du,q),ru*k,rq,n,U,S,e,.5)
    if poignet: b.loft(coque,[g(-.110,.0,.040,.036),g(-.104,.0,.056,.050),g(-.060,.0,.062,.054),g(-.022,.0,.050,.044),g(-.018,.0,.036,.032)],{'forearm.L':1},side)
    b.loft(coque,[g(-.030,.0,.030,.030),g(-.012,-.004,.052,.042),g(.030,-.018,.082,.036),g(.085,-.024,.094,.034),g(.135,-.022,.086,.032),g(.185,-.010,.064,.028),g(.235,.014,.036,.022),g(.270,.040,.014,.013),g(.282,.052,.004,.004)],HN,side)
    b.loft(ventre,[g(.0,.006,.040,.022,10),g(.040,.004,.060,.014,10),g(.110,-.001,.058,.012,10),g(.170,.008,.036,.012,10),g(.200,.018,.012,.008,10)],HN,side)
    b.loft(coque,[g(.006,.022,.030,.022,10,2.3,.012),g(.024,.054,.036,.024,10,2.3,.014),g(.066,.086,.038,.023,10,2.3,.014),g(.120,.104,.034,.022,10,2.3,.010),g(.180,.099,.025,.019,10,2.3,.006),g(.232,.080,.014,.013,10,2.3,.002),g(.258,.066,.003,.003,10)],HN,side)
    if dent:
        for a,q0,q1 in((.150,.014,.026),(.186,.024,.038),(.220,.036,.050)): b.spikes(dent,[(h(a,0,q0-.004),h(a+.004,0,q1),.011*k)],HN,side)
        for a,q0,q1 in((.160,.086,.070),(.200,.080,.066)): b.spikes(dent,[(h(a,.006,q0+.004),h(a+.004,.006,q1),.010*k)],HN,side)
        for a,u in((.030,.080),(.080,.092),(.130,.084)): b.spikes(dent,[(h(a,u-.008,-.020),h(a+.012,u+.022,-.022),.012*k)],HN,side)
def queue_homard(b,coque,bord,w=HP,n=9):
    """abdomen annele qui descend sous la veste comme une queue-de-pie, eventail au bout"""
    C=lisse([V((0,.075,1.035)),V((0,.165,.975)),V((0,.235,.870)),V((0,.285,.755)),V((0,.345,.665))],7)
    for i,(p,q) in enumerate(zip(C,C[1:])):
        t=(q-p).normalized(); v=X.cross(t).normalized(); r=.108-.009*i; g=lambda s,k:[p+t*s+X*r*k*sp(math.cos(a),2.3)+v*r*.62*k*sp(math.sin(a),2.3) for a in(2*math.pi*(j+.5)/12 for j in range(12))]; L=(q-p).length; b.loft(coque,[g(-.004,.86),g(.004,1.0),g(L*.75,1.02),g(L*1.12,.93),g(L*1.10,.80)],w,caps=(1,1))
    p=C[-1]; t=(C[-1]-C[-2]).normalized(); v=X.cross(t).normalized()
    for x,a,L in((-1,.95,.135),(1,.95,.135),(-1,.48,.155),(1,.48,.155),(0,0,.165)):
        d=(t+X*x*a).normalized(); s=d.cross(v).normalized(); o=p-t*.015+v*(.006 if a==.48 else .012 if not a else 0); b.loft(bord if a==.48 else coque,[[o+d*L*h+s*l+v*.006,o+d*L*h+s*l*.5+v*.012,o+d*L*h-s*l*.5+v*.012,o+d*L*h-s*l+v*.006,o+d*L*h-s*l*.5-v*.006,o+d*L*h+s*l*.5-v*.006] for h,l in((0,.018),(.35,.036),(.75,.046),(.95,.036),(1,.014))],w)
def cotes_(R,n,k=.09):
    """rend une section cannelee : un sommet sur deux est rentre"""
    o=[]
    for r in R: c=sum(r,V())/len(r); o.append([c+(p-c)*(1+k if i%2 else 1-k) for i,p in enumerate(r)])
    return o
def epines(b,pid,items,w,side='C',r=.0022):
    """aiguilles de quatre triangles : items (pied, direction, longueur)"""
    for p,d,L in items:
        p=V(p); d=V(d).normalized(); u=(d.cross(Z) if abs(d.z)<.9 else d.cross(X)).normalized(); v=d.cross(u); b.part(pid,[p+u*r,p-u*r*.5+v*r*.87,p-u*r*.5-v*r*.87,p+d*L],[[0,1,2],[0,1,3],[1,2,3],[2,0,3]],w(p) if callable(w) else w,side)
def fleur_cactus(b,p,petale='petale',coeur='coeur',k=1.0,w=HD,d=(0,0,1)):
    """grande fleur a deux rangs de petales"""
    p=V(p); d,u,v=(lambda d:(d,d.cross(Y).normalized(),d.cross(d.cross(Y)).normalized()))(V(d).normalized())
    for m,a0,L,up,wd in((7,0,.078,.42,.026),(6,.45,.056,1.05,.021)):
        for i in range(m): t=2*math.pi*(i+a0)/m; o=u*math.cos(t)+v*math.sin(t); feather(b,petale,p+o*.010*k,(o+d*up).normalized(),L*k,wd*k,w,nrm=tuple((d-o*up).normalized()))
    b.ball(coeur,p+d*.020*k,.019*k,w,n=8,m=4,sq=(1,1,.9))
def coquille(b,pid,c,R=.225,w=CH,tours=2.6,n=9,pas=32,fuite=.120):
    """spirale posee a plat contre le dos : on la lit de derriere, et son bord depasse de face"""
    c=V(c); G=[]; k=.130
    for i in range(pas+1):
        th=2*math.pi*tours*i/pas; r=math.exp(-k*th)*R; t=.40*r+.004; o=c+(X*math.cos(-th-1.9)+Z*math.sin(-th-1.9))*(r-t)+Y*fuite*(1-math.exp(-.24*th)); e=(o-c); e.y=0; e=e.normalized() if e.length>1e-5 else X; y=max(.62,1-.03*th); G.append([o+e*t*1.16*math.cos(a)+Y*t*1.12*y*math.sin(a) for a in(2*math.pi*j/n for j in range(n))])
    b.loft(pid,G,w)
def tentacules(b,chair,oeil_='oeil',paup='paup',base=((.046,-.070,1.880),(.062,-.098,1.950),(.074,-.112,2.005)),r=.030,lid=.18,q=(.16,-1,.02),w=HD):
    """yeux d'escargot au bout de leurs tentacules"""
    P=[V(p) for p in base]; b.tube(chair,P,[(.021,.021),(.0155,.0155),(.0175,.0175)],w,'B',n=8,up=Y); b.ball(chair,P[-1]+V((0,.006,.010)),r*.98,w,'B',n=9,m=5); oeil(b,tuple(P[-1]+V((0,-.010,.010))),q,r*.90,None,lid,.10,None,oeil_,paup,w=w)

def coque(b,*a,**k):
    """shell() dont les faces regardent vers le dehors"""
    i=len(b.f); b.shell(*a,**k); dehors(b,i)
def culotte(b,*a,**k): i=len(b.f); pantalon(b,*a,**k); dehors(b,i)
def bretelles(b,D,pid='sangle',l=.0130,d=.014,arriere=None):
    """deux bretelles de sac : du dos a l'epaule, puis sous le bras"""
    p0=[V(arriere) if arriere else D((.100,.2,1.38),d),D((.098,.08,1.47),d),D((.098,-.01,1.50),d),D((.094,-.10,1.46),d),D((.092,-.2,1.38),d),D((.096,-.2,1.30),d),D((.116,-.2,1.22),d),D((.156,-.10,1.155),d),D((.176,.02,1.13),d),D((.120,.2,1.12),d)]
    for s in(-1,1): ruban(b,pid,lisse([V((p.x*s,p.y,p.z)) for p in p0],15),b.K.wT,l,.004)
# ================= coiffes =================
def coquetier(z,a,c,n,y=0,e=2.0,wav=0): return [V((a*(1+wav*(1 if i%2 else -1))*sp(math.sin(t),e),HY+y-c*(1+wav*(1 if i%2 else -1))*sp(math.cos(t),e),z)) for i,t in enumerate(2*math.pi*i/n for i in range(n))]
def charlotte(b,toile='toile',elastique='elastique',noeud=True,z=1.806,a=.098,c=.116,k=1.0):
    """bonnet de douche bouffant, a elastique fronce"""
    n=24; g=lambda dz,q,wav=0,y=0:coquetier(z+dz*k,a*q,c*q,n,y,2.0,wav)
    b.loft(toile,[g(-.022,1.02,.02),g(-.030,1.17,.055),g(-.008,1.06,.030),g(.006,1.015,.012),g(.030,1.20,.040),g(.062,1.24,.030,.004),g(.096,1.06,.025,.008),g(.120,.68,.02,.012),g(.128,.22,.0,.014)],HD,caps=(0,1)); b.loft(elastique,[g(-.010,1.03),g(-.008,1.09),g(.006,1.08),g(.008,1.01)],HD,caps=(0,0))
    if noeud:
        p=V((0,HY-c*1.10,z+.004))
        for s in(-1,1): b.loft(elastique,[[p+V((s*x*k,-.004+o*k,(q*h)*k)) for o,q in((-t,-1),(-t,1),(t,1),(t,-1))] for x,h,t in((.003,.007,.006),(.022,.017,.009),(.040,.021,.005),(.043,.017,.003))],HD)
        b.box(elastique,p-Y*.006,(.008*k,.008*k,.009*k),HD)
def cloche(b,argent='argent',bouton='bouton',p=(.012,HY+.004,1.868),k=1.0,tilt=(-4,9)):
    """cloche d'argent d'un plat du jour, portee en couvre-chef"""
    i0=len(b.v); o=V(p); n=20; g=lambda r,z:[o+V((r*k*math.sin(t),-r*k*1.06*math.cos(t),z*k)) for t in(2*math.pi*i/n for i in range(n))]
    b.loft(argent,[g(.090,-.002),g(.121,-.006),g(.124,.001),g(.108,.010),g(.106,.040),g(.096,.072),g(.074,.099),g(.040,.115),g(.014,.119)],HD,caps=(0,1)); b.loft(bouton,[g(.010,.116),g(.009,.128),g(.017,.134),g(.019,.143),g(.012,.152),g(.003,.154)],HD,caps=(0,1)); pencher(b,i0,Rx(tilt[0])@Ry(tilt[1]),(0,0,0),p[2])
def casque_scooter(b,coque='coque',bande='bande_',joint='joint',sangle='sangle',a=.112,c=.130,z=1.752,trous=False,boucle=True):
    """bol de scooter : ouvert devant, couvre-oreilles, petite visiere"""
    n=24; R=[]
    def bord(t): d=math.cos(t); return z+(.036 if d>.55 else .036-.098*sst(.55,-.05,d))   # degage le visage, descend sur les oreilles
    for f,q in((0,.93),(0,1.03),(.10,1.045),(.30,1.05),(.52,1.0),(.72,.86),(.88,.60),(.97,.30),(1.0,.05)):
        r=[]
        for i in range(n): t=2*math.pi*i/n; z0=bord(t); r.append(V((a*q*math.sin(t),HY+.006-c*q*math.cos(t),lerp(z0,1.925,f)+(.004 if q==1.03 else 0))))
        R.append(r)
    b.loft(coque,R,HD,caps=(0,1)); b.loft(joint,[[V((p.x*k,HY+.006+(p.y-HY-.006)*k,p.z+d)) for p in R[1]] for k,d in((.93,.002),(1.022,-.006),(1.030,.010))],HD,caps=(0,0))
    m=9; V_=[]
    for k,dz,e in((1.02,.026,0),(1.30,.012,1),(1.31,.017,1),(1.03,.036,0)): V_.append([V((a*k*math.sin(t)*(.92 if e else 1),HY+.006-c*k*math.cos(t),z+.036+dz-.020*(1-math.cos(t))*e)) for t in(math.radians(-52+104*j/(m-1)) for j in range(m))])
    b.loft(bande,V_+[V_[0]],HD,caps=(0,0),closed=False)
    if boucle: b.tube(sangle,[(-.104,HY+.004,1.700),(-.082,-.052,1.640),(-.036,-.092,1.606),(.036,-.092,1.606),(.082,-.052,1.640),(.104,HY+.004,1.700)],[(.0035,.010)]*6,HD,n=4,up=Y,e=5)
def feutre(b,feutre_='feutre',galon='galon',plume=None,z0=1.822,k=1.0,tilt=(-3,-6),d=(0,0,0),creux=.016):
    """feutre mou au bord rabattu devant, plume piquee dans le galon"""
    i0=len(b.v); b.hat(feutre_,[(.090*k,.108*k,.004,0),(.128*k,.146*k,.002,.6),(.150*k,.170*k,.004,1),(.152*k,.172*k,.011,1),(.128*k,.146*k,.013,.6),(.094*k,.112*k,.018,0)],[(.0955*k,.113*k,.010),(.094*k,.110*k,.070,.08),(.086*k,.100*k,.108,.24),(.068*k,.084*k,.122,.34),(.044*k,.060*k,.122-creux,.32)],(galon,.012,.030,.0995*k,.1175*k),z0=z0,curl=lambda t:.030*max(0,-math.cos(t))**1.5-.026*max(0,math.cos(t))**2+.010*abs(math.sin(t)))
    if plume: feather(b,plume,(.098*k,HY+.010,z0+.022),(.22,.42,1),.105*k,.013,HD,nrm=(1,-.1,-.1))
    pencher(b,i0,Rx(tilt[0])@Ry(tilt[1]),d,z0)
def cornes(b,corne='corne',base=(.036,-.048,1.858),k=1.0,n=8):
    """longues cornes annelees, couchees vers l'arriere"""
    o=V(base); P=lisse([o,o+V((.010,-.012,.070))*k,o+V((.030,.030,.140))*k,o+V((.056,.105,.160))*k,o+V((.078,.170,.125))*k,o+V((.088,.195,.075))*k],15); b.tube(corne,P,[((.0255*(1-i/15.5)**.8+.0015)*k*(1.10 if i%2 else .92),)*2 for i in range(15)],HD,'B',n=n,up=X)

# ================= corps : accessoires =================
def bouee(b,c,blanc='bouee',rouge='rouge',R=.150,r=.044,n=(0,1,.10),w=CH,corde='corde'):
    """bouee couronne a quatre bandes, corde autour"""
    c=V(c); n,u,v=repere(n); m=24
    b.loft(blanc,[[c+(u*math.cos(t)+v*math.sin(t))*(R+r*math.cos(a))+n*r*.86*math.sin(a) for a in(2*math.pi*j/9 for j in range(9))] for t in(2*math.pi*i/m for i in range(m+1))],w,caps=(0,0))
    for q in range(4): b.loft(rouge,[[c+(u*math.cos(t)+v*math.sin(t))*(R+(r+.004)*math.cos(a))+n*(r*.86+.004)*math.sin(a) for a in(2*math.pi*j/9 for j in range(9))] for t in(math.pi*(q/2+.25)+d for d in(-.20,-.19,0,.19,.20))],w,caps=(0,0))
    if corde: b.tube(corde,[c+(u*math.cos(t)+v*math.sin(t))*(R+r*(1.02 if i%2 else 1.45)) for i,t in enumerate(2*math.pi*i/16 for i in range(17))],[(.0055,.0055)]*17,w,n=4,up=Y)
def brassard(b,pid='brassard',valve='valve',t=.150,r=.092,h=.052,side='B',c=.95):
    """brassard gonflable, avec sa valve"""
    b.arm(pid,[(t-h*.80,r*.62,r*.62*c),(t-h,r*.80,r*.80*c),(t-h*.72,r*.98,r*.98*c),(t-h*.10,r*1.02,r*1.02*c),(t,r*.94,r*.94*c),(t+h*.10,r*1.02,r*1.02*c),(t+h*.72,r*.98,r*.98*c),(t+h,r*.80,r*.80*c),(t+h*.80,r*.62,r*.62*c)],side,n=12); b.tube(valve,[b.at(t,r*.45,-r*.80),b.at(t,r*.56,-r*1.12)],[(.010,.010),(.008,.008)],{'upper_arm.L':1},side,n=6,up=X)
def sifflet(b,D,cordon='cordon',corps='sifflet',w=None,z=1.300):
    w=w or b.K.wT
    for s in(-1,1): ruban(b,cordon,lisse([D((.088*s,.06,1.50),.007),D((.088*s,-.04,1.50),.007),D((.060*s,-.2,1.42),.007),D((.006*s,-.2,z+.030),.008)],7),w,.0045,.0025)
    p=D((0,-.3,z),.014); b.box(corps,p+V((.012,0,.006)),(.024,.009,.008),w,bev=.25); b.loft(corps,[[p+V((-.012+.016*math.cos(t),o,-.004+.016*math.sin(t))) for t in(2*math.pi*i/10 for i in range(10))] for o in(-.010,.010)],w)
def feuille(b,pid,c,u,v,l,h,w,mords=(0,3,5),e=.0025,n=7,courbe=.0):
    """papier : c milieu du bord haut, u largeur, v vers le bas ; le bas est mordu"""
    c=V(c); u=V(u).normalized(); v=V(v).normalized(); q=u.cross(v).normalized(); T_=[]
    for i in range(3):
        r=[]
        for j in range(n): x=-1+2*j/(n-1); y=i/2; y-=(.20*(j in mords)+.06*(j%2))*(i==2); r.append(c+u*x*l+v*h*y+q*courbe*math.sin(y*2.4+x))
        T_.append(r)
    b.loft(pid,[r+[p+q*e for p in r[::-1]] for r in T_],w)
def cartable(b,c,u,n,cuir='cuir',laiton='laiton',papier='papier',w=HP,k=1.0):
    """cartable plein a craquer : rabat, boucle, dossiers qui depassent"""
    c=V(c); u=V(u).normalized(); n=V(n).normalized(); v=n.cross(u).normalized(); v=v if v.z>0 else -v; o=lambda x,y,z:c+(u*x+v*y+n*z)*k; b.box(cuir,c,(.105*k,.078*k,.034*k),w,ax=u,ay=v,az=n,bev=.14)
    for x,y,z,r in((-.030,.076,-.012,-6),(.022,.084,.004,5),(-.010,.070,.018,2)): a=math.radians(r); b.box(papier,o(x,y,z),(.060*k,.038*k,.004*k),w,ax=u*math.cos(a)+v*math.sin(a),ay=v*math.cos(a)-u*math.sin(a),az=n,bev=.05)
    b.box(cuir,o(0,.020,.037),(.108*k,.050*k,.006*k),w,ax=u,ay=v,az=n,bev=.12); b.box(laiton,o(0,-.030,.044),(.018*k,.014*k,.005*k),w,ax=u,ay=v,az=n,bev=.2)
def boite(b,c,caisse='caisse',bord='reflet',w=CH,h=(.118,.082,.082),R_=None):
    """caisson de livraison : couvercle, bandes reflechissantes, poignee"""
    c=V(c); R_=R_ or Rx(0); a,d,e=(R_@v for v in(X,Y,Z)); b.box(caisse,c,h,w,ax=a,ay=d,az=e,bev=.10); b.box(bord,c+e*h[2]*.52,(h[0]+.004,h[1]+.004,.009),w,ax=a,ay=d,az=e,bev=.05); b.box(caisse,c+e*(h[2]+.006),(h[0]*1.03,h[1]*1.04,.012),w,ax=a,ay=d,az=e,bev=.2)
    b.tube('sangle',[c+e*(h[2]+.012)-a*.036,c+e*(h[2]+.034)-a*.026,c+e*(h[2]+.034)+a*.026,c+e*(h[2]+.012)+a*.036],[(.005,.008)]*4,w,n=5,up=Y)
def baguette(b,p,d,w,croute='croute',mie='mie',L=.150,r=.026):
    p=V(p); d=V(d).normalized(); C=[(0,.8),(.30,1.05),(.62,1.0),(.90,.86),(1.0,.70)]; b.tube(croute,[p+d*L*t for t,_ in C],[(r*k,r*k*.88) for _,k in C],w,n=9,up=X); b.ball(mie,p+d*L,r*.74,w,n=8,m=4,sq=(1,1,.55))
POLICE={k:[int(q,2) for q in v.split()] for k,v in dict(A='010 101 111 101 101',C='011 100 100 100 011',E='111 100 110 100 111',G='011 100 101 101 011',I='111 010 010 010 111',L='100 100 100 100 111',N='110 101 101 101 101',M='101 111 111 101 101',O='010 101 101 101 010',P='110 101 110 100 100',R='110 101 110 101 101',S='011 100 010 001 110',T='111 010 010 010 010',U='101 101 101 101 111',V='101 101 101 101 010',X='101 101 010 101 101',Z='111 001 010 100 111').items()}
POLICE.update({' ':[0]*5,'?':[6,1,2,0,2],'!':[2,2,2,0,2],'%':[5,1,2,4,5]})
POLICE.update({k:[int(q,2) for q in v.split()] for k,v in {'0':'111 101 101 101 111','1':'010 110 010 010 111','2':'110 001 010 100 111','3':'110 001 010 001 110','4':'101 101 111 001 001','5':'111 100 110 001 110','6':'011 100 111 101 111','7':'111 001 010 010 010','8':'111 101 111 101 111','9':'111 101 111 001 110','B':'110 101 110 101 110','D':'110 101 101 101 110','F':'111 100 110 100 100','H':'101 101 111 101 101','J':'001 001 001 101 010','K':'101 110 100 110 101','Q':'010 101 101 111 011','W':'101 101 111 111 101','Y':'101 101 010 010 010',"'":'010 010 000 000 000','-':'000 000 111 000 000','.':'000 000 000 000 010'}.items()})
def ecrire(c,m,u,v,texte,h,col,a=1.0):
    """lettres de 3 x 5 points, centrees : u vers la droite du lecteur, v vers le haut, h hauteur d'une ligne ; plusieurs lignes separees par /"""
    L=texte.split('/'); p=h/5
    for i,t in enumerate(L):
        n=len(t)*4-1; x=np.floor(u/p+n/2).astype(int); y=np.floor(2.5-(v-(len(L)-1-2*i)*h*.70)/p).astype(int); ok=m&(x>=0)&(x<n)&(y>=0)&(y<5); G=np.zeros((5,n),bool)
        for j,q in enumerate(t):
            for r in range(5):
                for s in range(3): G[r,j*4+s]=POLICE[q][r]>>(2-s)&1
        c.mix(ok&G[np.clip(y,0,4),np.clip(x,0,n-1)],col,a)
def pancarte(b,D,bois='bois',corde='corde',c=(0,.200,1.300),l=.118,h=.074,w=CH):
    """pancarte pendue dans le dos"""
    c=V(c); b.box(bois,c,(l,.009,h),w,bev=.06); b.box(bois,c+V((0,-.004,h*.55)),(l*1.04,.008,.012),w,bev=.1)
    for s in(-1,1): ruban(b,corde,lisse([c+V((s*l*.82,.004,h*.8)),D((.105*s,.12,1.47),.010),D((.092*s,.02,1.53),.012)],6),w,.0055,.004)
