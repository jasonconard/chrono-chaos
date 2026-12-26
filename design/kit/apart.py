"""Ecarte les faces qui occupent le meme plan : elles se disputent les pixels et scintillent.

Appele par bake (western.py), donc pour chaque kit. Deux morceaux a plat, de matiere ou de teinte
differente, dans le meme plan et du meme cote : le plus grand recule de 3 mm vers l'interieur. Le
detail reste devant, et la taille de l'objet ne change pas."""
import bmesh

BACK=.003; NEAR=.0008; LEAST=2e-5   # recul, meme plan (m) ; recouvrement qui compte (m2)

def _clip(poly,tri):
    for i in range(3):
        a,b=tri[i],tri[(i+1)%3]; side=lambda p:(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]); out=[]
        for k,p in enumerate(poly):
            q=poly[(k+1)%len(poly)]; sp,sq=side(p),side(q)
            if sp>=0: out.append(p)
            if sp*sq<0: t=sp/(sp-sq); out.append((p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])))
        poly=out
        if not poly: return 0
    return abs(sum(p[0]*poly[(k+1)%len(poly)][1]-p[1]*poly[(k+1)%len(poly)][0] for k,p in enumerate(poly)))/2

def _patches(bm):
    """les morceaux a plat d'une seule matiere : plan, triangles et aire"""
    uv=bm.loops.layers.uv.active; tint=(bm.loops.layers.color.active or bm.loops.layers.float_color.active) if hasattr(bm.loops.layers,'float_color') else bm.loops.layers.color.active; vt=bm.verts.layers.float_color.active or bm.verts.layers.color.active
    planes={}
    for f in bm.faces:
        if f.calc_area()<1e-8: continue
        n=f.normal; u=sum((l[uv].uv for l in f.loops),start=f.loops[0][uv].uv*0)/len(f.loops) if uv else (0,0)
        c=tuple(round(v*31) for v in (f.loops[0][tint] if tint else f.verts[0][vt] if vt else (1,1,1,1))[:3])
        planes.setdefault(tuple(round(v*50) for v in n),[]).append((f,n.dot(f.verts[0].co),(int(u[0]*16),int(u[1]*16),c)))
    for group in planes.values():
        left=set(range(len(group))); at={}
        for k,(f,_,_) in enumerate(group):
            for v in f.verts: at.setdefault(tuple(round(c*2000) for c in v.co),[]).append(k)
        found=[]
        while left:
            todo=[left.pop()]; mine=[]
            while todo:
                k=todo.pop(); mine.append(k); f,d,m=group[k]
                for v in f.verts:
                    for o in at[tuple(round(c*2000) for c in v.co)]:
                        if o in left and group[o][2]==m and abs(group[o][1]-d)<NEAR: left.discard(o); todo.append(o)
            fs=[group[k][0] for k in mine]; found.append((fs,group[mine[0]][1],group[mine[0]][2],sum(f.calc_area() for f in fs)))
        yield found

def _over(a,b,n):
    m=max(range(3),key=lambda k:abs(n[k])); u,v=((1,2),(2,0),(0,1))[m]; flat=lambda f:[(q.co[u],q.co[v]) if n[m]>0 else (q.co[v],q.co[u]) for q in f.verts]
    total=0
    for f in a:
        p=flat(f)
        for g in b:
            q=flat(g)
            if max(x for x,_ in p)<=min(x for x,_ in q) or max(x for x,_ in q)<=min(x for x,_ in p) or max(y for _,y in p)<=min(y for _,y in q) or max(y for _,y in q)<=min(y for _,y in p): continue
            total+=sum(_clip(p,[q[0],q[k],q[k+1]]) for k in range(1,len(q)-1))/abs(n[m])
            if total>LEAST: return True
    return False

def apart(objects):
    """les noms des objets retouches"""
    done=[]
    for o in objects:
        bm=bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); moves=[]
        for found in _patches(bm):
            found.sort(key=lambda p:(round(p[3],4),-min(f.index for f in p[0])))   # (a aire egale, ce qui a ete ajoute en dernier est devant)
            depth=[0]*len(found)
            for i,(fs,d,m,_) in enumerate(found):
                n=fs[0].normal.copy()
                for j in range(i):
                    if found[j][2]!=m and abs(found[j][1]-d)<NEAR and _over(fs,found[j][0],n): depth[i]=max(depth[i],depth[j]+1)
                if depth[i]: moves.append((fs,-BACK*min(3,depth[i])*n))
        for fs,by in moves:
            own=bmesh.ops.split(bm,geom=fs)['geom']
            for v in {v for f in own if isinstance(f,bmesh.types.BMFace) for v in f.verts}: v.co+=by
        if moves: bm.to_mesh(o.data); o.data.update(); done.append(o.name)
        bm.free()
    return done
