"""Exporte un personnage pour le jeu : sans arme (elles sont dans arsenal.glb, voir arsenal.py), avec les seules animations utiles aux parties.
Blender -b --factory-startup -P game.py -- <id>                 ecrit game/<id>.glb
Blender -b --factory-startup -P game.py -- <id> sheet Clip ...  planche de controle (renders/g_<id>_<clip>.png) ; ARME=<nom> choisit ce qu'il tient, PRES=1 cadre le buste, DOS=1 le montre de derriere ; FILM=<dossier> y range 15 images par seconde au lieu de la planche, LOIN=1 cadre large
SORTIE=<fichier> ecrit ailleurs que dans game/ (voir allures.py)"""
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
rg=Rig(rig,mod.K); rg.body(ob); kit_,kbow,ksling,krif,C,G=gags(rg,mod); k_=rig.scale.x
solve_=lambda c,P:rg.solve(P,kbow if is_bow(c) else ksling if is_sling(c) else krif if is_rifle(c) else kit_)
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
    PRES=os.environ.get('PRES')
    if os.environ.get('DOS'): VUE=(-1.6*k_,4.7*k_,1.7*k_)
    for c in A_[2:]:
        ts,R=rows(c); P=[]; n=10
        if c=='Rise':   # comme en jeu, il monte de 1,9 m
            for t,B in zip(ts,R): B['root']=Matrix.Translation((0,0,-1.9*max(0,1-t/1.2)))@B['root']
        for o in list(bpy.data.objects):
            if o.name.startswith('W_'): bpy.data.objects.remove(o)
        if os.environ.get('ARME')!='rien': attach(rig,os.environ.get('ARME') or ('bow' if is_bow(c) else 'slingshot' if is_sling(c) else 'kalash' if is_rifle(c) else 'axe' if c.endswith(('Melee','Swing')) else 'revolver'),None)
        FILM=os.environ.get('FILM'); LOIN=os.environ.get('LOIN'); n=max(8,round(ts[-1]*15)) if FILM else n
        for i in range(n):
            j=round(i*(len(ts)-1)/(n-(0 if FILM and CL[c][2] else 1))); pose(R[j]); getattr(mod,'mine',lambda *a:0)(ob,c,ts[j]); bpy.context.view_layer.update(); p=os.path.join(FILM or bpy.app.tempdir,f'{c}{i:03}.png' if FILM else f'{c}{i}.png'); shot(p,VUE,(0,.1,(1.30 if PRES else 1.15 if LOIN else .88)*k_),120 if PRES else 34 if LOIN else 50 if FILM else 40,(620,620) if PRES else (360,360) if FILM else (210,300)); P.append(p)
        if FILM: print('FILM',cid,c,n); continue
        sheet(P,os.path.join(OUT,'renders','g_'+cid+'_'+c+'.png')); print('PLANCHE',cid,c,'tete',np.round(np.array(rig.pose.bones['head'].tail)[1:],2),np.round(np.array(rig.pose.bones['head'].head)[1:],2))
    sys.exit()
