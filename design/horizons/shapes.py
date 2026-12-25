"""Un objet du lointain : des faces a plat, une matiere de la planche, une teinte. Le compte de triangles prime : une matiere
couvre une dizaine de metres, sans se couper plus que necessaire. Ouest-est : x, vers le haut : y, vers la carte : +z."""
import math,random
from mathutils import Matrix,Vector as V
pi=math.pi
class Shape:
    def __init__(s,sheet): s.sheet=sheet; s.v=[]; s.uv=[]; s.c=[]; s.tint=(1,1,1); s.T=Matrix()
    def at(s,x=0,y=0,z=0,turn=0,k=1): s.T=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(turn),4,'Y')@Matrix.Scale(k,4); return s
    def face(s,P,UV,mat):
        """un polygone convexe, sens direct vu de dehors ; UV de 0 a 1 dans sa matiere, v vers le bas"""
        x,y,w,h=s.sheet.where[mat]; e=.5; W,H=s.sheet.wide,s.sheet.high; P=[V(p) for p in P]; Q=[s.T@p for p in P]
        t=[((x+e+(w-2*e)*u)/W,(y+e+(h-2*e)*v)/H) for u,v in UV]
        for i in range(1,len(P)-1):
            if (Q[i]-Q[0]).cross(Q[i+1]-Q[0]).length>1e-5: s.v+=[Q[0],Q[i],Q[i+1]]; s.uv+=[t[0],t[i],t[i+1]]; s.c+=[s.tint]*3
    def quad(s,a,b,c,d,mat,nu=1,nv=1,pick=None):
        """a-b en bas, d-c en haut ; `pick(i,j)` choisit la matiere de chaque carreau"""
        a,b,c,d=map(V,(a,b,c,d)); p=lambda i,j:a.lerp(b,i/nu).lerp(d.lerp(c,i/nu),j/nv)
        for i in range(nu):
            for j in range(nv): s.face([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],[(0,1),(1,1),(1,0),(0,0)],pick(i,j) if pick else mat)
    def box(s,lo,hi,mat,no='B',size=1e9,pick=None):
        """`size` : la largeur que couvre une matiere (m)"""
        (x0,y0,z0),(x1,y1,z1)=lo,hi; n=lambda w:max(1,round(w/size)); X,Y,Z=n(x1-x0),n(y1-y0),n(z1-z0)
        for k,q,nu,nv in(('S',((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)),X,Y),('N',((x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)),X,Y),('E',((x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1)),Z,Y),('W',((x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)),Z,Y),('T',((x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0)),X,Z)):
            if k not in no: s.quad(*q,mat,nu,nv,pick)
    def rings(s,rows,mats,top=None,slip=0):
        """des couronnes de points, de bas en haut ; mats[i] pour la bande i ; `top` : la pointe"""
        n=len(rows[0])
        for i in range(len(rows)-1):
            for k in range(n):
                a,b=rows[i][k],rows[i][(k+1)%n]; c,d=rows[i+1][(k+1)%n],rows[i+1][k]; q=[(0,1),(1,1),(1,0),(0,0)]
                if (i+k)%2: s.face([a,b,c],q[:3],mats[i]); s.face([a,c,d],[q[0],q[2],q[3]],mats[i])
                else: s.face([a,b,d],[q[0],q[1],q[3]],mats[i]); s.face([b,c,d],q[1:],mats[i])
        if top is not None:
            for k in range(n): s.face([rows[-1][k],rows[-1][(k+1)%n],top],[(0,1),(1,1),(.5,0)],mats[len(rows)-1])
    def cone(s,c,prof,mats,n=6,spin=0):
        """prof : (rayon, hauteur) ; un rayon nul finit en pointe"""
        c=V(c); ring=lambda r,h:[c+V((r*math.cos(spin+2*pi*k/n),h,-r*math.sin(spin+2*pi*k/n))) for k in range(n)]
        end=prof[-1][0]<.01; s.rings([ring(r,h) for r,h in (prof[:-1] if end else prof)],mats,c+V((0,prof[-1][1],0)) if end else None)
    def limb(s,a,b,ra,rb,mat,n=3):
        a,b=V(a),V(b); d=(b-a).normalized(); x=d.cross(V((0,1,0)) if abs(d.y)<.9 else V((1,0,0))).normalized(); y=d.cross(x); P=lambda c,r,k:c+(x*math.cos(2*pi*k/n)+y*math.sin(2*pi*k/n))*r
        for k in range(n):
            q=[P(a,ra,k),P(a,ra,k+1),P(b,rb,k+1),P(b,rb,k)]; s.face(q if rb>.01 else q[:2]+[b],[(0,1),(.4,1),(.4,0),(0,0)][:4 if rb>.01 else 3],mat)
    def roof(s,x0,x1,z0,z1,y,h,mat,wall,over=.35):
        """deux pentes, faite le long de x, et ses deux pignons"""
        m=(z0+z1)/2; k=h/((z1-z0)/2); a,b,c,d=x0-over,x1+over,z0-over,z1+over; low=y-over*k
        s.quad((a,low,d),(b,low,d),(b,y+h,m),(a,y+h,m),mat); s.quad((b,low,c),(a,low,c),(a,y+h,m),(b,y+h,m),mat); s.face([(x1,y,z1),(x1,y,z0),(x1,y+h,m)],[(0,1),(1,1),(.5,0)],wall); s.face([(x0,y,z0),(x0,y,z1),(x0,y+h,m)],[(0,1),(1,1),(.5,0)],wall)
def mix(a,b,k): return tuple(x+(y-x)*k for x,y in zip(a,b))
