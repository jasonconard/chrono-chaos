"""Trois controles communs a la ville et au chateau.
settle : deux faces au meme endroit tremblent a l'ecran ; la plus petite passe devant.
ghosts : le decor qu'on traverse en marchant (affiche, sans rien changer).
phantoms : les blocs invisibles qui arretent les balles dans le vide (affiche, sans rien changer)."""
import math
from collections import defaultdict
from mathutils import Vector as V
STEP=.007
def _clip(P,Q):
    """aire commune de deux polygones convexes du plan, dans le sens direct"""
    for i in range(len(Q)):
        a,b=Q[i],Q[(i+1)%len(Q)]; out=[]; side=lambda p:(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
        for j in range(len(P)):
            p,q=P[j],P[(j+1)%len(P)]; s,t=side(p),side(q)
            if s>=0: out.append(p)
            if s*t<0: k=s/(s-t); out.append((p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k))
        P=out
        if len(P)<3: return 0
    return abs(sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P))))/2
def _clashes(p):
    """paires de groupes dont des faces se confondent"""
    planes=defaultdict(list)
    for f,q in zip(p.f,p.q):
        P=[p.v[i] for i in f]; n=V((0,0,0))
        for a,b in zip(P,P[1:]+P[:1]): n+=a.cross(b)
        if n.length<1e-8: continue
        n.normalize(); x=n.orthogonal() if max(map(abs,n))<.999 else V((0,0,1)) if abs(n.z)<.5 else V((1,0,0)); x=(x-n*x.dot(n)).normalized(); y=n.cross(x); planes[tuple(round(c,2)+0. for c in n)].append((sum(a.dot(n) for a in P)/len(P),n,P,q,x,y))
    pairs=set()
    for faces in planes.values():
        n,x,y=faces[0][1],faces[0][4],faces[0][5]; cells=defaultdict(list)
        for d,_,P,q,_,_ in faces:
            A=[(a.dot(x),a.dot(y)) for a in P]; us=[a[0] for a in A]; vs=[a[1] for a in A]; item=(d,A,q)
            for i in range(math.floor(min(us)),math.floor(max(us))+1):
                for j in range(math.floor(min(vs)),math.floor(max(vs))+1): cells[i,j,round(d*20)].append(item); cells[i,j,round(d*20)+1].append(item)
        for items in cells.values():
            for i,(d,A,q) in enumerate(items):
                for e,B,r in items[:i]:
                    if q!=r and abs(d-e)<.0035 and (min(q,r),max(q,r)) not in pairs and _clip(A,B)>2e-4: pairs.add((min(q,r),max(q,r)))
    return pairs
def settle(p,rounds=7,blocks=()):
    """blocks : ceux que le jeu dessine lui-meme, et qui ne bougent pas"""
    kept=[len(v) for v in(p.v,p.f,p.uv,p.c,p.q)]; p.base=True
    for b in blocks: p.box(b['min'],b['max'],'wood')
    p.base=False; _settle(p,rounds)
    for v,n in zip((p.v,p.f,p.uv,p.c,p.q),kept): del v[n:]
def _settle(p,rounds):
    norm={}
    for f,q in zip(p.f,p.q):
        P=[p.v[i] for i in f]; n=(P[1]-P[0]).cross(P[-1]-P[0])
        if q not in norm and n.length>1e-9: norm[q]=n.normalized()
    for turn in range(rounds):
        pairs=_clashes(p); print('faces confondues',len(pairs))
        if not pairs: return
        under=defaultdict(set)
        for a,b in pairs:
            low,high=(a,b) if (p.size[a],-a)>=(p.size[b],-b) else (b,a); under[high].add(low)
        level={}
        for q in sorted(under,key=lambda q:(-p.size[q],q)): level[q]=1+max(level.get(r,0) for r in under[q])
        for f,q in zip(p.f,p.q):
            if q in level:
                for i in f: p.v[i]=p.v[i]+norm[q]*min(4,level[q])*STEP
def ghosts(p,walk):
    """walk : les endroits ou un joueur peut se tenir (x, y, z), donnes par tools/walkable.mjs"""
    out=defaultdict(set); K=.5
    for x,y,z in walk: out[math.floor(x/K),math.floor(z/K)].add((x,y,z))
    hits=defaultdict(int); box={}
    for f in p.f:
        P=[p.v[i] for i in f]; c=sum(P,V((0,0,0)))/len(P)
        for a in [c]+[c.lerp(q,.9) for q in P]+[c.lerp(q,.45) for q in P]:
            i,j=math.floor(a.x/K),math.floor(a.z/K)
            if any(abs(a.x-x)<.17 and abs(a.z-z)<.17 and .35<a.y-y<1.6 for u in(i-1,i,i+1) for v in(j-1,j,j+1) for x,y,z in out.get((u,v),())): k=(round(a.x),round(a.y),round(a.z)); hits[k]+=1; box[k]=[(min(u,v),max(w,v)) for (u,w),v in zip(box.get(k,[(99,-99)]*3),a)]
    print('decor traversable :',len(hits),'endroits'); [print('   %4d  x %.2f a %.2f, y %.2f a %.2f, z %.2f a %.2f'%(v,*(c for r in box[k] for c in r))) for k,v in sorted(hits.items(),key=lambda e:(e[0][0],e[0][2]))]
def phantoms(p,blocks):
    """blocs invisibles qui arretent les balles la ou rien n'est dessine : on tire a travers, par tranches de 25 cm"""
    from mathutils.bvhtree import BVHTree
    T=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); print('blocs qui arretent les balles dans le vide :')
    inside=lambda o:any(all(b['min'][k]-.01<o[k]<b['max'][k]+.01 for k in range(3)) for b in blocks if not b.get('open'))
    for b in blocks:
        if not b.get('hidden') or b.get('open') or b.get('edge') or b.get('rise'): continue
        lo,hi=b['min'],b['max']; n=max(1,round((hi[1]-lo[1])/.25)); rows=[]
        for i in range(n):
            y=lo[1]+(hi[1]-lo[1])*(i+.5)/n; worst=0
            for k,a in((0,2),(2,0)):
                m=max(3,round((hi[a]-lo[a])/.1)); free=0; tried=0
                for j in range(m):
                    o=[0,y,0]; d=[0,0,0]; o[k]=lo[k]-.12; d[k]=1; o[a]=lo[a]+(hi[a]-lo[a])*(j+.5)/m; e=[c+q*(hi[k]-lo[k]+.24) for c,q in zip(o,d)]
                    if inside(o) or inside(e): continue
                    tried+=1; free+=T.ray_cast(V(o),V(d),hi[k]-lo[k]+.24)[0] is None
                worst=max(worst,free/m if tried else 0)
            rows.append(worst)
        if max(rows)>.34: print('   ',b['look'],[round(c,2) for c in lo],[round(c,2) for c in hi],'vide, de bas en haut :',' '.join('%d%%'%(100*r) for r in rows))
