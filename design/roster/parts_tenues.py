"""Createur de personnages : tenues completes et jambes de la femme, memes regles, meme cuisson et memes formats que parts.py.
Blender -b --factory-startup -P parts_tenues.py -- [piece ...]   -> src/assets/parts/femme/

Une tenue remplace le haut et le bas : elle va de l'anneau du cou a ceux des poignets, et jusqu'aux chevilles.
« jambes » dans sa fiche : ses jambes se voient, le jeu ajoute la piece choisie. « couvre » : elle a ses propres bottes.
Tout tissu reste a 4 mm au moins de ce qu'il couvre : le jeu epaissit ou amincit ensuite la silhouette."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import parts as P
from parts import *
from monica import noeud
TISSU=lambda k,*q:(T('tissu%d'%k,*q),'cloth'); ARGENT=('b9b6c4','metal'); CORDON=('17131b','leather')

# ================= jupes et robes =================
def w_robe(l0=.075,l1=.100):
    """robe et pans d'un long manteau : les parts d'une jambe (parts.hanches en haut, le tibia sous le genou). Chaque cote suit la sienne, le milieu suit les deux"""
    def w(v):
        if v.z>1.03: return K.wT(v)
        l=lerp(l1,l0,sst(.20,.90,v.z)); k=sst(-l,l,v.x); t=1-sst(.815,.985,v.z); q=sst(.60,.45,v.z); return {'hips':1-t,'thigh.L':t*k*(1-q),'thigh.R':t*(1-k)*(1-q),'shin.L':t*k*q,'shin.R':t*(1-k)*q}
    return w
wR=w_robe()
def jupon(b,pid,rows,n=24,wav=0,k=8,plis=0,fond='fond',creux=.10,ourlet=None,w=None):
    """jupe d'une seule surface, de la taille a l'ourlet : rows (z,a,c,y). wav : ondes qui grandissent vers le bas ; plis : nombre de plis couches ;
    ourlet(t) : ce que l'ourlet monte ou descend (0 devant, pi derriere) ; fond : doublure qui ferme le dessous, juste au-dessus de l'ourlet"""
    w=w or wR; m=len(rows)-1; q=[(2*math.pi*(j+.5)/n,math.cos(k*2*math.pi*(j+.5)/n)*wav) for j in range(n)]
    if plis: q=[(2*math.pi*(i+o-.02)/plis,g) for i in range(plis) for o,g in((.10,creux*.5),(.88,creux*.5),(.98,-creux*.5))]
    def f(z,a,c,y,s,d=0): return [V(((a-d)*(1+g*s)*math.sin(t),y-(c-d)*(1+g*s)*math.cos(t),z+(ourlet(t)*s if ourlet else 0))) for t,g in q]
    b.loft(pid,[f(z,a,c,y,i/m) for i,(z,a,c,y) in enumerate(rows)],w,caps=(0,0))
    if fond: z,a,c,y=rows[-1]; b.loft(fond,[f(z+.001,a,c,y,1),f(z+.003,a,c,y,1,.009),f(z+.018,a,c,y,1,.014)],w,caps=(0,1))
def volant(b,pid,z0,z1,a0,c0,a1,c1,y,n=40,wav=.035,w=None,ourlet=None,ep=.008):
    """volant fronce, avec son epaisseur au bord"""
    q=[2*math.pi*(j+.5)/n for j in range(n)]; f=lambda z,a,c,s:[V((a*(1+wav*s*(1 if j%2 else -1))*math.sin(t),y-c*(1+wav*s*(1 if j%2 else -1))*math.cos(t),z+(ourlet(t) if ourlet else 0))) for j,t in enumerate(q)]
    b.loft(pid,[f(z0,a0-.012,c0-.012,0),f(z0-.002,a0,c0,.3),f(z1,a1,c1,1),f(z1+.002,a1-ep,c1-ep,1)],w or wR,caps=(0,0))
def bande(b,pid,rows,n=22,e=2.4,w=None): b.loft(pid,[ring((0,y,z),a,c,n,e=e,ph=.5) for z,a,c,y in rows],w or K.wT,caps=(0,0))
def ceinturon(b,pid,z,a,c,h,y=.0,th=.007,n=20,w=None): bande(b,pid,[(z+h*1.1,a-.010,c-.010,y),(z+h,a+th,c+th,y),(z-h,a+th,c+th,y),(z-h*1.1,a-.010,c-.010,y)],n,w=w)
wCOL=lambda v:K.wT(v) if v.z<1.54 else {'chest':1-sst(1.54,1.60,v.z),'neck':sst(1.54,1.60,v.z)}
COL_HAUT=[(1.541,.0690,.0680,.002),(1.562,.0585,.0620,-.004),(1.602,.0530,.0562,-.011),(1.605,.0565,.0600,-.012),(1.600,.0465,.0495,-.011)]
def montant(b,pid,rows,col=COL_HAUT):
    """corsage a col montant : le col prolonge le buste, le cou descend dedans"""
    tube_ouvert(b,pid,[ring((0,y,z),a,c,NR,e=lerp(2.4,2.0,sst(1.47,COU[0],z)),ph=.5) for z,a,c,y in rows+col],wCOL)
def cintre(o=0,z0=1.08): return [(z,a+o,c+o,y) for z,a,c,y in [(1.06,.124,.098,.001),(1.10,.116,.089,-.002),(1.19,.122,.094,-.004),(1.29,.142,.112,-.010),(1.355,.156,.130,-.016),(1.41,.158,.116,-.004),(1.48,.148,.092,.010),(1.525,.088,.071,.008)] if z>=z0]
DROIT=[(1.10,.142,.112,-.001),(1.19,.143,.112,-.003),(1.29,.147,.115,-.006),(1.355,.153,.122,-.010),(1.41,.156,.115,-.004),(1.48,.147,.092,.010),(1.525,.088,.071,.008)]   # uniformes : coupe droite
def bouton_(b,pid,p,r=.0085,w=None): bouton(b,pid,p,r,w or wR)
def lacage(b,pid,D,zs,l,w=None,r=.0024):
    """lacets croises devant"""
    for z,q in zip(zs,zs[1:]):
        for s in(-1,1): b.tube(pid,[D((-l*s,-.3,z),.004),D((0,-.3,(z+q)/2),.006),D((l*s,-.3,q),.004)],[(r,r)]*3,w or K.wT,n=4,up=X)
def pan(b,pid,p,q,l0,l1,w,ep=.005):
    """pan de ruban, de p a q"""
    b.tube(pid,[p,p.lerp(q,.5)-Y*.006,q],[(l0,ep),(lerp(l0,l1,.6),ep),(l1,ep)],w,n=6,up=Y,e=3)
def talon_(b,pid,sole): soulier(b,pid,sole,k=1.0,L=1.10,top=.128,p=.026,talon=.010,bout=1.12,cou=1.02)

# ================= jambes =================
# de sous la taille a la cheville ; le haut, cache par le vetement, reste mince pour ne rien traverser
GALBE=[(.790,.024,.030,.002),(.770,.046,.053,.002),(.725,.0585,.0685,.001),(.670,.0615,.0715,.0),(.620,.0605,.0700,.0),(.565,.0565,.0655,-.002),(.530,.0550,.0650,-.004),(.490,.0510,.0600,-.001),(.440,.0510,.0615,.006),(.380,.0515,.0635,.009),(.300,.0440,.0545,.007),(.220,.0360,.0440,.003),(CHEVILLE[0],CHEVILLE[1],CHEVILLE[2],.001)]
def galbe(z): q=[r[0] for r in GALBE][::-1]; return [float(np.interp(z,q,[r[k] for r in GALBE][::-1])) for k in(1,2,3)]
def jambes_(b,*bords,ep=.0022):
    """une seule peau du haut en bas ; bords : (hauteur, matiere au-dessous) ; un ourlet leger marque le changement"""
    R,pid=GALBE,'jambe'
    for z,q in bords:
        a,c,o=galbe(z); jambe(b,pid,[r for r in R if r[0]>z+.012]+[(z,a,c,o)]); R=[(z+.001,a-.001,c-.001,o),(z,a+ep,c+ep,o)]+[(r[0],r[1]+(ep*.7 if r[0]>.16 else 0),r[2]+(ep*.7 if r[0]>.16 else 0),r[3]) for r in GALBE if r[0]<z-.012]; pid=q
    jambe(b,pid,R)
tour=lambda c:np.arctan2((c.ax-np.interp(c.z,[.13,.53,.965],[K.ank,K.knee,K.hipx]))*np.sign(c.x),-c.y)   # angle autour de la jambe, 0 devant
def bas_nylon(c,m,k,force):
    """un voile sur la peau : plus dense sur les bords et derriere, comme un vrai collant"""
    c.nue('jambe'); c.mix(m,T('tissu1',k),np.clip(force+.16*st(.75,.15,np.abs(c.ny)),0,1)); c.glow[m]=.30
@canaux('peau')
def p_nues(c): c.nue('jambe'); c.mix(c.M('jambe'),T('peau',.93,.84,.80),.35*st(.040,.012,np.abs(c.z-.525))*st(-.02,-.05,c.y))
@canaux('tissu1')
def p_collant(c): c.tissu('jambe',pli=.07); c.mix(c.M('jambe'),T('tissu1',1.35),.22*st(.45,.95,np.abs(c.ny)))
@canaux('tissu1','peau')
def p_voile(c): bas_nylon(c,c.M('jambe'),1.,.42)
@canaux('tissu1','peau')
def p_resille(c):
    c.nue('jambe'); m=c.M('jambe'); a=tour(c)*9/math.pi; v=c.z*31; d=lambda q:np.abs((q%1)-.5); c.mix(m,T('tissu1'),.95*np.maximum(st(.44,.485,d(a+v)),st(.44,.485,d(a-v)))); c.mix(m,T('tissu1'),.97*st(.128,.122,c.z))
@canaux('tissu1','tissu2')
def p_raye(c): c.tissu('jambe',pli=.06); c.mix(c.M('jambe'),T('tissu2'),.97*st(.265,.235,np.abs(((c.z*17.5)%1)-.5)))
@canaux('tissu1','tissu2')
def p_etoiles(c):
    c.tissu('jambe',pli=.07); m=c.M('jambe'); a=tour(c)*5/(2*math.pi); v=c.z*13.5; r_=np.floor(v); u=((a+.5*(r_%2)+.13*np.sin(r_*2.4))%1-.5); x,y=u*.066,(v%1-.5)/13.5; t=np.arctan2(x,y)+r_*.7+np.floor(a)*1.3; s=.0118+.004*np.sin(r_*3.7+np.floor(a+.5*(r_%2))*2.1); k=np.abs(((t*5/(2*math.pi))%1)-.5)*2; c.mix(m,T('tissu2'),.97*st(.0014,-.0010,np.hypot(x,y)-s*(.42+.58*k**1.5)))
@canaux('tissu1','tissu2','peau')
def p_dentelle(c):   # rosaces et ogives sur un tulle
    m=c.M('jambe'); bas_nylon(c,m,.75,.34); a=tour(c)*4/(2*math.pi); v=c.z*9.; r_=np.floor(v); u=((a+.5*(r_%2))%1-.5)*.088; w=(v%1-.5)/9.; r=np.hypot(u,w); t=np.arctan2(w,u); L=lambda d,e=.0012:st(e*1.5,e*.5,np.abs(d))
    k=T('tissu1',.75); c.mix(m,k,.95*st(.0010,-.0010,r-.0270*(.58+.42*np.abs(np.cos(t*3))))); c.mix(m,T('tissu2'),.55*st(.001,-.001,r-.0065)); c.mix(m,k,.95*L(r-.0305)); c.mix(m,k,.9*L(np.abs(u)-.0415+.55*np.abs(w),.0011)); g=np.abs(((a*8)%1)-.5); c.mix(m,k,.45*(np.abs(((c.z*150)%1)-.5)<.13)); c.mix(m,k,.95*st(.168+.012*g,.160+.012*g,c.z)); c.mix(m,k,.95*st(.0030,.0015,np.abs(c.z-.655-.010*g)))
@canaux('tissu1','peau')
def p_dechire(c):
    m=c.M('jambe'); bas_nylon(c,m,.9,.86); s=np.sign(c.x); a=tour(c)
    for k,h,q,w,l in((1,.545,.25,.036,.55),(1,.330,-.5,.026,.42),(1,.625,-.9,.020,.34),(-1,.590,-.2,.030,.50),(-1,.420,.55,.034,.46),(-1,.255,-.2,.018,.40),(1,.42,2.7,.030,.45),(-1,.60,2.9,.026,.4)):
        d=((a-q+math.pi)%(2*math.pi)-math.pi); e=np.hypot((c.z-h)/w,d/l)+.34*(c.n2-.5)+.2*(c.n4-.5); j=m&(s*k>0); c.mix(j,T('peau'),1.*st(1.02,.94,e)); c.mix(j,T('tissu1',.7),.85*st(.10,.04,np.abs(e-1.04))); c.mix(j&(e<1),T('tissu1',.8),.75*(np.abs(((d*9+.6*np.sin(c.z*60))%1)-.5)<.07)); c.mix(j,T('peau'),.75*(np.abs(d+.05*np.sin(c.z*90))<.035)*st(3.4,1.2,np.abs(c.z-h)/w))   # maille filee
@canaux('tissu1','tissu2','peau')
def p_chaussettes(c): c.nue('jambe'); c.tissu('bas',pli=.12); m=c.M('bas'); c.mix(m&(c.z>.452),T('tissu1',.85),.35*(np.abs(((tour(c)*13)%1)-.5)<.2)); [c.mix(m,T('tissu2'),.95*st(.0060,.0048,np.abs(c.z-z))) for z in(.445,.424)]; c.glow[m]=.12
@canaux('tissu1','tissu2','peau')
def p_mibas(c): c.nue('jambe'); c.tissu('bas',pli=.08); m=c.M('bas'); c.mix(m,T('tissu2'),.95*st(.543,.546,c.z)); c.mix(m&(c.z>.579),T('tissu2',.7),.5*(np.abs(((tour(c)*11)%1)-.5)<.2))
@canaux('tissu1','tissu2','peau')
def p_legging(c): c.nue('jambe'); c.tissu('bas',pli=.12); m=c.M('bas'); a=np.abs(np.abs(tour(c))-math.pi/2); d=(c.ax>np.interp(c.z,[.13,.53,.965],[K.ank,K.knee,K.hipx])); c.mix(m&d,T('tissu2'),.95*st(.20,.17,a)); c.mix(m,T('tissu1',1.35),.25*st(.45,.95,np.abs(c.ny))); c.line(m,c.z-.168,.0018,T('tissu1',.5),.8)
def legging(b):   # il s'arrete au-dessus de la cheville
    e=lambda r:(r[0],r[1]+.0016,r[2]+.0016,r[3]); a,c,o=galbe(.160); jambe(b,'bas',[e(r) for r in GALBE if r[0]>.17 and r[0]!=.725]+[(.160,a+.0018,c+.0018,o),(.161,a-.002,c-.002,o)]); jambe(b,'jambe',[(.180,*[v-.002 for v in galbe(.180)[:2]],galbe(.18)[2]),(.158,a,c,o),GALBE[-1]])
def paire(nom,de,peindre,tissus=None,bords=(),build=None):
    kind='skin' if 'peau' in peindre.canaux else 'cloth'; mats=dict(jambe=PEAU if kind=='skin' else C1,bas=C1)
    return dict(famille='jambes',nom=nom,de=de,build=build or (lambda b:jambes_(b,*bords)),detail=peindre,mats=mats,**(dict(tissus=tissus) if tissus else {}))

# ================= tenues gothiques =================
def dentelle(c,m,fond,k=T('tissu1',.6),n=11,f=26):
    """dentelle peinte : fleurettes sur tulle ; fond : ce qu'on devine dessous"""
    c.mix(m,fond,1.); a=np.where(c.ax>.2,np.arctan2(c.y-.012,(c.ax-.166)*s2+(c.z-1.445)*s2)*.05,c.ang*.13); h=np.where(c.ax>.2,c.tarm,c.z); u=a*f; v=h*f; r_=np.floor(v); x,y=((u+.5*(r_%2))%1-.5),(v%1-.5); r=np.hypot(x,y); t=np.arctan2(y,x); c.mix(m,k,.95*st(.03,-.03,r-.40*(.62+.38*np.cos(t*5)))); c.mix(m,k,.6*st(.10,.04,np.abs(r-.47))); c.mix(m,fond,.8*(r<.07))
