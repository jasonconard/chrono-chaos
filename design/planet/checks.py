"""Un controle de plus que town/audit.py : le decor colle-t-il a ses collisions ?
On tire vers chaque face libre des blocs, tous les 40 cm : le decor doit s'y trouver a 15 cm pres."""
import math
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
def gaps(p,blocks,far=.6,most=.16,sides=((45,99,27.5),6.6)):
    T=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); solid=[b for b in blocks if not b.get('open')]; flat=[b for b in solid if not b.get('rise')]
    def full(o):
        for b in solid:
            lo,hi=b['min'],b['max']
            if all(lo[k]-.01<o[k]<hi[k]+.01 for k in range(3)):
                if not b.get('rise'): return True
                k=0 if b['rise'][0]=='x' else 2; t=(o[k]-lo[k])/(hi[k]-lo[k]); t=t if b['rise'][1]=='+' else 1-t
                if o[1]<lo[1]+(hi[1]-lo[1])*t+.02: return True
        return False
    total=bad=0; rows=[]
    for b in flat:
        lo,hi=b['min'],b['max']; worst=[]; n=0
        for k in range(3):
            i,j=[(2,1),(0,2),(0,1)][k]
            for sg,c in((-1,lo[k]),(1,hi[k])):
                if k==1 and sg<0 and c>2.3 or abs(c)>=sides[0][k]-.01: continue
                nu,nv=max(1,round((hi[i]-lo[i])/.4)),max(1,round((hi[j]-lo[j])/.4))
                for a in range(nu):
                    for e in range(nv):
                        o=[0,0,0]; o[k]=c+sg*.02; o[i]=lo[i]+(hi[i]-lo[i])*(a+.5)/nu; o[j]=lo[j]+(hi[j]-lo[j])*(e+.5)/nv
                        if k!=1 and lo[1]>=0 and o[1]>sides[1] or full(o): continue
                        q=list(o); q[k]=c+sg*far; q=q if not full(q) else [*o]; reach=abs(q[k]-c); d=[0,0,0]; d[k]=-sg; h=T.ray_cast(V(q),V(d),reach+.5); n+=1; off=None if h[0] is None else reach-h[3]
                        if off is None or off<-most or off>most and reach>.3: worst.append((off if off is not None else -9,tuple(round(v,1) for v in o)))
        total+=n; bad+=len(worst)
        if len(worst)>max(2,.03*n): w=sorted(worst,key=lambda e:-abs(e[0])); rows.append((len(worst)/n,b['look'],lo,hi,len(worst),n,w[len(w)//2],w[0]))
    print(f'ecart entre decor et collisions : {bad} points sur {total} a plus de {most*100:.0f} cm')
    for r in sorted(rows,key=lambda r:-r[4])[:40]: print('   %3d%%'%(100*r[0]),r[1],[round(v,2) for v in r[2]],[round(v,2) for v in r[3]],f'{r[4]}/{r[5]}','milieu',r[6],'pire',r[7])
def holes(p,walk,step=.125):
    """sous chaque endroit ou l'on marche, tous les 12 cm : y a-t-il un sol ?"""
    T=BVHTree.FromPolygons([tuple(v) for v in p.v],[list(f) for f in p.f]); bad=set()
    for x,y,z in walk:
        for a in range(4):
            for b in range(4):
                u,w=x+(a-1.5)*step,z+(b-1.5)*step; q=T.ray_cast(V((u,y+.5,w)),V((0,-1,0)),12)
                if q[0] is None: bad.add((round(u,2),round(y,1),round(w,2)))
    print('trous dans le sol :',len(bad),sorted(bad)[::max(1,len(bad)//30)])
