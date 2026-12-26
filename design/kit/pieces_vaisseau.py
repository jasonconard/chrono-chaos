"""Les pieces du vaisseau : la forme « vaisseau/… » de la Planete K (Dress.form). Une peau tendue entre des cotes d'os, une par metre, qui
sortent d'une plinthe charnue et se perdent dans une levre d'os ; des angles ronds, des hublots, des toits a cotes.
Une cote est coupee en deux sur chaque ligne de la grille : chaque piece en porte la moitie, fermee, contre n'importe quel voisin."""
import math
from western import Kit,H,TALL,STOREY,W0,W1,OPEN,N
from castle import back,pyramid
from villa import copper,globe,mold,pan,rise
import ruelle,villa,western
from pieces_planete import E,OVER,LIP,INSIDE,OUTSIDE,ABOVE,Gate,moved,recast,sash,shut,tread,tube,vault
from pieces_bunker import UP,crown,handrail,slope,teeth,ripple
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P['vaisseau/'+name]=k; return f
    return go
# ---- une cote d'os : arrondie, plus ou moins sortie du mur selon la hauteur
RIB={INSIDE:((.1,.03),(TALL,.08)),OUTSIDE:((.25,.045),(1.9,.078),(3.62,.04)),ABOVE:((.01,.02),(1.85,.078),(3.62,.04))}
def out_at(L,y): return next(a+(b-a)*(y-p)/(q-p) for(p,a),(q,b) in zip(L,L[1:]) if y<=q+1e-9)
def path(L,lo=0,hi=9):
    """ce qu'il reste d'une cote entre deux hauteurs ; la ou un cadre l'arrete, elle y plonge"""
    a,b=L[0][0],L[-1][0]
    if min(b,hi)-max(a,lo)<.3: return[]
    M=[p for p in L if(lo<=a or p[0]>lo+.14)and(hi>=b or p[0]<hi-.14)]
    if lo>a: M=[(lo-.02,.008),(lo+.14,out_at(L,lo+.14))]+M
    if hi<b: M=M+[(hi-.14,out_at(L,hi-.14)),(hi+.02,.008)]
    return M
def rib(k,x,L,slot,sides=(1,-1),w=.115):
    """« sides » : ses moities, a droite, a gauche"""
    for (ya,ea),(yb,eb) in zip(L,L[1:]):
        v=.05+min(1.9,yb-ya)   # (plus longue que sa matiere, elle l'etire)
        for sg in sides:
            A,B=([(x,y,H+e),(x+sg*.055,y,H+e*.86),(x+sg*w,y,H)] for y,e in((ya,ea),(yb,eb))); U=(.12,.175,.26)
            for i in(0,1): F=[A[i],A[i+1],B[i+1],B[i]]; u=[(U[i],v),(U[i+1],v),(U[i+1],.05),(U[i],.05)]; k.face(F[::sg],slot,u[::sg])
# ---- murs
FOOT=((0,E),(.2,.056),(.36,0)); NERVE=((.98,0),(1.03,.022),(1.08,0)); GORGE=((3.08,0),(TALL,.066)); HIGH=3.08
BASE=((0,.06),(.3,.07),(.56,0)); TOE=((-.004,OVER),(.1,0)); NOSE=((3.46,0),(3.62,.055),(LIP,OVER),(LIP,0),(STOREY,0)); TOP=3.46
def skin(k,x0,x1,out,y0=0,y1=9,ribs=None):
    """la peau d'un mur entre deux hauteurs, et les cotes de ses bords : elles montent de « ribs » ; un seul contour ferme tout ce qui depasse sur la ligne de la grille"""
    if out==ABOVE and y0<.01: y0=-.01   # (son pied descend jusqu'au nez de l'etage du dessous)
    part=lambda a,b,slot,ref:min(b,y1)-max(a,y0)>1e-6 and pan(k,x0,x1,max(a,y0),min(b,y1),H,slot,ref); s='corner' if out else 'crown'; foot=(TOE if out==ABOVE else BASE) if out else FOOT; L=path(RIB[out],y0 if ribs is None else ribs,y1)
    for line,slot,v in((foot,'base',.6),(NOSE,'band',.6)) if out else((foot,'skirt',.4),(NERVE,'dado',.2),(GORGE,'crown',.6)): line is foot and y0>.01 or mold(k,x0,x1,line,slot,v,y0,y1)
    if out: part(foot[-1][0],TOP,'siding',TOP)
    else: part(.36,.98,'low',1.4); part(1.08,HIGH,'high',HIGH)
    ends=[[a for a,_,_,_ in R]+[R[-1][1]] for R in(list(rise(line,y0,y1)) for line in((foot,)*(y0<.01)+((NOSE,) if out else(NERVE,GORGE)))) if R]
    if len(L)>1: ends.append(L); [rib(k,x,L,s,(sg,)) for x,sg in((x0,1),(x1,-1))]
    [shut(k,x,sg,ends,s) for x,sg in((x0,1),(x1,-1))]