def gothique_corset(b):   # d'apres Monica et Ophelia : robe a corset, epaules bouffantes, jupe a etages au genou
    montant(b,'dentelle',cintre(0,1.19)); wT=K.wT; C=[(1.055,.136,.110,.001),(1.10,.127,.100,-.002),(1.19,.133,.104,-.004),(1.29,.153,.123,-.011),(1.345,.165,.140,-.018),(1.372,.168,.140,-.016)]
    b.loft('corset',[[V((a*sp(math.sin(t),2.4),y-c*sp(math.cos(t),2.4),z+(.020*abs(math.sin(2*t)) if i>=4 else 0)-(.030*max(0,math.cos(t))**6 if i==0 else 0))) for t in(2*math.pi*j/24 for j in range(24))] for i,(z,a,c,y) in enumerate(C+[(1.366,.156,.127,-.014)])],wT,caps=(0,0))
    D=draper(b); lacage(b,'lacet',D,[1.335-.052*i for i in range(6)],.024); [b.ball('argent',D((x*.026,-.3,1.335-.052*i),.001),.0042,wT,n=5,m=2) for x in(-1,1) for i in range(6)]
    jupon(b,'jupe',[(1.075,.124,.098,.0),(1.040,.148,.120,.002),(.985,.176,.147,.004),(.90,.205,.178,.006),(.80,.229,.206,.007),(.700,.247,.228,.008)],n=32,wav=.05,k=8); volant(b,'volant',.742,.625,.226,.206,.262,.245,.008); volant(b,'jupe',.665,.560,.236,.217,.272,.256,.008)
    noeud(b,'ruban',(0,.112,1.070),X,Z,Y,.085,wR,tail=2.0)
    n_={'chest':.4,'neck':.6}; b.loft('argent',[ring((0,o,1.572),r,r*1.2,8,X,Z) for o,r in((-.062,.019),(-.069,.017))],n_); b.loft('gemme',[ring((0,o,1.572),r,r*1.25,8,X,Z) for o,r in((-.066,.012),(-.073,.007))],n_)
    b.arm('robe',[(-.07,.048,.044),(-.045,.086,.081),(.0,.106,.100),(.05,.108,.102),(.105,.092,.086),(.130,.064,.058)],caps=(1,0),n=12); b.arm('ruban',[(.120,.060,.054),(.122,.0700,.0640),(.140,.0690,.0630),(.142,.056,.050)],n=11); b.arm('dentelle',[(.13,.063,.057),(.20,.058,.053),(.275,.056,.051),(.36,.055,.048),(.455,.048,.041)]); b.arm('volant',[(.440,.040,.034),(.442,.052,.045),(.488,.068,.060),(.486,.059,.051),(.450,.040,.034)],n=14); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def p_gothique_corset(c):
    c.tissu('robe','jupe','volant','corset','ruban',pli=.18); c.nue('peau'); m=c.M('dentelle'); dentelle(c,m,T('tissu1',1.15)); k=c.M('corset'); c.mix(k,T('tissu2',.55),.8*st(.028,.012,np.abs(((c.ang*8/math.pi)%1)-.5)/8*math.pi*.15)); c.mix(k&(c.y<0)&(c.ax<.017),T('tissu1',.7),1.); c.mix(k,T('tissu2',1.4),.25*st(.55,.95,-c.ny))
    v=c.M('volant'); a=c.ang*30/math.pi; c.mix(v&(c.z<.9),T('tissu2',.55),.55*(np.abs((a%1)-.5)<.16)); c.line(v&(c.z<.9),c.z-.640,.0028,T('tissu2',1.5),.7); j=c.M('jupe'); c.line(j&(c.z<.62),c.z-.574,.003,T('tissu2'),.9); g=np.abs(((c.ang*8/math.pi)%1)-.5); c.mix(j&(c.z>.68),T('tissu2',.9),.9*st(.0030,.0012,np.abs(c.z-.722-.050*g)))
