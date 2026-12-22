"""Cow-boy low-poly style arcade 2002. Usage :
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P build_cowboy.py
Repere : Z haut, le perso regarde -Y, sa gauche est +X. Unites : metres."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector as V, Matrix
OUT=os.path.dirname(os.path.abspath(__file__)); TEX=1024
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
PIDS=['skin','hair','eye','hat','hatband','bandana','shirt','vest','denim','chaps','boot','sole','glove','belt','metal','brass','holster','wood','cigar','dark','fringe']
P={n:i for i,n in enumerate(PIDS)}

# ------------------------------------------------------------ geometrie
class Build:
    def __init__(s): s.v=[];s.f=[];s.p=[];s.w=[]
    def part(s,pid,vs,fs,ws,mirror=False,recalc=True):
        if recalc:
            bm=bmesh.new(); bv=[bm.verts.new(v) for v in vs]
            for f in fs:
                try: bm.faces.new([bv[i] for i in f])
                except ValueError: pass
            bm.verts.index_update(); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
            fs=[[v.index for v in f.verts] for f in bm.faces]; bm.free()
        o=len(s.v); s.v+=[tuple(v) for v in vs]; s.f+=[[i+o for i in f] for f in fs]; s.p+=[P[pid]]*len(fs); s.w+=ws
        if mirror:
            sw=lambda n:n[:-1]+'R' if n.endswith('.L') else n
            s.part(pid,[(-v[0],v[1],v[2]) for v in vs],[f[::-1] for f in fs],[{sw(k):x for k,x in w.items()} for w in ws],recalc=False)
    def loft(s,pid,rings,w,mirror=False,caps=(1,1),closed=True):
        n=len(rings[0]); vs=[V(p) for r in rings for p in r]
        if isinstance(w,dict): w=[w]*len(rings)
        ws=[w[i] for i in range(len(rings)) for _ in range(n)]; fs=[]
        for i in range(len(rings)-1):
            for j in range(n if closed else n-1):
                k=(j+1)%n; fs.append([i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j])
        if caps[0]: fs.append(list(range(n)))
        if caps[1]: fs.append([(len(rings)-1)*n+j for j in range(n)])
        s.part(pid,vs,fs,ws,mirror)
def sp(c,e): return math.copysign(abs(c)**(2/e),c)
def ring(c,rx,ry,n=10,ax=X,ay=Y,e=2.0,ph=0.0):
    c=V(c); return [c+ax*rx*sp(math.cos(a),e)+ay*ry*sp(math.sin(a),e) for a in (2*math.pi*(i+ph)/n for i in range(n))]
def chain(pts,rad,n=5,up=Z,e=2.0):
    """tube le long d'une polyligne; rad=[(largeur,epaisseur)]"""
    pts=[V(p) for p in pts]; R=[]
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        a=t.cross(up).normalized(); b=a.cross(t)
        R.append(ring(p,rad[i][0],rad[i][1],n,a,b,e,.5))
    return R
def box(c,sx,sy,sz,ax=X,ay=Y,az=Z):
    c=V(c); return [[c+ax*x*sx+ay*y*sy+az*z*sz for x,y in((-1,-1),(1,-1),(1,1),(-1,1))] for z in(-1,1)]

B=Build(); H={'hips':1}; SP={'spine':1}; CH={'chest':1}; HD={'head':1}
# --- torse (chemise)
T=[(.90,.10,.085,.005,H),(.955,.158,.118,.005,H),(1.03,.153,.112,.0,H),(1.10,.140,.102,-.004,{'hips':.4,'spine':.6}),
   (1.20,.158,.112,-.004,SP),(1.31,.190,.132,.0,{'spine':.3,'chest':.7}),(1.41,.207,.138,.010,CH),(1.485,.185,.115,.018,CH),(1.535,.105,.085,.012,CH),(1.56,.066,.066,.0,CH)]
B.loft('denim',[ring((0,y,z),a,b,14,e=2.4,ph=.5) for z,a,b,y,_ in T[:3]],[t[4] for t in T[:3]],caps=(1,0))
B.loft('shirt',[ring((0,y,z),a,b,14,e=2.4,ph=.5) for z,a,b,y,_ in T[2:]],[t[4] for t in T[2:]],caps=(0,0))
B.loft('skin',[ring((0,0,1.54),.062,.064,8),ring((0,-.014,1.60),.056,.06,8),ring((0,-.02,1.66),.055,.06,8)],[CH,{'neck':1},HD],caps=(0,0))
# --- gilet : coque ouverte devant
VL=[(1.035,.170,.128,0,26),(1.12,.158,.120,-.004,20),(1.21,.176,.130,-.004,17),(1.32,.207,.150,.0,20),(1.42,.219,.155,.010,29),(1.495,.196,.132,.018,42),(1.543,.118,.100,.014,60)]
VR=[]
for k,(z,a,b,y,g) in enumerate(VL):
    r=[]
    for j in range(15):
        t=math.radians(g+(360-2*g)*j/14); dz=0
        if k==0: dz=-.055*max(0,1-abs(j-1)/1.6)-.055*max(0,1-abs(j-13)/1.6)
        r.append(V((a*sp(math.sin(t),2.4),y-b*sp(math.cos(t),2.4),z+dz)))
    r=[V((r[0].x*.93,r[0].y+.02,r[0].z))]+r+[V((r[-1].x*.93,r[-1].y+.02,r[-1].z))]; VR.append(r)
