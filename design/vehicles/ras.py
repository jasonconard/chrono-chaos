"""Deux couleurs dans le meme plan scintillent : ce qui est au ras d'autre chose en ressort un peu.
« V » : les sommets (place en 1/4096 de metre, puis le reste), « I » : les triangles. La plus petite piece des deux bouge, d'un bloc."""
from collections import defaultdict
import numpy as np
NEAR,STEP=.0009,.0025
def shared(A,B,n):
    """ce que deux triangles du meme plan ont en commun (m2)"""
    m=int(np.argmax(np.abs(n))); u,v=((1,2),(2,0),(0,1))[m]
    if n[m]<0: u,v=v,u
    S=[(p[u],p[v]) for p in A]; C=[(p[u],p[v]) for p in B]
    for k in range(3):
        (ax,ay),(bx,by)=C[k],C[(k+1)%3]; side=lambda p:(bx-ax)*(p[1]-ay)-(by-ay)*(p[0]-ax); out=[]
        for i,p in enumerate(S):
            q=S[(i+1)%len(S)]; f,t=side(p),side(q)
            if f>=0: out.append(p)
            if f*t<0: r=f/(f-t); out.append((p[0]+r*(q[0]-p[0]),p[1]+r*(q[1]-p[1])))
        S=out
        if not S: return 0
    return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(S,S[1:]+S[:1])))/2/abs(n[m])
def islands(V,I):
    """chaque sommet, et la piece dont il est : ce qui se touche par un coin"""
    spot={}; up=list(range(len(V)))
    def top(i):
        while up[i]!=i: up[i]=up[up[i]]; i=up[i]
        return i
    for i,p in enumerate(map(tuple,V[:,:3])): up[i]=spot.setdefault(p,i)
    for a,b,c in I.reshape(-1,3): up[top(a)]=top(b); up[top(b)]=top(c)
    return np.array([top(i) for i in range(len(V))])
def lifted(V,I,rounds=6):
    V=V.copy(); T=I.reshape(-1,3); own=islands(V,I); size={k:int((own==k).sum()) for k in set(own.tolist())}
    for turn in range(rounds):
        P=V[:,:3]/4096; A=P[T]; N=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]); L=np.linalg.norm(N,axis=1); planes=defaultdict(list); push=defaultdict(dict); total=0
        for t in np.nonzero(L>1e-6)[0]:
            n=N[t]/L[t]
            if n[1]<-.9: continue   # (ce qui regarde le sol ne se voit pas)
            far=n@A[t][0]; col=tuple(V[T[t][0]][6:9]>>3); mates=planes[tuple(np.round(50*n).astype(int))]
            for o,f,c in mates:
                if c==col or abs(f-far)>=NEAR or (a:=shared(A[o],A[t],n))<1e-5: continue
                total+=a; x,y=own[T[o][0]],own[T[t][0]]
                if x==y: small=o if L[o]<L[t] else t; who=('t',int(small))
                else: who=('i',int(x if size[x]<size[y] else y))
                push[who][tuple(np.round(8*n).astype(int))]=n
            mates.append((t,far,col))
        if total<5e-4: break
        for (kind,k),ways in push.items():
            d=np.round(sum(ways.values())*STEP*4096).astype(int); pick=own==k if kind=='i' else np.isin(np.arange(len(V)),T[k]); V[pick,:3]+=d
    return V,total