PANNEAU=[[.07,.32,.64,.90,1.04,1.10,1.19,1.29,1.42,1.47],[.125,.100,.072,.048,.032,.030,.036,.044,.052,.056]]   # demi-largeur du panneau peint, par hauteur
def gothique_longue(b):   # d'apres Melisande et Dahlia : velours, manches evasees, chaine de hanches
    n=26; montant(b,'robe',cintre(0,1.06),[(1.541,.0690,.0680,.002),(1.562,.0585,.0620,-.004),(1.582,.0550,.0585,-.008),(1.585,.0585,.0620,-.009),(1.580,.0465,.0495,-.008)])
    jupon(b,'robe',[(1.085,.121,.095,.0),(1.040,.146,.118,.002),(.985,.170,.140,.004),(.90,.188,.160,.005),(.78,.202,.180,.006),(.64,.218,.204,.007),(.48,.240,.234,.008),(.32,.266,.266,.009),(.18,.290,.294,.010),(.070,.306,.314,.012)],n=28,wav=.065,k=7)
    D=draper(b); lacage(b,'lacet',D,[1.40-.062*i for i in range(6)],.027,r=.0026)
    ceinturon(b,'argent',1.082,.121,.095,.0060,.0,.004)
    q=[V((x,D((x*1.0,-.3 if y<0 else .3,z),.006).y,z)) for x,y,z in((0,-1,.930),(.060,-1,.950),(.115,-1,.985))]; H_=[D((.200*math.sin(t),-.200*math.cos(t),.935+.080*(1-math.cos(t))/2),.006) for t in(2*math.pi*i/22 for i in range(22))]; b.loft('argent',chain(H_+[H_[0]],[(.0042,.0042)]*23,4,Z),wR,caps=(0,0)); b.tube('argent',[H_[0],D((0,-.3,.84),.008),D((0,-.3,.70),.008)],[(.0040,.0040)]*3,wR,n=4,up=X)
    p=D((0,-.3,.69),.010); b.loft('argent',[[p+V((r*math.sin(t),o,r*1.35*math.cos(t))) for t in(2*math.pi*i/8 for i in range(8))] for o,r in((.004,.019),(-.006,.017))],wR); b.loft('gemme',[[p+V((r*math.sin(t),o,r*1.35*math.cos(t))) for t in(2*math.pi*i/8 for i in range(8))] for o,r in((-.005,.011),(-.011,.006))],wR)
    b.arm('robe',[(-.07,.045,.041),(-.04,.078,.073),(.02,.082,.076),(.10,.070,.065),(.17,.062,.057)],caps=(1,0),n=12); b.arm('argent',[(.160,.056,.051),(.162,.0670,.0620),(.176,.0665,.0615),(.178,.055,.050)],n=11)
    m=16; F=lambda t,a,c,d:[K.SH+A*(t+d*(.5-.5*math.cos(q)))+U*(a*math.cos(q))+S*c*math.sin(q) for q in(2*math.pi*(i+.5)/m for i in range(m))]   # le dessous de la manche tombe plus bas
    b.loft('robe',[F(.168,.060,.055,0),F(.24,.069,.064,.004),(F(.32,.092,.086,.020)),F(.405,.122,.116,.055)],K.wA,'B',caps=(0,0)); b.loft('doublure',[F(.4055,.122,.116,.055),F(.400,.113,.107,.052),F(.32,.083,.077,.018),F(.25,.058,.053,.004)],K.wA,'B',caps=(0,0)); b.arm('panneau',[(.24,.050,.046),(.30,.052,.047),(.36,.053,.047),(.455,.0480,.0410),(.492,.0470,.0400),(.494,.036,.030)]); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def p_gothique_longue(c):
    c.tissu('robe','panneau','doublure',pli=.26); c.nue('peau'); r=c.M('robe'); c.mix(r,T('tissu1',1.7),.28*st(.55,.95,c.n1)*st(-.2,-.8,c.ny)); a=c.ang*14/math.pi; g=np.abs((a%1)-.5)*2; z=c.z; s=r&(z<.4)&(c.ax<.4)
    for h,e in((.105,.004),(.225,.0026)): c.line(s,z-h,e,T('tissu2',1.35),.95)
    c.mix(s,T('tissu2',1.35),.9*st(.0032,.0014,np.abs(z-.215+.085*g**2.2))); L=np.interp(z,PANNEAU[0],PANNEAU[1]); p=r&(c.y<0)&(c.ax<L)&(z<1.47); c.mix(p,T('tissu2'),1.); c.mix(p,T('tissu2',.7),.3*st(.5,.8,c.n1)); u,v=c.x*13,z*13; q=np.floor(v); x,y=((u+.5*(q%2))%1-.5),v%1-.5; t=np.arctan2(y,x); d=np.hypot(x,y); c.mix(p,T('tissu2',.55),.75*st(.05,-.02,d-.36*(.6+.4*np.abs(np.cos(t*2))))); c.mix(p,T('tissu2',1.5),.5*st(.07,.03,np.abs(d-.44))); c.line(r&(c.y<0)&(z<1.47),c.ax-L,.0032,'b9b6c4',.95)
def manteau_gothique(b):   # long manteau a boucles, col haut
    culotte(b,'pant',COLLANT,False,False); wT=K.wT; montant(b,'chemise',cintre(0,1.29))
    J=[(.200,.262,.262,.016,15),(.34,.248,.244,.014,12),(.50,.232,.224,.012,9.5),(.66,.218,.204,.010,7),(.80,.206,.186,.009,5),(.90,.196,.166,.007,3),(.985,.182,.148,.005,1.5),(1.045,.157,.127,.002,1),(1.10,.138,.110,-.002,1),(1.19,.143,.114,-.005,1),(1.29,.162,.133,-.012,1.2),(1.355,.177,.150,-.016,4),(1.45,.180,.126,.005,17),(1.515,.130,.093,.011,34),(1.548,.088,.081,.006,46)]
    i=len(b.v); b.shell('manteau',tours(J),w=wM,n=27); fendre(b,i); aisance(b,i,.030); w_={'chest':.7,'neck':.3}
    arcs(b,'manteau',[(1.525,.090,.082,.006,38,322),(1.565,.082,.083,.004,40,320),(1.604,.090,.095,.004,46,314),(1.606,.084,.089,.004,46,314)],0,0,n=15,w=w_,th=.007)
    for x in(-1,1): revers(b,'revers',J,[(1.335,.004),(1.375,.030),(1.420,.048),(1.468,.050),(1.515,.036),(1.540,.022)],wT,x,.005)
    D=draper(b)
    for z in(1.285,1.205,1.125,1.045):
        P=[D((x,-.3,z),.0085) for x in(-.074,-.045,-.015,.015,.045,.074)]; ruban(b,'sangle',P,wT,.0100,.0026); p=D((.018,-.3,z),.012); b.loft('argent',[[p+V((x*h[0],o,y*h[1])) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))] for h,o in(((.0170,.0160),.004),((.0165,.0155),-.0035),((.0100,.0092),-.0035))],wT)
    for x in(-1,1):
        for z in(1.055,1.012): pave(b,'argent',D((.040*x,.3,z),.004),(.007,.004,.009),wT)
    b.arm('manteau',[(-.07,.050,.046),(-.04,.086,.081),(.02,.091,.085),(.10,.080,.074),(.20,.070,.065),(.275,.067,.062),(.36,.066,.059),(.44,.064,.056)],caps=(1,0),n=12); b.arm('revers',[(.395,.052,.045),(.397,.0725,.0645),(.487,.0760,.0680),(.485,.066,.058),(.470,.040,.034)],n=12); b.arm('sangle',[(.340,.056,.049),(.342,.0705,.0630),(.360,.0705,.0630),(.362,.056,.049)],n=11); avant_bras(b,.44)
    b.loft('manteau',[ring((x,y,z),ry,rz,10,Y,Z,2.4,.5) for x,y,z,ry,rz in((.080,.012,1.545,.050,.012),(.130,.012,1.539,.070,.022),(.185,.010,1.525,.084,.034),(.215,.010,1.510,.082,.036),(.226,.010,1.502,.066,.024))],lambda v:(lambda t:{'clavicle.L':.75*(1-t)+.25,'upper_arm.L':.75*t} if v.x>.09 else {'chest':.6,'clavicle.L':.4})(sst(.15,.28,v.x)),'B')
@canaux('tissu1','tissu2','peau')
def p_manteau(c):
    c.tissu('manteau','revers','chemise','pant',pli=.16); c.nue('peau'); m=c.M('manteau')&(c.ax<.30); s=T('tissu1',.45); c.line(m&(c.y>0)&(c.z<1.5),c.x,.0022,s,.85); c.line(m&(c.y>0)&(c.z>1.0)&(c.z<1.5),c.ax-.070-.05*(c.z-1.1)**2*4,.0018,s,.75); c.line(m&(c.y<0)&(c.z<1.0),c.ax-.120-.10*(1.0-c.z),.0018,s,.6); c.line(m,c.z-.222,.0024,T('tissu2'),.9); c.line(m,c.z-.236,.0014,T('tissu2'),.8)
    a=c.M('revers'); c.mix(a,T('tissu2',1.45),.35*st(.3,.9,c.nz)); p=c.M('chemise'); c.mix(p&(np.abs(((c.ang*20/math.pi)%1)-.5)<.12),T('tissu2',.6),.5); q=c.M('pant'); c.mix(q,T('tissu1',1.3),.25*st(.5,.95,-c.ny))

# ================= uniformes d'ecole =================
def col_marin(b,pid,D):
    """col marin : pointes devant, grand carre dans le dos ; pose sur la blouse"""
    I=[(.006,-.12,1.404),(.026,-.10,1.450),(.046,-.08,1.500),(.062,-.045,1.538),(.070,.0,1.553),(.062,.046,1.556),(.034,.068,1.556),(.0,.074,1.556)]; O=[(.014,-.16,1.372),(.056,-.15,1.402),(.094,-.12,1.436),(.128,-.075,1.474),(.150,.010,1.492),(.146,.080,1.44),(.120,.13,1.352),(.0,.14,1.346)]
    w=lambda v:K.wT(v) if v.z<1.53 else {'chest':.8,'neck':.2}; I,O=lisse(I,15),lisse(O,15)
    for s in(-1,1):
        R=[]
        for p,q in zip(I,O): p,q=V((p[0]*s,p[1],p[2])),V((q[0]*s,q[1],q[2])); L=[D(p.lerp(q,k),e) for k,e in((0,.003),(.0,.009),(.25,.012),(.5,.013),(.75,.012),(1,.010),(1,.002))]; R.append(L)
        b.loft(pid,R,w)
def jupe_plissee(b,pid,m=18,o=0,z=.545): jupon(b,pid,[(1.075,.128+o,.102+o,.0),(1.030,.146+o,.117+o,.003),(.985,.160+o,.132+o,.005),(.90,.176+o,.150+o,.006),(.79,.188+o,.163+o,.006),(.67,.198+o,.173+o,.005),(z,.206+o,.181+o,.004)],plis=m,creux=.075)
def ecole_marin(b):   # blouse droite boutonnee, col marin, foulard noue
    buste_commun(b,'blouse',[(1.004,.164,.130,.0065),(BASQUE,.1740,.1390,.007),(1.02,.169,.1370,.005),(1.05,.156,.1240,.002)]+DROIT,1.48,wP,fond=False); D=draper(b); wT=K.wT; col_marin(b,'col',D); D=draper(b)
    for z in(1.065,1.135,1.205,1.275): bouton(b,'bouton',D((0,-.3,z),.0),.0080,wP)
    c=D((0,-.3,1.386),.010); b.ball('foulard',c,.0175,CH,n=8,m=4,sq=(1,.8,1.15))
    for s,q,l in((1,(.040,-.3,1.268),.030),(-1,(-.034,-.3,1.292),.027)): p=D(q,.007); b.tube('foulard',[c+V((.004*s,0,-.008)),c.lerp(p,.55)-Y*.006,p],[(.010,.007),(l*.75,.006),(l,.003)],CH,n=6,up=Y,e=3)
    manche(b,'blouse','col',1.0); jupe_plissee(b,'jupe')
