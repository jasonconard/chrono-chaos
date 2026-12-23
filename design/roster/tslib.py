"""Socle commun du roster : geometrie, peinture, squelette, pose. Repere Z haut, regard -Y, gauche du perso +X, metres.
Tous les personnages sont modeles sur le meme squelette canonique (A-pose), donc animations et armes sont partagees."""
import bpy, bmesh, math, os, json, base64
import numpy as np
from mathutils import Vector as V, Matrix
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1)); s2=math.sqrt(.5)
A=V((s2,0,-s2)); U=V((0,-1,0)); S=V((-s2,0,-s2))     # bras gauche : axe, dessus (pouce), paume
OUT=os.path.dirname(os.path.abspath(__file__)); CLOTHK={}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def lerp(a,b,t): return a+(b-a)*t
def sst(a,b,v): t=max(0,min(1,(v-a)/(b-a))); return t*t*(3-2*t)
def sp(c,e): return math.copysign(abs(c)**(2/e),c)
def ring(c,rx,ry,n=10,ax=X,ay=Y,e=2.0,ph=0.0):
    c=V(c); return [c+ax*rx*sp(math.cos(a),e)+ay*ry*sp(math.sin(a),e) for a in (2*math.pi*(i+ph)/n for i in range(n))]
def chain(pts,rad,n=5,up=Z,e=2.0):
    pts=[V(p) for p in pts]; R=[]; rad=rad if isinstance(rad,list) else [rad]*len(pts)
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); a=t.cross(up)
        a=(a if a.length>1e-3 else t.cross(X+Y*.3)).normalized(); b=a.cross(t); r=rad[i]; r=r if isinstance(r,tuple) else (r,r)
        R.append(ring(p,r[0],r[1],n,a,b,e,.5))
    return R
class Build:
    def __init__(s,skel=None):
        s.v=[];s.f=[];s.p=[];s.w=[];s.pids=[];s.K=skel or Skel()
    def pid(s,n):
        if n not in s.pids: s.pids.append(n)
        return s.pids.index(n)
    def raw(s,pid,vs,fs,ws): o=len(s.v); s.v+=[tuple(v) for v in vs]; s.f+=[[i+o for i in f] for f in fs]; s.p+=[s.pid(pid)]*len(fs); s.w+=ws
    def part(s,pid,vs,fs,w,side='C'):
        """side C=centre, B=les deux cotes, L / R=un seul. La geometrie se donne toujours cote gauche"""
        vs=[V(v) for v in vs]; bm=bmesh.new(); bv=[bm.verts.new(v) for v in vs]
        for f in fs:
            try: bm.faces.new([bv[i] for i in f])
            except ValueError: pass
        bm.verts.index_update(); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); fs=[[v.index for v in f.verts] for f in bm.faces]; bm.free()
        ws=[w(v) for v in vs] if callable(w) else (w if isinstance(w,list) else [w]*len(vs))
        if side in 'CBL': s.raw(pid,vs,fs,ws)
        if side in 'BR':
            sw=lambda n:n[:-1]+'R' if n.endswith('.L') else n[:-1]+'L' if n.endswith('.R') else n
            s.raw(pid,[(-v.x,v.y,v.z) for v in vs],[f[::-1] for f in fs],[{sw(k):x for k,x in q.items()} for q in ws])
    def loft(s,pid,rings,w,side='C',caps=(1,1),closed=True):
        n=len(rings[0]); vs=[V(p) for r in rings for p in r]; fs=[]
        if isinstance(w,list): w=[w[i] for i in range(len(rings)) for _ in range(n)]
        for i in range(len(rings)-1):
            for j in range(n if closed else n-1): k=(j+1)%n; fs.append([i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j])
        if caps[0]: fs.append(list(range(n)))
        if caps[1]: fs.append([(len(rings)-1)*n+j for j in range(n)])
        s.part(pid,vs,fs,w,side)
    def tube(s,pid,pts,rad,w,side='C',n=5,up=Z,e=2.0): s.loft(pid,chain(pts,rad,n,up,e),w,side)
    def ball(s,pid,c,r,w,side='C',n=8,m=5,sq=(1,1,1)):
        c=V(c); R=[ring(c+Z*(-math.cos(math.pi*i/m)*r*sq[2]),r*sq[0]*math.sin(math.pi*i/m)+1e-4,r*sq[1]*math.sin(math.pi*i/m)+1e-4,n) for i in range(m+1)]; s.loft(pid,R,w,side)
    def box(s,pid,c,h,w,side='C',ax=X,ay=Y,az=Z,bev=.18,taper=1.0):
        """boite chanfreinee ; h = demi-dimensions"""
        c=V(c); r=lambda z,k:ring(c+az*z,h[0]*k,h[1]*k,8,ax,ay,6,.5); s.loft(pid,[r(-h[2],1-bev),r(-h[2]*(1-bev),1),r(h[2]*(1-bev),taper),r(h[2],taper*(1-bev))],w,side)
    def plate(s,pid,pts,th,nrm,w,side='C',bulge=0):
        n=V(nrm).normalized(); pts=[V(p) for p in pts]; c=sum(pts,V())/len(pts); k=len(pts); vs=[p-n*th/2 for p in pts]+[p+n*th/2 for p in pts]+[c+n*(th/2+bulge)]
        s.part(pid,vs,[list(range(k))]+[[i,(i+1)%k,k+(i+1)%k,k+i] for i in range(k)]+[[k+i,k+(i+1)%k,2*k] for i in range(k)],w,side)
    def spikes(s,pid,items,w,side='C',n=4):
        for a,b,r in items: s.loft(pid,chain([a,b],[r,.0015],n),w,side)

