"""Ce que les pieces de la Planete K ont en commun, au bunker (pieces_bunker.py) comme au vaisseau (pieces_vaisseau.py).

Un mur se ferme a ses deux bouts (« caps ») : la planete se colle a n'importe quel univers, et a elle-meme. Une ouverture est
une « porte de sas » : des contours emboites, chacun a sa profondeur ; celui du dehors a les coins coupes, celui du dedans est
le rectangle du western, au centimetre : ce qu'on voit est ce qui arrete corps et balles."""
import math
from western import Kit,H,TALL,STOREY,W0,W1
from castle import turned
from villa import ARC,rise
E=.035; DEEP=.07   # ce qui depasse d'un mur, au pied : a l'etage, ou le bord d'un plancher doit le cacher (PROUD, place-pieces.ts) ; au sol
OVER=.038     # une facade, a l'etage : 3 mm devant le bord de ce plancher, qui sinon affleure
LIP=STOREY-.004    # le haut d'une facade : 4 mm plus bas, le dessus d'un escalier qui arrive la ne se confond pas avec elle
INSIDE,OUTSIDE,ABOVE=False,True,'haut'   # un mur vu du dedans, d'une rue, ou d'une rue a l'etage

# ---- des bouts de moulure
def caps(k,x0,x1,line,slot,y0=0,y1=9):
    """les deux bouts d'une moulure : le voisin peut etre plus mince"""
    P=[]
    for a,b,_,_ in rise(line,y0,y1): P+=[q for q in(a,b) if not P or math.dist(P[-1],q)>1e-6]
    if not P: return
    P=[(P[0][0],0)]*(P[0][1]>1e-6)+P+[(P[-1][0],0)]*(P[-1][1]>1e-6); hi=max(y for y,_ in P)
    for x,sg in((x0,-1),(x1,1)): L=[(x,y,H+e) for y,e in P][::-sg]; k.face(L,slot,[(.1+z-H,.1+hi-y) for _,y,z in L])
def shut(k,x,sg,lines,slot):
    """le bout de plusieurs moulures l'une sur l'autre : leur silhouette, d'un seul tenant, vue de la gauche (« sg » = 1) ou de la droite"""
    at=lambda L,y,end:max([0]+[a+(b-a)*(y-p)/(q-p) for(p,a),(q,b) in zip(L,L[1:]) if q>p+1e-9 and(p-1e-9<=y<q-1e-9 if end else p+1e-9<y<=q+1e-9)]); Y=sorted({round(y,6) for L in lines for y,_ in L}); P=[]
    if not Y: return
    for p,q in zip(Y,Y[1:]):
        V=[(at(L,p,1),at(L,q,0)) for L in lines]; T={0,1}
        for i,(a,b) in enumerate(V):
            for c,d in V[:i]:
                if (a-c)*(b-d)<-1e-12: T.add((a-c)/((a-c)-(b-d)))
        for t in sorted(T):
            z=(p+(q-p)*t,max(a+(b-a)*t for a,b in V))
            if not P or math.dist(P[-1],z)>1e-6: P.append(z)
    P=[(P[0][0],0)]*(P[0][1]>1e-6)+P+[(P[-1][0],0)]*(P[-1][1]>1e-6); P=[q for i,q in enumerate(P) if not 0<i<len(P)-1 or abs((q[0]-P[i-1][0])*(P[i+1][1]-P[i-1][1])-(P[i+1][0]-P[i-1][0])*(q[1]-P[i-1][1]))>1e-7]
    hi=P[-1][0]; t=min(1,1.85/(hi-P[0][0])); L=[(x,y,H+e) for y,e in P][::sg]; k.face(L,slot,[(.1+z-H,.05+(hi-y)*t) for _,y,z in L])
def drift(k,x0,x1,tops,flat,slot):
    """le pied d'une facade, au sol : une face droite, et le sable que le vent y a pousse ; « tops » : (x, hauteur du sable). Il ne depasse pas du pied de plus d'un centimetre : ni marche, ni piege"""
    P=[(x,min(s,flat-.02)) for x,s in tops]; z,o=H+DEEP,H+DEEP+.01; v=lambda x,y:(x-x0,.5-y)
    for (a,s),(b,t) in zip(P,P[1:]):
        L=[(a,0,o),(b,0,o),(b,t,z),(a,s,z)]; L=[p for i,p in enumerate(L) if not(i>1 and p[1]<1e-6)]
        if len(L)>2: k.face(L,'drift',[v(x,y) for x,y,_ in L])
    L=[p for i,p in enumerate(P)]+[(x1,flat),(x0,flat)]; k.face([(x,y,z) for x,y in L],slot,[v(x,y) for x,y in L])
    k.face([(x1,0,H),(x1,0,o),(x0,0,o),(x0,0,H)],slot,[(1,.1),(1,.2),(0,.2),(0,.1)])   # (dessous : au bord d'une fosse, on le voit d'en bas)

