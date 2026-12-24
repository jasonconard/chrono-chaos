"""Decor de la tour Kurosaki : la peau des blocs de src/app/sim/tower-shell.ts, et les meubles de tower-fittings.ts, en une seule texture.
Coordonnees du jeu (x est, y haut, z sud, en metres). Un meuble remplit la boite qui porte ses collisions (fittings.py).
node tools/tower-blocks.mjs, node tools/walkable.mjs (depuis la racine, si l'arene change) et python3 atlas.py, puis
                        Blender -b --factory-startup -P tower.py           (tower.glb ; BLEND=1 : tower.blend aussi)
                        Blender -b --factory-startup -P tower.py -- pieces (l'index des decors : voir design/decors/bibliotheque.py)
La lumiere est calculee ici : racine carree de la lumiere / 3 dans la couleur des sommets ; dans le second jeu d'UV,
u : les neons malades, v : les secours rouges ; dans l'opacite, les ampoules des guirlandes (une sur deux). L'eau est a part (WET). Decoupage en dix-huit morceaux : comme src/app/render/tower-chunks.ts."""
import bpy,json,math,os,random,sys,time
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(HERE,'..','town'),os.path.join(HERE,'..','castle')]; sys.path+=[os.path.join(HERE,'..','planet'),os.path.join(HERE,'..','decors')]
from mathutils import Matrix,Vector as V
import part,skin,audit,atlas,kit,bibliotheque
from atlas import SIGNS
from kit import piece,put
kit.HIGH=atlas.HIGH
random.seed(12); pi=math.pi; R=random.random; F=[0,3.6,7.2]; CLEAR=3.2; GAIN=3.0
DATA=json.load(open(os.path.join(HERE,'blocks.json'))); SHELL=DATA['shell']; LAMPS=DATA['lamps']; FAST='--fast' in sys.argv
class Part(kit.Part):
    """retient aussi le scintillement (malade, secours), et l'ampoule (paire, impaire)"""
    def __init__(s): super().__init__(); s.beat=(0,0); s.b=[]; s.bulb=1.0; s.a=[]
    def face(s,P,UV): super().face(P,UV); s.b+=[s.beat]*len(P); s.a+=[s.bulb]*len(P)
g=Part()
def lit(v,f,beat=(0,0)):
    g.glow=v if isinstance(v,tuple) else (v,)*3; g.beat=beat; f(); g.glow=(0,0,0); g.beat=(0,0)
def bulb(i,v,f): g.bulb=.5 if i%2 else .25; lit(v,f); g.bulb=1.0
# ---- l'eau : transparente, animee par tower-view.ts (wet). Second jeu d'UV : la sorte, puis 1 au milieu et 0 au bord
wet=Part(); POOL,BASIN,JET,RIPPLE=0,1/3,2/3,1; jets_=[0]
def drop(P,UV,kind,E): n=len(wet.v); wet.face(P,[(u,1-v) for u,v in UV]); wet.b[-len(P):]=[(2*kind,2*e) for e in E]
def pool(c,r,basin=False,lo=(-99,-99)):
    """une flaque au contour irregulier (l'eau d'un bassin : ronde) ; lo : elle s'arrete la, x et z du monde"""
    wet.T=g.T.copy(); k=random.Random(round(1e3*(c[0]+7*c[2])+r*77)).random; A=[k()*2*pi for _ in range(5)]
    def blob(cx,cz,r,n,wild):
        def at(q,t):
            m=r*q*(1+wild*(.2*math.sin(2*t+A[0])+.13*math.sin(3*t+A[1])+.09*math.sin(5*t+A[2])+.05*math.sin(9*t+A[3]))); p=g.T@V((cx+m*math.cos(t),c[1],cz-m*math.sin(t))); return V((max(lo[0],p.x),p.y,max(lo[1],p.z)))
        wet.T=Matrix(); uv=lambda p:((p.x+32)/64,(p.z+32)/64)
        for i in range(n):
            t0,t1=2*pi*i/n,2*pi*(i+1)/n
            for q0,q1 in((0,.55),(.55,1)):
                P=[at(q0,t0),at(q1,t0),at(q1,t1),at(q0,t1)]; E=[1-q0,1-q1,1-q1,1-q0]
                if q0==0: P,E=P[:3],E[:3]
                drop(P,[uv(p) for p in P],BASIN if basin else POOL,[1]*len(P) if basin else E)
    if basin: blob(c[0],c[2],r,12,0); return
    blob(c[0],c[2],r,30,1)
    for i in range(4): t=k()*2*pi; m=r*(1.25+.35*k()); blob(c[0]+m*math.cos(t),c[2]-m*math.sin(t),r*(.06+.09*k()),9,.8)