class Skel:
    """parametres du squelette ; les longueurs de bras et la hauteur d'epaule restent communes"""
    def __init__(s,shx=.188,hip=.085,knee=.170,ank=.212,hand=1.0,scale=1.0):
        s.SH=V((shx,.012,1.445)); s.EL=s.SH+A*.275; s.WR=s.EL+A*.255; s.hand=hand; s.scale=scale
        s.leg=[(.965,hip,.005),(.87,lerp(hip,knee,.29),.0),(.73,lerp(hip,knee,.62),-.004),(.53,knee,-.016),(.32,lerp(knee,ank,.55),.0),(.13,ank,.004),(0,ank,.004)]
        s.hipx,s.knee,s.ank=hip,knee,ank; s.fd=V((.26,-1,0)).normalized(); s.fs=V((1,.26,0)).normalized(); s.fb=V((ank+.002,0,0)); s.G=s.WR+A*.085*hand+S*.040*hand
    def legc(s,z): # centre de la jambe a la hauteur z
        L=s.leg
        for a,b in zip(L,L[1:]):
            if z>=b[0]: t=(a[0]-z)/(a[0]-b[0]); return V((lerp(a[1],b[1],t),lerp(a[2],b[2],t),z))
        return V((L[-1][1],L[-1][2],z))
    # --- poids automatiques
    def wT(s,v):
        z=v.z
        if z<1.03: return {'hips':1}
        if z<1.16: t=sst(1.03,1.16,z); return {'hips':1-t,'spine':t}
        if z<1.40: t=sst(1.22,1.40,z); return {'spine':1-t,'chest':t} if t else {'spine':1}
        if z<1.545: return {'chest':1}
        t=sst(1.545,1.60,z); return {'chest':1-t,'neck':t}
    def wL(s,v):
        z=v.z
        if z>.80: t=sst(.80,.98,z); return {'thigh.L':1-t,'hips':t}
        if z>.46: t=sst(.48,.58,z); return {'shin.L':1-t,'thigh.L':t}
        t=sst(.07,.13,z); return {'foot.L':1-t,'shin.L':t}
    def wS(s,v): # jupes et pans de manteau
        t=sst(.97,.80,v.z)*.94*(1-.25*sst(.55,.10,v.z)); l=sst(-.09,.09,v.x); return {'hips':1-t,'thigh.L':t*l,'thigh.R':t*(1-l)} if v.z<1.03 else s.wT(v)
    def wA(s,v):
        t=(v-s.SH).dot(A)
        if t<.06: k=sst(-.07,.05,t); return {'clavicle.L':1-k,'upper_arm.L':k}
        if t<.40: k=sst(.235,.315,t); return {'upper_arm.L':1-k,'forearm.L':k}
        k=sst(.50,.545,t); return {'forearm.L':1-k,'hand.L':k}
