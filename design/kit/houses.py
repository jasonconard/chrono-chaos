"""Les huit batiments de Trou-les-Mouches, chacun seul, pour l'editeur de cartes : src/assets/kit/western-houses.glb.

Lance par tools/houses.mjs, qui donne les blocs de chaque batiment (src/app/craft/house-list.ts) :
    Blender -b --factory-startup -P design/kit/houses.py -- houses.json sortie.glb sortie.json
Le dessin est celui de la ville : town.py est relu jusqu'a son export, sans la planche des voleurs. Les objets du kit
(pieces.mjs) en sortent, avec leur place ; ce que le jeu dessinait lui-meme (planchers, comptoir, foin) y entre.
Une piece par etage, coupee a 3 m : la vue de haut n'en montre pas plus ; puis une par mur, pour baisser ceux qui genent.
Son repere : le milieu de l'emprise, au sol. Le jeu a z vers le sud, Blender vers le haut : (x, y, z) devient (x, -z, y)."""
import json,math,os,sys
from collections import Counter
import bpy
HERE=os.path.dirname(os.path.abspath(__file__)); TOWN=os.path.join(HERE,'..','town','town.py')
SPEC,OUT,LIST=[os.path.abspath(p) for p in sys.argv[sys.argv.index('--')+1:][:3]]
sys.path[:0]=[os.path.join(HERE,'..','town'),os.path.join(HERE,'..','planet')]
import kit
from mathutils import Matrix,Vector as V
S=json.load(open(SPEC)); SOLO=set(S['pieces']); HOUSES=S['houses']
# ---- la ville, et ce qui y est pose
PUT=[]; put=kit.put
def seen(g,id,x,y,z,turn=0,k=1,tip=0,roll=0,**more):
    top,m=kit.DEEP[0]==0,len(g.f); put(g,id,x,y,z,turn,k,tip,roll,**more)
    if top: PUT.append((m,len(g.f),id,x,y,z,turn,k))
kit.put=seen
# (moins fin que dans la ville : on peut poser vingt batiments. Balustres et colonnes d'un tour plus simple, tiges sans bouts,
# baguettes d'un seul tenant sur 4 m, un denticule sur deux)
import part
lathe,bar,quad=part.Part.lathe,part.Part.bar,part.Part.quad
def turned(s,c,prof,mat,n=8,axis='y',caps=(1,1),cap=None):
    if caps==(0,0) and n==4 and len(prof)==5: prof=[(prof[0][0]*1.5,0),(prof[0][0]*1.1,prof[4][1])]
    if caps==(0,0) and n==8 and len(prof)==9: n,prof=6,prof[::2]
    if n==7 and len(prof)>=5 and not kit.DEEP[0]: n=5
    lathe(s,c,prof,mat,n,axis,caps,cap)
def stem(s,a,b,r,mat,n=4):
    if r>.06 or kit.DEEP[0]: return bar(s,a,b,r,mat,n)
    n=3 if r<.036 else n; bar(s,a,b,r*(1.2 if n==3 else 1),mat,n); k=len(s.f)-2; v=len(s.v)-2*n
    for q in(s.f,s.q,s.size,s.k): del q[k:]
    for q in(s.v,s.uv,s.c,s.g,s.w): del q[v:]
def strip(s,a,b,c,d,mat,stretch=2.0,rot=False):
    w,h=(V(b)-V(a)).length,(V(d)-V(a)).length; quad(s,a,b,c,d,mat,max(stretch,4) if min(w,h)<.45 and not kit.DEEP[0] else stretch,rot)
part.Part.lathe,part.Part.bar,part.Part.quad=turned,stem,strip
src=open(TOWN).read().split('import bibliotheque')[0]
# (sans la planche, ni la cloture de la ville et la voie ferree, qui longent le barbier et la grange)
for old,new in(('buildings.build(g)','buildings.build(g,plank=False)'),('outskirts.fence(g); ',''),('for i in range(29): z=-4.8','for i in(): z=-4.8')): assert old in src; src=src.replace(old,new)
import buildings
K=buildings.Kit; rail,arch,cornice=K.rail,K.arch,K.cornice
def rail_(s,x0,x1,y,z,mat='trim',tint=None,h=.85,gap=.24,fat=.035): rail(s,x0,x1,y,z,mat,tint,h,gap*1.3,fat*1.1)
def arch_(s,x,y,r0,r1,z0,z1,mat,n=8,a0=0,a1=180,ky=1): arch(s,x,y,r0,r1,z0,z1,mat,max(6,round(n*.7)),a0,a1,ky)
def cornice_(s,x0,x1,y,mat='trim',tint=None,k=1.0,step=0,brk=None,ends=.0,dent=0): cornice(s,x0,x1,y,mat,tint,k,step*1.25,brk,ends,dent*2)
K.rail,K.arch,K.cornice=rail_,arch_,cornice_
town=dict(__file__=TOWN,__name__='town'); exec(compile(src,TOWN,'exec'),town); g=town['g']
import audit
from mathutils.bvhtree import BVHTree
# (tendues d'un batiment a l'autre, ou peintes par terre)
STREET={'fanions','ornieres','empreintes','kiosque','wagon','fosse','pierre','ecriteau'}
def rect(h,more=0):
    (x0,z0),w,d=h['corner'],h['w'],h['d']; return x0-more,x0+w+more,z0-more,z0+d+more