@canaux('tissu1','tissu2','peau')
def p_ecole_marin(c):
    c.tissu('blouse','col','foulard','jupe',pli=.10); c.nue('peau'); k=c.M('col')&(c.ax<.2); b_=np.where(c.y>.03,np.minimum(c.z-1.352+.012*0,(.146-c.ax)*1.0),9.); c.line(k&(c.y>.03),b_-.012,.0030,T('tissu2'),.95)
    I=np.array([(.014,1.372),(.056,1.402),(.094,1.436),(.128,1.474),(.150,1.492)]); d=np.interp(c.ax,I[:,0],I[:,1]); c.line(k&(c.y<=.03),c.z-d-.013,.0034,T('tissu2'),.95); c.line(c.M('col')&(c.ax>.2),c.tarm-.462,.0022,T('tissu2'),.95)
    v=c.M('blouse')&(c.ax<.2); c.line(v&(c.y<0)&(c.z<1.40),c.x-.013,.0014,'b8b4ac',.8); c.line(v,c.z-BASQUE-.012,.0014,'c4c0b8',.8); j=c.M('jupe'); c.line(j,c.z-.572,.0030,T('tissu2'),.9); c.mix(j,T('tissu1',.62),.55*st(.30,.44,np.abs(((c.ang*9/math.pi+.0)%1)-.5)))
ECUSSON=[(-1,.9),(1,.9),(1,-.1),(.55,-.75),(0,-1.05),(-.55,-.75),(-1,-.1)]
def blazer(b,D0=None):
    wT=K.wT; J=[(BASQUE,.1830,.1480,.008,13),(1.04,.1720,.1410,.004,7),(1.10,.1610,.1310,-.001,2.5),(1.17,.1590,.1290,-.003,1.5),(1.24,.1610,.1320,-.006,5),(1.30,.1660,.1370,-.009,10),(1.36,.1720,.1430,-.011,16),(1.45,.1780,.1270,.005,27),(1.515,.1300,.0950,.010,40),(1.548,.0880,.0820,.006,51)]
    b.shell('veste',J,w=wP,n=23)
    for x in(-1,1): revers(b,'revers',J,[(1.195,.004),(1.25,.026),(1.31,.044),(1.365,.056),(1.392,.058),(1.398,.032),(1.418,.042),(1.470,.036),(1.525,.024)],wT,x,.0045)
    D=draper(b)
    for z in(1.150,1.085): bouton(b,'laiton',D((.012,-.3,z),.0),.0092,wP)
    rabat(b,'revers',D,.155,1.060,.030,.0085,wP); c=D((.098,-.25,1.345),.002); n=V((.55,-1,.05)).normalized(); u=n.cross(Z).normalized()*-1; b.loft('ecusson',[[c+u*x*.0165*k+Z*y*.0185*k+n*o for x,y in ECUSSON] for o,k in((-.001,1.1),(.0032,1.05),(.0036,.8))],CH)
    b.arm('veste',[(-.07,.050,.046),(-.04,.083,.078),(.03,.088,.082),(.12,.077,.071),(.20,.069,.064),(.275,.067,.061),(.36,.064,.057),(.462,.058,.050),(.460,.046,.039)],caps=(1,0),n=12); [b.ball('laiton',b.at(.432-.018*i,-.012,-.053),.0052,K.wA,'B',n=5,m=2) for i in(0,1)]; b.arm('chemise',[(.440,.043,.036),(.462,.0500,.0430),(.488,.0490,.0420),(.490,.037,.031)]); avant_bras(b,.44)
def cravate(b,D,z1,w=None):
    c=D((0,-.3,1.512),.004); b.loft('cravate',[[c+V((x*l,o,z)) for x,o in((-1,.002),(-.9,-.007),(.9,-.007),(1,.002))] for z,l in((.016,.0155),(-.012,.0100))],CH); P=[D((0,-.3,z),.007) for z in(1.500,1.44,*(lerp(1.44,z1+.028,k) for k in(.4,.72,1)),z1)]; b.loft('cravate',[[p+V((x*l,o,0)) for x,o in((-1,.002),(-1,-.002),(0,-.0045),(1,-.002),(1,.002))] for p,l in zip(P,(.0095,.0140,.0190,.0225,.0245,.002))],w or K.wT)
def ecole_blazer(b):
    buste_commun(b,'chemise',DROIT,None); col_chemise(b,'chemise',.004); D=draper(b); cravate(b,D,1.150); blazer(b); jupe_plissee(b,'jupe',16)
@canaux('tissu1','tissu2','peau')
def p_ecole(c):
    c.tissu(*[k for k in('veste','revers','chemise','jupe','cravate','pant','gilet') if k in c.pids],pli=.10); c.nue('peau'); v=c.M('veste')&(c.ax<.2); s=T('tissu1',.55); c.line(v&(c.y>0)&(c.z<1.5),c.x,.0016,s,.75); c.line(v,c.z-BASQUE-.011,.0014,s,.7); c.line(v&(c.y<0)&(c.z<1.18),c.x-.002,.0016,s,.8); r=c.M('revers'); c.mix(r,T('tissu1',1.35),.30*st(.2,.9,-c.ny))
    k=c.M('cravate'); c.stripes(k,(c.z+c.x*.9)*24,.34,'f0e6cc',.95); e=c.M('ecusson'); q=(c.z-1.345); n_=c.ny<-.2; c.mix(e,T('tissu2'),1.); c.mix(e&n_,'e8b84a',.95*st(.0035,.0020,np.abs(q))); c.mix(e&n_,'e8b84a',.95*(np.abs(np.abs(q)-.0105)<.0022)*(np.abs(c.ax-.098)<.006))
    j=c.M('jupe'); a=c.ang*16/(2*math.pi); d=lambda q,w:st(w+.03,w-.03,np.abs((q%1)-.5)); c.mix(j,T('tissu2',.58),.75*d(a+.5,.16)); c.mix(j,T('tissu2',.58),.75*d(c.z*13,.18)); c.mix(j,'f0e6cc',.75*d(a+.0,.035)); c.mix(j,'f0e6cc',.75*d(c.z*13+.5,.035))
    g=c.M('gilet'); c.mix(g,T('tissu2',.72),.45*(np.abs(((c.ang*34/math.pi)%1)-.5)<.17)); c.mix(g,'f0e6cc',.0)
    p=c.M('pant'); t=tour(c); c.line(p&(c.z<.90),t*.07,.0013,T('tissu2',1.6),.6); c.line(p&(c.z>.90)&(c.y<0),c.x,.0015,T('tissu2',.45),.7)
def ecole_pantalon(b):   # blazer, gilet de laine a encolure en V, pantalon a pli
    culotte(b,'pant',[(r[0],r[1]*1.02,r[2]*1.02,r[3]) for r in LARGE]); buste_commun(b,'chemise',DROIT[2:],None); col_chemise(b,'chemise',.004); D=draper(b); cravate(b,D,1.335)
    f=lambda z,a,c,y,v:[V((a*sp(math.sin(t),2.4),y-c*sp(math.cos(t),2.4),z-(v*max(0,1-abs(((t+math.pi)%(2*math.pi))-math.pi)/.62) if v else 0))) for t in(2*math.pi*(j)/24 for j in range(24))]
    b.loft('gilet',[f(1.012,.158,.128,.004,0),f(1.010,.166,.136,.004,0),f(1.045,.160,.130,.002,0),f(1.10,.149,.119,-.001,0),f(1.19,.150,.119,-.003,0),f(1.29,.154,.122,-.006,.0),f(1.345,.160,.131,-.010,.018),f(1.425,.163,.124,-.003,.070),f(1.480,.153,.099,.009,.118),f(1.484,.144,.090,.009,.120)],wP,caps=(0,0)); blazer(b)

# ================= robes d'epoque =================
def annees30(b):   # d'apres Dahlia : satin en biais, manches papillon, ceinture nouee, sautoir
    buste_commun(b,'robe',cintre(0,1.06),1.48,fond=False); wT=K.wT; bande(b,'robe',[(1.470,.146,.090,.010),(1.473,.1545,.0975,.010),(1.490,.1475,.0940,.010),(1.491,.138,.085,.010)],16,2.2)
    jupon(b,'robe',[(1.085,.121,.095,.0),(1.040,.143,.114,.002),(.985,.162,.133,.004),(.90,.174,.147,.005),(.78,.180,.155,.006),(.64,.184,.164,.007),(.50,.194,.182,.008),(.36,.220,.222,.008),(.21,.258,.272,.008),(.070,.298,.324,.010)],n=30,wav=.075,k=6)
    D=draper(b)
    for i,(z,l,d) in enumerate(((1.448,.088,.022),(1.415,.076,.028),(1.378,.060,.030))): b.tube('robe',[D((x*l,-.3,z-d*(1-abs(x)**1.6)),.003) for x in(-1,-.6,0,.6,1)],[(.003,.003),(.011,.006),(.013,.007),(.011,.006),(.003,.003)],CH,n=6,up=Z)   # drape de l'encolure
    ceinturon(b,'ceinture',1.078,.1225,.0965,.020,.0,.008); c=V((.100,-.066,1.078)); noeud(b,'ceinture',c,V((.75,.66,0)),Z,V((.66,-.75,0)),.042,wR,tail=0); q=lambda x,z:D((x,-.24,z),.008,(0,.0,z)); pan(b,'ceinture',c+V((.004,-.006,-.010)),q(.120,.800),.012,.024,wR); pan(b,'ceinture',c+V((.010,.004,-.010)),q(.150,.860),.012,.022,wR)
    m=18; b.loft('robe',[[K.SH+A*(t+.007*g*(1 if i%2 else -1))+U*a*(1+.04*g*(1 if i%2 else -1))*math.cos(q)+S*c*(1+.04*g*(1 if i%2 else -1))*math.sin(q) for i,q in enumerate(2*math.pi*j/m for j in range(m))] for t,a,c,g in((-.07,.045,.041,0),(-.04,.078,.073,0),(.02,.088,.083,.2),(.10,.106,.101,.6),(.175,.124,.120,1),(.170,.116,.112,1),(.09,.090,.085,.4),(.05,.076,.071,0))],K.wA,'B',caps=(1,0)); bras(b,.10); cuff(b,'or_',.445,.0475,.016)
    for i in range(26): t=math.radians(-90+180*i/25); x=.074*math.sin(t); z=1.500-.205*max(0,math.cos(t))**.8; p=D((x,-.3,z),.005); b.ball('perle',p,.0062,wT,n=5,m=3)
    disc(b,'or_',D((-.098,-.2,1.445),.004),(-.5,-1,.2),((0,.016),(.005,.014)),CH,m=8)
@canaux('tissu1','tissu2','peau')
def p_annees30(c):
    c.tissu('robe','ceinture',pli=.22); c.nue('peau'); r=c.M('robe'); c.mix(r,T('tissu1',1.75,1.6,1.55),.42*st(.52,.82,noise(c.pos*np.array([1,1,.22]),15,31))); u=(np.abs(((c.ang*6/math.pi)%1)-.5)*2); z=c.z; s=r&(z<.55)&(c.ax<.4)
    for i in range(4): h=.150+.062*i+.075*u; c.mix(s,T('tissu2',1.05),.92*st(.0042-.0005*i,.0022,np.abs(z-h)))
    c.mix(s&(u>.86),T('tissu2'),.8*(np.abs(((z*46)%1)-.5)<.26)*st(.52,.46,z)); c.line(r&(z<.2),z-.092,.0030,T('tissu2'),.9)