HD={'head':1};CH={'chest':1};HP={'hips':1};HN={'hand.L':1};FT={'foot.L':1}
def fc(x,y,z): return V((x,-.030-y,z))
HY=-.030
TORSO=[(.90,.10,.085,.005),(.955,.158,.118,.005),(1.03,.153,.112,.0),(1.10,.140,.102,-.004),(1.20,.158,.112,-.004),(1.31,.190,.132,.0),(1.41,.207,.138,.010),(1.485,.185,.115,.018),(1.535,.105,.085,.012),(1.56,.066,.066,.0)]
TORSO_F=[(.90,.10,.09,.008),(.95,.160,.125,.010),(1.02,.150,.112,.006),(1.10,.112,.085,-.002),(1.19,.118,.088,-.004),(1.29,.142,.112,-.012),(1.355,.158,.140,-.022),(1.41,.160,.118,-.006),(1.48,.150,.092,.010),(1.525,.088,.070,.008),(1.555,.054,.054,-.002)]
class Body(Build):
    def torso(s,rows,pidof,n=14,e=2.4,caps=(1,0)):
        """rows (z,a,b,y) ; pidof : pid unique ou liste [(zmax,pid)...]"""
        if isinstance(pidof,str): pidof=[(9,pidof)]
        lo=-9
        for hi,p in pidof:
            r=[q for q in rows if lo<=q[0]<=hi]; 
            if len(r)>1: s.loft(p,[ring((0,y,z),a,b,n,e=e,ph=.5) for z,a,b,y in r],s.K.wT,caps=(caps[0] if r[0] is rows[0] else 0,caps[1] if r[-1] is rows[-1] else 0))
            lo=r[-1][0] if r else lo
    def shell(s,pid,rows,w=None,n=15,e=2.4,inner=.9,dz=None,lip=True):
        """coque ouverte devant : rows (z,a,b,y,demi-ouverture en degres). dz(k,j,n) decale les points"""
        R=[]
        for k,(z,a,b,y,g) in enumerate(rows):
            r=[]
            for j in range(n):
                t=math.radians(g+(360-2*g)*j/(n-1)); r.append(V((a*sp(math.sin(t),e),y-b*sp(math.cos(t),e),z+(dz(k,j,n) if dz else 0))))
            R.append([V((r[0].x*.93,r[0].y+.02,r[0].z))]+r+[V((r[-1].x*.93,r[-1].y+.02,r[-1].z))])
        if lip: R=[[V((p.x*inner,p.y*(inner-.02),p.z+.004)) for p in R[0]]]+R
        s.loft(pid,R,w or s.K.wT,caps=(0,0),closed=False)
    def skirt(s,pid,rows,n=16,wav=0,k=7,e=2.0,caps=(0,0)):
        s.loft(pid,[[V((a*(1+wav*i/len(rows)*math.cos(k*t))*sp(math.sin(t),e),y-b*(1+wav*i/len(rows)*math.cos(k*t))*sp(math.cos(t),e),z)) for t in(2*math.pi*j/n for j in range(n))] for i,(z,a,b,y) in enumerate(rows)],s.K.wS,caps=caps)
    def leg(s,pid,rows,side='B',n=12,e=2.2,caps=(1,0),w=None): # rows (z,rx,ry)
        s.loft(pid,[ring(s.K.legc(z),a,b,n,e=e,ph=.5) for z,a,b in rows],w or s.K.wL,side,caps)
    def arm(s,pid,rows,side='B',n=10,e=2.0,caps=(0,0),w=None): # rows (t, dessus, epaisseur), t = distance depuis l'epaule
        s.loft(pid,[ring(s.K.SH+A*t,a,b,n,U,S,e,.5) for t,a,b in rows],w or s.K.wA,side,caps)
    def at(s,t,u=0,q=0): return s.K.SH+A*t+U*u+S*q
    def h(s,a,u,q): k=s.K.hand; return s.K.WR+(A*a+U*u+S*q)*k
    def hand(s,pid,side='B',fingers=((.018,1.),(-.010,1.),(-.037,.90)),tip=None,fat=1.0):
        h=s.h; k=s.K.hand; q=lambda *a:[(x[0]*k*fat,x[1]*k*fat) for x in a]
        s.loft(pid,[ring(h(a,u,t),ru*k,rs*k,8,U,S,2.8,.5) for a,u,t,ru,rs in((-.005,0,0,.038*fat,.029*fat),(.035,.002,0,.052,.031),(.085,.002,-.002,.057,.028),(.108,.002,-.001,.052,.020))],HN,side)
        for u,m in fingers: s.loft(pid,chain([h(.090,u,.0),h(.130*m+.004,u,.012),h(.130*m,u,.052),h(.098,u,.066)],q((.0145,.015),(.0155,.016),(.0145,.014),(.011,.011)),5,U),HN,side)
        s.loft(pid,chain([h(.090,.045,.0),h(.138,.047,.010),h(.150,.044,.040),h(.142,.040,.058)],q((.0145,.015),(.0155,.015),(.013,.013),(.009,.009)),5,U),HN,side)
        s.loft(pid,chain([h(.015,.030,.006),h(.045,.060,.018),h(.078,.062,.052),h(.108,.058,.062)],q((.018,.018),(.019,.018),(.015,.015),(.010,.011)),5,A),HN,side)
    def foot(s,pid,t,w,z0,z1,pts=((-.8,0),(-1,.35),(-.72,.85),(0,1),(.72,.85),(1,.35),(.8,0))):
        c=s.K.fb+s.K.fd*t; return [c+s.K.fs*x*w+Z*(z0+(z1-z0)*h) for x,h in pts]
    def shoe(s,pid,sole,side='B',top=.24,k=1.0,heel=.05,toe=.262,tw=1.0,plat=0.0,ankle=.054):
        f=lambda *a:s.foot(pid,*a); p=plat
        s.loft(pid,[f(-.105,.040*k,heel+p,.10+heel+p),f(-.095,ankle*k,heel-.005+p,top),f(-.02,(ankle+.006)*k,.04+p,top+.01),f(.055,.060*k,.028+p,max(.15,min(top,.19))+p),f(.13,.066*k*tw,.022+p,.125+p),f(.205,.056*k*tw,.024+p,.098+p),f(toe,.030*k*tw,.034+p,.078+p)],FT,side)
        if sole:
            fb,fd,fs=s.K.fb,s.K.fd,s.K.fs
            s.loft(sole,[[fb+fd*t+fs*x*w*k+Z*z for x,z in((-1,z0),(1,z0),(1,z1),(-1,z1))] for t,w,z0,z1 in((.0,.058,.0 if p else .018,.044+p),(.06,.064,.0,.034+p),(.14,.071*tw,.0,.030+p),(.21,.061*tw,.003,.034+p),(toe+.010,.030*tw,.014,.050+p))],FT,side)
            s.loft(sole,[[fb+fd*t+fs*x*w*k+Z*z for t,x in((-.112,-1),(-.112,1),(.01,1),(.01,-1))] for z,w in((0,.046),(heel+.004+p,.057))],FT,side)
    def head(s,pid='skin',fem=False,w=1.0,jaw=1.0,chin=0.0,brow=0.0,nose=(1,1,1),ears=True,neck=True,neckr=1.0,skull=True,rows=None,socket=1.0,shell=True):
        """rows : un autre profil de tete (z, avant, demi-largeur, arriere) ; socket : creux des yeux"""
        if fem: HL=[(1.627,.076,.022,.0),(1.633,.091,.034,.02),(1.652,.092,.049,.05),(1.677,.087,.061,.072),(1.704,.087,.069,.085),(1.732,.086,.076,.092),(1.760,.080,.077,.095),(1.784,.089,.076,.098),(1.822,.087,.076,.098),(1.862,.068,.064,.084)]
        else: HL=[(1.607,.082,.026,.0),(1.614,.104,.044,.02),(1.642,.108,.056,.050),(1.672,.092,.066,.072),(1.702,.092,.074,.088),(1.732,.088,.083,.095),(1.760,.083,.080,.098),(1.784,.098,.081,.100),(1.822,.090,.080,.100),(1.866,.070,.066,.086)]
        HL=rows or HL
        if skull and not rows: HL=HL+[(1.892,.036,.034,.050)]
        R=[]
        for k,(z,f,a,b) in enumerate(HL):
            r=[]; f+=(chin if k<3 else 0)+(brow if k==7 else 0); a*=w*(jaw if k<4 else 1)
            for i in range(16):
                t=2*math.pi*i/16; c_,s_=math.cos(t),math.sin(t); x=a*sp(s_,2.5); y=-(f if c_>0 else b)*sp(c_,2.5); j=min(i,16-i)
                if k==6 and j==1: y+=(.013 if fem else .016)*socket
                if k==6 and j==2: y+=(.006 if fem else .008)*socket
                if k==5 and j==2: y-=.007; x*=1.05
                if k in(3,4) and j in(2,3) and not fem: x*=.90; y+=.005
                r.append(V((x,HY+y,z)))
            R.append(r)
        if shell: s.loft(pid,R,HD)
        nw,nl,nh=nose
        if fem and nl>0: s.loft(pid,[[fc(-a*nw,d-.02,z),fc(-a*.45*nw,d+p*nl,z+u),fc(a*.45*nw,d+p*nl,z+u),fc(a*nw,d-.02,z)] for z,a,d,p,u in((1.778,.010,.084,.001,0),(1.760,.0105,.082,.007*nh,0),(1.738,.0135,.084,.018,0),(1.722,.0175,.085,.027,.002),(1.712,.013,.085,.012,.001))],HD)
        elif nl>0: s.loft(pid,[[fc(-a*nw,d-.02,z),fc(-a*.55*nw,d+p*nl,z+u),fc(a*.55*nw,d+p*nl,z+u),fc(a*nw,d-.02,z)] for z,a,d,p,u in((1.786,.013,.090,.004,0),(1.768,.013,.086,.018*nh,0),(1.744,.017,.086,.036,0),(1.718,.024,.088,.046,-.003),(1.708,.018,.088,.026,-.002))],HD)
        if ears: s.loft(pid,[[V((.074*w+o,HY+.012+dy*m,1.742+dz*m)) for dy,dz in((-.014,-.028),(-.018,.022),(.004,.036),(.022,.022),(.010,-.020))] for o,m in((0,.7),(.020,.88),(.015,.5))],HD,'B')
        if neck: k=neckr*(.80 if fem else 1); s.loft(pid,[ring((0,0,1.53),.066*k,.066*k,8),ring((0,-.014,1.60),.056*k,.060*k,8),ring((0,-.02,1.66),.055*k,.060*k,8)],[CH,{'neck':1},HD],caps=(0,0))
    def hair(s,pid,rows,n=13,top=None,wav=0.0,w=HD):
        """calotte de cheveux : rows (z, rx, ry, demi-ouverture visage en degres, decalage y), de haut en bas"""
        R=[]
        for i,(z,a,b,g,o) in enumerate(rows): R.append([V((a*math.sin(t)*(1+wav*(j%2)),HY+o-b*math.cos(t)*(1+wav*(j%2)),z)) for j,t in enumerate(math.radians(g+(360-2*g)*j/(n-1)) for j in range(n))])
        q=rows[-1]; R.append([V((p.x*.75,HY+(p.y-HY)*.75,p.z+.02)) for p in R[-1]])
        if top: R=[[V((p.x*.02,HY+.01+(p.y-HY)*.02,top)) for p in R[0]],[V((p.x*.62,HY+.01+(p.y-HY)*.62,top-.012)) for p in R[0]]]+R
        s.loft(pid,R,w,caps=(0,0),closed=False)
    def brows(s,pid,k=1.0,ang=.010,thick=1.0): s.loft(pid,chain([fc(.010*k,.099,1.780-ang*.4),fc(.032*k,.101,1.785),fc(.056*k,.086,1.790+ang*.6),fc(.069*k,.066,1.786+ang*.2)],[(.007*thick,.008*thick),(.010*thick,.010*thick),(.009*thick,.009*thick),(.003,.003)],4),HD,'B')
    def belt(s,pid,z,a,b,h=.022,y=.003,tilt=0,th=.012,e=2.4,n=16):
        R=[[V(((a+d)*sp(math.sin(t),e),y-(b+d)*sp(math.cos(t),e),z+q+tilt*a*math.sin(t))) for t in(2*math.pi*i/n for i in range(n))] for d,q in((-.012,h*1.1),(th,h),(th,-h),(-.012,-h*1.1))]; s.loft(pid,R,s.K.wT,caps=(0,0))
    def hat(s,pid,brim,crown,band=None,z0=1.812,n=20,e=2.2,curl=lambda t:0):
        """brim (rx,ry,z,force du galbe) ; crown (rx,ry,z,pincement)"""
        c=V((0,HY+.004,z0)); s.loft(pid,[[c+V((a*math.sin(t),-b*math.cos(t),z+k*curl(t))) for t in(2*math.pi*i/n for i in range(n))] for a,b,z,k in brim],HD,caps=(0,0))
        cr=lambda a,b,z,p=0:[c+V((a*sp(math.sin(t),e)*(1-p*max(0,math.cos(t))**2),-b*sp(math.cos(t),e),z)) for t in(2*math.pi*i/16 for i in range(16))]
        s.loft(pid,[cr(*q) for q in crown],HD,caps=(0,1))
        if band: p,z,h,a,b=band; s.loft(p,[cr(a-.008,b-.008,z),cr(a,b,z+.002),cr(a,b,z+h),cr(a-.01,b-.01,z+h+.002)],HD,caps=(0,0))