def jet(p,v,y1,r,n=6):
    """un filet qui tombe : la vitesse de depart, puis la pesanteur. Le motif suit le temps de chute : il accelere tout seul"""
    wet.T=g.T.copy(); T=math.sqrt(2*(p[1]-y1)/9.8); q=jets_[0]%16; jets_[0]+=1; m=max(3,round(T*9))
    def at(i,k): t=T*i/m; a=2*pi*k/n; w=r*(1-.35*i/m); return (p[0]+v[0]*t+w*math.cos(a),p[1]-4.9*t*t,p[2]+v[2]*t-w*math.sin(a))
    for i in range(m):
        for k in range(n): drop([at(i+1,k),at(i+1,k+1),at(i,k+1),at(i,k)],[((q+a/n)/16,T*b/m/2) for a,b in((k,i+1),(k+1,i+1),(k+1,i),(k,i))],JET,[1-(i+1)/m,1-(i+1)/m,1-i/m,1-i/m])
def ripple(c,r): wet.T=g.T.copy(); x,y,z=c; drop([(x-r,y,z+r),(x+r,y,z+r),(x+r,y,z-r),(x-r,y,z-r)],[(0,1),(1,1),(1,0),(0,0)],RIPPLE,[1]*4)
# ---- la peau : la matiere depend de la piece
def storey(y): return max(0,min(2,int((y+.39)//3.6)))
def room(x,y,z):
    f=storey(y); ax=abs(x)
    if ax>15.6 and abs(z)<4.75: return 'stairs'
    if f==0:
        if z<-6.6: return 'toilets' if x<-9.9 else 'meeting' if x<4.4 else 'caterer'
        return 'hall'
    if f==1:
        if z<-6.6: return 'kitchen' if x<-9.9 else 'servers' if x<4.4 else 'copy' if x<9.2 else 'corner'
        if z>6.6 and x<-9.9: return 'office'
        return 'gallery' if -9.5<x<9.5 and -6.6<z<4.2 or abs(z)<6.6 and z<4.2 else 'open'
    if x<-5.1:
        if z<-6.6: return 'secretary' if x<-9.9 else 'lounge'
        if z>6.6: return 'safe' if x>-7.7 and z<9.3 and y<9.0 else 'vent' if x>-8 and z<8.75 and y>8.9 else 'boss'
        return 'landing'
    return 'landing' if z>-6.6 and z<4.2 and x<9.5 else 'works'
FLOOR=dict(stairs='concrete',toilets='tilefloor',meeting='carpetblue',caterer='lino',hall='marble',kitchen='lino',servers='raised',copy='carpetgrey',corner='carpetblue',office='carpetblue',gallery='marble',open='carpetgrey',secretary='carpetblue',lounge='parquet',boss='parquet',safe='metaldark',vent='metal',landing='marbledark',works='rawfloor')
WALL=dict(stairs='concrete',toilets='tilewhite',meeting='twotone',caterer='twotone',hall='marble',kitchen='tilewhite',servers='metaldark',copy='twotone',corner='wood',office='twotone',gallery='plaster',open='twotone',secretary='wood',lounge='paperwall',boss='walnut',safe='metal',vent='metal',landing='walnut',works='plasterboard')
ROOF=dict(stairs='concrete',works='concrete',vent='metal',safe='metal',boss='walnut')
def duct(x,y,z):
    return y<1.25 and -10.1<x<-5.1 and -14.3<z<-13.1 or 3.6<y<4.85 and 4.25<x<9.4 and -14.4<z<-13.2
def matter(p,axis,sign,look):
    a=list(p); a[axis]+=sign*.12; x,y,z=a; r=room(x,y,z)
    if duct(x,y,z): return 'metal'
    if abs(x)>20 or abs(z)>15: return 'facade'
    if axis==1 and sign>0:
        if y%3.6>.3 and r!='works': return 'metal' if y<12 else 'roof'
        if r=='hall' and abs(x)<7 and -4<z<4: return 'marbledark'
        return FLOOR[r] if y<10 else 'roof'
    if axis==1: return 'concrete' if y<-.1 else ROOF.get(r,'ceiling')
    if -.42<(y%3.6)-3.6<0: return 'brass' if False else 'marbledark'
    if look=='stone' and r in('hall','gallery','open'): return 'marbledark'
    if look=='stone' and r=='works': return 'concrete'
    if r=='works' and (abs(x)>19.5 or abs(z)>14.5): return 'concrete'
    return WALL[r]
skin.matter=matter
plain=lambda b:False
E4=99; skin.cover(g,SHELL,lambda b:b.get('open'),((-E4,E4),(-.45,10.75),(-E4,E4)),1.25)
for b in SHELL:
    if b.get('rise'): grand=abs(b['min'][0])<10; skin.stairs(g,b,'marble' if grand else 'concrete','marbledark' if grand else 'concrete')
    if b.get('rise') and grand and b['min'][1]>1: (x0,y0,z0),(x1,_,z1)=b['min'],b['max']; g.quad((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1),'marbledark')   # (la volee du 61e se voit d'en dessous)
# ---- outils
def span(p,q): return tuple(map(min,p,q)),tuple(map(max,p,q))
def B(p,q,mat,no='',**o): g.box(*span(p,q),mat,no,**o)
def ball(c,r,mat,n=7,ky=1): g.lathe(c,[(r*math.sin(pi*i/5),-r*ky*math.cos(pi*i/5)) for i in range(6)],mat,n,caps=(0,0))
SIGNED=[]
def misplaced():
    """les images accrochees devant un passage, une vitre, le vide, ou l'une sur l'autre"""
    H=[(o['way'],*o['deep'],*o['span'],*o['high'],'une ouverture') for o in DATA['openings']]+[(p['along'],p[k]-.3,p[k]+.3,p[l]-p['wide']/2,p[l]+p['wide']/2,p['y']-p['high']/2,p['y']+p['high']/2,'une vitre') for p in DATA['panes'] for k,l in([('z','x')] if p['along']=='x' else [('x','z')])]
    W=[('cadre',*(('z',p['z'],1,p['x']-p['size'][0]/2,p['x']+p['size'][0]/2) if p['size'][2]<p['size'][0] else ('x',p['x'],1,p['z']-p['size'][2]/2,p['z']+p['size'][2]/2)),p['y']-p['size'][1]/2,p['y']+p['size'][1]/2) for p in DATA['props'] if p['kind']=='frame']
    out=[]; A=SIGNED+W; over=lambda a,b,c,d:min(b,d)-max(a,c)>.02
    for i,(n,ax,c,sg,a,b,y0,y1) in enumerate(A):
        for way,d0,d1,u0,u1,v0,v1,what in H:
            if (way=='x')==(ax=='z') and d0-.1<c<d1+.1 and over(a,b,u0,u1) and over(y0,y1,v0,v1): out.append((n,ax,c,a,b,y0,'devant '+what,u0,u1))
        for m,ay,e,sh,p,q,w0,w1 in A[:i]:
            if ay==ax and abs(c-e)<.12 and (sh==sg or 'cadre' in(n,m)) and over(a,b,p,q) and over(y0,y1,w0,w1): out.append((n,ax,c,a,b,y0,'sur '+m,p,q))
        if n!='cadre' and not any(all(s['min'][k]-.01<=o<=s['max'][k]+.01 for k,o in enumerate((c-sg*.2,(y0+y1)/2,(a+b)/2) if ax=='x' else ((a+b)/2,(y0+y1)/2,c-sg*.2))) for s in SHELL+DATA['fitted']): out.append((n,ax,c,a,b,y0,'dans le vide',0,0))
    print('images mal accrochees :',len(out)); [print('   ',*(round(v,2) if isinstance(v,float) else v for v in o)) for o in out]; return out
@piece('affiche','Affiche ou panneau au mur','commun')
def _(g,n='jump',w=1,h=1.25,out=.03,frame='metaldark',glow=None,e=.04,beat=(0,0)):
    """le milieu est a l'origine, contre le mur"""
    if frame: g.box((-w/2-e,-h/2-e,0),(w/2+e,h/2+e,out),frame)
    z=out+.008; lit(glow or (0,0,0),lambda:g.sign((-w/2,-h/2,z),(w/2,-h/2,z),(w/2,h/2,z),(-w/2,h/2,z),n),beat)
def wall_sign(n,wall,a,b,y0,y1,out=.03,frame='metaldark',glow=None,e=.04,beat=(0,0)):
    """image a plat sur un mur. wall : ('x' ou 'z', position, sens de la normale) ; a, b : etendue le long du mur"""
    ax,c,sg=wall; SIGNED.append((n,ax,c,sg,a,b,y0,y1)); m=(a+b)/2; put(g,'affiche',*((c,(y0+y1)/2,m) if ax=='x' else (m,(y0+y1)/2,c)),{('x',1):90,('x',-1):-90,('z',1):0,('z',-1):180}[ax,sg],n=n,w=b-a,h=y1-y0,out=out,frame=frame,glow=glow,e=e,beat=beat)
# ---- encadrements, plinthes, chassis des vitres, garde-corps
for o in DATA['openings']:
    (d0,d1),(a,b),(y0,y1)=o['deep'],o['span'],o['high']; x_=o['way']=='x'; r0=room(*( ((a+b)/2,y0+.5,d0-.3) if x_ else (d0-.3,y0+.5,(a+b)/2) )); mat='metaldark' if o['glass'] else 'walnut' if y0>7 and a<-4 else 'metal'; w=.05 if o['glass'] else .09
    def bx(u0,u1,v0,v1,e=.03): B(*(((u0,v0,d0-e),(u1,v1,d1+e)) if x_ else ((d0-e,v0,u0),(d1+e,v1,u1))),mat)
    bx(a-w,a,y0-(w if o['glass'] else 0),y1); bx(b,b+w,y0-(w if o['glass'] else 0),y1); bx(a-w-.02,b+w+.02,y1,y1+w,.04)
    if o['glass']: bx(a,b,y0-w,y0,.05)
def pane(p):
    w,h=p['wide']/2,p['high']/2; x,y,z=p['x'],p['y'],p['z']; ax=p['along']=='x'; t=.045 if p.get('firm') else .03
    def bx(u0,u1,v0,v1): B(*(((x+u0,y+v0,z-t),(x+u1,y+v1,z+t)) if ax else ((x-t,y+v0,z+u0),(x+t,y+v1,z+u1))),'metaldark' if p.get('firm') else 'metal')
    bx(-w,-w+.035,-h,h); bx(w-.035,w,-h,h); bx(-w,w,h-.04,h); bx(-w,w,-h,-h+.04)
for p in DATA['panes']: pane(p)
def rail(b):
    (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; ax=x1-x0>z1-z0; L=(x1-x0) if ax else (z1-z0); m=(z0+z1)/2 if ax else (x0+x1)/2; s=x0 if ax else z0; works=max(abs(x0),abs(z0))>14.8 and L>3 and (abs(x0)>19 or abs(z0)>14)
    P=lambda u,y:(s+u,y,m) if ax else (m,y,s+u)
    top,post='hazard' if works else 'brass','steel' if works else 'metaldark'; n=max(1,round(L/1.3))
    B(P(0,y1-.07),tuple(c+.0 for c in P(L,y1)),top) if False else B(*(((x0,y1-.06,m-.05),(x1,y1,m+.05)) if ax else ((m-.05,y1-.06,z0),(m+.05,y1,z1))),top)
    for i in range(n+1): u=min(L-.05,max(.0,L*i/n-.025)); B(*(((s+u,y0,m-.025),(s+u+.05,y1-.06,m+.025)) if ax else ((m-.025,y0,s+u),(m+.025,y1-.06,s+u+.05))),post,'TB')
    for k in(.16,.36,.56): B(*(((x0,y0+k,m-.012),(x1,y0+k+.024,m+.012)) if ax else ((m-.012,y0+k,z0),(m+.012,y0+k+.024,z1))),'chrome','' if False else ('EW' if ax else 'NS'))
    if not works and abs(x0)<10 and y0<7:   # la guirlande : elle pend entre deux poteaux
        N=max(2,round(L/.42))
        for i in range(N):
            u=(i+.5)*L/N; y=y1-.12-.13*abs(math.sin(u*2.4)); c=P(u,y); q=.035; col=('red','yellow','green','blue')[i%4]; bulb(i,{'red':(1.3,.5,.5),'yellow':(1.3,1.1,.5),'green':(.6,1.3,.6),'blue':(.7,.9,1.5)}[col],lambda:B((c[0]-q-.03,c[1]-q,c[2]-q-.03),(c[0]+q+.03,c[1]+q,c[2]+q+.03),col))
for b in SHELL:
    if b.get('open'): rail(b)
# les plafonniers ; leurs tubes sont des objets cassables du jeu
for l in LAMPS:
    x,y,z=l['x'],l['y'],l['z']
    if l['kind'] in('neon','sick'):
        top=storey(y)*3.6+CLEAR; a,b=(.8,.24) if l['along']=='x' else (.24,.8); raw=room(x,y,z) in('works','stairs')
        if raw: B((x-a,top-.05,z-b),(x+a,top,z+b),'metal','T')
        else:
            B((x-a,top-.02,z-b),(x+a,top,z+b),'white','T')
            for s in(-1,1): B(*(((x-a,top-.1,z+s*b-.02),(x+a,top,z+s*b+.02)) if a>b else ((x+s*a-.02,top-.1,z-b),(x+s*a+.02,top,z+b))),'metal','T')
    if l['kind']=='alarm':
        near=min(((abs(x-c),('x',c,1 if x>c else -1)) for c in(-19.65,-15.95,15.95,19.65,-9.75,-10.1,-4.95)),key=lambda e:e[0])[1]; wx=near[1]; B((wx,y-.1,z-.17),(wx+near[2]*.09,y+.1,z+.17),'white'); lit((.5,.1,.1),lambda:B((wx+near[2]*.09,y-.07,z-.13),(wx+near[2]*.13,y+.07,z+.13),'ledred'),(0,1))
import fittings,things; fittings.build(globals(),DATA); MOVERS=things.movers(Part)
bibliotheque.write('tower',HERE); print('jamais posees :',sorted(set(kit.REG)-set(kit.PLACED)))
if 'pieces' in sys.argv: bibliotheque.export('tower',HERE); sys.exit()
assert not misplaced()
if '--audit' in sys.argv: sys.exit()
import outside
land=Part(); outside.build(land)
# ---- lumiere
import numpy as np
from mathutils.bvhtree import BVHTree
TONE=dict(neon=(.93,.98,1.0),warm=(1.0,.70,.40),sick=(1,1,1),alarm=(1,1,1)); FAR=dict(neon=9.5,sick=8.5,warm=7.5,alarm=8)
def light(p,solid=None):
    q=solid or p; T=BVHTree.FromPolygons([tuple(v) for v in q.v],[list(f) for f in q.f]); D_=[]; M=10 if FAST else 20
    for i in range(M): z=math.sqrt((i+.5)/M); t=i*2.39996; q=math.sqrt(1-z*z); D_.append((q*math.cos(t),q*math.sin(t),z))
    S=[]
    for l in LAMPS:
        k=l['kind']; o=V((l['x'],l['y']-.1,l['z'])); ends=[o] if l['long']==0 else [o+V((s*.45,0,0) if l['along']=='x' else (0,0,s*.45)) for s in(-1,1)]
        S+=[(e,k,l['power']/len(ends)*(1.75 if k in("neon","sick") else 1.25),k in('neon','sick')) for e in ends]
    grid={}
    for s in S:
        for i in range(-3,4):
            for j in range(-3,4):
                for h in(-1,0,1): grid.setdefault((int(s[0].x//4)+i,int(s[0].z//4)+j,storey(s[0].y)+h),[]).append(s)
    rgb=[(0,0,0)]*len(p.v); pulse=[(0,0)]*len(p.v); memo={}; t0=time.time()
    for f in p.f:
        P=[p.v[i] for i in f]; n=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
        if n.length<1e-12: continue
        n.normalize(); c=sum(P,V((0,0,0)))/len(P); x=n.orthogonal().normalized(); y=n.cross(x); kn=tuple(round(v,1) for v in n)
        for i,a in zip(f,P):
            k_=(round(a.x,2),round(a.y,2),round(a.z,2),kn)
            if k_ not in memo:
                d=c-a; o=a+d*min(.12,.05/max(d.length,1e-6))+n*.03; hit=0; sky=[0,0,0]
                for q in D_:
                    w=x*q[0]+y*q[1]+n*q[2]; h=T.ray_cast(o,w,16)
                    if h[0] is not None: hit+=1-.8*(min(h[3],9)/9)**.5
                    else: s=(.20,.27,.62) if w.y>-.05 else (.62,.42,.30); sky=[u+v/M for u,v in zip(sky,s)]
                ao=1-.75*(hit/M)**.85; w=[.13*ao+sky[0],.135*ao+sky[1],.165*ao+sky[2]]; sick=alarm=0
                for s,kind,power,down in grid.get((int(o.x//4),int(o.z//4),storey(o.y)),()):
                    e=s-o; m=e.length; far=FAR[kind]
                    if m>far or m<.02: continue
                    e/=m; v=n.dot(e)*.78+.22
                    if v<=0: continue
                    if m>.3 and T.ray_cast(o,e,m-.16)[0] is not None: continue
                    v*=power*(.35+.65*max(0,e.y) if down else 1)*1.15/(1+(m/2.1)**2)*(1-(m/far)**2)
                    if kind=='sick': sick+=v
                    elif kind=='alarm': alarm+=v*1.2
                    else: w=[u+v*t for u,t in zip(w,TONE[kind])]
                memo[k_]=(tuple(w),(sick,alarm))
            rgb[i],pulse[i]=memo[k_]
    print('lumiere',round(time.time()-t0),'s',len(memo),'points'); return rgb,pulse
audit.settle(g); audit.ghosts(g,json.load(open(os.path.join(HERE,'walk.json')))); audit.phantoms(g,SHELL+DATA['fitted'])
def chunk(c): return storey(c.y)*6+(0 if c.z<-6.5 else 3)+(0 if c.x<-7 else 2 if c.x>7 else 1)
def split(p,rgb,pulse):
    out=[(Part(),[],[]) for _ in range(18)]; at=0
    for f in p.f:
        P=[p.v[i] for i in f]; n=len(P); m=sum(P,V((0,0,0)))/n; o,A,W=out[chunk(m)]; s=len(o.v); o.v+=P; o.f.append(tuple(range(s,s+n))); o.uv+=p.uv[at:at+n]; o.g+=p.g[at:at+n]; o.b+=p.b[at:at+n]; o.a+=p.a[at:at+n]; A+=[rgb[i] for i in f]; W+=[pulse[i] for i in f]; at+=n
    return [(f'decor{i}',*o) for i,o in enumerate(out)]
def slim(path):
    """positions sur 8 octets au lieu de 12, sans normales (la vue les deduit des faces) ; meme echelle partout : aucune fente"""
    import struct
    b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); D=b[28+n:]; out=b''; views=[]; acc=[]; A=j['accessors']
    def keep(i,d=None,**up):
        nonlocal out
        a=dict(A[i]); v=dict(j['bufferViews'][a['bufferView']]); d=D[v.get('byteOffset',0):][:v['byteLength']] if d is None else d; stride=up.pop('stride',None)
        v.update(byteOffset=len(out),byteLength=len(d)); v.update(byteStride=stride) if stride else 0; out+=d+b'\0'*(-len(d)%4); views.append(v); a.update(up,bufferView=len(views)-1); acc.append(a); return len(acc)-1
    for k in j['nodes']:
        size=200.0 if k['name'] in('far','heli','rotor','jib') else 24.0   # (la ville deborde des 160 m : un sommet trop loin repasserait de l'autre cote)
        for r in j['meshes'][k['mesh']]['primitives']:
            at={}
            for name,i in r['attributes'].items():
                if name=='NORMAL': continue
                if name!='POSITION': at[name]=keep(i); continue
                v=j['bufferViews'][A[i]['bufferView']]; q=np.frombuffer(D[v.get('byteOffset',0):][:v['byteLength']],'<f4').reshape(-1,3); assert abs(q).max()<=size,(k['name'],'sort de sa boite',float(abs(q).max())); q=np.rint(q/size*32767).astype('<i2')
                at[name]=keep(i,np.c_[q,np.zeros(len(q),'<i2')].astype('<i2').tobytes(),stride=8,componentType=5122,normalized=True,min=q.min(0).tolist(),max=q.max(0).tolist())
            r['attributes']=at; r['indices']=keep(r['indices'])
        k['scale']=[size]*3
    for m in j['images']: v=dict(j['bufferViews'][m['bufferView']]); d=D[v.get('byteOffset',0):][:v['byteLength']]; v['byteOffset']=len(out); out+=d+b'\0'*(-len(d)%4); views.append(v); m['bufferView']=len(views)-1
    j.update(accessors=acc,bufferViews=views); j['buffers'][0]['byteLength']=len(out); h=json.dumps(j,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
    open(path,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(h)+len(out),len(h),0x4E4F534A)+h+struct.pack('<II',len(out),0x004E4942)+out)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
img=bpy.data.images.load(os.path.join(HERE,'atlas.png')); img.pack(); mt=bpy.data.materials.new('tower'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; nt.links.new(tx.outputs[0],bs.inputs['Base Color'])
O=[]; total=0; dark=lambda p:([(0,0,0)]*len(p.v),[(0,0)]*len(p.v))
for n_,p,A,W in(*split(g,*light(g)),('water',wet,*light(wet,g)),('far',land,*dark(land)),*[(n,q,*dark(q)) for n,q in outside.movers(Part)+MOVERS]):
    me=bpy.data.meshes.new(n_); me.from_pydata([(v.x,-v.z,v.y) for v in p.v],[],p.f); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for q in p.uv for c in q])
    u2=me.uv_layers.new(name='Pouls'); u2.data.foreach_set('uv',[c for (a,b),(e,f) in zip(W,p.b) for c in(min(1,(a+e)/2),1-min(1,(b+f)/2))])
    col=me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); col.data.foreach_set('color',[v for a,b,e in zip(A,p.g,p.a) for v in(*(math.sqrt(min(1,(x+y)/GAIN)) for x,y in zip(a,b)),e)]); me.color_attributes.active_color=col
    me.materials.append(mt); me.update(); o=bpy.data.objects.new(n_,me); sc.collection.objects.link(o); O.append(o); t=sum(len(f)-2 for f in p.f); total+=t; print(n_,'triangles',t)
print('TOTAL',total)
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'tower.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE'); part.pack(f); slim(f); print('GLB',os.path.getsize(f)//1024,'Ko')
if os.environ.get('BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'tower.blend'))
import shutil; shutil.copy(f,os.path.join(HERE,'..','..','src','assets','tower','tower.glb'))