VR=[[V((p.x*.9,p.y*.88,p.z+.004)) for p in VR[0]]]+VR
B.loft('vest',VR,[H,{'hips':.7,'spine':.3},{'hips':.3,'spine':.7},SP,{'spine':.3,'chest':.7},CH,CH,CH],caps=(0,0),closed=False)
# boutons + etoile percee
for z,y in((1.13,-.110),(1.20,-.120),(1.27,-.130)): B.loft('brass',[ring((0,y,z),.010,.010,6,X,Z),ring((0,y-.008,z),.007,.007,6,X,Z)],SP,caps=(0,1))
c=V((.112,-.146,1.375)); nn=V((.35,-.93,.12)).normalized(); ax=nn.cross(Z).normalized(); az=ax.cross(nn)
if ax.x<0: ax=-ax
st=[c+nn*.004+(ax*math.sin(i*math.pi/5)+az*math.cos(i*math.pi/5))*(.040 if i%2==0 else .018) for i in range(10)]
B.part('brass',st+[c+nn*.016],[[i,(i+1)%10,10] for i in range(10)],[CH]*11)
# --- bandana
def bring(z,r,ry,y,drop): return [V((r*math.sin(t),y-ry*math.cos(t),z-drop*max(0,math.cos(t))**3)) for t in (2*math.pi*i/12 for i in range(12))]
B.loft('bandana',[bring(1.60,.060,.064,-.008,.0),bring(1.612,.078,.082,-.008,.01),bring(1.578,.100,.100,-.006,.035),bring(1.535,.105,.118,-.004,.085),bring(1.535,.085,.095,.0,.07)],[{'neck':1},{'neck':1},{'neck':.5,'chest':.5},CH,CH],caps=(0,0))
for sx in(-1,1): B.loft('bandana',chain([(0,.085,1.585),(.03*sx,.115,1.565),(.055*sx,.12,1.50)],[(.012,.012),(.022,.008),(.03,.004)],4,Y),CH)
# --- jambes : jean + chaps evases
LG=[((.085,.005,.965),.092,.112,{'hips':.7,'thigh.L':.3}),((.110,.0,.87),.100,.116,{'hips':.15,'thigh.L':.85}),((.138,-.004,.73),.094,.108,{'thigh.L':1}),((.160,-.012,.60),.080,.092,{'thigh.L':1}),
    ((.170,-.016,.53),.079,.090,{'thigh.L':.5,'shin.L':.5}),((.178,-.010,.46),.077,.088,{'shin.L':1}),((.194,.0,.32),.093,.110,{'shin.L':1}),((.212,.004,.165),.121,.143,{'shin.L':1}),((.212,.004,.172),.095,.115,{'shin.L':1})]
B.loft('chaps',[ring(c,a,b,12,e=2.3,ph=.5) for c,a,b,_ in LG],[l[3] for l in LG],True,(1,0))
# genouillere cousue
B.loft('chaps',[ring((.168,-.092,.545),.050,.060,6,X,Z),ring((.168,-.114,.545),.034,.042,6,X,Z)],{'thigh.L':.5,'shin.L':.5},True,(0,1))
# franges laterales (dents de scie)
vs=[];fs=[];ws=[]; N=13
for i in range(N):
    t0,t1=i/N,(i+1)/N
    def edge(t):
        z=.86-t*.66; k=np.interp(z,[l[0][2] for l in LG[:8]][::-1],range(7,-1,-1)); i0=int(min(k,6)); q=k-i0
        c0,c1=LG[i0],LG[i0+1]; return V(((c0[0][0]+c0[1])*(1-q)+(c1[0][0]+c1[1])*q-.006,.02,z))
    a,b=edge(t0),edge(t1); tip=V((b.x+.040+.022*t1,.040,b.z-.040)); o=len(vs)
    vs+=[a+V((0,-.012,0)),b+V((0,-.012,0)),tip,a+V((0,.012,0)),b+V((0,.012,0))]; fs+=[[o,o+1,o+2],[o+4,o+3,o+2],[o+3,o,o+2],[o+1,o+4,o+2]]
    ws+=[{'thigh.L':1} if (a.z+b.z)/2>.53 else {'shin.L':1}]*5
B.part('fringe',vs,fs,ws,True)
# --- bottes : loft talon -> pointe, pied legerement ouvert
fd=V((.26,-1,0)).normalized(); fs_=V((1,.26,0)).normalized(); fb=V((.214,.0,0)); FT={'foot.L':1}
def fr(t,w,z0,z1): 
    c=fb+fd*t; return [c+fs_*x*w+Z*(z0+(z1-z0)*h) for x,h in((-.8,0),(-1,.35),(-.72,.85),(0,1),(.72,.85),(1,.35),(.8,0))]
B.loft('boot',[fr(-.105,.040,.05,.15),fr(-.095,.054,.045,.24),fr(-.02,.060,.04,.25),fr(.055,.060,.028,.19),fr(.13,.066,.022,.125),fr(.205,.056,.026,.095),fr(.262,.026,.042,.080)],FT,True)
B.loft('sole',[[fb+fd*t+fs_*x*w+Z*z for x,z in((-1,z0),(1,z0),(1,z1),(-1,z1))] for t,w,z0,z1 in((.0,.056,.022,.042),(.06,.062,.0,.03),(.14,.070,.0,.026),(.21,.060,.004,.03),(.272,.024,.026,.046))],FT,True)
B.loft('sole',[[fb+fd*t+fs_*x*w+Z*z for t,x in((-.112,-1),(-.112,1),(-.01,1),(-.01,-1))] for z,w in((0,.044),(.052,.056))],FT,True)
sc=fb-fd*.165+Z*.085
B.loft('metal',[[fb-fd*t+fs_*x*.010+Z*(.085+h*.009) for x,h in((-1,-1),(1,-1),(1,1),(-1,1))] for t in(.09,.165)],FT,True)
st=[sc+(fd*math.cos(i*math.pi/6)+Z*math.sin(i*math.pi/6))*(.040 if i%2==0 else .017) for i in range(12)]
B.part('brass',st+[sc+fs_*.010,sc-fs_*.010],[[i,(i+1)%12,12] for i in range(12)]+[[(i+1)%12,i,13] for i in range(12)],[FT]*14,True)
# --- ceinturons croises + boucle + holsters
for k,off in((.20,.0),(-.20,.012)):
    R=[]
    for dr,dz in((-.012,.026),(.010+off,.022),(.010+off,-.022),(-.012,-.026)):
        R.append([V(((.166+dr)*sp(math.sin(t),2.4),.003-(.125+dr)*sp(math.cos(t),2.4),.985+dz+k*(.17*math.sin(t))-.018*math.cos(t))) for t in (2*math.pi*i/16 for i in range(16))])
    B.loft('belt',R,H,caps=(0,0))