def within(h,x,z,more=0): x0,x1,z0,z1=rect(h,more); return x0<=x<=x1 and z0<=z<=z1
owner=[None]*len(g.f); start=0; things={h['id']:[] for h in HOUSES}
for f,face in enumerate(g.f):
    P=[g.v[i] for i in face]; c=sum(P,V((0,0,0)))/len(P)
    # (un auvent, une potence et son foin depassent, plus haut qu'une tete)
    owner[f]=next((h['id'] for h in HOUSES if within(h,c.x,c.z,.02) or c.y>2.9 and within(h,c.x,c.z,1.2)),None)
for m,n,id,x,y,z,turn,k in PUT:
    h=next((h['id'] for h in HOUSES if within(h,x,z)),None) if id not in STREET else None
    if h and id in SOLO: things[h].append(dict(piece=id,x=round(x,2),y=round(y,2),z=round(z,2),turn=round(turn)%360,scale=round(k,2))); h=None
    owner[m:n]=[h]*(n-m)
# ---- les blocs que le jeu dessinait
MATTER=dict(plank='wood',stone='stone',hay='straw',siding='clap',sand='dirtwood',rock='rock')
AX=dict(x=(1,2,0),y=(0,2,1),z=(0,1,2))
def stairs(h):
    """ses escaliers ; plus haut que le dernier etage, une pente est celle d'un toit ou d'un fronton"""
    return [r for r in h['blocks'] if r.get('rise') and r['min'][1]<3.8*(h['levels']-1)+1]
def bare(b,axis,high,blocks):
    """les rectangles visibles d'une face : ce qu'aucun autre bloc ne touche"""
    u,v,n=AX[axis]; at=(b['max'] if high else b['min'])[n]; lo,hi=(b['min'][u],b['min'][v]),(b['max'][u],b['max'][v]); R=[]
    for o in blocks:
        if o is b or o.get('open') or o.get('rise') or not(o['min'][n]-1e-6<(at+.02 if high else at-.02)<o['max'][n]+1e-6): continue
        q=max(lo[0],o['min'][u]),max(lo[1],o['min'][v]),min(hi[0],o['max'][u]),min(hi[1],o['max'][v])
        if q[2]-q[0]>1e-6 and q[3]-q[1]>1e-6: R.append(q)
    A=sorted({lo[0],hi[0],*(q[0] for q in R),*(q[2] for q in R)}); out=[]
    for a,c in zip(A,A[1:]):
        B=sorted({lo[1],hi[1],*(e for q in R if q[0]<c-1e-6 and q[2]>a+1e-6 for e in(q[1],q[3]))}); run=None
        for p,r in zip(B,B[1:]):
            if any(q[0]<c-1e-6 and q[2]>a+1e-6 and q[1]<r-1e-6 and q[3]>p+1e-6 for q in R): run=None; continue
            if run: run[3]=r
            else: run=[a,p,c,r]; out.append(run)
    # (deux bandes voisines de meme hauteur n'en font qu'une)
    wide=[]
    for q in out:
        same=next((w for w in wide if abs(w[2]-q[0])<1e-6 and abs(w[1]-q[1])<1e-6 and abs(w[3]-q[3])<1e-6),None)
        if same: same[2]=q[2]
        else: wide.append(q)
    return at,wide
def solid(p,h):
    k=buildings.Kit(p); p.base=True
    for b in h['blocks']:
        if b.get('hidden'): continue
        mat=MATTER[b['look']]
        for axis in'xyz':
            for high in(0,1):
                # (le dessous d'un plancher touche la terre, ou le plafond d'en dessous)
                if axis=='y' and not high and(b['min'][1]<.3 or abs(b['min'][1]-3.4)<.01): continue
                at,R=bare(b,axis,high,h['blocks'])
                for a,c,d,e in R:
                    if axis=='y': k.plane([(a,-e),(d,-e),(d,-c),(a,-c)][::1 if high else -1],lambda u,v:(u,at,-v),mat)
                    elif axis=='z': k.plane([(a,c),(d,c),(d,e),(a,e)][::1 if high else -1],lambda u,v:(u,v,at),mat)
                    else: k.plane([(-e,a),(-c,a),(-c,d),(-e,d)][::1 if high else -1],lambda u,v:(at,v,-u),mat)
    p.base=False
