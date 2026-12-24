"""Le relief de la Planete K : une seule surface erodee, tiree des blocs de sable et de roche de src/app/sim/planet.ts.
On remplit une grille avec le volume exact des blocs, on la floute (les aretes s'arrondissent, le sable s'accumule au pied des roches, les faces planes ne bougent pas),
on y creuse des strates et des bosses (10 cm au plus la ou l'on passe), puis on en tire une peau (« surface nets »), allegee ensuite par Blender.
Vaisseau et bunker comptent comme pleins : leur sol et leurs murs sont dessines par ship.py et bunker.py."""
import math
from collections import Counter
import numpy as np, bpy
from mathutils import Vector as V
STEP=np.array((.32,.2,.32)); LO=np.array((-48.,-4.2,-30.4)); HI=np.array((48.,10.2,30.4))
# les creux batis : la peau y est dessinee a part (x0,x1,y0,y1,z0,z1)
SHIP=(-44,-28,0,3.8,-12,10); BUNKER=(28,44,0,3.6,-11,10); CELLAR=(29.4,40.6,-3,-.4,-1,8); TUNNEL=(29.8,32.6,-3,-.4,8,14); STEPS=(35.6,40.6,-3,0,-.8,1.2); GANG=(-28,-21.5,0,3.8,-11.8,-9.4)
BUILT=(SHIP,BUNKER,CELLAR,TUNNEL,STEPS)
_rng=np.random.default_rng(3); LAT=_rng.random((64,64,64)).astype('f4')
def noise(x,y,z,s):
    """bruit doux de 0 a 1, de maille s"""
    q=[np.asarray(a,'f4')/s for a in(x,y,z)]; i=[np.floor(a).astype('i4') for a in q]; f=[a-b for a,b in zip(q,i)]; f=[a*a*(3-2*a) for a in f]; g=lambda a,b,c:LAT[(i[0]+a)&63,(i[1]+b)&63,(i[2]+c)&63]; m=lambda a,b,t:a+(b-a)*t
    return m(m(m(g(0,0,0),g(1,0,0),f[0]),m(g(0,1,0),g(1,1,0),f[0]),f[1]),m(m(g(0,0,1),g(1,0,1),f[0]),m(g(0,1,1),g(1,1,1),f[0]),f[1]),f[2])
def _axis(k,lo,hi): c=LO[k]+STEP[k]*np.arange(int((HI[k]-LO[k])/STEP[k])+1); return np.clip((np.minimum(hi,c+STEP[k]/2)-np.maximum(lo,c-STEP[k]/2))/STEP[k],0,1).astype('f4'),c
def _fill(F,lo,hi,rise=None):
    """ajoute la part de chaque maille que ce volume occupe"""
    X,cx=_axis(0,lo[0],hi[0]); Y,cy=_axis(1,lo[1],hi[1]); Z,cz=_axis(2,lo[2],hi[2])
    if not rise: a,b,c=(np.nonzero(q)[0] for q in(X,Y,Z)); s=np.ix_(range(a[0],a[-1]+1),range(b[0],b[-1]+1),range(c[0],c[-1]+1)); F[s]+=X[a[0]:a[-1]+1,None,None]*Y[None,b[0]:b[-1]+1,None]*Z[None,None,c[0]:c[-1]+1]; return
    k=0 if rise[0]=='x' else 2; c=cx if k==0 else cz; t=np.clip((c-lo[k])/(hi[k]-lo[k]),0,1); t=t if rise[1]=='+' else 1-t; top=lo[1]+(hi[1]-lo[1])*t
    part=np.clip((np.minimum(top[:,None],cy[None]+STEP[1]/2)-np.maximum(lo[1],cy[None]-STEP[1]/2))/STEP[1],0,1).astype('f4')
    F+=(X[:,None,None]*part[:,:,None]*Z[None,None,:]) if k==0 else (X[:,None,None]*part.T[None]*Z[None,None,:])
def _blur(F,sigma):
    for k in range(3):
        s=sigma/STEP[k]; r=int(math.ceil(3*s)); w=np.exp(-.5*(np.arange(-r,r+1)/s)**2); w=(w/w.sum()).astype('f4'); P=np.pad(F,[(r,r) if q==k else (0,0) for q in range(3)],mode='edge'); out=np.zeros_like(F)
        for i,a in enumerate(w): sl=[slice(None)]*3; sl[k]=slice(i,i+F.shape[k]); out+=a*P[tuple(sl)]
        F=out
    return F
