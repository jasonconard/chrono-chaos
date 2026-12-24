"""La ville, soixante etages plus bas : rues, gratte-ciel allumes, enseignes. On n'y va jamais. movers : l'helicoptere."""
import math,random
from mathutils import Matrix,Vector as V
pi=math.pi; Y=-108.0
def build(g):
    R=random.Random(8).random; g.glow=(1.35,1.3,1.25)
    # la rue : des paves de ville de 34 m, a peine plus clairs loin
    n=9; s=34
    for i in range(-n//2+1,n//2+1):
        for j in range(-n//2+1,n//2+1):
            if math.hypot(i,j)*s>150: continue
            x,z=i*s,j*s; g.quad((x-s/2,Y,z+s/2),(x+s/2,Y,z+s/2),(x+s/2,Y,z-s/2),(x-s/2,Y,z-s/2),'street',s)
    built=[]
    def tower(x,z,w,d,top,m,turn=0,cap=0):
        built.append((x,z,w,d,turn))
        g.at(x,0,z,turn); k=.75+.45*R(); g.glow=(k*1.5,k*1.45,k*1.5)
        g.box((-w/2,Y,-d/2),(w/2,top,d/2),m,'TB',stretch=15); g.glow=(.5,.55,.8); g.quad((-w/2,top,d/2),(w/2,top,d/2),(w/2,top,-d/2),(-w/2,top,-d/2),'roof',20)
        if cap: g.box((-w*.3,top,-d*.3),(w*.3,top+cap,d*.3),m,'B',stretch=15)
        if R()>.45: g.glow=(2.4,.5,.4); g.bar((0,top+cap,0),(0,top+cap+5,0),.12,'metaldark'); g.box((-.35,top+cap+5,-.35),(.35,top+cap+5.7,.35),'ledred')
        g.home()
    used=[]
    def spot(rmin,rmax,size):
        for _ in range(60):
            a=R()*2*pi; r=rmin+R()*(rmax-rmin); x,z=math.cos(a)*r*1.12,math.sin(a)*r; k=min(1,136/math.hypot(x,z)); x*=k; z*=k   # (plus loin, la camera, qui voit a 170 m, couperait l'immeuble en deux)
            if max(abs(x)-20,0)**2+max(abs(z)-15,0)**2<(size*.75+11)**2: continue
            if all(math.hypot(x-p,z-q)>(size+t)*.72 for p,q,t in used): used.append((x,z,size)); return x,z
        return None
    M=['winwarm','wincool','windark','winwarm','wincool']
    # les voisines, dont quelques-unes depassent
    for (x,z,w,d,top,m,t) in((-52,-30,18,16,14,'wincool',8),(48,-38,20,18,22,'winwarm',-12),(58,20,17,17,9,'wincool',5),(-50,34,20,16,-6,'winwarm',-6),(6,-58,22,16,2,'winwarm',0),(-14,56,18,16,12,'wincool',10),(34,52,16,20,-10,'winwarm',14)): used.append((x,z,22)); tower(x,z,w,d,top,m,t,5)
    for i in range(24):
        p=spot(44,92,18)
        if p: tower(*p,12+R()*8,12+R()*8,-14-R()*62,M[i%5],R()*40-20,3 if i%3 else 0)
    for i in range(38):
        p=spot(92,146,15)
        if p: tower(*p,12+R()*12,12+R()*10,18-R()*70 if i%4 else 24+R()*22,M[(i*3)%5],R()*90,0)
    for i in range(26): p=spot(30,80,10); p and tower(*p,8+R()*7,8+R()*7,-78-R()*22,M[i%5],0,0)
    # les enseignes, chacune plaquee sur la facade d'un immeuble (i, dans l'ordre ci-dessus) qui regarde le mieux la tour
    def ad(n,i,y,w,h,k=1.9):
        x,z,wide,deep,turn=built[i]; best=max(range(4),key=lambda q:-x*math.sin(math.radians(turn+90*q))-z*math.cos(math.radians(turn+90*q))); a=math.radians(turn+90*best); face,far=(wide,deep) if best%2==0 else (deep,wide); assert w<face,(n,'plus large que sa facade')
        far=far/2+.9; g.glow=(k,k,k); u=V((math.cos(a),0,-math.sin(a)))*w/2; o=V((x+math.sin(a)*far,y,z+math.cos(a)*far)); U=V((0,h/2,0)); g.sign(o-u-U,o+u-U,o+u+U,o-u+U,n); g.glow=(.4,.4,.5); b=o-V((math.sin(a),0,math.cos(a)))*.5; g.quad(b+u*1.05-U*1.05,b-u*1.05-U*1.05,b-u*1.05+U*1.05,b+u*1.05+U*1.05,'metaldark',30)
    ad('ad1',0,3,5,15); ad('ad2',1,14,17.4,5.8); ad('ad3',2,2,14,7); ad('ad4',3,-12,11,11); ad('ad5',4,-8,6,15); ad('ad6',5,6,11,9.2); ad('ad7',6,-18,5.4,14.4)
    # la grue du chantier d'en face ; sa fleche tourne (things.py, « grue »)
    g.glow=(.6,.55,.4); [g.bar((44+a,20,-36+b),(44+a,33.5,-36+b),.12,'yellow') for a in(-.7,.7) for b in(-.7,.7)]; [g.bar((44-.7*s,20+i*1.9,-36+t),(44+.7*s,21.9+i*1.9,-36+t),.06,'yellow',3) for i in range(7) for s in(-1,1) for t in(-.7,.7)]
    # la tour elle-meme, vue en tombant
    g.glow=(1.2,1.2,1.25)
    for lo,hi in(((-20,Y,-15),(20,-.42,15)),): g.box(lo,hi,'wincool','TB',stretch=9)
    g.glow=(0,0,0)
def movers(Part):
    h=Part(); h.glow=(.5,.55,.7); h.box((-1.1,-1,-1.8),(1.1,1.1,1.8),'metaldark'); h.lathe((0,0,1.7),[(1.15,0),(1.0,.8),(.4,1.5)],'glassdark',8,'z'); h.box((-.25,.2,-7),(.25,.7,-1.8),'metaldark'); h.box((-.12,.2,-7.4),(.12,2.0,-6.6),'red'); [h.bar((s*1.1,-1.7,-1.6),(s*1.1,-1.7,1.9),.09,'metal') or h.bar((s*.8,-1,0),(s*1.1,-1.7,0),.07,'metal') for s in(-1,1)]; h.bar((0,1.1,0),(0,1.6,0),.12,'metal')
    h.glow=(3,.4,.3); h.box((-.14,-1.15,-.14),(.14,-1.0,.14),'ledred'); h.glow=(3,3,3); h.box((-.3,-1.1,2.0),(.3,-.85,2.4),'lamp')
    r=Part(); r.glow=(.35,.38,.5); [r.box((-5,0,-.16),(5,.06,.16),'metal') or r.box((-.16,.02,-5),(.16,.08,5),'metal')]
    return [('heli',h),('rotor',r)]
