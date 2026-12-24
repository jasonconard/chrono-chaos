"""Les outils des modeles de la Planete K : un maillage a facettes (town/part.py) qui retient aussi ce qui brille, ce qui flotte au vent et ce qui clignote ;
et le registre des pieces, chacune une fonction nommee, pour l'index des decors (pieces.json) et un futur editeur de cartes."""
import math,random
from contextlib import contextmanager
from mathutils import Matrix,Vector as V
import part
from atlas import SIGNS,cell
pi=math.pi; cos,sin=math.cos,math.sin; HIGH=1024
class Part(part.Part):
    """kind : main ; thin (petit detail, sans ombre) ; cloth (tissu : sway dit combien un sommet flotte) ; blink (voyant : sway est son rythme)"""
    def __init__(s): super().__init__(); s.glow=(0,0,0); s.g=[]; s.kind='main'; s.k=[]; s.sway=0; s.w=[]; s.root=Matrix()
    def face(s,P,UV): super().face(P,UV); s.g+=[s.glow]*len(P); s.k.append(s.kind); s.w+=[s.sway(V(p)) if callable(s.sway) else s.sway for p in P]
    @contextmanager
    def on(s,**k):
        """le temps d'un bloc : kind, glow, sway"""
        old={a:getattr(s,a) for a in k}; [setattr(s,a,b if a!='glow' or isinstance(b,tuple) else (b,)*3) for a,b in k.items()]
        try: yield
        finally: [setattr(s,a,b) for a,b in old.items()]
    @contextmanager
    def move(s,x=0,y=0,z=0,turn=0,k=1,tip=0,roll=0):
        """un repere dans le repere : tip penche vers l'avant (z), roll sur le cote (degres)"""
        old=s.T; s.T=old@Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(turn),4,'Y')@Matrix.Rotation(math.radians(tip),4,'X')@Matrix.Rotation(math.radians(roll),4,'Z')@Matrix.Scale(k,4)
        try: yield
        finally: s.T=old
    # (dans une piece, « chez soi » est l'origine de la piece, pas celle de la carte)
    def at(s,x,y,z,turn=0,k=1): s.T=s.root@Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(turn),4,'Y')@Matrix.Scale(k,4); return s
    def home(s): s.T=s.root.copy()
    @contextmanager
    def frame(s,x=0,y=0,z=0):
        """un dessin ecrit dans les coordonnees de la carte devient une piece, dont l'origine est en (x, y, z)"""
        old=s.T,s.root; s.T=s.T@Matrix.Translation((-x,-y,-z)); s.root=s.T.copy()
        try: yield
        finally: s.T,s.root=old
    # ---- formes
    def ball(s,c,r,mat,n=7,m=5,ky=1,half=False): s.lathe(c,[(r*sin(pi*(i/m*(.5 if half else 1)+(.5 if half else 0))),-r*ky*cos(pi*(i/m*(.5 if half else 1)+(.5 if half else 0)))) for i in range(m+1)],mat,n,caps=(0,0))
    def chain(s,pts,r,mat,n=5,caps=True):
        """un tube souple ; r : rayon, ou un par point"""
        P=[V(p) for p in pts]; R=r if isinstance(r,(list,tuple)) else [r]*len(P); rows=[]; x=None
        for i,p in enumerate(P):
            d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized()
            if x is None: x=d.cross(V((0,1,0)) if abs(d.y)<.9 else V((1,0,0)))
            x=(x-d*x.dot(d)).normalized(); y=d.cross(x); rows.append([p+(x*cos(2*pi*k/n)+y*sin(2*pi*k/n))*R[i] for k in range(n)])
        for a,b in zip(rows,rows[1:]):
            for k in range(n): s.quad(a[k],a[(k+1)%n],b[(k+1)%n],b[k],mat,3)
        if caps:
            for row,sg in((rows[0],-1),(rows[-1],1)): s.fan(row[::sg],mat)
    def fan(s,P,mat,m=32):
        """un polygone plat, sans repeter la texture"""
        P=[V(p) for p in P]; a=P[0]; n=V((0,0,0))
        for p,q in zip(P,P[1:]+P[:1]): n+=(p-a).cross(q-a)
        if n.length<1e-9: return
        n.normalize(); x=(P[1]-a).normalized(); y=n.cross(x); U=[((p-a).dot(x),(p-a).dot(y)) for p in P]; u0,v0=min(u for u,_ in U),min(v for _,v in U); m=min(m,62/max(1e-6,max(max(u for u,_ in U)-u0,max(v for _,v in U)-v0))); X,Y=cell(mat); s.face(P,[((X+1+(u-u0)*m)/1024,1-(Y+63-(v-v0)*m)/HIGH) for u,v in U])
    def slab(s,P,t,mat,edge=None):
        """un polygone convexe (direct vu de dessus sa normale), epaissi de t en arriere"""
        P=[V(p) for p in P]; n=(P[1]-P[0]).cross(P[2]-P[0]).normalized()*t; B=[p-n for p in P]; s.fan(P,mat); s.fan(B[::-1],mat); [s.quad(B[i],B[(i+1)%len(P)],P[(i+1)%len(P)],P[i],edge or mat) for i in range(len(P))]
    def spike(s,a,b,r,mat,n=4): s.chain((a,b),(r,.004),mat,n,False)
    def cone(s,c,prof,mat,n=7,axis='y',cap=None,caps=(0,1)): s.lathe(c,prof,mat,n,axis,caps,cap)
    def husk(s,lo,hi,ax,mat,secs,r=.32,flat=False,ribs=None,rib='rib',ends=('scorch','scorch')):
        """une coque aux coins ronds qui remplit une boite ; secs : (position 0-1, echelle largeur, echelle hauteur). ribs : cerceaux d'os"""
        k=0 if ax=='x' else 2; w0,w1=(lo[2],hi[2]) if k==0 else (lo[0],hi[0]); m=(w0+w1)/2; hw,H=(w1-w0)/2,hi[1]-lo[1]
        def ring(t,a,b,grow=0):
            w,h=hw*a+grow,H*b+grow; q=min(r,w*.95,h*.9); out=[(-w,0),(-w,h-q),(-w+q*.3,h-q*.3),(-w+q,h),(0,h+(.0 if flat else min(.06,H*.03))),(w-q,h),(w-q*.3,h-q*.3),(w,h-q),(w,0)]; p=lo[k]+(hi[k]-lo[k])*t
            return [V((p,lo[1]+v,m-u) if k==0 else (m+u,lo[1]+v,p)) for u,v in out]
        rows=[ring(*q) for q in secs]
        for a,b in zip(rows,rows[1:]):
            for i in range(8): s.quad(a[i],b[i],b[i+1],a[i+1],mat)
        for row,sg,mt in((rows[0],1,ends[0]),(rows[-1],-1,ends[1])): mt and s.fan(row[::sg],mt)
        for t in ribs or ():
            j=max(i for i,q in enumerate(secs) if q[0]<=t+1e-6); a,b=secs[j],secs[min(j+1,len(secs)-1)]; f=(t-a[0])/max(1e-6,b[0]-a[0]); A,B=a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f; s.chain(ring(t,A,B,.02),.085,rib,5)
    def scale_(s,P,f,mat):
        """une plaque bombee : contour P, sommet f au milieu"""
        n=len(P); [s.fan((P[i],P[(i+1)%n],f),mat) for i in range(n)]
    def poster(s,n,ax,c,sg,mid,y0,h,out=.012,glow=None,w=None,tilt=0):
        """une image a plat sur un mur : ax la normale, c le mur, mid son milieu"""
        W=w or h*SIGNS[n][2]/SIGNS[n][3]; f=c+sg*out; Q=[(-W/2,0),(W/2,0),(W/2,h),(-W/2,h)]; t=math.radians(tilt); Q=[(u*cos(t)-(v-h/2)*sin(t),u*sin(t)+(v-h/2)*cos(t)+h/2) for u,v in Q]; q=[(f,y0+v,mid-u*sg) if ax=='x' else (mid+u*sg,y0+v,f) for u,v in Q]
        with s.on(glow=glow or s.glow,kind='thin'): s.sign(*q,n)