# ---- ce que personne ne peut voir : le dos d'une moulure, deux boites collees
DOME=[(math.sqrt((i+.5)/40),i*2.39996) for i in range(40)]; CLOSE=.4
def shown(p):
    """les faces d'ou un regard peut sortir : un rayon va plus loin que 40 cm"""
    T=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); keep=[]
    for f in p.f:
        P=[p.v[i] for i in f]; n=normal([(q,0) for q in P]); c=sum(P,V((0,0,0)))/len(P)
        if n.length<.5: keep.append(False); continue
        x=n.orthogonal().normalized(); y=n.cross(x); D=[(x*math.cos(t)+y*math.sin(t))*r+n*math.sqrt(1-r*r) for r,t in DOME]
        keep.append(any(T.ray_cast(o+n*.004,d,CLOSE)[0] is None for o in[c]+[c.lerp(q,.45) for q in P]+[c.lerp(q,.9) for q in P] for d in D))
    return keep
# ---- couper une face
def cut(P,side):
    """un polygone de (point, uv) separe en deux par une fonction du point"""
    out=([],[]); D=[side(p) for p,_ in P]
    for i in range(len(P)):
        (p,s),(q,t),a,b=P[i],P[(i+1)%len(P)],D[i],D[(i+1)%len(P)]
        for w,sg in((0,1),(1,-1)):
            if sg*a<=1e-6: out[w].append((p,s))
        if a*b<0 and min(abs(a),abs(b))>1e-6: f=a/(a-b); e=(p.lerp(q,f),(s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f)); out[0].append(e); out[1].append(e)
    size=lambda A:len(A)>2 and sum(((b[0]-A[0][0]).cross(c[0]-A[0][0]) for b,c in zip(A[1:],A[2:])),V((0,0,0))).length>2e-6
    return [A if size(A) else [] for A in out]
MOST=1.52; THIN=.45
def tiles(P,most=MOST):
    """des morceaux d'un metre : la lumiere se calcule a chaque coin. Une baguette n'en demande pas tant"""
    if len(P)==4:
        a,b,c,d=P; w=max((b[0]-a[0]).length,(c[0]-d[0]).length); h=max((d[0]-a[0]).length,(c[0]-b[0]).length)
        nu,nv=[max(1,math.ceil(l/(most if o>THIN else 4.1))) for l,o in((w,h),(h,w))]
        mix=lambda p,q,t:(p[0].lerp(q[0],t),(p[1][0]+(q[1][0]-p[1][0])*t,p[1][1]+(q[1][1]-p[1][1])*t)); at=lambda i,j:mix(mix(a,b,i/nu),mix(d,c,i/nu),j/nv)
        return [[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)] for i in range(nu) for j in range(nv)] if nu*nv>1 else [P]
    out=[P]
    for k in range(3):
        L=[p[k] for p,_ in P]; n=math.ceil((max(L)-min(L))/most)
        for i in range(1,n):
            e=min(L)+(max(L)-min(L))*i/n; out=[q for A in out for q in cut(A,lambda p:p[k]-e) if q]
    return out
# ---- les pieces : un etage, puis un mur
VIEW,UP=3.0,3.8
def normal(P):
    n=V((0,0,0))
    for (a,_),(b,_) in zip(P,P[1:]+P[:1]): n+=a.cross(b)
    return n.normalized()
def group(h,level,P):
    """le mur dont cette face fait partie ; rien : ni l'un ni l'autre"""
    c=sum((p for p,_ in P),V((0,0,0)))/len(P); n=normal(P); near=[]
    if any(r['min'][0]-.12<c.x<r['max'][0]+.12 and r['min'][2]-.12<c.z<r['max'][2]+.12 and c.y<r['max'][1]+1.1 for r in stairs(h)): return ''
    if c.y<.45 and abs(n.y)>.9: return ''
    for w in h['walls']:
        if w['level']!=level: continue
        (x0,z0),(x1,z1),E=w['min'],w['max'],.14
        far=dict(n=c.z-z1,s=z0-c.z,w=c.x-x1,e=x0-c.x).get(w['side'])
        if far is None:
            if x0-E<c.x<x1+E and z0-E<c.z<z1+E: return w['side']
        elif far<E: near.append((-(abs(n.z) if w['side'] in'ns' else abs(n.x)),far,w['side']))
    return min(near)[2] if near else ''
