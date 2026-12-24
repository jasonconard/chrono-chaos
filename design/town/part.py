"""Un maillage a facettes et ses textures, communs aux decors de la ville et du chateau.
La planche (CELLS, SIGNS) est celle du dossier du script qui importe ce fichier."""
import json,math,random
import atlas
from atlas import SIGNS,cell
from mathutils import Matrix,Vector as V
pi=math.pi; S=1024; H=getattr(atlas,'HIGH',S)   # (largeur et hauteur de la planche)
class Part:
    """faces a plat : chaque face a ses sommets. T : transformation en cours"""
    def __init__(s): s.v=[];s.f=[];s.uv=[];s.c=[];s.T=Matrix();s.tint='ffffff';s.q=[];s.size=[];s.group=None;s.base=False
    def face(s,P,UV):
        n=len(s.v); s.v+=[s.T@V(p) for p in P]; s.f.append(tuple(range(n,n+len(P)))); s.uv+=UV; s.c+=[s.tint]*len(P)
        if s.group is None: Q=s.v[n:]; s.size.append(1e9 if s.base else sum(((b-Q[0]).cross(c-Q[0])).length for b,c in zip(Q[1:],Q[2:]))/2); s.q.append(len(s.size)-1)   # (voir audit.py)
        else: s.q.append(s.group)
    def quad(s,a,b,c,d,mat,stretch=2.0,rot=False):
        """a b c d dans le sens direct vu de dehors ; a-b : largeur, a-d : hauteur. Coupe en carreaux de 2 m"""
        a,b,c,d=map(V,(a,b,c,d)); w=max((b-a).length,(c-d).length); h=max((d-a).length,(c-b).length); nu,nv=max(1,math.ceil(w/stretch-1e-6)),max(1,math.ceil(h/stretch-1e-6)); X,Y=cell(mat)
        p=lambda i,j:(a.lerp(b,i/nu)).lerp(d.lerp(c,i/nu),j/nv)
        tw,th=min(64,w/nu*32),min(64,h/nv*32)
        if rot: tw,th=th,tw
        k=((s.T@b-s.T@a).length*(s.T@d-s.T@a).length); s.size.append(1e9 if s.base else k); s.group=len(s.size)-1
        for i in range(nu):
            for j in range(nv):
                ox=X+random.random()*(64-tw); oy=Y+random.random()*(64-th); e=.4; q=[(ox+e,oy+th-e),(ox+tw-e,oy+th-e),(ox+tw-e,oy+e),(ox+e,oy+e)]
                if rot: q=[q[1],q[2],q[3],q[0]]
                s.face([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],[(x/S,1-y/H) for x,y in q])
        s.group=None
    def sign(s,a,b,c,d,n):
        x,y,w,h=SIGNS[n]; e=.3; s.face([a,b,c,d],[(u/S,1-v/H) for u,v in((x+e,y+h-e),(x+w-e,y+h-e),(x+w-e,y+e),(x+e,y+e))])
    def box(s,lo,hi,mat,no='',rot=False,stretch=2.0,**other):
        """no : faces oubliees parmi NSEWTB (nord = -z)"""
        x0,y0,z0=lo; x1,y1,z1=hi; m=lambda k:other.get(k,mat)
        F=dict(S=((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)),N=((x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)),E=((x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1)),W=((x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)),T=((x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0)),B=((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)))
        for k,q in F.items():
            if k not in no: s.quad(*q,m(k),stretch,rot)
    def lathe(s,c,prof,mat,n=8,axis='y',caps=(1,1),cap=None):
        """prof : (rayon, hauteur le long de l'axe) depuis c"""
        c=V(c); ax={'y':lambda r,h,t:V((r*math.cos(t),h,-r*math.sin(t))),'z':lambda r,h,t:V((r*math.cos(t),r*math.sin(t),h)),'x':lambda r,h,t:V((h,r*math.cos(t),r*math.sin(t)))}[axis]
        P=lambda i,k:c+ax(prof[i][0],prof[i][1],2*pi*k/n)
        for i in range(len(prof)-1):
            if abs(prof[i][0]-prof[i+1][0])+abs(prof[i][1]-prof[i+1][1])<1e-6: continue
            for k in range(n): s.quad(P(i,k),P(i,k+1),P(i+1,k+1),P(i+1,k),prof[i+1][2] if len(prof[i+1])>2 else mat,4)
        for i,on,sg in((0,caps[0],-1),(len(prof)-1,caps[1],1)):
            if on and prof[i][0]>.004:
                X,Y=cell(cap or mat); r=min(30,prof[i][0]*32); q=[P(i,k) for k in range(n)][::sg]; s.face(q,[((X+32+r*math.cos(2*pi*k/n*sg))/S,1-(Y+32+r*math.sin(2*pi*k/n*sg))/H) for k in range(n)])
    def bar(s,a,b,r,mat,n=4):
        """tige de a a b"""
        a,b=V(a),V(b); d=(b-a).normalized(); x=d.cross(V((0,1,0)) if abs(d.y)<.9 else V((1,0,0))).normalized(); y=d.cross(x); P=lambda c,k:c+(x*math.cos(2*pi*(k+.5)/n)+y*math.sin(2*pi*(k+.5)/n))*r*(1.41 if n==4 else 1)
        for k in range(n): s.quad(P(a,k),P(a,k+1),P(b,k+1),P(b,k),mat,4)
        for c,sg in((a,-1),(b,1)): q=[P(c,k) for k in range(n)][::sg]; X,Y=cell(mat); s.face(q,[((X+32+r*32*math.cos(2*pi*k/n))/S,1-(Y+32+r*32*math.sin(2*pi*k/n))/H) for k in range(n)])
    def gable(s,x0,x1,z0,z1,y,h,mat,wall,along='z',over=.35,t=.12):
        """toit a deux pentes, faite le long de « along »"""
        if along=='x': old=s.T; s.T=old@Matrix.Translation((x0,0,z1))@Matrix.Rotation(pi/2,4,'Y'); s.gable(0,z1-z0,0,x1-x0,y,h,mat,wall,'z',over,t); s.T=old; return
        m=(x0+x1)/2; k=h/((x1-x0)/2); ex=x0-over,x1+over; ey=y-over*k; zz=z0-over,z1+over
        s.quad((ex[0],ey+t,zz[0]),(ex[0],ey+t,zz[1]),(m,y+h+t,zz[1]),(m,y+h+t,zz[0]),mat); s.quad((ex[1],ey+t,zz[1]),(ex[1],ey+t,zz[0]),(m,y+h+t,zz[0]),(m,y+h+t,zz[1]),mat)
        s.quad((ex[0],ey,zz[1]),(ex[0],ey,zz[0]),(m,y+h,zz[0]),(m,y+h,zz[1]),'dark'); s.quad((ex[1],ey,zz[0]),(ex[1],ey,zz[1]),(m,y+h,zz[1]),(m,y+h,zz[0]),'dark')
        for z,sg in((zz[1],1),(zz[0],-1)):
            for a,b in((ex[0],m),(m,ex[1])):
                ya,yb=(ey,y+h) if a<m else (y+h,ey); q=[(a,ya,z),(b,yb,z),(b,yb+t,z),(a,ya+t,z)]; s.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),'dark')
        X,Y=cell(wall)
        for z,sg in((z1,1),(z0,-1)):
            n=6
            for i in range(n):   # pignon en bandes, pour garder la taille des texels
                f0,f1=i/n,(i+1)/n; a,b=x0+(m-x0)*f0,x1-(x1-m)*f0; c,d=x1-(x1-m)*f1,x0+(m-x0)*f1; q=[(a,y+h*f0,z),(b,y+h*f0,z),(c,y+h*f1,z),(d,y+h*f1,z)]; s.quad(*(q if sg>0 else [q[1],q[0],q[3],q[2]]),wall)
    def at(s,x,y,z,turn=0,k=1): s.T=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(turn),4,'Y')@Matrix.Scale(k,4); return s
    def home(s): s.T=Matrix()