B.loft('brass',[[V((x*w,y,.967+z*h)) for x,z in((-1,-.7),(-.7,-1),(.7,-1),(1,-.7),(1,.7),(.7,1),(-.7,1),(-1,.7))] for w,h,y in((.046,.034,-.140),(.046,.034,-.158),(.034,.023,-.164))],H,caps=(0,1))
HT={'hips':.35,'thigh.L':.65}
B.loft('holster',[ring((x,y,z),a,b,8,ay=Y,e=2.8,ph=.5) for x,y,z,a,b in((.222,.0,.935,.030,.062),(.226,.0,.925,.038,.070),(.240,-.004,.84,.034,.062),(.250,-.012,.73,.025,.043),(.253,-.016,.685,.019,.032))],HT,True)
B.loft('belt',[ring((.236,-.002,z),.043,.070,8,e=2.8,ph=.5) for z in(.875,.845)],HT,True)

# --- bras (A-pose 45 deg), tenu en main : canon dans l'axe de l'avant-bras
s2=math.sqrt(.5); A=V((s2,0,-s2)); U=V((0,-1,0)); S=V((-s2,0,-s2))
SH=V((.188,.012,1.445)); EL=SH+A*.275; WR=EL+A*.255
def arm(p,t,a,b,n=10,e=2.0): return ring(p+A*t,a,b,n,U,S,e,.5)
UA={'upper_arm.L':1};FA={'forearm.L':1};HN={'hand.L':1};CL={'clavicle.L':1}
B.loft('shirt',[arm(SH,-.075,.050,.045),arm(SH,-.035,.082,.076),arm(SH,.03,.088,.082),arm(SH,.11,.077,.070),arm(SH,.19,.072,.066),arm(SH,.235,.080,.074)],[CH,{'clavicle.L':.6,'upper_arm.L':.4},UA,UA,UA,{'upper_arm.L':.85,'forearm.L':.15}],True,(1,0))
B.loft('shirt',[arm(SH,.228,.070,.064),arm(SH,.232,.086,.080),arm(SH,.272,.084,.078),arm(SH,.276,.060,.056)],[{'upper_arm.L':.75,'forearm.L':.25}]*4,True,(0,0))
B.loft('skin',[arm(SH,.235,.050,.048,8),arm(EL,.0,.052,.050,8),arm(EL,.07,.062,.054,8),arm(EL,.16,.050,.043,8),arm(EL,.23,.038,.031,8)],[UA,{'upper_arm.L':.5,'forearm.L':.5},FA,FA,FA],True,(0,0))
B.loft('glove',[arm(EL,.135,.050,.046,8),arm(EL,.13,.073,.066,8),arm(EL,.20,.056,.049,8),arm(WR,.0,.043,.034,8)],[FA,FA,FA,{'forearm.L':.4,'hand.L':.6}],True,(0,0))
def h(a,u,s): return WR+A*a+U*u+S*s
B.loft('glove',[ring(h(a,u,s),ru,rs,8,U,S,2.8,.5) for a,u,s,ru,rs in((-.005,0,0,.042,.032),(.035,.002,0,.052,.031),(.085,.002,-.002,.057,.028),(.108,.002,-.001,.052,.020))],HN,True)
for u,k in((.018,1.),(-.010,1.),(-.037,.90)):
    B.loft('glove',chain([h(.090,u,.0),h(.130*k+.004,u,.012),h(.130*k,u,.052),h(.098,u,.066)],[(.0145,.015),(.0155,.016),(.0145,.014),(.011,.011)],5,U),HN,True)
B.loft('glove',chain([h(.090,.045,.0),h(.138,.047,.010),h(.150,.044,.040),h(.142,.040,.058)],[(.0145,.015),(.0155,.015),(.013,.013),(.009,.009)],5,U),HN,True)
B.loft('glove',chain([h(.015,.030,.006),h(.045,.060,.018),h(.078,.062,.052),h(.108,.058,.062)],[(.018,.018),(.019,.018),(.015,.015),(.010,.011)],5,A),HN,True)

# --- tete : niveaux (z, avant, largeur, arriere)
hy=-.030
HL=[(1.607,.082,.026,.0),(1.614,.104,.044,.02),(1.642,.108,.056,.050),(1.672,.092,.066,.072),(1.702,.092,.074,.088),(1.732,.088,.083,.095),(1.760,.083,.080,.098),(1.784,.098,.081,.100),(1.822,.090,.080,.100),(1.87,.065,.062,.080)]
R=[]
for k,(z,f,w,b) in enumerate(HL):
    r=[]
    for i in range(16):
        t=2*math.pi*i/16; c_,s_=math.cos(t),math.sin(t); e=2.5
        x=w*sp(s_,e); y=-(f if c_>0 else b)*sp(c_,e)
        j=min(i,16-i)
        if k==6 and j==1: y+=.016           # orbites
        if k==6 and j==2: y+=.008
        if k==5 and j==2: y-=.007; x*=1.05  # pommettes
        if k in(3,4) and j in(2,3): x*=.88; y+=.006 # joues creuses
        if k in(1,2) and j==3: x*=1.10       # machoire
        r.append(V((x,hy+y,z)))
    R.append(r)