def saloon(b):   # corsage a l'ancienne, jupe relevee devant, volants
    wT=K.wT; buste_commun(b,'corsage',cintre(0,1.06),1.475,fond=False); D=draper(b); q=[2*math.pi*(j+.5)/36 for j in range(36)]
    f=lambda z,a,c,y,g:[V(((a*(1+g*(1 if j%2 else -1)))*sp(math.sin(t),2.2),y-c*(1+g*(1 if j%2 else -1))*sp(math.cos(t),2.2),z)) for j,t in enumerate(q)]
    b.loft('volant',[f(1.482,.142,.088,.010,0),f(1.486,.150,.096,.010,.0),f(1.462,.170,.122,.006,.03),f(1.440,.178,.136,.0,.045),f(1.443,.166,.124,.0,.045)],CH,caps=(0,0)); o=lambda t:-.255*sst(.05,1,(1-math.cos(t))/2)
    for i,(z,k) in enumerate(((.800,1.0),(.700,1.07),(.600,1.13))): volant(b,'volant' if i%2==0 else 'jupe',z+.085,z-.045,.203*k,.184*k,.240*k,.222*k,.012,n=36,w=wR,ourlet=o)
    jupon(b,'jupe',[(1.085,.121,.095,.0),(1.040,.152,.124,.003),(.985,.184,.156,.006),(.92,.208,.184,.009),(.85,.222,.202,.011),(.80,.228,.210,.012)],n=32,wav=.05,k=8,ourlet=o,fond=None); z,a,c,y=(.570,.226,.208,.012); L=lambda d,u:[V(((a-d)*math.sin(t),y-(c-d)*math.cos(t),z+u+o(t))) for t in(2*math.pi*(j+.5)/24 for j in range(24))]; b.loft('fond',[L(.0,.10),L(.0,.01),L(.004,.012),L(.012,.030)],wR,caps=(0,1))
    b.loft('volant',[[V((a*sp(math.sin(t),2.4),y-c*sp(math.cos(t),2.4),z-(.045*max(0,math.cos(t))**8 if i>=2 else 0))) for t in(2*math.pi*(j)/24 for j in range(24))] for i,(z,a,c,y) in enumerate(((1.100,.108,.082,-.002),(1.098,.1255,.0990,-.001),(1.062,.1320,.1060,.001),(1.060,.120,.094,.001)))],wT,caps=(0,0))
    D=draper(b); lacage(b,'lacet',D,[1.36-.050*i for i in range(6)],.022); noeud(b,'volant',(0,.118,1.055),X,Z,Y,.105,wR,tail=1.6)
    bande(b,'volant',[(1.562,.049,.051,-.004),(1.563,.0570,.0600,-.004),(1.583,.0525,.0565,-.008),(1.584,.045,.048,-.008)],16,2.0,{'neck':.7,'chest':.3}); b.loft('or_',[ring((0,o_,1.571),r,r*1.2,8,X,Z) for o_,r in((-.060,.013),(-.069,.011))],{'neck':.7,'chest':.3})
    b.arm('corsage',[(-.07,.047,.043),(-.045,.082,.077),(.0,.098,.092),(.045,.098,.092),(.085,.082,.076),(.100,.060,.054)],caps=(1,0),n=12); m=20; b.loft('volant',[[K.SH+A*t+(U*a*math.cos(x)+S*c*math.sin(x))*(1+g*(1 if i%2 else -1)) for i,x in enumerate(2*math.pi*j/m for j in range(m))] for t,a,c,g in((.088,.060,.054,0),(.090,.074,.068,0),(.125,.086,.080,.05),(.123,.078,.072,.05),(.100,.056,.050,0))],K.wA,'B',caps=(0,0)); bras(b,.09); b.arm('lacet',[(.430,.040,.034),(.432,.0490,.0420),(.470,.0470,.0400),(.472,.037,.031)])
@canaux('tissu1','tissu2','peau')
def p_saloon(c):
    c.tissu('corsage','jupe','volant',pli=.20); c.nue('peau'); r=c.M('corsage')&(c.ax<.2); c.mix(r&(c.z<1.42),T('tissu2',.9),.9*st(.10,.05,np.abs(((c.ang*6/math.pi)%1)-.5))); c.mix(r&(c.y<0)&(c.ax<.017)&(c.z<1.38),T('tissu2',.8),1.); s=c.M('corsage','jupe'); c.mix(s,T('tissu1',1.7,1.5,1.5),.35*st(.55,.85,noise(c.pos*np.array([1,1,.25]),17,33))); v=c.M('volant'); c.mix(v,T('tissu2',2.2),.30*(np.abs(((c.ang*18/math.pi)%1)-.5)<.12))
def princesse(b):   # robe de cour ample, surjupe ouverte sur un panneau brode, courte traine
    wT=K.wT; buste_commun(b,'robe',cintre(0,1.06),1.48,fond=False); t_=lambda t:sst(.35,1,(1-math.cos(t))/2)
    i=len(b.v); jupon(b,'robe',[(1.078,.124,.098,.0),(1.030,.166,.138,.003),(.95,.212,.188,.007),(.83,.248,.230,.011),(.66,.280,.268,.015),(.46,.308,.302,.020),(.25,.332,.330,.025),(.066,.350,.350,.030)],n=34,wav=.035,k=10)
    for k in range(i,len(b.v)): x,y,z=b.v[k]; q=t_(math.atan2(x,-y))*(max(0,1.078-z)/1.012)**2; b.v[k]=(x,y+.085*q,max(.040,z-.024*q))   # courte traine
    D=draper(b); Q=[(1.462,.066),(1.40,.062),(1.355,.058),(1.29,.048),(1.19,.034),(1.10,.020),(1.030,.004)]; L=[[D((x*l,-.35,z),.006 if abs(x)<1 else .003) for x in(-1,-.5,0,.5,1)]+[D((x*l,-.35,z),-.005) for x in(1,-1)] for z,l in Q]; b.loft('dessous',L,wR)
    for s in(-1,1): b.tube('or_',[D((s*l,-.35,z),.005) for z,l in Q],[(.0042,.0042)]*len(Q),wR,n=5,up=X)
    bande(b,'or_',[(1.472,.146,.090,.010),(1.474,.1555,.0985,.010),(1.490,.1485,.0945,.010),(1.491,.139,.086,.010)],16,2.2)
    for i in range(16): t=2*math.pi*(i+.5)/16; ceint=V((.1285*sp(math.sin(t),2.4),-.1025*sp(math.cos(t),2.4),1.080-.040*max(0,math.cos(t))**6)); b.ball('perle',ceint,.0078,wT,n=5,m=3)
    for z in(1.405,1.335,1.262,1.190): p=D((0,-.3,z),.004); b.loft('gemme',[[p+V((x*k,o,y*k*1.2)) for x,y in((-1,0),(0,-1),(1,0),(0,1))] for k,o in((.0105,.003),(.0105,-.002),(.004,-.006))],wT)
    b.arm('robe',[(-.07,.050,.046),(-.050,.090,.085),(-.005,.113,.107),(.05,.114,.108),(.105,.096,.090),(.128,.066,.060)],caps=(1,0),n=14); b.arm('or_',[(.118,.062,.056),(.120,.0730,.0670),(.136,.0720,.0660),(.138,.058,.052)],n=12); b.arm('dessous',[(.13,.064,.058),(.20,.060,.055),(.275,.058,.053),(.36,.057,.050),(.460,.050,.043)]); b.arm('or_',[(.452,.040,.034),(.454,.0530,.0460),(.490,.0500,.0430),(.492,.037,.031)]); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def p_princesse(c):
    c.tissu('robe','dessous',pli=.20); c.nue('peau'); r=c.M('robe')&(c.ax<.45); z=c.z; c.mix(r,T('tissu1',1.45),.35*st(.55,.85,noise(c.pos*np.array([1,1,.2]),14,35))); o='ecc05a'; a=c.ang*13/math.pi; g=np.abs((a%1)-.5)*2; s=r&(z<.30)
    c.line(s,z-.082,.0038,o,.95); c.mix(s,o,.92*st(.0034,.0016,np.abs(z-.105-.040*np.sqrt(np.clip(1-g**2,0,1))))); c.mix(s,o,.9*st(.0060,.0045,np.hypot((g-0)*.036,z-.163)))
    L=np.radians(np.interp(z,[.066,.42,.82,1.02,1.078],[37,31,23,14,7])); an=np.abs(np.arctan2(c.x,.02-c.y)); q=c.M('robe')&(z<1.08)&(c.y<0); c.mix(q&(an<L),T('tissu2'),1.); c.mix(q&(an<L),T('tissu2',.7),.25*st(.5,.8,c.n1)); c.line(q,(an-L)*.3,.0042,o,.95)
    d=(q&(an<L-.03))|(c.M('dessous')&(c.ax<.2)); u,v=c.x*11,z*11; q=np.floor(v); x,y=((u+.5*(q%2))%1-.5),v%1-.5; k=np.hypot(x,y); t=np.arctan2(y,x); c.mix(d,o,.75*st(.03,-.01,k-.24*(.55+.45*np.cos(t*4)))); c.mix(d,T('tissu2',.72),.5*st(.06,.02,np.abs(np.abs(x)+np.abs(y)-.47)))
def annees60(b):   # d'apres Sunny : robe trapeze, col rond, grands motifs
    buste_commun(b,'robe',[(1.10,.158,.128,-.002),(1.19,.152,.121,-.004),(1.29,.152,.121,-.009),(1.355,.158,.132,-.014),(1.41,.158,.116,-.004),(1.48,.148,.092,.010),(1.525,.088,.071,.008)],None,fond=False); jupon(b,'robe',[(1.102,.158,.128,-.002),(1.03,.170,.141,.001),(.95,.186,.158,.004),(.85,.202,.175,.005),(.74,.217,.191,.005),(.635,.230,.204,.005)],n=26)
    w={'chest':.7,'neck':.3}; D=draper(b)
    for s in(-1,1):
        R=[]
        for i in range(8): t=math.radians(5+175*i/7); p=V((s*.058*math.sin(t),.0-.062*math.cos(t),1.556)); q=V((s*(.058+.050*math.sin(t)**.7+.004)*math.sin(t),-.002-(.062+.040)*math.cos(t),1.520)); r=D(q,.007,(0,.0,1.47)); R.append([p,p+Z*.006,p.lerp(r,.55)+Z*.008,r+Z*.002,r-Z*.004])
        b.loft('col',R,w)
    for z in(1.440,1.375): bouton(b,'bouton',D((0,-.3,z),.0),.0125,K.wT)
    b.arm('robe',[(-.07,.046,.042),(-.035,.078,.073),(.03,.084,.079),(.10,.078,.073),(.150,.077,.072)],caps=(1,0),n=12); b.arm('col',[(.140,.062,.057),(.142,.0805,.0755),(.176,.0805,.0755),(.177,.071,.066),(.13,.056,.051)],n=12); bras(b,.13)
