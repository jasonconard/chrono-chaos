"""Decor de la Villa Sepulcre : les murs et la facade (murs.py), les meubles (salons.py, chambres.py, dehors.py), ce qui s'accroche et ou (pieces.py).
Coordonnees du jeu (x est, y haut, z sud, en metres). Les blocs de src/app/sim/manor.ts font les collisions : chaque modele remplit le sien, a 15 cm pres.
node tools/manor-blocks.mjs et node tools/walkable.mjs (depuis la racine, si l'arene change), python3 atlas.py, puis
                        Blender -b --factory-startup -P manor.py          (manor.glb, copie dans src/assets/manor ; pieces.json ; BLEND=1 : manor.blend aussi ; QUICK=1 : sans controles ni lumiere ; -- pieces : l'index des decors seulement, voir design/decors/bibliotheque.py)
La lumiere est calculee ici. Couleur d'un sommet : les lampes (rouge, vert, bleu), et l'ombre de contact (transparence).
Second jeu d'UV : les bougies et les feux, qui ne craignent pas la coupure (u) ; et combien de ciel il voit, pour la lune et les eclairs (v)."""
import bpy,json,math,os,random,shutil,subprocess,sys,time
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE]+[os.path.join(HERE,'..',n) for n in('planet','town','castle')]
from collections import defaultdict
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import skin,audit,kit,checks,pack
sys.path.append(os.path.join(HERE,'..','decors')); import bibliotheque
import outils,murs,bricoles,salons,chambres,dehors,pieces
from outils import Part,put,arrange
random.seed(66); pi=math.pi; cos,sin=math.cos,math.sin; QUICK=os.environ.get('QUICK'); T0=time.time()
DATA=json.load(open(os.path.join(HERE,'blocks.json'))); BLOCKS=[b for b in DATA['blocks'] if not b.get('edge')]
bpy.ops.wm.read_factory_settings(use_empty=True); g=Part()
r2=lambda v:tuple(round(q,2) for q in v); OWN={(r2(f['min']),r2(f['max'])) for f in DATA['fittings']}|{(r2(p[0]),r2(p[1])) for f in DATA['fittings'] for p in f.get('parts') or ()}
fitted=lambda b:(r2(b['min']),r2(b['max'])) in OWN or b.get('open')
# ---- les murs. (la terre sous le jardin ne se voit que dans les souterrains et sous les pieds)
skin.matter=murs.matter; X0,X1,Z0,Z1=-30,30,-27,25
SHELL=[b for b in BLOCKS if not fitted(b)]
def buried(a,sign,axis): return axis==1 and sign<0 and a<-4 or axis!=1 and (a in(X0,X1) and axis==0 or a in(Z0,Z1) and axis==2)
_tile=skin.tile
def tile(g,axis,sign,c,u0,u1,v0,v1,mat):
    if buried(c,sign,axis) or not mat: return
    _tile(g,axis,sign,c,u0,u1,v0,v1,mat)
skin.tile=tile; skin.cover(g,SHELL,fitted,((-99,99),)*3)
for b in BLOCKS:
    if b.get('rise'): lo=b['min']; skin.stairs(g,dict(b,rise=b['rise'] if len(b['rise'])==2 else b['rise']),*(('wood','panel') if b['look']=='plank' else ('dungeon','dungeon')))
SKIN=len(g.f)
# ---- les meubles, chacun dans sa boite
seen=defaultdict(int)
for f in DATA['fittings']: arrange(g,f,seen[f['piece']]) if f['piece'] not in('rocking-chair','voiture') else None; seen[f['piece']]+=1
pieces.interior(g); pieces.below(g); pieces.yard(g); print('modele',len(g.f),'faces en',round(time.time()-T0),'s')
FAR=Part(); pieces.far_ground(FAR)
# ---- ce que le jeu fait bouger
ROCK=next(f for f in DATA['fittings'] if f['piece']=='rocking-chair'); rc=[(ROCK['min'][i]+ROCK['max'][i])/2 for i in range(3)]; rocker=Part(); put(rocker,'rocking-chair',0,0,0,ROCK['turn'],w=ROCK['max'][0]-ROCK['min'][0],h=ROCK['max'][1]-ROCK['min'][1],d=ROCK['max'][2]-ROCK['min'][2]); kit.PLACED['rocking-chair']['at']=[[round(rc[0],2),ROCK['min'][1],round(rc[2],2),ROCK['turn'],1]]
t=DATA['trap']; lo,hi=t['min'],t['max']; LOOSE={}
def loose(n,f,*a,at,base=(.10,.09,.10),**k):
    """un morceau a part, dans son propre repere, eclaire comme l'endroit ou il vit"""
    p=Part(); f(p,*a,**k); LOOSE[n]=(p,at,base)