# ---- le registre
REG={}; PLACED={}
def piece(id,nom,theme,solid=False):
    def keep(f): REG[id]=dict(id=id,nom=nom,theme=theme,collision=solid,f=f); return f
    return keep
def put(g,id,x,y,z,turn=0,k=1,tip=0,roll=0,**more):
    """pose une piece : son origine est au sol, au milieu ; elle regarde le sud (+z). src : ou retrouver ses faces (decors/bibliotheque.py)"""
    n,m=len(g.v),len(g.f); r=REG[id]; DEEP[0]+=1
    with g.move(x,y,z,turn,k,tip,roll): inv=g.T.inverted(); r['f'](g,**more); src=(g,n,m,inv)
    DEEP[0]-=1
    note(g,id,x,y,z,turn,k,more,src)
def note(g,id,x,y,z,turn,k,more,src):
    _,n,m,inv=src
    P=[inv@p for p in g.v[n:]]; box=[max(p[i] for p in P)-min(p[i] for p in P) for i in range(3)]; tris=sum(len(f)-2 for f in g.f[m:])
    e=PLACED.setdefault(id,dict(size=box,tris=tris,at=[],more=more,src=src,count=len(g.f)-m)); 
    if box[0]*box[1]*box[2]>e['size'][0]*e['size'][1]*e['size'][2]: e.update(size=box,tris=tris,src=src,count=len(g.f)-m)
    if g.T!=Matrix(): q=inv.inverted(); x,y,z=q.translation; turn=math.degrees(math.atan2(q[0][2],q[2][2])); k=q.to_scale()[0]   # (une piece dans une autre)
    e['at'].append([round(x,2),round(y,2),round(z,2),round(turn%360),round(k,2)])
