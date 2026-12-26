"""Les betes que l'editeur sait poser (src/app/craft/extras.ts), reprises des villes du jeu et decoupees en morceaux.

    Blender -b --factory-startup -P design/kit/vie.py                       -> src/assets/kit/vie.glb
    Blender -b --factory-startup -P design/kit/vie.py -- images dossier     -> aussi dossier/<bete>.png, pour les vignettes

Un maillage par morceau : « chat/corps », « chat/tete », « chat/queue »… Son origine est le point ou il pivote, et sa
place celle qu'il a sur la bete debout, au repos. Une seule matiere : les carres de 64 pixels dont elles se servent,
pris dans les planches de leurs villes et ranges dans une petite image, dans le fichier.
Le jeu a y vers le haut et z devant la bete ; Blender a z vers le haut, et la bete regarde vers -y."""
import math,os,sys
import bpy,bmesh
import numpy as np
from mathutils import Matrix,Vector as V
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(HERE,'..','..'); OUT=os.path.join(ROOT,'src','assets','kit','vie.glb')
sys.path[:0]=[HERE,os.path.join(ROOT,'design','town')]
from part import pack
from apart import apart
ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
CELL=64; WIDE=4   # un carre de matiere (pixels) ; carres par ligne

def box(x0,y0,z0,x1,y1,z1): return lambda lo,hi:lo[0]>=x0 and lo[1]>=y0 and lo[2]>=z0 and hi[0]<=x1 and hi[1]<=y1 and hi[2]<=z1
FAR=9
# bete : la planche ; ses modeles (objet, ou le poser) ; sa taille ; ses morceaux : nom, pivot, ce qui en fait partie (boite, modele)
# (le corps prend tout le reste)
BEASTS=dict(
    poule=dict(lib='castle',of=[('poule',(0,0,0))],k=1,limbs=[
        ('tete',(0,-.12,.25),box(-FAR,-FAR,.21,FAR,-.05,FAR)),
        ('aile-g',(.115,-.07,.27),box(.105,-FAR,.1,FAR,FAR,.3)),('aile-d',(-.115,-.07,.27),box(-FAR,-FAR,.1,-.105,FAR,.3))]),
    # (un grand oiseau perche, a l'echelle d'un corbeau, le cou rentre ; sa queue, qui pendait, se releve : il se pose aussi a plat)
    corbeau=dict(lib='castle',of=[('oiseau-noir',(0,0,0))],k=.52,sink=('tete',(0,.02,-.06)),lift=(box(-.08,.05,-.1,.08,.2,.1),(0,.05,.1),35),limbs=[
        ('tete',(0,-.05,.52),box(-.06,-FAR,.49,.06,.02,FAR)),
        ('aile-g',(.12,-.06,.42),box(.09,-.09,.1,FAR,.12,.46)),('aile-d',(-.12,-.06,.42),box(-FAR,-.09,.1,-.09,.12,.46))]),
    pigeon=dict(lib='alley',of=[('pigeon',(0,0,0)),('tete-pigeon',(0,-.1,.17))],k=1.15,limbs=[
        ('tete',(0,-.09,.15),'tete-pigeon'),
        ('aile-g',(.05,-.02,.16),box(.02,-.04,.07,FAR,.16,.18)),('aile-d',(-.05,-.02,.16),box(-FAR,-.04,.07,-.02,.16,.18))]),
    chat=dict(lib='alley',of=[('chat-ruelle',(0,0,0)),('tete-chat',(0,-.06,.37)),('queue-chat',(0,.2,.05))],k=1,limbs=[
        ('tete',(0,-.05,.38),'tete-chat'),('queue',(0,.2,.05),'queue-chat')]),
    chien=dict(lib='castle',of=[('chien',(0,0,0))],k=1,limbs=[
        ('tete',(.24,-.05,.06),box(.1,-FAR,0,FAR,-.04,.21))]),
    rat=dict(lib='alley',of=[('rat',(0,0,0))],k=1,limbs=[
        ('queue',(0,.11,.03),box(-.04,.1,0,.04,FAR,.06))]),
)

bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
SRC={}; IMG={}
for lib in sorted({b['lib'] for b in BEASTS.values()}):
    had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'design','decors',lib+'.glb'))
    wanted={n for b in BEASTS.values() if b['lib']==lib for n,_ in b['of']}
    for o in [o for o in bpy.data.objects if o not in had]:
        if o.type=='MESH' and o.name.split('.')[0] in wanted: SRC[lib,o.name.split('.')[0]]=o
        else: bpy.data.objects.remove(o,do_unlink=True)
    m=SRC[next(k for k in SRC if k[0]==lib)].data.materials[0]; IMG[lib]=next(n.image for n in m.node_tree.nodes if n.type=='TEX_IMAGE')
