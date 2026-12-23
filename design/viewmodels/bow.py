"""L'arc vu a la premiere personne : arc, corde, fleche, mains et animations, en un seul maillage a os (1 draw call).
Meme repere que revolver.py : a = vers l'avant (-Y), u = vers le haut (+Z), s = vers la gauche du tireur (+X) ; origine = poignee.
Blender -b --factory-startup -P bow.py            (texture, .blend, .glb et planche de controle)
Blender -b --factory-startup -P bow.py -- vite    (sans la texture, pour regler forme et mouvements)
Ajouter « sling » apres -- pour le lance-pierre : memes mains, memes os, ecrit sling.glb"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','roster'))
from tslib import *
import bmesh
FAST='vite' in sys.argv; SL='sling' in sys.argv; OUT_='sling' if SL else 'bow'; FPS=60
sc=reset(); sc.render.fps=FPS
def q(a,u,s=0): return V((s,-a,u))
W=lambda n:{n:1}
# ---- os. La corde passe d'un bout de l'arc au point d'encoche : elle s'etire toute seule
NK=(-.075,.150,0) if SL else (-.135,.055,0); PULL=.165 if SL else .225; CANT=8 if SL else 24   # encoche au repos, recul a fond (m), arc penche vers la droite (deg)
BONES=dict(weapon=(None,(0,0,0)),muzzle=('weapon',(.02,.150,0) if SL else (.34,.055,0)),limbT=('weapon',(0,.09,0) if SL else (.005,.05,0)),limbB=('weapon',(0,.09,0) if SL else (.005,-.05,0)),nock=('weapon',NK),arrow=('nock',NK),handR=('weapon',NK))
g=Build()
# ---- arc : poignee de cuir, branches dorees, bandes rouges
def tube(p,pts,r,w,n=6,up=X,e=2.0,caps=(1,1)): g.loft(p,chain([q(*(*t,0)[:3]) for t in pts],r,n,up,e),w,caps=caps)
def bow():
    tube('hide',[(-.001,-.060),(-.004,-.02),(-.004,.02),(-.001,.046)],[(.0165,.018),(.0185,.020),(.0185,.020),(.0165,.018)],W('weapon'),9)
    LIMB=[(0,.040),(.014,.080),(.014,.150),(-.012,.225),(-.060,.300),(-.112,.360),(-.138,.398),(-.128,.436)]; RAD=[(.017,.017),(.0205,.0165),(.0190,.0140),(.0160,.0115),(.0125,.0095),(.0090,.0080),(.0080,.0080),(.0045,.0050)]
    for x,b in((1,'limbT'),(-1,'limbB')):
        k=lambda u:sst(.045,.24,abs(u)); wt=lambda u:{b:k(u),'weapon':1-k(u)} if 0<k(u)<1 else W(b if k(u) else 'weapon')
        tube('gold',[(a,u*x) for a,u in LIMB],RAD,[wt(u) for _,u in LIMB],8)
        for i,(p,r) in enumerate((('red',1.19),('gold',1.25),('gold',1.25))):
            P=[[(.016,.092),(.0165,.120),(.0150,.148)],[(.0155,.086),(.016,.092)],[(.0150,.148),(.0142,.155)]][i]; R0=[(.0203,.0160),(.0197,.0151),(.0190,.0141)][:len(P)]
            tube(p,[(a,u*x) for a,u in P],[(c*r,d*r) for c,d in R0],[wt(u) for _,u in P],8)
        tube('tendon',[(-.139,.392*x),NK[:2]],[(.0022,.0022)]*2,[W(b),W('nock')],5)
        tube('hide',[(-.128,.380*x),(-.138,.402*x)],[(.0105,.0105)]*2,W(b),7); g.ball('gold',q(.004,.062*x),.0135,W('weapon'),n=8,m=5)
    tube('hide',[(NK[0],NK[1]-.022),(NK[0],NK[1]+.022)],[(.0034,.0034)]*2,W('nock'),6)
# ---- fleche
    AL=.665; tube('branch',[(NK[0]-.004,.055),(NK[0]+AL,.055)],[(.0046,.0046)]*2,W('arrow'),7); tube('bone',[(NK[0]-.010,.055),(NK[0]+.014,.055)],[(.0060,.0060)]*2,W('arrow'),7)
    tip=NK[0]+AL; g.loft('steel',[[q(tip+a,.055+u,s) for u,s in((w,0),(0,t),(-w,0),(0,-t))] for a,w,t in((-.014,.006,.006),(-.004,.0065,.0065),(.006,.0185,.0045),(.058,.0008,.0008))],W('arrow')); tube('gold',[(tip-.030,.055),(tip-.010,.055)],[(.0068,.0068)]*2,W('arrow'),7)
    for t in(90,210,330):
        c_,s_=math.cos(math.radians(t)),math.sin(math.radians(t)); n_=V((-s_,0,c_))*.0009
        f=[(NK[0]+.022,.004),(NK[0]+.104,.004),(NK[0]+.088,.018),(NK[0]+.018,.027)]; g.loft('red' if t==90 else 'cream',[[q(a,.055+c_*r,s_*r)+n_*k for a,r in f] for k in(-1,1)],W('arrow'))
def sling():
    # fourche de bois : manche, deux branches coiffees d'os, liens de cuir, elastiques, poche et caillou
    tube('branch',[(-.004,-.105),(0,-.05),(0,.03),(.002,.075)],[(.0185,.020),(.0165,.018),(.0170,.019),(.0225,.026)],W('weapon'),9); tube('bone',[(-.005,-.118),(-.004,-.100)],[(.0195,.021),(.0205,.022)],W('weapon'),9)
    tube('hide',[(0,.028),(.001,.052)],[(.0195,.0215),(.0205,.0225)],W('weapon'),9)
    for x,b in((1,'limbT'),(-1,'limbB')):
        k={'weapon':.5,b:.5}
        tube('branch',[(.002,.060,.004*x),(.002,.088,.030*x),(.001,.120,.056*x),(0,.155,.068*x),(-.002,.190,.071*x)],[(.0200,.0200),(.0185,.0180),(.0165,.0160),(.0150,.0145),(.0135,.0130)],[W('weapon'),k,W(b),W(b),W(b)],8)
        tube('bone',[(-.002,.184,.071*x),(-.003,.198,.072*x),(-.003,.212,.075*x)],[(.0155,.0150),(.0125,.0120),(.0150,.0145)],W(b),8); tube('hide',[(0,.158,.0685*x),(-.001,.178,.0705*x)],[(.0170,.0165)]*2,W(b),8)
        tube('red',[(-.012,.168,.070*x),(lerp(-.012,NK[0],.5),lerp(.168,NK[1],.5),.046*x),(NK[0]+.004,NK[1],.021*x)],[(.0060,.0038),(.0052,.0034),(.0060,.0036)],[W(b),{b:.5,'nock':.5},W('nock')],6)
    g.loft('hide',[ring(q(NK[0]+a_,NK[1]),.0235*r_,.0200*r_,9,X,Z) for a_,r_ in((.012,.98),(-.004,1.08),(-.016,.85),(-.023,.4))],W('nock')); g.ball('stone',q(NK[0]+.010,NK[1]),.0185,W('arrow'),n=9,m=6)
(sling if SL else bow)()
# ---- mains gantees (celles du revolver) : la gauche en miroir sur la poignee, la droite pince la corde, tournee d'un quart de tour
def digit(p,pts,r,b,to): g.loft(p,chain([q(*to(*t)) for t in pts],[(k,k*1.04) for k in r],8,Z,2.3),W(b))
def oval(p,secs,b,to,n=12,e=2.5,caps=(1,1)):
    P=[q(*to(*t[:3])) for t in secs]; R=[]
    for i,t in enumerate(secs):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); y=q(*to(t[0],t[1]+1,t[2]))-P[i]; x=d.cross(y).normalized(); y=x.cross(d); R.append(ring(P[i],t[4],t[3],n,x,y,e,.5))
    g.loft(p,R,W(b),caps=caps)
def sleeve(b,to,p0,p1,end=1.2):
    p=lambda t,h,w:(*[p0[i]+(p1[i]-p0[i])*t for i in range(3)],h,w)
    oval('glove',[p(0,.036,.031),p(.07,.040,.035),p(.30,.062,.056),p(.32,.064,.058)],b,to,14,2.2,(0,0)); oval('gloveD',[p(.29,.0635,.0575),p(.295,.0665,.0605),p(.335,.0675,.0615),p(.34,.060,.054)],b,to,14,2.2,(0,0)); oval('gloveD',[p(.035,.0385,.0335),p(.04,.0415,.0365),p(.075,.0430,.0380),p(.08,.0405,.0355)],b,to,14,2.2,(0,0))
    oval('shirt',[p(.25,.046,.042),p(.42,.060,.056),p(.62,.066,.062),p(1.0,.072,.068),p(end,.080,.076)],b,to,14,2.1,(0,1))
L=lambda a,u,s:(a-.004,u-.014,-s)
oval('glove',[(-.118,-.030,-.020,.036,.030),(-.092,-.020,-.016,.038,.031),(-.062,-.004,-.012,.046,.030),(-.036,.004,-.016,.050,.029),(-.010,.004,-.030,.046,.019),(.016,.002,-.036,.041,.0145),(.030,.000,-.034,.034,.010)],'weapon',L)
for u,k in((.040,1.0),(.017,1.02),(-.009,1.0),(-.034,.90)): digit('glove',[(.012-.20*(.02-u),u+.001,-.0385),(.034-.20*(.02-u),u,-.0375),(.047-.20*(.02-u),u-.001,-.018),(.046-.20*(.02-u),u-.002,.008),(.030-.20*(.02-u),u-.002,.0265),(.008-.20*(.02-u),u-.001,.0290)],[.0125*k,.0145*k,.0135*k,.0130*k,.0125*k,.0090*k],'weapon',L)
digit('glove',[(-.064,.010,.006),(-.044,.030,.016),(-.022,.040,.0255),(.004,.042,.0300),(.024,.040,.0290),(.034,.038,.0275)],[.0190,.0185,.0155,.0140,.0125,.0075],'weapon',L)
sleeve('weapon',L,(-.105,-.026,-.018),(-.58,-.215,-.330))
H=lambda a,u,s:(NK[0]+a+.004,NK[1]+s-.004,u+.006)
oval('glove',[(-.120,-.062,.050,.036,.030),(-.095,-.045,.040,.040,.030),(-.066,-.030,.030,.046,.026),(-.040,-.022,.024,.040,.018),(-.028,-.020,.022,.030,.012)],'handR',H)
for ds,du,k in((-.020,-.030,1),(.004,-.036,1.0),(.027,-.034,.94)): digit('glove',[(-.050,du+.002,ds+.012),(-.024,du-.006,ds+.006),(-.002,du-.004,ds*.9),(.010,du+.012,ds*.85),(.008,du+.024,ds*.8)],[.0125*k,.0142*k,.0135*k,.0125*k,.0085*k],'handR',H)
digit('glove',[(-.075,-.008,.030),(-.056,.014,.022),(-.036,.024,.008),(-.018,.024,-.006),(-.008,.022,-.014)],[.0175,.0170,.0145,.0130,.0085],'handR',H)
sleeve('handR',H,(-.110,-.055,.046),(-.52,-.30,-.10),1.6)
# ---- texture
MATS=dict(gold=('e0a43c','metal'),red=('b3261c','plain'),hide=('6b3a1c','leather'),tendon=('f3ead2','plain'),branch=('9a6a3a','wood'),steel=('b8c2d0','metal'),stone=('a9a294','plain'),bone=('efe2c0','plain'),cream=('f3ead2','cloth'),glove=('7c4224','leather'),gloveD=('4e2614','leather'),shirt=('ead9b0','cloth'))
def det(c):
    m=c.mix; a=-c.y; u=c.z; s=c.x
    o=c.M('gold'); m(o,'fff0b8',.55*st(.35,1,c.nz)); m(o,'8a5514',.55*st(-.2,-.9,c.nz)); m(o&(np.abs(((np.abs(u)*46)%1)-.5)<.07)&(np.abs(u)>.17),'8a5514',.7)
    r=c.M('red'); m(r,'e8604a',.5*st(.3,1,c.nz)); m(r&(np.abs(((a*160+u*60)%1)-.5)<.12)&(np.abs(u-.055)<.05),'7a1410',.6)
    h=c.M('hide'); m(h,'3a1c0c',.7*(np.abs(((u*70+a*30)%1)-.5)<.13)); m(h,'a8643a',.4*st(.4,.9,c.n1)); m(c.M('branch'),'5a3a1c',.5*st(.5,.8,c.n1)); m(c.M('cream')&(np.abs(((a*160+u*60)%1)-.5)<.12),'b8a880',.6)
    m(c.M('stone'),'6e675c',.6*st(.45,.75,c.n1)); m(c.M('stone'),'d8d2c4',.5*st(.4,1,c.nz)); gl=c.M('glove'); m(gl,'a8643a',.45*st(.35,.95,c.nz)); m(gl,'3c1c0e',.55*st(.5,.8,c.n1)); m(gl,'c08050',.30*st(.6,.85,c.n4))
    sh=c.M('shirt'); m(sh,'b8493a',.85*(np.abs(((np.arctan2(s-.02,u+.2)*9)%1)-.5)<.10)); m(sh,'8a7450',.4*st(.5,.8,c.n1)); gd=c.M('gloveD'); m(gd,'a8643a',.6*(np.abs(((a+s)*70)%1-.5)<.10)*(c.n2>.35))
ws=g.w
if FAST:
    me=bpy.data.meshes.new('Bow'); me.from_pydata(g.v,[],g.f); ob=bpy.data.objects.new('Bow',me); sc.collection.objects.link(ob)
    for n in g.pids:
        mt=bpy.data.materials.new(n); mt.use_nodes=True; bs=mt.node_tree.nodes['Principled BSDF']; h=hexc(MATS[n][0])**2.2; bs.inputs['Base Color'].default_value=(*h,1); bs.inputs['Roughness'].default_value=.45 if MATS[n][1]=='metal' else .8; me.materials.append(mt)
    for p,k in zip(me.polygons,g.p): p.material_index=k
    bpy.context.view_layer.objects.active=ob; ob.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(48))
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
else: (ob,),img=bake_paint([g],['Bow'],{k:v for k,v in MATS.items() if k in g.pids},det,os.path.join(HERE,OUT_+'_albedo.png'),weapon=True)
bm=bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(ob.data); bm.free()   # (les mains sont en miroir)
# ---- squelette : tous les os ont l'orientation du monde
ar=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('Rig',ar); sc.collection.objects.link(rig); bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
for n,(par,p) in BONES.items():
    e=ar.edit_bones.new(n); e.head=q(*p); e.tail=q(*p)+Y*.05; e.roll=0
    if par: e.parent=ar.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT'); skin(ob,rig,ws)
for b in rig.pose.bones: b.rotation_mode='QUATERNION'
# ---- animations. Cle : t, puis (a,u,s, cabre, roulis, lacet), comme revolver.py
def rot(p,r,y): return (Rz(y)@Rx(-p)@Ry(-r)).to_quaternion()
def smooth(t): return t*t*(3-2*t)
Z6=(0,)*6; REST=(-.015,-.050,-.012,3,CANT+10,3); AIM=(0,0,0,0,CANT,0); BEND=4 if SL else 11
CLIPS={}
def clip(name,dur,**tracks): CLIPS[name]=(dur,tracks)
back=lambda k:(-PULL*k,-.022*k if SL else 0,0,0,0,0); LT=lambda k:(0,0,0,BEND*k,0,0); LB=LT if SL else lambda k:(0,0,0,-BEND*k,0,0)
clip('Draw',.45,weapon=[(0,-.12,-.42,.06,-30,CANT+35,10),(.28,-.012,-.040,-.012,8,CANT+8,3),(.45,*REST)])
# « Pull » n'est pas jouee : le jeu la place selon la charge. Lineaire, sauf l'arc qui monte d'abord a l'oeil
clip('Pull',1,weapon=[(0,*REST),(.35,*AIM),(1,*AIM)],nock=[(0,*Z6),(1,*back(1))],handR=[(0,*Z6),(1,*back(1))],limbT=[(0,*Z6),(1,*LT(1))],limbB=[(0,*Z6),(1,*LB(1))])
clip('Fire',.15,weapon=[(0,*AIM),(.05,-.022,.006,0,2.5,CANT-4,0),(.15,-.006,-.004,0,.5,CANT,0)],nock=[(0,*back(.6)),(.03,.026,0,0,0,0,0),(.055,-.016,0,0,0,0,0),(.08,.009,0,0,0,0,0),(.11,-.004,0,0,0,0,0),(.15,*Z6)],limbT=[(0,*LT(.6)),(.035,*LT(-.25)),(.08,*LT(.1)),(.15,*Z6)],limbB=[(0,*LB(.6)),(.035,*LB(-.25)),(.08,*LB(.1)),(.15,*Z6)],handR=[(0,*back(1)),(.15,-PULL-.05,-.04,-.05,0,0,-12)])
AWAY=(-.20,-.34,-.16,-30,0,-14); IN=[(0,-PULL-.05,-.04,-.05,0,0,-12),(.16,*AWAY),(.19,*AWAY),(.36,-.030,-.012,-.012,-4,0,-3),(.43,.006,0,0,0,0,0),(.5,*Z6)]
clip('Reload',.5,weapon=[(0,-.006,-.004,0,.5,CANT,0),(.18,-.020,-.040,-.006,8,CANT+14,5),(.40,-.018,-.044,-.012,5,CANT+12,4),(.5,*REST)],handR=IN,arrow=IN,nock=[(0,*Z6),(.36,*Z6),(.43,.004,0,0,0,0,0),(.5,*Z6)])
HIDE=dict(Fire=dict(arrow=[(0,0)]),Reload=dict(arrow=[(0,0),(.09 if SL else .17,1)]))
if SL:   # plus vif : une demi-seconde pour tendre, un quart pour reprendre un caillou
    CLIPS={n:(d*.5 if n=='Reload' else d,{b:[(t*(.5 if n=='Reload' else 1),*v) for t,*v in ks] for b,ks in tr.items()}) for n,(d,tr) in CLIPS.items()}
def sample(ks,t,ease):
    if t<=ks[0][0]: return ks[0][1:]
    for a,b in zip(ks,ks[1:]):
        if t<=b[0]: k=ease((t-a[0])/(b[0]-a[0])); return [lerp(x,y,k) for x,y in zip(a[1:],b[1:])]
    return ks[-1][1:]
def pose(name,t):
    dur,tr=CLIPS[name]
    for b in rig.pose.bones:
        v=sample(tr[b.name],t,(lambda x:x) if name=='Pull' and b.name!='weapon' else smooth) if b.name in tr else Z6; b.location=q(*v[:3]); b.rotation_quaternion=rot(*v[3:]); k=1
        for t0,on in HIDE.get(name,{}).get(b.name,()):
            if t>=t0-1e-6: k=on
        b.scale=(max(k,.001),)*3
rig.animation_data_create()
for name,(dur,tr) in CLIPS.items():
    ac=bpy.data.actions.new(name); ac.use_fake_user=True; rig.animation_data.action=ac; n=20 if name=='Pull' else round(dur*FPS); prev={}
    for f in range(n+1):
        pose(name,f*dur/n)
        for b in rig.pose.bones:
            if b.name=='muzzle': continue
            if b.name in prev and prev[b.name].dot(b.rotation_quaternion)<0: b.rotation_quaternion.negate()
            prev[b.name]=b.rotation_quaternion.copy()
            for ch_ in('location','rotation_quaternion','scale'): b.keyframe_insert(ch_,frame=f*dur*FPS/n)
    linear(rig)
print('TRIS',tris(ob))
# ---- planche de controle, dans le cadrage du jeu (render/bow-view.ts : HOLD)
EYE=(-.45,.245,.080) if SL else (-.52,.165,.065); studio(); bpy.data.objects['Floor'].hide_render=True; cam=sc.camera; cam.data.clip_start=.01
cam.matrix_world=Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1))); cam.location=q(*EYE); cam.data.sensor_fit='HORIZONTAL'; cam.data.angle=math.radians(95)
sc.render.resolution_x,sc.render.resolution_y=(640,290); T=[]
rig.animation_data.action=None
views=[('Pull',0),('Pull',.4),('Pull',1),('Fire',.03),('Fire',.15),*(('Reload',t*(.5 if SL else 1)) for t in(.12,.22,.32,.5))]
def grid(paths,out,cols):
    rows=[]
    for i in range(0,len(paths),cols):
        r=[]
        for p in paths[i:i+cols]: im=bpy.data.images.load(p); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); r.append(a.reshape(h,w,4)); os.remove(p)
        while len(r)<cols: r.append(np.zeros_like(r[0]))
        rows.append(np.concatenate(r,1))
    a=np.concatenate(rows[::-1],0); h,w,_=a.shape; im=bpy.data.images.new('g',w,h); im.pixels.foreach_set(a.ravel()); im.filepath_raw=out; im.file_format='PNG'; im.save()
for i,(n,t) in enumerate(views): pose(n,t); p=os.path.join(HERE,'renders',f'_{i}.png'); sc.render.filepath=p; bpy.ops.render.render(write_still=True); T.append(p)
grid(T,os.path.join(HERE,'renders',OUT_+'.png'),3); T=[]
sc.render.resolution_x,sc.render.resolution_y=(900,640); cam.data.sensor_fit='AUTO'
for i,(l,k) in enumerate((((-.1,.1,1.1),0),((-.1,.1,-1.1),1))): pose('Pull',k); p=os.path.join(HERE,'renders',f'_s{i}.png'); shot(p,q(*l),q(-.02,.02,0),42,(900,640)); T.append(p)
grid(T,os.path.join(HERE,'renders',OUT_+'_profil.png'),2)
if not FAST:
    pose('Pull',0); small=img; small.scale(512,512); small.pack()
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); rig.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,OUT_+'.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=False,export_optimize_animation_size=True,export_image_format='WEBP',export_image_quality=90)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,OUT_+'.blend')); print('GLB',os.path.getsize(os.path.join(HERE,OUT_+'.glb')))
