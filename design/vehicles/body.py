"""De quoi sculpter un vehicule, neuf ou abime. L'avant vers +x, z en haut, en metres.
La carrosserie est une peau tendue de tranche en tranche ; les details s'y projettent ; l'epave est la meme, tordue et brulee."""
import bpy,bmesh,math,random
from mathutils import Vector as V, noise
from mathutils.bvhtree import BVHTree
pi=math.pi
TAGS=['paint','windF','windR','windS','hood','well','second','under']
WIND=('windF','windR','windS')
def rgb(c): return tuple(((int(c[i:i+2],16)/255)+.055)/1.055 if 0 else (int(c[i:i+2],16)/255)**2.2 for i in(1,3,5))
COL=dict(black='#1b1a20',rubber='#232227',glass='#22313f',glassl='#3c566a',chrome='#c6ced6',steel='#868d98',iron='#43464f',dark='#131217',well='#17161b',white='#ebe8e0',cream='#e6d8b6',
    red='#c0303a',amber='#e8912c',lamp='#fff2c8',lampb='#d8ecff',tail='#d0282e',seat='#4a3328',seatg='#3c404c',wood='#8a5a38',woodd='#5d3b28',card='#b58c5c',cratey='#d8a83a',crateb='#2f68b8',yellow='#e6a91e',green='#1f6b52',gold='#c89a3c',plate='#f1efe6',plateb='#1f3b6e',
    soot='#16130f',ash='#4a4540',rust='#7a4324',neon='#57e6ff',neonp='#ff4fc0',straw='#c8a45c',egg='#fbf6ea',yolk='#f2a516',leather='#7a2f2c',tarp='#4f7a68',brass='#c69a4c')