# ---- une ouverture : des contours emboites
class Gate:
    """« y0 », « y1 » : le bas et le haut de l'ouverture ; « up », « cut » : de combien le cadre monte, et ce que ses coins coupent ; « low » : la meme chose dessous, pour un hublot"""
    def __init__(s,y0,y1,up,cut,low=None): s.y0,s.y1,s.up,s.cut,s.low=y0,y1,up,cut,low
    def outer(s,d):
        """le contour coupe, « d » en dedans du bord de la piece"""
        a,b,t,c,m=d,2-d,s.y1+s.up-d,s.cut-d*.4,(s.y0+s.y1)/2; L=[(a,m),(a,t-c),(a+c,t),(1,t),(b-c,t),(b,t-c),(b,m)]
        if not s.low: return[(a,s.y0)]+L+[(b,s.y0)]
        g,c=s.y0-s.low[0]+d,s.low[1]-d*.4; return L+[(b,g+c),(b-c,g),(1,g),(a+c,g),(a,g+c)]
    def inner(s,d):
        """le rectangle de l'ouverture, « d » en dehors ; chaque coin y est deux fois"""
        a,b,t,m=W0-d,W1+d,s.y1+d,(s.y0+s.y1)/2; L=[(a,m),(a,t),(a,t),(1,t),(b,t),(b,t),(b,m)]
        if not s.low: return[(a,s.y0)]+L+[(b,s.y0)]
        g=s.y0-d; return L+[(b,g),(b,g),(1,g),(a,g),(a,g)]
    def rings(s,k,slot,steps):
        """« steps » : (« o » ou « i », de combien, saillie), du mur vers le milieu de l'ouverture"""
        L=[((s.outer if w=='o' else s.inner)(d),H+e) for w,d,e in steps]
        for (A,za),(B,zb) in zip(L,L[1:]):
            n=len(A); pairs=[(i,(i+1)%n) for i in range(n if s.low else n-1)]
            for i,j in pairs: belt(k,(*A[i],za),(*B[i],zb),(*B[j],zb),(*A[j],za),slot)
def belt(k,a,b,c,d,slot,v0=.05):
    """une face entre deux contours, a-d et b-c : la matiere suit le contour"""
    sub=lambda p,q:tuple(x-y for x,y in zip(p,q)); dot=lambda p,q:sum(x*y for x,y in zip(p,q)); F=[]
    for p in(a,b,c,d):
        if all(math.dist(p,q)>1e-6 for q in F): F.append(p)
    if len(F)<3: return
    w=max((sub(d,a),sub(c,b)),key=lambda q:math.hypot(*q)); l=math.hypot(*w); w=tuple(x/l for x in w); U=[dot(sub(p,a),w) for p in F]; lo=min(U); V=[math.hypot(*sub(sub(p,a),tuple(x*u for x in w))) for p,u in zip(F,U)]
    k.face(F,slot,[(v0+v,.05+max(U)-u) for u,v in zip(U,V)])
def ledge(k,y,h,e,slot,c=.03,x0=0,x1=2):
    """un appui, du milieu du mur jusque devant lui, d'un bord a l'autre de la piece ; son nez est abattu"""
    a,b,z=y-h,y,H+e; face=lambda *L:k.quad(*L,slot,v0=.05,cut=2)
    face((x0,a,H),(x1,a,H),(x1,a,z),(x0,a,z)); face((x0,a,z),(x1,a,z),(x1,b-c,z),(x0,b-c,z)); face((x0,b-c,z),(x1,b-c,z),(x1,b,z-c),(x0,b,z-c)); face((x0,b,z-c),(x1,b,z-c),(x1,b,H),(x0,b,H)); face((W0,b,H),(W1,b,H),(W1,b,0),(W0,b,0))
    for x,sg in((x0,-1),(x1,1)): L=[(x,a,H),(x,a,z),(x,b-c,z),(x,b,z-c),(x,b,H)][::-sg]; k.face(L,slot,[(.1+q[2]-H,.1+b-q[1]) for q in L])
