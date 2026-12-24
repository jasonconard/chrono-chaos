"""Autour de Bourbon Alley : les rues qui continuent, les toits voisins, un metro aerien et les gratte-ciel. On n'y va jamais."""
import math,random
import rooms
from mathutils import Vector as V
pi=math.pi; D=-.15
def build(g):
    q=random.Random(12); R=q.random
    def tile(x0,z0,x1,z1,mat,y=D,s=8): g.quad((x0,y,z1),(x1,y,z1),(x1,y,z0),(x0,y,z0),mat,s)
    # (les blocs du quartier s'arretent a 32 et a 23 m : le sol reprend la, sans trou)
    tile(-130,-3,-32,3,'asphalt'); tile(32,-3,130,3,'asphalt'); tile(1.5,-130,6.5,-23,'asphalt'); tile(1.5,23,6.5,130,'asphalt')
    for a,b in((-130,-32),(32,130)):
        for z0,z1 in((-5,-3),(3,5)): tile(a,z0,b,z1,'pave',0)
    for a,b in((-130,-23),(23,130)):
        for x0,x1 in((0,1.5),(6.5,8)): tile(x0,a,x1,b,'pave',0)
    # (sous le metro, une rue de traverse : sans elle, le ciel passe sous l'horizon)
    [tile(40.4,a,47.6,b,'asphalt') for a,b in((-90,-5),(5,90))]
    # les immeubles voisins : toits juste derriere les murs, fenetres sur les rues qui filent
    def block(x0,z0,x1,z1,h,mat,sides='NSEW'):
        g.box((x0,-1,z0),(x1,h,z1),mat,'BT',stretch=6); g.box((x0,h,z0),(x1,h+.05,z1),'tar','B',stretch=8); g.box((x0-.15,h-.1,z0-.15),(x1+.15,h+.35,z1+.15),'limestone','BT',stretch=8)
        for s in sides:
            a,b=(x0,x1) if s in'NS' else (z0,z1); n=max(1,int((b-a)/4.8)); m=int((h-1.5)/3.7)
            for i in range(n):
                for j in range(m):
                    on=R()<.4; c=a+(b-a)*(i+.5)/n; y=1.6+j*3.7; u0,u1=c-.55,c+.55
                    P=((u0,y,z1+.03),(u1,y,z1+.03),(u1,y+1.7,z1+.03),(u0,y+1.7,z1+.03)) if s=='S' else ((u1,y,z0-.03),(u0,y,z0-.03),(u0,y+1.7,z0-.03),(u1,y+1.7,z0-.03)) if s=='N' else ((x1+.03,y,u1),(x1+.03,y,u0),(x1+.03,y+1.7,u0),(x1+.03,y+1.7,u1)) if s=='E' else ((x0-.03,y,u0),(x0-.03,y,u1),(x0-.03,y+1.7,u1),(x0-.03,y+1.7,u0)); g.sign(*P,'winf'); ax,f,sg={'S':('z',z1,1),'N':('z',z0,-1),'E':('x',x1,1),'W':('x',x0,-1)}[s]; g.pane(ax,f+sg*.045,sg,u0+.1,u1-.1,y+.22,y+1.6,q.choice(rooms.ROOMS),q.choice(rooms.NEAR+rooms.DEEP if on else rooms.NEAR),(1.9,1.35,.75) if on else (.08,.1,.18),True)
    M=('brick','brick2','brick3')
    for sx in(-1,1):
        x=33.2
        while x<74: w=9+R()*6; [block(*sorted((sx*x,sx*(x+w)))[:1],*((5,) if s>0 else (-17,)),*sorted((sx*x,sx*(x+w)))[1:],*((17,) if s>0 else (-5,)),8+R()*9,M[q.randrange(3)],('N' if s>0 else 'S')+('E' if sx<0 else 'W')) for s in(-1,1) if not(sx>0 and x<46 and x+w>42)]; x+=w+.4
    for sz in(-1,1):
        z=24.2
        while z<66: w=9+R()*6; a,b=sorted((sz*z,sz*(z+w))); [block(x0,a,x1,b,8+R()*8,M[q.randrange(3)],e+('S' if sz<0 else 'N')) for x0,x1,e in((-12,0,'E'),(8,20,'W'))]; z+=w+.4
    for i in range(21):   # toits en second rang
        a=2*pi*i/21+R()*.1; r=46+R()*8; x,z=math.cos(a)*r*1.15,math.sin(a)*r
        if abs(z)<19 and abs(x)>30 or -13<x<21: continue
        w,h=6+R()*4,9+R()*7; block(x-w,z-w*.7,x+w,z+w*.7,h,M[i%3],'NS'[z>0 and 1 or 0].replace('N','S') if z<0 else 'N')
        if i%3==0: g.lathe((x,h+2,z),[(1.5,0),(1.5,2.6),(1.7,2.6),(.05,3.8)],'barrel',9); [g.bar((x+a_,h,z+c),(x+a_,h+2.1,z+c),.1,'beam') for a_ in(-1,1) for c in(-1,1)]
    # les gratte-ciel, en trois plans, a degres
    for far,n,lo,hi in((78,20,20,40),(98,22,30,60),(122,20,40,86)):
        for i in range(n):
            a=2*pi*(i+R()*.7)/n; x,z=math.cos(a)*far*1.1,math.sin(a)*far; w=5+R()*5; h=lo+(hi-lo)*R()**1.6; m='tower1' if R()<.55 else 'tower2'
            if (abs(z)<9 or abs(x-4)<9) and far<100: continue
            g.at(x,-1,z,-math.degrees(a)); y=0
            for k,(f,t) in enumerate(((1,.55),(.74,.8),(.5,.95),(.22,1))): g.glow=(.34,.30,.24); ww=w*f; g.box((-ww,y,-ww),(ww,h*t,ww),m,'BTE',stretch=9); g.glow=(0,0,0); g.box((-ww,h*t,-ww),(ww,h*t+.3,ww),'tar','BE',stretch=20); y=h*t
            if h>44: g.bar((0,y,0),(0,y+h*.16,0),.25,'iron'); g.glow=(1.6,.3,.2); g.lathe((0,y+h*.16,0),[(.5,-.5),(.5,.5)],'neonr',5); g.glow=(0,0,0)
            g.home()
    # le metro aerien, au bout de la rue
    for z in range(-60,61,6):
        for x in(41.2,46.8): g.box((x-.3,-1,z-.3),(x+.3,6,z+.3),'iron','BT',stretch=6)
        g.box((40.8,5.6,z-.25),(47.2,6.1,z+.25),'rust','T',stretch=8)
    for x in(41.2,46.8): g.box((x-.25,6.1,-62),(x+.25,6.9,62),'iron','B',stretch=8)
    g.box((41.4,6.1,-62),(46.6,6.3,62),'beam','',stretch=8)
def train(g):
    """trois voitures, au milieu de leur voie : le jeu les fait passer"""
    for i in(-1,0,1):
        z=i*11.4; g.box((-1.35,.5,z-5.4),(1.35,3.3,z+5.4),'green','',stretch=4); g.box((-1.2,3.3,z-5.3),(1.2,3.6,z+5.3),'tin','B',stretch=4); g.box((-1.2,.1,z-4.8),(1.2,.5,z+4.8),'black','T',stretch=6)
        g.glow=(1.6,1.2,.7)
        for sx in(-1,1):
            for j in range(7): a=z-4.7+j*1.4; q=((sx*1.37,1.7,a+1.0),(sx*1.37,1.7,a),(sx*1.37,2.7,a),(sx*1.37,2.7,a+1.0)); g.quad(*(q if sx>0 else (q[1],q[0],q[3],q[2])),'bulb',4)
        g.glow=(0,0,0)
