"""La peau du chateau : ce qu'on voit des blocs de src/app/sim/castle.ts, sans les faces cachees.
Chaque face est coupee en carreaux d'un metre, dont la matiere depend de l'endroit."""
import math
import atlas
from atlas import cell
E=1e-4; S=1024; H=getattr(atlas,'HIGH',S)
HALL=(-9,9,-17,-5); KITCHEN=(-19.4,-11.5,-9,0); CHAPEL=(12.4,19.4,-10,0); STABLE=(-19.4,-12.2,5,11); TOWER=(12,19.4,5,12); GATE=(-4,4,11,17)
def inside(b,x,z,m=0): return b[0]-m<x<b[1]+m and b[2]-m<z<b[3]+m
def room(x,y,z):
    """ou se trouve ce point de l'air"""
    if y<-.05: return 'deep'
    if inside(HALL,x,z,-.3) and y<8.1: return 'hall'
    if inside(KITCHEN,x,z,-.3) and y<3.5: return 'kitchen'
    if inside(CHAPEL,x,z,-.3) and y<5.3: return 'chapel'
    if inside(STABLE,x,z,-.3) and y<3.3: return 'stable'
    if inside(TOWER,x,z,-.3) and y<7.1: return 'library' if y<3.6 else 'lab'
    if inside(GATE,x,z,-.3) and y<7: return 'gate' if y<3.3 else 'winch'
    return 'out'
FLOOR=dict(deep='wetstone',hall='checker',kitchen='tiles',chapel='flags',stable='dirt',library='plank',lab='flags',gate='cobble',winch='flags')
WALL=dict(deep='dungeon',hall='keep',kitchen='plaster',chapel='limestone',stable='wood',library='tower',lab='tower',gate='ashlar',winch='ashlar')
ROOF=dict(deep='dungeon',chapel='limestone',gate='ashlar',lab='beam',winch='beam')
def matter(p,axis,sign,look):
    """p : milieu du carreau"""
    a=list(p); a[axis]+=sign*.12; b=list(p); b[axis]-=sign*.12; x,y,z=p; r=room(*a)
    if look=='hay': return 'thatch' if y>2 else 'straw'
    if look=='crate': return 'plank'
    if axis==1 and sign>0:
        if look=='plank' and y>.2: return 'plank'
        if r=='hall' and y>3: return 'plank'
        if r!='out': return FLOOR[r]
        if y>5: return 'slate'
        if y>4: return 'ashlar'
        return 'flags' if y>3 else 'cobble' if y<.05 else 'ashlar'
    if axis==1: return ROOF.get(r,'beam') if r!='out' else 'beam' if y<3.5 else 'ashlar'
    if look=='plank': return 'wood' if r in('stable','out') else 'plank'
    if r!='out': return WALL[r]
    if look=='rock' or inside(KITCHEN,b[0],b[2]) and y<3.8: return 'field'
    for box,m in((HALL,'keep'),(CHAPEL,'limestone'),(TOWER,'tower')):
        if inside(box,b[0],b[2]): return m
    return 'mossy' if y<1 and look=='stone' else 'ashlar'
def tile(g,axis,sign,c,u0,u1,v0,v1,mat):
    """u, v : z,y pour x ; x,z pour y ; x,y pour z. Les textures se suivent d'un carreau a l'autre"""
    X,Y=cell(mat); at=(lambda u,v:(c,v,u)) if axis==0 else (lambda u,v:(u,c,v)) if axis==1 else (lambda u,v:(u,v,c))
    P=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]; flip=(sign>0) if axis!=2 else (sign<0)
    if flip: P=P[::-1]
    bu,bv=math.floor((u0+u1)/4)*2,math.floor((v0+v1)/4)*2; e=.3
    def uv(u,v):
        a=(u-bu)*32; b=(v-bv)*32; b=b if axis==1 else 64-b
        return ((X+min(64-e,max(e,a)))/S,1-(Y+min(64-e,max(e,b)))/H)
    g.face([at(*p) for p in P],[uv(*p) for p in P])