def slope(r,x):
    """la hauteur des marches ; dans la ville, un escalier va toujours d'est en ouest"""
    t=(x-r['min'][0])/(r['max'][0]-r['min'][0]); return r['min'][1]+(r['max'][1]-r['min'][1])*(t if r['rise']=='x+' else 1-t)
def pieces(h,p):
    out={}; keep=shown(p); ramps=stairs(h); tops=[l*UP+VIEW for l in range(h['levels'])]
    for f,ok in zip(p.f,keep):
        if not ok: continue
        P=[(p.v[i],p.uv[i]) for i in f]; m=sum((q for q,_ in P),V((0,0,0)))/len(P)
        # (un escalier reste entier : on ne voit pas dans ses marches)
        steps=any(r['min'][0]-.1<m.x<r['max'][0]+.1 and r['min'][2]-.1<m.z<r['max'][2]+.1 and m.y<min(UP-.01,slope(r,m.x)+1.1) for r in ramps)
        rest,parts=P,[]
        for l,y in enumerate(tops):
            if steps: parts.append((0,rest)); rest=[]; break
            low,rest=cut(rest,lambda q:q.y-y) if rest else([],[]); low and parts.append((l,low))
        if rest: parts.append((None,rest))
        for l,A in parts:
            # (la lumiere d'un toit ou d'un plafond ne varie guere)
            for T in tiles(A,2.04 if l is None or normal(A).y<-.9 else MOST): name=f"{h['id']}.top" if l is None else f"{h['id']}.{l}{group(h,l,T)}"; out.setdefault(name,[]).append((T,p.c[f[0]]))
    return out
lin=lambda h:[((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in(int(h[i:i+2],16)/255 for i in(0,2,4))]
bpy.ops.wm.read_factory_settings(use_empty=True); mt=bpy.data.materials.new('planche'); told={}
for h in HOUSES:
    p=part.Part(); solid(p,h); old={}
    for f,face in enumerate(g.f):
        if owner[f]!=h['id']: continue
        n=len(p.v); p.v+=[g.v[i].copy() for i in face]; p.uv+=[g.uv[i] for i in face]; p.c+=[g.c[i] for i in face]; p.f.append(tuple(range(n,n+len(face)))); q=old.get(g.q[f])
        if q is None: q=old[g.q[f]]=len(p.size); p.size.append(g.size[g.q[f]])
        p.q.append(q)
    print(h['id'],sum(len(f)-2 for f in p.f),'triangles, dont',sum(len(f)-2 for f,k in zip(p.f,shown(p)) if not k),'caches'); audit._settle(p,7); (x0,z0),count=h['corner'],0; mx,mz=x0+h['w']/2,z0+h['d']/2; told[h['id']]={}
    for name,F in sorted(pieces(h,p).items()):
        # (un point commun a deux faces ne s'ecrit qu'une fois, si la matiere s'y suit)
        known={}; at=lambda q:known.setdefault(tuple(round(v,4) for v in(q.x-mx,mz-q.z,q.y)),len(known))
        # (une face dont deux coins se confondent se perd a l'export)
        F=[([q for q,r in zip(T,T[-1:]+T[:-1]) if at(q[0])!=at(r[0])],c) for T,c in F]; F=[(T,c) for T,c in F if len(T)>2]
        # (deux boites collees : leurs faces, dos a dos, ne se voient pas ; l'export en garderait une)
        met=Counter(frozenset(at(q) for q,_ in T) for T,_ in F); F=[(T,c) for T,c in F if met[frozenset(at(q) for q,_ in T)]==1]
        faces=[tuple(at(q) for q,_ in T) for T,_ in F]; pts=list(known)
        me=bpy.data.meshes.new(name); me.from_pydata(pts,[],faces); me.uv_layers.new(name='UVMap').data.foreach_set('uv',[c for T,_ in F for _,uv in T for c in uv])
        col=me.color_attributes.new('Col','BYTE_COLOR','CORNER'); T_={c:lin(c) for _,c in F}; col.data.foreach_set('color',[v for T,c in F for _ in T for v in(*T_[c],1.0)]); me.color_attributes.active_color=col
        me.materials.append(mt); me.update(); bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,me)); told[h['id']][name]=sum(len(T)-2 for T,_ in F)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_image_format='NONE',export_animations=False,export_vertex_color='ACTIVE',export_yup=True); part.pack(OUT)
json.dump(dict(things=things,triangles=told),open(LIST,'w')); print('MAISONS',{k:(sum(v.values()),len(v)) for k,v in told.items()},os.path.getsize(OUT)//1024,'Ko')
