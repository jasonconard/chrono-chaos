"""Decor de la tour Kurosaki : la peau des blocs de src/app/sim/tower-shell.ts, et les meubles de tower-fittings.ts, en une seule texture.
Coordonnees du jeu (x est, y haut, z sud, en metres). Un meuble remplit la boite qui porte ses collisions (fittings.py).
node tools/tower-blocks.mjs, node tools/walkable.mjs (depuis la racine, si l'arene change) et python3 atlas.py, puis
                        Blender -b --factory-startup -P tower.py           (tower.blend, tower.glb)
La lumiere est calculee ici : racine carree de la lumiere / 3 dans la couleur des sommets ; dans le second jeu d'UV,
u : les neons malades, v : les secours rouges. Decoupage en dix-huit morceaux : comme src/app/render/tower-chunks.ts."""
import bpy,json,math,os,random,sys,time
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.join(HERE,'..','town'),os.path.join(HERE,'..','castle')]
from mathutils import Matrix,Vector as V
import part,skin,audit
from atlas import SIGNS
random.seed(12); pi=math.pi; R=random.random; F=[0,3.6,7.2]; CLEAR=3.2; GAIN=3.0
DATA=json.load(open(os.path.join(HERE,'blocks.json'))); SHELL=DATA['shell']; LAMPS=DATA['lamps']; FAST='--fast' in sys.argv
class Part(part.Part):
    """retient aussi ce qui brille de soi-meme (rouge, vert, bleu), et le scintillement (malade, secours)"""
    def __init__(s): super().__init__(); s.glow=(0,0,0); s.g=[]; s.beat=(0,0); s.b=[]
    def face(s,P,UV): super().face(P,UV); s.g+=[s.glow]*len(P); s.b+=[s.beat]*len(P)
g=Part()
def lit(v,f,beat=(0,0)):
    g.glow=v if isinstance(v,tuple) else (v,)*3; g.beat=beat; f(); g.glow=(0,0,0); g.beat=(0,0)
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
# ---- outils
def span(p,q): return tuple(map(min,p,q)),tuple(map(max,p,q))
def B(p,q,mat,no='',**o): g.box(*span(p,q),mat,no,**o)
def ball(c,r,mat,n=7,ky=1): g.lathe(c,[(r*math.sin(pi*i/5),-r*ky*math.cos(pi*i/5)) for i in range(6)],mat,n,caps=(0,0))
def wall_sign(n,wall,a,b,y0,y1,out=.03,frame='metaldark',glow=None,e=.04,beat=(0,0)):
    """image a plat sur un mur. wall : ('x' ou 'z', position, sens de la normale) ; a, b : etendue le long du mur"""
    ax,c,sg=wall; f=c+sg*out
    if frame: B(*(((c,y0-e,a-e),(f,y1+e,b+e)) if ax=='x' else ((a-e,y0-e,c),(b+e,y1+e,f))),frame)
    f+=sg*.008; q=((f,y0,b),(f,y0,a),(f,y1,a),(f,y1,b)) if ax=='x' else ((a,y0,f),(b,y0,f),(b,y1,f),(a,y1,f))
    if sg<0: q=(q[1],q[0],q[3],q[2])
    lit(glow or (0,0,0),lambda:g.sign(*q,n),beat)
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
            u=(i+.5)*L/N; y=y1-.12-.13*abs(math.sin(u*2.4)); c=P(u,y); q=.035; col=('red','yellow','green','blue')[i%4]; lit({'red':(1.3,.5,.5),'yellow':(1.3,1.1,.5),'green':(.6,1.3,.6),'blue':(.7,.9,1.5)}[col],lambda:B((c[0]-q-.03,c[1]-q,c[2]-q-.03),(c[0]+q+.03,c[1]+q,c[2]+q+.03),col))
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
import fittings; fittings.build(sys.modules[__name__] if False else globals(),DATA)
import outside
land=Part(); outside.build(land)
# ---- lumiere
import numpy as np
from mathutils.bvhtree import BVHTree
TONE=dict(neon=(.93,.98,1.0),warm=(1.0,.70,.40),sick=(1,1,1),alarm=(1,1,1)); FAR=dict(neon=9.5,sick=8.5,warm=7.5,alarm=8)
def light(p):
    T=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); D_=[]; M=10 if FAST else 20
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
        P=[p.v[i] for i in f]; n=len(P); m=sum(P,V((0,0,0)))/n; o,A,W=out[chunk(m)]; s=len(o.v); o.v+=P; o.f.append(tuple(range(s,s+n))); o.uv+=p.uv[at:at+n]; o.g+=p.g[at:at+n]; o.b+=p.b[at:at+n]; A+=[rgb[i] for i in f]; W+=[pulse[i] for i in f]; at+=n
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
        size=24.0 if k['name'].startswith('decor') else 160.0
        for r in j['meshes'][k['mesh']]['primitives']:
            at={}
            for name,i in r['attributes'].items():
                if name=='NORMAL': continue
                if name!='POSITION': at[name]=keep(i); continue
                v=j['bufferViews'][A[i]['bufferView']]; q=np.frombuffer(D[v.get('byteOffset',0):][:v['byteLength']],'<f4').reshape(-1,3); q=np.rint(q/size*32767).astype('<i2')
                at[name]=keep(i,np.c_[q,np.zeros(len(q),'<i2')].astype('<i2').tobytes(),stride=8,componentType=5122,normalized=True,min=q.min(0).tolist(),max=q.max(0).tolist())
            r['attributes']=at; r['indices']=keep(r['indices'])
        k['scale']=[size]*3
    for m in j['images']: v=dict(j['bufferViews'][m['bufferView']]); d=D[v.get('byteOffset',0):][:v['byteLength']]; v['byteOffset']=len(out); out+=d+b'\0'*(-len(d)%4); views.append(v); m['bufferView']=len(views)-1
    j.update(accessors=acc,bufferViews=views); j['buffers'][0]['byteLength']=len(out); h=json.dumps(j,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
    open(path,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(h)+len(out),len(h),0x4E4F534A)+h+struct.pack('<II',len(out),0x004E4942)+out)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
