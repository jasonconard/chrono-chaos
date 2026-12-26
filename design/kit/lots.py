"""Les vignettes des lots de l'editeur (src/app/craft/lot-list.ts), avec les objets de Trou-les-Mouches.

Lance par tools/lot-vignettes.mjs, qui donne la liste des lots :
    Blender -b --factory-startup -P design/kit/lots.py -- lots.json sortie/ [taille]
Le jeu a y vers le haut et z vers le sud ; Blender a z vers le haut : (x, y, z) devient (x, -z, y)."""
import json,math,os,sys
import bpy
from mathutils import Matrix,Vector as V
HERE=os.path.dirname(os.path.abspath(__file__)); ARGS=sys.argv[sys.argv.index('--')+1:]
LOTS=json.load(open(ARGS[0])); OUT=ARGS[1]; SIZE=int(ARGS[2]) if len(ARGS)>2 else 256
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
KIT={}
for era,pre in(('town',''),('tower','tower/'),('castle','castle/')):   # (les deux bibliotheques ont des objets du meme nom)
    had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','decors',era+'.glb')); new=[o for o in bpy.data.objects if o not in had and o.type=='MESH']
    for o in new: KIT[pre+o.name]=o
    for o in new: o.name=era+':'+o.name
# (ceux que tower.py fait lui-meme ne sont que dans le kit, sans image : celle de la bibliotheque leur va)
had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','kit','tower.glb')); sheet=KIT['tower/bureau-poste'].data.materials[0]
for o in [o for o in bpy.data.objects if o not in had and o.type=='MESH']:
    if o.name.startswith('tower/') and o.name not in KIT: KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(sheet)
had=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','..','src','assets','kit','castle.glb')); sheet=KIT['castle/trone'].data.materials[0]
for o in [o for o in bpy.data.objects if o not in had and o.type=='MESH']:
    if o.name.startswith('castle/') and o.name not in KIT: KIT[o.name]=o; o.data.materials.clear(); o.data.materials.append(sheet)
for o in bpy.data.objects: o.hide_render=True
w=bpy.data.worlds.new('ciel'); sc.world=w; w.use_nodes=True; sky=w.node_tree.nodes['Background'].inputs; sky[0].default_value=(.9,.88,.92,1); sky[1].default_value=.8
for force,sens in((3.2,(.65,.1,.5)),(.8,(1.0,0,-2.0))): l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=force; l.data.angle=.2; l.rotation_euler=sens; sc.collection.objects.link(l)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.clip_end=500
r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.resolution_x=r.resolution_y=SIZE; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
def paint(name,rgb):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*rgb,1); b.inputs['Roughness'].default_value=.6; return m
FLOOR=dict(dedans=paint('plancher',(.42,.25,.14)),dehors=paint('terre',(.62,.42,.25)),moquette=paint('moquette',(.16,.22,.34)),gravier=paint('gravier',(.42,.43,.45)),dalles=paint('dalles',(.5,.46,.47)),paves=paint('paves',(.46,.45,.5))); WALL,PLASTER=paint('mur',(.72,.6,.45)),paint('platre',(.8,.8,.76)); ASHLAR=paint('pierre',(.66,.62,.6))
def box(lo,hi,m):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=[b-a for a,b in zip(lo,hi)]; o.location=[(a+b)/2 for a,b in zip(lo,hi)]; o.data.materials.append(m); return o
def look(points,way,name):
    q=way.normalized().to_track_quat('Z','Y'); X,Y=q@V((1,0,0)),q@V((0,1,0)); u=[p.dot(X) for p in points]; v=[p.dot(Y) for p in points]
    cam.rotation_euler=q.to_euler(); cam.data.ortho_scale=max(max(u)-min(u),max(v)-min(v))*1.04
    cam.location=X*(min(u)+max(u))/2+Y*(min(v)+max(v))/2+way.normalized()*60; r.filepath=os.path.join(OUT,name+'.png'); bpy.ops.render.render(write_still=True)
for lot in LOTS:
    w,d=lot['w'],lot['d']; out=lot.get('outside'); made=[box((.02,-d+.02,-.12),(w-.02,-.02,0),FLOOR[('paves' if out else 'dalles') if lot['id'].startswith('castle/') else ('gravier' if out else 'moquette') if lot['id'].startswith('tower/') else 'dehors' if out else 'dedans'])]
    if not(out or lot.get('island')): made.append(box((.02,-.175,-.12),(w-.02,.06,2.45),PLASTER if lot['id'].startswith('tower/') else ASHLAR if lot['id'].startswith('castle/') else WALL))
    for t in lot['things']:
        src=KIT[t['piece']]; o=src.copy(); sc.collection.objects.link(o); o.hide_render=False; o.parent=None
        base=src.matrix_world.to_3x3().to_4x4(); o.matrix_world=Matrix.Translation((t['x'],-t['z'],t.get('y',0)))@Matrix.Rotation(math.radians(t.get('turn',0)),4,'Z')@Matrix.Scale(t.get('scale',1),4)@base; made.append(o)
    bpy.context.view_layer.update(); P=[o.matrix_world@V(c) for o in made for c in o.bound_box]
    os.makedirs(os.path.dirname(os.path.join(OUT,lot['id'])),exist_ok=True); look(P,V((.55,-1,.85)),lot['id'])
    for o in made: bpy.data.objects.remove(o,do_unlink=True)