@canaux('tissu1','tissu2','peau')
def p_annees60(c):
    c.tissu('robe','col',pli=.08); c.nue('peau'); m=c.M('robe')&(c.ax<.32)&(c.z<1.40); a=c.ang*4/math.pi*1.; k=.152
    for i,(col,r0) in enumerate(((T('tissu2'),.066),(T('tissu1',.55,.42,.40),.052),('f6c63a',.038),(T('tissu2'),.022))):
        for o in(0,1): v=(c.z-.735-.076*o)/k; q=np.floor(v+.5); u=((a+.5*o)%1-.5)*np.interp(c.z,[.6,1.0,1.3],[.170,.125,.11]); r=np.hypot(u,(v-q)*k); m_=m&(c.z>.66); c.mix(m_,col,st(.0014,-.0014,r-r0*(1 if i in(0,3) else .92+.08*np.cos(8*np.arctan2(u,(v-q)*k))))*(1 if o==0 else 0))
    c.line(c.M('robe')&(c.ax<.32),c.z-.655,.0045,T('tissu2'),.95)

# ================= armures et manteaux =================
def chevalier(b):   # d'apres Gontran : maille, plates, tabard ecartele
    wT=K.wT; montant(b,'maille',cintre(.004,1.0),[(1.541,.0720,.0710,.002),(1.562,.0640,.0670,-.004),(1.590,.0600,.0640,-.009),(1.592,.049,.052,-.010)]); bande(b,'plate',[(1.500,.118,.090,.010),(1.506,.134,.104,.010),(1.548,.098,.094,.006),(1.578,.082,.084,.0),(1.580,.070,.072,.0)],18,2.2,CH)
    b.loft('plate',[ring((0,y,z),a,c,20,e=2.4,ph=.5) for z,a,c,y in((1.092,.128,.102,-.001),(1.090,.140,.112,-.001),(1.17,.144,.117,-.004),(1.28,.164,.140,-.014),(1.36,.176,.152,-.018),(1.44,.174,.134,.0),(1.500,.146,.106,.010),(1.502,.12,.09,.010))],wT,caps=(0,0))
    culotte(b,'maille',[(.835,.082,.102,.004),(.70,.072,.085,.001),(.58,.063,.073,-.002),(.48,.057,.067,-.001),(.36,.056,.068,.007),(.120,.038,.046,.001)],False,False)
    jupon(b,'jupe',[(1.095,.134,.108,.0),(1.04,.162,.133,.002),(.985,.186,.158,.004),(.90,.204,.180,.006),(.78,.220,.200,.007),(.600,.236,.220,.007)],n=24)   # tabard devant et derriere, maille sur les cotes : peints
    for t in(0,180): arcs(b,'tabard',[(1.470,.168,.132,.004,t-30,t+30),(1.36,.186,.162,-.016,t-36,t+36),(1.27,.173,.150,-.013,t-38,t+38),(1.17,.154,.127,-.004,t-42,t+42),(1.08,.150,.123,.0,t-44,t+44)],0,0,n=6,w=wR,th=.006)
    ceinturon(b,'cuir',1.082,.1500,.1230,.0150,.0,.009); disc(b,'or_',(0,-.133,1.082),(0,-1,0),((0,.023),(.009,.023),(.013,.012)),wT,m=10); D=draper(b); b.tube('cuir',[D((.010,-.3,1.066),.010),D((.030,-.3,.98),.010),D((.034,-.3,.90),.010)],[(.011,.004)]*3,wR,n=6,up=Y,e=3)
    b.arm('maille',[(.03,.070,.064),(.12,.070,.064),(.24,.063,.058),(.31,.062,.056),(.455,.050,.043)],n=9)
    for i,(t,r) in enumerate(((-.040,.103),(.015,.099),(.068,.090))): b.arm('plate',[(t-.040,r*.62,r*.58),(t-.034,r*.95,r*.90),(t+.012,r*1.05,r*.99),(t+.030,r*1.00,r*.94),(t+.028,r*.74,r*.70)],caps=(1 if i==0 else 0,0),n=11)
    b.arm('plate',[(.125,.058,.053),(.127,.0800,.0740),(.215,.0745,.0690),(.217,.054,.049)],n=10); b.ball('plate',K.EL+U*-.004,.0640,{'upper_arm.L':.5,'forearm.L':.5},'B',n=8,m=5); b.arm('plate',[(.335,.054,.047),(.337,.0720,.0640),(.420,.0660,.0580),(.455,.0640,.0560),(.488,.0740,.0660),(.486,.060,.052)],n=10); b.arm('or_',[(.450,.060,.052),(.452,.0665,.0585),(.462,.0665,.0585),(.464,.060,.052)],n=10); avant_bras(b,.44)
    jambe(b,'plate',[(.752,.072,.086,.002),(.750,.0850,.1010,.002),(.68,.0820,.0970,.001),(.612,.0760,.0890,.0),(.610,.060,.072,.0)]); g=K.legc(.535); b.ball('plate',g+Y*-.012,.0800,K.wL,'B',n=10,m=5,sq=(.98,1.04,.92)); jambe(b,'or_',[(.546,.076,.088,-.012),(.546,.0820,.0950,-.013),(.534,.0820,.0950,-.013),(.534,.076,.088,-.012)]); jambe(b,'plate',[(.468,.058,.068,.002),(.466,.0740,.0880,.001),(.38,.0745,.0900,.007),(.28,.0650,.0790,.007),(.18,.0555,.0670,.004),(.125,.0560,.0690,.003),(.123,.046,.056,.003)])
    soulier(b,'plate','sombre',k=1.10,L=1.12,top=.135,p=.014,talon=.006,bout=.86,cou=1.12)
@canaux('tissu1','tissu2','peau')
def p_chevalier(c):
    c.nue('peau'); s=c.M('maille'); h=np.where(c.ax>.24,c.tarm,c.z); a=np.where(c.ax>.24,np.arctan2(c.y,c.ax-.2)*.06,np.where(c.z<.8,tour(c)*.07,c.ang*.15)); c.mix(s,'2c303c',.8*(((a*95+np.floor(h*95)*.5)%1)<.34)); c.mix(s,'b4bccc',.5*(((h*95)%1)<.28))
    t=c.M('tabard'); k=c.M('jupe'); an=np.abs(np.abs(c.ang)-math.pi/2); u=k&(an<math.radians(44)); c.tissu('tabard','jupe',pli=.16); c.mix(u,'6a7080',1.); c.mix(u,'2c303c',.8*(((a*95+np.floor(h*95)*.5)%1)<.34)); c.mix(u,'b4bccc',.5*(((h*95)%1)<.28)); c.line(k,(an-math.radians(44))*.2,.0040,'e8b444',.95); t=t|(k&~u); f=(c.x>0)^(c.z>1.15); c.mix(t&f,T('tissu2'),1.); B=c.C.copy(); c.mix(t,B*.7,.25*st(.55,.8,c.n1)); c.line(t,c.z-.628,.006,'e8b444',.95); r=np.hypot(c.x,c.z-1.265); a=np.arctan2(c.x,c.z-1.265); c.mix(t&(c.y<0),'e8b444',.97*st(.0016,-.0016,r-.050*(.50+.50*np.abs(np.cos(a*2))))); c.mix(t&(c.y<0),'e8b444',.95*st(.0032,.0016,np.abs(r-.060)))
    p=c.M('plate'); al=(np.stack([c.ax,c.y,c.z],1)-np.array(tuple(K.fb)))@np.array(tuple(K.fd)); q=p&(c.z<.115); [c.line(q,al-z+.25*(c.z-.05),.0022,'4a5262',.85) for z in(.075,.110,.145,.180)]
def samourai(b):   # d'apres Goro, sans son casque : lamelles laquees, hakama, epaulieres
    wT=K.wT; L=[(.835,.100,.122,.004),(.780,.106,.126,.003),(.70,.110,.128,.001),(.60,.114,.130,-.001),(.53,.117,.133,-.003),(.44,.121,.138,.001),(.34,.125,.143,.004),(.235,.129,.148,.005),(.238,.112,.130,.005),(.27,.070,.084,.005)]; culotte(b,'hakama',L,True,False); jambe(b,'guetre',[(.33,.052,.062,.006),(.26,.0520,.0630,.006),(.19,.0460,.0555,.004),(.125,.0440,.0530,.002),(.123,.036,.044,.002)])
    buste_commun(b,'kimono',cintre(.002,1.06)[:-1]+[(1.525,.092,.0750,.008)],None); D=draper(b)
    for x in(1,-1): b.tube('sous',[(x*.052,.056,1.556),(x*.071,.0,1.556),(x*.052,-.066,1.536),(x*.004,-.108,1.478),(-x*.030,-.118,1.420)],[(.009,.016)]*4+[(.006,.010)],{'chest':.85,'neck':.15},n=6,up=Z)
    Tt=[(1.075,.137,.110,.0),(1.150,.139,.111,-.003),(1.225,.146,.120,-.007),(1.300,.161,.140,-.014),(1.375,.172,.150,-.016),(1.430,.172,.132,-.003)]
    for i,((z0,a0,c0,y0),(z1,a1,c1,y1)) in enumerate(zip(Tt,Tt[1:])): bande(b,'laque' if i%2==0 else 'noir',[(z0+.004,a0-.004,c0-.004,y0),(z0+.003,a0+.012,c0+.012,y0),(z1-.004,a1+.006,c1+.006,y1),(z1+.004,a1-.006,c1-.006,y1)],20)
    for x in(-1,1): b.tube('cordon',[D((.092*x,-.3,1.40),.006),(.100*x,-.086,1.500),(.098*x,.0,1.542),(.092*x,.085,1.500),D((.086*x,.3,1.41),.006)],[(.017,.006)]*5,CH,n=6,up=X)
    w=wR
    for i in range(8):   # tassettes : huit pans de trois lames
        t=2*math.pi*(i+.5)/8
        for k in range(3): z=1.000-.068*k; r=.156+.030*k; e=V((math.sin(t),-math.cos(t)*.88,0)); s=V((math.cos(t),math.sin(t)*.88,0)).normalized(); b.loft('laque' if k%2 else 'noir',[[e*(r+d+h_*.016)+s*x*(.054+.009*k)+Z*(z+h_*.036) for x,d in((-1,-.004),(-1,.005),(0,.010),(1,.005),(1,-.004))] for h_ in(1,-1)],w)
    ceinturon(b,'ceinture',1.066,.1400,.1130,.024,.0,.010); b.box('ceinture',(0,-.129,1.066),(.024,.014,.024),wT); [pan(b,'ceinture',V((.010*s,-.140,1.050)),V((.034*s,-.232,.905)),.012,.017,wR) for s in(-1,1)]
    b.arm('kimono',[(-.07,.046,.042),(-.035,.080,.075),(.03,.086,.080),(.12,.082,.077),(.20,.084,.079),(.275,.088,.083),(.33,.086,.080),(.345,.056,.050)],caps=(1,0),n=12); b.arm('noir',[(.325,.048,.042),(.327,.0655,.0580),(.460,.0560,.0490),(.462,.043,.037)],n=11); [b.arm('or_',[(t-.001,.050,.043),(t,r,r*.88),(t+.010,r-.001,r*.88-.001),(t+.011,.050,.043)],n=11) for t,r in((.345,.0680),(.440,.0605))]; avant_bras(b,.44)
    for k in range(4): t=-.058+.052*k; b.loft('laque' if k%2==0 else 'noir',[[K.SH+A*(t+h)+U*(u*(.084+.004*k))+S*(-.086-.006*k+.040*u*u-d) for u,d in((-1,0),(-.5,0),(.5,0),(1,0),(1,.010),(.5,.010),(-.5,.010),(-1,.010))] for h in(-.028,.028)],{'upper_arm.L':.7,'clavicle.L':.3},'B')
    disc(b,'or_',D((0,-.3,1.345),.002),(0,-1,.1),((0,.028),(.006,.026),(.007,.020)),CH,m=12)
