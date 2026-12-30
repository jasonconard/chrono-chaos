"""Karaoke-cho : un quartier de nuit, aux volumes de src/app/sim/karaoke.ts.
    node tools/karaoke-blocks.mjs && node tools/walkable.mjs && python3 design/karaoke/atlas.py
    Blender -b --factory-startup -P design/karaoke/karaoke.py                (ecrit karaoke.glb ; BLEND=1 : aussi le .blend ; QUICK=1 : sans les controles)
    Blender -b --factory-startup -P design/karaoke/karaoke.py -- pieces      (les pieces seules, pour l'index des decors)
La lumiere des neons est calculee ici, dans la couleur des sommets, et l'ombre de contact dans leur transparence. Les murs viennent des blocs (castle/skin.py)."""
import bpy,json,math,os,random,sys
from collections import defaultdict
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,*(os.path.join(HERE,'..',n) for n in('town','castle','planet','alley','decors'))]
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import part,skin,audit,pack,kit,bibliotheque,chat
from atlas import HIGH,FRAMES,SIGNS
SIGNS.update({'e%d'%i:f for i,f in enumerate(FRAMES)})   # les images des ecrans geants servent aussi de reclames
kit.HIGH=HIGH; random.seed(31); pi=math.pi; cos,sin=math.cos,math.sin; U,T2,RF=3.4,6.8,10.2
DATA=json.load(open(os.path.join(HERE,'blocks.json'))); BLOCKS=DATA['blocks']; LIGHTS=DATA['lights']
TONE=dict(red=(1,.18,.10),pink=(1,.22,.62),blue=(.18,.42,1),cyan=(.2,.85,1),green=(.3,1,.5),gold=(1,.66,.28),pale=(.86,.93,1))
g=kit.Part(); thing=lambda *a,**e:kit.naming(g,*a,**e); SCREENS=[]
SOLID=[b for b in BLOCKS if not b.get('open') and not b.get('edge')]
def clear(x,y,z,w,h,south):
    """le mur est plein derriere cette image, et rien ne la couvre"""
    s=-1 if south else 1
    def full(a,b,c): return any(q['min'][0]<=a<=q['max'][0] and q['min'][1]<=b<=q['max'][1] and q['min'][2]<=c<=q['max'][2] for q in SOLID)
    pts=[(x+w*i,y+h*j) for i in(-.5,-.25,0,.25,.5) for j in(-.5,-.25,0,.25,.5)]
    return all(full(a,b,z-s*.1) for a,b in pts) and not any(full(a,b,z+s*o) for a,b in pts for o in(.05,.5))
# ---- la peau : dans quelle piece est ce point de l'air. Chaque cote se lit comme le nord
def spot(x,y,z):
    """(cote, immeuble, etage, x, z) vus du nord ; immeuble : a (jeux, hotel), b (restaurants, karaoke) ou None"""
    s=z>0; x,z=(-x,-z) if s else (x,z); k=0 if y<U-.05 else 1 if y<T2-.05 else 2 if y<RF-.05 else 3
    n='a' if -20.2<x<-4.3 and -18.2<z<-5.35 else 'b' if -.7<x<11.7 and -18.2<z<-5.35 else None
    return s,n if k<3 else None,k,x,z
def stairwell(n,x,z): return -15.1<z<-10.3 and (-8.5<x if n=='a' else x<3.5)
FLOOR={(0,'a'):('carpeta','carpeta','checker'),(1,'a'):('tilew','carpetb','tatami'),(0,'b'):('tileg','wood','parquet'),(1,'b'):('tilew','carpetr','carpetr')}
WALL={(0,'a'):(('purple','navy'),('navy','purple'),('tiled','pink')),(1,'a'):(('panelw','panelw'),('panelw','panelw'),('wood','plaster')),(0,'b'):(('woodr','plaster'),('wood','plaster'),('dark','brick')),(1,'b'):(('tilew','tilew'),('purple','tiled'),('woodr','octob'))}
CEIL={(0,'a'):'black',(1,'a'):'panelw',(0,'b'):'beam',(1,'b'):'black'}
OUT={(0,'a'):'tilea',(1,'a'):'panelw',(0,'b'):'tileb',(1,'b'):'tiled'}
def inside(p):
    """le lieu, a l'interieur : (cle, etage, x, z)"""
    s,n,k,x,z=spot(*p); return ((int(s),n),k,x,z) if n else None