LOOSE['rocker']=(rocker,(rc[0],ROCK['min'][1],rc[2]),None)
loose('shelf',pieces.leaf_shelf,at=(23.2,0,2.5)); loose('hearth',pieces.leaf_hearth,at=(-7.2,0,-15.9)); loose('slab',pieces.trap_slab,lo[0]+.03,hi[0]-.03,lo[2]+.03,hi[2]-.03,at=(0,2.9,0)); loose('gate',pieces.trap_gate,at=(0,0,-13.2)); loose('wheel',pieces.trap_wheel,at=(1.9,1.5,-18.2)); loose('beast',pieces.beast,at=(-12.1,1,-21)); loose('wing',pieces.beast,True,at=(-12.1,1,-21))
bibliotheque.write('manor',HERE); print('jamais posees :',[i for i in kit.REG if i not in kit.PLACED])
if 'pieces' in sys.argv: bibliotheque.export('manor',HERE); sys.exit()
# ---- controles
if not QUICK:
    audit.settle(g); walk=json.load(open(os.path.join(HERE,'walk.json'))); hard=type('q',(),dict(v=g.v,f=[f for f,k in zip(g.f,g.k) if k!='cloth'])); audit.ghosts(hard,walk); audit.phantoms(hard,DATA['blocks']); checks.gaps(hard,BLOCKS+[dict(min=(-99,-9,-99),max=(99,-3.41,99),look='sand')],sides=((29.9,99,26.9),9)); checks.holes(hard,walk)
    # rien devant une porte ni devant une vitre : on y passe un rayon tous les 10 cm
    T=BVHTree.FromPolygons([tuple(v) for v in g.v],[list(f) for f,k in zip(g.f,g.k)]); bad=[]
    for ax,(a,c),u0,u1,y0,y1 in [q[:6] for q in murs.DOORS+murs.CASE]+[('z',(q[0],q[1]),*q[2:]) for q in murs.PANES]:
        for i in range(int((u1-u0)/.1)):
            for j in range(int((y1-y0)/.1)-1):
                u,y=u0+.06+i*.1,y0+.08+j*.1; o,d=((a-.35,y,u),(1,0,0)) if ax=='x' else ((u,y,a-.35),(0,0,1)); h=T.ray_cast(V(o),V(d),c-a+.70)
                if h[0] is None: h=T.ray_cast(V(o)+V(d)*(c-a+.7),-V(d),c-a+.70)
                if h[0] is not None: bad.append(tuple(round(v,1) for v in h[0]))
    print('devant une ouverture :',len(bad),sorted(set(bad))[:40])