def cover(g,blocks,skip,bounds,size=1.0):
    """skip(bloc) : dessine a part"""
    g.base=True; solid=[b for b in blocks if not b.get('edge') and not b.get('rise') and not skip(b)]; planes={}
    for b in solid:
        for axis in range(3):
            i,j=[(2,1),(0,2),(0,1)][axis]; r=(b['min'][i],b['max'][i],b['min'][j],b['max'][j])
            for sign,c in((-1,b['min'][axis]),(1,b['max'][axis])):
                lo,hi=bounds[axis]
                if (c<=lo+E and sign<0) or (c>=hi-E and sign>0 and axis!=1): continue   # vu de dehors : jamais
                planes.setdefault((axis,sign,round(c,3)),[]).append((r,b['look']))
    count=0
    for (axis,sign,c),faces in planes.items():
        i,j=[(2,1),(0,2),(0,1)][axis]
        hide=[(b['min'][i],b['max'][i],b['min'][j],b['max'][j]) for b in solid if (b['min'][axis]<=c+E and b['max'][axis]>c+E if sign>0 else b['max'][axis]>=c-E and b['min'][axis]<c-E)]
        tiles={}
        for r,look in faces:
            for a in range(math.floor(r[0]/size+E),math.ceil(r[1]/size-E)):
                for b in range(math.floor(r[2]/size+E),math.ceil(r[3]/size-E)): tiles.setdefault((a,b),[]).append((r,look))
        for (a,b),rs in tiles.items():
            box=(a*size,(a+1)*size,b*size,(b+1)*size); near=[h for h in hide if h[0]<box[1]-E and h[1]>box[0]+E and h[2]<box[3]-E and h[3]>box[2]+E]
            cut=lambda k:sorted({box[k],box[k+1],*(min(box[k+1],max(box[k],q[n])) for q in [r for r,_ in rs]+near for n in(k,k+1))})
            U,W=cut(0),cut(2); U=[u for n,u in enumerate(U) if not n or u-U[n-1]>E]; W=[w for n,w in enumerate(W) if not n or w-W[n-1]>E]; grid={}
            for m in range(len(U)-1):
                for n in range(len(W)-1):
                    u,w=(U[m]+U[m+1])/2,(W[n]+W[n+1])/2; own=[look for r,look in rs if r[0]<u<r[1] and r[2]<w<r[3]]
                    if own and not any(h[0]<u<h[1] and h[2]<w<h[3] for h in near): p=[0,0,0]; p[axis]=c; p[i]=u; p[j]=w; grid[m,n]=matter(p,axis,sign,own[0])
            while grid:   # rassemble les morceaux pareils
                (m,n),mat=min(grid.items()); m1=m
                while grid.get((m1+1,n))==mat: m1+=1
                n1=n
                while all(grid.get((k,n1+1))==mat for k in range(m,m1+1)): n1+=1
                for k in range(m,m1+1):
                    for l in range(n,n1+1): del grid[k,l]
                tile(g,axis,sign,c,U[m],U[m1+1],W[n],W[n1+1],mat); count+=1
    g.base=False
    print('peau',count,'carreaux')
def stairs(g,b,mat,side):
    """un escalier plein, en marches"""
    (x0,y0,z0),(x1,y1,z1)=b['min'],b['max']; k=b['rise'][0]; up=b['rise'][1]=='+'; n=max(2,round((y1-y0)/.19)); L=(x1-x0) if k=='x' else (z1-z0)
    for i in range(n):
        lo,hi=y0+(y1-y0)*i/n,y0+(y1-y0)*(i+1)/n; a,c=L*i/n,L*(i+1)/n
        if k=='x': xa,xb=(x0+a,x0+c) if up else (x1-c,x1-a); g.box((xa,y0,z0),(xb,hi,z1),side,'BEW' if i<n-1 else 'BW' if up else 'BE',T=mat); g.quad(*(((xa,lo,z0),(xa,lo,z1),(xa,hi,z1),(xa,hi,z0)) if up else ((xb,lo,z1),(xb,lo,z0),(xb,hi,z0),(xb,hi,z1))),mat)
        else: za,zb=(z0+a,z0+c) if up else (z1-c,z1-a); g.box((x0,y0,za),(x1,hi,zb),side,'BNS' if i<n-1 else 'BN' if up else 'BS',T=mat); g.quad(*(((x1,lo,za),(x0,lo,za),(x0,hi,za),(x1,hi,za)) if up else ((x0,lo,zb),(x1,lo,zb),(x1,hi,zb),(x0,hi,zb))),mat)