def tread(k,slot,e=.055,h=.026):
    """le seuil d'un sas : deux centimetres et demi, en pente douce ; son dos se voit d'une salle d'un autre univers"""
    face=lambda *L:k.quad(*L,slot,v0=.05,cut=2); face((W0,0,H+e),(W1,0,H+e),(W1,h,H+e-.05),(W0,h,H+e-.05)); face((W0,h,H+e-.05),(W1,h,H+e-.05),(W1,h,0),(W0,h,0)); face((W1,0,0),(W0,0,0),(W0,h,0),(W1,h,0))
    for x,sg in((W0,-1),(W1,1)): L=[(x,0,H),(x,0,H+e),(x,h,H+e-.05),(x,h,H)][::-sg]; k.face(L,slot,[(.1+q[2]-H,.1-q[1]) for q in L])
def sash(k,slot):
    """le cadre d'une baie, pris dans l'ouverture, aux mesures de celui du western : dos a dos, aucun ne montre son envers"""
    import villa; q=Kit(); villa.glasshouse(q,False,lambda *a:None); [k.face(p,slot,u) for p,s,u in q.f if s=='iron']
    k.quad((W0,.03,H),(W1,.03,H),(W1,.03,0),(W0,.03,0),slot,v0=.05,cut=2); k.quad((W0,0,H),(W1,0,H),(W1,.03,H),(W0,.03,H),slot,v0=.05,cut=2)
def vault(k,slot,line,m,ref,top):
    """l'arche du western, au centimetre : une salle d'un autre univers, de l'autre cote, ne laisse aucun jour ; la matiere « m » jusqu'a « top », et un cadre qui va jusqu'aux bords de la piece"""
    from villa import along
    for (a,ya),(b,yb) in zip(ARC,ARC[1:]): k.face([(a,ya,H),(b,yb,H),(b,top,H),(a,top,H)],m,[(a,ref-ya),(b,ref-yb),(b,ref-top),(a,ref-top)])
    along(k,[(W0,0),(W0,1.3)]+ARC+[(W1,1.3),(W1,0)],line,slot)

# ---- des tubes, des boites, et des pieces reprises d'un autre kit
def tube(k,a,b,r,slot,n=6,r2=None,ends='',spin=.5):
    """un tuyau de a vers b, a n pans ; « ends » : « a », « b » ou les deux, fermes"""
    r2=r if r2 is None else r2; w=[y-x for x,y in zip(a,b)]; l=math.hypot(*w); w=[c/l for c in w]; up=(0,1,0) if abs(w[1])<.9 else(0,0,1)
    x=lambda p,q:(p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]); s=x(up,w); m=math.hypot(*s); s=[c/m for c in s]; t=x(w,s); A=[2*math.pi*(i+spin)/n for i in range(n)]
    P=lambda c,q:[tuple(o+q*(math.cos(g)*i+math.sin(g)*j) for o,i,j in zip(c,s,t)) for g in A]; X,Y=P(a,r),P(b,r2); h=2*r*math.sin(math.pi/n); cut=math.ceil(l/1.9-1e-6)
    for c in range(cut):
        g=lambda p,q,u:tuple(i+(j-i)*u for i,j in zip(p,q)); u,v=c/cut,(c+1)/cut; d=l/cut
        for i in range(n): j=(i+1)%n; o=.05+.03*(i%2); L=[g(X[i],Y[i],u),g(X[j],Y[j],u),g(X[j],Y[j],v),g(X[i],Y[i],v)]; k.face(L,slot,[(o,.05+d),(o+h,.05+d),(o+h,.05),(o,.05)])
    if 'a' in ends: k.face(X[::-1],slot,[(.1+r+r*math.cos(g),.1+r+r*math.sin(g)) for g in A[::-1]])
    if 'b' in ends: k.face(Y,slot,[(.1+r2+r2*math.cos(g),.1+r2+r2*math.sin(g)) for g in A])
def moved(k,f,dx=0,dy=0,dz=0): turned(k,f,lambda x,y,z:(x+dx,y+dy,z+dz))
def recast(k,**to):
    """la meme piece, d'autres matieres"""
    q=Kit(); [q.face(p,to.get(s,s),u) for p,s,u in k.f]; return q