# ---- la lumiere d'avance
D_=[V((0,0,1))]+[V((cos(2*pi*i/6)*.8,sin(2*pi*i/6)*.8,.6)) for i in range(6)]+[V((cos(2*pi*i/5+.4)*.97,sin(2*pi*i/5+.4)*.97,.22)) for i in range(5)]
ALL=BVHTree.FromPolygons([tuple(v) for v in g.v],[list(f) for f,k in zip(g.f,g.k) if k!='cloth'])
WALLS=Part(); [WALLS.box(b['min'],b['max'],'lime') for b in SHELL if not b.get('rise')]; WALLS=BVHTree.FromPolygons([tuple(v) for v in WALLS.v],[list(f) for f in WALLS.f])
REACH=11; LAMPS,FIRES=defaultdict(list),defaultdict(list)
def near(where,x,z,item):
    for i in range(-3,4):
        for j in range(-3,4): where[int(x//4)+i,int(z//4)+j].append(item)
for x,y,z,s,tone in g.lamps: near(LAMPS,x,z,(V((x,y,z)),s,tone))
for x,y,z,s,l in g.fires: l and near(FIRES,x,z,(V((x,y+.06,z)),l,(1,1,1)))
print('lampes',len(g.lamps),'; feux',len(g.fires),'dont',sum(1 for f in g.fires if f[4]),'qui eclairent')
SEEN={}
def reach(o,s): 
    """les murs seuls arretent une lampe (les meubles ne font que l'ombre de contact) ; au quart de metre pres"""
    k=(round(o.x*4),round(o.y*4),round(o.z*4),round(s.x*20),round(s.y*20),round(s.z*20))
    if k not in SEEN: e=s-o; m=e.length; SEEN[k]=m<.4 or WALLS.ray_cast(o,e/m,m-.12)[0] is None
    return SEEN[k]
def shine(where,o,n):
    w=[0,0,0]
    for s,size,tone in where.get((int(o.x//4),int(o.z//4)),()):
        e=s-o; m=e.length
        if m>REACH or m<.02: continue
        v=n.dot(e/m)*.75+.25
        if v<=0 or not reach(o,s): continue
        u=size*v*1.25/(1+(m/2.3)**2)*(1-(m/REACH)**2); w=[p+u*c for p,c in zip(w,tone)]
    return w
SKY=[V((cos(a)*c,s,sin(a)*c)).normalized() for c,s,k in((.95,.25,8),(.6,.8,5),(.05,1,1)) for a in [2*pi*i/k+.2 for i in range(k)]]
GLOOM=dict(nord=.55,couOh=.75,couEh=.75,couO=.8,couE=.8,cave=.8,tunnel=.7,galerie=.7,derriere=.7,crypte=.8)   # (des endroits plus noirs que les autres)
WATT=dict(cuves=.5,labo=.5)   # (leurs carreaux blancs renvoient deja tout)
def probe(n,o):
    if QUICK: return 1.0,(0,0,0),0,1
    where=murs.room(*o)
    x=n.orthogonal().normalized(); y=n.cross(x); hit=0
    for q in D_:
        h=ALL.ray_cast(o,x*q[0]+y*q[1]+n*q[2],6)
        if h[0] is not None: hit+=1-.75*(h[3]/6)**.5
    sky=sum(max(0,q.dot(n)*.7+.3) for q in SKY if q.dot(n)>-.2 and WALLS.ray_cast(o,q,40)[0] is None)/sum(max(0,q.dot(n)*.7+.3) for q in SKY)
    if where=='serre': sky=max(sky,.6)   # (un toit de verre)
    return max(.34,1-.78*(hit/len(D_))**.9)*GLOOM.get(where,1),tuple(WATT.get(where,1)*q for q in shine(LAMPS,o,n)),shine(FIRES,o,n)[0],min(1,sky*1.5)
def light(p,move=(0,0,0)):
    memo={}; out=[(1,(0,0,0),0,1)]*len(p.v); m=V(move)
    for f in p.f:
        P=[p.v[i]+m for i in f]; n=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
        if n.length<1e-12: continue
        n.normalize(); c=sum(P,V((0,0,0)))/len(P); kn=tuple(round(v,1) for v in n)
        for i,a in zip(f,P):
            k=(round(a.x*25),round(a.y*25),round(a.z*25),kn)
            if k not in memo: d=c-a; memo[k]=probe(n,a+d*min(.12,.05/max(d.length,1e-6))+n*.03)
            out[i]=memo[k]
    return out
# ---- les maillages
def image(n): i=bpy.data.images.load(os.path.join(HERE,n)); i.pack(); return i
mt=bpy.data.materials.new('manor'); mt.use_nodes=True; tx=mt.node_tree.nodes.new('ShaderNodeTexImage'); tx.image=image('atlas.png'); tx.interpolation='Closest'; mt.node_tree.links.new(tx.outputs[0],mt.node_tree.nodes['Principled BSDF'].inputs['Base Color']); mt.use_backface_culling=True
root=lambda h:math.sqrt(max(0,min(2.5,h))/2.5); count={}
def mesh(n,P,F,uv,col,fire):
    """uv, col, fire : un par coin de face"""
    me=bpy.data.meshes.new(n); me.from_pydata([(v[0],-v[2],v[1]) for v in P],[],F); u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',[c for q in uv for c in q]); w=me.uv_layers.new(name='Feu'); w.data.foreach_set('uv',[c for q in fire for c in q]); c=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); c.data.foreach_set('color',[v for q in col for v in q]); me.color_attributes.active_color=c; me.materials.append(mt); me.update(); o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); count[n]=sum(len(f)-2 for f in F)
def zone(p,n,k):
    """dans quel morceau du decor range-t-on cette face ? (le jeu ne dessine que ceux qu'on peut voir : tools/manor-sight.mjs)"""
    a=p+n*.12; r=murs.room(a.x,a.y,a.z)
    if r=='out' and k=='thin': r=murs.room(p.x,p.y,p.z)
    if r=='out':
        if a.y>7.3 or -26.6<a.x<26.6 and -22.6<a.z<4.75 and not(a.y<.05 and n.y>.5): return 'facade_nord' if a.z<-21 and a.y<7.3 else 'facade'
        if a.z<-21.9: return 'jardin'
        return 'cour_o' if a.x<0 else 'cour_e'
    e=murs.ROOMS[r][4]
    if r in('cave','tunnel'): return 'cave'
    if e=='s' : return 'galerie' if r=='galerie' else 'labo'
    if r=='derriere': return 'galerie'
    if r in('serre','crypte'): return r
    return dict(hall='hall',fusil='fusil',nord='nord',manger='manger',biblio='biblio',couO='manger',couE='biblio',cuisine='cuisine',musique='cuisine',trophees='bureau',bureau='bureau',bleue='haut_so',rouge='haut_so',couOh='haut_so',verte='haut_se',maitre='haut_se',couEh='haut_se',enfant='haut_no',bains='haut_no',servO='haut_no',lingerie='haut_ne',obs='haut_ne',servE='haut_ne',horloges='horloges')[r]
print('avant la lumiere',round(time.time()-T0),'s'); LIT=light(g); print('lumiere',round(time.time()-T0),'s')
# ---- ce qu'on voit de chaque metre carre : un bit par morceau (le jeu ne dessine que ceux-la)
def sight(of,names,rays=900):
    x0,z0,wide,deep=-31,-28,62,54; cells=[0]*(3*wide*deep); keep=[i for i,k in enumerate(g.k) if k!='cloth']; pts=[tuple(v) for v in g.v]; full=BVHTree.FromPolygons(pts,[list(g.f[i]) for i in keep]); bare=[i for i in keep if i<SKIN]; bare_=BVHTree.FromPolygons(pts,[list(g.f[i]) for i in bare]); bit={n:1<<i for i,n in enumerate(names)}; rng=random.Random(4)
    spots=defaultdict(list); [spots[(0 if y+1.5<-.4 else 1 if y+1.5<3.6 else 2,int(math.floor(z-z0)),int(math.floor(x-x0)))].append((x,y,z)) for x,y,z in json.load(open(os.path.join(HERE,'walk.json')))]
    for (s,j,i),L_ in spots.items():
        seen=0
        for n in range(rays):
            x,y,z=L_[n%len(L_)]; dy=1-2*(n+.5)/rays; f=math.sqrt(1-dy*dy); a=n*2.39996+i+j; o=V((x,y+(1.6,.7,2.3)[n%3],z)); d=V((cos(a)*f,dy,sin(a)*f))
            for tree,L in((full,keep),(bare_,bare)):
                h=tree.ray_cast(o,d,90)
                if h[2] is not None: seen|=bit[of[L[h[2]]]]
        cells[(s*deep+j)*wide+i]=seen
    grown=[0]*len(cells)   # deux pas de plus de chaque cote : ce qui manque aux rayons, et ce qu'on verra en avancant
    for s in range(3):
        for j in range(deep):
            for i in range(wide):
                for b in range(max(0,j-2),min(deep,j+3)):
                    for a in range(max(0,i-2),min(wide,i+3)): grown[(s*deep+j)*wide+i]|=cells[(s*deep+b)*wide+a]
    print('morceaux vus en moyenne : %.1f sur %d'%(sum(bin(c).count('1') for c in grown if c)/max(1,sum(1 for c in grown if c)),len(names))); return dict(names=names,x0=x0,z0=z0,wide=wide,deep=deep,cells=grown)
pal=lambda hot,glow,a:(*(root(h+q) for h,q in zip(hot,glow)),a)
ZONES=defaultdict(list); OF={}
for i,(f,k) in enumerate(zip(g.f,g.k)):
    P=[g.v[j] for j in f]; n=V((0,0,0))
    for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
    if n.length<1e-10: continue
    m=sum(P,V((0,0,0)))/len(P); z=zone(m,n.normalized(),k); OF[i]=z; ZONES['tissu_'+('dehors' if z[:4] in('faca','cour','jard') else 'haut' if z[:4] in('haut','horl') else 'bas') if k=='cloth' else z].append(i)
for i in range(len(g.f)): OF.setdefault(i,'cour_o')
SIGHT=sight(OF,[z for z in sorted(ZONES) if z[:5]!='tissu'],60 if QUICK else 900); print('vue',round(time.time()-T0),'s')
for z,L_ in sorted(ZONES.items()):
    P,F,U,C,W=[],[],[],[],[]
    for i in L_:
        s=len(P); F.append(tuple(range(s,s+len(g.f[i]))))
        for j in g.f[i]: ao,hot,fire,sky=LIT[j]; P.append(g.v[j]); U.append(g.uv[j]); C.append(pal(hot,(0,0,0) if g.r[j] else g.g[j],g.w[j] if g.k[i]=='cloth' else ao)); W.append((root(fire+g.r[j]),sky))
    mesh(z,P,F,U,C,W)
fp=[i for f in FAR.f for i in f]; mesh('lande',FAR.v,FAR.f,[FAR.uv[i] for i in fp],[(0,0,0,.8)]*len(fp),[(0,1)]*len(fp))
for n,(p,at,base) in LOOSE.items():
    q=light(p,at); fp=[i for f in p.f for i in f]; mesh(n,p.v,p.f,[p.uv[i] for i in fp],[pal(q[i][1],p.g[i],max(.6,q[i][0]) if n in('beast','wing','slab') else q[i][0]) for i in fp],[(root(q[i][2]+p.r[i]),q[i][3]) for i in fp])
print('triangles',sum(count.values()),count)
# ---- ce que le jeu anime, range dans le fichier (scene.extras)
rd=lambda v:round(v,3); same=[]
[same.append(f) for f in g.fires if not any(abs(f[0]-q[0])+abs(f[1]-q[1])+abs(f[2]-q[2])<.03 for q in same)]
LIFE=dict(fires=[[rd(v) for v in f[:4]]+[1 if f[4] else 0] for f in same],clocks=[[rd(v) for v in c] for c in g.clocks],eyes=[[rd(v) for v in e] for e in g.eyes],bubbles=[[rd(v) for v in b] for b in g.bubbles],rocker=[rd(rc[0]),ROCK['min'][1],rd(rc[2])],sight=SIGHT)
print({k:len(v) for k,v in LIFE.items()})
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'manor.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE'); pack.pack(f,LIFE); subprocess.run(['node',os.path.join(HERE,'..','planet','meshopt.mjs'),f],check=True); shutil.copy(f,os.path.join(HERE,'..','..','src','assets','manor','manor.glb')); print('GLB',os.path.getsize(f)//1024,'Ko, en',round(time.time()-T0),'s')
if os.environ.get('BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'manor.blend'))