# ================= peinture =================
def noise(p,f,seed=0):
    p=p*f+seed*17.3+100; i=np.floor(p).astype(np.int64); t=p-i; t=t*t*(3-2*t); r=0
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1):
                n=(i[:,0]+dx)*374761393+(i[:,1]+dy)*668265263+(i[:,2]+dz)*2147483647+seed*974711
                n=(n^(n>>13))*1274126177&0x7fffffff; n=((n^(n>>16))&0xffff)/65535
                r=r+n*(t[:,0] if dx else 1-t[:,0])*(t[:,1] if dy else 1-t[:,1])*(t[:,2] if dz else 1-t[:,2])
    return r
hexc=lambda s:np.array([int(s[i:i+2],16)/255 for i in(0,2,4)])
st=lambda a,b,v:np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1))
class Paint:
    """contexte donne aux fonctions de detail : coordonnees par texel + melange de couleurs"""
    def __init__(s,pos,nor,pid,pids,mats):
        s.pos=pos; s.x,s.y,s.z=pos.T; s.ax=np.abs(s.x); s.nx,s.ny,s.nz=nor.T; s.pid=pid; s.pids=pids; s.mats=mats; s.one=np.ones_like(s.x); s.C=np.zeros((len(s.x),3)); s.glow=np.zeros(len(s.x))
        for i,n in enumerate(pids): s.C[pid==i]=hexc(mats[n][0])
        s.n1=noise(pos,14,1); s.n2=noise(pos,45,2); s.n3=noise(pos*np.array([1,1,.25]),90,3); s.n4=noise(pos,220,4)
        d=pos-np.array(tuple(Skel().SH)); s.tarm=(s.ax-.188)*s2-(s.z-1.445)*s2; s.ang=np.arctan2(s.x,-s.y)
    def M(s,*n):
        m=np.zeros(len(s.x),bool)
        for q in n:
            if q in s.pids: m|=s.pid==s.pids.index(q)
        return m
    def kind(s,k): return s.M(*[n for n in s.pids if s.mats[n][1]==k])
    def mix(s,m,col,a=1.0): k=(m*np.clip(a,0,1)*s.one)[:,None]; s.C[:]=s.C*(1-k)+(hexc(col) if isinstance(col,str) else col)*k
    def line(s,m,d,w,col,a=1.0): s.mix(m,col,a*st(w*1.5,w*.5,np.abs(d)))
    def stripes(s,m,c,duty,col,a=1.0): s.mix(m,col,a*st(duty*.5+.04,duty*.5-.04,np.abs((c%1)-.5)))
    def base(s):
        m=s.mix; n1,n2,n3=s.n1,s.n2,s.n3
        c=s.kind('cloth'); f=np.sin(s.ang*9+s.z*16+n1*9)*.5+.5; m(c,s.C*.62,.40*f**3); m(c,np.clip(s.C*1.25+.03,0,1),.35*(1-f)**4); m(c,s.C*.7,.35*st(.55,.85,n1))
        l=s.kind('leather'); m(l,s.C*.5,.45*st(.5,.8,n1)); m(l,np.clip(s.C*1.5+.05,0,1),.35*st(.55,.9,n2))
        k=s.kind('skin'); m(k,s.C*np.array([.82,.62,.55]),.45*st(.45,.85,n1)); 
        h=s.kind('hair'); m(h,s.C*.52,.75*(np.sin((s.ang*14+s.z*30)*1.6+n1*6)*.5+.5)**2); m(h,np.clip(s.C*1.4+.05,0,1),.4*st(.6,.9,n3))
        t=s.kind('metal'); m(t,s.C*np.array([.45,.47,.55]),.7*st(.25,-.55,s.nz)); m(t,np.clip(s.C*1.5+.12,0,1),.75*st(.45,.95,s.nz)); m(t,s.C*.6,.35*st(.55,.85,n2)); m(t,np.clip(s.C*1.3+.08,0,1),.3*st(.6,.95,n3))
        w=s.kind('wood'); m(w,s.C*.5,.6*(np.sin(s.y*170+s.z*90+n2*7)*.5+.5)**2)
        f=s.kind('fur'); m(f,s.C*.45,.6*st(.45,.75,noise(s.pos*np.array([1,1,.35]),70,8))); m(f,np.clip(s.C*1.4,0,1),.4*st(.55,.8,noise(s.pos*np.array([1,1,.3]),110,9)))
        k=s.kind('chitin'); m(k,s.C*np.array([.45,.5,.8]),.7*st(.5,-.5,s.nz+.6*(n1-.5))); m(k,np.clip(s.C*1.3+np.array([.05,.18,.10]),0,1),.6*st(.5,1,s.nz))
    def face(s,fem=False,iris='3f7f96',lid='4a2014',lip='a5523f',ew=.0185,eh=.0088,brow=None,shadow=None,stubble=None,lines=1.0,white='f2ead8',skin='skin',look=0,blush='c4553a',lash=1.0,mouth=True,eyes='LR',half=0.0):
        m,ax,z,one=s.mix,s.ax,s.z,s.one; hd=s.M(skin)&(z>1.59)&(ax<.115); fr=hd&(s.y<-.03); face=fr&(s.ny<-.05); s.hd=hd
        m(hd&(z>1.70)&(z<1.75),blush,.40*st(.055,.0,np.abs(ax-.055))); m(hd&(s.y<HY-.108)&(z<1.76)&(z>1.70),blush,.35)
        if stubble: m(fr&(z<1.70),stubble,.62*st(1.705,1.675,z+.012*s.n2)*(.55+.45*s.n4))
        side=one if eyes=='LR' else (s.x>0 if eyes=='L' else s.x<0); side=side.astype(bool) if hasattr(side,'astype') else side
        ex=(ax-.034)/ew; ez=z-1.7600-.10*(ax-.034); e=eh*np.sqrt(np.clip(1-ex**2,0,1)); up=e*(.72-half)
        m(face&side,shadow or lid,(.75 if shadow else .62)*st(1.9,.75,np.hypot(ex,ez/(.014*eh/.0088))))
        ins=(np.abs(ex)<1)&(ez<up)&(ez>-e*.80)&side; m(face&ins,white); xi=s.x*np.sign(s.x)-.0325-look*np.sign(s.x); ir=np.hypot(xi,ez-.0002); R=.0062*eh/.0088
        m(face&ins&(ir<R),iris); m(face&ins&(ir<R*.5),'050505'); m(face&ins&(np.hypot(xi+.002,ez-.003)<.0014),'ffffff')
        m(face&side&(np.abs(ex)<1.12+.10*fem)&(np.abs(ez-up-.0010*lash)<.0020*lash),'140a08'); m(face&side&(np.abs(ex)<1)&(np.abs(ez+e*.8+.0006)<.0008),lid,.8)
        if fem: m(face&side&(ex>.7)&(ex<1.55)&(np.abs(ez-.004-(ex-1)*.006)<.0016),'140a08')
        if brow: bz=1.786 if fem else 1.784; m(face&(ax>.012)&(ax<.060)&(np.abs(z-bz-.004*np.sin((ax-.012)/.048*2.6)+.10*np.clip(.026-ax,0,1))<(.0024 if fem else .004)),brow)
        if lines:
            for k in(0,1): m(face&side&(np.abs(ax-.034)<.020)&(np.abs(ez+.0135+.0055*k-.35*(ax-.034)**2*30)<.0010),lid,.6*lines)
            m(hd&(z<1.724)&(z>1.655),lid,.6*lines*st(.0045,.0008,np.abs(ax-(.030+(1.722-z)*.55))))
        if mouth:
            if fem: zz=z-1.6770; wd=np.clip(1-(ax/.026)**2,0,1); m(fr&(np.abs(zz)<.0085*wd+.0004)&(ax<.026),lip); m(fr&(np.abs(zz+.0003-.0016*np.cos(ax*230))<.0011)&(ax<.027),lid)
            else: m(fr&(np.abs(z-1.655)<.006)&(ax<.026),lip,.6); m(fr&(np.abs(z-1.664)<.0022)&(ax<.032),'2a100a')