def _nets(F):
    """la peau F = 0,5, un sommet par maille traversee"""
    S=F>.5; n=np.array(F.shape); idx=-np.ones(n-1,'i4'); pos=np.zeros((*(n-1),3),'f4'); num=np.zeros(n-1,'f4')
    for k in range(3):
        for a in(0,1):
            for b in(0,1):
                o=[k,(k+1)%3,(k+2)%3]; s0=[None]*3; s1=[None]*3
                s0[o[0]]=slice(0,-1); s1[o[0]]=slice(1,None)
                for ax,d in((o[1],a),(o[2],b)): s0[ax]=s1[ax]=slice(d,n[ax]-1+d)
                f0,f1=F[tuple(s0)],F[tuple(s1)]; m=S[tuple(s0)]!=S[tuple(s1)]; t=np.where(m,(.5-f0)/np.where(m,f1-f0,1),0); num+=m; pos[...,o[0]]+=t; pos[...,o[1]]+=a*m; pos[...,o[2]]+=b*m
    on=num>0; idx[on]=np.arange(on.sum()); g=np.stack(np.nonzero(on),1); P=LO+(g+pos[on]/num[on][:,None])*STEP; Q=[]
    for k in range(3):
        a,b=(k+1)%3,(k+2)%3; s0=[slice(None)]*3; s1=[slice(None)]*3; s0[k]=slice(0,-1); s1[k]=slice(1,None); m=S[tuple(s0)]!=S[tuple(s1)]; e=np.stack(np.nonzero(m),1); ok=(e[:,a]>0)&(e[:,b]>0)&(e[:,a]<n[a]-1)&(e[:,b]<n[b]-1); e=e[ok]; up=S[tuple(e.T)]
        def at(da,db): q=e.copy(); q[:,a]-=da; q[:,b]-=db; return idx[tuple(q.T)]
        c=np.stack((at(1,1),at(0,1),at(0,0),at(1,0)),1); c[~up]=c[~up][:,::-1]; Q.append(c)
    return P,np.concatenate(Q)
def grown(b):
    """les blocs du bord continuent dehors"""
    lo,hi=list(b['min']),list(b['max'])
    for k,m in((0,45),(2,27.5)):
        if lo[k]<=-m+.01: lo[k]-=5
        if hi[k]>=m-.01: hi[k]+=5
    return lo,hi
