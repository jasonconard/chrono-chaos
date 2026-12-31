"""Le revolver vu a la premiere personne : arme et animations, en un seul maillage a os rigides (1 draw call).
Repere arme : a = vers l'avant (-Y), u = vers le haut (+Z), s = vers la gauche du tireur (+X) ; origine = centre de la poignee.
Blender -b --factory-startup -P revolver.py            (texture, .blend, .glb et planche de controle)
Blender -b --factory-startup -P revolver.py -- vite    (sans la texture, pour regler forme et mouvements)"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','roster'))
from tslib import *
FAST='vite' in sys.argv; FPS=60
sc=reset(); sc.render.fps=FPS
def q(a,u,s=0): return V((s,-a,u))
# ---- os : pivot de chaque piece mobile (parent, position)
CY=.095; LH=(-.62,-.50,.46)      # la main gauche attend hors champ
BONES=dict(weapon=(None,(0,0,0)),muzzle=('weapon',(.352,.105,0)),crane=('weapon',(.06,.064,.010)),cylinder=('crane',(.06,CY,0)),rounds=('cylinder',(.03,CY,0)),
 hammer=('weapon',(-.008,.098,0)),trigger=('weapon',(.062,.052,0)),finger=('weapon',(.024,.040,-.036)),handL=('weapon',LH),loader=('handL',LH))
g=Build(); W=lambda n:{n:1}
def rod(p,secs,b='weapon',n=12,caps=(1,1),e=2.0,c=0): g.loft(p,[ring(q(a,u,c),r,r,n,X,Z,e,.5) for a,u,r in secs],W(b),caps=caps)
def pipe(p,pts,r,b='weapon',n=6,up=X,e=2.0,off=(0,0,0)): g.loft(p,chain([q(*[i+o for i,o in zip((*t,0)[:3],off)]) for t in pts],r,n,up,e),W(b))
def slab(p,pts,w,b='weapon',bev=.0022):
    """silhouette epaisse aux aretes chanfreinees"""
    ca=sum(x for x,_ in pts)/len(pts); cu=sum(y for _,y in pts)/len(pts)
    def sh(d): return [(x-(d if x>ca else -d)*min(1,abs(x-ca)/.012),y-(d if y>cu else -d)*min(1,abs(y-cu)/.012)) for x,y in pts]
    g.loft(p,[[q(a,u,s) for a,u in o] for o,s in((sh(bev),-w),(pts,-w+bev),(pts,w-bev),(sh(bev),w))],W(b))
# ---- canon, carcasse, poignee
rod('steel',[(.104,.105,.0205),(.112,.105,.0205),(.118,.105,.0180),(.322,.105,.0158),(.324,.105,.0190),(.346,.105,.0190),(.349,.105,.0170)]); rod('dark',[(.3495,.105,.0112),(.32,.105,.008)])
rod('gold',[(.318,.105,.0178),(.3185,.105,.0198),(.3235,.105,.0198),(.324,.105,.0178)],caps=(0,0)); rod('gold',[(.1185,.105,.0192),(.119,.105,.0206),(.124,.105,.0206),(.1245,.105,.0190)],caps=(0,0))
slab('steel',[(.108,.070),(.262,.074),(.272,.080),(.268,.092),(.108,.092)],.0085); rod('steel',[(.262,.0815,.0052),(.286,.0815,.0052),(.288,.0815,.0070),(.296,.0815,.0070)],n=8)
slab('steel',[(.110,.119),(.330,.117),(.330,.1235),(.110,.1265)],.0052); slab('steel',[(.308,.120),(.334,.120),(.330,.1385),(.322,.1385)],.0024,bev=.0008)
slab('steel',[(-.016,.044),(.030,.050),(.108,.056),(.112,.064),(.104,.066),(.026,.066),(.026,.121),(-.004,.121),(-.022,.098),(-.024,.066)],.0160); slab('steel',[(.022,.1255),(.112,.1255),(.112,.134),(.104,.136),(.030,.136),(-.002,.130),(-.002,.121),(.022,.121)],.0125)
slab('steel',[(.098,.058),(.114,.060),(.114,.134),(.098,.134)],.0160); slab('steel',[(-.004,.133),(.012,.135),(.012,.1425),(-.002,.1425)],.0080,bev=.001)
g.loft('steel',[ring(q(a,CY,0),r,r,16,X,Z,2,.5) for a,r in((.0165,.0300),(.0185,.0325),(.0255,.0325),(.0262,.0305))],W('weapon'))
pipe('steel',[(.022,.050),(.028,.022),(.044,.008),(.066,.006),(.086,.014),(.097,.032),(.099,.058)],[(.0060,.0042)]*7,n=6)
sec=((.016,.056,.0170,.0145),(.012,.036,.0185,.0158),(.004,.010,.0205,.0170),(-.006,-.020,.0220,.0180),(-.018,-.050,.0245,.0195),(-.028,-.076,.0265,.0205),(-.032,-.086,.0235,.0180))
g.loft('wood',[ring(q(a-.006,u),x,r,12,X,V((0,-.96,.28)),2.6,.5) for a,u,r,x in sec],W('weapon')); g.loft('gold',[ring(q(a-.006,u),x,r,12,X,V((0,-.96,.28)),2.6,.5) for a,u,r,x in((-.0265,-.0745,.0275,.0214),(-.032,-.090,.0265,.0205),(-.0345,-.096,.0200,.0150))],W('weapon'))
for s in(-1,1): g.loft('gold',[ring(q(.006,.022,s*x),r,r,8,q(1,0),Z) for x,r in((.0145,.0085),(.0178,.0085),(.0190,.0055))],W('weapon'))
# ---- barillet cannele, sa potence, les cartouches
def fl(a,r,f): return [q(a,CY+r*k*math.cos(t),r*k*math.sin(t)) for t,k in((2*math.pi*i/24,f if i%4==2 else (1+f)/2 if i%2 else 1) for i in range(24))]
g.loft('steel',[fl(.0285,.0310,1),fl(.0305,.0335,1),fl(.0520,.0335,1),fl(.0580,.0340,.80),fl(.0900,.0340,.80),fl(.0945,.0330,.84),fl(.0962,.0300,.88)],W('cylinder'))
ch=[(.0215*math.cos(t),.0215*math.sin(t)) for t in(math.pi*i/3+math.pi/6 for i in range(6))]
for du,ds in ch: rod('dark',[(.0966,CY+du,.0072),(.0950,CY+du,.0072)],'cylinder',8,c=ds); rod('shell',[(.0276,CY+du,.0085),(.0290,CY+du,.0085),(.0300,CY+du,.0070),(.0600,CY+du,.0068)],'rounds',8,c=ds); rod('copper',[(.0270,CY+du,.0036),(.0277,CY+du,.0036)],'rounds',6,c=ds)
rod('steel',[(.088,CY,.0060),(.108,CY,.0060)],'cylinder',8); rod('steel',[(.088,.064,.0050),(.112,.064,.0050)],'crane',6,c=.010); slab('steel',[(.0975,.060),(.1025,.060),(.1025,.100),(.0975,.100)],.0070,'crane',.001)
slab('steel',[(.000,.094),(.004,.118),(-.004,.133),(-.016,.142),(-.034,.148),(-.037,.141),(-.022,.130),(-.016,.112),(-.018,.096)],.0062,'hammer'); pipe('steel',[(.062,.056),(.057,.040),(.057,.028),(.064,.019)],[(.0042,.0050),(.0038,.0046),(.0036,.0040),(.0030,.0030)],'trigger')
# (les mains sont celles du personnage, posees par le jeu sur les os weapon, finger et handL : mains.py)
lo=lambda p,secs,n=12,c=(0,0):g.loft(p,[ring(q(LH[0]+a,LH[1]+c[0],LH[2]+c[1]),r,r,n,X,Z,2,.5) for a,r in secs],W('loader'))
lo('dark',[(-.012,.010),(-.010,.012),(.004,.012),(.005,.008)],8); lo('red',[(.004,.024),(.006,.0285),(.015,.0285),(.017,.026)])
for c in ch: lo('shell',[(.016,.0082),(.018,.0068),(.044,.0066)],8,c); lo('copper',[(.0435,.0064),(.052,.0050),(.057,.0018)],8,c)
# ---- texture
MATS=dict(steel=('8a94a4','metal'),dark=('0a0a0c','plain'),gold=('e0a43c','metal'),brass=('d9a441','metal'),shell=('c8902f','glow'),copper=('c06a40','metal'),wood=('7a341a','wood'),red=('b3261c','plain'))
def det(c):
    m=c.mix; a=-c.y; u=c.z; s=c.x; main=(u>-.2); w=c.M('steel'); body=w&main&(np.abs(s)>.0125)&(a<.03)&(u<.122)
    m(w,'2c3444',.55*st(.15,-.85,c.nz)); m(w,'ffe9c8',.30*st(.55,1,c.nz)); m(w,'c9d6ea',.35*st(.35,.9,np.abs(c.nx))*st(.4,.7,c.n1))
    x_,y_=a-.002,u-.089; t=(np.arctan2(x_,y_)+math.pi/5)%(2*math.pi/5)-math.pi/5; r=np.hypot(x_,y_); star=r*(np.cos(t)+np.abs(np.sin(t))*1.18)   # etoile de sherif, pleine
    m(body&(star<.0172),'4a2c10'); m(body&(star<.0150),'f2b84a'); m(body&(star<.0150)&(y_>0),'ffdc86',.5)
    pl=w&main&(np.abs(s)>.0070)&(a>.115)&(a<.262)&(u<.092); m(pl&(np.abs(u-.0805-.0032*np.sin(a*170))<.0008),'2a303c',.8); m(pl&(np.abs(u-.0805+.0032*np.sin(a*170))<.0008),'2a303c',.8)
    wo=c.M('wood'); m(wo,'c8743a',.5*st(.5,.9,c.n3)); dq=wo&(np.abs(s)>.011)&(u<.006)&(u>-.062); ch_=np.minimum(np.abs(((a+u*.9)*190)%1-.5),np.abs(((a-u*.9)*190)%1-.5)); m(dq&(ch_<.12),'3a1608',.75)
ws=g.w
if FAST:
    me=bpy.data.meshes.new('Revolver'); me.from_pydata(g.v,[],g.f); ob=bpy.data.objects.new('Revolver',me); sc.collection.objects.link(ob)
    for n in g.pids:
        mt=bpy.data.materials.new(n); mt.use_nodes=True; bs=mt.node_tree.nodes['Principled BSDF']; h=hexc(MATS[n][0])**2.2; bs.inputs['Base Color'].default_value=(*h,1); bs.inputs['Roughness'].default_value=.45 if MATS[n][1]=='metal' else .8; me.materials.append(mt)
    for p,k in zip(me.polygons,g.p): p.material_index=k
    bpy.context.view_layer.objects.active=ob; ob.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(48))
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
else: (ob,),img=bake_paint([g],['Revolver'],MATS,det,os.path.join(HERE,'revolver_albedo.png'),weapon=True)
# ---- squelette : tous les os ont l'orientation du monde, donc une cle = un deplacement en (a,u,s)
ar=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('Rig',ar); sc.collection.objects.link(rig); bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
for n,(par,p) in BONES.items():
    e=ar.edit_bones.new(n); e.head=q(*p); e.tail=q(*p)+Y*.05; e.roll=0
    if par: e.parent=ar.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT'); skin(ob,rig,ws)
for b in rig.pose.bones: b.rotation_mode='QUATERNION'
# ---- animations. Cle : t, puis (a,u,s, cabre, roulis, lacet) en metres et degres ; cabre > 0 = canon vers le haut, roulis > 0 = vers la gauche, lacet > 0 = canon vers la gauche
def rot(p,r,y): return (Rz(y)@Rx(-p)@Ry(-r)).to_quaternion()
def smooth(t): return t*t*(3-2*t)
CLIPS={}
def clip(name,dur,**tracks): CLIPS[name]=(dur,tracks)
Z6=(0,)*6
clip('Idle',.2,weapon=[(0,*Z6)])
clip('Fire',.34,hammer=[(0,0,0,0,0,0,0),(.10,*Z6),(.24,0,0,0,-38,0,0),(.30,0,0,0,-38,0,0),(.34,*Z6)],trigger=[(0,0,0,0,-22,0,0),(.09,0,0,0,-22,0,0),(.2,*Z6)],finger=[(0,0,0,0,0,0,-9),(.09,0,0,0,0,0,-9),(.2,*Z6)],cylinder=[(0,*Z6),(.10,*Z6),(.24,0,0,0,0,60,0),(.34,0,0,0,0,60,0)])
clip('Draw',.45,weapon=[(0,-.10,-.30,0,-55,0,0),(.28,.01,.012,0,9,0,0),(.45,*Z6)])
IN=(.028-.018-LH[0]-.020,CY-LH[1],-LH[2])   # chargeur contre l'arriere du barillet ferme
OPEN=dict(ds=.052,du=-.022)                   # deplacement du barillet ouvert
ins=lambda a,u=0,s=0:(IN[0]+a,IN[1]+OPEN['du']+u,IN[2]+OPEN['ds']+s)
clip('Reload',1.5,
 weapon=[(0,*Z6),(.18,-.02,.020,.045,26,24,10),(.34,-.03,.045,.070,58,20,12),(.40,-.03,.062,.070,62,20,12),(.45,-.03,.036,.070,58,20,12),(.68,.0,.030,.075,4,32,16),(.86,.012,.026,.075,2,32,16),(.92,-.004,.030,.075,6,30,16),(1.08,.0,.030,.070,10,34,14),(1.17,.0,.020,.050,6,-16,4),(1.28,.0,.004,.012,-3,-6,1),(1.5,*Z6)],
 crane=[(.12,*Z6),(.24,0,-.003,.024,0,68,0),(1.10,0,-.003,.024,0,68,0),(1.18,*Z6)],
 cylinder=[(.12,*Z6),(.24,0,0,0,0,-68,0),(.94,0,0,0,0,-68,0),(1.10,0,0,0,0,232,0),(1.18,0,0,0,0,300,0)],
 rounds=[(.36,*Z6),(.45,-.075,0,0,0,0,0),(.4501,0,0,0,0,0,0)],
 hammer=[(0,*Z6),(.1,0,0,0,-14,0,0),(1.18,0,0,0,-14,0,0),(1.3,*Z6)],
 handL=[(.44,*Z6),(.70,*ins(-.075,-.030,.030),12,0,-8),(.80,*ins(-.046),0,0,0),(.88,*ins(0),0,0,0),(.94,*ins(0),0,0,0),(1.02,*ins(-.050,-.010,.030),8,0,-6),(1.26,*Z6)])
HIDE=dict(Reload=dict(rounds=[(.45,0),(.86,1)],loader=[(0,1),(.92,0)]))
def sample(ks,t):
    if t<=ks[0][0]: return ks[0][1:]
    for a,b in zip(ks,ks[1:]):
        if t<=b[0]: k=smooth((t-a[0])/(b[0]-a[0])); return [lerp(x,y,k) for x,y in zip(a[1:],b[1:])]
    return ks[-1][1:]
def pose(name,t):
    dur,tr=CLIPS[name]
    for b in rig.pose.bones:
        v=sample(tr[b.name],t) if b.name in tr else Z6; b.location=q(*v[:3]); Q=rot(*v[3:]); b.rotation_quaternion=Q
        k=1
        for t0,on in HIDE.get(name,{}).get(b.name,()):
            if t>=t0-1e-6: k=on
        b.scale=(max(k,.001),)*3
rig.animation_data_create()
for name,(dur,tr) in CLIPS.items():
    ac=bpy.data.actions.new(name); ac.use_fake_user=True; rig.animation_data.action=ac; n=round(dur*FPS); prev={}
    for f in range(n+1):
        pose(name,f/FPS)
        for b in rig.pose.bones:
            if b.name=='muzzle': continue
            if b.name in prev and prev[b.name].dot(b.rotation_quaternion)<0: b.rotation_quaternion.negate()
            prev[b.name]=b.rotation_quaternion.copy()
            for ch_ in('location','rotation_quaternion','scale'): b.keyframe_insert(ch_,frame=f)
    linear(rig)
print('TRIS',tris(ob))
# ---- planche de controle, dans le cadrage du jeu
EYE=(-.35,.178,.128); studio(); bpy.data.objects['Floor'].hide_render=True; cam=sc.camera; cam.data.clip_start=.01
cam.matrix_world=Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1))); cam.location=q(*EYE); cam.data.sensor_fit='HORIZONTAL'; cam.data.angle=math.radians(95)
sc.render.resolution_x,sc.render.resolution_y=(640,290); T=[]
rig.animation_data.action=None
views=[('Idle',0),('Fire',.2),('Reload',.20),('Reload',.42),('Reload',.66),('Reload',.80),('Reload',.90),('Reload',1.06),('Reload',1.20)]
def grid(paths,out,cols):
    import itertools; rows=[]
    for i in range(0,len(paths),cols):
        r=[]
        for p in paths[i:i+cols]: im=bpy.data.images.load(p); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); r.append(a.reshape(h,w,4)); os.remove(p)
        while len(r)<cols: r.append(np.zeros_like(r[0]))
        rows.append(np.concatenate(r,1))
    a=np.concatenate(rows[::-1],0); h,w,_=a.shape; im=bpy.data.images.new('g',w,h); im.pixels.foreach_set(a.ravel()); im.filepath_raw=out; im.file_format='PNG'; im.save()
for i,(n,t) in enumerate(views): pose(n,t); p=os.path.join(HERE,'renders',f'_{i}.png'); sc.render.filepath=p; bpy.ops.render.render(write_still=True); T.append(p)
grid(T,os.path.join(HERE,'renders','revolver.png'),3); T=[]
pose('Idle',0); sc.render.resolution_x,sc.render.resolution_y=(900,640); cam.data.sensor_fit='AUTO'
for i,(l,t) in enumerate((((-.05,.16,.62),(.08,.03,0)),((-.05,.16,-.62),(.08,.03,0)))): p=os.path.join(HERE,'renders',f'_s{i}.png'); shot(p,q(*l),q(*t),42,(900,640)); T.append(p)
grid(T,os.path.join(HERE,'renders','revolver_profil.png'),2)
if not FAST:
    pose('Idle',0); small=img; small.scale(512,512); small.pack()
    for t in bpy.data.actions: pass
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); rig.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,'revolver.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=False,export_optimize_animation_size=True,export_image_format='WEBP',export_image_quality=90)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'revolver.blend')); print('GLB',os.path.getsize(os.path.join(HERE,'revolver.glb')))