def matter(p,axis,sign,look):
    a=list(p); a[axis]+=sign*.12; b=list(p); b[axis]-=sign*.12; q=inside(a); x,y,z=p
    if axis==1 and sign>0:
        if q:
            key,k,u,v=q
            if stairwell(key[1],u,v) and look!='plank': return 'concrete'
            if key==(1,'a') and k==0 and v<-12: return 'tileblue'
            if key[1]=='b' and k==0 and v<-13.2: return 'checker'
            if look=='plank' and y-(0,U,T2)[k]>.2: return {(0,'a'):'black',(1,'a'):'panelw',(0,'b'):'wood',(1,'b'):'panelw' if k==0 else 'black'}[key]
            return FLOOR[key][k]
        if y<-.05 and abs(z)<=3.05: return 'asphalt'
        if y<-.05: return 'tileblue'
        if y<.05: return 'pave' if abs(z)<5.05 or z*0+abs(a[2])<5.4 else 'cobble'
        if look=='plank': return 'grille'
        if abs(y-RF)<.02: s,_,_,u,_=spot(x,0,z); return 'roofgreen' if (u<-3)==s else 'tar'
        if y>12: return 'tar'
        return 'concrete'
    if axis==1:
        # (une superette n'a pas de coin sombre)
        if q: return 'panelw' if q[0]==(1,'b') and q[1]==0 else CEIL[q[0]]
        return 'metal' if look=='plank' else 'concrete2'
    if y<0: return 'tileblue' if q else 'stone'
    if q:
        key,k,u,v=q; low=y-(0,U,T2)[k]<1; deep=(z if axis!=2 else z); 
        if look=='plank': return {(0,'a'):('black','purple','navy')[k],(1,'a'):'panelw' if k else 'wood',(0,'b'):'wood',(1,'b'):'white' if k==0 else 'black'}[key]
        if stairwell(key[1],u,v): return 'concrete' if low else 'plaster'
        if key==(1,'a') and k==0 and v<-12: return 'tileblue' if low else 'tilew'
        if key[1]=='b' and k==0 and v<-13.2: return 'tilew'
        return WALL[key][k][0 if low else 1]
    s,_,_,u,v=spot(*b); s=int(s)
    if look=='plank': return 'metal' if y>2 else 'woodr'
    if v<-21.9: return ('concrete2','brick2','concrete','tilec')[int((u+30)//13)%4]
    if u>27.9 or u<-27.9: return 'brick2'
    if u<-22.9: return 'stone' if y<.9 else 'tilec' if not s else 'concrete'
    if u>14.4: return 'stone' if y<.9 else 'concrete' if not s else 'tilec'
    if y>RF+.86 or (y>RF and v>-15.5 and v<-10 and (u>-6.6 if u<-3 else u<1.6)): return 'corrug'
    if y>RF: return 'concrete2'
    n='a' if u<-3 else 'b'
    if v<-18.4: return 'stone' if y<.9 else 'concrete2' if n=='a' else 'brick'
    return 'marblef' if y<.95 else OUT[s,n]
skin.matter=matter
RAW=[]; sign_=type(g).sign
def noted(s,*a):
    n=len(s.f); sign_(s,*a)
    if s is g: RAW.append((a[-1],s.f[n:]))
type(g).sign=noted   # (chaque image posee, pour verifier qu'un mur la porte)
import street,far,inner
street.build(globals())
inner.build(globals())
# ---- garde-corps et escaliers de fer, d'apres les blocs « open »
for b in BLOCKS:
    if not b.get('open'): continue
    (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']
    if b.get('rise'):
        k=b['rise'][0]; up=b['rise'][1]=='+'; L=(x1-x0) if k=='x' else z1-z0; n=max(4,round((y1-y0)/.21)); w0,w1=(z0,z1) if k=='x' else (x0,x1)
        P=lambda l,y,w:((x0+l if up else x1-l),y,w) if k=='x' else (w,y,(z0+l if up else z1-l))
        with thing('escalier-secours','Escalier de secours','ruelles',{'z+':180,'z-':0,'x+':-90,'x-':90}[b['rise']],True):
            for i in range(n): a,c=P(L*(i+.02)/n,0,w0+.05),P(L*(i+1.1)/n,0,w1-.05); y=y0+(y1-y0)*(i+.7)/n; g.box((min(a[0],c[0]),y-.04,min(a[2],c[2])),(max(a[0],c[0]),y,max(a[2],c[2])),'grille')
            [g.bar(P(0,y0,w),P(L,y1-.1,w),.05,'rust') for w in(w0+.03,w1-.03)]
        continue
    if b.get('edge'): continue
    ax=0 if x1-x0>z1-z0 else 2; c=((z0+z1) if ax==0 else (x0+x1))/2; lo,hi=(x0,x1) if ax==0 else (z0,z1); Q=(lambda u,y:(u,y,c)) if ax==0 else (lambda u,y:(c,y,u)); H=y1-y0
    if H>1.05:   # le long d'une volee : la barre suit la pente
        continue
    with thing('garde-corps','Garde-corps de fer','toits',0 if ax==0 else 90,True):
        g.bar(Q(lo,y1-.03),Q(hi,y1-.03),.03,'steel'); g.bar(Q(lo,y0+.1),Q(hi,y0+.1),.018,'iron'); n=max(1,round((hi-lo)/.3)); [g.bar(Q(lo+(hi-lo)*i/n,y0),Q(lo+(hi-lo)*i/n,y1-.03),.013,'iron') for i in range(n+1)]
flights=[b for b in BLOCKS if b.get('open') and b.get('rise')]
for b in flights:
    (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; k=0 if b['rise'][0]=='x' else 2; up=b['rise'][1]=='+'; o=2-k
    for r in BLOCKS:
        if not r.get('open') or r.get('rise') or r['max'][1]-r['min'][1]<=1.05: continue
        m=[(r['min'][i]+r['max'][i])/2 for i in range(3)]
        if not(b['min'][k]<m[k]<b['max'][k] and y0-.1<=r['min'][1]<y1 and min(abs(m[o]-b['min'][o]),abs(m[o]-b['max'][o]))<.12): continue
        t=lambda u:y0+(y1-y0)*((u-b['min'][k]) if up else (b['max'][k]-u))/(b['max'][k]-b['min'][k]); a,c=r['min'][k],r['max'][k]; Q=lambda u,y:(u,y,m[2]) if k==0 else (m[0],y,u)
        with thing('rampe-secours','Rampe d’escalier de secours','ruelles',0 if k==0 else 90,True): g.bar(Q(a,t(a)+.88),Q(c,t(c)+.88),.03,'steel'); g.bar(Q(a,t(a)+.45),Q(c,t(c)+.45),.016,'iron'); [g.bar(Q(u,t(u)-.05),Q(u,t(u)+.88),.015,'iron') for u in(a,(a+c)/2)]
SKIP=set(); near=lambda b,t:all(t['min'][i]-.01<=b['min'][i] and b['max'][i]<=t['max'][i]+.01 for i in range(3))
for b in BLOCKS:
    if any(near(b,t) for t in(*DATA['things'],*DATA['boards'])) or b.get('open') or b.get('skin'): SKIP.add(id(b))
for b in BLOCKS:   # les escaliers de service
    if b.get('rise') and not b.get('open'):
        with thing('escalier-service','Escalier de service','interieurs',{'z+':180,'z-':0,'x+':-90,'x-':90}[b['rise']],True): skin.stairs(g,b,'metal','concrete')
CATS=[]
for k in range(5):   # la patte du chat porte-bonheur, et les faux plats que jette la vitrine
    p=kit.Part(); p.glow=(.5,.46,.44); street.paw(p) if k<1 else street.plate(p,k-1); CATS.append(('patte' if k<1 else 'plat-%d'%(k-1),p))
for n,i in(('cat','chat-ruelle'),('head','tete-chat'),('tail','queue-chat')):   # le jeu les pose sur CATS (karaoke-fittings.ts)
    p=kit.Part(); p.glow=(.42,.3,.44); kit.put(p,i,0,0,0); kit.PLACED[i]['at']=[[-3.45,1.2+(n=='head')*.35,-12.2,0,1]]; CATS.append((n,p))
print('jamais posees :',sorted(i for i in set(kit.REG)-set(kit.PLACED)))
bibliotheque.write('karaoke',HERE)
if 'pieces' in sys.argv: bibliotheque.export('karaoke',HERE); sys.exit()
g.glow=(0,0,0); skin.cover(g,BLOCKS,lambda b:id(b) in SKIP,((-29,29),(-2,99),(-23,23)))
def bare():
    """les images collees sur du vide : rien a moins de 35 cm derriere, sur plus d'un quart (affiche, sans rien changer)"""
    T_=BVHTree.FromPolygons([tuple(v) for v in g.v],[list(f) for f in g.f]); AIR=('noren1','noren2','noren3','stop','cordon','craie','indice1','indice2','indice3')
    for name,faces in RAW:
        for f in faces if name not in AIR else ():
            P=[V(g.v[i]) for i in f]; n=(P[1]-P[0]).cross(P[2]-P[0]); c=sum(P,V((0,0,0)))/4
            if n.length<1e-9 or(abs(c.z)>21.9 and abs(c.x)>23 and c.y>3): continue
            n.normalize(); miss=sum(T_.ray_cast(P[0].lerp(P[1],u).lerp(P[3].lerp(P[2],u),v)-n*.003,-n,.35)[0] is None for u in(.1,.3,.5,.7,.9) for v in(.1,.5,.9))
            cut=sum(T_.ray_cast(P[0].lerp(P[1],u).lerp(P[3].lerp(P[2],u),v)+n*.003,n,.3)[0] is not None for u in(.06,.2,.35,.5,.65,.8,.94) for v in(.1,.5,.9))
            w_,h_=(P[1]-P[0]).length,(P[3]-P[0]).length; k_=w_/h_/(SIGNS[name][2]/SIGNS[name][3]) if name in SIGNS else 1
            if not .6<k_<1.67: print('IMAGE ETIREE',name,'x%.2f'%k_,tuple(round(v,1) for v in c))
            if 1<cut<21: print('IMAGE COUPEE',name,'%d/21'%cut,tuple(round(v,1) for v in c))
            if miss>1: print('IMAGE SANS MUR',name,'%d/15'%miss,tuple(round(v,1) for v in c))
bare()
land=kit.Part(); far.build(land); train=kit.Part(); far.train(train)
shut=set()
def light(p):
    """le ciel cache, puis chaque lampe que rien ne masque"""
    T_=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); D_=[]; REACH=12
    for i in range(12): z=math.sqrt((i+.5)/12); t=i*2.39996; q=math.sqrt(1-z*z); D_.append((q*cos(t),q*sin(t),z))
    grid=defaultdict(list)
    for l in LIGHTS:
        s=V(l['at'])
        for a in range(int((s.x-REACH)//4),int((s.x+REACH)//4)+1):
            for c in range(int((s.z-REACH)//4),int((s.z+REACH)//4)+1): grid[a,c].append((s,l['size'],TONE[l['tone']]))
    ao=[1.0]*len(p.v); hot=[(0,0,0)]*len(p.v); memo={}
    for f in p.f:
        P=[p.v[i] for i in f]; n=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
        if n.length<1e-12: continue
        n.normalize(); c=sum(P,V((0,0,0)))/len(P); x=n.orthogonal().normalized(); y=n.cross(x); kn=tuple(round(v,1) for v in n)
        for i,a in zip(f,P):
            k_=(round(a.x,2),round(a.y,2),round(a.z,2),kn)
            if k_ not in memo:
                d=c-a; o=a+d*min(.12,.05/max(d.length,1e-6))+n*.03; hit=0; deep=0; w=[0,0,0]
                for q in D_:
                    h=T_.ray_cast(o,x*q[0]+y*q[1]+n*q[2],12); deep=max(deep,99 if h[0] is None else h[3])
                    if h[0] is not None: hit+=1-.8*(h[3]/12)**.5
                for s,size,tone in grid.get((int(o.x//4),int(o.z//4)),()):
                    e=s-o; m=e.length
                    if m>REACH or m<.02: continue
                    e/=m; v=n.dot(e)*.8+.2
                    if v<=0: continue
                    u=size*v*1.1/(1+(m/2.5)**2)*(1-(m/REACH)**2)
                    if u<.004: continue
                    if m>.5 and T_.ray_cast(o,e,m-.42)[0] is not None: continue
                    w=[a_+u*b_ for a_,b_ in zip(w,tone)]
                memo[k_]=(max(.5,1-.72*(hit/12)**.85),tuple(w),deep)
            ao[i],hot[i]=memo[k_][:2]
        if all(memo[(round(a.x,2),round(a.y,2),round(a.z,2),kn)][2]<.1 for a in P) and all((T_.ray_cast(o+n*.004,x*q[0]+y*q[1]+n*q[2],12)[3] or 99)<.1 for o in(c,*(c.lerp(a,.5) for a in P)) for q in D_): shut.add(f)
    print('faces enfermees, retirees',len(shut)); return ao,hot
if not os.environ.get('QUICK'): audit.settle(g); audit.ghosts(g,json.load(open(os.path.join(HERE,'walk.json')))); audit.phantoms(g,[b for b in BLOCKS if not b.get('edge')])
# (dehors, puis l'interieur de chaque immeuble : le jeu ne dessine que ce qu'on peut voir)
ZONES=['rue-o','rue','rue-e','sud-o','sud','sud-e','jeux','resto','hotel','chant','pieuvre','toiles']
def zone(m,n):
    q=inside(m+n*.1)
    if q: (s,b),*_=q; return ZONES.index({(0,'a'):'jeux',(0,'b'):'resto',(1,'a'):'hotel',(1,'b'):'chant'}[s,b])
    if 5.4<m.x<11.8 and m.y>RF+2.305 and -10.2<m.z<-4.3: return ZONES.index('pieuvre')   # (elle gronde : le jeu la secoue)
    return (m.x>-9)+(m.x>9)+3*(m.z>0)
def zones(p,ao,hot):
    out=[kit.Part() for _ in ZONES]; A=[[] for _ in out]; H=[[] for _ in out]; n0=0
    for f in p.f:
        P=[p.v[i] for i in f]; n=len(P)
        if f in shut: n0+=n; continue
        k=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): k+=a.cross(b)
        cloth=f in street.CLOTHS; i_=ZONES.index('toiles') if cloth else zone(sum(P,V((0,0,0)))/n,k.normalized()); o=out[i_]; s=len(o.v); o.v+=P; o.f.append(tuple(range(s,s+n))); o.uv+=p.uv[n0:n0+n]; o.g+=p.g[n0:n0+n]; A[i_]+=[1-.5*street.FREE[i] if cloth else ao[i] for i in f]; H[i_]+=[hot[i] for i in f]; n0+=n
    return [(ZONES[i],o,A[i],H[i]) for i,o in enumerate(out)]
lit=zones(g,*light(g))
screen=kit.Part()
for x0,x1,y0,y1,z,s in SCREENS: street.face(screen,'e0',x0,x1,y0,y1,z,1.25,s)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
img=bpy.data.images.load(os.path.join(HERE,'atlas.png')); img.pack(); mt=bpy.data.materials.new('karaoke'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; nt.links.new(tx.outputs[0],bs.inputs['Base Color'])
ones=lambda p:([1.0]*len(p.v),[(0,0,0)]*len(p.v))
for n_,p,ao,hot in(*lit,('far',land,*ones(land)),('train',train,*ones(train)),('ecrans',screen,*ones(screen)),*((n,p,*ones(p)) for n,p in CATS)):
    me=bpy.data.meshes.new(n_); me.from_pydata([(v.x,-v.z,v.y) for v in p.v],[],p.f); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for q in p.uv for c in q])
    col=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); col.data.foreach_set('color',[v for h,e,s_ in zip(hot,p.g,ao) for v in(*(math.sqrt(min(2.5,a+b)/2.5) for a,b in zip(h,e)),s_)]); me.color_attributes.active_color=col
    me.materials.append(mt); me.update(); o=bpy.data.objects.new(n_,me); sc.collection.objects.link(o); print(n_,'triangles',sum(len(f)-2 for f in p.f))
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'karaoke.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE'); pack.pack(f); print('GLB',os.path.getsize(f)//1024,'Ko')
if os.environ.get('BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'karaoke.blend'))