B.loft('skin',R,HD)
def fc(x,y,z): return V((x,hy-y,z))
# nez busque
B.loft('skin',[[fc(-w,d-.02,z),fc(-w*.55,d+p,z+u),fc(w*.55,d+p,z+u),fc(w,d-.02,z)] for z,w,d,p,u in((1.788,.013,.092,.006,0),(1.768,.013,.086,.022,0),(1.744,.017,.086,.040,0),(1.716,.024,.088,.048,-.004),(1.706,.018,.088,.026,-.002))],HD)
# oreilles
B.loft('skin',[[V((.076+o,hy+.012+dy*q,1.742+dz*q)) for dy,dz in((-.014,-.028),(-.018,.022),(.004,.036),(.022,.022),(.010,-.020))] for o,q in((0,.8),(.022,1.0),(.016,.55))],HD,True)
# sourcils, moustache guidon, favoris, cheveux
B.loft('hair',chain([fc(.010,.098,1.776),fc(.032,.100,1.785),fc(.056,.086,1.796),fc(.070,.066,1.788)],[(.007,.008),(.010,.010),(.009,.009),(.003,.003)],4),HD,True)
B.loft('hair',chain([fc(0,.104,1.697),fc(.020,.116,1.694),fc(.046,.106,1.676),fc(.066,.088,1.655),fc(.085,.078,1.660),fc(.096,.076,1.684)],[(.010,.012),(.016,.018),(.015,.017),(.011,.012),(.007,.008),(.002,.002)],6),HD,True)
B.loft('hair',[[fc(x,y,z) for x,y in((w,.038),(w+.007,.028),(w+.007,.0),(w,-.004))] for z,w in((1.80,.077),(1.735,.081),(1.70,.070))],HD,True)
B.loft('hair',[[V((r*math.sin(t),hy+.0+ry*-math.cos(t),z)) for t in (math.radians(100+160*i/6) for i in range(7))] for z,r,ry in((1.82,.086,.108),(1.74,.092,.118),(1.66,.094,.122),(1.615,.080,.128),(1.62,.06,.09))],HD,caps=(0,0),closed=False)
# cigarillo
B.loft('cigar',chain([fc(-.022,.092,1.666),fc(-.045,.150,1.660)],[(.0065,.0065),(.0075,.0075)],6),HD)
# --- chapeau
HC=V((0,hy+.004,1.812))
def brim(rx,ry,z,curl,dip): return [HC+V((rx*math.sin(t),-ry*math.cos(t),z+curl*abs(math.sin(t))**2.5-dip*abs(math.cos(t))**3)) for t in(2*math.pi*i/20 for i in range(20))]
B.loft('hat',[brim(.086,.106,.004,.0,.0),brim(.150,.158,-.004,.022,.012),brim(.215,.205,-.002,.085,.030),brim(.217,.207,.008,.087,.028),brim(.150,.158,.009,.024,.010),brim(.092,.113,.016,.0,.0)],HD,caps=(0,0))
def crown(rx,ry,z,p=0,e=2.2): return [HC+V((rx*sp(math.sin(t),e)*(1-p*max(0,math.cos(t))**2),-ry*sp(math.cos(t),e),z+p*.05*(-math.cos(t)))) for t in(2*math.pi*i/16 for i in range(16))]
B.loft('hatband',[crown(.089,.110,.010),crown(.098,.119,.012),crown(.096,.116,.044),crown(.087,.108,.046)],HD,caps=(0,0))
top=crown(.066,.086,.158,.35); dent=[HC+V(((p-HC).x*.45,(p-HC).y*.70,.112)) for p in top]
B.loft('hat',[crown(.091,.112,.040),crown(.088,.108,.095,.12),crown(.082,.102,.140,.30),top,dent],HD,caps=(0,1))

# ------------------------------------------------------------ revolver (objet separe) : pointe -Y, haut +Z, origine poignet
G=Build(); g0={}
def q(a,u,s): return V((s,-a,u))
def gr(a,u,ru,rs,n=8,e=2.0): return ring(q(a,u,0),rs,ru,n,X,Z,e,.5)
G.loft('metal',[gr(.190,.103,.017,.017),gr(.205,.103,.0155,.0155),gr(.405,.103,.0140,.0140),gr(.407,.103,.0165,.0165),gr(.422,.103,.0165,.0165),gr(.422,.103,.009,.009)],g0,caps=(0,0))
G.loft('dark',[gr(.4215,.103,.0095,.0095),gr(.40,.103,.006,.006)],g0,caps=(0,1))
G.loft('metal',[gr(.185,.078,.008,.008,6),gr(.335,.078,.008,.008,6)],g0)
def cyl(a,r,fl): return [q(a,.092+rr*math.cos(t),rr*math.sin(t)) for t,rr in((2*math.pi*i/12,r*(fl if i%2 else 1)) for i in range(12))]
G.loft('metal',[cyl(.116,.027,.95),cyl(.120,.032,.97),cyl(.145,.032,.97),cyl(.150,.033,.80),cyl(.176,.033,.80),cyl(.182,.028,.85)],g0)
def prof(pid,pts,w): G.loft(pid,[[q(a,u,s) for a,u in pts] for s in(-w,w)],g0)
prof('metal',[(.066,.058),(.196,.058),(.196,.070),(.113,.070),(.113,.118),(.080,.118),(.062,.090)],.0135)
prof('metal',[(.113,.120),(.196,.120),(.196,.128),(.113,.128)],.010)
prof('metal',[(.184,.062),(.200,.062),(.200,.126),(.184,.126)],.0135)
prof('metal',[(.082,.110),(.070,.140),(.050,.150),(.047,.143),(.060,.130),(.066,.105)],.006)
prof('metal',[(.398,.116),(.416,.116),(.413,.132),(.406,.132)],.003)
G.loft('metal',chain([q(.112,.060,0),q(.118,.030,0),q(.142,.018,0),q(.168,.028,0),q(.178,.060,0)],[(.005,.004)]*5,4,X),g0)
G.loft('metal',chain([q(.146,.060,0),q(.140,.043,0),q(.145,.030,0)],[(.004,.004),(.004,.004),(.003,.003)],4,X),g0)
G.loft('wood',[ring(q(a,u,0),s,r,8,X,V((0,-.97,.24)),2.5,.5) for a,u,r,s in((.086,.066,.020,.0145),(.086,.035,.019,.0165),(.080,-.005,.020,.0175),(.068,-.050,.025,.0195),(.060,-.075,.027,.0195),(.057,-.082,.020,.014))],g0)