def pack(path):
    """normales, uv et couleurs sur 4 octets chacune (KHR_mesh_quantization) : le fichier fond de moitie"""
    import struct,numpy as np
    b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]; use={}; col=set()
    for m in j['meshes']:
        for r in m['primitives']:
            for k,i in r['attributes'].items(): use[i]=k
    where={a['bufferView']:i for i,a in enumerate(j['accessors'])}; out=b''
    for v,view in enumerate(j['bufferViews']):
        d=B[view.get('byteOffset',0):][:view['byteLength']]; i=where.get(v); k=use.get(i,'')
        if k=='NORMAL': q=np.frombuffer(d,'<f4').reshape(-1,3); d=np.c_[np.rint(q*127),np.zeros(len(q))].astype('i1').tobytes(); j['accessors'][i].update(componentType=5120,normalized=True); view['byteStride']=4
        if k.startswith('TEXCOORD'): d=np.rint(np.clip(np.frombuffer(d,'<f4'),0,1)*65535).astype('<u2').tobytes(); j['accessors'][i].update(componentType=5123,normalized=True)
        if k=='COLOR_0': d=np.rint(np.frombuffer(d,'<u2')/257).astype('u1').tobytes(); j['accessors'][i].update(componentType=5121,normalized=True)
        view.update(byteOffset=len(out),byteLength=len(d)); out+=d+b'\0'*(-len(d)%4)
    for key in('extensionsUsed','extensionsRequired'): j[key]=sorted({*j.get(key,[]),'KHR_mesh_quantization'})
    j['buffers'][0]['byteLength']=len(out); h=json.dumps(j,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
    open(path,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(h)+len(out),len(h),0x4E4F534A)+h+struct.pack('<II',len(out),0x004E4942)+out)