@canaux('tissu1','tissu2','peau')
def p_samourai(c):
    c.nue('peau'); c.tissu('hakama','kimono','guetre','ceinture','sous',pli=.12); h=c.M('hakama'); t=tour(c); c.mix(h&(c.z<.88),T('tissu2',.36),.75*st(.16,.06,np.abs(((t*7/(2*math.pi))%1)-.5))); c.mix(h&(c.z>=.88),T('tissu2',.36),.6*st(.16,.06,np.abs(((c.ang*7/math.pi)%1)-.5)))
    for k in('laque','noir'):
        q=c.M(k); b_=q&(c.ax<.24); a=np.where(c.z>1.05,c.ang*13/math.pi,c.ang*16/math.pi); c.mix(b_&(c.z>1.07),'e8b444',.85*(np.abs((a%1)-.5)<.17)*(np.abs(((c.z-1.0725)*13.333+.5)%1-.5)<.17)); c.mix(b_&(c.z<1.05),'e8b444',.85*(np.abs((a%1)-.5)<.17)*(np.abs(((c.z-1.034)/.068)%1-.5)>.36)); s=q&(c.ax>=.24); c.mix(s,'e8b444',.85*(np.abs(((c.y*34)%1)-.5)<.17)*(np.abs(((c.tarm+.058)/.052)%1-.5)<.17))
    k=c.M('kimono')&(c.ax>.2); r=np.hypot((c.tarm*15)%1-.5,(np.arctan2(c.y,c.ax-.2)*3)%1-.5); c.mix(k,T('tissu2',1.9),.75*st(.07,.03,np.abs(r-.30))); o=c.M('or_')&(c.z>1.25)&(c.ax<.03)&(c.ny<-.5); u=np.hypot(c.x,c.z-1.345); c.mix(o,T('tissu1',.6),.9*(np.abs(u-.013)<.0028))
def spatiale(b):   # combinaison souple d'un seul tenant : soufflets, harnais, sac de survie, bottes
    wT=K.wT; m=1.0; R=[(1.06,.140,.114,.001),(1.10,.137,.110,-.002),(1.19,.142,.114,-.004),(1.29,.158,.132,-.010),(1.355,.170,.146,-.015),(1.41,.172,.134,-.004),(1.48,.158,.106,.010),(1.525,.096,.078,.008)]; buste_commun(b,'toile',R,None)
    L=[(.835,.096,.114,.004),(.780,.095,.111,.003),(.70,.091,.105,.001),(.62,.086,.098,-.001),(.585,.080,.093,-.002),(.565,.087,.100,-.003),(.545,.079,.092,-.004),(.522,.087,.100,-.005),(.500,.077,.090,-.003),(.470,.082,.095,.0),(.38,.082,.096,.006),(.29,.076,.090,.006),(.255,.060,.072,.005)]
    i=len(b.v); pantalon(b,'toile',[(1.070,.143,.117,.001),(1.03,.154,.127,.003),(.985,.166,.136,.005),(.935,.178,.141,.006),(.885,.184,.140,.006)],((.044,.850),(.0,.847),(-.038,.850)),L,h=8); elargir(b,5,8,3,len(L),L,i)
    b.loft('coque',[ring((0,.003,z),a,c,18) for z,a,c in((1.500,.100,.088),(1.508,.122,.110),(1.546,.117,.108),(1.568,.101,.098),(1.566,.084,.082),(1.530,.066,.066))],CH,caps=(0,0)); bande(b,'bande',[(1.519,.112,.100,.003),(1.522,.1250,.1130,.003),(1.538,.1230,.1115,.003),(1.541,.110,.099,.003)],18,2.0,CH)
    D=draper(b)
    for x in(-1,1): ruban(b,'bande',[D(p,.004) for p in((.092*x,-.3,1.490),(.088*x,-.3,1.42),(.080*x,-.3,1.34),(.074*x,-.3,1.25),(.072*x,-.3,1.16),(.074*x,-.3,1.085))],wT,.0135,.003); ruban(b,'bande',[D(p,.004) for p in((.092*x,.3,1.490),(.086*x,.3,1.40))],wT,.0135,.003)
    ceinturon(b,'bande',1.070,.1440,.1180,.017,.001,.009); b.box('acier',(0,-.128,1.070),(.028,.008,.017),wT)
    b.box('coque',(0,-.176,1.330),(.050,.018,.034),CH,bev=.16); pave(b,'cyan',(-.012,-.1955,1.338),(.026,.003,.013),CH); [bouton(b,p,V((.032,-.194,1.346-.019*i)),.0062,CH) for i,p in enumerate(('bande','cyan'))]
    b.box('coque',(0,.150,1.300),(.094,.036,.110),CH,bev=.16); b.box('bande',(0,.189,1.360),(.060,.005,.013),CH); [b.loft('acier',[ring((x*.052,.156,z),r,r,10) for z,r in((1.178,.024),(1.182,.034),(1.10,.034),(1.094,.024))],{'chest':.6,'spine':.4}) for x in(-1,1)]
    for x in(-1,1): b.tube('tuyau',[(.070*x,.150,1.250),(.150*x,.090,1.200),(.168*x,-.010,1.200),(.134*x,-.118,1.240),(.050*x,-.170,1.312)],[(.0095,.0095)]*5,wT,n=6)
    b.arm('toile',[(-.07,.050,.046),(-.035,.090,.085),(.03,.096,.090),(.12,.086,.080),(.20,.079,.073),(.228,.071,.066),(.246,.079,.074),(.264,.070,.065),(.282,.079,.073),(.300,.070,.064),(.33,.076,.069),(.43,.066,.058)],caps=(1,0),n=12); b.arm('coque',[(.425,.050,.043),(.427,.0720,.0640),(.462,.0700,.0620),(.464,.05,.043)],n=12); b.arm('bande',[(.458,.044,.037),(.460,.0600,.0520),(.488,.0580,.0500),(.491,.037,.031)],n=12); b.arm('bande',[(.060,.080,.074),(.062,.0975,.0915),(.086,.0950,.0890),(.088,.078,.072)],n=12); avant_bras(b,.44)
    pave(b,'cyan',b.at(.385,.0730,0),(.022,.010,.004),K.wA,'B',ax=A,ay=S,az=U); g=K.legc(.72); b.box('toile',(g.x+.090,.0,.725),(.012,.044,.046),K.wL,'B'); b.box('bande',(g.x+.095,.0,.764),(.011,.047,.009),K.wL,'B')
    talon_(b,'coque','sole'); jambe(b,'coque',[(.302,.062,.074,.006),(.300,.0800,.0940,.006),(.24,.0700,.0840,.006),(.18,.0590,.0710,.004),(.13,.0540,.0660,.003),(.095,.0460,.0580,.002)]); jambe(b,'bande',[(.290,.070,.084,.006),(.288,.0835,.0980,.006),(.262,.0800,.0940,.006),(.260,.066,.080,.006)])
@canaux('tissu1','tissu2','peau')
def p_spatiale(c):
    c.tissu('toile',pli=.14); c.nue('peau'); t=c.M('toile'); s=T('tissu1',.55); b_=t&(c.ax<.2)&(c.z>1.0); c.line(b_&(c.y<0)&(c.z<1.5),c.x,.0024,s,.85); c.line(b_,c.z-1.235,.0016,s,.7); c.line(b_,c.z-1.43,.0016,s,.6); e=np.where(c.ax>.2,(c.tarm-.264)/.036,(c.z-.543)/.0432); u=t&(((c.ax>.2)&(np.abs(c.tarm-.264)<.045)&(c.z>1.0))|((np.abs(c.z-.543)<.055))); c.mix(u,T('tissu1',.62),.8*st(.42,.5,np.abs(((e)%1)-.5))); c.line(t&(c.z<.86)&(c.z>.62),np.abs(np.abs(tour(c))-1.57)*.08,.0016,s,.7)
    k=c.M('coque'); c.mix(k,T('tissu1',.78),.35*st(.45,.2,c.n1)); d=c.M('cyan')&(c.y<-.17)&(c.z>1.2); c.mix(d&(np.abs(c.z-1.338-.006*np.sin(c.x*360))<.0020),'0a3a44'); h=c.M('tuyau'); c.stripes(h,(c.ax+c.y*1.3)*62,.30,'2a2f3a',.8)
