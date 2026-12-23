"""Autour du chateau : le rocher, les douves, la foret, un village eclaire et des montagnes. En basse resolution : on n'y va jamais."""
import math,random
from mathutils import Vector as V
pi=math.pi; Y=-8.0
MILL=(-52,9.0,26)
def build(g,Part):
    R=random.Random(5).random
    def spot(a,r): return V((math.cos(a)*r,0,math.sin(a)*r))
    # terrain en couronnes, vallonne au loin
    rings=[27,34,44,58,76,98,124]; n=36; H={}
    for i,r in enumerate(rings):
        for j in range(n): H[i,j]=Y+(0 if i<2 else (R()-.3)*(i-1)*1.1)
    P=lambda i,j:spot(2*pi*(j%n)/n,rings[i]*1.0)+V((0,H[i,j%n],0))
    for i in range(len(rings)-1):
        for j in range(n): g.quad(P(i,j+1),P(i,j),P(i+1,j),P(i+1,j+1),'turf',9)
    # douves et rocher
    for j in range(n): a,b=2*pi*j/n,2*pi*(j+1)/n; g.quad(spot(b,20)+V((0,Y+.25,0)),spot(a,20)+V((0,Y+.25,0)),spot(a,33.5)+V((0,Y+.25,0)),spot(b,33.5)+V((0,Y+.25,0)),'water',9)
    C=[(-22,-17),(22,-17),(22,17),(-22,17)]
    for (x0,z0),(x1,z1) in zip(C,C[1:]+C[:1]):
        m=6
        for i in range(m): t0,t1=i/m,(i+1)/m; q=lambda t,k,y:((x0+(x1-x0)*t)*k,y,(z0+(z1-z0)*t)*k); g.quad(q(t1,1.12,Y),q(t0,1.12,Y),q(t0,1.0,3.8),q(t1,1.0,3.8),'ashlar' if 0 else 'rock',6)
    # foret
    for _ in range(230):
        a=R()*2*pi; r=40+R()*62; p=spot(a,r)
        if (V((48,0,34))-p).length<17 or (V((MILL[0],0,MILL[2]))-p).length<9: continue
        i=max(k for k,v in enumerate(rings) if v<=r); y=min(H[i,int(a/2/pi*n)%n],H[min(i+1,6),int(a/2/pi*n)%n])-.6; h=5+R()*5; w=1.5+R()*1.2; c=(p.x,y,p.z); g.lathe(c,[(w,.6),(w*.5,h*.62)],'foliage',5,caps=(0,0)); g.lathe(c,[(w*.75,h*.45),(.02,h)],'foliage',5,caps=(0,0))
    # le village
    def house(x,z,turn,k):
        y=Y+.3; g.at(x,y-1,z,turn,k); g.box((-2,0,-1.6),(2,3.6,1.6),'plaster','BT'); g.gable(-2,2,-1.6,1.6,3.6,2.0,'thatch' if R()>.4 else 'slate','plaster','x',.3,.15)
        [g.box((x_-.07,1,s*1.62-.03),(x_+.07,3.6,s*1.62+.03),'dark') for x_ in(-1.95,0,1.95) for s in(-1,1)]; g.glow=(1,0); [g.quad(*(((x_-.35,2.1,1.63),(x_+.35,2.1,1.63),(x_+.35,2.9,1.63),(x_-.35,2.9,1.63)) if s>0 else ((x_+.35,2.1,-1.63),(x_-.35,2.1,-1.63),(x_-.35,2.9,-1.63),(x_+.35,2.9,-1.63))),'lit') for x_ in(-1,1) for s in(-1,1) if R()>.25]; g.glow=(0,0); g.home()
    for i in range(13): a=R()*2*pi; r=3+R()*11; house(48+math.cos(a)*r,34+math.sin(a)*r,R()*360,1.0+R()*.5)
    g.at(48,Y-.5,34,20,1.4); g.box((-1.2,0,-1.2),(1.2,7,1.2),'limestone','BT'); g.lathe((0,7,0),[(1.9,0),(.02,4)],'slate',4,caps=(1,0)); g.home()
    # le moulin
    x,y,z=MILL; g.lathe((x,Y-.6,z),[(3.2,0),(2.3,9.5)],'plaster',9); g.lathe((x,Y+8.9,z),[(2.8,0),(.05,3.2)],'thatch',9); g.glow=(1,0); g.quad((x+2.72,Y+3,z+.5),(x+2.72,Y+3,z-.5),(x+2.6,Y+4.4,z-.5),(x+2.6,Y+4.4,z+.5),'lit'); g.glow=(0,0)
    # montagnes enneigees, en deux plans
    for far,m,base in((108,22,18),(122,18,30)):
        for i in range(m):
            a=2*pi*(i+R()*.5)/m; p=spot(a,far); h=base*(.6+.8*R()); w=14+R()*9; k=6; top=V((p.x,Y+h,p.z)); foot=[p+V((math.cos(2*pi*q/k+i)*w,Y-1,math.sin(2*pi*q/k+i)*w)) for q in range(k)]
            for q in range(k): u,v=foot[q],foot[(q+1)%k]; a1,b1=u.lerp(top,.62),v.lerp(top,.62); g.quad(v,u,a1,b1,'rock',14); g.quad(b1,a1,top,top,'white',14)
def sails(g):
    """les ailes du moulin, face a l'est"""
    for i in range(4):
        a=i*pi/2; q=V((0,math.cos(a),math.sin(a))); s=V((0,-math.sin(a),math.cos(a))); g.bar(V((0,0,0)),q*7,.12,'dark')
        A,B=q*1.4,q*6.8; g.quad(A,A+s*1.3,B+s*1.3,B,'cloth',3); g.quad(A+s*1.3,A,B,B+s*1.3,'cloth',3)