def simplebake(objs,tex):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'
    if sc.world is None: sc.world=bpy.data.worlds.new('World')
    mat=bpy.data.materials.new('bake'); mat.use_nodes=True; nt=mat.node_tree; N=nt.nodes; N.clear(); out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); nt.links.new(em.outputs[0],out.inputs[0]); im=N.new('ShaderNodeTexImage'); N.active=im
    tc=N.new('ShaderNodeTexCoord'); geo=N.new('ShaderNodeNewGeometry'); att=N.new('ShaderNodeAttribute'); att.attribute_name='pid'; bev=N.new('ShaderNodeBevel'); bev.inputs['Radius'].default_value=.007; bev.samples=12
    dot=N.new('ShaderNodeVectorMath'); dot.operation='DOT_PRODUCT'; nt.links.new(bev.outputs[0],dot.inputs[0]); nt.links.new(geo.outputs['True Normal'],dot.inputs[1]); ao=N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.22; ao.samples=16
    for o in objs: o.data.materials.clear(); o.data.materials.append(mat)
    def bake(sock,n):
        img=bpy.data.images.new('b',tex,tex,float_buffer=True,is_data=True); im.image=img; nt.links.new(sock,em.inputs[0]); sc.cycles.samples=n
        for i,o in enumerate(objs):
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='EMIT',margin=4,use_clear=(i==0))
        a=np.empty(tex*tex*4,np.float32); img.pixels.foreach_get(a); return a.reshape(-1,4)[:,:3].astype(np.float64)
    return bake(tc.outputs['Object'],1),bake(geo.outputs['Normal'],1),np.rint(bake(att.outputs['Fac'],1)[:,0]).astype(int),bake(ao.outputs['AO'],16)[:,0],np.clip(1-bake(dot.outputs['Value'],16)[:,0],0,1)
