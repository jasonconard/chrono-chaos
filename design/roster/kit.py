"""Pieces communes a la deuxieme troupe (chars/hana.py et suivants) : bases de corps habillees, a completer par personnage."""
from tslib import *
def up_to(rows,L):
    """coupe une liste de sections a la longueur L, et referme le bord"""
    out=[]
    for p,q in zip(rows,rows[1:]):
        out.append(p)
        if q[0]>=L: k=(L-p[0])/(q[0]-p[0]); e=tuple(lerp(x,y,k) for x,y in zip(p,q)); return out+[e,(L-.004,e[1]*.84,e[2]*.84)]
    return rows
def sleeve(b,pid,L=.485,k=1.0,side='B',puff=0,n=11):
    b.arm(pid,up_to([(-.07,.05*k,.045*k),(-.035,(.086+puff)*k,(.080+puff)*k),(.02,(.094+puff)*k,(.088+puff)*k),(.10,.086*k,.080*k),(.20,.075*k,.069*k),(.30,.070*k,.062*k),(.42,.060*k,.052*k),(.53,.052*k,.044*k)],L),side,caps=(1,0),n=n)
def bare(b,pid='skin',fem=False,t0=.0,side='B'):
    k=.80 if fem else 1; r=[(-.07,.05,.045),(-.03,.082,.078),(.05,.088,.082),(.13,.076,.070),(.21,.060,.056),(.275,.054,.050),(.34,.064,.055),(.42,.053,.044),(.50,.040,.032),(.53,.040,.030)]
    b.arm(pid,[(t,a*k,c*k) for t,a,c in r if t>=t0-.08],side,caps=(1,0))
def cuff(b,pid,t,r=.056,h=.035,side='B',q=.86): b.arm(pid,[(t-h/2-.002,r*.82,r*q*.82),(t-h/2,r,r*q),(t+h/2,r*.97,r*q*.97),(t+h/2+.002,r*.8,r*q*.8)],side)
def legs(b,pid,z1=.12,k=1.0,rows=None,side='B'):
    R=rows or [(.965,.100,.116),(.87,.104,.118),(.73,.096,.108),(.60,.086,.098),(.50,.080,.092),(.38,.082,.096),(.26,.074,.086),(.14,.066,.076),(.05,.062,.070)]
    out=[]
    for p,q in zip(R,R[1:]):
        out.append(p)
        if q[0]<=z1: f=(p[0]-z1)/(p[0]-q[0]); out.append((z1,lerp(p[1],q[1],f),lerp(p[2],q[2],f))); out.append((z1+.004,out[-1][1]*.8,out[-1][2]*.8)); break
    b.leg(pid,[(z,a*k,c*k) for z,a,c in out],side)
def boots(b,pid,sole,top=.32,k=1.0,fold=None,heel=.045,toe=.262,tw=1.0):
    if top>.22: b.leg(pid,[(top-.006,.062*k,.074*k),(top,.082*k,.098*k),(top*.72,.078*k,.092*k),(.17,.064*k,.074*k),(.11,.056*k,.062*k)],caps=(0,0))
    b.shoe(pid,sole,top=min(top,.22),k=k,heel=heel,toe=toe,tw=tw)
    if fold: b.leg(fold,[(top-.055,.080*k,.096*k),(top-.053,.092*k,.108*k),(top+.012,.098*k,.114*k),(top+.014,.076*k,.092*k)],caps=(0,0))
def gown(b,pid,rows,n=22,wav=.05,k=8): b.skirt(pid,rows,n=n,wav=wav,k=k)
def rope(b,pid,pts,r,w,side='C',n=5): b.tube(pid,pts,r if isinstance(r,list) else [(r,r)]*len(pts),w,side,n=n,up=X)
def buttons(b,pid,x,zs,y,r=.009,w=None,both=True):
    for z in zs: b.ball(pid,(x,y(z) if callable(y) else y,z),r,w or b.K.wT,'B' if both and x else 'C',n=6,m=3)
def star(r,y,x0,z0,k=.42): return [V((x0+r*(1 if i%2==0 else k)*math.sin(i*math.pi/5),y,z0+r*(1 if i%2==0 else k)*math.cos(i*math.pi/5))) for i in range(10)]
def disc(b,pid,c,n,rs,w,side='C',m=12,ax=None):
    """rs : (avance le long de n, rayon)"""
    c=V(c); n=V(n).normalized(); u=(ax or (Z if abs(n.z)<.9 else X)).cross(n).normalized(); v=n.cross(u); b.loft(pid,[[c+n*d+u*r*math.cos(2*math.pi*i/m)+v*r*math.sin(2*math.pi*i/m) for i in range(m)] for d,r in rs],w,side)
def feather(b,pid,p,d,L,wd,w,side='C',nrm=(0,-1,0)):
    p=V(p); d=V(d).normalized(); s=d.cross(V(nrm)).normalized(); n=s.cross(d); b.loft(pid,[[p+d*L*t+s*wd*k,p+d*L*t+n*.004,p+d*L*t-s*wd*k,p+d*L*t-n*.004] for t,k in((0,.15),(.25,.8),(.65,1),(.9,.7),(1,.08))],w,side)
def moustache(b,pid,k=1.0,droop=0,curl=0):
    P=[fc(0,.108,1.698),fc(.026*k,.114,1.694-droop*.2),fc(.050*k,.100,1.682-droop*.6+curl*.3),fc(.066*k,.086,1.668-droop+curl)]; b.tube(pid,P,[(.010,.012),(.014,.015),(.010,.011),(.003,.003)],HD,'B')
def glasses(b,pid,lens,r=.024,th=.0035,z=1.760):
    if lens: b.loft(lens,[ring(fc(.0345,.112,z),r*.9,r*.9,10,X,Z),ring(fc(.0345,.116,z),r*.85,r*.85,10,X,Z)],HD,'B')
    P=[fc(.0345+r*math.cos(a),.114,z+r*math.sin(a)) for a in(2*math.pi*i/12 for i in range(13))]; b.tube(pid,P,[(th,th)]*13,HD,'B',n=4); b.tube(pid,[fc(-.012,.116,z+.004),fc(0,.120,z+.008),fc(.012,.116,z+.004)],th,HD,n=4); b.tube(pid,[fc(.0345+r,.108,z+.004),fc(.086,.050,z+.006),fc(.090,-.01,z)],th,HD,'B',n=4)
def scarf(b,pid,z=1.545,r=.080,tails=()):
    b.loft(pid,[ring((0,-.004,z+h),r*k,r*1.08*k,12) for h,k in((-.030,.75),(-.026,1.05),(0,1.22),(.026,1.05),(.030,.75))],{'chest':.7,'neck':.3},caps=(0,0))
    for t in tails: b.tube(pid,[p for p in t[0]],[(t[1],.010)]*len(t[0]),t[2] if len(t)>2 else CH,n=6,up=X,e=3)
FEM=[(.90,.10,.09,.008),(.95,.158,.122,.010),(1.02,.146,.110,.006),(1.10,.118,.090,-.002),(1.19,.124,.094,-.004),(1.29,.142,.112,-.010),(1.355,.156,.130,-.016),(1.41,.158,.116,-.004),(1.48,.148,.092,.010),(1.525,.088,.070,.008),(1.555,.054,.054,-.002)]