def mkobj(name,b):
    me=bpy.data.meshes.new(name); me.from_pydata(b.v,[],b.f); 
    at=me.attributes.new('pid','FLOAT','FACE'); at.data.foreach_set('value',[float(p) for p in b.p])
    o=bpy.data.objects.new(name,me); scene.collection.objects.link(o); return o
body=mkobj('Cowboy',B); gun=mkobj('Revolver_L',G)
bpy.ops.object.select_all(action='DESELECT')
for o in(body,gun): o.select_set(True)
bpy.context.view_layer.objects.active=body
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(48))
for o in(body,gun):
    bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

# ------------------------------------------------------------ UV : un seul atlas, tete x2.4
bpy.context.view_layer.objects.active=body
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.002,scale_to_bounds=False)
bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
headv={i for i,w in enumerate(B.w) if w.get('head',0)>.9}
for o in(body,gun):
    uv=o.data.uv_layers.active.data
    for poly in o.data.polygons:
        k=1.0
        if o is gun: k=1.5
        elif all(v in headv for v in poly.vertices):
            k={'skin':2.6,'hair':1.6}.get(PIDS[B.p[poly.index]],1.0)
        if o is body and PIDS[B.p[poly.index]]=='bandana': k=1.8
        if k!=1:
            for l in poly.loop_indices: uv[l].uv=uv[l].uv*k
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(margin=.003,rotate=True,scale=True); bpy.ops.object.mode_set(mode='OBJECT')

# ------------------------------------------------------------ bakes
gun.location=(3,0,0); scene.render.engine='CYCLES'; scene.cycles.device='CPU'
if scene.world is None: scene.world=bpy.data.worlds.new('World')
mat=bpy.data.materials.new('bake'); mat.use_nodes=True; nt=mat.node_tree; N_=nt.nodes; N_.clear()
out=N_.new('ShaderNodeOutputMaterial'); em=N_.new('ShaderNodeEmission'); nt.links.new(em.outputs[0],out.inputs[0])
im=N_.new('ShaderNodeTexImage'); N_.active=im
tc=N_.new('ShaderNodeTexCoord'); geo=N_.new('ShaderNodeNewGeometry'); att=N_.new('ShaderNodeAttribute'); att.attribute_name='pid'
bev=N_.new('ShaderNodeBevel'); bev.inputs['Radius'].default_value=.007; bev.samples=16
dot=N_.new('ShaderNodeVectorMath'); dot.operation='DOT_PRODUCT'; nt.links.new(bev.outputs[0],dot.inputs[0]); nt.links.new(geo.outputs['True Normal'],dot.inputs[1])
ao=N_.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.22; ao.samples=16
for o in(body,gun): o.data.materials.append(mat)
def bake(sock,samples):
    img=bpy.data.images.new('b',TEX,TEX,float_buffer=True,is_data=True); im.image=img; nt.links.new(sock,em.inputs[0]); scene.cycles.samples=samples
    for i,o in enumerate((body,gun)):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
        bpy.ops.object.bake(type='EMIT',margin=4,use_clear=(i==0))
    a=np.empty(TEX*TEX*4,np.float32); img.pixels.foreach_get(a); return a.reshape(-1,4)[:,:3].astype(np.float64)
pos=bake(tc.outputs['Object'],1); nor=bake(geo.outputs['Normal'],1); pid=np.rint(bake(att.outputs['Fac'],1)[:,0]).astype(int)
AO=bake(ao.outputs['AO'],24)[:,0]; edge=np.clip(1-bake(dot.outputs['Value'],24)[:,0],0,1)

# ------------------------------------------------------------ peinture procedurale en espace objet
def noise(p,f,seed=0):
    p=p*f+seed*17.3+100; i=np.floor(p).astype(np.int64); t=p-i; t=t*t*(3-2*t); r=0
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1):
                n=(i[:,0]+dx)*374761393+(i[:,1]+dy)*668265263+(i[:,2]+dz)*2147483647+seed*974711
                n=(n^(n>>13))*1274126177&0x7fffffff; n=((n^(n>>16))&0xffff)/65535
                r=r+n*(t[:,0] if dx else 1-t[:,0])*(t[:,1] if dy else 1-t[:,1])*(t[:,2] if dz else 1-t[:,2])
    return r
x,y,z=pos.T; ax_=np.abs(x); nx,ny,nz=nor.T
hexc=lambda s:np.array([int(s[i:i+2],16)/255 for i in(0,2,4)])
COL=dict(skin='c98a5e',hair='cfc6b4',eye='ffffff',hat='6b4428',hatband='a32a1c',bandana='b3261c',shirt='d8c8a0',vest='3d4a4c',denim='4a5a72',chaps='a8713c',boot='6e2f1c',sole='2a1c14',glove='54331e',belt='3f2414',metal='6f7884',brass='dca53a',holster='4a2a17',wood='8a4320',cigar='6a4020',dark='08080a',fringe='c08a4e')
C=np.zeros((len(x),3))
for n,i in P.items(): C[pid==i]=hexc(COL[n])
M=lambda n:pid==P[n]
def mix(m,col,a):  # m bool, a alpha
    k=(m*np.clip(a,0,1))[:,None]; C[:]=C*(1-k)+(hexc(col) if isinstance(col,str) else col)*k