# ---- ouvertures : un cadre d'os aux coins coupes ; une fenetre en a quatre, comme un hublot
BONE=(('o',0,0),('o',.035,.052),('i',.05,.075),('i',0,.02),('i',0,-H))
def bones(k,out,lo,hi):
    """la cote du milieu, dessous et dessus un cadre"""
    s='corner' if out else 'crown'; L=RIB[out]
    if lo and lo-L[0][0]>.3: rib(k,1,path(L,hi=lo),s)
    if L[-1][0]-hi>.3: rib(k,1,path(L,lo=hi),s)
def hatch(k,out):
    y=OPEN['porte'][1]; up=cut=.46; g=Gate(0,y,up,cut); skin(k,0,2,out,y+up-cut); bones(k,out,0,y+up); g.rings(k,'casing' if out else 'trim',BONE); tread(k,'wood')
def port(k,out,y0,y1):
    up=cut=.36 if y1<2.6 else .26; low=(.36,.36) if y0>.9 else(.1,.1); g=Gate(y0,y1,up,cut,low); skin(k,0,2,out,0,y0-low[0]+low[1]); skin(k,0,2,out,y1+up-cut); bones(k,out,y0-low[0],y1+up); g.rings(k,'casing' if out else 'trim',BONE)
def archway(k,out):
    s,m,top=('casing','siding',TOP) if out else('trim','high',HIGH); skin(k,0,2,out,top,ribs=2.62); [pan(k,a,b,2.2,top,H,m,top) for a,b in((0,W0),(W1,2))]; vault(k,s,((0,.02),(.045,.075),(W0-.035,.055),(W0,0)),m,top,top)
    bones(k,out,0,3.03)
def bay(k,out):
    y=3.1; up=cut=.3 if out else .2; g=Gate(0,y,up,cut); skin(k,0,2,out,y+up-cut,ribs=9); g.rings(k,'casing' if out else 'trim',BONE); sash(k,'casing' if out else 'trim')
for pre,out in(('mur',INSIDE),('facade',OUTSIDE),('haut/facade',ABOVE)):
    piece(pre)(lambda k:skin(k,0,1,out)); piece(pre+'-porte')(lambda k:hatch(k,out)); piece(pre+'-arche')(lambda k:archway(k,out)); piece(pre+'-baie')(lambda k:bay(k,out))
    for n in('fenetre','vitre'): piece(pre+'-'+n)(lambda k:port(k,out,*OPEN[n]))
# ---- angles sortants : une cote ronde, a cheval sur les deux murs
def pillar(k,R,slot,c,b=-.055,n=3):
    """« R » : (hauteur, saillie), de bas en haut ; « c » : le rayon de son arrondi"""
    def ring(y,e): r=H+e; o=r-c; return[(b,y,H-.01),(b,y,r)]+[(o+c*math.sin(math.pi/2*i/n),y,o+c*math.cos(math.pi/2*i/n)) for i in range(n+1)]+[(r,y,b),(H-.01,y,b)]
    for (ya,ea),(yb,eb) in zip(R,R[1:]):
        A,B=ring(ya,ea),ring(yb,eb); u=.05
        for i in range(len(A)-1): w=math.dist(A[i],A[i+1]); k.face([A[i],A[i+1],B[i+1],B[i]],slot,[(u,.05+yb-ya),(u+w,.05+yb-ya),(u+w,.05),(u,.05)]); u+=w
    for (y,e),sg in((R[0],-1),(R[-1],1)): L=ring(y,e); F=[(b,y,0),*L[1:-1],(0,y,b)] if False else [(0,y,0),(0,y,H+e)]+L[2:-2]+[(H+e,y,0)]; k.face(F[::sg],slot,[(.1+x,.1+z) for x,_,z in F[::sg]])