PIX={}
for lib,i in IMG.items(): w,h=i.size; PIX[lib]=np.array(i.pixels[:],dtype='f4').reshape(h,w,4)[::-1]   # (de haut en bas)
cells=[]   # les carres pris, dans l'ordre : (planche, colonne, ligne)

def moved(bm,lib):
    """les faces de ce maillage vont chercher leur matiere dans la petite image"""
    uv=bm.loops.layers.uv.active; h,w=PIX[lib].shape[:2]
    for f in bm.faces:
        u=sum(l[uv].uv.x for l in f.loops)/len(f.loops)*w; v=(1-sum(l[uv].uv.y for l in f.loops)/len(f.loops))*h
        cell=(lib,int(u//CELL),int(v//CELL))
        if cell not in cells: cells.append(cell)
        f[bm.faces.layers.int['carre']]=cells.index(cell)

def parts(bm):
    left=set(bm.verts)
    while left:
        todo=[left.pop()]; mine=[]
        while todo:
            v=todo.pop(); mine.append(v)
            for e in v.link_edges:
                o=e.other_vert(v)
                if o in left: left.discard(o); todo.append(o)
        yield mine

made=[]
for name,b in BEASTS.items():
    heap={}   # morceau -> liste de maillages
    limbs={n:(V(p),what) for n,p,what in b['limbs']}
    for src,at in b['of']:
        o=SRC[b['lib'],src]; bm=bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); bm.faces.layers.int.new('carre'); moved(bm,b['lib'])
        whole=next((n for n,(_,what) in limbs.items() if what==src),None)
        # (chaque face a ses propres sommets : on les reunit pour trouver les morceaux, sur un double)
        twin=bm.copy(); bmesh.ops.remove_doubles(twin,verts=twin.verts,dist=1e-5); where={}
        for mine in parts(twin):
            lo=[min(v.co[k] for v in mine) for k in range(3)]; hi=[max(v.co[k] for v in mine) for k in range(3)]
            limb=whole or next((n for n,(_,what) in limbs.items() if callable(what) and what(lo,hi)),'corps')
            up='lift' in b and b['lift'][0](lo,hi)
            for v in mine: where[tuple(round(c*1e4) for c in v.co)]=(limb,up)
        kinds={}
        for f in bm.faces:
            near=min(((sum(abs(a-round(c*1e4)) for a,c in zip(k,f.verts[0].co)),k) for k in where),default=None)
            kinds.setdefault(where[near[1]],[]).append(f)
        for (limb,up),faces in kinds.items():
            keep=set(faces); one=bm.copy(); one.faces.ensure_lookup_table(); bm.faces.ensure_lookup_table()
            bmesh.ops.delete(one,geom=[one.faces[f.index] for f in bm.faces if f not in keep],context='FACES')
            if up:
                _,pivot,turn=b['lift']; one.transform(Matrix.Translation(V(pivot))@Matrix.Rotation(math.radians(turn),4,'X')@Matrix.Translation(-V(pivot)))
            if b.get('sink',(0,))[0]==limb: one.transform(Matrix.Translation(V(b['sink'][1])))
            one.transform(Matrix.Translation(V(at))); heap.setdefault(limb,[]).append(one)
        twin.free(); bm.free()
    for limb,all in heap.items():
        me=bpy.data.meshes.new(name+'/'+limb); full=bmesh.new(); full.faces.layers.int.new('carre')
        for one in all:
            tmp=bpy.data.meshes.new('t'); one.to_mesh(tmp); full.from_mesh(tmp); bpy.data.meshes.remove(tmp); one.free()
        pivot=limbs[limb][0] if limb in limbs else V((0,0,0))
        full.transform(Matrix.Scale(b['k'],4)@Matrix.Translation(-pivot)); full.to_mesh(me); full.free()
        o=bpy.data.objects.new(name+'/'+limb,me); o.location=pivot*b['k']; o['bete']=name; sc.collection.objects.link(o); made.append(o)
for o in SRC.values(): bpy.data.objects.remove(o,do_unlink=True)

# la petite image, et les uv
rows=math.ceil(len(cells)/WIDE); w,h=WIDE*CELL,rows*CELL; sheet=np.zeros((h,w,4),'f4'); sheet[...,3]=1
for k,(lib,i,j) in enumerate(cells):
    x,y=k%WIDE*CELL,k//WIDE*CELL; sheet[y:y+CELL,x:x+CELL,:3]=PIX[lib][j*CELL:(j+1)*CELL,i*CELL:(i+1)*CELL,:3]
img=bpy.data.images.new('vie',w,h,alpha=False); img.pixels.foreach_set(sheet[::-1].ravel()); img.pack()
mat=bpy.data.materials.new('vie'); mat.use_nodes=True; nt=mat.node_tree; tex=nt.nodes.new('ShaderNodeTexImage'); tex.image=img; tex.interpolation='Closest'
b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=1; b.inputs['Metallic'].default_value=0
tint=nt.nodes.new('ShaderNodeVertexColor'); tint.layer_name=made[0].data.color_attributes[0].name; mix=nt.nodes.new('ShaderNodeMix'); mix.data_type='RGBA'; mix.blend_type='MULTIPLY'; mix.inputs[0].default_value=1
nt.links.new(tex.outputs[0],mix.inputs[6]); nt.links.new(tint.outputs[0],mix.inputs[7]); nt.links.new(mix.outputs[2],b.inputs['Base Color'])
for o in made:
    me=o.data; uv=me.uv_layers.active.data; which=me.attributes['carre'].data
    for p in me.polygons:
        k=which[p.index].value; lib,i,j=cells[k]; H,W=PIX[lib].shape[:2]
        for l in p.loop_indices:
            u,v=uv[l].uv.x*W-i*CELL,(1-uv[l].uv.y)*H-j*CELL
            assert -1<=u<=CELL+1 and -1<=v<=CELL+1,(o.name,u,v)
            # (un demi-pixel a l'interieur : le carre d'a cote ne bave pas)
            u,v=min(max(u,.5),CELL-.5),min(max(v,.5),CELL-.5); uv[l].uv=((k%WIDE*CELL+u)/w,1-(k//WIDE*CELL+v)/h)
    me.attributes.remove(me.attributes['carre']); me.materials.clear(); me.materials.append(mat); me.color_attributes.active_color_index=me.color_attributes.render_color_index=0
print('TEINTES',{(a.name,a.domain,a.data_type) for o in made for a in o.data.color_attributes})
print('ECARTES',apart(made))
print('CARRES',len(cells),cells)

if ARGS[:1]==['images']:
    sc.world=bpy.data.worlds.new('ciel'); sc.world.use_nodes=True; sky=sc.world.node_tree.nodes['Background'].inputs; sky[0].default_value=(.9,.88,.92,1); sky[1].default_value=.8
    for force,sens in((3.2,(.65,.1,.5)),(.8,(1.0,0,-2.0))): l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=force; l.data.angle=.2; l.rotation_euler=sens; sc.collection.objects.link(l)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'
    r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x=r.resolution_y=512; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
    for name in BEASTS:
        bpy.context.view_layer.update(); P=[]
        for o in made:
            o.hide_render=o['bete']!=name
            if not o.hide_render: P+=[o.matrix_world@v.co for v in o.data.vertices]
        way=V((.62,-1,.42)).normalized(); q=way.to_track_quat('Z','Y'); X,Y=q@V((1,0,0)),q@V((0,1,0)); u=[p.dot(X) for p in P]; v=[p.dot(Y) for p in P]
        cam.rotation_euler=q.to_euler(); cam.data.ortho_scale=max(max(u)-min(u),max(v)-min(v))*1.08; cam.location=X*(min(u)+max(u))/2+Y*(min(v)+max(v))/2+way*20
        r.filepath=os.path.join(os.path.abspath(ARGS[1]),name+'.png'); bpy.ops.render.render(write_still=True)
    for o in made: o.hide_render=False
for o in made:
    if 'bete' in o: del o['bete']
# (la teinte des sommets part a part, une seule fois)
nt.nodes.remove(mix); nt.nodes.remove(tint); nt.links.new(tex.outputs[0],b.inputs['Base Color']); mat.use_backface_culling=True
os.makedirs(os.path.dirname(OUT),exist_ok=True); bpy.ops.object.select_all(action='DESELECT')
for o in made: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=90,export_animations=False,export_vertex_color='ACTIVE',export_yup=True); pack(OUT)
for name in BEASTS: print('BETE',name,sum(len(o.data.loop_triangles) or (o.data.calc_loop_triangles() or len(o.data.loop_triangles)) for o in made if o.name.startswith(name+'/')),'triangles',[o.name.split('/')[1] for o in made if o.name.startswith(name+'/')])
print('VIE',os.path.getsize(OUT)//1024,'Ko')