def inside(p,b,m=0): return b[0]-m<p[0]<b[1]+m and b[2]-m<p[1]<b[3]+m and b[4]-m<p[2]<b[5]+m
def build(blocks,keep=36000):
    """rend (sommets, triangles) en coordonnees du jeu, et de quoi habiller un point : field(P)"""
    shape=tuple(int((HI[k]-LO[k])/STEP[k])+1 for k in range(3)); F=np.zeros(shape,'f4')
    for b in blocks:
        if b.get('edge') or b['look'] not in('sand','rock'): continue
        if b['min'][1]<=-4+.01: _fill(F,[-60,-9,-60],[60,-3,60]); continue
        _fill(F,*grown(b),b.get('rise'))
    for x0,x1,y0,y1,z0,z1 in BUILT: _fill(F,(x0,y0,z0),(x1,y1,z1))
    _fill(F,(GANG[0],0,GANG[4]),(GANG[1],3.8,GANG[5]),'x-'); F=np.clip(_blur(np.clip(F,0,1),.25),0,1)
    X,Y,Z=np.meshgrid(*(LO[k]+STEP[k]*np.arange(shape[k]) for k in range(3)),indexing='ij'); gx,gy,gz=np.gradient(F,*STEP); L=np.sqrt(gx*gx+gy*gy+gz*gz)+1e-6; side=np.sqrt(gx*gx+gz*gz)/L; up=-gy/L; near=(F>.02)&(F<.98)
    # strates : des bancs qui avancent et reculent selon la hauteur ; puis des bosses ; plus fort la ou personne ne va
    y=Y+.5*noise(X,0*Y,Z,7); band=np.sin(y*5.1)+.6*np.sin(y*11.3+2); free=1+2.2*np.clip((Y-6.4)/.8,0,1)+1.2*np.clip((np.abs(X)-45.6)/1.5,0,1)+1.2*np.clip((np.abs(Z)-28)/1.5,0,1)
    d=side*(.045*band+.13*(noise(X,Y*.6,Z,1.1)-.5)+.09*(noise(X+9,Y,Z,.5)-.5))*free+(1-side)*(.07*(noise(X,Y,Z,2.6)-.5)+.03*np.sin(X*1.1+Z*2.3+2.5*noise(X,Y,Z,6)))
    # le sable monte au pied de ce qui depasse
    wide=_blur(F,.55); d+=np.where(up>.5,np.clip(wide-.5,0,.25)*.35,0)
    F=np.where(near,F+np.clip(d,-.12*free,.12*free)*1.59,F); P,Q=_nets(F)
    # on enleve ce qui appartient aux batiments : la peau est a eux si le plein, juste derriere, est a eux
    C=P[Q].mean(1); n=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-9; B=C-n*.22; gone=np.zeros(len(Q),bool)
    for x0,x1,y0,y1,z0,z1 in BUILT: gone|=(B[:,0]>x0)&(B[:,0]<x1)&(B[:,1]>y0-.02)&(B[:,1]<y1+(.3 if y1>0 else .02))&(B[:,2]>z0)&(B[:,2]<z1)
    s=(B[:,0]-GANG[0])/(GANG[1]-GANG[0]); gone|=(s>0)&(s<1)&(B[:,2]>GANG[4])&(B[:,2]<GANG[5])&(B[:,1]>.1)&(B[:,1]<3.8*(1-s)+.1)
    out=(np.abs(C[:,0])>47.4)|(np.abs(C[:,2])>30)|(C[:,1]<-3.6); Q=Q[~(gone|out)]
    used=np.unique(Q); re=-np.ones(len(P),'i4'); re[used]=np.arange(len(used)); P,Q=P[used],re[Q]
    me=bpy.data.meshes.new('relief'); me.from_pydata([(p[0],-p[2],p[1]) for p in P],[],Q.tolist()); o=bpy.data.objects.new('relief',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,keep/(2*len(Q))); m.use_collapse_triangulate=True
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P=[V((v.co.x,v.co.z,-v.co.y)) for v in ev.vertices]; T=_twins([tuple(p.vertices) for p in ev.polygons]); print('relief',2*len(Q),'->',len(T),'triangles'); bpy.data.objects.remove(o); return [hold(p,blocks) for p in P],T
def _twins(T):
    """sans les triangles dos a dos sur les memes sommets : la decimation en laisse un, plat, que Blender juge invalide a l'export ; la surface reste fermee"""
    n=Counter(map(frozenset,T)); return [t for t in T if n[frozenset(t)]==1]
def hold(p,blocks,most=.13):
    """ramene un sommet a 13 cm de ce qui arrete vraiment les pas et les balles, la ou l'on va"""
    if abs(p[0])>44.8 or abs(p[2])>27.3 or p[1]>5.9 or any(b['min'][0]-.4<p[0]<b['max'][0]+.4 and b['min'][2]-.4<p[2]<b['max'][2]+.4 and b['min'][1]-.3<p[1]<b['max'][1]+.3 for b in blocks if b.get('rise')) or any(inside(p,b,.4) for b in(*BUILT,GANG)): return p
    S=[b for b in blocks if not b.get('rise') and not b.get('edge') and b['look'] in('sand','rock') and all(b['min'][k]-1<p[k]<b['max'][k]+1 for k in range(3))]; into=lambda q:any(all(b['min'][k]+1e-4<q[k]<b['max'][k]-1e-4 for k in range(3)) for b in S)
    if not into(p):
        near=[V([min(max(p[k],b['min'][k]),b['max'][k]) for k in range(3)]) for b in S]; q=min(near,key=lambda q:(q-p).length,default=p); d=(p-q).length; return p if d<=most else q+(p-q)*(most/d)
    out=[]
    for b in S:
        if all(b['min'][k]<p[k]<b['max'][k] for k in range(3)):
            for k in range(3):
                for c,s in((b['min'][k],-1),(b['max'][k],1)):
                    q=V(p); q[k]=c+s*.02
                    if not into(q): out.append((abs(p[k]-c),k,c-s*most))
    if out:
        d,k,c=min(out)
        if most<d<.6: p=V(p); p[k]=c
    return p