@piece('angle')
def _(k): pillar(k,((0,E),(.14,.07),(1.8,.06),(TALL,.08),(STOREY,E)),'crown',.12)
@piece('angle-facade')
def _(k): pillar(k,((0,.08),(1.8,.08),(3.6,.08),(3.74,.065),(STOREY,.035)),'corner',.13)
@piece('bande')
def _(k): mold(k,0,1,((TALL,.066),(TALL,0),(STOREY,0),(STOREY,E)),'crown',.55); [rib(k,x,((TALL,.08),(STOREY,E)),'crown',s) for x,s in((0,(1,)),(1,(-1,)))]
crown(P,'vaisseau/corniche-toit',((3.42,0),(3.45,.09),(3.54,.15),(3.69,.155),(3.77,.11),(STOREY+.003,.03)),'corner')
# ---- le bord d'une terrasse : un bourrelet de coque entre deux cotes, une levre d'os
HULLED=((0,-.02),(.42,.03),(.8,-.03)); LIPS=((.79,-.03),(.81,.03),(.88,.03),(.93,-.05))
@piece('parapet')
def _(k):
    def side(q):
        mold(q,0,1,HULLED,'siding',.9); mold(q,0,1,LIPS,'corner',.4); q.quad((0,.93,H-.05),(1,.93,H-.05),(1,.94,0),(0,.94,0),'corner',v0=.05,cut=2)
        rib(q,.5,((-.0,.01),(.42,.075),(.81,.02)),'corner',w=.09)
    side(k); back(k,side,1)
@piece('parapet-angle')
def _(k): tube(k,(0,0,0),(0,.94,0),.275,'corner',8,r2=.24,ends='b'); globe(k,.8,.27,'corner')
# ---- des os : garde-corps, poteaux, poutre
BONES=((0,.05),(.18,.028),(.7,.028),(.9,.045))
def bone(k,x,z,L,slot='rail',n=5,ends=''): [tube(k,(x,a,z),(x,b,z),r,slot,n,r2=s,ends=ends*((b,s)==L[-1])) for (a,r),(b,s) in zip(L,L[1:])]
@piece('balustrade')
def _(k):
    tube(k,(0,.905,0),(1,.905,0),.045,'rail'); tube(k,(0,.12,0),(1,.12,0),.026,'rail',4); [bone(k,x,0,((.12,.036),(.5,.022),(.88,.036)),n=4) for x in(.25,.75)]
def post(k,high=.97): bone(k,0,0,((0,.085),(.12,.045),(.7,.042),(high,.06)),n=6,ends='b'); globe(k,high-.03,.085,'rail')
piece('potelet')(post)
@piece('poteau')
def _(k): bone(k,0,0,((0,.17),(.35,.1),(1.75,.085),(2.95,.1),(TALL,.18)),n=8)
@piece('frise')
def _(k):   # entre deux poteaux, une arcade de cotes
    k.box((0,3.22,-.05),(1,TALL,.05),'rail','TEW',cut=2); X=(0,.17,.36,.5,.64,.83,1); Y=lambda x:3.2-.26*(2*abs(x-.5))**2.2
    for a,b in zip(X,X[1:]):
        for z in(.028,-.028): L=[(a,Y(a)-.05,z),(b,Y(b)-.05,z),(b,3.24,z),(a,3.24,z)]; L=L if z>0 else L[::-1]; k.face(L,'rail',[(.1+x,3.4-y) for x,y,_ in L])
        k.quad((a,Y(a)-.05,-.028),(b,Y(b)-.05,-.028),(b,Y(b)-.05,.028),(a,Y(a)-.05,.028),'rail',v0=.05,cut=2)
