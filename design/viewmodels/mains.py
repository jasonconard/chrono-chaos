"""Les mains de la vue a la premiere personne, une paire par sorte de personnage, et leurs manches. Tout est peint en gris :
le jeu donne ses couleurs a chaque region (main, ongle, tissu, bord, bras), lue dans la couleur des sommets (rouge = region / 4).
Meme repere que revolver.py : a = vers l'avant (-Y), u = vers le haut (+Z), s = vers la gauche du tireur (+X).
Cinq poses : Fist (la droite, poing ferme, rien dedans), Grip (la droite sur la crosse, index a part), Fore (la gauche sous le fut, centree sur son axe), Bow (la gauche sur la
poignee de l'arc), Pinch (la droite sur la corde, centree sur l'encoche). Une manche sert a toutes : <Pose>_wrist dit ou la poser.
Blender -b --factory-startup -P mains.py            texture, mains.blend, mains.glb et planches
Blender -b --factory-startup -P mains.py -- vite    planches seules, sans la texture"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','roster'))
from tslib import *
FAST='vite' in sys.argv; sc=reset()
def q(a,u,s=0): return V((s,-a,u))
ALL={}   # nom -> (Build, origine)
g=None
W={'weapon':1}
FINGER=(.024,.040,-.036)
# ================= poses : paume (a,u,s,demi-hauteur,demi-largeur), doigts (points, rayons), pouce =================
GR=lambda a,u,s:(a,u,s); BL=lambda a,u,s:(a-.004,u-.014,-s); FL=GR; PH=lambda a,u,s:(a+.004,s-.004,u+.006)
PALM=[(-.118,-.030,-.020,.036,.030),(-.092,-.020,-.016,.038,.031),(-.062,-.004,-.012,.046,.030),(-.036,.004,-.016,.050,.029),(-.010,.004,-.030,.046,.019),(.016,.002,-.036,.041,.0145),(.030,.000,-.034,.034,.010)]
CUP=[(-.120,-.062,.050,.036,.030),(-.095,-.045,.040,.040,.030),(-.066,-.030,.030,.046,.026),(-.040,-.022,.024,.040,.018),(-.028,-.020,.022,.030,.012)]
def wrap(u): return [(.012-.20*(.02-u),u+.001,-.0385),(.034-.20*(.02-u),u,-.0375),(.047-.20*(.02-u),u-.001,-.018),(.046-.20*(.02-u),u-.002,.008),(.030-.20*(.02-u),u-.002,.0265),(.008-.20*(.02-u),u-.001,.0290)]
WR=[.0125,.0145,.0135,.0130,.0125,.0090]
def under(ds,du,e): return [(-.050,du+.002,ds+.012),(-.024,du-.006,ds+.006),(-.002,du-.004,ds*e[0]),(.010,du+.012,ds*e[1]),(.008,du+.024,ds*e[2])]
UR=[.0125,.0142,.0135,.0125,.0085]; TR=[.0190,.0185,.0155,.0140,.0125,.0075]; TR2=[.0175,.0170,.0145,.0130,.0085]
INDEX=([(.008,.040,-.036),(.036,.043,-.0375),(.060,.043,-.0300),(.071,.038,-.0130),(.070,.034,.0040),(.066,.032,.0140)],[.0120,.0140,.0128,.0120,.0112,.0070])
def curl(u): return [(.014,u+.001,-.0375),(.037,u,-.0330),(.045,u-.001,-.0110),(.030,u-.001,.0095),(.008,u-.001,.0100),(.004,u,-.0080)]
CR=[.0135,.0150,.0142,.0138,.0135,.0120]
POSES={
 'Fist':dict(to=GR,palm=PALM,plein=[(.012,.044,-.013),(.012,.003,-.013),(.012,-.036,-.013)],five=[(curl(u),CR,k) for u,k in((.040,1.0),(.0145,1.03),(-.011,1.0),(-.035,.90))],four=[(curl(u),CR,k) for u,k in((.034,1.08),(.003,1.12),(-.029,1.0))],thumb=([(-.064,.010,.006),(-.046,.028,.018),(-.022,.034,.0290),(.004,.027,.0340),(.024,.014,.0335),(.034,.006,.0310)],TR),wrist=((-.105,-.026,-.018),(-.62,-.255,-.150)),back=(0,0,-1)),
 'Grip':dict(to=GR,palm=PALM,five=[(wrap(u),WR,k) for u,k in((.017,1.02),(-.009,1.0),(-.034,.90))],four=[(wrap(u),WR,k) for u,k in((.010,1.12),(-.025,1.05))],index=INDEX,thumb=([(-.064,.010,.006),(-.044,.034,.016),(-.022,.050,.0255),(.004,.055,.0300),(.028,.054,.0290),(.040,.053,.0275)],TR),wrist=((-.105,-.026,-.018),(-.62,-.255,-.150)),back=(0,0,-1)),
 'Fore':dict(to=FL,palm=CUP,five=[(under(ds,du,(.75,.55,.45)),UR,k) for ds,du,k in((-.020,-.030,1),(.004,-.036,1),(.027,-.034,.94))],four=[(under(ds,du,(.8,.65,.55)),UR,k) for ds,du,k in((-.015,-.033,1.12),(.022,-.036,1.08))],thumb=([(-.075,-.008,.030),(-.052,.018,.026),(-.026,.030,.015),(-.004,.026,.006),(.006,.022,.003)],TR2),wrist=((-.110,-.055,.046),(-.50,-.33,.26)),back=(0,-1,0)),
 'Bow':dict(to=BL,palm=PALM,five=[(wrap(u),WR,k) for u,k in((.040,1.0),(.017,1.02),(-.009,1.0),(-.034,.90))],four=[(wrap(u),WR,k) for u,k in((.034,1.08),(.003,1.12),(-.029,1.0))],thumb=([(-.064,.010,.006),(-.044,.030,.016),(-.022,.040,.0255),(.004,.042,.0300),(.024,.040,.0290),(.034,.038,.0275)],TR),wrist=((-.105,-.026,-.018),(-.58,-.215,-.330)),back=(0,0,-1)),
 'Pinch':dict(to=PH,palm=CUP,five=[(under(ds,du,(.9,.85,.8)),UR,k) for ds,du,k in((-.020,-.030,1),(.004,-.036,1.0),(.027,-.034,.94))],four=[(under(ds,du,(.9,.85,.8)),UR,k) for ds,du,k in((-.015,-.033,1.12),(.022,-.036,1.08))],thumb=([(-.075,-.008,.030),(-.056,.014,.022),(-.036,.024,.008),(-.018,.024,-.006),(-.008,.022,-.014)],TR2),wrist=((-.110,-.055,.046),(-.52,-.30,-.10)),back=(0,-1,0))}
# ================= briques =================
def oval(pid,secs,to,n=12,e=2.5,caps=(1,1),k=1.0):
    P=[q(*to(*t[:3])) for t in secs]; R=[]
    for i,t in enumerate(secs):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); y=q(*to(t[0],t[1]+1,t[2]))-P[i]; x=d.cross(y).normalized(); y=x.cross(d); R.append(ring(P[i],t[4]*k,t[3]*k,n,x,y,e,.5))
    g.loft(pid,R,W,caps=caps)
def dense(P,R,m=2):   # une ligne plus fine entre les articulations
    A=[];B=[]
    for i in range(len(P)-1):
        for j in range(m): t=j/m; A.append(P[i].lerp(P[i+1],t)); B.append(lerp(R[i],R[i+1],t))
    return A+[P[-1]],B+[R[-1]]
def frame(P):   # bout du doigt : axe, dehors, travers
    d=(P[-1]-P[-2]).normalized(); c=sum(P,V())/len(P); o=P[-1]-c; o=(o-d*o.dot(d)).normalized(); return d,o,d.cross(o).normalized()
def nail(p,r,d,o,x,L=.012,pid='ongle'):   # ongle plat, pose sur le dessus du bout
    c=p+o*r*.72-d*.004; g.loft(pid,[[c+d*a*L+x*w*r*sx+o*(h*r) for sx,h in((-1,-.10),(-.5,.16),(.5,.16),(1,-.10),(.6,-.3),(-.6,-.3))] for a,w in((-.55,.45),(-.2,.78),(.45,.74),(.95,.40))],W)
def claw(p,r,d,o,x,L,hook=.35,pid='ongle',k=.62):
    g.loft(pid,[ring(p+d*(t*L-.3*r)-o*(hook*L*t*t)+o*r*.25,r*k*w,r*k*w*.8,6,x,o) for t,w in((0,1),(.35,.86),(.7,.5),(1,.06))],W)
# ================= sortes de main =================
def doigt_nue(P,R,pouce=0): R=[r*.90 for r in R]; R[-1]*=1.12; g.loft('main',chain(P,[(r,r*1.02) for r in R],8,Z,2.1),W); nail(P[-1],R[-1]*1.25,*frame(P),L=.0125 if pouce else .0105)
def doigt_gant(P,R,pouce=0): g.loft('main',chain(P,[(r,r*1.04) for r in R],8,Z,2.3),W)
def doigt_robot(P,R,pouce=0):
    R=[r*.98 for r in R]; R[-1]*=1.25
    for i in range(len(P)-1):
        a,b=P[i],P[i+1]; d=(b-a); L=d.length; d.normalize(); r0,r1=R[i],R[i+1]; e=min(.0045,L*.22)
        g.loft('main',chain([a+d*e*.4,a+d*e,b-d*e,b-d*e*.4],[r0*.72,r0,r1,r1*.72],8,Z,4.0),W)
        if i: g.ball('ongle',a,r0*.80,W,n=7,m=3)
def doigt_patte(P,R,pouce=0): R=[r*1.24 for r in R]; R[-1]*=1.30; g.loft('main',chain(P,[(r,r*1.02) for r in R],9,Z,2.1),W); claw(P[-1],R[-1]*.9,*frame(P),L=.017)
def doigt_mort(P,R,pouce=0):
    A,B=dense(P,R); B=[r*(.90 if i%2==0 else .66) for i,r in enumerate(B)]; B[-1]*=1.1; g.loft('main',chain(A,[(r,r) for r in B],7,Z,2.0),W); nail(P[-1],B[-1]*1.3,*frame(P),L=.019)
def doigt_yokai(P,R,pouce=0):
    n=len(P); B=[r*lerp(.86,.72,i/(n-1)) for i,r in enumerate(R)]; g.loft('main',chain(P,[(r,r) for r in B],8,Z,2.0),W); claw(P[-1],B[-1]*1.15,*frame(P),L=.034,hook=.22,k=.85)
def doigt_palme(P,R,pouce=0): R=[r*1.18 for r in R]; R[-1]*=1.62; R[-2]*=1.12; g.loft('main',chain(P,[(r,r*1.02) for r in R],9,Z,2.0),W); claw(P[-1],R[-1]*.62,*frame(P),L=.012)
SORTES={'nue':(doigt_nue,'five',.94,2.3),'gant':(doigt_gant,'five',1.0,2.5),'robot':(doigt_robot,'five',.98,4.2),'patte':(doigt_patte,'four',1.09,2.2),'palme':(doigt_palme,'four',1.06,2.1),'mort':(doigt_mort,'five',.86,2.2),'yokai':(doigt_yokai,'five',.86,2.2)}
def secs_c(secs,to): return sum((q(*to(*t[:3])) for t in secs[2:]),V())/len(secs[2:])
def paume(sorte,p):
    f,cle,k,e=SORTES[sorte]; to,secs=p['to'],p['palm']
    if sorte=='robot':   # la paume en deux coques, une bague au poignet, une plaque sur le dos
        oval('ongle',[(*s[:3],s[3]*.84,s[4]*.84) for s in secs],to,10,3.0); oval('main',secs[1:4],to,10,4.5,k=1.04); oval('main',[tuple(lerp(a,b,.12) for a,b in zip(secs[3],secs[4])),*secs[4:]],to,10,4.5,k=1.0)
        a,b=secs[0],secs[1]; oval('bord',[tuple(lerp(x,y,t) for x,y in zip(a[:3],b[:3]))+(h,w) for t,h,w in((.05,.034,.029),(.10,.043,.037),(.55,.043,.037),(.60,.034,.029))],to,12,2.0)
    else:   # le poignet plonge dans l'avant-bras
        a,b=secs[0],secs[1]; bout=[tuple(a[i]+(a[i]-b[i])*t for i in range(3))+(a[3]*h,a[4]*h) for t,h in((1.25,.74),(.70,.88),(.32,.965))]
        oval('main',bout+secs,to,12,e,k=k)
    if sorte=='palme':   # la peau tendue d'un doigt a l'autre
        F=[[q(*to(*t)) for t in x[0]] for x in p[cle]]
        for A,B in zip(F,F[1:]): m=len(A)-1; g.part('ongle',[*A[:m],*B[:m],*[A[i].lerp(B[i],.5)*.9+secs_c(secs,to)*.1 for i in range(m)]],[[i,i+1,2*m+i+1,2*m+i] for i in range(m-1)]+[[2*m+i,2*m+i+1,m+i+1,m+i] for i in range(m-1)],W)
    if sorte=='mort':   # tendons sur le dos
        n=V(q(*to(*p['back']))-q(*to(0,0,0))).normalized()
        for F in p[cle]:
            a=q(*to(*secs[1][:3]))+n*secs[1][4]*.55; b=q(*to(*F[0][0])); g.loft('main',chain([a,a.lerp(b,.5)+n*.006,b+n*.004],[.004,.0058,.0075],5,Z),W)
    if sorte=='patte':   # touffe au poignet
        c=q(*to(*secs[0][:3])); d=(q(*to(*secs[1][:3]))-c).normalized(); x=d.cross(Z).normalized(); y=x.cross(d)
        for i in range(11): t=2*math.pi*i/11; o=x*math.cos(t)*.034+y*math.sin(t)*.038; g.loft('main',chain([c+o*.75+d*.018,c+o*1.05-d*.004,c+o*1.28-d*(.026+.006*(i%3))],[.0135,.0115,.001],5,Z),W)
for sorte,(f,cle,k,e) in SORTES.items():
    for nom,p in POSES.items():
        to=p['to']; g=Build(); paume(sorte,p); up=Z
        if 'plein' in p: g.loft('main',chain([q(*to(*t)) for t in p['plein']],[(.021*k,.021*k)]*3,8,-V((0,1,0)),2.3),W)   # le creux de la main, bouche
        for pts,r,kk in p[cle]: f([q(*to(*t)) for t in pts],[x*kk for x in r])
        f([q(*to(*t)) for t in p['thumb'][0]],p['thumb'][1],1); ALL[f'{sorte}_{nom}']=(g,V())
        if 'index' in p: g=Build(); f([q(*t) for t in p['index'][0]],p['index'][1]); ALL[f'{sorte}_Index']=(g,q(*FINGER))
# ================= manches : le long de -a, du poignet (t=0) vers le coude ; t en longueurs de .56 m =================
LM=.56
def tour(pid,rows,n=14,e=2.1,caps=(0,0),drop=None):
    g.loft(pid,[ring(q(-t*LM,-(drop(t) if drop else 0),0),w,h,n,X,Z,e,.5) for t,h,w in rows],W,caps=caps)
BRAS=[(-.02,.0335,.0285),(.05,.0325,.0275),(.14,.037,.032),(.28,.049,.044),(.46,.059,.054),(.70,.064,.060)]
END=2.1
def bras(t1=.70,pid='bras'): tour(pid,[r for r in BRAS if r[0]<=t1])
def suite(pid,a,b=None,plis=1): # tissu qui s'elargit jusqu'au bord de l'ecran
    b=b or (a[1]+.018,a[2]+.018); n=9; R=[]
    for i in range(n): t=i/(n-1); w=(.0035*math.sin(i*2.6)) if 0<i<n-1 and plis else 0; R.append((lerp(a[0],END,t**1.25),lerp(a[1],b[0],t)+w,lerp(a[2],b[1],t)+w))
    return R
def m_nu(): tour('bras',BRAS+[(1.2,.068,.064),(END,.076,.072)])
def m_bracelet(): m_nu(); [tour('bord',[(t-.012,.030,.026),(t-.010,h,w),(t+.010,h,w),(t+.012,.030,.026)],e=2.0) for t,h,w in((.055,.0395,.0345),(.100,.0415,.0365))]; tour('tissu',[(.135,.034,.030),(.138,.0455,.0400),(.185,.0495,.0440),(.188,.036,.032)])
def m_chemise(motif='tissu'): bras(.28); tour('bord',[(.115,.030,.026),(.110,.0445,.0395),(.120,.0465,.0415),(.215,.0520,.0470),(.222,.046,.041)]); tour(motif,[(.205,.044,.040),(.225,.054,.049)]+suite(motif,(.30,.065,.060))); g.ball('tissu',q(-.165*LM,.0,-.0455),.0052,W,n=7,m=4)
def m_veste():
    bras(.28); tour('bord',[(.080,.030,.026),(.076,.0425,.0375),(.084,.0445,.0395),(.200,.0500,.0450)]); tour('tissu',[(.150,.044,.040),(.146,.0560,.0510),(.156,.0590,.0540)]+suite('tissu',(.26,.0630,.0580),(.086,.082)))
    for i in range(3): g.ball('bord',q(-(.185+.045*i)*LM,.004,-(.0565+.0015*i)),.0062,W,n=8,m=4)
def m_gantelet(motif='tissu'):
    tour('main',[(-.02,.0355,.0305),(.07,.040,.035),(.30,.062,.056),(.325,.0645,.0585),(.318,.057,.051)]); tour('bord',[(.285,.0600,.0545),(.290,.0660,.0600),(.332,.0685,.0625),(.337,.060,.054)]); tour('bord',[(.030,.0350,.0300),(.034,.0410,.0360),(.075,.0430,.0380),(.079,.036,.031)]); tour(motif,[(.24,.046,.042)]+suite(motif,(.42,.060,.056),(.080,.076)))
def m_large():   # kimono, robe, blouse ample : l'ouverture pend sous l'avant-bras
    m_nu()
    tour('tissu',[(.250,.082,.052),(.220,.098,.062),(.226,.104,.068),(.34,.108,.074),(.70,.112,.084),(1.2,.112,.092),(END,.112,.096)],n=16,e=2.3,drop=lambda t:.034); tour('bord',[(.250,.090,.056),(.212,.1015,.0655),(.218,.1075,.0715),(.270,.1100,.0745),(.276,.098,.064)],n=16,e=2.3,drop=lambda t:.034)
def m_fourrure():
    bras(.28); R=[ring(q(-(.20+.052*math.cos(a))*LM,0),.046+.022*math.sin(a),.050+.022*math.sin(a),16,X,Z,2.0,.5) for a in(2*math.pi*i/8 for i in range(9))]
    for i,r in enumerate(R[:-1]):
        for j,v in enumerate(r): k=1+.055*math.sin(j*2.4+i*1.9); r[j]=V((v.x*k,v.y,v.z*k))
    R[-1]=[V(v) for v in R[0]]; g.loft('bord',R,W,caps=(0,0)); tour('tissu',[(.215,.050,.046)]+suite('tissu',(.27,.066,.061),(.090,.086)))
def m_armure():
    bras(.20)
    for i,(t,h) in enumerate(((.070,.047),(.215,.054),(.365,.061),(.520,.068),(.690,.074))): tour('tissu',[(t+.02,h*.80,h*.72),(t,h*.98,h*.90),(t+.010,h*1.05,h*.97),(t+.150,h*1.06,h*.98),(t+.175,h*.96,h*.88)],e=2.6); tour('bord',[(t+.004,h*.99,h*.91),(t+.006,h*1.09,h*1.01),(t+.026,h*1.095,h*1.015),(t+.030,h*1.0,h*.92)],e=2.6)
    tour('tissu',suite('tissu',(.84,.074,.068),(.088,.084),0)); [g.ball('bord',q(-(.15+.15*i)*LM,.0,-(.0500+.0066*i)),.0060,W,n=7,m=4) for i in range(4)]
def m_meca():
    n=13; tour('ongle',[(-.02+.022*i,(.030 if i%2 else .036),(.026 if i%2 else .032)) for i in range(n)],n=12)
    tour('tissu',[(.215,.036,.032),(.210,.052,.047),(.222,.056,.051),(.34,.064,.059),(.62,.068,.063),(.635,.058,.053)],e=3.0); tour('bord',[(.262,.056,.052),(.265,.0635,.0585),(.305,.0660,.0610),(.308,.058,.053)],e=3.0)
    tour('ongle',[(.62+.030*i,(.046 if i%2 else .053),(.042 if i%2 else .049)) for i in range(9)],n=12); tour('tissu',[(.86,.046,.042),(.855,.066,.061),(.87,.070,.065),(1.3,.076,.071),(END,.080,.075)],e=3.0)
    for x in(-1,1): g.loft('ongle',chain([q(-.23*LM,.026,x*.050),q(-.60*LM,.030,x*.061)],[.0065,.0065],7,Z),W)
def m_retroussee(): bras(.70); tour('bord',[(.335,.048,.043),(.325,.0620,.0570),(.340,.0685,.0635),(.380,.0710,.0660),(.395,.0650,.0600),(.405,.0705,.0655),(.445,.0730,.0680),(.455,.064,.059)]); tour('tissu',[(.43,.058,.054)]+suite('tissu',(.52,.074,.069),(.090,.086)))
MANCHES=dict(nu=m_nu,bracelet=m_bracelet,chemise=m_chemise,carreaux=lambda:m_chemise('carreaux'),veste=m_veste,gantelet=m_gantelet,cowboy=lambda:m_gantelet('carreaux'),large=m_large,fourrure=m_fourrure,armure=m_armure,meca=m_meca,retroussee=m_retroussee)
for nom,f in MANCHES.items(): g=Build(); f(); ALL['manche_'+nom]=(g,V())
# ================= maillages =================
GREY='bababa'; MATS=dict(main=(GREY,'plain'),bras=(GREY,'plain'),ongle=(GREY,'plain'),tissu=(GREY,'plain'),carreaux=(GREY,'plain'),bord=(GREY,'plain')); REG=dict(main=0,bras=4,ongle=1,tissu=2,carreaux=2,bord=3)
names=list(ALL)
def det(c):   # une matiere par sorte serait mieux, mais tout doit rester gris : le relief vient des taches et des plis
    # la lumiere peinte s'efface au poignet : la main et l'avant-bras s'y rejoignent, quelle que soit la pose
    w=np.zeros(len(c.pos))
    for p in POSES.values(): w=np.maximum(w,st(.060,.022,np.linalg.norm(c.pos-np.array(q(*p['to'](*p['wrist'][0]))),axis=1)))
    w=np.where(c.M('bras'),st(.45*LM,.10*LM,c.y),np.where(c.M('main'),w,0)); c.nz=c.nz*(1-w)+.35*w; c.ny=c.ny*(1-w); c.nx=c.nx*(1-w)
    m=c.mix; h=c.M('main','bras'); m(h,'868686',.35*st(.5,.85,c.n1)); m(h,'e6e6e6',.30*st(.3,1,c.nz)); m(c.M('ongle'),'e6e6e6',.5*st(.3,.9,c.nz)); b=c.M('bord'); m(b,'e6e6e6',.25*st(.2,1,c.nz))
    k=c.M('tissu','carreaux'); a=np.arctan2(c.x-np.round(c.x/3)*3,c.z); f=np.sin(a*4+c.y*26+3*c.n1)*.5+.5; m(k,'888888',.34*f**4); m(k,'e6e6e6',.30*(1-f)**4); m(k,'8e8e8e',.18*st(.6,.85,c.n1))
    k=c.M('carreaux'); a=np.arctan2(c.x-np.round(c.x/3)*3,c.z)*10/np.pi; y=c.y*26
    m(k,'b8503c',.80*(np.abs((a%1)-.5)<.13)); m(k,'b8503c',.80*(np.abs((y%1)-.5)<.13)); m(k,'7a2c20',.7*(np.abs((a%1)-.5)<.13)*(np.abs((y%1)-.5)<.13))
if FAST:
    objs=[]
    for n in names:
        b=ALL[n][0]; me=bpy.data.meshes.new(n); me.from_pydata(b.v,[],b.f); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); objs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(48))
    for o in objs:
        bpy.context.view_layer.objects.active=o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
else: objs,img=bake_paint([ALL[n][0] for n in names],names,MATS,det,os.path.join(HERE,'mains_albedo.png'),tex=1024,weapon=True)
for o,n in zip(objs,names):
    b,org=ALL[n]; me=o.data; ca=me.color_attributes.new('Region','FLOAT_COLOR','CORNER')
    for p in me.polygons:
        r=REG[b.pids[b.p[p.index]]]/4
        for l in p.loop_indices: ca.data[l].color=(r,r,r,1)
    me.color_attributes.active_color=ca; me.color_attributes.render_color_index=0
    for v in me.vertices: v.co-=org
    o.location=org
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
WR_={}
for nom,p in POSES.items():
    a,b=(q(*p['to'](*t)) for t in p['wrist']); d=(b-a).normalized(); y=-d  # le bras part vers +Y du repere de la manche
    n=V(q(*p['to'](*p['back']))-q(*p['to'](0,0,0))); up=(Z if nom in('Fist','Grip','Bow') else n.cross(d)); up=(up-d*up.dot(d)).normalized(); x=d.cross(up).normalized()
    M=Matrix((x,d,up)).transposed().to_4x4(); M.translation=a; e=bpy.data.objects.new(nom+'_wrist',None); e.matrix_world=M; sc.collection.objects.link(e); WR_[nom]=e
print('TRIS',{n:tris(o) for n,o in zip(names,objs)}); print('TOTAL',sum(map(tris,objs)))
if not FAST:
    os.makedirs(os.path.join(HERE,'renders'),exist_ok=True); bpy.ops.object.select_all(action='DESELECT')
    for o in objs+list(WR_.values()): o.select_set(True)
    f=os.path.join(HERE,'..','..','src','assets','weapons','mains.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_animations=False,export_skins=False,export_vertex_color='ACTIVE',export_image_format='WEBP',export_image_quality=88); print('GLB',os.path.getsize(f)//1024,'Ko'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'mains.blend'))
exec(open(os.path.join(HERE,'mains_planche.py')).read())