def cache_poussiere(b):   # le cow-boy : long manteau, pelerine, foulard, ceinturon, jean
    wT=K.wT; L=[(.835,.085,.104,.004),(.780,.081,.098,.003),(.70,.074,.087,.001),(.60,.067,.078,-.001),(.53,.064,.076,-.004),(.46,.062,.074,.0),(.36,.063,.076,.005),(.25,.063,.077,.005),(.15,.066,.082,.006),(.100,.068,.086,.006),(.104,.054,.070,.006)]; culotte(b,'jean',L); buste_commun(b,'chemise',RENTRE+cintre(.004,1.08),None); ceinture(b,'cuir'); D=draper(b)
    for z in(1.085,1.140,1.195,1.250,1.305): bouton(b,'bouton',D((0,-.3,z),.0),.0062,wT)
    ceinturon(b,'cuir',.985,.1545,.1240,.0150,.005,.008,w=wR); b.box('or_',(0,-.1300,.985),(.026,.006,.019),wR); b.box('cuir',(0,-.1330,.985),(.014,.005,.009),wR)
    J=[(.235,.250,.250,.016,27),(.38,.238,.234,.014,26),(.54,.226,.216,.012,25),(.68,.220,.210,.012,24),(.80,.212,.196,.012,23),(.90,.200,.176,.011,22),(.985,.184,.154,.007,21.5),(1.045,.166,.136,.003,21.5),(1.10,.153,.123,-.001,22),(1.19,.153,.123,-.004,22),(1.29,.169,.141,-.012,22),(1.36,.180,.153,-.014,24),(1.45,.181,.129,.005,32),(1.515,.131,.094,.011,42),(1.548,.088,.081,.007,52)]
    i=len(b.v); b.shell('manteau',tours(J),w=wM,n=25); fendre(b,i); aisance(b,i,.030); arcs(b,'pelerine',[(1.315,.226,.176,-.008,40,320),(1.36,.222,.173,-.008,40,320),(1.43,.204,.150,.002,42,318),(1.495,.158,.116,.011,45,315),(1.545,.100,.092,.009,52,308)],0,0,n=21,w=lambda v:{'chest':.55,'clavicle.L' if v.x>0 else 'clavicle.R':.45} if abs(v.x)>.10 else CH,th=.007)
    arcs(b,'col',[(1.528,.096,.087,.008),(1.574,.088,.088,.006),(1.585,.092,.092,.006),(1.552,.128,.120,.008),(1.546,.124,.116,.008)],54,306,n=13,w={'chest':.7,'neck':.3},th=.006)
    w={'chest':.7,'neck':.3}; b.loft('foulard',[ring((0,-.003+o,z),r,r*1.08,12) for z,r,o in((1.524,.050,.002),(1.527,.0700,.002),(1.549,.0735,.0),(1.572,.0600,-.004),(1.577,.049,-.005))],w,caps=(0,0)); D=draper(b); b.loft('foulard',[[D((x*l,-.3,z),o) for x in(-1,-.5,0,.5,1)]+[D((x*l,-.3,z),-.004) for x in(1,-1)] for z,l,o in((1.535,.052,.008),(1.490,.050,.010),(1.440,.030,.008),(1.400,.003,.005))],CH)
    b.arm('manteau',[(-.07,.050,.046),(-.04,.086,.081),(.03,.091,.085),(.12,.082,.076),(.20,.074,.069),(.275,.072,.066),(.36,.069,.061),(.445,.065,.057)],caps=(1,0),n=12); b.arm('col',[(.408,.052,.045),(.410,.0710,.0630),(.474,.0700,.0620),(.472,.058,.050)],n=12); b.arm('chemise',[(.44,.043,.036),(.462,.0500,.0430),(.489,.0490,.0420),(.491,.037,.031)]); avant_bras(b,.44)
@canaux('tissu1','tissu2','peau')
def p_cache_poussiere(c):
    c.tissu('manteau','pelerine','col','chemise','foulard','jean',pli=.20); c.nue('peau'); s=T('tissu1',.5)
    for k in('manteau','pelerine','col'): q=c.M(k); c.mix(q,T('tissu1',.72),.30*st(.50,.85,noise(c.pos,7,41))); c.mix(q,T('tissu1',1.25),.12*st(.55,.85,c.n2))
    m=c.M('manteau')&(c.ax<.32); c.mix(m,T('tissu1',.55),.6*st(.50,.24,c.z+.08*(c.n1-.5))); c.line(m&(c.y>0)&(c.z<1.4),c.x,.0024,s,.85); c.line(c.M('pelerine'),c.z-1.328,.0020,s,.8); c.line(m,c.z-.256,.0020,s,.8); f=c.M('foulard'); u,v=c.x*42,c.z*42; r=np.hypot((u+.5*(np.floor(v)%2))%1-.5,v%1-.5); c.mix(f,'f4e8d4',.9*st(.22,.16,r))
    j=c.M('jean'); t=tour(c); c.mix(j,'86a0c4',.40*st(.40,.95,-c.ny)*st(.36,.55,c.z)); c.line(j&(c.z<.90),(np.abs(np.abs(t)-1.55)-.05)*.07,.0013,'c89a5a',.7); h=c.M('chemise')&(c.ax<.2); c.line(h&(c.y<0),c.x-.012,.0013,T('tissu2',.6),.8)

# ================= la liste =================
def tenue(nom,de,tissus,build,detail,mats,regles=None,**k): return dict(famille='tenue',nom=nom,de=de,tissus=tissus,build=build,detail=detail,mats=dict(peau=PEAU,**mats),regles=regles or {},voisins=('visage-victoria','corps'),**k)
FOND=(T('tissu1',.40),'cloth'); FOND2=(T('tissu2',.40),'cloth'); FUV=dict(fond=.22); JB=dict(jambes=True); PERLE=('f2ece0','plain'); CHEMISE=('f6f3ec','cloth')
PIECES={
 'jambes-nues':paire('Jambes nues','victoria',p_nues),
 'jambes-collant':paire('Collant opaque','victoria',p_collant,('2e2a36','2e2a36')),
 'jambes-voile':paire('Collant voile','dahlia',p_voile,('2a2226','2a2226')),
 'jambes-resille':paire('Résille','roxy',p_resille,('1c1a20','1c1a20')),
 'jambes-raye':paire('Collant rayé','monica',p_raye,('26222e','f0ecee')),
 'jambes-dentelle':paire('Dentelle gothique','monica',p_dentelle,('2a2430','6a2438')),
 'jambes-etoiles':paire('Collant à étoiles','nyx',p_etoiles,('2c3260','f4d870')),
 'jambes-dechire':paire('Collant déchiré','roxy',p_dechire,('24202a','24202a')),
 'jambes-chaussettes-hautes':paire('Chaussettes hautes','lucienne',p_chaussettes,('f2efe8','2f4a8a'),((.475,'bas'),)),
 'jambes-mi-bas':paire('Mi-bas','lucienne',p_mibas,('2c2a34','8a2a3a'),((.600,'bas'),)),
 'jambes-legging':paire('Legging','roxy',p_legging,('2f3440','30b8c8'),build=legging),
 'tenue-gothique-corset':tenue('Robe à corset','monica',('2c2834','7a2440'),gothique_corset,p_gothique_corset,dict(robe=C1,jupe=C1,dentelle=C1,corset=C2,volant=C2,ruban=C2,lacet=CORDON,argent=ARGENT,gemme=(T('tissu2',1.5),'plain'),fond=FOND),JB,uvk=FUV),
 'tenue-gothique-longue':tenue('Robe longue gothique','melisande',('2e2440','7a2038'),gothique_longue,p_gothique_longue,dict(robe=C1,panneau=C2,doublure=(T('tissu2',.7),'cloth'),lacet=CORDON,argent=ARGENT,gemme=(T('tissu2',1.6),'plain'),fond=FOND),uvk=dict(fond=.2,doublure=.5)),
 'tenue-gothique-manteau':tenue('Manteau à boucles','monica',('2a2830','6a2030'),manteau_gothique,p_manteau,dict(manteau=C1,revers=C2,chemise=C2,pant=(T('tissu1',.62),'cloth'),sangle=(T('tissu2',.85),'leather'),argent=ARGENT),uvk=dict(pant=.75)),
 'tenue-ecole-marin':tenue('Uniforme à col marin','victoria',('27406e','b83a3a'),ecole_marin,p_ecole_marin,dict(blouse=CHEMISE,col=C1,jupe=C1,foulard=C2,bouton=('d8d2c4','plain'),fond=FOND),dict(jambes=True,sage=True),uvk=FUV,angle=50),
 'tenue-ecole-blazer':tenue('Blazer et jupe plissée','lucienne',('2a3454','7a2a34'),ecole_blazer,p_ecole,dict(veste=C1,revers=C1,chemise=CHEMISE,cravate=C2,jupe=C2,ecusson=C2,laiton=LAITON,fond=FOND2),dict(jambes=True,sage=True),uvk=FUV),
 'tenue-ecole-pantalon':tenue('Blazer et pantalon','lucienne',('4a2a34','5a5e6c'),ecole_pantalon,p_ecole,dict(veste=C1,revers=C1,chemise=CHEMISE,cravate=(T('tissu1',1.3),'cloth'),gilet=(T('tissu2',1.25),'cloth'),pant=C2,ecusson=C2,laiton=LAITON),dict(sage=True),angle=50),
 'tenue-annees30':tenue('Robe de soirée 1930','dahlia',('1f7a6a','e8c878'),annees30,p_annees30,dict(robe=C1,ceinture=C2,or_=OR,perle=PERLE,fond=FOND),uvk=FUV),
 'tenue-saloon':tenue('Robe de saloon','roxy',('a8243a','2a222c'),saloon,p_saloon,dict(corsage=C1,jupe=C1,volant=C2,lacet=CORDON,or_=OR,fond=FOND2),JB,uvk=FUV),
 'tenue-princesse':tenue('Robe de princesse','rosa',('6a9ad8','f4ead2'),princesse,p_princesse,dict(robe=C1,dessous=C2,or_=OR,perle=PERLE,gemme=(T('tissu1',1.3),'plain'),fond=FOND2),uvk=FUV),
 'tenue-annees60':tenue('Robe trapèze 1960','sunny',('e8702a','f6efe0'),annees60,p_annees60,dict(robe=C1,col=C2,bouton=C2,fond=FOND),JB,uvk=FUV),
 'tenue-chevalier':tenue('Armure de chevalier','gontran',('3a5ab0','efe4c8'),chevalier,p_chevalier,dict(maille=('6a7080','metal'),plate=('a4aebe','metal'),tabard=C1,jupe=C1,cuir=('5e3a20','leather'),or_=OR,sombre=('1a1a20','plain'),fond=('3a3f4c','plain')),dict(couvre=['chaussures']),uvk=dict(fond=.2,sombre=.5)),
 'tenue-samourai':tenue('Armure de samouraï','goro',('8a1f2a','2f4068'),samourai,p_samourai,dict(laque=(t1,'metal'),noir=('2a2830','metal'),kimono=C2,hakama=(T('tissu2',.62),'cloth'),sous=CHEMISE,guetre=('2a2830','cloth'),cordon=('e8b444','cloth'),ceinture=('e0d2ac','cloth'),or_=OR)),
 'tenue-spatiale':tenue('Combinaison spatiale','juno',('e8eaf0','e8762a'),spatiale,p_spatiale,dict(toile=C1,coque=(T('tissu1',1.06),'plain'),bande=(t2,'plain'),tuyau=('5a6274','cloth'),cyan=('38e4ff','glow'),acier=ACIER,sole=('1a1c22','plain')),dict(couvre=['chaussures']),uvk=dict(sole=.6)),
 'tenue-cache-poussiere':tenue('Cache-poussière','cowboy',('a8825a','8a3a30'),cache_poussiere,p_cache_poussiere,dict(manteau=C1,pelerine=C1,col=(T('tissu1',.8),'cloth'),chemise=CHEMISE,foulard=C2,jean=('4a6590','cloth'),cuir=('4a2c1a','leather'),bouton=('b8b0a0','plain'),or_=OR)),
}
P.PIECES={**P.PIECES,**PIECES}
if __name__=='__main__':
    noms=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for n in noms or PIECES: P.ranger({n:P.fabriquer(n)},list(PIECES))