def far(blocks,mesa_seed=5):
    """les dunes et les mesas du lointain : on n'y va jamais. Rend (sommets, triangles)"""
    P,T=[],[]; line=lambda m:[-150,-122,-100,-82,-68,-58,-51.5]+[-m-2.2+0.0]+[-m-.2]; ex,ez=46.9,29.5
    xs=[-150,-124,-102,-86,-73,-63,-56,-51,-ex]+sorted([v for v in np.linspace(-ex,ex,33)[1:-1] if abs(v+28)>1 and abs(v-26)>1]+[-28.15,-27.85,25.85,26.15])+[ex,51,56,63,73,86,102,124,150]; zs=[-150,-124,-102,-84,-68,-56,-47,-39,-34,-ez]+sorted([v for v in np.linspace(-ez,ez,21)[1:-1] if abs(v-23.5)>1]+[23.35,23.65])+[ez,34,39,47,56,68,84,102,124,150]
    def edge(x,z):   # la hauteur du bord de la carte, vue d'ici
        if abs(z)<=ez+.1 and abs(x)>=ex-.1: return 0 if z<23.5 else 6
        return (2.6 if -28<x<26 else 0) if z<0 else 6
    def high(x,z):
        out=max(abs(x)-ex,abs(z)-ez,0); k=min(1,out/26); e=edge(max(-ex,min(ex,x)),max(-ez,min(ez,z))); n=float(noise(x,0,z,23))*.65+float(noise(x+50,0,z,9))*.35; dune=9*max(0,n-.42)+1.6*abs(math.sin(x*.05+z*.09+3*n)); return e*(1-k)+dune*min(1,out/12)-.12*(out<.01)-(.0 if out else .1)
    ix={}
    for i,x in enumerate(xs):
        for j,z in enumerate(zs): ix[i,j]=len(P); P.append(V((x,high(x,z),z)))
    for i in range(len(xs)-1):
        for j in range(len(zs)-1):
            cx,cz=(xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2
            if abs(cx)<ex-.01 and abs(cz)<ez-.01: continue
            a,b,c,d=ix[i,j],ix[i,j+1],ix[i+1,j+1],ix[i+1,j]; T+=[(a,b,c),(a,c,d)] if (i+j)%2 else [(a,b,d),(b,c,d)]
    q=np.random.default_rng(mesa_seed)
    def mesa(cx,cz,rx,rz,h,n=12):
        """une table de roche : un talus d'eboulis, une falaise en gradins, un sommet plat"""
        base=high(cx,cz)-1; a0=q.random()*6; w=.80+.4*q.random(n); w=(w+np.roll(w,1))/2; rows=[(0,1.55),(.16,1.24),(.34,1.06),(.36,1.0),(.62,.95),(.64,.88),(1,.78)]; s=len(P)
        for y,k in rows:
            for i in range(n): t=a0+2*math.pi*i/n; r=k*w[i]*(1+.05*(q.random()-.5)); P.append(V((cx+rx*r*math.cos(t),base+h*y*(1+(.05*(q.random()-.5) if y>.9 else 0)),cz+rz*r*math.sin(t))))
        for j in range(len(rows)-1):
            for i in range(n): a,b=s+j*n+i,s+j*n+(i+1)%n; c,d=b+n,a+n; T.extend([(a,d,b),(b,d,c)])
        m=len(P); P.append(V((cx,base+h*1.01,cz))); e=s+(len(rows)-1)*n; T.extend((e+i,m,e+(i+1)%n) for i in range(n))
    for ring,num,lo,hi in((74,15,8,17),(104,16,14,27),(134,15,22,40)):
        for i in range(num):
            t=2*math.pi*(i+q.random()*.7)/num; x,z=math.cos(t)*ring*1.12,math.sin(t)*ring*.92; w=(5+q.random()*8)*(ring/90)
            if -75<x<10 and z<-60 and ring<120 and i%2: continue   # (la planete se voit entre deux tables)
            mesa(x,z,w,w*(.6+.5*q.random()),lo+(hi-lo)*q.random()**1.4)
            if q.random()<.45: mesa(x+w*1.7,z+w*.6,w*.28,w*.28,(lo+(hi-lo)*q.random())*.8,8)   # une aiguille a cote
    print('lointain',len(T),'triangles'); return P,T