GLOW={'lamp':1.6,'lampb':1.6,'tail':.7,'neon':4,'neonp':4,'amber':.5}
class Car:
    def __init__(s,wreck=False,seed=1,engine=(1.4,0,.8)):
        s.bm=bmesh.new(); s.mats=[]; s.wreck=wreck; s.q=random.Random(seed); s.seed=seed; s.engine=V(engine); s.colors={}; s.tree=None; s.fixed=set()
    def m(s,n):
        if n not in s.mats: s.mats.append(n)
        return s.mats.index(n)
    def face(s,P,mat,smooth=False):
        try: f=s.bm.faces.new([s.bm.verts.new(V(p)) for p in P])
        except ValueError: return None
        f.material_index=s.m(mat); f.smooth=smooth; return f
    def box(s,a,b,mat,top=None,bev=0):
        """`bev` : le dessus est plus etroit"""
        x0,y0,z0=a; x1,y1,z1=b; e=bev
        B=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)]; T=[(x0+e,y0+e,z1),(x1-e,y0+e,z1),(x1-e,y1-e,z1),(x0+e,y1-e,z1)]
        s.face(B[::-1],mat); s.face(T,top or mat)
        for i in range(4): j=(i+1)%4; s.face((B[i],B[j],T[j],T[i]),mat)
    def lathe(s,c,prof,mat,n=12,axis='y',cap=None,smooth=True,squash=0):
        """profil (rayon, avance le long de l'axe)"""
        c=V(c); ax='xyz'.index(axis); u,v=[(1,2),(2,0),(0,1)][ax]; R=[]
        for r,t in prof:
            ring=[]
            for k in range(n):
                p=[0,0,0]; p[ax]=t; p[u]=r*math.cos(2*pi*k/n+pi/n); p[v]=r*math.sin(2*pi*k/n+pi/n)
                if squash: p[2]=max(p[2],-squash)
                ring.append(s.bm.verts.new(c+V(p)))
            R.append(ring)
        for a,b in zip(R,R[1:]):
            for k in range(n):
                f=s.bm.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k])); f.material_index=s.m(mat); f.smooth=smooth
        for ring,flip in((R[0],True),(R[-1],False)) if cap!='' else ():
            f=s.bm.faces.new([s.bm.verts.new(v.co) for v in (ring[::-1] if flip else ring)]); f.material_index=s.m(cap or mat)
    def tube(s,P,r,mat,n=6):
        P=[V(p) for p in P]; R=[]
        for i,p in enumerate(P):
            d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); a=d.orthogonal().normalized(); b=d.cross(a)
            if R and a.dot(last)<0: a=-a; b=-b
            last=a; R.append([s.bm.verts.new(p+a*r*math.cos(2*pi*k/n)+b*r*math.sin(2*pi*k/n)) for k in range(n)])
        for a,b in zip(R,R[1:]):
            for k in range(n): f=s.bm.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k])); f.material_index=s.m(mat); f.smooth=True
        for ring in(R[0][::-1],R[-1]): f=s.bm.faces.new(ring); f.material_index=s.m(mat)
    # ---- la peau
    def skin(s,rows,tag,arches,paint,second=None,frame='paint',under='under'):
        """rows : (x, demi-largeur, bas, ceinture, demi-toit, bord du toit, sommet), de l'arriere a l'avant.
        tag(x0,x1,j) : ce qu'est la bande j (0 bas .. 5 milieu du toit). arches : (x, rayon, profondeur)"""
        s.colors.update(paint=paint,hood=paint,second=second or paint,under='black',well='well'); bm=bmesh.new(); R=[]
        for x,w,b0,b,yt,zt,r in rows:
            h=b-b0; half=[(w*.93,b0),(w,b0+h*.34),(w*.995,b0+h*.72),(w*.945,b),(yt,zt),(yt*.62,zt+(r-zt)*.8),(0,r)]
            L=[bm.verts.new((x,y,z)) for y,z in half]; Q=[bm.verts.new((x,-y,z)) for y,z in half[:-1]]+[L[-1]]; R.append((L,Q))
        for (A,Aq),(B,Bq),(a,b) in zip(R,R[1:],zip(rows,rows[1:])):
            for j in range(6):
                t=TAGS.index(tag(a[0],b[0],j))
                for P in((A[j],A[j+1],B[j+1],B[j]),(Bq[j],Bq[j+1],Aq[j+1],Aq[j])): f=bm.faces.new(P); f.material_index=t; f.smooth=True
            f=bm.faces.new((A[0],B[0],Bq[0],Aq[0])); f.material_index=TAGS.index('under')
        for (A,Aq),flip in((R[0],False),(R[-1],True)):
            ring=A[:]+Aq[-2::-1]; f=bm.faces.new(ring if flip else ring[::-1])
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); ob=s._ob(bm,'skin')
        for x,z,r,deep,w in arches:
            for sg in(-1,1):
                c=bmesh.new(); bmesh.ops.create_cone(c,cap_ends=True,segments=14,radius1=r,radius2=r,depth=deep*2); bmesh.ops.rotate(c,verts=c.verts,matrix=__import__('mathutils').Matrix.Rotation(pi/2,3,'X')); bmesh.ops.translate(c,verts=c.verts,vec=(x,sg*w,z))
                for f in c.faces: f.material_index=TAGS.index('well')
                k=s._ob(c,'cut'); mod=ob.modifiers.new('b','BOOLEAN'); mod.operation='DIFFERENCE'; mod.solver='EXACT'; mod.object=k
        dg=bpy.context.evaluated_depsgraph_get(); dg.update(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bm=bmesh.new(); bm.from_mesh(me)
        for o in list(bpy.data.objects):
            if o.name.startswith(('skin','cut')): bpy.data.objects.remove(o)
        s.tree=BVHTree.FromBMesh(bm); big=[f for f in bm.faces if len(f.verts)>4]; bmesh.ops.triangulate(bm,faces=big)
        for n in WIND:
            F=[f for f in bm.faces if f.material_index==TAGS.index(n)]
            if F:
                got=bmesh.ops.inset_region(bm,faces=F,thickness=.032,depth=0,use_even_offset=True,use_boundary=True)['faces']
                for f in got: f.material_index=TAGS.index(frame if frame in TAGS else 'second')
                bmesh.ops.translate(bm,verts=[],vec=(0,0,0)); F=[f for f in bm.faces if f.material_index==TAGS.index(n)]
        if s.wreck:
            long=[e for e in bm.edges if e.calc_length()>.42]; bmesh.ops.subdivide_edges(bm,edges=long,cuts=1,use_grid_fill=True); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
        s.rows=rows; s._merge(bm); bm.free()
    def _ob(s,bm,n):
        me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); [me.materials.append(bpy.data.materials.get(t) or bpy.data.materials.new(t)) for t in TAGS]; o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); return o
    def _merge(s,bm):
        M={v:s.bm.verts.new(v.co) for v in bm.verts}
        for f in bm.faces: n=s.bm.faces.new([M[v] for v in f.verts]); n.material_index=s.m(TAGS[f.material_index]); n.smooth=f.smooth
    # ---- poser sur la peau
    def hit(s,o,d): h=s.tree.ray_cast(V(o),V(d)); return h
    def side(s,x,z,sg,off=.006):
        h=s.hit((x,sg*3,z),(0,-sg,0)); return V((x,(h[0].y if h[0] else 0)+sg*off,z))
    def end(s,y,z,sg,off=.006):
        h=s.hit((sg*4,y,z),(-sg,0,0)); return V(((h[0].x if h[0] else 0)+sg*off,y,z))
    def top(s,x,y,off=.006): h=s.hit((x,y,4),(0,0,-1)); return V((x,y,(h[0].z if h[0] else 0)+off))
    def onside(s,P,mat,off=.006,both=True):
        """un polygone (x,z), sens inverse des aiguilles vu de la droite"""
        for sg in((-1,1) if both is True else (both,)):
            span=max(p[0] for p in P)-min(p[0] for p in P); tall=max(p[1] for p in P)-min(p[1] for p in P)
            if len(P)==4 and (span>.5 or tall>.09):   # (une grande bande suit les courbes de la tole)
                A,B,C,D=[V(p) for p in P]; n,m=max(1,round(span/.28)),2; G=[[s.side(*A.lerp(B,i/n).lerp(D.lerp(C,i/n),j/m),sg,off+.004) for i in range(n+1)] for j in range(m+1)]
                for j in range(m):
                    for i in range(n): Q=(G[j][i],G[j][i+1],G[j+1][i+1],G[j+1][i]); s.face(Q if sg<0 else Q[::-1],mat)
                continue
            Q=[s.side(x,z,sg,off) for x,z in P]; s.face(Q if sg<0 else Q[::-1],mat)
    def onend(s,P,mat,sg,off=.006):
        span=max(p[0] for p in P)-min(p[0] for p in P); edge=max(abs(p[0]) for p in P)
        if len(P)==4 and edge>.5 and span<.35:   # (pres d'un coin, la tole tourne : on l'epouse)
            A,B,C,D=[V(p) for p in P]; n,m=4,2; G=[[s.end(*A.lerp(B,i/n).lerp(D.lerp(C,i/n),j/m),sg,off) for i in range(n+1)] for j in range(m+1)]
            for j in range(m):
                for i in range(n): Q=(G[j][i],G[j][i+1],G[j+1][i+1],G[j+1][i]); s.face(Q if sg>0 else Q[::-1],mat)
            return
        Q=[s.end(y,z,sg,off) for y,z in P]; s.face(Q if sg>0 else Q[::-1],mat)
    def line(s,P,mat='dark',w=.014,off=.004,both=True):
        """un trait sur le flanc"""
        out=[]
        for a,b in zip(P,P[1:]): n=max(1,round(math.dist(a,b)/.3)); out+=[(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for k in range(n)]
        out.append(P[-1])
        for a,b in zip(out,out[1:]):
            d=V((b[0]-a[0],b[1]-a[1])).normalized()*w/2; s.onside([(a[0]+d.y,a[1]-d.x),(b[0]+d.y,b[1]-d.x),(b[0]-d.y,b[1]+d.x),(a[0]-d.y,a[1]+d.x)],mat,off,both)
    def topline(s,P,mat='dark',w=.014,off=.005):
        for a,b in zip(P,P[1:]):
            d=V((b[0]-a[0],b[1]-a[1])).normalized()*w/2; n=max(1,round(math.dist(a,b)/.35))
            for k in range(n):
                p,r=[(a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n) for t in(k,k+1)]; s.face([s.top(x,y,off) for x,y in((p[0]+d.y,p[1]-d.x),(r[0]+d.y,r[1]-d.x),(r[0]-d.y,r[1]+d.x),(p[0]-d.y,p[1]+d.x))],mat)
    def round_(s,y,z,r,sg,mat,off=.01,n=10,kx=1): s.onend([(y+r*kx*math.cos(2*pi*k/n),z+r*math.sin(2*pi*k/n)) for k in range(n)],mat,sg,off)
    def knob(s,x,z,l=.15,mat='chrome',h=.03,both=True):
        for sg in((-1,1) if both is True else (both,)):
            a=s.side(x,z,sg,0); y0,y1=sorted((a.y-sg*.01,a.y+sg*.03)); s.box((x-l/2,y0,z-h/2),(x+l/2,y1,z+h/2),mat)
    def wipers(s,x0,x1,ys,w=.42):
        """couches au pied du pare-brise"""
        for y in ys: s.tube([s.top(x0,y,.012),s.top(x0-.02,y+w*.3,.016),s.top(x1,y+w,.014)],.008,'black',4)
    def mirror(s,x,z,mat='paint',l=.1,out=.17):
        for sg in(-1,1): a=s.side(x,z,sg,0); y0,y1=sorted((a.y-sg*.02,a.y+sg*out)); s.box((x-.045,min(y0,y1),z),(x+.045,max(y0,y1),z+l),mat,bev=.01); s.box((x-.052,y0+.02*(sg>0)+.04*(sg>0),z+.015),(x-.044,y1-.02*(sg>0)-.04*(sg<0),z+l-.015),'glassl')
    def wheel(s,x,y,z,r,w,kind='steel',flat=None):
        """`kind` : steel, alloy, white (flancs blancs), spoke"""
        sg=1 if y>0 else -1; flat=s.wreck if flat is None else flat; drop=r*.72 if flat else 0
        if s.wreck: kind+='x'
        a,b=-w/2,w/2; tire=[(r*.62,a),(r*.93,a+.005),(r,a+w*.2),(r,b-w*.2),(r*.93,b-.005),(r*.62,b)]; s.lathe((x,y,z),[tire[k] for k in(0,1,2,3,5)],'rubber',13,'y',squash=drop)
        o=y+sg*(w/2); f=lambda P,m,n=11,cap=None: s.lathe((x,o,z),P if sg>0 else [(r_,-t) for r_,t in P][::-1],m,n,'y',cap=cap)
        if 'white' in kind: f([(r*.88,-.01),(r*.88,.006),(r*.64,.008)],'cream' if not s.wreck else 'ash',cap='')
        rim='chrome' if 'alloy' in kind or 'chrome' in kind else 'steel'
        if s.wreck: rim='rust'
        f([(r*.64,-.02),(r*.58,.012),(r*.50,-.035)],rim,11,'dark')
        if 'alloy' in kind:
            for k in range(5):
                t=2*pi*k/5+.3; c,d=math.cos(t),math.sin(t); n=(-d,c); P=[(x+c*q+n[0]*e,o+sg*(.004 if q>.1*r else .012),z+d*q+n[1]*e) for q,e in((r*.1,-.045),(r*.58,-.028),(r*.58,.028),(r*.1,.045))]; s.face(P[::-1] if sg>0 else P,rim)
        elif 'spoke' in kind:
            for k in range(10):
                t=2*pi*k/10; c,d=math.cos(t),math.sin(t); n=(-d,c); P=[(x+c*q+n[0]*e,o+sg*.004,z+d*q+n[1]*e) for q,e in((r*.1,-.014),(r*.58,-.011),(r*.58,.011),(r*.1,.014))]; s.face(P[::-1] if sg>0 else P,rim)
        else: f([(r*.5,-.03),(r*.42,.0),(r*.3,.012)],rim,11)
        f([(r*.2,0),(r*.17,.035),(r*.06,.05)],'chrome' if not s.wreck else 'iron',8)
    def fender(s,path,y0,y1,mat,lip=.07,crown=.045,tip=.0):
        """une aile galbee : `path` (x,z) du dessus, d'arriere en avant ; y0 contre la caisse, y1 dehors"""
        for sg in(-1,1):
            R=[]
            for i,(x,z) in enumerate(path):
                a,b=path[max(0,i-1)],path[min(len(path)-1,i+1)]; d=V((b[0]-a[0],b[1]-a[1])).normalized(); n=(-d.y,d.x); W=y1-y0
                R.append([(x+n[0]*o,sg*(y0+W*t),z+n[1]*o) for t,o in((0,0),(.35,crown),(.72,crown*.8),(.94,0),(1,-lip*.55),(.97,-lip-.03))]+[(x-n[0]*.05,sg*(y0+W*.9),z-n[1]*.05),(x-n[0]*.05,sg*y0,z-n[1]*.05)])
            L=[[s.bm.verts.new(p) for p in r] for r in R]
            for a,b in zip(L,L[1:]):
                for j in range(7): P=(a[j],b[j],b[j+1],a[j+1]); f=s.bm.faces.new(P if sg<0 else P[::-1]); f.normal_flip(); f.normal_flip(); f.material_index=s.m(mat if j<5 else 'well'); f.smooth=j<5
            for r,flip in((L[0],0),(L[-1],1)): P=r if (sg<0)==bool(flip) else r[::-1]; f=s.bm.faces.new([s.bm.verts.new(v.co) for v in P]); f.material_index=s.m(mat)
    def inside(s,x0,x1,y,floor,seats,belt,wheel_x=None,mat='seat',dash=True,left=False):
        """visible seulement par les vitres soufflees : des sieges brules, un volant"""
        if not s.wreck: return
        for x in seats:
            for a,b in((-y+.06,-.05),(.05,y-.06)): s.box((x-.22,a,floor),(x+.25,b,floor+.28),mat,bev=.02); s.box((x-.30,a,floor+.22),(x-.16,b,belt+.08),mat,bev=.03)
        if dash: s.box((x1-.25,-y+.03,belt-.25),(x1,y-.03,belt-.02),'dark')
        if wheel_x: c=V((wheel_x,(.36 if left else -.36),belt+.02)); s.tube([c+V((-.06*math.sin(t),.17*math.cos(t),.16*math.sin(t))) for t in[2*pi*k/9 for k in range(10)]],.014,'iron',5); s.tube([c,c+V((.25,0,-.12))],.02,'iron',5)
    # ---- neuf, ou en epave
    def bay(s,x0,x1,y,z,mat='iron'):
        """le moteur, quand le capot est parti"""
        if not s.wreck: return
        s.box((x0+.02,-y+.02,z-.5),(x1-.02,y-.02,z-.32),'soot'); m=(x0+x1)/2; L=x1-x0
        s.box((m-L*.28,-.2,z-.34),(m+L*.24,.2,z-.1),'iron',bev=.03); s.box((m-L*.22,-.13,z-.1),(m+L*.18,.13,z-.03),'rust',bev=.02); s.lathe((m+L*.02,-.02,z-.03),[(.13,0),(.14,.05),(.1,.08)],'steel',10,'z')
        s.tube([(m-L*.1,.18,z-.14),(m+L*.05,.33,z-.1),(m+L*.3,.25,z-.16)],.03,'rust'); s.tube([(m+L*.1,-.18,z-.12),(m+L*.25,-.35,z-.08),(m+L*.1,-y+.06,z-.14)],.025,'rubber'); s.box((m+L*.26,y-.34,z-.34),(m+L*.4,y-.12,z-.08),'black')
    def lid(s,P,hinge,angle,mat='paint',bend=.10):
        """le capot souffle, encore accroche ; P : ses coins (x,y), pris sur la peau"""
        if not s.wreck: return
        (x0,y0),(x1,y1)=P; n=5; G=[]; c=V(hinge)
        for i in range(n):
            row=[]
            for j in range(5):
                x=x0+(x1-x0)*i/(n-1); y=-y0+2*y0*j/4; y*=1+(y1/y0-1)*i/(n-1); p=s.top(x,y,0)-c; p.z+=bend*math.sin(pi*i/(n-1))*(1 if j!=2 else .3)+.04*noise.noise(V((x*3,y*3,s.seed))); ca,sa=math.cos(angle),math.sin(angle); row.append(c+V((p.x*ca-p.z*sa,p.y+.05*math.sin(angle)*i/(n-1),p.x*sa+p.z*ca)))
            G.append(row)
        for i in range(n-1):
            for j in range(4):
                q=(G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1]); d=V((0,0,.018)); s.face(q,mat); s.face([p-d for p in q[::-1]],'soot')
    def finish(s,lean=(0,0,0)):
        bm=s.bm; I=lambda n:s.mats.index(n) if n in s.mats else -9
        if s.wreck:
            G=[I(n) for n in WIND]; gone=[f for f in bm.faces if f.material_index in G]
            for f in gone:   # (des eclats tiennent encore au cadre)
                P=[v.co.copy() for v in f.verts]
                for i in range(len(P)):
                    if s.q.random()<.3: a,b=P[i],P[(i+1)%len(P)]; c=(a+b)/2+(f.calc_center_median()-(a+b)/2)*s.q.uniform(.12,.4); s.face((a,a.lerp(b,.5+.4*s.q.random()),c),'glassl')
            keep=[f for f in bm.faces if f.material_index in(I('paint'),I('second'))]; bmesh.ops.delete(bm,geom=gone,context='FACES_ONLY')
            h=[f for f in bm.faces if f.material_index==I('hood')]; bmesh.ops.delete(bm,geom=h,context='FACES_ONLY')
            z=min(r[3] for r in s.rows)-.45
            for f in [f for f in bm.faces if f.material_index in(I('paint'),I('second')) and f.calc_center_median().z>z and f.calc_area()>.002]:
                n=f.normal; s.face([v.co-n*.025 for v in reversed(f.verts)],'soot')
            E=s.engine
            for v in bm.verts:
                p=v.co; d=(p-E).length; k=max(0,1-d/2.0); n=noise.noise_vector(p*2.1+V((s.seed*7,0,0))); amp=.036+.10*k
                if p.z<.34: amp*=.2
                v.co=p+V((n.x*amp,n.y*amp*1.1,n.z*amp*.8+(.07*k*k if p.z>.6 else 0)))
                if p.z>1.1: v.co.z-=.05*max(0,1-abs(p.x+.3)/1.1)*max(0,1-abs(p.y-.2)/.8)
        bm.normal_update(); layer=bm.loops.layers.color.new('tint'); uv=bm.loops.layers.uv.new('UVMap')
        for f in bm.faces:
            name=s.mats[f.material_index]; name=s.colors.get(name,name)
            base=COL.get(name,name) if isinstance(name,str) else name
            if name in WIND: base=COL['glass']
            if s.wreck and name in('lamp','lampb','tail','amber','neon','neonp','chrome','glassl'): base={'chrome':'#6b6660','glassl':'#5b7480','lamp':'#4c4a44','lampb':'#4c4a44','tail':'#4a1c1c','amber':'#4a3218'}.get(name,'#2a2a30')
            c=V(rgb(base)); n=f.normal; ax=max(range(3),key=lambda i:abs(n[i])); u,v=[(1,2),(0,2),(0,1)][ax]
            for l in f.loops:
                p=l.vert.co; col=c.copy()
                if name in WIND: k=max(0,min(1,(p.z-.9)/.8)); col=col.lerp(V(rgb('#5f86a0')),.15+.6*k*k)
                if s.wreck and name not in('soot','dark','egg','yolk'):
                    d=(p-s.engine).length; k=1.3*math.exp(-(d/1.7)**2)+.6*noise.noise(p*1.9+V((3,s.seed,1)))+.25*noise.noise(p*5)+.36+.25*max(0,p.z-1.1); k=max(0,min(.96,k+(.25 if name in('white','steel','wood') else 0))); r=max(0,min(1,(noise.noise(p*3.1+V((9,2,s.seed)))-.08)*3.5)); col=col.lerp(V(rgb('#8a4c28')),.75*r if name not in('rubber','glassl') else 0).lerp(V(rgb('#1a1613')),k)
                else: col*=.80+.20*min(1,max(0,(p.z-.15)/.55))   # (l'ombre du bas)
                l[layer]=(*[max(0,x)**(1/2.2) for x in col],1); l[uv].uv=(p[u]/2,p[v]/2)
        T=sum(len(f.verts)-2 for f in bm.faces); me=bpy.data.meshes.new('car'); glow={i:GLOW[n] for i,n in enumerate(s.mats) if n in GLOW and not s.wreck}; shiny={i for i,n in enumerate(s.mats) if s.colors.get(n,n) in('chrome','glass','glassl')+WIND}
        for f in bm.faces: f.material_index=(1+[1.6,.7,4,.5].index(glow[f.material_index])) if f.material_index in glow else 5 if f.material_index in shiny and not s.wreck else 0
        bm.to_mesh(me); bm.free(); ob=bpy.data.objects.new('car',me); bpy.context.scene.collection.objects.link(ob); ob.rotation_euler=lean; [me.materials.append(m) for m in looks()]; ob['tris']=T; return ob
def looks():
    got=bpy.data.materials.get('grain')
    if got: return [bpy.data.materials[n] for n in('grain','g0','g1','g2','g3','shine')]
    q=random.Random(5); im=bpy.data.images.new('grain',64,64); px=[]
    for _ in range(64*64): k=.90+.10*q.random(); px+=[k,k,k,1]
    im.pixels=px; out=[]
    for n,e,rough in(('grain',0,.75),('g0',1.6,.5),('g1',.7,.5),('g2',4,.5),('g3',.5,.5),('shine',0,.22)):
        m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=next(x for x in N if x.type=='BSDF_PRINCIPLED'); t=N.new('ShaderNodeTexImage'); t.image=im; t.interpolation='Closest'; a=N.new('ShaderNodeVertexColor'); a.layer_name='tint'; x=N.new('ShaderNodeMixRGB'); x.blend_type='MULTIPLY'; x.inputs[0].default_value=1
        L.new(a.outputs[0],x.inputs[1]); L.new(t.outputs[0],x.inputs[2]); L.new(x.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
        if e: L.new(x.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=e
        out.append(m)
    return out