@piece('poutre')
def _(k):   # une cote qui porte le plafond
    L=((-.13,TALL+.01),(-.09,TALL-.1),(-.035,TALL-.15),(.035,TALL-.15),(.09,TALL-.1),(.13,TALL+.01)); v=.05
    for (a,ya),(b,yb) in zip(L,L[1:]): w=math.hypot(b-a,yb-ya); k.face([(0,ya,a),(1,ya,a),(1,yb,b),(0,yb,b)],'beam',[(0,v+w),(1,v+w),(1,v),(0,v)]); v+=w
    for x,sg in((0,1),(1,-1)): F=[(x,y,z) for z,y in L][::sg]; k.face(F,'beam',[(.3+z,.1+TALL+.01-y) for _,y,z in F])   # (au bord d'une tremie, on voit ses bouts)
# ---- le battant : une peau tendue sur des os, un oeil ; memes gonds que celui du western
@piece('battant')
def _(k):   # accroche en x = 0, ferme le long de x
    w,z,o,y0,y1=.8,.014,.04,.02,2.46; c=.16; m=(.42,1.52); r=.15; t=.075
    O=lambda d:[(d,y0+d),(w-d,y0+d),(w-d,y1-d-c),(w-d-c,y1-d),(d+c,y1-d),(d,y1-d-c)]
    def side(q):
        for a,b in((y0,1.24),(1.24,y1)): q.face([(0,a,z),(w,a,z),(w,b,z),(0,b,z)],'leaf',[(.05,.7+b-a),(.85,.7+b-a),(.85,.7),(.05,.7)])
        A,B,C=O(0),O(.02),O(t); n=len(A); uv=lambda i,j,L,M:[(.05,.05+math.dist(L[i],L[j])),(.05,.05),(.13,.05),(.13,.05+math.dist(L[i],L[j]))]
        for i in range(n):   # un cadre d'os ; les coins du haut coupes, comme l'ouverture d'un sas
            j=(i+1)%n; l=min(1.9,math.dist(A[i],A[j])); u=lambda p,q_:[(p,.05+l),(p,.05),(q_,.05),(q_,.05+l)]
            q.face([(*A[i],z),(*A[j],z),(*B[j],o),(*B[i],o)],'trim',u(.05,.08)); q.face([(*B[i],o),(*B[j],o),(*C[j],z),(*C[i],z)],'trim',u(.08,.16))
        for h,d in((.5,.13),(.95,.13)):   # deux cotes en V
            for a,b,e,f in((t-.01,h+d,w/2,h),(w/2,h,w-t+.01,h+d)): F=[(a,b-.032,z),(e,f-.032,z),(e,f,z+.022),(a,b,z+.022)]; G=[(a,b,z+.022),(e,f,z+.022),(e,f+.032,z),(a,b+.032,z)]; [q.face(L,'trim',[(.1,.05),(.1,.42),(.14,.42),(.14,.05)]) for L in(F,G)]
        R=lambda s,i:(m[0]+s*math.cos(math.pi*(i+.5)/4),m[1]+s*1.25*math.sin(math.pi*(i+.5)/4))
        for i in range(8): a,b,e,f=R(r+.045,i),R(r+.045,i+1),R(r,i),R(r,i+1); q.face([(*a,z),(*b,z),(*f,z+.026),(*e,z+.026)],'trim',[(.05,.2),(.05,.05),(.11,.05),(.11,.2)])
        q.face([(*R(r,i),z+.026) for i in range(8)],'glass',[(.5+R(r,i)[0]-m[0],.5-R(r,i)[1]+m[1]) for i in range(8)])
    side(k); q=Kit(); side(q); [k.face([(x,y,-e) for x,y,e in pts][::-1],s,u[::-1]) for pts,s,u in q.f]   # (les gonds restent en x = 0)
    for x,sg in((0,1),(w,-1)):
        for a,b in((y0,1.24),(1.24,y1)): k.face([(x,a,-z*sg),(x,a,z*sg),(x,b,z*sg),(x,b,-z*sg)],'trim',[(.05,1.5),(.09,1.5),(.09,.2),(.05,.2)])
    k.quad((0,y1,z),(w,y1,z),(w,y1,-z),(0,y1,-z),'trim',v0=.1,cut=2)
