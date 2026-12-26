"""Les pieces du bunker : la forme de la Planete K, sans prefixe. Du beton coffre sur un large pied en biseau, une bande peinte, un nez
rond en haut ; des cadres d'acier a pans coupes, des meurtrieres a rebord, des sacs de sable.
« nu/… » : la grotte et la soute, un pied et deux matieres ; « haut/… » : une facade d'etage, ou le sable ne monte pas."""
import math
from western import Kit,H,TALL,STOREY,W0,W1,OPEN,N
from castle import back,coping,pyramid
from villa import across,around,copper,globe,mold,pan
import ruelle,villa,western
from pieces_planete import E,OVER,DEEP,LIP,INSIDE,OUTSIDE,ABOVE,Gate,caps,drift,ledge,moved,recast,sash,tread,tube,vault
P={}
def piece(name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
# ---- murs ; les joints des planches de coffrage tombent tous les demi-metres
FOOT=((0,E),(.34,E),(.42,0)); COVE=((3.14,0),(3.3,.03),(TALL,.08)); STRIPE=(.95,1.15)
BASE,FLAT=((0,DEEP),(.36,DEEP),(.5,0)),.36; STEP=((-.004,OVER),(.08,OVER),(.11,0)); NOSE=((3.5,0),(3.56,.045),(3.74,.045),(LIP,OVER),(LIP,0),(STOREY,0)); TOP=3.5
SAND=((0,.16),(.3,.3),(.66,.21),(1,.16)); DUNE=((0,.16),(.35,.27),(.9,.34),(1.5,.24),(2,.16))   # d'un metre au suivant, le sable est a la meme hauteur
def skin(k,x0,x1,out,y0=0,y1=9,tops=None):
    """la peau d'un mur entre deux hauteurs"""
    if out==ABOVE and y0<.01: y0=-.01   # (son pied descend jusqu'au nez de l'etage du dessous)
    part=lambda a,b,slot,ref=TOP:min(b,y1)-max(a,y0)>1e-6 and pan(k,x0,x1,max(a,y0),min(b,y1),H,slot,ref)
    trim=lambda line,slot,v:(mold(k,x0,x1,line,slot,v,y0,y1),caps(k,x0,x1,line,slot,y0,y1))
    if out:
        if out==ABOVE: y0<.01 and trim(STEP,'base',.2)
        elif y0<.01: drift(k,x0,x1,tops or SAND,min(FLAT,y1),'base'); mold(k,x0,x1,BASE[1:],'base',.3,y0,y1); caps(k,x0,x1,BASE,'base',y0,y1)
        part(STEP[-1][0] if out==ABOVE else BASE[-1][0],TOP,'siding'); trim(NOSE,'band',.6); return
    trim(FOOT,'skirt',.45); part(.42,STRIPE[0],'low',2); part(*STRIPE,'dado',STRIPE[1]+.63); part(STRIPE[1],COVE[0][0],'high'); trim(COVE,'crown',.4)
def bare(k,x0,x1,out,y0=0,y1=9,tops=None):
    """un mur nu : un pied, et deux matieres"""
    part=lambda a,b,slot,ref:min(b,y1)-max(a,y0)>1e-6 and pan(k,x0,x1,max(a,y0),min(b,y1),H,slot,ref)
    mold(k,x0,x1,FOOT,'skirt',.45,y0,y1); caps(k,x0,x1,FOOT,'skirt',y0,y1); part(.42,1,'low',2); part(1,TALL,'high',TOP)
# ---- ouvertures
def hatch(k,wall,out):
    """un sas : un cadre d'acier a pans coupes, une bande peinte a son fronton, un seuil"""
    y=OPEN['porte'][1]; g=Gate(0,y,.36,.3); e=.066 if out else .05; wall(k,0,2,out,y+.06)
    g.rings(k,'trim',(('o',0,0),('o',.025,e),('i',.04,e),('i',0,.02),('i',0,-H))); tread(k,'wood')
    k.quad((.5,y+.12,H+e+.004),(1.5,y+.12,H+e+.004),(1.5,y+.25,H+e+.004),(.5,y+.25,H+e+.004),'dado',u0=.3,v0=.75,cut=2)
def slit(k,wall,out,y0,y1):
    """une meurtriere : un rebord d'ou l'on tire, des joues en biseau ; dehors, son volet d'acier releve au-dessus"""
    up,cut=(.2,.18) if y1<2.6 or out else(.16,.14); g=Gate(y0,y1,up,cut); s='casing' if out else 'trim'; e=.066 if out else .05; h=.12 if out else .08
    wall(k,0,2,out,0,y0-h,DUNE); wall(k,0,2,out,y1+up-cut); g.rings(k,s,(('o',0,0),('o',.025,e),('i',.05,e),('i',0,-.05 if out else 0),('i',0,-H))); ledge(k,y0,h,.08 if out else .07,s,.012 if out else .018)
    if not out: return
    a,b,c,d,z=.24,1.76,y1+up+.05,min(y1+up+.5,3.42),H+.045; k.box((a,c,H),(b,d,z),'leaf','N',cut=2); m=(c+d)/2
    k.quad((.5,m-.035,z+.004),(1.5,m-.035,z+.004),(1.5,m+.035,z+.004),(.5,m+.035,z+.004),'glass',v0=.05,cut=2); [k.box((x-.07,c-.08,H),(x+.07,c+.06,H+.072),'iron','N') for x in(.45,1.55)]
def archway(k,wall,out):
    s,m,top=('casing','siding',TOP) if out else('trim','high',COVE[0][0] if wall is skin else TALL); e=.066 if out else .05
    wall(k,0,2,out,top); [pan(k,a,b,2.2,top,H,m,TOP) for a,b in((0,W0),(W1,2))]; vault(k,s,((0,.02),(.04,e),(W0-.025,e),(W0,0)),m,TOP,top)
def bay(k,wall,out):
    """une verriere entre deux montants ; ses cotes et son verre, qui se brisent, sont a part (src/app/render/planet-glass.ts)"""
    y=OPEN_BAY; up,cut=(.3,.26) if out else(.2,.18); g=Gate(0,y,up,cut); e=.066 if out else .05; wall(k,0,2,out,y+up-cut); g.rings(k,'trim',(('o',0,0),('o',.025,e),('i',.04,e),('i',0,.02),('i',0,-H))); sash(k,'trim')
OPEN_BAY=3.1
def openings(pre,wall,out):
    piece(pre)(lambda k:wall(k,0,1,out)); piece(pre+'-porte')(lambda k:hatch(k,wall,out)); piece(pre+'-arche')(lambda k:archway(k,wall,out)); piece(pre+'-baie')(lambda k:bay(k,wall,out))
    for n in('fenetre','vitre'): piece(pre+'-'+n)(lambda k:slit(k,wall,out,*OPEN[n]))
for pre,wall,out in(('mur',skin,INSIDE),('facade',skin,OUTSIDE),('haut/facade',skin,ABOVE),('nu/mur',bare,INSIDE)): openings(pre,wall,out)
# ---- angles sortants (quart x > 0, z > 0), et le mur devant un plancher coupe
def edge(k,line,slot): side=lambda q:[pan(q,0,H,a,b,H,s,r) for a,b,s,r in line]; side(k); across(k,side)
@piece('angle')
def _(k):   # une corniere d'acier, la ou l'on passe
    around(k,FOOT,'skirt',.45); around(k,COVE,'crown',.4); around(k,((TALL,.08),(TALL,0),(STOREY,0)),'crown',.55); edge(k,((.42,.95,'low',2),(.95,1.15,'dado',1.78),(1.15,3.14,'high',TOP)),'high'); r,b,y0,y1=H+.012,.1,.42,1.7
    def side(q): q.quad((b,y0,r),(r,y0,r),(r,y1,r),(b,y1,r),'trim',u0=.05,cut=2); q.quad((b,y0,H-.01),(b,y0,r),(b,y1,r),(b,y1,H-.01),'trim',u0=.05,cut=2); q.quad((b,y1,r),(r,y1,r),(r,y1,H-.01),(b,y1,H-.01),'trim',v0=.05)
    side(k); across(k,side)
@piece('nu/angle')
def _(k): around(k,FOOT,'skirt',.45); edge(k,((.42,1,'low',2),(1,3.4,'high',TOP),(3.4,STOREY,'high',4.5)),'high')
@piece('angle-facade')
def _(k):   # un contrefort aux aretes abattues, d'un etage a l'autre ; il cache le bout d'un mur bas et de sa couvertine
    b,c=-.055,.07; R=((0,.08),(1.8,.08),(3.62,.08),(3.74,.06),(STOREY,.03))
    def side(q):
        for (ya,ea),(yb,eb) in zip(R,R[1:]):
            r,s=H+ea,H+eb; v=lambda y:.1+yb-y; q.face([(b,ya,r),(r-c,ya,r),(s-c,yb,s),(b,yb,s)],'corner',[(.05,v(ya)),(.05+r-c-b,v(ya)),(.05+s-c-b,v(yb)),(.05,v(yb))]); q.face([(b,ya,H-.01),(b,ya,r),(b,yb,s),(b,yb,H-.01)],'corner',[(.05,v(ya)),(.14,v(ya)),(.14,v(yb)),(.05,v(yb))])
            m,n=r-c/2,s-c/2; q.face([(r-c,ya,r),(m,ya,m),(n,yb,n),(s-c,yb,s)],'corner',[(.4,v(ya)),(.45,v(ya)),(.45,v(yb)),(.4,v(yb))])
        r=H+R[0][1]; q.face([(b,0,0),(b,0,r),(r-c,0,r),(r-c/2,0,r-c/2),(0,0,0)][::-1],'corner',[(.1+z,.1+x-b) for x,z in((0,0),(r-c/2,r-c/2),(r-c,r),(b,r),(b,0))])   # (dessous : a l'etage, au-dessus d'une rue)
    side(k); across(k,side); r=H+R[-1][1]; k.face([(0,STOREY,0),(0,STOREY,r),(r-c,STOREY,r),(r,STOREY,r-c),(r,STOREY,0)],'corner',[(.1+x,.1+z) for x,z in((0,0),(0,r),(r-c,r),(r,r-c),(r,0))])
piece('bande')(lambda k:mold(k,0,1,((TALL,.08),(TALL,0),(STOREY,0),(STOREY,E)),'crown',.55))
@piece('nu/bande')
def _(k): pan(k,0,1,TALL,STOREY,H,'high',4.5); mold(k,0,1,((STOREY,0),(STOREY,E)),'skirt',.2)
# ---- le bord d'un toit plat : une dalle au nez rond, posee a part (src/app/craft/cornices.ts)
CROWN=((3.44,0),(3.47,.11),(3.54,.16),(3.69,.17),(3.77,.13),(STOREY+.003,.04))
def crown(P,name,line,slot,v=.62):
    """la meme, pour les trois pieces qu'il faut : un metre, un coin, un bout"""
    y,r=line[-1][0],H+line[-1][1]
    @piece_of(P,name)
    def _(k): mold(k,0,1,line,slot,v); k.quad((0,y,r),(1,y,r),(1,STOREY,0),(0,STOREY,0),slot,v0=.05,cut=2)
    @piece_of(P,name+'-angle')
    def _(k): around(k,line,slot,v); side=lambda q:q.face([(0,STOREY,0),(0,y,r),(r,y,r)],slot,[(.05,.27),(.05,.05),(.27,.05)]); side(k); across(k,side)
    @piece_of(P,name+'-bout')
    def _(k): k.face([(0,y,H+e) for y,e in line]+[(0,line[-1][0],H)],slot,[(.1+e,4-y) for y,e in line]+[(.1,4-line[-1][0])])
def piece_of(P,name):
    def go(f): k=Kit(); f(k); P[name]=k; return f
    return go
crown(P,'corniche-toit',CROWN,'corner')
piece('chaperon')(lambda k:coping(k,2.93,3.02,3.12,'corner',.04)); piece('chaperon-angle')(lambda k:pyramid(k,H+.1,2.92,3.05,3.2,'corner'))
# ---- des sacs de sable, trois rangs en quinconce, pleins comme ce qui arrete les balles
ROW,IN,OUT_,TIP,BELLY=.293,-.03,.045,.12,.3   # (le ventre d'un sac est bas : il s'affaisse sous les autres)
def bag(q,a,b,y,ends='ab',half=H,turn=0):
    """un sac, vu de face : un coussin ; « ends » : les bouts qu'il a dans cette piece, l'autre est chez la voisine"""
    i,o,m=half+IN,half+OUT_,y+ROW*BELLY; p,r=a+TIP*('a' in ends),b-TIP*('b' in ends); u=lambda x,v:(.1+x-a+turn,.1+v)
    A,B,C,D=(a,y,i),(b,y,i),(b,y+ROW,i),(a,y+ROW,i); X,Y=(p,m,o),(r,m,o); q.face([A,B,Y,X],'bag',[u(a,.35),u(b,.35),u(r,.23),u(p,.23)]); q.face([X,Y,C,D],'bag',[u(p,.23),u(r,.23),u(b,0),u(a,0)])
    if 'a' in ends: q.face([D,A,X],'bag',[u(a,0),u(a,.35),u(p,.23)])
    if 'b' in ends: q.face([B,C,Y],'bag',[u(b,.35),u(b,0),u(r,.23)])
@piece('parapet')
def _(k):
    def side(q):
        for j in(0,2): [bag(q,a,a+.5,j*ROW,turn=.3*j+a) for a in(0,.5)]
        bag(q,0,.25,ROW,'b',turn=.2); bag(q,.25,.75,ROW,turn=.9); bag(q,.75,1,ROW,'a',turn=.6); h=3*ROW; q.quad((0,h,H+IN),(1,h,H+IN),(1,h+.04,0),(0,h+.04,0),'bag',v0=.1,cut=2)
    side(k); back(k,side,1)
@piece('parapet-angle')
def _(k):   # une pile carree, chaque rang tourne
    h=.235
    for j in range(4):
        i,o=.21,.272 if j%2 else .258; y=j*h; m=y+h*BELLY; c=.07; L=lambda r,y,c=0:[(-r+c,y,r),(r-c,y,r),(r,y,r-c),(r,y,-r+c),(r-c,y,-r),(-r+c,y,-r),(-r,y,-r+c),(-r,y,r-c)]; A,B,C=L(i,y,c),L(o,m,c),L(i,y+h,c)
        for F,G in((A,B),(B,C)):
            for n in range(8): t=(n+1)%8; l=math.dist(F[n],F[t]); k.face([F[n],F[t],G[t],G[n]],'bag',[(.1+j*.2,.3),(.1+j*.2+l,.3),(.1+j*.2+l,.15),(.1+j*.2,.15)])
    k.face([(x,4*h,z) for x,_,z in L(.21,0,c)],'bag',[(.4+x,.4+z) for x,_,z in L(.21,0,c)])
# ---- des tubes : garde-corps, poteaux ; une poutre en I
@piece('balustrade')
def _(k):
    tube(k,(0,.915,0),(1,.915,0),.035,'rail'); [tube(k,(0,y,0),(1,y,0),.02,'rail',4) for y in(.62,.33)]; k.box((0,.02,-.012),(1,.13,.012),'rail','EWB',cut=2)
    [tube(k,(x,.0,0),(x,.89,0),.02,'rail',4) for x in(.25,.75)]
def post(k,high=.97,r=.045):
    tube(k,(0,0,0),(0,.05,0),r+.045,'rail',ends='b'); tube(k,(0,.05,0),(0,high,0),r,'rail',ends='b'); globe(k,high-.025,.07,'rail')
piece('potelet')(post)
@piece('poteau')
def _(k):
    for a,b in((0,.12),(3.28,TALL)): k.box((-.16,a,-.16),(.16,b,.16),'rail','T' if a else 'B')
    tube(k,(0,.12,0),(0,3.28,0),.105,'rail',8); [tube(k,(0,y,0),(0,y+.09,0),.13,'rail',8,ends='ab') for y in(.42,2.9)]
@piece('frise')
def _(k):   # entre deux poteaux, une poutre a treillis
    k.box((0,3.24,-.06),(1,TALL,.06),'rail','TEW',cut=2); k.box((0,2.94,-.04),(1,3.0,.04),'rail','EW',cut=2)
    [tube(k,(a,3.0,0),(b,3.24,0),.02,'rail',4) for a,b in((.02,.5),(.98,.5))]
@piece('poutre')
def _(k):   # du fer en I
    a,c,y=.1,.035,TALL-.22; k.box((0,y,-a),(1,y+.045,a),'beam',cut=2); k.box((0,y+.045,-c),(1,TALL+.01,c),'beam','TB',cut=2)   # (fermee aux deux bouts : au bord d'une tremie, on les voit)
# ---- le battant : une porte d'acier, deux tables a pans coupes, un volant ; memes gonds que celui du western
@piece('battant')
def _(k):   # accroche en x = 0, ferme le long de x
    w,z,o,y0,y1=.8,.018,.034,.02,2.46
    def plate(q,a,b,c,d,ch=.13):
        L=lambda i:[(a+i+ch,c+i),(b-i-ch,c+i),(b-i,c+i+ch),(b-i,d-i-ch),(b-i-ch,d-i),(a+i+ch,d-i),(a+i,d-i-ch),(a+i,c+i+ch)]; A,B=L(0),L(.022); uv=lambda x,y:(.05+x,.1+d-y); q.face([(x,y,o) for x,y in B],'leaf',[uv(x,y) for x,y in B])
        for i in range(8): j=(i+1)%8; q.face([(*A[i],z),(*A[j],z),(*B[j],o),(*B[i],o)],'leaf',[uv(*p) for p in(A[i],A[j],B[j],B[i])])
    def side(q):
        for a,b in((y0,1.24),(1.24,y1)): q.face([(0,a,z),(w,a,z),(w,b,z),(0,b,z)],'leaf',[(.05,.7+b-a),(.85,.7+b-a),(.85,.7),(.05,.7)])
        plate(q,.07,w-.07,.12,1.02); plate(q,.07,w-.07,1.42,2.34); q.quad((.2,1.9,o+.004),(w-.2,1.9,o+.004),(w-.2,1.98,o+.004),(.2,1.98,o+.004),'glass',v0=.1); [q.box((0,y,z),(.17,y+.07,o+.008),'iron','NW') for y in(1.08,1.3)]
        n=8; c=(.56,1.22); R=lambda r,i:(c[0]+r*math.cos(2*math.pi*(i+.5)/n),c[1]+r*math.sin(2*math.pi*(i+.5)/n))
        for i in range(n): a,b,d,e=R(.095,i),R(.13,i),R(.13,i+1),R(.095,i+1); q.face([(*a,o+.02),(*b,o+.02),(*d,o+.02),(*e,o+.02)],'iron',[(.1,.1),(.14,.1),(.14,.2),(.1,.2)])
        [q.face([(c[0]-x,c[1]-y,o+.012),(c[0]+x,c[1]-y,o+.012),(c[0]+x,c[1]+y,o+.012),(c[0]-x,c[1]+y,o+.012)],'iron',[(.1,.4),(.1+2*x,.4),(.1+2*x,.4-2*y),(.1,.4-2*y)]) for x,y in((.1,.014),(.014,.1))]
    side(k); q=Kit(); side(q); [k.face([(x,y,-c) for x,y,c in pts][::-1],s,u[::-1]) for pts,s,u in q.f]   # (les gonds restent en x = 0)
    for x,sg in((0,1),(w,-1)):
        for a,b in((y0,1.24),(1.24,y1)): k.face([(x,a,-z*sg),(x,a,z*sg),(x,b,z*sg),(x,b,-z*sg)],'leaf',[(.05,1.5),(.09,1.5),(.09,.2),(.05,.2)])
    k.quad((0,y1,z),(w,y1,z),(w,y1,-z),(0,y1,-z),'leaf',v0=.1,cut=2)
# ---- escalier : du caillebotis sur un massif de beton, plein comme ce qui arrete les corps et les balles
UP=STOREY/6; slope=lambda z:ruelle.NOSE(z)-STOREY/N
@piece('escalier')
def _(k):
    def posts(k):
        for u in(2,4,5.97): h=ruelle.NOSE(6-u)-.1; k.box((u-.05,0,0),(u+.05,min(h,STOREY-.02),.025),'wood','NTB',cut=2)
        k.box((.75,0,0),(6,.1,.025),'wood','NEB',cut=2)
    q=Kit(); ruelle.flight(q,'iron','rail',.045); ruelle.flanks(q,-.22,.06,.035,-.05,posts); k.f=recast(q,low='base').f
def handrail(k,x,slot,r=.032,low=(.6,.32)):
    S=(5.9,4.0,2.0,.4*r); at=lambda z,h:(x,slope(z)+h,z)
    for a,b in zip(S,S[1:]): tube(k,at(a,.915),at(b,.915),r,slot,ends='b' if b<.1 else ''); [tube(k,at(a,h),at(b,h),.018,slot,4) for h in low]
for n,x in(('rampe-o',.055),('rampe-e',1.945)):
    @piece(n)
    def _(k): handrail(k,x,'rail'); [tube(k,(x,slope(z),z),(x,slope(z)+.89,z),.02,'rail',4) for z in(4.7,3.5,2.3,1.1,.05)]; q=Kit(); post(q,1.0,.036); moved(k,lambda j:[j.face(p,s,u) for p,s,u in q.f],x,0,5.9)
# ---- un toit a deux pentes, choisi a la main : de la tole ondulee, sur les memes blocs ; un faitage qui la recouvre
WAVE=.05; ry,TH,OV=western.ry,western.TH,western.OV
def wave(x): return WAVE if abs((x*4)%2-1)<1e-6 else 0
def ripple(k,X,a,b,crest=wave,along=False):
    """une tole, ou une peau, entre deux distances du bord (« a » en bas) ; « crest » : ce qui depasse, d'un bout a l'autre du metre ; « along » : la matiere suit la pente"""
    y=lambda t,x:ry(t)+TH+crest(x); n=math.hypot(b-a,(b-a)*western.SL)
    for u,v in zip(X,X[1:]): p=u%1.001+(0 if along else .5); U=[(p,.05+n),(p+v-u,.05+n),(p+v-u,.05),(p,.05)]; k.face([(u,y(a,u),-a),(v,y(a,v),-a),(v,y(b,v),-b),(u,y(b,u),-b)],'roof',U if along else [(q,w) for w,q in U])
def teeth(k,X,y,z,crest=wave):
    """le bout des ondes, au bord de l'egout"""
    for u,v in zip(X,X[1:]):
        a,b=crest(u),crest(v); L=[(u,y,z),(v,y,z)]+[(v,y+b,z)]*(b>0)+[(u,y+a,z)]*(a>0); len(L)>2 and k.face(L,'roof',[(.1+p[0]-u,.2+y-p[1]) for p in L])
QUARTERS=(0,.25,.5,.75,1)
def tin(name,X,a,b,front=False):
    k=Kit(); [k.face(p,s,u) for p,s,u in villa.P[name].f if s!='roof']; ripple(k,X,a,b)
    if front: teeth(k,X,ry(a)+TH,-a)
    P[name]=recast(k,eave='rail',wood='iron')
@piece('toit')
def _(k): ripple(k,QUARTERS,0,.5)
def eaves():
    k=copper('toit-bas'); q=Kit(); [q.face(p,s,u) for p,s,u in k.f if s!='roof']; ripple(q,QUARTERS,-OV,0); teeth(q,QUARTERS,ry(-OV)+TH,OV); P['toit-bas']=recast(q,eave='rail',wood='iron')
eaves()
for n,X in(('o',(-OV,-.25,0)),('e',(0,.25,OV))): tin('toit-cote-'+n,X,0,.5); tin('toit-coin-'+n,X,-OV,0,True)
@piece('faitage')
def _(k):   # il touche le creux des ondes, et se ferme la ou une rive le coupe (place-pieces.ts)
    r,t=.2,western.EA+TH+WAVE+.05; lo,hi=ry(-r)+TH-.01,ry(-r)+TH+WAVE+.02; L=[(r,lo),(r,hi),(0,t),(-r,hi),(-r,lo)]
    for (a,b),(c,d) in zip(L,L[1:]): k.quad((0,b,a),(1,b,a),(1,d,c),(0,d,c),'rail',v0=.05,cut=2)
    for x,sg in((.581,1),(.419,-1),(0,1),(1,-1)): F=[(x,y,z) for z,y in L][::sg]; k.face(F,'rail',[(.3+z,.1+t-y) for _,y,z in F])
# ---- la chaine d'un lustre ; le cadre d'une enseigne reste celui du western (« planet/panneau » est un objet)
P['chaine']=recast(western.P['chaine'],eave='iron')