def squeeze(f):
    """allege le .glb sans rien changer a l'ecran : rotations, poids et UV sur moins d'octets, temps des cles partages"""
    b=open(f,'rb').read(); n=int.from_bytes(b[12:16],'little'); j=json.loads(b[20:20+n]); raw=b[28+n:]; T={5126:'<f4',5123:'<u2',5121:'u1',5122:'<i2',5125:'<u4'}; N_={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
    def get(a): v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(raw,T[a['componentType']],a['count']*N_[a['type']],o)
    quat={s['output'] for a in j['animations'] for c in a['channels'] if c['target']['path']=='rotation' for s in[a['samplers'][c['sampler']]]}; att=[p['attributes'] for m in j['meshes'] for p in m['primitives']]; wei={a[k] for a in att for k in a if k.startswith('WEIGHTS')}; tex={a[k] for a in att for k in a if k.startswith('TEXCOORD')}
    out=bytearray(); views=[]; acc=[]; seen={}; new={}
    def put(x,**k):
        while len(out)%4: out.append(0)
        views.append(dict(buffer=0,byteOffset=len(out),byteLength=len(x),**k)); out.extend(x); return len(views)-1
    for i,a in enumerate(j['accessors']):
        d=get(a); a={k:v for k,v in a.items() if k not in('name','bufferView','byteOffset')}
        if i in quat: d=np.round(np.clip(d,-1,1)*32767).astype('<i2'); a.update(componentType=5122,normalized=True)
        elif i in wei:
            w=d.reshape(-1,4); w=w/w.sum(1,keepdims=True); q=np.floor(w*255).astype(int); k=np.argsort(-(w*255-q),1); miss=255-q.sum(1)
            for r_ in range(4): q[np.arange(len(q)),k[:,r_]]+=(miss>r_)
            d=q.astype('u1').ravel(); a.update(componentType=5121,normalized=True)
        elif i in tex and d.min()>=0 and d.max()<=1: d=np.round(d*65535).astype('<u2'); a.update(componentType=5123,normalized=True)
        if i in quat|wei|tex: a.pop('min',None); a.pop('max',None)
        key=(d.tobytes(),json.dumps(a,sort_keys=True))
        if key not in seen: seen[key]=len(acc); acc.append(dict(a,bufferView=put(key[0])))
        new[i]=seen[key]
    for m in j['meshes']:
        for p in m['primitives']: p['attributes']={k:new[v] for k,v in p['attributes'].items()}; p['indices']=new[p['indices']]; p['targets']=[{k:new[v] for k,v in t.items()} for t in p.get('targets',[])] or p.pop('targets',None) or []; p.pop('targets') if not p['targets'] else 0
    for a in j['animations']:
        for s in a['samplers']: s['input'],s['output']=new[s['input']],new[s['output']]
    for s in j.get('skins',[]): s['inverseBindMatrices']=new[s['inverseBindMatrices']]
    for i in j.get('images',[]): v=j['bufferViews'][i['bufferView']]; i['bufferView']=put(raw[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])
    while len(out)%4: out.append(0)
    j.update(accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(out))]); t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); le=lambda x:x.to_bytes(4,'little')
    open(f,'wb').write(b'glTF'+le(2)+le(28+len(t)+len(out))+le(len(t))+b'JSON'+t+le(len(out))+b'BIN\0'+bytes(out))
ad=rig.animation_data_create()
for c in CL:
    ts,R=rows(c); act=bpy.data.actions.new(c); act.use_fake_user=True; ad.action=act; fps=bpy.context.scene.render.fps; prev={}
    for t,B in zip(ts,R):
        for n,m in B.items():
            if c.endswith(('Pull','Haul')) and n not in('upper_arm.R','forearm.R','hand.R') or (c.endswith(('One','Bow','Sling','Rifle','Melee','Swing')) or c in('Claw','Grope')) and n in LOW_B: continue   # les jambes viennent de l'autre animation
            b=rig.pose.bones[n]; b.rotation_mode='QUATERNION'; q=rg.L[n].inverted()@m; b.matrix_basis=q
            if n in prev and prev[n].dot(b.rotation_quaternion)<0: b.rotation_quaternion.negate()
            prev[n]=b.rotation_quaternion.copy(); b.keyframe_insert('rotation_quaternion',frame=t*fps)
            if n in('root','hips') or n.startswith('weapon') and c=='Reload': b.keyframe_insert('location',frame=t*fps)
    linear(rig)
for b in rig.pose.bones: b.matrix_basis=Matrix()
getattr(mod,'luire',lambda o:0)(ob)   # (la securite : ses bandes brillent dans le noir)
for i in bpy.data.images:
    if i.size[0]>1 and i.name[:5]!='lueur': i.scale(1024,1024); i.pack()
os.makedirs(os.path.join(OUT,'game'),exist_ok=True); f=os.environ.get('SORTIE') or os.path.join(OUT,'game',cid+'.glb'); bpy.ops.object.select_all(action='DESELECT')
for o in(rig,ob): o.select_set(True)
getattr(mod,'langue',lambda *a:0)(rig,ob)   # des os de plus, que le jeu anime lui-meme
bpy.ops.export_scene.gltf(filepath=f,export_morph_normal=False,export_attributes=True,export_try_sparse_sk=False,export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=False,export_optimize_animation_size=True,export_image_format='WEBP',export_image_quality=82); squeeze(f)
print('JEU',cid,os.path.getsize(f)//1024,'Ko',len(CL),'clips')