# ---- escalier : des marches d'ecailles sur un flanc de coque, cercle de cotes ; une rampe d'os
@piece('escalier')
def _(k):
    def ribs(k):
        for u in(2,3,4,5,5.95):
            h=min(ruelle.NOSE(6-u)-.12,STOREY-.02); w=.07
            for a,b in((0,h/2),(h/2,h)) if h>1.8 else((0,h),): k.quad((u-w,a,0),(u,a,.034),(u,b,.034),(u-w,b,0),'wood',v0=.05,cut=2); k.quad((u,a,.034),(u+w if u<5.9 else 6,a,0),(u+w if u<5.9 else 6,b,0),(u,b,.034),'wood',v0=.05,cut=2)
    ruelle.flight(k,'siding','wood',.05); ruelle.flanks(k,-.24,.07,.04,-.07,ribs)
for n,x in(('rampe-o',.058),('rampe-e',1.942)):
    @piece(n)
    def _(k): handrail(k,x,'rail',.045,()); [bone(k,x,z,((slope(z),.036),(slope(z)+.35,.022),(slope(z)+.88,.034)),n=4) for z in(5.1,4.3,3.5,2.7,1.9,1.1,.35)]; q=Kit(); post(q,1.0); moved(k,lambda j:[j.face(p,s,u) for p,s,u in q.f],x,0,5.9)
# ---- le toit : la peau, entre des cotes d'os qui montent jusqu'a l'echine
ry,TH,OV=western.ry,western.TH,western.OV
def swell(x):
    if abs(x)>.399 and x in(-OV,OV): return 0   # (a plat sous une rive)
    x%=1; d=min(x,1-x); return .075 if d<1e-6 else .062 if d<.07 else 0
SKINS=(0,.06,.12,.88,.94,1)
def roofing(k,X,a,b,front=False):
    ripple(k,X,a,b,swell,True); front and teeth(k,X,ry(a)+TH,-a,swell)
    for x,sg in((X[0],1),(X[-1],-1)):   # (une cote se ferme sur la ligne de la grille : le toit d'a cote peut etre de tole)
        e=swell(x); L=[(x,ry(b)+TH,-b),(x,ry(a)+TH,-a),(x,ry(a)+TH+e,-a),(x,ry(b)+TH+e,-b)]; e>0 and k.face(L[::sg],'roof',[(.05,.05),(.05,.05+math.hypot(b-a,.6*(b-a))),(.1,.05+math.hypot(b-a,.6*(b-a))),(.1,.05)][::sg])
@piece('toit')
def _(k): roofing(k,SKINS,0,.5)
def edge(name,X,a,b,front=False): k=Kit(); [k.face(p,s,u) for p,s,u in (copper(name) if name=='toit-bas' else villa.P[name]).f if s!='roof']; roofing(k,X,a,b,front); P['vaisseau/'+name]=k
edge('toit-bas',SKINS,-OV,0,True)
for n,X in(('o',(-OV,-.12,-.06,0)),('e',(0,.06,.12,OV))): edge('toit-cote-'+n,X,0,.5); edge('toit-coin-'+n,X,-OV,0,True)
@piece('faitage')
def _(k):   # une echine : elle touche la peau, se ferme la ou une rive la coupe, et porte une epine par metre
    r,t=.22,western.EA+TH+.16; lo,hi=ry(-r)+TH-.01,ry(-r)+TH+.09; L=[(r,lo),(r,hi),(.09,t),(-.09,t),(-r,hi),(-r,lo)]
    for (a,b),(c,d) in zip(L,L[1:]): k.quad((0,b,a),(1,b,a),(1,d,c),(0,d,c),'rail',v0=.05,cut=2)
    for x,sg in((.581,1),(.419,-1),(0,1),(1,-1)): F=[(x,y,z) for z,y in L][::sg]; k.face(F,'rail',[(.4+z,.1+t-y) for _,y,z in F])
    C=(.84,t+.26,0); B=[(.62,t,.08),(.78,t,.08),(.78,t,-.08),(.62,t,-.08)]; [k.face([B[i],B[(i+1)%4],C],'rail',[(.1,.4),(.26,.4),(.18,.12)]) for i in range(4)]