img=bpy.data.images.load(os.path.join(HERE,'atlas.png')); img.pack(); mt=bpy.data.materials.new('tower'); mt.use_nodes=True; nt=mt.node_tree; bs=nt.nodes['Principled BSDF']; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=img; tx.interpolation='Closest'; nt.links.new(tx.outputs[0],bs.inputs['Base Color'])
O=[]; total=0; dark=lambda p:([(0,0,0)]*len(p.v),[(0,0)]*len(p.v))
for n_,p,A,W in(*split(g,*light(g)),('far',land,*dark(land)),*[(n,q,*dark(q)) for n,q in outside.movers(Part)]):
    me=bpy.data.meshes.new(n_); me.from_pydata([(v.x,-v.z,v.y) for v in p.v],[],p.f); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',[c for q in p.uv for c in q])
    u2=me.uv_layers.new(name='Pouls'); u2.data.foreach_set('uv',[c for (a,b),(e,f) in zip(W,p.b) for c in(min(1,(a+e)/2),1-min(1,(b+f)/2))])
    col=me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); col.data.foreach_set('color',[v for a,b in zip(A,p.g) for v in(*(math.sqrt(min(1,(x+y)/GAIN)) for x,y in zip(a,b)),1.0)]); me.color_attributes.active_color=col
    me.materials.append(mt); me.update(); o=bpy.data.objects.new(n_,me); sc.collection.objects.link(o); O.append(o); t=sum(len(f)-2 for f in p.f); total+=t; print(n_,'triangles',t)
print('TOTAL',total)
bpy.ops.object.select_all(action='SELECT'); f=os.path.join(HERE,'tower.glb'); bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='ACTIVE'); part.pack(f); slim(f); print('GLB',os.path.getsize(f)//1024,'Ko')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'tower.blend'))
import shutil; shutil.copy(f,os.path.join(HERE,'..','..','src','assets','tower','tower.glb'))