st=lambda a,b,v:np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1))
n1=noise(pos,14,1); n2=noise(pos,45,2); n3=noise(pos*np.array([1,1,.25]),90,3); n4=noise(pos,220,4)
# jean visible a l'entrejambe / arriere, couture des chaps
ch=M('chaps')&(z>.55); lim=.015+.125*np.clip((z-.66)/.27,0,1)**.8; inner=ch&(ax_<lim)&(z>.66)
mix(inner,COL['denim'],np.ones_like(x)); mix(inner|M('denim'),'7f90a6',.45*st(.5,.85,n2)); mix(M('denim')&(z>.99),COL['shirt'],np.ones_like(x))
mix(ch&(z>.66),'2c1a0c',1-st(.0,.006,np.abs(ax_-lim)))
lt=M('chaps')
fold=np.sin((z*70+x*26+n1*7))*.5+.5
mix(lt&~inner&(z<.62),'6b4220',.35*fold**3); mix(lt&~inner,'d9a463',.30*st(.55,.85,n1)); mix(lt&(z<.30),'d8bd8c',.55*st(.30,.16,z)*(.4+.6*n2))
mix(lt&(np.abs(z-.195)<.003),'e6c88f',.8*(np.sin(x*420+y*420)>0))
# chemise rayee + plis
sh=M('shirt'); armz=sh&(ax_>.21)
aw=(ax_-.188)*s2+(z-1.445)*s2; s_ax=np.where(ax_>.21,np.arctan2(aw,.012-y)*14/(2*math.pi)/42,x)
mix(sh,'9a4d3a',.55*st(.11,.05,np.abs(((s_ax*42)%1)-.5)))
fo=np.sin((ax_-z)*75+n1*9)*.5+.5; mix(armz,'8d7850',.45*fo**4); mix(armz,'f6ecc8',.35*(1-fo)**4)
mix(sh&(z<1.25),'8d7850',.4*st(.5,.8,n1))
# gilet : rayures, poches, lisere
ve=M('vest'); mix(ve,'56686a',.5*(np.abs(((np.arctan2(x,-y)*11)%1)-.5)<.09)); mix(ve&(ny<0)&(np.abs(z-1.135-.15*(ax_-.10))<.005)&(ax_>.065)&(ax_<.14),'c39a4a',np.ones_like(x))
mix(ve,'1e2628',.45*st(.5,.8,n1))
# foulard : pois
ba=M('bandana'); a_=np.arctan2(x,-y)*6/math.pi*2; r_=z*38
dd=np.hypot(((a_+.5*(np.floor(r_)%2))%1-.5)*1.0,(r_%1)-.5); mix(ba,'f0dcc0',.95*st(.27,.18,dd))
# ceinturons : cartouches
be=M('belt')&(ax_<.215)&(z>.90); ang=np.arctan2(x,-y)*9
mix(be&(np.abs(ang)>2.4),'d9a23a',1.*(np.abs((ang%1)-.5)<.24)); mix(be&(np.abs(ang)>2.4)&(((ang%1)-.5)<-.05),'fff0b0',.5*(np.abs((ang%1)-.5)<.24))
# gants, holster, bottes : usure et coutures
for n in('glove','holster','boot','belt','hat'): mix(M(n),'000000',.28*st(.5,.8,n1)); mix(M(n),'e0a868',.14*st(.55,.9,n2))
mix(M('boot')&(z<.09),'b99a6c',.5*st(.09,.02,z)*(.3+.7*n2)); mix(M('holster')&(np.abs(((z*22+ax_*8+y*14)%1)-.5)<.07),'a87440',.55*np.ones_like(x))
mix(M('hat'),'b58a58',.35*st(.45,.8,noise(pos,20,7))*(nz>0))
mix(M('wood'),'3d1a0a',.6*(np.sin(y*260+z*60+n2*7)*.5+.5)**2); mix(M('metal'),'e8eef2',.35*st(.6,.95,n3)); mix(M('metal'),'3a3f4a',.75*st(.25,-.55,nz)); mix(M('metal'),'eef4fa',.8*st(.55,.95,nz)); mix(M('metal'),'5a4a3c',.3*st(.55,.85,n2))
mix(M('hair'),'7e7462',.75*(np.sin((ax_*1.0+z*.45)*620+n2*6)*.5+.5)**2)
mix(M('cigar')&(y<-.171),'ff7a20',np.ones_like(x)); mix(M('cigar')&(y<-.176),'d8d0c8',np.ones_like(x))
# visage
hd=M('skin')&(z>1.59)&(ax_<.115); fr_=hd&(y<-.03)
mix(M('skin'),'a05a38',.35*st(.45,.8,n1)); mix(hd&(z>1.70)&(z<1.75),'c4553a',.45*st(.055,.0,np.abs(ax_-.055))*1.); mix(hd&(y<hy-.108)&(z<1.76),'c04a32',.5*np.ones_like(x))
mix(fr_&(z<1.70),'5d4a40',.62*st(1.705,1.675,z+.012*n2)*(.55+.45*n4))
ex=(ax_-.034)/.0185; ez=(z-1.7600-.10*(ax_-.034))
eh=.0088*np.sqrt(np.clip(1-ex**2,0,1)); face=fr_&(ny<-.05)
mix(face,'5a2c20',.75*st(1.9,.75,np.hypot(ex,ez/.014)))                     # orbite sombre
insd=(np.abs(ex)<1)&(ez<eh*.72)&(ez>-eh*.80); mix(face&insd,'f2ead8',np.ones_like(x))
ir=np.hypot(ax_-.0325,ez-.0005); mix(face&insd&(ir<.0062),'3f7f96',np.ones_like(x)); mix(face&insd&(ir<.0030),'050505',np.ones_like(x)); mix(face&insd&(np.hypot(ax_-.0305,ez-.0028)<.0013),'ffffff',np.ones_like(x))
mix(face&(np.abs(ex)<1.12)&(np.abs(ez-eh*.72-.0010)<.0020),'1c0d08',np.ones_like(x)); mix(face&(np.abs(ex)<1.)&(np.abs(ez+eh*.8+.0006)<.0008),'3a1a10',.8*np.ones_like(x))
for k in(0,1): mix(face&(np.abs(ax_-.034)<.020)&(np.abs(ez+.0125+.0055*k-.35*(ax_-.034)**2*30)<.0010),'4a2014',.7*np.ones_like(x))   # cernes
for k in(-1,0,1): mix(hd&(ax_>.055)&(ax_<.075)&(np.abs(z-1.760-k*(ax_-.050)*.35)<.0011),'4a2014',.7*np.ones_like(x))                    # pattes d'oie
mix(hd&(ny<0)&(z<1.724)&(z>1.655),'5a2a1a',.6*st(.0045,.0008,np.abs(ax_-(.030+(1.722-z)*.55))))                                 # sillons
mix(fr_&(np.abs(z-1.664)<.0022)&(ax_<.032),'2a100a',np.ones_like(x)); mix(fr_&(np.abs(z-1.655)<.006)&(ax_<.026),'a5523f',.6*np.ones_like(x))
mix(hd&(x<0)&(np.abs((ax_-.045)-(1.760-z)*.35)<.0016)&(z<1.752)&(z>1.700),'f0b89a',.95*np.ones_like(x))                                  # balafre
# ombre/lumiere peintes : ombres froides, lumieres chaudes
isg=x*0; aoc=np.where(hd,np.clip(AO,.62,1)*1.0,np.clip(AO,.16,1)); aoc=np.where(M('shirt')|M('vest'),np.clip(aoc,.42,1),aoc)
L=.60+.27*nz+.13*(-ny)+.08*nx; gradz=np.where(M('metal')|M('wood')|M('dark'),1,.80+.20*st(0,1.5,z))
lum=np.clip((aoc**1.05)*L*gradz*1.55,0,1.45); lum*=.93+.14*n2
sh_=np.array([.40,.33,.46]); k=np.clip(lum,0,1)[:,None]
C=C*(k+(1-k)*sh_*k**.5)*np.array([1.03,1.0,.95]); C+=C*np.clip(lum-1,0,1)[:,None]*.9
ed=st(.02,.16,edge)*np.where(hd|M('hair')|M('dark'),.25,1.)*st(.45,.8,AO); C=C+(np.clip(C*1.7+.07,0,1)-C)*(ed*.75*(.5+.5*n2))[:,None]
C=C+(C*.45-C)*(st(.02,.2,edge)*st(.55,.25,AO)*.7)[:,None]
C=np.clip(C,0,1)
img=bpy.data.images.new('cowboy_albedo',TEX,TEX,alpha=False)
img.pixels.foreach_set(np.concatenate([C,np.ones((len(x),1))],1).astype(np.float32).ravel()); img.filepath_raw=os.path.join(OUT,'cowboy_albedo.png'); img.file_format='PNG'; img.save(); img.pack()
m=bpy.data.materials.new('M_Cowboy'); m.use_nodes=True; bs=m.node_tree.nodes['Principled BSDF']; ti=m.node_tree.nodes.new('ShaderNodeTexImage'); ti.image=img
m.node_tree.links.new(ti.outputs[0],bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=.9; bs.inputs['Specular IOR Level'].default_value=.15; m.use_backface_culling=False
for o in(body,gun): o.data.materials.clear(); o.data.materials.append(m); o.data.attributes.remove(o.data.attributes['pid'])

# ------------------------------------------------------------ squelette
arm_=bpy.data.armatures.new('Cowboy_rig'); rig=bpy.data.objects.new('Cowboy_rig',arm_); scene.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
def bone(n,a,b,par,roll=None,deform=True):
    e=arm_.edit_bones.new(n); e.head=a; e.tail=b; e.use_deform=deform
    if par: e.parent=arm_.edit_bones[par]
    if roll is not None: e.align_roll(roll)
bone('root',(0,0,0),(0,.2,0),None,deform=False); bone('hips',(0,0,.96),(0,0,1.08),'root',-Y); bone('spine',(0,0,1.08),(0,.005,1.27),'hips',-Y); bone('chest',(0,.005,1.27),(0,.01,1.53),'spine',-Y); bone('neck',(0,.005,1.53),(0,-.02,1.62),'chest',-Y); bone('head',(0,-.02,1.62),(0,-.02,1.88),'neck',-Y)
for s,k in(('.L',1),('.R',-1)):
    f=lambda v:V((v[0]*k,v[1],v[2]))
    bone('clavicle'+s,f((.03,.01,1.47)),f(SH),'chest',-Y); bone('upper_arm'+s,f(SH),f(EL),'clavicle'+s,-Y); bone('forearm'+s,f(EL),f(WR),'upper_arm'+s,-Y); bone('hand'+s,f(WR),f(WR+A*.11),'forearm'+s,-Y)
    bone('thigh'+s,f((.105,.0,.95)),f((.170,-.016,.53)),'hips',-Y); bone('shin'+s,f((.170,-.016,.53)),f((.212,.004,.13)),'thigh'+s,-Y); bone('foot'+s,f((.212,.004,.13)),f(fb+fd*.2+Z*.03),'shin'+s,Z)
bpy.ops.object.mode_set(mode='OBJECT')
for i,w in enumerate(B.w):
    for n,k in w.items(): (body.vertex_groups.get(n) or body.vertex_groups.new(name=n)).add([i],k,'REPLACE')
body.parent=rig; body.modifiers.new('Armature','ARMATURE').object=rig
gunR=bpy.data.objects.new('Revolver_R',gun.data); scene.collection.objects.link(gunR)
for o,k,s in((gun,1,'.L'),(gunR,-1,'.R')):
    a=V((A.x*k,0,A.z)); s_=V((S.x*k,0,S.z)); yy=-a; zz=U; xx=yy.cross(zz); mw=Matrix((xx,yy,zz)).transposed().to_4x4(); mw.translation=V((WR.x*k,WR.y,WR.z))+s_*.040
    o.parent=rig; o.parent_type='BONE'; o.parent_bone='hand'+s; bpy.context.view_layer.update(); o.matrix_world=mw
# ------------------------------------------------------------ pose + idle
pb=rig.pose.bones
for b in pb: b.rotation_mode='QUATERNION'
def frame(d,u): d=V(d).normalized(); u=V(u); u=(u-d*u.dot(d)).normalized(); return Matrix((d,u,d.cross(u))).transposed()
def aim(n,d,u):
    b=pb[n]; bpy.context.view_layer.update(); r=b.bone.matrix_local.to_3x3(); d0=r.col[1]; u0=-Y if abs(d0.y)<.9 else Z
    R=frame(d,u)@frame(d0,u0).transposed(); mt=(R@r).to_4x4(); mt.translation=b.matrix.translation; b.matrix=mt; bpy.context.view_layer.update()
def turn(n,axis,deg):
    b=pb[n]; bpy.context.view_layer.update(); mt=Matrix.Rotation(math.radians(deg),4,axis)@b.matrix; mt.translation=b.matrix.translation; b.matrix=mt; bpy.context.view_layer.update()
def pose(t):  # t phase 0..1
    w=math.sin(2*math.pi*t); w2=math.sin(2*math.pi*(t-.15))
    for b in pb: b.matrix_basis=Matrix()
    pb['hips'].location=(0,-.022-.007*w,0) if False else (0,0,0)
    turn('hips','Z',-10); turn('spine','Y',3); turn('spine','X',5+1.0*w); turn('chest','X',4+1.4*w); turn('chest','Z',-6); turn('head','Z',12); turn('head','X',-7-1.2*w); turn('head','Y',-4)
    # main droite : braquee ; main gauche : canon vers le ciel
    aim('upper_arm.R',(-.42,-.80,-.42+.02*w),(-.2,-.3,.9)); aim('forearm.R',(.12,-1,.10+.03*w2),(0,0,1)); aim('hand.R',(.10,-1,.02+.03*w2),(0,0,1))
    aim('upper_arm.L',(.72,-.12,-.70+.02*w),(.1,-1,0)); aim('forearm.L',(.34,-.50,.80+.02*w2),(-.3,-.8,-.4)); aim('hand.L',(.16,-.20,1),(0,-1,-.2))
    aim('thigh.L',(.36,-.16,-1),(.35,-1,0)); aim('shin.L',(.16,.16,-1),(.35,-1,0)); aim('thigh.R',(-.34,.10,-1),(-.40,-1,0)); aim('shin.R',(-.20,.20,-1),(-.40,-1,0))
    # pieds a plat : orientation de repos + lacet uniquement ; puis bassin cale au sol
    for n,yaw in(('foot.L',8),('foot.R',-14)):
        b=pb[n]; bpy.context.view_layer.update(); mt=Matrix.Rotation(math.radians(yaw),4,'Z')@b.bone.matrix_local; mt.translation=b.matrix.translation; b.matrix=mt
    bpy.context.view_layer.update()
    dz=.13-min(pb['foot.L'].matrix.translation.z,pb['foot.R'].matrix.translation.z)
    mt=pb['hips'].matrix.copy(); mt.translation.z+=dz; pb['hips'].matrix=mt; bpy.context.view_layer.update()
    print('chevilles',round(pb['foot.L'].matrix.translation.z,3),round(pb['foot.R'].matrix.translation.z,3))
scene.render.fps=30; scene.frame_start=1; scene.frame_end=60
for fnum in range(1,62,6):
    pose((fnum-1)/60)
    for b in pb: b.keyframe_insert('rotation_quaternion',frame=fnum); b.keyframe_insert('location',frame=fnum)
rig.animation_data.action.name='Idle'
scene.frame_set(1)
tri=lambda o:sum(len(p.vertices)-2 for p in o.data.polygons)
print('TRIS corps',tri(body),'revolver',tri(gun),'os',len(arm_.bones))
# ------------------------------------------------------------ export + rendus
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'cowboy.glb'),export_format='GLB',use_selection=True,export_animations=True)
def light(n,rot,e,c):
    l=bpy.data.lights.new(n,'SUN'); l.energy=e; l.color=c; l.angle=.15; o=bpy.data.objects.new(n,l); o.rotation_euler=[math.radians(a) for a in rot]; scene.collection.objects.link(o)