def bake_paint(builds,names,mats,detail,out,tex=1024,uvk=None,weapon=False):
    """maillage + UV + texture peinte. Un seul atlas pour tous les Build passes"""
    sc=bpy.context.scene; objs=[]; pids=[]
    for b in builds:
        for n in b.pids:
            if n not in pids: pids.append(n)
    for k,(b,n) in enumerate(zip(builds,names)):
        me=bpy.data.meshes.new(n); me.from_pydata(b.v,[],b.f); at=me.attributes.new('pid','FLOAT','FACE'); at.data.foreach_set('value',[float(pids.index(b.pids[p])) for p in b.p]); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); o.location=(3*k,0,0); objs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(48))
    for o in objs:
        bpy.context.view_layer.objects.active=o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.002,scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for b,o in zip(builds,objs):
        uv=o.data.uv_layers.active.data; hv={i for i,w in enumerate(b.w) if w.get('head',0)>.9}
        for p in o.data.polygons:
            n=b.pids[b.p[p.index]]; k=(uvk or {}).get(n,1.0)
            if not weapon and k==1.0 and mats[n][1]=='skin' and all(v in hv for v in p.vertices): k=2.5
            if k!=1:
                for l in p.loop_indices: uv[l].uv=uv[l].uv*k
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.003,rotate=True,scale=True); bpy.ops.object.mode_set(mode='OBJECT')
    pos,nor,pid,AO,edge=simplebake(objs,tex); c=Paint(pos,nor,np.clip(pid,0,len(pids)-1),pids,mats); c.hd=np.zeros(len(pos),bool); c.base(); detail(c)
    C=c.C; gl=c.kind('glow'); hd=c.hd; soft=c.kind('cloth')|hd
    aoc=np.where(hd,np.clip(AO,.62,1),np.where(soft,np.clip(AO,.36,1),np.clip(AO,.20,1))); L=.60+.27*c.nz+.13*(-c.ny)+.08*c.nx; grad=1 if weapon else .80+.20*st(0,1.5,c.z)
    lum=np.clip(aoc**1.05*L*grad*1.55,0,1.45)*(.93+.14*c.n2); g=np.maximum(gl*1.0,c.glow); lum=lum*(1-g)+g*1.0; k=np.clip(lum,0,1)[:,None]
    C=C*(k+(1-k)*np.array([.40,.33,.46])*k**.5)*np.where(gl[:,None],1,np.array([1.03,1.0,.95])); C+=C*np.clip(lum-1,0,1)[:,None]*.9
    ed=st(.02,.16,edge)*np.where(hd|c.kind('hair')|c.kind('glow'),.22,1.)*st(.45,.8,AO); C=C+(np.clip(C*1.7+.07,0,1)-C)*(ed*.75*(.5+.5*c.n2))[:,None]; C=C+(C*.45-C)*(st(.02,.2,edge)*st(.55,.25,AO)*.7*(1-g))[:,None]; C=np.clip(C,0,1)
    img=bpy.data.images.new(names[0]+'_albedo',tex,tex,alpha=False); img.pixels.foreach_set(np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel()); img.filepath_raw=out; img.file_format='PNG'; img.save(); img.pack()
    m=mkmat('M_'+names[0],img)
    for o in objs: o.data.materials.clear(); o.data.materials.append(m); o.data.attributes.remove(o.data.attributes['pid']); o.location=(0,0,0)
    return objs,img
