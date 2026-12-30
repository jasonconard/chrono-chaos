"""Autour de Karaoke-cho : l'avenue qui continue des deux cotes, le train aerien et les tours. On n'y va jamais."""
import math,random
import street
from street import face,side
pi=math.pi; D=-.12
def build(g):
    q=random.Random(12); R=q.random; Y=lambda x0,z0,x1,z1,m,y=D,s=8:g.quad((x0,y,z1),(x1,y,z1),(x1,y,z0),(x0,y,z0),m,s)
    for a,b in((-150,-28),(28,150)):
        Y(a,-3,b,3,'asphalt'); [Y(a,z0,b,z1,'pave',0) for z0,z1 in((-5,-3),(3,5))]; [Y(x,-.08,x+1.6,.08,'line',D+.01) for x in range(a+2,b,4)]
    Y(-150,-150,150,-23,'tar',-.3,30); Y(-150,23,150,150,'tar',-.3,30); [Y(a,z0,b,z1,'tar',-.3,30) for a,b in((-150,-29),(29,150)) for z0,z1 in((-23,-5),(5,23))]
    SHOW=('sushi','pharmacie','peluches','parapluies','bar','dentiste','voyante','voyages','mahjong','bains','ronfleurs','lunettes','clefs','grillades','disques','karaoke-drapeau','hotel-drapeau'); M=('tilea','tileb','tilec','concrete','concrete2','tiled')
    for sx in(-1,1):
        for sz in(-1,1):
            x=29.2
            while x<104:
                w=7+R()*5; h=12+R()*14; a,b=sorted((sx*x,sx*(x+w))); z0,z1=sorted((sz*5,sz*18)); m=q.choice(M)
                if not 56<x+w/2<70:
                    g.box((a,-1,z0),(b,h,z1),m,'BT',stretch=6); g.box((a-.1,h,z0-.1),(b+.1,h+.5,z1+.1),'concrete2','B',stretch=8); f=sz*5-sz*.03; n=int(w/2.2)
                    for i in range(n):
                        for j in range(int((h-3)/3.2)): u=a+w*(i+.5)/n; k=q.choice(('f1','f2','f3','f4','f5','f6','f6')); face(g,k,u-.75,u+.75,3.6+j*3.2,5+j*3.2,f,.05 if k in('f3','f6') else .85,sz>0)
                    face(g,'rideau',a+.6,a+3,D,2.4,f,.4,sz>0); g.on; 
                    with g.on(glow=.9): g.box((a+3.4,.3,min(f,f-sz*.05)),(b-.5,2.6,max(f,f-sz*.05)),q.choice(('lit','litb','litp')))
                    for u in(a+.8,b-1.4)[:1+(R()<.6)]:
                        n=q.choice(SHOW); y=3.2+R()*2.2; t=5; za,zb=sorted((sz*5,sz*3.9)); g.box((u,y,za),(u+.25,y+t,zb),'black'); [side(g,n,za+.03,zb-.03,y+.05,y+t-.05,u+(.262 if s>0 else -.012),s,1.1) for s in(1,-1)]
                    if R()<.5: g.lathe((a+w/2,h+.5,sz*10),[(1.2,0),(1.2,2),(.2,2.5)],'cream',9)
                x+=w+.3
    # le viaduc du train, en travers de l'avenue, a l'est comme a l'ouest
    for x in(62,-62):
        g.box((x-3,6.4,-120),(x+3,7.4,120),'concrete',stretch=12); [g.box((x+s*3-.1,7.4,-120),(x+s*3+.1,8.3,120),'metal',stretch=12) for s in(-1,1)]; [g.box((x-1,-.3,z-1),(x+1,6.4,z+1),'concrete2','TB',stretch=7) for z in range(-108,120,24)]
    # les tours, en trois plans ; les plus proches portent une enseigne
    for far,n,lo,hi in((52,18,16,30),(84,24,26,52),(124,26,40,92)):
        for i in range(n):
            a=2*pi*(i+.5*R())/n; x,z=math.cos(a)*far*1.1,math.sin(a)*far; w,h=(5+R()*5)*(far/80)**.5,lo+(hi-lo)*R()**1.4
            if abs(z)<w+6 and abs(x)<115: continue
            if abs(abs(x)-62)<w+4 and abs(z)<120: continue
            with g.on(glow=.8):
                for s0,s1 in((0,h),): g.box((x-w,-1,z-w),(x+w,h,z+w),('sky1','sky2','sky3')[(i+int(far))%3],'BT',stretch=9)
            g.box((x-w,h,z-w),(x+w,h+.6,z+w),'black','B',stretch=20)
            with g.on(glow=1.3): i%3==0 and g.box((x-.25,h+.6,z-.25),(x+.25,h+1.1+R()*4,z+.25),'neonr')
            if far<60 and i%2==0:
                pic=q.choice(('jeux-haut','hotel','jeux','passb')); t=2.4; d=(0,-1) if z>0 else (0,1); face(g,pic,x-w*.9,x+w*.9,h-1-w*.3,h-1,z+d[1]*(w+.05),1.0,z>0)
def train(g):
    """trois voitures, le long de z ; l'origine au milieu, au niveau des rails"""
    for k in(-1,0,1):
        z0,z1=k*17-8.2,k*17+8.2; g.box((-1.4,.5,z0),(1.4,3.4,z1),'steel',stretch=9); g.box((-1.2,3.4,z0+.3),(1.2,3.7,z1-.3),'grey','B',stretch=9); g.box((-1.2,0,z0+1),(1.2,.5,z1-1),'black','T',stretch=9)
        for s in(-1,1): [side(g,'train',z0+8.2*j,z0+8.2*(j+1),.7,3.2,s*1.42,s,.8) for j in(0,1)]
        for z,b in((z0-.02,True),(z1+.02,False)): face(g,'f3',-1.1,1.1,1.6,3.1,z,.2,b)