light('Key',(48,0,-35),2.6,(1,.93,.82)); light('Rim',(-60,0,-30),1.6,(.65,.78,1))
wn=scene.world; wn.use_nodes=True; bg=wn.node_tree.nodes.get('Background') or wn.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.52,.50,.52,1); bg.inputs[1].default_value=.75
fm=bpy.data.materials.new('Floor'); fm.use_nodes=True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.33,.27,.21,1); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
bpy.ops.mesh.primitive_plane_add(size=60); fl=bpy.context.object; fl.name='Floor'; fl.data.materials.append(fm)
cam=bpy.data.objects.new('Cam',bpy.data.cameras.new('Cam')); scene.collection.objects.link(cam); scene.camera=cam
scene.render.engine='BLENDER_EEVEE'; scene.view_settings.view_transform='Standard'; scene.render.image_settings.file_format='PNG'
def shot(name,loc,tgt,lens,res):
    cam.location=loc; cam.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler(); cam.data.lens=lens; scene.render.resolution_x,scene.render.resolution_y=res
    scene.render.filepath=os.path.join(OUT,'renders',name+'.png'); bpy.ops.render.render(write_still=True)
shot('hero',(1.35,-4.3,.75),(0.02,-.1,1.03),70,(1000,1200))
shot('front',(0,-5.4,1.1),(0,0,1.02),62,(800,1100)); shot('back',(-2.2,4.8,1.4),(0,0,1.0),62,(800,1100)); shot('side',(5.2,-.6,1.1),(0,-.1,1.02),62,(800,1100))
shot('face',(.42,-1.35,1.70),(.0,-.05,1.76),62,(1000,1000))
rig.data.pose_position='REST'; shot('apose',(0,-5.4,1.1),(0,0,1.02),58,(900,1100)); rig.data.pose_position='POSE'
shot('hero_end',(1.5,-4.6,1.15),(0,-.1,1.0),58,(10,10)); os.remove(os.path.join(OUT,'renders','hero_end.png'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'cowboy.blend'))