DEEP=[0]
@contextmanager
def naming(g,id=None,nom=None,theme='',turn=0,solid=False):
    """une piece dessinee sur place, dans les coordonnees de la carte : son origine est au milieu, en bas ; turn : ou elle regarde.
    Rend [id, nom, theme, solid, turn], qu'on peut corriger en route. Dans une autre piece, rien n'est note"""
    e=[id,nom,theme,solid,turn]; n,m=len(g.v),len(g.f); DEEP[0]+=1
    try: yield e
    finally: DEEP[0]-=1
    if DEEP[0] or len(g.f)==m or not e[0]: return
    id,nom,theme,solid,turn=e; P=g.v[n:]; lo,hi=([f(p[i] for p in P) for i in range(3)] for f in(min,max)); x,y,z=(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2
    REG.setdefault(id,dict(id=id,nom=nom,theme=theme,collision=solid,f=None)); note(g,id,x,y,z,turn,1,{},(g,n,m,(Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(turn),4,'Y')).inverted()))
def made(id,nom,theme,solid=False,turn=None):
    """la meme chose pour une fonction de dessin entiere ; turn : ce qu'elle regarde, d'apres ses arguments"""
    def keep(f):
        def draw(*a,**k):
            with naming(f.__globals__['g'],id,nom,theme,turn(*a) if turn else 0,solid): return f(*a,**k)
        return draw
    return keep
def facing(ax,sg): return (0 if sg>0 else 180) if ax=='z' else 90*sg
def fit(g,id,lo,hi,**more):
    """pose une piece faite a la mesure du bloc lo-hi (elle recoit w, h, d)"""
    put(g,id,(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2,w=hi[0]-lo[0],h=hi[1]-lo[1],d=hi[2]-lo[2],**more)
def index():
    return [dict(id=i,nom=REG[i]['nom'],theme=REG[i]['theme'],taille=[round(v,2) for v in e['size']],collision=REG[i]['collision'],triangles=e['tris'],places=[dict(x=a[0],y=a[1],z=a[2],tour=a[3],echelle=a[4]) for a in e['at']]) for i,e in sorted(PLACED.items(),key=lambda q:(REG[q[0]]['theme'],q[0]))]
