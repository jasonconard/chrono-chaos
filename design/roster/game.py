"""Exporte un personnage pour le jeu : ses deux revolvers, son arc et son lance-pierre en main, et les seules animations utiles aux parties.
Blender -b --factory-startup -P game.py -- <id>                 ecrit game/<id>.glb
Blender -b --factory-startup -P game.py -- <id> sheet Clip ...  planche de controle (renders/g_<id>_<clip>.png)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from gags import *
A_=sys.argv[sys.argv.index('--')+1:]; cid=A_[0]; mod=load(cid)
bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,cid,cid+'.blend')); rig=bpy.data.objects[cid+'_rig']; ob=next(c for c in rig.children if c.type=='MESH' and not c.name.startswith('W_'))
rig.animation_data_clear()
for o in list(bpy.data.objects):
    if o not in(rig,ob) and (o.name.startswith('W_') or 'sheet' not in A_): bpy.data.objects.remove(o)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
def petticoat(ob):
    """ferme le bas d'une robe par un jupon : l'ourlet est relie a un centre un peu plus haut, avec les memes os"""
    import bmesh
    me=ob.data; P=np.array([v.co for v in me.vertices]); low=P[:,2]<P[:,2].min()+.30; R=np.hypot(P[:,0],P[:,1]); N=20; hem=[]
    for i in range(N):
        a=2*math.pi*i/N; d=np.abs((np.arctan2(P[:,1],P[:,0])-a+math.pi)%(2*math.pi)-math.pi)<math.pi/N*1.3; c=np.flatnonzero(low&d&(R>.22))
        hem.append(int(c[np.argmax(R[c]-P[c,2]*.6)]))
    uv=me.uv_layers.active.data; first={}
    for l in me.loops: first.setdefault(l.vertex_index,uv[l.index].uv.copy())
    bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); dl=bm.verts.layers.deform.verify(); ul=bm.loops.layers.uv.active; H=[bm.verts[i] for i in hem]; mat=H[0].link_faces[0].material_index; rings=[]
    M_={}
    for h in H:   # le centre suit la moyenne de l'ourlet
        for g,x in h[dl].items(): M_[g]=M_.get(g,0)+x/N
    for k,z in((.93,.015),(.62,.05),(.30,.07)):
        ring=[]
        for j,h in enumerate(H):
            f=k*(1+(.05 if j%2 else -.05)*(k<.9)); v=bm.verts.new((h.co.x*f,h.co.y*f,h.co.z+z)); w=h[dl].items()
            for g in M_: v[dl][g]=dict(w).get(g,0)*k+M_[g]*(1-k)
            ring.append(v)
        rings.append(ring)
    c=bm.verts.new((0,0,np.mean([h.co.z for h in H])+.08)); 
    for g,x in M_.items(): c[dl][g]=x
    u=first[hem[0]]; F=[]
    for r0,r1 in zip(rings,rings[1:]): F+=[(r0[i],r1[i],r1[(i+1)%N],r0[(i+1)%N]) for i in range(N)]
    F+=[(rings[-1][i],c,rings[-1][(i+1)%N]) for i in range(N)]
    for q in F:
        f=bm.faces.new(q); f.material_index=mat; f.normal_update()
        if f.normal.z>0: f.normal_flip()
        for l in f.loops: l[ul].uv=u
    bm.to_mesh(me); bm.free(); print('JUPON',cid,'ourlet',[round(float(P[i,2]),2) for i in hem[:4]],'rayon',round(float(R[hem].mean()),2))
if cid=='rosa': petticoat(ob)
guns=attach(rig,'revolver',None); bow_,=attach(rig,'bow',None); sling_,=attach(rig,'slingshot',None); rg=Rig(rig,mod.K); rg.body(ob); kit_,kbow,ksling,C,G=gags(rg,mod); k_=rig.scale.x
def slack(o,name):
    """forme « rest » : la corde au repos, la fleche encochee plus en avant. La forme de base est tendue a fond"""
    o.data=o.data.copy(); o.name=name; o.shape_key_add(name='Basis'); s=o.shape_key_add(name='rest'); n=0
    for v,d in zip(o.data.vertices,s.data):
        a,u,x=-v.co.y,v.co.z,v.co.x
        if name=='W_sling':   # l'elastique suit de loin en loin, la poche et le caillou en entier
            if u>.115 and a<-.03 and abs(x)<.07: d.co.y-=.16*(1 if a<-.2 else (-a-.004)/.266); n+=1
        elif abs(u-.055)<.032 and abs(x)<.032 and (a<-.02 or a>.06): d.co.y-=.16; n+=1
    print('CORDE',cid,name,n,'points sur',len(o.data.vertices)); return s
rest_=slack(bow_,'W_bow'); rests=slack(sling_,'W_sling'); solve_=lambda c,P:rg.solve(P,kbow if is_bow(c) else ksling if is_sling(c) else kit_)
CL={}
for c in('Idle','Run','Reload','Dance'): d,loop,ts=times(c,'revolver'); CL[c]=(C[c],d,loop,20 if c=='Reload' else 5 if c=='Idle' else 30)
for c,(fn,d,loop,fps) in G.items():
    if c in SIDED: CL[c+'R']=(fn,d,loop,fps); CL[c+'L']=(mirror(fn),d,loop,fps)
    else: CL[c]=(fn,d,loop,fps)
HANDS={v.index for v in ob.data.vertices if sum(e.weight for e in v.groups if ob.vertex_groups[e.group].name.split('.')[0] in('hand','weapon','forearm'))>.5}
LOOSE=getattr(mod,'LOOSE',lambda v:False)   # ce qui pend (manteau, sabre) peut traverser le sol
KEEP=np.array([v.index not in HANDS and not LOOSE(v.co) for v in ob.data.vertices])
def pose(B):
    for n,m in B.items(): rig.pose.bones[n].matrix_basis=rg.L[n].inverted()@m
def low_z():   # point le plus bas du corps (sans les mains), en hauteur de personnage
    bpy.context.view_layer.update(); e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); a=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',a); e.to_mesh_clear(); return float(np.quantile(a.reshape(-1,3)[KEEP][:,2],.004))
def rows(c):
    fn,d,loop,fps=CL[c]; n=max(2,round(d*fps)); ts=[i*d/n for i in range(n+1)] if d else [0]
    if c in C: _,R=rg.bake(fn,ts,kit_,loop,not loop,C['Idle'](0))
    else: R=[solve_(c,fn(t)) for t in ts]
    if c[:3] in('Hit','Die','Rol','Sli'):   # rien ne s'enfonce dans le sol, et un corps couche le touche
        z=[]
        for t,B in zip(ts,R): pose(B); v=low_z(); lying=c[:3]=='Die' and abs(fn(t)['tum'][0])>60 and fn(t)['tz'][0]<.02 or c=='DieLeg' and t>.6 or c[:5]=='Slide'; z.append(-v*ss(.25,.36,t) if c[:3]=='Rol' and v>0 else -v if v<0 or lying else 0)
        q=np.pad(z,1,mode='edge'); q=np.maximum(q[:-2]*.25+q[1:-1]*.5+q[2:]*.25,0)*1.0 if min(z)>=0 else q[1:-1]
        for B,v in zip(R,q): B['root']=Matrix.Translation((0,0,v))@B['root']
    return ts,R
if "sheet" in A_:
    VUE=(.3*k_,-4.9*k_,1.5*k_) if os.environ.get("FACE") else (2.6*k_,-4.6*k_,1.5*k_)
    from tslib import shot,sheet
    for c in A_[2:]:
        ts,R=rows(c); P=[]; n=10
        for g in guns: g.hide_render=is_bow(c) or is_sling(c) or c.endswith('One') and g.parent_bone=='weapon.L'
        bow_.hide_render=not is_bow(c); sling_.hide_render=not is_sling(c); rest_.value=rests.value=0 if c.endswith(('Pull','Haul')) else 1
        for i in range(n):
            j=round(i*(len(ts)-1)/(n-1)); pose(R[j]); bpy.context.view_layer.update(); p=os.path.join(bpy.app.tempdir,f'{c}{i}.png'); shot(p,VUE,(0,.1,.88*k_),40,(210,300)); P.append(p)
        sheet(P,os.path.join(OUT,'renders','g_'+cid+'_'+c+'.png')); print('PLANCHE',cid,c,'tete',np.round(np.array(rig.pose.bones['head'].tail)[1:],2),np.round(np.array(rig.pose.bones['head'].head)[1:],2))
    sys.exit()
ad=rig.animation_data_create()
for c in CL:
    ts,R=rows(c); act=bpy.data.actions.new(c); act.use_fake_user=True; ad.action=act; fps=bpy.context.scene.render.fps; prev={}
    for t,B in zip(ts,R):
        for n,m in B.items():
            if c.endswith(('Pull','Haul')) and n not in('upper_arm.R','forearm.R','hand.R') or c.endswith(('One','Bow','Sling')) and n in LOW_B: continue   # les jambes viennent de l'autre animation
            b=rig.pose.bones[n]; b.rotation_mode='QUATERNION'; q=rg.L[n].inverted()@m; b.matrix_basis=q
            if n in prev and prev[n].dot(b.rotation_quaternion)<0: b.rotation_quaternion.negate()
            prev[n]=b.rotation_quaternion.copy(); b.keyframe_insert('rotation_quaternion',frame=t*fps)
            if n in('root','hips') or n.startswith('weapon') and c=='Reload': b.keyframe_insert('location',frame=t*fps)
    linear(rig)
for b in rig.pose.bones: b.matrix_basis=Matrix()
for i in bpy.data.images:
    if i.size[0]>1: s=512 if 'weapon' in i.name.lower() else 1024; i.scale(s,s); i.pack()
os.makedirs(os.path.join(OUT,'game'),exist_ok=True); f=os.path.join(OUT,'game',cid+'.glb'); bpy.ops.object.select_all(action='DESELECT')
for o in [rig,ob,bow_,sling_]+guns: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=False,export_optimize_animation_size=True,export_image_format='WEBP',export_image_quality=86)
print('JEU',cid,os.path.getsize(f)//1024,'Ko',len(CL),'clips')