def mkmat(name,img):
    m=bpy.data.materials.new(name); m.use_nodes=True; bs=m.node_tree.nodes['Principled BSDF']; ti=m.node_tree.nodes.new('ShaderNodeTexImage'); ti.image=img; m.node_tree.links.new(ti.outputs[0],bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=.9; bs.inputs['Specular IOR Level'].default_value=.15; m.use_backface_culling=False; return m
tris=lambda o:sum(len(p.vertices)-2 for p in o.data.polygons)

# ================= squelette et pose =================
def make_rig(name,K):
    ar=bpy.data.armatures.new(name); rig=bpy.data.objects.new(name,ar); bpy.context.scene.collection.objects.link(rig); bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
    def bone(n,a,b,par,roll=None,deform=True):
        e=ar.edit_bones.new(n); e.head=a; e.tail=b; e.use_deform=deform
        if par: e.parent=ar.edit_bones[par]
        if roll is not None: e.align_roll(roll)
    bone('root',(0,0,0),(0,.2,0),None,deform=False); bone('hips',(0,0,.96),(0,0,1.08),'root',-Y); bone('spine',(0,0,1.08),(0,.005,1.27),'hips',-Y); bone('chest',(0,.005,1.27),(0,.01,1.53),'spine',-Y); bone('neck',(0,.005,1.53),(0,-.02,1.62),'chest',-Y); bone('head',(0,-.02,1.62),(0,-.02,1.88),'neck',-Y)
    for s,k in(('.L',1),('.R',-1)):
        f=lambda v:V((v[0]*k,v[1],v[2])); hp=V((K.hipx+.02,0,.95)); kn=V((K.knee,-.016,.53)); an=V((K.ank,.004,.13))
        bone('clavicle'+s,f((.03,.01,1.47)),f(K.SH),'chest',-Y); bone('upper_arm'+s,f(K.SH),f(K.EL),'clavicle'+s,-Y); bone('forearm'+s,f(K.EL),f(K.WR),'upper_arm'+s,-Y); bone('hand'+s,f(K.WR),f(K.WR+A*.11),'forearm'+s,-Y); bone('weapon'+s,f(K.G),f(K.G+A*.1),'hand'+s,-Y,False)
        bone('thigh'+s,f(hp),f(kn),'hips',-Y); bone('shin'+s,f(kn),f(an),'thigh'+s,-Y); bone('foot'+s,f(an),f(K.fb+K.fd*.2+Z*.03),'shin'+s,Z)
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in rig.pose.bones: b.rotation_mode='QUATERNION'
    return rig
def skin(o,rig,ws):
    for i,w in enumerate(ws):
        t=sum(w.values()) or 1
        for n,k in w.items():
            if k>1e-3: (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([i],k/t,'REPLACE')
    o.parent=rig; o.modifiers.new('Armature','ARMATURE').object=rig
Rx=lambda d:Matrix.Rotation(math.radians(d),3,'X'); Ry=lambda d:Matrix.Rotation(math.radians(d),3,'Y'); Rz=lambda d:Matrix.Rotation(math.radians(d),3,'Z')
def twist(d0,u0,d,u):
    fr=lambda d,u:(lambda u:Matrix((d,u,d.cross(u))).transposed())((u-d*u.dot(d)).normalized()); return fr(d.normalized(),u)@fr(d0.normalized(),u0).transposed()
STANCE=dict(off=(0,0),hz=-.055,hyaw=0,hlean=2,hroll=0,slean=6,sroll=0,tw=0,look=(0,-1,0),fL=(.29,-.10,0,8,0),fR=(.29,.12,0,14,0),lift=0)
class Poser:
    def __init__(s,rig,K):
        s.rig=rig; s.K=K; b=list(rig.data.bones); s.R={q.name:q.matrix_local.copy() for q in b}; s.P={q.name:q.parent.name if q.parent else None for q in b}; s.o=[q.name for q in b]; s.L={n:(s.R[s.P[n]].inverted()@s.R[n] if s.P[n] else s.R[n]) for n in s.o}
        d=lambda a,b:(s.R[b].translation-s.R[a].translation).length; s.l=(d('thigh.L','shin.L'),d('shin.L','foot.L')); s.a=(d('upper_arm.L','forearm.L'),d('forearm.L','hand.L'))
    def solve(s,st_,hold):
        """st_ : posture (dict STANCE) ; hold : mains en repere corps {R:(prise,avant,dessus,pole), L:...}"""
        P={**STANCE,**st_}; M={}; R=s.R
        def put(n,Q,loc=None): m=(Q@R[n].to_3x3()).to_4x4(); m.translation=loc if loc is not None else M[s.P[n]]@s.L[n].translation; M[n]=m
        M['root']=R['root'].copy(); hl,sl,tw=P['hlean'],P['slean'],P['tw']+hold.get('tw',0); put('hips',Rz(P['hyaw'])@Rx(hl)@Ry(P['hroll']),V((P['off'][0],P['off'][1],.96+P['hz'])))
        put('spine',Rz((P['hyaw']+tw)*.5)@Rx((hl+sl)*.5)@Ry((P['hroll']+P['sroll'])*.5)); CR=Rz(tw)@Rx(sl)@Ry(P['sroll']); put('chest',CR); ly,lp,lr=P['look']; HR=Rz(ly)@Rx(lp)@Ry(lr); put('neck',Rz((ly+tw)*.5)@Rx((sl+lp)*.5)); put('head',HR); s.bad=[]
        for k,q in(('.L',1),('.R',-1)):
            put('clavicle'+k,CR); a1,a2=s.a; G,F,Up,pole=[V(v) for v in hold[k[1]]]; F.normalize(); Up=(Up-F*Up.dot(F)).normalized(); r0=R['hand'+k].to_3x3().col[1].normalized(); HQ=twist(r0,U,F,Up); wr=G-HQ@(s.R['weapon'+k].translation-s.R['hand'+k].translation)
            sh=M['clavicle'+k]@s.L['upper_arm'+k].translation; d=wr-sh; D=min(d.length,(a1+a2)*.995)
            if d.length>(a1+a2): s.bad.append((k,round(d.length-(a1+a2),3)))
            d.normalize(); p=(pole-d*pole.dot(d)).normalized(); c=(a1*a1+D*D-a2*a2)/(2*a1*D); el=sh+d*a1*c+p*a1*math.sqrt(max(0,1-c*c)); w=sh+d*D; du,df=(el-sh).normalized(),(w-el).normalized()
            Ru=(CR@r0).rotation_difference(du).to_matrix()@CR; put('upper_arm'+k,Ru); Rf=(Ru@r0).rotation_difference(df).to_matrix()@Ru; ca=Rf@U; hu=(HQ@r0).rotation_difference(df).to_matrix()@Up; th=math.atan2(df.dot(ca.cross(hu)),ca.dot(hu)-ca.dot(df)*hu.dot(df)); put('forearm'+k,Matrix.Rotation(math.radians(58)*math.sin(th),3,df)@Rf); put('hand'+k,HQ); M['weapon'+k]=M['hand'+k]@s.L['weapon'+k]
            x,y,z,fy,fp=P['f'+k[1]]; FY=Rz(fy*q); piv=V((0,-.17,.02)) if fp>0 else V((0,.10,0)); Rp=FY@Rx(fp); ank=V((x*q,y,z))+FY@piv+Rp@(V((0,0,.13))-piv); hip=M['hips']@s.L['thigh'+k].translation; d=ank-hip; l1,l2=s.l; D=min(d.length,(l1+l2)*.998); d.normalize(); pole=FY@Rx(min(fp,0))@V((.12*q,-1,0)); pole=(pole-d*pole.dot(d)).normalized(); c=(l1*l1+D*D-l2*l2)/(2*l1*D); kn=hip+d*l1*c+pole*l1*math.sqrt(max(0,1-c*c)); an=hip+d*D
            for bn,d_,l in(('thigh'+k,kn-hip,hip),('shin'+k,an-kn,kn)): put(bn,twist(R[bn].to_3x3().col[1],U,d_,pole),l)
            put('foot'+k,Rp,an)
        return {n:s.L[n].inverted()@((M[s.P[n]].inverted()@M[n]) if s.P[n] else M[n]) for n in s.o}
    def key(s,B,frame,prev):
        for n,m in B.items():
            q=m.to_quaternion(); b=s.rig.pose.bones[n]
            if n in prev and prev[n].dot(q)<0: q.negate()
            prev[n]=q; b.rotation_quaternion=q; b.keyframe_insert('rotation_quaternion',frame=frame)
            if n in('root','hips'): b.location=m.translation; b.keyframe_insert('location',frame=frame)
def linear(rig):
    ad=rig.animation_data
    for fc_ in ad.action.layers[0].strips[0].channelbag(ad.action_slot).fcurves:
        for k in fc_.keyframe_points: k.interpolation='LINEAR'
def studio():
    sc=bpy.context.scene
    def light(n,rot,e,c): l=bpy.data.lights.new(n,'SUN'); l.energy=e; l.color=c; l.angle=.15; o=bpy.data.objects.new(n,l); o.rotation_euler=[math.radians(a) for a in rot]; sc.collection.objects.link(o)
    light('Key',(48,0,-35),2.6,(1,.93,.82)); light('Rim',(-60,0,-30),1.6,(.65,.78,1)); w=sc.world or bpy.data.worlds.new('World'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.52,.50,.52,1); bg.inputs[1].default_value=.75
    bpy.ops.mesh.primitive_plane_add(size=60); f=bpy.context.object; f.name='Floor'; m=bpy.data.materials.new('Floor'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.33,.27,.21,1); f.data.materials.append(m)
    c=bpy.data.objects.new('Cam',bpy.data.cameras.new('Cam')); sc.collection.objects.link(c); sc.camera=c; sc.render.engine='BLENDER_EEVEE'; sc.view_settings.view_transform='Standard'; sc.eevee.taa_render_samples=16; sc.render.image_settings.file_format='PNG'; return c
def shot(path,loc,tgt,lens,res):
    sc=bpy.context.scene; c=sc.camera; c.location=loc; c.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler(); c.data.lens=lens; sc.render.resolution_x,sc.render.resolution_y=res; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
def sheet(paths,out): # planche horizontale sans dependance
    a=[]
    for p in paths: i=bpy.data.images.load(p); w,h=i.size; q=np.empty(w*h*4,np.float32); i.pixels.foreach_get(q); a.append(q.reshape(h,w,4)); os.remove(p)
    a=np.concatenate(a,1); h,w,_=a.shape; i=bpy.data.images.new('sheet',w,h); i.pixels.foreach_set(a.ravel()); i.filepath_raw=out; i.file_format='PNG'; i.save()
def jpg(img,q=88):
    sc=bpy.context.scene; p=os.path.join(bpy.app.tempdir,img.name+'.jpg'); s=sc.render.image_settings; s.file_format='JPEG'; s.quality=q; vt=sc.view_settings.view_transform; sc.view_settings.view_transform='Standard'; img.save_render(p,scene=sc); s.file_format='PNG'; return 'data:image/jpeg;base64,'+base64.b64encode(open(p,'rb').read()).decode()
def glb(objs,path,images=True,anim=False):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=anim,**(dict(export_animation_mode='ACTIONS',export_force_sampling=False,export_optimize_animation_size=True) if anim else {}),**({} if images else {'export_image_format':'NONE'}))
# ================= pieces de costume reutilisables =================
def arc(z,a,b,y,t0,t1,n,e=2.4): return [V((a*sp(math.sin(t),e),y-b*sp(math.cos(t),e),z)) for t in(math.radians(t0+(t1-t0)*j/(n-1)) for j in range(n))]
def arcs(b,pid,rows,t0,t1,n=9,w=None,e=2.4,th=.012):
    """panneau courbe (tablier, cape, plastron) : rows (z,a,b,y[,t0,t1]) ; angle 0 = devant, 180 = dos"""
    R=[]
    for q in rows: z,a,c,y=q[:4]; u,v=(q[4],q[5]) if len(q)>4 else (t0,t1); o=arc(z,a,c,y,u,v,n,e); i=arc(z,a-th,c-th,y,u,v,n,e); R.append(o+i[::-1])
    b.loft(pid,R,w or b.K.wT)
def beard(b,pid,rows,n=9,w=HD): b.loft(pid,[ring((0,HY-o,z),a,c,n,e=2.2,ph=.25) for z,a,c,o in rows],w)
def around(b,pid,z0,z1,a,c,y,n,wid,th=.008,flare=1.1,t0=0,t1=360,w=None,cut=0):
    """bandes verticales autour du corps (pteruges, franges)"""
    for i in range(n):
        t=math.radians(t0+(t1-t0)*(i+.5)/n); d=V((math.sin(t),-math.cos(t),0)); p=lambda z,k:V((a*k*sp(math.sin(t),2.4),y-c*k*sp(math.cos(t),2.4),z)); s_=V((math.cos(t),math.sin(t),0)); h=wid/2; P=p(z0,1),p(z1,flare)
        b.loft(pid,[[P[0]+s_*h,P[0]-s_*h,P[0]-s_*h-d*th,P[0]+s_*h-d*th],[P[1]+s_*h,P[1]-s_*h,P[1]-s_*h-d*th,P[1]+s_*h-d*th],[P[1]-Z*cut+s_*.004,P[1]-Z*cut-s_*.004,P[1]-Z*cut-s_*.004-d*th,P[1]-Z*cut+s_*.004-d*th]],w or b.K.wS)
def profile(b,pid,pts,x0,x1,w,side='C'): b.loft(pid,[[V((x,y,z)) for y,z in pts] for x in(x0,x1)],w,side)   # silhouette dans le plan YZ
def specs(b,lens,rim,r=.024,z=1.757,d=.108,sq=1.0,n=10,side='B'):
    """lunettes : verre + monture + branche"""
    c=lambda k,o:[fc(.034+r*k*math.cos(t),d+o-.012*(math.cos(t)>.3)*k,z+r*k*sq*math.sin(t)) for t in(2*math.pi*(i+.5)/n for i in range(n))]
    if lens: b.loft(lens,[c(.96,-.002),c(.90,.003)],HD,side,caps=(0,1))
    b.loft(rim,[c(1.0,-.004),c(1.14,0),c(1.0,.005),c(.88,.001)],HD,side,caps=(0,0)); b.tube(rim,[fc(.034+r,d-.012,z+.004),fc(.078,.050,z+.006),fc(.086,-.02,z+.004)],.0028,HD,side,n=4)
    if side=='B': b.tube(rim,[fc(-.034+r*.95,d+.002,z+.005),fc(0,d+.010,z+.009),fc(.034-r*.95,d+.002,z+.005)],.003,HD,n=4)
def gear(b,pid,c,r,ax,w,side='C',t=8,th=.012,hole=None):
    c=V(c); ax=V(ax).normalized(); u=ax.cross(Z if abs(ax.z)<.9 else X).normalized(); v=ax.cross(u); P=[]
    for i in range(t*4): a=2*math.pi*i/(t*4); k=1.0 if i%4 in(0,1) else .78; P.append((u*math.cos(a)+v*math.sin(a))*r*k)
    b.loft(pid,[[c+p-ax*th/2 for p in P],[c+p+ax*th/2 for p in P]],w,side)
    if hole: b.loft(hole,[[c+p*.35+ax*th/2 for p in P],[c+p*.28+ax*(th/2+.008) for p in P]],w,side)
